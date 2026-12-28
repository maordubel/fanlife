/**
 * LIFE · the hood — THE DAY OF THE MATCH (owner decision, 21.12.2026; rule docs/rules/life-matchday-day.md). Pure, data
 * and club-agnostic: no club, no date, no score, no real person. Words in `matchday-day-words.ts`.
 *
 *  A. Every match scene has three things: something he HOLDS UP (raised at the right beat), a CHALLENGE (a mini-game of
 *     the FAN LIFE set, or a step that can be failed), and a VISUAL moment tied to the match itself. Which scenes are
 *     match scenes, and their three things, are derived from the missions of every club in `matchday-scenes.ts`
 *     (`MATCH_SCENES`); this file holds the vocabulary and the tables the derivation reads.
 *  B. Each big night's one required prep follows that night's story (`heist.ts → HEISTS[].lead`).
 *  C. A match night is lived as the whole day: getting there, the gate, finding his place, the stand, full time and the
 *     way out, and the way back in time to the archive's record of it. `DAY_PHASES` in order; `nightDay` says which beat
 *     of the game plays each phase for a big night and a way of it; `MD_CHAIN` is the matchday chain's own day.
 */
import type {ActId} from './script/types'
import type {Mission} from './types'
import {HELD_STATIONS} from './title-night'

/* ———————————————————— A · hold, challenge, visual ———————————————————— */

/**
 * What he holds up: only what the figure really draws in his hands (`rush-render/held.ts`): his scarf, a flag, the card
 * of the display. (Confetti and a banner are not drawn, so no scene declares them.)
 */
export const HOLD_PROPS = ['scarf', 'flag', 'card'] as const
export type HoldProp = typeof HOLD_PROPS[number]
/**
 * The beat it goes up on, each raised by the runtime (`matchday-scenes.ts → raiseNow`):
 *  arrival  — he reaches the ground (or, on a way that stays away from it, the place the night is lived): a few seconds;
 *  walk-out — the card of the display comes down the row and goes up on three (`display.ts`): the card, always;
 *  song     — he leads the song at the barrier (`chant.ts`);
 *  goal     — our goal in the stand, with the whole end (`rush-render/stage.ts → holdPose`);
 *  full-time — the whistle (`liveMatch.ts → chapterEnd 'full-time'`).
 * The last four happen only at the barrier, so only a chapter held there (`job.ts → holdsAtBarrier`) can take them.
 */
export const HOLD_BEATS = ['arrival', 'walk-out', 'song', 'goal', 'full-time'] as const
export type HoldBeat = typeof HOLD_BEATS[number]
export const BARRIER_BEATS: readonly HoldBeat[] = ['walk-out', 'song', 'goal', 'full-time']
/**
 * What he really holds up: the scene's thing, but never a scarf he no longer has (lost, given away, never had): then
 * the flag the end passes along. The card of the display is the display's own, whatever the scene's thing.
 */
export const heldProp = (prop: HoldProp, hasScarf: boolean): HoldProp => (prop === 'scarf' && !hasScarf ? 'flag' : prop)

/**
 * The match moment on the glass: always a moment of the scene's own match, drawn by the renderer when it happens:
 *  goal    — our goal on the archive's night, the end in the air (stage.ts: the live match at the barrier);
 *  song    — the end goes up in song (stage.ts → crowdUp): with the song he leads at the barrier, and with him as he
 *            arrives at the ground holding his thing up (`view.hood.surge`);
 *  card    — the display's cards go up with the whole end on three (display.ts, at the barrier);
 *  whistle — full time at the barrier (liveMatch.ts → chapterEnd 'full-time'), his thing up once more;
 *  radio   — on a way that stays away from the ground: the bowl's floodlights over the roofs and every goal, half
 *            time and the whistle heard on the kiosk's radio (liveMatch.ts → onTheRadio).
 * The floodlights (the lit bowl, the lights over the terrace) are drawn at every ground and are only the runtime's
 * fallback, for a night with no goal of ours or a moment that does not come; never a scene's declared moment.
 */
export const MATCH_VISUALS = ['goal', 'song', 'card', 'whistle', 'radio'] as const
export type MatchVisual = typeof MATCH_VISUALS[number]
export type Drawn = MatchVisual | 'floodlights'
export const ALWAYS_DRAWN = 'floodlights' as const
/** the moment can happen on a way: the barrier's moments only where the way is held at the barrier, the goal only on an
 *  archive night, the radio only on a way that stays away; the song wherever he holds his thing up at the ground */
