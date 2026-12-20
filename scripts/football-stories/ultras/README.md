# ULTRAS series toolkit (session pipeline)

The ULTRAS documentary series ("From the Concrete to the Barricades") is built from these files in a session workspace
(`/home/claude/bi`): narration script `epN.py` → Kokoro voice `vo_epN.py` (cues JSON) → scene specs `epN_specs.py` →
`gen.py` (one HyperFrames page) → render → `mix.py` (LIFE soundtrack per chapter, ducked under the voice) → mux.
Shorts: `vultras34.py` (beats) → `vgen.py` (native 1080×1920 page) → render → music (+ the episode's own narration).

## The countdown language (owner, 17.12.2026)
- **Unfinished countdown cold open** (`gen.s_clock`): one big number per spoken line ("Kick-off in ten… three"),
  a draining bar, and a stamp when it freezes before zero. The bookend returns to the frozen number.
- **Five steps, counted down**: chapters are numbered 05 → 01; `META.countdown` draws a HUD (05 04 03 02 ?) that
  lights the current step and keeps No.1 locked as "?" until its chapter. A "two steps left" card at the middle.
- **Question card** before 0:40 with the countdown strip (`spec_kit.CD`).
- **Shorts**: `count=` beats (with `ctimes` to sit on the narration) freeze before the end and send the viewer to
  "No.1 is in the episode" — an open loop, never the answer.
- Latin-ext faces (Anton, Archivo, Courier Prime) are declared by unicode-range so Ć Ş Ç İ Ž render in the brand type.

## Engine options added for story films (20.12.2026)
- `META.accent` (HUD colour), `META.root` (+ `--red` as the club accent) and `META.gold` set a club palette.
- `META.countdown.n` sets the number of steps (default 5; 4 for a four-goal final).
- `spec_kit.P` sources: `url:<id>` (owner-pointed archive pulled via `_urls`, credited, watermark kept) and
  `file:<path>` (the owner's own pictures). See `../storyfilms/README.md`.
