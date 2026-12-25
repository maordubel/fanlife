# LIFE speaks one graphic language (24.12.2026)

The game grew one screen at a time, and each screen brought its own button, its own corner and its own shade of dark. A player reads that as several games. So the look is written once and everything takes it from there. The look itself did not change: dark glass, cream words, the club's own colour.

## What is locked

1. **The scale** lives on `.lgRoot` in `components/clubs/life/hood/hood.module.css` and nowhere else.
   - Size: `--fs-1` to `--fs-11`, and four that grow with the glass: `--fs-line` (words on the picture), `--fs-h2` (a card's head), `--fs-h1` (a screen's head), `--fs-poster` (a shout).
   - `--fs-1` (12px) is a label. A sentence starts at `--fs-2` (13px).
   - Line `--lh-1..4`, weight `--fw-head` / `--fw-body` / `--fw-strong`, spacing `--ls-label` / `--ls-tight`.
   - Corner `--r-1..5` and `--r-pill`. Shadow `--sh-panel` (glass), `--sh-lift` (a small thing), `--sh-paper` (paper on the street), `--sh-ring` (chosen).
   - Motion `--m-press` / `--m-state` / `--m-move` / `--m-slow` with `--e-out` (arrives) or `--e-spring` (lands). A thing that leaves keeps its own exit curve.
2. **The parts.** One of each, and a surface that dresses its own takes the same values:

| part | recipe |
|---|---|
| first button | `.lgBtn[data-primary]`: `--lg-club` with `--lg-on-hot`, `--r-3`, 52px and up, the head face in capitals |
| second button | `.lgBtn`: `--lg-panel`, `--sh-panel`; small `data-size="s"` (48px); quiet `data-quiet` |
| close, back, help | `.lgIconBtn`: a 48px circle of the panel with an icon from `Icons.tsx`, never a typed "×" |
| skip | the `.lgFilmSkip` group: a pill at the top end |
| a line over the picture | `background: var(--strip)`, `--r-2`, `--fs-line`, the body face |
| panel | `--lg-panel`, `--sh-panel`, `--r-4` |
| tab | the `.lgTab` group: a plate, the open one in the club's colour |
| kicker | `.lgKicker`: `--fs-2`, the head face, `--ls-label`, capitals |
| stepper | `.lgStep` |

3. **Never**: a slanted button, an italic (Hebrew and Greek have none, and a slant in one language is another design), `!important` outside reduced motion, left and right in place of start and end, a target under 48px (a smaller drawing carries a `::after` field that is).
4. **Paper is paper.** What is printed in the world (a card, a ticket, the notebook, the shirt rail, the case file) stays paper and keeps its drawing. The language is for what the player presses and reads.

5. **Every game wears one shell.** What is played (an act in the street, a table, the wall he sprays) is drawn in `acts/GlassShell.module.css`: the round close at the start edge, the score or the cans at the top, one line that teaches, one round button under the thumb and the hand that does it for him. No game brings a panel, a slider or a row of buttons of its own (the wall did until 24.12.2026).

## How to add a value

Take the nearest name. If none fits, the design is off before the scale is. When a new name is truly needed, add it on `.lgRoot`, write here what it is for, and add it to the list in the test, all in one pull request.

A drawing with numbers of its own goes into `PICTURE` in the test with its reason. What is still owed is in `LEFT` with an exact count: a repair lowers the number, nothing raises it.

Held by `tests/life-one-language.test.ts` (the scale, the literals, the targets, the ratchet) and `tests/life-readable.test.ts` (4.5 to 1 for the parts, in the colours of both clubs). The faces are rule [life-one-type](life-one-type.md).
