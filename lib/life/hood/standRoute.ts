/**
 * LIFE · THE TWO ROUTES IN (owner, 19.12.2026 and status 20.12.2026: "each stand has its own entrance, where it really is
 * on the street, not a tunnel that leads to both"; rules life-stand-gates and life-gate-numbers). Pure.
 *
 * Which stand a night goes to is settled in the street, before any gate, by who he goes with and by the story. It is never
 * a menu in the tunnel. The two routes differ everywhere the player can notice:
 *   - the gate he walks to (the family stand's gate on a long side, the ultras' gate at an end: district/standGates.ts);
 *   - the gate beat (cinema/gate.ts `dad-side` / `friends-side`, with the club's number from `CLUB_GATES` when recorded);
 *   - the first frame inside (the stand dressing and the camera's lift over the rows: `STAND_CAMERA`);
 *   - the sound (the long side claps; the end has its drum and its song);
 *   - what follows the match (the aftermath line, and the callback the next home night as he nears the ground).
 * The historical result is never touched: the route changes where he stands, never what happened on the pitch.
 *
 * Words `hood.route.*` (words.ts; he and el in i18n). A number reaches the words only through `{gate}`; a sourced end name
 * only through `{end}` (story/drama/local.ts `ground`). Neither is ever guessed.
 */
import {CLUB_GATES, type GatePhase} from './cinema/gate'
import {gateFor} from './district/standGates'
import {CITY_WORDS} from './city/city-words'
import {movedHome} from './rivals/ground'
import {endStandKey} from './story/drama/local'

export type Stand = 'family' | 'ultras'
/** where the stand is round the pitch: the long side at the halfway line, or the end behind a goal */
export type StandZone = 'touchline' | 'behind-goal'

/** the camera's lift over the rows when he faces the pitch (rush-render/stage.ts): higher at the end, to see over the flags */
export const STAND_CAMERA: Readonly<Record<Stand, number>> = {family: 1.3, ultras: 2.15}

export type StandRoute = {
  stand: Stand
  zone: StandZone
  /** the club's gate number for this stand (`CLUB_GATES`), null where none is recorded */
  gate: string | null
  /** the gate beat that plays as he goes through (cinema/gate.ts) */
  phase: Extract<GatePhase, 'dad-side' | 'friends-side'>
  /** the camera's lift inside (`STAND_CAMERA`) */
  lift: number
  /** the stand's own loop under the crowd while he is inside it (public/life/sfx) */
  bed: string
  /** the one cue as he comes through the gate (components/clubs/life/sound.ts) */
  cue: string
  /** word keys: the stand's label on the glass, the aftermath line, the callback the next home night */
  label: string
  after: string
  callback: string
}

/** the missions whose story fixes the stand: the first time in is the family stand; the two gates follow his approach */
const STORY: Readonly<Record<string, (approach: string | null) => Stand | null>> = {
  'the-way-in': () => 'family',
  'hta-how-many': () => 'family',
  'hta-two-gates': a => (a === 'friends-gate' ? 'ultras' : a === 'dads-gate' ? 'family' : null),
}

/** the stand a mission's story fixes (null: the company decides) */
export const storyStandOf = (mission: string | null | undefined, approach: string | null | undefined): Stand | null => (mission ? STORY[mission]?.(approach ?? null) ?? null : null)

/** the stand of the gate he really walked through: the story's own nights keep their stand; the end opens from fourteen (canon) */
export function standAtGate(gate: Stand, o: {age: number; mission?: string | null; approach?: string | null}): Stand {
  return storyStandOf(o.mission, o.approach) ?? (gate === 'ultras' && o.age < END_FROM ? 'family' : gate)
}
/** the age from which the end behind the goal is his to choose (district/standGates.ts gateFor) */
export const END_FROM = 14

/**
 * A gate that is not his tonight (owner canon: gate numbers are real): a child at the end's gate, or a story night that
 * fixes the other stand. He is turned back toward the right gate with a short line; he is never let in at one gate and
 * then told he came through the other. Null: this gate is his.
 */
export function turnBack(club: string | null | undefined, gate: Stand, o: {age: number; mission?: string | null; approach?: string | null; away?: boolean}): {stand: Stand; key: string; gate: string | null} | null {
  const want = standAtGate(gate, o)
  if (want === gate) return null
  const n = club && !o.away ? CLUB_GATES[club]?.[want] ?? null : null
  return {stand: want, key: `hood.route.turnback.${want}${n ? '.n' : ''}`, gate: n}
}

/**
 * Which stand the night is for: the story first (a mission that fixes it), then who he goes with (gateFor: with Dad, or a
 * child, the family stand; grown and with the lads, the end).
 */
export function routeFor(o: {age: number; withDad: boolean; withMates?: boolean; mission?: string | null; approach?: string | null}): Stand {
  return storyStandOf(o.mission, o.approach) ?? gateFor({age: o.age, withDad: o.withDad, withMates: o.withMates})
}

