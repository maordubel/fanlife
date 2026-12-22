# The PRE-GAME desk: directors pitch, the owner picks (22.12.2026)

**Decision (owner, 22.12.2026, verbatim):** "תשדרג בסטודיו שלנו את המערכת ה'הקדמות למפגשים קרובים' ולייצר במאי שמציעים לי ומכינים בצורה חכמה יפה ומרשימה סרטוני PRE GAME חכמים, מדוייקים ומהנים."

**What:** `scripts/football-stories/directors_room/pregame.py fixture.json` writes `<slug>_PITCH.md`: three pitches from three of four house directors (THE ARCHIVIST, THE TERRACE, THE ANALYST, THE CLOCKMAKER), each with a logline, look, length, three hooks, a timed beat sheet and the facts it stands on; the release plan measured back from the kick-off; the laws; the checked facts and the facts still to research. `--pick N` writes the treatment and the script skeleton through `treatment.write`.

**Why each part:**
- **Fact gate.** A pre-game film is watched by both sets of supporters before the match; one wrong score loses both. A fact reaches a pitch only with two sources on two hosts, or one official source. Everything else is listed, never used. (The first derby pack had the 1983 final's winner wrong; the gate exists so that cannot reach the voice.)
- **The open question.** A pre-game film never predicts the result. It ends on the question, a poll or the comment line.
- **The plan from the kick-off.** Film at T-72h (20:00 Athens), Shorts at T-48h and T-24h with hooks #2 and #3, a match-day Short at T-6h; a slot already passed moves to the next hour, never vanishes. The hub moments are named (`before_round`, `derby_only`, `kickoff_live`, `go_deeper`) so the links can be built with `createHandoff` and measured.
- **The word.** "Derby" only when `studio/derby.py` says one city; otherwise "rivalry".
- **No repeat.** A ledger entry may carry `pregame: <pitch id>`; the same pitch shape is not offered twice running.

**Sample:** `samples/derby2026_fixture.json` (Hapoel v Maccabi Tel Aviv, State Cup, 27.12.2026), the film it led to `samples/derby2026.py` (RED. YELLOW. ONE CITY.). Tests: `studio/tests/test_pregame.py`.
