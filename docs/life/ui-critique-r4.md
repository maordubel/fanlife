# LIFE — UI round 4: the critique and the new direction (7.12.2026)

The owner (7.12.2026, 13:48): "The menus and the pop-ups are not beautiful, and the placement on mobile is not good.
Upgrade the polish and the atmosphere ... you want to take a screenshot because it's so beautiful."
He is right. What follows is the critique of the round that shipped on 6.12 ("the match ticket", `ui-language.md`),
shot at 360, 390, 430 and 1366 on the QA stand (`/tmp/qa/shots/r4-ui/before-*`), then the direction that replaces it.
The rule that keeps it: `docs/rules/life-ui-placement-r4.md`. Measures: the section at the end.

## 1. Critique (before)

**Placement on a phone — the main fault.**
- What he reads is two stacked panels (masthead, then the ticket strip) that take the top **210px of 844 (25%)** at 390,
  more at 360. The job title is clamped and the chapter line is cut mid-word ("MATCHDAY" → "M…").
- The ticket strip repeats the masthead's frame, so the top reads as two forms, not one thing. The eye has four
  separate boxes to parse (masthead, strip, map, pause) before it reaches the street.
- The map (88px) and the pause sit in their own column, so the masthead is squeezed to ~270px and wraps.
- The bag lives in the top strip: the one thing a thumb opens most often is the farthest from the thumb.
- The voice line floats at `bottom + 200px`, inside the middle of the screen, on the boy's legs.
- Banners and the place name drop under the stack at ~220px, i.e. inside the central 60%.
- Pop-ups pile: indicator chips, the stamp, a banner and the place can all be up at once, in three different places.

**The desk.** Four true corners (masthead top-left, map top-right, ticket bottom-left, bar bottom-right): the eye
travels the whole frame to read three numbers. The ticket at bottom-left repeats what the masthead could carry.

**Hierarchy and type.** Everything is the same weight of condensed caps at 11–20px. Nothing on the HUD is big; nothing
is quiet. The job, the one sentence that matters, is the same size as the ticket's greeting.

**Colour and material.** Flat navy glass with a hairline: correct for legibility (the adaptive scrim works and stays),
but dead. No light, no grain, no edge; it looks like a web dashboard laid on a game. The club's livery is a 6px stripe on
one panel only.

**Menus (pause, settings, title).** A list of identical rounded rectangles of equal weight; "Carry on" differs only by
fill. The pause has the right content (the thought he leaves with) but sets it as a footnote. Settings are boxes in boxes
(a row box holding a segmented box). Nothing says "football", "terrace", or "this is a film about a life".

**Pop-ups and cards.** Each card is its own component with its own frame: MISSED IT is big centred type on a dark wash,
THE NOTE is a paper, the caption a paper with glass buttons under it, the gesture a plate with glass rows, the table a
paper in a different place, the cloud a navy card. Seven frames, three button styles, no shared entrance or exit, no
queue. On a phone the buttons sit mid-screen, not in thumb reach.

**The talk.** A navy box with a small red tag, typed text, a close button floating outside its corner. It is legible
but reads as a chat widget, not a scene.

**Motion.** Entrances are generic fade-and-rise on everything; there is no moment of reward (a stamp exists in code but
is a small chip), no orchestrated beat when a job changes.

**What fights the 3D picture.** The dark panels at the top and the bottom are heavy over a bright room at noon; the four
corners frame the street like a dashboard; the centre is crossed by the voice and banners. The picture itself has no
lens treatment where the HUD sits (no vignette under the glass), so the edges of the glass look pasted on.

## 2. Three directions (boards: `/tmp/qa/shots/r4-ui/boards.png`)

- **A · Enamel sign.** Solid enamel plates with rivets, the club colour as the field, chunky borders. Loud and
  memorable; but opaque, it blocks the street and at noon fights the picture. Rejected: it breaks the measured glass.
