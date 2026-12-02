/**
 * LIFE · the hood — THE TOWN'S OWN PAPER (the owner, 30.11.2026: "I do not want the club crest on all of them; I want the real
 * atmosphere of the city that fits the club"). Pure: it decides WHAT each bill of the street is; `boards.ts` says where it
 * hangs and `rush-render/look/billPaint.ts` draws it on canvas.
 *
 * A football town's walls carry a cinema, a concert, a circus, a market day, a lottery coupon, a shop's sale, a civic notice
 * and a flat to rent: that is most of the paper here. The club's own pictures (this season's shirt, a sticker he has found,
 * from `boardsFor`) are at most one bill in five, and the crest appears ONCE, on the kiosk. Nothing on a bill is a real
 * word, a real brand or a readable invented name: blocks, rules and marks in the SCRIPT of the town (`TOWN_SCRIPT`), in the
 * paper and ink of the decade he is living (`PAPER`): letterpress two-colour in the 1980s, glossy four-colour in the 2000s.
 * No yellow in any stock or ink (the palette test scans every table); a colour the club's page bans is swapped at paint time.
 * Same life, same year: the same paper (the seed); another year, others.
 */
import {CLUB_TOWN, type LifeTown} from '@/lib/life/flowArtSpec'
import type {BillSpot} from './boards'

export type Script = 'greek' | 'hebrew' | 'arabic' | 'cyrillic' | 'latin'
/** the script each town's street reads in (what its marks look like from across the road). A club with no town falls back to `eur`: latin */
export const TOWN_SCRIPT: Readonly<Record<LifeTown, Script>> = {ath: 'greek', tlv: 'hebrew', hfa: 'hebrew', ptk: 'hebrew', cas: 'arabic', cai: 'arabic', mos: 'latin', beg: 'cyrillic', ist: 'latin', gla: 'latin', ham: 'latin', bgo: 'latin', eur: 'latin'}
/** the town of a club: its own record first, the skin's city second, `eur` last */
export const townOfClub = (clubId: string | null | undefined, skinTown?: string | null): LifeTown => (clubId && CLUB_TOWN[clubId]) || (skinTown && skinTown in TOWN_SCRIPT ? skinTown as LifeTown : 'eur')

export type Era = '80s' | '90s' | '00s' | '10s'
/** the paper decade of a year: the 1970s are the 1980s' letterpress; no year: the 2010s */
export const eraOf = (year: number | null | undefined): Era => typeof year !== 'number' ? '10s' : year >= 2010 ? '10s' : year >= 2000 ? '00s' : year >= 1990 ? '90s' : '80s'

export type Paper = {/** the stocks a sheet is printed on */ stocks: readonly string[]; /** the inks, dark first */ inks: readonly string[]; /** 2000s: full-bleed gradients between two of these */ gloss: readonly (readonly [string, string])[]; layers: number; /** halftone dot pitch in px at the high cell size */ dot: number; mode: 'letterpress' | 'photocopy' | 'glossy' | 'clean'}
/** the paper and print of each decade (hex strings; none is yellow: tests/life-hood-bills.test.ts) */
export const PAPER: Readonly<Record<Era, Paper>> = {
  '80s': {stocks: ['#efece2', '#e0eede', '#f2d0c4', '#d6e6f2'], inks: ['#1b1f2b', '#b3262e', '#1f4fa0'], gloss: [], layers: 3, dot: 7, mode: 'letterpress'},
  '90s': {stocks: ['#f09bb8', '#a5e29a', '#f2a866', '#e9e6df'], inks: ['#15151a', '#2b2f3a'], gloss: [], layers: 3, dot: 6, mode: 'photocopy'},
  '00s': {stocks: ['#f1eee7', '#e4e9ee'], inks: ['#f4f1ea', '#1d2433', '#e8456b', '#2f7fc4'], gloss: [['#1c3a6e', '#7ec8e3'], ['#6a1f5e', '#f08a5d'], ['#0f5c5c', '#9fe3d0'], ['#3a1f6a', '#d86fa0']], layers: 2, dot: 5, mode: 'glossy'},
  '10s': {stocks: ['#f6f4ee', '#eaeff4', '#f1e6df'], inks: ['#171b26', '#1f62b0', '#e0502f'], gloss: [['#233a5e', '#9ec8e8'], ['#4a2a5e', '#e89080']], layers: 1, dot: 5, mode: 'clean'},
}

export const PAPER_KINDS = ['cinema', 'concert', 'circus', 'market', 'lottery', 'sale', 'notice', 'rent'] as const
export type PaperKind = typeof PAPER_KINDS[number]

export type BillPlan =
  | {what: 'club'; url: string; crest: boolean}
  | {what: 'town'; kind: PaperKind; /** which of the town cells it uses */ variant: number; seed: number}

/** share of the street's bills that may be the club's (the crest on the kiosk counts) */
export const CLUB_SHARE = 5
/** how many different town sheets the atlas holds (more than this repeat); a phone paints fewer */
export const VARIANTS = {high: 24, lite: 12} as const

