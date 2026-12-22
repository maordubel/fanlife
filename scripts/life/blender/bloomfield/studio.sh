#!/bin/bash
# The whole build on the studio's machine (docs/life/STUDIO.md): bake, model, pack, and three pictures. Everything lands in $OUT.
set -euo pipefail
D=scripts/life/blender/bloomfield; T=/tmp/work/trim; B=/tmp/work/build; mkdir -p "$T" "$B" "$OUT/pictures"
sudo apt-get install -y -qq fonts-dejavu-core >/dev/null; pip install -q --break-system-packages pillow numpy
for a in Concrete034 Concrete044B PaintedPlaster017 Metal049A; do curl -sSfL "https://ambientcg.com/get?file=${a}_1K-JPG.zip" -o /tmp/$a.zip; mkdir -p "$SRC/$a"; unzip -qo /tmp/$a.zip '*.jpg' -d "$SRC/$a"; done
python3 $D/cutout.py $T; python3 $D/life.py $T
blender -b --factory-startup -t 0 -P $D/trim.py -- "$SRC" $T --px 2048 --samples 32 | grep -E "BAND|TRIM|Error|Trace"
[ -f $T/trim-orm.png ]
python3 $D/rows.py; blender -b --factory-startup -t 0 -P $D/build.py -- $B --rays 40 | grep -vE "^Fra"
mkdir -p /tmp/tools && (cd /tmp/tools && npm init -y >/dev/null && npm i --no-audit --no-fund gltfpack sharp >/dev/null); ln -sfn /tmp/tools/node_modules node_modules
GLTFPACK=/tmp/tools/node_modules/.bin/gltfpack node $D/pack.mjs $B $T
cp -r public/life/bloomfield "$OUT/packed"; cp $T/day.png "$OUT/pictures/"; cp lib/life/hood/bloomfield/day.json lib/life/hood/bloomfield/rails.json lib/life/hood/bloomfield/rows.json "$OUT/"; cp $T/trim-color.png "$OUT/pictures/"
R() { blender -b --factory-startup -t 0 -P $D/render_pairs.py -- "$OUT/pictures" --trim $T --samples 40 "$@" | grep -E "Error|Trace|TRIS" || true; }
R --eye gate7 --era terrace --rails white; R --eye street --era terrace --rails red; R --eye terrace --era terrace --day; R --eye gate7-day --era terrace --rails white --day; R --eye gate7-front --era terrace --rails white --day; R --eye ultras --era terrace --day --wide --no-tall; R --eye family --era terrace --day --wide --no-tall
