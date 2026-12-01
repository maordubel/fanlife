/**
 * LIFE · the end card's inks when the page's tokens cannot be read (the canvas is painted off the DOM).
 * The tokens (`--life-scene-cream`, `--life-scene-black`, `--life-scene-car-red`) win whenever they resolve; these are
 * the same values spelled out once, here, so no component carries a raw colour (tests/brand.test.ts).
 */
export const END_CARD_INK = {
  paper: 'rgb(240 232 216)',
  ink: 'rgb(24 20 18)',
  accent: 'rgb(196 40 40)',
} as const
