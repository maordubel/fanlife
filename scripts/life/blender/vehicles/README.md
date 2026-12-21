# LIFE · vehicles and kerb pieces from Blender

The street's cars, buses, Athens' trolleybus, lamps, kiosks and bus shelters, built from code in Blender and baked so
that the realism is in the textures, not in the triangles. Nothing is downloaded: no model, no texture, no brand, no badge.

```
blender -b --factory-startup --python scripts/life/blender/vehicles/build.py -- --out /tmp/life-vehicles   # ~15 min on 4 CPU
node scripts/life/blender/vehicles/pack.mjs /tmp/life-vehicles                                            # -> public/life/vehicles/
blender -b --factory-startup --python scripts/life/blender/vehicles/preview.py -- --src /tmp/life-vehicles --out /tmp/sheet.png
```

`--quick` bakes at 256 px with few samples (a look in a minute and a half); `--nobake` only builds and counts triangles.
`pack.mjs` needs `gltfpack` (MIT; `npm i gltfpack` in a tools folder outside the repository, path in `GLTFPACK`) and `sharp`
(already in the app's dev tree). Blender 4.2 LTS; never commit its binary.

## What is built

| Piece | Used for | lod0 / lod1 triangles |
|---|---|---|
| `compact60` | parked, before 1975 (small rounded saloon of the sixties) | ≤ 460 / ≤ 200 |
| `saloon80`, `hatch80` | parked 1975–1994; `saloon80` also drives (traffic) | ≤ 460 / ≤ 200 |
| `saloon00`, `hatch00` | parked from 1995; `saloon00` drives | ≤ 460 / ≤ 200 |
| `van` | one parked car in ten, every era | ≤ 460 / ≤ 200 |
| `bus60`, `bus90` | the district's bus (Tel Aviv), before / from 1978 (windows with a cream belt and cant rail) | 1080 / 320 |
| `trolley` | the district's bus in Athens (the trolleybus with its poles) | 1080 / 320 |
| `lamp-old`, `lamp-new` | the pavement lamps' poles, before / from 1990 | ~85 / ~40 |
| `kiosk-ath`, `kiosk-tlv` | the kiosks' bodies and roofs (Athens' periptero, Tel Aviv's kiosk) | 40 / 24 |
| `shelter` | the bus shelters' frames (the glass back stays the district's transparent pane) | 94 / 47 |

The procedural car they replace was 484 triangles on a desk and 452 on a phone (four 12-sided wheels and four hubs alone
were 352). Era and town tables live in `lib/life/rush-render/look/kit.ts`.

## How a piece is made

1. **Low mesh**: a loft of 13-point cross-sections along the length (sill, rocker, flank, shoulder, belt, roof edge,
   crown), with wheel arches cut by raising the sill at the arch stations; glass, paint, trim and stripe are face
   materials. Kerb pieces are boxes and prisms.
2. **High copy** (bake source only): the same mesh bevelled, plus lamps, grilles, bumpers, plates, door seams and
   handles, mirrors, rims, bus doors and destination board, the kiosk's panels, the lamp's rings.
3. **UV**: smart project, islands packed into the piece's own cell of the pack's 1024 atlas.
4. **Bake** (Cycles, selected to active, the low mesh invisible to rays, a ground plane for contact shadow): diffuse
   colour, tangent normal, ambient occlusion, and two emission passes for the masks.
5. **Compose**: `albedo` = colour × occlusion (sRGB) with alpha = 1 − second paint; `orm` = R paint mask (1 paint,
   0.5 glass lit at night, 0 other), G roughness, B metalness; `normal`.
6. **LOD**: cars decimated to 460 (lod0) and 200 (lod1), other pieces to half, all sharing the atlas.
7. **Pack**: meshopt GLB (positions unquantised, node names kept) and WebP at 1024 and 512.

## In the game

`look/kit.ts` loads a pack once per visit (GLTFLoader + the MeshoptDecoder the app already ships), and `look/kitDress.ts`
swaps the district's procedural meshes for the pieces at the same instance boxes when they arrive; the colliders were
made from those boxes and do not move. A pack that fails leaves the procedural street. One material per pack draws
every piece; each car's paint is its instance colour, through the club's bans (`bannedColour`). The tail lenses are the
atlas's second paint (red only where the club's picture may show red, `#7b6662` otherwise), plates are plain light grey
(never Israel's yellow), the stop's plate is dark, and `tests/life-kit-vehicles.test.ts` scans the atlases for yellow.
Parked cars cast no sun shadow (the batch's contact mask and the baked occlusion ground them): drawing a 460-triangle car
into the shadow map again would cost more than the 118-triangle shell did there.
