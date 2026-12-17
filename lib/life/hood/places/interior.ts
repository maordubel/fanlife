/**
 * LIFE · the rooms — what a flat holds in a year and a town (owner, 17.12.2026: "rooms true to the decade and the city:
 * the radio, the scarf, the album, the television"; pack `03_INTERIOR_ART_DIRECTION`: "track acquisition and retirement
 * date per asset; no modern object in an earlier chapter").
 *
 * Pure: numbers and names only. `rush-render/look/home.ts` builds what this chooses. Every thing a room may show has the
 * years a street may show it (the same form as the street's own things, `../era.ts → EraItem`); older possessions persist
 * (a radio bought in 1978 is still on the sideboard in 1994), so a thing's `to` is when it LEAVES the flat, not when the
 * shops stopped selling it. The town decides the shell (windows, walls, the kitchen's tiles, how it is heated), never a
 * club's identity; no colour here is a club's, and nothing here is yellow.
 */
import {CLUB_TOWN, TOWN_PEOPLE, type LifeTown} from '@/lib/life/flowArtSpec'
import type {EraItem} from '@/lib/life/rush-render/era'
import {eraOf, type Era} from './worker'

/** the things a flat may hold, by the first and last year a LIFE street shows them in a home */
export const ROOM_ITEMS: Readonly<Record<string, EraItem>> = {
  // the radio on the sideboard: the wooden valve set the grandparents left, the transistor, the cassette radio, the hi-fi
  'radio-valve': {id: 'radio-valve', from: 1950, to: 1984},
  'radio-transistor': {id: 'radio-transistor', from: 1965, to: 1996},
  'radio-cassette': {id: 'radio-cassette', from: 1982, to: 2008},
  'hifi-stack': {id: 'hifi-stack', from: 1997, to: null},
  // the telephone in the hall
  'phone-rotary': {id: 'phone-rotary', from: 1950, to: 1991},
  'phone-push': {id: 'phone-push', from: 1988, to: 2006},
  'phone-cordless': {id: 'phone-cordless', from: 2003, to: null},
  // the light over the table
  'lamp-glass-dome': {id: 'lamp-glass-dome', from: 1950, to: 1995},
  'lamp-fluorescent-ring': {id: 'lamp-fluorescent-ring', from: 1970, to: 2009},
  'lamp-fabric-drum': {id: 'lamp-fabric-drum', from: 1996, to: null},
  // how a flat is kept warm or cool
  'heater-kerosene': {id: 'heater-kerosene', from: 1955, to: 1999},
  'radiator-panel': {id: 'radiator-panel', from: 1950, to: null},
  'ac-split': {id: 'ac-split', from: 1996, to: null},
  'ac-window': {id: 'ac-window', from: 1975, to: 2004},
  // the things that are kept: the family album, the paper wall calendar, the club's scarf
  'photo-album': {id: 'photo-album', from: 1950, to: null},
  'wall-calendar': {id: 'wall-calendar', from: 1950, to: null},
  'cassette-rack': {id: 'cassette-rack', from: 1980, to: 2004},
  'cd-tower': {id: 'cd-tower', from: 1995, to: 2014},
  'vhs-player': {id: 'vhs-player', from: 1984, to: 2008},
}

/** may a flat in a street of this year hold this thing? (no year: undated, today's) */
export function heldIn(item: keyof typeof ROOM_ITEMS | string, year: number | null | undefined): boolean {
  const it = ROOM_ITEMS[item]; if (!it) return false
  if (year === null || year === undefined) return it.to === null
  return year >= it.from && (it.to === null || year <= it.to)
}

/** the shutters on a window: Israel's wooden roll-down `trisim`, the south's louvred leaves, a sash with a net curtain in
 *  the north, a wooden leaf with a carved band in the Maghreb */
export type WindowKind = 'trisim' | 'louvre' | 'sash' | 'leaf'
export type KitchenTile = 'white-square' | 'band' | 'zellige' | 'brick'
export type Radio = 'radio-valve' | 'radio-transistor' | 'radio-cassette' | 'hifi-stack'
export type Phone = 'phone-rotary' | 'phone-push' | 'phone-cordless'
export type Lamp = 'lamp-glass-dome' | 'lamp-fluorescent-ring' | 'lamp-fabric-drum'
export type Warmth = 'heater-kerosene' | 'radiator-panel' | 'ac-split' | 'ac-window'

