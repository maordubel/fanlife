/**
 * LIFE · the hood — WHAT THE END ASKS OF HIM (mini-games wave 2, owner 23.12.2026; rule life-mini-games-hand §9, 12, 13).
 *
 * The big nights of a supporter's life, each played in the world (acts3d): through the alleys with what the display needs,
 * with a box of flares, or with a friend who has no ticket; the walk up, on his father's hand and later with his own drum;
 * the bikes; the short cut through the market; three in the morning under the rivals' hotel. Nobody starts one from a
 * button: the one he walks with asks him, on a day where it is true, and both answers go on (rule life-the-story-calls).
 * Yes plays it, and what he brought is on the stand afterwards (`broughtTo`). No happens without him: it costs him with the
 * one who asked, and after three he is not asked. The storeroom is the mission's own (`their-banner`), asked by THE CALL.
 *
 * Pure. Words in `../crew-words.ts` (`hood.ultra.*`).
 */
import type {TalkScript} from '../talk'
import type {PersonId} from '../types'
import type {ActId} from './script/types'
import type {Effect, StoryState} from './types'
import {ALLEY_RUN, STOREROOM} from '../acts3d/sneak'
import {CONVOY_RIDE} from '../acts3d/convoy'
import {FIRE_AGE, MARCH_WALK} from '../acts3d/march'
import {DERBY_EVE} from '../acts3d/wake'
import {MOSAIC_RAISE} from '../acts3d/mosaic'
import {PRESS_NIGHT} from '../acts3d/press'
import {STANDING, TIRED_OF_ASKING, asksHim, noFlag} from './call'

type S = Pick<StoryState, 'flags' | 'age'>
const num = (v: unknown): number => Number(v ?? 0) || 0
export const ULTRA_JOBS = ['dad', 'gear', 'friend', 'march', 'pyro', 'convoy', 'market', 'eve', 'press', 'display'] as const
export type UltraJob = (typeof ULTRA_JOBS)[number]
type Job = {act: ActId; v?: string; ages: readonly [number, number]; who: PersonId; /** burned only where and when terraces burned them */ fire?: true; ways: readonly string[]}

/** `ways`: a mission ('id') or one way of it ('id/way'); its giver is the one who asks */
export const ULTRAS: Readonly<Record<UltraJob, Job>> = {
  // eight years old: the drum is somebody else's, and his other hand is in his father's
  dad: {act: MARCH_WALK, v: 'dad', ages: [6, 12], who: 'dad', ways: ['the-way-in/with-dad']},
  gear: {act: ALLEY_RUN, v: 'gear', ages: [14, 60], who: 'mate', ways: ['display-one-letter', 'the-end']},
  friend: {act: ALLEY_RUN, v: 'friend', ages: [16, 60], who: 'mate', ways: ['m09-wind', 'train-debut']},
  march: {act: MARCH_WALK, v: 'crew', ages: [14, 60], who: 'mate', ways: ['first-away/the-crew', 'the-road', 'hta-sixteen-years/early', 'pao-first-look/front-place']},
  pyro: {act: ALLEY_RUN, v: 'pyro', ages: [18, 60], who: 'mate', fire: true, ways: ['bus-saturday', 'm14-two-jobs']},
  // the scooters are driven: a grown man's licence
  convoy: {act: CONVOY_RIDE, ages: [18, 60], who: 'mate', ways: ['local-pao', 'away-the-list', 'away-abroad/drive-all-night']},
  market: {act: CONVOY_RIDE, v: 'market', ages: [18, 60], who: 'mate', ways: ['arc-a-drum', 'r-reg-s4']},
  // the evening before a match: two friends and the old press, and tomorrow it snows (acts3d/press.ts)
  press: {act: PRESS_NIGHT, ages: [14, 60], who: 'mate', ways: ['display-wrong-end', 'street-five-marks', 'print-line']},
  // and the day itself: his own drawing, a card in every hand (acts3d/mosaic.ts)
  display: {act: MOSAIC_RAISE, ages: [14, 60], who: 'mate', ways: ['display-second-half', 'hta-two-gates', 'pao-first-look', 'md14-three-rows', 'm19-ghost-hall']},
  eve: {act: DERBY_EVE, ages: [18, 60], who: 'mate', ways: ['m10-rival-bus', 'their-banner/the-decoy', 'intl-scarf']},
}
/** never before these years, whoever opens it */
export const ACT_FROM: Readonly<Record<string, number>> = {[STOREROOM]: 18, [CONVOY_RIDE]: 18, [DERBY_EVE]: 18}
export const askedFlag = (mission: string) => `ultra:${mission}`

