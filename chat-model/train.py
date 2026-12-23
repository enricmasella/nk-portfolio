"""Makes assets/chat/model-1.bin.gz, the small model that tells what a question to the chat is about (js/ask-model.js runs it).

It is the first LAYERS layers, of 12, of paraphrase-multilingual-MiniLM-L12-v2 (471 MB, Apache 2.0), with only the pieces of words that
Spanish, Catalan and English use, trained a bit more with questions.txt, and every number of its weights stored in 4 bits.
The questions about anything else also come from MASSIVE (CC BY 4.0), so that it learns to say "that is not here".

    pip install numpy torch tokenizers safetensors wordfreq
    python train.py <folder with MiniLM's tokenizer.json and model.safetensors> <folder with MASSIVE's es-ES, ca-ES and en-US .jsonl>
    node exam.mjs      (questions it has never seen: exam.txt)

About 10 minutes on 4 cores. questions.txt: "# topic", then questions split by " | "; [a/b/c] stands for any of the three. The topics are
the ones js/chat.js answers. Never copy a question from exam.txt into questions.txt: the exam would stop meaning anything."""
import gzip, json, random, re, sys, time, unicodedata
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
LAYERS, D, HEADS, GROUP, LONG = 6, 384, 12, 32, 48     # (LONG: pieces of a question that it reads, the rest is cut)
COMMON, EACH, OTHERS, ROUNDS, BATCH, RATE = 20000, 8, 1500, 6, 32, 5e-5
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
    for line in (HERE / "questions.txt").read_text(encoding="utf-8").splitlines():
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
        self.n1, self.n2 = take(nn.LayerNorm(D, eps=1e-12), "attention.output.LayerNorm"), take(nn.LayerNorm(D, eps=1e-12), "output.LayerNorm")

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
        self.place = nn.Parameter(S["embeddings.position_embeddings.weight"][:LONG] + S["embeddings.token_type_embeddings.weight"][0])
        self.n0 = nn.LayerNorm(D, eps=1e-12)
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
head = list(model.head.parameters())
rest = [p for n, p in model.named_parameters() if not n.startswith("head.")]
opt = torch.optim.AdamW([{"params": rest, "lr": RATE}, {"params": head, "lr": RATE * 20}], weight_decay=0.01)
steps, start = ROUNDS * (len(X) // BATCH), time.time()
slow = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / 100) * max(0.02, 1 - s / steps))
for r in range(ROUNDS):
    order, loss = torch.randperm(len(X)).tolist(), 0
    for j in range(0, len(X) - BATCH + 1, BATCH):
        b = order[j : j + BATCH]
        l = F.cross_entropy(model(*batch(tok, [messy(X[i]) for i in b])), y[b], weight=weight, label_smoothing=0.05)
        opt.zero_grad()
        l.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1)
        opt.step()
        slow.step()
        loss += l.item()
    print(f"round {r + 1}: {loss / (len(X) // BATCH):.3f}, {time.time() - start:.0f} s", flush=True)

# the file: how long the header is (4 bytes), the header, the few numbers kept whole, the sizes and the 4-bit numbers (two in a byte)
steps4, whole, sizes, cells = [packed[0]], [], [packed[1]], [packed[2]]
model.eval()
for l in model.layers:
    for m in (l.q, l.k, l.v, l.o, l.up, l.down):
        m.weight.data, step, size, cell = pack(m.weight.data)
        steps4.append(step)
        sizes.append(size)
        cells.append(cell)
    whole += [p for m in (l.q, l.k, l.v, l.o, l.n1, l.up, l.down, l.n2) for p in ((m.weight, m.bias) if isinstance(m, nn.LayerNorm) else (m.bias,))]
whole = [model.place, model.n0.weight, model.n0.bias] + whole + [model.head.weight, model.head.bias]
header = json.dumps({"layers": LAYERS, "long": LONG, "topics": topics, "steps": steps4, "pieces": [p for p, _ in vocab],
                     "scores": [round(s, 3) for _, s in vocab]}, ensure_ascii=False, separators=(",", ":")).encode()
header += b" " * (-(len(header) + 4) % 4)
c = torch.cat(cells).numpy()
raw = len(header).to_bytes(4, "little") + header + torch.cat([w.detach().flatten() for w in whole]).numpy().astype("<f4").tobytes()
raw += torch.cat(sizes).numpy().tobytes() + (c[::2] | c[1::2] << 4).tobytes()
out = HERE.parent / "assets/chat/model-1.bin.gz"
out.write_bytes(gzip.compress(raw, 9, mtime=0))
print(f"{len(raw) / 1e6:.1f} MB, {out.stat().st_size / 1e6:.1f} MB to download")

# what it says to a few questions, to check that js/ask-model.js says the same
with torch.no_grad():
    for q in ("¿Qué has hecho con el ajedrez?", "tens  algun projecte amb karts", "who are you, really?", "日本 pizza"):
        ids, mask = batch(tok, [q])
        p = model(ids, mask).softmax(1)[0]
        print(q, ids[0].tolist(), topics[p.argmax()], round(p.max().item(), 4))
