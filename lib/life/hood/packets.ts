/**
 * LIFE · HOW A STICKER IS COME BY (owner, 27.12.2026: "not so easy to find; it has to be a real challenge to fill"). Pure.
 *
 * Three ways, each a decision of his. LOOSE: one sticker a week lies somewhere in the neighbourhood, off the road he walks,
 * and the album says near what. ENVELOPES: the kiosk sells the season's, three stickers for pocket money and a few a week;
 * from thirteen there is also a sealed one of a season gone by. SWAPS: his doubles for a man he chooses, dearer when the man
 * is scarce. What is inside is dealt by the life itself (club, name, how many he has opened), so a reload never changes it,
 * a double is a real double, and no real money is anywhere near it.
 */
import {albumPages, type AlbumPage} from './album'
import type {CardThing, HoodThings} from './things'

export const PACK_SIZE = 3, PACKS_A_WEEK = 3, OLD_FROM_AGE = 13, COLLECTOR_FROM_AGE = 15
export const PACKS_FLAG = 'album:packs', WEEK_FLAG = 'album:packs:week', LOOSE_FLAG = 'album:loose', LOOSE_N = 'album:loose:n'
type Flags = Readonly<Record<string, unknown>>
type Out = Record<string, string | number | boolean>
/** whose life it is: drawn once, kept with it */
export const SEED_FLAG = 'album:seed'
export const lifeSeed = (f: Flags): string => String(f[SEED_FLAG] ?? '')
export type PackKind = 'season' | 'old'

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0 }
const unit = (s: string): number => hash(s) / 4294967296
const n = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0

/** fewer of him were printed: about one man in six, the same man in every life */
export const isScarce = (id: string): boolean => hash(`print:${id}`) % 6 === 0
const weight = (c: CardThing): number => isScarce(c.id) ? .22 : 1

/** `count` different men out of the pool, by the life's own hand */
export function deal(pool: readonly CardThing[], seed: string, count: number): CardThing[] {
  const left = [...pool], out: CardThing[] = []
  for (let k = 0; k < count && left.length; k++) {
    let at = unit(`${seed}:${k}`) * left.reduce((s, c) => s + weight(c), 0), i = 0
    while (i < left.length - 1 && (at -= weight(left[i]!)) > 0) i++
    out.push(...left.splice(i, 1))
  }
  return out
}

export const packPrice = (age: number, kind: PackKind): number => (age < 13 ? 1 : age < 19 ? 2 : 3) + (kind === 'old' ? 1 : 0)
export const packsOpened = (f: Flags): number => n(f[PACKS_FLAG])
/** how many the kiosk still has for him this week */
export const packsLeft = (f: Flags, week: number): number => { const [w, k] = String(f[WEEK_FLAG] ?? '').split(':'); return Math.max(0, PACKS_A_WEEK - (Number(w) === week ? n(Number(k)) : 0)) }

