/**
 * LIFE · the acts in the street — THE ALLEYS (owner, 23.12.2026: one sneaking game that comes back as different jobs, and
 * the storeroom raid). His finger on the ground is where he goes, and how far ahead of him it is, is how hard he steps:
 * close, he tiptoes and nobody hears; far, he runs and the sound goes out over the ground where the player can see it.
 * Lifted, he is down and still. A quick tap throws a stone and whoever hears it goes to look. Nothing is hidden from the
 * player: a watcher's light is on the ground, his doubt is in its colour, and he always walks the same round.
 *
 *   gear    three friends, each with a piece of tomorrow's display, brought across one by one from dark place to dark place
 *   pyro    gear's own way with two friends and closed boxes, never lit (`ADULT` only), and one rule more: the bag on his back
 *           clinks when he goes at twice a quiet pace, and that is heard down the whole stretch
 *   friend  one friend with no ticket, and the steward at the back of the end
 *   slip    alone, past the steward (the raid at seventeen, `raid-slip`: the card version's own flags)
 *   raid    their storeroom (`storeroom-raid`): which door, in and out of the dark, and if he is seen, the way home
 *
 * Nobody is touched in any of them. Being seen is each job's own event, and the story goes on from it (`SEEN`): in the alleys
 * he slips back to the last dark place, and the third time he goes home with empty hands; the steward walks him out; the
 * storeroom's lads run after him.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dDef, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type Block, type Cone, type L3, type SneakScene, type Stars, type Touch3} from './types'

export const ALLEY_RUN = 'alley-run' as unknown as ActId, STOREROOM = 'storeroom-raid' as unknown as ActId, RAID_SLIP = 'raid-slip' as unknown as ActId
export const ADULT = 18
export type Job = 'gear' | 'pyro' | 'friend' | 'slip' | 'raid'
export const JOBS: readonly Job[] = ['gear', 'pyro', 'friend', 'slip', 'raid']
/** what being seen is, by job: only the alleys cut back */
const SEEN: Readonly<Record<Job, 'back' | 'out' | 'chase'>> = {gear: 'back', pyro: 'back', friend: 'back', slip: 'out', raid: 'chase'}
type P = {u: number; v: number}
/** a watcher's round: he walks to each place in turn and stands `s` seconds there, looking `face`; `away`: behind a door, he sees nothing */
type Post = P & {s: number; face?: number; away?: boolean}
export type Watch = {route: readonly Post[]; i: number; stay: number; at: P; face: number; to: P | null; look: number; doubt: number; asleep?: boolean; hey: number}
export type Pal = {who: string; at: P; leg: number; state: 'wait' | 'cross' | 'in'; has: boolean; k: number}
export type SneakPhase = 'doors' | 'sneak' | 'seen' | 'chase' | 'out'
export type SneakS = Act3dState & {
  job: Job; phase: SneakPhase; pt: number; at: P; face: number; speed: number; pull: P | null; press: {t: number; p: {x: number; y: number}; far: number; aim: L3 | null; at?: number} | null
  safeAt: number; safe: readonly P[]; blocks: readonly Block[]; lamps: readonly {u: number; v: number; r: number}[]; watch: Watch[]; pals: Pal[]
  stones: number; stone: {from: P; to: P; k: number} | null; rings: {u: number; v: number; r: number; k: number; t0: number}[]; stepT: number; doubt: number; seen: number; auto: number
  /** the raid: the doors and what each shows, the right one, the ones he looked at, what he carries */
  clue: readonly ('paint' | 'cloth' | 'bowl' | 'flour' | 'none')[]; right: number; look: number | null; wrong: number; took: ('roll' | 'bag')[]; taking: number
  /** the way home with them behind him */
  lane: number; gap: number; hits: number; run: number; bars: readonly {v: number; lanes: readonly number[]; m: Block['m']}[]; slid: boolean; slide: number; lost: boolean
  /** the keys that are down (the keyboard and "play with buttons") */
  keys: string[]; call: ActCall | null; heard: number; tapped: number; /** the boxes in his bag: when they knocked last */ clink: number
}

export const SNEAK = {
  half: 2.65, r: 0.28, quiet: 1.5, max: 3.7, clinkR: 9, walkOut: 2.4, reach: 0.62, seeS: 0.72, near: 1.5, lives: 3, stone: 9, stoneS: 0.55, palV: 2.7, safeR: 1.05, takeR: 0.95, takeS: 0.7,
  cone: {len: 5.6, half: 0.42}, doorV: 5.2, doorU: [-1.9, 0, 1.9] as readonly number[], lane: 1.35, runV: 6.6, runM: 86, gap: 6, shutS: 7, limit: 130,
} as const

const wall = (m: Block['m'], u: number, v: number, hu: number, hv: number, yaw = 0): Block => ({m, u, v, hu, hv, yaw})
type Plan = {safe: P[]; blocks: Block[]; lamps: {u: number; v: number; r: number}[]; rounds: Post[][]}
/** one stretch of alley between two dark places: its watcher steps out of his door on one side, walks down it and goes back in */
const stretch = (a: number, b: number, side: 1 | -1, long: number, gone: number): Post[] => {
  const door = {u: side * 3.35, v: (a + b) / 2}
  return [{...door, s: gone, away: true}, {u: side * 1.2, v: door.v, s: 0.3}, {u: side * 0.5, v: b - 1.9, s: 1, face: 0}, {u: side * 0.5, v: a + long, s: 1.3, face: Math.PI}, {u: side * 1.2, v: door.v, s: 0.2}]
}
export function planOf(job: Job, seed: number, lv: number): Plan {
  const flip = seed % 2 ? -1 : 1, hard = lv * 0.35, m = (q: Block): Block => ({...q, u: q.u * flip, yaw: (q.yaw ?? 0) * flip}), f = (x: P) => ({...x, u: x.u * flip}), side = (k: number) => ((k % 2 ? -1 : 1) * flip) as 1 | -1
  if (job === 'raid') return {
    safe: [{u: 0, v: 0.6}], lamps: [{u: 1.6 * flip, v: 11.4, r: 1.7}],
    blocks: [wall('shelf', -1.45, 3.6, 0.95, 0.3), wall('shelf', 1.3, 5.7, 0.95, 0.3), wall('crates', -1.7, 7.4, 0.55, 0.45), wall('shelf', -0.55, 9.3, 0.95, 0.3), wall('bottles', 1.9, 8.5, 0.45, 0.4)].map(m),
    // the lad with the torch walks the shelves; the other one is asleep on a chair by the banner
    rounds: [[{...f({u: 2.3, v: 13.7}), s: 10.5 - 2 * hard, away: true}, {...f({u: 0.75, v: 11}), s: 0.3}, {...f({u: 0.6, v: 7.2}), s: 1.2, face: Math.PI}, {...f({u: 0.75, v: 11}), s: 0.2}], [{...f({u: 0.6, v: 12.6}), s: 1e6, face: Math.PI}]]}
  const cut = job === 'slip' ? [0, 11, 22, 33] : job === 'friend' ? [0, 12.5, 25] : [0, 11, 22], safe = cut.map((v, i) => f({u: i === 0 ? 0 : i % 2 ? -1.95 : 1.95, v}))
  const gone = (job === 'gear' || job === 'pyro' ? 6.2 : 5.8) - hard, rounds = cut.slice(1).map((b, i) => stretch(cut[i]!, b, side(i), job === 'slip' ? 2.6 : 3.2, gone))
  const blocks = job === 'friend'
    ? [wall('dumpster', 1.75, 5, 0.65, 0.85), wall('crates', -1.7, 8, 0.55, 0.45), wall('tyres', 1.7, 16, 0.6, 0.6), wall('dumpster', -1.75, 20, 0.65, 0.85)]
    : [wall('dumpster', -1.75, 4.4, 0.65, 0.85), wall('crates', 1.75, 7.4, 0.55, 0.45), wall('dumpster', 1.75, 14.6, 0.65, 0.85), wall('tyres', -1.7, 18, 0.6, 0.6), wall('bottles', -1.8, 25.4, 0.45, 0.4), wall('dumpster', 1.75, 28.6, 0.65, 0.85)]
  return {safe, blocks: blocks.map(m), lamps: rounds.slice(0, cut.length - 1).map((_, i) => ({...f({u: i % 2 ? -0.9 : 0.9, v: (cut[i]! + cut[i + 1]!) / 2 + 0.6}), r: 2.1})), rounds}
}

