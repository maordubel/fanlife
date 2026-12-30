# LIFE · the acts on their stage (19.12.2026)

Owner, 19.12.2026: "סדר ושדרג את כל המיני משחקים, וודא שהם נמצאים ברקעים נכונים, בחדרים נכונים, בחוויה נכונה לנייד".
Arrange and upgrade every mini-game: each plays on the right background, in the right room, with the right phone experience.

## What was wrong

1. **The background did not follow the place.** An act's backdrop was fixed per act in `ActShell.module.css` (`--location` per `data-act`): the radio always had the kitchen behind it, whether it was opened at home, at the kiosk or at the ground (18 ways open it at the kiosk); every act without a rule got the newsroom desk.
2. **Other clubs got Tel Aviv and Hapoel art.** Four acts showed the Tel Aviv kiosk at night (`kioskNight`, class `tlv`) and five showed Hapoel's stand crowd (`standCrowd`, class `hapoel-only`) on every club; the camera act printed THE WORKER's cast (Ofir, Keren, Amit, Efi, Pogi) on Bloomfield's terrace for Panathinaikos too; the sticker packet carried a Bloomfield photo. Rule `life-worker-art` forbids all four.
3. **82 ways opened an act where it cannot happen.** The way-act picker (`story/way-acts.ts`) chose by the item fetched or the place reached without asking whether the game is true there: a print room at the kiosk (13), the fanzine edited at the kiosk counter (27), sightlines arranged at home, finding his people in the kitchen, the concourse walk at the kiosk.
4. **The phone showed English on a Hebrew or Greek screen.** The touch guide (verb, one line, the pause card), the live coach line under the playfield (115 lines), Assist, the pause card, Resume and the save button were English literals in the component or in `touchGuide.ts`.

## What changed

