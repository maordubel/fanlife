/**
 * LIFE · the hood — THE WORKER's places in the 3D world (owner, 1.12.2026: "were all of THE WORKER's place references —
 * the kiosk, the grounds, the neighbourhood, all the backgrounds — taken into account in the design?"). Audit and
 * mapping: `docs/life/places-from-the-worker.md`; rule `docs/rules/life-places-are-the-workers.md`.
 *
 * Pure: which of THE WORKER's places each hood place is modelled after, in which of its decades, and how the renderer
 * builds it for a club (`rush-render/look/places.ts`). The plates are modelling references (silhouette, proportions,
 * materials, colours); nothing here loads a picture into the world. Every reference names its catalogue class
 * (`lib/life/worker-art/catalog.json`), and the classes decide who may be built after it:
 *   · `universal` (the kiosk's inside, the flat's rooms, the schoolyard, the classroom, the small pitch): every club;
 *   · `tlv` (the street, the alley, the approach, the bus station, Bloomfield): Tel Aviv; the street stills alone also for
 *     the Israeli streets (Haifa, Petah Tikva: `workerArt.ts → isIsraeliStreet`);
 *   · `hapoel-only` (Ussishkin): Hapoel Tel Aviv alone.
 * Every other club gets the same places' design language in its own town (its materials, its floors, its colours),
 * never a Tel Aviv or a Hapoel identity.
 */
import {CLUB_TOWN, TOWN_PEOPLE, type LifeTown} from '@/lib/life/flowArtSpec'

export type WorkerClass = 'universal' | 'tlv' | 'hapoel-only'
/** the hood's places THE WORKER drew */
export const HOOD_PLACES = ['kiosk', 'alley', 'street', 'flat-bedroom', 'flat-kitchen', 'flat-living', 'schoolyard', 'classroom', 'bus-stop', 'approach', 'ground', 'hall'] as const
export type HoodPlace = typeof HOOD_PLACES[number]
export type Era = '80s' | '90s' | '00s' | '10s'
/** a plate of THE WORKER's (`public/life/art/<stem>.webp`) a 3D place is modelled after */
export type PlaceRef = {place: HoodPlace; stem: string; cls: WorkerClass; era: Era | null}

/** THE WORKER's places, by hood place and decade (the stems are its art's, the class its catalogue's) */
export const WORKER_PLACES: Readonly<Record<HoodPlace, readonly PlaceRef[]>> = (() => {
  const r = (place: HoodPlace, cls: WorkerClass, rows: readonly (readonly [string, Era | null])[]) => rows.map(([stem, era]): PlaceRef => ({place, stem, cls, era}))
  return {
    kiosk: r('kiosk', 'universal', [['kiosk', '80s'], ['kiosk', '90s'], ['kiosk00', '00s'], ['kiosk10', '10s']]),
    alley: r('alley', 'tlv', [['alley', null]]),
    street: r('street', 'tlv', [['street', '80s'], ['street90', '90s'], ['streetEast', '00s'], ['street10', '10s'], ['kioskNight', null], ['streetFore', null]]),
    'flat-bedroom': r('flat-bedroom', 'universal', [['bedroom', '80s'], ['bedroom90', '90s'], ['bedroom00', '00s'], ['bedroom00', '10s']]),
    'flat-kitchen': r('flat-kitchen', 'universal', [['kitchen', null]]),
    'flat-living': r('flat-living', 'universal', [['living', null]]),
    schoolyard: r('schoolyard', 'universal', [['schoolyard', '80s'], ['schoolyard', '90s'], ['schoolyard', '00s'], ['schoolyard20', '10s']]),
    classroom: r('classroom', 'universal', [['classroom', '80s'], ['classroom98', '90s'], ['classroom98', '00s'], ['classroom98', '10s']]),
    'bus-stop': r('bus-stop', 'tlv', [['busStation', '80s'], ['busStation', '90s'], ['busStation', '00s'], ['busStation20', '10s']]),
    approach: r('approach', 'tlv', [['approach', null]]),
    ground: r('ground', 'tlv', [['bloomOldGates', '80s'], ['bloom80Goal', '80s'], ['bloomOldStand', '90s'], ['bloom90Side', '90s'], ['bloomOldGates', '00s'], ['bloomNewPlaza', '10s'], ['bloomNewSea', '10s']]),
    hall: r('hall', 'hapoel-only', [['ussExt', null], ['ussExtDusk', null], ['ussHall', null], ['ussHallNight', null], ['ussMain', null], ['ussHigh', null]]),
  }
})()

