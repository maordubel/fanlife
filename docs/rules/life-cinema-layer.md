# LIFE: the game plays as the screenplay book's film (owner, 15.12.2026)

> Since 27.12.2026 the films that are shown are listed in `life-films-shown.md`; the old staged and street transition films no longer play.

The owner: "take the game's full script and, through the film script we made, give the game the film's atmosphere … think as a gamer who lives a film while he plays." Then: "you make the game the experience; a parallel chat makes the transition videos."

- **The screenplay book** "LIFE — The Films" (skill `life-to-film`) is the game's edit list. The game is braided from the same five films: Forrest Gump (the object, the narrator), City of God (chapters, freeze frames, flashes), Trainspotting (the rush), The Last Dance (the record, the inset), I Swear (warmth, a laugh before sentiment).
- **The cinema layer** (`lib/life/hood/cinema`, `components/clubs/life/hood/CinemaLayer.tsx`) gives every mission of every club the same beats:
  - MEET: a freeze frame with a name the first time a person speaks to him.
  - CHAPTER: a spine chapter's card, in place of the accepted banner.
  - ACT: a mini-game's cut, one of five families.
  - TURN and KEEP: the narrator's voice at the complication and the aftermath, in the first person.
  - HEAD: a documentary inset with the person today, after a spine chapter or a real night. A lost night gets the words of a lost night.
  - ROAD: a road's title, the first time he steps on it.
  - STAGE: an act of the life's title and the narrator's opening.
- **A cut never takes the controls.** Pointer events pass through it. Only the inset's close is a button. Every cut is under 6.5 s, or as long as its voice. Reduced motion holds every frame still.
- **The voices are free and local:** Kokoro-82M (Apache-2.0), made by the Actions job `life-vo.yml` from `scripts/life/vo/lines.json` (`lines.ts`). The file is found by the hash of role and text. No file means the caption only, and nothing waits on a voice. A line with the player's typed name, a sound, or somebody else's quote is never voiced. The score ducks under the voice.
- **No transition videos** (owner, 22.12.2026, rule life-films-live): the reel slots are gone, every picture is the live one.
- **A cut never carries a score, a date or a result.** The archive card stays the spoiler gate's. No yellow in Hapoel Tel Aviv's, and no rival colour in any club's.
- Guard: `tests/life-cinema.test.ts`.
