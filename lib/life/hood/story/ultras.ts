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
import {STALL_SHIFT} from '../acts3d/stall'
import {SWAP_WALL} from '../acts3d/swap'
import {BALL_BACK} from '../acts3d/ballback'
import {SHELTER_SHIFT} from '../acts3d/shelter'
import {ONE_TAXI} from '../acts3d/cab'
import {BUS_LIST} from '../acts3d/bus'
import {SQUARE_ID} from '../acts3d/square'
import {STANDING, TIRED_OF_ASKING, asksHim, noFlag} from './call'

type S = Pick<StoryState, 'flags' | 'age'>
const num = (v: unknown): number => Number(v ?? 0) || 0
export const ULTRA_JOBS = ['dad', 'gear', 'friend', 'march', 'pyro', 'convoy', 'market', 'eve', 'press', 'display', 'swap', 'bar', 'cup', 'till', 'ball', 'gate', 'shelter', 'max', 'cab', 'bus', 'square', 'line'] as const
export type UltraJob = (typeof ULTRA_JOBS)[number]
type Job = {act: ActId; v?: string; ages: readonly [number, number]; who: PersonId; /** burned only where and when terraces burned them */ fire?: true; /** asked only of whoever has this behind him */ after?: string; ways: readonly string[]}

/** what is not the end's business: his standing up there does not come from a dog or a sticker; and a night on the square
 *  is a price, never a prize (rule life-hooligan-life) */
export const QUIET: readonly UltraJob[] = ['dad', 'swap', 'bar', 'till', 'gate', 'shelter', 'max', 'cab', 'bus', 'square', 'line']
/** a third of what went through the tin is his, and never more than a good evening's */
export const PAY_MOST = 24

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
  // hands and people (wave 4): the pack in the yard, and the same two at a table's edge years later (acts3d/swap.ts)
  swap: {act: SWAP_WALL, v: 'yard', ages: [6, 14], who: 'mate', ways: ['missing-square/swap', 'missing-square/play-for-it', 'monday-colours/badges', 'm04-last-square/flick', 'm04-last-square/audit', 'kit-albums']},
  bar: {act: SWAP_WALL, v: 'cafe', ages: [18, 60], who: 'mate', ways: ['f14-evening', 'm13-one-chair', 'f20-picture', 'fen-side-a']},
  // the stall outside the ground pays the road, and Rafi's till is a trust (acts3d/stall.ts)
  cup: {act: STALL_SHIFT, v: 'cup', ages: [13, 60], who: 'mate', ways: ['first-away/pack-the-bag', 'hta-cup-stall/hand-it-over', 'hta-cup-stall/close-it', 'the-bucket/the-bucket', 'the-bucket/the-meeting', 'travel-last-rider/the-fund']},
  till: {act: STALL_SHIFT, v: 'kiosk', ages: [12, 60], who: 'kiosk', ways: ['kiosk-shift', 'badge-after-shift']},
  // the smallest one in the ground, and the ball that came over the wall (acts3d/ballback.ts)
  ball: {act: BALL_BACK, v: 'pitch', ages: [8, 16], who: 'mate', ways: ['md03-warmup/runner', 'md06-run/track', 'md04-response/listen']},
  gate: {act: BALL_BACK, v: 'gate', ages: [7, 14], who: 'mate', ways: ['lost-ball', 'five-a-side/bring-the-yard']},
  // a Monday at the shelter, and the old dog who knows the step (acts3d/shelter.ts)
  shelter: {act: SHELTER_SHIFT, v: 'first', ages: [8, 60], who: 'neighbour', ways: ['no-ticket-monday', 'first-away-monday', 'the-new-gate-monday']},
  max: {act: SHELTER_SHIFT, v: 'max', ages: [30, 60], who: 'neighbour', after: 'crew:day:care', ways: ['school-run', 'pitch-with-them', 'their-saturday', 'm19-ghost-hall/walk']},
  // five of them, one cab and the flag, after a night that ran late (acts3d/cab.ts)
  cab: {act: ONE_TAXI, v: 'pool', ages: [17, 40], who: 'mate', ways: ['midweek-game', 'bio-away/the-fare', 'f16-bigger/trip']},
  // the bus of an ordinary away: its belly, then its door (acts3d/bus.ts)
  bus: {act: BUS_LIST, ages: [19, 60], who: 'mate', ways: ['away-exits', 'travel-last-rider', 'away-other-table']},
  // the square at night, and the row of boys at the gate twenty years after it (acts3d/square.ts): only who walked out is asked
  square: {act: SQUARE_ID as ActId, v: 'quiet', ages: [18, 60], who: 'neighbour', ways: ['r-ter-s2']},
  line: {act: SQUARE_ID as ActId, v: 'line', ages: [40, 60], who: 'mate', after: 'square:walked', ways: ['f26-one-evening/come']},
  eve: {act: DERBY_EVE, ages: [18, 60], who: 'mate', ways: ['m10-rival-bus', 'their-banner/the-decoy', 'intl-scarf']},
}
/** never before these years, whoever opens it */
export const ACT_FROM: Readonly<Record<string, number>> = {[STOREROOM]: 18, [CONVOY_RIDE]: 18, [DERBY_EVE]: 18, [SQUARE_ID]: 18}
export const askedFlag = (mission: string) => `ultra:${mission}`

