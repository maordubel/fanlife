# LIFE: the mini-games' one hand (waves 0 and 1, 23.12.2026)

Owner, 23.12.2026: order the mini-games, use the engine that exists, make each one a real game with its own feel ("not boring click games"), tie each to the story, merge the ones that repeat, and let the café play Royal Rumble. He approved the plan (28 rounds to 12) and waves 0 and 1.

1. **One game per idea.** The run to the bus is `lib/life/hood/acts3d/run.ts`; every game with a ball at his feet is `lib/life/hood/acts3d/kick.ts` (`street-football`, `first-touch`, `penalty-wall`, `tile-flick`). The crew rounds `wall`, `bus` and `cup` are gone: painting is Street Tags (`SprayWall`), the bus is the run. A new ball or running game is a variant there, never a new screen.
2. **A person asks.** A side round is offered by the friend himself, in his words, only where it fits the act, the age and the place (`story/crew-offers.ts`). No button in a corner of the glass. A refusal is one line and he does not ask again that day.
3. **The hand does the thing.** The ball flies the line the finger drew; a sprint is a button held. One line of instruction at a time, one big button whose ring is the breath or the power, the meter in the world beside what it measures (his breath at his shoulder), a sound and a buzz on every hit.
4. **The friend answers what you did.** `Act3dDef.say` gives a line and who says it; `ActWorld` puts it over his head. A line is chosen by the play (the same corner twice, a feint that worked), never at random.
5. **No clock unless the story has one.** The bus leaves, so the run has one. The yard counts balls. The last three are the hard ones.
6. **A partial is a memory.** Going back for the friend and missing the bus is a good ending (`crew:run:back`, read back years later in `remember.ts`). A miss in the yard gives him his turn, and a save gives the ball back.
7. **Every act keeps a way without drawing**: the tap way, held buttons, the keyboard (arrows, Space, Enter). The tap way goes back for the friend too.
8. **The café's table** (`rumbleTable.ts`, `CafeTable`): Gate 9 itself, opened by sitting down at the table, always against the same friend. It pays once a story day and the record counts every game; the score is chalked on the café's board (`slate.ts`). `?year=` keeps both sides to men whose sourced first year had come (`poolOfYear`); before a whole table can be dealt (`rumbleFrom`) the older lot have it.

Tests: `tests/life-acts3d.test.ts`, `tests/life-cafe-table.test.ts`, `tests/life-crew-offers.test.ts`; in a browser, checks 6b to 6d of `scripts/qa/life-playtest.mjs`.

A mini-game in the district is staged where its whole way is open (`anchorInCity`, `LANE`): on his spot if there is room, else at the nearest mark on the streets round him. Green checks did not see a goal behind a house front; the shots did. Look at the playtest's pictures before a merge (`tests/life-act-stage.test.ts`).
