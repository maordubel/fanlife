# LIFE: bridges, the transitions of a life (owner, 30.11.2026)

The owner: "new, relevant transitions must be created, not only existing ones improved, inspired by THE WORKER's transition films, so the story is whole and flows."

- A bridge is a `Film` of `kind: 'bridge'` in `lib/life/hood/film.ts` (`BRIDGES`): shots are data, each with its `lens` (`crane`, `dolly`, `close`, `long`, `plate`, `match`), drawn by the stage's own film camera and the `Film` glass. No stage object is added for a bridge, so a bridge costs nothing while it is not playing.
- THE WORKER's law is kept: **a bridge is a cut, not a fact.** Its glass carries a year, an age, the town; never a side, a score, a scorer, a minute or a result. The walk home is three pictures of one walk and is chosen only by `walkHomeOf` after a night lived to the whistle (rule `life-the-result-is-lived`); it prints nothing.
- At most 8 s, no shot over 2.9 s (a film on paper, one camera and no cut, at most 13 s: `PAPER_MAX`; every line on it stands 0.6 s after its last letter, before the lens leaves), skippable anywhere (the film's own Skip, Escape). With reduced motion the same shots are held frames (`FilmWorld.still`): a cut, no move, no sound cue.
- A `match` shot is the same frame as an earlier one with one thing changed. The age jump's body and street bills turn under the shot marked `turn` (the host sets the old age when the film opens and the new one at the mark, or when it is skipped).
- The story asks, the street answers: triggers push to the host's queue (`bridgeQ`) and a bridge plays when he is back in the street. Pure deciders live beside the data: `bridgeForAge`, `bridgeForDay`, `walkHomeOf`.
- Guard: `tests/life-hood-film-bridges.test.ts` (words exist and cannot carry a score, the skip, the reduced variant, lengths, the match cuts, the goal film taken along the barrier).

## No film twice, none at the wrong moment, all of them his (owner, 25.12.2026)

"No films twice, no films that jump in at the wrong time, always the newest graphics and the newest clothing, and everything always in step with the player's real game and his save."

1. **One at a time, in order.** The walk to the ground, then the ticket in his hand; the gate and the barrier are not two films in a row (`BRIDGE_GAP`). While the film of his new year waits, nothing else is shown at the new age.
2. **A film never closes a game.** The goal's film and the kick-off wait until the game in his hands is over.
3. **The hour holds.** Kick-off only when the ground fills. A film of a morning that a talk asked for waits for his room in the morning, that day, or is not shown.
4. **He wears what he has on.** A night staged as a film dresses him from the street (season, shop, name on the back); the team wears its shirt of that year.
5. **What waits is in the save.** The year and its film are written in one save; the walk home and the first shirt in the street are kept until their day has gone (`BRIDGE_NEXT`).

Held by `tests/life-hood-film-queue.test.ts`.

## No leftovers of the older films (owner, 25.12.2026)

"Make sure nothing is left of old films that are no longer relevant."

1. **A year turns on its own paper film or on its card.** An age with no film of the 27 (or with one that is not true of this life) has none. The older crane (`age-jump`) and scarf (`same-scarf`) were deleted, with their words and recordings (owner, 25.12.2026), and an old save that still holds one opens without it.
2. **A film never brings back what was never shown.** The six flashes on the big night belonged to a cold open no life sees any more; they were deleted too.
