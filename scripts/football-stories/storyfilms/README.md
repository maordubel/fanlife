# Story films — the countdown method for single-night Football Stories films

The ULTRAS countdown language (`../ultras/`, rule `studio-countdown-hook`) is now the house method for every
Football Stories film, not only the series. A story film is one night told as an unfinished countdown, in the club's
own colours, from an owner handoff pack or a brief. First two: **The Day Athens Turned Green** (Panathinaikos 4–0
Olympiacos, Greek Cup final 1986) and **90 Minutes From Immortality** (Celtic 2–1 Aberdeen, Scottish Cup final 2017).

## Pipeline (session workspace `/home/claude/bi`)
0. **Directors' room first** (`../directors_room/`, rule `studio-directors-room`): brief → treatment picks the
   structure and look (countdown is one of twelve), three hooks, a beat sheet; the script doctor gates the voice.
1. **Pack → draft**: `python3 pack_import.py <pack> <slug> [--steps N]` reads the owner's `scenes.json` (both pack
   shapes) and writes `<slug>.py` (a SCENES draft with the countdown slots) and `<slug>_CHECK.md` (every number and
   name to verify against two publishers, plus warnings: "derby", imagined details, quotes, rights notes).
2. **Cut the script** (`pao.py`, `cel.py`): street voice, one idea a line; cold open on the record's own clock
   (goals 4·3·2, or 90'·87'·88'·89'·90'), freeze, a question card, N steps counted down (`chN`), a "two steps left"
   card, a bookend that returns to the frozen number, and a CTA question the audience answers in one line.
3. **Voice**: `python3 vo_story.py <slug> '<pronunciation map JSON>'` → `vo_<slug>.wav` + `<slug>_cues.json`
   (Kokoro bm_george, en-GB; one number per second in the cold open; longer breaths on the key beats).
4. **Pictures**: `media-pull/*` branch with `.github/media-pull/request.json` — Commons queries per slot, plus
   `_urls` for pictures the owner points at (press archive) — then `git archive` of `media-pull-out/*`.
   `spec_kit.P` takes `m<N>` (Commons, credited automatically), `url:<id>` (owner-pointed archive, credited with its
   source, watermark kept) and `file:<path>` (the owner's own files).
5. **Specs** (`pao_specs.py`, `cel_specs.py`) → `../ultras/gen.py`: `META.accent` + `META.root` + `META.gold` set the
   club palette (no rival colour on the club's surfaces; the opponent's colour only on the opponent's beats),
   `META.countdown.n` sets the number of steps (4 goals → 4). Score cards carry both crests.
5b. **Editing devices** (`../ultras/devices.py`, 21.12.2026): `type: 'pitch'` draws the key move on a paper half
   pitch (ball paths drawn on the spoken line, players as dots, a save ring, the net filling, a tag), always stamped
   RECONSTRUCTION · NOT MATCH FOOTAGE, never with movement the narration does not state; `META.bug` keeps a live score
   bug under the logo that changes on the spoken line (with an offset when the goal lands later in the line);
   chapter cards open on a torn paper band; a fixed print-grain layer sits over the whole film (`META.grain`).
   Use a pitch where the story has a move worth seeing (a corner, a penalty and its rebound, a run) instead of
   repeating the one archive photo.
6. **Check frames before rendering**: `hyperframes snapshot <dir> --at …` and read the contact sheets.
7. **Render** 1920×1080 → `mix.py` (LIFE soundtrack per chapter, ducked under the voice) → mux.
8. **Shorts** (`vstory.py` → `../ultras/vgen.py`, `VS=vstory`): two per film — one is the film's own narrated cold
   open, one a text open loop (Greek for Greek clubs); both stop before the answer: "No.1 is in the film".
9. **Upload**: Studio upload, chapters + sources in the description, Related video on each Short = the film, end
   screen imported from the previous episode, English SRT, a pinned question comment.
