# Studio reference films

Owner, 28.11.2026: "produce it yourself, the best way you know… as a standard of work for the studio."

- A reference film is a script plus its dossier in `scripts/football-stories/studio/dossiers/<name>.script.json` and `<name>.json`. The dossier holds what the archive lacks (finals' goals and minutes, records, where and why), every claim with an https source; where sources disagree it says so and the film states neither.
- A job makes one when its notes carry the line `script | <name>`. The desk accepts that line; the pipeline loads the script and its dossier and holds it to every gate a written script meets (validate_script, the three hook options, the story judge). Nothing is relaxed for a hand-written script.
- Before committing one, run `python -m studio.lab.reference_check <name> <club> <season> <minutes>` from `scripts/football-stories`: no errors, judge pass. `studio/tests/test_reference_films.py` keeps all of them green.
- The standard they set: open cold on the decisive minute with the result withheld; every chapter is one change and ends on what comes next; every match told with its score; every number from a claim; no weather, no mood of a stand, no opinion that no source holds.
- Lessons that changed the engine in the same round: a European final the archive left without a stage is inferred (a single late-May match after two legs); a tie turned in its last minutes ranks as a comeback; one club under two spellings is one opponent; the judge reads spoken scores ("one nil").
