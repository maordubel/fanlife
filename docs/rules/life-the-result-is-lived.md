# LIFE: the result is lived, never announced (30.11.2026)

The owner: "I still know the match result in advance. That is wrong. The player must feel a matchday: not know the result, live it."

1. `lib/life/hood/spoiler.ts` is the only way a screen of the hood reads a night's score or title. `knows()` gives none, sides, live or result; `view()` strips result, title and slate result until the chapter is done. The row's `title` is a scoreline, so it counts as the result. Before the night: the date and the two sides, nothing more (the accept banner and the HUD kicker included).
2. `lib/life/hood/liveMatch.ts` turns the archive row into a deterministic timeline on a compressed clock (240 s). Every goal the row records, ours and theirs, is an event, and so are half-time and the whistle; a 0-0 night is lived too. The timeline ends exactly on the row's score.
3. Never invented: a scorer only when `detail.scorers` lists all of our goals, a minute only when recorded, and a goal against never has either. A running score is printed only when one side has all the goals; otherwise the tally is dropped and the score first appears at the whistle. Half-time carries a score only when it is known.
4. Every way of knowing (seen, heard, radio, the kiosk's set, the counter at work, late) reads the same timeline, in its own voice (`hood.md.*` words); the radio, the set and the counter say a goal only once the clock has reached it. The roar cue is for our goals only.
5. A guard test (`tests/life-hood-spoiler.test.ts`) fails if a component of the hood reads a night outside the gate.