export const hashSeed = (a: number, b: number): number => { let h = Math.imul((a | 0) ^ 2654435761, 2246822507) ^ Math.imul((b | 0) + 2135587861, 3266489909); h ^= h >>> 13; h = Math.imul(h, 668265263); return (h ^ h >>> 15) >>> 0 }

/** one sheet of the atlas is one kind of paper, whoever hangs it */
export const kindOfVariant = (seed: number, variant: number): PaperKind => PAPER_KINDS[(variant + hashSeed(seed, 3)) % PAPER_KINDS.length]!

/**
 * What each spot is. `urls` are the club's pictures in the order `boardsFor` gives (shirt first), `crest` its crest file (taken
 * out of the urls: it goes on the kiosk, once). The kiosk's two sides are the first of the club's: the shirt, then the crest.
 */
export function billsFor(o: {spots: readonly BillSpot[]; urls: readonly string[]; crest: string | null; seed: number; lite?: boolean}): BillPlan[] {
  const {spots} = o, variants = o.lite ? VARIANTS.lite : VARIANTS.high
  // a bill is a unit: the two faces of a post's frame or an A-frame board are one bill, with one paper
  const first = new Map<number, number>(); spots.forEach((s, i) => { if (!first.has(s.group)) first.set(s.group, i) })
  const unit = [...first.values()], n = unit.length
  const pics = o.urls.filter(u => u !== o.crest)
  const kiosk = unit.filter(i => spots[i]!.kind === 'kiosk')
  const plan = new Map<number, BillPlan>()
  let club = 0
  // the kiosk: this season's shirt on the side he comes to first, the crest (once) on the other
  const k0 = kiosk[0], k1 = kiosk[1]
  if (k0 !== undefined && pics[0]) { plan.set(k0, {what: 'club', url: pics[0], crest: false}); club++ }
  if (k1 !== undefined && o.crest) { plan.set(k1, {what: 'club', url: o.crest, crest: true}); club++ }
  // the rest of the club's share (stickers he found come first in `urls` after the shirt), spread evenly: on the paper the walker faces first
  const left = Math.max(0, Math.floor(n / CLUB_SHARE) - club), rest = pics.slice(k0 !== undefined && pics[0] ? 1 : 0)
  const walker = unit.filter(i => (spots[i]!.kind === 'post' || spots[i]!.kind === 'board') && !plan.has(i)), wall = unit.filter(i => spots[i]!.kind === 'party' && !plan.has(i))
  const take = Math.min(left, rest.length, walker.length + wall.length), tw = Math.min(take, walker.length), tp = take - tw
  for (let k = 0; k < tw; k++) plan.set(walker[Math.floor((k + 0.5) * walker.length / tw)]!, {what: 'club', url: rest[k]!, crest: false})
  for (let k = 0; k < tp; k++) plan.set(wall[Math.floor((k + 0.5) * wall.length / tp)]!, {what: 'club', url: rest[tw + k]!, crest: false})
  // the town's own paper everywhere else: kinds and variants turn about so neighbours differ
  let v = hashSeed(o.seed, 7) % variants, last = -1
  for (const i of unit) {
    if (plan.has(i)) continue
    const sd = hashSeed(o.seed, i + 1)
    v = (v + 1 + (sd % 3)) % variants; if (v === last) v = (v + 1) % variants; last = v
    plan.set(i, {what: 'town', kind: kindOfVariant(o.seed, v), variant: v, seed: hashSeed(o.seed, 1000 + v)})
  }
  return spots.map(s => plan.get(first.get(s.group)!)!)
}

/**
 * Which atlas cell each bill draws, so that every instance has paper from the first frame. Cells [0, clubCap) are the club's
 * pictures (one per picture, allocated in `club`), cells from `clubCap` on the town's procedural sheets (one per variant, painted
 * at once, nothing downloaded). A club bill whose picture has not arrived (or that has no cell left) shares a town cell, never
 * a blank one; when the picture arrives the caller lays again. `variants` lists the town cells that must be painted.
 */
export function assignSlots(plan: readonly BillPlan[], o: {clubCap: number; variants: number; club: Map<string, number>; loaded: ReadonlySet<string>}): {cells: number[]; variants: number[]} {
  const need = new Set<number>()
  const cells = plan.map((p, i) => {
    if (p.what === 'club') {
      let c = o.club.get(p.url); if (c === undefined && o.club.size < o.clubCap) { c = o.club.size; o.club.set(p.url, c) }
      if (c !== undefined && o.loaded.has(p.url)) return c
      const v = (i * 5 + 3) % o.variants; need.add(v); return o.clubCap + v
    }
    need.add(p.variant); return o.clubCap + p.variant
  })
  return {cells, variants: [...need]}
}

/** every colour any table here can print (for the yellow scan) */
export const allPaperColours = (): string[] => Object.values(PAPER).flatMap(p => [...p.stocks, ...p.inks, ...p.gloss.flat()])
