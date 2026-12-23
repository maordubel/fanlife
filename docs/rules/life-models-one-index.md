# Rule · LIFE has one index of its 3D models, and a scene looks there first

Owner, 23.12.2026: sort every 3D element we made, so one element serves many places, the game keeps one look, and no work is done twice.

1. The index is `lib/life/models/index.json` (read by `docs/life/models.md`, asked by `lib/life/models/index.ts → findModels`). It is written from the files by `node scripts/life/models/index.mjs`: size, triangles, years, club, source, and the code that already uses each one.
2. Before a model is made, bought or generated, ask the index by word, year and club. A new one is made only when it answers with nothing that fits.
3. A new or changed model enters the index in the same pull request, with words a scene would ask for (`scripts/life/models/curated.json`), its years, and a record in `content/manual/asset-provenance.json`. A body or a street model also brings its phone copy (`life-phone-is-the-judge.md`).
4. A model that belongs to one club's story says so, and never answers for another club.

Test: `tests/life-models.test.ts`.
