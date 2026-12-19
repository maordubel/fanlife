# Import register — ready-made tools, assets and data

Rule: `docs/rules/import-first.md`. One row per thing checked. Status: **in use** · **next** (approved candidate, licence-checked shortlist) · **candidate** (not yet verified) · **rejected** (with reason). Update this file in the same PR that adopts or rejects something. Candidate rows come from the LIFE master bible (`docs/life/master-bible/…`) unless noted; their licences are to be verified at the pinned version before use.

## In use (18.12.2026)
| What | Where | Licence | Notes |
|---|---|---|---|
| three r169 + `three/examples/jsm` | runtime | MIT | SkeletonUtils (human, kit, crowd), MeshoptDecoder (props) |
| Phaser 3.90 | mini-games | MIT | |
| glTF Transform + meshopt | `scripts/life/props/build.mjs`, `scripts/life/assets/ual-retarget.mjs` | MIT | offline GLB pipeline |
| Quaternius Universal Animation Library v3.0 | `public/life/.../clips/ual.glb` | CC0 | retargeted offline (PR #819) |
| Poly Haven models and textures | rooms and streets: 135 pieces (43 in #817, 92 more on 18.12.2026: kitchen, living room, his room, kiosk and club counters, offices, the district's air-conditioners, bins, bags, cabinets, manholes, planters, stools), city surfaces (#816) | CC0 | `scripts/life/props/fetch.mjs` + `build.mjs`; provenance row per file in `public/life/props/manifest.json`; street pieces instanced (`instanceProp`) |
| MakeHuman / MPFB2 pipeline | GitHub Actions cast build | tool GPL, output CC0 | offline only |
| Kokoro-82M voices | `life-voice.yml`, `public/life/vo` | Apache-2.0 | rendered in CI |
| OpenStreetMap (Overpass extract) | LIFE districts and localStreet.ts way names and generic shop categories from both checked-in OSM extracts | ODbL | credited on `/credits` (City maps shelf, read from each district file) |
| Tel Aviv-Yafo GIS layers 513 / 574 | `scripts/life/city/tlv-gis.mjs` | municipal terms: verify redistribution | method after krasun/isometricworld (MIT) |
| Microsoft ML footprints via Overture | city | ODbL | heights fallback by quarter |
| Khronos glTF Validator (`gltf-validator`) | `npm run life:glb-check`, test `life-glb-valid` | Apache-2.0 | all 130 LIFE GLBs in ~3 s; 12 known errors listed in `content/manual/glb-known-issues.json` |
| esbuild + Playwright Chromium (SwiftShader) | `scripts/life/city/bench.mjs` | MIT / Apache-2.0 | already in devDependencies; city bench in ~1 min |
| Owner's LIFE brand kit (brush wordmark, red brush stroke, stacked LIFE arrow) | `public/life/ui/` (pause mark, speaker's name and banners as masks, destination arrow over the target) | the owner's own art | cut from his sheets 18.12.2026; pictures carry no words, every label stays live text |

## Next (highest value first)
| What | Use | Gap it closes | Licence |
|---|---|---|---|
| three r169 `CCDIKSolver` | foot IK on stairs and slopes, hand on cup/door/rail | open since #819 | MIT, already installed |
| Rhubarb Lip Sync (offline) | visemes from the Kokoro lines into JSON | lip sync | MIT (verify release) |
| three r169 `LUTPass` + CC0/MIT `.cube` LUTs | era grading 80s/90s/00s | era look, one pass | MIT |
| three r169 `DecalGeometry` | grime, stickers, period signs | rooms and street wear | MIT |
| ambientCG materials | plaster, terrazzo, asphalt, Formica, fabric | rooms and pavements | CC0 |
| Copernicus GLO-30 DEM (OpenTopography) | Athens terrain | Athens is flat today | Copernicus terms, free |
| Overture `overturemaps-py` (offline) | heights/floors where populated | Athens heights | CLI MIT, data ODbL |
| streets-gl modules (copied, with notice) | straight-skeleton roofs, road markings | flat roofs | MIT, unmaintained: copy, do not depend |
| OSM2World (offline) | landmark base meshes (Jaffa clock tower, old Bloomfield block) | landmark silhouettes | MIT at current version (verify) |
| Freesound (CC0 filter only) | room tone, doors, footsteps per floor | room sound | CC0 per item |

## Candidates (verify before adopting)
three-mesh-bvh (MIT, only if raycasts measure costly) · recast-navigation-js (MIT, offline navmesh) · Yuka (MIT, NPC steering) · TalkingHead (MIT, borrow gaze/blink ideas only) · Basis Universal / KTX2 (Apache-2.0) · Troika text (MIT, only if canvas text fails) · pmndrs/postprocessing (zlib, only if r169 passes are not enough) · MediaPipe (Apache-2.0, offline capture with consent) · Mesh2Motion (per repo) · BlenderGIS (GPL tool, offline only) · OSMnx (MIT, offline) · Proj4js (MIT) · Earcut (ISC).

## Rejected
| What | Why |
|---|---|
| athensgis.gr layers | refuses requests from outside its site (referer check); redistribution terms unverified |
| Handoff ZIP GLBs (17.12) | box prototypes; rooms already richer |
| Kenney packs (kenney.nl, GitHub mirrors) | 18.12.2026: kenney.nl refuses automated downloads (403); mirrors re-host without a pinned licence file. Poly Haven covered the same street and room list in CC0 with a live API |
| Quaternius packs | 18.12.2026: downloads go through third-party hosts with no API; the same pieces came from Poly Haven |
| KhronosGroup glTF-Sample-Assets, three.js example models | test and demo models, licences mixed per model (many CC-BY), no period street or home pieces |
| Poly Haven heavy pieces (games console, round bar chair, worn football, plastic crate, big potted plant, filing drawers, camcorder, 8 mm projector, hand truck, café set) | their UV seams keep them above 3,200 triangles after simplification; lighter pieces stand in |
| MakeHuman Hair 02/03, Pants 02/03, Shirts 02/03 | CC-BY |
| Google Maps / Street View / 3D Tiles, Cesium ion | proprietary / paid |
| Unity, Unreal, React Three Fiber, Babylon | engine migration ruled out |
| Scenario paid plan | not free |

## Additional city sources, 18 December
| Source | Licence | State |
|---|---|---|
| https://polyhaven.com/a/terrazzo_tiles | CC0, Amal Kumar | in use, terrazzo floor |
| https://polyhaven.com/a/old_mosaic_floor | CC0, Amal Kumar | in use, kitchen and tiled rooms |
| https://polyhaven.com/a/plastered_wall | CC0, Amal Kumar | in use, pre-2000 street plaster |
| https://docs.eubucco.com/v0.2/data-format/schema/ | ODbL with source exceptions | in use, spatially matched estimated heights only, OSM geometry, attribution and data download on /credits |
| https://registry.opendata.aws/copernicus-dem/ | WorldDEM-30, owner approved with notice | in use, 360° skyline in both pilots, /credits |

### Pilot integration, 19 Dec 2026

- Three r169 ImprovedNoise (installed MIT addon, examples/jsm/math/ImprovedNoise.js) shades the pavement edge once per wall vertex. Lamp halos reuse the same CanvasTexture in the bench and stage. Street lighting uses depth-tested point sprites instead of a second full-screen blur.
- Sea material and shoreline strip from FanLife #841, 2ffff142, own GLSL. No third-party water assets or runtime. Preserve the time uniform when integrating the rest of #841.
- Poly Haven materials and geographic data are catalogued in docs/life/ASSET-PROVENANCE.md. Use ODbL attribution for the building estimates and the separate Copernicus notice for horizons.
- Retain the existing rig, iris planes, hair detail, wrapped skin and animation loader. No third-party avatar downloads or WebGPU requirement. External candidates in the two Three.js research notes require individual licence and size checks before inclusion.
