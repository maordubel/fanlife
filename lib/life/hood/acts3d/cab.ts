/**
 * LIFE · the acts in the street — ONE TAXI (one-taxi; mini-games wave 5): the last bus has gone, there is one cab, and there
 * are more of them than it has seats. The roof is off for us. Pick somebody up and PUT them in: whoever sits badly says so at
 * once, with his whole body. Long legs do not go in the back corner, somebody green in the face needs a window, two of them
 * are not speaking tonight, and only the smallest sits on a knee. And then there is the flag. The driver taps the wheel;
 * the clock on the dash runs. Whoever is on the pavement when the doors shut will bring it up for years.
 *
 *   first   seventeen: four of them and the flag.
 *   pool    nineteen: five, one cab, everybody's coins.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type ArenaPose, type L3, type Stars} from './types'

export const ONE_TAXI = 'one-taxi' as unknown as ActId
export type Seat = 'front' | 'left' | 'mid' | 'right'
/** who they are to the cab: him, his mate, the long one, the green one, the small one */
export type Rider = 'hero' | 'mate' | 'long' | 'green' | 'small'
export type Moan = 'legs' | 'window' | 'him' | 'knee' | null
/** both hands on the rim of the wheel, a little over its middle, where the car has it (build.py: cab); one of them taps when he has waited enough */
const atWheel = (s: CabS): Pick<ArenaPose, 'reachR' | 'reachL'> => { const v = 1.42 - s.drove, tap = s.phase === 'load' && s.patience < 0.6 ? 0.03 * Math.max(0, Math.sin(s.t * 9)) : 0; return {reachR: {u: CAB.driver.u - 0.175, y: 1.03 + tap, v}, reachL: {u: CAB.driver.u + 0.175, y: 1.03, v}} }
/** the cab stands nose to us. Its seats, the kerb where they wait, how near a drop has to be, and the driver's patience */
export const CAB = {seat: {front: {u: -0.4, v: 1.72}, left: {u: -0.52, v: 2.62}, mid: {u: 0, v: 2.62}, right: {u: 0.52, v: 2.62}} as Readonly<Record<Seat, {u: number; v: number}>>, driver: {u: 0.4, v: 1.72}, sitY: 0.16, kneeY: 0.36, near: 0.52, kerbV: -0.95, limitS: 58, flagAt: {across: {u: 0, v: 2.2}, out: {u: -0.86, v: 1.35}}, lift: 0.95, fare: 14} as const
const SEATS: readonly Seat[] = ['front', 'left', 'mid', 'right'], BACK: readonly Seat[] = ['left', 'mid', 'right']
export type Sitter = {who: Rider; seat: Seat | null; /** on somebody's knees */ knee: boolean; at: {u: number; v: number}; moan: Moan; moanAt: number; pop: number}
export type CabS = Act3dState & {kind: 'cab'; v: 'first' | 'pool'; all: Sitter[]; flag: 'kerb' | 'across' | 'out'; held: {who: Rider | 'flag'; at: L3; from: Seat | null; knee: boolean} | null; patience: number; phase: 'load' | 'shut' | 'go' | 'end'; phaseT: number; squeeze: number; said: {key: string; at: number; who: Rider} | null; call: ActCall | null; drove: number; turns: number; next: () => number}

export function cabStart(o: {act: CabS['act']; seed: number; level: number; v?: string}): CabS {
  const next = seeded(o.seed), who: Rider[] = o.v === 'pool' ? ['mate', 'long', 'hero', 'green', 'small'] : ['mate', 'long', 'hero', 'green']
  return {act: o.act, kind: 'cab', v: o.v === 'pool' ? 'pool' : 'first', t: 0, done: false, lv: o.level, limit: CAB.limitS, assist: false, fx: [], seed: o.seed, all: who.map((w, i) => ({who: w, seat: null, knee: false, at: kerbOf(i, who.length), moan: null, moanAt: -9, pop: 0})), flag: 'kerb', held: null, patience: 1, phase: 'load', phaseT: 0, squeeze: 0, said: null, call: null, drove: 0, turns: 0, next}
}
export const kerbOf = (i: number, n: number): {u: number; v: number} => ({u: (i - (n - 1) / 2) * (n > 4 ? 0.41 : 0.5), v: CAB.kerbV - (i % 2) * 0.12})
const say = (s: CabS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: CabS, p: CabS['phase']) => { s.phase = p; s.phaseT = 0; s.held = null }
const inSeat = (s: CabS, q: Seat): Sitter | undefined => s.all.find(x => x.seat === q && !x.knee)
const onKnee = (s: CabS, q: Seat): Sitter | undefined => s.all.find(x => x.seat === q && x.knee)
export const outside = (s: CabS): Sitter[] => s.all.filter(x => x.seat === null)

