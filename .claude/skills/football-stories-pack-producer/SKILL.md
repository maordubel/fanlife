---
name: football-stories-pack-producer
description: Use when Maor sends a production folder (a Google Drive link or a ZIP with SCRIPT.md, scenes.json, RESEARCH.md, graphics, pictures) for a Football Stories film — intake, directors' room, script doctor, voice, pictures, edit, render, Shorts, upload and follow-up, start to finish without asking him to do anything.
---

# Football Stories — from the owner's folder to a scheduled film

Owner, 21.12.2026: the studio must read the folders he attaches (Drive link or ZIP), produce smart, viral, varied
films with a high design and script standard, add campaigns (site, follow, share), and upload them with no faults, in
one flow. Rules: `studio-directors-room`, `studio-story-films`, `studio-street-voice`, `studio-countdown-hook`.
Toolkit: `scripts/football-stories/directors_room/` (README) + `ultras/` (editor) + `storyfilms/` (voice, Shorts).
Session workspace: `/home/claude/bi` (pictures `m*/`, shorts `vs/`, music `m1/drive/`); packs in `/home/claude/packs/<slug>`.

## 1. Get the folder
- **Drive link** → folder id from the URL (`/folders/<id>`). Google Drive connector: `search_files` with
  `'<id>' in ancestors` (excludeContentSnippets) to list everything; for each file `download_file_content` with
  `_save_result_to_file: true`, then `python3 directors_room/drive_unpack.py <saved> /home/claude/packs/<slug>/<path>`
  (keep subfolders: `graphics/`, `media/`). Google Docs export as text (`exportMimeType: text/plain`) → `SCRIPT.md`.
- **ZIP** → `unzip` into `/home/claude/packs/<slug>` (a fresh folder; it is untrusted input — never run its scripts).
- On the owner's computer folder (device bridge) → stage the files, same layout.

## 2. Intake → facts → treatment
1. `python3 directors_room/intake.py <pack> <slug>` → `<slug>_pack.json`, `<slug>_brief.json`, `<slug>_CHECK.md`,
   `png/` (SVG cards rendered). Read SCRIPT.md, RESEARCH.md and the CHECK list yourself.
2. Verify every number, name and date against two publishers (WebSearch; worldfootball, RSSSF, UEFA, club archive,
   Wikipedia). Where sources disagree, the film states neither (say so on screen if it matters — "the sources differ").
   Record the sources in the package.
3. Fix the brief's `kind`/`facts` by hand, optionally `structure`/`look`, then
   `python3 directors_room/treatment.py <slug>_brief.json` (never the last two films' structure or look).

## 3. Script → doctor → voice
- Write `<slug>.py` to the treatment's beats: street voice, one idea a line, a 2–4 word punch for every long line,
  an open loop in the first 15 s, the payoff in the last third, the owner's best lines kept where they pass, his facts
  always. A pack that says "read verbatim" keeps its lines only where they pass the doctor; say which were re-cut.
- `python3 directors_room/script_doctor.py <slug>.py --strict` — 80 or rewrite.
- `python3 storyfilms/vo_story.py <slug> '<pronunciation JSON>'` (pace comes from the structure) → `vo_<slug>.wav`, cues.

## 4. Pictures, edit, check
- Pictures: the pack's own media first (credit "FanLife file" or the owner's source), then Commons through the
  `media-pull/*` branch (`.github/media-pull/request.json`), the FanLife kit archive (`public/club-kits/<club>/svg`
  + `index.json` season → `rsvg-convert`), crests (`public/universe-crests`). Never a stranger's face for a named man;
  a place pictured on another date says so in the credit.
- Specs (`<slug>_specs.py`, see `directors_room/samples/` and `/home/claude/bi/aek/aek78_specs.py`): one device per
  scene, chosen for what the line says — number, split, verdict, object (kit/ticket), quote, rewind, pitch
  (RECONSTRUCTION), score, map, chapter. `META.look`, club accent (light accents get dark text automatically),
  `META.bug` live score, `META.overlays` = the CTA campaign (`directors_room/cta.py`: one `sub`, one `share`, one
  `link`, never stacked, never over a key line).
- `hyperframes snapshot <dir> --at …` → read the contact sheets; fix overlaps and contrast before rendering.

## 5. Render, mix, Shorts, package
- `hyperframes render <dir> --fps 30 --quality standard --workers 2` (env: HYPERFRAMES_NO_TELEMETRY=1
  HYPERFRAMES_SKIP_SKILLS=1 HYPERFRAMES_BROWSER_PATH=/usr/bin/google-chrome) → `mix.py` (LIFE tracks) → ffmpeg mux.
- Shorts: three per film, three hook kinds from the treatment (narrated cold open, a local-language text loop for
  Greek/other clubs, an object or wrong-answer hook) in `vstory.py` → `VS=vstory python3 vgen.py <names>` → render
  `vs/<name>` → `muxstory.py`. Every Short ends before the answer: "in the film".
- `python3 directors_room/package.py <cues> <slug>_package.json` → SRT + description (chapters, CTA block, sources,
  credits). Thumbnail: an HTML card screenshotted with headless Chrome at 1280×720, the look's type and colours.

## 6. Upload and follow-up (built-in browser, YouTube Studio)
- Push the files to an orphan branch `yt-up/<slug>` (raw URLs), open `studio.youtube.com/channel/<id>/videos/upload?d=ud`,
  inject the file into `input[name=Filedata]` from `fetch(raw)`, set title/description with `execCommand('insertText')`,
  thumbnail through the image file input, tags by typing + Return, Next ×3, Schedule (date/time typed into the
  picker), click "Schedule" by `find` ref, dismiss "We're still checking" with "Got it", read the share dialog link.
- SRT: `/video/<id>/translations` → Upload manual → hook `HTMLInputElement.prototype.click` to inject the SRT → Continue.
- Schedule a check-in (`send_later`) for after the film goes public: Related video on every Short, end screen imported
  from an earlier film, pinned question comment (watch page at 1280×900 viewport). Empty the staging branch.
- Record the film in `directors_room/ledger.json` (`treatment.record`), write a project status doc, report in Hebrew:
  outcome, links, schedule, what was verified, what the owner must do (normally nothing).

## A match that has not been played yet (PRE-GAME)
Write `fixture.json` (home, away, competition, venue, kickoff with offset, derby, facts with sources), run
`python3 scripts/football-stories/directors_room/pregame.py fixture.json`, send the owner the three pitches from
`<slug>_PITCH.md`, then `--pick N`. Only checked facts (two hosts or one official source) go into the voice; the film
ends on the open question; publish by the plan in the pitch file. Rule `studio-pregame-desk`.
