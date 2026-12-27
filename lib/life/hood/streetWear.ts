/**
 * LIFE · the hood — WHAT THE STREET WEARS, AND HOW IT STANDS (owner, 19.12.2026, two reports from Hapoel's 1986 street:
 * "the people look and dress the same, no body language of their own; the street needs a varied atmosphere", and "closed
 * hands, real hands and palms, body language").
 *
 * The street's people were dressed from one grey palette (`figure.ts TOPS`: six blue-greys, five dark trousers) on four
 * bodies, and every one of them stood the same idle. Here each passer-by is a PERSON, seeded from who he is (his place in
 * the level), so he keeps his look on every visit: the clothes of the decade the street is in, the skin and hair of the
 * town's people (`flowArtSpec.ts → CLUB_TOWN / TOWN_PEOPLE`), his own height and build, what he wears on his head and
 * face, and a way of standing of his own (`IdleKind`), with his own phase and pace so nobody moves in step.
 *
 * The colours pass the club's colour policy (the caller's `banned`), and on Hapoel Tel Aviv no yellow at all (rule
 * yellow-hapoel-only). A phone in the hand only in a year that had them (`human/wornEra.ts → WORN_ITEMS`). Pure.
 */
import {CLUB_TOWN, TOWN_PEOPLE, type LifePeople, type LifeTown} from '@/lib/life/flowArtSpec'
import {WORN_ITEMS} from '@/lib/life/rush-render/human/wornEra'

/** how a person stands when nothing else has his body (rush-render/human/human.ts plays it; figure.ts for the stand-in) */
export const IDLE_KINDS = ['weight', 'hip', 'loose', 'talk', 'crossed', 'pockets', 'behind', 'phone', 'paper', 'count', 'bounce', 'drum', 'camera', 'watch', 'point', 'smoke', 'beer'] as const
export type IdleKind = typeof IDLE_KINDS[number]
/** the idles that put something in his hand */
/** the idles that say nothing without the thing itself: hands round a paper that is not there read as a fault (owner, 27.12.2026) */
const NEEDS: ReadonlySet<IdleKind> = new Set(['phone', 'paper', 'camera', 'smoke', 'beer', 'bounce', 'count', 'drum'])
/** how somebody stands with empty hands: as on his sheet, or one of these by who he is */
const STAND: Readonly<Record<string, IdleKind>> = {teacher: 'weight', yaron: 'pockets', michal: 'pockets', alex: 'pockets', adam: 'loose', coach: 'hip', 'ilan-broadcast': 'pockets', 'pl-winger': 'hip', 'pl-keeper': 'weight', 'pl-stopper': 'pockets', 'crowd-erez': 'weight',
  'crowd-inbal': 'crossed', 'crowd-lior': 'pockets', 'crowd-shani': 'pockets', 'crowd-noam': 'pockets', melanie: 'pockets', 'gur-katamin': 'pockets', barry: 'pockets', shachor: 'pockets', organiser: 'pockets', 'omer-hermesh': 'pockets', yosef: 'pockets', uli: 'pockets', usher: 'behind', vendor: 'crossed'}
const EMPTY: readonly IdleKind[] = ['weight', 'pockets', 'crossed', 'behind']
export function emptyHands(id: string, idle: IdleKind): IdleKind {
  return STAND[id] ?? (!NEEDS.has(idle) ? idle : EMPTY[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % EMPTY.length]!)
}
export const HOLDS: Readonly<Partial<Record<IdleKind, 'phone' | 'paper' | 'camera' | 'cig' | 'bottle'>>> = {phone: 'phone', paper: 'paper', camera: 'camera', smoke: 'cig', beer: 'bottle'}

export type Decade = '60s' | '70s' | '80s' | '90s' | '00s' | '10s' | '20s'
export const decadeOf = (y: number): Decade => y >= 2020 ? '20s' : y >= 2010 ? '10s' : y >= 2000 ? '00s' : y >= 1990 ? '90s' : y >= 1980 ? '80s' : y >= 1970 ? '70s' : '60s'

