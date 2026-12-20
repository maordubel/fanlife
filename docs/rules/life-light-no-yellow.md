# LIFE: no yellow in any light (owner, 19.12.2026)

> Report 20261219074344-768879 (Hapoel Tel Aviv, 1986): "the lighting of the night is not good."

- **The rule.** No light in LIFE reads yellow: not the sun, not a fill, not a lamp, not a window. Warm light is peach, rose or a warm white, held under 30 degrees of hue (the sun) and 26 degrees (a lamp with any colour in it), tested in `tests/life-hood-day.test.ts`.
- **A new hour is a new key, never a tint.** The look of an hour lives in `lib/life/hood/daylight.ts`. The renderer (`rush-render/look/daylight.ts`) puts that key on the picture as it stands: it does not mix amber into the sun.
- **What it replaces.** It narrows `life-light-gold` (18.12.2026): the sodium-gold lamps of the 70s to the 00s and the gold afternoon sun become peach-white. The rest of that rule stands (the lifted fill, light only, never Hapoel's cloth).
