## LIFE: a way is played, and a clock needs a story reason (30.11.2026)

Owner, 30.11.2026: understand every mission, fill the holes in the play. The mission audit found 83 of 139 ways ran against a default 150-second clock and 54% were walk-and-fetch.

1. **No default clock.** `challengeFor` returns the row of `story/challenge/table.ts` or nothing. A clock is on the HUD only where a row names the story's own deadline (kick-off for a child on an errand, the kiosk shutting, the bell). A skill way, a talk and a walk beside somebody are never timed. `clockOf` is the one reader of a challenge's clock.
2. **PLAY is a challenge kind.** `{kind: 'play', skill, at, who?}` has no clock by type. Its skills are PACE (`lib/life/hood/pace.ts`: walking somebody's speed, the hand at a crossing, stopping where they point), HOLD (`lib/life/hood/hold.ts`: a steady hand against a wind that can be read) and the street's own skills (aim, tune, eye, count, trip).
3. **A partial is a memory, never a loss.** A play ends `clean`, `part` or `skipped` (nothing to play tonight: clean). `PLAY_PART` holds only flags and smaller bonds: no reputation, bond or money ever goes down, and a play is never a slip. Its words are `story.play.<mission>.<way>.clean|part`.
4. **One glass, in the game and in the test.** `lib/life/hood/playGlass.ts` hosts all seven skills on the machines that already exist (pace, hold, the aim, `tune.ts`, `display.ts`, `shirtEye.ts`, `trip.ts`). `feelStep` hands back the play to open (`ask`); `HoodHost` and the playthrough both start the glass, step it with the street and report with `playDone`. Aim, the dial and the count move the street's own skill bar; `PlayGlass.tsx` is a strip above the thumbs on a phone and a card at the side at a desk, never a wall.
5. **Never clean without playing.** A glass left, or one nobody answered for, is a partial. Only a club with too few shirts on file skips the eye. Anything but a walk is played standing; a walk ends where they arrive, or as it stands when the mission's last step comes first.
6. **A matchday street is never empty.** Every knot of singers he walks past is heard once (`SONG_NEAR`), whether or not he stops: with the default clock gone, this is what the walk to the ground has in it.
7. Every main mission keeps two ways that are always open, and every way still converges on the mission's one last step.

Tests: `tests/life-hood-play.test.ts`, `tests/life-hood-challenge.test.ts`.
