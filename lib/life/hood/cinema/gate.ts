/**
 * LIFE · CINEMA — THE GATE (Pilot A step 2 and Pilot C, workplan 19.12.2026 items 5 and 7). Pure.
 *
 * The threshold of a matchday is one beat, 5–15 seconds (rule life-beat-writing): a visual hook (the ticket, the
 * steward's hand, the wall, the clock), a sound layer, and ONE verb his thumb can do (SHOW_TICKET, LEAVE, HOLD, WAIT,
 * FOLLOW). The beat never takes the street from him and never waits on him: when he does not press, the steward does it
 * for him at `GATE.autoAt` of the beat, and the press is acknowledged in the frame after it (the edit payoff first).
 *
 *  · the first time in (`the-way-in`, eight): IN (SHOW_TICKET: the stub torn, half of it his; a squeezed queue leaves
 *    half a ticket to tear), LATE (the turnstile with nobody at it, the noise already up the stairs), SHUT (the gate
 *    closed: the match through the concrete), and after, the CLOCK (find Dad: "the gate, under the clock").
 *  · two gates (`hta-two-gates`, nineteen): his father's gate (the family stand) or his friends' (the end behind the goal),
 *    two places and two sounds.
 *
 * Words `cinema.gate.<phase>.*` (cinema/words.ts). The gate's NUMBER is the club's, never the beat's: it is printed only
 * where `CLUB_GATES` holds it with its source (owner, 19.12.2026: "Gate 7 and Gate 5 appear, a very important part of the
 * story"; rule life-gate-numbers). A club with no recorded gates keeps the unnumbered words.
 */
import type {Witness} from '../story/miss'

export type GatePhase = 'in' | 'late' | 'shut' | 'clock' | 'dad-side' | 'friends-side'
/** the engine verb the beat offers (rule life-beat-writing §1) */
export type GateVerb = 'SHOW_TICKET' | 'LEAVE' | 'HOLD' | 'WAIT' | 'FOLLOW'
export type GateBeat = {verb: GateVerb; /** the sound under the beat as it opens */ bed: string; /** the sounds of the press, in order (ms after it) */ press: readonly (readonly [number, string])[]}

export const GATE_BEATS: Readonly<Record<GatePhase, GateBeat>> = {
  in: {verb: 'SHOW_TICKET', bed: 'murmur', press: [[0, 'ticket-tear'], [380, 'turnstile']]},
  late: {verb: 'LEAVE', bed: 'turnstile', press: [[0, 'roar']]},
  shut: {verb: 'HOLD', bed: 'murmur', press: [[0, 'swell']]},
  clock: {verb: 'WAIT', bed: 'after', press: [[0, 'heart']]},
  'dad-side': {verb: 'FOLLOW', bed: 'murmur', press: [[0, 'clap']]},
  'friends-side': {verb: 'FOLLOW', bed: 'build', press: [[0, 'sing']]},
}
/** the beat in milliseconds: it opens, the press lands by `autoAt`, the payoff holds `hold` after the press */
export const GATE = {ms: 5600, autoAt: 0.55, hold: 1700, reducedMs: 4200} as const

/** the words of a phase (a squeezed queue leaves half a ticket: the steward's line and the payoff change) */
export const gateWords = (phase: GatePhase, half: boolean, gate: string | null = null): {kicker: string; line: string; verb: string; done: string} => {
  const k = `cinema.gate.${phase}`, h = half && phase === 'in' ? '.half' : '', n = gate ? '.n' : ''
  // with a number the kicker names it, and the clock says which gate he waits under (`{gate}`)
  return {kicker: `${k}.kicker${n}`, line: `${k}.line${h}${phase === 'clock' ? n : ''}`, verb: `${k}.verb`, done: `${k}.done${h}`}
}

/**
 * The gates a club's supporters really walk through, by stand (district/standGates.ts: the family stand on the long side,
 * the ultras' end behind a goal), with where that is written down. Hapoel Tel Aviv: THE WORKER's screenplay, which the
 * owner approved as the source (Gate 7 is Dad's, from 1986; Gate 5 is the lads' end: lib/life/world/scenes.ts,
 * lib/life/world/city2027/stadiumSide.ts, lib/life/runtime/art.ts).
 */
export const CLUB_GATES: Readonly<Record<string, {family?: string; ultras?: string; source: string}>> = {
  'hapoel-tel-aviv': {family: '7', ultras: '5', source: 'THE WORKER screenplay (owner-approved, 19.12.2026)'},
  // Leoforos: Gate 13, the end of Panathinaikos's own ultras (owner confirmed, 19.12.2026). No family-stand number recorded.
  panathinaikos: {ultras: '13', source: 'owner (confirmed 19.12.2026)'},
  olympiacos: {ultras: '7', source: 'el.wikipedia Στάδιο Γεώργιος Καραϊσκάκης (the north end)'},
  'aek-athens': {ultras: '21', source: 'en.wikipedia Original 21 (the supporters of Gate 21, in the Skepasti)'},
}
/** which stand a phase goes through: the first time in, and Dad's, are the family stand; the lads' is the end */
const STAND: Readonly<Record<GatePhase, 'family' | 'ultras'>> = {in: 'family', late: 'family', shut: 'family', clock: 'family', 'dad-side': 'family', 'friends-side': 'ultras'}
/** the gate number of a phase at a club (null: the club has no recorded gates) */
export const gateNumber = (club: string | null | undefined, phase: GatePhase): string | null => (club ? CLUB_GATES[club]?.[STAND[phase]] ?? null : null)