export const canHappen = (v: MatchVisual, way: {barrier: boolean; archive: boolean; stays: boolean}): boolean =>
  v === 'goal' ? way.barrier && way.archive : v === 'card' || v === 'whistle' ? way.barrier : v === 'radio' ? way.stays : !way.stays

/**
 * The matchday chain's own match activity (the GOLD bible's verb), the chapter's game: the fallback for every way of the
 * chain that #895 did not choose a game for by hand (`way-acts.ts → HAND_ACTS` beats it), never a game of the street.
 */
export const MD_SCENE_ACTS: Readonly<Record<string, ActId>> = {
  'md01-turnstile': 'find-my-people', 'md02-green': 'four-sightlines', 'md05-kickoff': 'four-sightlines', 'md08-goal': 'terrace-echo',
  'md16-whistle': 'who-was-there', 'md18-way-out': 'four-journeys', 'md19-morning': 'radio-dial', 'md03-warmup': 'four-sightlines',
  'md04-response': 'terrace-echo', 'md11-halftime': 'late-shift', 'md12-back': 'find-my-people', 'md07-flag': 'four-sightlines',
  'md15-last-stretch': 'four-journeys', 'md06-run': 'four-sightlines', 'md09-argument': 'who-was-there', 'md10-other-end': 'terrace-echo',
  'md13-board': 'kit-detective', 'md17-photo': 'one-exposure', 'md14-three-rows': 'terrace-echo',
}
/**
 * The Hapoel stations that had no game of their own: the moment they are (the shift heard on Dad's radio, counting the crowd, the
 * board; Dad's gate, the friends' drum at theirs). Not the radio dial or the terrace echo: no-ticket's radio and the
 * seat's song come straight before them on Hapoel's order, and the same game twice within two nodes is a repeat.
 */
export const HTA_SCENE_ACTS: Readonly<Record<string, ActId | Readonly<Record<string, ActId>>>> = {
  'hta-how-many': {'dads-radio': 'late-shift', board: 'programme-hunt', radio: 'coin-count'},
  'hta-two-gates': {'dads-gate': 'find-my-people', 'friends-gate': 'drum-tempo'},
}

/* ———————————————————— C · the whole day ———————————————————— */

export const DAY_PHASES = ['arrival', 'gate', 'place', 'stand', 'full-time', 'back-in-time'] as const
export type DayPhase = typeof DAY_PHASES[number]
/** what plays a phase: a step of the way, the gate beat, the concourse and the barrier, the live match or the night as it is told,
 *  the whistle and the way out, the morning paper with the archive's row (or the stub kept for a night it does not hold);
 *  on a way that stays away from the ground (no ticket, the kiosk's crate), the match on the radio, to the whistle */
export type DayBy = 'road' | 'gate-beat' | 'concourse' | 'live' | 'told' | 'whistle' | 'paper' | 'radio'
export type DayBeat = {phase: DayPhase; by: DayBy}

/** the big nights far from home (an away pen, a cup final): the home stand cannot stand in, so the archive's night is told to
 *  him goal by goal over the cards (the staged films that showed them went out with the old films, owner 27.12.2026) */
export const NIGHT_TOLD: ReadonlySet<string> = new Set(['first-away', 'too-dear'])
/**
 * The big nights whose canon keeps him from the ground on some ways (only the owner changes a canonical choice). None
 * since 22.12.2026: "the club, or the promise" became the promise kept at the match (young.ts, rule life-football-first);
 * every way of every big night is the whole day. Kept, empty, so a future exception is written here and tested.
 */
export const CANON_AWAY: Readonly<Record<string, readonly string[]>> = {}

type NightLike = Pick<Mission, 'id' | 'kind' | 'day' | 'template' | 'converge' | 'approaches' | 'lived'>
const atGround = (s: Mission['converge']): boolean => s.do === 'reach' && s.at === 'ground'
/** the steps this way really walks: its own, then the converge unless the way stays where it is (`Approach.stays`) */
const walked = (m: NightLike, approach: string): Mission['converge'][] | null => {
  const a = m.approaches.find(x => x.id === approach)
  return a ? [...a.steps, ...(a.stays ? [] : [m.converge])] : null
}
/** the way ends at the ground, so the night is held at the barrier and lived (job.ts → endsInside) or told */
const endsAtGround = (m: NightLike, approach: string): boolean => { const w = walked(m, approach); return !!w?.length && (atGround(w[w.length - 1]!) || (!!m.lived && w.some(atGround))) }