- `lib/life/hood/acts/stage.ts` (pure): `placeSet` (every story place → one of 14 sets), `ACT_HOME` (each act's own room), `ONLY_AT` (the acts true only somewhere), `actFits`, `plateOf(set, room, era, club)` and `actStage({act, place, year, club})`. Pictures by rule `life-worker-art` through `places/worker.ts → mayUse`: THE WORKER's universal rooms (imported copies in `public/life/worker/universal` first), Tel Aviv's street and Bloomfield for Tel Aviv only, Ussishkin for Hapoel only, the club's own Flow stadium plate (Hapoel, Panathinaikos, AEK, Olympiacos, Zrinjski) and its town's Flow facades (Athens, Mostar, the north), nothing refused (provenance unknown). No picture allowed: the shell draws the set in the club's colours (steps for a terrace, house fronts for a street, a lamp for a room).
- `way-acts.ts`: a chapter's own game opens at the first step whose place fits it; a way's game is the first of its candidates that fits the step's place, else it opens at the next step where one fits; nothing is lost when none fits. `wayStage(...)` gives the host the stage of the act that opens now.
- `ActShell` takes `stage`: the room behind the playfield (`--location`), `data-set`, and one line on the intro card, above the title, saying where he is ("At the kiosk", `story.act.set.*`; over the playfield it covered the scenes' own headers). `ActCard` paints its board over that room (the old generic boards texture stays as the fallback) and hands the set to the close-up scenes (`Fx.stage`). `ActWorld` (the acts played in the street) shows the line; its set is the street itself.
- Three scene hooks, a line each: the radio's window is the room he is in away from home; the camera looks at his own stand (or a drawn one) and prints THE WORKER's cast for Hapoel only; the sticker packet's photo is Bloomfield for Hapoel only.
- Phone: the touch guide moved to words (`acts/guide-words.ts` → `story.act.<id>.verb|touch|detail`), the coach's live lines too (`story.act.cue.*`, `liveCue(..., tr)`), and the shell's buttons and pause card (`acts/stage-words.ts`); all in Hebrew and Greek. The kick's controls in the street use their words keys.
- Feel: every cue that has a meaning (key moment, clean touch, slip; `juice.ts → CUE_KIND`) now gives a buzz where the phone supports it (`cue.ts → KIND_BUZZ`), at most one per 90 ms; the stamp's buzz was already there.
- QA: `/qa/life-acts?club=…&act=…&place=kiosk&year=1986&lang=he` plays an act on the set of a place in a year.

## The table

Opened at: the set of the step the act opens after, with the number of ways (`*` = opened by a line of the screenplay, at the mission's place). Set before: what the player saw behind it on `main`. Set now: what `actStage` gives (the room of the place, or the act's own room when the act is not true there).

| Act | Opened at | Set before | Set now | Phone |
|---|---|---|---|---|
| `radio-dial` | home ×38, kiosk ×18, home* ×7, ground ×5, corner ×1, pitch ×1, school ×1 | close-up: kitchen radio (window always the kitchen); behind it: kitchen | the room of the place it opens at (true anywhere); own room: home | the three tuning buttons were labelled in English in the card (an override past the words); now his language |
| `first-touch` | pitch ×11, home ×6, pitch* ×4, ground ×3, corner ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | the intro verb was a literal "Kick" and the goal the live line; now the guide in his language |
| `drawer-pull` | home ×30, ground ×4, flat ×4, home* ×2, school ×1, school* ×1 | close-up: drawer; behind it: kitchen | the room of the place it opens at (true only at: home, flat, school, hall, ground, office, workshop); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `coin-count` | kiosk ×24, home ×14, school ×3, pitch ×3, corner ×3, kiosk* ×2, ground* ×1, home* ×1, flat ×1 | close-up: coins on a sill; behind it: Tel Aviv kiosk at night (tlv, every club) | the room of the place it opens at (true anywhere); own room: kiosk | counter line localised with its numbers |
| `packet-open` | kiosk ×2, kiosk* ×2, school* ×1 | close-up: packet; Bloomfield photo on every club; behind it: schoolyard | the room of the place it opens at (true anywhere); own room: kiosk | Bloomfield photo on every club; now Hapoel only (others: their own ground on the terrace, else none) |
| `terrace-echo` | ground ×31, ground* ×7, corner ×6, kiosk ×4, home ×3, bus* ×3, school* ×1, pitch* ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `last-bus` | corner* ×4, home* ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `spot-the-shirt` | kiosk ×13, home ×6, pitch ×4, kiosk* ×4, school* ×3, corner ×2, home* ×1, pitch* ×1, ground ×1 | close-up: stall; behind it: Tel Aviv kiosk at night (tlv, every club) | the room of the place it opens at (true only at: kiosk, shop, ground, corner, home, flat, pitch, street); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `shirt-rescue` | home ×21, home* ×3, kiosk ×1, pitch ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `banner-crew` | corner ×29, ground* ×6, kiosk ×5, school ×1, home ×1, school* ×1, pitch* ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `penalty-wall` | pitch ×16, pitch* ×4, ground ×4, home ×3, corner ×3, ground* ×2, school* ×1, kiosk* ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `find-my-people` | ground ×22, corner* ×4, corner ×3, ground* ×2, home* ×2 | drawn board; behind it: Hapoel's stand crowd (hapoel-only, every club) | the room of the place it opens at (true only at: ground, corner, street, bus, school, hall); own room: ground | Hapoel's stand crowd under the board on every club; now the club's own ground |
| `pocket-check` | kiosk ×30, home ×10, flat ×3, home* ×2, corner ×1 | close-up: pocket; behind it: living room | the room of the place it opens at (true anywhere); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `three-yeses` | kiosk ×10, school* ×3, home ×2, corner ×1 | close-up: desk; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `kit-detective` | kiosk ×14, home ×2, kiosk* ×2, home* ×2, school* ×1 | close-up: stall; behind it: Tel Aviv kiosk at night (tlv, every club) | the room of the place it opens at (true anywhere); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `sticker-triangle` | school ×27, home ×4, kiosk* ×1 | close-up: album; behind it: schoolyard | the room of the place it opens at (true anywhere); own room: school | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `tile-flick` | pitch ×1, kiosk* ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `lost-scarf` | home ×11, ground ×2, home* ×2, kiosk ×1 | drawn board; behind it: schoolyard | the room of the place it opens at (true anywhere); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `programme-hunt` | kiosk ×53, home ×7, kiosk* ×2 | close-up: stall; behind it: Tel Aviv kiosk at night (tlv, every club) | the room of the place it opens at (true anywhere); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `phone-call` | home ×22, kiosk ×9, corner ×2, home* ×2, pitch ×1, ground ×1 | close-up: phone on a table; behind it: living room | the room of the place it opens at (true only at: home, flat, kiosk, corner, street, office, ground, cafe, bus, pitch); own room: home | the digit row is hidden under 765px high (kept: the wheel is the input); the coach line carries the number |
| `four-journeys` | corner ×23, corner* ×8, bus ×3, kiosk ×2, home ×2, school* ×2, home* ×1, ground* ×1, ground ×1 | the street itself (3D, played where he stands) | the street where he stands (unchanged) | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `late-shift` | kiosk* ×5, ground* ×4, school* ×2, home* ×1 | drawn board; behind it: living room | the room of the place it opens at (true anywhere); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `one-exposure` | ground* ×5, home* ×2, corner* ×1, school* ×1 | close-up: lens on Bloomfield's terrace with THE WORKER's cast photos, every club; behind it: Hapoel's stand crowd (hapoel-only, every club) | the room of the place it opens at (true anywhere); own room: ground | THE WORKER cast photos on every club; now Hapoel only, drawn people elsewhere |
| `who-was-there` | school* ×9, home* ×5, kiosk* ×5, corner* ×3, kiosk ×1, school ×1, pitch* ×1, ground* ×1 | drawn board; behind it: Hapoel's stand crowd (hapoel-only, every club) | the room of the place it opens at (true anywhere); own room: school | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `ticket-desk` | home ×13, school* ×7, kiosk ×6, ground* ×6, home* ×3, corner ×1, kiosk* ×1, corner* ×1, school ×1 | close-up: desk; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `tifo-mosaic` | home ×3, pitch ×2, corner ×1, school* ×1, ground* ×1, kiosk* ×1, ground ×1 | drawn board; behind it: Hapoel's stand crowd (hapoel-only, every club) | the room of the place it opens at (true only at: ground, school, hall, workshop, home, flat, corner, pitch); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `fanzine-deadline` | home ×10, school* ×2, school ×1, home* ×1 | close-up: desk; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: home, flat, school, office, workshop, cafe, hall); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `four-sightlines` | ground ×27, ground* ×5, pitch* ×3, pitch ×2 | drawn board; behind it: Hapoel's stand crowd (hapoel-only, every club) | the room of the place it opens at (true only at: ground, pitch); own room: ground | Hapoel's stand crowd under the board on every club; now the club's own ground |
| `print-room` | home ×11, school* ×3, kiosk* ×2, home* ×1, pitch* ×1 | close-up: print bed; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: workshop, school, home, flat, hall, office); own room: workshop | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `chalk-goal` | school ×31, home ×5, home* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: school, home, pitch, hall, flat); own room: school | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `cup-table` | corner* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: cafe, corner, kiosk, home, flat); own room: cafe | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `dust-trials` | pitch ×19, pitch* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: pitch); own room: pitch | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `platform-run` | corner ×34, ground ×2, kiosk ×1, corner* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: bus, corner, street, ground); own room: bus | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `concourse-walk` | corner ×4, ground ×2, home* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground, bus, street, corner, home, flat); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `crate-shift` | kiosk ×2, kiosk* ×2, home ×1, corner ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: kiosk | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `touchline-mic` | ground* ×1, pitch* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground, pitch); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `dads-pace` | home ×8, ground ×6, corner ×5, ground* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: street, corner, ground, home, bus, flat, pitch); own room: street | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `cuff-roll` | kiosk ×2, home ×1, kiosk* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `keepsake-give` | home ×11, corner ×3, pitch ×2, ground ×2, home* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: home | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `encore-beat` | ground ×31, pitch ×1, kiosk* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground, pitch, corner, street, hall); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `raid-slip` | ground* ×1 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `drum-tempo` | ground* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `guarantee-sign` | corner* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: office | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `crest-kit` | corner* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: office | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `lost-child` | ground* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: ground, street, corner); own room: ground | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `leaflet-ledger` | corner* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: corner | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `combo-two` | pitch* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true only at: pitch); own room: pitch | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `exhibition` | corner* ×2 | drawn board; behind it: newsroom desk (default for every act) | the room of the place it opens at (true anywhere); own room: hall | shell and coach lines in his language; targets 48–56px in the bottom stub |
| `street-football` | corner ×1 (lost-ball/search), pitch ×3 (lost-ball/ask, kickabout ×2) — new in #853 (`STORY_MINIS`) | — (new) | the room of the place it opens at (true only at: street, corner, pitch, school); own room: street | guide, coach lines and verb in his language |
| `shirt-memory` | home ×1 (dads-cupboard/his-shirts) — new in #853 | — (new) | home, living room (true only at: home, flat, shop, kiosk); own room: home | guide, coach lines and verb in his language |
| `bus-fare` | corner ×1 (the-only-bus/board, the stop) — new in #853 | — (new) | the stop on the corner (true only at: bus, street, corner); own room: bus | guide, coach lines and verb in his language |

