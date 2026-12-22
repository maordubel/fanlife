# LIFE — HUD placement and the card system (7.12.2026)

The owner (7.12.2026, 13:48): "The menus and the pop-ups are not beautiful, and the placement on mobile is not good.
Upgrade the polish and the atmosphere so it's fun for the eye: you want to take a screenshot because it's so beautiful."
The direction and its critique: `docs/life/ui-critique-r4.md`. This rule is what the next round may not undo:

- **One reading cluster at the top, one thumb arc at the bottom.** Everything he reads (clock, chapter, the job and its
  way, the mission's clock, heart, album, cash, people) is one glass masthead with a ticket stub, the map an enamel badge
  beside it, the pause on the masthead. Everything his thumb does (sprint, talk, eyes, bag) is one arc under the right
  thumb (mirrored for a left thumb). Nothing else is a corner.
- **The middle 60% of the screen is the street's** during play, and nothing on the HUD overlaps the hero's projected
  box (`window.__hoodHero` on the QA stand). Measured, not assumed: `/tmp/qa/scripts/r4ui-shoot.mjs` in the round 4 PR.
- **Portrait phone, landscape phone and desk are three layouts**, safe areas on every edge, every target 48px (with its
  hit area) and 8px apart.
- **Every pop-up is the card system** (`components/clubs/life/hood/card/*`, rules `lib/life/hood/cards.ts`): chapter,
  dialog, sheet, popup, toast, stamp. One queue: one modal at a time, two toasts at most and one after another, nothing
  small while a modal is up, one cause one card. A new pop-up is a kind of this family, never a new component with its
  own frame; a new screen that is a card holds the lane (`useHoldLane`).
- **On a phone a question stands on the thumbs' edge** (a dialog rises from the foot), at a desk it sits in the middle.
- Tokens only (`--lg-*`), logical properties, words from the words files, reduced motion drops every movement and keeps
  every state.
- **22.12.2026:** where the mission card, map, pause and buttons stand is now set by [life-visual-target](life-visual-target.md), point 6. The rest of this rule stands.