export type UltraOf = {id: string; way: string; giver: string; state: S; /** this club, this year (`cine/films.ts`) */ flares: boolean}
/** what he is asked for on this mission, once: null when there is nothing true here, or nobody asks him any more */
export function ultraAsk(o: UltraOf): UltraJob | null {
  const {age, flags} = o.state
  if (flags[askedFlag(o.id)] || !asksHim(o.state, o.giver)) return null
  return ULTRA_JOBS.find(j => { const u = ULTRAS[j]; return u.who === o.giver && age >= u.ages[0] && age <= u.ages[1] && (!u.fire || o.flares) && u.ways.some(w => w === o.id || w === `${o.id}/${o.way}`) }) ?? null
}
/** how it is played: the walk up is lit by a grown man, where they are lit */
export const ultraV = (j: UltraJob, age: number, flares: boolean): string | undefined => (j === 'march' && age >= FIRE_AGE && flares ? 'fire' : ULTRAS[j].v)

export const ultraYes = (j: UltraJob) => `hood:ultra:yes:${j}` as const, ultraNo = (j: UltraJob) => `hood:ultra:no:${j}` as const
export const ultraOf = (effect: string | null | undefined): {job: UltraJob; yes: boolean} | null => { const m = /^hood:ultra:(yes|no):(\w+)$/.exec(effect ?? ''); return m && (ULTRA_JOBS as readonly string[]).includes(m[2]!) ? {job: m[2] as UltraJob, yes: m[1] === 'yes'} : null }
/** the question before whatever else he had to say; a no is heard, and then the talk goes on */
export function withUltra(script: TalkScript, j: UltraJob): TalkScript {
  const k = `hood.ultra.${j}`, who = script.who
  return {...script, start: 'ultra', nodes: {...script.nodes,
    ultra: {id: 'ultra', who, line: `${k}.ask`, choices: [{key: `${k}.yes`, to: null, effect: ultraYes(j)}, {key: `${k}.no`, to: 'ultra-left', effect: ultraNo(j)}]},
    'ultra-left': {id: 'ultra-left', who, line: `${k}.left`, speaker: 'n', next: script.start}}}
}
/** the answer itself, whatever comes of it */
export function ultraEffects(o: {job: UltraJob; mission: string; yes: boolean; state: S}): Effect[] {
  const who = ULTRAS[o.job].who, said: Effect = {flag: askedFlag(o.mission), v: o.yes ? 'yes' : 'no'}
  if (o.yes) return [said, {flag: noFlag(who), v: 0}]
  // his father only holds out a hand: a boy who is shy today loses nothing with him
  return o.job === 'dad' ? [said] : [said, {bond: who, n: -1}, {flag: noFlag(who), v: Math.min(TIRED_OF_ASKING, num(o.state.flags[noFlag(who)]) + 1)}]
}
/** what it leaves: who trusts him more, his standing on the end, and the line that says how it went */
export function ultraDone(o: {job: UltraJob; tier: string; state: S}): {fx: Effect[]; key: string} {
  const ok = o.tier !== 'missed', who = ULTRAS[o.job].who
  return {key: `hood.ultra.${o.job}.${ok ? 'good' : 'poor'}`, fx: ok ? [{bond: who, n: 1}, ...(o.job === 'dad' ? [] : [{flag: STANDING, v: num(o.state.flags[STANDING]) + 1}])] : []}
}
/** what stands on his end because of his own hands: the pieces he got through, and a flag for a street and for a road he led (0..5) */
export const broughtTo = (flags: S['flags']): number => Math.min(3, num(flags['ultras:gear'])) + (num(flags['ultras:march']) >= 13 ? 1 : 0) + (num(flags['ultras:convoy']) >= 5 ? 1 : 0)
