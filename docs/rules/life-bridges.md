# LIFE: bridges, the transitions of a life (owner, 30.11.2026)

The owner: "new, relevant transitions must be created, not only existing ones improved, inspired by THE WORKER's transition films, so the story is whole and flows."

- A bridge is a `Film` of `kind: 'bridge'` in `lib/life/hood/film.ts` (`BRIDGES`): shots are data, each with its `lens` (`crane`, `dolly`, `close`, `long`, `plate`, `match`), drawn by the stage's own film camera and the `Film` glass. No stage object is added for a bridge, so a bridge costs nothing while it is not playing.
- THE WORKER's law is kept: **a bridge is a cut, not a fact.** Its glass carries a year, an age, the town, a decade on a bill; never a side, a score, a scorer, a minute or a result. The walk home is three pictures of one walk and is chosen only by `walkHomeOf` after a night lived to the whistle (rule `life-the-result-is-lived`); it prints nothing.
- At most 8 s, no shot over 2.9 s (a film on paper, one camera and no cut, at most 13 s: `PAPER_MAX`; every line on it stands 0.6 s after its last letter, before the lens leaves), skippable anywhere (the film's own Skip, Escape). With reduced motion the same shots are held frames (`FilmWorld.still`): a cut, no move, no sound cue.
- A `match` shot is the same frame as an earlier one with one thing changed. The age jump's body and street bills turn under the shot marked `turn` (the host sets the old age when the film opens and the new one at the mark, or when it is skipped).
- The story asks, the street answers: triggers push to the host's queue (`bridgeQ`) and a bridge plays when he is back in the street. Pure deciders live beside the data: `bridgeForAge`, `bridgeForDay`, `walkHomeOf`.
- Guard: `tests/life-hood-film-bridges.test.ts` (words exist and cannot carry a score, the skip, the reduced variant, lengths, the match cuts, the goal film taken along the barrier).
