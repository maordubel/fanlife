# The connected archive index — how every feature uses it

29.11.2026. One club's archive, joined once at build time, so no feature works out on its own who played when, which name
means which man, or whether a match is documented well enough to play. Owner's order of priorities: **the right identity →
a link you can explain → an action worth doing now.**

| Piece | Where |
|---|---|
| Rules (pure, tested) | `lib/archive-index/model.ts` |
| Reader (server-only) | `lib/archive-index/index.ts` |
| Build | `npm run archive:index` → `content/generated/archive-index.json` (also in the daily backfill workflow) |
| Tests | `tests/archive-index.test.ts` |
| Rule | `docs/rules/archive-index.md` |

## What it holds, per club

- **Seasons.** Every season the archive can name (keyed by the year it began, July–June), with its men and the reason each
  is there: `l` started a recorded match · `b` came off the bench · `g` scored · `y` only his recorded years at the club
  (the weakest reason, kept apart). Men are ordered best-documented first.
- **Men.** Every approved club record (confidence ≥ 2): record id, name, People Registry person id (`pl_…`, the same man at
  every club), every name he is printed under, and the seasons the archive documents.
- **Names.** Folded name → record ids, rebuilt by the reader. A line-up spelling joins a record only by an exact folded name
  or alias, or the same family + given name (spelling variants); an initial only when he is the club's only man with that
  family name and his years fit. Two ids for one name = ambiguous: show both, never pick (rule 7).
- **Coverage.** Matches by documentation level, line-ups, men with seasons, median men a season, line-up names that match no
  record. The research desk prints it per open club.

## Documentation levels and the doors they open

`none → result → scorers → minutes → events → rebuild`. A feature asks `canOffer(door, level)` before it shows a door:

| Door | Needs | Used by |
|---|---|---|
| `life` · `trivia` | result | LIFE evening, a result question |
| `identify` | scorers | "Who scored?" challenge when the move is not recorded |
| `timeline` · `radio` | minutes | goal minutes on a timeline, the radio reconstruction |
| `rebuild` | rebuild (a goal sequence of 2+ touches on that day) | Gate 8 "rebuild the goal" |

Never invent the missing level: a scorer with no minute is not placed on a minute; a goal with no move is an `identify`
door, not a `rebuild` one.

## The calls

```ts
import {archiveIndex, seasonSquad, seasonsOf, findRecord, indexCoverage} from '@/lib/archive-index'
import {canOffer, levelOf, revealAt, whyText, WHY_TEXT} from '@/lib/archive-index/model'

seasonSquad('olympiacos', 1997, {limit: 22})      // the men of 1997/98: name, person, starts, bench, goals, why, profile href
seasonSquad('olympiacos', 1997, {played: true})   // only men a recorded match puts there
seasonsOf('olympiacos', 'olympiacos:r26-sideris')  // [1959, …, 1970]
findRecord('olympiacos', 'Alex Domínguez', 2013)   // record ids this printed name can mean (0, 1 or several)
revealAt({score, scorers}, 34)                     // what may be shown at minute 34 of a lived evening (null = open archive)
indexCoverage()                                    // every club's counts, for the admin
```

The reader is server-only. Hand the browser the small answer a screen needs (one season's men, one man's seasons), never
the index file.

## How each feature uses it

- **Archive / match file.** Next to every person print `whyText` ("1 recorded start · 1 goal", "At the club that season");
  a player link opens his profile (`/players/<person>`) at the season of the match. A season-kit link says "Shirt of that
  season"; only a record that the kit was worn in that match may say "Worn in this match".
- **LIFE.** The album's season pages are filled from `seasonSquad` (`lib/clubs/life/things.ts → squadCards`, up to 22 men a
  season, stickers first). Before and during an evening use `revealAt(match, minute)` for the card, the title, the share
  card, the address and the alt text alike — a result never travels in a URL during a lived night.
- **Trivia / memory / timeline.** A question is asked only if its match level meets the door; a fact under dispute is not a
  question (the rest of that match stays usable). The answer stays on the server; the client gets the question.
- **Legends Manager / Royal Rumble.** Identity and club period from `seasonsOf` + the person id; prices and ratings belong
  to the game's rules version, never to the biography.
- **THE ALBUM / kits / Fan Passport.** A sticker or a kit card links by person id and season; a private collection stays
  private.
- **Studio / video.** Facts with their sources and the season's men; note the index build (`builtOn`) a film used, so a
  correction can flag it.
- **Research desk.** The coverage line says where a small piece of research opens the most: unlinked line-up names, men with
  no season, matches stuck at `result`.

## When the data changes

The daily backfill rebuilds the index with the People Registry and the head-to-head ledger. After a manual wave, run
`npm run archive:index` and commit the file with the wave. A record id never changes when a name does; a merge keeps the old
id resolving (People Registry).

## On the archive page (29.11.2026)

Every entry sheet asks `/api/archive/why?club=&entry=` (`lib/archive-index/why.ts`) and shows **Why they are here**: the
documentation level, the home shirt of that season (said as the season's shirt, never "worn"), the men of the season with
each reason, and only the doors the level and the open gates allow (rebuild the goal, the shirt in the collection). A player
sheet shows the seasons on record with the reason for each. Leaving through a door remembers the place in the scroll
(`returnPlace.ts`); coming back lands on the same entry and the same place.

## Filling the gaps (30.11.2026)

- **Line-up men without a record** stand on their season's page by the printed name (`named` in a season; `eid: null` in
  `seasonSquad`). A name that could be one of the club's records (same family name and first letter) is never shown twice.
- **Approved on the desk → in the archive.** `.github/workflows/desk-waves.yml` (daily 05:41 and on demand) turns every
  approved player fact of a repository-pack club into `content/generated/desk-waves.json`: a held man gains the years his
  record lacked, a new man with years is added (archive only). Merged last by `lib/clubs/desk-wave.ts`.
- **Years from Wikipedia.** `.github/workflows/wiki-years.yml` (Mondays and on demand) reads the footballer infobox of every
  man the index places in no season — the senior row naming the club, English first, then the club's language under his
  native-script name — into `content/generated/wiki-years.json` (cache in `research-data/wiki-years/`).
- **Season squads from Wikipedia.** `.github/workflows/season-squads.yml` (Thursdays and on demand) reads the first-team
  squad of every season article in the club's Wikipedia seasons category into `content/generated/season-squads.json`; the
  index adds each man to his season with the reason "In the season's squad" (`q`), between a played match and the years only.
- All three rebuild the People Registry and this index and deploy. The coverage line of the research desk shows what is left.
