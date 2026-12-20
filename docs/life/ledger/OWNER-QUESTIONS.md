# LIFE canon ledger — questions for the owner

Written by hand from what `scripts/life/story/ledger.ts` found on 19.12.2026 (see `ledger.json` and each club's ledger). Nothing here was changed in the story: each line is a decision only you can make. One line each.

1. **Two club scenes no life can reach:** `local-din` (Dinamo Zagreb) and `local-uni` (Union Berlin) wait for `track:<club>`, and those clubs have no LIFE track. Give each club a sourced track, or retire the two scenes?
2. **"I was there" for Efi reads a flag nothing sets:** drama `efi-checked`, choice `was`, opens on `bus:away` or `pres:inside`; presence is stored per conversation (`pres:<drama id>`), so `pres:inside` is never on. Which night's presence should it read, or should the alternative go?
3. **Amit's arts page:** `amit-arts-page` opens on `dr:amit-wrong-number` or `mem:amit:arts`; no conversation records the memory `arts` for Amit. Add that memory to one of his earlier choices, or drop the alternative?
4. **Two walls in one life:** the teen chapter `the-wall` (13, the mate, the corner) and every club's own wall (`<key>-wall`) are both titled “The Wall” and both met on a club life. Keep both, retitle one, or let the club's wall replace the teen one where a track exists?
5. **Same title twice:** `bio-yard` and `m08-dust-pitch` are both “Trials at the dust pitch”; `the-window` / `ata-the-window` and `the-way-home` / `cel-way-home` share titles on Atalanta and Celtic lives. Retitle the club ones, or keep the echo on purpose?
6. **Driving lessons play the same game:** `drive-car-park` and `drive-the-street` (17), `drive-the-test` and `drive-the-retest` (18) all play `four-journeys` at home until the car drives the street's roads. Acceptable until then?
7. **Turns that leave nothing behind:** in 19 written chapters the turn's answer moves only a bond or reputation and sets no flag anything reads later (`arms-up`, `first-noise`, `her-seat`, `just-there`, `monday-colours`, `no-reserved-place`, `no-ticket`, `nobody-went-home`, `sunday-table`, `the-armchair`, `the-bucket`, `the-empty-seat`, `the-far-job`, `the-new-gate`, `the-room`, `the-same-step`, `the-vote`, `the-way-home`, `their-saturday`). Story law says a choice has a cost: may each get one later callback, marked GOLD EXTRA for your review (work plan decision 1)?
8. **Choices recorded and never read (20 flags):** `alone:first-gate`, `bet:azoulay`, `bus:cup`, `car:spare-of-dads`, `debt:mate`, `drive:alone`, `drive:lesson`, `drive:read-the-book`, `drive:theory`, `drive:theory:passed`, `gate:end`, `gave:scarf-abroad`, `helps:organiser`, `list:first`, `list:minibus`, `photo:names`, `proof:witness`, `rule:ring-home`, `story:owe:crew`, `story:owe:group`. Wire a callback for each (new beats, GOLD EXTRA), or drop them?
9. **Openers nobody holds:** the paths list a biography opener beside a scene opener; no biography in `bio.ts` opens JOB04, JOB05, JOB06, JOB08, JOB13, JOB16, JOB17, JOB19, the eight routes R-*, or T02, T03, T05, T09, T11, T12, T14, T16, T17, T19–T26, so those paths open only by their other door. Is the catalog's `opens` list final?
10. **The street's four have no written want:** dad, the mate, the kiosk and the neighbour give all 470 missions, and none has a want, tic or voice on file (the cast book's people do). May one want, one tic and one voice line be written for each (work plan item 10)?
11. **Two wants in one line:** `yonatan` (“To play with Pogi — and for someone to remember he had a bad derby too.”) and `melanie` (“To go to the evening she planned, and for someone to ask what it involves.”). Which one want does each keep?

## Decisions (owner, 19.12.2026) and what was done

1. **Parked.** `local-din` and `local-uni` stay written; the ledger lists Dinamo Zagreb and Union Berlin as parked, not dangling (baseline 2 → 0).
2. **Wired.** A night you were really inside sets `pres:inside` (any conversation choice with presence `inside`, the bus fare included); Efi's “I was there” reads it or `story:been-away` (your first away day).
3. **Side path.** New teen side mission `the-arts-page` (15, Amit at the corner, GOLD EXTRA): read his review, take it to the print room, or put your name beside his, which opens the press job and the story route (a road change you may take or leave). Having done it opens his arts-page conversation (`story:done:the-arts-page` in place of the memory nothing recorded).
4. **Renamed.** The teen one is “The Older Lot’s Wall”; every club's own is “Paint the Wall”.
5. **Renamed.** `m08-dust-pitch` “Two Wingers”, `ata-the-window` “The Empty Stadium”, `cel-way-home` “Who Saw Him Last”.
6. **Distinct.** Each lesson plays its own registered act (car park: pocket check; the street: Dad's pace; the lights: platform run; theory: ticket desk; the test: four journeys; the retest: four sightlines).
7. **Callbacks, GOLD EXTRA.** Each of the 19 turns has one later echo per answer (38 lines in `giver-words.ts → story.gold.<turn>.<answer>`, read in `remember.ts`).
8. **Wired, GOLD EXTRA.** Each of the 20 flags is read back later (offer swaps and aftermath lines, `story.gold.flag.*`); none dropped.
9. **Opened.** The biographies' `opens` now hold every job, route and track their world leads to; every path has a door a life can walk.
10. **The whole cast asks.** 49 people ask the 471 missions (was 4); top four 35% (was 100%). See rule `life-story-variety`.
11. **One want each.** yonatan: ten minutes of music without football; melanie: her planned evening counted like a match.

## Pilot questions (owner, 19.12.2026, PR #858) and what was done

12. **Gate 7 and Gate 5 appear.** On the gate beats, the matchday card, Two Gates and How Many, from THE WORKER screenplay as an approved source (rule `life-gate-numbers`).
13. **A real night.** `hta-two-gates` stands on the derby of 19 April 1997, Hapoel Tel Aviv 2–1 Maccabi Tel Aviv (Avitan 45′, Pogodin 49′; archive m_e2b4d94277c6, Vikipoel).
14. **A clip.** The ticket tear is its own reel (`gate-the-way-in`, 3 s, about 20 KB), played on the inside route before the live gate beat.
15. **Real results.** 12 May 1990 carries the archive's 6–0 against Maccabi Ramat Amidar, and the other ground (Beitar Netanya v Maccabi Yavne) reaches him only through his source after the whistle. That ground's final score is in neither the archive nor its source, so the card says nobody near him had it.
