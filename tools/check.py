#!/usr/bin/env python3
"""Validate data/standard.json."""
import json, os, sys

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
if not 8 <= len(v.get("tips", [])) <= 10:
    err.append("veiledning: need 8-10 tips")
print("OK" if not err else "\n".join(err))
sys.exit(1 if err else 0)
