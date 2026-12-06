# LIFE · how the people are drawn (1.12.2026)

The owner: "The graphics are still creepy and strange: improve the characters"; "the characters must be based on THE WORKER's characters, in look, in personality and in characterisation"; "nothing out of its decade". Measured causes: every face lit itself orange after dark (the skin's `#ff9a70` self-glow scaled by the day's lamps), eyes and teeth glowed, the catch-light was a black dot by day, a six-year-old stood 7.5 heads tall (a small man), hands hung as flat fans, and the neighbour (Batya) was a man's body.

1. **Skin is lit, never lighting** (`lib/life/rush-render/human/skin.ts`): no hour-scaled emissive on skin, eyes, teeth, shirts or scarves; skin wraps the key light round the terminator with a red tint (`SKIN_WRAP`) and keeps a small fixed fill (`SKIN_FILL` ≤ `SKIN_EMISSIVE_MAX`). Every such material is `dayFixed`.
2. **Each body keeps its contract** (`docs/life/characters/<body>-contract.md`): head height and eyeball size as fractions, measured in the bind pose on the QA stand (`window.__hoodPortrait`) into `measured.json`. A child's head follows his age (`headScale`); eyeballs are `EYE_SCALE`.
3. **A hand at rest is curled and moves a little** (`relaxHands`); **everybody stands on a soft shadow**, one instanced draw for the whole troupe.
4. **Nothing on a person outside the street's years** (`human/wornEra.ts`): every piece has its years; a look of a later decade never dresses a person (stage `inDecade`). What the canon says a named person never wears is never worn (`NEVER_WORN`).
5. **The neighbour's body follows the year**: Ilan, an older man, until 1999; Batya, a woman of 1.60 m, from 2000 (`neighbourBody`).
6. Locked by `tests/life-hood-people-look.test.ts` and `tests/life-hood-people-era.test.ts`.
