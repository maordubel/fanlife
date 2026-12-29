# LIFE: the match goes on

Owner, 27.12.2026: "The whole experience of the match, the arrival, the stand, the result, what the result does, the talk with friends about the match, the effect of football is hardly felt in our story. And it is the most important thing."

**What was wrong.** The small chapters of a matchday (kick-off, the goal, half-time, the last whistle, the way out) are minutes of one match. After each of them he was put back at his front door, and the next minute of the same match was offered to him in the street, a mile away.

**The rule.**

1. **One match is one stay.** When a small moment ends in the stand and the next one the story offers belongs to the same matchday and comes later in it, he stays where he stands. `story/next-up.ts → nextUp` decides; `HoodHost` keeps it in `upRef`.
2. **The clock goes forward, never back.** The glass says how far the match has gone (the minute, half-time, after the whistle), never how it stands.
3. **He sees before he hears.** The picture first, then the one who stands beside him speaks. What is said about a whistle is said after that whistle (`hearsFrom`).
4. **No step is asked twice.** A step he has behind him (the gate) is behind him (`stepsBehind`). A step that is under the stand, such as the counter, is still walked.
5. **Nothing lies over it.** While a moment of the match is on, the glass offers no other thing to do, no other person's errand and no name of a town.
6. **The match ends once.** After the last whistle the way out is the way home. What belongs to another day is never said in the stand.
7. **He sees it out.** When the last thing the afternoon asks of him is behind him and the match is not over, the rest of it is seen: the evening over the grass, the whistle, out through the passage with whoever he came with (`restOf`, film `match-rest`). Only then his street, at that hour. It never says how the match ended. One who walks out early has walked out, and sees none of it.
8. **One match, one clock.** The hour on the wall follows the minute on the glass while he is in it (`matchHour`), and however long he plays, the match is at the second it asks him at, never past it, and a whistle that is not part of his moment waits (`busySec`). Whatever way he says yes by, the counter under the stand too, the match goes on from where it is (`handedOn`): it is never seen earlier than he left it, and no whistle is blown twice. The evening he comes home from a match is that match's: no other great night begins in it.
9. **The morning he plays is one morning.** The bench, the first ball, the same run, the last job and the shirt (`HIS_MATCH`) are one match of the boys: no day goes by inside it, no hour is waited for, nobody comes between, and the clock never leaves the morning (`NOON_HOLD`). Each of its questions is asked over its own picture on the grass (`team-turns.ts`) and each answer is done in it. Whoever speaks to him in it is on the grass with him (`ON_THE_GRASS`, `district/grass.ts`; he is moved there when nobody can see it, and at once when the street is opened again in the middle of it) and says his own line in his own name and body: the coach is the coach, never whoever walks with him that day and never the man of the kiosk who holds the chapter in the data. A game of it is played in the morning's light, and nothing offers him another game or tomorrow in the middle of it.
10. **The same in every club.** The chain is data of the story (`SLICES`, the director), never of a club.

Guard: `tests/life-match-goes-on.test.ts`, `tests/life-his-match.test.ts`.
