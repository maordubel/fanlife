# Import register — ready-made tools, assets and data

Rule: `docs/rules/import-first.md`. One row per thing checked. Status: **in use** · **next** (approved candidate, licence-checked shortlist) · **candidate** (not yet verified) · **rejected** (with reason). Update this file in the same PR that adopts or rejects something. Candidate rows come from the LIFE master bible (`docs/life/master-bible/…`) unless noted; their licences are to be verified at the pinned version before use.

## In use (18.12.2026)
| What | Where | Licence | Notes |
|---|---|---|---|
| three r169 + `three/examples/jsm` | runtime | MIT | SkeletonUtils (human, kit, crowd), MeshoptDecoder (props) |
| three-mesh-bvh 0.9.18 | `look/fastRay.ts`, runtime: a tree of triangles for the lens and ground rays | MIT | in since 23.12.2026; shapes over 200 triangles, built between frames |
| Tel Aviv-Yafo GIS layer 513 (buildings, storeys, year) | `lib/life/hood/district/build.ts`, `look/district.ts` (towers after the story's year are not drawn) | municipal open layer, attribution kept | in use since the city rounds |
| Overpass / OSM (Geofabrik extracts as fallback) | `scripts/life/city/osm-fetch.mjs`, offline | ODbL, attribution | the real streets; Geofabrik only if Overpass limits a bake |
| Procedural sea (own GLSL, after the layered-sine + noise water shaders on the owner's list 19.12.2026) | `look/district.ts` `seaMaterial` | own code | four travelling swells + ripple noise bend the normal (sun glints), shallows-to-deep colour, foam breaking on the waterline; no texture, no extra draw |
| Skin wrap / light-under-skin (technique; the SSS idea of Three-js-Anime-Shader and MatMADNESS) | `human/skin.ts` | own code | already in since 1.12.2026: red-tinted wrap at the terminator, no extra pass |
| Shadow texel snapping (technique, after icurtis1/raycast-vehicle) | `rush-render/stage.ts` sun | technique only | the sun's shadow box moves in whole texels: no crawling shadow edges while walking or riding (owner's list 19.12.2026) |
| Camera shake from trauma (technique, smooth summed-sine noise) | `rush-render/stage.ts` before the frame's render | technique only | a knock, a goal's roar, a hard kick; off with reduced motion and in films (19.12.2026) |
| Speed FOV kick (technique) | `rush-render/stage.ts` follow camera | technique only | up to +3.6° while sprinting or riding |
| UAL casual walk for the player | `human/motion.ts` `heroMotion` | CC0 (already imported) | "a normal walk, sure of himself" (19.12.2026) |
| glTF Transform + meshopt | `scripts/life/props/build.mjs`, `scripts/life/assets/ual-retarget.mjs` | MIT | offline GLB pipeline |
| Quaternius Universal Animation Library v3.0 | `public/life/.../clips/ual.glb` | CC0 | retargeted offline (PR #819) |
| Poly Haven models and textures | rooms and streets: 135 pieces (43 in #817, 92 more on 18.12.2026: kitchen, living room, his room, kiosk and club counters, offices, the district's air-conditioners, bins, bags, cabinets, manholes, planters, stools), city surfaces (#816) | CC0 | `scripts/life/props/fetch.mjs` + `build.mjs`; provenance row per file in `public/life/props/manifest.json`; street pieces instanced (`instanceProp`) |
| Blender 4.2 LTS / 5.1 as a Python module (`bpy`) + gltfpack 0.22 + sharp | Ussishkin Arena 2003-2005 (21.12.2026, rebuilt 23.12.2026): graybox, procedural materials, AO baked into colour maps, meshopt GLB + WebP 1024/512 in `public/life/ussishkin` | Blender GPL (tool only, nothing of it ships), gltfpack MIT, sharp Apache-2.0; the output is own work | `scripts/life/blender/ussishkin/` (README); manifest with sha256 per file; no sponsor marks, no frame from the reference video |
| MakeHuman / MPFB2 pipeline | GitHub Actions cast build | tool GPL, output CC0 | offline only |
| Kokoro-82M voices | `life-voice.yml`, `public/life/vo` | Apache-2.0 | rendered in CI |
| OpenStreetMap (Overpass extract) | LIFE districts and localStreet.ts way names and generic shop categories from both checked-in OSM extracts | ODbL | credited on `/credits` (City maps shelf, read from each district file) |
| Tel Aviv-Yafo GIS layers 513 / 574 | `scripts/life/city/tlv-gis.mjs` | municipal terms: verify redistribution | method after krasun/isometricworld (MIT) |
| Microsoft ML footprints via Overture | city | ODbL | heights fallback by quarter |
| Khronos glTF Validator (`gltf-validator`) | `npm run life:glb-check`, test `life-glb-valid` | Apache-2.0 | all 130 LIFE GLBs in ~3 s; 12 known errors listed in `content/manual/glb-known-issues.json` |
| esbuild + Playwright Chromium (SwiftShader) | `scripts/life/city/bench.mjs` | MIT / Apache-2.0 | already in devDependencies; city bench in ~1 min |
| Owner's LIFE brand kit (brush wordmark, red brush stroke, stacked LIFE arrow) | `public/life/ui/` (pause mark, speaker's name and banners as masks, destination arrow over the target) | the owner's own art | cut from his sheets 18.12.2026; pictures carry no words, every label stays live text |
| Sketchfab animals, CC BY 4.0 (German Great Dane by sujirour (db650c92); 3d modelling my cat: Fripouille by guillaume bolis (0ab14bf9)) | `public/life/pets/*.glb`, `look/petBody.ts` (lazy, near the flat and near the street's dog walkers) | CC BY 4.0, credited on /credits | bases for the family's dog and cat: reshaped, coats painted by code, skeleton, shape keys and clips made here (`scripts/life/pets`) |
| Sketchfab "Labrador Dog" by kenchoo (1f56cfba), after "Dog" by all of life (skfb.ly/oHLVz), CC BY 4.0 | `public/life/pets/shahor*.glb`, `look/stroll.ts` (lazy, near the two of them in Kypseli) | CC BY 4.0, credited on /credits | base for Shahor: lean proportions, mouth closed, black coat and amber eyes painted by code, skeleton, clips and collar made here (`scripts/life/pets/labrador.py`) |
| Sketchfab real-place scans, CC BY 4.0 (14 models: Yafa Tarihi Osmanlı Çeşmesi,Israil (Filistin) by erdogancengiz (ebd71f5b); street corner Tel Aviv by annamir (d723fc08); My stunning 3D asset by annamir (ebc6f195); monoblock on the beach at Tel-Aviv by annamir (8bdc8461); Abandoned sofa at Herzl St. Tel Aviv 2016 by bez (440b1716); Neoclassical derelict building by theovasilis (b05d677f); Greece Athens Grafiti by Wavebe (bcf25ee7); Sprayed Greek Mailbox by weitblick_ai (1a7dddcc); Red Metal Transformator by weitblick_ai (c0df58c0); Red Old Rusty Transformator Housing by weitblick_ai (a3b08f40); Grey Blue Rusty Transformator Housing by weitblick_ai (dceb09b0); Metal Boxes Dented by weitblick_ai (f115f4cf); Red Fire Hydrant by weitblick_ai (11b01f24); Red old fire hydrant by weitblick_ai (753e66ac)) | `public/life/scans/<city>/*.glb`, `look/scans.ts` (lazy, after the street opens), placed by `scripts/life/scans/place.ts` | CC BY 4.0 (owner's yes 19.12.2026, rule life-real-scans-cc-by) | each model's licence and author read from its own API page; cut, simplified, WebP, meshopt (`scripts/life/scans/build.mjs`); credited on `/credits` (Street scans shelf) |
| Sketchfab, CC BY 4.0 (Sleeping Baby by Syral86 (f64d9f68); Old Baby Crib by Rukas (b945651a)) | `public/life/film/*.glb`, `lib/life/rush-render/birth.ts` (loaded only by the opening film) | CC BY 4.0, credited on /credits | the baby is cropped to what lies above the blanket, both simplified; the pram, blanket, scarf and everything else in the film are built here |
| Jaffa3 by scanthecity (Scan The City), arrival.space/old_jaffa | `public/life/scans/tlv/jaffa-saray-square.glb` (Old Jaffa, by the Old Saray) | used with the creator's public permission as stated by the owner on 19.12.2026; link to the permission post pending from the owner; not CC-BY | the Gaussian splat and its collision mesh were turned offline into a 28k-triangle mesh with a 1024 WebP floor texture (`scripts/life/scans/splat-mesh.py`); the originals stay out of the repo |
| Blender 4.2 cloth simulation (bpy) | LIFE's jersey: 35 garments in `public/life/assets/jersey` | GPL tool, output is own work | `scripts/kits/jersey`; the cut, the fall and the flat pattern are ours (23.12.2026) |
| adidas wordmark (Wikimedia Commons) | `public/club-kits/marks/adidas-wordmark-white.svg`, on the 1995 to 1998 Panathinaikos shirts | plain lettering, public domain as artwork; the trade mark stays adidas's | shown only as it was printed on the documented shirt (23.12.2026) |

## Next (highest value first)
| What | Use | Gap it closes | Licence |
|---|---|---|---|
| three r169 `CCDIKSolver` | foot IK on stairs and slopes, hand on cup/door/rail | open since #819 | MIT, already installed |
| PabloMesquida/three-procedural-locomotion | reference for hip balance and foot placement over the captured walks | foot slide on slopes and kerbs (with the CCDIK row) | licence to confirm before copying any line; ideas only until then |
| Kenney RPG Audio + Freesound CC0 | a bicycle's bell and freewheel, kerb drop, gravel and sand footsteps | no ride sounds today (footsteps now stop on the bike) | CC0 |
| ohsome-py | which streets and buildings existed in the 70s/80s versus today (edit history as a hint, never as building history) | era filter beyond layer 513's years | client licence to confirm; offline only |
| SRTM GL1 / Copernicus GLO-30 | ground height for Athens' and Mostar's hills under the district | flat districts on hilly towns | open data, offline bake |
| directed-games/charbaby (code MIT) | offline: reference photos → rigged faces and hair for the named cast, then WebP 512 + meshopt under the 7 MB budget | faces still stock for some of the cast | needs Blender 5.3 and a GPU: run on the owner's machine, not this container |
| CG Bookcase / ArchiveCG / Dextrous3D (CC0) | weathering: peeled plaster, stained concrete, terrazzo for the district's walls and the rooms | walls read clean | CC0 per item, URL logged per file |
| EmergenTexture dataset (HuggingFace) | variety without repeats | tiling repetition | licence per subset to confirm first |
| yomotsu/camera-controls (owner's list 19.12.2026) | smooth-damped follow and boundaries for the street and the stand's drone shot | the street rig already damps and pulls in at walls (`stage.ts` follow rig): adopt only if a measured case shows clipping it cannot fix | MIT |
| three-pathfinding 1.3.0 (owner's list 19.12.2026) | A* + funnel paths for NPC walkers over a navmesh baked offline from the district's pavements | walkers keep to fixed lines today; the player already keeps to the real pavements (`openGround`) | MIT, 368 KB |
| @recast-navigation/three 0.44 | bake that navmesh offline (`scripts/life/city/*`), shipped as data, so nothing heavy runs on the phone | pairs with the row above | MIT |
| Yuka 0.7.8 / three-steer 0.2.5 | steering for the street's walkers: separation, avoiding solids, wander | walkers pass through each other and the new solids | MIT / ISC (three-steer is 11.8 MB unpacked: borrow the behaviours, not the package) |
| cannon-es 0.20 RaycastVehicle (icurtis1/raycast-vehicle; abhicominin Car-Controller as reference) | suspension and weight for the family car | the car steers kinematically (`rush/sim.ts` road) | MIT, 774 KB: only for the car, loaded on demand |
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
| jbouny/ocean, WaterThreeJS (reflection/refraction passes) | a second scene render per frame: too heavy on phones; the own procedural sea gives the glints and foam |
| Lightbeans textures | free, but not CC0: redistribution in a public repo not allowed |
| Phaser 3.90 (retired 20.12.2026) | the old LIFE mini-game runtime is gone and nothing imports it (Knip report, `docs/life/knip-report.md`); removed from `package.json` with `@tanstack/react-query`, which had no `QueryClient` anywhere |
| Rapier (WASM physics) | 1.5 MB WASM for collisions the sim already does in plain TS (`rush/sim.ts`, footprints, solids); cannon-es is kept for the car only |
| Tween.js | the stage eases with its own damped lerps (`stage.ts`); a second animation clock would fight them |
| three `Reflector` | a second scene render per frame: too heavy on phones; puddles keep the cheap wet sheen |
| Sonniss GameAudioGDC | free licence forbids redistributing the raw files, and the repo is public |
| OpenGameArt (non-CC0 items) | only items marked CC0 are taken, each URL logged |
| CC0 footsteps and room tone for LIFE's sfx (OpenGameArt: Fantozzi sand/stone, kdd wood, subway tile; Freesound CC0) | 19.12.2026: `public/life/sfx` holds only the owner's own recordings (`tests/life-audio.test.ts`, every manifest source `maor-*`); steps per floor and room tones wait for his recordings |
| sweriko/Horde (octahedral impostors) | WebGPU-first; LIFE runs WebGL2 on phones. The stand's instanced crowd already covers hundreds of people |
| WIKKIwk/DrivePhysicsLab | licence not confirmed from this session; cannon-es RaycastVehicle covers the same need under MIT |
| Mixamo | Adobe account terms forbid redistributing the files in a public repo; UAL (CC0) and CMU captures stand in |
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
| Sketchfab "Uri 6" (Tel Aviv street scan) | no texture, georeferenced raw in ITM: nothing to show on a phone |
| Sketchfab "Mesilat Yesharim" | a point cloud with no faces |
| Sketchfab "Eilat 33" | a hall interior, not a street |
| Sketchfab Azrieli towers models | hand-made, not scans (rule life-real-scans-cc-by) |
| Sketchfab "Tel Aviv, Israel" (jack.simmons) | an OSM-derived city model, not a scan; the full-city layer already draws it |
| Sketchfab Jaffa prayer dome, bicycle, bougainvillea, "Glitchy Jaffa column" | tilted and unidentified, or ragged scan edges and artefacts |
| Sketchfab yellow street chair (Tel Aviv) | yellow on a Hapoel surface (rule yellow-hapoel-only) |
| Sketchfab Hashalom scans (MrOne1, edenpro2) | CC BY-NC: non-commercial is never imported |

## Additional city sources, 18 December
| Source | Licence | State |
|---|---|---|
| https://polyhaven.com/a/terrazzo_tiles | CC0, Amal Kumar | in use, terrazzo floor |
| https://polyhaven.com/a/old_mosaic_floor | CC0, Amal Kumar | in use, kitchen and tiled rooms |
| https://polyhaven.com/a/herringbone_parquet | CC0, Sergej Majboroda and Jenelle van Heerden | in use, LIFE room floors (`parquet`) |
| https://polyhaven.com/a/wood_floor | CC0, Dimitrios Savva | in use, LIFE room floors (`oak`) |
| https://polyhaven.com/a/plastered_wall | CC0, Amal Kumar | in use, pre-2000 street plaster |
| https://docs.eubucco.com/v0.2/data-format/schema/ | ODbL with source exceptions | in use, spatially matched estimated heights only, OSM geometry, attribution and data download on /credits |
| https://registry.opendata.aws/copernicus-dem/ | WorldDEM-30, owner approved with notice | in use, 360° skyline in both pilots, /credits |

### Pilot integration, 19 Dec 2026

- Three r169 ImprovedNoise (installed MIT addon, examples/jsm/math/ImprovedNoise.js) shades the pavement edge once per wall vertex. Lamp halos reuse the same CanvasTexture in the bench and stage. Street lighting uses depth-tested point sprites instead of a second full-screen blur.
- Sea material and shoreline strip from FanLife #841, 2ffff142, own GLSL. No third-party water assets or runtime. Preserve the time uniform when integrating the rest of #841.
- Poly Haven materials and geographic data are catalogued in docs/life/ASSET-PROVENANCE.md. Use ODbL attribution for the building estimates and the separate Copernicus notice for horizons.
- Retain the existing rig, iris planes, hair detail, wrapped skin and animation loader. No third-party avatar downloads or WebGPU requirement. External candidates in the two Three.js research notes require individual licence and size checks before inclusion.

## The full city round the pilot districts, 19 December

| Source | Licence | State |
|---|---|---|
| Overture Maps Foundation, release 2026-12-16.0 (`s3://overturemaps-us-west-2/release/2026-12-16.0`): buildings (height, num_floors, class), transportation segments (roads), base water / land_use / land | ODbL 1.0 for OpenStreetMap-derived features, CDLA-Permissive-2.0 for Microsoft / Google ML footprints | in use, `public/life/city/<club>.wide.json` via `scripts/life/city/wide.py` (rule life-full-city); credited on the map and /credits |

- Tel Aviv (hapoel-tel-aviv): bbox lat 32.025–32.150, lon 34.735–34.860 (Tel Aviv-Yafo with Ramat Gan, Givatayim, Holon and Bat Yam edges); fetched 19.12.2026. All 57k buildings over 30 m² (60 m² past 1 km) kept, squeezed 0.55 into the district frame.
- Athens (panathinaikos): bbox lat 37.940–38.030, lon 23.690–23.810 (Municipality of Athens round Ampelokipoi, Leoforos and the centre); fetched 19.12.2026. Roads, parks and water to the bbox edge; every building near the district, then the biggest first farther out (about 42k of 139k kept to stay inside 1.5 MB), so the city thins gradually outward and never ends at a hard edge.
- Fetched anonymously with DuckDB (httpfs + spatial) by bbox; the parquet files are not committed (`content/life/city/wide-src/`, gitignored). Overpass was unreachable from the build machine; Overture carries the same OSM data.

## Graphics QA (offline, 18 December)

| Source | Licence | Use |
|---|---|---|
| https://github.com/StarKnightt/world-taste/tree/20558fc1f227caa3ddb34cec960007b826e139f7 | MIT | in use, vendor/world-check-report.mjs, licence alongside |
| https://github.com/EL4CTEO/blender-skills/tree/164b01d081a3a45920402b527c0dddb4b02a3b14 | MIT | in use, blender/ QA helpers, licence alongside |
| https://github.com/mikedh/trimesh/tree/b185452cfbb1059bb17349df0f5f41c30d44d582 | MIT | optional geometry.py, pending execution |

## Dev tools (owner's four free tools, 20 December)

| What | Where | Licence | State |
|---|---|---|---|
| fast-check 4.11 (model-based testing) | devDependency; `tests/life-model-save.test.ts` (choose city → save → leave → come back → load an old save: never in a wall, mission and bag unchanged), `tests/life-model-beat.test.ts` (double taps, Try again and let-it-go: a beat commits once) | MIT | in use; 4.x, not 5.x, because 5 needs Node 22.12 and some workflows run Node 20. It found an old save restored inside a block of the made-up street (fixed in `save.ts restore`) |
| Spector.js 0.9.33 (WebGL frame capture) | `app/qa/life-world/SpectorProbe.tsx`, owner stand only, `?spector=1`; jsDelivr file pinned by sha384 SRI; `scripts/life/qa/spector-smoke.mjs`; guide `docs/life/spector.md` | MIT | in use, debug only. Not an npm package (1.2 MB bundle) and never in the public bundle |
| QGIS 3 (the owner opens the audit there) | `docs/life/gis/life-city-audit.qgz` | GPL-2.0+ (desktop app; nothing of it ships) | in use as the viewer. Not installed on the build machine: no apt candidate and about 5 GB of free disk |
| GDAL 3.12 via pyogrio 0.13, shapely 2.2, scipy (the same layers without QGIS) | `scripts/life/city/gis-audit.py` (+ `gis-layers.ts`), report `docs/life/gis-audit.md`; GeoPackage written beside the .qgz, gitignored | GDAL MIT, pyogrio MIT, shapely BSD-3, scipy BSD-3 | in use, offline only (a throwaway venv) |
| Knip 6.57 (unused files, dependencies, exports) | devDependency; `knip.json`; `npm run knip:report`; first report `docs/life/knip-report.md` | ISC | in use, report only, never `--fix` |
| engsoccerdata `champs.csv` (European Cup 1955–2017 matches) + openfootball `champions-league` (2011–2026) | `scripts/football-stories/seasons_cl/build_data.py` → seasons.json (THE WALLCHART series) | GPL-3 data (facts only, credited in descriptions); openfootball public domain | in use, read at build time; not vendored |
| Blender 4.2.9 LTS (headless, Cycles CPU bake) + ambientCG Concrete034, Concrete044B, Plaster003, PaintedPlaster017, Metal049A | `scripts/life/blender/ground_kit.py` + `pack.py` → `public/life/blender/` (the facade kit: Tel Aviv and Athens walls, split units; the grounds surfaces; all baked with AO + normal; the floodlight head LOD0/LOD1); manifest with every source; `tests/life-blender-kit.test.ts` | Blender GPL (tool only, nothing of it ships); textures CC0 1.0 | in use, offline only; the binary is never committed |
| blender-skills (arjun988, MIT) + Blender bpy (pip, GPL) | `.claude/skills/*` (96 skills) · `scripts/football-stories/packfilm/plates.py` (PAPER THEATRE plates) | MIT / GPL-3 (tool, outputs are ours) | in use 22.12.2026 |
| The MakeHuman clothes already on LIFE's bodies + the jersey garment (reused, nothing new downloaded) | `lib/life/rush-render/human/{coat,outfit,dressOutfit}.ts`: the wardrobe's 121 sets are drawn on them and sewn in code | as already registered | in use 23.12.2026 |
| Natural Earth outlines (`world-atlas`, `d3-geo`, `topojson-client`: already installed for Away Days) + props already in `public/life/props` | the café's room picture (`scripts/life/blender/cafe/`) and its board of the roads (`components/clubs/life/hood/cafeMap.ts`) | public domain / ISC, props as already registered | in use 24.12.2026 |
| LIFE's own bodies, clips and tops (`public/life/human`, nothing new downloaded) posed for a still | `scripts/life/blender/walk/` → `public/life/walk/` (the picture under the loading, the title and the name: three ages, phone and wide, each with a mask for the club's colour) | as already registered | in use 24.12.2026 |
| YuNet face finder and SFace (OpenCV Zoo) · BiSeNet face parsing (ONNX export) · GFPGAN 1.4 · LBF landmarks | `scripts/album/{heads,press}.py`: offline only, the head of every sticker cut by its parts, levelled and brought to light; SFace compared faces to find namesakes. Nothing of them is served to a fan | MIT / Apache-2.0 / MIT / Apache-2.0 / BSD | in use 24.12.2026 |
| The owner's Supergol album (52 scanned sheets, his Drive) | `scripts/album/supergol.py` + `content/manual/album-supergol.json`: the faces of 88 Hapoel Tel Aviv men, cut offline; the sheets themselves are never served | the owner's material | in use 24.12.2026 |
| LIFE's own bodies and tops (nothing new downloaded) posed as people across a table, and the yard modelled for the three ball games | `scripts/life/blender/hands/` → the hands sheet of the flat games; `scripts/life/blender/games/build.py` → `public/life/games/{yard,jackets}.glb` | as already registered, the yard is ours | in use 24.12.2026 |
| LIFE's own hands (nothing new downloaded) closed round a thing: a fist, a pinch, a child's of each and a thumb, each in two layers so the thing lies between palm and fingers | `scripts/life/blender/hands/grips.{json,py}` → `public/life/games/grips.webp` + `lib/life/hood/acts/scenes/grips-atlas.json` | as already recorded for the cast | 24.12.2026 |
| court-skill 1.0.0 by Alex Chen (`alexyc9381/court-skill`): prosecution, defence, a jury that votes unseen by each other, a judge | `.claude/skills/court/` (skill, `court.py`, `jurors.json`, licence, unchanged) | MIT | in use 24.12.2026: LIFE's scenes and games are put on trial before a change that costs; standard library only, no network |
| Nothing new downloaded: looked first at the CC0 wall textures already here (`look/wallSkin.ts`, `roomKit.ts`); a photographed wall a place would cost a phone 12 sets of maps, so the fronts, the walls and the doors are painted in code, each only while he is near | `lib/life/rush-render/look/placeFront.ts`, `placeWalls.ts`, `placeDoor.ts`, `placeSkin.ts` | ours | in use 24.12.2026 (rule life-place-fronts) |
| The owner's own shop designs (seven FULL PRINT, twelve chest prints; the printer's files) | `scripts/life/prints/bake.py` → `public/life/cloth/prints/` (worn in LIFE and sold in its FAN LIFE store) | the owner's own work | in use 24.12.2026 |
| Nothing new downloaded from outside: 20 objects and people and 3 pictures of the owner's own Drive library, by id, and 8 places of the game's own art, all taken down to newsprint for the 27 transition films | `scripts/life/paper/{drive,prints}.py` → `public/life/paper/` | the owner's own work | in use 25.12.2026 (rule our-own-art-first) |
| Nothing new downloaded: looked first at the CC0 bottles, crates and cans already here and at the owner's own graphics (their worn red board and folded cream paper set the posters' palette); the invented products needed their own labels and shapes | `scripts/life/products/` → `public/life/products/`; `scripts/life/blender/ussishkin/ads.mjs` → `public/life/hall-ads/` | ours | in use 25.12.2026 (rule life-own-products) |
| Building footprints round Leoforos (OpenStreetMap, Overpass) | `scripts/life/blender/leoforos/town.json` → the blocks seen over the rim in `public/life/leoforos/inside-*.glb`; the surfaces are the CC0 sheet already baked for old Bloomfield, nothing else downloaded | ODbL, © OpenStreetMap contributors | in use 25.12.2026 |
| Building footprints round Nea Filadelfeia, outline of Karaiskakis (OpenStreetMap, Overpass) | `scripts/life/blender/rivals/goumas-town.json`, `measure.py` → `public/life/goumas/`, `public/life/karaiskakis/`; surfaces from the same CC0 sheet, nothing else downloaded | ODbL, © OpenStreetMap contributors | in use 25.12.2026 |
| Footballers' names in Greek and Hebrew (Wikidata labels, one query for the two clubs' members) | `arc.<name>` in `lib/life/hood/i18n/archive.{he,el}.json`; matched by name and birth year, errors corrected by hand, the rest transliterated by hand | CC0 | in use 25.12.2026 (rule life-one-head) |
| Nothing new downloaded from outside: every face, haircut and profile picture comes from the owner's 14 character sheets in the Drive and THE WORKER's portrait plates; the strands of hair are drawn in code. The landmarks and the cut-outs are read with MediaPipe (Apache-2.0) on the desk only, never shipped | `scripts/life/faces/` → `public/life/assets/{faces,hair,portraits}/`, `lib/life/rush-render/human/faces.json`, `lib/life/hood/portraits.json` | the owner's own work | in use 25.12.2026 (rule life-drive-sheets-bind) |
| Five hair repositories the owner named, read and not copied: `ch-bas/rocketbox-threejs` (MIT; its rule that hair cards are fully rough is followed), `azakhary/humanoit` (MIT; tapered ribbons per lock, the idea alone), `criel2019/hair-material` and `aryan246cs/avatar-app-mobile` (no licence that allows shipping its files, the second says educational use: nothing taken, only what they teach), `minifaceorg/miniface-facial-motion-capture` (MIT with attribution, by Pooya Moradi M. and Sercan Altundas; the idea of a light spring for hair with no physics engine, written anew in `human/hairSwing.ts`, credited there) | `lib/life/rush-render/human/groom.ts`, `scripts/life/faces/strands.py` → `public/life/assets/hair/strands.webp`, drawn here | ours | in use 26.12.2026 (rule life-hair-grows) |
| side-b.danagreen.art (Dana Akerman Green's game of Tel Aviv, summer 1995), named by the owner | nothing: looked at, not copied | no licence published; holds real album covers, brands and magazines | rejected 29.12.2026; own versions drawn instead (rule life-town-paper) |
| Photographs of Tel Aviv's signs on Wikimedia Commons (PikiWiki Israel, panoramio and others; CC BY and CC BY-SA) and the marks on homecenter.co.il | nothing of theirs is in the repository: looked at, then drawn by `scripts/life/signs/paint.py` (rule life-real-signs; the source of each sign in `realSigns.ts`) | CC BY 2.5 to 4.0, CC BY-SA; the marks are their firms' | used as a reference only, with the owner's yes to real signs (31.12.2026) |
| Handwriting: Gveret Levin (Hebrew) and Mansalva (Greek), from fontsource | `scripts/life/paperwork/fonts/`, with their licences; used only to print the sheets, never served to a page | SIL OFL 1.1 | in use 29.12.2026 (rule life-town-paper) |

## The owner's fourteen tools (29.12.2026)
Read at their source that day: licence, what it needs, and whether it can touch a game that runs in a browser (three.js).

| Tool | For LIFE | Licence | Status |
|---|---|---|---|
| Claude-Code-Game-Studios (director) | the studio skills and agents under `.claude/` | MIT | in use since December (rule life-gamedev-studio-skills) |
| Kokoro (voice acting) | the narrator and the film voices, `life-vo.yml` | Apache-2.0 | in use |
| HyperFrames (trailer) | trailers and Shorts, skill `hyperframes` | Apache-2.0 | in use |
| ACE-Step 1.5 (composer) | music out of a radio or a cafe in the picture, `life-toolbox.yml` → `scripts/life/composer`; the score stays the owner's nine tracks | MIT, code and weights | trial: runs on a processor in Actions |
| Infinigen (world builder) | plants, trees and small things grown in Blender, `life-toolbox.yml` → `scripts/life/infinigen` | BSD-3-Clause | trial: runs in Actions; every mesh is thinned before a phone sees it |
| TRELLIS.2 (image to 3D) | our own drawn things as solid models | MIT | next: needs a graphics card of 24 GB, so through its public page on Hugging Face; a visitor without a (free) account gets no runs there |
| UniRig (rigging) | bones for a body that has none | MIT | candidate: needs an NVIDIA card; every body in LIFE already has its bones |
| MCP for Blender (3D artist) | the same Blender, by hand in its window | GPL-3.0 | not connected: it needs Blender open on a screen; our jobs drive Blender itself (`bpy`) and have no such need; Har-Tov's court was built that way (`scripts/life/blender/hartov`) |
| HY-Motion 1.0 (animator) | none | Tencent community licence: does not apply in the EU, the UK and South Korea, its results included | rejected: the game is served in Greece |
| HunyuanVideo-Foley (sound effects) | none | the same licence, the same exclusion | rejected |
| MCP for Unity, LLMUnity, Mirror, Aura Autopilot | none: plugins of Unity (Autopilot: also Unreal, Godot, Roblox) | MIT, Apache-2.0, MIT, Apache-2.0 | rejected for LIFE, which has no such engine. The playtester's work is done by `life-playtest.yml` and the phone gate |
| athens-places, LocalAthenianDev (30.12.2026, the owner's pointer) | the names and spots of 81 squares, parks and landmarks in the centre, Exarchia and Kypseli; a second source that our stations stand by their squares | MIT; City of Athens open data | taken: `lib/life/hood/quarter/named.json` by `scripts/life/city/athens-named.ts`, held by `tests/life-athens-quarters.test.ts`. The municipality only: nothing for Nea Filadelfeia and Piraeus. Its page and scripts are not used |
| Ready 3D models of the Olympic Stadium of Athens (31.12.2026, the owner's question): Sketchfab, CGTrader | the ground with its roof | the one scan on Sketchfab is not offered for download; CGTrader's is a starter model with approximate measures, its licence not verified | none taken. Measures were: OpenStreetMap (ODbL) and the Harvard case study (Pollalis, 2006), docs/life/oaka-reference.md |
| Ready 3D models of Athens' grounds (31.12.2026, the owner's question): Sketchfab, CGTrader, Printables, Cults, Hum3D, 3DModels | the Olympic Stadium, Karaiskakis, Agia Sophia | the scan on Sketchfab (johnbrintakis) is not offered for download; CGTrader, Hum3D, 3DModels and Cults sell theirs; the Printables print could not be opened from here to read its licence | none taken. Measures were: OpenStreetMap, and the engineers' papers (Majowiecki and Zoulas 2005; Pollalis, Harvard 2006), docs/life/athens-rivals-reference.md |