type Ctx = {
  /** the club whose ground it is (for its gate numbers) */
  club?: string | null
  /** the way he took (`plan`'s second half) */
  approach: string | null
  /** his answer to the complication, when already given */
  choice: string | null
  flags: Readonly<Record<string, unknown>>
  witness: Witness | null
}

/** the missions that have a gate beat, and which phase plays as he reaches the ground and which after the night */
const SCRIPT: Readonly<Record<string, {arrive?: (c: Ctx) => GatePhase | null; after?: (c: Ctx) => GatePhase[]}>> = {
  'the-way-in': {
    // on time: the stub is shown and torn. (a way that has slipped plays its gate after his answer to the card: late or shut)
    arrive: c => (c.witness ? null : 'in'),
    // late: the turnstile and the stairs; shut: the wall. Then whoever did not walk in holding Dad's hand finds him under the clock
    after: c => [
      ...(c.witness === 'late' ? ['late' as const] : c.witness === 'heard-outside' ? ['shut' as const] : []),
      ...(c.witness || c.approach !== 'with-dad' || c.flags['story:lost-in-crowd'] ? ['clock' as const] : []),
    ],
  },
  'hta-two-gates': {
    arrive: c => (c.approach === 'dads-gate' ? 'dad-side' : c.approach === 'friends-gate' ? 'friends-side' : null),
  },
}
export const GATE_MISSIONS: readonly string[] = Object.keys(SCRIPT)
/** this night's own beat tears the ticket on the way in, with its sound (the walk to one of two stands does not) */
export const gateTears = (mission: string): boolean => mission in SCRIPT && mission !== 'hta-two-gates'

/** half a ticket: he squeezed through the queue (now, or earlier in the life's flags) */
export const halfTicket = (c: {choice: string | null; flags: Readonly<Record<string, unknown>>}) => c.choice === 'squeeze' || !!c.flags['story:lost-half-ticket']

export type GateCall = {phase: GatePhase; half: boolean; mission: string; /** the club's gate number for this stand (null: unnumbered) */ gate: string | null; /** the stand's own cry in place of the beat's last press sound (standRoute.ts: the end's song is the owner's recording at Hapoel's ground only) */ cry?: string}
/** the beat as he reaches the ground for the open mission (null: none) */
export function gateOnArrive(mission: string, c: Ctx): GateCall | null {
  const p = SCRIPT[mission]?.arrive?.(c) ?? null
  return p ? {phase: p, half: halfTicket(c), mission, gate: gateNumber(c.club, p)} : null
}
/** the beats after the night (late or shut, then the clock), in order */
export function gateAfter(mission: string, c: Ctx): GateCall[] {
  return (SCRIPT[mission]?.after?.(c) ?? []).map(phase => ({phase, half: halfTicket(c), mission, gate: gateNumber(c.club, phase)}))
}

/** the home nights whose matchday card names the gate he went through (a night away has no gate of ours to name) */
const CARD_GATE: Readonly<Record<string, (flags: Readonly<Record<string, unknown>>) => GatePhase>> = {
  'the-way-in': () => 'in',
  'hta-how-many': () => 'in',
  'hta-two-gates': f => (f['track:hta-two-gates:way'] === 'friends-gate' ? 'friends-side' : 'dad-side'),
}
/** the gate the matchday card names (null: not a home night with a gate beat, or the club's gates are not recorded) */
export const cardGate = (club: string | null | undefined, mission: string, flags: Readonly<Record<string, unknown>>): string | null => {
  const p = CARD_GATE[mission]?.(flags)
  return p ? gateNumber(club, p) : null
}

/**
 * The gate of a night's route (standRoute.ts), on any matchday whose mission has no scripted gate of its own: the family
 * stand's gate or the end's, its number where `CLUB_GATES` holds one, and the stand's own cry on the press. `half`: the
 * half ticket he carries (`halfTicket`: a squeeze now, or one lost earlier in the life).
 */
export function gateOnRoute(club: string | null | undefined, stand: 'family' | 'ultras', mission: string, cry?: string, half = false): GateCall {
  const phase: GatePhase = stand === 'family' ? 'dad-side' : 'friends-side'
  return {phase, half, mission, gate: gateNumber(club, phase), ...(cry ? {cry} : {})}
}