/**
 * The day of a big night on one way of it, phase by phase, in the order he lives them. A phase the game does not play on
 * that way is missing from the list (the test holds every list to `DAY_PHASES`).
 */
export function nightDay(m: NightLike, approach: string): DayBeat[] {
  const out: DayBeat[] = [], w = walked(m, approach)
  // a club station held at the barrier (`title-night.ts → HELD_STATIONS`) is lived as a big night; its night is the track's
  const held = HELD_STATIONS.has(m.id) || !!m.lived
  if ((m.kind !== 'main' && !held) || m.day !== 'matchday' || (!m.template && !held) || !w) return out
  // a way that stays away from the ground (no ticket: the kiosk's crate): no gate and no place, the match is on the radio
  // to the whistle, and the paper in the morning (the archive card says "on the radio", HoodHost → story.archive.radio)
  if (m.approaches.find(x => x.id === approach)?.stays) return [{phase: 'arrival', by: 'road'}, {phase: 'stand', by: 'radio'}, {phase: 'full-time', by: 'radio'}, {phase: 'back-in-time', by: 'paper'}]
  if (!w.some(atGround)) return out
  // the road to the ground: the way's steps and the road's hitch (heist.ts → withRoad), walked to the gate
  out.push({phase: 'arrival', by: 'road'})
  // he reaches the ground: the gate beat (cinema/gate.ts: the chapter's own, else the stand's gate on the night's route)
  out.push({phase: 'gate', by: 'gate-beat'})
  if (!endsAtGround(m, approach)) return out
  if (NIGHT_TOLD.has(m.id)) {
    // an away pen, a cup final far away: the night is told to him, from the gate to the whistle
    out.push({phase: 'place', by: 'told'}, {phase: 'stand', by: 'told'}, {phase: 'full-time', by: 'told'})
  } else {
    // under the stand and up through the tunnel to his place at the barrier (concourse.ts, job.ts → barrierSpot)
    out.push({phase: 'place', by: 'concourse'})
    // the archive's night lived goal by goal from the barrier (liveMatch.ts); the card, the song, the camera are his
    out.push({phase: 'stand', by: 'live'})
    // the whistle (liveMatch.ts → chapterEnd 'full-time') and the way out
    out.push({phase: 'full-time', by: 'whistle'})
  }
  // the morning after: the paper with the archive's row of the night (feel/session.ts), the clipping, the stub
  out.push({phase: 'back-in-time', by: 'paper'})
  return out
}

/** the matchday chain's first day, phase by phase: the big night it follows is the arrival, then the chain's own scenes */
export const MD_CHAIN: readonly {phase: DayPhase; mission: string}[] = [
  {phase: 'arrival', mission: 'the-way-in'},
  {phase: 'gate', mission: 'md01-turnstile'},
  {phase: 'place', mission: 'md02-green'},
  {phase: 'stand', mission: 'md05-kickoff'},
  {phase: 'stand', mission: 'md08-goal'},
  {phase: 'full-time', mission: 'md16-whistle'},
  {phase: 'full-time', mission: 'md18-way-out'},
  {phase: 'back-in-time', mission: 'md19-morning'},
]
/** the night a back-in-time scene goes back to: the morning after the chain's first day reads the first night's record */
export const BACK_IN_TIME: Readonly<Record<string, string>> = {'md19-morning': 'the-way-in'}

/**
 * The lines a big night's aftermath card adds for the way out and the day after: what the person said at the end, now
 * that the night itself ends at the ground (the chapter is held at the barrier and finishes at the whistle). One line for
 * the whole night, or one for each way where the ways are different nights (no ticket: over the fence, with Dad through
 * the front, or on the kiosk's crate).
 */
export const DAY_AFTER: Readonly<Record<string, string | Readonly<Record<string, string>>>> = {
  'no-ticket': {fence: 'story.s.no-ticket.home', 'ask-dad': 'story.s.no-ticket.home-dad', radio: 'story.s.no-ticket.home-radio'},
  'nobody-went-home': 'story.s.nobody-went-home.after',
  // the promise kept: what he says at the whistle, the two of them still at the barrier
  'the-promise': 'story.s.the-promise.after',
}
export const dayLines = (mission: string, approach?: string | null): string[] => {
  const d = DAY_AFTER[mission]
  const k = typeof d === 'string' ? d : d && approach ? d[approach] : undefined
  return k ? [k] : []
}
