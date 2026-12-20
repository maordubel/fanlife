# LIFE · Working reference index

Owner materials received 20 December 2026. This is a discovery index. Links were extracted from the supplied lists and have not all been independently verified. Keep offline tools out of the web bundle. Never install a package or copy an asset just because a link exists.

| Source | Apply on |
|---|---|
| 0 · SKILL.md | Prototype the interaction, profile geometry, then check feedback and audio. For relevant jumping games try 110 ms grace and 100 ms buffer. Combat timing and boss rules apply only where those mechanics exist. |
| 1 · life_graphics_rendering_polish_guide(1).md | Review AA, output transform, mobile scale, shader warmup, shadow cost, material roughness, anisotropy and memory. |
| 2 · three_js_life(2).md | City data, cast, animation, spatial sound, simulation, narrative choices, accessibility and historical references. |
| 3 · github_three_js(2).md | Goals, stands, seats, equipment and sports asset discovery. Verify scale against existing collision volumes. |
| 4 · github_3d_three_js(2).md | Street furniture, vehicles, clothing and glTF reference models. Check UVs, pivots, rig compatibility and visual era. |

## Decisions for the current engine

1. Measure the same seed, view, time, device and quality before and after. Use the fixed simulation step, bounded catch-up and input feedback independent of render rate. Target 60 fps, with a 30 fps mobile floor. Investigate above 120 draws, 8k triangles per hero, 1.5k per prop or 12 MB for an initial scene. These are review triggers. Never infer actual fps or residency from repository size.
2. Start with Three r169 addons, instancing, shared materials, mipmaps, tiered LOD and disposal. Profile before BVH, CSM, AO or a second compositor. Reuse PMREM when appropriate. Evaluate KTX2 offline with decoder and license review. Validate geometry, UV, contact, scale, texture color space and fallback on device. Keep a small per-scene manifest.
3. Align streets, permissions, period and provenance before decoration. Fit routes to real doors, test crowded passages and keep camera and interaction probes distinct. Use archive images for reference. Review CC0, MIT and ODbL terms per item and attribution duties including the existing Copernicus approval. Escalate exceptions before shipping.
4. Use the existing four buses, duck under dialogue, check repeated cues, pitch variation and master peaks. A/B the suggested 8.5 dB reduction against the current mix. Do not stack a second ducking system.
5. For missions use an observable action, at least two viable responses when appropriate, playable failure, a state change and a later callback. Test silent mode, subtitles, reduced movement, touch and keyboard. Record evidence with the exact commit.

## Source links by first appearance


### 1. מקורות וספריות קוד פתוח מאומתים

- 1, 2 · <https://github.com/pmndrs/postprocessing>
- 1 · <https://github.com/N8python/n8ao>
- 1, 2 · <https://github.com/gkjohnson/three-mesh-bvh>
- 1 · <https://github.khronos.org/KTX-Software/>

### 1. נכסי 3D, ריהוט, עיר, דמויות וספורט (Assets)

- 2, 3, 4 · <https://github.com/KhronosGroup/glTF-Sample-Assets>
- 2, 4 · <https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf>
- 2 · <https://polyhaven.com/>
- 2 · <https://ambientcg.com/>
- 2 · <https://kenney.nl/assets>
- 2 · <https://quaternius.com/>
- 2 · <https://github.com/Makehuman-2/MH2_Asset_Repository_CCO>
- 2, 4 · <https://github.com/pmndrs>
- 2, 3 · <https://github.com/search?q=football+stadium+gltf+OR+glb&type=repositories>
- 2 · <https://opengameart.org/>

### 2. דמויות, תנועה אנושית, פנים ואנימציה (Human Motion & Faces)

- 2 · <https://github.com/mrdoob/three.js/blob/r169/examples/jsm/utils/SkeletonUtils.js>
- 2 · <https://github.com/mrdoob/three.js/blob/r169/examples/jsm/animation/CCDIKSolver.js>
- 2 · <https://quaternius.com/packs/universalanimationlibrary.html>
- 2 · <https://github.com/PabloMesquida/three-procedural-locomotion>
- 2 · <https://github.com/Mesh2Motion>
- 2 · <https://github.com/met4citizen/TalkingHead>
- 2 · <https://github.com/DanielSWolf/rhubarb-lip-sync>
- 2 · <https://github.com/makehumancommunity/mpfb2>
- 2 · <https://github.com/google-ai-edge/mediapipe>
- 2 · <https://www.mixamo.com/>

### 3. עיר אמיתית, GIS ונתונים גיאוגרפיים (Real City Pipeline)

