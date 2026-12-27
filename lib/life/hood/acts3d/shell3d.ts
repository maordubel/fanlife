/**
 * LIFE · the acts in the street — what the ACT SHELL (`acts/shell.ts`, `components/clubs/life/hood/acts/ActShell.tsx`)
 * shows for an act played in the world: its HUD (the clock ring, a counter or a bar), the one number that mattered and
 * how the act changes the story. Pure.
 */
import type {ShellHud, ShellPhase} from '../acts/shell'
import {storyLineOf} from '../acts/shell'
import type {ActResult} from '../acts/acts'
import {def3d} from './index'
import {KICK3, type KickS} from './kick'
import {RALLY, type RallyS} from './rally'
import type {CapsS} from './caps'
import {MOVES, type MovesS} from './moves'
import type {CarryS} from './carry'
import {RUN, type RunS} from './run'
import type {ChantS} from './chant'
import {calmNow, type FriskS} from './frisk'
import type {RopeS} from './rope'
import type {Act3dState} from './types'
import {ACTS3D_WORDS} from './words'
import {brought, type SneakS} from './sneak'
import {arrived, couldCome, type ConvoyS} from './convoy'
import {walking, type MarchS} from './march'
import {ROOMS, roomsLit, type WakeS} from './wake'
import {covered, shoes, type ClothS} from './cloth'
import type {MosaicS} from './mosaic'
import {PRESS, type PressS} from './press'
import {loudness, type CapoS} from './capo'
import type {StallS} from './stall'
import {SWAP, type SwapS} from './swap'
import {TOSS, type TossS} from './ballback'
import type {PawS} from './shelter'
import type {HandS} from './hand'
import {fare, outside, type CabS} from './cab'
import {MARK, type MarkS} from './mark'
import {SIGHTS, type UpS} from './shoulders'
import type {RideS} from './drive'
import {BUS, type BusS} from './bus'
import {heardOf, type RoofS} from './roof'
import {plugOf} from './plugs'

/** games with an end of their own (so many goes, or first to five): the limit is only a net under them, and no clock is shown */
const UNHURRIED: ReadonlySet<string> = new Set(['rally', 'caps', 'moves', 'roof'])

