# LIFE · the grounds' Blender kit

Realism for Bloomfield and Leoforos from Blender, inside the phone's budget (rule life-day-and-weight): the walls the
district already draws from the real outlines keep their geometry; Blender builds each surface as real relief with real
CC0 materials and bakes it onto them. The floodlight head is a model in place of its box. **No new triangle on a wall
and no new draw call.**

| Asset | Where it lands (look/district.ts) | Tile |
|---|---|---|
| `tlv-wall`, `tlv-wall-old` | every Tel Aviv block (`district-buildings`), weathered before 2000 | 16 × 6.2 m |
| `ath-wall`, `ath-wall-old` | every Athens block, the same | 16 × 6.2 m |
| `ac-unit` | the split units hung beside the street's own windows (`district-facade-units`, one draw) | 0.8 × 0.55 m |
| `bloom-skin` | Bloomfield from 2020, the punched light cladding: round holes on a staggered grid (18 cm pitch; 30 cm on the phone), a halftone by hole size from the foot of each panel to its top, the stand in shade behind | 6 m |
| `bloom-frame` | Bloomfield 2019, the bare rebuilt frame (`district-ground-frame`) | 6 m |
| `terrace-soffit` | both old grounds, the terrace underside over the pavement (`district-ground-underside`) | 6 m |
| `leoforos-wall` | Leoforos, the stand's back on Alexandras (`district-ground-wall`) | 12 m |
| `floodlight-head` | every floodlight head (`district-ground-floodlights`): LOD0 desk, LOD1 phone at the box's 12 triangles | unit box |

**The facade tile** is four 4 m bays by two 3.1 m storeys, the game's storey, so its slab bands sit where the game hangs
its windows. The bays differ, and each building starts at its own bay and storey by a hash of its id (eight starts,
`facadeOffset`): the offset is in the wall's own UVs, so it costs nothing. No window and no air-conditioner is baked:
the game draws its panes, and hangs a unit beside about one window in five (never on a blank wall or the ground floor).
Every tile keeps one plain patch (`ROOF_X`, `ROOF_Z`); the roofs read that one texel, so a roof is its block's plaster.

Baked: albedo × ambient occlusion (sky occlusion only, no sun) and a tangent-space normal map (OpenGL). No light
direction is baked, so the game's hours and its approved dusk (lib/hood/daylight.ts) light it like everything else.
The Bloomfield surfaces are the era's (groundEra.ts): THE WORKER's own plates on the old Bloomfield wall and pillars
are not replaced (rule life-worker-art).

## Rebuild

```bash
# 1. the CC0 sets (ambientCG, CC0 1.0): only the JPG maps are read; never open the .blend files in the zips
mkdir -p /tmp/acg && cd /tmp/acg
for id in Concrete034 Concrete044B Plaster003 PaintedPlaster017 Metal049A; do
  curl -sSL -o $id.zip "https://ambientcg.com/get?file=${id}_1K-JPG.zip" && mkdir -p $id && unzip -oq $id.zip -d $id
done
# 2. build and bake (Cycles CPU, about an hour for everything at 1024 px / 40 samples; --px 256 --samples 8 for a look)
blender -b --factory-startup --python scripts/life/blender/ground_kit.py -- --acg /tmp/acg --out /tmp/life-blender
# 3. pack: WebP 1024 (desk) and 512 (phone), the GLBs, public/life/blender/manifest.json with sources and sizes;
#    several bake folders may be given, the last one that has a tile wins; a byte-identical file is written once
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

Modelled near-camera pieces for what defines each type, with the baked tile for distance: Tel Aviv's continuous and
rounded balconies, thermometer stair windows, pilotis, trissim shutters; Athens' cantilevered balcony slabs with railings
and tente awnings; roof clutter (solar heaters and tanks in Tel Aviv, parapets in Athens).
