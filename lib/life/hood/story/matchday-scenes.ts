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
 *  - the CHALLENGE is the first mini-game its ways really play (`way-acts.ts`, a line's own act), else a challenge a way
 *    can fail;
 *  - the HOLD is the scene's thing (the scarf unless `PROPS` says otherwise) on the scene's beat: at the barrier, the
 *    beat `BEATS` gives (the card of the display by default); anywhere else, the arrival at the ground;
 *  - the VISUAL is a moment of its own match on the way he took (`visualOn`): at the barrier the moment of its beat (the
 *    goal on an archive night, the cards going up, the whistle, the song); anywhere else the end going up in song as he
 *    arrives, once the stand is in view (`rush-render/held.ts → surgeTick`); on a way that stays away, the radio. The
 *    floodlights are only the runtime's fallback, never a declared moment.
 */
import {CHALLENGES} from './challenge/table'
import {MISSIONS} from './director'
import {endsInside, holdsAtBarrier} from './job'
import type {Level} from '@/lib/life/rush/level'
import {ALWAYS_DRAWN, BARRIER_BEATS, canHappen, heldProp, type Drawn, type HoldBeat, type HoldProp, type MatchVisual} from './matchday-day'
import {actAfterSay} from './script'
import {ACTS} from './script/types'
import {TRACKS, stationId} from './tracks'
import type {Mission} from './types'
import {heistOf, NIGHT_PLACE, type HeistVersion} from './heist'
import {wayAct} from './way-acts'

export type MatchScene = {
  hold: {prop: HoldProp; beat: HoldBeat}
  /** the game the scene plays: an act id, `play:<skill>` for a way played with an ability, or the kind of a challenge that can fail */
  game: string
  visual: MatchVisual
  /** the moment on a way that lives the night differently (no-ticket's radio: the radio, not the goal) */
  ways?: Readonly<Record<string, MatchVisual>>
  /** what is drawn when the moment does not come tonight (no goal of ours on record): always the floodlights */
  fallback: typeof ALWAYS_DRAWN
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
  'nobody-went-home': 'full-time', 'hta-four-days': 'full-time', 'the-promise': 'goal', 'the-road': 'song', 'the-coach': 'song', 'lead-the-way': 'goal', 'the-same-step': 'full-time', 'their-first': 'goal',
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
  // the moment of its own match: at the barrier, the moment of its beat; anywhere else, the end in song as he arrives
  const visual: MatchVisual = !barrier ? 'song' : beat === 'walk-out' ? 'card' : beat === 'full-time' ? 'whistle' : beat === 'goal' && m.template ? 'goal' : 'song'
  const stays = m.approaches.filter(a => a.stays)
  return {hold: {prop, beat}, game, visual, ...(stays.length ? {ways: Object.fromEntries(stays.map(a => [a.id, 'radio' as const]))} : {}), fallback: ALWAYS_DRAWN, barrier}
}

/** every match scene of every club and its three things */
export const MATCH_SCENES: Readonly<Record<string, MatchScene>> = Object.fromEntries(MISSIONS.filter(livedAtGround).map(m => [m.id, sceneOf(m)]))
export const isMatchScene = (id: string | null | undefined): boolean => !!id && id in MATCH_SCENES
export const sceneOfId = (id: string | null | undefined): MatchScene | null => (id ? MATCH_SCENES[id] ?? null : null)

/** what is on the glass tonight: the scene's visual when the night has it, else the floodlights that are always drawn */
export const sceneVisual = (s: MatchScene, approach: string | null | undefined, tonight: {goal: boolean}): Drawn => {
  const v = visualOn(s, approach)
  return v === 'goal' && !tonight.goal ? s.fallback : v
}
/** the scene's moment on the way he took */
export const visualOn = (s: MatchScene, approach: string | null | undefined): MatchVisual => (approach && s.ways?.[approach]) || s.visual
/** the moment can happen on this way (the test of rule A: a declared moment the way cannot show is a bug) */
export const visualCanHappen = (m: Mission, approach: string): boolean => {
  const s = MATCH_SCENES[m.id]
  return !!s && canHappen(visualOn(s, approach), {barrier: holdsAtBarrier(m, approach), archive: !!m.template, stays: !!m.approaches.find(a => a.id === approach)?.stays})
}
/** the end goes up with him while he holds his thing up at the ground (stage.ts → crowdUp): the scene's song */
export const surgeNow = (raised: HoldProp | null): boolean => !!raised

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

/**
 * How a matchday chapter's night is lived when its way's steps are done (the runtime's one decision, HoodHost and the
 * bot playthrough): held at the barrier for the live match ('barrier'); on a way that stays away from the ground, the
 * match on the radio to the whistle, never held and never "walked out early" ('radio'); else nothing (null).
 */
export function nightAtEnd(level: Level, m: Mission, approach: string | null | undefined, version?: HeistVersion | null): 'barrier' | 'radio' | null {
  // a big night lived outside (heist.ts → NIGHT_PLACE): at the kiosk's radio it is heard to the whistle; at the gate or
  // behind the counter it is never held at a barrier he did not reach: the card says how he knew it
  const out = version && heistOf(m.id) ? NIGHT_PLACE[version] : 'barrier'
  if (out !== 'barrier') return version === 'radio' ? 'radio' : null
  if (endsInside(level, m, approach ?? undefined)) return 'barrier'
  return approach && m.approaches.find(a => a.id === approach)?.stays && holdsAtBarrier(m) ? 'radio' : null
}