const CLUES = ['flour', 'bowl', 'none'] as const
export function sneakStart(o: {act?: ActId; seed: number; level?: number; v?: string}): SneakS {
  const job: Job = o.act === STOREROOM ? 'raid' : o.act === RAID_SLIP ? 'slip' : (['gear', 'pyro', 'friend'] as const).find(j => j === o.v) ?? 'gear', lv = o.level ?? 0, r = seeded(o.seed * 7 + 3)
  const plan = planOf(job, o.seed, lv), n = job === 'gear' ? 3 : job === 'pyro' ? 2 : job === 'friend' ? 1 : 0, right = Math.floor(r() * 3)
  // the right door shows paint on the step or a thread in its hinge; the other two show whose they are
  const other = r() < 0.5 ? CLUES : ([CLUES[1], CLUES[0], CLUES[2]] as const); let k = 0
  const clue = [0, 1, 2].map(i => (i === right ? (r() < 0.5 ? 'paint' : 'cloth') : other[k++]!)) as SneakS['clue']
  // the way home: something in the way every nine metres, always one lane clear, never the same two running
  const bars: {v: number; lanes: number[]; m: Block['m']}[] = []; let was = 1
  for (let v = 13; v < SNEAK.runM - 7; v += 9 - lv) { let free = Math.floor(r() * 3); if (free === was) free = (free + 1) % 3; was = free; const both = r() < 0.45 + 0.15 * lv, all = [0, 1, 2].filter(x => x !== free); bars.push({v, lanes: both ? all : [Math.abs(all[0]! - 1) <= Math.abs(all[1]! - 1) ? all[0]! : all[1]!], m: (['crates', 'bin', 'tyres', 'bottles'] as const)[Math.floor(r() * 4)]!}) }
  return {act: o.act ?? ALLEY_RUN, kind: 'sneak', t: 0, done: false, lv, limit: job === 'raid' ? 0 : SNEAK.limit, assist: false, fx: [], seed: o.seed,
    job, phase: job === 'raid' ? 'doors' : 'sneak', pt: 0, at: {...plan.safe[0]!}, face: 0, speed: 0, pull: null, press: null, safeAt: 0, safe: plan.safe, blocks: plan.blocks, lamps: plan.lamps,
    watch: plan.rounds.map((route, i) => ({route, i: 0, stay: route[0]!.s * (0.35 + 0.4 * r()), at: {u: route[0]!.u, v: route[0]!.v}, face: route[0]!.face ?? Math.PI, to: null, look: 0, doubt: 0, hey: -9, ...(job === 'raid' && i === 1 ? {asleep: true} : {})})),
    pals: Array.from({length: n}, (_, i) => ({who: i ? `row:${i}` : 'mate', at: waitAt(plan.safe[0]!, i), leg: 0, state: 'wait' as const, has: true, k: 0})),
    stones: 3, stone: null, rings: [], stepT: 0, doubt: 0, seen: 0, auto: 0, clue, right, look: null, wrong: 0, took: [], taking: 0, lane: 1, gap: SNEAK.gap, hits: 0, run: 0, bars, slid: false, slide: 0, lost: false, keys: [], call: null, heard: -9, tapped: -9, clink: -9}
}
/** where the ones who wait stand: tight in the dark, behind the one who leads */
const waitAt = (p: P, i: number): P => ({u: clamp(p.u + (i - 1) * 0.62, -2.3, 2.3), v: p.v - 0.95 - 0.35 * (i % 2)})
const dist = (a: P, b: P) => Math.hypot(a.u - b.u, a.v - b.v)
/** the room is shorter than the alley */
const ends = (s: SneakS): [number, number] => (s.job === 'raid' ? [0.2, 13.8] : [-1.6, s.safe[s.safe.length - 1]!.v + 0.6])
/** the furniture between two places (a bin is low: it hides nobody) */
export const blocked = (blocks: readonly Block[], a: P, b: P): boolean => blocks.some(q => {
  if (q.m === 'bin') return false
  let t0 = 0, t1 = 1
  for (const [p, d, lo, hi] of [[a.u, b.u - a.u, q.u - q.hu, q.u + q.hu], [a.v, b.v - a.v, q.v - q.hv, q.v + q.hv]] as const) {
    if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue }
    const x = (lo - p) / d, y = (hi - p) / d; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); if (t0 > t1) return false
  }
  return true
})
const inSafe = (s: SneakS, p: P): boolean => s.safe.some(q => dist(q, p) < SNEAK.safeR)
const lit = (s: SneakS, p: P): boolean => s.lamps.some(l => dist(l, p) < l.r)
/** does he see that place now: in his light, nothing between them, and not one of the dark places (unless he is on top of it) */
export function sees(s: SneakS, w: Watch, p: P, low: boolean): number {
  if (w.asleep || (w.route[w.i]!.away && !w.to && dist(w.at, w.route[w.i]!) < 0.6)) return 0
  const d = dist(w.at, p), a = Math.atan2(-(p.u - w.at.u), p.v - w.at.v), off = Math.abs(Math.atan2(Math.sin(a - w.face), Math.cos(a - w.face)))
  const len = SNEAK.cone.len * (lit(s, p) ? 1.18 : low ? 0.72 : 1)
  if (d > len || off > SNEAK.cone.half || (inSafe(s, p) && d > SNEAK.near) || blocked(s.blocks, w.at, p)) return 0
  return 1 + (1 - d / len) * 1.6
}
const go = (s: SneakS, p: SneakPhase) => { s.phase = p; s.pt = 0; s.pull = null; s.press = null; s.taking = 0 }
const angleTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
/** a sound on the ground: everybody inside the ring turns and goes to look */
function noise(s: SneakS, p: P, r: number, k: number): void {
  s.rings.push({...p, r, k, t0: s.t}); if (s.rings.length > 8) s.rings.shift()
  for (const w of s.watch) { if (w.route[w.i]!.away && !w.to && dist(w.at, w.route[w.i]!) < 0.6) continue
    if (dist(w.at, p) > r) continue
    if (w.asleep) { w.doubt = clamp(w.doubt + 0.16 * k * (1.2 - dist(w.at, p) / r)); if (w.doubt >= 1) { w.asleep = false; w.to = {...p}; w.look = 3; w.hey = s.t } continue }
    w.to = {u: clamp(p.u, -2, 2), v: p.v}; w.look = 2.6; if (s.t - w.hey > 2) w.hey = s.t }
}
/** him against the walls and what stands there */
function slide(s: SneakS, p: P): P {
  const [a, b] = ends(s); let u = clamp(p.u, -SNEAK.half + SNEAK.r, SNEAK.half - SNEAK.r), v = clamp(p.v, a, b)
  for (const q of s.blocks) { const dx = u - q.u, dz = v - q.v, ox = q.hu + SNEAK.r - Math.abs(dx), oz = q.hv + SNEAK.r - Math.abs(dz); if (ox <= 0 || oz <= 0) continue; if (ox < oz) u += Math.sign(dx || 1) * ox; else v += Math.sign(dz || 1) * oz }
  return {u: clamp(u, -SNEAK.half + SNEAK.r, SNEAK.half - SNEAK.r), v}
}
export const LOOT: Readonly<Record<'roll' | 'bag', P>> = {roll: {u: -1.8, v: 12.6}, bag: {u: 1.9, v: 7.0}}
const lootAt = (s: SneakS, k: 'roll' | 'bag'): P => { const flip = s.seed % 2 ? -1 : 1; return {u: LOOT[k].u * flip, v: LOOT[k].v} }
/** the way he is asked to go next: the thing to take, the dark place ahead, the door out */
export function goalOf(s: SneakS): P { if (s.job !== 'raid') return s.safe[s.pals.some(p => p.leg < s.safeAt) ? s.safeAt : Math.min(s.safeAt + 1, s.safe.length - 1)]!; const k = (['bag', 'roll'] as const).find(x => !s.took.includes(x)); return k ? lootAt(s, k) : s.safe[0]! }
const waiting = (s: SneakS): Pal | undefined => s.pals.find(p => p.leg < s.safeAt && p.state === 'wait')
/** he is where he can call them: in the dark place, with somebody still behind */
export const canCall = (s: SneakS): boolean => s.phase === 'sneak' && s.safeAt > 0 && dist(s.at, s.safe[s.safeAt]!) < SNEAK.safeR + 0.3 && !!waiting(s) && (s.tapped < 0 || s.t - s.tapped > 0.7)
export function callPal(s: SneakS): ActCue[] { const p = canCall(s) ? waiting(s) : undefined; if (!p) return []; p.state = 'cross'; p.k = 0; s.tapped = s.t; return ['clap'] }
export function throwStone(s: SneakS, to?: P): ActCue[] {
  if (s.phase !== 'sneak' || s.stones <= 0 || s.stone) return []
  const g = to ?? {u: -Math.sign(goalOf(s).u || 1) * 1.6, v: s.at.v + SNEAK.stone * 0.95}, d = dist(s.at, g), k = Math.min(1, SNEAK.stone / (d || 1))
  s.stones--; s.stone = {from: {...s.at}, to: {u: clamp(s.at.u + (g.u - s.at.u) * k, -2.3, 2.3), v: s.at.v + (g.v - s.at.v) * k}, k: 0}; return ['tick']
}

