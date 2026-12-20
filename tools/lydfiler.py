#!/usr/bin/env python3
"""Make the recorded Norwegian voice: one MP3 per word, animal sound and fixed phrase.

Writes lyd/<slug>.mp3 and data/lyd.json ({normalised phrase: "lyd/<slug>.mp3"}).
js/speech.js plays these instead of the device voice, and builds sentences
from them (longest phrase first). Anything not covered falls back to the device voice.

Needs Piper (pip install piper-tts, in a venv) and ffmpeg. The voice is
no_NO-talesyntese-medium from rhasspy/piper-voices (model MIT, trained on the
CC0 Talesyntese dataset from Språkbanken, Nasjonalbiblioteket):
  https://huggingface.co/rhasspy/piper-voices/tree/main/no/no_NO/talesyntese/medium

Run:  <venv>/bin/python tools/lydfiler.py <path to no_NO-talesyntese-medium.onnx>
"""
import json, os, re, subprocess, sys, tempfile, wave

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

# Phrases the app says besides the symbol words (js/dagtavle-vis.js, js/firstthen.js, js/settingsui.js),
# and the grammar words js/grammatikk.js adds when it says a sentence.
FASTE = ["nå", "så", "først", "ferdig med", "dagen er ferdig", "hei, dette er Snakkebrett", "vil", "er", "har"]


def norm(text):
    """Must match norm() in js/speech.js."""
    return re.sub(r"\s+", " ", re.sub(r"[.,:;!?«»\"()]", " ", text.lower())).strip()


def slug(text):
    t = norm(text)
    for a, b in (("æ", "ae"), ("ø", "o"), ("å", "a")):
        t = t.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-") or "x"


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    try:  # only needed here; the package was renamed in piper 1.9
        from piper_tts import PiperVoice
    except ImportError:
        from piper import PiperVoice

    voice = PiperVoice.load(sys.argv[1])
    std = json.load(open(os.path.join(ROOT, "data", "standard.json"), encoding="utf-8"))

    texts = {}  # normalised -> text to speak
    for s in std["symbols"].values():
        label = s["label"]
        texts.setdefault(norm(label), label)
        if s.get("sound"):
            t = f"{label}. {s['sound']}."
            texts.setdefault(norm(t), t)
    for t in FASTE:
        texts.setdefault(norm(t), t)
    # the sentences the rings say (data/setninger.tsv): each whole, so it has sentence melody, and each word on its
    # own, so a sentence the file doesn't have still never falls back to the device voice
    with open(os.path.join(ROOT, "data", "setninger.tsv"), encoding="utf-8") as f:
        for line in f.read().split("\n")[1:]:
            if line and not line.startswith(("#", "ord\t")):
                sentence = line.split("\t")[2]
                texts.setdefault(norm(sentence), sentence)
                for word in norm(sentence).split():
                    texts.setdefault(word, word)

    out_dir = os.path.join(ROOT, "lyd")
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        if f.endswith(".mp3"):
            os.remove(os.path.join(out_dir, f))
    mapping, used = {}, set()
    with tempfile.TemporaryDirectory() as tmp:
        for key in sorted(texts):
            name = slug(key)
            while name in used:
                name += "-2"
            used.add(name)
            wav = os.path.join(tmp, name + ".wav")
            with wave.open(wav, "wb") as w:
                voice.synthesize_wav(texts[key], w)
            mp3 = os.path.join(out_dir, name + ".mp3")
            # trim silence at both ends so sentences built from clips flow
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af",
                            "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
                            "-ac", "1", "-b:a", "48k", mp3], check=True)
            mapping[key] = f"lyd/{name}.mp3"
    with open(os.path.join(ROOT, "data", "lyd.json"), "w", encoding="utf-8") as f:
        json.dump(mapping, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    print(len(mapping), "lydfiler")


if __name__ == "__main__":
    main()
