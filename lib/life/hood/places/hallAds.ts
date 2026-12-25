import {e2Inside, HALL_FIXTURES, HALL_SHELL, lobbyEast} from './hall'

/**
 * LIFE · Ussishkin — the posters (owner, 25.12.2026: "את הפרסומות לשלב בריבועים שהיה במציאות פרסומות"). Every one hangs in a
 * rectangle that carried an advertisement in the footage, at that rectangle's own size; none is added where the hall had
 * none, and no real sponsor is copied (rule life-ussishkin-reconstruction). The pictures are FAN LIFE's own, printed the
 * way a hall's posters were in the eighties and nineties; the goods on them are the game's own invented brands
 * (`lib/life/products.ts`): `scripts/life/blender/ussishkin/ads.mjs` draws the sheet.
 */
export type AdId = 'sing' | 'coach' | 'leah' | 'sunny' | 'shirt' | 'seat' | 'kol' | 'swap' | 'mavro' | 'seeds' | 'desk' | 'web'
  | 'fan' | 'leah-word' | 'sunny-word' | 'song' | 'floor-fan' | 'floor-life' | 'floor-gates' | 'floor-album' | 'gates' | 'bench'
/** the sheet's size and each poster's cell on it: x, y, w, h (the phone's sheet is the same at half the size) */
export const AD_SHEET = {w: 2048, h: 2256} as const
export const AD_CELLS: Readonly<Record<AdId, readonly [number, number, number, number]>> = {
  sing: [4, 4, 1016, 376], coach: [1028, 4, 1016, 376], leah: [4, 388, 1016, 376], sunny: [1028, 388, 1016, 376],
  shirt: [4, 772, 1016, 450], seat: [1028, 772, 676, 450], kol: [1712, 772, 278, 450],
  mavro: [4, 1230, 500, 356], seeds: [512, 1230, 500, 356], swap: [1020, 1230, 378, 356], desk: [1406, 1230, 638, 178], web: [1406, 1416, 500, 166],
  fan: [4, 1594, 500, 192], 'leah-word': [512, 1594, 500, 192], 'sunny-word': [1020, 1594, 500, 192], song: [1528, 1594, 500, 192],
  'floor-fan': [4, 1794, 500, 217], 'floor-life': [512, 1794, 500, 217], 'floor-gates': [1020, 1794, 500, 217], 'floor-album': [1528, 1794, 500, 217],
  gates: [4, 2019, 1000, 222], bench: [1012, 2019, 1032, 110],
}
/** which sheet this is, for its address (a file kept a day at the edge never answers for a new one): written by ads.mjs, held by test */
export const AD_BUILD = '106c1565'
export const adSheet = (lite: boolean) => `/life/hall-ads/ads-${lite ? 1024 : 2048}.webp?v=${AD_BUILD}`

/** a poster on a wall: its foot from `a` to `b` (u,v) as it is read, left to right, and its two heights */
export type HungAd = {ad: AdId; a: readonly [number, number]; b: readonly [number, number]; y0: number; y1: number; /** hung for a match and taken down after it */ match?: true; /** where it was seen */ ref: string}
const K = HALL_SHELL.cut, onCut = (t: number, off: number): [number, number] => {
  const du = K.u1 - K.u0, dv = K.v1 - K.v0, l = Math.hypot(du, dv); return [K.u0 + du * t + dv / l * off, K.v0 + dv * t - du / l * off]
}
const E = HALL_SHELL.endE1, e1 = (ad: AdId, v0: number, v1: number, y0: number, y1: number, d: number): HungAd => ({ad, a: [E - d, v0], b: [E - d, v1], y0, y1, ref: 'A 03:39-03:41'})
/** S2's long signboards on red legs, four panels each side (A 03:28, A 03:31-03:35: measured) */
export const S2_BOARDS = [{u0: -12.56, u1: -6.2, y0: 0.73, y1: 1.35}, {u0: 4.94, u1: 11.24, y0: 0.52, y1: 1.13}] as const
export const S2_BOARD_V = -9.6
const S2_ADS: readonly (readonly AdId[])[] = [['leah-word', 'sunny-word', 'leah-word', 'fan'], ['sunny-word', 'leah-word', 'sunny-word', 'fan']]
/** E2's four tall boards are laid by the skin on `boardsE2`, coloured and pale in turn (A 03:55), from S1 toward S2 */
export const E2_ADS: readonly AdId[] = ['sing', 'leah', 'coach', 'sunny']
/** the squares painted on the court (A 03:27-03:57, B 00:00): centre u,v; every one was read from the deep bank */
export const FLOOR_ADS = [
  {ad: 'floor-fan', u: -3.95, v: -4.8}, {ad: 'floor-gates', u: 3.95, v: -4.8},
  {ad: 'floor-album', u: -3.95, v: 4.8}, {ad: 'floor-life', u: 3.95, v: 4.8},
] as const
export const FLOOR_AD = {w: 3.7, h: 1.6} as const