function stepWatch(s: SneakS, w: Watch, dt: number): void {
  if (w.asleep) { w.doubt = Math.max(0, w.doubt - 0.05 * dt); return }
  const post = w.route[w.i]!, to = w.to ?? post, d = dist(w.at, to), v = w.to ? 2 : 1.75 + 0.15 * s.lv
  const near = w.to ? 1.1 : 0.05
  if (d > near) { const a = Math.atan2(-(to.u - w.at.u), to.v - w.at.v), k = Math.min(1, (v * dt) / d); w.face = angleTo(w.face, a, Math.min(1, dt * 6)); const turn = Math.abs(Math.atan2(Math.sin(a - w.face), Math.cos(a - w.face))); if (turn < 0.9) w.at = {u: lerp(w.at.u, to.u, k), v: lerp(w.at.v, to.v, k)}; return }
  if (w.to) { const a = Math.atan2(-(w.to.u - w.at.u), w.to.v - w.at.v); w.face = angleTo(w.face, a + 0.5 * Math.sin(s.t * 2.4), Math.min(1, dt * 4)); if ((w.look -= dt) <= 0) w.to = null; return }
  if (post.face !== undefined) w.face = angleTo(w.face, post.face + 0.28 * Math.sin(s.t * 1.3), Math.min(1, dt * 4))
  if ((w.stay -= dt) <= 0) { w.i = (w.i + 1) % w.route.length; w.stay = w.route[w.i]!.s }
}
function finish(s: SneakS): ActCue[] { go(s, 'out'); const n = brought(s), good = !s.lost && (s.pals.length ? n > 0 : true); s.call = SEEN[s.job] === 'out' && s.seen ? null : {key: good ? 'story.act3d.call.home' : 'story.act3d.call.empty', at: s.t, good}; return good ? ['clap', 'objective'] : ['bounce', 'objective'] }
/** how much of it came through */
export const brought = (s: SneakS): number => (s.job === 'raid' ? s.took.length : s.pals.filter(p => p.state === 'in' && p.leg === s.safe.length - 1 && p.has).length)

