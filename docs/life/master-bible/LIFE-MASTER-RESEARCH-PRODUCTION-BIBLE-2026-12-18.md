# LIFE MASTER — Research & Production Bible
**Dubel Team | 18 December 2026 | Consolidated developer reference**

## 0. Authority, scope and reading order
This single document consolidates all 15 supplied MD files. It is an engineering and research reference, not a new screenplay or permission to deploy. Current repository truth overrides historical status reports. The dated 18 December direction master governs presentation and UX; the cheats brief governs privileged QA and public secrets; the 17 December city completion and import briefs govern technical integration. Older sources are retained only for compatible research and useful implementation details. Undated documents cannot be reliably ordered by upload order.

**P0:** one playable runtime, narrative parity, responsiveness, navigation, input, overlay safety, save integrity. **P1:** cast, motion, rooms, city authenticity, cinematic polish and audio. **P2:** experimental sources and expansion. Director Mode mission jump is P0 for QA; public cheats follow secure isolation. Work in small measured batches, not wholesale rewrites.

**Engine:** plain Three.js r169, TypeScript, Next.js 14, Phaser 3.90, MakeHuman-derived shared skeleton, GLB/glTF + meshopt (documented versions; verify lockfile). No Unity, Unreal, React Three Fiber, parallel story engine, paid services, Google 3D Tiles or Cesium ion. Offline tools are not runtime dependencies. CC0 art only; permissive code with notices; geographic data separately reviewed. No real brands or unlicensed assets. English player-facing UI. Preserve canonical story, character identity, chronology, saves, club rules and existing private access.

**Conflict resolutions:** older walkthrough streaming and engine migration options are rejected; use existing geographic districts and offline data. Older #812 continuation instructions are historical (later brief reports merged); never reopen or duplicate blindly. Earlier merge permissions were task-specific, not blanket authority. Modern mockumentary mechanics are adapted to the period and existing story, not imposed as an FMV rewrite. Credits alone do not satisfy every ODbL obligation. Historical OSM snapshots are mapping history, not proof of historical buildings. Source claims and links are inherited research, not freshly verified; no live repo audit or external validation was performed for this consolidation.

## 1. Production roadmap and engineering gates


## 1.1 Runtime integration, performance, release evidence

_Source: `LIFE_City_Production_Completion.md`._

### 1. Start with current truth, not stale PR status
Fetch latest main, current open/merged PRs, changed files, merge bases, required checks and actual production deployment SHA. Establish a clean integration branch from current main. Inspect repo instructions, ecosystem rules and scripts before edits. Capture baseline on both URLs if accessible; use authorized owner/test credentials without bypassing access controls. Verify actual hosting pipeline (previously Cloud Run, not assumed Vercel). Do not expose secrets.

Historical snapshot from 17 December, to recheck:

| PR | Subject | Last observed status |
|---|---|---|
| #816 | Real Tel Aviv/Athens district | merged |
| #818 | Local street details: kiosks, cats, clouds, etc. | merged |
| #817 | 43 CC0 room furnishings | merged |
| #812 | Cast continuity, portraits, wardrobe, interiors | merged |
| #808 | Smooth walk / shader compilation / HUD readback | merged |
| #811, #804 | Ussishkin and era-specific stands | merged |
| #809, #803 | Act One cinematic opening | merged |
| #807, #805 | Driving, flats, economy and adult progression | merged |
| #801, #796 | Club games and 48 mission mini-games | merged |
| #815 | Restored THE WORKER cast, dialogue and drama | open; CI running |
| #819 | Cast faces, temperament, gait and CC0 motion clips | open; CI running; intended after #815 |
| #820 | First city spatial batching fix | open; untested; mergeability not established |

PR links: `https://github.com/maordubel/fanlife/pull/<number>`.
Review all newer relevant PRs, not just this list. #813 was superseded by #816; do not resurrect duplicate city implementation. Verify current versions of #815 and #819 and their checks; integrate #815 before #819 if that dependency still holds, reconcile conflicts semantically, rerun tests on the combined head. Confirm migrations required by #815 (including signed album functionality if still present) are actually deployed and compatible; do not repeat already-applied migrations. Review #820, amend or replace it if profiling shows it is ineffective. Keep all relevant feature changes; do not resolve conflicts by dropping story/graphics work. Produce a feature-to-runtime matrix showing each feature reachable in both city routes.


### 2. P0 — Measure and fix actual performance
Known code inspection starting points (verify latest contents): `lib/life/rush-render/look/district.ts`, `lib/life/rush-render/stage.ts`, `lib/life/hood/district/build`, `lib/life/rush-render/look/town.ts`, human motion and room-prop modules. Existing stage exposes profiling/stats hooks; inspect their actual API. Prior code inspection identified district-wide building/road meshes, up to 9,000/16,000 windows, static instancing with culling disabled, full street-segment searches per facade, detailed town fronts and expensive shadows. These are hypotheses until measured.

### Baseline and benchmark
- Record exact commit, browser, GPU/device, viewport, DPR, quality setting, cold/warm cache, route and story year. Test desktop 1366x768 and mobile 390x844 plus a real mid-range phone if available. Browser emulation is not physical-device proof; software GL is not real GPU performance.
- Record time to interactive/player control, network requests and bytes, JS long tasks, CPU/GPU frame time (where available), p50/p95/p99 frame times, worst hitch, FPS, renderer calls/triangles/programs/textures, heap and GPU resource proxies. Compare equal route/quality/camera before vs after. Use a reproducible 60–120s scripted walk/run/turn and room transition. Include cold boot and repeated transitions.
- Isolate startup CPU, network, GPU geometry, shadows/postprocessing, collision/navigation, animation and UI separately. Temporarily disable subsystems for profiling only; do not ship stripped content.

### Geometry and visibility
- #820 introduced 96m static prop/window cells and computed bounds; validate correct frustum culling and lifecycle disposal. More cells can raise draw calls; tune cell sizes against measured performance (e.g. 64/96/128/192m). Avoid indiscriminate culling of moving buses, gulls, animated laundry or characters with stale bounds.
- Partition large building/road/facade meshes into suitable spatial tiles, preserving all footprint coordinates, winding, normals, UVs, colors, material and shadow flags. Preserve road seams, sidewalks, crossings and coastline. Use correct bounds and shared geometry/material resources. Avoid duplicate geometry or per-frame allocation. Keep geographic/collision data separate from presentation LOD.
- Use near/mid/far detail with hysteresis: hero and nearby named characters, room entrances, facades and key landmarks retain detail; distant windows, railings, foliage, cars, small props and rooftop details use simpler forms or visibility cutoffs. Distant silhouettes and iconic skyline remain visible. No hard pop-in on cinematic shots; prefetch before camera cuts and bus travel. Do not remove content permanently or shrink playable geography to achieve FPS.
- Replace repeated full-map facade/street scans with an indexed segment query where profiling justifies it; preserve selection semantics and stable seeded results. Index collision/raycast candidates if measured costly. Never substitute visual culling for gameplay collision or navigation correctness.

### GPU/CPU/render pipeline
- Maintain #808's stable light count and shader prewarming; check regressions in district path. Warm common shader variants in bounded work before use, not a single blocking giant compile. Avoid synchronous framebuffer readback on routine frames.
- Restrict expensive dynamic shadow casters to relevant nearby objects; use static/baked/contact alternatives when suitable. Keep shadow camera stable, use quality-dependent map size, avoid unnecessary updates and preserve visual consistency when turning or indoors.
- Profile transparent foliage, glass, clouds, postprocessing, bloom and pixel fill. Adapt quality/resolution gradually with hysteresis and bounds; don't use constant resize loops. Keep desktop high-quality and mobile readable. Use frame-time feedback, not user-agent assumptions. Never change gameplay timing with rendering quality.
- Stream assets per district/room using bounded concurrency, caching and cancellation; prioritize player, route and immediate room, then surroundings. Reuse shared textures and model resources. Dispose stage-owned resources once and never dispose shared assets still used elsewhere. Guard async callbacks after stage teardown. Maintain GLB/glTF meshopt support, 256–512px small textures where appropriate, WebP/KTX2 only where supported. Prior budgets: people under 7 MB, new room props under 1.5 MB per room. Verify actual transfer bytes; preserve placeholders until real assets are ready.
- Keep simulation timestep independent from rendering; clamp catch-up on resume, interpolate transforms, avoid React updates on every frame, throttle distant NPC animation and noncritical UI. Check touch input and frame pacing while shaders/assets load. No background loop leaks across route changes, PWA resume or room entry.
- Check production asset delivery: HTTP failures, 429s, cache headers, compression, stale JS chunks, GLB/texture errors, service-worker versioning. Historical #806 raised Cloud Run concurrency; verify actual current configuration and don't change billing/capacity without need and owner approval.


### 3. P0 — One complete story and gameplay runtime
Trace the route query to district selection, world construction, stage, director, dialogue, room renderer, animations, minigames and save/load. Ensure new cities do not bypass current gameplay hooks. Reuse shared components, do not copy code into city-specific versions. Preserve stable actor/room/mission/collectible IDs; map them to new geography. Every story anchor has a valid walkable approach, usable door or interaction radius and correct camera. Validate all age/era changes, room layouts, home relocation, bus, driving, stadium entrances and save restoration. Validate navigation from every mission spawn; correct inaccessible anchors rather than teleporting past content.

- #815 reported 1,278 Hapoel conversations, 824 portable conversations, 114 adult scenes, 345 choices, roughly 80 dramas, callbacks, check-ins, endings and album rewards. These are PR-reported figures, not independent proof; compare current runtime manifest and branch tests. Check chronological order, conditional branches, characters introduced at the right age, consequences persisted, club-local naming/currency and no accidental Hapoel dialogue in Athens. Verify original THE WORKER cast and screenplay restoration without reducing dramatic depth.
- #819 reported 47 distinct cast profiles and 423 KB CC0 retargeted clips (body+clips 6.85 MB). Verify actual shared rig/clip binding, facial variation, eyes, wardrobes, age continuity, distinct gaits, sitting and conversational gestures. Check that city=1 uses this same cast and animation system. Existing PR explicitly lacked foot IK on slopes/stairs, object sockets and lip sync; these are gaps, not completed features. Address important visible defects: foot sliding, abrupt transitions, hand contact with door/cup/rail, head/eye focus, natural blinks, breathing and weight shift. Implement targeted shared-engine fixes where feasible, not an unbounded new motion system. Maintain known character identities and visual references. Verify motion on real models in actual gameplay; if new assets required, license and provenance first (CC0 art, approved permissive code), offline retarget/export, no runtime API dependency.
- #817 reported 43 real furnishings: validate actual loaded props in home, kitchen, bedroom, kiosk, cafe, school, club shop, changing room, office, stadium corridor and other reachable venues. No missing textures, oversized props, clipping, blocked doors or collisions with furniture; retain era-appropriate objects and room transition/camera behavior.
- Verify Act One, radio, dialogue choices, cinematic cuts, game prompts, matchday, football/basketball stands, Ussishkin, club minigames, nine gate integrations, economy, flats, driving, inventory, archive, album and endings. Do not rewrite approved screenplay simply to make routing easier. Verify any external archive links use clear exit/return behavior and do not lose saves.


### 4. P1 — Visual polish with real city identity
Preserve the newly reconstructed street network and approved visual details. Improve only where visible in play: pavement and curb continuity, facade proportions, doors/shopfronts, balconies, shutters, local kiosks, vehicles, street furniture, vegetation, signage under current brand rules, natural daylight/night, reflections and material wear. Tel Aviv: Bograshov, promenade, Charles Clore, Jaffa, Bloomfield approaches; Athens: Ampelokipoi, Alexandras, Leoforos. Use actual route data and existing reference materials; no invented claim of exact historical reconstruction. Honor era-specific building/stadium changes, cars, street furniture and local identity. Preserve iconic skyline; do not turn Athens into Tel Aviv with different colors. Maintain club-specific artwork and current rules. Compare matching before/after screenshots on both platforms and across day/night and indoor/outdoor. No new heavy asset imports just for decoration; import only proven, licensed, budgeted assets that solve an actual gap.


### 5. P0 — Mobile and desktop UX
- Mobile: thumb-reachable movement/action controls, touch targets >=44 CSS px where feasible, no accidental browser scroll/zoom in gameplay, safe-area insets, orientation and resize handling, readable prompts and dialogue, clear focus and interaction feedback, no overlay covering player or critical controls. Test portrait/landscape, multitouch (move + action), touch cancellation, interrupted/resumed app. Mini-games must be legible and playable without tiny controls.
- Desktop: keyboard/mouse controls, camera and sprint responsiveness, appropriate resolution/quality, readable HUD without oversized overlays, reliable focus after dialogs and minigames. Verify resize/fullscreen, Escape/pause, and keyboard navigation. Preserve existing control mappings unless a demonstrated defect requires change.
- Both: stable camera with no wall clipping or violent jumps, no black frames during transitions, no motion-dependent timing differences, reduced motion support, clear input hints appropriate to device. No blocking overlays after asset failure; graceful fallback. Keep existing saves and progression intact.


### 6. Test plan and release gates
Run current repo lint/typecheck/tests/build, relevant existing LIFE city/district, story/drama, cast/motion, room/props, navigation/survey, light keeper, minigame, provenance, brand and access guards. Discover actual scripts and test names; do not invent commands or claim passes. Add targeted regression tests for tile coverage, culling bounds, no lost instances, shared asset disposal, stable geographic anchors and route parity. Run combined-head CI. If parallel work merges, update integration branch and repeat affected checks.

For **each** city and platform: new game to first control; walk/run/turn; interact with father and another named NPC; enter/exit home and kiosk; complete a real branching dialogue and mission; travel to stadium; exercise a minigame; save/reload; jump era; revisit room; test bus/driving where unlocked. Check no missing objects, duplicate NPCs, unreachable doors, wrong club assets, broken event callbacks, console errors or unhandled network failures. Use seeded test saves for later ages; do not modify owner production save. Test a non-city route for regressions. Use representative captures at 390px and 1366px, plus physical devices if possible.

Proposed acceptance targets (not previously measured; agree adjustments only with evidence): desktop ~60 FPS on suitable hardware, p95 frame time <=20ms; mobile sustained >=30 FPS on supported mid-range device, p95 <=40ms; no recurring visible hitches during traversal; no steady-play long tasks >100ms without explanation; cold/warm startup measurably improved vs baseline and no feature regressions. Record exact device and settings. If targets fail, profile and iterate rather than hide the numbers. If physical device unavailable, state that explicitly and do not label it verified. Require zero critical blockers, no new errors, no missing content, no major visual regressions. A screenshot alone is insufficient proof of playability.


### 7. Merge, deploy and verify the actual owner build
1. Review combined diff, checks, migrations, provenance and access rules. Merge only green, compatible PRs in dependency order. Do not bypass protections. Capture final main SHA.
2. Follow the actual existing deployment workflow. Check build/run status and logs; confirm the production revision matches the final main SHA, not merely a successful earlier build. Preserve rollback path and prior good revision. No unrelated infrastructure changes.
3. Reopen both exact URLs using authorized test access, confirm new city is active, deployed asset version is fresh, and story/motion/room changes are present. Check cold and warm loads, route navigation, input and save continuity. If a regression appears, fix or roll back safely and verify again. Do not announce availability until production verification succeeds.
4. Provide concise owner-facing release report with URLs, final SHA/revision, PRs and status, before/after metrics, tests and screenshots/video evidence, content parity matrix, mobile/desktop proof, unresolved gaps and explicit readiness verdict. If blocked by access, CI, deployment or device availability, say exactly what was done and what remains. Do not promise background work; use actual available tools.


### 8. Required execution discipline
This is an implementation task, not a request for another plan. Start by inspecting live repo and PR state; make measurable changes, test, iterate, integrate and deploy where authorized. Prioritize smooth gameplay and complete content over decorative additions. Use existing code and assets first. Avoid duplicate work from other agents and unnecessary credits. No premature success claims. The owner's acceptance is a playable, current, visually polished and story-complete LIFE in BOTH real cities, on desktop and mobile, with an evidence-backed release.


## 2. Game direction, interaction, UX and narrative parity — controlling specification

_Source: `LIFE_GAME_DIRECTION_UX_MASTER(1).md`._

### 0. Implementation order — read this first

1. Inspect the actual current branch and inventory the narrative graph, input stack, scene renderer, both city maps, assets, save format and performance baseline. Do not invent paths, node IDs or available mechanics.
2. Lock the canonical narrative before touching any presentation: characters, years, chronology, historical facts, mandatory information, choices, conditions, consequences, rewards, relationships and endings.
3. Introduce a reusable direction layer that maps existing story beats to meaningful actions, world interactions, staged dialogue and audiovisual reveals. Do not create a second story engine.
4. Build and play a complete vertical slice: home → street → character encounter → period-appropriate object → mission/action → discovery → return to free movement. Use the actual nearest equivalent sequence in each club's script, without rearranging it.
5. Tune touch, camera, legibility, interaction latency and city navigation before expanding. Then convert the remaining scenes systematically, not just the first chapter.
6. Ship in a small number of cohesive PRs with a rollback switch, proof of gameplay, narrative parity checks, and mobile/desktop performance results. Do not merge merely because screenshots look good.

**Priority rule:** story integrity and smooth control > understandable actions > cinematic quality > decorative effects. Never sacrifice the first two for the last two.

---


### 1. Core philosophy — from the supplied UX brief to LIFE

The supplied `ux.md` defines a mobile mockumentary quest based on diegetic interaction, short-form pacing, familiar mental models, immediate feedback, and JSON scene nodes. Preserve those five pillars, but adapt them to a playable 3D city instead of replacing LIFE with an FMV application.

| Original pillar | LIFE interpretation | Necessary adjustment |
|---|---|---|
| Diegetic UI / action over dialogue | Doors, radios, shirts, tickets, streets, characters and props become the interface | A small non-diegetic HUD is permitted for accessibility, objectives and controls |
| 10–30-second clips | Short dramatic units with action or meaningful observation between them | Not a cap on emotional scenes, actual dialogue, walking gameplay or a whole mission |
| Familiar tools | Radio dial, paper map, newspaper, ticket, phone, album | Select tools according to scene year; modern UX does not mean smartphones in the 1980s |
| Micro-rewards | Object motion, reaction, audio, reveal, memory | Meaningful interactions respond; do not reward random tapping with currency or invented story branches |
| Live mockumentary | Blocking, reactions, atmosphere, selective archival inserts | Never add narrator lines, interruptions or documentary content that alters the approved story |
| JSON nodes | Data-driven presentation sidecar | Existing story reducer remains sole authority; no duplicate transitions or effects |

### 1.1 Non-negotiable direction rules

- **Show → let me do → show the consequence.** Avoid explain → choose → explain → next.
- More usable buttons, fewer multiple-choice panels. Buttons must express verbs: `OPEN`, `LISTEN`, `FOLLOW`, `ENTER`, `INSPECT`, `SHOW TICKET`, `PLAY`, `WAIT`, `LEAVE`. Only expose verbs that are valid now.
- Keep the world visible whenever possible. A conversation is staged in the street or room, not automatically a separate screen.
- Action and reaction belong together. The world should acknowledge input before a server round trip finishes, without falsely confirming irreversible outcomes.
- Let story information emerge through approved dialogue, objects, staging, movement, sound and existing archive assets. Never remove an essential fact just to reduce text.
- No mandatory QTE in every scene, no empty collectathons, no button spam, no hidden punishing timers, no artificial wait, no new morality meters or arbitrary rewards.
- Cinematic restraint matters: tension, humour, joy, awkward silence and grief require different rhythms. Do not direct grief like a short-form comedy feed.

### 1.2 What is locked vs editable

| Locked | Editable by this work |
|---|---|
| Story nodes, historical timeline, characters, dialogue content/intent, branches and outcomes | Camera, framing, pacing between existing lines, timing of visual cues |
| Original decision semantics and availability | Physical expression of a choice, icon/verb label, accessible fallback |
| Rewards, inventory changes, relationships, mission completion, endings | Animation, SFX, haptics, reveal and feedback presentation |
| Required scene information and story prerequisites | Where it is displayed, caption pagination, nonblocking delivery if safe |
| Current city/club identities and assets that are approved | Collision/seam fixes, readability, navigation cues, lighting corrections, optimization |

No new dialogue, alternative outcome, branch, character, historical scene or canon-changing action without separate owner approval. If there is no equivalent action for a nuanced choice, retain a short explicit choice. Preserve the full original wording in a detail/review mode if a compact label is used.


### 2. Research → concrete translation

The first five games come from `ux.md`; the additional games and production references were researched for this expansion. References are inspirations, not assets or licensed code to import. Sources are linked in §20.

