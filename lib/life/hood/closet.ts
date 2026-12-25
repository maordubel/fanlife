/**
 * LIFE · HIS CLOTHES (owner, 25.12.2026: "really dress our character as every player wants: club shirts, our shop's shirts
 * and some street tops, several trousers, several shoes; bought in the game's shop or won while playing"). Pure.
 *
 * The club's shirts are the wardrobe's (`wardrobe.ts`) and the shop's designs are `shopWear.ts`; this is everything else he
 * can put on: a street top in the shirt's place, trousers, a pair of shoes, something on his head, something he carries.
 * One line is one thing: sewn by the same tailor that dresses the street (`rush-render/human/coat.ts`, `shoes.ts`,
 * `outfit.ts`), so nothing here is a picture stuck on him. Each belongs to the years it was worn: the shelf grows with him.
 * No maker's name, logo or registered mark is drawn (rule life-closet). State is flags of the save: `owned:wear:<id>` and
 * `on:<slot>`. Nothing he wears changes a result, a price or a talk.
 */
import {bannedColour} from '../rush-render/colour'
import type {VoxelSkin} from '../universal/skin'
import {hueOf, pieceIn, type Cloth} from '../wardrobe/pick'
import {BOTTOM_CUTS, LONG, type BottomCut, type Hues, type Outfit, type PieceId, type ShoeCut, type TopCut} from '../wardrobe/types'
import type {KitWear} from './kitWear'
import {plainWorn} from '../../kit/worn/record'
import {ON_HEAD, ON_TOP, WEAR_HAT, WEAR_PRINT, type Flags} from './shopWear'

export const SLOTS = ['top', 'bottom', 'shoes', 'head', 'extra'] as const
export type Slot = typeof SLOTS[number]
type Get = {/** his from the first day */ mine: true} | {/** pocket money, at the FAN LIFE store */ price: number} | {/** left to him by a chapter he has lived */ won: string}
export type Garment = {id: string; slot: Slot; from: number; get: Get
  top?: {cut: TopCut; a: Hues; b?: Hues; c?: Hues}; bottom?: {cut: BottomCut; a: Hues; b?: Hues}; shoe?: {cut: ShoeCut; a: Hues; b: Hues; c: Hues}; piece?: {id: PieceId; a: Hues; b?: Hues}}

const WHITE = '#efebe2', CREAM = '#e6ddca', BLACK = '#212226', COAL = '#2c2d33', GREY = '#8d8f94', NAVY = '#23304c', OLIVE = '#5c6146', SAND = '#b49a7c', MINE = {mine: true} as const
const top = (id: string, from: number, get: Get, cut: TopCut, a: Hues, b?: Hues, c?: Hues): Garment => ({id, slot: 'top', from, get, top: {cut, a, b, c}})
const leg = (id: string, from: number, get: Get, cut: BottomCut, a: Hues, b?: Hues): Garment => ({id, slot: 'bottom', from, get, bottom: {cut, a, b}})
const pair = (id: string, from: number, get: Get, cut: ShoeCut, a: Hues, b: Hues, c: Hues): Garment => ({id, slot: 'shoes', from, get, shoe: {cut, a, b, c}})
const on = (slot: 'head' | 'extra', id: string, from: number, get: Get, piece: PieceId, a: Hues, b?: Hues): Garment => ({id, slot, from, get, piece: {id: piece, a, b}})

