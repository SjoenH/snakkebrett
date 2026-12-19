#!/bin/sh
# Review sheets (outside the repo): own symbols, and own feelings next to Mulberry's.
cd "$(dirname "$0")/.." || exit 1
mkdir -p /tmp/claude-1000
set --
for f in symbols/egne/*.svg; do
  n=$(basename "$f" .svg)
  magick -background white -density 300 "$f" -resize 160x160 -gravity center -extent 160x160 "/tmp/claude-1000/sb-e-$n.png"
  set -- "$@" -label "$n" "/tmp/claude-1000/sb-e-$n.png"
done
magick montage "$@" -background white -geometry 160x160+6+6 -tile 8x -pointsize 14 /tmp/claude-1000/snakkebrett-egne.png

M=/tmp/claude-1000/sb-mix.txt
for n in happy_man sad_man angry_man afraid_man; do echo "$n"; done > $M
python3 -I - >> $M <<'PY'
import random, os
names = sorted(f[:-4] for f in os.listdir("symbols/mulberry") if f.endswith(".svg"))
random.seed(1)
print("\n".join(random.sample(names, 10)))
PY
set --
for n in glad lei-meg sint redd; do set -- "$@" -label "egen $n" "/tmp/claude-1000/sb-e-$n.png"; done
while read -r n; do
  src="symbols/mulberry/$n.svg"
  [ -f "$src" ] || src=$(python3 -I -c "
import sys,urllib.request,urllib.parse
n=sys.argv[1]
open('/tmp/claude-1000/sb-m-'+n+'.svg','wb').write(urllib.request.urlopen('https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/fa94a93ca1b5357c0b6e0d9f8a81c426a1dfefdf/EN/'+urllib.parse.quote(n)+'.svg').read())
print('/tmp/claude-1000/sb-m-'+n+'.svg')" "$n")
  magick -background white -density 300 "$src" -resize 160x160 -gravity center -extent 160x160 "/tmp/claude-1000/sb-m-$n.png"
  set -- "$@" -label "mulberry $n" "/tmp/claude-1000/sb-m-$n.png"
done < $M
magick montage "$@" -background white -geometry 160x160+6+6 -tile 6x -pointsize 14 /tmp/claude-1000/snakkebrett-mix.png
echo /tmp/claude-1000/snakkebrett-egne.png /tmp/claude-1000/snakkebrett-mix.png
