/**
 * LIFE · the hood — WHAT THE CREW ASKS OF HIM (mini-games wave 0, 23.12.2026). Pure.
 *
 * The side games of a supporter's day (`components/clubs/life/hood/acts/crewRounds.ts` plays them), each offered only
 * where it is true: an age, a kind of place, and the way he is on or the game he is in. A march is never offered to a boy
 * of eight holding Dad's hand, a drum is led in the ground and not in the kitchen, and the shelter's shift is asked for by
 * the volunteers at their own bench (`PARK_SHIFT`), never on the way to a fundraiser.
 *
 * Three of the old ones are gone into the games they copied: Street Tags is the wall he really sprays (`tracks/wall.ts`),
 * Last Bus is the run up the road (`acts3d/run.ts`), the Supporters' Cup is the street football (`acts3d/kick.ts`).
 * `tests/life-crew-offers.test.ts` walks both pilot clubs' stories and holds that every game here is met in them.
 */
import type {ActId} from './script/types'
import {FLARE_AGE} from '../acts3d/frisk'
import type {Fail} from './miss'
import type {Mission} from './types'

export const CREW_GAMES = ['march', 'convoy', 'paint', 'trade', 'print', 'kiosk', 'alley', 'stall', 'drum', 'ties', 'ball', 'quiz', 'bags', 'care'] as const
export type CrewGame = (typeof CREW_GAMES)[number]
type Fit = {ages: readonly [number, number]; at?: readonly string[]; ways?: readonly string[]; acts?: readonly ActId[]}

/** `ways`: a mission's way ('id/way') or all of it ('id'); `acts`: the game he is in. One of the two has to hold. */
export const CREW_FITS: Readonly<Record<CrewGame, Fit>> = {
  march: {ages: [14, 99], ways: ['first-away/the-crew', 'the-road', 'the-same-step/early', 'the-same-step/bring-her', 'hta-four-days/crowd', 'pao-first-look/front-place']},
  // the scooters are driven: a grown man's licence, on the way to a full ground
  convoy: {ages: [18, 60], ways: ['hta-four-days/crowd', 'pao-first-look/front-place', 'away-abroad/drive-all-night']},
  paint: {ages: [10, 99], at: ['pitch', 'school', 'corner', 'ground'], ways: ['the-banner'], acts: ['banner-crew', 'tifo-mosaic']},
  ties: {ages: [10, 99], at: ['pitch', 'school', 'corner', 'ground'], ways: ['the-banner'], acts: ['banner-crew', 'tifo-mosaic']},
  trade: {ages: [6, 17], at: ['school', 'pitch', 'corner', 'kiosk'], ways: ['missing-square', 'monday-colours/badges'], acts: ['sticker-triangle']},
  print: {ages: [10, 99], at: ['school', 'corner', 'kiosk', 'pitch', 'home'], acts: ['print-room', 'leaflet-ledger', 'fanzine-deadline']},
  kiosk: {ages: [12, 99], ways: ['first-away/pack-the-bag']},
  alley: {ages: [13, 99], ways: ['their-banner', 'night-thing/flag']},
  stall: {ages: [13, 99], ways: ['the-bucket/the-bucket', 'the-bucket/the-meeting', 'hta-cup-stall/hand-it-over', 'hta-cup-stall/close-it']},
  drum: {ages: [13, 99], at: ['ground'], acts: ['terrace-echo', 'encore-beat', 'drum-tempo']},
  ball: {ages: [8, 99], ways: ['md03-warmup/runner', 'md06-run/track', 'md14-three-rows/hand']},
  quiz: {ages: [8, 99], at: ['ground']},
  bags: {ages: [8, 99], ways: ['*/confetti'], acts: ['tifo-mosaic']},
  // asked for at the volunteers' bench only (`PARK_SHIFT`)
  care: {ages: [8, 99], ways: []},
}

export type OfferOf = {id: string; way: string; place: Mission['place'] | string; act: ActId | string | null; age: number; /** the archive has a sourced question for him today */ quiz?: boolean}
/** what the crew asks him for now, in the order of the list (none: nothing that is true here) */
export function crewOffers(o: OfferOf): CrewGame[] {
  const plan = `${o.id}/${o.way}`
  return CREW_GAMES.filter(g => {
    const f = CREW_FITS[g]
    if (o.age < f.ages[0] || o.age > f.ages[1]) return false
    if (g === 'quiz') return !!o.quiz && !!f.at?.includes(o.place) && o.id !== 'first-noise'
    // (a way named here is true where it is; a game he is in still has to be in the right place)
    if (f.ways?.some(w => w === plan || w === o.id || (w.startsWith('*/') && w.slice(2) === o.way))) return true
    return !!o.act && !!f.acts?.includes(o.act as ActId) && (!f.at || f.at.includes(o.place))
  })
}

/**
 * THE FLARE (owner, 23.12.2026; `acts3d/frisk.ts`): his mate asks a grown man, on a matchday that ends in the end, at a
 * club and in a year whose terraces burned them (`cine/films.ts → flaresAllowed`). Never his father, never a boy. Caught,
 * he misses the match: the MISSED IT card, and the choice after it.
 */
export const FLARE_WAYS: readonly string[] = ['away-abroad', 'pao-first-look/front-place', 'hta-sixteen-years/stand-with-him', 'crowd-sings-late', 'f17-almost']
export const FLARE_DONE = 'act:gate-flare:in', FLARE_OUT = 'act:gate-flare:out'
export const asksFlare = (o: {id: string; way: string; giver: string; age: number; allowed: boolean; done: boolean}): boolean =>
  o.allowed && !o.done && o.giver === 'mate' && o.age >= FLARE_AGE && o.age <= 60 && FLARE_WAYS.some(w => w === o.id || w === `${o.id}/${o.way}`)
export const FLARE_FAIL: Fail = {kind: 'missed-moment', words: 'story.miss.flare', hint: 'story.miss.flare.hint'}

/** the volunteers' bench at the quiet square (`places/venue.ts`): the shift at the shelter, at any age it is offered */
export const PARK_SHIFT = {spot: 'park.square.01', game: 'care'} as const satisfies {spot: string; game: CrewGame}

/** who asks him, on a mission: the one who gave it (the banner crew's mate, the neighbour at the school) */
export const askKey = (g: CrewGame): string => `hood.crew.ask.${g}`
/** the flag a side game leaves with the life: read back by the people it touched (`remember.ts`) */
export const crewFlag = (g: CrewGame): string => `crew:day:${g}`
