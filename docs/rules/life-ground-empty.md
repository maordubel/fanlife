# LIFE: people in the ground only when there is a match

The stadium has a crowd only during a match, never always (owner, 23.12.2026).

- **One answer.** `lib/life/hood/groundDay.ts → groundFull`: the gates fill at 16:00 of a match day and are empty again at 21:45; a live match or a film set on the terraces counts as a match. The crowd's sound and the picture read the same function.
- **Empty means empty.** No people on his steps, none on the far stands, no flags, no painted sheets, no shells and paper, nobody warming up. The banks in code are drawn as bare concrete or folded seats.
- The building, its boards and its grass never change with the day.

Held by `tests/life-ground-day.test.ts`.

The same holds outside: the knot of supporters at the gate stands there only when the ground is full (`lib/life/hood/crews.ts`).
