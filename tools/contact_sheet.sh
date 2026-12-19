#!/bin/sh
# Contact sheet of all symbols labelled with their Norwegian label (outside the repo).
cd "$(dirname "$0")/.." || exit 1
mkdir -p /tmp/claude-1000
python3 -I - <<'PY' > /tmp/claude-1000/sb-sheet-list.txt
import json
d = json.load(open("data/standard.json", encoding="utf-8"))
for k, s in d["symbols"].items():
    print(s["img"] + "\t" + s["label"] + " (" + k + ")")
PY
set --
while IFS="$(printf '\t')" read -r img label; do
  set -- "$@" -label "$label" "$img"
done < /tmp/claude-1000/sb-sheet-list.txt
magick montage "$@" -background white -geometry 150x150+6+6 -tile 10x -pointsize 14 \
  /tmp/claude-1000/snakkebrett-symbols.png
echo /tmp/claude-1000/snakkebrett-symbols.png