Every act's status: **fixed** (the stage follows the place for all 48; the eight played in the street were already in the right place and keep it).

## Ways that changed their game or its step (107 of 854)

Contradictions at the way level: 82 before, 1 after (`the-only-bus/another-way` fetches at the kiosk and goes to the pitch; its platform run is played at the stop, its own room). No story text changed; the variety rule (no game above a fifth of the ways) holds.

| Way | Before | After |
|---|---|---|
| her-seat/carry | four-sightlines @ home | four-sightlines @ ground |
| her-seat/ahead | four-sightlines @ home | four-sightlines @ ground |
| her-seat/sandwiches | four-sightlines @ kiosk | four-sightlines @ ground |
| lead-the-way/sweets | platform-run @ kiosk | platform-run @ corner |
| lead-the-way/the-pitch | platform-run @ pitch | platform-run @ ground |
| the-box/walk-it | drawer-pull @ pitch | drawer-pull @ school |
| radio-aerial/fix | tifo-mosaic @ kiosk | tifo-mosaic @ home |
| the-way-in-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| no-ticket-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| papers/round | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| dads-hero/read-both | chalk-goal @ kiosk | chalk-goal @ home |
| the-end/carry | tifo-mosaic @ kiosk | tifo-mosaic @ pitch |
| the-same-step/the-flask | find-my-people @ home | find-my-people @ ground |
| gang-results/test-him | spot-the-shirt @ school | chalk-goal @ school |
| gang-results/the-notebook | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| first-away-money/coupon | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| first-away-thing/confetti | print-room @ kiosk | programme-hunt @ kiosk |
| too-dear-money/coupon | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| too-dear-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| the-end-money/coupon | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| kiosk-shift/the-round | print-room @ kiosk | programme-hunt @ kiosk |
| five-a-side/bring-the-yard | sticker-triangle @ school | chalk-goal @ school |
| the-coupon/guess | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| away-abroad/the-cheap-way | concourse-walk @ kiosk | concourse-walk @ corner |
| their-banner/the-decoy | spot-the-shirt @ school | spot-the-shirt @ pitch |
| their-banner/the-long-way | spot-the-shirt @ school | spot-the-shirt @ corner |
| sunday-table/three-seats | dads-pace @ kiosk | dads-pace @ ground |
| the-new-gate/the-old-way | concourse-walk @ pitch | concourse-walk @ corner |
| the-new-gate/a-piece-of-the-old | concourse-walk @ kiosk | concourse-walk @ ground |
| away-abroad-money/coupon | print-room @ kiosk | programme-hunt @ kiosk |
| away-abroad-thing/confetti | print-room @ kiosk | programme-hunt @ kiosk |
| the-promise-money/coupon | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| the-promise-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| the-new-gate-money/coupon | print-room @ kiosk | programme-hunt @ kiosk |
| the-new-gate-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| the-week/the-delivery | print-room @ kiosk | programme-hunt @ kiosk |
| midweek-game/ref-it | spot-the-shirt @ school | sticker-triangle @ school |
| nobody-went-home/ring-them | encore-beat @ kiosk | encore-beat @ ground |
| dads-stories/write-them | print-room @ kiosk | programme-hunt @ kiosk |
| the-shutters/the-last-paper | print-room @ kiosk | programme-hunt @ kiosk |
| nobody-went-home-thing/confetti | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| school-run/walk | sticker-triangle @ school | chalk-goal @ school |
| aek-empty-side/pencil | print-room @ kiosk | programme-hunt @ kiosk |
| aek-six-results/old-programme | print-room @ kiosk | programme-hunt @ kiosk |
| ata-other-city/meeting-point | print-room @ kiosk | programme-hunt @ kiosk |
| cel-two-names/pair | drawer-pull @ corner | keepsake-give @ corner |
| par-empty-side/leave-room | spot-the-shirt @ school | sticker-triangle @ school |
| fen-dads-side/record | tifo-mosaic @ kiosk | tifo-mosaic @ home |
| raj-stamp/stamp | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| hta-how-many/board | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| hta-another-home/the-door | spot-the-shirt @ school | chalk-goal @ school |
| f05-after/exact | sticker-triangle @ school | chalk-goal @ school |
| f05-after/bigger | chalk-goal @ school | sticker-triangle @ school |
| f08-table/sit | spot-the-shirt @ school | chalk-goal @ school |
| f14-evening/swap | sticker-triangle @ school | chalk-goal @ school |
| f15-trusted/small | sticker-triangle @ school | chalk-goal @ school |
| f16-bigger/home | sticker-triangle @ school | chalk-goal @ school |
| f21-place/both | chalk-goal @ school | sticker-triangle @ school |
| f24-elsewhere/meet | spot-the-shirt @ school | sticker-triangle @ school |
| m02-left-foot/wall | chalk-goal @ school | sticker-triangle @ school |
| m04-last-square/first-in-line | sticker-triangle @ school | chalk-goal @ school |
| hall-the-door/bounce | chalk-goal @ school | sticker-triangle @ school |
| hall-guarantor/beside | sticker-triangle @ school | chalk-goal @ school |
| home-the-word/read-it | chalk-goal @ school | sticker-triangle @ school |
| home-the-word/the-window | chalk-goal @ school | sticker-triangle @ school |
| draw-jackets-cup/the-bracket | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| street-five-marks/five-papers | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| street-the-name/the-margin | spot-the-shirt @ school | chalk-goal @ school |
| street-two-witnesses/two-calendars | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| cup-school-bag/the-scrap | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| cup-school-bag/with-dad | chalk-goal @ school | sticker-triangle @ school |
| press-shorter/the-waveform | chalk-goal @ school | sticker-triangle @ school |
| civic-their-money/ask-the-lead | spot-the-shirt @ school | sticker-triangle @ school |
| crowd-the-work/two-volunteers | sticker-triangle @ school | chalk-goal @ school |
| crowd-the-ticket/sketch-it | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| bus-minimum-order/two-proofs | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| bus-one-vote/the-objection | spot-the-shirt @ school | chalk-goal @ school |
| agent-last-chair/declare | spot-the-shirt @ school | sticker-triangle @ school |
| sponsor-second/step-outside | spot-the-shirt @ school | chalk-goal @ school |
| scout-report/ask-consent | spot-the-shirt @ school | chalk-goal @ school |
| photo-refusal/the-wide-one | tifo-mosaic @ kiosk | tifo-mosaic @ ground |
| fanzine-proof/the-press | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| doc-screening/the-screening | spot-the-shirt @ school | chalk-goal @ school |
| musician-paid-set/the-set | sticker-triangle @ school | chalk-goal @ school |
| musician-paid-set/the-credit | print-room @ kiosk | programme-hunt @ kiosk |
| liaison-explain/the-notice | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| organiser-shift/ask-her | chalk-goal @ school | sticker-triangle @ school |
| curator-hanger/the-donor-note | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| r-way-s2/count-again | print-room @ kiosk | programme-hunt @ kiosk |
| r-way-s4/the-last-check | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| r-create-s2/the-wall | sticker-triangle @ school | chalk-goal @ school |
| r-create-s3/the-partner | spot-the-shirt @ school | sticker-triangle @ school |
| r-story-s1/the-sources | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| r-story-s4/the-tape | tifo-mosaic @ kiosk | tifo-mosaic @ home |
| r-comm-s4/the-window | spot-the-shirt @ school | chalk-goal @ school |
| local-aek/two-lines | sticker-triangle @ school | chalk-goal @ school |
| found-morning/shutters | spot-the-shirt @ school | chalk-goal @ school |
| found-morning/trained-hand | chalk-goal @ school | sticker-triangle @ school |
| found-whistle/the-team-sheet | fanzine-deadline @ kiosk | programme-hunt @ kiosk |
| md16-whistle/together | dads-pace @ ground | radio-dial @ ground |
| md15-last-stretch/help | dads-pace @ ground | radio-dial @ ground |
| ul03-torn-scarf/return | drawer-pull @ corner | keepsake-give @ corner |
| ul07-dads-car/sit | radio-dial @ corner | dads-pace @ corner |
| ul07-dads-car/own-it | radio-dial @ corner | dads-pace @ corner |
| ul10-interview/read | spot-the-shirt @ school | sticker-triangle @ school |
| ul10-interview/accurate | spot-the-shirt @ school | coin-count @ school |
| ul10-interview/correct | spot-the-shirt @ school | coin-count @ school |

