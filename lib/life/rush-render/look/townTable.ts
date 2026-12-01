/**
 * LIFE · the look — THE TOWN TABLE (art plan 30.11.2026 §2 and §4 #7): what each town's street is made of, one row per
 * `LifeTown`, instead of the three-way `ath | tlv | other` switch `town.ts` grew. Pure data, no three.js: the row says
 * which pavement, which trees, how many motorbikes and cables, the sign plate's enamel, what lies at the end of the side
 * streets, and the town's own small things (`extras`), each with the decade it belongs to. `town.ts` builds from it.
 *
 * Rules held by tests/life-town-table.test.ts: every town has a row; nothing yellow (taxis, buses, trams and phone boxes
 * are grey, off-white or blue in every town); no item before (or after) its era; every town's things stay in its town.
 * No trademark, no word, no club colour on anything a person would choose.
 */
import {LIFE_TOWNS, type LifeTown} from '@/lib/life/flowArtSpec'

/** the small things a street is made of; each is one painted figure under 300 triangles, merged per stretch of street */
export const EXTRA_KINDS = [
  'fountain', 'fishCart', 'kafeneio', 'falafel', 'sherut', 'phone', 'shelter', 'crates', 'chipHatch', 'buedchen', 'bikeRack',
  'simit', 'teaTray', 'coffeeStall', 'pump', 'boxyCar', 'minibus', 'cityTaxi', 'produceCart', 'awningStall',
  // the street's paper, every town: old bills on closed shutters, a black-bordered notice, the kiosk's paper rack
  'shutterGhost', 'notice', 'paperRack',
] as const
export type ExtraKind = typeof EXTRA_KINDS[number]
/** where an extra stands: by the wall, at the kerb, parked in a side street, or beside the kiosk */
export type ExtraPlace = 'wall' | 'kerb' | 'side' | 'kiosk'
export type Extra = {kind: ExtraKind; /** how many in the street */ n: number; place: ExtraPlace; /** the first and last year it is in the street (absent: always) */ from?: number; to?: number; /** its body colours (never yellow) */ body: readonly string[]}

export type TownRow = {
  town: LifeTown
  /** the pavement each city walks on: marble slabs (Athens), concrete slabs with sand (Israel), or the rig's own */
  pavement: 'marble' | 'slab' | null
  /** the kerb trees: bitter orange with whitewashed trunks, ficus and palms, or the rig's own */
  trees: 'orange' | 'ficus' | null
  treeStep: number
  /** the balconies on the fronts: the polykatoikia's continuous slabs, the Bauhaus rounds, or none */
  balconies: 'poly' | 'bauhaus' | null
  /** a share of the pavement with motorbikes nose to the kerb */
  motos: number
  /** the cables strung across the street, and whether they also run along the fronts */
  cables: number; frontCables: boolean
  /** the trolley-bus or tram wire over the road (lines only, in the cables' one draw) */
  trolley: boolean
  cafes: number
  /** the kiosk: the Athenian periptero, or the hood's stall */
  kiosk: 'periptero' | 'stall'
  /** the grocer's crates by the lit shop (Tel Aviv's makolet) */
  grocery: boolean
  /** the sign plate's enamel and ink */
  plate: {bg: string; ink: string}
  /** what is seen at the end of the side streets (the port's cranes are Piraeus' own, by club) */
  end: 'sea' | 'bay' | null
  /** the town's paper colours (old bills, the notice's paper) */
  paper: readonly string[]
  extras: readonly Extra[]
}

const GREYS = ['#c9c6bf', '#8a8f99', '#5f646c'] as const
const PAPER_SOUTH = ['#e8e2d4', '#d8cfc0', '#c9b9a6', '#b8c2c8'] as const
const PAPER_NORTH = ['#dcd8cf', '#c2c6cc', '#a9b1ba', '#d6cdc2'] as const
/** what every town has: the paper on its shutters and the notice, and the rack by the kiosk */
const PAPER = (paper: readonly string[]): Extra[] => [
  {kind: 'shutterGhost', n: 7, place: 'wall', body: paper},
  {kind: 'notice', n: 2, place: 'wall', body: ['#f2efe8', '#14151a']},
  {kind: 'paperRack', n: 1, place: 'kiosk', body: ['#3a3e46', ...paper]},
]
const ISRAEL = (extra: Extra[]): Extra[] => [
  {kind: 'sherut', n: 2, place: 'side', from: 1960, body: ['#e9e6de', '#2b3a52']},
  {kind: 'phone', n: 1, place: 'kerb', from: 1960, to: 2008, body: ['#8a8f99', '#c9d3da']},
  {kind: 'shelter', n: 2, place: 'kerb', body: ['#5f646c', '#2b3a52', ...PAPER_SOUTH]},
  ...extra, ...PAPER(PAPER_SOUTH),
]

