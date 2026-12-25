# LIFE: painted when it is seen, and let go when it is up (25.12.2026)

The owner's phone was closed by the browser with the map open, on the softest picture. Measured that day in an iPhone-sized window: the graphics card held about 190 MB, while the page beside it held 247 canvases (119 MB) and 128 MB of packed pictures, most of them for rooms nobody had entered.

1. **A picture the game paints goes through `painted()`** (`lib/life/rush-render/look/painted.ts`): the canvas is made when its picture is sent to the card, and emptied when it is up. Its `paint` draws the same thing every time: a seed of its own, nothing from the street's shared one, nobody drawing on it later (a logo that arrives late is kept, and `needsUpdate` asked for).
2. **A canvas is kept only where something is drawn on it again** (a scoreboard, a card), and says so.
3. **On the softest rung a packed picture drops what that rung never shows as the file is read**, not when it is sent: 512 for colour and a face's skin, 256 for relief.
4. **A sheet that covers the whole screen hides the street** (`data-look='off'`), it does not blur it. Blur is for a sheet the street is seen through.
5. **Measure the page and not only the card** before saying a round made it lighter, and raise `WEIGHT` (`lib/life/hood/spare.ts`) when it did.
6. The black box's first step names the version it was written by.
