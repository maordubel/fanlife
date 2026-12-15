# LIFE: the game plays as the screenplay book's film (owner, 15.12.2026)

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
  - FLASH: the cold open's flashes, which come back on the big night.
- **A cut never takes the controls.** Pointer events pass through it. Only the inset's close and a reel's skip are buttons. Every cut is under 6.5 s, or as long as its voice. Reduced motion holds every frame still.
- **The voices are free and local:** Kokoro-82M (Apache-2.0), made by the Actions job `life-vo.yml` from `scripts/life/vo/lines.json` (`lines.ts`). The file is found by the hash of role and text. No file means the caption only, and nothing waits on a voice. A line with the player's typed name, a sound, or somebody else's quote is never voiced. The score ducks under the voice.
- **Transition videos are made outside the game** by the owner's video chat (brief `claude/life-reels-brief-2026-12-15.md`) into `public/life/reels/` and its `manifest.json`. The game plays a reel slot only when the manifest lists it, and otherwise goes on at once. The slots:
  - `cold-open` and `cold-open-replay`
  - `act-<stage>` and `kiosk-<stage>`
  - `night-<mission>` for every night in `NIGHT_KIND`
  - `way-home-<club>`
- **A reel or a cut never carries a score, a date or a result.** The archive card stays the spoiler gate's. No yellow in Hapoel Tel Aviv's, and no rival colour in any club's.
- Guard: `tests/life-cinema.test.ts`.
