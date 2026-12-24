/**
 * LIFE · THE FAN LIFE SHOP'S OWN DESIGNS, WORN (owner, 24.12.2026: the shop's designs as clothes in the game, FULL PRINT
 * first, "and let the characters wear them too"). Pure: no three, no DOM, no money.
 *
 * One line is one design of the site's shop. A FULL PRINT is a picture over the whole garment (a tee, a sweatshirt, a
 * bucket hat); a chest print lies on a white or a black tee where the product's photograph shows it. The tee is a shirt
 * record like any other (`lib/kit/worn`); the sweatshirt and the hat are an outfit's (`human/coat.ts`, `human/outfit.ts`).
 * Pictures: `public/life/cloth/prints/<id>/`, baked by `scripts/life/prints/bake.py` from the files the printer gets.
 * Sold in the in-game FAN LIFE store for pocket money (`hood/stores.ts`): nothing here is a real product or its price.
 */
import type {Mark, WornKit} from '../../kit/worn/record'
import type {Outfit, Wearer} from '../wardrobe/types'

export type PrintGarment = 'tee' | 'sweat' | 'bucket'
/** a design on a garment: `leoforos-78.sweat` */
export type PrintRef = `${string}.${PrintGarment}`
export type PrintDesign = {
  /** the folder of its pictures */ id: string
  /** the club it is listed under on the site, or `fanlife` */ subject: string
  title: string
  garments: readonly PrintGarment[]
  /** the cloth before its picture has arrived, and the sleeves' */ base: string; sleeve: string
  /** a chest print: where it lies (metres on a grown man's shirt), absent on a FULL PRINT */ chest?: readonly Pick<Mark, 'x' | 'y' | 'w' | 'r' | 'on'>[]
  /** drawn for grown men (police, drink, a blade): never worn or sold under eighteen */ adult?: true
  /** gold in the drawing: never in Hapoel Tel Aviv's street (rule yellow-hapoel-only) */ yellow?: true
}
const ALL = ['tee', 'sweat', 'bucket'] as const, WHITE = '#efeeea', BLACK = '#17171a'
const full = (id: string, subject: string, title: string, base: string, sleeve: string): PrintDesign => ({id, subject, title, garments: ALL, base, sleeve})
const tee = (id: string, subject: string, title: string, chest: NonNullable<PrintDesign['chest']>, o: Pick<PrintDesign, 'adult' | 'yellow'> & {cloth?: string} = {}): PrintDesign => { const {cloth = WHITE, ...rest} = o; return {id, subject, title, garments: ['tee'], base: cloth, sleeve: cloth, chest, ...rest} }

