#!/usr/bin/env python3
"""Fetch ARASAAC pictograms for tools/ordliste.json and write data/standard.json."""
import json, os, sys, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://api.arasaac.org/v1/pictograms/"
COLS, ROWS = 5, 4
CORE_IDS = ["jeg", "vil-ha", "mer", "ferdig", "hjelp", "stopp", "ja", "nei"]
TITLES = {"hjem": "Hjem", "mat": "Mat", "drikke": "Drikke", "leke": "Leke", "dyr": "Dyr",
          "folelser": "Følelser", "stell": "Stell", "folk": "Folk", "steder": "Steder"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "snakkebrett-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def first_id(path):
    try:
        data = json.loads(get(API + path))
    except Exception:
        return None
    return data[0]["_id"] if isinstance(data, list) and data else None


def lookup(e):
    if e.get("aid"):
        return e["aid"]
    q = urllib.parse.quote(e["search"])
    for p in (f"nb/bestsearch/{q}", f"nb/search/{q}"):
        i = first_id(p)
        if i:
            return i
    if e.get("en"):
        return first_id("en/bestsearch/" + urllib.parse.quote(e["en"]))
    return None


def main():
    words = json.load(open(os.path.join(ROOT, "tools/ordliste.json"), encoding="utf-8"))
    os.makedirs(os.path.join(ROOT, "symbols"), exist_ok=True)
    symbols, boards, misses, table = {}, {}, [], []
    for e in words:
        aid = lookup(e)
        if not aid:
            misses.append(e["id"])
            continue
        f = os.path.join(ROOT, "symbols", f"{aid}.png")
        if not os.path.exists(f):
            try:
                open(f, "wb").write(get(f"https://static.arasaac.org/pictograms/{aid}/{aid}_300.png"))
            except Exception:
                misses.append(e["id"] + " (download)")
                continue
        table.append((e["id"], aid))
        s = {"label": e["label"], "img": f"symbols/{aid}.png", "cls": e["cls"]}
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
