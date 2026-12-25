# LIFE · the rooms' Blender kit

The family's flat and the three ways in to a stand, modelled at real scale in headless Blender and baked. The work follows
the imported pack (rule life-blender-skills-pack): `blender-director`, then `archviz` (real scale), `realistic-style`
and its PBR values, `materials`/`texture-workflow` (CC0 sets), `lighting` (motivated lights only: the sky through the
openings and the game's own lamps), `lod-pipeline` (LOD0 desk, LOD1 phone), `set-dressing` (the football corner, the
kitchen run) and `qa-review` (`preview.py`).

| Asset | Where it lands | LOD0 (desk) | LOD1 (phone) |
|---|---|---|---|
| `flat-il` | the flat in Tel Aviv, Haifa, Petah Tikva (`look/home.ts`) | ~12k tris, 23 draws, bake 1024 | ~3.4k tris, 8 draws, bake 512 |
| `flat-gr` | the flat in Athens | the same, louvred leaves for the trisol | the same |
| `way-old`, `way-leo`, `way-new` | the way in to a stand: turnstile, stairs up, mouth (`look/wayIn.ts`, numbers in `hood/places/wayIn.ts`); `ultras.*` only through the ultras' gate | 5.5k to 7.7k tris, bake 1024 | 1.8k to 2.7k tris, 7 to 9 draws, bake 512 |

Each room is modelled in the plan's own frame (`lib/life/hood/places/home.ts`, `stand.ts`) and only where the plan
already has a thing, so no collision moves. It is one mesh whose material slots are `<group>.<surface>`. It has two UVs:
metres for the CC0 sets, and a packed atlas for the bake. After the bake it is cut by material, so a GLB holds one mesh
per surface and no textures. The game (`look/roomKit.ts`) lays the CC0 WebP sets by name and multiplies in the bake as
`aoMap` (channel 1). The bake is grey light: no colour, so no yellow. `hang.*` hangs on the cut walls and goes with them
while the one lens films.

## Rebuild

```bash
S=/tmp/rooms; mkdir -p $S/acg $S/ph $S/bake
# 1. CC0 sources (only the JPG maps are read; never open a .blend from a zip)
for id in Tiles040 Terrazzo005 Tiles107 Concrete031 Concrete034; do
  curl -sSL -o $S/$id.zip "https://ambientcg.com/get?file=${id}_1K-JPG.zip" && mkdir -p $S/acg/$id && unzip -oq $S/$id.zip -d $S/acg/$id '*.jpg'; done
# Poly Haven: the file list from its API (api.polyhaven.com/files/<id>), the 1k JPGs and the 1k HDRI
python3 scripts/life/blender/rooms/fetch_polyhaven.py $S/ph wood_cabinet_worn_long kloofendal_48d_partly_cloudy_puresky
# 2. build and bake (Cycles CPU; --px 256 --samples 8 for a look)
H=$S/ph/kloofendal_48d_partly_cloudy_puresky_1k.hdr
for t in il gr; do
  blender -b --factory-startup --python scripts/life/blender/rooms/flat.py -- --town $t --lod 0 --px 1024 --samples 256 --out $S/bake --hdri $H
  blender -b --factory-startup --python scripts/life/blender/rooms/flat.py -- --town $t --lod 1 --px 512 --samples 96 --out $S/bake --hdri $H; done
for w in old leo new; do
  blender -b --factory-startup --python scripts/life/blender/rooms/wayin.py -- --style $w --lod 0 --px 1024 --samples 96 --out $S/bake
  blender -b --factory-startup --python scripts/life/blender/rooms/wayin.py -- --style $w --lod 1 --px 512 --samples 64 --out $S/bake; done
# 3. pack: GLBs, bakes and CC0 sets as WebP into public/life/blender/rooms/, with manifest.json
python3 scripts/life/blender/rooms/pack.py $S/bake $S/acg $S/ph
# (only the models of $S/bake, beside what is there)
python3 scripts/life/blender/rooms/pack.py $S/bake - - --assets
# (only some CC0 sets, no bake: `-` for the bake and the sets by name)
python3 scripts/life/blender/rooms/pack.py - $S/acg $S/ph parquet oak
# 4. look and check
blender -b --factory-startup --python scripts/life/blender/rooms/preview.py -- --glb $S/bake/flat-il-lod0.glb --light $S/bake/flat-il-lod0-light.png --out $S/flat.png
npx vitest run tests/life-rooms-kit.test.ts && npm run assets:provenance
```

The Poly Haven fetch uses the API technique of github.com/kevinbadi/blender-skills (`polyhaven-texture-apply`,
`polyhaven-studio-setup`), whose import the owner approved on 22.12.2026. Every source's page, download and licence, and
every file's size and hash, are in `public/life/blender/rooms/manifest.json`.
