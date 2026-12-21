# LIFE · the grounds' Blender kit

Realism for Bloomfield and Leoforos from Blender, inside the phone's budget (rule life-day-and-weight): the walls the
district already draws from the real outlines keep their geometry; Blender builds each surface as real relief with real
CC0 materials and bakes it onto them. The floodlight head is a model in place of its box. **No new triangle on a wall
and no new draw call.**

| Asset | Where it lands (look/district.ts) | Tile |
|---|---|---|
| `bloom-skin` | Bloomfield from 2020, the punched white cladding (`district-ground-skin`, `district-ground-east-tier`) | 6 m |
| `bloom-frame` | Bloomfield 2019, the bare rebuilt frame (`district-ground-frame`) | 6 m |
| `terrace-soffit` | both old grounds, the terrace underside over the pavement (`district-ground-underside`) | 6 m |
| `leoforos-wall` | Leoforos, the stand's back on Alexandras (`district-ground-wall`) | 4 m |
| `floodlight-head` | every floodlight head, masts and trusses (`district-ground-floodlights`), LOD0 desk, LOD1 phone | unit box |

Baked: albedo × ambient occlusion (sky occlusion only, no sun) and a tangent-space normal map (OpenGL). No light
direction is baked, so the game's hours and its approved dusk (lib/hood/daylight.ts) light it like everything else.
The Bloomfield surfaces are the era's (groundEra.ts): THE WORKER's own plates on the old Bloomfield wall and pillars
are not replaced (rule life-worker-art).

## Rebuild

```bash
# 1. the CC0 sets (ambientCG, CC0 1.0): only the JPG maps are read; never open the .blend files in the zips
mkdir -p /tmp/acg && cd /tmp/acg
for id in Concrete034 Concrete044B Plaster003 Metal049A; do
  curl -sSL -o $id.zip "https://ambientcg.com/get?file=${id}_1K-JPG.zip" && mkdir -p $id && unzip -oq $id.zip -d $id
done
# 2. build and bake (Cycles CPU, about 25 min for all four at 1024 px / 64 samples; --px 256 --samples 8 for a look)
blender -b --factory-startup --python scripts/life/blender/ground_kit.py -- --acg /tmp/acg --out /tmp/life-blender
# 3. pack: WebP 1024 (desk) and 512 (phone), the GLBs, public/life/blender/manifest.json with sources and sizes
python3 scripts/life/blender/pack.py /tmp/life-blender
# 4. check
npx vitest run tests/life-blender-kit.test.ts
```

`--only bloom-skin,heads` rebuilds a part. The manifest is the record of every source (page, download, licence) and
every file's size; `tests/life-blender-kit.test.ts` refuses a non-CC0 source, a missing file, a texture over 1024 px,
an over-size kit, and yellow baked into a surface.

## Formats

WebP textures and plain GLB (a few KB): both decode with what the app already ships (TextureLoader, GLTFLoader). No
KTX2 or Draco decoder is added.

## Next

The facade kit (Tel Aviv Bauhaus and 1950s–80s blocks, Athens polykatoikia) goes the same way: tiles built and baked
here, hooked where the district takes its facade textures, the placement left as it is.