/** what is wrong with where he sits (null: nothing; he looks out of the window) */
export function moanOf(s: CabS, x: Sitter): Moan {
  if (x.seat === null) return null
  const back = x.seat !== 'front', window = x.seat !== 'mid'
  // the small one goes on a knee; a knee in the front is the driver's business; the green one holds nobody
  if (x.knee) { const under = inSeat(s, x.seat); return x.seat === 'front' || under?.who === 'green' || under?.who === 'long' ? 'knee' : null }
  if (x.who === 'long' && back && window) return 'legs'
  if (x.who === 'green' && (!window || !!onKnee(s, x.seat) || (back && s.flag === 'across'))) return 'window'
  if (x.who === 'mate' || x.who === 'green') { const other = s.all.find(y => y.who === (x.who === 'mate' ? 'green' : 'mate')); if (back && other?.seat && other.seat !== 'front' && other.seat !== x.seat && (x.seat === 'mid' || other.seat === 'mid')) return 'him' }
  return null
}
export const moans = (s: CabS): number => s.all.filter(x => x.moan).length
export const ready = (s: CabS): boolean => outside(s).length === 0 && s.flag !== 'kerb'

export function cabStep(s: CabS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt; s.squeeze = Math.max(0, s.squeeze - dt * 1.9)
  // everyone who is not in somebody's hand goes to his place, quickly
  s.all.forEach((x, i) => { if (s.held?.who === x.who) return; const to = x.seat ? {u: CAB.seat[x.seat].u, v: CAB.seat[x.seat].v - (x.knee ? 0.2 : 0)} : s.phase === 'go' || s.phase === 'end' ? {u: -1.75 - 0.35 * i, v: 0.8 + 0.3 * i} : kerbOf(i, s.all.length), q = Math.min(1, dt * (s.phase === 'load' ? 11 : 3)); x.at = {u: x.at.u + (to.u - x.at.u) * q, v: x.at.v + (to.v - x.at.v) * q}; x.pop = Math.max(0, x.pop - dt * 2.4) })
  if (s.phase === 'load') {
    const was = s.patience; s.patience = clamp(s.patience - dt / (CAB.limitS + 4 - 5 * s.lv) - (s.t > 9 ? moans(s) * 0.0016 * dt * 60 * 0.12 : 0))
    if (was > 0.5 && s.patience <= 0.5) { say(s, 'meter', false); ev.push('horn') } else if (was > 0.2 && s.patience <= 0.2) { say(s, 'lastcall', false); ev.push('horn', 'horn') }
    if (s.patience <= 0 || s.t >= s.limit) ev.push(...shut(s))
  } else if (s.phase === 'shut') {
    // the doors go one after another, and each one has somebody in the way
    const n = 1 + moans(s), k = Math.floor(s.phaseT / 0.42); if (k > Math.floor((s.phaseT - dt) / 0.42) && k <= n) { s.squeeze = 1; ev.push(k === n ? 'door' : 'bounce') }
    if (s.phaseT > 0.42 * n + 0.5) { go(s, 'go'); ev.push('horn'); const left = outside(s); say(s, left.length ? 'leftone' : moans(s) ? 'squeezed' : 'allin', !left.length); if (!left.length) burst(s, 'confetti', {u: 0, y: 1.7, v: 2.2}, 18) }
  } else if (s.phase === 'go') { s.drove += Math.min(6.5, s.phaseT * 2.8) * dt; if (Math.floor(s.phaseT * 2.4) > Math.floor((s.phaseT - dt) * 2.4)) s.squeeze = Math.max(s.squeeze, 0.4); if (s.phaseT > 2.6) { go(s, 'end'); ev.push('objective') } }
  else { s.drove += 6.5 * dt; if (s.phaseT > 0.7) s.done = true }
  return ev
}
/** the driver has had enough, or he was told to go */
export function shut(s: CabS): ActCue[] { if (s.phase !== 'load') return []; if (s.held) drop(s, null); s.turns = s.all.filter(x => x.seat).length; go(s, 'shut'); return ['roll'] }

