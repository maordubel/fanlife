/**
 * LIFE · ONE MAN, A STICKER FOR EVERY DECADE (owner, 27.12.2026: "a player who appears in several years needs a different
 * sticker for each decade"). A man's sticker belongs to the pages of its own decade; the same man ten years on is another
 * sticker, in the shirt of those years, and it has to be found again. Pure.
 *
 * The first decade a life can live keeps the man's own id, so a life from before this rule loses nothing; each later one is
 * `<id>@<decade>`.
 */
import type {CardThing} from './things'

/** a life opens at six: the first season on a page of its album */
export const PAGES_FROM = 6
export const decadeOf = (year: number): number => Math.floor(year / 10) * 10
/** the decades of his seasons that this life can live */
export function decadesOf(c: Pick<CardThing, 'from' | 'to'>, born: number): number[] {
  const a = Math.max(c.from, born + PAGES_FROM), out: number[] = []
  for (let d = decadeOf(a); d <= c.to; d += 10) out.push(d)
  return out
}
/** whose sticker it is, whatever its decade */
export const manOf = (id: string): string => id.replace(/@\d{4}$/, '')
/** every man once for each decade; `prints`: the stickers pressed for them, by `<id>@<decade>` */
export function printings(cards: readonly CardThing[], born: number | null, prints: Readonly<Record<string, {file: string; rev: string}>>): CardThing[] {
  if (born === null) return [...cards]
  return cards.flatMap(c => { const ds = decadesOf(c, born); if (ds.length < 2) return [c]
    return ds.map((d, i): CardThing => { const p = prints[`${c.id}@${d}`]
      return {...c, id: i ? `${c.id}@${d}` : c.id, from: i ? d : c.from, to: Math.min(c.to, d + 9), decade: d, ...(p ? {src: `${p.file}?v=${p.rev}`} : {})} }) })
}