export const CLOSET: readonly Garment[] = [
  top('tee', 1950, MINE, 'tee', WHITE, WHITE),
  top('sailor', 1950, {won: 'old-photo'}, 'stripes', WHITE, 'club'),
  top('polo', 1960, {price: 3}, 'polo', NAVY, WHITE),
  top('flannel', 1965, {price: 4}, 'check', COAL, 'club'),
  top('track', 1970, {price: 5}, 'track', 'club', WHITE),
  top('denim', 1970, {won: 'shirt-swap'}, 'denim', '#4b6382', 'club', WHITE),
  top('bomber', 1978, {won: 'own-seat'}, 'bomber', OLIVE, BLACK, '#c06a3a'),
  top('windbreaker', 1984, {won: 'first-away'}, 'windbreaker', '#2f7f86', '#5a4584', WHITE),
  top('hoodie', 1985, {price: 5}, 'hoodie', GREY, GREY, 'club'),
  top('faded', 1985, {price: 3}, 'faded', BLACK, CREAM),
  leg('blue-jeans', 1950, MINE, 'jeans', '#4b6382'),
  leg('gym-shorts', 1950, MINE, 'shorts', 'club', 'club2'),
  leg('khaki', 1950, {price: 3}, 'trousers', SAND),
  leg('track-pants', 1970, {price: 4}, 'joggers', BLACK, WHITE),
  leg('sweats', 1970, {price: 3}, 'joggers', GREY, GREY),
  leg('black-jeans', 1978, {price: 3}, 'jeans', COAL),
  leg('ripped', 1986, {price: 4}, 'ripped', '#6d86a3'),
  leg('cargo', 1991, {won: 'the-wall'}, 'cargo', '#4a4d45'),
  pair('court', 1965, MINE, 'court', WHITE, 'club', WHITE),
  pair('runner', 1974, {price: 4}, 'runner', '#3d5a80', NAVY, WHITE),
  pair('boot', 1973, {price: 5}, 'boot', '#a86f45', '#4a3222', '#4a3222'),
  pair('skate', 1977, {price: 4}, 'skate', BLACK, WHITE, WHITE),
  pair('high', 1985, {won: 'lost-ball'}, 'high', 'club', BLACK, WHITE),
  pair('chunky', 1997, {price: 5}, 'chunky', WHITE, '#b9bcc2', '#9a9da4'),
  on('head', 'beanie', 1950, {won: 'gang-gate'}, 'beanie', 'club', 'club2'),
  on('head', 'cap', 1980, {price: 2}, 'cap', 'club', WHITE),
  on('head', 'cap-back', 1990, {price: 2}, 'cap-back', BLACK, WHITE),
  on('extra', 'wristband', 1970, MINE, 'wristband', 'club', 'club2'),
  on('extra', 'satchel', 1950, {price: 3}, 'sling-bag', OLIVE, BLACK),
  on('extra', 'headphones', 1980, {price: 4}, 'headphones', BLACK, 'club'),
  on('extra', 'pouch', 1985, {price: 3}, 'belt-pouch', BLACK, 'club'),
  on('extra', 'crossbody', 1990, {price: 3}, 'chest-pouch', BLACK, 'club'),
]
/** zipped or pulled on: one closed body, whatever jacket his own look has under it */
const WHOLE: ReadonlySet<TopCut> = new Set(['hoodie', 'track', 'windbreaker', 'bomber'])
const BY = new Map(CLOSET.map(g => [g.id, g]))
export const garment = (id: unknown): Garment | null => typeof id === 'string' ? BY.get(id) ?? null : null
export const wearFlag = (id: string) => `owned:wear:${id}`
export const onFlag = (s: Slot) => s === 'top' ? ON_TOP : s === 'head' ? ON_HEAD : `on:${s}`

export type ClosetState = {flags: Flags; /** the chapters he has lived */ done: readonly string[]; /** the year he lives in */ year: number | null}
export const hasWear = (g: Garment, s: Pick<ClosetState, 'flags' | 'done'>): boolean => 'mine' in g.get || !!s.flags[wearFlag(g.id)] || 'won' in g.get && s.done.includes(g.get.won)
/** a thing of its years: nothing on the shelf before anybody wore it */
export const inYears = (g: Garment, year: number | null): boolean => year === null || year >= g.from && (!g.piece || pieceIn(g.piece.id, year))
export type ClosetItem = Garment & {has: boolean; on: boolean}
/** one slot's shelf: what he has first, then what he can still get, in the order it came into the world */
export function shelfOf(slot: Slot, s: ClosetState): ClosetItem[] {
  const w = wornIn(slot, s)?.id
  return CLOSET.filter(g => g.slot === slot && inYears(g, s.year)).map(g => ({...g, has: hasWear(g, s), on: g.id === w})).sort((a, b) => Number(b.has) - Number(a.has) || a.from - b.from)
}
/** what he has on there, or null: the season's shirt, his own jeans, his own shoes, nothing */
export function wornIn(slot: Slot, s: ClosetState): Garment | null { const g = garment(s.flags[onFlag(slot)]); return g && g.slot === slot && hasWear(g, s) && inYears(g, s.year) ? g : null }

const without = (f: Flags, k: string): Flags => { if (!(k in f)) return f; const o = {...f}; delete o[k]; return o }
/** a tap puts it on, the same tap again takes it off. A street top takes the shop's top off; choosing a shirt takes this off (`wardrobe.chooseShirt`, `shopWear.togglePrint`) */
export function toggleWear(s: ClosetState, id: string): Flags {
  const g = garment(id); if (!g || !hasWear(g, s) || !inYears(g, s.year)) return s.flags
  if (s.flags[onFlag(g.slot)] === id) return without(s.flags, onFlag(g.slot))
  return {...(g.slot === 'top' ? without(s.flags, WEAR_PRINT) : g.slot === 'head' ? without(s.flags, WEAR_HAT) : s.flags), [onFlag(g.slot)]: id}
}
/** his own clothes again there */
export const takeOff = (f: Flags, slot: Slot): Flags => without(f, onFlag(slot))

