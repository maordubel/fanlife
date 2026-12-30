/**
 * LIFE · the hood — THE ACT'S STAGE (owner, 19.12.2026: "arrange and upgrade all the mini-games; make sure each plays on
 * the right background, in the right room, with the right phone experience"). An act is played where he is: the radio
 * he tunes at the kiosk stands on the kiosk's counter, not in Mum's kitchen; the scarf he ties on the terrace has the
 * terrace behind it. One pure mapping decides it:
 *
 *   placeSet(place)                         the story's place → the set it is played on (home, kiosk, school, pitch …)
 *   actFits(act, set)                       may this act truthfully happen there (a print room is not at the kiosk)
 *   actStage({act, place, year, club})      the set, its room, the era, and the picture behind it, for this club
 *   placeOfAct(mission, approach, act)      where in the story the act opens (the step's place, else the mission's)
 *
 * Pictures follow rule life-worker-art through `places/worker.ts → mayUse`: THE WORKER's universal rooms for every club
 * (from `public/life/worker/universal` where imported), Tel Aviv's street and Bloomfield for Tel Aviv, Hapoel's own
 * (Ussishkin) for Hapoel alone, the club's own Flow stadium plate and its town's Flow facades where they exist, and
 * otherwise nothing: the shell draws the set in the club's colours (tokens) instead of borrowing a stranger's street.
 * Era: a plate is chosen by decade and a refused plate (provenance unknown) is never offered. Data only, no DOM.
 */
import type {PlaceId} from '../types'
import type {ActId} from '../story/script/types'
import type {Mission} from '../story/types'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'
import {eraOf, mayUse, type Era, type WorkerClass} from '../places/worker'
import {backOf} from './backs'
import {IN_WORLD} from '../acts3d'
import {plugAct} from '../acts3d/plugs'

/** the sets an act is played on: the rooms and the open places of a life */
export const SETS = ['home', 'flat', 'kiosk', 'school', 'pitch', 'ground', 'corner', 'street', 'bus', 'hall', 'shop', 'office', 'workshop', 'cafe'] as const
export type SetId = typeof SETS[number]
/** a room inside a set, when the set has more than one (the flat's kitchen or its living room, the classroom or the yard) */
export type RoomId = 'kitchen' | 'living' | 'classroom' | 'yard' | 'terrace' | 'counter' | 'stop' | null

/** the story's place → the set it is played on (every PlaceId has one) */
const PLACE_SET: Readonly<Record<PlaceId, SetId>> = {
  home: 'home', kiosk: 'kiosk', corner: 'corner', school: 'school', pitch: 'pitch', ground: 'ground', hall: 'hall',
  'club-store': 'shop', 'fanlife-store': 'shop',
  cafe: 'cafe', workshop: 'workshop', ticket: 'ground', office: 'office', media: 'office', station: 'bus', adult_home: 'flat',
  business: 'office', training: 'pitch', park: 'pitch', flat_cheap: 'flat', flat_average: 'flat', flat_luxury: 'flat', tattoo: 'office',
}
export const placeSet = (place: PlaceId | string | null | undefined): SetId | null => (place && place in PLACE_SET ? PLACE_SET[place as PlaceId] : null)