export function sneakStep(s: SneakS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt
  s.rings = s.rings.filter(r => s.t - r.t0 < 0.9)
  if (s.phase === 'out') { if (s.run > 0 && !s.lost) { s.speed = Math.max(0, s.speed - 6 * dt); s.run += s.speed * dt } if (s.pt > 1.6) s.done = true; return ev }
  if (s.phase === 'doors') return ev
  if (s.phase === 'chase') return chaseStep(s, dt)
  if (s.phase === 'seen') {
    // the steward: his torch stays on him, a word, and they walk out of it together
    if (SEEN[s.job] === 'out') { if (s.pt < SNEAK.walkOut) return ev; s.lost = true; return finish(s) }
    if (s.pt < 1.05) return ev
    // the picture cuts back to the last dark place: he slipped away, and it cost him
    if (s.seen >= SNEAK.lives) { s.lost = true; return finish(s) }
    s.at = {...s.safe[s.safeAt]!}; s.doubt = 0; for (const w of s.watch) { w.to = null; w.i = 0; w.stay = w.route[0]!.s; w.at = {u: w.route[0]!.u, v: w.route[0]!.v}; w.doubt = 0 }
    for (const p of s.pals) if (p.state === 'cross') { p.state = 'wait'; p.at = waitAt(s.safe[p.leg]!, s.pals.indexOf(p)) }
    go(s, 'sneak'); return ev
  }
  if (s.limit > 0 && s.t >= s.limit) { s.lost = brought(s) === 0; return finish(s) }
  /* his own step (a finger that rests on the glass without moving leads him too) */
  if (s.press && !s.pull && s.press.aim && s.press.at !== undefined && s.t - s.press.at > 0.2) s.pull = {u: s.press.aim.u - s.at.u, v: s.press.aim.v - s.at.v}
  s.auto = Math.max(0, s.auto - dt)
  const key = s.keys.length ? {u: (s.keys.includes('right') ? 1 : 0) - (s.keys.includes('left') ? 1 : 0), v: (s.keys.includes('up') ? 1 : 0) - (s.keys.includes('down') ? 1 : 0)} : null, K = key ? Math.hypot(key.u, key.v) || 1 : 1
  const g = goalOf(s), walkTo = s.auto > 0 || s.keys.includes('walk') ? steer(s, g) : null
  const want = walkTo ? {u: walkTo.u * (s.auto > 0 ? 3.4 : 2.3), v: walkTo.v * (s.auto > 0 ? 3.4 : 2.3)} : key && (key.u || key.v) ? {u: (key.u / K) * 2.4, v: (key.v / K) * 2.4} : s.pull
  const far = want ? Math.hypot(want.u, want.v) : 0, heavy = s.took.length * 0.25, target = far < 0.35 ? 0 : Math.min(SNEAK.max - heavy, far * SNEAK.reach)
  s.speed += (target - s.speed) * Math.min(1, dt * (target > s.speed ? 5 : 12))
  if (want && far >= 0.35) { const n = {u: want.u / far, v: want.v / far}; s.at = slide(s, {u: s.at.u + n.u * s.speed * dt, v: s.at.v + n.v * s.speed * dt}); s.face = angleTo(s.face, Math.atan2(-n.u, n.v), Math.min(1, dt * 9)) } else if (s.speed < 0.05) s.speed = 0
  // a step that is heard: how far, by how hard he goes
  s.stepT += dt * s.speed
  if (s.speed > 0.4 && s.stepT > 0.95) { s.stepT = 0; const loud = s.auto > 0 ? 0 : Math.max(0, s.speed + heavy - SNEAK.quiet); if (s.job === 'pyro' && s.auto <= 0 && s.speed >= 2 * SNEAK.quiet) { s.clink = s.t; noise(s, s.at, SNEAK.clinkR, 1.2); ev.push('click', 'step') } else if (loud > 0.12) { noise(s, s.at, 1.1 + loud * 2.1, 0.7 + loud * 0.5); ev.push('step') } }
  if (s.stone) { s.stone.k += dt / SNEAK.stoneS; if (s.stone.k >= 1) { const p = s.stone.to; s.stone = null; noise(s, p, 8.5, 1); burst(s, 'dust', {u: p.u, y: 0.1, v: p.v}, 10); ev.push('bounce') } }
  for (const w of s.watch) stepWatch(s, w, dt)
  /* who sees him */
  let eye = 0; const low = s.speed < 0.25
  if (s.auto <= 0) for (const w of s.watch) { const k = sees(s, w, s.at, low); if (!w.asleep) w.doubt = clamp(w.doubt + (k ? k * dt / SNEAK.seeS : -dt * 0.7)); if (k > eye) eye = k; if (k && w.doubt > 0.3 && s.t - w.hey > 3) { w.hey = s.t; ev.push('gauge-down') } }
  s.doubt = clamp(s.doubt + (eye ? (eye * dt) / SNEAK.seeS : -dt * 0.9))
  if (s.doubt >= 1) { s.seen++; s.call = {key: 'story.act3d.call.seen', at: s.t, good: false}; ev.push('bounce')
    if (SEEN[s.job] === 'chase') { go(s, 'chase'); s.face = 0; return ev } go(s, 'seen'); return ev }
  /* the friends, one at a time, from dark to dark */
  for (const p of s.pals) if (p.state === 'cross') {
    const to = waitAt(s.safe[p.leg + 1]!, s.pals.indexOf(p)), v0 = s.safe[p.leg]!.v, mid = clamp((p.at.v - v0) / (to.v - v0 || 1)), aim = mid < 0.86 ? {u: 0, v: p.at.v + 2} : to, d = dist(p.at, aim)
    const k = Math.min(1, (SNEAK.palV * dt) / (d || 1)); p.at = {u: lerp(p.at.u, aim.u, aim === to ? k : Math.min(1, dt * 2.2)), v: aim === to ? lerp(p.at.v, aim.v, k) : p.at.v + SNEAK.palV * dt * 0.98}
    if (s.auto <= 0 && !s.assist) { const eyes = Math.max(0, ...s.watch.map(w => sees(s, w, p.at, false))); p.k = clamp(p.k + (eyes ? (eyes * dt) / 0.6 : -dt)); if (p.k >= 1 && p.has) { p.has = false; p.k = 0; s.call = {key: 'story.act3d.call.dropped', at: s.t, good: false}; burst(s, 'dust', {u: p.at.u, y: 0.4, v: p.at.v}, 14); for (const w of s.watch) if (dist(w.at, p.at) < 9) { w.to = {...p.at}; w.look = 1.6; w.hey = s.t } ev.push('bounce') } }
    if (dist(p.at, to) < 0.12) { p.leg++; p.at = to; p.k = 0; p.state = p.leg === s.safe.length - 1 ? 'in' : 'wait'; ev.push('keep') }
  }
  /* what he came for */
  if (s.job === 'raid') {
    const k = (['roll', 'bag'] as const).find(x => !s.took.includes(x) && dist(s.at, lootAt(s, x)) < SNEAK.takeR)
    if (k && s.speed < 0.6) { s.taking += dt; if (s.taking >= SNEAK.takeS) { s.took.push(k); s.taking = 0; ev.push('keep'); if (s.took.length === 2) s.call = {key: 'story.act3d.call.got', at: s.t, good: true} } } else s.taking = 0
    if (s.took.length === 2 && dist(s.at, s.safe[0]!) < 0.9) return [...ev, ...finish(s)]
    return ev
  }
  const next = s.safe[s.safeAt + 1]
  if (next && dist(s.at, next) < SNEAK.safeR * 0.8 && s.pals.every(p => p.leg >= s.safeAt && p.state !== 'cross')) { s.safeAt++; ev.push('keep') }
  const last = s.safe.length - 1
  if (s.safeAt === last && s.pals.every(p => p.leg === last)) return [...ev, ...finish(s)]
  return ev
}
/** the way round what stands there, on a floor of 25 cm squares (breadth first: the shortest one there is), as a direction */
export function steer(s: SneakS, g: P): P {
  if (dist(s.at, g) < 0.22) return {u: 0, v: 0}
  const C = 0.25, [v0, v1] = ends(s), W = Math.round((2 * SNEAK.half) / C) + 1, H = Math.ceil((v1 - v0) / C) + 1, pad = SNEAK.r + 0.05
  const open = (i: number) => { const u = -SNEAK.half + (i % W) * C, v = v0 + Math.floor(i / W) * C; return Math.abs(u) <= SNEAK.half - SNEAK.r && !s.blocks.some(q => Math.abs(u - q.u) < q.hu + pad && Math.abs(v - q.v) < q.hv + pad) }
  const cell = (p: P) => { const c = (d: number, e: number) => clamp(Math.round((p.v - v0) / C) + e, 0, H - 1) * W + clamp(Math.round((p.u + SNEAK.half) / C) + d, 0, W - 1); for (let r = 0; r < 5; r++) for (let d = -r; d <= r; d++) for (let e = -r; e <= r; e++) if (Math.max(Math.abs(d), Math.abs(e)) === r && open(c(d, e))) return c(d, e); return c(0, 0) }
  // from the goal outward, so the first step is read at his own feet
  const from = cell(s.at), to = cell(g), next = new Int32Array(W * H).fill(-1), q = [to]; next[to] = to
  for (let h = 0; h < q.length && next[from]! < 0; h++) { const i = q[h]!, x = i % W; for (const [d, ok] of [[1, x < W - 1], [-1, x > 0], [W, true], [-W, true]] as const) { const n = i + d; if (ok && n >= 0 && n < next.length && next[n]! < 0 && open(n)) { next[n] = i; q.push(n) } } }
  if (next[from]! < 0) return {u: 0, v: 0}
  let i = from; for (let k = 0; k < 2; k++) i = next[i]!
  const at = i === to ? g : {u: -SNEAK.half + (i % W) * C, v: v0 + Math.floor(i / W) * C}, d = dist(s.at, at) || 1
  return {u: (at.u - s.at.u) / d, v: (at.v - s.at.v) / d}
}

