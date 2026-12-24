"""Makes assets/chat/model-4.*.bin, the model that tells what a question to the chat is about (js/ask-model.js runs it).

It is paraphrase-multilingual-mpnet-base-v2 (1.1 GB, Apache 2.0), with only the pieces of words that Spanish, Catalan and English use,
trained a bit more with questions.txt, and every number of its weights stored in 4 bits. The questions about anything else also come from
MASSIVE (CC BY 4.0), so that it learns to say "that is not here".

    pip install numpy torch tokenizers safetensors wordfreq
    python train.py <folder with the model's config.json, tokenizer.json and model.safetensors> <folder with MASSIVE's es-ES, ca-ES and en-US .jsonl>
    python translate.py <...>      (only after a change to questions.txt: translated.txt, the same questions in the other two languages)
    node exam.mjs      (questions it has never seen: exam.txt)

questions.txt: "# topic", then questions split by " | "; [a/b/c] stands for any of the three. The topics are the ones js/chat.js answers.
Never copy a question from exam.txt into questions.txt: the exam would stop meaning anything."""
import json, math, random, re, sys, time, unicodedata
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F
from safetensors.torch import load_file
from tokenizers import Tokenizer
from torch import nn
from wordfreq import top_n_list

HERE = Path(__file__).parent
MODEL, MASSIVE = Path(sys.argv[1]), Path(sys.argv[2])
C = json.loads((MODEL / "config.json").read_text())
LAYERS, D, HEADS, EPS, FIRST = C["num_hidden_layers"], C["hidden_size"], C["num_attention_heads"], C["layer_norm_eps"], C["pad_token_id"] + 1
LONG, GROUP, PARTS = 48, 32, 5     # (pieces of a question that it reads, the rest is cut; numbers that share a size; how many files)
COMMON, EACH, OTHERS, ROUNDS, BATCH, RATE, LESS = 20000, 8, 1500, 3, 32, 4e-5, 0.9     # (LESS: each layer learns a bit slower than the one above)
rng = random.Random(0)
torch.manual_seed(0)


def expand(q, n):
    parts, total, out = re.split(r"(\[[^\]]*\])", q), 1, set()
    for p in parts:
        total *= len(p.split("/")) if p.startswith("[") else 1
    for _ in range(n * 4):
        out.add(re.sub(" +", " ", "".join(rng.choice(p[1:-1].split("/")) if p.startswith("[") else p for p in parts)).strip())
        if len(out) >= min(n, total):
            break
    return sorted(out)


def questions():
    X, Y, topic = [], [], None
    for line in "\n".join((HERE / f).read_text(encoding="utf-8") for f in ("questions.txt", "translated.txt")).splitlines():
        if line.startswith("# "):
            topic = line[2:]
            continue
        for q in filter(None, line.split(" | ")):
            new = expand(q, EACH * 2 if topic == "none" else EACH)
            X += new
            Y += [topic] * len(new)
    for name in ("ca-ES", "en-US", "es-ES"):
        rows = [json.loads(r) for r in open(MASSIVE / f"{name}.jsonl", encoding="utf-8")]
        rows = [r["utt"] for r in rows if r["partition"] == "train" and r["intent"] not in ("general_greet", "general_quirky", "social_query")]
        X += rng.sample(rows, OTHERS)
        Y += ["none"] * OTHERS
    return X, Y


OPENERS = ("hola, ", "buenas, ", "oye, ", "una pregunta: ", "me gustaría saber ", "perdona, ", "hola, una pregunta, ", "vull saber ", "escolta, ", "bon dia, ",
           "una cosa: ", "m'agradaria saber ", "hi, ", "hey, ", "quick question: ", "could you tell me ", "I'd like to know ", "so, ", "just wondering, ", "y ", "i ", "and ")


def messy(q):
    """as people type: with something before the question, without accents, or with a slip of the finger"""
    if rng.random() < 0.15 and len(q) > 12:
        q = rng.choice(OPENERS) + q
    if rng.random() < 0.3:
        q = ("¿" if rng.random() < 0.3 else "") + q + "?"
    if rng.random() < 0.3:
        q = "".join(c for c in unicodedata.normalize("NFD", q) if unicodedata.category(c) != "Mn")
    if rng.random() < 0.15 and len(q) > 6:
        i = rng.randrange(1, len(q) - 2)
        q = rng.choice((q[:i] + q[i + 1:], q[:i] + q[i + 1] + q[i] + q[i + 2:], q[:i] + q[i] + q[i:]))
    return q