## Lines of the screenplay that open an act where it is not true

These are the script's own (`actAfterSay`), so they are kept; the act is played in its own room instead (the scene cuts there):
`print-line`, `print-cutoff` (print room at the kiosk → workshop), `r-ter-s2` (print room at the pitch → workshop), `f28-their-first` (find my people at home → terrace), `m21-alexs-shift/gear` (encore at the kiosk → terrace), `hall-sixteen`, `found-whistle` (spot the shirt at school → kiosk), `street-kiosk-quiz` (tifo at the kiosk → terrace).

## Seen in a browser (390×844 and 360×740, dev server)

12 acts on `/qa/life-acts`: Hapoel radio at the kiosk 1986 (he), Panathinaikos radio at home and coins at the kiosk (el), sightlines at the ground for both clubs, chalk goal at school (Hapoel), one exposure at the ground, print room opened at the kiosk (→ workshop), Hapoel phone call at the corner, find my people at the corner, packet at the kiosk (Panathinaikos), Hapoel lost scarf at home. On both sizes: no sideways scroll, no button under 44 px, nothing cut off below the screen, the play button at the bottom (thumb reach), the HUD over the field and never on it, the coach line on one line in Hebrew and Greek, right-to-left in Hebrew. No yellow on Hapoel's screens.

Seen and left for the scenes' own round: several close-up scenes draw English inside the canvas (sightlines: "THE HOME END", "BLOCKED", "PITCH"; chalk goal: "KEEPER", "DEFENDER"); the packet scene keeps the matchday sheet behind it (below).

## Not done here

- The three story mini-games of #853 (street football, shirt memory, bus fare) came in with the merge of main: they have their guide, coach lines and words in en/he/el here, their sets in `stage.ts`, and `STORY_MINIS` opens them at the first step where they are true.
- (30.12.2026) The close-up sheet with the red-and-white scarf is gone: the four pictures are taken in our own engine and carry no club (`close-ups.webp`, rule life-close-ups-are-ours).
- Real-phone frame rate and sound by ear were not checked. The production build (`next build`) did not fit the shared machine; the browser proof ran on the dev server.
- English drawn inside the close-up canvases (above).
