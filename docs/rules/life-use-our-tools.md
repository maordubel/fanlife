# LIFE: every job goes through our own crew and tools (owner, 23.12.2026)

The owner: "I have said it tens of times: in every action know how to use our tools. Work with the director, with the scripts, with the editor, with HyperFrames, with VOX, with the existing engine, with our graphics. Do not miss my instructions."

Before a mission, a mini-game, a film or a screen is made, each of these is opened, and the report says what it gave, or why it did not fit:

| The tool | Where | What it decides |
|---|---|---|
| The director | `life-direction-craft`, `lib/life/hood/cinema/families.ts`, `story/direction.ts` | the hook, the family of the film, one transition and never two |
| The scripts | "LIFE, The Films" (skill `life-to-film`), `docs/life/master`, skill `life-screenplay-scene` | who, why now, what is at stake, the line |
| The editor | `editing-language`, `lib/life/hood/acts3d/film.ts` (`TEMPO`, `entryFilm`) | the length of a shot: every cut on a beat of the track that plays |
| VOX | `studio-vox-pass` | one idea a shot and its own few words, landed on the cut, then dead still |
| HyperFrames | skill `hyperframes` (`references/motion.md`) | how a thing arrives and leaves. Its videos are for what goes out of the game (posts, trailers); inside LIFE a film is the live engine (`life-films-live`) |
| The engine | `lib/life/rush-render`, `acts3d` | the only engine |
| Our graphics | `docs/life/models.md`, THE WORKER's art, the owner's music and recordings | looked through before anything new is made |

Held for the mini-games by `tests/life-act-film.test.ts`.
