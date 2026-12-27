/**
 * LIFE · who wears which set. Pure and seeded: the same person in the same year is always dressed the same, on every visit
 * and on every device.
 *   ownOutfit     one of our people, by his id, his age and whether there is a match today
 *   strangerSets  what may be seen on a passer-by of this body, year and day (the index asked a question)
 *   strangerOutfit one of them, chosen by who he is
 * A colour the club bans (its rival's) is never worn: the next choice is, or a grey. No yellow on Hapoel Tel Aviv.
 */
import {isYellow, seedOf, type IdleKind} from '../hood/streetWear'
import {HAND_IDLES, HATS, IN_HAND, LONG, PIECES, type Hue, type Hues, type Outfit, type Piece, type PieceId, type Wearer, type WearSet} from './types'
import {SETS, setsOf} from './sets'

export type Cloth = {club: string; /** the club's two colours */ p: string; s: string; banned?: (hex: string) => boolean}
export type Day = {year: number; match: boolean}
const NO_YELLOW = new Set(['hapoel-tel-aviv'])
const deepOf = (hex: string) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.62).toString(16).padStart(2, '0')).join('')

/** a set's colour on this person: the club's own by name; a banned or a yellow one gives way to the next, then to a grey */
export function hueOf(h: Hues, n: number, c: Cloth): string {
  const list = (typeof h === 'string' ? [h] : h) as readonly Hue[]
  for (let i = 0; i < list.length; i++) {
    const x = list[(n + i) % list.length]!
    // the club's own colours are its own, whatever the policy says of strangers' clothes
    if (x === 'club') return c.p; if (x === 'club2') return c.s; if (x === 'deep') return deepOf(c.p)
    if (!c.banned?.(x) && !(NO_YELLOW.has(c.club) && isYellow(x))) return x
  }
  return '#6f737b'
}
export const pieceIn = (id: PieceId, year: number): boolean => { const [from, to] = PIECES[id] as readonly [number, number | null]; return year >= from && (to === null || year <= to) }
const pieceId = (p: Piece): PieceId => typeof p === 'string' ? p : p[0]
/** pieces of a set this year may show (a piece ahead of its time is left at home; the set still stands) */
const piecesIn = (s: WearSet, year: number) => (s.pieces ?? []).filter(p => pieceIn(pieceId(p), year))

/** a kit's season on this person: this year's, one of the last three, or one of ten to thirty years ago */
export function kitYear(k: 'season' | 'recent' | 'old', year: number, n: number, has: (y: number) => boolean): number | null {
  // no more than three old and two recent shirts stand in a street at once: every shirt is a picture on the card
  const from = k === 'season' ? [year] : k === 'recent' ? [year - 1 - n % 2] : [year - 12 - (n % 3) * 7]
  for (const y of from) for (let d = 0; d <= 4; d++) { if (has(y - d)) return y - d; if (k === 'old' && y + d < year - 5 && has(y + d)) return y + d }
  return null
}

export function outfitOf(s: WearSet, seed: number, c: Cloth, o: {scenePieces?: readonly PieceId[]; year: number; hasKit?: (y: number) => boolean}): Outfit {
  const n = (k: number) => seedOf(seed, k) % 997, hue = (h: Hues | undefined, k: number, or: string) => h === undefined ? or : hueOf(h, n(k), c)
  const kit = s.top.cut === 'jersey' ? kitYear(s.top.kit, o.year, n(9), o.hasKit ?? (() => false)) : null
  // a season the archive has no shirt for: a plain shirt in the club's colours, never an invented kit
  const top = s.top.cut === 'jersey' ? {cut: 'training' as const, a: c.p, b: c.s, c: c.s, long: false}
    : (() => { const a = hue(s.top.a, 1, c.p), b = hue(s.top.b, 2, a); return {cut: s.top.cut, a, b, c: hue(s.top.c, 3, b), long: s.top.sleeves ? s.top.sleeves === 'long' : LONG.has(s.top.cut), ...(s.top.no ? {no: s.top.no} : {})} })()
  let ba = hue(s.bottom.a, 4, '#2f323a')
  // never the trousers of the top's own colour, unless the set says a suit or a tracksuit
  if (ba === top.a && !(s.top.cut !== 'jersey' && s.bottom.a === s.top.a)) ba = '#2f323a'
  const pieces = piecesIn(s, o.year).filter(p => !o.scenePieces || o.scenePieces.includes(pieceId(p))).map((p, i) => { const a = hue(typeof p === 'string' ? undefined : p[1], 10 + i, '#6b655c'); return {id: pieceId(p), a, b: hue(typeof p === 'string' ? undefined : p[2], 20 + i, a)} })
  const busy = pieces.some(p => IN_HAND.has(p.id)), idles = s.idle ?? (busy ? [...HAND_IDLES].filter(k => k !== 'phone') : null)
  const bottom = {cut: s.bottom.cut, a: ba, b: hue(s.bottom.b, 5, ba)}, shoes = s.shoes ? hue(s.shoes, 6, '#3a3c44') : null
  const key = [s.id, kit ?? '', top.a, top.b, top.c, bottom.a, bottom.b, shoes ?? '', ...pieces.map(p => p.id + p.a + p.b)].join('|')
  return {id: s.id, key, top, kit, bottom, shoes, ...(s.make && shoes ? {shoe: {cut: s.make, a: shoes, b: shoes, c: '#2a201a'}} : {}), pieces, hat: pieces.some(p => HATS.has(p.id)), scarf: pieces.some(p => p.id === 'scarf'), idle: idles ? idles[n(7) % idles.length]! as IdleKind : undefined}
}

