/**
 * LIFE · the hood — WHAT IS PASTED UP IN HIS STREET (the owner, 30.11.2026: "people enjoy simply walking about the
 * world, seeing things they recognise and are moved by"). Pure.
 *
 * On the lamp posts of his street there are small bill frames, as in any football town. What is pasted in them is the
 * club's own, and of his own years: the crest, this season's shirt and the shirts of the seasons he has already lived
 * (never one from his future), and the stickers he himself has found, newest first; while his pockets are empty, the
 * faces of his own years that the album holds. The same life always sees the same bills; another year, others.
 * Nothing here is drawn by us: every picture is the club pack's own (`things.ts`), and a club with none has bare posts.
 */
import {cardsHeld, type HoodThings} from './things'

export const BOARDS = {/** how many different bills the street shows at once */ max: 9, /** shirts of earlier seasons beside this season's */ shirts: 3} as const

/** the pictures on the street's bill frames, in the order the posts take them */
export function boardsFor(things: HoodThings | null | undefined, year: number | null, have: readonly string[]): string[] {
  if (!things) return []
  const out: string[] = []
  const push = (s: string | null | undefined) => { if (s && !out.includes(s) && out.length < BOARDS.max) out.push(s) }
  // the shirts he has lived: this season's first, then back through the years, a few seasons apart
  const lived = things.kits.filter(k => year === null || k.year <= year).sort((a, b) => b.year - a.year)
  const shirts: string[] = []; let last = Infinity
  for (const k of lived) { if (shirts.length > BOARDS.shirts) break; if (last - k.year >= 3 || last === Infinity) { shirts.push(k.src); last = k.year } }
  // his own stickers (the newest he found first); with none yet, faces of his own years
  const mine = cardsHeld(things, have).filter(c => c.src).map(c => c.src!).reverse()
  const faces = mine.length ? mine : things.cards.filter(c => c.src && (year === null || (c.from <= year && c.to >= year - 6))).sort((a, b) => b.from - a.from || a.id.localeCompare(b.id)).map(c => c.src!)
  push(shirts[0]); push(things.crest)
  // then turn about: a face, a shirt, a face …
  for (let i = 0; i < BOARDS.max; i++) { push(faces[i]); push(shirts[i + 1]) }
  return out
}
