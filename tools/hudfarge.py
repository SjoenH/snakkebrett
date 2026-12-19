#!/usr/bin/env python3
"""Make skin-tone variants of the symbols that show people.

For each tone it writes symbols/hud-<tone>/<set>/<name>.svg and data/hud.json
(the list of symbol images that have a variant). The app swaps the image path
when the adult picks that skin tone in settings.

Run:  python3 -I tools/hudfarge.py
Only symbols listed here are changed: Mulberry uses the same light colour for
food (pasta, biscuits), so we never recolour by colour alone.
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

TONES = {
    # skin, cheek, hair base, curl line
    "mork": {"skin": "#7a4a2e", "cheek": "#a8574a", "hair": "#16110f", "curl": "#4b3d35"},
}

# Mulberry: skin is #ffeec8 (some files also mark it with class="aac-skin-fill").
# Hair colours differ per file and are shared with food elsewhere, so list them per file.
MULBERRY = {
    "brush-teeth-to": ["#9c5b16"],
    "bubbles-blow": ["#9e5b16"],
    "dad-parent": ["#9e5c26"],
    "draw-to": [],
    "drink-to": ["#9c5b16"],
    "eat-to": ["#9e5c26"],
    "family": ["#9e5c26", "#f6cc4b"],  # #fbee34 here is a shirt
    "get-dressed-to": ["#9c5b16"],
    "give-to": [],
    "grandfather": ["#9e5c26", "#fbee34"],  # grandpa keeps grey hair
    "grandmother": ["#9e5c26", "#fbee34"],  # grandma keeps grey hair
    "hello": ["#9c5c25"],
    "help-to": [],
    "look-to": [],
    "mum-parent": ["#fbee34"],  # #ffffc2 is the circle background
    "open-to": [],
    "outside": [],
    "play-to": [],
    "read-book-to": [],
    "sister": ["#fbee34"],
    "sleep-on-side-to": [],
    "teacher-1a": ["#9c5c25"],
    "tickle-to": [],
    "toilet-go-to-the": [],
    "walk-to": [],
    "want-to": [],
    "wash-hands-to": [],
}
MULBERRY_SKIN = ["#ffeec8"]
MULBERRY_CHEEK = ["#ee947d", "#f0947d"]

# Own symbols: skin #f6cc9b, hair #6b4423 (adult in besok: #4a3018), cheeks #f4a58f.
EGNE = ["akebrett", "besok", "flyverdress", "glad", "ha-det", "ikke-liker", "jeg", "lei-meg",
        "liker", "redd", "sint", "trott", "tur", "venn", "vil-ha", "vondt"]
EGNE_SKIN = ["#f6cc9b"]
EGNE_HAIR = ["#6b4423", "#4a3018"]
EGNE_CHEEK = ["#f4a58f"]


def view_size(svg):
    m = re.search(r'viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)', svg)
    return float(m.group(1)) if m else 100.0


def curl_pattern(size, tone):
    """Tight black curls: rows of small loops on a near-black base."""
    s = size / 26  # one curl cell
    r = s * 0.32
    w = s * 0.14
    return (f'<defs><pattern id="hud-krll" patternUnits="userSpaceOnUse" width="{s:.2f}" height="{s:.2f}">'
            f'<rect width="{s:.2f}" height="{s:.2f}" fill="{tone["hair"]}"/>'
            f'<circle cx="{s*0.25:.2f}" cy="{s*0.3:.2f}" r="{r:.2f}" fill="none" stroke="{tone["curl"]}" stroke-width="{w:.2f}"/>'
            f'<circle cx="{s*0.75:.2f}" cy="{s*0.8:.2f}" r="{r:.2f}" fill="none" stroke="{tone["curl"]}" stroke-width="{w:.2f}"/>'
            f'</pattern></defs>')


def swap(svg, colours, new):
    for c in colours:
        svg = re.sub(re.escape(c), new, svg, flags=re.I)
    return svg


def make(svg, skin, hair, cheek, tone):
    svg = swap(svg, skin, tone["skin"])
    svg = swap(svg, cheek, tone["cheek"])
    if hair:
        svg = swap(svg, hair, "url(#hud-krll)")
        # attributes and inline styles both: fill="url(#hud-krll)" / fill:url(#hud-krll)
        svg = re.sub(r"(<svg\b[^>]*>)", lambda m: m.group(1) + curl_pattern(view_size(svg), tone), svg, count=1)
    return svg


def make_venn(svg, tone):
    """Two children: only the first (left) child and their arm change; the friend stays as drawn."""
    second = svg.index('<g transform="translate(33')
    end_second = svg.index("</g>", second) + 4
    first = make(svg[:second], EGNE_SKIN, EGNE_HAIR, EGNE_CHEEK, tone)
    rest = svg[end_second:]
    rest = rest.replace('stroke="#f6cc9b"', f'stroke="{tone["skin"]}"', 1)  # left child's arm
    rest = rest.replace('<circle cx="50" cy="67" r="4" fill="#f6cc9b"/>', f'<circle cx="50" cy="67" r="4" fill="{tone["skin"]}"/>')
    return first + svg[second:end_second] + rest


def main():
    listed = {}
    for tone_name, tone in TONES.items():
        for setname, names, skin, cheek in (("mulberry", MULBERRY, MULBERRY_SKIN, MULBERRY_CHEEK),
                                            ("egne", EGNE, EGNE_SKIN, EGNE_CHEEK)):
            out_dir = os.path.join(ROOT, "symbols", f"hud-{tone_name}", setname)
            os.makedirs(out_dir, exist_ok=True)
            for name in names:
                src = os.path.join(ROOT, "symbols", setname, name + ".svg")
                if not os.path.exists(src):
                    raise SystemExit(f"mangler {src}")
                hair = MULBERRY[name] if setname == "mulberry" else EGNE_HAIR
                text = open(src, encoding="utf-8").read()
                svg = make_venn(text, tone) if (setname, name) == ("egne", "venn") else make(text, skin, hair, cheek, tone)
                with open(os.path.join(out_dir, name + ".svg"), "w", encoding="utf-8") as f:
                    f.write(svg)
                listed.setdefault(tone_name, []).append(f"symbols/{setname}/{name}.svg")
    with open(os.path.join(ROOT, "data", "hud.json"), "w", encoding="utf-8") as f:
        json.dump({k: sorted(v) for k, v in listed.items()}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print({k: len(v) for k, v in listed.items()})


if __name__ == "__main__":
    main()