export type ClosetSkin = Pick<VoxelSkin, 'p' | 's'> & Parameters<typeof bannedColour>[1]
export const clothOf = (club: string, skin: ClosetSkin): Cloth => ({club, p: skin.p, s: skin.s, banned: hx => bannedColour(hx, skin)})
/**
 * What the body is given: `base` is the season's shirt or the shop's thing he has on (or null, his plain tee), and what he
 * chose here goes over and under it. The same clothes are the same key, so he is sewn once.
 */
export function closetWear(s: ClosetState, base: KitWear | null, c: Cloth): KitWear | null {
  const t = wornIn('top', s), b = wornIn('bottom', s), sh = wornIn('shoes', s), h = wornIn('head', s), x = wornIn('extra', s)
  if (!t && !b && !sh && !h && !x) return base
  const hue = (v: Hues | undefined, or: string) => v === undefined ? or : hueOf(v, 0, c), was = t ? null : base?.outfit ?? null
  const ta = t?.top ? hue(t.top.a, c.p) : was?.top.a ?? WHITE, tb = t?.top ? hue(t.top.b, ta) : was?.top.b ?? ta
  const hatPrint = !h ? base?.outfit?.hatPrint : undefined
  const pieces = [h, x].flatMap(g => { if (!g?.piece) return []; const a = hue(g.piece.a, c.p); return [{id: g.piece.id, a, b: hue(g.piece.b, a)}] }).concat(t?.top?.cut === 'hoodie' ? [{id: 'hood', a: ta, b: WHITE}] : [])
  const outfit: Outfit = {
    id: 'closet', key: `closet|${[t, b, sh, h, x].map(g => g?.id ?? '').join('|')}|${was?.print ?? ''}|${hatPrint ?? ''}|${c.p}`, only: true, parts: {top: !!t, bottom: !!b},
    top: t?.top ? {cut: t.top.cut, a: ta, b: tb, c: hue(t.top.c, tb), long: LONG.has(t.top.cut)} : was?.top ?? {cut: 'tee', a: ta, b: tb, c: tb, long: false}, kit: null,
    bottom: b?.bottom ? (() => { const a = hue(b.bottom.a, '#2f323a'); return {cut: b.bottom.cut, a, b: hue(b.bottom.b, a)} })() : {cut: BOTTOM_CUTS[0], a: '#2f323a', b: '#2f323a'},
    ...(t?.top && WHOLE.has(t.top.cut) ? {whole: true} : {}), shoes: null, ...(sh?.shoe ? {shoe: {cut: sh.shoe.cut, a: hue(sh.shoe.a, WHITE), b: hue(sh.shoe.b, BLACK), c: hue(sh.shoe.c, WHITE)}} : {}),
    pieces, hat: !!h || !!hatPrint, scarf: false, ...(was?.print ? {print: was.print} : {}), ...(hatPrint ? {hatPrint} : {})}
  if (base && !t) return {...base, outfit, key: `${base.key}|${outfit.key}`}
  return {pattern: 'plain', main: ta, second: tb, sleeve: ta, collar: tb, count: 0, at: [], worn: plainWorn({id: `closet:${t?.id ?? 'plain'}`, year: 0, season: '', svg: '', main: ta, trim: tb, sleeve: ta}), season: '', year: 0, url: '', read: true, outfit, bare: true, key: outfit.key}
}
/** what the store sells of it this year: everything with a price */
export const closetForSale = (year: number | null): (Garment & {get: {price: number}})[] => CLOSET.filter((g): g is Garment & {get: {price: number}} => 'price' in g.get && inYears(g, year))

/** the picture of a thing: the thing itself, off the body the game dresses (`scripts/life/closet-shots.mjs tiles`); in the club's colours it has one for each club */
const OWN_COLOURS = ['hapoel-tel-aviv', 'panathinaikos']
export const inClubColours = (g: Garment): boolean => [g.top, g.bottom, g.shoe, g.piece].some(x => !!x && Object.values(x).some(v => typeof v === 'string' && /^(club|club2|deep)$/.test(v)))
export const tileOf = (g: Garment, club: string): string => `/life/closet/${inClubColours(g) ? `${OWN_COLOURS.includes(club) ? club : OWN_COLOURS[0]}/` : ''}${g.id}.webp`
