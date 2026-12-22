# The directors' room — every film a different film

Owner, 21.12.2026: *"I want more polish and an upgrade for the studio, so every video feels different and not
'AND THEN' all the time — boring and banal: visuals, story, HOOKS, everything. Raise the level of production, script
building, directors' ideas and editing."*

A film is decided in this order, and each step is a file here:

1. **Brief → treatment** (`treatment.py brief.json`). The brief holds only facts (see `FACT_KEYS`). The picker offers
   only structures those facts can carry and never the structure or the look of the last two films (`ledger.json`).
   It writes `<slug>_TREATMENT.md` (structure, look, three hooks of three kinds, a timed beat sheet, devices, the
   writer's laws) and `<slug>.py`, a script skeleton that already declares `STRUCTURE`, `LOOK` and `BEATS`.
2. **Twelve structures** (`structures.py`): countdown, start in the fire, the object that saw it, two clocks, the
   trial, the duel, everyone has it wrong, the road, one minute stretched, the letter, the number, backwards. Each is a
   different promise with its own beats, hooks, devices and ending. None is the calendar.
3. **Eighteen hook kinds** (`hooks.py`) and the opening-line laws (stake first, no calendar opener, under 12 words,
   a name or a number). Hook #1 opens the film, #2 and #3 open its Shorts (the A/B line of 14.12.2026).
4. **Six looks** (`looks.py`): THE FANLIFE GAZETTE, BROADCAST 1986, THE DOSSIER, NIGHT TERRACE, MATCHDAY POSTER,
   THE ALMANAC — type, paper, photo grade (applied to the files with OpenCV, never a CSS filter), overlay texture,
   transition set, chapter card and caption style. The club's colours stay the club's (rule 95).
5. **The script doctor** (`script_doctor.py <script> --strict`), before the voice. It refuses "and then" chains,
   "X minutes later" chains, a run of calendar openers, years told in order, droning sentence lengths, three
   sentences with the same first word, TV clichés, a missing open loop, an undeclared structure or look, beats out of
   order, and a structure or look repeated from the last two films. Under 80 is a rewrite.
6. **The editor** (`../ultras/gen.py` + `devices2.py` + `transitions.py`): `META.look` sets the look; every scene
   enters by one of the look's transitions (fade, cut, push, slide, wipe, iris — never the same three times running,
   never a flash); chapter cards per look (tear, slate, file tab, spray, colour block, sticker); new devices: `split`
   (two clocks, closing into one picture), `object` (a ticket drawn from sourced fields, or an object photo), `quote`
   (typed on its spoken line), `rewind` (tape back to a minute), `verdict` (case card for/against + stamp),
   `number` (a hero number that builds on its line).
7. **After upload**, `treatment.record(slug, structure, look, hook, date)` adds the film to the ledger.

8. **Intake** (`intake.py <pack> <slug>`): reads any owner folder — a Google Drive folder fetched by the connector
   (`drive_unpack.py` writes each downloaded file), a ZIP, or a folder on his computer — in every pack shape seen so
   far, renders its SVG cards, lists sources and archive requests, and drafts the brief and the fact list.
9. **Campaigns** (`cta.py`): share / site / follow / comment, each in several wordings, rotated across films; one
   mid-film overlay, the spoken end line and the description block. Overlays `sub`, `share`, `link` in the editor.
10. **Package** (`package.py`): SRT, description with chapters, the campaign block, sources and credits.
11. **Pace** (`structures.PACE`): voice speed, breaths and cut rate per structure — two films never sound alike.
12. **PRE-GAME desk** (`pregame.py fixture.json`): for a match not yet played, four house directors pitch three films
    from checked facts only; release plan from the kick-off; `--pick N` writes the treatment. Rule `studio-pregame-desk`.
The whole flow, step by step: `.claude/skills/football-stories-pack-producer/SKILL.md`.

Samples: `samples/aek78*` — THE NIGHT OF SIX (AEK 6–1 Porto, 1978) from the owner's ZIP pack: *the number*, MATCHDAY
POSTER in AEK yellow, doctor 100/100, three Shorts with three hook kinds.
Sample: `samples/cel_minute.py` — the same Celtic 2017 final as the countdown film, retold as *one minute,
stretched* in the MATCHDAY POSTER look (doctor 100/100).