/* ─── the three doors ─── */
export function lookAt(s: SneakS, i: number): ActCue[] { if (s.phase !== 'doors') return []; s.look = i; s.pt = 0; return ['tick'] }
export function openDoor(s: SneakS): ActCue[] {
  if (s.phase !== 'doors' || s.look === null) return []
  if (s.look === s.right) { go(s, 'sneak'); s.call = {key: 'story.act3d.call.door', at: s.t, good: true}; return ['door'] }
  s.wrong++; s.call = {key: 'story.act3d.call.wrongdoor', at: s.t, good: false}; s.look = null; return ['bounce']
}

/* ─── the way home ─── */
export const laneU = (l: number): number => (l - 1) * SNEAK.lane
export function sideStep(s: SneakS, d: -1 | 1): ActCue[] { if (s.phase !== 'chase') return []; const to = clamp(s.lane + d, 0, 2); if (to === s.lane) return []; s.lane = to; return ['tick'] }
export function duck(s: SneakS): ActCue[] { if (s.phase !== 'chase' || s.slide > 0) return []; s.slide = 0.9; if (s.run > SNEAK.runM - 9) s.slid = true; return ['door'] }
function chaseStep(s: SneakS, dt: number): ActCue[] {
  const ev: ActCue[] = [], was = s.run, slow = s.pt < 0.8 ? s.pt / 0.8 : 1
  s.speed = SNEAK.runV * slow * (s.t - s.heard < 0.7 ? 0.55 : 1); s.run += s.speed * dt; s.slide = Math.max(0, s.slide - dt)
  s.at = {u: s.at.u + (laneU(s.lane) - s.at.u) * Math.min(1, dt * 11), v: 0}; s.face = 0
  s.gap = Math.min(SNEAK.gap + 1.5, s.gap + 0.12 * dt)
  for (const b of s.bars) if (was < b.v && s.run >= b.v && b.lanes.some(l => Math.abs(laneU(l) - s.at.u) < 0.62)) {
    if (s.assist) continue
    s.hits++; s.heard = s.t; s.gap -= 2.3; burst(s, 'dust', {u: s.at.u, y: 0.5, v: 0.3}, 14); ev.push('bounce') }
  if (s.gap <= 0) { s.lost = true; s.took = []; return [...ev, ...finish(s)] }
  if (s.run >= SNEAK.runM) { if (!s.slid && !s.assist) { s.gap -= 3.2; s.hits++; if (s.gap <= 0) { s.lost = true; s.took = [] } } return [...ev, 'door', ...finish(s)] }
  return ev
}

/* ─── the hand ─── */
export function sneakInput(s: SneakS, i: Touch3): ActCue[] {
  if (s.done) return []
  if (s.phase === 'doors') {
    if (i.k !== 'up' || !i.aim) return []
    const at = SNEAK.doorU.findIndex(u => Math.abs(u - i.aim!.u) < 0.85); if (at < 0 || i.aim.y > 3.1) return []
    return s.look === at && s.pt > 0.35 ? openDoor(s) : lookAt(s, at)
  }
  if (s.phase === 'chase') {
    if (i.k === 'down') { s.press = {t: i.t, p: i.p, far: 0, aim: null}; return [] }
    if (!s.press) return []
    const dx = i.p.x - s.press.p.x, dy = i.p.y - s.press.p.y
    if (Math.abs(dx) > 0.09 && Math.abs(dx) > Math.abs(dy)) { s.press = {...s.press, p: i.p}; return sideStep(s, dx > 0 ? 1 : -1) }
    if (dy > 0.07) { s.press = null; return duck(s) }
    if (i.k === 'up') s.press = null
    return []
  }
  if (s.phase !== 'sneak') return []
  const rel = i.aim ? {u: i.aim.u - s.at.u, v: i.aim.v - s.at.v} : null
  if (i.k === 'down') { s.press = {t: i.t, p: i.p, far: 0, aim: i.aim, at: s.t}; return [] }
  if (!s.press) return []
  s.press.far = Math.max(s.press.far, Math.hypot(i.p.x - s.press.p.x, i.p.y - s.press.p.y))
  if (i.k === 'move') { if (rel && (s.press.far > 0.018 || i.t - s.press.t > 170)) s.pull = rel; return [] }
  const quick = i.t - s.press.t < 260 && s.press.far < 0.03, aim = s.press.aim; s.press = null; s.pull = null
  if (!quick || !aim) return []
  // a tap at the ones behind him brings the next one over; a tap on the ground ahead throws
  if (canCall(s) && aim.v < s.at.v - 1.4) return callPal(s)
  return dist(aim, s.at) > 1.2 ? throwStone(s, aim) : []
}
export function sneakKey(s: SneakS, id: string, on: boolean): ActCue[] {
  if (id === 'go') return on ? (s.phase === 'doors' ? openDoor(s) : callPal(s)) : []
  if (id === 'throw') return on ? throwStone(s) : []
  if (s.phase === 'doors') return on && (id === 'left' || id === 'right') ? lookAt(s, ((s.look ?? (id === 'left' ? 0 : 2)) + (id === 'left' ? 2 : 1)) % 3) : []
  if (s.phase === 'chase') return !on ? [] : id === 'left' ? sideStep(s, -1) : id === 'right' ? sideStep(s, 1) : id === 'down' ? duck(s) : []
  s.keys = on ? [...s.keys.filter(k => k !== id), id] : s.keys.filter(k => k !== id); return []
}
/** the tap way: his mate leads, and the watchers look the other way while he does */
export function sneakTap(s: SneakS): ActCue[] {
  s.assist = true
  if (s.phase === 'doors') return s.look === s.right ? openDoor(s) : lookAt(s, s.right)
  if (s.phase === 'chase') { const b = s.bars.find(x => x.v > s.run && x.v < s.run + 9), free = b ? [0, 1, 2].filter(l => !b.lanes.includes(l)).sort((x, y) => Math.abs(x - s.lane) - Math.abs(y - s.lane))[0]! : s.lane; if (s.run > SNEAK.runM - 9) return duck(s); return free !== s.lane ? sideStep(s, free > s.lane ? 1 : -1) : ['tick'] }
  if (s.phase !== 'sneak') return []
  s.auto = 1.6
  return canCall(s) ? callPal(s) : ['tick']
}
export function sneakStars(s: SneakS): Stars {
  if (s.phase !== 'out') return 0
  if (s.job === 'raid') return capped(s, (s.lost || s.took.length === 0 ? 0 : s.took.length === 2 && s.seen === 0 && s.wrong === 0 ? 3 : s.took.length === 2 ? 2 : 1) as Stars)
  if (s.lost) return 0
  if (s.job === 'slip') return capped(s, 3)
  const n = brought(s); return capped(s, (n === 0 ? 0 : n === s.pals.length ? (s.seen === 0 ? 3 : 2) : s.pals.length - n === 1 ? 2 : 1) as Stars)
}

