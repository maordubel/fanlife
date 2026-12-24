# LIFE • Directing supporter activities
Owner brief, 22 December 2026. Applies to screenplay revisions, missions, free play and both pilot clubs.

## The writer's check before changing a beat

1. Read the mission ID, selected way, playable act, age, prior keepsakes, club and story year. Find the corresponding entry in `lib/life/hood/story/crew-offers.ts` (who asks for what, where and at what age) and the existing `crewGame.ts` mapping. A renamed way needs an updated mapping and route test. Keep generated master scripts downstream of the playable source.
2. Write what the player sees first, what they do, who responds, and where the result will return. Give the point of view to the person carrying the object. Keep each action readable in silence. Open on the object or crowd in motion. The camera lands on the same playable frame. Let the player take control immediately. Use one transition, still framing for reduced motion and a short line before input.
3. Keep the original route, the option to leave and its consequences. No forced stop on a walk. Keep a refused ride refused. Only adult riders lead a convoy. A failed side round can be retried or left. No side challenge alters a fixture result, attendance, score, canonical promise, ending or actual account balance.
4. Keep the main act authoritative. Pass results through Crew.settle once, alongside the act flags. Never award a bond per tap. Leave adoption at the square and respect the existing age and household limits. A volunteer shift conveys care, with no transfer of ownership.
5. Story-year and club selection precede trivia. Use the existing sourced archive and the last complete year. If it has no suitable question, omit the round. The supporters’ knockout is between fictional groups of the same club. No new historical result.
6. Rehearse on a narrow phone and landscape. Check 48px controls, time windows at all three levels, touch cancellation, backgrounding, pause, replay, sound off, cleanup and duplicate rewards. Check both club colours and compare to the owner's references. Record real-device measurements separately. Require the LIFE playtest and independent role reviews before release.

## Continuity by object

| Setup | Action | Payoff to preserve |
| --- | --- | --- |
| Missing Square | Trade doubles or play the existing flick | Keep the last copy. The trade hand is local to the round. |
| Kiosk, volunteer collection | Pack supplies or look after Max | Another chance on an endurance challenge. |
| Print room, confetti | Cut bundles, fill and tie bags | Paper returns when the stand lifts its cards. |
| Wall, banner, rail | Trace, roll, fasten | Keep the 40 × 20 print and 4 × 4 puzzle projection together. |
| Crowd gathering and travel | March, adult convoy, carry scarves or catch a ride | Return control to the chosen way. No invented checkpoint success. |
| Fundraiser | Serve supporters and fold the table | Coins belong to the stall. |
| Neighbourhood pitch and street | Draw the shot, and dive at his (`life-mini-games-hand.md`) | The same friend in goal, and he remembers your corner. |
| Inside the ground | Answer the drum, return a ball, settle a row-four question | Show the response. Leave the recorded match untouched. |

## Craft references

The Worker’s dossier, wall and floodlight language informs the compact fact card, stencil and timing strip. The Patapon creator interview on PlayStation Blog (1 August 2017) describes divided attention and difficult rhythm cues. Keep a single visible target during a response. Use Three.js instancing for the repeated terrace, offline Blender geometry for the scooter and rescue dog, and the LIFE actor rig for foreground actions. The selected fixtures are elective GOLD EXTRA scenes.

## Direct play and camera continuity

- Open on a concrete need. At the shelter, Max waits by two bowls. The player brings him water and food and strokes his forehead twice. Never put this care under a countdown or treat it as adoption. Keep Max's pace legible through his ears, gaze and tail. A volunteer visit can help the next endurance round.
- In the print room, give the player a sheet, a bag and a row to supply. Slice across the dotted line, sweep loose paper into the bag and seal it. The five rows are distribution targets, never a claim about historical attendance. Keep the saved paper reveal in the stand.
- In the stand, give the supporter the drum. Centre and rim have distinct sounds. A rising hand calls the crowd. The pulse follows a contracting ring. Keep the referee, match events and score independent of performance.
- Preserve direct manipulation and a keyboard path (1, 2, 3 with focus). Keep a still camera for reduced motion. Check the first touch, an interrupted gesture, the outcome, replay and the next story beat on both pilot clubs when revising a scene.

### Lead the Stand • pilot clubs

The two-zone drum overrides the general rising-hand exercise. The stand goes quiet and the player answers three four-beat calls. Show the drum skin, the rim and the stand in one frame. Use Space for the centre and Enter for the rim. Keep each response tied to the same four notes the crowd just played. A missed phrase never changes the match. Do not assign this fictional dusk ground to a named historical fixture as documentary evidence. The shared fictional ground in public/life/terrace/stand.webp uses a Tel Aviv base. Transfer its shirt dye once on load with matchdayTheme. Use LIFE’s primary, a contrasting foreground token and independent venue label. Do not use Tel Aviv colours in Athens. A win opens optional four-beat Freestyle. Keep rests and separate records by club and level. The foreground drum, sticks, cloth and paper run in Three.js. This scene does not simulate the match or the people in the backdrop.

### The March · one route
Since 23.12.2026 the walk up is played in the world (`acts3d/march.ts`), asked for by the story (`story/ultras.ts`). The 2D route below is no longer offered anywhere; its files stay until the closing pass decides.

The optional march uses the active club colour and contrast token, with optional lettering and gate labels in marchProfiles.json. The two pilot clubs share the same five original, generated WebP plates and sprite sheets in public/life/march. The street is fictional. Never fork the simulation for a club or use its name to vary patrols, scoring or difficulty.

Walk with the stick or arrows, sprint with Shift, signal with F. Two mates and a lit flare at the tunnel finish the round. The third mate grants one rescue. A retry preserves the crew. Return completion once to Crew, which commits crew:day:march when the parent act settles. Opening the scene, getting caught or leaving early must not award completion.