export const TOWN_TABLE: Readonly<Record<LifeTown, TownRow>> = {
  ath: {town: 'ath', pavement: 'marble', trees: 'orange', treeStep: 15, balconies: 'poly', motos: 0.75, cables: 26, frontCables: true, trolley: true, cafes: 4, kiosk: 'periptero', grocery: false,
    plate: {bg: '#1f4e8c', ink: '#eeeae0'}, end: null, paper: PAPER_SOUTH, extras: [
      {kind: 'fountain', n: 1, place: 'kerb', body: ['#e4e0d6', '#b9b4aa']},
      {kind: 'kafeneio', n: 2, place: 'wall', body: ['#6a4a34', '#d8d2c6']},
      {kind: 'fishCart', n: 1, place: 'kerb', body: ['#5c6e66', '#d8dadc', '#8a8f99']},
      {kind: 'crates', n: 2, place: 'wall', body: ['#7a5a3a', '#c8502e', '#7a9a3a']},
      ...PAPER(PAPER_SOUTH)]},
  tlv: {town: 'tlv', pavement: 'slab', trees: 'ficus', treeStep: 19, balconies: 'bauhaus', motos: 0.4, cables: 12, frontCables: true, trolley: false, cafes: 4, kiosk: 'stall', grocery: true,
    plate: {bg: '#e9e6de', ink: '#2b3a52'}, end: 'sea', paper: PAPER_SOUTH, extras: ISRAEL([
      {kind: 'falafel', n: 1, place: 'wall', body: ['#8a7a68', '#c8502e', '#e8e2d4']},
      {kind: 'awningStall', n: 1, place: 'kerb', body: ['#8a8f99', '#b8c2c8', '#e8e2d4']}])},
  hfa: {town: 'hfa', pavement: 'slab', trees: 'ficus', treeStep: 17, balconies: 'bauhaus', motos: 0.35, cables: 10, frontCables: true, trolley: false, cafes: 3, kiosk: 'stall', grocery: true,
    plate: {bg: '#e9e6de', ink: '#2b3a52'}, end: 'bay', paper: PAPER_SOUTH, extras: ISRAEL([
      {kind: 'falafel', n: 1, place: 'wall', body: ['#8a7a68', '#c8502e', '#e8e2d4']}])},
  ptk: {town: 'ptk', pavement: 'slab', trees: 'ficus', treeStep: 17, balconies: 'bauhaus', motos: 0.35, cables: 10, frontCables: true, trolley: false, cafes: 3, kiosk: 'stall', grocery: true,
    plate: {bg: '#e9e6de', ink: '#2b3a52'}, end: null, paper: PAPER_SOUTH, extras: ISRAEL([
      {kind: 'crates', n: 3, place: 'wall', body: ['#7a5a3a', '#e07a2a', '#7a9a3a']},
      {kind: 'awningStall', n: 1, place: 'kerb', body: ['#8a8f99', '#b8c2c8', '#e8e2d4']}])},
  mos: {town: 'mos', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.2, cables: 8, frontCables: false, trolley: false, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_SOUTH, extras: [
      {kind: 'coffeeStall', n: 1, place: 'wall', body: ['#6a4a34', '#b8743a', '#d8d2c6']},
      {kind: 'pump', n: 1, place: 'kerb', body: ['#3a3e46', '#8a8f99']},
      {kind: 'boxyCar', n: 2, place: 'side', from: 1970, to: 2010, body: ['#c9c6bf', '#5f646c', '#3a5e88']},
      ...PAPER(PAPER_SOUTH)]},
  bgo: {town: 'bgo', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.35, cables: 6, frontCables: false, trolley: false, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#e9e6de', ink: '#2b3a52'}, end: null, paper: PAPER_SOUTH, extras: [
      {kind: 'kafeneio', n: 2, place: 'wall', body: ['#5a5650', '#d8d2c6']},
      {kind: 'awningStall', n: 1, place: 'kerb', body: ['#5f646c', '#b8c2c8', '#e8e2d4']},
      {kind: 'boxyCar', n: 2, place: 'side', from: 1960, to: 2000, body: ['#c9c6bf', '#9c3a2e', '#3a5e88']},
      ...PAPER(PAPER_SOUTH)]},
  ist: {town: 'ist', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.3, cables: 10, frontCables: false, trolley: false, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: 'sea', paper: PAPER_SOUTH, extras: [
      {kind: 'simit', n: 1, place: 'kerb', body: ['#d8d2c6', '#9a5a2e', '#3a5e88']},
      {kind: 'teaTray', n: 2, place: 'wall', body: ['#b8743a', '#c9d6d8', '#7a2e22']},
      {kind: 'minibus', n: 2, place: 'side', from: 1970, body: ['#c9c6bf', '#3a5e88']},
      ...PAPER(PAPER_SOUTH)]},
  beg: {town: 'beg', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.15, cables: 8, frontCables: false, trolley: true, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_NORTH, extras: [
      {kind: 'shelter', n: 2, place: 'kerb', body: ['#5f646c', '#3a5e88', ...PAPER_NORTH]},
      {kind: 'boxyCar', n: 3, place: 'side', from: 1970, to: 2008, body: ['#c9c6bf', '#5f646c', '#9c3a2e']},
      {kind: 'paperRack', n: 1, place: 'kerb', body: ['#3a3e46', ...PAPER_NORTH]},
      ...PAPER(PAPER_NORTH)]},
  gla: {town: 'gla', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.08, cables: 4, frontCables: false, trolley: false, cafes: 2, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_NORTH, extras: [
      {kind: 'chipHatch', n: 1, place: 'wall', body: ['#3a4a5e', '#c9d6d8', '#e8e2d4']},
      {kind: 'shelter', n: 2, place: 'kerb', body: ['#5f646c', '#2b3a52', ...PAPER_NORTH]},
      {kind: 'phone', n: 1, place: 'kerb', from: 1950, to: 2008, body: ['#8a8f99', '#c9d3da']},
      ...PAPER(PAPER_NORTH)]},
  ham: {town: 'ham', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.1, cables: 4, frontCables: false, trolley: false, cafes: 2, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_NORTH, extras: [
      {kind: 'buedchen', n: 1, place: 'wall', body: ['#3a3e46', '#c9d6d8', '#6a7280']},
      {kind: 'bikeRack', n: 3, place: 'kerb', body: ['#5f646c', '#25282e']},
      {kind: 'shelter', n: 1, place: 'kerb', body: ['#5f646c', '#2b3a52', ...PAPER_NORTH]},
      ...PAPER(PAPER_NORTH)]},
  cas: {town: 'cas', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.3, cables: 8, frontCables: false, trolley: false, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#e9e6de', ink: '#2b3a52'}, end: null, paper: PAPER_SOUTH, extras: [
      {kind: 'teaTray', n: 2, place: 'wall', body: ['#b8743a', '#c9d6d8', '#5a7a5a']},
      {kind: 'produceCart', n: 1, place: 'kerb', body: ['#6a4a34', '#c8502e', '#7a9a3a']},
      {kind: 'awningStall', n: 1, place: 'kerb', body: ['#8a8f99', '#c9b9a6', '#e8e2d4']},
      ...PAPER(PAPER_SOUTH)]},
  cai: {town: 'cai', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.3, cables: 12, frontCables: true, trolley: false, cafes: 3, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_SOUTH, extras: [
      {kind: 'teaTray', n: 2, place: 'wall', body: ['#b8743a', '#c9d6d8', '#7a2e22']},
      {kind: 'produceCart', n: 1, place: 'kerb', body: ['#6a4a34', '#c8502e', '#7a9a3a']},
      // the city's taxi in black and white (never a yellow body)
      {kind: 'cityTaxi', n: 2, place: 'side', from: 1960, body: ['#18191d', '#eeeae0']},
      ...PAPER(PAPER_SOUTH)]},
  eur: {town: 'eur', pavement: null, trees: null, treeStep: 0, balconies: null, motos: 0.18, cables: 6, frontCables: false, trolley: false, cafes: 2, kiosk: 'stall', grocery: false,
    plate: {bg: '#2b3a52', ink: '#eeeae0'}, end: null, paper: PAPER_NORTH, extras: [
      {kind: 'shelter', n: 2, place: 'kerb', body: ['#5f646c', '#2b3a52', ...PAPER_NORTH]},
      // a phone box in grey (a red one would be a club's colour)
      {kind: 'phone', n: 1, place: 'kerb', from: 1950, to: 2008, body: [...GREYS]},
      ...PAPER(PAPER_NORTH)]},
}

/** the row a club's street is built from (`CLUB_TOWN`; a town not authored yet stands on the European fallback) */
export const townRow = (town: string | null | undefined): TownRow => (town && (LIFE_TOWNS as readonly string[]).includes(town) ? TOWN_TABLE[town as LifeTown] : TOWN_TABLE.eur)

/** the extras of a town in a year (null: today): nothing before its era, nothing after it */
export function townExtras(row: TownRow, year: number | null): Extra[] {
  const y = year ?? new Date().getFullYear()
  return row.extras.filter(e => (e.from === undefined || y >= e.from) && (e.to === undefined || y <= e.to))
}

/** the old three-way id the rest of the rig still speaks (pavement and balconies come from the row now) */
export const legacyTownId = (row: TownRow): 'ath' | 'tlv' | 'other' => row.town === 'ath' ? 'ath' : row.town === 'tlv' ? 'tlv' : 'other'