/** he was asked for this once in his life: after that it is asked only when he stops to talk */
export const jobFlag = (j: UltraJob) => `ultra:job:${j}`
export type UltraOf = {id: string; way: string; giver: string; state: S; /** this club, this year (`cine/films.ts`) */ flares: boolean}
/** what he is asked for on this mission, once: null when there is nothing true here, or nobody asks him any more */
export function ultraAsk(o: UltraOf): UltraJob | null {
  const {age, flags} = o.state
  if (flags[askedFlag(o.id)] || !asksHim(o.state, o.giver)) return null
  return ULTRA_JOBS.find(j => { const u = ULTRAS[j]; return u.who === o.giver && age >= u.ages[0] && age <= u.ages[1] && (!u.fire || o.flares) && (!u.after || !!flags[u.after]) && !(j === 'shelter' && flags['crew:day:care']) && !(j === 'max' && flags['shelter:max']) && u.ways.some(w => w === o.id || w === `${o.id}/${o.way}`) }) ?? null
}
/** what whoever gave him the way says next without being spoken to: the first time in his life, and never the game he has just played */
export function ultraFirst(o: UltraOf & {recent: readonly string[]}): UltraJob | null {
  const j = ultraAsk(o)
  return j && !o.state.flags[jobFlag(j)] && !o.recent.includes(ULTRAS[j].act) ? j : null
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
/** the same question where he walked up himself (the wall in the yard, the volunteers' bench): asked, and answered, all the same */
export const ultraTalk = (j: UltraJob): TalkScript => { const t = withUltra({who: ULTRAS[j].who as TalkScript['who'], start: 'end', nodes: {}}, j); t.nodes['ultra-left']!.next = null; return t }
/** the answer itself, whatever comes of it */
export function ultraEffects(o: {job: UltraJob; mission: string; yes: boolean; state: S}): Effect[] {
  return [{flag: jobFlag(o.job), v: true}, ...answer(o)]
}
function answer(o: {job: UltraJob; mission: string; yes: boolean; state: S}): Effect[] {
  const who = ULTRAS[o.job].who, said: Effect = {flag: askedFlag(o.mission), v: o.yes ? 'yes' : 'no'}
  if (o.yes) return [said, {flag: noFlag(who), v: 0}]
  // it happens without him: somebody else walked out there (story/remember.ts)
  if (o.job === 'square') return [said, {flag: 'square:stayed', v: true}]
  // his father only holds out a hand: a boy who is shy today loses nothing with him
  return o.job === 'dad' || who === 'neighbour' ? [said] : [said, {bond: who, n: -1}, {flag: noFlag(who), v: Math.min(TIRED_OF_ASKING, num(o.state.flags[noFlag(who)]) + 1)}]
}
/** what it leaves: who trusts him more, his standing on the end, and the line that says how it went */
export function ultraDone(o: {job: UltraJob; tier: string; state: S; /** what the act itself says it paid */ pay?: number; /** he walked off in the middle of it */ half?: boolean}): {fx: Effect[]; key: string} {
  const ok = o.tier !== 'missed', who = ULTRAS[o.job].who, pay = Math.min(PAY_MOST, Math.max(0, Math.floor(num(o.pay) / 3))), quiet = QUIET.includes(o.job)
  return {key: `hood.ultra.${o.job}.${o.half && (o.job === 'square' || o.job === 'line') ? 'half' : ok ? 'good' : 'poor'}`, fx: [...(pay ? [{money: pay}] : []), ...(ok ? [{bond: who, n: 1}, ...(quiet ? [] : [{flag: STANDING, v: num(o.state.flags[STANDING]) + 1}])] : [])]}
}
/** what stands on his end because of his own hands: the pieces he got through, and a flag for a street and for a road he led (0..5) */
export const broughtTo = (flags: S['flags']): number => Math.min(3, num(flags['ultras:gear'])) + (num(flags['ultras:march']) >= 13 ? 1 : 0) + (num(flags['ultras:convoy']) >= 5 ? 1 : 0)
