#!/usr/bin/env python3
"""Validate data/standard.json."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLS = {"pronoun", "verb", "noun", "desc", "social", "neg", "folder"}
d = json.load(open(os.path.join(ROOT, "data/standard.json"), encoding="utf-8"))
err = []
S, B = d["symbols"], d["boards"]
if d["home"] not in B:
    err.append("home board missing")
for c in d["core"]:
    if c not in S:
        err.append(f"core {c} not in symbols")
for k, s in S.items():
    if s["cls"] not in CLS:
        err.append(f"{k}: bad cls {s['cls']}")
    if not s["img"].startswith(("symbols/mulberry/", "symbols/egne/")):
        err.append(f"{k}: img outside mulberry/egne")
    if not os.path.exists(os.path.join(ROOT, s["img"])):
        err.append(f"{k}: missing image {s['img']}")
    if "to" in s and s["to"] not in B:
        err.append(f"{k}: to {s['to']} not a board")
for k, b in B.items():
    if len(b["cells"]) != b["cols"] * b["rows"]:
        err.append(f"board {k}: cells {len(b['cells'])} != {b['cols'] * b['rows']}")
    for c in b["cells"]:
        if c is not None and c not in S:
            err.append(f"board {k}: unknown symbol {c}")
v = json.load(open(os.path.join(ROOT, "data/veiledning.json"), encoding="utf-8"))
if len(v.get("faser", [])) != 6:
    err.append("veiledning: need 6 faser")
PRESET_KEYS = {"fase1-2", "fase3", "fase4", "fase5-6"}
for i, f in enumerate(v.get("faser", []), 1):
    for k in ("tittel", "mal", "unnga", "kriterium", "app"):
        if not str(f.get(k, "")).strip():
            err.append(f"veiledning fase {i}: {k} empty")
    if f.get("nr") != i:
        err.append(f"veiledning fase {i}: bad nr")
    if f.get("app") not in PRESET_KEYS:
        err.append(f"veiledning fase {i}: bad app preset")
    if not 3 <= len(f.get("slik", [])) <= 5 or not all(str(x).strip() for x in f.get("slik", [])):
        err.append(f"veiledning fase {i}: slik needs 3-5 non-empty steps")
for b in B:
    if not [x for x in v.get("fristelser", {}).get(b, []) if str(x).strip()]:
        err.append(f"veiledning: no fristelser for board {b}")
if not 8 <= len(v.get("tips", [])) <= 14:
    err.append("veiledning: need 8-14 tips")
ex = json.load(open(os.path.join(ROOT, "data/eksempeluke.json"), encoding="utf-8"))
if set(ex) != {"ukedag", "helg"}:
    err.append("eksempeluke: keys must be ukedag, helg")
for part, lst in ex.items():
    if not lst:
        err.append(f"eksempeluke {part}: empty")
    for st in lst:
        if st["sym"] not in S or "to" in S[st["sym"]]:
            err.append(f"eksempeluke {part}: bad sym {st['sym']}")
src = open(os.path.join(ROOT, "js/dagtavle-store.js"), encoding="utf-8").read()
if [m for m in re.findall(r'k: "(\w+)", navn', src)] != ["man", "tir", "ons", "tor", "fre", "lor", "son"]:
    err.append("dagtavle-store: weekday keys must be man..son")
r = json.load(open(os.path.join(ROOT, "data/ringer.json"), encoding="utf-8"))
ring_lists = {"r1": r["r1"], "r2": r["r2"], "hjorner": r["hjorner"], **{f"r3.{k}": l for k, l in r["r3"].items()}}
for name, lst in ring_lists.items():
    if not 1 <= len(lst) <= 8:
        err.append(f"ringer {name}: needs 1-8 words (at most 8 per ring)")
    if len(set(lst)) != len(lst):
        err.append(f"ringer {name}: duplicate word")
    for sym in lst:
        if sym not in S or "to" in S[sym]:
            err.append(f"ringer {name}: bad symbol {sym}")
if len(r["hjorner"]) != 4:
    err.append("ringer hjorner: needs exactly 4")
for k in r["r3"]:
    if k not in r["r2"]:
        err.append(f"ringer r3.{k}: not a word in r2")
paths = set()
for a in [None] + r["r1"]:
    for b in [None] + r["r2"]:
        for c in [None] + (r["r3"].get(b, []) if b else []):
            ids = [x for x in (a, b, c) if x]
            if ids:
                paths.add(" ".join(ids))
paths |= set(r["hjorner"])
rows = {}
lines = [l for l in open(os.path.join(ROOT, "data/setninger.tsv"), encoding="utf-8").read().split("\n") if l and not l.startswith("#")]
if lines[0].split("\t") != ["ord", "barnet", "appen sier", "struktur", "merknad"]:
    err.append("setninger.tsv: header must be ord, barnet, appen sier, struktur, merknad")
ROLES = {"S", "M", "V", "O", "A", "P", "I", "T"}
for line in lines[1:]:
    cols = line.split("\t")
    if len(cols) != 5:
        err.append(f"setninger.tsv: needs 5 columns: {line}")
        continue
    ord_, barnet, sier, struktur, _ = cols
    parts = [p.rsplit(":", 1) for p in struktur.split(" | ")]
    if any(len(p) != 2 or p[1] not in ROLES for p in parts):
        err.append(f"setninger.tsv: bad struktur «{struktur}» (ledd:rolle, roles {''.join(sorted(ROLES))})")
    elif " ".join(p[0] for p in parts) + sier[-1:] != sier:
        err.append(f"setninger.tsv: struktur «{struktur}» does not spell «{sier}»")
    if ord_ in rows:
        err.append(f"setninger.tsv: {ord_} twice")
    rows[ord_] = sier
    ids = ord_.split(" ")
    if any(i not in S for i in ids):
        err.append(f"setninger.tsv: unknown symbol in {ord_}")
    elif barnet != " ".join(S[i]["label"] for i in ids):
        err.append(f"setninger.tsv: «{barnet}» is not the labels of {ord_}")
    if not sier[:1].isupper() or sier[-1:] not in ".!?":
        err.append(f"setninger.tsv: «{sier}» must start with a capital and end with . ! or ?")
for p in sorted(paths - set(rows)):
    err.append(f"setninger.tsv: no sentence for ring path {p}")
lyd = json.load(open(os.path.join(ROOT, "data/lyd.json"), encoding="utf-8"))
for word in ("vil", "er", "har"):  # added by js/grammatikk.js
    if word not in lyd:
        err.append(f"lyd: no clip for «{word}»")
norm = lambda t: re.sub(r"\s+", " ", re.sub(r"[.,:;!?«»\"()]", " ", t.lower())).strip()  # as in js/speech.js
for sier in set(rows.values()):  # one clip per whole sentence, for its melody (tools/lydfiler.py)
    if norm(sier) not in lyd:
        err.append(f"lyd: no clip for the sentence «{sier}»")
    elif not os.path.exists(os.path.join(ROOT, lyd[norm(sier)])):
        err.append(f"lyd: missing file {lyd[norm(sier)]}")
print("OK" if not err else "\n".join(err))
sys.exit(1 if err else 0)