/** where an act truly belongs when nothing says otherwise (the QA stand, a drama with no place): its own room */
export const ACT_HOME: Readonly<Record<ActId, SetId>> = {
  'radio-dial': 'home', 'first-touch': 'pitch', 'drawer-pull': 'home', 'coin-count': 'kiosk', 'packet-open': 'kiosk', 'terrace-echo': 'ground',
  'last-bus': 'bus', 'spot-the-shirt': 'kiosk', 'shirt-rescue': 'street', 'banner-crew': 'ground', 'penalty-wall': 'pitch', 'find-my-people': 'ground',
  'pocket-check': 'home', 'three-yeses': 'kiosk', 'kit-detective': 'kiosk', 'sticker-triangle': 'school', 'tile-flick': 'school', 'lost-scarf': 'home',
  'programme-hunt': 'kiosk', 'phone-call': 'home', 'four-journeys': 'bus', 'late-shift': 'kiosk', 'one-exposure': 'ground', 'who-was-there': 'school',
  'ticket-desk': 'home', 'tifo-mosaic': 'ground', 'fanzine-deadline': 'home', 'four-sightlines': 'ground', 'print-room': 'workshop',
  'chalk-goal': 'school', 'cup-table': 'cafe', 'dust-trials': 'pitch', 'platform-run': 'bus', 'concourse-walk': 'ground', 'crate-shift': 'kiosk',
  'touchline-mic': 'ground', 'dads-pace': 'street', 'cuff-roll': 'home', 'keepsake-give': 'home', 'encore-beat': 'ground',
  'raid-slip': 'ground', 'drum-tempo': 'ground', 'guarantee-sign': 'office', 'crest-kit': 'office', 'lost-child': 'ground', 'leaflet-ledger': 'corner',
  'combo-two': 'pitch', 'exhibition': 'hall', 'street-football': 'street', 'shirt-memory': 'home', 'bus-fare': 'bus', ...({'gate-flare': 'ground', 'alley-run': 'street', 'storeroom-raid': 'corner', 'convoy-ride': 'street', 'march-walk': 'street', 'derby-eve': 'street', 'cloth-roll': 'workshop', 'mosaic-raise': 'ground', 'press-night': 'workshop', 'capo-lead': 'ground', 'stall-shift': 'street', 'swap-wall': 'street', 'ball-back': 'ground', 'shelter-shift': 'street', 'dads-hand': 'street', 'one-taxi': 'street', 'hold-result': 'pitch', 'on-shoulders': 'ground', 'drive-dad': 'street', 'bus-list': 'street', 'roof-run': 'home'} as object),
}

/**
 * The acts that can happen only in some places (the rest are things in his hands, true anywhere: coins, a phone, a
 * keepsake, a camera). A way of the written life that would open one of these somewhere else picks another of its
 * games, or opens it at the step where it is true (`way-acts.ts`).
 */
export const ONLY_AT: Readonly<Partial<Record<ActId, readonly SetId[]>>> = {
  'print-room': ['workshop', 'school', 'home', 'flat', 'hall', 'office'],
  'four-sightlines': ['ground', 'pitch'],
  'find-my-people': ['ground', 'corner', 'street', 'bus', 'school', 'hall'],
  'concourse-walk': ['ground', 'bus', 'street', 'corner', 'home', 'flat'],
  'encore-beat': ['ground', 'pitch', 'corner', 'street', 'hall'],
  'tifo-mosaic': ['ground', 'school', 'hall', 'workshop', 'home', 'flat', 'corner', 'pitch'],
  'platform-run': ['bus', 'corner', 'street', 'ground'],
  'dust-trials': ['pitch'],
  'combo-two': ['pitch'],
  'touchline-mic': ['ground', 'pitch', 'hall', 'school'],
  'chalk-goal': ['school', 'home', 'pitch', 'hall', 'flat'],
  'spot-the-shirt': ['kiosk', 'shop', 'ground', 'corner', 'home', 'flat', 'pitch', 'street'],
  // (the corner has a phone box: a page is read down the line from it, `scenes/dictate`)
  'fanzine-deadline': ['home', 'flat', 'school', 'office', 'workshop', 'cafe', 'hall', 'corner'],
  'dads-pace': ['street', 'corner', 'ground', 'home', 'bus', 'flat', 'pitch', 'school'],
  'phone-call': ['home', 'flat', 'kiosk', 'corner', 'street', 'office', 'ground', 'cafe', 'bus', 'pitch'],
  'drawer-pull': ['home', 'flat', 'school', 'hall', 'ground', 'office', 'workshop'],
  'raid-slip': ['ground'], 'drum-tempo': ['ground'], 'lost-child': ['ground', 'street', 'corner'],
  'cup-table': ['cafe', 'corner', 'kiosk', 'home', 'flat'],
  'street-football': ['street', 'corner', 'pitch', 'school'],
  'shirt-memory': ['home', 'flat', 'shop', 'kiosk'],
  'bus-fare': ['bus', 'street', 'corner'],
}
/** the acts played with his own body in the street (acts3d): their set is the world itself, wherever he stands */
export const isLive = (act: string): boolean => (IN_WORLD as readonly string[]).includes(act)
/** may this act truly happen on this set */
export const actFits = (act: string, set: SetId | null): boolean => !set || isLive(act) || !ONLY_AT[act as ActId] || ONLY_AT[act as ActId]!.includes(set)

/** what is seen behind an act that is always out of doors, whoever sent him: a van is unloaded in the street before the shop, not between its shelves (26.12.2026) */
export const OUT_OF_DOORS: Readonly<Partial<Record<ActId, SetId>>> = {'crate-shift': 'street'}

