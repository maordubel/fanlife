#!/usr/bin/env bash
# LIFE's jersey, made again from its bodies: cut, hung and left to fall (Blender's cloth), finished with a neck, packed.
#   JERSEY_WORK=<an empty folder outside the repository> BPY=<a python with bpy 4.2 and numpy> bash scripts/kits/jersey/build.sh
# strip.mjs and pack.mjs ask for @gltf-transform/{core,extensions,functions}, which the site does not ship: npm i --no-save first.
# Ten minutes on four cores. `seam.py <file.glb>` prints the pattern's outline, which `lib/kit/worn/paint.ts` (SEAM, HOLE) is measured from.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); : "${JERSEY_WORK:?}" "${BPY:?}"; export JERSEY_WORK BPY HERE; mkdir -p "$JERSEY_WORK"/{geo,out}
BODIES="look-hero-6 look-hta-pogi-8 look-hero-12 look-fan-teen-20s look-fan-man-20s"
O="$JERSEY_WORK/geo" node "$HERE/strip.mjs" $BODIES
one() { "$BPY" -u "$HERE/jersey.py" -- "$1" 1 50; for t in hi lite; do for n in crew vee polo; do "$BPY" -u "$HERE/finish.py" -- "$1" $n $t; done; done; }
export -f one; printf '%s\n' $BODIES | xargs -P 3 -I{} bash -c 'one {}'
node "$HERE/pack.mjs" "$JERSEY_WORK/out" "$HERE/../../../public/life/assets/jersey"
