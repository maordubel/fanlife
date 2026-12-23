#!/usr/bin/env bash
# LIFE · build the people's high tier: every shipped body (or the ids given) → public/life/assets/cast/<id>-hi.glb
#   BLENDER=<blender 4.2> MH_SKINS=<makehuman_system_assets/skins> GT=<dir with @gltf-transform installed> \
#     bash scripts/life/blender/characters/build-hi.sh [id ...]
# MH_SKINS: unzip makehuman_system_assets_cc0.zip (scripts/life/assets/packs.txt, CC0) and point at its skins/ folder.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../../../.." && pwd)"
: "${BLENDER:?}" "${MH_SKINS:?}" "${GT:?}"
WORK="${HI_WORK:-$(mktemp -d)}"; CAST="$ROOT/public/life/assets/cast"
ids=("$@"); [ ${#ids[@]} -gt 0 ] || ids=($(cd "$CAST" && ls *.glb | grep -vE -- '-(lod1|hi)\.glb$' | sed 's/\.glb$//'))
cp "$HERE/pack-hi.mjs" "$HERE/slim-hi.mjs" "$GT/"
for id in "${ids[@]}"; do
  [ -s "$CAST/$id-hi.glb" ] && [ -z "${HI_FORCE:-}" ] && { echo "skip $id"; continue; }
  node "$HERE/unpack.mjs" "$CAST/$id.glb" "$WORK/$id.raw.glb"
  "$BLENDER" -b --factory-startup --python-exit-code 1 -P "$HERE/hi_tier.py" -- "$WORK/$id.raw.glb" "$WORK/$id-hi.glb" \
      --skins "$MH_SKINS" --size "${HI_SIZE:-1024}" --samples "${HI_SAMPLES:-16}" 2>&1 | grep -E '^\[hi\]|Error|Traceback' || true
  [ -s "$WORK/$id-hi.glb" ] || { echo "::error::$id failed"; continue; }
  (cd "$GT" && node pack-hi.mjs "$WORK/$id-hi.glb" "$CAST/$id-hi.glb" && node slim-hi.mjs "$CAST/$id-hi.glb")
  rm -f "$WORK/$id.raw.glb" "$WORK/$id-hi.glb"
done
