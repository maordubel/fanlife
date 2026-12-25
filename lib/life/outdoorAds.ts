/**
 * LIFE · our own products out of doors (owner, 25.12.2026: "להחדיר פרסומות של המותגים שלנו ... וגם בשלטי פרסומות ברחובות"):
 * the boards of a football ground and the posters of a street, on one sheet. Two hands drew them, as two eras did: until
 * 2000 a sign painter's (`-old`: flat colour, brush letters, sun and rust), from then on a print shop's. The hall's own
 * posters are another sheet (hood/places/hallAds.ts). Drawn by scripts/life/blender/bloomfield/ads.mjs.
 *
 * The same boards carry the rest of the house (owner, the same day): the novel, the Kypseli Tapes, DUBEL TEAM, DUBID,
 * TAKE ME OUT, OFFSIDES and Legends Manager, each with its own mark (brand/source/universe) and its own joke.
 */
/** the house's other doors, beside the invented products */
export type HouseBrand = 'book' | 'tapes' | 'dubel' | 'dubid' | 'out' | 'offsides' | 'manager'
export type BoardAd = 'leah' | 'sunny' | 'kol' | 'lucky' | 'coach' | 'seeds' | 'fan' | 'plain'
  | 'leah-old' | 'sunny-old' | 'mavro-old' | 'kol-old' | 'coach-old' | 'seeds-old' | 'fan-old' | 'plain-old'
  | HouseBrand | 'green' | 'dubel-old' | 'out-old' | 'offsides-old' | 'manager-old'
export type BigAd = 'head' | 'head-old' | 'tunnel' | 'oval' | 'name' | 'awning'
export type StreetAd = 'st-leah' | 'st-sunny' | 'st-kol' | 'st-coach' | 'st-lucky' | 'st-life' | 'st-mavro' | 'st-leah-old' | 'st-sunny-old' | 'st-seeds-old' | 'st-kol-old' | 'st-coach-old' | 'st-book' | 'st-tapes' | 'st-dubid' | 'st-offsides' | 'st-manager' | 'st-out'
export type RoofAd = 'roof-out' | 'roof-book' | 'roof-tapes' | 'roof-dubel' | 'roof-offsides' | 'roof-manager' | 'roof-leah' | 'roof-sunny' | 'roof-coach' | 'roof-mavro-old' | 'roof-leah-old' | 'roof-fan'
export type OutdoorAd = BoardAd | BigAd | StreetAd | RoofAd
type Cell = readonly [number, number, number, number]
export const OUTDOOR_SHEET = {w: 2048, h: 4068} as const
const rim = (i: number): Cell => [4 + (i % 4) * 511, 4 + Math.floor(i / 4) * 108, 503, 100]
const BOARDS: readonly BoardAd[] = ['leah', 'sunny', 'kol', 'lucky', 'coach', 'seeds', 'fan', 'plain', 'leah-old', 'sunny-old', 'mavro-old', 'kol-old', 'coach-old', 'seeds-old', 'fan-old', 'plain-old']
const STREET: readonly StreetAd[] = ['st-leah', 'st-sunny', 'st-kol', 'st-coach', 'st-lucky', 'st-life', 'st-mavro', 'st-leah-old', 'st-sunny-old', 'st-seeds-old', 'st-kol-old', 'st-coach-old']
const ROOF: readonly RoofAd[] = ['roof-leah', 'roof-sunny', 'roof-coach', 'roof-mavro-old', 'roof-leah-old', 'roof-fan']
const HOUSE: readonly BoardAd[] = ['book', 'tapes', 'dubel', 'dubid', 'out', 'offsides', 'manager', 'green', 'dubel-old', 'out-old', 'offsides-old', 'manager-old']
const HOUSE_STREET: readonly StreetAd[] = ['st-book', 'st-tapes', 'st-dubid', 'st-offsides', 'st-manager', 'st-out']
const HOUSE_ROOF: readonly RoofAd[] = ['roof-out', 'roof-book', 'roof-tapes', 'roof-dubel', 'roof-offsides', 'roof-manager']
/** a cell of the sheet: x, y, w, h */
export const OUTDOOR_CELLS = {
  ...Object.fromEntries(BOARDS.map((id, i) => [id, rim(i)])),
  head: [4, 440, 1016, 148], 'head-old': [1028, 440, 1016, 148], tunnel: [4, 596, 1016, 236], oval: [1028, 596, 1016, 180], name: [1028, 784, 820, 140], awning: [4, 840, 440, 188],
  ...Object.fromEntries(STREET.map((id, i): [StreetAd, Cell] => [id, [4 + (i % 6) * 341, 1036 + Math.floor(i / 6) * 508, 333, 500]])),
  ...Object.fromEntries(ROOF.map((id, i): [RoofAd, Cell] => [id, [4 + (i % 3) * 681, 2052 + Math.floor(i / 3) * 294, 673, 286]])),
  ...Object.fromEntries(HOUSE.map((id, i): [BoardAd, Cell] => [id, [4 + (i % 4) * 511, 2648 + Math.floor(i / 4) * 108, 503, 100]])),
  ...Object.fromEntries(HOUSE_STREET.map((id, i): [StreetAd, Cell] => [id, [4 + i * 341, 2972, 333, 500]])),
  ...Object.fromEntries(HOUSE_ROOF.map((id, i): [RoofAd, Cell] => [id, [4 + (i % 3) * 681, 3480 + Math.floor(i / 3) * 294, 673, 286]])),
} as unknown as Record<OutdoorAd, Cell>
/** which sheet this is, for its address: written by ads.mjs, held by test */
export const OUTDOOR_BUILD = '404ff393'
export const outdoorSheet = (lite: boolean) => `/life/outdoor-ads/boards-${lite ? 1024 : 2048}.webp?v=${OUTDOOR_BUILD}`

/** the printed boards and shelters came with the seats and the glass stops; before them a painter did it all */
export const PRINTED_FROM = 2000
const painted = (y: number) => y < PRINTED_FROM
/** what goes on a ground's boards that year, in the order they hang */
export const boardAds = (year: number): readonly BoardAd[] => painted(year)
  ? ['leah-old', 'offsides-old', 'mavro-old', 'tapes', 'coach-old', 'manager-old', 'sunny-old', 'book', 'kol-old', 'dubel-old', 'seeds-old', 'dubid', 'fan-old', 'out-old']
  : ['leah', 'offsides', 'fan', 'dubid', 'sunny', 'manager', 'kol', 'tapes', 'coach', 'out', 'lucky', 'dubel', 'seeds', 'book']
/** a poster on a pillar or in a bus shelter that year; the cigarettes leave the street with the painted signs */
export const streetAds = (year: number): readonly StreetAd[] => painted(year)
  ? ['st-leah-old', 'st-mavro', 'st-coach-old', 'st-sunny-old', 'st-tapes', 'st-kol-old', 'st-book', 'st-seeds-old', 'st-manager']
  : ['st-leah', 'st-dubid', 'st-life', 'st-tapes', 'st-sunny', 'st-offsides', 'st-kol', 'st-book', 'st-coach', 'st-out', 'st-lucky', 'st-manager']
export const roofAds = (year: number): readonly RoofAd[] => painted(year) ? ['roof-leah-old', 'roof-tapes', 'roof-mavro-old', 'roof-manager', 'roof-coach', 'roof-book', 'roof-dubel'] : ['roof-out', 'roof-leah', 'roof-offsides', 'roof-tapes', 'roof-sunny', 'roof-dubel', 'roof-fan', 'roof-book', 'roof-manager', 'roof-coach']
