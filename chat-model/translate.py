"""Makes translated.txt: the questions of questions.txt said in the other two languages, so that the model studies the same things in Spanish, Catalan and English.

    pip install numpy ctranslate2 sentencepiece wordfreq
    python translate.py <folder with es-ca, ca-es, en-ca, ca-en, es-en and en-es: Helsinki-NLP's opus-mt models, converted with ct2-transformers-converter,
                         each with its source.spm and target.spm>

Run it after any change to questions.txt, and train.py after it."""
import math, random, re, sys
from pathlib import Path
import ctranslate2
import sentencepiece
from wordfreq import word_frequency

HERE, MODELS = Path(__file__).parent, Path(sys.argv[1])
EACH = 4      # (how many of the ways that a line with [a/b] stands for are translated)
NAMES = ("snaproulette", "nk_chess", "nk chess", "protecsol", "nko", "lichess", "github", "linkedin", "react", "docker", "php")
rng = random.Random(1)


def expand(q, n):
    parts, out = re.split(r"(\[[^\]]*\])", q), []
    for _ in range(n * 4):
        s = re.sub(" +", " ", "".join(rng.choice(p[1:-1].split("/")) if p.startswith("[") else p for p in parts)).strip()
        if s not in out:
            out.append(s)
        if len(out) == n:
            break
    return out


def language(s):
    w = re.findall(r"[^\W\d_]+", s.lower())
    return max(("es", "ca", "en"), key=lambda l: sum(math.log(max(word_frequency(x, l), 1e-7)) for x in w))


todo, topic = {"es": [], "ca": [], "en": []}, None
for line in (HERE / "questions.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("# "):
        topic = line[2:]
    else:
        for q in filter(None, line.split(" | ")):
            L = expand(q, EACH)
            todo[language(" ".join(L))] += [(topic, s) for s in L]
print({k: len(v) for k, v in todo.items()})

known, out = {s.lower() for v in todo.values() for _, s in v}, {}
for a, rows in todo.items():
    rows = sorted(set(rows))
    for b in todo:
        if a != b:
            d = MODELS / f"{a}-{b}"
            read, write = (sentencepiece.SentencePieceProcessor(str(d / f"{k}.spm")) for k in ("source", "target"))
            # with its question marks and its capital letter, which is how the translator learnt to read
            asked = [("¿" if a == "es" else "") + s[0].upper() + s[1:] + "?" for _, s in rows]
            said = ctranslate2.Translator(str(MODELS / f"ct-{a}-{b}"), inter_threads=4, intra_threads=1).translate_batch(
                [read.encode(s, out_type=str) + ["</s>"] for s in asked], beam_size=3, num_hypotheses=2 if b == "ca" else 1, max_batch_size=64, max_decoding_length=60)
            for (topic, s), r in zip(rows, said):
                for h in r.hypotheses:
                    t = re.sub(r"[¿?¡!|\[\]/.\"]", " ", write.decode(h)).strip()
                    t = re.sub(" +", " ", t[:1].lower() + t[1:])
                    if "snaproulette" in s.lower():      # (the translator does not know the name)
                        t = re.sub(r"\b\S*sn\w*ap+\w*rou?l\w*", "snaproulette", t, flags=re.I)
                    if any(n in s.lower() and n not in t.lower() for n in NAMES):
                        continue
                    if t.lower() not in known and 0.4 < len(t) / len(s) < 2.5:
                        known.add(t.lower())
                        out.setdefault(topic, []).append(t)
            print(a, b, sum(map(len, out.values())), flush=True)
(HERE / "translated.txt").write_text("".join(f"# {t}\n{' | '.join(v)}\n" for t, v in sorted(out.items())), encoding="utf-8")
