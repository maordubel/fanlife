/**
 * LIFE · the hood — the sticker album, a page to a season of his life (owner, 29.11.2026: "by seasons, by the relevant
 * years"; "a real understanding that he has to search and fill the album"). Pure.
 *
 * A page is a season he has lived (from the year the game opens, six years old, to the year he has reached). Its frames
 * are the men who wore the shirt that season (`CardThing.from`–`to`, THE ALBUM's own wing of the club), each frame
 * numbered, in the order they came to the club. A man found is pasted on EVERY page he played in: one sticker, all his
 * seasons. The page says how many are still out, and the page of the season he is living is the one the street feeds
 * (`things.ts → cardFound` takes this year's men first). A page with every frame filled is whole, and stays whole.
 * Nothing is invented: a season with no man on file has no page; a club with no birth year has one page of them all.
 */
import type {CardThing, HoodThings, KitThing} from './things'
import {cardFound, cardsHeld, kitOfYear} from './things'

export const ALBUM_FROM_AGE = 6
export type AlbumSlot = {no: number; card: CardThing; got: boolean}
export type AlbumPage = {/** the year the season began; null: the one page of a club with no years */ year: number | null; season: string; kit: KitThing | null; slots: AlbumSlot[]; got: number; all: number; whole: boolean; /** the season he is living now */ now: boolean}

export const seasonLabel = (year: number) => `${year}–${String((year + 1) % 100).padStart(2, '0')}`

export function albumPages(things: HoodThings | null | undefined, born: number | null | undefined, age: number, have: readonly string[]): AlbumPage[] {
  const cards = things?.cards ?? [], held = new Set(have)
  if (!cards.length) return []
  const order = (a: CardThing, b: CardThing) => a.from - b.from || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  const page = (year: number | null, season: string, men: CardThing[], now: boolean): AlbumPage => {
    const slots = [...men].sort(order).map((card, i) => ({no: i + 1, card, got: held.has(card.id)})), got = slots.filter(s => s.got).length
    return {year, season, kit: year === null ? null : kitOfYear(things, year), slots, got, all: slots.length, whole: slots.length > 0 && got === slots.length, now}
  }
  if (typeof born !== 'number') return [page(null, '', cards, true)]
  const out: AlbumPage[] = [], last = born + Math.max(ALBUM_FROM_AGE, age)
  for (let y = born + ALBUM_FROM_AGE; y <= last; y++) { const men = cards.filter(c => c.from <= y && c.to >= y); if (men.length) out.push(page(y, seasonLabel(y), men, y === last)) }
  // (the year he has reached may have no man on file: then the newest page he has is the one that is "now")
  if (out.length && !out.some(p => p.now)) out[out.length - 1] = {...out[out.length - 1]!, now: true}
  return out
}

export const pageNow = (pages: readonly AlbumPage[]): AlbumPage | null => pages.find(p => p.now) ?? pages[pages.length - 1] ?? null
/** the page a man is shown on when he is found: the season being lived if he played in it, else the nearest of his pages to it */
export function pageOfCard(pages: readonly AlbumPage[], id: string): AlbumPage | null {
  const mine = pages.filter(p => p.slots.some(s => s.card.id === id)), now = pageNow(pages)
  if (!mine.length) return null
  if (now && mine.includes(now)) return now
  const y = now?.year ?? 0
  return [...mine].sort((a, b) => Math.abs((a.year ?? 0) - y) - Math.abs((b.year ?? 0) - y))[0]!
}
/** the album as one line of numbers: men found of the men his pages hold, and whole pages */
export function albumCount(pages: readonly AlbumPage[]): {got: number; all: number; whole: number; pages: number} {
  const all = new Set<string>(), got = new Set<string>()
  for (const p of pages) for (const s of p.slots) { all.add(s.card.id); if (s.got) got.add(s.card.id) }
  return {got: got.size, all: all.size, whole: pages.filter(p => p.whole).length, pages: pages.length}
}
/** the pages a new sticker has just made whole (he had `before`, now has `before` + `id`) */
export function madeWhole(things: HoodThings | null | undefined, born: number | null | undefined, age: number, before: readonly string[], id: string): AlbumPage[] {
  const was = new Set(albumPages(things, born, age, before).filter(p => p.whole).map(p => p.year))
  return albumPages(things, born, age, [...before, id]).filter(p => p.whole && !was.has(p.year))
}