/* ─── the picture ─── */
const ease = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const g3 = (p: P, y = 0): L3 => ({u: p.u, y, v: p.v})
const side = (p: P, face: number, r: number, f: number, y: number): L3 => ({u: p.u + Math.cos(face) * r - Math.sin(face) * f, y, v: p.v + Math.sin(face) * r + Math.cos(face) * f})
export function sneakHero(s: SneakS): ArenaActor {
  if (s.phase === 'doors') { const u = s.look === null ? 0 : SNEAK.doorU[s.look]!; return {at: {u: s.look === null ? -0.95 : u * 0.8 - 0.62, y: 0, v: s.look === null ? 1.6 : 3.35}, face: s.look === null ? 0 : -0.3, pose: {speed: 0, crouch: s.look === null ? 0 : 0.35, lookDown: s.look === null ? 0 : 0.3, mood: 'neutral'}} }
  if (s.phase === 'chase' || (s.phase === 'out' && s.run > 0)) { const duckK = s.slide > 0 ? 1 : 0, done = s.phase === 'out'; return {at: {u: s.at.u, y: 0, v: 0}, face: 0, pose: {speed: done ? 0 : s.speed, effort: 0.8, panting: done, lean: duckK * 0.5, crouch: duckK, mood: done ? (s.lost ? 'worried' : 'laugh') : 'worried', celebrate: done && !s.lost && s.pt > 0.3, ...heroHolds(s)}} }
  if (s.job === 'slip' && (s.phase === 'seen' || (s.phase === 'out' && s.lost && s.seen > 0))) return {at: g3(s.at), face: s.face, pose: {speed: 0, crouch: 0.4 * (1 - ease(s.phase === 'seen' ? s.pt / 0.6 : 1)), lookDown: 0.45, mood: s.phase === 'seen' && s.pt < 0.7 ? 'surprised' : 'worried'}}
  const soft = clamp(1 - (s.speed - 0.6) / 1.6), out = s.phase === 'out', still = s.speed < 0.2
  return {at: g3(s.at), face: faceOf(s), pose: {speed: s.speed, crouch: out ? 0 : still ? 1 : 0.55 * soft, lean: still || out ? 0 : 0.16 * soft, lookDown: s.taking > 0 ? 0.5 : 0, mood: s.phase === 'seen' ? 'surprised' : out ? (s.lost ? 'worried' : 'smile') : s.doubt > 0.2 ? 'worried' : 'neutral', gesture: s.t - s.tapped < 0.8 && s.tapped > 0 ? 'wave' : null, celebrate: out && !s.lost && s.pt > 0.4,
    ...(s.taking > 0 ? {grip: 1, reachR: side(s.at, s.face, 0.12, 0.5, 0.7), reachL: side(s.at, s.face, -0.12, 0.5, 0.7)} : heroHolds(s))}}
}
export function sneakCast(s: SneakS): (ArenaActor & {who: string})[] {
  const out: (ArenaActor & {who: string})[] = []
  if (s.phase === 'doors') { out.push({who: 'mate', at: {u: s.look === null ? 0.95 : SNEAK.doorU[s.look]! * 0.8 + 0.95, y: 0, v: s.look === null ? 1.2 : 2.9}, face: 0.25, pose: {speed: 0, mood: 'smile', gesture: s.look === null ? 'point' : null}}); return out }
  if (s.phase === 'chase' || (s.phase === 'out' && s.run > 0)) {
    // the lads of that storeroom, never close enough to touch him; past the shutter they are on its other side
    if (s.phase === 'chase' || s.lost) [0, 1].forEach(i => out.push({who: `guard:${i}`, at: {u: laneU(1) + (i ? 0.75 : -0.6), y: 0, v: -Math.max(1.5, s.gap) - i * 0.8}, face: 0, pose: {speed: s.phase === 'out' ? 0 : SNEAK.runV, effort: 0.8, mood: 'surprised', ...(s.phase === 'out' ? {gesture: 'point' as const} : {})}}))
    return out
  }
  s.watch.forEach((w, i) => { const post = w.route[w.i]!, hid = !!post.away && !w.to && dist(w.at, post) < 0.5; if (hid) return
    const seat = !!w.asleep, walk = !seat && dist(w.at, w.to ?? post) > (w.to ? 1.12 : 0.06), hold = side(w.at, w.face, 0.22, 0.42, 1.16)
    out.push({who: (s.job === 'slip' || s.job === 'friend') && i === 0 ? 'steward' : `guard:${i}`, at: g3(w.at), face: w.face, pose: seat ? {speed: 0, sit: true, lookDown: 0.8, mood: 'neutral'} : {speed: walk ? (w.to ? 2 : 1.75) : 0, grip: 1, reachR: hold, mood: w.doubt > 0.4 ? 'surprised' : 'neutral', ...(s.phase === 'seen' ? {gesture: 'point' as const, reachR: null} : {})}}) })
  s.pals.forEach((p, i) => { const run = p.state === 'cross', end = s.phase === 'out', at = stands(s, i); out.push({who: p.who, at: g3(at), face: 0, pose: {speed: run ? SNEAK.palV : 0, crouch: run ? 0.35 : end ? 0 : 0.8, mood: end ? 'laugh' : p.k > 0.2 ? 'worried' : 'neutral', celebrate: end && !s.lost && s.pt > 0.5 && !p.has, ...(p.has && s.job !== 'friend' ? underIt(at, 0, kindOf(s, i), heldY(s, p)) : {}), ...(i === 0 && end ? {joy: 1} : {})}}) })
  return out
}
/** what the i-th friend carries, all the way (whoever drops his changes nobody else's), how high it is held, and two hands under it */
const kindOf = (s: SneakS, i: number): 'roll' | 'bag' | 'box' => (s.job === 'pyro' ? 'box' : (['roll', 'box', 'bag'] as const)[i % 3]!)
const heldY = (s: SneakS, p: SneakS['pals'][number]): number => (p.state === 'cross' || s.phase === 'out' ? 1.16 : 0.72)
/** the last picture: whoever came through stands beside him with what he carried, nobody inside anybody (they ended on one spot, 25.12.2026) */
const FAN: readonly P[] = /* one behind the gap, one beside it: from the last lens nobody's head stands before another's (26.12.2026) */ [{u: 0.02, v: -1.15}, {u: 0.86, v: 0}, {u: 1.5, v: -0.2}]
const stands = (s: SneakS, i: number): P => { const p = s.pals[i]!, q = s.pals.length === 1 ? {u: 0.74, v: 0.05} : FAN[i % 3]!
  if (s.phase !== 'out' || s.lost || p.state !== 'in' || dist(p.at, s.at) > 4) return p.at
  const k = ease(s.pt / 0.6), side = s.at.u > 0 ? -1 : 1; return {u: p.at.u + (s.at.u + q.u * side - p.at.u) * k, v: p.at.v + (s.at.v + q.v - p.at.v) * k} }
