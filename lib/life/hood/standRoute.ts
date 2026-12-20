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
  /** the reel slot of this gate's entry film (cinema/reels.ts; plays only once the manifest lists it) */
  film: string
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
 * Which stand the night is for: the story first (a mission that fixes it), then who he goes with (gateFor: with Dad, or a
 * child, the family stand; grown and with the lads, the end).
 */
export function routeFor(o: {age: number; withDad: boolean; withMates?: boolean; mission?: string | null; approach?: string | null}): Stand {
  return storyStandOf(o.mission, o.approach) ?? gateFor({age: o.age, withDad: o.withDad, withMates: o.withMates})
}

/** the end has its song: the owner's own terrace recording is Hapoel's, at Hapoel's ground only; elsewhere the end's rising voice */
const endCue = (club: string | null | undefined) => (club === 'hapoel-tel-aviv' ? 'sing' : 'build')

/** everything that differs between the two routes, for a club */
export function standRoute(club: string | null | undefined, stand: Stand, o: {endName?: string | null} = {}): StandRoute {
  const gate = (club ? CLUB_GATES[club]?.[stand] : undefined) ?? null, n = gate ? '.n' : ''
  if (stand === 'family') return {
    stand, zone: 'touchline', gate, phase: 'dad-side', lift: STAND_CAMERA.family, bed: 'crowd-claps', cue: 'clap', film: 'gate-family',
    label: `hood.route.label.family${n}`, after: `hood.route.after.family${n}`, callback: `hood.route.callback.family${n}`,
  }
  // the end: its number where recorded; otherwise its sourced name; otherwise "behind the goal"
  const named = !gate && !!o.endName
  return {
    stand, zone: 'behind-goal', gate, phase: 'friends-side', lift: STAND_CAMERA.ultras, bed: 'crowd-real-build', cue: endCue(club), film: 'gate-ultras',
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

/** where the match cut lands him after a gate: inside the tunnel's mouth, a step from the walkway (owner: "short walks") */
export const MATCH_CUT_IN = 2.5
export function cutInto(p: {tunnel: {x0: number; x1: number; z0: number}}): {x: number; z: number; heading: number} {
  return {x: (p.tunnel.x0 + p.tunnel.x1) / 2, z: p.tunnel.z0 + MATCH_CUT_IN, heading: Math.PI}
}

/** at a real gate's own threshold in the street: within reach of its threshold (district/standGates.ts `StandGate`) */
export const atGate = (g: {x: number; z: number; span: number} | null | undefined, x: number, z: number, reach = 4.5): boolean =>
  !!g && Math.hypot(g.x - x, g.z - z) < Math.max(reach, Math.min(g.span * 0.15, 7))

/** a real gate in the street as a way in of its own: which stand it opens, and its threshold */
export type StreetGate = {stand: Stand; x: number; z: number; span: number}

/**
 * The real gates as the street has them (district/standGates.ts), read against the playable door and the stand inside.
 * Nothing here assumes which gate the door is: the data says it.
 *  - `door`: which real gate the playable door is (the one within `near` metres of it), or null when neither is;
 *  - `extra`: the other real gate as a second way in from the street, only where it stands clear of the stand's floor.
 *    It may be either stand: the end's gate when the door is on the long side, or the long side's gate when the door is
 *    at the end. With no door matched, the end's gate is the extra (as before) when clear.
 * Where the extra gate falls inside the ground, only the door is a way in, and it takes the night's stand as the street
 * and the story settled it.
 */
export function streetGates(g: {family: {x: number; z: number; span: number}; ultras: {x: number; z: number; span: number}} | null, door: {x: number; z: number} | null, insideStand: (x: number, z: number) => boolean, near = 12): {door: Stand | null; extra: StreetGate | null} {
  if (!g || !door) return {door: null, extra: null}
  const df = Math.hypot(g.family.x - door.x, g.family.z - door.z), du = Math.hypot(g.ultras.x - door.x, g.ultras.z - door.z)
  const doorIs: Stand | null = Math.min(df, du) > near ? null : df <= du ? 'family' : 'ultras'
  const other: Stand = doorIs === 'ultras' ? 'family' : 'ultras', o = g[other]
  return {door: doorIs, extra: insideStand(o.x, o.z) ? null : {stand: other, x: o.x, z: o.z, span: o.span}}
}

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