/* ── doubles (the screenplay's F07: the swap that fills a page) ──────────────────────────────────────────────────────
 * An envelope off the pavement is not always a new man: once he holds three, every fourth is one he already has. A
 * double is not a loss, it is what the swap wall takes: one double for one man he is missing, any day, on top of the
 * week's one kindness. Counted in the story's flags, so it is saved with the life. */
export const DOUBLES_FLAG = 'album:doubles', FINDS_FLAG = 'album:finds'
const num = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0
export const doublesOf = (flags: Readonly<Record<string, unknown>>): number => num(flags[DOUBLES_FLAG])
export const findsOf = (flags: Readonly<Record<string, unknown>>): number => num(flags[FINDS_FLAG])
/** is the envelope he has just picked up a man he already has? (told by the count: the same life finds the same doubles) */
export const isDouble = (o: {have: number; finds: number; left: number}): boolean => o.left === 0 ? o.have > 0 : o.have >= 3 && o.finds % 4 === 3
/** which man the double is: one he holds, a different one each time */
export const doubleOf = <T extends {id: string}>(held: readonly T[], finds: number): T | null => held.length ? held[finds % held.length]! : null
/** the flags after an envelope (`double`: it was one he had) and after a double went over the wall */
type Flags = Record<string, string | number | boolean>
export const afterFind = (flags: Readonly<Flags>, double: boolean): Flags => ({...flags, [FINDS_FLAG]: findsOf(flags) + 1, ...(double ? {[DOUBLES_FLAG]: doublesOf(flags) + 1} : {})})
export const afterSwapDouble = (flags: Readonly<Flags>): Flags => ({...flags, [DOUBLES_FLAG]: Math.max(0, doublesOf(flags) - 1)})

/**
 * The faces the street's stickers wear (look round, 1.12.2026: a sticker on the pavement is THE ALBUM's sticker, face
 * up). The k-th is the man the k-th envelope he picks up from now will be — the same rule the pickup itself follows
 * (`cardFound`, a double by `isDouble`/`doubleOf`) — so the one nearest him, the one he steps on, is the one he gets.
 */
export function streetFaces(things: HoodThings | null | undefined, year: number | null, have: readonly string[], flags: Readonly<Record<string, unknown>>, n: number): CardThing[] {
  const out: CardThing[] = [], own = [...have]
  let finds = findsOf(flags)
  for (let k = 0; k < n; k++) {
    const card = cardFound(things, year, own), held = cardsHeld(things, own)
    if ((card || held.length) && isDouble({have: held.length, finds, left: card ? 1 : 0})) out.push(doubleOf(held, finds)!)
    else if (card) { out.push(card); own.push(card.id) }
    else break
    finds++
  }
  return out
}

/* ── the hand (24.12.2026) ───────────────────────────────────────────────────────────────────────────────────────────
 * A sticker he comes by is his at once (`cards`, what every count of what he owns reads); it waits in his hand until he
 * sticks it into the album himself. The hand is one flag of the life, so it is saved with it and a reload never sticks for
 * him. A life from before the hand has none: everything it holds is on the pages. */
export const HAND_FLAG = 'album:hand'
export const handOf = (flags: Readonly<Record<string, unknown>>, have: readonly string[]): string[] => {
  const v = flags[HAND_FLAG], held = new Set(have)
  return typeof v === 'string' ? [...new Set(v.split('|'))].filter(id => held.has(id)) : []
}
export const intoHand = (flags: Readonly<Flags>, id: string): Flags => { const v = flags[HAND_FLAG], l = typeof v === 'string' && v ? v.split('|') : []; return l.includes(id) ? {...flags} : {...flags, [HAND_FLAG]: [...l, id].join('|')} }
export function outOfHand(flags: Readonly<Flags>, id: string): Flags {
  const v = flags[HAND_FLAG], l = (typeof v === 'string' ? v.split('|') : []).filter(x => x && x !== id), {[HAND_FLAG]: _, ...rest} = flags
  return l.length ? {...rest, [HAND_FLAG]: l.join('|')} : rest
}
/** how many of a page's men are stuck in it (the ones in his hand are his, and not on the page yet) */
export const stuckOn = (p: AlbumPage, hand: readonly string[]): number => p.slots.filter(s => s.got && !hand.includes(s.card.id)).length
/** the pages this sticker finishes when it goes in: every man of the season is his, and this was the last one in the hand */
export const finishes = (pages: readonly AlbumPage[], hand: readonly string[], id: string): AlbumPage[] =>
  pages.filter(p => p.whole && p.slots.some(s => s.card.id === id) && p.slots.every(s => s.card.id === id || !hand.includes(s.card.id)))