def pieces(X):
    """the tokenizer with only the pieces that the three languages use, and where each one was"""
    full = Tokenizer.from_file(str(MODEL / "tokenizer.json"))
    keep = {0, 1, 2, 3}
    for l in ("es", "ca", "en"):
        for w in top_n_list(l, COMMON):
            keep.update(full.encode(w).ids)
    for x in X:
        keep.update(full.encode(x.lower()).ids)
    small = re.compile(r"▁?[a-z0-9àèéíòóúïüçñ·'?!.,¿¡+#/@-]{0,2}")
    keep.update(i for t, i in full.get_vocab().items() if small.fullmatch(t))
    spec = json.loads(full.to_str())
    old = sorted(i for i in keep if i < len(spec["model"]["vocab"]))
    vocab = [spec["model"]["vocab"][i] for i in old]
    spec["model"]["vocab"], spec["truncation"], spec["padding"] = vocab, None, None
    spec["added_tokens"] = [t for t in spec["added_tokens"] if t["id"] < 4]
    tok = Tokenizer.from_str(json.dumps(spec))
    tok.enable_truncation(LONG)
    return tok, vocab, old


def pack(W):
    """4 bits a number, from -7 to 7, and one byte for each GROUP of them: how big they are"""
    r = W.reshape(-1, GROUP)
    top = r.abs().max(1, keepdim=True).values.clamp_min(1e-9)
    most = top.max()
    size = torch.round(-16 * torch.log2(top / most)).clamp(0, 255)
    step = most * 2 ** (-size / 16) / 7
    cells = torch.round(r / step).clamp(-7, 7)
    return (cells * step).reshape(W.shape), float(most / 7), size.byte().flatten(), (cells + 8).byte().flatten()


class Layer(nn.Module):
    def __init__(self, S, i):
        super().__init__()
        p = f"encoder.layer.{i}."

        def take(l, name):
            l.weight.data, l.bias.data = S[p + name + ".weight"].clone(), S[p + name + ".bias"].clone()
            return l

        self.q, self.k, self.v, self.o = [take(nn.Linear(D, D), "attention." + n) for n in ("self.query", "self.key", "self.value", "output.dense")]
        self.up, self.down = take(nn.Linear(D, 4 * D), "intermediate.dense"), take(nn.Linear(4 * D, D), "output.dense")
        self.n1, self.n2 = take(nn.LayerNorm(D, eps=EPS), "attention.output.LayerNorm"), take(nn.LayerNorm(D, eps=EPS), "output.LayerNorm")

    def forward(self, x, mask):
        n, t, _ = x.shape
        heads = lambda y: y.view(n, t, HEADS, D // HEADS).transpose(1, 2)
        a = F.scaled_dot_product_attention(heads(self.q(x)), heads(self.k(x)), heads(self.v(x)), attn_mask=mask[:, None, None, :])
        x = self.n1(x + F.dropout(self.o(a.transpose(1, 2).reshape(n, t, D)), 0.1, self.training))
        return self.n2(x + F.dropout(self.down(F.gelu(self.up(x))), 0.1, self.training))


class Model(nn.Module):
    def __init__(self, S, words, topics):
        super().__init__()
        self.words = words
        self.place = nn.Parameter(S["embeddings.position_embeddings.weight"][FIRST : FIRST + LONG] + S["embeddings.token_type_embeddings.weight"][0])
        self.n0 = nn.LayerNorm(D, eps=EPS)
        self.n0.weight.data, self.n0.bias.data = S["embeddings.LayerNorm.weight"].clone(), S["embeddings.LayerNorm.bias"].clone()
        self.layers = nn.ModuleList(Layer(S, i) for i in range(LAYERS))
        self.head = nn.Linear(D, topics)

    def forward(self, ids, mask):
        x = self.n0(self.words[ids] + self.place[: ids.shape[1]])
        for l in self.layers:
            x = l(x, mask)
        return self.head(F.dropout((x * mask[..., None]).sum(1) / mask.sum(1, keepdim=True), 0.1, self.training))


def batch(tok, X):
    ids = [tok.encode(x.lower()).ids for x in X]
    n = max(map(len, ids))
    return torch.tensor([i + [1] * (n - len(i)) for i in ids]), torch.tensor([[j < len(i) for j in range(n)] for i in ids])


X, Y = questions()
topics = sorted(set(Y))
y = torch.tensor([topics.index(t) for t in Y])
tok, vocab, old = pieces(X)
S = load_file(str(MODEL / "model.safetensors"))
words, *packed = pack(S["embeddings.word_embeddings.weight"][old])
model = Model(S, words, len(topics))
print(f"{len(X)} questions, {len(topics)} topics, {len(vocab)} pieces of words", flush=True)

weight = (len(y) / len(topics) / torch.bincount(y).float()).sqrt()
groups = [{"params": list(model.head.parameters()), "lr": RATE * 20}, {"params": [model.place, *model.n0.parameters()], "lr": RATE * LESS**LAYERS}]
groups += [{"params": list(l.parameters()), "lr": RATE * LESS ** (LAYERS - 1 - i)} for i, l in enumerate(model.layers)]
opt = torch.optim.AdamW(groups, weight_decay=0.01)
steps, start = ROUNDS * (len(X) // BATCH), time.time()
slow = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / 100) * max(0.02, 1 - s / steps))
for r in range(ROUNDS):
    order, loss, sets = torch.randperm(len(X)).tolist(), 0, []
    for i in range(0, len(X), BATCH * 40):      # (questions as long as each other go together: less padding, so it is faster)
        near = sorted(order[i : i + BATCH * 40], key=lambda k: len(X[k]))
        sets += [near[k : k + BATCH] for k in range(0, len(near) - BATCH + 1, BATCH)]
    rng.shuffle(sets)
    for j, b in enumerate(sets):
        with torch.autocast("cpu", torch.bfloat16):
            out = model(*batch(tok, [messy(X[i]) for i in b]))
        l = F.cross_entropy(out.float(), y[b], weight=weight, label_smoothing=0.05)
        opt.zero_grad()
        l.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1)
        opt.step()
        slow.step()
        loss += l.item()
        if j % 50 == 49:
            print(f"  {j + 1} of {len(sets)}: {loss / (j + 1):.3f}, {time.time() - start:.0f} s", flush=True)
    print(f"round {r + 1}: {loss / len(sets):.3f}, {time.time() - start:.0f} s", flush=True)