export type Life = {things: HoodThings | null | undefined; born: number | null | undefined; age: number; week: number; have: readonly string[]; flags: Flags}
const pagesOf = (o: Life): AlbumPage[] => albumPages(o.things, o.born, o.age, o.have)
/** the season whose sealed envelope the kiosk has this week: one he lived and has not filled, the ones nearest their end first */
export function oldSeason(o: Life): AlbumPage | null {
  if (o.age < OLD_FROM_AGE) return null
  const open = pagesOf(o).filter(p => !p.now && !p.whole).sort((a, b) => (a.all - a.got) - (b.all - b.got) || (a.year ?? 0) - (b.year ?? 0)).slice(0, 4)
  return open.length ? open[o.week % open.length]! : null
}
export type Pack = {kind: PackKind; page: AlbumPage; price: number; can: boolean}
/** what the kiosk has on its counter for him: this season's envelope, and a sealed one of a season gone by */
export function packsAt(o: Life & {money: number}): Pack[] {
  const now = pagesOf(o).find(p => p.now), old = oldSeason(o), left = packsLeft(o.flags, o.week)
  return ([['season', now ?? null], ['old', old]] as const).flatMap(([kind, page]) => { if (!page || page.all < PACK_SIZE) return []; const price = packPrice(o.age, kind); return [{kind, page, price, can: left > 0 && o.money >= price}] })
}
export type Pulled = {card: CardThing; double: boolean; scarce: boolean}
export type Opened = {pulled: Pulled[]; money: number; flags: Out}
/** one envelope bought and torn: who was in it, the money left, and the flags that make it so. Null when he cannot have it. */
export function openPack(o: Life & {money: number; flags: Readonly<Out>}, kind: PackKind): Opened | null {
  const p = packsAt(o).find(q => q.kind === kind); if (!p?.can) return null
  const serial = packsOpened(o.flags), held = new Set(o.have)
  const pulled = deal(p.page.slots.map(s => s.card), `${lifeSeed(o.flags)}:${kind}:${p.page.year}:${serial}`, PACK_SIZE).map(card => ({card, double: held.has(card.id), scarce: isScarce(card.id)}))
    // the best is turned last, as every child arranges it: doubles, then new men, then the scarce one
    .sort((a, b) => Number(a.scarce) - Number(b.scarce) || Number(b.double) - Number(a.double))
  return {pulled, money: o.money - p.price, flags: {...o.flags, [PACKS_FLAG]: serial + 1, [WEEK_FLAG]: `${o.week}:${PACKS_A_WEEK - packsLeft(o.flags, o.week) + 1}`}}
}

/* ── the loose one ───────────────────────────────────────────────────────────────────────────────────────────────── */
export const looseOut = (f: Flags, week: number): boolean => f[LOOSE_FLAG] !== week
/** where this week's lies, of `spots` places; the first of a life is on the way to the kiosk (spot 0), the rest are to be looked for */
export const looseSpot = (o: {seed: string; week: number; found: number; spots: number}): number => o.found === 0 || o.spots < 2 ? 0 : 1 + hash(`${o.seed}:loose:${o.week}`) % (o.spots - 1)
export const looseFound = (f: Flags): number => n(f[LOOSE_N])
export const afterLoose = (f: Readonly<Out>, week: number): Out => ({...f, [LOOSE_FLAG]: week, [LOOSE_N]: looseFound(f) + 1})
/** who it is: a man of the season he is living, whether he has him or not; the first three are always new */
export function looseCard(o: Life): {card: CardThing; double: boolean} | null {
  const now = pagesOf(o).find(p => p.now); if (!now) return null
  const k = looseFound(o.flags), held = new Set(o.have), men = now.slots.map(s => s.card), fresh = men.filter(c => !held.has(c.id))
  const card = deal(k < 3 && fresh.length ? fresh : men, `${lifeSeed(o.flags)}:street:${k}`, 1)[0]
  return card ? {card, double: held.has(card.id)} : null
}

/* ── the swap: his doubles for a man he names ────────────────────────────────────────────────────────────────────── */
export type Swap = {card: CardThing; scarce: boolean; price: number; can: boolean}
/** who is on offer this week: men he is missing, half of the season he is living and half of the ones behind him */
export function swapsAt(o: Life & {doubles: number}): Swap[] {
  const pages = pagesOf(o), held = new Set(o.have), miss = (ps: AlbumPage[]) => [...new Map(ps.flatMap(p => p.slots.filter(s => !held.has(s.card.id)).map(s => [s.card.id, s.card] as const))).values()]
  const now = deal(miss(pages.filter(p => p.now)), `${lifeSeed(o.flags)}:swap:${o.week}`, 3), ids = new Set(now.map(c => c.id)), then = deal(miss(pages.filter(p => !p.now)).filter(c => !ids.has(c.id)), `${lifeSeed(o.flags)}:swap:then:${o.week}`, 6 - now.length)
  const grown = o.age >= COLLECTOR_FROM_AGE ? 1 : 0
  return [...now, ...then].map(card => { const scarce = isScarce(card.id), price = (scarce ? 4 : 2) + grown; return {card, scarce, price, can: o.doubles >= price} })
}
