# LIFE · continuity, round 5 (8.12.2026)

The owner: "The story and the experience must be perfectly synchronised. If there is a mission to wear a scarf, you must
not see the scarf before it. Keep the moments of revelation as part of the experience."

Method, as a script supervisor: 24 seeded lives walked through the whole spine with `lib/life/hood/story`; at every
step each surface (what he wears, the room, the bag, the cupboard shelf, the album chip) was compared with what the
chapters had really given (their `kept` events). The stage was read for what a film does when it does not say. The
same walk is now `tests/life-hood-reveal.test.ts`, run against `lib/life/hood/reveal.ts`.

## Who gives what, and when

| Thing | Comes in | Age | Staged by |
|---|---|---|---|
| Pennant over the bed | from birth (it was Dad's) | 6 | (there from the first day, by design) |
| Family photograph | from birth | 6 | (by design) |
| The scarf | `first-noise` aftermath (S1E1, the radio night) | 6 | film `the-scarf` (Dad's hands; not there, then there) + 2 s orbit + stamp |
| The drawer's thing | `f01-drawer` (`drawer-memory`, `drawer-drawing`) | 7 | reveal beat (hands, face) + stamp |
| The shirt | `six-short` aftermath (S1E2) | 7 | film `first-shirt` + 2 s orbit + stamp |
| The window shirt | `f03-window` close, "show" | 9 | reveal beat + stamp |
| First stub | `the-way-in` aftermath (S1E3) | 8 | film `with-dad` + stamp |
| The album | the first sticker off the pavement; kept at `missing-square` (10); sold at `too-dear` (15); back at `the-shutters` if sold | 6+ | reveal beat (big) + stamp |
| Poster | `dads-hero` (14), `f12-face` (20), club tracks | 14+ | reveal beat + stamp; the room's posters follow |
| The key | `the-key` | 50 | reveal beat + stamp |
| Scarf given away | `the-steps` "give" drops it | 18 | gone from every surface; back at `no-reserved-place` (46) if it was given |

## Breaks found (before this round) and what was done

| # | Surface | Break | First seen | Lives | Fix |
|---|---|---|---|---|---|
| 1 | Wear (films) | A film that does not say whether he wears the scarf left the body's scarf as it was last set, and as built it is visible: a film that plays before the first street frame of a life (the opening on Dad's shoulders) could show a scarf on a boy of six who has none. Found by reading `stage.ts`; on the stand the street had already hidden it, so it was not reproduced on screen. | age 6 | (code) | `stage.ts`: a film that does not say plays the scarf as the life has it (`view.hood.scarf`, from `reveal.ts`). |
| 2 | Bag | The scarf slot was always "owned" and wearable: a scarf in the bag before `first-noise`, and after he gave it away on the steps at 18. | age 6 | 24/24 | `bag.ts`: the slot exists only while the scarf is his; no second `keep:scarf` row. |
| 3 | Room | One club poster at six and one more every three years, with no chapter behind them. | age 6 | 24/24 | `room.ts` asks `reveal.postersOf`: none before the first poster a chapter gives, then one more every four years, five at most. |
| 4 | Room | A stub pinned for every matchday chapter, including `first-noise`, a night heard on the radio at home. | age 6–7 | 24/24 | `room.stubNights`: only a matchday chapter lived at the ground pins a stub. |
| 5 | Room | The first match pinned two stubs (the kept ticket and the night). | age 8 | 24/24 | `stubNights` leaves out a night whose chapter already gave a ticket to keep. |
| 6 | HUD, bag | The album chip "0 of N" and the bag's album button from the first second of a life. | age 6 | 24/24 | `reveal.albumHeld`: from the first sticker (a staged reveal), gone after `too-dear` sells it, back when a chapter returns it. |
| 7 | HUD, bag | The album stayed open after he sold it at fifteen. | age 15–16 | 11/24 | as 6. |
| 8 | People | His mate is a teenage body at 1.5 m whatever his age: taller than the boy of six, a boy beside a man of forty; and from the decade looks a grown man's clothes on a child. | age 6 onward | all | `stage.ts → setAge`: the mate takes the hero's own body for his age (a little shorter); no grown look worn under nineteen. |
| 9 | First match (cine, film branch) | The staged first match (`cine first-match`, after `first-noise`) cast the boy in the scarf from the first shot in the street, and the street film `the-scarf` played just before it: the scarf was on him before he reached the ground. | age 6 | all |  He now comes WITHOUT it: the cine's new `scarf` shot, inside the gate after the turnstile and before the climb, has Dad step in front of him and put it on (`CastRow.scarfAt`, the scarf not there and then there); the street film is left out when the cine stages the scarf (`REVEALS.scarf.cine`). Sheet: `sheet-cine-first-match-scarf.png`. |
| 10 | Reveals | A thing that comes in landed as a line on the aftermath card only (the drawer's thing, the window shirt, the poster, the key, the album). The scarf and the shirt had their films, but he never saw himself in them. | — | — | `reveal.ts → revealShots/revealFrame`, played by `HoodHost.playReveal` after the chapter's film and before its cards; the first sticker plays the album's. |

## Checked and in step (no change)

- The shirt on him (`view.hood.shirt`), the kiosk counter, the street's lines about the shirt or scarf (`streetBrain`):
  all read the keep, now through `reveal.has`.
- The cupboard shelf and rail: built from keeps and their sources; the first shirt only once `shirt` is kept.
- No way of a mission has him fetch his own scarf from home before it is his or after he gave it away (the walk checks
  every offered way). The scarf fetched in `the-empty-seat` and `dads-cupboard` (40+) is Dad's.
- `the-mirror` (7–9, "you tie it at the mirror") comes after `first-noise` in every walked life.
- Dad's scarf caught in his bedroom door at the opening is Dad's, not his: it is the setup of the evening's reveal and is
  pulled free before `first-noise` ("He will be looking for it tonight"). Kept deliberately.
- Cap, jacket, badge: no chapter gives the hero one. He never wears a cap; his jacket comes with the decade's look, not
  from the story. Nothing to gate.
- The street of the era (shops, vehicles, bills) follows the street's year (`setAge` → `bills.paper`, decade looks).
  Not re-audited picture by picture this round.

## Open (noted, not changed)

- The life now has three "first" visits to the ground: OPEN.01 on Dad's shoulders (the hook, no scarf), the cine first
  match after `first-noise` (6, the scarf goes on inside the gate) and `the-way-in` "the first time at the ground" (8).
  The screenplay's order between the last two wants one decision from the owner.
- Dad does not age on screen (the same `father` body from 6 to 48); the neighbour turns at the year 2000 by design.
- The partner and the child are present only in films (`FILM_KID`); the street has no body for them.