/** the room of a set an act is played in (the radio in the kitchen, the phone in the living room, the chalk in the classroom) */
const ROOM_OF: Readonly<Partial<Record<SetId, (act: string) => RoomId>>> = {
  home: a => (['phone-call', 'late-shift', 'pocket-check', 'keepsake-give', 'who-was-there', 'ticket-desk', 'one-exposure', 'lost-scarf', 'cuff-roll', 'four-sightlines', 'shirt-memory'].includes(a) ? 'living' : 'kitchen'),
  flat: a => (['radio-dial', 'drawer-pull', 'cup-table', 'coin-count'].includes(a) ? 'kitchen' : 'living'),
  school: a => (['chalk-goal', 'who-was-there', 'fanzine-deadline', 'print-room', 'ticket-desk', 'three-yeses', 'kit-detective', 'late-shift', 'drawer-pull', 'tifo-mosaic'].includes(a) ? 'classroom' : 'yard'),
  ground: () => 'terrace', kiosk: () => 'counter', bus: () => 'stop', corner: () => 'stop',
}

export type ActStage = {
  act: string
  set: SetId
  room: RoomId
  era: Era
  /** the picture behind the playfield (a public path), or null: the shell draws the set in the club's colours */
  plate: string | null
  /** the street of his town, which an old photograph was taken in (null: not photographed yet) */
  print: string | null
  /** the picture's catalogue class (`universal`, `tlv`, `hapoel-only`) or `flow` (the club's or town's own Flow plate) */
  cls: WorkerClass | 'flow' | null
  /** the words key of where he is (`story.act.set.<set>`) */
  label: string
  /** the act is played in the street itself (acts3d): no plate, the world is the set */
  live: boolean
  /** the place the story opened it at fitted it (false: the act fell back to its own room) */
  placed: boolean
  hapoel: boolean
}

const HAPOEL = 'hapoel-tel-aviv'
const U = (stem: string) => `/life/worker/universal/${stem}.webp`
const A = (stem: string) => `/life/art/${stem}.webp`
const T = (stem: string) => `/life/worker/tlv/${stem}.webp`
/** the clubs whose own Flow stadium plate is baked (`public/life/flow`), and its file */
export const FLOW_STADIUM: Readonly<Record<string, string>> = {
  'hapoel-tel-aviv': '/life/flow/life-stadium-hapoel-tel-aviv-a-fl1-1024.webp', panathinaikos: '/life/flow/life-stadium-panathinaikos-a-fl1-1024.webp',
  'aek-athens': '/life/flow/life-stadium-aek-athens-a-fl1-1024.webp', olympiacos: '/life/flow/life-stadium-olympiacos-a-fl1-1024.webp',
  'zrinjski-mostar': '/life/flow/life-stadium-zrinjski-mostar-a-owner1-1024.webp',
}
/** a town's own Flow street fronts (`life-facade-<town>-<nn>`), one per set so the corner and the street differ */
export const FLOW_FACADE: Readonly<Record<string, readonly [string, string]>> = {
  ath: ['/life/flow/life-facade-ath-02-fl1-1024.webp', '/life/flow/life-facade-ath-05-fl1-1024.webp'],
  mos: ['/life/flow/life-facade-mos-01-fl1-1024.webp', '/life/flow/life-facade-mos-03-fl1-1024.webp'],
  eur: ['/life/flow/life-facade-eur-01-fl1-1024.webp', '/life/flow/life-facade-eur-04-fl1-1024.webp'],
  gla: ['/life/flow/life-facade-eur-01-fl1-1024.webp', '/life/flow/life-facade-eur-04-fl1-1024.webp'],
  ham: ['/life/flow/life-facade-eur-03-fl1-1024.webp', '/life/flow/life-facade-eur-01-fl1-1024.webp'],
}

type Plate = {path: string; cls: WorkerClass | 'flow'}
const ok = (path: string, cls: WorkerClass, stem: string, club: string): Plate | null => (mayUse({cls, stem}, club) ? {path, cls} : null)

