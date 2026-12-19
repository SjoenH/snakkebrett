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
print("OK" if not err else "\n".join(err))
sys.exit(1 if err else 0)
