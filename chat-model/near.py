"""Whether an exam is really new: the question of questions.txt or translated.txt closest to each one of exam.txt, with every [a/b] written out.

    python near.py [0.75]      (how alike is too alike, from 0 to 1: it prints the ones that are over)"""
import difflib, itertools, re, sys, unicodedata
from pathlib import Path

HERE, BAR = Path(__file__).parent, float(sys.argv[1]) if len(sys.argv) > 1 else 0.75


def words(s):
    return tuple(re.findall(r"\w+", "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")))


known = set()
for line in "\n".join((HERE / f).read_text(encoding="utf-8") for f in ("questions.txt", "translated.txt")).splitlines():
    if not line.startswith("# "):
        for q in line.split(" | "):
            parts = [p[1:-1].split("/") if p.startswith("[") else [p] for p in re.split(r"(\[[^\]]*\])", q)]
            known.update(words("".join(c)) for c in itertools.islice(itertools.product(*parts), 4000))
known = [(k, set(k)) for k in known if k]
over = 0
for line in filter(None, (HERE / "exam.txt").read_text(encoding="utf-8").splitlines()):
    q = line.split("\t")[2]
    w = words(q)
    s = set(w)
    near = sorted(known, key=lambda k: -len(s & k[1]) / len(s | k[1]))[:40]
    alike, best = max((difflib.SequenceMatcher(None, w, k).ratio(), k) for k, _ in near)
    if alike >= BAR:
        over += 1
        print(f"{alike:.2f}  {q}  ~  {' '.join(best)}")
print(f"{over} questions too close to one it has studied")
