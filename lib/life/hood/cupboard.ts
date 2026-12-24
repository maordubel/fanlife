/**
 * LIFE · the hood — THE CUPBOARD (owner, 28.11.2026: "the cupboard and the memories: tie everything to a moving story
 * and to collections he can be proud of").
 *
 * Pure. Not a bag: a bag is what he carries today. The cupboard is what a life kept, and every thing in it knows WHEN
 * it came (his age, the year), HOW (the line the chapter ended on, and the gesture he chose), and can be lived again
 * (its film). Four places in it:
 *   - the RAIL: the club's real home shirts, by season. The first is the one from the kiosk; the rest he buys with
 *     pocket money, and only a season he has lived (never a shirt from before he could have worn it, never the future);
 *   - the SHELF: what the chapters left him (the scarf, half a ticket, a corner of the banner);
 *   - the STUBS: the dated nights he was at, each printed as the archive records it;
 *   - the STICKERS: THE ALBUM's men he found in the street.
 * Nothing is invented here: a club with no kit on file has an empty rail, an undated chapter leaves no stub.
 */
import {FILM_OF_KEEP, type FilmId} from './film'
import {toTheGround} from './arrival'
import type {Mission} from './story/types'
import {SHIRT_PRICE} from './slip'
import {kitOfYear, yearOf, type HoodThings, type KitThing} from './things'

/**
 * A ticket stub is kept only for a night he was at (audit 14.12.2026: a European away night heard on the radio at home,
 * Rotterdam, gave him a stub as if he had been through the turnstile). A night lived by the radio, at the kiosk or on
 * the corner is in the notebook, never in the stub box.
 */
export const stubKept = (m: Pick<Mission, 'id' | 'day' | 'place' | 'converge'> | null | undefined): boolean => !!m && toTheGround(m)

/** the age a boy can first be bought a shirt of his own */
export const FIRST_SHIRT_AGE = 7
export type Hung = KitThing & {how: 'first' | 'bought'}
export type OnRail = KitThing & {price: number; can: boolean}
export type Kept = {/** the seamstress mended it: the mend shows */ mended?: boolean; id: string; nameKey: string; mission: string; /** null: it came in the street, and no record says when */ age: number | null; year: number | null; lineKey: string | null; momentKey: string | null; film: FilmId | null; art: string | null}
export type Stub = {mission: string; date: string; result: string; title: string; watch: boolean; /** he cut this night's report from the paper the morning after (home.ts) */ clipped?: boolean; /** a big night: how he lived it (the stub of that version, `story/heist.ts`) */ how?: 'inside' | 'gate' | 'radio' | 'witness'}
/** DAD'S RAIL (4.6 the cupboard): his shirts, the club's seasons before the boy could wear one, hung beside his under his name */
export type DadsRail = {shirts: KitThing[]; gaveOne: boolean}
export const DADS_RAIL_MAX = 8
export type Cupboard = {dads: DadsRail | null; rail: Hung[]; shop: OnRail[]; seasons: number; shelf: Kept[]; stubs: Stub[]; stickers: {n: number; all: number}; money: number; /** everything in it, counted: the number he is proud of */ total: number}

export type KeepSource = {keep: string; mission: string; age: number}

/** the seasons whose home shirt he could own by now: from the year he was seven to the year the life has reached */
export function seasonsLived(things: HoodThings | null | undefined, born: number | null | undefined, age: number): KitThing[] {
  const from = yearOf(born, FIRST_SHIRT_AGE), to = yearOf(born, age)
  if (from === null || to === null) return []
  return (things?.kits ?? []).filter(k => k.year >= from && k.year <= to)
}

export function cupboardOf(o: {things: HoodThings | null | undefined; born: number | null | undefined; age: number; money: number; keeps: readonly string[]; /** the gesture he chose at a chapter's end, by mission */ moments: Readonly<Record<string, string>>; sources: readonly KeepSource[]; /** the line it came with, when no mission gave it (keepFrom.ts) */ noted?: (keep: string) => string | null; /** kit years bought off the rail */ shirts: readonly number[]; cards: readonly string[]; stubs: readonly Stub[]; /** the cupboard chapter's answer (`story:dads-rail`), once he has cleared the flat */ dadsRail?: string | null; /** keep ids the seamstress mended (`streetPeople.mendedOf`) */ mended?: readonly string[]}): Cupboard {
  const first = o.keeps.includes('shirt') ? kitOfYear(o.things, yearOf(o.born, FIRST_SHIRT_AGE)) : null
  const lived = seasonsLived(o.things, o.born, o.age)
  const bought = lived.filter(k => o.shirts.includes(k.year) && k.year !== first?.year)
  const rail: Hung[] = [...(first ? [{...first, how: 'first' as const}] : []), ...bought.map(k => ({...k, how: 'bought' as const}))].sort((a, b) => a.year - b.year)
  const shop: OnRail[] = first ? lived.filter(k => !rail.some(h => h.year === k.year)).map(k => ({...k, price: SHIRT_PRICE, can: o.money >= SHIRT_PRICE})) : []
  const shelf: Kept[] = o.keeps.flatMap((k): Kept[] => {
    const s = o.sources.find(x => x.keep === k)
    if (!s) return [{...(o.mended?.includes(k) ? {mended: true} : {}), id: k, nameKey: `story.keep.${k}`, mission: '', age: null, year: null, lineKey: o.noted?.(k) ?? null, momentKey: null, film: FILM_OF_KEEP[k] ?? null, art: null}]
    const m = o.moments[s.mission]
    return [{...(o.mended?.includes(k) ? {mended: true} : {}), id: k, nameKey: `story.keep.${k}`, mission: s.mission, age: s.age, year: yearOf(o.born, s.age), lineKey: `story.m.${s.mission}.aftermath`, momentKey: m ? `story.moment.${s.mission}.${m}.after` : null, film: FILM_OF_KEEP[k] ?? null, art: k === 'shirt' ? first?.src ?? null : null}]
  })
  const all = o.things?.cards.length ?? 0, n = o.cards.filter(id => o.things?.cards.some(c => c.id === id)).length
  const dads = dadsRailOf(o.things, o.born, o.dadsRail ?? null)
  return {dads, rail, shop, seasons: Math.max(lived.length, rail.length), shelf, stubs: [...o.stubs], stickers: {n, all}, money: o.money, total: rail.length + shelf.filter(k => k.id !== 'shirt').length + o.stubs.length + o.stubs.filter(s => s.clipped).length + n + (dads?.shirts.length ?? 0)}
}

/** his shirts: the club's real home shirts of the seasons before the boy's first (as many as are on file, the latest last); one fewer when one went next door */
export function dadsRailOf(things: HoodThings | null | undefined, born: number | null | undefined, answer: string | null): DadsRail | null {
  if (answer !== 'all' && answer !== 'gave-one') return null
  const before = yearOf(born, FIRST_SHIRT_AGE), gaveOne = answer === 'gave-one'
  const his = before === null ? [] : (things?.kits ?? []).filter(k => k.year < before).sort((a, b) => a.year - b.year).slice(-DADS_RAIL_MAX)
  return {shirts: gaveOne ? his.slice(0, -1) : his, gaveOne}
}

/** buying a shirt off the rail: the year joins what he owns and the money is spent; null when he cannot */
export function buyShirt(c: Cupboard, year: number, shirts: readonly number[]): {shirts: number[]; money: number} | null {
  const k = c.shop.find(s => s.year === year)
  if (!k || !k.can) return null
  return {shirts: [...shirts, year].sort((a, b) => a - b), money: c.money - k.price}
}