/** which way he faces, and so everything he carries: down the alley at the end of it, down the road when he runs */
const running = (s: SneakS): boolean => s.phase === 'chase' || (s.phase === 'out' && s.run > 0)
const faceOf = (s: SneakS): number => (running(s) ? 0 : s.phase === 'out' ? s.face - Math.atan2(Math.sin(s.face), Math.cos(s.face)) * ease(s.pt / 0.6) : s.face)
/** his own load, the way a man takes two things out of a room: the bag by its handles in his left hand, the roll under his right
 *  arm with the hand beneath it. (They hung in the air before his chest with both his arms up, 25.12.2026.) */
const down = (s: SneakS): number => (running(s) ? (s.slide > 0 ? 1 : 0) : s.phase === 'out' ? 0 : s.speed < 0.2 ? 1 : 0.55 * clamp(1 - (s.speed - 0.6) / 1.6))
const feet = (s: SneakS): P => (running(s) ? {u: s.at.u, v: 0} : s.at)
const bagHand = (s: SneakS): L3 => side(feet(s), faceOf(s), -0.34, 0.06, 0.8 - 0.24 * down(s) + (s.t - s.clink < 0.25 ? 0.04 : 0))
const armRoll = (s: SneakS): L3 => side(feet(s), faceOf(s), 0.3, 0.14, 1.14 - 0.36 * down(s))
const heroHolds = (s: SneakS): Partial<ArenaActor['pose']> => { const bag = s.job === 'pyro' || (s.job === 'raid' && s.took.includes('bag')), roll = s.job === 'raid' && s.took.includes('roll'); if (!bag && !roll) return {}
  const r = armRoll(s), f = faceOf(s); return {...(bag ? {reachL: bagHand(s), grip: 1} : {}), ...(roll ? {flat: 'under-r' as const, reachR: {u: r.u - Math.sin(f) * 0.1, y: r.y - BELOW.roll, v: r.v + Math.cos(f) * 0.1}, celebrate: false} : {})} }