# the file: how long the header is (4 bytes), the header, the few numbers kept whole, the sizes and the 4-bit numbers (two in a byte); cut in parts
model.eval()
steps4, whole, sizes, cells = [packed[0]], [], [packed[1]], [packed[2]]
for l in model.layers:
    for m in (l.q, l.k, l.v, l.o, l.up, l.down):
        m.weight.data, step, size, cell = pack(m.weight.data)
        steps4.append(step)
        whole.append(m.bias)
        sizes.append(size)
        cells.append(cell)
    whole += [l.n1.weight, l.n1.bias, l.n2.weight, l.n2.bias]
whole += [model.place, model.n0.weight, model.n0.bias, model.head.weight, model.head.bias]
header = json.dumps({"layers": LAYERS, "wide": D, "heads": HEADS, "tiny": EPS, "long": LONG, "topics": topics, "steps": steps4,
                     "pieces": [p for p, _ in vocab], "scores": [round(s, 3) for _, s in vocab]}, ensure_ascii=False, separators=(",", ":")).encode()
header += b" " * (-(len(header) + 4) % 4)
c = torch.cat(cells).numpy()
raw = len(header).to_bytes(4, "little") + header + torch.cat([w.detach().flatten() for w in whole]).numpy().astype("<f4").tobytes()
raw += torch.cat(sizes).numpy().tobytes() + (c[::2] | c[1::2] << 4).tobytes()
out = HERE.parent / "assets/chat"
for old in out.glob("model-*"):
    old.unlink()
part = math.ceil(len(raw) / PARTS / 1e6) * 1_000_000
for i in range(PARTS):
    (out / f"model-4.{i + 1}.bin").write_bytes(raw[i * part : (i + 1) * part])
print(f"SIZE = {len(raw)} (put it in js/ask-model.js)")

# what it says to a few questions, to check that js/ask-model.js says the same
with torch.no_grad():
    for q in ("¿Qué has hecho con el ajedrez?", "tens  algun projecte amb karts", "who are you, really?", "日本 pizza"):
        ids, mask = batch(tok, [q])
        p = model(ids, mask).softmax(1)[0]
        print(q, ids[0].tolist(), topics[p.argmax()], round(p.max().item(), 4))