const inYears = (s: WearSet, y: number) => y >= s.years[0] && (s.years[1] === null || y <= s.years[1])
/** the set one of our people wears now; null when the book has none for him at this age (he keeps the clothes he has) */
export function ownSet(who: string, o: {age: number; fits?: Wearer; club?: string} & Day): WearSet | null {
  const mine = setsOf(who).filter(s => inYears(s, o.year) && (!s.not || s.not !== o.club) && (!s.ages || (o.age >= s.ages[0] && o.age <= s.ages[1])) && (!o.fits || s.fits.includes(o.fits)))
  return mine.find(s => s.when === (o.match ? 'match' : 'day')) ?? mine.find(s => !s.when) ?? null
}
export function ownOutfit(who: string, c: Cloth, o: {scenePieces?: readonly PieceId[]; age: number; fits?: Wearer; hasKit?: (y: number) => boolean} & Day): Outfit | null {
  const s = ownSet(who, {...o, club: c.club}); if (!s) return null
  let h = 0; for (let i = 0; i < who.length; i++) h = h * 31 + who.charCodeAt(i) | 0
  return outfitOf(s, seedOf(h), c, {...o,scenePieces: o.scenePieces ?? s.keeps ?? []})
}

/** what a passer-by of this body may wear. `fan`: he has the club on him (the level says who does) */
export function strangerSets(o: {fits: Wearer; fan: boolean} & Day): {s: WearSet; w: number}[] {
  return SETS.filter(s => s.group !== 'named' && s.fits.includes(o.fits) && inYears(s, o.year) && (o.fan ? s.group !== 'street' : s.group === 'street') && (!s.when || (s.when === 'match') === o.match))
    // the active end comes out for the match; on another day a supporter is an ordinary man in his club's shirt
    .map(s => ({s, w: (s.weight ?? 1) * (s.group === 'terrace' ? (o.match ? 1 : 0.25) : 1) * (s.years[1] !== null ? 1.5 : 1)}))
}
export function strangerOutfit(seed: number, c: Cloth, o: {fits: Wearer; fan: boolean; recent?: string[]; hasKit?: (y: number) => boolean} & Day): Outfit | null {
  const all = strangerSets(o); if (!all.length) return null
  const sum = all.reduce((a, x) => a + x.w, 0)
  const pick = (k: number) => { let x = (seedOf(seed, 77, k) % 10007) / 10007 * sum; for (const {s, w} of all) { x -= w; if (x < 0) return s } return all[all.length - 1]!.s }
  // the last few people on the street are remembered: the next one is somebody else
  let s = pick(0); for (let k = 1; k < 8 && o.recent?.includes(s.id); k++) s = pick(k)
  if (o.recent) { o.recent.push(s.id); if (o.recent.length > 5) o.recent.shift() }
  return outfitOf(s, seed, c, o)
}

/** the index asked by a scene: every set with these tags */
export const findSets = (q: {group?: WearSet['group']; who?: string; fits?: Wearer; year?: number; match?: boolean; piece?: PieceId}): WearSet[] => SETS.filter(s =>
  (!q.group || s.group === q.group) && (!q.who || !!s.who?.includes(q.who)) && (!q.fits || s.fits.includes(q.fits)) && (q.year === undefined || inYears(s, q.year))
  && (q.match === undefined || !s.when || (s.when === 'match') === q.match) && (!q.piece || (s.pieces ?? []).some(p => pieceId(p) === q.piece)))
export const wearerOf = (o: {child?: boolean; female?: boolean; grey?: boolean; teen?: boolean}): Wearer => o.child ? (o.female ? 'girl' : 'boy') : o.grey ? (o.female ? 'elderwoman' : 'elder') : o.teen ? 'teen' : o.female ? 'woman' : 'man'