| Reference | Documented principle / feature | Apply to LIFE | Do not copy |
|---|---|---|---|
| Not For Broadcast [R1] | Active control of a live broadcast | Tune radio, operate a relevant console, select camera/archive views when the script supports it | Censorship task in unrelated family scenes |
| Hypnospace Outlaw [R2] | Explore a simulated network and discover its pages | Era-correct fan fanzine, noticeboard, forum or archive search | A universal fake Discord interface in every decade |
| Her Story [R3] | Search terms reveal related recorded testimony | Optional match, player, season or shirt search in an archive; suggestions from already encountered facts | Required obscure keyword guesses that block progression |
| IMMORTALITY [R4] | Visual match cuts connect recorded footage | Inspect an existing object or approved image to reveal a related memory/archival item | Uncontrolled jumps across chronological story gates |
| The Stanley Parable [R5] | Exploration and player choice are central | Where approved, express refusal by leaving or waiting instead of selecting 'I refuse' | Invented rebellion endings or treating tab-switching as refusal |
| Florence [R6] | Small bespoke interactions communicate relationship beats | Show a ticket, arrange an existing photo, hand over an item when meaningful | A puzzle for every line of dialogue |
| Firewatch [R7, R8] | Story-rich exploration with a handheld radio; developer dialogue/event tooling | Walk-and-talk, proximity conversations, object prompts, dialogue interruption policy | A universal full-screen dialogue mode or unconditional voice interruption |
| Half-Life 2 postmortem [R9] | Iterative integration of levels, gameplay, story and acting | Teach mechanics inside scenes; validate with playtests; convey objectives through spaces | Blindly copying the genre or action combat |
| Before Your Eyes [R10] | An interaction itself conveys the theme of memory | Let a meaningful object or moment carry emotional weight; preserve deliberate quiet | Webcam tracking, forced blinking or involuntary story skipping |
| As Dusk Falls [R11, R12] | Accessible interactive drama and optional mobile input | Clear action labels, adjustable timing, alternatives to gestures | Make LIFE into a branching film controlled by votes |
| Season developer interview [R13], Level Design Book [R14, R15] | Landmark-led exploration and deliberate pacing | Discover locations from sightlines, paths, signs and sound; alternate action and quiet | Map filled with identical glowing tasks |

No source establishes that a particular generation universally wants one UI or a fixed attention span. Treat rapid responsiveness, understandable controls and meaningful play as hypotheses to test with target players, not demographic facts.


### 3. The LIFE experience loop

```
NOTICE → APPROACH → INTERACT → REACT → DISCOVER → CONTINUE
   ↑                                               |
   └───────────── free movement / next beat ────────┘
```

A meaningful loop can take 5 seconds (inspect a scarf) or minutes (travel, play football, experience a match). Each step must have a reason. Discoveries and progression are not synonymous: optional memories may enrich the world without advancing the main story.

### 3.1 Rhythm by beat type

| Beat | Presentation direction | Initial target (tune in playtest) |
|---|---|---|
| Arrival / orientation | Establish place, year, nearest recognizable goal; give control | 2–5s of establishing framing unless the story requires more |
| Character encounter | Gaze, movement, ambient audio, short contextual greeting | Interaction available immediately when reachable |
| Conversation | Caption/voice by phrase, visible speaker, contextual verbs | Generally 1–2 caption lines; player-controlled pace |
| Object interaction | Inspect, rotate if supported, listen, hand over, open | Local feedback in next few frames |
| Action sequence | Clear goal, playable action, one short onboarding prompt | 10–60s depending on mechanic; not arbitrary cap |
| Archive / memory | Show existing asset, title/date, relevant context | Usually 10–30s video segments; pause/replay/close |
| Emotional scene | Protect pauses, performance and reaction shots | No imposed 30s limit, no fake urgency |
| Transition | Camera blend, door, visible destination, continuity | No avoidable blank or repeated loading screens |

Distinguish time spent **playing** from time spent **waiting**. An intentional walk with meaningful atmosphere and control is not automatically dead time. A forced walk with no information, choice or interesting surroundings is a candidate for reduction. Where script timing matters, preserve it and improve how it is staged.

### 3.2 Example minute of play (illustrative, not a new script)

| Time | What the player sees / does | System direction |
|---|---|---|
| 0–5s | Recognizes the room / street and objective | Quick establishing shot → playable camera |
| 5–15s | Moves toward an existing character or prop | Light, sightline and spatial audio guide attention |
| 15–24s | Interacts with object or person | Character turns; existing line plays as caption/voice |
| 24–32s | Takes a meaningful action instead of answering a generic menu | Context verb or world target maps to existing choice |
| 32–42s | Sees character and world reaction | Canonical consequence applied once |
| 42–52s | Discovers a relevant location/memory or proceeds | Reveal with brief audiovisual feedback |
| 52–60s | Walks onward, stays to inspect or returns to objective | Free movement restored; optional cues available |

Never use this schedule to reorder an existing scene.


### 4. Interaction grammar: a small number of verbs, many uses

| Verb / gesture | Mobile | Desktop | Use |
|---|---|---|---|
| Move / look | Existing touch movement and camera controls, separated zones | Existing keyboard/mouse bindings | City and interiors |
| Interact | Tap prominent contextual button or reachable target | Remappable interact key / click | Doors, people, items |
| Inspect | Tap object / `INSPECT` | Click / interact key | Photo, scarf, ticket, newspaper |
| Hold | Visible progress, release to cancel before commit | Hold key / toggle alternative | Tune, deliberate action only where meaningful |
| Drag / swipe | Drag object/dial, direction hint | Mouse drag or step buttons | Tuning, existing object placement, page turns |
| Select intent | Tap concise labelled action | Keyboard navigation / click | Existing consequential conversation choices |
| Back / pause | Persistent accessible control | Escape / pause | Inspect exits, settings, resume |
| Listen / replay | Tap play, pause, replay | Same via key/click | Approved audio / subtitles |
| Navigate / search | Tap map cue, suggested tags, optional input | Mouse / keyboard | Existing points and archive |

Use a common interaction contract with `intent`, `targetId`, `inputPhase`, `source`, `sceneVersion` and accessibility alternative. Each valid action has a visible affordance and an understandable result. Do not attach narrative consequences to a raw gesture without checking scene, eligibility and intent.

### 4.1 More buttons does NOT mean more clutter

- Explore: one large primary action plus up to two contextual secondary actions, with movement/camera independent. `Map`, `Pause` and access to inventory remain stable.
- Inspect: `TURN` / `ZOOM` only if useful, `TAKE` or `SHOW` only when canonical, `CLOSE` always available if safe.
- Dialogue: 1–3 meaningful intent buttons at a time as a design preference; expose additional existing valid choices in an accessible list without hiding or changing them. Do not truncate the decision set to fit three buttons.
- Mini-game: big controls near the thumb, short instruction, start/retry/exit where allowed. Never require tapping tiny HUD text.
- Every button has rest, focus, pressed, busy, disabled and result states as applicable; disabled controls explain why. Icon + short verb, not icon-only for unfamiliar commands.
- Avoid permanent floating button clusters. Show contextual controls only when useful; never move a control under a player's finger during commitment.


### 5. Replace the dialogue exam with character direction

### 5.1 Conversion protocol for EVERY existing dialogue node

1. Identify the dramatic purpose and the exact facts that must reach the player.
2. Inventory existing options and outcomes, their requirements and any effect of silence/refusal.
3. Mark each line as essential, optional flavour or repeated presentation (do not delete from script).
4. Pick a mode: proximity line, walk-and-talk, object inspection, physical action choice, explicit intent choice, emotional cinematic, archive insert.
5. Attach the exact canonical line/choice ID; use original line assets or text. Split long text into readable captions without changing meaning/order. Allow replay or a journal transcript of information already received.
6. Stage eye direction, body orientation, hand/object motion, shot size, pauses, background behaviour and sound using existing resources. If assets are unavailable, fall back to captions and modest camera direction, not invented VO.
7. Deliver the reaction and restore movement; record the exact existing effect once.
8. Check that the player could understand the choice and received all mandatory information with sound off, and can complete it with keyboard or simple touch.

### 5.2 Decision presentation matrix

| Existing choice type | Preferred staging | Safe fallback |
|---|---|---|
| Agree to accompany someone | Character moves toward exit; `FOLLOW` | `GO WITH [NAME]` explicit button |
| Decline invitation | `STAY` / `DECLINE` or deliberate walk away if fully equivalent and clear | Original choice text |
| Give or keep an item | Show actual object, `HAND OVER` / `KEEP` | Original options including recipient |
| Choose destination/person | Highlight both eligible destinations; deliberate select or enter | Accessible destination list |
| Ask a specific question | Select subject chip or `ASK ABOUT ...` | Full dialogue option; no guessing |
| Nuanced conflict or moral choice | Short distinct labelled intents with full original wording available | Explicit choice; do not turn nuance into swipe left/right |
| Automatic progression | Existing line/animation ends then return to play | `CONTINUE` or player-paced caption control |

Walking away should only commit a refusal if that is already an existing choice, explicitly signalled and deliberate. Leaving range, camera movement, loss of focus, screen lock or a slow device are never consent or refusal. Avoid automatic timer defaults unless they already exist in canon and the timing is accessible.

### 5.3 Cinematic coverage without losing control

- Approach: wide/medium world shot; avoid snapping camera on every NPC.
- Conversational beat: medium or over-shoulder framing, visible eyes/face where assets allow, restrained shot/reverse-shot. Keep UI outside faces and relevant props.
- Reveal: insert or close-up on actual item, then reaction shot. No fake close-up of unmodelled detail.
- Emotional beat: hold framing long enough to read performance; allow pause and replay. No score toast over the moment.
- Exit: restore pre-conversation camera orientation smoothly; input lock only where strictly required, with guaranteed release on cancel/error.
- Walk-and-talk: queue approved lines, check range and priority; pause/resume or log interrupted lines. Prevent two simultaneous essential speeches. If player runs away, do not advance a required story gate silently.
- No forced camera shake, rolling horizon, aggressive zoom, constant flashes or speed ramp. Reduced motion mode disables nonessential effects.


### 6. The city is the interface: map discovery and navigation

Use the existing new Tel Aviv and Athens maps; no new city replacement or additional club rollout in this pass. Shared mechanics, separate approved coordinates, period props, club identity and route staging.

### 6.1 POI lifecycle

```
UNDISCOVERED → HINTED → SEEN → DISCOVERED → VISITED
                                  └→ STORY_AVAILABLE (only if canonical gate open)
```

Discovery state is presentation metadata, not story completion. A visible stadium before a story unlock may be observed but does not grant premature access. Mandatory objectives never require random search; discovered points remain on the map. Every meaningful existing map point gets a reason to exist: interaction, story, navigation landmark, atmosphere, or explicitly marked future/unavailable location. Do not fill all buildings with invented content.

| Cue tier | Direction | Example |
|---|---|---|
| Natural | Visible landmark, period signage, crowd, character gaze or spatial sound | Stadium silhouette / kiosk sign |
| Subtle | Edge-of-screen arrow or soft highlight when appropriate | Direction to current destination |
| Assisted | Optional route arrow and map pin, available on demand | `SHOW ROUTE` |
| Recovery | Clear route from current valid position after getting lost | `HELP ME FIND IT` without changing story |

Use actual paths and walkable entrances. Avoid bright arrows on every street. A player should be able to explore with cues reduced, and also turn on explicit guidance. For a required hidden destination: provide an objective + landmarks + optional route; never force a hidden-pixel hunt.

### 6.2 Seam and usability pass (not a graphics rebuild)

- Inspect all traversable boundaries between city chunks and interiors: collision continuity, walkability, slope, stairs, sidewalk/road height, door triggers, clipping, duplicated surfaces, invisible walls, load pop-in, portal direction and return points.
- Eliminate arbitrary walls that teleport between adjacent areas. If streaming/portal boundaries remain necessary, make them a plausible doorway, passage, or clearly signalled transition, with matching exit position, direction and camera. Never teleport on accidental side contact.
- Provide spawn safety and recovery to last valid position without granting progress. Test both crossing directions, sprinting, edge approaches, returning and revisiting after reload.
- Lighting: readable player silhouette, entrances and interactables at every existing time of day; balanced exposure and shadows. Do not change canonical time or historical visual identity. Test in bright mobile conditions.
- Camera: keep player position and direction obvious; tune follow distance, collision correction, occlusion handling and smoothing against actual geometry. Avoid abrupt rotations at zone changes.
- Period authenticity: retain Tel Aviv vs Athens architecture, street identity, local language signage and club-specific details. English UI is separate from diegetic signage. Respect existing colour rules on club-identified items.
- No expensive decorative effects until baseline movement is responsive. Test low settings and dense city areas, not empty rooms only.


### 7. Action patterns — convert the existing scene, do not add a quest

Examples are recipes to match to verified scenes. If the scene or option does not exist in canon, mark it N/A instead of creating it.

| Scene type | Old-style risk | Better direction | Preserve / guard |
|---|---|---|---|
| Home / family | Long explanation followed by generic replies | Character gaze, familiar room, captions in world; pick an existing item or explicit response | Family conflict, exact choices and timing |
| Kiosk / Rafi | Full-screen dialogue panel | Walk up, bell/ambient music if approved, inspect actual object, talk while counter stays visible | Character, era, approved music rights; no extra transactions |
| Radio broadcast | Read match report | Locate radio, tap power, turn dial with buttons alternative, hear approved audio or read synchronized captions | Correct historical event; no fictitious score; hint if tuning fails |
| Bus / travel | Click to travel; wait | Visible destination and departure cue; walk/board using existing travel logic; if actual chase exists, use its mechanic | No newly invented chase or missed-bus penalty |
| Neighbourhood football | Read instructions; quiz | Show ball and goal, let player make first pass/shot; short context-specific objectives | Existing scoring/result logic, controls, team identity |
| Training / tryout | Multiple text confirmations | Reach training location, greet, play existing drill; coach reacts | Existing eligibility and effects |
| Shirt / scarf / ticket | Generic item list | Inspect real existing asset; zoom; show/keep/give through current inventory API | Canonical ID, rights, owner, transfer and memory semantics |
| Street meeting | Long interruption | NPC approaches, walk-and-talk or two short contextual intent controls | Original relationship branch |
| Match day approach | Follow waypoint through empty streets | Crowd/ambient clues and visual destination; let player navigate | Current city route, actual match and era |
| Stadium entrance | `Next` to stand | Approach valid entrance, `SHOW TICKET`, transition with continuous camera and sound | Existing access requirements; no invented ticket check |
| Stand / terrace | Exposition about fan life | Existing chant, tifo, reaction or vote mechanics; look around; show crowd mood | Historical result, original outcomes, audio rights |
| Archive / FanLife shop | Exit game into web page unexpectedly | Inspect existing items in scene, compact overlay, explicit external link and return | Existing integration and inventory; never change prices |
| Consequential decision | A/B/C menu covering screen | Clearly labelled intentions or equivalent world actions; reaction shot | All original options, effects and endings |
| Day change | Abrupt fade + text wall | Brief dated scene-setting card, ambient shift and playable arrival | Exact calendar and chronology |
| Ending | Stats dump | Existing final scene, restrained montage of actually earned memories, optional recap | Exact ending condition; no new endings |

### 7.1 Three implementation cards (illustrative)

**RADIO — listen to the story, not a report.** Entry: canonical radio scene eligible. Present the actual period radio in the world or lightweight inspect overlay. Show power and tuning controls only if supported. Tuning yields static and a clear station cue; offer `AUTO TUNE` accessible fallback. Play only the approved broadcast asset or existing captions; show date/context if already available. When mandatory information is delivered, allow original next action; no new failure branch for imprecise tuning. Restore room and audio mix. QA: sound muted, autoplay rejected, slow network, back/resume, both control methods.

**CHARACTER — intention becomes visible.** Entry: original encounter. NPC face and gaze react on approach. Existing line appears in captions; `FOLLOW`/`STAY` only if those correspond exactly to valid options. Both must be visible and neutral. Show recipient/object as applicable. Commit via canonical choice ID, play existing reaction, return movement. QA: walk outside trigger radius, double tap, pause, refresh, original branch parity. If no equivalent action exists, use explicit full choice text.

**STADIUM — discover the destination.** Entry: existing match-day gate. Stage actual walkable route with recognizable approach and crowd cues. Let player request route assistance. `ENTER` or `SHOW TICKET` only if allowed by canon. Preserve exact venue/time/result. Transition through correct entrance; reveal stand with readable lighting and player control. QA: incorrect route, disabled gate, mobile touch, both entrance directions where allowed, no camera/collision jump.


### 8. Screen, HUD and UI system

### 8.1 Explore state (layout schematic, not visual mock-up)

```
┌──────────────────────────────────┐
│ Day / year     Objective     Map │
│                                  │
│        PLAYABLE WORLD            │
│        NPC / object              │
│                                  │
│ [Speaker: readable caption]      │
│ MOVE                     [OPEN]  │
│                          [LOOK]  │
│              Pause               │
└──────────────────────────────────┘
```

Mobile: movement thumb area on one side, camera gesture on the other, context action near thumb but not on top of camera zone. Use safe-area insets, dynamic viewport, landscape/portrait responsive layouts according to actual supported game mode. Portrait is particularly useful for object/phone/archive screens; do not force city gameplay into vertical video. Keep browser zoom and accessibility settings where possible.

Desktop: use wide world view, same semantic verbs, shortcuts beside labels, mouse target hover and keyboard focus. Do not simply stretch mobile UI. Keyboard/controller where actually supported; don't claim controller support without implementation. Avoid hidden actions relying only on hover.

### 8.2 Visual language

- Preserve FanLife's existing visual identity and historical feel; period surfaces can be analogue while interaction design is contemporary and crisp.
- Use reusable icon set and type hierarchy, restrained panels, consistent spacing; stable primary action position. UI chrome should not obscure the game.
- Set 44×44 CSS px minimum product target for frequent touch actions (48–56 preferred; W3C enhanced criterion is AAA, not the general AA minimum [R16]); add spacing and prevent hitbox overlap. Enlarge 3D object selection via reachable context fallback.
- Default captions readable at normal mobile distance, usually 1–2 lines. Offer sizing and solid background; identify speaker and essential offscreen sounds, never use colour alone.
- Prioritize contrast on varying scenes, focus outline, no text on moving noisy areas without backing. No decorative enemy-club colour on club-identified items contrary to existing rules.
- Normal transitions short (roughly 120–250ms for simple UI, longer camera blend if comfortable); reduced motion eliminates unnecessary movement. Local pressed state immediately; no blocking decorative animation before control is returned.
- Objective copy: short verb + object + location only when needed (`Find the kiosk`, `Talk to Rafi`); detail available on demand. No large tutorial paragraph. Teach with a safe first action, then dismiss the prompt when learned.

### 8.3 Overlay ownership

Single overlay stack/input focus owner. States: `explore`, `conversation`, `inspect`, `archive`, `minigame`, `cinematic`, `pause`, `recovering`. The current engine decides actual implementation; do not make competing global modal systems. Every overlay defines entry, return camera/input, back behavior, focus trap if modal, escape, loading/error states. Archive opens inside game first; external link explicitly says `Open full archive (leaves LIFE)` and resumes safely. Never launch another page implicitly. All-TIME XI, trivia, shirt memory and other existing FanLife features use current integration and original graphics where required; this spec concerns their contextual entry/exit and usability, not replacing their rules.


### 9. Audio, captions and feedback

Audio should establish where the player is and what matters. Layer approved ambient sound, character voice if available, interaction Foley and music. Crossfade between street/interior/stand; prioritize voice and essential cues with gentle ducking. Do not add a soundtrack to every silent scene. Do not invent authentic archival radio or chants; use licensed/approved assets with provenance or neutral placeholders explicitly labelled in dev only.

Audio unavailable? The game still works. Caption events derive from existing approved text, timed to playback when VO exists. Without VO, player-paced readable captions and animation provide the same information. Avoid synthetic voice rollout as a prerequisite. Expose master/music/effects/voice volume, captions, replay and reduced effects. Browser autoplay can be blocked; offer a first deliberate activation and handle rejected `play()` [R20]. Haptic APIs are optional, not guaranteed (particularly mobile browser variance); always provide visual feedback.

| Action state | Feedback | Rule |
|---|---|---|
| Target becomes available | Small contextual icon/verb | No flashing or audio spam |
| Press | Depressed button / hand/object acknowledgment | Immediate local feedback |
| In progress | Small progress indicator only if useful | Cancel where safe |
| Success | Physical result, character reaction or brief cue | Canonical progress only after commit |
| Failure | Clear reason, retry/alternative | No silent dead end or new penalty |
| Discovery | Brief place title / memory reveal | No forced pause or reward spam |


### 10. Modern discovery interfaces from the original brief

### 10.1 Live Director Mode

Use only for an existing broadcast/recording/interactive archival beat. Prefer one video player, angle tabs if approved alternate footage exists, play/pause, relevant hold control only where canonical. Preserve clip timing; time windows pause when backgrounded or buffered. Do not implement mandatory censorship or branch on missing a time window unless already authored. Radio mode is often the lightweight period-appropriate equivalent.

### 10.2 Fake OS / Feed

Implement as an optional presentation of existing records. 1980s: paper newspaper, club noticeboard, radio and physical album. 1990s: period devices and print media; digital only where accurate for time/place. Later: existing era-appropriate phone/messages/forum if script supports them. Readable modern controls around the surface, not anachronistic UI inside it. No fake external service or invented messages; do not borrow logos/assets without rights.

### 10.3 Tag & Keyword Engine

Index existing canonical IDs, title, permitted tags, aliases and year/club. Scope results by current unlocks; don't leak undiscovered scenes or spoilers. Suggested tags come from encountered material, with tap alternative to typing. Optional search may explore related approved archives without changing story. Empty results show examples or alternative browse, never a progression block. Use existing data source rather than a copied archive; cache scoped indexes. Do not introduce paid search/AI dependencies for basic deterministic tags.

### 10.4 Tap-to-Inspect

World: use actual engine hit testing, distance, occlusion, priority and focus target. Video: normalized bounds in intrinsic source coordinates plus timecode window; map through displayed object-fit rect, crop/letterboxing, rotation and safe area. Recompute on resize/orientation. Use `requestVideoFrameCallback` where supported, otherwise media time events with animation-frame updates as necessary [R19]. Clear active hotspots on seeking, buffering, pause, end and scene changes; re-evaluate at the actual media time. Accessible labelled target list equivalent to hitboxes. Never hide a required trigger behind an unlabeled tiny hotspot.

### 10.5 System Rebellion Events

