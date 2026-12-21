/**
 * LIFE · the hood — EVERY MATCH SCENE and its three things (owner decision 21.12.2026, rule A of
 * docs/rules/life-matchday-day.md; the vocabulary is `matchday-day.ts`). Derived from the missions of every club, not
 * picked by hand:
 *
 *  - a match scene is a matchday mission that is lived at the ground: its place is the ground, or one of its ways or its
 *    last step reaches the ground. That is every chapter held at the barrier for the live match (`job.ts →
 *    holdsAtBarrier`), every club's stand station (`tracks/*`, `where: 'stand'`), the matchday chain and every other
 *    matchday scene at the ground. A club station lived anywhere but the stand (a hall, a stall, the radio at home) is not
 *    one: there is no end to hold anything up with.
 *  - the CHALLENGE is the game its first way really plays (`way-acts.ts`, a line's own act, or the way's challenge);
 *  - the HOLD is the scene's thing (the scarf unless `PROPS` says otherwise) on the scene's beat: at the barrier, the
 *    beat `BEATS` gives (the card of the display by default); anywhere else, the arrival at the ground;
 *  - the VISUAL is the goal on a night the archive holds, the end's surge at the barrier, else the floodlights; the
 *    floodlights are drawn at every ground and are every scene's fallback.
 */
import {CHALLENGES} from './challenge/table'
import {MISSIONS} from './director'
import {holdsAtBarrier} from './job'
import {ALWAYS_DRAWN, BARRIER_BEATS, heldProp, type HoldBeat, type HoldProp, type MatchVisual} from './matchday-day'
import {actAfterSay} from './script'
import {ACTS} from './script/types'
import {TRACKS, stationId} from './tracks'
import type {Mission} from './types'
import {wayAct} from './way-acts'

export type MatchScene = {
  hold: {prop: HoldProp; beat: HoldBeat}
  /** the game the scene plays: an act id, `play:<skill>` for a way played with an ability, or the kind of a challenge that can fail */
  game: string
  visual: MatchVisual
  /** what is drawn when the visual is not there tonight (no goal of ours, no song): always the floodlights */
  fallback: MatchVisual
  /** the chapter is held at the barrier for the live match (the card, the song, the goal, the whistle are there) */
  barrier: boolean
}

/** a scene whose thing is not the scarf: the flag where the scene is a flag, the card where the scene is the display */
const PROPS: Readonly<Record<string, HoldProp>> = {
  'md07-flag': 'flag', 'md14-three-rows': 'flag', 'away-abroad': 'flag', 'the-new-gate': 'flag', 'hta-four-days': 'flag',
  'the-end': 'card',
}
/** the beat a chapter held at the barrier raises it on, where it is not the card of the display */
const BEATS: Readonly<Record<string, HoldBeat>> = {
  'the-way-in': 'goal', 'no-ticket': 'goal', 'first-away': 'song', 'away-abroad': 'song', 'the-new-gate': 'song',
  'nobody-went-home': 'full-time', 'the-road': 'song', 'the-coach': 'song', 'lead-the-way': 'goal', 'the-same-step': 'full-time', 'their-first': 'goal',
}

/** the stations lived anywhere but the stand: never match scenes, whatever their place */
const OFF_STAND: ReadonlySet<string> = new Set(TRACKS.flatMap(t => t.stations.filter(s => s.where !== 'stand').map(s => stationId(t, s))))
const atGround = (s: Mission['converge']): boolean => s.do === 'reach' && s.at === 'ground'

/** the scene is lived at the ground (the rule's test of a match scene) */
export const livedAtGround = (m: Pick<Mission, 'id' | 'day' | 'place' | 'converge' | 'approaches'>): boolean =>
  m.day === 'matchday' && !OFF_STAND.has(m.id) && (m.place === 'ground' || atGround(m.converge) || m.approaches.some(a => a.steps.some(atGround)))

/** what a way really plays: its game, a line's game, a skill, or a challenge it can fail (null: nothing) */
export function wayPlays(m: Mission, approach: string): string | null {
  const a = m.approaches.find(x => x.id === approach)
  if (!a) return null
  const own = wayAct(m, a.id)?.act ?? a.steps.map(s => (s.do === 'talk' ? actAfterSay(s.say) : null)).find(Boolean)
  if (own) return own
  const c = CHALLENGES[`${m.id}/${a.id}`]
  return c ? (c.kind === 'play' ? `play:${c.skill}` : c.kind) : null
}

function sceneOf(m: Mission): MatchScene {
  const barrier = holdsAtBarrier(m)
  const beat: HoldBeat = barrier ? BEATS[m.id] ?? 'walk-out' : 'arrival'
  const prop: HoldProp = beat === 'walk-out' ? 'card' : PROPS[m.id] ?? 'scarf'
  // the scene's own game: the first way's mini-game, else what its first way can be failed on
  const plays = m.approaches.map(a => wayPlays(m, a.id))
  const game = plays.find(p => !!p && (ACTS as readonly string[]).includes(p)) ?? plays.find(Boolean) ?? ''
  const visual: MatchVisual = barrier ? (m.template ? 'goal' : 'surge') : ALWAYS_DRAWN
  return {hold: {prop, beat}, game, visual, fallback: ALWAYS_DRAWN, barrier}
}

/** every match scene of every club and its three things */
export const MATCH_SCENES: Readonly<Record<string, MatchScene>> = Object.fromEntries(MISSIONS.filter(livedAtGround).map(m => [m.id, sceneOf(m)]))
export const isMatchScene = (id: string | null | undefined): boolean => !!id && id in MATCH_SCENES
export const sceneOfId = (id: string | null | undefined): MatchScene | null => (id ? MATCH_SCENES[id] ?? null : null)

/** what is on the glass tonight: the scene's visual when the night has it, else the floodlights that are always drawn */
export const sceneVisual = (s: MatchScene, tonight: {goal: boolean; song: boolean}): MatchVisual =>
  (s.visual === 'goal' && !tonight.goal) || (s.visual === 'surge' && !tonight.song) ? s.fallback : s.visual

/** the words of the thing he holds up (`story.hold.<prop>`) */
export const holdWord = (prop: HoldProp | null): string | null => (prop ? `story.hold.${prop}` : null)

/**
 * The thing he holds up now (null: nothing). Only on a match scene: the card for a moment after it goes up with the end
 * (`lifted`), the scene's thing while he leads the song, at full time, and for a moment as he arrives at the ground. A
 * scarf he no longer has is never raised (`heldProp`). The goal raises it in the stand on its own (`stage.ts`).
 */
export function raiseNow(o: {scene: MatchScene | null; hasScarf: boolean; lifted: boolean; chanting: boolean; fullTime: boolean; arrived: boolean}): HoldProp | null {
  if (!o.scene) return null
  if (o.lifted) return 'card'
  const atBarrier = o.scene.barrier && (o.chanting || o.fullTime)
  return atBarrier || o.arrived ? heldProp(o.scene.hold.prop, o.hasScarf) : null
}
/** the step that is the arrival: the ground reached, or the last step of a way that stays away from it */
export const arrivesAt = (o: {key: string | null | undefined; last: boolean; stays: boolean}): boolean => o.key === 'story.o.reach.ground' || (o.stays && o.last)
/** how long the thing stays up after the card goes up or he arrives (seconds) */
export const RAISE_FOR = 3.5
export {BARRIER_BEATS}