/** the picture of a set for a club in a decade (null: none may be shown, the shell draws it) */
export function plateOf(set: SetId, room: RoomId, era: Era, club: string): Plate | null {
  const town = CLUB_TOWN[club] ?? null, hapoel = club === HAPOEL, old = era === '80s' || era === '90s'
  const facade = town ? FLOW_FACADE[town] : undefined
  // (in a city we built, it is the place he stands in, photographed in the game)
  const back = backOf(set, room, era, club)
  if (back) return {path: back, cls: 'universal'}
  switch (set) {
    case 'home': return room === 'living' ? {path: U('living'), cls: 'universal'} : {path: U('kitchen'), cls: 'universal'}
    case 'flat': return room === 'kitchen' ? {path: U('kitchen'), cls: 'universal'} : old ? {path: U('flatAway'), cls: 'universal'} : {path: A('homeAdult'), cls: 'universal'}
    // THE WORKER's kiosk inside is of the eighties and nineties; its later kiosks are refused (provenance unknown)
    case 'kiosk': return {path: U('kiosk'), cls: 'universal'}
    case 'school': return room === 'yard' ? {path: U('schoolyard'), cls: 'universal'} : era === '80s' ? {path: U('classroom'), cls: 'universal'} : {path: A('classroom98'), cls: 'universal'}
    case 'pitch': return {path: A(old ? 'pitch' : 'pitchSmall'), cls: 'universal'}
    case 'ground': {
      // the terrace he stands on, white and red, until the new ground opens: the old main stand and its gates are blue from end to end
      if (hapoel) return ok(A(era === '80s' || era === '90s' || era === '00s' ? 'bloomOldTerrace' : 'bloomNewTerrace'), 'tlv', 'bloom', club)
      const own = FLOW_STADIUM[club]
      if (own) return {path: own, cls: 'flow'}
      // a modern arena's seats are nobody's in particular, and only true from the 2000s
      return old ? null : {path: A('arenaEuroSeats'), cls: 'universal'}
    }
    case 'corner': case 'street': {
      if (town === 'tlv' || town === 'hfa' || town === 'ptk') {
        const stem = era === '80s' ? 'street' : era === '90s' ? 'street90' : 'streetEast'
        return ok(stem === 'street' ? T('street') : A(stem), 'tlv', stem, club)
      }
      return facade ? {path: facade[set === 'corner' ? 0 : 1], cls: 'flow'} : null
    }
    case 'bus': return town === 'tlv' ? ok(T('busStation'), 'tlv', 'busStation', club) : facade ? {path: facade[0], cls: 'flow'} : null
    case 'hall': return hapoel ? {path: A('ussHall'), cls: 'hapoel-only'} : {path: A('hallNew'), cls: 'universal'}
    case 'office': return {path: A(old ? 'deskNewsroom' : 'officeOwner'), cls: 'universal'}
    case 'workshop': return {path: U('workshopFix'), cls: 'universal'}
    case 'cafe': return town === 'tlv' ? ok(T('jaffaAlleyCafe'), 'tlv', 'jaffaAlleyCafe', club) : {path: A('communityRoom'), cls: 'universal'}
    case 'shop': return {path: A('storeroom'), cls: 'universal'}
  }
}

/** the act's stage: played where the story put it when it fits there, else in its own room */
export function actStage(o: {act: string; place?: PlaceId | string | null; year?: number | null; club: string}): ActStage {
  const live = isLive(o.act), from = placeSet(o.place), placed = !!from && actFits(o.act, from)
  const set: SetId = placed ? from! : ACT_HOME[o.act as ActId] ?? plugAct(o.act)?.home ?? 'home'
  const room = ROOM_OF[set]?.(o.act) ?? null, era = eraOf(o.year ?? null)
  const out = OUT_OF_DOORS[o.act as ActId], plate = live ? null : out ? plateOf(out, null, era, o.club) : plateOf(set, room, era, o.club)
  return {act: o.act, set, room, era, plate: plate?.path ?? null, print: backOf('street', null, era, o.club), cls: plate?.cls ?? null, label: `story.act.set.${set}`, live, placed: placed || !from, hapoel: o.club === HAPOEL}
}

/** where an act opens in a mission's way: the step it belongs to (a place he reached or fetched at; a word is where the mission is), else the mission's place */
export function placeOfAct(m: Pick<Mission, 'place' | 'approaches' | 'converge'> | null, approachId: string | undefined, at?: number | null): PlaceId | null {
  if (!m) return null
  const a = approachId ? m.approaches.find(x => x.id === approachId) : undefined
  const st = a && typeof at === 'number' ? a.steps[at] : undefined
  return st && st.do !== 'talk' ? st.at : m.place
}