const hungAt = (s: SneakS): L3 => { const h = bagHand(s); return {...h, y: h.y - 0.33} }
const BELOW = {roll: 0.135, box: 0.14, bag: 0.15} as const
const underIt = (at: P, face: number, k: keyof typeof BELOW, y: number) => ({flat: 'under' as const, grip: 0, reachR: side(at, face, k === 'roll' ? 0.21 : 0.15, 0.36, y - BELOW[k]), reachL: side(at, face, k === 'roll' ? -0.21 : -0.15, 0.36, y - BELOW[k])})
export function lootOf(s: SneakS): SneakScene['loot'] {
  if (s.phase === 'doors') return []
  if (s.job === 'raid') {
    return (['roll', 'bag'] as const).filter(k => s.took.includes(k) || !running(s)).map(k => s.took.includes(k) ? {k, at: k === 'roll' ? armRoll(s) : hungAt(s), yaw: faceOf(s) + Math.PI / 2} : {k, at: g3(lootAt(s, k), k === 'roll' ? 0.14 : 0.2), yaw: 0.5})
  }
  // (the pyro one carries too: the bag that knocks)
  const own = s.job === 'pyro' ? [{k: 'bag' as const, at: hungAt(s), yaw: faceOf(s) + Math.PI / 2}] : []
  return s.job === 'friend' ? [] : [...own, ...s.pals.flatMap((p, i) => (p.has ? [{k: kindOf(s, i), at: side(stands(s, i), 0, 0, 0.36, heldY(s, p)), yaw: 0}] : []))]
}
export function sneakScene(s: SneakS): SneakScene {
  const chase = s.phase === 'chase' || (s.phase === 'out' && s.run > 0), set = s.phase === 'doors' ? 'doors' : chase ? 'chase' : s.job === 'raid' ? 'store' : 'alley'
  const cones: Cone[] = set === 'alley' || set === 'store' ? s.watch.filter(w => !w.asleep && !(w.route[w.i]!.away && !w.to && dist(w.at, w.route[w.i]!) < 0.5)).map(w => ({at: g3(w.at), face: w.face, len: SNEAK.cone.len, half: SNEAK.cone.half, hot: w.doubt})) : []
  const blocks = chase ? s.bars.flatMap(b => b.lanes.map(l => ({m: b.m, u: laneU(l), v: b.v - s.run, hu: 0.5, hv: 0.45}))).filter(b => b.v > -6 && b.v < 60) : set === 'doors' ? [] : s.blocks
  return {k: 'sneak', set, along: chase ? s.run : 0, blocks, lamps: set === 'alley' || set === 'store' ? s.lamps : [], ways: set === 'alley' ? s.watch.flatMap(w => w.route.map((q, i) => ({q, i})).filter(x => x.q.away).map(({q, i}) => ({side: (q.u < 0 ? -1 : 1) as 1 | -1, v: q.v, on: w.i !== i || w.stay < 1.2}))) : [], safe: set === 'alley' ? s.safe.map((p, i) => ({...p, on: s.safe[i] === goalOf(s)})) : set === 'store' ? [{...(s.took.length === 2 ? s.safe[0]! : goalOf(s)), on: true}] : [], cones,
    rings: s.rings.map(r => ({u: r.u, v: r.v, r: r.r * ease((s.t - r.t0) / 0.6), k: 1 - (s.t - r.t0) / 0.9})), loot: lootOf(s), stone: s.stone ? {u: lerp(s.stone.from.u, s.stone.to.u, s.stone.k), y: 1.2 * (1 - s.stone.k) + 2.2 * Math.sin(Math.PI * s.stone.k), v: lerp(s.stone.from.v, s.stone.to.v, s.stone.k)} : null,
    shutter: chase ? {v: SNEAK.runM - s.run, down: s.phase === 'out' ? (s.lost ? 0.6 : 1) : clamp(1 - (SNEAK.runM - s.run - 2) / 26) * 0.62} : null, look: set === 'doors' ? s.look : null, clue: s.clue, theirs: s.job === 'raid'}
}
export function sneakCam(s: SneakS, aspect: number): ArenaCam {
  const tall = aspect < 1
  if (s.phase === 'doors') { const u = s.look === null ? 0 : SNEAK.doorU[s.look]! * 0.62; return {at: {u: u * 1.05, y: s.look === null ? 2.1 : 1.75, v: tall ? (s.look === null ? -5.6 : -2.5) : -3.2}, look: {u, y: s.look === null ? 1.5 : 1.05, v: SNEAK.doorV}, fov: tall ? 54 : 46, rate: 3.5} }
  if (s.phase === 'chase' || (s.phase === 'out' && s.run > 0)) { const near = s.phase === 'out'; return {at: {u: s.at.u * 0.5, y: near ? 1.9 : 3.1, v: tall ? -5.2 : -5.6}, look: {u: s.at.u * 0.6, y: 0.9, v: near ? 1 : 5.5}, fov: tall ? 64 : 54, rate: 5} }
  // over his shoulder from high up; when he can call them the picture steps back so both dark places are in it
  const back = s.pals.length && s.safeAt > 0 && dist(s.at, s.safe[s.safeAt]!) < 1.6 && s.pals.some(p => p.leg < s.safeAt) ? 1 : 0, u = s.at.u * 0.35, lift = tall ? 1 : 0.86
  return {at: {u, y: (8.4 + 3.4 * back) * lift, v: s.at.v - (6.2 + 6.8 * back) * lift}, look: {u: s.at.u * 0.4, y: 0.2, v: s.at.v + 2.3 - 6.2 * back}, fov: tall ? 56 : 46, rate: back ? 2.6 : 4}
}
/** the marks over the ground, for the glass: whoever has heard something, and the ones who wait for his sign */
export const sneakPins = (s: SneakS): {k: string; at: L3; what: 'huh' | 'hey' | 'come'}[] => (s.phase !== 'sneak' ? [] : [
  ...s.watch.filter(w => s.t - w.hey < 1.6 || w.doubt > 0.45).map((w, i) => ({k: 'w' + i, at: g3(w.at, w.asleep ? 1.7 : 2.15), what: w.doubt > 0.6 ? 'hey' as const : 'huh' as const})),
  // the light goes on under his door a breath before he steps out of it
  ...s.watch.filter(w => w.route[w.i]!.away && !w.to && w.stay < 1.2 && dist(w.at, w.route[w.i]!) < 0.6).map((w, i) => ({k: 'd' + i, at: {u: Math.sign(w.at.u) * 2.3, y: 2.1, v: w.at.v}, what: 'huh' as const})),
  ...(canCall(s) ? [{k: 'come', at: g3(waiting(s)!.at, 1.5), what: 'come' as const}] : [])])
/** what is at the door he looks at */
export const clueWord = (s: SneakS): string => (s.look === null ? 'open' : s.clue[s.look]!)

const FLAG = 'act:alley-run:way'
export const SNEAK_DEF: Act3dDef<SneakS> = {
  kind: 'sneak', start: sneakStart, step: sneakStep, input: sneakInput, tap: sneakTap, stars: sneakStars,
  result: s => { const st = sneakStars(s), over = s.phase === 'out'
    if (s.job === 'slip') return resultOf(st, {'script:F09:raid': !over || (s.lost && !s.seen) ? 'refused' : s.lost ? 'caught' : 'slipped'})
    if (!over) return resultOf(0, {})
    if (s.job === 'raid') return resultOf(st, {'act:storeroom-raid:how': s.lost || !s.took.length ? 'empty' : s.seen ? 'chased' : 'quiet'})
    return resultOf(st, {[FLAG]: (s.job === 'gear' ? '' : s.job + '-') + (brought(s) === s.pals.length ? (s.job === 'friend' && s.seen ? 'some' : 'all') : brought(s) ? 'some' : 'none'), ...(st ? {'crew:day:alley': true, [`ultras:${s.job}`]: brought(s)} : {})}) },
  words: s => ({goal: `story.act3d.sneak.goal.${s.phase === 'doors' ? 'doors' : s.phase === 'chase' ? 'chase' : s.job === 'raid' ? (s.took.length === 2 ? 'back' : 'take') : canCall(s) ? 'call' : 'go'}`, hint: 'story.act3d.sneak.hint'}),
  say: s => {
    if (s.phase === 'doors') return {key: `story.act3d.sneak.say.${clueWord(s)}`, who: 'mate'}
    if (s.phase === 'chase') return s.pt < 2 ? {key: 'story.act3d.sneak.say.oi', who: 'guard:0'} : null
    if (s.phase === 'out' && !s.lost && s.pals.length) return {key: `story.act3d.sneak.say.${s.job}`, who: 'mate'}
    if (s.job === 'slip' && s.phase === 'seen') return s.pt > 0.5 ? {key: 'story.act3d.sneak.say.walk', who: 'steward'} : null
    if (s.phase === 'sneak' && s.t - s.clink < 1.8 && s.pals.length) return {key: 'story.act3d.sneak.say.clink', who: 'mate'}
    if (s.phase === 'sneak' && s.t < 3.2 && s.pals.length) return {key: 'story.act3d.sneak.say.first', who: 'mate'}
    return null },
  meter: s => (s.phase === 'doors' ? 0.05 : s.phase === 'chase' ? s.run / SNEAK.runM : s.job === 'raid' ? 0.15 + 0.35 * s.took.length + (s.took.length === 2 ? 0.1 : 0) : clamp((s.safeAt + (s.pals.length ? s.pals.reduce((n, p) => n + p.leg, 0) / s.pals.length : s.safeAt)) / (2 * (s.safe.length - 1)))),
  plane: s => (s.phase === 'doors' ? {n: {u: 0, y: 0, v: 1}, d: SNEAK.doorV} : s.phase === 'sneak' ? {n: {u: 0, y: 1, v: 0}, d: 0} : null),
  clock: s => (s.job === 'gear' ? 21 * 60 + 40 : s.job === 'friend' ? 20 * 60 : 23 * 60 + 30),
  score: s => brought(s), scene: sneakScene, hero: sneakHero, cast: sneakCast, cam: sneakCam,
}