export type InteriorKit = {
  town: LifeTown | null; era: Era; year: number
  /** the shell: the plaster's tint, the painted dado (oil paint to 1.3 m in the Israeli and Greek flats) */
  walls: {plaster: string; dado: string | null; dadoH: number}
  kitchen: {tile: KitchenTile; /** the worktop: Formica until the 2000s, then a stone-look laminate */ top: 'formica' | 'stone'}
  window: WindowKind
  radio: Radio; phone: Phone; lamp: Lamp; warmth: Warmth[]
  /** the tapes, the CDs, the video: the media of the decade by the television */
  media: ('cassette-rack' | 'cd-tower' | 'vhs-player')[]
  /** the sofa's cover and the wood of the family's furniture */
  sofa: string; wood: string
}

/** the newest of a kind a flat holds in this year (the family buys late: the first that fits, newest first) */
const newest = <T extends string>(year: number, kinds: readonly T[]): T => [...kinds].reverse().find(k => heldIn(k, year)) ?? kinds[0]!

/** what the flat of a life in this club's town looks like in this year */
export function interiorKit(clubId: string, year: number | null | undefined): InteriorKit {
  const town = CLUB_TOWN[clubId] ?? null, people = town ? TOWN_PEOPLE[town] : 'north'
  const y = typeof year === 'number' ? year : 1995, era = eraOf(y)
  const israeli = town === 'tlv' || town === 'hfa' || town === 'ptk', greek = town === 'ath'
  // the walls: Israeli flats painted a pale lime-white over a grey-blue or green oil dado; Athens a warm white over a
  // sand dado; the north papered (no dado); the Maghreb lime-washed over a tiled skirting band
  const walls = israeli ? {plaster: '#d6d1c4', dado: y < 2000 ? '#8ea1a6' : '#b9c1bb', dadoH: 1.3}
    : greek ? {plaster: '#ddd3c2', dado: y < 2000 ? '#b9a88c' : null, dadoH: 1.1}
    : people === 'maghreb' ? {plaster: '#e3dccd', dado: '#4f7d86', dadoH: 0.6}
    : people === 'north' ? {plaster: '#cbbfa9', dado: null, dadoH: 0}
    : {plaster: '#d3cbbd', dado: y < 2000 ? '#9aa39a' : null, dadoH: 1.2}
  const window: WindowKind = israeli ? 'trisim' : people === 'maghreb' ? 'leaf' : people === 'north' ? 'sash' : 'louvre'
  const tile: KitchenTile = people === 'maghreb' ? 'zellige' : people === 'north' ? (y < 1995 ? 'band' : 'brick') : y < 1998 ? 'white-square' : 'brick'
  const warmth: Warmth[] = people === 'north' ? ['radiator-panel'] : [newest(y, ['heater-kerosene', 'ac-split'] as const), ...(heldIn('ac-window', y) && !heldIn('ac-split', y) && y >= 1985 ? ['ac-window' as const] : [])]
  return {
    town, era, year: y, walls, window,
    kitchen: {tile, top: y < 2002 ? 'formica' : 'stone'},
    // the radio of the decade, but an 80s flat still has the grandparents' valve set until it goes
    radio: y < 1982 ? (heldIn('radio-valve', y) ? 'radio-valve' : 'radio-transistor') : newest(y, ['radio-transistor', 'radio-cassette', 'hifi-stack'] as const),
    phone: newest(y, ['phone-rotary', 'phone-push', 'phone-cordless'] as const),
    lamp: newest(y, ['lamp-glass-dome', 'lamp-fluorescent-ring', 'lamp-fabric-drum'] as const),
    warmth,
    media: (['vhs-player', 'cassette-rack', 'cd-tower'] as const).filter(m => heldIn(m, y)),
    sofa: y < 1990 ? '#6d5a52' : y < 2000 ? '#55606a' : y < 2010 ? '#7a6a58' : '#5d6460',
    wood: y < 1990 ? '#6a4a30' : y < 2000 ? '#7a5a3c' : '#9a7a58',
  }
}

/** every thing the kit puts in the flat (the test holds each to its years) */
export const kitItems = (k: InteriorKit): string[] => [k.radio, k.phone, k.lamp, ...k.warmth, ...k.media, 'photo-album', 'wall-calendar']