export function hud3d(s: Act3dState): ShellHud {
  const d = def3d(s.act), left = s.limit > 0 && !UNHURRIED.has(s.kind) && !plugOf(s.kind)?.calm ? Math.max(0, s.limit - s.t) : null
  return {clock: left === null ? null : left / s.limit, secs: left === null ? null : Math.ceil(left), progress: d.meter(s), count: count3d(s), left: s.kind === 'kick' ? Math.max(0, (s as KickS).balls - (s as KickS).shots) : null,
    ...(s.kind === 'kick' ? {marks: marksOf(s as KickS)} : s.kind === 'moves' && (s as MovesS).two ? {versus: [(s as MovesS).goals, (s as MovesS).two!.them] as [number, number]} : s.kind === 'moves' ? {marks: Array.from({length: MOVES.moves}, (_, i) => ((s as MovesS).log[i] === undefined ? 'left' as const : (s as MovesS).log[i] ? 'in' as const : 'out' as const))} : {}), ...(s.kind === 'rally' ? {versus: [(s as RallyS).mine, (s as RallyS).his] as [number, number]} : s.kind === 'caps' ? {versus: [...(s as CapsS).score] as [number, number]} : {}), ...(s.kind === 'run' ? {road: roadOf(s as RunS)} : {})}
}
/** each ball as it ended, then the ones he still has */
export const marksOf = (s: Pick<KickS, 'log' | 'balls'>): ('in' | 'out' | 'left')[] => Array.from({length: s.balls}, (_, i) => (i >= s.log.length ? 'left' : s.log[i] ? 'in' : 'out'))
/** where the two of them are on the way to the doors */
export const roadOf = (s: Pick<RunS, 'v' | 'pal' | 'way'>): {me: number; mate: number | null; bus: boolean} => { const k = (v: number) => Math.max(0, Math.min(1, v / RUN.stop)); return {me: k(s.v), mate: s.pal.state === 'left' ? null : k(s.pal.v), bus: s.way === 'bus'} }
/** the counter of the acts that have one: squares hit against three stars, crates in his arms, rounds sung in time */
export function count3d(s: Act3dState): {n: number; of: number} | null {
  switch (s.kind) {
    case 'kick': { const k = s as KickS; return {n: k.hits, of: KICK3.starsAt[2]} }
    case 'carry': { const c = s as CarryS; return {n: c.crates, of: c.start} }
    case 'chant': { const c = s as ChantS; return {n: c.inTime, of: c.rounds} }
    // what he is bringing in; how many are behind him; how many windows
    case 'sneak': { const x = s as SneakS; return x.job === 'slip' ? null : {n: brought(x), of: x.job === 'raid' ? 2 : x.pals.length} }
    case 'convoy': { const x = s as ConvoyS; return {n: arrived(x) + 1, of: couldCome(x) + 1} }
    case 'march': { const x = s as MarchS; return x.way === 'dad' ? null : {n: walking(x) + 1, of: 25} }
    case 'wake': return {n: roomsLit(s as WakeS), of: ROOMS}
    case 'press': { const x = s as PressS; return {n: x.fed, of: PRESS.sheets} }
    case 'swap': { const x = s as SwapS; return x.phase === 'wall' || x.phase === 'end' ? {n: x.thrown.filter(c => c.mine).length, of: SWAP.throws} : {n: Math.min(SWAP.deals, x.deal + 1), of: SWAP.deals} }
    case 'rally': return {n: (s as RallyS).mine, of: RALLY.to}
    case 'caps': return null
    case 'moves': return (s as MovesS).two ? null : {n: (s as MovesS).goals, of: MOVES.moves}
    case 'toss': return {n: (s as TossS).good, of: TOSS.balls}
    case 'hand': return {n: (s as HandS).tales, of: 3}
    case 'cab': { const x = s as CabS; return {n: x.all.length - outside(x).length, of: x.all.length} }
    case 'mark': { const x = s as MarkS; return {n: x.wins + x.corners, of: MARK.attacks} }
    case 'up': return {n: (s as UpS).seen.length, of: SIGHTS.length}
    case 'ride': return {n: (s as RideS).heard.length, of: 5}
    case 'bus': { const x = s as BusS, load = x.phase === 'load' || x.phase === 'shut'; return load ? {n: x.packed.length, of: x.packed.length + x.left + x.queue.length + (x.inHand ? 1 : 0)} : {n: x.on.length, of: BUS.seats} }
    default: return plugOf(s.kind)?.count?.(s) ?? null
  }
}
/** the streak the HUD shows (good touches in a row) */
export function streak3d(s: Act3dState): number {
  switch (s.kind) { case 'kick': return (s as KickS).streak; case 'rope': return (s as RopeS).combo; case 'chant': return (s as ChantS).streak; case 'wake': return (s as WakeS).streak; case 'capo': return (s as CapoS).streak; case 'stall': return (s as StallS).streak; case 'toss': return (s as TossS).chain; default: return 0 }
}
/** the one number that mattered */
export function stat3d(s: Act3dState): {key: string; vars: Record<string, string>} {
  const k = `story.act3d.stat.${s.kind}`, own = plugOf(s.kind)
  if (own) return own.stat(s)
  switch (s.kind) {
    case 'kick': { const x = s as KickS; return {key: `${k}.goal`, vars: {n: String(x.hits), best: String(x.best)}} }
    case 'carry': { const x = s as CarryS; return {key: k, vars: {n: String(x.crates), of: String(x.start)}} }
    case 'run': { const x = s as RunS; if (x.way !== 'bus') return {key: `${k}.${x.way}.${x.end ?? 'gone'}`, vars: {n: String(Math.max(1, Math.round(Math.abs(x.v - x.pal.v))))}}; return {key: x.made && x.pal.state === 'with' ? `${k}.both` : x.made ? `${k}.made` : x.pal.state === 'with' ? `${k}.walk` : `${k}.short`, vars: {n: String(x.made ? Math.max(0, Math.round(x.depart - x.t)) : Math.max(0, Math.round(RUN.stop - x.v)))}} }
    case 'rope': { const x = s as RopeS; return {key: k, vars: {n: String(x.good), off: String(x.off)}} }
    case 'frisk': { const x = s as FriskS; return {key: `${k}.${x.found ? 'caught' : calmNow(x) ? 'calm' : 'nervy'}`, vars: {}} }
    case 'sneak': { const x = s as SneakS, n = brought(x); return {key: x.lost || (!n && x.job !== 'slip') ? `${k}.empty` : x.job === 'raid' ? `${k}.raid.${x.seen ? 'chased' : 'quiet'}` : x.job === 'slip' ? `${k}.slip` : `${k}.${x.job}`, vars: {n: String(n), of: String(x.pals.length)}} }
    case 'convoy': { const x = s as ConvoyS; return {key: arrived(x) ? k : `${k}.alone`, vars: {n: String(arrived(x) + 1), of: String(couldCome(x) + 1)}} }
    case 'march': { const x = s as MarchS; return {key: x.way === 'dad' ? `${k}.dad` : k, vars: {n: String(x.way === 'dad' ? x.hits : walking(x) + 1)}} }
    case 'wake': { const x = s as WakeS; return {key: x.phase === 'caught' ? `${k}.caught` : k, vars: {n: String(roomsLit(x)), of: String(ROOMS)}} }
    case 'cloth': { const x = s as ClothS, n = Math.round(covered(x) * 100), paw = x.prints.some(p => p.k === 'paw'); return {key: shoes(x) ? `${k}.shoes` : paw ? `${k}.paws` : k, vars: {n: String(n), of: String(shoes(x))}} }
    case 'mosaic': return {key: k, vars: {n: String(Math.round((s as MosaicS).right * 100))}}
    case 'press': { const x = s as PressS; return {key: k, vars: {n: String(x.good * Math.max(1, x.cuts)), of: String(PRESS.sheets * PRESS.cuts)}} }
    case 'stall': { const x = s as StallS; return {key: x.caught ? `${k}.fined` : k, vars: {n: String(x.money), of: String(x.served)}} }
    case 'swap': { const x = s as SwapS; return {key: x.took ? `${k}.wall` : k, vars: {n: String(x.won), of: String(x.gave)}} }
    case 'rally': { const x = s as RallyS; return {key: k, vars: {n: String(x.mine), of: String(x.his), long: String(x.longest)}} }
    case 'caps': { const x = s as CapsS; return {key: k, vars: {n: String(x.score[0]), of: String(x.score[1]), cm: String(Math.round(Math.min(x.best, 3) * 100))}} }
    case 'moves': { const x = s as MovesS; return x.two ? {key: `${k}.two`, vars: {n: String(x.goals), of: String(x.two.them)}} : {key: k, vars: {n: String(x.goals), of: String(x.log.length)}} }
    case 'toss': { const x = s as TossS; return {key: x.goal ? `${k}.goal` : k, vars: {n: String(x.good), of: String(x.given)}} }
    case 'paw': { const x = s as PawS; return {key: x.v === 'max' ? `${k}.max` : x.spooked ? k : `${k}.gentle`, vars: {n: String(Math.round(x.clean * 100)), of: String(x.spooked)}} }
    case 'hand': { const x = s as HandS; return {key: x.v === 'old' ? `${k}.old` : x.slips ? `${k}.lost` : k, vars: {n: String(x.tales), of: '3'}} }
    case 'cab': { const x = s as CabS, out = outside(x).length; return {key: out ? `${k}.left` : k, vars: {n: String(x.all.length - out), of: String(fare(x))}} }
    case 'mark': { const x = s as MarkS; return {key: x.goals ? `${k}.goal` : x.corners ? `${k}.friend` : k, vars: {n: String(x.wins + x.corners), of: String(x.n)}} }
    case 'up': { const x = s as UpS; return {key: x.seen.includes('roar') ? k : `${k}.missed`, vars: {n: String(x.seen.length), of: String(SIGHTS.length)}} }
    case 'ride': { const x = s as RideS; return {key: x.station === 'stopped' ? `${k}.station` : k, vars: {n: String(x.heard.length), of: '5'}} }
    case 'bus': { const x = s as BusS; return {key: x.late === 'on' ? k : `${k}.left`, vars: {n: String(x.on.length), of: String(x.packed.length)}} }
    case 'roof': return {key: k, vars: {n: String(Math.round(100 * heardOf(s as RoofS)))}}
    case 'capo': { const x = s as CapoS; return {key: k, vars: {n: String(x.landed), of: String(Math.round(100 * loudness(x)))}} }
    default: { const x = s as ChantS; return {key: 'story.act3d.stat.chant', vars: {n: String(x.inTime), of: String(x.rounds)}} }
  }
}
/** how the act changes the story, one human line (the act's own when written here, else the shell's) */
export function story3d(act: string, r: ActResult): string {
  if (r.flags['act:run:leave']) return `story.act.run.story.${String(r.flags['act:run:leave'])}`
  if (r.flags['act:run:race']) return `story.act.run.story.${String(r.flags['act:run:race'])}`
  if (r.flags['crew:run:back'] && (act === 'last-bus' || act === 'four-journeys')) return r.flags['script:F11:timetable'] === 'read' || r.flags['act:four-journeys:route'] === 'made' ? 'story.act.run.story.both' : 'story.act.run.story.walked'
  // the wall is won or lost on points: the square is only one way to a point
  if (act === 'penalty-wall' && 'act:wall:won' in r.flags) return `story.act.penalty-wall.story.${r.flags['act:wall:won'] ? 'some' : 'none'}`
  const first = Object.entries(r.flags)[0]
  if (first) {
    const v = first[1], val = typeof v === 'boolean' ? (v ? 'yes' : 'no') : typeof v === 'number' ? (v > 0 ? 'some' : 'none') : v
    const key = `story.act.${act}.story.${val}`
    if (key in ACTS3D_WORDS) return key
  }
  return storyLineOf(act, r)
}
/** an act's words in one way of it. The same way at another hour (`against-day`) says its own word, else that way's, else the act's */
export const wordOf = (key: string, v: string | null | undefined): string => {
  for (const x of v ? [v, v.replace(/-day$/, '')] : []) if (`${key}.${x}` in ACTS3D_WORDS) return `${key}.${x}`
  return key
}
/** what the world shows in each of the shell's phases: the act played for him under the intro, his act from the count */
export const shows = (p: ShellPhase): 'demo' | 'act' => (p === 'intro' ? 'demo' : 'act')