- 2 · <https://github.com/OvertureMaps/overturemaps-py>
- 2 · <https://github.com/StrandedKitty/streets-gl>
- 2 · <https://github.com/tordanik/OSM2World>
- 2 · <https://github.com/gboeing/osmnx>
- 2 · <https://github.com/GIScience/ohsome-py>
- 2 · <https://download.geofabrik.de/>
- 2 · <https://overpass-turbo.eu/>
- 2 · <https://athensgis.gr/>
- 2 · <https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer/513>
- 2 · <https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.032021.4326.1>
- 2 · <https://portal.opentopography.org/raster?opentopoID=OTSRTM.082015.4326.1>
- 2 · <https://github.com/proj4js/proj4js>
- 2 · <https://github.com/mapbox/earcut>

### 4. ניווט, פיזיקה, נהיגה, מצלמה וקהל (Gameplay & Feel)

- 2 · <https://github.com/donmccurdy/three-pathfinding>
- 2 · <https://github.com/isaac-mason/recast-navigation-js>
- 2 · <https://github.com/Mugen87/yuka>
- 2 · <https://github.com/WIKKIwk/DrivePhysicsLab>
- 2 · <https://github.com/icurtis1/raycast-vehicle>
- 2 · <https://github.com/abhicominin/Car-Controller-Threejs>
- 2 · <https://github.com/dimforge/rapier>
- 2 · <https://github.com/yomotsu/camera-controls>
- 2 · <https://github.com/sweriko/Horde>

### 5. רינדור, אופטימיזציה ודחיסה (Optimization & Post-Processing)

- 2 · <https://github.com/donmccurdy/glTF-Transform>
- 2 · <https://github.com/zeux/meshoptimizer>
- 2 · <https://github.com/BinomialLLC/basis_universal>
- 2 · <https://github.com/mrdoob/three.js/tree/r169/examples/jsm>
- 2 · <https://github.com/protectwise/troika>
- 2 · <https://github.com/tweenjs/tween.js>

### 6. סאונד ואווירה (Spatial Audio & SFX)

- 2 · <https://freesound.org/>
- 2 · <https://sonniss.com/gameaudiogdc/>
- 2 · <https://kenney.nl/assets/rpg-audio>

### 7. ארכיונים ומקורות רפרנס היסטוריים (רפרנס בלבד — לא להעתיק קבצים!)

- 2 · <https://www.tel-aviv.gov.il/history/Pages/About_en.aspx>
- 2 · <https://www.nli.org.il/en/discover/photos>
- 2 · <https://en.geography.huji.ac.il/book/map-catalog-and-aerial-photography-site>
- 2 · <https://municipalarchives.cityofathens.gr/>
- 2 · <https://commons.wikimedia.org/wiki/Category:Tel_Aviv-Yafo>
- 2 · <https://commons.wikimedia.org/wiki/Category:Athens>
- 2 · <https://commons.wikimedia.org/wiki/Category:Piraeus>

### 8. עיצוב משחק, נרטיב, נגישות ומחקר משתמשים (Game Design & UX)

- 2 · <https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md>
- 2 · <https://emshort.blog/2019/11/29/storylets-you-want-them/>
- 2 · <https://aaai.org/papers/ws04-04-001-mda-a-formal-approach-to-game-design-and-game-research/>
- 2 · <https://dl.digra.org/index.php/dl/article/view/936/>
- 2 · <https://gameaccessibilityguidelines.com/basic/>
- 2 · <https://learn.microsoft.com/en-us/gaming/accessibility/guidelines>
- 2 · <https://gur.ucsc.edu/testing-methods>
- 2 · <https://gdcvault.com/>

### 1. מאגרים ואוספים בסיסיים שמתאימים לספורט וכדורגל

- 3 · <https://github.com/search?q=threejs+soccer+OR+football+stadium&type=repositories>
- 3 · <https://github.com/search?q=lowpoly+sports+OR+soccer+glb+OR+gltf&type=repositories>

### 2. איצטדיוני כדורגל, מגרשים ומתקני צפייה

- 3 · <https://github.com/search?q=soccer+stadium+3d+model&type=repositories>
- 3 · <https://github.com/search?q=stadium+bleachers+OR+grandstand+gltf+OR+glb&type=repositories>
- 3 · <https://github.com/search?q=scoreboard+OR+floodlight+gltf+OR+glb&type=repositories>

### 3. ציוד מגרש וכדורגל (Balls, Goals, Cones, Kits)

- 3 · <https://github.com/search?q=extension%3Aglb+soccer+OR+football+ball&type=code>
- 3 · <https://github.com/search?q=soccer+goal+gltf+OR+glb&type=repositories>
- 3 · <https://github.com/search?q=training+cone+OR+dugout+gltf+OR+glb&type=repositories>
- 3 · <https://github.com/search?q=soccer+player+OR+jersey+OR+cleats+gltf+OR+glb&type=repositories>