export const PRINTS: readonly PrintDesign[] = [
  full('leoforos-78', 'panathinaikos', 'Leoforos 78', '#7d6d58', '#1d522f'),
  full('neo-faliro-75', 'olympiacos', 'Neo Faliro 75', '#936e58', '#8c2122'),
  full('nea-filadelfeia', 'aek-athens', 'Nea Filadelfeia', '#9a8563', '#a98b1a'),
  full('green-mountain', 'maccabi-haifa', 'Under the Green Mountain', '#7a7359', '#1f5933'),
  full('white-hill', 'zrinjski-mostar', 'Under the White Hill', '#927a63', '#892e31'),
  full('the-jungle', 'celtic', 'The Jungle', '#615c52', '#1c5430'),
  full('millerntor-nights', 'st-pauli', 'Millerntor Nights', '#7e6756', '#453426'),
  tee('match-and-fans', 'panathinaikos', 'Match and Fans', [{x: 0, y: 0.381, w: 0.297, r: 1.3391}]),
  tee('red-or-dead', 'olympiacos', 'Red Or Dead', [{x: 0, y: 0.478, w: 0.3, r: 0.5578}], {cloth: BLACK, adult: true}),
  tee('the-worker', 'hapoel-tel-aviv', 'The Worker', [{x: 0, y: 0.5, w: 0.167, r: 0.2953}]),
  tee('father-to-son', 'fanlife', 'From F2S', [{x: 0, y: 0.42, w: 0.242, r: 1.1}]),
  tee('football-forever', 'fanlife', 'Football. Forever.', [{x: 0, y: 0.45, w: 0.277, r: 0.6797}]),
  tee('90th-minute', 'fanlife', '90th Minute Goal', [{x: 0, y: 0.455, w: 0.165, r: 1.0863}]),
  tee('sixties', 'fanlife', '60’s', [{x: 0, y: 0.47, w: 0.301, r: 0.5578}]),
  tee('forever-ground', 'fanlife', 'Football Forever', [{x: 0.085, y: 0.49, w: 0.07, r: 0.9906}, {x: 0, y: 0.382, w: 0.3, r: 0.9906, on: 'back'}], {yellow: true}),
  tee('manager-winner', 'fanlife', 'FM Winner', [{x: 0, y: 0.475, w: 0.21, r: 0.5359}]),
  tee('glory-days', 'fanlife', 'GLORY DAYS', [{x: 0, y: 0.383, w: 0.317, r: 1.2641, on: 'back'}], {yellow: true}),
  tee('ffl', 'fanlife', 'F.F.L', [{x: 0, y: 0.382, w: 0.332, r: 1.3391, on: 'back'}], {adult: true, yellow: true}),
  tee('the-1312', 'fanlife', 'The 1312 one', [{x: 0, y: 0.477, w: 0.26, r: 0.6891, on: 'back'}], {adult: true}),
]
const BY_ID = new Map(PRINTS.map(d => [d.id, d]))
export const GROWN = 18
export const printFile = (id: string, f: string) => `/life/cloth/prints/${id}/${f}.webp`
/** a design on a garment, or null when there is no such thing (an old save, a design taken down) */
export function printOf(ref: unknown): {ref: PrintRef; d: PrintDesign; garment: PrintGarment} | null {
  if (typeof ref !== 'string') return null
  const at = ref.lastIndexOf('.'), d = BY_ID.get(ref.slice(0, at)), g = ref.slice(at + 1) as PrintGarment
  return d?.garments.includes(g) ? {ref: ref as PrintRef, d, garment: g} : null
}
/** what this club's street may show at this age: the club's own designs first, then FAN LIFE's line; never another club's */
export const printsFor = (club: string, age: number): PrintDesign[] => [club, 'fanlife'].flatMap(s => PRINTS.filter(d => d.subject === s)).filter((d, i, l) => l.indexOf(d) === i && (!d.adult || age >= GROWN) && !(d.yellow && club === 'hapoel-tel-aviv'))

/** the whole picture on the chest and again on the back: 0.644 m across, its foot just under the hem */
const BODY = {x: 0, y: 0.457, w: 0.644, r: 1200 / 802}, ARM = {x: 0, y: 0.128, w: 0.5, r: 409 / 800}
const TEES = new Map<string, WornKit>()
export function printTee(d: PrintDesign): WornKit {
  const had = TEES.get(d.id); if (had) return had
  const m = (f: string, at: Omit<Mark, 'k' | 'f'>): Mark => ({k: 'print', f: printFile(d.id, f), ...at})
  const k: WornKit = {id: `print:${d.id}:tee`, season: '', year: 0, slot: 'print', tags: [d.chest ? 'chest-print' : 'full-print', d.subject], grade: 'checked', svg: printFile(d.id, 'tee'), base: d.base, neck: 'crew', collar: d.base, sleeve: d.sleeve,
    marks: d.chest ? d.chest.map(at => ({k: 'sponsor', f: printFile(d.id, 'print'), ...at}))
      : [m('body', BODY), m('body', {...BODY, on: 'back'}), m('arm', {...ARM, on: 'left'}), m('arm', {...ARM, on: 'right'}), m('collar', {x: 0, y: 0, w: 1, r: 1, on: 'collar'})]}
  TEES.set(d.id, k); return k
}