function settle(s: CabS, x: Sitter | null): ActCue[] {
  const ev: ActCue[] = []
  for (const y of s.all) { const m = moanOf(s, y); if (m && (m !== y.moan || y === x)) { y.moanAt = s.t; s.said = {key: `story.act3d.cab.moan.${m}`, at: s.t, who: y.who} } y.moan = m }
  if (x) { x.pop = 1; s.squeeze = 1; if (x.moan) { s.patience = clamp(s.patience - 0.035); ev.push('bounce') } else ev.push('step') }
  if (ready(s) && !moans(s)) { say(s, 'fits', true); ev.push('keep') }
  return ev
}
/** which seat a hand over the cab means */
export function seatAt(p: {u: number; v: number}): Seat | null { let best: Seat | null = null, d: number = CAB.near; for (const q of SEATS) { const e = Math.hypot(p.u - CAB.seat[q].u, (p.v - CAB.seat[q].v) * 0.8); if (e < d) { d = e; best = q } } return best }
/** put down what is in the hand: in a seat, on a knee, or back on the pavement */
export function drop(s: CabS, p: {u: number; v: number} | null): ActCue[] {
  const h = s.held; s.held = null; if (!h) return []
  if (h.who === 'flag') { const A = CAB.flagAt; s.flag = p && p.v > 1.95 && p.v < 3.4 && Math.abs(p.u) < 1.2 ? 'across' : p && p.v > 0.3 && p.v <= 1.95 && Math.abs(p.u - A.out.u) < 1.1 ? 'out' : 'kerb'; if (s.flag === 'out') { s.patience = clamp(s.patience - 0.12); say(s, 'flagout', true) } else if (s.flag === 'across') say(s, 'flagin', true); return [...settle(s, null), s.flag === 'kerb' ? 'tick' : 'roll'] }
  const x = s.all.find(y => y.who === h.who)!, q = p ? seatAt(p) : null; x.at = p ? {u: p.u, v: p.v} : x.at
  if (!q) { x.seat = null; x.knee = false; return [...settle(s, null), 'tick'] }
  const there = inSeat(s, q)
  if (!there) { x.seat = q; x.knee = false }
  // the small one on a knee; somebody sitting down where the small one was takes the small one on his
  else if (x.who === 'small') { x.seat = q; x.knee = true }
  else if (there.who === 'small') { there.knee = true; x.seat = q; x.knee = false }
  // taken: the one who was there comes out the way the other one came in
  else { const k = onKnee(s, q); there.seat = h.from; there.knee = false; if (h.from && inSeat(s, h.from) !== there) there.seat = null; if (k) k.seat = q; x.seat = q; x.knee = false }
  // nobody sits on a knee that is not there
  for (const y of s.all) if (y.knee && y.seat && !inSeat(s, y.seat)) y.knee = false
  return settle(s, x)
}
/** what is under the finger: somebody at the kerb, somebody in a seat (the small one first), or the flag */
export function under(s: CabS, p: {u: number; v: number}): Rider | 'flag' | null {
  let best: Rider | 'flag' | null = null, d = 0.42
  for (const x of s.all) { const e = Math.hypot(p.u - x.at.u, (p.v - x.at.v - (x.seat ? 0 : 0.3)) * 0.62) - (x.knee ? 0.12 : 0); if (e < d) { d = e; best = x.who } }
  if (s.flag === 'kerb' ? Math.abs(p.v - (CAB.kerbV + 0.72)) < 0.24 && p.u > -1.1 && d > 0.2 : s.flag === 'across' ? Math.abs(p.v - 2.1) < 0.18 && d > 0.24 : Math.hypot(p.u + 1.05, (p.v - 1.2) * 0.5) < 0.3) best = 'flag'
  return best
}
export function pick(s: CabS, who: Rider | 'flag', at: L3): ActCue[] { const x = s.all.find(y => y.who === who); s.held = {who, at: {...at}, from: x?.seat ?? null, knee: !!x?.knee}; if (x) { x.seat = null; x.knee = false; x.moan = null; const alone = s.all.find(y => y.knee && y.seat && !inSeat(s, y.seat)); if (alone) alone.knee = false } else s.flag = 'kerb'; return ['tick'] }
export function cabInput(s: CabS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; aim: L3 | null}): ActCue[] {
  if (s.done || s.phase !== 'load') return []
  if (i.k === 'down') { if (!i.aim) return []; if (Math.hypot(i.aim.u - CAB.driver.u, i.aim.v - CAB.driver.v) < 0.36 && s.all.some(x => x.seat)) return ready(s) || s.t > 6 ? shut(s) : ['tick']; const w = under(s, i.aim); return w ? pick(s, w, i.aim) : [] }
  if (!s.held) return []
  if (i.k === 'move') { if (i.aim) s.held.at = {...i.aim}; return [] }
  return drop(s, i.aim ? {u: i.aim.u, v: i.aim.v} : s.held.at)
}
/** every way to sit all of them: the one with the fewest moans (the tap way and the tests read it) */
export function bestPlan(s: CabS): {who: Rider; seat: Seat; knee: boolean}[] {
  const big = s.all.filter(x => x.who !== 'small').map(x => x.who), small = s.all.some(x => x.who === 'small'); let best: {who: Rider; seat: Seat; knee: boolean}[] = [], n = 99
  const perm = (left: Rider[], seats: readonly Seat[], got: {who: Rider; seat: Seat; knee: boolean}[]): void => { if (!left.length) { for (const k of small ? BACK : [null]) { const plan = k ? [...got, {who: 'small' as Rider, seat: k, knee: true}] : got, t: CabS = {...s, flag: 'across', all: plan.map(p => ({who: p.who, seat: p.seat, knee: p.knee, at: {u: 0, v: 0}, moan: null, moanAt: 0, pop: 0}))}, m = t.all.filter(x => moanOf(t, x)).length; if (m < n) { n = m; best = plan } } return } for (const q of seats) perm(left.slice(1), seats.filter(z => z !== q), [...got, {who: left[0]!, seat: q, knee: false}]) }
  perm(big, SEATS, []); return best
}
/** the tap way: the next one is put where he belongs, then the flag, then the doors */
export function cabTap(s: CabS): ActCue[] {
  if (s.done || s.phase !== 'load') return []
  s.assist = true; const p = bestPlan(s).find(q => { const x = s.all.find(y => y.who === q.who)!; return x.seat !== q.seat || x.knee !== q.knee })
  if (p) { pick(s, p.who, {u: 0, y: 1, v: 0}); return drop(s, CAB.seat[p.seat]) }
  if (s.flag === 'kerb') { pick(s, 'flag', {u: 0, y: 1, v: 0}); return drop(s, CAB.flagAt.across) }
  return shut(s)
}
export const cabStars = (s: CabS): Stars => { const left = outside(s).length, m = moans(s); return capped(s, (s.phase === 'load' && !s.done ? 0 : left === s.all.length ? 0 : left || s.all.length - left < 3 ? 1 : m === 0 && s.flag !== 'kerb' ? 3 : m <= 2 ? 2 : 1) as Stars) }
export const fare = (s: CabS): number => Math.round(CAB.fare + s.t * 0.4)

