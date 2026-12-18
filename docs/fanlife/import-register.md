# Import register — ready-made tools, assets and data

Rule: `docs/rules/import-first.md`. One row per thing checked. Status: **in use** · **next** (approved candidate, licence-checked shortlist) · **candidate** (not yet verified) · **rejected** (with reason). Update this file in the same PR that adopts or rejects something. Candidate rows come from the LIFE master bible (`docs/life/master-bible/…`) unless noted; their licences are to be verified at the pinned version before use.

## In use (18.12.2026)
| What | Where | Licence | Notes |
|---|---|---|---|
| three r169 + `three/examples/jsm` | runtime | MIT | SkeletonUtils (human, kit, crowd), MeshoptDecoder (props) |
| Phaser 3.90 | mini-games | MIT | |
| glTF Transform + meshopt | `scripts/life/props/build.mjs`, `scripts/life/assets/ual-retarget.mjs` | MIT | offline GLB pipeline |
| Quaternius Universal Animation Library v3.0 | `public/life/.../clips/ual.glb` | CC0 | retargeted offline (PR #819) |
| Poly Haven models and textures | rooms (43 pieces, #817), city surfaces (#816) | CC0 | provenance rows per file |
| MakeHuman / MPFB2 pipeline | GitHub Actions cast build | tool GPL, output CC0 | offline only |
| Kokoro-82M voices | `life-voice.yml`, `public/life/vo` | Apache-2.0 | rendered in CI |
| OpenStreetMap (Overpass extract) | LIFE districts and localStreet.ts way names and generic shop categories from both checked-in OSM extracts | ODbL | credited on `/credits` (City maps shelf, read from each district file) |
| Tel Aviv-Yafo GIS layers 513 / 574 | `scripts/life/city/tlv-gis.mjs` | municipal terms: verify redistribution | method after krasun/isometricworld (MIT) |
| Microsoft ML footprints via Overture | city | ODbL | heights fallback by quarter |
| Khronos glTF Validator (`gltf-validator`) | `npm run life:glb-check`, test `life-glb-valid` | Apache-2.0 | all 130 LIFE GLBs in ~3 s; 12 known errors listed in `content/manual/glb-known-issues.json` |
| esbuild + Playwright Chromium (SwiftShader) | `scripts/life/city/bench.mjs` | MIT / Apache-2.0 | already in devDependencies; city bench in ~1 min |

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
| Kenney / Quaternius interior packs | background furniture | sparse venues | CC0 per pack |
| Freesound (CC0 filter only) | room tone, doors, footsteps per floor | room sound | CC0 per item |

## Candidates (verify before adopting)
three-mesh-bvh (MIT, only if raycasts measure costly) · recast-navigation-js (MIT, offline navmesh) · Yuka (MIT, NPC steering) · TalkingHead (MIT, borrow gaze/blink ideas only) · Basis Universal / KTX2 (Apache-2.0) · Troika text (MIT, only if canvas text fails) · pmndrs/postprocessing (zlib, only if r169 passes are not enough) · MediaPipe (Apache-2.0, offline capture with consent) · Mesh2Motion (per repo) · BlenderGIS (GPL tool, offline only) · OSMnx (MIT, offline) · Proj4js (MIT) · Earcut (ISC).

## Rejected
| What | Why |
|---|---|
| athensgis.gr layers | refuses requests from outside its site (referer check); redistribution terms unverified |
| Handoff ZIP GLBs (17.12) | box prototypes; rooms already richer |
| MakeHuman Hair 02/03, Pants 02/03, Shirts 02/03 | CC-BY |
| Google Maps / Street View / 3D Tiles, Cesium ion | proprietary / paid |
| Unity, Unreal, React Three Fiber, Babylon | engine migration ruled out |
| Scenario paid plan | not free |

## Additional city sources, 18 December
| Source | Licence | State |
|---|---|---|
| https://polyhaven.com/a/terrazzo_tiles | CC0, Amal Kumar | optional textures.py --extra, pending binary check and placement |
| https://polyhaven.com/a/old_mosaic_floor | CC0, Amal Kumar | optional threshold material, pending |
| https://polyhaven.com/a/plastered_wall | CC0, Amal Kumar | optional neutral wall material, pending |
| https://docs.eubucco.com/v0.2/data-format/schema/ | ODbL with source exceptions | Attiki EL30 candidate only. Match footprints spatially before game scaling, exclude restricted sources, preserve existing height and storey tags. Review uncertainty and redistribution before adopting. |