Keep curiosity/reaction as cosmetic presentation if no canonical branch exists. Track only deliberate supported interactions. No punishment for reading slowly, accidental taps, using assistive technology or backgrounding. No new narrator text or new branch without script approval. `Ignore`, `Wait`, `Leave` may map to original options when explicitly authored; no random hidden branch.


### 11. Technical architecture — preserve the existing engine

Conceptual architecture (names below are proposed, not verified files):

```
Existing canonical screenplay/graph + save/reducer
              ↑ validated command / canonical choice ID
              |                 ↓ canonical result
      NarrativeDirectionAdapter (presentation only)
              ↑                         ↓
 InputRouter / interaction intents       BeatDirector
              ↑                         ↓
  touch / keyboard / mouse       world / UI / camera / sound / captions
                                        ↓
                              read-only telemetry / QA traces
```

The adapter must not directly mutate story, inventory, stats, dates or progression. A local press can acknowledge immediately; only the canonical reducer applies state effects. Derive action eligibility from the current state; enforce it again at commit. Use existing authority (local reducer/server) consistently. Avoid a new network call per frame, gesture or caption.

### 11.1 Scene presentation sidecar (example JSON; placeholder IDs)

```json
{
  "schemaVersion": 1,
  "canonicalNodeId": "EXISTING_NODE_ID",
  "clubScope": ["EXISTING_CLUB_ID"],
  "mode": "world_interaction",
  "beats": [
    {
      "id": "presentation_01",
      "type": "caption",
      "canonicalLineIds": ["EXISTING_LINE_ID"],
      "delivery": "walk_and_talk",
      "required": true,
      "interruptPolicy": "pause_resume"
    },
    {
      "id": "presentation_02",
      "type": "action",
      "actions": [
        {
          "id": "follow_action",
          "label": "FOLLOW",
          "verb": "interact",
          "targetRef": "EXISTING_WORLD_TARGET_ID",
          "canonicalChoiceId": "EXISTING_CHOICE_ID",
          "commit": "explicit_activation",
          "alternativeInput": "button"
        }
      ]
    }
  ],
  "cameraPreset": "existing_or_validated_preset",
  "fallback": "existing_scene_renderer",
  "returnMode": "explore"
}
```

Never deploy placeholders. Generate references from actual canonical IDs and validate. All valid canonical options must be exposed, not just the one shown in this example. The example deliberately contains no `default_next_node`, because canonical graph decides next. If original engine already supports data-driven nodes, extend its presentation metadata instead of creating an unrelated format. No new DB table unless demonstrated necessary.

For video beats, retain `ux.md` fields as presentation data: `asset_url`, `duration_sec`, `tags`, `hotspots` (`start_sec`, `end_sec`, normalized bounds, action target), `realtime_controls`, optional feedback. Resolve every `jump_to_node` / `on_censor_success_node` to an already eligible canonical transition or a read-only optional archive view; do not allow arbitrary node jumps. Validate bounds within [0,1], time windows within media duration, known asset references and accessible alternatives. Use media duration at runtime if metadata differs, log mismatches and fall back safely.

### 11.2 State and event ordering

```
idle → eligible → pressed → active → commit_pending → committed → feedback → idle
                          ↘ cancelled / recoverable_error → eligible or safe fallback
```

- Snapshot active scene/version and action ID at interaction start. Revalidate on commit; discard stale events after scene change.
- Dedupe taps/clicks/animation callbacks via canonical transition idempotency key (scene instance + stable action/attempt ID); avoid applying effect twice after retry/reload. Use existing persistence semantics, not an unreviewed parallel save format.
- Only one commit pending per exclusive decision. Disable competing actions with visible busy state; allow cancellation only before the irreversible commit. On uncertain server result, query authoritative state before retrying.
- Cancel pointer holds and captures on pointercancel, blur, unmount and visibility change; reset movement keys to avoid stuck walking. Stop timers and audio with scene ownership. Pausing pauses eligible timed input; resume from stable checkpoint.
- Cosmetic discoveries use separate scoped metadata and may be saved if current save version supports migration; they do not influence canon unless existing effect explicitly does so.
- Read-only journal records delivered facts; must not expose future script. Preserve accessibility settings and control preferences independently from story state.

### 11.3 Rendering, loading and web implementation

- Reuse the current renderer, physics, collision and input architecture. Discover actual dependencies before choosing techniques. No engine migration, heavy new UI package, or new paid service by default.
- On web, use unified Pointer Events with pointer capture for drags, correct `touch-action` on game control regions, keyboard equivalents and browser-safe cancellation [R18]. Do not disable browser gestures globally. Use real semantic buttons for UI and accessible fallbacks for canvas targets.
- Do not drive React/global state from every animation frame, pointer move or video frame if not required. Keep transient engine state local; publish throttled semantic events; memoize selectors. Avoid per-frame layout thrash.
- Prioritize playable spawn, nearby collision, current characters and mission-critical asset before distant decoration. If engine supports it, test spatial streaming, LOD, frustum/occlusion culling, instancing, baked or inexpensive lighting, texture budgets, object pooling and reuse. Profile rather than blindly enable all; keep visible fidelity and collision correctness.
- Prefetch the next likely scene and essential eligible branches within memory/network budget, not every descendant. Cancel stale fetches; cap concurrent media and decoded textures. Poster/low-bandwidth fallback; prefetch is a hint, not a guarantee. Never stall movement waiting for an optional clip.
- Use existing caching/CDN and service worker carefully: versioned asset URLs, coherent build manifest, no stale incompatible story bundle. Offline mode only as existing capabilities permit; otherwise readable recovery state. Do not cache private data indiscriminately.
- If renderer fails, offer safe recovery with preserved checkpoint. No blank indefinitely, no forced browser refresh as normal UX.


### 12. Mini-games must feel like the story

Retain current mini-game rules and outcomes unless a separately approved gameplay change exists. Upgrade direction around the mechanic: show what is happening, provide intuitive controls, teach by doing, show consequence, then return to city seamlessly. Each mini-game defines one core skill, readable objective, start/finish, valid retry or exit according to canon, and touch/desktop alternatives. Avoid a generic quiz where an actual movement or object action already exists. Do not gate historical knowledge behind a difficult gesture or create arbitrary new fail states.

For existing football/dribbling/penalty, chase or goal-building mechanics: fit controls to real screen sizes; test touch overlap, camera and hit detection. Use real existing result payload; never overwrite a loss with a success to speed through story. If the original mechanic can be skipped, preserve that option and outcome; otherwise offer control/timing assistance that does not silently alter the branch.


### 13. Narrative direction ledger — mandatory audit output

Produce one row per reachable canonical scene per club/era and one row per conditional variant where relevant. Include non-reachable legacy nodes with status/reason separately. Do not use blanket statements like 'all dialogues fixed'.

| Required field | Example placeholder |
|---|---|
| Club / chapter / year / canonical node ID | existing IDs |
| Current presentation and mandatory info | text/clip + exact line references |
| Current eligible choices and effects | exact canonical IDs, prerequisites |
| Proposed mode & actions | walk-and-talk + explicit intent |
| Existing assets / missing assets | path/ID verified in repo |
| Camera / audio / caption treatment | preset, line IDs |
| Discovery / location / gate | actual POI and entry trigger |
| Input alternatives / fallback | keyboard, tap, original UI |
| State parity tests | fixture/path IDs |
| Status | inventoried / directed / implemented / tested / blocked / N/A |

Automated validation: compare old and new graph topology, available choices (including hidden/conditional options), effect payloads, required lines, historical date and end states. Exercise all changed edges with fixtures and reachable paths, plus representative full endings; if exhaustive path execution is infeasible, disclose coverage gaps and do not claim full equivalence. Hash/snapshot protected data at baseline; if presentation metadata lives in same file, compare semantic projection rather than raw hash. A developer must sign off on any semantic diff before it can enter this presentation-only release.


### 14. Performance and pacing scorecard

All targets except the cited web metric are **initial product acceptance proposals**, not measured existing results, industry norms, or universal guarantees. Record build SHA, device/browser, resolution/settings, scenario, cold/warm cache, network, thermal state, duration and sample count. Report baseline versus candidate. Do not lower visual quality indiscriminately or manipulate metrics by skipping essential story.

| Metric | Initial target | Measurement |
|---|---|---|
| Input → visible local feedback | p95 ≤100ms in supported profiles | Instrument pointer/key → next displayed feedback; real device/video verification |
| Web UI responsiveness | INP p75 ≤200ms mobile and desktop (field when available) [R17] | RUM with consent; lab interaction traces as proxy, not field INP |
| City frame pacing | 60 fps target on capable desktop/mobile; stable ≥30 fps on named minimum profile | Report median FPS, p95 frame time, dropped frames; 60fps ≈16.7ms/frame, 30fps ≈33.3ms/frame |
| Cold launch → first control | aim ≤5s on defined standard network/device (cold cache); separately report cold slow network and baseline | Navigation/launch → actual movement accepted; no splash masking |
| Warm resume → first control | aim ≤2s on target profile | Resume/reload test |
| Required action → meaningful scene response | p95 ≤500ms for local/preloaded transitions; separate streamed cases | Commit/result → visible/audio response |
| Forced passive time | reduce ≥50% of avoidable time vs baseline | Code screen recordings; do not count required cinematics or player-chosen pause |
| Generic multiple-choice panels | reduce ≥70% of replaceable panels in audited scenes | denominator = panels with safe equivalent; retain nuanced decisions |
| Required delivery | 100% mapped, no missing mandatory lines/facts in tested paths | canonical coverage and accessibility review |
| Choice/outcome parity | 100% changed edges verified; no unauthorized semantic diffs | fixtures, state projections, CI |
| City transition defects | zero reproducible critical blockers on supported routes | route matrix and real device playthrough |
| Comprehension | ≥80% of formative testers find first goal without coaching | small sample; report raw counts and notes, not population claim |

No more than one forced non-narrative waiting screen in an ordinary scene flow; aim for zero. If any target proves unrealistic on the minimum device, report cause and propose a revised target for approval; never silently mark it passed. Long meaningful cinematics are exempt from micro-beat targets, not from responsiveness, pause, accessibility or story integrity.


### 15. Playtesting: measure experience, not only clicks

Compare existing build and candidate using equivalent saves/paths, both clubs and both input modes. Counterbalance order where possible to reduce learning bias. Recruit target audience (including younger players through appropriate consent if minors), people familiar/unfamiliar with clubs, and users who play sound-off. Start with 5–8 formative testers total if resources limited; expand based on findings, not statistical claims from a small sample. Do not collect unnecessary personal data or raw typed text.

Tasks: find first destination without verbal coaching; talk to character and explain chosen intention; interact with a relevant object; navigate to existing match location; complete an existing mini-game; pause/return; continue after a network interruption; recover from wrong route. Record where they hesitate, accidental interactions, missed facts and whether they want to continue. Ask: what happened? why did you choose that? what do you expect next? where did you feel in control? what felt like waiting? Score enjoyment, story understanding, navigation and responsiveness separately. Never optimize session time by making exit harder.


### 16. QA / CI matrix — block regressions

| Suite | Must test |
|---|---|
| Data validation | valid IDs, all eligible actions, missing assets, broken links, duplicate transitions, no unauthorized new edges, both club mappings |
| Unit | gesture cancel, eligibility, state mapping, duplicate commit, stale scene event, caption queue, hotspot time/bounds, discovery persistence |
| Integration | scene entry/exit, overlay focus, input restore, canonical reducer parity, asset failover, save migration and rollback |
| E2E smoke per PR | first control, NPC interaction, one consequential choice, map discovery, city boundary crossing, mini-game entry/exit, resume; both clubs |
| Extended paths | every changed edge and conditional choice, representative chapter/day transitions/endings; audit remaining gaps |
| Real device | iOS Safari/PWA, Android Chrome, desktop Chrome/Edge plus any officially supported browser; touch and keyboard; small and large displays |
| Adverse conditions | muted audio, autoplay rejection, slow/offline network as supported, refresh, background/foreground, rotation, pointercancel, double input, low memory |
| Accessibility | captions, text resize, contrast, keyboard focus/order, reduced motion, non-gesture alternatives, timer adjustments where allowed |
| Map | all relevant seams, doors, exits, collision, nav cues, spawn recoveries, camera occlusion, day/night readability |

CI speed: use cached dependencies/assets, targeted test selection for changed modules, deterministic fixtures, bounded retries only for known infrastructure flakiness, and parallel independent tests when supported. Run full narrative/performance regression on release candidate and longer suites on appropriate cadence, not every trivial change. Never drop safety-critical parity tests just to make CI green. Test actual current engine; browser automation cannot substitute for real device frame pacing or human play.


### 17. Execution batches — fewer PRs, more complete results

| Batch | Deliverable | Exit gate |
|---|---|---|
| A — foundation & vertical slice | audit, canonical lock, shared direction adapter, controls, captions, basic discovery, one complete sequence per club, measured performance and city seam fixes necessary for slice | both sequences playable on mobile/desktop; parity and feedback tests; captures of actual engine |
| B — full direction conversion | ledger-driven conversion of all remaining chapters/scenes in both clubs; appropriate mini-game entry/exit, archive/inspect, contextual NPCs, map cues | no unclassified reachable scene; all changed choices tested; no lost facts or dead ends |
| C — polish & release | remaining city defects, lighting/camera/input tuning, accessibility and performance, end-to-end paths, fallback/rollback | acceptance scorecard, real device evidence, release report, authorized merge |

Combine B/C if risk is low and evidence is clear; split only if necessary to isolate regressions. Use feature flag or reversible presentation mode for staged rollout. Keep original renderer fallback available while parity is validated, but do not use fallback to conceal incomplete conversion. Do not expand to other clubs or rewrite the story during this release. Record defects and N/A explicitly.

### 17.1 Handoff deliverables from implementer

- Baseline + candidate commit SHAs, branch/PR links, actual files modified and why; no guessed repository paths.
- Direction ledger for both clubs; canonical parity diff and tests with coverage gaps clearly marked.
- Short real-engine captures: first minute, outdoor navigation, dialogue replacement, inspection, existing mini-game, stadium transition and resume; mobile and desktop. No AI concept art masquerading as screenshots.
- Baseline vs candidate scorecard, device/network details, known limitations, blockers and next action.
- List of all city fixes by location, before/after evidence and reproducible test.
- Asset provenance for new media; no copied commercial game assets or unauthorized real footage.
- CI results, rollback instructions, save compatibility and explicit merge status. No claim 'deployed' unless verified in actual deployment.


### 18. Definition of done — final checklist

- [ ] Existing approved screenplay is semantically unchanged; no new outcomes, no removed choices or mandatory facts.
- [ ] Every reachable scene in current scope inventoried and either converted or justified as already appropriate; exceptions visible.
- [ ] The player can move, discover, interact and see consequences without routine multiple-choice barriers.
- [ ] All meaningful contextual actions are understandable, available with simple alternative input, and acknowledge input quickly.
- [ ] Both cities are readable, navigable and have no reproducible critical boundary/transition defects on tested routes.
- [ ] Current year/club/characters/venue and historical chronology preserved, including all save paths affected.
- [ ] Mobile and desktop control, safe areas, orientation, caption and pause tested.
- [ ] Scene interruption, double-click, failure, background/resume and slow asset cases recover without corrupting progression.
- [ ] Actual gameplay feels more active and comprehensible in playtest; negative results documented and fixed or explicitly accepted.
- [ ] Performance reported with target profile and measured baselines, not just FPS claims or mockups.
- [ ] Release artifacts and CI evidence supplied; rollback proven; merge follows owner authorization and existing repository process.


### 19. Original brief traceability and rules to resolve conflicts

| `ux.md` section | Where implemented in this master | How expanded |
|---|---|---|
| 1 — Core Philosophy | §§1, 3–5 | Action grammar for world, not just video |
| 2 — Five reference games | §§2, 10 | Same inspirations + additional games, city/era constraints |
| 3 — Five mobile rules | §§3–10, 14–15 | Short beats rather than forced clip limits; accessibility; feedback; narrative integrity |
| 4 — JSON Node Schema | §11 | Presentation adapter, canonical IDs, validated media hotspots, no duplicate narrative transitions |
| 5 — MVP checklist | §§10–11, 16–18 | Bounded prefetch, input, state flags, validation, rollback, coverage and device tests |

If the original brief asks for behaviour that conflicts with LIFE (e.g. censoring a clip creates a new branch, arbitrary tapping rewards, strict 30s scene limit, modern fake OS in early decades), the story lock and historical authenticity win. Preserve the design intent using equivalent presentation. Document blocked cases. All additions in this master are implementation recommendations; none are permission to alter the script.


### 20. Research references and developer reading order

Research consulted 18 December 2026. Official game descriptions establish the stated mechanics; the direction recipes above are original LIFE proposals. Developer talk listings establish topic/scope, not a claim that the full talks were watched or their source code inspected. Standards and documentation support technical implementation; project-specific KPIs are proposed. Use links for further study, not code/asset imports.

- **[R1] Not For Broadcast**, official store description — live production controls and editorial choices: https://store.steampowered.com/app/1147550/Not_For_Broadcast/
- **[R2] Hypnospace Outlaw**, official site — simulated network: https://www.hypnospace.net/
- **[R3] Her Story**, official about — searchable recorded clips: https://www.herstorygame.com/about/
- **[R4] IMMORTALITY**, official store description — match-cut interaction: https://store.steampowered.com/app/1350200/IMMORTALITY/
- **[R5] The Stanley Parable: Ultra Deluxe**, official site — exploration/choice: https://stanleyparable.com/
- **[R6] Florence**, publisher — bespoke interactive relationship vignettes: https://annapurnainteractive.com/games/florence
- **[R7] Firewatch**, developer FAQ — radio-based relationship and exploration: https://www.firewatchgame.com/about/
- **[R8] Firewatch**, GDC developer talk on dialogue system and tools — recommended for gameplay and narrative engineers: https://www.gdcvault.com/play/1024415/Do-You-Copy-Dialog-System ; recording listing https://www.youtube.com/watch?v=wj-2vbiyHnI
- **[R9] Half-Life 2**, developer postmortem — integrated design, iteration and playtest lessons: https://www.gamedeveloper.com/design/classic-postmortem-the-making-of-i-half-life-2-i-
- **[R10] Before Your Eyes**, developer interview — meaningful interaction linked to narrative: https://www.gamedeveloper.com/design/gone-before-you-blink-the-webcam-driven-gameplay-of-before-your-eyes
- **[R11] As Dusk Falls**, official FAQ — control/accessibility options: https://www.asduskfalls.com/as-dusk-falls-faq/
- **[R12] As Dusk Falls**, developer accessibility article: https://www.gamedeveloper.com/design/deep-dive-expanding-accessibility-for-as-dusk-falls-playstation-port
- **[R13] Season: A Letter to the Future**, developer level design interview — landmark and world direction: https://www.play-season.com/post/level-design-interview-april-2022?1062863e_page=2
- **[R14] The Level Design Book**, pacing: https://book.leveldesignbook.com/process/preproduction/pacing
- **[R15] The Level Design Book**, wayfinding: https://book.leveldesignbook.com/process/blockout/wayfinding
- **[R16] W3C**, WCAG 2.2 target size enhanced (44 CSS px, AAA, with exceptions): https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html ; full standard: https://www.w3.org/TR/wcag/
- **[R17] web.dev**, INP optimization — p75 ≤200ms good web interaction responsiveness threshold: https://web.dev/articles/optimize-inp
- **[R18] MDN**, pointer events and touch action: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events ; https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action
- **[R19] MDN**, video frame callback: https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback
- **[R20] MDN**, autoplay guide: https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay ; video element https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video
- **[R21] Microsoft Xbox Accessibility Guidelines**, subtitles/captions and input alternatives: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/104 ; https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107 ; overview https://learn.microsoft.com/gaming/accessibility/guidelines

Recommended reading sequence: director — R6, R7, R9, R10, R13–15; gameplay developer — R1, R3, R4, R8, R18–20; UI/QA — R11, R12, R16, R17, R21. Read actual engine code and locked story first; use examples only when they fit.

---


### 21. Ready-to-paste implementation instruction

> Work only on LIFE's current Hapoel Tel Aviv and Panathinaikos new-city builds. Use this master as the implementation spec. Preserve the canonical screenplay, chronology, historical facts, characters, choices, consequences and endings. Do not rewrite dialogue or add branches. Transform presentation into active play: world interactions, short cinematic beats, natural dialogue, contextual verb buttons, discovery, meaningful visual/audio feedback and seamless return to control. Use the existing engine and assets first. Fix city seams, collision, lighting, camera and input defects encountered along the way; do not rebuild the city or replace the engine. First inventory the code and narrative, then implement the shared direction layer and playable vertical slice in both clubs. Measure and playtest before expanding to all reachable scenes. Keep mobile and desktop equally usable, preserve accessibility, avoid unnecessary loading, and group changes into cohesive PRs. Deliver the ledger, parity evidence, real gameplay captures, before/after metrics, tests and rollback instructions. Do not report implementation or merge as complete without actual verification. Where the proposed mechanic does not fit the existing story, retain the original semantic choice and improve its presentation. The success condition is a game players want to play, not a visually upgraded questionnaire.



## 3. Narrative craft, cinematic research and club adaptation

_Source: `FanLife_GOLD_EXTRA_Game_Design_Research.md`._

### 1. Research library and production actions