const BODY: Readonly<Record<Rider, string>> = {hero: 'hero', mate: 'mate', long: 'guard:0', green: 'man:1', small: 'man:2'}
function placed(s: CabS, x: Sitter): ArenaActor {
  const h = s.held?.who === x.who ? s.held : null, ride = s.phase === 'go' || s.phase === 'end', car = x.seat ? -s.drove : 0, jig = s.squeeze * 0.05
  if (h) { const over = h.at.v > 0.9; return {at: {u: h.at.u, y: over ? 0.75 : 0.35, v: h.at.v + (over ? 0 : 0.1)}, face: over ? Math.PI : 0, pose: {speed: 0, sit: over, mood: 'surprised', reachR: {u: h.at.u + 0.42, y: 1.9, v: h.at.v}, reachL: {u: h.at.u - 0.42, y: 1.9, v: h.at.v}}} }
  // the one who stayed, when it has gone: both hands at his collar, turning it up (the exit film ends on it)
  if (!x.seat && s.phase === 'end' && x === outside(s)[0]) { const c = Math.cos(-2.2), q = Math.sin(-2.2), at = (r: number): L3 => ({u: x.at.u + r * c - 0.1 * q, y: 1.44, v: x.at.v + r * q + 0.1 * c}); return {at: {u: x.at.u, y: 0, v: x.at.v}, face: -2.2, pose: {speed: 0, mood: 'neutral', lookDown: 0.12, grip: 0.8, reachR: at(0.11), reachL: at(-0.11)}} }
  if (!x.seat) return {at: {u: x.at.u, y: 0, v: x.at.v}, face: ride ? -2.2 : 0, pose: {speed: 0, mood: ride ? 'worried' : 'neutral', gesture: ride && x.who !== 'hero' ? 'point' : null, lookDown: 0.1}}
  const q = CAB.seat[x.seat], y = (x.knee ? CAB.kneeY : CAB.sitY) + jig * Math.sin(s.t * 34 + q.u * 7) + 0.12 * x.pop * (1 - x.pop) * 4, bad = x.moan, fresh = s.t - x.moanAt < 1.6
  return {at: {u: x.at.u, y, v: x.at.v + car}, face: Math.PI + (bad === 'him' ? (x.who === 'mate' ? 0.5 : -0.5) : 0), pose: {speed: 0, sit: true, lean: bad === 'legs' ? 0.35 : 0.04, mood: bad ? 'worried' : ready(s) ? 'laugh' : 'smile', lookDown: bad === 'window' ? 0.6 : 0, ...(bad === 'legs' && fresh ? {reachR: {u: q.u - 0.2, y: 1.0, v: q.v - 0.45}} : bad === 'window' ? {reachR: {u: q.u - 0.03, y: 1.33, v: q.v + car - 0.17}, grip: 0.6} : bad === 'him' && fresh ? {gesture: 'point' as const} : {})}}
}
export const CAB_DEF: Act3dDef<CabS> = {
  kind: 'cab', start: o => cabStart(o), step: cabStep, input: cabInput, tap: cabTap, stars: cabStars,
  result: s => { const left = outside(s); return resultOf(cabStars(s), {'act:cab:in': s.all.length - left.length, 'act:cab:fare': fare(s), ...(left.length ? {'taxi:left': left[0]!.who} : {'taxi:all': true}), ...(s.flag === 'kerb' ? {'taxi:flag-lost': true} : {})}) },
  words: s => ({goal: `story.act3d.cab.goal.${s.phase !== 'load' ? 'done' : s.held ? (s.held.who === 'flag' ? 'flag' : 'seat') : ready(s) ? (moans(s) ? 'moan' : 'go') : outside(s).length ? 'pick' : 'flagup'}`, hint: `story.act3d.cab.hint.${s.v}`}),
  say: s => (s.said && s.t - s.said.at < 2 ? {key: s.said.key, who: BODY[s.said.who]} : s.t < 2.6 ? {key: `story.act3d.cab.say.${s.v}`, who: 'guard:1'} : (s.phase === 'go' || s.phase === 'end') && outside(s).length ? {key: `story.act3d.cab.say.${s.phase === 'go' ? 'left' : 'walk'}`, who: BODY[outside(s)[0]!.who]} : null),
  meter: s => s.patience, plane: () => ({n: {u: 0, y: 1, v: 0}, d: CAB.lift}), score: s => fare(s), clock: () => 23 * 60 + 35,
  scene: s => ({k: 'cab', v: s.v, drove: s.drove, squeeze: s.squeeze, doors: s.phase === 'load' ? 1 : s.phase === 'shut' ? clamp(1 - s.phaseT / 0.42) : 0, flag: s.held?.who === 'flag' ? {k: 'held', at: {...s.held.at}} : {k: s.flag, at: s.flag === 'kerb' ? {u: 0, y: 0.05, v: CAB.kerbV + 0.72} : s.flag === 'across' ? {u: 0, y: 1.02, v: CAB.flagAt.across.v} : {u: -1.02, y: 1.05, v: 1.2}}, over: s.held && s.held.who !== 'flag' ? seatAt(s.held.at) : null, held: s.held ? {...s.held.at} : null, free: s.held && s.held.who !== 'flag' ? SEATS.filter(q => !inSeat(s, q)) : [], sore: s.all.filter(x => x.moan && x.seat).map(x => ({u: CAB.seat[x.seat!].u, y: x.knee ? 1.62 : 1.42, v: CAB.seat[x.seat!].v - 0.32})), patience: s.patience, fare: fare(s), ready: ready(s), feet: s.all.filter(x => !x.seat).map(x => ({...x.at}))}),
  hero: s => placed(s, s.all.find(x => x.who === 'hero')!),
  cast: s => [...s.all.filter(x => x.who !== 'hero').map(x => ({who: BODY[x.who], ...placed(s, x)})), {who: 'guard:1', at: {u: CAB.driver.u, y: CAB.sitY, v: CAB.driver.v - s.drove}, face: Math.PI + (s.phase === 'load' && s.patience < 0.5 ? -0.35 : 0), pose: {speed: 0, sit: true, grip: 0.9, mood: s.phase === 'end' ? 'smile' : s.patience < 0.35 ? 'worried' : 'neutral', ...atWheel(s)}}],
  cam: (s, aspect) => { const tall = aspect < 1
    if (s.phase === 'go' || s.phase === 'end') return {at: {u: 2.9, y: 1.6, v: -3.1 - s.drove * 0.86}, look: {u: 0, y: 0.95, v: 1.3 - s.drove}, fov: tall ? 60 : 44, rate: 6}
    return {at: {u: 0, y: tall ? 4.5 : 4.1, v: tall ? -3.15 : -3.4}, look: {u: 0, y: 0.5, v: tall ? 1.32 : 1.2}, fov: tall ? 56 : 44, rate: 4} },
}