/** the decade's street clothes: tops, trousers, and how likely a man wears a moustache, a beard, a cap, a beanie */
type Era = {tops: readonly string[]; pants: readonly string[]; moustache: number; beard: number; cap: number; beanie: number}
const ERA: Readonly<Record<Decade, Era>> = {
  // the white shirt and the pale blue one, the grey and brown suit, a cardigan, the flat cap; charcoal and flannel trousers
  '60s': {tops: ['#efece4', '#a9c1d6', '#6b6f76', '#6a4b35', '#2e3b55', '#6a6b45', '#e2d6bd', '#6e2b2f', '#8e9aa6', '#b9a58a'],
    pants: ['#3a3a3e', '#4c4135', '#2b3346', '#6f6a5e', '#5a5246'], moustache: 0.45, beard: 0.05, cap: 0.3, beanie: 0},
  // brown, rust, olive and cream; a mustard knit (never on a club that bans yellow); flared denim and corduroy
  '70s': {tops: ['#7a4a2a', '#9c5530', '#c29a52', '#5f6136', '#e6dcc4', '#b0652a', '#4a5d6e', '#7f3a38', '#d6cdbb', '#5c4033', '#8b7b66'],
    pants: ['#5c4033', '#6b5a3a', '#2f3b55', '#3a3532', '#7a6a50', '#3d4a5c', '#5a3a32'], moustache: 0.42, beard: 0.12, cap: 0.14, beanie: 0.02},
  // the white tee, the denim jacket, burgundy, teal, pale blue shirts, a pastel, khaki; stone-washed jeans
  '80s': {tops: ['#e9e4da', '#35506e', '#7a2e3a', '#2c6f70', '#bcd1dc', '#6d5a8a', '#cf8c86', '#3b3b44', '#8c7a5a', '#9e3f2e', '#3f6b4a', '#d8cfbd'],
    pants: ['#6b84a3', '#2c3446', '#c2b9a2', '#2b2b2e', '#4a4f5e', '#7d8fa6'], moustache: 0.34, beard: 0.1, cap: 0.1, beanie: 0.03},
  // black, flannel red, forest green, the oversized white, navy, grey marl, plum, tan; baggy denim
  '90s': {tops: ['#1f1f23', '#7b2d26', '#2f4f3a', '#dcd6cc', '#3c4a66', '#8a8f99', '#6a3d5a', '#b8763e', '#4e6a80', '#a69a86', '#c9d7e0', '#d9a47c'],
    pants: ['#3d5878', '#22252c', '#6f7d8f', '#857a63', '#4a4f5e'], moustache: 0.16, beard: 0.12, cap: 0.08, beanie: 0.07},
  '00s': {tops: ['#2b2b2e', '#5e7d9a', '#b0b6bd', '#8a1e2b', '#e8e2d8', '#3e6e8e', '#6b705c', '#c98a5e', '#4b3f55', '#9aa39a', '#f0e8dc', '#cf6f5a', '#88a8c8'],
    pants: ['#5a7290', '#2a2d35', '#7c8796', '#a89c84', '#3b3f48'], moustache: 0.08, beard: 0.14, cap: 0.08, beanie: 0.06},
  '10s': {tops: ['#1f2328', '#5a6b7b', '#c9c3b8', '#3d5a40', '#9a4b3a', '#e9e6df', '#2c3e5c', '#a8a39a', '#6e5a7e', '#7f8c73', '#d77a61', '#a8c3d6'],
    pants: ['#2a3140', '#1d1f24', '#8a8170', '#55606e', '#3c4350'], moustache: 0.06, beard: 0.32, cap: 0.08, beanie: 0.08},
  '20s': {tops: ['#1d2126', '#61707f', '#cfc8bb', '#455c46', '#a0553f', '#ecebe6', '#26364f', '#b0a89c', '#7b6a8c', '#8a7f6d', '#e0c9b8', '#86a596'],
    pants: ['#2a3140', '#1c1e22', '#9a9180', '#5b6470', '#3d4452'], moustache: 0.05, beard: 0.34, cap: 0.08, beanie: 0.07},
}