### 4. ספורט נוסף (כדורסל, טניס, מרוצים ועוד)

- 3 · <https://github.com/search?q=basketball+court+gltf+OR+glb&type=repositories>
- 3 · <https://github.com/search?q=tennis+court+gltf+OR+glb&type=repositories>
- 3 · <https://github.com/search?q=sports+equipment+gltf+OR+glb&type=repositories>

### 2. מכוניות, תחבורה ופריטי רחוב (Low-Poly / Stylized)

- 4 · <https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models>
- 4 · <https://github.com/search?q=quaternius+glb+OR+gltf&type=repositories>
- 4 · <https://github.com/search?q=kenney+city+glb+OR+gltf&type=repositories>

### 3. עיר, תחנות אוטובוס, שלטי פרסומת, חנויות וחלונות ראווה

- 4 · <https://github.com/search?q=threejs+city+glb+OR+gltf&type=repositories>
- 4 · <https://github.com/search?q=street+props+gltf+OR+glb&type=repositories>
- 4 · <https://github.com/search?q=bus+stop+gltf+OR+glb&type=repositories>
- 4 · <https://github.com/search?q=urban+assets+gltf+OR+glb&type=repositories>
- 4 · <https://github.com/search?q=billboard+gltf+OR+glb&type=repositories>
- 4 · <https://github.com/search?q=neon+sign+gltf+OR+glb&type=repositories>

### 4. הנעלה, לבוש, דמויות ואביזרי שיער

- 4 · <https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe>
- 4 · <https://github.com/search?q=vrm+clothing+OR+hair+OR+accessories&type=repositories>
- 4 · <https://github.com/search?q=extension%3Aglb+shoe+OR+shirt+OR+hat+OR+hair&type=code>

### 6. דוגמת קוד קצרה לטעינת כל `GLB` ב-Three.js

- 4 · <https://www.gstatic.com/draco/versioned/decoders/1.5.7/>

## 20 December follow-up • nine supplied guides

Use this checklist alongside the index above on each relevant LIFE change. Record what was tested and what remains unverified. These file names refer to owner documents, not runtime dependencies.

- **life_graphics_rendering_polish_guide(2).md** — Check shader warmup, shadow budgets, PBR and output transforms.
- **life_character_controls_camera_guide(1).md** — Check stride against distance, touch zones, camera clearance and partial occlusion on stairs, at doors and in vehicles.
- **life_realism_detail_expansion_v2(1).md** — Review faces, period clothing, street activity, surface wear and spatial cues at player eye level.
- **LIFE_Expansion_Research(2).md** — Test each import in an isolated scene, verify provenance and measure the composed result before enabling it.
- **three_js_life(3).md** — Trace choices and scene state through saves. Review accessibility and sound alongside visuals.
- **github_three_js(3).md** — Check seating, equipment scale and sight lines from both stands.
- **github_3d_three_js(3).md** — Inspect street props, vehicles, rigs and UVs at near and far distances.
- **LIFE-GRAPHICS-BRIEF-MAPS-AND-ROOMS-2026-12-18(2).md** — Capture both cities at a named hour at 390×844 and 1366×768. Compare life:city-bench and life:glb-check. Record source, author, URL and license in ASSET-PROVENANCE and the import register.
- **LIFE_TLV_Street_Import(1).md** — Compare district bounds, disconnected segments and duplicate IDs. Walk all 23 anchors and verify period, traffic, entrances and bus stops against the active map.

### Two-city acceptance plan

1. Reproduce the entry spikes reported in the [pilot audit](pilot-audit-2026-12-20.md). Separate network, decode, shader compilation and first interactive frame. Test cold and warm starts on each device. Count input delay separately from loading time.
2. Restore an old save on a copy. Verify a walkable surface and reachable mission, preserving inventory, relationships and time. Compare active bus stop, map marker, HUD and interaction point after travel. Walk home → kiosk → stop → stadium → stand and back without teleporting.
3. Compare one room and one street at noon and dusk. Bake static contact AO first, retain moving shadows only where needed. Compare a cached 512px PMREM against the existing environment. Check reflections, exposure and texture memory after three transitions. Keep one tone transform. Test selective bloom on high quality only after frame targets pass.
4. Group repeated static meshes by cell, geometry and material. Compare Meshopt or Draco on representative GLBs and KTX2 on large textures with a fallback. Measure transfer, decode, GPU memory and p95 on the same route. Aim for ≤33.3 ms on low-end mobile and ≤16.7 ms on desktop. Reject visual regressions and memory growth.

**Verification scope** — documentation review against the nine owner guides, entry routes and the merged audit. No asset imports or runtime changes. Device measurements and route captures remain pending.