| ID | Source | What to study | Required LIFE application |
|---|---|---|---|
| R01 | [CD PROJEKT RED — 10 Key Quest Design Lessons](https://gdcvault.com/play/1028897/10-Key-Quest-Design-Lessons) | Emotional engagement, novelty, concise quest writing and consequences | Every quest has a human need, obstacle, meaningful action, complication and payoff; remove repeated errands. |
| R02 | [Naughty Dog — Creating the Active Cinematic Experience of Uncharted 2](https://gdcvault.com/play/1012783/Creating-the-Active-Cinematic-Experience) | Story and action occurring together | Use playable cinematic transitions, moving conversations and control handoffs rather than interrupting every task. |
| R03 | [The Witcher 3 — Behind the Scenes of Cinematic Dialogues](https://www.gdcvault.com/play/1022988/) | Staging conversations in a nonlinear game | Build reusable blocking, eye-lines, reaction shots and choice timing in the existing cinematic system. |
| R04 | [Firewatch — Do You Copy? Dialogue System](https://gdcvault.com/play/1024000/Do-You-Copy-Dialog-System), [public video](https://www.youtube.com/watch?v=wj-2vbiyHnI) | Dialogue logic and production workflow | Handle interruption, distance, expired topics, priority and resumption without repeating completed lines. |
| R05 | [CD PROJEKT RED — Three Musketeers of Narrative Design](https://gdcvault.com/play/1029373/Three-Musketeers-of-Narrative-Design) | Integrating writing, direction and implementation | One scene manifest shared by writer, designer, artist and engineer. |
| R06 | [inkle — Writing with Ink](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md), [web tutorial](https://www.inklestudios.com/ink/web-tutorial/) | Branching, reconvergence and conditional text | Prototype complex conversations offline, then map them to current LIFE flags and scripts; no mandatory new runtime. |
| R07 | [Emily Short — Storylets: You Want Them](https://emshort.blog/2019/11/29/storylets-you-want-them/) | Small conditional narrative units | Select recurring encounters by age, location, prior choice and relationship; avoid generic random chatter. |
| R08 | [Emily Short — Quality-based narrative](https://emshort.blog/category/quality-based-narrative/) | State-driven narrative patterns | Separate affection, trust, promises, history, skills and proof; make them change available scenes. |
| R09 | [Gone Home — Level Design in a Day](https://gdcvault.com/play/1022113/Level-Design-in-a-Day) | Believable spaces and environmental narrative | Let bedroom objects, match tickets, kitchen details and family belongings carry history without exposition. |
| R10 | [The Living World of The Witcher](https://gdcvault.com/play/1023867/The-Living-World-of-The) | Meaningful activity outside the main story | Give the neighbourhood, shop, supporters and matchday preparation useful independent activities. |
| R11 | [Valve — Publications](https://www.valvesoftware.com/en/publications), see The AI Systems of Left 4 Dead | Dramatic pacing systems | Adapt tension and recovery pacing, not combat or enemy spawning, to supporter life. |
| R12 | [MDA — Hunicke, LeBlanc, Zubek](https://aaai.org/papers/ws04-04-001-mda-a-formal-approach-to-game-design-and-game-research/) | Mechanics, dynamics and emotional experience | Start from the intended emotion, then design the interaction and state changes to produce it. |
| R13 | [Good Game Feel — DiGRA](https://dl.digra.org/index.php/dl/article/view/936/) | Audiovisual feedback and responsive interactions | Improve touch feedback, ball contact, object handling, transitions and outcome clarity. |
| R14 | [Game Maker's Toolkit](https://www.youtube.com/channel/UCqJ-Xo29CKyLTjn6z2XwYAw) | Level design, puzzle design and teaching mechanics | Study examples of readable objectives, spatial storytelling and escalating challenges. Use the channel as a discovery index, not a substitute for reviewing individual videos. |
| R15 | [GDC — Audio Bootcamp: Dynamic Game Factors](https://www.gdcvault.com/play/1018939/Audio-Bootcamp-Dynamic-Game) | Responsive sound and mixing | Separate music, ambience, speech, crowd and action buses; prioritize intelligible dialogue. |
| R16 | [Game Accessibility Guidelines — Basic](https://gameaccessibilityguidelines.com/basic/), [full list](https://gameaccessibilityguidelines.com/full-list/) | Readability, input, subtitles and assistance | Large mobile targets, remappable inputs where supported, clear prompts, readable captions, alternative cues. |
| R17 | [Xbox Accessibility Guidelines](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines), [subtitles and captions](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/104) | Inclusive UI and communication | Caption meaningful speech and sound, distinguish speakers, allow text size and audio settings. |
| R18 | [IGDA Accessibility SIG](https://igda-gasig.org/get-involved/sig-initiatives/resources-for-game-developers/sig-guidelines/) | Practical accessibility features | Never make a vital mission depend on colour or audio alone. |
| R19 | [UC Santa Cruz — Games User Research Testing Methods](https://gur.ucsc.edu/testing-methods) | Observational playtesting | Observe first-time players without coaching; log confusion, errors, emotion and decisions. |
| R20 | [GDC — Games User Research Bootcamp: Running a Study](https://gdcvault.com/play/1017666/Games-User-Research-Bootcamp-Running) | Study execution | Use comparable tasks, device profiles, session notes and actionable findings. |
| R21 | [GDC — Games User Research Bootcamp: Design Exercise](https://www.gdcvault.com/play/1017664/Games-User-Research-Bootcamp-Design) | Study design and analysis | Build a release gate around observed usability rather than developer impressions. |
| R22 | [GDC — What Happened Here? Environmental Storytelling](https://www.gdcvault.com/play/1012647/contactus) | Props, lighting and system-driven storytelling | Show accumulated life changes in rooms and streets. Prefer R09 if this catalog URL redirects. |


### 2. Source-first writing workflow
1. Retrieve the original THE WORKER screenplay, character registry, dialogue tables, visual assets and scenario conditions. Start with `docs/life/THE-WORKER-LIFE-SCRIPT.md`, `docs/life/LIFE-SCREENPLAY-BIBLE-2026-09-27.md`, `docs/life/SCREENPLAY-2000-2026.md`, `lib/life/characters.ts`, `lib/life/content/screenplay/scenes.json` and `lib/life/content/dialogue*.ts` in https://github.com/maordubel/The-Worker.
2. Compare with current https://github.com/maordubel/fanlife: `lib/life/hood/castBook.ts`, `cast-words.ts`, `story/script/`, `story/director.ts`, `scenes.ts`, `components/clubs/life/hood/`, and relevant tests. Resolve current HEAD and actual APIs before editing.
3. For each original beat, record source file/line or scene ID, original speaker, year, choice conditions, effect, callback, visual asset, destination ID, and status: preserved / adapted / missing / intentionally excluded with reason.
4. Label all new dialogue as GOLD EXTRA adaptation; never represent it as an original quotation. Preserve authored voice and original dramatic purpose. English-first player-facing copy. Real-person public roles may be represented in documented contexts subject to rights and owner review; fictionalize private or invented dialogue through distinct local composites. Do not invent death scenes to explain absence.
5. Keep original history separate from player alternate history. Every local adaptation must have a club anchor, era and source. No copying Hapoel dates, venues, basketball history or real biographies into other clubs.


### 3. Cinematic direction standard (R02–R05, R15)
Every major scene must specify: intended emotion, who wants what, what changes, playable action, establishing shot, character blocking, camera plan, important prop, lighting, sound, choice timing, outcome reaction, handoff back to gameplay. Use wide shots for place, medium shots for interaction, close shots for emotional turning points; avoid repetitive automatic shot/reverse-shot. Hold on the listener when their reaction matters. Use silence and ambient sound instead of constant music. Preserve camera continuity and avoid forced camera movement during precision input. Allow replay/skip where appropriate, with equivalent essential information and no lost state. A skipped cinematic must not skip the decision or apply an unintended choice.

**Example — Barry, Gate 7 (new English adaptation, not original dialogue):** wide view of the entrance; child cannot see above shoulders. Barry notices the newspaper or recognises Kobi's son only if the required history exists. Medium shot at child height, crowd sound recedes slightly. Barry asks who is waiting. Player can tell the truth, ask for help, or continue independently. Return control beside the gate; show the route and the time cost. Years later, a recognition line reads the actual choice. Do not replace the original 1986 route with the later generic 'someone in his place' encounter.

**Example — Michel, transport:** close view of a ledger, spare seat and waiting coach. Show the real task: choose a legitimate transport option, check the available money and time, and decide whether to accept help or commit to a promise. Use the original sourced event and approved dialogue treatment. Retain the ledger/debt callback; do not assign his work to Limor or turn the journey into free teleportation.

**Example — Soko, archive:** a photograph, an incomplete caption and a disagreement about what happened. Let the player inspect evidence, preserve uncertainty or correct the record. In a later scene, retrieve the actual saved artifact, not a generic memory. Preserve his original 1998/1999 and later documented screenplay beats, including the archive role around Ussishkin.


### 4. Quest and mini-drama contract (R01, R06–R08, R12)
- Hook: action or tension immediately apparent; no narrator wall of text.
- Need: a concrete human motivation, not an arbitrary task count.
- Collision: another person's desire, limited time, money, family duty or uncertainty.
- Approaches: genuinely different routes, ideally social, practical and independent; no false choices.
- Play: at least one meaningful action in the world or suitable existing mini-game.
- Complication: change the situation rather than merely increase repetition.
- Payoff: a visible reaction, object, access change or relationship consequence.
- Aftermath: immediate state and a later callback; failure may change the story without blocking progress.

Three choice buttons are a UI preference, not a reason to manufacture three equally valid options. Display availability and relevant costs before irreversible actions. Never hide historical match facts behind arbitrary skill thresholds. Keep match results canonical; player participation and emotional consequences may vary.

### Scene manifest (proposed schema; map to existing types)
```ts
interface GoldExtraBeat {
  id: string; sourceRef: string; clubId: string; year: number; age: number;
  truthMode: 'documented' | 'fictional' | 'alternate-history';
  castIds: string[]; visualRefs: string[]; placeId: string;
  prerequisites: string[]; objective: string; playableAction: string;
  direction: { framing: string; blocking: string; sound: string; handoff: string };
  choices: { id: string; text: string; requires: string[]; effects: string[]; next: string }[];
  fallback: string; callbackIds: string[]; qaCases: string[];
}
```
This is a documentation contract, not a request for a parallel narrative engine.


### 5. Pacing and living world (R07, R10, R11)
Use existing director/state to alternate anticipation, pressure, release and recovery. Matchday may build from home preparations to street, transport, entrance and terrace; quiet family beats must have room to breathe. Do not trigger a new urgent task during a critical conversation. Suppress repeated barks, cap optional interruptions, and ensure the main path remains reachable. When the player idles, use believable ambient activity rather than mandatory pop-ups. If lost, provide progressive hints (environmental cue, short prompt, optional map marker). If late, offer plausible alternative involvement rather than falsifying attendance. Each route should have a distinct experience, not just a different destination.


### 6. Mini-games and responsive feel (R12–R14)
Choose a mechanic because it expresses the scene's dramatic action. Radio tuning: find signal and recognise the broadcast. Bus journey: time and resource decisions, not arbitrary sprint repetition. Shirt memory: recall a meaningful shirt previously encountered. Sticker craft: tangible creation with an artifact and callback. Archive: compare evidence and record confidence. Football: responsive aiming and ball contact with immediate replay feedback. All-time XI: late-life reflection linked to the player's archive. Royal Rumble: reuse original presentation where already approved. Never introduce a second version of a working gate merely to satisfy this document.

For every mini-game: one-line objective, interactive demonstration, accessible controls, readable feedback, escalating challenge, clear success/failure, quick retry, and narrative exit. Test touch portrait and landscape according to supported layouts; avoid tiny controls and desktop-only hover. Do not reward endless repetition at the expense of narrative pacing.


### 7. Art, environmental storytelling and sound (R09, R15, R16)
Use original character portraits/figures from THE WORKER as identity references, with permanent IDs and age variants. Missing art must be flagged, not replaced with the wrong face. Keep Batya's identity, Ofir's continuity from child to adult, and Kobi's approved wardrobe. Add period-correct artifacts that can be inspected or change across decades: ticket stubs, newspaper clippings, radios, photographs, clothing and furniture. Avoid random decoration that has no place or date. Sound should communicate place and narrative: Rafi's kiosk music (rights-cleared), fan noise approaching the stadium, radio tuning, transport, footsteps and room tone. Never let crowd/music mask essential speech. Add captions for relevant sound cues. Do not use another game's soundtrack.


### 8. Club adaptation matrix
| Club | Local direction priority |
|---|---|
| Hapoel Tel Aviv | Original THE WORKER as primary canon; football and basketball where documented; restore Barry, Michel and Soko specifically. |
| Hapoel Petah Tikva | Preserve local story sequence: radio semifinal, cup win, then Feyenoord; no invented trip abroad or transferred Hapoel Tel Aviv venue. |
| AEK | Local family history, Athens/Nea Filadelfeia, stadium transitions and archive-backed fixtures. |
| Panathinaikos | Athens neighbourhood, own venue history and local supporter rituals, own basketball anchors. |
| Olympiacos | Distinct Piraeus street/port atmosphere; own football and basketball stories. |
| Celtic | Glasgow community and local matchday transport; avoid importing Israeli club institutions. |
| St. Pauli | Hamburg neighbourhood and community culture; own stadium history. |
| Zrinjski | Mostar setting and historically sensitive chronology; verify dates and avoid simplistic political stereotypes. |
| Dinamo Zagreb / Partizan / Union Berlin | Future scope only unless already approved for release; build separate historical and cast mappings before opening. |

Use existing local cast names where supplied. The transport-organiser dramatic function can have a local fictional counterpart; do not transplant Michel's real identity to other clubs. Preserve the role, conflicts and consequences, while adapting routes, props, geography, money, language and historical anchors.


### 9. Playtest and acceptance (R16–R21)
Collect baseline and candidate results on identical builds, routes and device settings. Suggested target thresholds below are proposals, not measured current performance. Run desktop and representative mobile sessions, including first-time players, supporters and non-supporters. Record consent for any recordings. Use anonymized metrics.

| Measure | Proposed acceptance |
|---|---|
| First meaningful input | Aim <= 15 seconds from playable entry; no regression against baseline |
| First meaningful objective | Aim <= 25 seconds; record actual results |
| Objective comprehension | >= 80% of initial test participants can state next action without coaching |
| Dead walking | Reduce median non-interactive travel vs baseline without deleting meaningful atmosphere |
| Choice integrity | Every authored option has distinct visible or delayed consequence; all conditions tested |
| Cast coverage | Every source identity mapped; every original beat classified; no unreviewed exclusions |
| Reachability | Every mandatory scene reachable; all optional branches have explicit entry and fallback |
| Save/resume | No duplicated reward, lost promise or replayed completed conversation |
| Mobile readability | No clipped choices, obscured targets, or mandatory hover; test safe areas |
| Performance | Compare p50/p95 frame time, asset load and memory to baseline; no unjustified regression |
| Accessibility | Important speech captioned; audio/color-independent objectives; skip and retry tested |

These are proposed targets. Small playtest samples are diagnostic, not statistical proof. Report exact sample size, device, build commit and limitations. Track time-to-control, time-to-first-mission, repeated actions, abandoned scenes, confusion points and qualitative emotional recall. Ask players what changed because of their decision, not just whether they liked it.


### 10. Implementation sequence and merge gate
P0: Source ledger and canonical cast restoration; recover missing scenario conditions and visual mapping. P1: Pilot three priority character arcs (Barry, Michel, Soko) with original continuity; add one family beat and one matchday beat. P2: Validate cinematic camera, dialogue interruption, mobile controls and callback persistence. P3: Apply the proven patterns to all remaining cast and eight active clubs. P4: Audit all career/family/abroad/founder branches and endings; optional future clubs remain gated. P5: Capture before/after clips and screenshots, produce QA coverage matrix and merge only after passing existing checks. Use existing `npm run typecheck`, `npm test`, `npm run build`, `npm run repo:hygiene`, `npm run assets:provenance` and applicable browser smoke tests; check HEAD scripts and environment first. Never claim these tests passed unless executed. Do not mix an unrelated graphics PR with a major narrative change without owner approval.

### Required developer output
For each adopted reference deliver source ID, concrete design change, affected scene IDs, before/after evidence, accessibility check, regression tests and known limitations. Deliver a source-to-runtime matrix, scene manifest, English dialogue diff, visual asset mapping, local club coverage and reproducible playthrough recordings. A link to a lecture is not an implemented improvement.

### Research verification limits
The public source pages and search descriptions above were located during research. Full videos, slides, source code and game sessions were not exhaustively reviewed; GDC full playback access can vary. The recommendations are original LIFE-specific design proposals, not claims that the references explicitly prescribe these exact implementations. No assets, papers or videos have been copied into this Markdown, and no repository changes or performance tests were performed. Use freely accessible material only; verify license and compatibility before incorporating any code or asset.


## 4. Director Mode, underground cheats and urban legends

_Source: `LIFE_CHEATS_AND_DIRECTOR_MODE(1).md`._

### 1. Product decision
Build three distinct systems: authenticated Director Mode for QA, playful public Underground Cheats, and discoverable Urban Legends. Share only the presentation/event infrastructure, never privileges. Preserve the existing script, historical chronology, mission outcomes and normal saves. English-first UI. No paid cheats. A future public Fast Life mode is approved in principle, not for immediate release; validate the admin version first.

### 2. Director Mode (admin only)
Provide a discreet Director Console accessible from the authenticated admin interface and an optional in-world hotspot (e.g. a director's chair or projection booth). The hotspot is not authentication. Server must verify admin role on every privileged operation. Do not ship privileged handlers or secrets to public clients. Use isolated QA saves, no leaderboard, economy or achievement writes.

| Mode | Purpose |
|---|---|
| LIFE EXPRESS | Target 10–15 minutes: essential decisions and route ending |
| LIFE FAST | Target 30–45 minutes: major scenes and unique missions |
| LIFE FULL | Original unmodified experience |
| DIRECTOR'S CUT | Play/replay key scenes in chronological order |
| WORLD INSPECTOR | Visit any accessible map location, interior or mini-game in a QA sandbox |
| TIME MACHINE | Restore a valid chapter/year/age checkpoint |
| PATH SELECTOR | Choose an existing life path and compatible starting state |
| MISSION JUMP | Jump directly to a specific mission of the admin's choice |

Times are provisional targets, not measured durations. Generate route and mission lists from the actual canonical script, not a duplicate hardcoded list. Include all existing endings and supported paths; do not invent missing ones.

#### 2.1 MISSION JUMP — mandatory priority feature
- Search by mission name, ID, character, chapter, year, location or route. Filter by club, prerequisites and mission type. Include completed, optional and branching missions.
- Show mission summary, required flags, age/year, spawn point, expected characters, inventory and relationship prerequisites. Offer Start Mission, Replay Mission, Jump to Decision and Resume After Mission.
- Select a valid authored checkpoint or reconstruct state by deterministic replay of canonical prerequisite transitions. For branching prerequisites, ask admin to choose a compatible route preset. Never merely change currentMissionId or mark every prior mission completed.
- Restore clock, world era, player position, character availability, relationships, money, items, memories, quest flags and RNG seed where applicable. Validate all dependencies before launch. If impossible, explain the missing prerequisites and block the jump rather than silently fabricate state.
- Save a pre-jump snapshot; allow one-click return, restart and branch comparison. Keep an audit record of overrides. A QA-only synthetic state must be explicitly labeled and never exported to normal saves.
- Example: choose Hapoel Tel Aviv → search Ussishkin → select an existing mission → choose compatible founder route → start at its valid entry point. This is illustrative; resolve actual mission IDs from the repository.

#### 2.2 Fast testing controls
Skip repetitive jobs, long journeys and passive waits independently. Optional auto-completion of mini-games and optional dialogue skipping; preserve required story beats, decision outcomes and chronological order. Use the same mission handlers as normal play. Allow pause, restart, rewind to decision, compare branches, inspect state, adjust QA-only money/relationships and return to normal speed. Never silently auto-select consequential decisions: ask or use an explicitly selected route preset.

#### 2.3 Bug capture
One-click report: screenshot (if supported), build SHA, club, mission ID, checkpoint, coordinates, era, device, FPS/frame timing, recent events and admin note. Redact secrets and personal data. Export reproducible JSON plus screenshot. No automatic public posting.

### 3. Public cheat philosophy
Cheats should feel like old-school GTA secrets passed between friends. They should create funny moments, nostalgia and exploration, not undermine the story. No real money, persistent currency, relationship changes, mission completion, unlock of endings or competitive advantage. No public admin commands. Public effects are reversible, time-limited or sandboxed. Keep normal accessibility options openly available, not hidden behind cheats.

### 4. Physical cheat hotspots in the new 3D cities
Use existing map geometry, props and interiors. Audit actual assets and coordinates first; the following are placement concepts, not verified locations. Add a hotspot registry anchored to stable object/location IDs and era availability. Never place an interaction behind a collision wall or inaccessible door. No global map markers revealing secrets. Subtle diegetic hints (scribbles, unusual stickers, NPC gestures, radio static) reward curiosity. Once discovered, optionally record the location in a private notebook without revealing undiscovered codes.

| Hotspot | Tel Aviv concept | Athens concept | Interaction |
|---|---|---|---|
| Kiosk radio | Rafi's kiosk where available | Existing neighborhood kiosk/periptero | Tune a fictional frequency |
| Arcade cabinet | Existing arcade/cafe | Existing arcade/cafe | Button sequence |
| Telephone | Existing home/payphone | Existing home/payphone | Dial fictional in-game digits |
| Graffiti wall | Existing supporter alley | Existing supporter alley | Inspect a clue or enter a code |
| Jukebox | Existing cafe/club interior | Existing cafe/club interior | Select a track sequence |
| Stadium entrance | Existing club stadium | Existing Leoforos area if present | Inspect a plaque or knock sequence |
| Photo booth | Existing street/shop prop | Existing street/shop prop | Choose a retro photo mode |
| Bus stop | Existing street transit point | Existing street transit point | Interact with a fictional special timetable |

Use era-correct interfaces: rotary phone/radio in the 1980s, arcade in the 1990s, feature phone in the 2000s, smartphone later. Use only fictional phone numbers that cannot trigger real calls. Desktop also supports classic typed codes during free roam, excluding text fields and menus. Mobile supports equivalent accessible buttons at hotspots; no precision gestures required. Support keyboard/controller where already available.

### 5. Initial public cheat catalog (proposed codes; keep out of public help)
| Code | Hotspot | Effect and humor | Limits |
|---|---|---|---|
| NINETYMINUTES | Graffiti | Temporary matchday atmosphere; caption: “Apparently it's matchday again.” | Ambient only, 60s |
| ULTRAS | Radio | Local supporters sing; “The neighbors have filed a complaint.” | Licensed/original audio, 30s |
| BIGHEAD | Arcade | Oversized heads on noncritical NPCs; “Big opinions. Bigger heads.” | Cosmetic, 45s |
| OLDSCHOOL | Photo booth | VHS camera filter; “Please rewind before returning.” | Toggle, reduced-motion alternative |
| RETRO | Arcade | Retro rendering preset; “Graphics budget: 1997.” | Cosmetic toggle, no costly extra pass |
| AWAYDAYS | Bus stop | Funny supporter bus tour | Separate tour sandbox, no quest progress |
| JUKEBOX | Jukebox | Unlock temporary original/cleared music selection | Local playback only |
| GOODTIMES | Cafe | NPCs perform a short silly dance; “Nobody rehearsed this.” | Ambient, 30s |
| RUNBOYRUN | Arcade | Temporary faster movement; “Late for kickoff?” | Free roam only, 20s; disable at mission boundaries |
| GHOSTTOWN | Phone | Ambient crowd disappears; “Everyone went to the match.” | Never hide quest NPCs; 30s |
| TIMEFLIES | Radio | Visual sky/time-lapse effect | Never advance canonical clock; 15s |
| GROUNDHOPPER | Stadium plaque | Stadium sightseeing mode | Separate sandbox; no locked story spoilers by default |
| WRONGNUMBER | Phone | Fictional recorded joke: “This is not the ticket office.” | No real calls; short subtitle |
| VARPLEASE | Arcade | Comical replay of last harmless gesture, if supported | No gameplay rollback; omit if unsupported |
| FIFTHCOFFEE | Kiosk | Brief comic caffeine animation; “One more and you're the manager.” | Cosmetic, no stat change |

Club-specific proposals: Hapoel `USISHKIN` (nostalgic tour), `1923` (cosmetic historical shirt), `GATE5` (terrace ambience); Panathinaikos `LEOFOROS`, `1908`, `GATE13` (equivalent club-specific experiences). Verify dates, naming, assets and rights before release; do not fabricate historical kits or use rival colors on club-identified items. Respect existing art direction and era restrictions. All jokes are optional presentation lines, not new canonical dialogue or plot.

### 6. Urban Legends — secrets without codes
Examples: tune a radio to a hinted fictional frequency; knock a rhythm on a door; inspect an old photo; visit a mural at an appropriate time; play a sequence on an arcade cabinet. Rewards: a funny animation, original audio, a cosmetic souvenir, an optional archive memory or a sandbox visit. Do not reveal future story events or alter canonical inventory. Use existing archive IDs where appropriate. Avoid insulting real supporters, clubs or individuals. No mandatory grinding, real-world trespass or external phone calls.

### 7. Interaction and presentation
- Keep player control; show a short contextual Interact prompt when nearby. Use existing input system and collision/raycast logic. Clear exit/back control and immediate visual feedback. Aim for response under 100ms on supported devices.
- Success: short sound, optional haptic, small witty caption (1–2 seconds), visible effect. Failure: subtle neutral feedback, no public code hints. No intrusive modal or long tutorial.
- Provide a universal Stop Effects action in pause/accessibility settings without listing codes. Reset effects on mission entry, club change, save load and session exit. No stacking that breaks camera, physics, collisions or performance. Pause timers appropriately.
- Preload small assets on proximity; lazy-load tours; cap particles, audio voices and NPC animation cost. Preserve mobile frame rate and original camera controls. Never add a heavy new scene just to host a cheat.

### 8. Suggested architecture (adapt to actual engine)
Use canonical mission registry and state transition services. Separate `PublicCheatRegistry`, `HotspotRegistry`, `EffectLifecycle`, `DirectorService`, `QASnapshotStore`. Public codes are discoverable secrets, not security credentials. Do not claim client-shipped codes are impossible to extract. Keep admin authorization server-side and use rate limits, validation and audit logs.

```json
{
  "id": "radio_ultras",
  "clubScope": ["hapoel-ta", "panathinaikos"],
  "anchorId": "resolve-existing-radio-anchor",
  "eraScope": "resolve-from-world-registry",
  "trigger": {"type": "code", "code": "ULTRAS"},
  "effect": {"type": "ambient_chant", "durationMs": 30000},
  "requiresFreeRoam": true,
  "persistence": "session-only",
  "competitiveImpact": false
}
```
Illustrative schema only; resolve real club IDs, coordinates and engine APIs. Validate effect allowlist, cooldown, proximity, era and current mission state. Do not allow arbitrary script execution from code strings. Keep cosmetics separate from canonical rewards. Competitive-affecting effects must be blocked in scored play, including transitions into it. Director actions require authenticated server-side authorization even if called directly; ordinary clients cannot select QA privileges.

### 9. Future public Fast Life
Potential official mode, not a secret cheat. Keep meaningful choices, unique missions and full narrative continuity. Make clear what is shortened; separate save/mode metadata and competitive categories where relevant. Do not release until admin Fast Life has been tested and approved. No forced speed or skipping emotional scenes.

### 10. Delivery and acceptance
Consolidate work into two coherent changes: (1) Director Mode + mission jump + snapshots + tests; (2) public hotspot/effect system + initial city placements. Avoid dozens of PRs. Audit existing implementation first and reuse working components. Provide screenshots or short recordings from the real engine on mobile and desktop, both cities. Do not present mockups as implemented features. Request approval before merging public cheat catalog or activating public Fast Life.

- [ ] Admin can search every actual mission and jump to valid states on both clubs, including branch-specific missions.
- [ ] Compare normal checkpoint vs reconstructed checkpoint: required flags, inventory, relationships, chronology and NPCs match.
- [ ] Rewind and replay divergent decisions without contaminating original saves.
- [ ] Non-admin direct API calls fail; QA saves cannot write public progress, economy or scores.
- [ ] Express/Fast preserve mandatory scenes and choices; record measured durations and skipped content.
- [ ] Each public hotspot is reachable in the real map, era-correct, responsive and usable on touch/keyboard.
- [ ] Effects are reversible and never break missions, saves, collision, camera, audio or competitive integrity.
- [ ] Test simultaneous codes, repeated activation, reload, mission transition, club switch and low-memory mobile devices.
- [ ] Compare frame timings and input latency with baseline; reject material regressions. Use lightweight automated tests plus targeted device playthroughs.
- [ ] Deliver private cheat catalog with actual anchor IDs/coordinates, trigger, effect, duration and test evidence. Do not publish secret codes in public documentation.

### Final instruction
The player should discover secrets by living in the city. The director should be able to inspect any part of that life without wasting hours. Neither system may compromise the original story or the normal player's progress. This document is a design brief, not proof of implementation; all proposed placements, codes, timings and API names require repository verification.


## 5. Geographic fidelity, historical reconstruction and city expansion

_Source: `FanLife_Real_City_GitHub_Integration.md`._

### 1. GitHub repositories to use

The existence of these eight repositories was checked through GitHub. Pin a compatible release or commit and verify its license before integration. They are tools, not ready-made historical city models.

| Repository | Purpose | Integration priority |
|---|---|---|
| [OSM2World](https://github.com/tordanik/OSM2World) | Convert OpenStreetMap buildings, roads and related features into 3D geometry; verify the selected release's glTF export options. | P0 |
| [OSMnx](https://github.com/gboeing/osmnx) | Extract real street networks, intersections and building footprints for selected districts. | P0 |
| [Overture Maps Python](https://github.com/OvertureMaps/overturemaps-py) | Download supplementary building and transportation data for a bounding box. | P1 |
| [ohsome-py](https://github.com/GIScience/ohsome-py) | Query historical OSM snapshots and investigate mapped changes. | P1 |
| [Earcut](https://github.com/mapbox/earcut) | Triangulate building footprints and road polygons for custom Three.js meshes. | P1, if needed |
| [Proj4js](https://github.com/proj4js/proj4js) | Transform geographic coordinates into a local metric coordinate system. | P0 |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Prepare and optimize glTF/GLB assets for delivery. | P0 |
| [Meshoptimizer](https://github.com/zeux/meshoptimizer) | Simplify meshes and compress geometry; use compatible runtime decoder where required. | P1 |

Use the smallest useful subset. Start with OSMnx or a regional OSM extract, OSM2World, coordinate conversion and glTF Transform. Do not install every repository into the browser application. Python/Java tools should run offline in the asset-generation pipeline.


### 2. Actual city data (required input)

GitHub code alone does not contain a complete surveyed model of the cities. Use these free-access data sources as inputs, subject to their individual reuse terms:

- OpenStreetMap regional extracts: https://download.geofabrik.de/ — select Israel/Palestine and Greece extracts as applicable. Preserve OSM attribution and comply with ODbL obligations, including any applicable derivative database sharing requirements.
- Overture documentation: https://docs.overturemaps.org/ — use only relevant building/transportation records with recorded upstream provenance and applicable licenses.
- Tel Aviv municipal GIS building layer: https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer/513 — candidate supplementary footprints, heights and construction-year attributes; check current fields, accuracy and explicit commercial reuse rights before incorporating.
- Athens GIS: https://athensgis.gr/ — candidate supplementary spatial data; verify the specific dataset license before incorporation.
- Copernicus Urban Atlas building height: https://land.copernicus.eu/en/products/urban-atlas/building-height-2021 — where coverage exists, use as a coarse height reference rather than exact individual-building surveys.
- Historical reference: https://www.tel-aviv.gov.il/history/Pages/About_en.aspx and https://municipalarchives.cityofathens.gr/ — reference only unless reproduction rights are confirmed.

Never scrape or extract proprietary Google Maps/Street View/3D tiles into the game. Free access is not equivalent to permission to redistribute. No paid APIs, subscriptions or asset packs. Code and data licenses must be reviewed separately; keep unapproved data out of shipped assets.


### 3. Where to start

| Club | First playable reconstruction area | Expansion areas |
|---|---|---|
| Hapoel Tel Aviv | Bloomfield approaches and adjoining Jaffa streets | Shlomo Road, Florentin, Allenby, Dizengoff, Ussishkin street and former hall surroundings |
| Panathinaikos | Leoforos stadium approaches and Alexandras Avenue | Kypseli and connecting streets |
| AEK | Nea Filadelfeia stadium approaches | Surrounding residential blocks and local shops |
| Olympiacos | Karaiskakis stadium approaches | Piraeus streets, port district and appropriate transport links |

Start with one small, contiguous playable district per city/club, not the entire metropolitan area. Select exact boundaries using existing mission locations and reference maps. Keep Athens and Piraeus geographically distinct. Do not place fictional home addresses on real private residences as factual claims.


### 4. Integrate with the current LIFE engine

Repository: https://github.com/maordubel/fanlife

Previously inspected `lib/life/hood/city/frame.ts` explicitly keeps playable district geometry separate from the illustrated, distance-compressed city frame. Inspect current HEAD before implementation: this is a useful starting point, not the complete rendering or navigation architecture. The previously inspected package uses Three.js r169 (`^0.169.0`); confirm the installed lockfile version. Retain the current renderer and gameplay systems.

1. Record district bounding box, source date, projection and license. Extract roads, intersections, footprints, terrain information and available height/level attributes.
2. Convert coordinates to a consistent local metric origin. Document axis orientation, scale and inverse mapping. Preserve real distances within the playable reconstruction; clearly distinguish any compressed travel outside it.
3. Generate an offline OSM2World proof-of-concept. Import its output via the existing Three.js asset pipeline; if unsuitable, generate custom meshes using Earcut and the existing procedural renderer from the same spatial data. Avoid duplicate geometry.
4. Construct sidewalks, curbs, crossings, road surfaces, doors and entrances where supported by evidence. Do not treat road centerlines as exact measured curb boundaries.
5. Apply existing visual materials and improve facades: balconies, shutters, stone/plaster, windows, awnings, shopfronts and local signage. Use references for building-specific details; label generic approximations internally.
6. Bind the existing mission, camera, interaction, collision and navigation anchors to the new geometry using stable IDs. Preserve saves and routes; provide a fallback for existing districts until replacements pass QA.
7. Export GLB tiles or equivalent existing-engine assets; optimize repeated objects with instancing, texture atlases, LOD, frustum culling and lazy loading. Test compatible glTF compression decoders on mobile.
8. Retain the existing distant-city framing where useful, but do not describe it as a geographically exact walkable replica. No new runtime mapping engine required.


### 5. Historical reconstruction

Build separately versioned era overrides for the 1980s, 1990s, 2000s and later periods. The present-day map is only a starting point. OSM history records mapping edits and does not reliably establish physical construction or demolition dates; it does not provide complete coverage of the 1980s/1990s.

For every important building, street or venue record:

- Permanent feature ID; geographic coordinates; source and snapshot date.
- Observed footprint, height, facade, road width and confidence for each field.
- Construction/demolition or renovation dates when supported by evidence.
- Era-specific geometry and materials, signs, street furniture, vehicles and transport infrastructure.
- Source references and license/attribution; mark unknown details as reconstructed estimates.

Prioritize the old Bloomfield and Ussishkin environments, historical Leoforos, the AEK stadium transition, and Karaiskakis stadium changes. Never show a later stadium or skyline in an earlier chapter simply because it exists in the modern dataset. Preserve the existing approved venue reconstructions unless evidence supports a correction. Apply club color restrictions to club-identified items, without distorting documented city geography.


### 6. Acceptance criteria

- Deliver before/after screenshots from matching real street viewpoints for every pilot district, including mobile and desktop.
- Verify intersections, building footprints, orientation, landmark silhouettes and relative distances against the selected reference maps. Report errors in meters where measurable; agree tolerances after inspecting source resolution.
- Verify historical scenes independently against dated photographs/maps. Distinguish measured, inferred and unknown features.
- Demonstrate a complete walkable route from existing story spawn to the stadium or mission destination, with functional collisions, entrances, NPC interaction and cinematic cameras.
- Demonstrate that no missions, dialogue, saves or mini-games are broken. Keep existing gameplay intact.
- Measure load times, frame times, memory, draw calls and asset sizes against the current baseline on representative desktop and mobile devices. No unapproved regression; establish budgets from actual tests.
- Run existing repo hygiene, asset provenance, lint, typecheck, test and build checks using the current package scripts.
- Deliver source manifest, repeatable import commands, pinned versions, era overrides, screenshot comparisons, performance results and unresolved gaps. Do not commit unlicensed raw assets or huge datasets to GitHub.


### 7. Definition of done

A person familiar with the neighborhood should be able to recognize its street geometry, key buildings and character without relying on signs. The game must still play normally and perform well on mobile. Begin with a small visual proof of concept, validate it, and expand district by district. Do not claim a perfect historical replica if the source evidence is incomplete.

**Status of this brief:** The eight GitHub repositories were confirmed to exist and the FanLife city frame was inspected. No dependency installation, GIS download, historical survey, license clearance, or actual game import was performed for this brief. The developer must verify compatibility and rights at the pinned versions before shipping. The district rollout and pipeline priorities are recommendations, not completed implementation.


## 5.1 Geographic pipeline — technical source and data recipes

_Source: `open_source_3d_city_pipeline_guide.md`._

### 1. Execution Order

1. **Baseline:** Capture current screenshots.
2. **Building Heights (Biggest Gain, Smallest Effort):** Pull building footprints, `height`, and `num_floors` from Overture Maps for Tel Aviv and Athens, and merge them into existing OSM data.
3. **Roofs & Details:** Extract roof geometry (pitched, domed), straight-skeleton logic, road markings, and composite building logic from `streets-gl` as internal code.
4. **Landmarks (Offline):** Generate one-off base meshes for key landmarks (e.g., Jaffa Clock Tower, old Bloomfield block) using `OSM2World` and refine by hand.
5. **Terrain (Athens):** Apply free SRTM 30m elevation data for the hills and slopes in Athens.
6. **Attribution:** Add proper license credits for all sources on the project's credits page.

---


### 2. Verified Sources & Technical Notes

### 1. Building Heights: `OvertureMaps/overturemaps-py`
* **Repository:** https://github.com/OvertureMaps/overturemaps-py
* **Python API Docs:** https://github.com/OvertureMaps/overturemaps-py/blob/main/docs/python-api.md
* **License:** MIT (actively maintained).
* **Purpose:** Downloads Overture building data filtered by a geographic bounding box (`west,south,east,north`) to transfer only the minimum required data.
* **Implementation Note:** Not every building in Tel Aviv or Athens has populated `height` or `num_floors` values. Implement a clean fallback chain when merging with OSM:
  1. Use `height` if available.
  2. Otherwise, estimate from `num_floors` (e.g., $\text{floors} \times 3.2\text{ m}$).
  3. Otherwise, fall back to a neighborhood default height.

### 2. Roofs & Procedural Logic: `StrandedKitty/streets-gl`
* **Repository:** https://github.com/strandedkitty/streets-gl
* **License:** MIT.
* **Status:** Unmaintained (last active updates around 2023–2024). Copy and adapt specific modules directly into your own codebase rather than adding it as a package dependency.
* **What to Extract:**
  * Straight-skeleton TypeScript implementation (building roofs from arbitrary footprints).
  * Roof generation logic (pitched, domed, gabled, hipped).
  * Road markings, trees, and composite building generation.
* **Implementation Note:** Isolate the geometry/roof modules without pulling in the entire WebGL2 renderer or post-processing pipeline.

### 3. Landmark Generator (Offline): `tordanik/OSM2World`
* **Repository:** https://github.com/tordanik/OSM2World
* **License:** **MIT** (updated from LGPL-3.0 with contributor consent; actively maintained).
* **Purpose:** Offline, one-off 3D mesh generator for key landmark buildings, exporting to `glTF/glb`, `OBJ`, or `3D Tiles`.
* **Implementation Note:** Default textures and style rules live in `OSM2World-default-style` (bundled in official releases, or separate if cloning from source). Ensure target landmarks have accurate OSM footprints/tags before generating.

### 4. Terrain Elevation (Athens Slopes): OpenTopography SRTM GL1
* **Portal (SRTM 30m):** https://portal.opentopography.org/raster?opentopoID=OTSRTM.082015.4326.1
* **Resolution:** 1 arc-second ($\approx 30\text{ m}$).
* **Implementation Note:** SRTM 30m captures the overall hills and slopes of Athens well, but on steep streets you may need light smoothing or foundation skirting so building entrances do not float or sink too deeply into the terrain.

---


### 3. Bounding Boxes (WGS84: `west,south,east,north`)

Example bounding boxes for testing and initial extraction (adjust as needed for exact neighborhood boundaries):

| City / Area | West (min lon) | South (min lat) | East (max lon) | North (max lat) | CLI `--bbox` string |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tel Aviv (Jaffa / Bloomfield / Seafront)** | `34.748` | `32.045` | `34.775` | `32.075` | `34.748,32.045,34.775,32.075` |
| **Athens (Center / Plaka / Syntagma / Acropolis)** | `23.715` | `37.965` | `23.745` | `37.988` | `23.715,37.965,23.745,37.988` |

---


### 4. Quick-Start CLI Commands

### A. Install & Download Overture Buildings (`overturemaps-py`)

```bash
# Install the CLI and Python package
pip install overturemaps
```

**Download Tel Aviv buildings as GeoJSON:**
```bash
overturemaps download \
  --bbox=34.748,32.045,34.775,32.075 \
  -f geojson \
  --type=building \
  -o tel_aviv_buildings.geojson
```

**Download Athens buildings as GeoJSON:**
```bash
overturemaps download \
  --bbox=23.715,37.965,23.745,37.988 \
  -f geojson \
  --type=building \
  -o athens_buildings.geojson
```

> **Tip:** For larger areas, switch `-f geojson` to `-f geoparquet` or `-f geojsonseq` for faster streaming and lower memory usage.

### B. Export a Landmark with `OSM2World` (Offline)

Using a downloaded `.osm` / `.pbf` extract for your landmark area and an official `OSM2World` release JAR:

```bash
java -jar OSM2World.jar \
  --input jaffa_landmark.osm \
  --output jaffa_clock_tower.glb \
  --config standard.properties
```

### C. Download Athens SRTM Terrain
1. Open https://portal.opentopography.org/raster?opentopoID=OTSRTM.082015.4326.1
2. Draw or enter the Athens bounding box (`Xmin: 23.715`, `Ymin: 37.965`, `Xmax: 23.745`, `Ymax: 37.988`).
3. Download as GeoTIFF (`.tif`) and convert/sample height values into your terrain mesh pipeline.

---


### 5. Credits Page Attribution Checklist

* **StrandedKitty/streets-gl:** MIT License — include original copyright notice and license text for adapted roof, straight-skeleton, and procedural geometry code.
* **Overture Maps Foundation:** Overture data attribution (`© Overture Maps Foundation` / ODbL where derived from OSM).
* **tordanik/OSM2World:** MIT License — credit for offline landmark mesh generation.
* **OpenTopography / NASA SRTM:** Cite SRTM GL1 global elevation data.

## 6. Verified-source catalog (historical verification) — geography, art, audio and navigation

_Source: `FanLife_LIFE_Verified_Developer_Sources.md`._

### 2. P0 — Geographic data and procedural architecture

| Source / verified link | Developer action | License / constraint |
|---|---|---|
| [Overture Maps Python CLI](https://github.com/OvertureMaps/overturemaps-py) · [CLI license](https://github.com/OvertureMaps/overturemaps-py/blob/main/LICENSE) | Download building features for existing game-map bounding boxes offline. | CLI MIT; data separately licensed. |
| [Overture building schema](https://docs.overturemaps.org/schema/reference/buildings/building/) · [Building parts](https://docs.overturemaps.org/schema/reference/buildings/building_part/) | Use height, floor count, roof shape and building parts where populated; retain source provenance. | Missing fields must remain distinguishable from measured values. |
| [Overture buildings guide](https://docs.overturemaps.org/guides/buildings/) · [Attribution and licensing](https://docs.overturemaps.org/attribution/) | Review release-specific attribution and derived database obligations before distribution. | Buildings ODbL; a credits line alone may not suffice. |
| [Streets GL](https://github.com/StrandedKitty/streets-gl) · [MIT license](https://github.com/StrandedKitty/streets-gl/blob/dev/LICENSE) | Extract suitable roof, road-marking, vegetation and building-composition logic. Inspect straight-skeleton implementation and third-party dependencies before reuse. | MIT for repository code; retain full required notices. Do not import its entire rendering engine. |
| [OSM2World](https://github.com/tordanik/OSM2World) · [License](https://github.com/tordanik/OSM2World/blob/master/LICENSE.txt) | Generate landmark geometry offline, export to glTF and refine manually. | Current repository identifies MIT; check pinned version, bundled assets and OSM-derived data separately. |
| [Athens GIS Repository](https://athensgis.gr/) · [Dataset information](https://athensgis.gr/about) · [3D viewer](https://athensgis.gr/3d-viewer.html) | Cross-check Athens building heights, vegetation and geography. Download relevant GeoTIFF layers where permitted. | Free access is not a blanket redistribution license; verify original layer terms. Height raster is not a historical survey. |
| [Geofabrik downloads](https://download.geofabrik.de/) · [OSM copyright and license](https://www.openstreetmap.org/copyright) | Import streets, footprints and features from local extracts. | ODbL; maintain provenance and attribution. |
| [Overpass Turbo](https://overpass-turbo.eu/) | Explore candidate objects such as trees, stairs, benches, bus stops and fences. | OSM data terms; use for research, not a production runtime dependency. |
| [Copernicus DEM via OpenTopography](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.032021.4326.1) | Generate terrain elevations offline; smooth and validate road slopes. | GLO-30 is freely available subject to Copernicus terms. It is a surface model, not a bare-earth survey. |

### Import sequence

1. Read existing world bounds and coordinate transforms from LIFE. Do not invent a new map origin.
2. Pin dataset release and source-code commits; download only relevant bounding boxes.
3. Normalize geographic coordinates to the current local metric coordinate system.
4. Match footprints by geometry overlap and proximity, not assumed equal IDs across providers. Resolve duplicates and building parts.
5. Prefer historically verified manual overrides, then reliable source heights, then floor-based estimates, then explicit fallback estimates. Record confidence and method.
6. Generate roofs and facades offline. Verify holes, multipolygons, triangulation, UVs and collision proxies.
7. Introduce terrain without moving mission anchors or disconnecting sidewalks, doorways and roads. Prevent double counting buildings in surface elevation data.
8. Export spatial chunks, stable feature IDs and optimized GLB assets. No live map-service dependency.


### 3. P0/P1 — Graphics and reusable environmental assets

| Verified source | What to import | Terms |
|---|---|---|
| [Poly Haven models](https://polyhaven.com/models) · [textures](https://polyhaven.com/textures) · [license](https://polyhaven.com/license) | Plants, props, material surfaces and environment lighting. | CC0 assets; obey website access terms. |
| [ambientCG](https://ambientcg.com/) · [license](https://docs.ambientcg.com/license/) | Physically based material maps: plaster, worn asphalt, concrete, metal, paving and fabric. | CC0. |
| [Asphalt 032](https://ambientcg.com/view?id=Asphalt032) | Candidate road surface. | CC0; adapt to era and local conditions. |
| [Facade 001](https://ambientcg.com/view?id=Facade001) | Candidate facade material/reference. | CC0; verify visual fit. |
| [Metal 001](https://ambientcg.com/view?id=Metal001) | Candidate railings, shutters and fixtures. | CC0. |
| [Kenney support and license information](https://kenney.nl/support) · [Prototype Kit](https://kenney.nl/assets/prototype-kit) | Lightweight placeholders and reusable geometry; restyle before production. | Indexed pages confirm CC0. Direct site access was restricted during verification; recheck downloaded pack. |

### Required asset library

Create a shared catalog for balconies, shutters, awnings, pipes, rooftop antennas, air conditioners, period-appropriate vehicles, scooters, buses, kiosks, newspaper racks, crates, benches, bins, utility poles, signs, streetlights, trees, planters, laundry, stadium gates, railings and interior household objects. Use era-appropriate club signage and original or cleared graphics. Do not populate streets randomly: place props according to building entrances, sidewalks, commerce and local context. Avoid importing stylistically incompatible stock assets unchanged.


### 4. P0 — Historical reference sources (not automatic asset licenses)

| Verified source | Research task |
|---|---|
| [Tel Aviv-Yafo Municipal Historical Archives](https://www.tel-aviv.gov.il/history/Pages/About_en.aspx) | Period maps, street photos, municipal buildings and demolished structures. |
| [National Library of Israel photographs](https://www.nli.org.il/en/discover/photos) | Historical street scenes, clothing, transport, commerce and signage. |
| [Tel Aviv municipal photographer collection](https://www.nli.org.il/en/archives/NNL_ARCHIVE_AL997012554971105171/NLI) | Locate dated city photographs. |
| [Hebrew University map and aerial photography collection](https://en.geography.huji.ac.il/book/map-catalog-and-aerial-photography-site) | Validate footprints, road networks and historical geography. |
| [Athens Municipal Archives](https://municipalarchives.cityofathens.gr/) | Period architecture, streets and municipal records. |
| [Hellenic Military Geographical Service aerial photography](https://www.gys.gr/hmgs-aerial_en.html) | Check historic built environment and coastline. Access or reproduction may cost money; do not purchase without approval. |
| [Wikimedia Commons: Tel Aviv-Yafo](https://commons.wikimedia.org/wiki/Category:Tel_Aviv-Yafo) | Find dated references, then check each file's rights. |
| [Wikimedia Commons: Athens](https://commons.wikimedia.org/wiki/Category:Athens) | Find historic buildings and street details. |
| [Wikimedia Commons: Piraeus](https://commons.wikimedia.org/wiki/Category:Piraeus) | Find harbor, industrial and neighborhood references. |

Modern map data is a baseline, not evidence that a building existed in the 1980s or 1990s. Historical photos are reference material unless their individual rights authorize direct inclusion. Record dates, source links and confidence. Do not copy archival photos into the game without clearance.

### City identity and rollout

Use the verified Geofabrik download index to choose the appropriate regional extract rather than hardcoding unverified country download URLs.

| Active club | Geographic source region | Art direction |
|---|---|---|
| Hapoel Tel Aviv | Israel / Tel Aviv-Yafo | Period kiosks, balconies, seafront; historical Bloomfield and Ussishkin manual overrides. |
| Hapoel Petah Tikva | Israel / Petah Tikva | Distinct local neighborhoods and historical stadium surroundings. |
| AEK | Greece / Athens | Shared Athens geometry where appropriate; distinct club signage and locations. |
| Panathinaikos | Greece / Athens | Local apartment blocks, hills and club-specific atmosphere. |
| Olympiacos | Greece / Piraeus | Harbor, industrial buildings, port streets and maritime environment. |
| Celtic | United Kingdom / Scotland | Glasgow-specific tenements, streets and stadium approaches. |
| St. Pauli | Germany / Hamburg | Local brickwork, neighborhood commerce and stadium context. |
| Zrinjski | Bosnia and Herzegovina / Mostar | Local terrain, masonry and historically appropriate streets. |

Future-ready only, not part of this rollout: Zagreb, Belgrade and Berlin. Do not activate new clubs as part of this graphical task.


### 5. P1 — Rendering, optimization and navigation

All repository links below were retrieved. Review exact release licenses, dependencies and compatibility with LIFE before installing anything. Reuse existing equivalents first.

| Verified source | Application |
|---|---|
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Offline GLB deduplication, pruning, texture resizing and compression. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Geometry simplification, vertex optimization and mesh compression. |
| [Basis Universal](https://github.com/BinomialLLC/basis_universal) | GPU-friendly texture compression; test KTX2 loader compatibility. |
| [Three.js examples](https://threejs.org/examples/) | Reference implementations for lighting, instancing, shadows and rendering. |
| [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Optional subtle AO and tone mapping if supported by the actual renderer. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Accelerated spatial queries if profiling identifies a bottleneck. |
| [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | Optional offline navigation mesh generation and pathfinding. |
| [Yuka](https://github.com/Mugen87/yuka) | Optional NPC steering and local behaviors; avoid replacing existing story logic. |

Use instancing for repeated props, shared materials, mipmaps, spatial culling, chunked loading, LODs and simplified collision geometry. Preserve silhouette quality around mission locations. Avoid expensive full-screen effects on mobile. Adopt new dependencies only when measured benefit justifies maintenance and bundle cost.


### 6. P2 — Environmental audio

| Verified source | Use and terms |
|---|---|
| [Freesound](https://freesound.org/) | Find street ambiance, traffic, footsteps and doors. Select CC0 or cleared CC BY assets; exclude NC for commercial release. |
| [Sonniss GameAudioGDC archive](https://sonniss.com/gameaudiogdc/) | Free commercial-use sound effect collections under provider terms. Keep license records; do not redistribute raw library files as a standalone pack. |

Use localized loops, positional sources and era-appropriate vehicles. Normalize sound levels and respect dialogue priority and mute settings. Do not import copyrighted music or chants without rights clearance.


### 7. Data contract and compliance

Suggested fields; adapt to existing schema rather than replacing it:

```ts
type WorldAssetProvenance = {
  id: string;
  city: string;
  sourceUrl: string;
  sourceVersion: string;
  licenseId: string;
  attribution: string;
  validFrom?: number;
  validUntil?: number;
  historicalStatus: 'verified' | 'inferred' | 'unknown';
  heightMethod?: 'source' | 'floor-estimate' | 'manual' | 'fallback';
  confidence: 'high' | 'medium' | 'low';
};
```

Keep a machine-readable manifest of imported assets, copyright notices, source dates, original licenses, modifications and redistribution conditions. Keep ODbL-derived geographic data identifiable and determine applicable derivative-database or produced-work obligations before release. MIT notices must accompany copied substantial code. Do not assume a repository license covers its third-party assets. Maintain a user-facing credits page and a bundled third-party notices file.


### 8. Implementation order and acceptance criteria

- [ ] Capture baseline screenshots and performance metrics before changes.
- [ ] Integrate Overture heights in a small existing map area; report coverage, fallbacks and mismatches.
- [ ] Add Streets GL-inspired roof geometry and facade variation without changing the engine.
- [ ] Apply terrain and verify navigation, mission triggers, and camera behavior.
- [ ] Refine landmarks and historical overrides, especially stadiums and demolished buildings.
- [ ] Add local props, period vehicles, materials and lighting using the approved catalog.
- [ ] Roll out to all eight active clubs only after pilot QA.
- [ ] Compare identical camera positions, era, time of day and device settings before/after.
- [ ] Record FPS/frame time, memory, draw calls, initial download size, load time and visual quality on representative mobile and desktop devices; include low-end device results. Agree numeric budgets against the measured baseline rather than inventing unsupported targets.
- [ ] Test movement, interactions, mission transitions, saves and reloads. Confirm no blocked entrances, floating props or broken collision.
- [ ] Complete attribution and historical QA; provide screenshots and a source manifest in the PR.
- [ ] Merge only after visual and technical validation under the project's existing approval process.


### 9. Verification limitations and exclusions

No game repository modifications, actual data downloads, build tests or individual asset clearance were performed in preparing this source pack. Overture height coverage in the target neighborhoods is not yet measured. The Athens GIS layer-specific redistribution rights require verification. The current OSM2World repository identifies MIT, correcting the earlier LGPL assumption; check the actual pinned version. OpenGameArt was omitted because its page could not be retrieved in this verification pass. Other previously suggested catalogs and exact regional download links were omitted where not independently checked. Kenney was verified through indexed source content, not a live pack download. Copernicus GLO-30 is included as the verified terrain alternative; SRTM was not independently confirmed in this pass.

**Final objective:** A believable, historically grounded football-supporter world, with richer visuals and city-specific identity, without sacrificing gameplay or mobile performance.


## 7. Human motion, physical contact and facial acting

_Source: `LIFE_Human_Motion_Claude.md`._

### 1. Start here — 15-minute repository audit
Inspect current HEAD, package lock, character GLBs, skeleton names, animation mixer, shared clips, morph targets, camera and collision interfaces. Record baseline footage and mobile frame times. Existing brief specifies plain Three.js r169, TypeScript, Next.js 14, MakeHuman-derived shared skeleton, GLB/glTF 2.0 and under 7 MB of character downloads on phone. Confirm these remain true. Do not introduce React Three Fiber, Unity, Unreal or a second animation runtime.


### 2. Import shortlist (in order)
These are candidate sources, not pre-cleared dependencies. Verify each pinned license and asset provenance before copying anything. Code: MIT/BSD/Apache-2.0/ISC/Zlib/Unlicense only; art and motion clips: explicit item-level CC0 only. A code license does not license bundled assets. Reject unknown licenses and real brands.

| Priority | Source | Use | Integration decision |
|---|---|---|---|
| P0 | [Three.js r169 SkeletonUtils](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/utils/SkeletonUtils.js) | Clone/retarget shared skeletons | Use installed version; inspect retargetClip and test bone mapping |
| P0 | [Three.js r169 CCDIKSolver](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/animation/CCDIKSolver.js) | Foot/hand contact correction | Reuse installed addon; configure chains and constraints |
| P0 | [Three.js animation blending example](https://github.com/mrdoob/three.js/blob/r169/examples/webgl_animation_skinning_blending.html) | Crossfades and locomotion transitions | Port only necessary logic; do not copy demo character assets |
| P0 | [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) | Ready-made body clips | Verify pack/item CC0 and actual clip list; retarget offline |
| P1 | [Mesh2Motion](https://github.com/Mesh2Motion) | Animation acquisition/retargeting candidates | Organization entry point, not a pinned repository; select exact repo and check each motion license |
| P1 | [Three Procedural Locomotion](https://github.com/PabloMesquida/three-procedural-locomotion) | Procedural movement reference | Verify availability, license and r169 compatibility before adopting; compare with existing system |
| P1 | [TalkingHead](https://github.com/met4citizen/TalkingHead) | Facial expression, gaze, conversational gesture reference | Extract compatible logic only; no external avatar or TTS dependency |
| P1 | [MPFB2](https://github.com/makehumancommunity/mpfb2) | Offline MakeHuman-compatible facial shape workflow | Check GPL/asset terms separately; do not bundle GPL code; use only approved CC0 outputs with confirmed rights |
| P1 | [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Offline viseme timestamps from recorded speech | Verify release license; generate JSON offline; no runtime dependency |
| P2 | [MediaPipe](https://github.com/google-ai-edge/mediapipe) | Capture original body, face and hands | Offline only; consented performers; clean and retarget recorded motion; verify model terms |
| P2 | [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Offline clip/asset optimization | Reuse current pipeline, preserve skinning and morphs |

Do not install all candidates. Start with Three.js built-ins and one verified motion pack. If a candidate fails availability, license, compatibility or quality checks, skip it and document why. Other experimental repositories mentioned in earlier discussion are not required for this pass.


### 3. Fast implementation sequence
### A — Grounded locomotion (first playable improvement)
- Inventory existing idle/walk/run/start/stop/turn clips; reuse good clips and replace only weak or missing ones. Prefer human-recorded motions with clean provenance. Normalize clip names, units, rest pose and root direction offline.
- Build an explicit source-to-target bone map (pelvis, spine_01..03, neck_01, head, upperarm_l/r, forearm, hand, leg and finger chains; actual names from GLB). Validate left/right and twist axes. Never assume Mixamo naming is identical.
- Keep gameplay controller authoritative. Use in-place locomotion clips or extract root displacement offline; never apply root motion and controller translation together. Match clip playback speed to measured travel speed; blend idle/walk/run using velocity and direction with hysteresis. Add starts, stops and turns where clips exist; use short adjustable crossfades (~0.12–0.25 s initial tuning).
- After mixer update, raycast ground for foot contact, apply bounded IK and pelvis height correction during planted phases. Fade IK during swings, jumps and unsupported contacts; smooth target changes. Avoid knee inversion and foot sliding. Test stairs, slopes, curbs, turns, sprint stops and uneven terrain.
- Add subtle torso counter-rotation and arm swing only where missing from the source clip. Do not double-animate baked motion.

### B — Hands and physical interaction
- Define reusable object sockets with position/orientation, approach pose, grasp pose and release pose. Start with cup, newspaper, door handle, scarf and kiosk counter.
- Align wrist with socket using a two-bone or CCD IK chain; use elbow hints, joint limits and a blended weight. Finger poses: relaxed, open, cylindrical grasp, pinch, flat palm, fist. Use all finger bones that actually exist; if absent, log rig gap rather than pretending.
- Interaction timeline: approach → reach → contact event → attach object preserving world transform → hold → release → recover. Drive door motion from contact event; avoid floating objects, wrist flips and fingers passing through props. Support left/right hand; preserve existing interaction logic.
- Add clapping, cheering, pointing, waving, sitting, leaning and reading as licensed clips become available. Use additive upper-body layers or masked tracks; never cancel lower-body locomotion accidentally.

### C — Face and conversational acting
- Inspect current face geometry and morphTargetDictionary first. If morphs are missing, build/export compatible shapes offline using approved assets or original work; preserve portraits, identity and material setup. ARKit-style 52 channels are a useful optional mapping, not a requirement to ship every channel.
- Minimum expressive channels: left/right blink, brow raise/lower, smile L/R, frown L/R, jaw open, lip press, lip funnel/pucker, cheek and eye squint. Keep asymmetric expressions subtle; enforce safe limits and neutral recovery.
- Implement gaze target with eye rotation, head follow, angle limits and smooth acquisition/release. Add irregular blinks, occasional gaze aversion, listening nods, breathing and restrained micro-expressions. Avoid fixed repeating timers and constant smiles.
- For recorded dialogue: generate Rhubarb cues offline, map mouth shapes to available morphs and interpolate with short attacks/releases. For text-only dialogue: use restrained speaking gestures and avoid claiming audio-synchronized lips. Never require network speech services.
- Layer priorities: base pose → locomotion/action → upper-body gesture → IK contacts → gaze/head → facial emotion and visemes (combine without overriding blink). Establish one owner per channel and avoid per-frame conflicting writes.

### D — Character-specific directing
| Character | Motion signature to preserve or develop |
|---|---|
| Rafi | Leans on kiosk counter, natural hand gestures, wipes hands and pauses to listen |
| Kobi | Confident open posture; restrained age-appropriate gait |
| Batya | Everyday domestic gestures, concern visible through posture and eyes |
| Ofir child/adult | Energetic child movement; recognizable shared gestures as adult, not a scaled-down adult rig |
| Amit | Athletic balance, quick directional changes |
| Pogi | Distinct timing and gestures derived from original screenplay |

Use these as proposed directing notes, not replacements for original characterization. Apply to the full cast and club variants via reusable profiles; inspect original screenplay and assets. Age changes stride, cadence, posture and gesture amplitude, not merely model scale. Do not exaggerate stereotypes by nationality or age.


### 4. Suggested interfaces (adapt to existing architecture)
```ts
interface MotionInput {
  speed: number; direction: number; grounded: boolean;
  action?: string; emotion?: string;
}
interface CharacterMotionProfile {
  strideScale: number; gestureAmplitude: number;
  postureBias: number; gazeResponsiveness: number;
}
// tick: controller -> mixer -> contact IK -> gaze -> face -> render
```
Reuse current file layout and APIs rather than creating duplicate controllers. Preallocate vectors/quaternions and avoid per-frame allocations. Cache clips and shared assets. For distant NPCs disable expensive IK/facial updates, use lower update rates and simple locomotion; restore full detail near the player or during cinematics. Respect current mobile download budget; measure compressed GLBs and runtime memory. No remote asset requests in gameplay.


### 5. Acceptance checklist (must show evidence)
- Record matching before/after clips: walk/run/turn/stop; stairs/curb; cup pickup; door opening; two-person dialogue close-up; crowd cheering; child/adult comparison.
- Check feet stay grounded during planted phases, wrists remain aligned, fingers do not visibly penetrate objects, no joint flips or sudden pose snaps. Measure planted-foot drift in world units; proposed pilot target <= 3 cm on flat ground, tune after inspecting rig scale.
- Face remains recognizable; blink, gaze and speech shapes do not fight each other. No uncanny repetitive expressions.
- All existing missions, saves, interactions, dialogue, camera cutscenes and club variants still work.
- Compare frame times, memory, draw calls, compressed bytes and loading on representative phone and desktop. No unexplained regression. Run existing lint/typecheck/test/build scripts.
- Provide manifest: source URL, exact commit/release, item license evidence URL, file hash, clip names, bone mapping, size before/after, modifications and test result.


### 6. Deliver to owner
Produce a small local proof of concept first (one existing player, Rafi, one dialogue, one physical interaction). Then expand to full cast only after quality is demonstrated. Deliver screenshots/video, changed-file list, import manifest, metrics, and remaining gaps. Work on an isolated local branch if needed; do not push, merge, or deploy. Do not report a source as imported or a feature as working without testing it.

### Status of this handoff
This is an implementation brief derived from the supplied LIFE constraints and previous source shortlist. No fresh repository/license audit, asset download, rig inspection or runtime testing has been performed in creating this file. Source candidates and numeric tuning targets require verification. The proposed priority is grounded movement first, then hands, then face and individualized acting; it is a recommendation, not completed implementation.


## 8. Interiors, wardrobe, personal detail and asset research

_Source: `LIFE_Free_Sources_Research_Brief.md`._

### 2. Licence gate (every candidate is checked before anything else)

| Kind of thing | Accept | Reject |
|---|---|---|
| **Art** (models, textures, HDRIs, sounds, fonts on screen) | **CC0 only**, stated on the item's own page or inside the archive | CC-BY, CC-BY-SA, NC, ND, "free for personal use", "royalty free", editorial, unknown, AI-ripped game assets, anything with a real brand or logo |
| **Code** (libraries, shaders, tools) | MIT, BSD, Apache-2.0, ISC, Zlib, Unlicense | GPL, AGPL, LGPL in the shipped bundle, "no licence" repos |
| Packs that bundle others' work (e.g. "CC0 kit" repos) | Only if each item traces to an original CC0 page (Kenney, Quaternius, Poly Haven, ambientCG) | Packs that only *claim* CC0 without per-item origin |

Write the evidence down: the URL of the licence line, not just "it says CC0".

---


### 3. Where to search

**GitHub search strings** (use the GitHub search box, sort by "recently updated" and by stars):
- `three.js interior` · `threejs room generator` · `procedural interior three` · `three.js furniture glb cc0`
- `three.js door animation` · `three.js portal transition` · `three.js scene transition` · `three.js crossfade scenes`
- `three.js hair cards` · `three.js skin shader` · `subsurface three.js` · `three.js eye shader` · `makehuman glb` · `makehuman cc0 clothes`
- `three.js decal` · `three.js grime shader` · `three.js wear shader` · `triplanar three.js` · `three.js lightmap` · `three.js ambient occlusion baked`
- `three.js time of day` · `three.js sky shader` · `three.js god rays mobile` · `three.js volumetric light cheap`
- `cc0 sound effects github` · `room tone cc0` · `footsteps cc0` · `door sound cc0`
- `glTF-Transform` · `gltfpack` · `KTX2 three.js` · `three.js LOD` · `three.js instanced furniture`

**Asset sites (CC0 by policy, still check each item):** Poly Haven (models, textures, HDRI) · ambientCG (materials) · Kenney (furniture kit, interior kit) · Quaternius (free packs only) · Sketchfab with the filter **CC0 / Public Domain only** · OpenGameArt with the filter **CC0** · Freesound with the filter **CC0** (sounds) · MakeHuman community asset packs (CC0 groups only; Hair 02/03, Pants 02/03 and Shirts 02/03 are CC-BY, so reject them).

---


### 4. What to find, by room (the small details are the point)

For each room: real props of the period, worn not new. Mediterranean (Tel Aviv, Athens), northern (Glasgow, Hamburg), Balkan (Mostar). **1980s / 1990s / 2000s / 2010s** variants.

| Room | Find (CC0 models or textures) | Why |
|---|---|---|
| **Family flat** | Wingback armchair; low coffee table; old sideboard; CRT TV (cabinet 80s, black 90s); cassette radio; rotary/push-button phone; ceiling fan; standing fan; kerosene heater; lace and crochet textures; framed photos (no faces); fridge 70s/80s rounded; enamel kettle; dish rack; plastic tablecloth texture; slippers; school bag | The family's own things; the room ages with the boy |
| **Kitchen** | Mosaic/cement tile textures; Formica laminate; enamel sink; gas stove 80s; jars, plates and cups; bread bin; old calendar | The kitchen is where the plates of THE WORKER are most specific |
| **Child's room** | Single bed with metal or wood frame; chest of drawers; study desk with lamp; football (worn leather and 90s); boots; posters as blank frames; toy box; table football board | Changes 6 → 12 → 16 → 20 |
| **Rafi's kiosk** | Glass candy jars; drinks fridge 80s/2000s; cash register (mechanical); newspaper rack; crates; fluorescent tube fixture; transistor radio | The kiosk and its music are a story anchor |
| **School** | Wooden double desk with bench; chalkboard texture with chalk wear; globe; schoolbags; coat hooks; exercise books | Classroom 80s and 98 plates |
| **Club shop / FAN LIFE store** | Clothing rail; folded-shirt stacks; mannequin (featureless); glass counter; display spotlights | Shirts are drawn by our kit engine, so only the furniture is needed |
| **Café / pub** | Bentwood chairs; marble-top café table; bar counter with taps (no brand); ashtray; old TV on a bracket | Greek kafeneio and Israeli café variants |
| **Club office / press room** | Steel filing cabinet; typewriter; desk phone; trophies (generic); microphone and stand; fax machine (90s) | Era equipment |
| **Changing room** | Lockers; benches; kit hooks; boots; towels; tactics board; shower tiles | The dressing room in training |
| **Ussishkin extras** | Kiosk counter with grill; beer tap (no brand); toilet signs (pictogram only); corridor fluorescent lights; folding chairs; plastic stadium seat shell (red/blue) | Our reconstruction needs the corridor, kiosk and toilets dressed |

**For every room also look for:** wear, dust and grime decal textures (CC0); CC0 HDRIs of small interiors (for reflections); window light/curtain textures.

---


### 5. What to find for the people

| Need | Look for |
|---|---|
| Hair | Hair-card textures or GLB hair (CC0), short crops, curly, 80s side part, grey; shaders for strand highlights in three.js (MIT) |
| Faces | Eye shader (cornea, iris) for three.js; skin shader with cheap subsurface (MIT) |
| Clothes | MakeHuman CC0 garments: open-collar shirt, tracksuit (2-colour panels), knit sweater, jacket, dress, apron |
| Small personal things | Watch, wedding ring, chain, glasses frames, flat cap (CC0, under 500 triangles) |
| Motion | Free clips on the same skeleton: sitting, leaning on a counter, drinking, reading a paper, cheering, clapping, opening a door (CC0, or Mixamo-style naming we can retarget) |

---


### 6. What to find for the moves between rooms and between years

**Between rooms (the way in and out):**
- Three.js code for a smooth indoor camera: collision-aware follow camera, spring arm, camera that avoids walls (MIT).
- Door open and close animation helpers. Door-handle sounds, creaks, the street fading into room tone (CC0 sounds).
- Light adaptation, so the room brightens a beat after he comes in: three.js exposure or tone-mapping eye-adaptation examples (MIT).
- Audio: room tone per room (kitchen fridge hum, kiosk radio, café murmur, hall echo) and step sounds per floor (terrazzo, wood, tile, concrete). All CC0.

**Between years (the life moves on):**
- Three.js shaders for a short, tasteful jump: film-grain dissolve, light leak, page-turn, slow fade through a window (MIT).
- Period-faithful colour grading LUTs (CC0 or MIT): an 80s warm-faded look, 90s video, 2000s digital. 3D LUT loading in three.js r169 (`LUTPass` / `.cube` files).
- Ideas and code for "the same room, years later": things that move, fade or are replaced. Look for "state diff" or "time-lapse room" demos.

---


### 7. How to report each find (one row per candidate)

| Field | What to write |
|---|---|
| Name | What it is |
| URL | The item page or repo |
| Licence + evidence URL | e.g. `CC0` + link to the line that says so |
| Format | GLB / glTF / FBX / OBJ / PNG / WAV / code |
| Size | MB, triangles (if shown), texture resolution |
| Era / place fit | 80s / 90s / 00s / 10s; Mediterranean / north / Balkan |
| Use in LIFE | Which room or transition, and what it replaces |
| Risk | Brand marks, AI-generated, too heavy, rig mismatch |
| Priority | P0 (ship next round) / P1 / P2 |

**Send back:** one table per section (rooms, people, transitions, sounds, code tools), at most 15 rows each, best first. Plus a short list of the "do not use" finds with the reason, so they are not checked twice.

---


### 8. Ranking (what makes a candidate P0)

1. Licence clean, per item.
2. Imports as GLB or as plain three.js code with no new framework.
3. Small: phone budget (section 1).
4. Fits the decade and the city without modern objects.
5. Saves a full day of work or more.
6. Not already built (section 1).

---


### 9. Out of scope this round

Street geometry and city maps (the city session has its own brief), paid assets, subscriptions, runtime APIs, new engines (no Unity, Unreal, Babylon or React Three Fiber migration), crowd simulation and new physics.


## 8.1 Visual quality implementation requirements

_Source: `FanLife_LIFE_PR812_Current_Round_Addendum.md`._

### 3. Source and integration matrix

These are upstream references, not authorization to copy every example asset. Pin compatible versions and verify licenses before integration. Start with the Three.js release matching our current engine.

| Priority | Source | Use in this round | Integration approach |
|---|---|---|---|
| P0 | [Three.js r169 source and examples](https://github.com/mrdoob/three.js/tree/r169) | Materials, lighting, reflections, decals, LOD, instancing | Use existing APIs and addons first; MIT code notices |
| P0 | [Three.js r169 addons](https://github.com/mrdoob/three.js/tree/r169/examples/jsm) | DecalGeometry, Reflector, GLTFLoader, KTX2Loader, post-processing | Import only compatible modules actually needed |
| P0 | [Poly Haven](https://polyhaven.com/) / [license](https://polyhaven.com/license) | CC0 furniture, PBR materials, HDRIs | Select and process offline; no mandatory API |
| P0 | [ambientCG](https://ambientcg.com/) / [license documentation](https://docs.ambientcg.com/license/) | CC0 fabrics, wood, plaster, terrazzo, metal and plastics | Reuse materials; compress textures |
| P0 | [MakeHuman asset packs](https://static.makehumancommunity.org/assets/assetpacks/index.html) | Hair, wardrobe and personal details | Only individually confirmed CC0 assets; adapt to existing rigs |
| P0 | [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Offline GLB optimization and inspection | Pin compatible tooling; test skinning, morphs and materials |
| P1 | [meshoptimizer](https://github.com/zeux/meshoptimizer) | Geometry optimization and mesh compression | Prefer offline processing; validate decoder support |
| P1 | [Basis Universal](https://github.com/BinomialLLC/basis_universal) | KTX2 texture compression | Offline transcoding; choose suitable formats for normals and color |
| P1 | [Troika](https://github.com/protectwise/troika) | Sharp static room and stadium signage | Optional, only if compatible with r169 and better than existing text solution; fonts licensed separately |
| P2 | [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Optional ambient occlusion, selective bloom and cinematic polish | Do not stack duplicate composers; prefer native r169 addons if sufficient |


### 4. Interior art direction — mandatory

For every existing room, inventory its purpose, owner, year, city, gameplay anchors and camera angles. Retain layout and collision anchors unless a tested adjustment is necessary.

| Scene family | Required detail pass |
|---|---|
| Family home and bedrooms | Period furniture, curtains, terrazzo, bedding, family objects, books, radio/TV, clothing, credible clutter and evidence of the resident's life |
| Rafi's kiosk | Worn counter, register, shelving, refrigerator, newspapers, generic period packaging, fan, clock and personal details; preserve existing music and mission interactions |
| School | Desks, blackboard, chalk, bags, exercise books, wall displays and period lighting |
| Club office and press rooms | Files, phones, typewriters or period computers, trophies, microphones, newspapers and club-specific details |
| Locker rooms | Lockers, benches, boots, towels, kit bags, hooks and tactical boards |
| FanLife and club shops | Shelving, racks, folded shirts, hangers, counter, display lighting and product anchors; preserve catalog interactions |
| Pubs, stadium corridors, service spaces and other existing rooms | Appropriate furniture, signage, pipes, fixtures, surfaces, safety lighting and localized details |
| Ussishkin and football stands | Preserve historically approved geometry, entrances, seating and sightlines; improve materials, banners, wear and fixtures without overriding dedicated stadium work |

Apply the same quality bar to any room not listed. Avoid generic asset-pack appearance. Use coherent proportions, physically plausible placement, small asymmetries and curated wear; never obstruct doors, mission markers or camera paths. Reuse shared meshes with localized material and decal variants. Club-identified items must respect existing rival-color rules and period restrictions; ordinary neutral props should follow the established relaxed policy.


### 5. Characters — mandatory

Preserve character IDs, silhouettes, recognizable facial features, rigs, animation bindings, dialogue associations and age progression. Upgrade all existing cast members, not only protagonists.

- **Batya:** retain continuity wherever required by the existing story across eras.
- **Ofir:** create/retain adolescent and adult appearances that visibly resemble the child version; maintain consistent facial landmarks and identity.
- **Kobi:** jeans and open shirt in the 1980s; blue-red tracksuit in the 1990s, as explicitly directed. Respect this character-specific wardrobe instruction.
- Improve hairlines, strand/card silhouettes, volume, brows, eyelashes, eyes, facial hair and age-specific details. Avoid helmet-like hair, excessive gloss, identical faces and clipping.
- Improve garments with believable cuts, folds, seams, collars, cuffs and fabric response. Use historically appropriate shoes and accessories such as rings, necklaces, watches and glasses where they suit the individual. Avoid unauthorized real-world brands.
- Fit clothes and hair to existing rigs; test poses, walking and seated views. Keep skinning and morph targets intact. Use efficient hair cards or meshes for mobile; avoid expensive strand simulation.
- Produce consistent portraits and in-world close-ups for every cast ID and age variant. Compare before/after in matching lighting and poses.


### 6. Rendering quality pass

- **PBR:** standardize physically plausible roughness, metalness, normal maps and color-space handling. Use sRGB for color textures and linear/non-color data for normals and roughness. Avoid plastic-looking skin and uniformly shiny surfaces.
- **Lighting:** combine local practical lights, baked lighting/AO where suitable, and controlled environment lighting. Use PMREM for compatible HDR environments. Balance interiors against exterior exposure; preserve readability of faces and gameplay controls.
- **Shadows and contact:** provide convincing grounding under furniture and feet. Limit shadow-casting lights and tune bias to avoid acne and detached shadows.
- **Decals:** use native DecalGeometry or existing atlas pipeline for grime, stickers, scratches, localized graffiti and period signage. Avoid z-fighting, excessive overdraw and duplicated materials.
- **Reflections:** use environment maps by default; reserve planar Reflector for selected mirrors or hero surfaces and disable/reduce it on lower tiers.
- **Post-processing:** subtle AO, bloom only for bright practical sources, and coherent tone mapping. Avoid excessive bloom, blur or film grain. Keep gameplay text sharp. Cinematic depth of field is optional only for non-interactive shots.
- **Signage:** readable, historically correct typography and local language where authentic; retain English-first game UI. Use locally hosted, license-approved fonts. Prefer existing canvas/atlas text where sufficient; evaluate Troika only for clear benefit.


### 7. Asset pipeline and performance

Register each asset with stable ID, source URL, author, license evidence, original filename, version/hash, modifications, era, city, scene usage and quality tiers. Keep editable originals separate from optimized runtime derivatives. Run the existing `assets:provenance` command if present.

Use GLB/glTF, shared material atlases, mipmaps, KTX2 compression where supported, instancing for repeated static objects, appropriate LOD and scene-local lazy loading. Do not load the entire asset library when entering a room. Dispose unused GPU resources without disposing shared assets still in use. Preserve animated mesh compatibility and test compressed assets on actual target browsers.

Proposed acceptance targets (calibrate to measured baseline, not guarantees): stable 30 FPS on representative mobile hardware and 60 FPS on suitable desktop hardware; no material regression in loading, memory or frame-time stability. Measure median and p95 frame time, draw calls, triangles, texture memory estimate, transferred bytes and room transition latency. Test mobile Safari and Android Chrome where available. If a target is unattainable, report the measurement and use quality-tier fallbacks rather than silently degrading gameplay.



## 8.2 Cast and room coverage, provenance and acceptance

_Source: `FanLife_LIFE_PR812_Continuation_and_Merge.md`._

### 4. Workstream A — finish and expand the existing character upgrade

- Preserve the original cast, approved visual references, facial identity, age progression, skeletons, dialogue and mission roles. Do not replace the cast with generic models.
- Keep Batya in all approved appearances. Ensure Ofir's adolescent and adult versions visibly resemble his childhood version. Kobi wears jeans and an open shirt in the 1980s and a blue-red tracksuit in the 1990s. Preserve Rafi's established visual identity. Review Pogi, Rachel, Efi, Amit, Keren and every other named or existing supporting character.
- Improve hairlines, scalp fit, layered hair silhouettes, natural colour variation, facial hair, eyes, eyelids, brows, skin and facial proportions. Use optimized hair cards or mesh clumps where appropriate; avoid dense runtime groom geometry.
- Expand modular, period-accurate wardrobe: denim, shirts, tracksuits, jackets, knitwear, dresses, footwear and role-specific garments. Add believable seams, folds, material roughness and distinct personal accessories such as watches, rings, chains, glasses and belts where appropriate to the character.
- Fit clothes to the current rigs; test sitting, walking, running, reaching and dialogue animations. Avoid clipping, floating accessories, plastic-like skin and identical faces.
- Respect club colour policies and explicitly approved character-specific exceptions. Retain the game's English-first experience.
- Capture consistent front, side, rear, face close-up and full-body comparisons for every named character and meaningful era variant. Test them in actual gameplay lighting as well as controlled portrait lighting.


### 5. Workstream B — enrich all existing interiors

Start with a vertical slice: family home, childhood bedroom, Rafi's kiosk, changing room and FanLife shop. Capture comparisons and validate performance, then extend the same standards to every existing interior, including school, offices, pub, fan spaces, press rooms, stadium corridors, service areas and Ussishkin where present. Do not create unrelated new rooms simply to increase scope.

- Preserve existing room dimensions, camera, collision, interactive objects, mission triggers, navigation, dialogue and saved progress.
- Replace or refine visibly weak props; add coherent furniture, appliances, period electronics, textiles, personal items, signage and small environmental storytelling details. Use authentic local and decade-specific variants rather than one generic interior for every club.
- Upgrade surfaces with believable PBR materials, wear, textiles, wood, terrazzo, plaster and metal. Establish coherent lighting, contact shadows and controlled reflections. Avoid visual clutter that obstructs interaction or movement.
- Retain the approved Ussishkin reconstruction and any existing historically validated geometry; enrichment is not permission to redesign it.
- Preserve the established game style and the distinct identities of all currently active clubs. Existing gameplay-critical assets must remain functional.
- Add or refine small animations and interactions only where compatible with current scripts and gameplay. Do not introduce unrelated quests or alter story chronology.


### 6. Workstream C — safe asset acquisition and integration

The strict art-asset policy in the ZIP remains mandatory: only genuinely free, explicitly CC0 assets with clear item-level and component-level provenance. Use self-authored replacements where no suitable CC0 asset exists. Do not assume that a free download, open-source tool, catalog entry or asset-pack index grants blanket permission.

- Verify author, item URL, license/version, included materials and textures, archive terms and any trademark or likeness concerns. Preserve evidence and hashes. Exclude unknown, editorial, NC, ND, CC-BY, CC-BY-SA and restrictive custom licenses under this pack's policy. Do not download paid extras or redistribute unverified source files.
- Use suitable Poly Haven, ambientCG, MakeHuman CC0 components and other candidates from the catalog only after passing the license gate. Software licenses are separate from art licenses.
- Use the existing asset registry and renderer. Preserve stable IDs; share meshes/materials across clubs and rooms. Use GLB/glTF when compatible with the existing pipeline. Normalize scale, pivots, UVs and rigging; validate exports.
- Keep source archives and authoring intermediates out of runtime bundles. Commit required optimized runtime assets and provenance using existing repository conventions; do not break build or hosting limits. Use lazy loading, LOD, instancing, compression and disposal only where supported and beneficial.
- Prefer refinishing existing assets and integrating high-quality donor components over replacing working systems. No engine rewrite or unnecessary dependencies.


### 8. Mandatory acceptance and merge gates

| Gate | Required evidence |
|---|---|
| Branch integrity | PR #812 targets `main`, incorporates required current base changes, no unresolved conflicts or unintended overwrites. |
| Cast coverage | Inventory of every existing named character and era variant; approved continuity retained; no missing characters. |
| Interior coverage | Existing room inventory, implementation status and matched before/after screenshots; all applicable rooms covered. |
| Visual quality | In-engine desktop and mobile captures, close-up faces and hair, natural materials, historically coherent props and wardrobe. |
| Gameplay | Entry/exit, collisions, navigation, mission triggers, dialogue, radio, store, inventory, saves and reloads remain functional. |
| Club coverage | Regression smoke tests across all eight active clubs. |
| Performance | Actual baseline vs final FPS/frame time, memory where measurable, loading time, asset bytes and draw calls; device/browser and quality settings documented. |
| Rights | Populated asset register and item-level CC0 evidence; no unverified third-party assets shipped. |
| Code quality | Existing lint, type checks, tests, production build and relevant asset validation pass; required reviews/checks satisfied. |

The ZIP's proposed performance budgets and FPS targets are starting points, not established engine measurements. Tune them using real evidence. If a meaningful regression, missing asset right, broken mission or incomplete critical coverage remains, fix it before merging or escalate to the owner with a specific exception request. Do not claim tests were performed if they were not.


### 9. Final merge and delivery report

The owner has authorized the final merge after successful validation. Do not leave a fully validated PR waiting for redundant approval. Do not merge a partially completed or failing PR merely to close the task.

After merging, verify GitHub reports `merged: true`, the target is `main`, and the merge commit is present on the main branch. Return:

- PR #812 link, actual merge commit SHA and merge timestamp.
- Summary of original PR changes preserved and new changes added.
- Completed room and character inventories, including explicit exceptions if approved.
- Before/after screenshots and actual QA/check results.
- Imported asset count, provenance register and performance comparison.
- Deployment status only if independently confirmed by the project's actual deployment system; GitHub merge is not proof of a live release. Do not trigger an unrelated deployment or change hosting configuration under this directive.
- Any remaining blockers, failures or limitations stated clearly.

**Definition of done:** The existing PR #812 contains the repaired original character work and the full applicable companion ZIP upgrade, passes the quality and licensing gates, and is verified as merged into `main`. The game remains intact, with demonstrably richer interiors and more convincing, distinctive characters.


## 9. GitHub import register — candidate tools by subsystem

_Source: `LIFE_GitHub_Import_Master.md`._

### 1. Performance and rendering — P0

| Source | What to reuse | Integration decision |
|---|---|---|
| [Three.js r169](https://github.com/mrdoob/three.js/tree/r169) | Native renderer, LOD, frustum culling, instancing | Prefer existing engine APIs |
| [Three.js r169 examples](https://github.com/mrdoob/three.js/tree/r169/examples) | Instancing, loaders, profiling examples | Reference exact engine version |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Accelerated static mesh raycasts and collision queries | Benchmark compatible pinned release; not a universal FPS fix |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Simplification, mesh compression, gltfpack | Offline first; reuse existing decoder |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Deduplication, pruning, texture processing, meshopt | Offline asset pipeline |
| [Earcut](https://github.com/mapbox/earcut) | Polygon triangulation | Use only if existing Three.js triangulation is insufficient |
| [Tween.js](https://github.com/tweenjs/tween.js) | Smooth interpolation | Reuse existing interpolator if sufficient |

**Action:** profile first, then improve spatial batching, static geometry chunking, near/far LOD, shadow radius, NPC animation budgets, texture memory, shader warmup and adaptive resolution. Avoid increasing draw calls blindly. Retain near-field visual fidelity. Compare identical scripted camera routes before and after.


### 2. Human locomotion, body language and contact — P0/P1

| Source | Potential use | Import strategy |
|---|---|---|
| [Three Procedural Locomotion](https://github.com/PabloMesquida/three-procedural-locomotion) | Procedural gait, foot placement, pelvis and balance | Candidate; verify source and license before copying algorithms |
| [Mesh2Motion](https://github.com/Mesh2Motion) | Animation tooling and retargeting | Organization link; locate specific repository and verify each clip separately |
| [Motion Engine](https://github.com/nirholas/motion) | Potential procedural movement | Research candidate; verify actual capabilities |
| [Motion Matching Playground](https://github.com/OrpanAp/Motion-Matching-Playground) | Motion selection and blending | Research only until runtime and license fit are proven |
| [AnimStudio](https://github.com/Sheggyb/AnimStudio) | Animation editing and conversion | Offline candidate; verify formats |
| [CCDIKSolver r169](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/animation/CCDIKSolver.js) | Hand and foot IK | Native starting point; adapt constraints to current rig |
| [SkeletonUtils r169](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/utils/SkeletonUtils.js) | Skeleton cloning and retargeting | Verify rest pose, axes, proportions and root motion |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) | Human body, hand and facial capture | Offline capture; verify model terms separately from code |
| [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) | Walk, run, sitting, gestures and interaction clips | PR #819 reported importing CC0 Standard v3.0; reuse existing clips if present |

**Action:** establish stable walk/run/stop/turn blending, match stride to velocity, eliminate foot sliding, then add ground-aware foot IK and hand sockets for doors, cups, newspapers, scarves and handshakes. Animate fingers, gaze, breathing and weight shifts. Use age- and personality-specific gait without changing character identity. Reduce update frequency for distant NPCs; never degrade the player or active dialogue partner.


### 3. Face, eyes, emotion and speech — P1

| Source | Potential use | Import strategy |
|---|---|---|
| [TalkingHead](https://github.com/met4citizen/TalkingHead) | Morph targets, expressions, gaze, gestures and speech | Extract compatible techniques rather than importing a second character runtime |
| [MakeHuman MPFB2](https://github.com/makehumancommunity/mpfb2) | Face shaping and expression targets | Offline authoring candidate; check GPL/tool and exported asset terms separately |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Audio-to-viseme cues | Offline generation; map cues to existing viseme channels |
| [Aniface](https://github.com/alysachan830/aniface) | Facial motion capture candidate | Verify repository, license and blendshape mapping |
| [LipSync Three.js](https://github.com/s-soltys/LipSync) | Facial animation candidate | Verify source and compatibility |
| [Motion Score](https://github.com/nirholas/three-ws-motion) | Gesture candidate | Verify actual capability and dependency footprint |

**Action:** inspect existing expression units and visemes first. Add only missing channels; use morph targets where meshes support them. Blend conversation-specific gaze, blinks, emotion, head movement and gestures with existing animation. Avoid synchronized repetitive idles. Test extreme expressions and child/adult continuity.


### 4. Characters, wardrobe and room assets — P1

| Source | Potential use | Import strategy |
|---|---|---|
| [MakeHuman CC0 Asset Repository](https://github.com/Makehuman-2/MH2_Asset_Repository_CCO) | Clothes, hair, accessories | Verify individual asset provenance and license, fit existing body and rig |
| [HumanForge](https://github.com/abdulrehman043/humanforge) | Character authoring pipeline candidate | Verify actual implementation and license |
| [CharacterCreator](https://github.com/kblood/CharacterCreator) | Character conversion candidate | Offline only if compatible |
| [Kenney GLB Library mirror](https://github.com/shorepine/kenney) | Ready-to-import props | Trace every asset to official CC0 source; prefer original |
| [Poly Haven furniture](https://polyhaven.com/models/furniture) | Photorealistic furniture | PR #817 reported importing 43 props; avoid duplicate work |
| [Quaternius interior](https://quaternius.com/packs/ultimatehomeinterior.html) | Lightweight background furniture | Check individual license and visual fit |
| [Kenney official](https://kenney.nl/assets) | Lightweight environment assets | Use original asset pages and license files |
| [ambientCG](https://ambientcg.com/) | PBR materials, wear and grime | Verify per-item license, bake/resize offline |

Prioritize missing era-correct household objects, kiosk props, school furniture, café furniture, club office, changing rooms, Ussishkin corridors and shop fittings. Preserve silhouettes and usable footprints. Use realistic assets at close range and lighter assets in background. Preserve club identity, local atmosphere and historical chronology.


### 5. Geographic fidelity and historical reconstruction — P1/P2

| Source | Potential use | Integration strategy |
|---|---|---|
| [IsometricWorld](https://github.com/krasun/isometricworld) | City rendering techniques candidate | Verify claims, source data and license; not an authenticated historical city model |
| [Athens GIS repository](https://github.com/kmarkosgis/athens-gis-repository) | Athens geographic data candidate | Verify dataset coverage and redistribution rights |
| [Histo3D](https://github.com/CamilleMorlighem/histo3d) | Reconstruction from historical maps | Offline research; not a ready-made Tel Aviv or Athens model |
| [OSM2World](https://github.com/tordanik/OSM2World) | OSM to 3D geometry | Offline candidate; verify export and output obligations |
| [OSMnx](https://github.com/gboeing/osmnx) | Street networks and footprints | Offline geographic processing |
| [Overture Maps Python](https://github.com/OvertureMaps/overturemaps-py) | Supplementary footprint/transport records | Offline; record upstream licenses per dataset |
| [ohsome-py](https://github.com/GIScience/ohsome-py) | Historical OSM snapshots | Mapping edit history is not construction history |
| [Proj4js](https://github.com/proj4js/proj4js) | Coordinate conversion | Reuse current coordinate system; do not shift mission anchors |

The city districts already exist. Do not rebuild them. Use sources only for specific gaps, measured improvements and historical corrections. Preserve existing walkable routes and all gameplay systems. Never import proprietary Google Maps/Street View assets. Modern city geometry is not proof of historical accuracy.


### 6. Cinematic transitions, lighting and grading — P1

| Source | Potential use |
|---|---|
| [Three.js scene transition r169](https://github.com/mrdoob/three.js/blob/r169/examples/webgl_postprocessing_transition.html) | Reference for scene dissolves; verify file exists at tag |
| [Three.js shaders r169](https://github.com/mrdoob/three.js/tree/r169/examples/jsm/shaders) | Lightweight effect techniques |
| [Three.js postprocessing r169](https://github.com/mrdoob/three.js/tree/r169/examples/jsm/postprocessing) | Existing composer-compatible passes |
| [LUTPass r169](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/postprocessing/LUTPass.js) | Era-specific grading |
| [Tween.js](https://github.com/tweenjs/tween.js) | Camera and transition interpolation |

Use the existing composer and cinematic director. Avoid expensive additional passes on phones. Improve entering/exiting rooms, era transitions, emotional close-ups and stadium approaches. Keep input responsive and preserve reduced-motion support.


### 7. Additional original asset sources (not GitHub)

| Source | Use |
|---|---|
| [Poly Haven](https://polyhaven.com/) | Furniture, materials, HDRIs |
| [ambientCG](https://ambientcg.com/) | Surfaces, wear, asphalt, plaster, concrete |
| [Quaternius](https://quaternius.com/) | Lightweight models and animation clips |
| [Kenney](https://kenney.nl/assets) | Props and audio |
| [Freesound](https://freesound.org/) | CC0-filtered footsteps, doors, room tone and ambience |
| [OpenGameArt](https://opengameart.org/) | CC0-filtered supplementary assets |

Specific previously identified candidates: [painted wooden table](https://polyhaven.com/a/painted_wooden_table), [painted wooden chair](https://polyhaven.com/a/painted_wooden_chair_02), [painted wooden cabinet](https://polyhaven.com/a/painted_wooden_cabinet), [second cabinet](https://polyhaven.com/a/painted_wooden_cabinet_02), [wooden table](https://polyhaven.com/a/WoodenTable_02), [storeroom HDRI](https://polyhaven.com/a/storeroom), [hotel room HDRI](https://polyhaven.com/a/hotel_room), [rust material](https://ambientcg.com/view?id=Rust001), [Kenney RPG audio](https://kenney.nl/assets/rpg-audio), [fridge sound candidate](https://freesound.org/people/richwise/sounds/881436/), [door creak candidate](https://freesound.org/people/qubodup/sounds/188801/), [café ambience candidate](https://freesound.org/people/Nautzera/sounds/478115/). Verify availability, exact contents, original item licenses and existing imports before use.


### 8. Execution order and PR continuity

Historical status from the previous audit (refresh before acting): #816 real cities, #818 street details, #817 room furniture, #812 cast continuity, #808 smooth walk, #811 and #804 venue upgrades, #801 and #796 mini-games were merged at that audit. #815 story restoration and #819 cast/motion were open with CI running; #820 spatial-batch optimization was created and not verified or merged. #815 must precede #819 according to the latter's PR description. Check current heads, CI, changed files, conflicts and production deployment; do not assume these statuses are current.

1. Baseline both cities on desktop and mobile; profile CPU/GPU, draw calls, triangles, memory, p95 frame time, shader stalls, loading and input latency.
2. Reconcile current main and open PRs; finish performance work on actual code. Benchmark #820 rather than assuming that 96 m spatial batches improve performance. Verify static bounds and absence of culling artifacts.
3. Integrate restored story and cast changes in dependency order, preserving shared stage/room/story systems for city=1 and legacy routes. Never merge unrelated or failing PRs merely to reach latest.
4. Improve locomotion, camera and touch/keyboard controls. Test on desktop and phone layouts, then fill missing IK, facial and interaction features as budgets permit.
5. Polish interiors, era authenticity, lighting, sound and small street details only after the performance baseline is acceptable.
6. Run repository lint, typecheck, tests, asset provenance checks and production build. Exercise save/resume, age changes, missions, room entrances, dialogue choices, mini-games, stadium routes and both cities.
7. Verify deployment of the exact approved commit and repeat smoke tests on production. Preserve private access. Report actual results and outstanding blockers; never claim an untested build is perfect.


### 9. Candidate approval ledger

For each candidate record: upstream URL; pinned commit/release; exact license evidence URL; original asset page; code/data/art license separately; format; source and optimized bytes; triangles; textures; target scene; rig mapping; current repository equivalent; mobile/desktop benchmark; QA result; decision (reuse existing / import / adapt / reject); reason. Reject candidates with unverifiable source or license. Avoid runtime dependency additions unless they demonstrably save work and improve measured results.

**Acceptance targets, not measured results:** smooth 60 FPS on suitable desktop and stable 30 FPS or better on supported phones; no perceptible traversal stalls; no lost gameplay or story content; near-field visuals retained; no errors or save regressions. Record hardware and actual frame-time distributions. Physical-device checks remain necessary.

**Status of this document:** Consolidated from earlier research and repository audit; no fresh upstream validation, asset import, code change, merge, or deployment was performed to create this MD. Some candidate names, URLs and capabilities may be inaccurate or outdated; verify before integration. No candidate is automatically approved for shipping.


## 10. Parallel work ownership and city/room coordinate contract

Historical paths and ownership: revalidate before editing; do not treat old branch assignments as current.

- `CLAUDE.md` at the repo root, the skills `life-hood-round` and `fanlife-spec-to-merged-pr`, and `docs/rules/INDEX.md` (the LIFE rules).
- Project docs: `claude/life-city-district-status-2026-12-17.md` (what the city session is doing), `claude/life-gold-*` (the GOLD bible), and the newest `claude/life-*-status-*`.
- Open PRs before you start: `gh api "repos/maordubel/fanlife/pulls?state=open"`. #812 (cast, portraits, wardrobe) and #811 (stands and street detail) are already open from other sessions. Do not duplicate them; build on them.

### Your scope
- **The interiors:** the family flat, the kitchen, the child's bedroom, the living room, the school, the stores, the café and the other venues. Furniture, objects, light and wall colours true to the decade (70s, 80s, 90s) and the city.
- **The characters' clothing by era and city:** `lib/life/hood/looks.ts`, the kit (`rush-render/human/kit.ts`), the cast (`castBook`).
- **Room detail** that carries memory (the radio, the scarf, the album, the TV).

### File ownership: do not touch the other side's files
**The city session owns:**
- `lib/life/hood/district/**`
- `lib/life/rush-render/look/district.ts`
- `scripts/life/city/**`, `content/life/city/**` and `public/life/city/**`
- the `paths`, `Capsule` and `Lane` parts of `lib/life/rush/level.ts`
- the city branches in `stage.ts` (`level.hood?.city`)
- `tests/life-city-district.test.ts`

**You own:**
- `lib/life/hood/places/*` (home, school, shop, venue, court, hall, stand), with the condition below
- `lib/life/rush-render/look/{home,room,school,shop,venue,court}.ts`
- `lib/life/hood/looks.ts` and `rush-render/human/*`
- the furniture and the objects

**Shared (`stage.ts`, `HoodHost.tsx`):** keep changes small and surgical, rebase before every push, and never move the other side's blocks.

### The contract with the city (important)
The city carries each room's plan, whole, to its real address (`lib/life/hood/district/level.ts → shifted`). It moves every number whose key is one of `x, x0, x1, wallX` (east–west) or `z, z0, z1, frontZ, wallZ, railZ, facadeZ, gateZ` (north–south).
- A new coordinate field in a plan must use one of these names. If you need a different name, leave a line in the project doc so the city session can add it.
- Keep each plan's `lot`, `door`, `floor` and `rooms`, and its door on the plan's own side. The city places the door on the real pavement.
- Rooms stay rectangles (Rect). A later round will turn them to face their real street, so do not hard-code an orientation outside the plan.

### Sources (the owner approved: free, no paid APIs)
- **THE WORKER references in `public/life/art`:** `panoRoomLiving`, `panoRoomKitchen`, `panoRoomBed`, `panoRoomGrocery`, `panoClassroom`, `panoKitchen90`, `panoBedroomMorning90` and the rest. Use them to make the 3D as close as possible.
- **CC0:** Poly Haven (models and textures) and ambientCG (materials: wood, tiles, fabric, Formica). Small, compressed textures only (512 px WebP). For every new file in `public/life`, add a row to `content/manual/asset-provenance.json`; CI checks this (`scripts/life/asset-provenance.mjs`).
- **Era references (reference only, never copied into the game):** National Library of Israel photos, Wikimedia Commons, the Tel Aviv and Athens municipal archives.

### Rules that bite
- No yellow on Hapoel Tel Aviv's surfaces.
- No user-facing strings in components (words go in `words.ts`).
- Design tokens and logical CSS properties only.
- No colour a club bans (`bannedColour`).
- THE WORKER's canonical people appear only for Hapoel.
- Facts carry a source.
- LIFE stays closed to the public.
- Free tiers only.
- Anything irreversible waits for the owner's yes.
- The owner does not use a terminal: everything goes through a PR that you merge on green CI.
- Reports go to the owner in Hebrew, short and businesslike.

### Staying in sync
- Branches `claude/life-rooms-*` and `claude/life-wardrobe-*`. Small PRs, merged on green CI.
- At the end of every round, write `claude/life-rooms-status-<date>.md` to the Project: what changed, which files, and anything that touches the contract.
- Before every round, read the city session's latest status doc.
- Screenshots for the owner come from CI (see `.github/workflows/life-city-shots.yml` as an example). This machine is too weak for a local dev server of LIFE.


## 11. Research synthesis and additional engineering checks (recommendations, not measured findings)

| Topic | Prefer | Why / evidence required |
|---|---|---|
| Rendering | [Three.js r169 source](https://github.com/mrdoob/three.js/tree/r169), [renderer info](https://threejs.org/docs/#api/en/renderers/WebGLRenderer.info) | Measure calls, triangles and resource counts; compare fixed camera routes. Current docs may differ from r169. |
| Web responsiveness | [Long Tasks API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming), [INP](https://web.dev/articles/inp) | Diagnose main-thread stalls; INP complements, does not replace frame and input-to-render measurement. |
| Touch and layout | [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), [CSS env](https://developer.mozilla.org/en-US/docs/Web/CSS/env), [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Handle pointer cancellation, safe areas, keyboard focus, contrast and accessible controls. Test real phones. |
| Automated UI QA | [Playwright](https://github.com/microsoft/playwright) | Reuse existing runner; screenshot assertions and viewport matrix, not a substitute for real GPU testing. |
| Mini-games | [Phaser 3.90 source](https://github.com/phaserjs/phaser/tree/v3.90.0) | Reuse existing scene lifecycle, scale/input APIs; ensure pause/resume and teardown do not leak input. |
| Asset validation | [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) | Offline validation before import; still test materials, rig and decoder in LIFE. |
| Admin security | [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | Deny by default, check every privileged request server-side; negative tests and QA-save isolation. |

These additional links are recommended reference entry points from engineering knowledge, not newly retrieved research. Verify availability and version applicability before adoption.

### Integration evidence ledger (one row per task)
`topic | existing implementation | gap | source + pinned version | license evidence | affected IDs/files | before/after metric | desktop/mobile evidence | narrative parity | status | blocker | PR/SHA`

### Release decision
Do not mark complete on screenshots alone. Require playable routes in both cities, no inaccessible anchors, no overlay/input conflicts, no lost story decisions, verified asset provenance, isolated QA cheats, actual build SHA and measured performance. Expand to additional clubs only after the shared contract works. Never silently trade historical identity or character depth for frame rate; reduce invisible work first.

## 12. Source traceability and exclusions

- `LIFE_Free_Sources_Research_Brief.md` — Integrated into topical chapters above.
- `FanLife_LIFE_PR812_Current_Round_Addendum.md` — Visual requirements retained; obsolete branch/merge instructions excluded. Companion ZIP not supplied, so its contents cannot be verified.
- `3d_city_walkthrough_developer_guide.md` — Superseded streaming/Unity/Unreal paths excluded; useful offline BlenderGIS candidate https://github.com/domlysz/BlenderGIS (license review before use); geographic coordinates are illustrative, existing mission origin controls.
- `FanLife_LIFE_PR812_Continuation_and_Merge.md` — Visual requirements retained; obsolete branch/merge instructions excluded. Companion ZIP not supplied, so its contents cannot be verified.
- `LIFE_Human_Motion_Claude.md` — Integrated into topical chapters above.
- `FanLife_Real_City_GitHub_Integration.md` — Integrated into topical chapters above.
- `life-parallel-brief-rooms-people-2026-12-17.md` — Integrated into topical chapters above.
- `LIFE_GitHub_Import_Master.md` — Integrated into topical chapters above.
- `LIFE_CHEATS_AND_DIRECTOR_MODE(1).md` — Integrated into topical chapters above.
- `LIFE_GAME_DIRECTION_UX_MASTER(1).md` — Integrated into topical chapters above.
- `ux(1).md` — Five original pillars and five game references incorporated by the newer direction master; original JSON schema is illustrative, not a second story engine.
- `FanLife_LIFE_Verified_Developer_Sources.md` — Integrated into topical chapters above.
- `open_source_3d_city_pipeline_guide.md` — Integrated into topical chapters above.
- `LIFE_City_Production_Completion.md` — Integrated into topical chapters above.
- `FanLife_GOLD_EXTRA_Game_Design_Research.md` — Integrated into topical chapters above.