/**
 * What the town adds to the decade (owner, 21.12.2026: "the atmosphere should look varied"): the light of the place in its
 * clothes. Athens' white shirts, Aegean blue and terracotta; Tel Aviv's pale work shirts and army green; Glasgow and
 * Hamburg's wool; Casablanca and Cairo's cream and indigo. Two bands (up to the 80s, from the 90s) so a decade still
 * dresses its street; the town's own colours ride beside the decade's, never instead of them. Same colour policy.
 */
const TOWN_TOPS: Readonly<Partial<Record<LifeTown | LifePeople, readonly [readonly string[], readonly string[]]>>> = {
  ath: [['#f2efe6', '#3f6e9e', '#a85a3c', '#6f7a52', '#d9c9a8'], ['#2d5f8a', '#e7e3da', '#8c4a3a', '#59654a']],
  tlv: [['#f1ede4', '#7fa6c4', '#b8613f', '#4f6b3a', '#9a9488'], ['#d8e2e8', '#c26a4a', '#3c6b86', '#e9e4d6']],
  med: [['#f0ece2', '#5f86a8', '#a8603f', '#6c7550'], ['#dfe5e8', '#b86a4c', '#40698a', '#e6e0d2']],
  north: [['#4b5a3a', '#6b3b33', '#8a7a66', '#2f4a6b'], ['#3a4e66', '#7a2f35', '#596b55', '#9c8f7f']],
  maghreb: [['#e8dfcc', '#6b8fa8', '#9b5a3a', '#4f6e5c'], ['#d6cbb5', '#2f5d78', '#a7653f', '#5d7a6a']],
}
const townTops = (town: LifeTown | undefined, people: LifePeople, d: Decade): readonly string[] => {
  const row = (town && TOWN_TOPS[town]) || TOWN_TOPS[people]
  return row ? row[d === '60s' || d === '70s' || d === '80s' ? 0 : 1] : []
}
/** the grey of an older head (an elder is never drawn with a young man's black hair, on any body) */
const GREY_HAIR: readonly [string, number][] = [['#a8a39c', 3], ['#8f8a84', 2], ['#c9c5bf', 2], ['#6f6b66', 1], ['#dcd9d4', 1]]

/** skin and hair by the town's people, with weights (the Mediterranean street is mostly olive to tan; the north fairer) */
const SKIN: Readonly<Record<LifePeople, readonly [string, number][]>> = {
  med: [['#e6b48f', 3], ['#d9a982', 3], ['#c99470', 3], ['#b07a56', 2], ['#f0c7a4', 1], ['#8d5a3e', 1]],
  north: [['#f0c7a4', 4], ['#e6b48f', 3], ['#d9a982', 2], ['#c99470', 1], ['#8d5a3e', 1]],
  maghreb: [['#c99470', 3], ['#b07a56', 3], ['#8d5a3e', 2], ['#d9a982', 2]],
}
const HAIRS: Readonly<Record<LifePeople, readonly [string, number][]>> = {
  med: [['#1a1410', 4], ['#2a1d16', 4], ['#3b2a1e', 3], ['#4e3524', 2], ['#6b4a2e', 1], ['#5a3a28', 1], ['#7a4a30', 0.5]],
  north: [['#3b2a1e', 2], ['#6b4a2e', 3], ['#8a6a45', 2], ['#a2804f', 2], ['#7a3e22', 1], ['#2a1d16', 1]],
  maghreb: [['#140f0c', 4], ['#2a1d16', 4], ['#3b2a1e', 2]],
}

