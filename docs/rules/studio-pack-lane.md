# Studio: the pack lane — the owner's script is the film

Owner, 22.12.2026, after the studio turned his Atalanta–Valencia 2020 pack into a 2-minute house script: "no reference to the script I put in Google Drive, no correct use of pictures, no generated pictures, no original atmosphere, slow and boring."

- A film job whose Drive folder (or upload) holds a production pack — SCRIPT.md with `**Voiceover:**` blocks, or scenes.json with `voiceover` fields — is made by `scripts/football-stories/packfilm`, never by the writers. `studio/worker.py` checks `packfilm.produce.detect` before `pipeline.run`.
- His words are spoken verbatim and in his order (qa.json check "owner's script spoken verbatim"; tests `studio/tests/test_packfilm.py`). The director only cuts: one or two sentences a shot (about 20 cuts a minute), a number said aloud becomes a number device, a score becomes the scoreboard with both crests, his last line is the bookend card.
- Pictures: his own photos first; every other shot is a PAPER THEATRE plate (`packfilm/plates.py`, Blender via pip `bpy` on Python 3.13) rendered for the film in the club's colours. Plates are places and silhouettes — never a crest, a kit design or a real person's likeness; credited "Illustration: FanLife paper theatre (Blender) · not an archive photograph".
- Sound: `packfilm/score.py` writes an original score (felt piano, pulse where the story turns) and the ball strikes, nets and whistles; no crowd roar unless the pack asks.
- The look is the directors' room `papercut` (PAPER THEATRE); the structure `owner_cut`.
- The blender-skills set (github.com/arjun988/blender-skills, MIT) is installed in `.claude/skills` for plate work; `asset-optimization` is renamed `blender-asset-optimization` to keep the existing skill.
