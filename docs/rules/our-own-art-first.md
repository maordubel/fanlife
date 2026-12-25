# Our own things first: the Drive, FAN LIFE, THE WORKER (owner, 25.12.2026)

Owner: *"Always know to use the right objects and inspirations from my Drive, from FAN LIFE's repository and from THE WORKER's. Make it a rule for every piece of work on the project."*

It applies to every picture, object, sound, room, film, card and page, in the game and outside it. It comes before `import-first` (the outside world) and before drawing anything new.

## 1. Where to look, in this order
1. **The owner's Drive**, by its tagged index: `docs/fanlife/drive-library/index.json` (`files[]`: name, path, kind, subjects, labels, status, rights; refreshed every day) and `tags.json`. Search the subject, then **look at the picture itself** before choosing it: a name is not a picture.
2. **This repository**: `public/life/**` (art, games, cloth, music, voice), `docs/life/props.md`, `public/brand/**`, `lib/kit`, THE ALBUM.
3. **THE WORKER** (read only): its art, its rooms, its objects, its words. `docs/life/WORKER-ART-CATALOG.md`, `places-from-the-worker.md`, `cast-from-the-worker.md`.

Only when none of the three has it is a thing drawn or imported, and then **in the hand of the nearest one we own**.

## 2. How a thing is taken
- By its Drive **id**, in a script that can be run again (`scripts/life/paper/drive.py` is the pattern): fetch, cut, one treatment for the whole set, so pieces of ten packs read as one hand.
- What was one club's colour in the source becomes a **mask filled with the playing club's colour**; never a rival's colour, never yellow on Hapoel Tel Aviv's surfaces.
- Only files the index marks as ours or free to use. Nothing from a folder called private or under review, nothing with a real person's face or a third party's logo, nothing personal of the owner's.
- Every file under `public/` has its row in `content/manual/asset-provenance.json`.

## 3. How it is shown
The pull request names **what was taken from where**, and what was looked for and not found (that list is the next request to the owner for art).