/** a plate that is one of the street stills the Israeli streets may borrow (rule life-worker-art, owner 30.11.2026) */
const STREET_STILL = (stem: string) => /^(street|alley|kioskNight)/.test(stem)
const HAPOEL = 'hapoel-tel-aviv'

/** may this club's world be modelled after this plate */
export function mayUse(ref: Pick<PlaceRef, 'cls' | 'stem'>, clubId: string): boolean {
  const town = CLUB_TOWN[clubId]
  if (ref.cls === 'universal') return true
  if (ref.cls === 'hapoel-only') return clubId === HAPOEL
  return town === 'tlv' || ((town === 'hfa' || town === 'ptk') && STREET_STILL(ref.stem))
}

export const eraOf = (year: number | null | undefined): Era => typeof year !== 'number' ? '90s' : year >= 2010 ? '10s' : year >= 2000 ? '00s' : year >= 1990 ? '90s' : '80s'

/** how the floors of a flat are laid where the club's town is (terrazzo round the Mediterranean, boards in the north, tiles in the Maghreb) */
export type FlatFloor = 'terrazzo' | 'boards' | 'tiles'
/** the ground at the end of the street: Bloomfield as it stood (old: concrete, turnstile gates, the flat roof on the main
 *  stand; new from 2019: the white perforated wrap and the roof truss) for Tel Aviv, a ground in the same language anywhere else */
export type GroundLook = 'bloomfield-old' | 'bloomfield-new' | 'ground'
export type HallLook = 'ussishkin' | null
/** the alley of the hybrid trial (docs/life/hybrid-trial.md): Hapoel's street in the 80s and 90s; elsewhere and later, none */
export type AlleyLook = 'hybrid' | null

export type PlacesLook = {
  club: string; town: LifeTown | null; era: Era
  /** the club's city is Tel Aviv (Bloomfield, the bus station, the approach) */ tlv: boolean
  /** an Israeli street (the street stills may stand for it) */ israeli: boolean
  kiosk: {era: Era; /** the chest freezer by the door: the rounded pale one of the 80s, the white one after */ freezer: 'round' | 'box'; /** the glass-door drinks fridge from the 2000s */ fridge: boolean}
  flat: {era: Era; floor: FlatFloor; tv: 'cabinet' | 'crt' | 'big-crt' | 'flat'; fan: boolean; computer: boolean; posters: number; spread: 'check' | 'plain'}
  street: {poles: boolean; ac: number; bunting: boolean}
  busStop: 'canopy' | 'shelter'
  ground: GroundLook
  hall: HallLook
  alley: AlleyLook
  /** the plates the world was modelled after, each allowed for this club */
  refs: PlaceRef[]
}

/** the year the street is in → how each WORKER place is built for this club */
export function placesLook(clubId: string, year: number | null | undefined): PlacesLook {
  const town = CLUB_TOWN[clubId] ?? null, era = eraOf(year), tlv = town === 'tlv', israeli = tlv || town === 'hfa' || town === 'ptk'
  const people = town ? TOWN_PEOPLE[town] : 'north'
  const y = typeof year === 'number' ? year : 1995
  const refs = HOOD_PLACES.flatMap(p => WORKER_PLACES[p].filter(r => (r.era === null || r.era === era) && mayUse(r, clubId)))
  return {
    club: clubId, town, era, tlv, israeli,
    kiosk: {era, freezer: era === '80s' || era === '90s' ? 'round' : 'box', fridge: era === '00s' || era === '10s'},
    flat: {era, floor: people === 'med' ? 'terrazzo' : people === 'maghreb' ? 'tiles' : 'boards', tv: era === '80s' ? 'cabinet' : era === '90s' ? 'crt' : era === '00s' ? 'big-crt' : 'flat', fan: era !== '10s', computer: era === '00s' || era === '10s', posters: era === '80s' ? 3 : era === '90s' ? 6 : 4, spread: era === '80s' ? 'check' : 'plain'},
    street: {poles: israeli || town === 'ath' || town === 'cai' || town === 'cas', ac: era === '80s' ? 0 : era === '90s' ? 2 : 4, bunting: true},
    busStop: tlv ? 'canopy' : 'shelter',
    ground: tlv ? (y >= 2019 ? 'bloomfield-new' : 'bloomfield-old') : 'ground',
    hall: clubId === HAPOEL ? 'ussishkin' : null,
    alley: clubId === HAPOEL && (era === '80s' || era === '90s') ? 'hybrid' : null,
    refs,
  }
}