/** the end has its song: the owner's own terrace recording is Hapoel's, at Hapoel's ground only; elsewhere the end's rising voice */
const endCue = (club: string | null | undefined) => (club === 'hapoel-tel-aviv' ? 'sing' : 'build')

/**
 * A night away from our ground (rule life-gate-numbers: "an away ground's gate is not ours to name"): the archive's row
 * has us as the away side, a neutral final included. Such a night prints no gate number and no label of our own ground,
 * and plays no gate beat of ours (HoodHost → enterRoute, the callback, the turn-back and the aftermath line).
 */
type NightRow = {hint?: string | null; on?: string | null; match?: {us?: string | null; home?: string; note?: string | null} | null} | null | undefined
export type Elsewhere = 'away' | 'neutral' | 'moved'
/** whose ground a night is on: ours, theirs, nobody's (a one-off final at a neutral ground; a two-legged final is not), or
 *  `moved`: ours to play at home, in the seasons home was the Olympic Stadium across the city (rivals/ground.ts) */
export function nightGround(night: NightRow): 'home' | Elsewhere {
  if (!night?.match) return 'home'
  if (night.match.us === 'home') return movedHome(night.match.home, night.on) ? 'moved' : 'home'
  const said = `${night.hint ?? ''} ${night.match.note ?? ''}`
  return /\bfinal\b/i.test(said) && !/\b(semi|quarter|leg)\b/i.test(said) ? 'neutral' : 'away'
}
export const awayNight = (night: NightRow): boolean => nightGround(night) !== 'home'

/** everything that differs between the two routes, for a club (`away`: a night away or at a neutral final, unnumbered,
 *  labelled as the away end or as our end of nobody's ground; no callback is shown on such a night) */
export function standRoute(club: string | null | undefined, stand: Stand, o: {endName?: string | null; away?: Elsewhere | null} = {}): StandRoute {
  if (o.away === 'moved') return {...standRoute(null, stand), label: `hood.route.label.moved.${stand}`, after: `hood.route.after.moved.${stand}`}
  if (o.away) return {...standRoute(null, stand), label: `hood.route.label.${o.away}`, after: `hood.route.after.${o.away}`}
  const gate = (club ? CLUB_GATES[club]?.[stand] : undefined) ?? null, n = gate ? '.n' : ''
  if (stand === 'family') return {
    stand, zone: 'touchline', gate, phase: 'dad-side', lift: STAND_CAMERA.family, bed: 'crowd-claps', cue: 'clap',
    label: `hood.route.label.family${n}`, after: `hood.route.after.family${n}`, callback: `hood.route.callback.family${n}`,
  }
  // the end: its number where recorded; otherwise its sourced name; otherwise "behind the goal"
  const named = !gate && !!o.endName
  return {
    stand, zone: 'behind-goal', gate, phase: 'friends-side', lift: STAND_CAMERA.ultras, bed: 'crowd-real-build', cue: endCue(club),
    label: `hood.route.label.ultras${n || (named ? '.end' : '')}`, after: `hood.route.after.ultras${n}`, callback: `hood.route.callback.ultras${n}`,
  }
}

/** the flags a night's route leaves: per night, per mission (for its aftermath card), and the last one (for the callback) */
export const routeFlag = (night: string) => `stand:${night}`
export const routeMissionFlag = (mission: string) => `stand:m:${mission}`
export const ROUTE_LAST = 'stand:last'
export function routeFlags(stand: Stand, night: string, mission: string | null): Record<string, Stand> {
  return {[routeFlag(night)]: stand, [ROUTE_LAST]: stand, ...(mission ? {[routeMissionFlag(mission)]: stand} : {})}
}
/** the stand a mission's night was watched from (null: he never went in through a gate that night) */
export const routeOfMission = (flags: Readonly<Record<string, unknown>>, mission: string): Stand | null => {
  const v = flags[routeMissionFlag(mission)]; return v === 'family' || v === 'ultras' ? v : null
}
/** the callback as he nears the ground on the next home night: where he stood last time (null: no night yet, or this one is already in) */
export const routeCallback = (flags: Readonly<Record<string, unknown>>, night: string): Stand | null => {
  if (flags[routeFlag(night)]) return null
  const v = flags[ROUTE_LAST]; return v === 'family' || v === 'ultras' ? v : null
}


// The real gates in the street (which one is the door, and the other way in) are read by district/standGates.ts
// doorGates and atStreetGate (#876); HoodHost feeds this file's per-night route from them.

/**
 * The end's own name for the label `hood.route.label.ultras.end`: the city map's localised key, and only when it carries
 * no number. A number on screen comes from `CLUB_GATES` alone (rule life-gate-numbers): AEK's "Gate 21" and Olympiacos's
 * "Gate 7" are not recorded there, so their end stays "Behind the goal" until the owner records them.
 */
export function endNameKey(club: string | null | undefined, year: number | null = null): string | null {
  if (!club) return null
  const k = endStandKey(club, year)
  return k && CITY_WORDS[k] && !/\d/.test(CITY_WORDS[k]!) ? k : null
}