/** the shop's clothes over a man's own: his trousers, his shoes, his hair stay his (`only`) */
export const shopOutfit = (sweat: PrintDesign | null, hat: PrintDesign | null): Outfit | null => !sweat && !hat ? null : ({
  id: 'shop', key: `shop|${sweat?.id ?? ''}|${hat?.id ?? ''}`, only: true, top: {cut: 'tee', a: sweat?.base ?? WHITE, b: sweat?.base ?? WHITE, c: sweat?.base ?? WHITE, long: !!sweat}, kit: null,
  bottom: {cut: 'trousers', a: '#2f323a', b: '#2f323a'}, shoes: null, pieces: [], hat: !!hat, scarf: false, ...(sweat ? {print: sweat.id} : {}), ...(hat ? {hatPrint: hat.id} : {})})

/* ───── on other people ───── */
/** printed cloth all over is a thing of the nineties on: nobody in an earlier street wears it */
export const PRINT_FROM = 1990
/** one in so many: a supporter on an ordinary day, on a match day (the club's shirt comes first), a passer-by */
export const PRINT_ODDS = {day: 0.22, match: 0.1, street: 0.08, hat: 0.3} as const
/** our own people who have something of the shop's in the drawer, worn when there is no match; whoever is not named here keeps his own clothes */
export const PRINT_PEOPLE: Readonly<Record<string, {garment: PrintGarment; from: number; pick: number}>> = {
  amit: {garment: 'tee', from: 13, pick: 0}, efi: {garment: 'sweat', from: 13, pick: 0}, 'man:2': {garment: 'tee', from: 0, pick: 1}, 'man:3': {garment: 'tee', from: 0, pick: 2}}
const part = (n: number, k: number) => { let x = Math.imul(n ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296 }
export type PrintAsk = {who?: string; age: number; seed: number; fits: Wearer; fan: boolean; year: number; match: boolean; /** a body the short-sleeved shirt is not cut for */ noTee?: boolean; club: string}
/** what of the shop's this person has on: the same person, the same day, always the same */
export function printWorn(o: PrintAsk): {top: PrintRef | null; hat: PrintRef | null} | null {
  if (o.year < PRINT_FROM) return null
  const own = o.who ? PRINT_PEOPLE[o.who] : undefined, age = o.who ? o.age : o.fits === 'man' || o.fits === 'woman' || o.fits === 'elder' || o.fits === 'elderwoman' ? 30 : 12
  if (o.who ? !own || o.match || o.age < own.from : o.fits === 'elder' || o.fits === 'elderwoman' || part(o.seed, 1) >= PRINT_ODDS[o.fan ? (o.match ? 'match' : 'day') : 'street']) return null
  // a passer-by wears the house's line; a supporter his own club's
  const list = printsFor(o.club, age).filter(d => o.who || o.fan || d.subject === 'fanlife'), can = (g: PrintGarment) => list.filter(d => d.garments.includes(g))
  if (own) { const of = can(own.garment); const g = of.length ? own.garment : 'tee', l = can(g); return l.length && !(g === 'tee' && o.noTee) ? {top: `${l[own.pick % l.length]!.id}.${g}`, hat: null} : null }
  const g: PrintGarment = o.noTee || part(o.seed, 2) < 0.45 && can('sweat').length ? 'sweat' : 'tee', l = can(g), hats = can('bucket')
  const top = l.length ? `${l[Math.floor(part(o.seed, 3) * l.length)]!.id}.${g}` as PrintRef : null
  // the hat goes with anything but the same picture under it
  const hat = hats.length && part(o.seed, 4) < PRINT_ODDS.hat ? hats[Math.floor(part(o.seed, 5) * hats.length)]! : null
  return top || hat ? {top, hat: hat && !top?.startsWith(hat.id + '.') ? `${hat.id}.bucket` : null} : null
}
