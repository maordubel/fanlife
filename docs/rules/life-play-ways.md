## LIFE: a way is played, and a clock needs a story reason (30.11.2026)

Owner, 30.11.2026: understand every mission, fill the holes in the play. The mission audit found 83 of 139 ways ran against a default 150-second clock and 54% were walk-and-fetch.

1. **No default clock.** `challengeFor` returns the row of `story/challenge/table.ts` or nothing. A clock is on the HUD only where a row names the story's own deadline (kick-off for a child on an errand, the kiosk shutting, the bell). A skill way, a talk and a walk beside somebody are never timed. `clockOf` is the one reader of a challenge's clock.
2. **PLAY is a challenge kind.** `{kind: 'play', skill, at, who?}` has no clock by type. Its skills are PACE (`lib/life/hood/pace.ts`: walking somebody's speed, the hand at a crossing, stopping where they point), HOLD (`lib/life/hood/hold.ts`: a steady hand against a wind that can be read) and the street's own skills (aim, tune, eye, count, trip).
3. **A partial is a memory, never a loss.** A play ends `clean`, `part` or `skipped` (nothing to play tonight: clean). `PLAY_PART` holds only flags and smaller bonds: no reputation, bond or money ever goes down, and a play is never a slip. Its words are `story.play.<mission>.<way>.clean|part`.
4. **The host answers.** `tickChallenge` / `feelStep` hand back the play to open (`ask`); the host puts the glass up and reports with `playDone`. Until a skill has its glass, the way ends clean. The test's thumb is `playBot` (careful: clean, careless: partial).
5. Every main mission keeps two ways that are always open, and every way still converges on the mission's one last step.

Tests: `tests/life-hood-play.test.ts`, `tests/life-hood-challenge.test.ts`.
