# LIFE · graphics brief for a parallel chat: maps and rooms (18.12.2026)

Paste this into a new chat. It is a work order for everything visual that the full experience needs in the two finished cities (Hapoel Tel Aviv, Panathinaikos) and their rooms. Another session works on gameplay and direction at the same time: stay inside the files listed in §2 and never in the ones listed in §3.

## 0. Before you touch anything
1. `git fetch origin main` and work from `origin/main` as it is now. Branch `claude/life-gfx-<topic>`, one cohesive PR per batch, squash merge on green CI (the owner has authorised merging).
2. Read these rules: `docs/rules/life-master-bible.md`, `import-first.md`, `life-city-method.md`, `life-city-bench.md`, `life-room-props.md`, `life-people-drawn.md`, `life-human-motion.md`, `life-smooth-walk.md`, `life-playtest.md`, `life-beat-writing.md`, `two-logos.md`, `yellow-hapoel-only.md`. The bible is `docs/life/master-bible/LIFE-MASTER-RESEARCH-PRODUCTION-BIBLE-2026-12-18.md` (§5 city, §8 rooms and assets).
3. Skills: `life-hood-round`, `measure-before-you-fix`, `life-street-weight`, `fanlife-voxel-qa`, `threejs` / `three-best-practices`, `kiln-3d-assets`, `loom-textures`, `responsive-qa`, `dubel-universe`.
4. Look for a ready-made tool, asset or dataset before building anything, and log it in `docs/fanlife/import-register.md` with its licence (CC0 / MIT / ODbL only; ODbL obligations go beyond a credits line).

## 1. The bar
- Every room has walls, a floor, a ceiling, furniture of its era and its own light. A room that renders as an empty box is a bug.
- Every person stands on the floor. Feet are within 5 cm of the floor's y, indoors and out, at every age.
- The street reads at a glance on a 390 px phone: where to go (light, sightline, signage), what can be pressed, where he is.
- Tel Aviv and Athens look like themselves: local signage in the local language and the period's shopfronts, with the club's colours only where the club rules allow (no yellow on Hapoel's surfaces, no lime on a club that bans green: `brandAccent`).
- Frame budget: no regression on `npm run life:city-bench` (p95 frame time and draw calls per district). Pack instances (`im.count`); never hide geometry with a zero matrix.
- Nothing is waited for: the street opens on what is already loaded, and better assets swap in.

## 2. Your files
`lib/life/rush-render/look/**`, `lib/life/rush-render/surfaces.ts`, `props.ts`, `colour.ts`, `era.ts`, `lightKeeper.ts`, `lib/life/rush-render/human/**` (looks, faces, IK), `public/life/props/**`, `public/life/city/tex/**`, `scripts/life/city/textures.py`, `scripts/life/props/**`, `scripts/life/assets/**`, `content/manual/glb-known-issues.json`, `docs/fanlife/import-register.md`, `docs/life/ASSET-PROVENANCE.md`.

## 3. Not your files (gameplay and direction live there)
`components/clubs/life/hood/HoodHost.tsx`, `Hud.tsx`, `Talk.tsx`, `lib/life/hood/story/**`, `lib/life/rush/sim.ts`, `scripts/qa/life-playtest.mjs`. If a fix needs one of them, describe it in your PR and leave the change to the gameplay session. `lib/life/rush-render/stage.ts` is shared: keep edits there small and local.

## 4. Work order (do them in this order; each closes with evidence)
| # | What | Done when |
|---|---|---|
| G1 | **Empty rooms.** Read `window.__hood` stage `stats().failed` (`lib/life/rush-render/stage.ts`, recorded since #830) in all 10 rooms of each city: home, ground, kiosk, school, pitch, cafe, club-store, fanlife-store and the rest of `district.rooms`. Fix every builder that throws. | `failed` is empty in both cities; one screenshot per room at 390 and 1366 |
| G2 | **Floating or jumping people** (Ofir in the bare-walls room). Measure foot y against floor y for every person in every room and on the street. Check the room's y in the city against the body's y. | Max 5 cm, both cities; a script prints the table |
| G3 | **The 12 GLBs without UVs** (`content/manual/glb-known-issues.json`). Re-export or replace them with CC0 pieces (Poly Haven, Kenney, Quaternius). `npm run life:glb-check` stays green. | 0 known issues |
| G4 | **Rooms dressed by era.** CC0 furniture in place of drawn boxes (rule `life-room-props`: proportions within 18%, the room's own cloth). Period objects: radio, TV, posters, scarf hook, the family photo by decade. Interior materials from ambientCG (CC0). | A contact sheet of every room × three decades |
| G5 | **The street.** Shopfronts and signage per city and decade, kiosks, poster pillars, trolley wires. Pavement and road materials (ambientCG), road markings and roofs (study streets-gl, MIT). Decals (`DecalGeometry`) for grime, stickers and graffiti. | Sightline shots along Jerusalem Blvd and the Athens home→stadium route; bench green |
| G6 | **Light that guides.** Entrances and interactables readable at every hour (dawn, day, dusk, night), with the player's silhouette always readable. Use keyframes only (`DUSK_LIGHT`; a new hour is a new key, never a tint, no yellow in any light). | A 4 hours × 2 cities sheet; doors visible in each shot |
| G7 | **Period colour.** `LUTPass` with one .cube per decade (80s, 90s, 00s, now), switched by the scene's year. Free LUTs only, logged. | Before/after per decade |
| G8 | **People.** A contact sheet of all 47 identities (body, face, hair, eyes, trousers, age variants). Close the gaps (who has no face, Barry's grey, Shahar's moustache). Feet on stairs and slopes with `CCDIKSolver` (three, MIT). Lip shapes timed to Kokoro lines with Rhubarb Lip Sync (MIT). | Sheet in the PR; a stairs clip with no sliding |
| G9 | **Transport.** The child's bicycle under the body (today only a shop prop): model, riding pose and pedalling. The scooter only from 2020. | Clip of walk → bike → walk |
| G10 | **Ussishkin hall: last.** Kiosk, toilets, corridor ceiling and the round lights, compared against source photos. Leave this to the end on purpose (owner). | Side-by-side with sources |

## 5. Evidence every PR carries
- Real-engine screenshots at 390 × 844 and 1366 × 768 for each city it touches, at a named hour. No concept art presented as a screenshot.
- `npm run life:city-bench` before and after (p50/p95 frame time, draw calls, triangles). `npm run life:glb-check` green.
- For each new asset: source, author, licence and URL in `docs/life/ASSET-PROVENANCE.md` and the import register.
- What was not verified (a real phone, the look by eye at night) is said, not implied.

## 6. How to look at it
- Stand: `/qa/life-world?club=<id>&start=play&quality=lite&city=1&clock=HH:MM` (log in at `/master/login` first). `window.__hoodGl()` gives frame stats, `window.__hoodProfile()` the heaviest meshes, `window.__hood` the level and the sim.
- Headless Chromium runs software GL at about 5 fps: take screenshots with a long timeout and click with `page.evaluate`. Frame rate is measured only on a real device.
- Workflows on any branch: `LIFE city shots`, `LIFE city bench`, `LIFE playtest`.

## 7. Report to the owner
In Hebrew, short and businesslike, outcome first, with the screenshots. One question at a time where something needs his decision (a look, a licence, a paid tool: free tiers only).
