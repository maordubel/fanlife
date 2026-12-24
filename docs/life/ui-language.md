# LIFE — the UI language (6.12.2026)

> **Round 4 (7.12.2026) replaces §1 (mood), §3 (layout) and the cards:** the floodlit programme, one reading cluster on
> top, one thumb arc below, and the card system. See `ui-critique-r4.md` and rule `life-ui-placement-r4`. §4 (the glass
> at 4.5:1) and §5 (action states) stand.

The owner's brief (6.12.2026): buttons, menus and indicators designed beautifully in the mood of our brand; a clean HUD
with the centre empty; every interaction alive; states told without words; smooth flow; a personal HUD for each player.

Code: `lib/life/hood/hud.ts` (the rules, pure), `components/clubs/life/hood/Hud.tsx` + `hud.module.css` (the HUD),
`HudSettings.tsx` (his layout), the menu polish at the end of `hood.module.css`. Words: `lib/life/hood/hud-words.ts`.
Tests: `tests/life-hood-hud.test.ts`.

## 1. Mood: the match ticket

FAN LIFE is a 1970s–80s football weekly (the magazine); LIFE is its game, and keeps its own mark (`public/brand/life/`,
navy, cream, one accent). The HUD borrows from the terrace, not from a template:

- **Glass, not boxes.** Navy glass with a backdrop blur, a hairline cream rule, a soft lift. No flat grey panels.
- **Condensed caps for what you read at a glance** (`--lg-head`: the clock, the job, button names), the body face for
  sentences. Kickers are spaced small caps with a rule running out after them, like a programme's masthead.
- **The scarf stripe.** His ticket carries the club's livery down its edge as a two-colour knitted stripe
  (`--club-primary` from `wearLivery` with the policy-safe accent, and the second colour through `accentFor`).
- **Stamped buttons.** Round, with a dashed "sewn" ring inside the edge like a patch on a jacket; the key is a cream
  tag in the corner like the seat number on a ticket.
- **One accent per club**, through `accentFor` (never a banned colour; no yellow on Hapoel Tel Aviv). The deny colour is
  the awning's red unless red is the club's rival's colour (`denyFor` → cream).

## 2. Type scale

All sizes multiply by his text size (`--hud-scale`: S 0.9 · M 1 · L 1.15).

The scale is the game's own (`--fs-1..11` on `.lgRoot`, rule `life-one-language`); the HUD's names are that scale times
his text size.

| token | is | use |
|---|---|---|
| `--t-xs` | `--fs-1`, 12px | button names, meter labels, the way line, chips, ticks |
| `--t-sm` | `--fs-3`, 14px | the clock (phone), the voice, the reach line |
| `--t-md` | `--fs-5`, 16px | his name, a free objective |
| `--t-lg` | `--fs-7`, 20px | the job (phone), the clock (desk), a place |
| `--t-xl` | `--fs-8`, 24px | the job (desk), a banner |

## 3. The layout: four corners and an empty middle

**Phone (under 900px) — a design of its own.** The bottom belongs to the thumbs and to the boy; everything he reads is on top.

