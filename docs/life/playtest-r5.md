# LIFE · playtest round 5 (8.12.2026)

A bot played new lives from the title with real input: the touch stick (CDP touch events) on a 390×844 phone, the
Talk button, the talk's choices, and every act by its own buttons (the tap way). It never used `__hoodShell.act` or
any other shortcut to play; the stand's probe was read only to log what happened and, in the "no-arrow" case, to
measure. Bot and logs: `/tmp/qa/scripts/r5/bot.mjs`, `/tmp/qa/r5/<run>/events.jsonl`; shots `/tmp/qa/shots/r5-play/`.

The machine renders with SwiftShader at 2–5 frames a second, and an act's clock is capped per frame, so every act took
3–8× longer in real seconds than on a phone. Times below are real seconds on this machine; compare them with each other,
not with a phone.

## Playthrough (Hapoel Tel Aviv, phone, from the title)

Runs `run2`, `run3` (before guidance, a player who knows the notebook) and `g1` (after guidance, a player who never
opens the notebook). Time is seconds from the title.

| t (run3) | Mission | How he learned where to go | Reach giver | Talk opened it | Act | Aftermath / next |
|---|---|---|---|---|---|---|
| 54 | OPEN · open-radio (Dad, the aerial) | Dad calls from the step; arrow | 13 s from waking (after fix 1) | yes | radio-dial (hands) clean, 29 s | MORNING LIGHT card, next offered |
| 178 | OPEN · open-wall (Ofir, the pass) | "3 heard about" → notebook → Look for | 61 s | yes | spray wall (in the street) 11 s; first-touch kick (in the street) scrappy 89 s | THE WALL card |
| 516 | old-photo (side, Dad) | notebook | 180 s (bot stuck, see below) | yes | — | card |
| 523 | first-noise (main, age 6) | Dad offers at once | 5 s | yes | — | watch card (archive night), chapter card age 7 |
| 640 | six-short (main, kiosk) | notebook | 61 s | yes | crates carry | card |
| 697 | f01-drawer | notebook | 40 s | yes | drawer-pull (hands) clean 11 s | card |
| 720 | f02-colour | Dad at once | 5 s | yes | — | card, film |
| 813 | lost-ball (side, Ofir) | notebook | 42 s | yes | search | card |
| 856 | m01-frequency (club local, Dad) | notebook | 14 s | yes | radio-dial clean 12 s | card |
| 879 | the-way-in (main, Dad, age 8) | Dad at once | 5 s | yes | pace walk: **stuck** before fixes 6–7; after them done in 210 s (run `way5`, from the stand's chapter) | film, card |
| way5 346 | monday-colours (main, Ofir, age 9) | notebook | 109 s | yes | — | card |
| way5 429→ | f03-window (Rafi at the kiosk) | notebook | — | **looped** at the counter (fix 8) | — | — |
| f03 24 | monday-colours (main, age 9) | Ofir at once | 10 s | yes | — | card |
| f03 155 | f03-window (Rafi, after fix 8) | notebook | 35 s | yes | coin-count (hands) clean 10 s | card |
| f03 268 | f04-round (Dad) | notebook | 30 s | yes | — | card |
| f03 484 | missing-square/swap (main, age 10) | notebook | 64 s | yes | FIND: the bot circled the hidden stickers for 13 minutes without standing within the 1.15 m search reach (see rough) | — |

`g1` (guidance on, naive player): open-radio 42 s; Ofir found by the edge glow in 62 s (126 m away); open-wall 188 s
(acts 139 s of it); Dad found again in 44 s (from inside the flat: the marks led him out at 25 s lost); old-photo,
first-noise.

## Breaks found and fixed

1. **The first walk of a life ran into a wall.** From his bed the arrow pointed at the front door through his room's
   wall; he stood against it. `wayTo` now knows doorways with a step through them (`out`/`in`), inner rooms first (his
   room, the kitchen's gap, the front door; the classroom, the school, the yard). The way home stalled on the doorstep
   for the same reason. One way-finder for host and test (`lib/life/hood/way.ts`). Test: `life-hood-way` walks from his
   bed and from the ground to every person, thing in the flat and place, for three clubs.
2. **Pinned at the corner.** A stranger stood 0.8 m from Ofir; leaving Ofir, the boy was wedged between the two with
   the arrow pointing through them. Strangers now step back from the people who give missions, and walking into somebody
   who stands still slides round them (`rush/sim.ts`).
3. **The wall in the street was blurred behind its own controls.** The in-world spray now leaves the picture sharp.
4. **The first kick at the pitch was filmed from inside the bus.** An act in the street and its lens keep clear of the
   kiosk and the parked bus (nearest clear stretch of his street, never at a crossing).
5. **The arrow pointed through the kiosk.** It goes round the kiosk's nearer corner.

6. **The walk with Dad stood still on a phone.** The play glass strip sits over the stick's zone; a thumb that landed on
   it never reached the stick. The strip's body now lets touches through; only its buttons take them.
7. **The walk with Dad could never be finished.** The road's hitch is a talk with Ofir at the corner, but on a walk every
   press was the glass's ("take hand"), so the talk never opened and the chapter stood still. A press in reach of a talk
   step of the mission is now the talk (`playGlass.ts → pressIsTalk`), and the step's own person says its line, not Dad
   at his shoulder (`run.ts`). Tests in `life-hood-way`.
8. **Rafi's chapter hid behind "Just talk".** With the shirt kept, the kiosk talk opened on the counter (slip, rail, just
   talk); a player who took the slip went round the counter for ten minutes and never heard the chapter. While Rafi has a
   chapter for him, the talk is the chapter's.

## Guidance (owner, 8.12.2026)

Rule `docs/rules/life-guidance.md`. The person with the next thing wears a soft light (a slimmer, fainter column than a
step's) and a glow sits at the edge of the glass toward them, with name and metres, when they are off it. Lost (no
progress for 25 s) brings the arrow and the marks on the ground. Tips from 40 s: two lines in the world's voice, the
second puts the way on the map. The one with something for him waves him over within 14 m. A tap on the objective says
what now in one line, with "Show me the way" and the notebook. Settings → Tips can be turned off.

Measured (time from a mission's end to reaching the next giver, naive player who never opens the notebook):

| | before guidance | with guidance |
|---|---|---|
| Ofir at the corner, 126 m | never (no arrow, nothing on the glass) | 62 s (edge glow, then the lost marks) |
| Dad on the step, from inside the flat | never | 44 s (lost marks at 25 s) |

With the notebook (a player who knows it): 14–61 s. With tips off the lost marks still come at 25 s; the tips add a
line in the world's voice at 40 s and give the map route at 70 s.

## Still rough

- Acts are slow on this machine (the first kick 89–128 s, scrappy each time); on a phone at 60 fps unverified.
- Banners stack at an accept: "Mission accepted", "That's it. The street is yours", and a call line on top of each other
  (contact sheet frame 3).
- The watch card after first-noise shows a night dated 1 June 1983 while the life is in 1984 (age 6): the dated night is
  older than the boy's season. Not mine to change (the Fitter's night map); flagged.
- The hitch talk at Ofir's corner took several presses: Ofir is ringed by people and the boy reaches the step's 2.2 m
  only after a few shoves.
- The aftermath's "Into the Box" chip once showed an empty value in a screenshot taken as the card opened (the word
  exists: `story.keep.yard-debut`); likely the chip's entry animation, not confirmed.
- FIND (missing-square, "Get the stickers"): "Close. Really close." with no word that he has to press to search, and a
  1.15 m reach to get "Search here". A thumb on a phone will usually get there; the bot at 5 fps did not. Worth a wider
  reach or "Close: look around you" with the Talk button lit.
- A white picture appeared during one pace walk in `run3`; not seen again after the fixes; SwiftShader context loss is the
  likely cause (shader validation errors in the same run).

## Not verified

- Real-phone frame rate, sound, and act difficulty at 60 fps (acts here ran at a clock capped per frame).
- Celtic and Olympiacos lives and the 1366 run: started, but the machine's other agents' dev servers and browsers
  pushed it out of memory (the cgroup OOM-killed the browser or the dev server mid-run); the Celtic desktop run reached
  open-radio only. Their streets were covered headlessly instead (`life-hood-way` walks every target for three clubs).
- The adult path: not reached in a browser in this round.
- f05-after and f06-envelope in the browser: the last run spent its time on missing-square's search and the machine had
  no room for another; both are offered after it and were not played.