- **B · Matchday programme.** Everything printed on cream stock, letterpress type, perforations. Beautiful as a card;
  but a cream HUD over a sunlit street loses its edge, and paper buttons read as a form. Rejected for the HUD, kept for
  the moments.
- **C · Floodlit programme (chosen).** The HUD is night glass lit from above: a cold floodlight edge on every panel's
  top, a live grain inside, the scarf knitted down the masthead's edge, big condensed type. The moments (missed it, the
  note, the caption, a chapter) are B's printed paper lifted off that glass with a real shadow, rising from the foot on a
  phone; a reward is the turnstile's rubber stamp thumped on the glass. Why: it keeps the measured 4.5:1 glass (the
  street shows through), it carries the per-club livery everywhere (knit, stamp ink, ticket button), and the contrast
  between night glass and paper is the screenshot.

## 3. The direction in one page

- **Palette (tokens):** night `--lg-navy`, paper `--lg-paper` (= awning cream), ink `--lg-ink` (= navy), floodlight
  `--lg-flood` (cold edge light), the club's accent and livery (`wearLivery`, `brandAccent`, `--lg-accent-2`), deny red
  (or cream when red is the rival's).
- **Type:** the condensed face for everything read at a glance, big (job 22px phone / 30px desk, card titles 32–44px,
  chapter titles up to 88px); the body face for sentences; a typewriter face only for paper written in a hand (the note's
  back, Dad's list, a cutting).
- **Placement:** one reading cluster at the top (masthead + stub, map badge beside it, pause on the masthead), one thumb
  arc at the bottom (sprint 84, talk 68, eyes 52, bag 52), the voice as a film subtitle beside the arc, the lane (toasts,
  place, banner) under the cluster, the stamp beside it. Landscape phone: the same, narrower and smaller. Desk: masthead
  top-left (with greeting and breath), map top-right, a five-key bar bottom-right, nothing bottom-left.
- **The card system:** `LgCard` (chapter · dialog · sheet · popup) and `CardLane` (toast · place · banner · stamp),
  one queue (`lib/life/hood/cards.ts`): one modal at a time, two toasts at most and staggered, the lane waits while any
  card or menu is up, one cause one card. Paper with grain, a knitted top edge in the club's colours, a perforated
  ticket-stub foot with notches, buttons stamped (primary) or printed (secondary).
- **Micro-interactions:** hover grow, press squash (`scale(1.03, .9)`), a ready flash and burst when an action comes back,
  a deny shake (and a haptic tick on a phone), a wrong caption line crossed out and shaken, the talk choices as slips
  that lift; reduced motion keeps every state and drops every movement (and the grain stands still).
- **Atmosphere on the play frame (HUD layer only):** a lens vignette, a darker band under the cluster and the arc, the
  floodlight's edge along the top, the talk button breathing in the accent when somebody is in reach, the objective
  re-printing itself (a flash of light) when it changes, the reward stamp glowing in the club's ink.

## 4. Measures (after)

Stand `/qa/life-world?club=olympiacos&start=play&quality=lite&clock=12:30`, `/tmp/qa/scripts/r4ui-shoot.mjs`
(every visible HUD element's box against the central 60% and against the hero's projected box, `window.__hoodHero`).

| viewport | anything in the central 60% during play | anything on the hero | targets under 48px |
|---|---|---|---|
| 390×844 | none | none (hero 71–153 × 549–759) | job door 44 tall, pause 44 → both raised to 48 after the run |
| 430×932 | none | none (hero 75–166 × 603–835) | none |
| 844×390 landscape | the masthead's foot (y 100–134 against a 78px band, x 12–380) | none | none |
| 360, 1366 | measured inside a film moment: re-shot for the picture, not re-measured | | |

Before (same stand): the reading stack ended at ~210px of 844 (25%), the voice sat at the screen's middle, and on the
pause screen a trust chip lay on the title (the piling the queue now prevents). Shots: `/tmp/qa/shots/r4-ui/`,
sheets `sheet-390.jpg`, `sheet-1366.jpg`. Open: the landscape masthead is one line too tall for the 20% band.
