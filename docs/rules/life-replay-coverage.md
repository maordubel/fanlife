# LIFE · paths and endings are counted by replay, never by multiplying (18.12.2026)

Production audit 18.12.2026 §3.3: the owner's targets are 400+ ways through a life and 12+ endings. They are claimed only from `npm run life:replay` (`scripts/life/audit/replay-coverage.ts`), which plays whole lives through the real director (`nextMissions → accept → resolve`, quiet chapters skipped) and the people's dramas (`dramaFor → dramaChoose`), seeded, with nothing injected (no ending flag, no done list, no lean).

- **Path signature:** the ordered state-changing decisions (mission:way:complication, drama=choice). Waiting, the week's chores, seed and save id are not in it. Careers × identities × routes is never multiplied into a path count.
- **Ending signature:** WHO HE BECAME × WHO CAME (`story/ending.ts`); the answer at the door (tie / hold / give) makes the end card. A different name, score or shirt is not a new ending.
- The report (`docs/life/audit/replay-coverage.json`) carries the counts per club, the endings never reached and a seed that reproduces each ending. `tests/life-replay-coverage.test.ts` holds determinism and that sampled lives finish.
- A target not met is reported with the reason (an unreachable branch is a canon question for the owner), never closed by renaming outcomes.