- top-left: the masthead (clock · chapter · the job, its way and distance, the mission's clock when one runs) and,
  under it, his ticket as a strip (his greeting and heart, then bag · album · cash · the people who remember him);
- top-right: the round map with the progress ring; the pause under it;
- bottom-left: the stick (floats where the thumb lands); bottom-right: the action bar — sprint (84), talk (68), the
  camera (52) on an arc. His breath is the ring round the sprint button.
- banners, places, a choice's chips and stamps drop in under the stack (`--stack-b`, measured), never in the middle.

**Desk (900px and up).** True corners: masthead top-left, map (168) with the pause beside it top-right, the ticket
(greeting, heart and breath meters, his things) bottom-left, a five-button bar bottom-right (talk E, sprint ⇧, eyes V,
map M, bag B) with the key on each button. The key-hint line is gone: the keys are on the buttons.

Safe areas are honoured on every edge (`env(safe-area-inset-*)`). Left-handed: the whole thumb side mirrors (bar, stick,
ghost, ticket on the desk).

## 4. The glass: smart transparency, measured

Every word on the glass reads at **4.5:1 or better** over whatever the street puts under it. The glass is not a fixed
opacity: `scrimFor(minute, choice)` works out the least navy that keeps even the quiet words (cream at 82%) at 4.5:1
plus a 0.3 margin over the **brightest thing that can sit under a corner at that minute** (`brightestUnder`: the sky's
stops and the haze by the hour's exposure, a pale wall in full sun by day, a blurred lamp pool after dark). The host
writes it as `--lg-scrim` every few frames.

The hour's model cannot see a room lit at night or a white wall at dusk, so the picture is also **measured**: about twice
a second, in the frame it was drawn, the street under the masthead, the ticket and the action bar is read into a few
averaged pixels (`glassProbe.ts` → `brightestOf`), and `scrimNow` uses the brightest of them plus 0.12 headroom. When
nothing can be measured, the hour's worst case stands. (Found on the QA stand: a new life opens in his lit room at 22:00,
where the night model alone gave 48% glass; measured, it gives 78%.)

- noon ≈ 71% navy, dusk ≈ 60%, night ≈ 40%: thinner when the street is dark, thicker in the sun;
- his choice ("HUD glass": clear · balanced · solid) only ever **adds** navy: clear is the floor, solid is 94%;
- the quiet words are drawn at 92% cream (the model counts them at 82%), and a text shadow and the blur add margin; none of these is the guarantee.

## 5. States of an action (no extra words)

| state | when (read off the sim, never changing it) | look |
|---|---|---|
| ready | can be done | glass face, sewn ring; talk turns accent when somebody is in reach |
| on | being done (held sprint, the eyes camera) | filled accent, ink on accent |
| cooling | a knock (`sim.stagger`): nothing runs till it is over | a conic veil sweeps the face away as the wait runs out |
| locked | there is nothing for it here (nobody in reach to talk to) | dimmer face, dotted ring, a small lock badge |
| lacking | out of what it needs (breath ≤ 0.05: the sim refuses a sprint) | deny colour on the ring and the icon |
| ready-flash | the moment a button comes back (from cooling, lacking or locked) | one pop and a burst ring (440ms) |
| deny | a press on cooling, locked or lacking | a 320ms shake, the deny colour, a haptic tick (`[14, 40, 14]`, touch only, never with reduced motion) |

Breath is a gauge, not a state: the sprint's ring empties as he runs, turns the deny colour under 25% (tired) on the
desk meter, and refuses at 5%.

## 6. Motion

| token | value | use |
|---|---|---|
| `--m-press` | 110ms | press, hover |
| `--m-state` | 220ms | state colour, hide |
| `--m-move` | 420ms | corners in and out, flash, banners |
| `--m-slow` | 700ms | the picture itself: a push, the lights |
| `--e-out` | cubic-bezier(.2,.8,.2,1) | everything that arrives |
| `--e-spring` | cubic-bezier(.34,1.56,.64,1) | a flash, a stamp, a banner |

Hover grows (×1.05–1.07, pointer devices only); a press shrinks (×.97 a wide button, ×.9 a round one). Menus fade and rise in
(260/380ms); when a menu closes, the HUD's corners slide back in from their own edges while the picture un-dims, so no
screen change is a hard cut. **Reduced motion** (the OS or the game's setting): no grow, squash, shake, slide or pulse;
states stay (colour, shape), a flash and a deny become a 2px outline.

## 7. Touch

Every target is **48px or more with at least 8px between** (the ticket's chips are 32px to the eye with a 48px hit
area). The thumb buttons are 52–84px. Files with a button carry `min-h-tap` (the brand test).

## 8. Personal

- **His name** in the ticket, with the part of the day ("Evening, Niko"; `greetingKey`).
- **His club's livery** on the ticket's stripe and the accent; never a banned colour.
- **His layout**, kept on the device (`fanlife.life.hood.hud.v1`): thumb side, text size, HUD glass. Settings → "Your HUD".
- **His things first**: the ticket is his bag, his album count, his cash and how many people on the street remember him.

## Not yet

- #755's indicators are styled here (`.lgInd`, `.lgIndChip`; a stamp is a line on the strip) and will be checked in the
  picture once that branch lands; #756's loading bar takes the same glass and accent when it lands.
