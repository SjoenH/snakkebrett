#!/usr/bin/env python3
"""Fetch Mulberry symbols (CC BY-SA 4.0) and link own symbols for tools/ordliste.json and write data/standard.json."""
import json, os, re, sys, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLS, ROWS = 5, 4
CORE_IDS = ["jeg", "vil-ha", "mer", "ferdig", "hjelp", "stopp", "ja", "nei"]
TITLES = {"hjem": "Hjem", "mat": "Mat", "drikke": "Drikke", "leke": "Leke", "dyr": "Dyr",
          "folelser": "Følelser", "stell": "Stell", "folk": "Folk", "steder": "Steder"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "snakkebrett-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


MULBERRY = ("https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/"
            "fa94a93ca1b5357c0b6e0d9f8a81c426a1dfefdf/EN/")


def safe(stem):
    t = stem.lower().replace("_,_to", "-to")
    t = re.sub(r"[^a-z0-9-]", "-", t)
    return re.sub(r"-+", "-", t)


def resolve(e):
    """Return the relative image path for an ordliste entry, downloading if needed."""
    kind, name = e["src"].split(":", 1)
    if kind == "egen":
        rel = f"symbols/egne/{name}.svg"
        return rel if os.path.exists(os.path.join(ROOT, rel)) else None
    rel = f"symbols/mulberry/{safe(name)}.svg"
    f = os.path.join(ROOT, rel)
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        try:
            open(f, "wb").write(get(MULBERRY + urllib.parse.quote(name) + ".svg"))
        except Exception:
            return None
    return rel


def main():
    words = json.load(open(os.path.join(ROOT, "tools/ordliste.json"), encoding="utf-8"))
    symbols, boards, misses, table = {}, {}, [], []
    for e in words:
        rel = resolve(e)
        if not rel:
            misses.append(e["id"])
            continue
        table.append((e["id"], rel))
        s = {"label": e["label"], "img": rel, "cls": e["cls"]}
        if e.get("sound"):
            s["sound"] = e["sound"]
        if e.get("to"):
            s["to"] = e["to"]
        symbols[e["id"]] = s
        if e["board"] not in ("core", "_"):
            boards.setdefault(e["board"], []).append(e["id"])
        for b in e.get("also", []):
            boards.setdefault(b, []).append(e["id"])
    out_boards = {}
    for b, ids in boards.items():
        cells = ids if b == "hjem" else ["tilbake"] + ids
        if len(cells) > COLS * ROWS:
            sys.exit(f"board {b} has too many cells: {len(cells)}")
        cells += [None] * (COLS * ROWS - len(cells))
        out_boards[b] = {"title": TITLES[b], "cols": COLS, "rows": ROWS, "cells": cells}
    out = {"schema": 1, "home": "hjem", "core": CORE_IDS, "symbols": symbols, "boards": out_boards}
    json.dump(out, open(os.path.join(ROOT, "data/standard.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    for i, a in table:
        print(f"{i:16} -> {a}")
    if misses:
        print("MISSES:", ", ".join(misses))
        sys.exit(1)


main()
