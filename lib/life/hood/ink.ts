/**
 * LIFE · THE TATTOO ROOM (owner, 27.12.2026: "a tattoo artist's room, open from sixteen: tattoos for our character, for the
 * money of the game, by the club's crest and by things of our story"). Pure.
 *
 * One line is one drawing of ours (`rush-render/look/inkArt.ts` draws it, on the wall and on him alike). Most have a price
 * and nothing else; three are drawn only for the one who lived the thing: the stub he kept, the coach he took, his own key.
 * Ink stays: what is on him cannot be taken off, only covered by another. State is one flag of the save for each part of the
 * body, `ink:<part>`. It changes nothing in the game: no result, no price, no talk.
 */
export const INK_FROM = 16
export const INK_ROOM = 'tattoo'
/** where a needle may go: what his clothes leave bare on a street */
export const INK_PARTS = ['foreR', 'foreL', 'neck', 'calfR', 'calfL'] as const
export type InkPart = typeof INK_PARTS[number]
export type InkArt = 'crest' | 'founded' | 'born' | 'band' | 'terrace' | 'walk' | 'ball' | 'radio' | 'lights' | 'paw' | 'gate' | 'stub' | 'coach' | 'key'
export type InkDesign = {id: InkArt; price: number; /** drawn only for the one who holds one of these from his story */ keeps?: readonly string[]; /** it goes round a limb, so it has no place on the neck */ round?: true}
export const INK: readonly InkDesign[] = [
  {id: 'crest', price: 9},
  {id: 'walk', price: 8},
  {id: 'founded', price: 7},
  {id: 'terrace', price: 7},
  {id: 'gate', price: 6},
  {id: 'band', price: 6, round: true},
  {id: 'lights', price: 5},
  {id: 'radio', price: 5},
  {id: 'ball', price: 4},
  {id: 'born', price: 4},
  {id: 'paw', price: 3},
  {id: 'stub', price: 5, keeps: ['ticket', 'folded-ticket', 'away-ticket']},
  {id: 'coach', price: 5, keeps: ['coach-sign', 'coach-list']},
  {id: 'key', price: 5, keeps: ['own-key', 'the-key']},
]
type Flags = Readonly<Record<string, string | number | boolean>>
export type InkState = {age: number; money: number; flags: Flags; keeps: readonly string[]}
/** what the artist knows of the club and of him: a drawing without its fact is not on the wall */
export type InkFacts = {crest: string | null; founded: number | null; born: number | null; /** the supporters' gate, where its number is sourced */ gate: string | null; p: string; s: string}
export const inkFlag = (at: InkPart) => `ink:${at}`
const BY = new Map(INK.map(d => [d.id as string, d]))
export const inkDesign = (id: unknown): InkDesign | null => typeof id === 'string' ? BY.get(id) ?? null : null
export const inkOpen = (age: number): boolean => age >= INK_FROM
/** the drawing has what it is made of */
export const inkKnown = (d: InkDesign, f: InkFacts): boolean => d.id === 'crest' ? !!f.crest : d.id === 'founded' ? f.founded !== null : d.id === 'born' ? f.born !== null : d.id === 'gate' ? !!f.gate : true
export const inkLived = (d: InkDesign, s: Pick<InkState, 'keeps'>): boolean => !d.keeps || d.keeps.some(k => s.keeps.includes(k))
export const inkFits = (d: InkDesign, at: InkPart): boolean => !(d.round && at === 'neck')

export type InkMark = {at: InkPart; art: InkArt; /** the needle has not touched him: a stencil on the skin */ stencil?: boolean}
/** what is on him, in the order of the body's parts */
export function inkOn(flags: Flags, trying: InkMark | null = null): InkMark[] {
  return INK_PARTS.flatMap((at): InkMark[] => { if (trying?.at === at) return [{...trying, stencil: true}]
    const d = inkDesign(flags[inkFlag(at)]); return d && inkFits(d, at) ? [{at, art: d.id}] : [] })
}
export const inkKey = (marks: readonly InkMark[]): string => marks.map(m => `${m.at}:${m.art}${m.stencil ? '?' : ''}`).join('|')

export type InkTile = InkDesign & {/** on this part already */ on: boolean; /** he lived what it tells */ lived: boolean; /** coins still missing */ need: number}
/** the wall of drawings for one part, always in one order (a sheet does not move because he paid for it): what he has not lived hangs last */
export function inkWall(at: InkPart, s: InkState, f: InkFacts): InkTile[] {
  return INK.filter(d => inkKnown(d, f) && inkFits(d, at)).map((d): InkTile => ({...d, on: s.flags[inkFlag(at)] === d.id, lived: inkLived(d, s), need: Math.max(0, d.price - s.money)})).sort((a, b) => +!a.lived - +!b.lived)
}
/** the needle: paid and on him in one move, or null when it may not be */
export function inkHim<S extends InkState>(s: S, at: InkPart, id: string, f: InkFacts): S | null {
  const d = inkDesign(id); if (!d || !inkOpen(s.age) || !inkKnown(d, f) || !inkLived(d, s) || !inkFits(d, at) || s.flags[inkFlag(at)] === id || s.money < d.price) return null
  return {...s, money: s.money - d.price, flags: {...s.flags, [inkFlag(at)]: id}}
}