export const HUNG_ADS: readonly HungAd[] = [
  // E1, by the basket: the big red one, the dark one and the red one over it, the two little notices over the white door
  e1('shirt', 0.43, 6.1, 0.09, 2.6, 0.1), e1('mavro', 1.3, 3.5, 2.7, 4.26, 0.08), e1('seeds', 3.9, 6, 2.9, 4.4, 0.1),
  e1('kol', -3.6, -2.95, 3.2, 4.25, 0.05), e1('swap', -2.75, -1.85, 3.35, 4.2, 0.05),
  // the oblique wall by S2: the big sheet high on the green ribs, the red web address under it, the strip, the two rows at its foot
  {ad: 'seat', a: onCut(0.467, 0.1), b: onCut(0.27, 0.1), y0: 5.05, y1: 7.85, ref: 'A 03:35'},
  {ad: 'web', a: onCut(0.48, 0.09), b: onCut(0.37, 0.09), y0: 3.3, y1: 4, ref: 'A 03:35'},
  {ad: 'gates', a: onCut(0.2, 0.09), b: onCut(0.03, 0.09), y0: 3.5, y1: 4.3, ref: 'A 03:35'},
  ...[0.08, 0.52].flatMap((y, r) => [0, 1, 2, 3].map((k): HungAd => ({ad: (['fan', 'song', 'fan', 'leah-word'] as const)[(k + r) % 4]!, a: onCut(0.235 - k * 0.05125, 0.34), b: onCut(0.235 - (k + 1) * 0.05125 + 0.001, 0.34), y0: y, y1: y + 0.4, ref: 'A 03:35'}))),
  ...S2_BOARDS.flatMap((b, i) => S2_ADS[i]!.map((ad, k): HungAd => { const w = (b.u1 - b.u0) / 4
    return {ad, a: [b.u0 + w * k + 0.02, S2_BOARD_V], b: [b.u0 + w * (k + 1) - 0.02, S2_BOARD_V], y0: b.y0 + 0.02, y1: b.y1 - 0.02, ref: 'A 03:28-03:35'} })),
  // E2's four tall boards, coloured and pale in turn
  ...E2_ADS.map((ad, k): HungAd => { const b = HALL_FIXTURES.boardsE2, w = (b.v1 - b.v0) / b.panels
    return {ad, a: [b.u + 0.07, b.v1 - w * k - 0.02], b: [b.u + 0.07, b.v1 - w * (k + 1) + 0.02], y0: 0.03, y1: b.h, ref: 'A 03:55'} }),
  // the printed base of the players' bench (A 03:31) and of the two teams'
  ...HALL_FIXTURES.benches.flatMap((b, i): HungAd[] => { const v = HALL_FIXTURES.benchV + 0.235, y = {y0: 0.05, y1: 0.31, ref: 'A 03:31'}
    return i === 2 ? [{ad: 'bench', a: [b.u - b.half, v], b: [b.u + b.half, v], ...y}]
      : [{ad: 'bench', a: [b.u - b.half, v], b: [b.u, v], ...y}, {ad: 'bench', a: [b.u, v], b: [b.u + b.half, v], ...y}] }),
  // the lobby (owner, 25.12.2026): one on the turned wall by the counter, one across from it on the bank's side
  {ad: 'leah', a: [e2Inside(-15.45) + 0.07, -15.45], b: [e2Inside(-17.45) + 0.07, -17.45], y0: 1.32, y1: 2.14, ref: 'owner 25.12.2026'},
  {ad: 'sunny', a: [lobbyEast(-14.9) - 0.04, -14.9], b: [lobbyEast(-12.7) - 0.04, -12.7], y0: 1.32, y1: 2.14, ref: 'owner 25.12.2026'},
  // the banner tied to the perspex behind the scorers on a match night
  {ad: 'desk', a: [1.35, -9.8], b: [3.45, -9.8], y0: 1.5, y1: 2.12, match: true, ref: 'B 00:00'},
]