/** one 32-bit hash of a few numbers (the same person always the same numbers) */
export function seedOf(...n: number[]): number {
  let h = 0x811c9dc5
  for (const v of n) { let x = Math.floor(v * 1000) | 0; for (let i = 0; i < 4; i++) { h ^= x & 255; h = Math.imul(h, 0x01000193); x >>>= 8 } }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12
  return h >>> 0
}
/** a little generator from a seed (mulberry32) */
function gen(seed: number): () => number {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const pickW = (r: () => number, list: readonly [string, number][]): string => { const sum = list.reduce((s, [, w]) => s + w, 0); let x = r() * sum; for (const [v, w] of list) { x -= w; if (x < 0) return v } return list[list.length - 1]![0] }

function hsv(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return {h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx}
}
/** a yellow by eye (the colour policy's own band, a little wider): never on Hapoel Tel Aviv's surfaces */
export const isYellow = (hex: string): boolean => { const c = hsv(hex); return c.s >= 0.2 && c.v >= 0.3 && c.h >= 36 && c.h <= 72 }
/** the clubs whose surfaces carry no yellow at all */
const NO_YELLOW = new Set(['hapoel-tel-aviv'])

export type StreetWear = {
  /** everything that tells him apart, as one string (two people with the same key look the same) */
  key: string
  top: string; pants: string; skin: string; hair: string
  /** metres; the build widens or narrows the body (0.93 … 1.09) */
  height: number; build: number
  female: boolean; heavy: boolean; grey: boolean
  wear: {cap?: boolean; beanie?: boolean; glasses?: boolean; square?: boolean; moustache?: boolean; beard?: boolean; hair2?: boolean}
  idle: IdleKind
  /** his own phase (0 … 1) and pace (0.82 … 1.18) through every loop he plays */
  phase: number; pace: number
}
export type WearOpts = {year: number | null; club: string; child?: boolean; female?: boolean; banned?: (hex: string) => boolean}

/** may a hand hold a phone in this year (a mobile from 2000: wornEra's `mobile-in-hand`) */
export const phoneIn = (year: number | null): boolean => year === null || year >= WORN_ITEMS['mobile-in-hand']!.from

/** how the street's people stand, by weight: the adults' and the children's (a phone joins in the years that had one) */
function idleOf(r: () => number, o: {child?: boolean; year: number | null; grey: boolean}): IdleKind {
  const list: [IdleKind, number][] = o.child
    ? [['weight', 3], ['loose', 2], ['pockets', 2], ['talk', 2], ['bounce', 1], ['behind', 1], ['point', 1]]
    : [['weight', 3], ['hip', 2], ['loose', 2], ['talk', 3], ['crossed', 2], ['pockets', 2], ['behind', o.grey ? 3 : 1], ['paper', o.grey ? 2 : 1], ['watch', 1], ['point', 1]]
  if (!o.child && phoneIn(o.year) && o.year !== null) list.push(['phone', o.year >= 2010 ? 4 : 2])
  // grown-ups smoke, a street full of them until the law and the years thinned it out, and some have a beer (rule life-own-products 3); never a child
  if (!o.child) list.push(['smoke', o.year === null || o.year >= 2007 ? 1 : 3], ['beer', 1])
  return pickW(r, list) as IdleKind
}

/** one person of the street: the same seed, the same person, every visit */
export function streetWear(seed: number, o: WearOpts): StreetWear {
  const r = gen(seed), d = decadeOf(o.year ?? 1985), era = ERA[d]
  const town = CLUB_TOWN[o.club], people: LifePeople = town ? TOWN_PEOPLE[town] : 'med'
  const ok = (hex: string) => !(o.banned?.(hex)) && !(NO_YELLOW.has(o.club) && isYellow(hex))
  // the decade's clothes and the town's own beside them (rarer: one in three picks from the town's row)
  const eraTops = era.tops.filter(ok), local = townTops(town, people, d).filter(ok)
  const tops = local.length && r() < 0.34 ? local : eraTops, pants = era.pants.filter(ok)
  const top = (tops.length ? tops : ['#6a6f7a'])[Math.floor(r() * (tops.length || 1))]!
  // never trousers the colour of the top (a boiler suit on a Friday evening)
  const pantsOk = pants.filter(p => p !== top)
  const pant = (pantsOk.length ? pantsOk : ['#2b2f3a'])[Math.floor(r() * (pantsOk.length || 1))]!
  const female = o.female ?? r() < 0.42
  const grey = !o.child && r() < 0.14
  // hair and skin pass the same filter (no yellow on Hapoel's street, nothing banned); a town never ends up empty
  const okW = (l: readonly [string, number][]) => { const f = l.filter(([hx]) => ok(hx)); return f.length ? f : l }
  const skin = pickW(r, okW(SKIN[people]))
  const hair = pickW(r, okW(grey ? GREY_HAIR : HAIRS[people]))
  const heavy = !o.child && r() < 0.2
  const height = o.child ? 1.12 + r() * 0.3 : female ? 1.56 + r() * 0.18 : 1.66 + r() * 0.22
  const build = heavy ? 1.04 + r() * 0.05 : 0.93 + r() * 0.1
  const man = !female && !o.child
  const wear: StreetWear['wear'] = {}
  const hat = r()
  if (man && hat < era.cap * (grey ? 2 : 1)) wear.cap = true
  else if (!female && hat > 1 - era.beanie) wear.beanie = true
  const g = r(); if (g < (grey ? 0.32 : 0.13)) { wear.glasses = true; if (r() < (d === '70s' ? 0.3 : 0.55)) wear.square = true }
  const f = r(); if (man) { if (f < era.moustache) wear.moustache = true; else if (f < era.moustache + era.beard) wear.beard = true }
  if (!o.child && r() < 0.5) wear.hair2 = true
  const idle = idleOf(r, {child: o.child, year: o.year, grey})
  const phase = r(), pace = 0.82 + r() * 0.36
  const w = Object.entries(wear).filter(([, v]) => v).map(([k]) => k).sort().join('+')
  const key = [top, pant, skin, hair, female ? 'f' : 'm', heavy ? 'h' : '', w, idle].join('|')
  return {key, top, pants: pant, skin, hair, height, build, female, heavy, grey, wear, idle, phase, pace}
}

/** the street's people in a row, each a person of his own: where two neighbours in the list would come out the same,
 *  the second is re-seeded (deterministically) until he is somebody else */
export function streetRow(seeds: readonly number[], o: WearOpts): StreetWear[] {
  const out: StreetWear[] = [], recent: string[] = []
  for (const s of seeds) out.push(streetNext(recent, s, o, 1))
  return out
}

/**
 * The next person on a street that remembers who it just showed: re-seeds (up to eight times) while the look repeats one
 * of the last `keep` looks, then remembers it. The stage calls this as people are dressed one by one; `streetRow` is
 * the same walk over a list.
 */
export function streetNext(recent: string[], seed: number, o: WearOpts, keep = 6): StreetWear {
  let w = streetWear(seed, o), k = 1
  while (recent.includes(w.key) && k < 8) w = streetWear(seedOf(seed, k++), o)
  recent.push(w.key)
  if (recent.length > keep) recent.splice(0, recent.length - keep)
  return w
}

/**
 * A cast person's signature idle, from the tic the script gives him (story/givers.ts `story.giver.<id>.tic`, the cast
 * book's `hands`): Dad's hands are in his pockets and hold nothing (owner, 25.12.2026: what he held read as a board that
 * came and went), the mate bounces a ball off the kerb, the kiosk man counts
 * the change twice, the neighbour waits on her landing; a cast book person stands the way his hands work (`motion`).
 */
const STREET_TIC: Readonly<Record<string, IdleKind>> = {dad: 'pockets', mate: 'bounce', kiosk: 'count', neighbour: 'behind',
  // the grown people of the terraces and the road, as they are: a cigarette, a beer (owner, 25.12.2026)
  yosef: 'smoke', 'shlomi-tattoo': 'smoke', 'crowd-dudu': 'beer', roma: 'beer', 'fan-azoulay': 'smoke', 'pl-stopper': 'beer',
  // the players: the ball never still
  'pl-winger': 'bounce', 'bb-guard': 'bounce', 'bb-centre': 'hip'}
const MOTION_TIC: Readonly<Record<string, IdleKind>> = {fold: 'paper', read: 'paper', write: 'paper', count: 'count', peel: 'count', tune: 'count', drum: 'drum', phone: 'phone', camera: 'camera', wait: 'crossed', smoke: 'smoke', drink: 'beer'}
export function signatureIdle(id: string, motion: string | null | undefined, year: number | null): IdleKind {
  const k = STREET_TIC[id] ?? (motion ? MOTION_TIC[motion] : undefined) ?? 'weight'
  // no mobile in a year before mobiles: he looks at his watch instead
  return k === 'phone' && !phoneIn(year) ? 'watch' : k
}
