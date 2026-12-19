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
 *  · two gates (`hta-two-gates`, nineteen): his father's end or his friends' end, two places and two sounds.
 *
 * Words `cinema.gate.<phase>.*` (cinema/words.ts). No gate number, date, score or club on the glass: the gate a club
 * really used is the archive's to say, never the beat's.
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
export const gateWords = (phase: GatePhase, half: boolean): {kicker: string; line: string; verb: string; done: string} => {
  const k = `cinema.gate.${phase}`, h = half && phase === 'in' ? '.half' : ''
  return {kicker: `${k}.kicker`, line: `${k}.line${h}`, verb: `${k}.verb`, done: `${k}.done${h}`}
}

type Ctx = {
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

/** half a ticket: he squeezed through the queue (now, or earlier in the life's flags) */
const halfTicket = (c: Ctx) => c.choice === 'squeeze' || !!c.flags['story:lost-half-ticket']

export type GateCall = {phase: GatePhase; half: boolean; mission: string}
/** the beat as he reaches the ground for the open mission (null: none) */
export function gateOnArrive(mission: string, c: Ctx): GateCall | null {
  const p = SCRIPT[mission]?.arrive?.(c) ?? null
  return p ? {phase: p, half: halfTicket(c), mission} : null
}
/** the beats after the night (late or shut, then the clock), in order */
export function gateAfter(mission: string, c: Ctx): GateCall[] {
  return (SCRIPT[mission]?.after?.(c) ?? []).map(phase => ({phase, half: halfTicket(c), mission}))
}
