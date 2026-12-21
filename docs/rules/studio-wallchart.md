# Studio: THE WALLCHART (European Cup, season by season)

Owner, 21.12.2026: a new series, Shorts first, one main film per decade, from the first season the data covers. One Short per season, one compilation per decade, in FAN LIFE's own graphic language, with club crests, a smart hook, quiet FAN LIFE doors, titles in several languages and full tags; enrich with top scorers and special matches.

- Engine: `scripts/football-stories/seasons_cl/` — `build_data.py` (seasons.json from engsoccerdata `champs.csv` to 2010–11 and openfootball `champions-league` from 2011–12), `facts.py` (final place and crowd, top scorer, story line, hook; each with its source), `clubs.py` (printed name, country, crest), `gen.py` (HyperFrames project: `short <year>` 1080×1920, `film <decade>` 1920×1080), `mix.py` (music + cues), `package.py` (titles, translations es/it/pt/el, descriptions, tags).
- Look: the magazine pull-out wallchart — paper, halftone, grain, Bowlby/Karantina/Courier, magazine tokens only (no yellow, gold or orange). A sticker per club, a felt-tip line for how far it went, the score that ended the run stamped on it, a counter 16 → 1, the line runs into the cup.
- Crests come only from `public/universe-crests`. A club the library lacks wears a FAN LIFE roundel (initials on its sourced colours, or ink when the colours are not sourced) — never a drawn copy of its badge.
- Facts: a value two publishers disagree on is left out (1959 and 1960 final crowds). Scores are the data's; a replay shows as `legs R`, pens `p`, away goals `a`.
- Every Short: hook over a chart that is already on screen (frame one is never empty), rounds ~2.3 s apart, champions → top scorer → biggest night → story → end card (question, next season, follow, site). Content stays clear of the Shorts UI (right 150 px, bottom 300 px).
- Schedule: one season a day at 15:00 Athens, the decade film after its fifth Short.
