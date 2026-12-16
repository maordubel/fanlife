/**
 * LIFE · the acts in the street — THE KICK: a real ball off his own foot. One engine for four tables:
 *   · `wall` (penalty-wall): the chalk squares on a brick wall. Two are lit; hit a lit one and another lights.
 *   · `kerb` (tile-flick): chalk tiles on the paving before the kerb. The ball has to STOP on the lit one.
 *   · `goal` (first-touch, shoot): two jackets for posts, the older boy in goal.
 *   · `pass` (first-touch, pass): the older boy runs across; lead him.
 * A swipe is the kick: where the finger ends (projected on the wall, the paving or the goal mouth) is the aim, how fast
 * it went is the power, how far it bent is the spin. Too soft drops short and low, too hard sails high; the middle of
 * the swipe's speed puts it where he aimed. The ball flies, curls, thuds on the wall (chalk puffs off it), bounces back
 * and rolls to his feet. Every hit lights the next and the streak counts; the last ten seconds tighten (the squares
 * slide, a boy comes into goal, the runner goes faster).
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, closing, fxAlive, resultOf, seeded, type Act3dDef, type Act3dState, type ArenaActor, type KickScene, type L3, type Stars} from './types'

export type KickVariant = KickScene['variant']
export type Ball = {p: L3; vel: L3; spin: number; roll: number; live: boolean; rest: boolean; since: number; hitWall: boolean; trail: L3[]}
export type Target = {at: L3; half: number; flat: boolean; lit: boolean; pop: number; gone: boolean; base: number}
export type KickS = Act3dState & {kind: 'kick'; variant: KickVariant
  ball: Ball; targets: Target[]; hits: number; shots: number; streak: number; best: number; bent: number
  swipe: {from: {x: number; y: number}; t: number; path: {x: number; y: number}[]} | null; aim: L3 | null; power: number | null
  /** U35 · the aim set by its button (across, metres) and the power being held (when the hold began) */
  pickedAim?: L3; uAim?: number; charge?: number | null
  kickT: number; keeperU: number; runnerU: number; runnerDir: number; next: () => number; lastHit: number; saved: number}

/** the table's measures, metres and seconds */
export const KICK3 = {
  r: 0.11, g: 9.8, rest: {u: 0.32, v: 0.55} as {u: number; v: number},
  wallV: 7.5, wallW: 8, wallH: 3.4, kerbV: 8.2, goalV: 8, postU: 1.45, barY: 1.7, backV: 10.5,
  /** the speed range off the foot (m/s), and the band of the swipe's power that puts the ball where he aimed */
  speed: [7, 24] as const, sweet: [0.4, 0.82] as const,
  /** a swipe this fast across the glass (glass widths a second) is full power */
  fullSwipe: 2.6,
  /** rolling: how fast the paving takes the ball's pace (m/s²), the wall's bounce, the bounce off the ground */
  rollDecel: 2.1, wallBounce: 0.55, groundBounce: 0.5,
  /** the ball comes back to his feet when it stops, runs off, or after this long */
  backS: 3.4, limitS: 40, curl: 0.16,
  /** stars by hits (the lit squares, the tiles, the goals, the passes), raised a notch on a harder life */
  starsAt: {wall: [2, 5, 8], kerb: [1, 3, 5], goal: [1, 3, 5], pass: [1, 3, 5]} as Record<KickVariant, readonly [number, number, number]>,
} as const

const restBall = (): Ball => ({p: {u: KICK3.rest.u, y: KICK3.r, v: KICK3.rest.v}, vel: {u: 0, y: 0, v: 0}, spin: 0, roll: 0, live: false, rest: true, since: 0, hitWall: false, trail: []})

/** the chalk: the wall's grid (5 × 3), the paving's tiles (3 × 3), none for the goal and the pass */
function chalk(variant: KickVariant): Target[] {
  if (variant === 'wall') { const out: Target[] = []; for (const y of [0.6, 1.4, 2.25]) for (const u of [-2.6, -1.3, 0, 1.3, 2.6]) out.push({at: {u, y, v: KICK3.wallV - 0.01}, half: 0.36, flat: false, lit: false, pop: 0, gone: false, base: u}); return out }
  if (variant === 'kerb') { const out: Target[] = []; for (const v of [4, 5.6, 7.1]) for (const u of [-1.4, 0, 1.4]) out.push({at: {u, y: 0.01, v}, half: 0.45, flat: true, lit: false, pop: 0, gone: false, base: u}); return out }
  return []
}
/** light one more chalk square that is not lit (seeded: the same life lights the same order) */
function lightOne(s: KickS): void {
  const free = s.targets.map((t, i) => ({t, i})).filter(x => !x.t.lit)
  if (!free.length) return
  free[Math.floor(s.next() * free.length) % free.length]!.t.lit = true
}
/** how many squares are lit at once: two, one on the kerb (it is about the stop, not the choice) */
const litCount = (v: KickVariant): number => (v === 'wall' ? 2 : v === 'kerb' ? 1 : 0)

export function kickStart(o: {seed: number; level: number; variant: KickVariant; act: KickS['act']}): KickS {
  const s: KickS = {act: o.act, kind: 'kick', variant: o.variant, t: 0, done: false, lv: o.level, limit: KICK3.limitS - (o.variant === 'goal' || o.variant === 'pass' ? 5 : 0), assist: false, fx: [], seed: o.seed,
    ball: restBall(), targets: chalk(o.variant), hits: 0, shots: 0, streak: 0, best: 0, bent: 0, swipe: null, aim: null, power: null, kickT: -9,
    keeperU: 0, runnerU: -4, runnerDir: 1, next: seeded(o.seed), lastHit: -9, saved: 0}
  for (let i = 0; i < litCount(o.variant); i++) lightOne(s)
  return s
}

/** the plane a finger aims on: the wall, the paving, the goal mouth, or the runner's line */
export function kickPlane(s: Pick<KickS, 'variant'>): {n: L3; d: number} {
  if (s.variant === 'kerb') return {n: {u: 0, y: 1, v: 0}, d: 0}
  return {n: {u: 0, y: 0, v: 1}, d: s.variant === 'wall' ? KICK3.wallV : s.variant === 'goal' ? KICK3.goalV : 7}
}

/** how fast the ball leaves his foot for a power 0..1 */
export const footSpeed = (power: number): number => KICK3.speed[0] + (KICK3.speed[1] - KICK3.speed[0]) * clamp(power)
/** the error of a power off the band: too soft drops (negative), too hard rises (metres at the wall) */
export const powerError = (power: number): number => (power < KICK3.sweet[0] ? -(KICK3.sweet[0] - power) * 5 : power > KICK3.sweet[1] ? (power - KICK3.sweet[1]) * 9 : 0)

/**
 * The strike: a velocity that would put the ball on `aim` if the power is in the band (the ballistic solution for the
 * flight time its pace gives), the miss a bad power makes, and the curl the bend adds (which he aims against).
 */
export function strike(s: KickS, aim: L3, power: number, bend: number): ActCue[] {
  if (s.done || !s.ball.rest) return []
  const b = s.ball, p0 = {...b.p}
  s.pickedAim=undefined
  s.shots++; s.kickT = s.t; s.power = power; b.rest = false; b.live = true; b.since = 0; b.hitWall = false; b.trail = []
  b.spin = clamp(bend, -1, 1)
  if (s.variant === 'kerb') {
    // along the paving: the pace is the distance it rolls (v² = 2·a·d), the direction is where he pointed
    const want = Math.hypot(aim.u - p0.u, aim.v - p0.v), dir = {u: (aim.u - p0.u) / (want || 1), v: (aim.v - p0.v) / (want || 1)}
    const reach = 1 + 9.5 * clamp(power), sp = Math.sqrt(2 * KICK3.rollDecel * reach)
    b.vel = {u: dir.u * sp, y: 0, v: dir.v * sp}
    return ['kick']
  }
  const sp = footSpeed(power), dv = Math.max(1, aim.v - p0.v), du = aim.u - p0.u
  const T = Math.hypot(du, dv) / (sp * 0.92)
  // the bend curls it in flight (aimed against: it bends round the boy in goal and still arrives), the power error lifts or drops it
  const curl = 0.5 * KICK3.curl * b.spin * sp * T * T
  const ty = Math.max(KICK3.r, aim.y + powerError(power))
  b.vel = {u: (du - curl) / T, y: (ty - p0.y + 0.5 * KICK3.g * T * T) / T, v: dv / T}
  return ['kick']
}

/** the ball's flight and roll for one small step; returns what it met */
function fly(s: KickS, dt: number): ('wall' | 'ground' | 'kerb' | 'over' | 'stop' | 'post' | 'net')[] {
  const b = s.ball, out: ('wall' | 'ground' | 'kerb' | 'over' | 'stop' | 'post' | 'net')[] = []
  if (!b.live) return out
  const air = b.p.y > KICK3.r + 0.01 || b.vel.y > 0.01
  if (air) { b.vel.y -= KICK3.g * dt; b.vel.u += KICK3.curl * b.spin * b.vel.v * dt * Math.min(1, Math.abs(b.vel.v) / 6) }
  else {
    const sp = Math.hypot(b.vel.u, b.vel.v), k = sp > 0 ? Math.max(0, sp - KICK3.rollDecel * dt) / sp : 0
    b.vel.u *= k; b.vel.v *= k; b.spin *= 1 - dt * 2
    if (sp < 0.06) { b.vel.u = 0; b.vel.v = 0; out.push('stop') }
  }
  const pv = b.p.v
  b.p.u += b.vel.u * dt; b.p.y += b.vel.y * dt; b.p.v += b.vel.v * dt
  b.roll += Math.hypot(b.vel.u, b.vel.v) * dt / KICK3.r
  if (b.p.y < KICK3.r) { b.p.y = KICK3.r; if (b.vel.y < -1.2) { b.vel.y = -b.vel.y * KICK3.groundBounce; out.push('ground') } else b.vel.y = 0 }
  const wallV = s.variant === 'wall' ? KICK3.wallV : s.variant === 'kerb' ? KICK3.kerbV : KICK3.backV
  if (b.vel.v > 0 && b.p.v + KICK3.r >= wallV && pv + KICK3.r < wallV + 0.3) {
    const tall = s.variant === 'kerb' ? 0.22 : KICK3.wallH
    if (b.p.y - KICK3.r > tall) out.push('over')
    else { b.p.v = wallV - KICK3.r; b.vel.v = -b.vel.v * KICK3.wallBounce; b.vel.u *= 0.8; b.vel.y = s.variant === 'kerb' ? Math.abs(b.vel.v) * 0.25 : b.vel.y * 0.7; b.spin *= -0.4; out.push(s.variant === 'kerb' ? 'kerb' : 'wall') }
  }
  // the goal mouth: between the jackets and under the bar it is in; a jacket turns it away
  if (s.variant === 'goal' && pv < KICK3.goalV && b.p.v >= KICK3.goalV) {
    const au = Math.abs(b.p.u)
    if (au < KICK3.postU - 0.15 && b.p.y < KICK3.barY) out.push('net')
    else if (au < KICK3.postU + 0.15 && b.p.y < 0.5) { b.vel.v = -Math.abs(b.vel.v) * 0.4; out.push('post') }
  }
  if (b.p.u < -9 || b.p.u > 9 || b.p.v > 14 || b.p.v < -4) out.push('over')
  if (b.p.v > 2 || b.since < 0.5) { b.trail.push({...b.p}); if (b.trail.length > 10) b.trail.shift() }
  return out
}

/** the boy in goal: side to side, faster for every goal, and he reads the swipe in the last seconds (he goes early) */
export const keeperAt = (s: Pick<KickS, 't' | 'hits' | 'lv' | 'limit'>): number => {
  const fast = 1 + 0.18 * s.hits + 0.15 * s.lv + (closing(s as Pick<KickS, 't' | 'limit'>) ? 0.5 : 0)
  return Math.sin(s.t * 1.3 * fast) * (0.6 + 0.08 * Math.min(5, s.hits))
}
/** the runner: across and back at the runner's line; faster for every pass he gets */
export const runnerSpeed = (s: Pick<KickS, 'hits' | 'lv' | 't' | 'limit'>): number => (2.2 + 0.4 * s.hits + 0.3 * s.lv) * (closing(s) ? 1.35 : 1)
/** the wall in the last seconds: the lit squares slide (the kid with the chalk moves them) */
export const slideOf = (s: Pick<KickS, 't' | 'limit'>, i: number): number => (closing(s) ? Math.sin((s.t - (s.limit - 10)) * 1.6 + i) * 0.55 : 0)
/** the boy who steps in front of the wall in the last seconds (u), or null */
export const wallKeeper = (s: Pick<KickS, 't' | 'limit' | 'variant' | 'hits' | 'lv'>): number | null => (s.variant === 'wall' && closing(s) ? Math.sin(s.t * 1.7) * 2.2 : null)

function hitTarget(s: KickS, i: number, ev: ActCue[]): void {
  const t = s.targets[i]!
  t.lit = false; t.pop = 1; s.hits++; s.streak++; s.best = Math.max(s.best, s.streak); s.lastHit = s.t
  burst(s, 'spark', t.at, 18)
  lightOne(s)
  ev.push('clap')
  if (s.streak >= 3) ev.push('crowd-roar')
}
function missed(s: KickS, ev: ActCue[]): void { s.streak = 0; ev.push('bounce') }

export function kickStep(s: KickS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  for (const t of s.targets) { t.pop = Math.max(0, t.pop - dt * 2); if (!t.flat) t.at.u = t.base + (t.lit ? slideOf(s, t.base) : 0) }
  s.keeperU = s.variant === 'goal' ? keeperAt(s) : wallKeeper(s) ?? 0
  if (s.variant === 'pass') { s.runnerU += s.runnerDir * runnerSpeed(s) * dt; if (Math.abs(s.runnerU) > 4) { s.runnerU = Math.sign(s.runnerU) * 4; s.runnerDir = -Math.sign(s.runnerU) } }
  const b = s.ball
  if (b.live) {
    b.since += dt
    const N = 4
    for (let k = 0; k < N && b.live; k++) {
      const met = fly(s, dt / N)
      for (const m of met) {
        if (m === 'wall') {
          burst(s, 'chalk', {u: b.p.u, y: b.p.y, v: KICK3.wallV - 0.02}, 14)
          if (s.variant === 'wall' && !b.hitWall) {
            b.hitWall = true
            const i = s.targets.findIndex(t => t.lit && Math.abs(t.at.u - b.p.u) <= t.half + KICK3.r * 0.5 && Math.abs(t.at.y - b.p.y) <= t.half + KICK3.r * 0.5)
            if (i >= 0) hitTarget(s, i, ev); else missed(s, ev)
          } else ev.push('bounce')
        }
        if (m === 'kerb') { s.bent++; burst(s, 'dust', {u: b.p.u, y: 0.1, v: KICK3.kerbV}, 10); if (s.variant === 'kerb' && !b.hitWall) { b.hitWall = true; missed(s, ev) } }
        if (m === 'net' && !b.hitWall) {
          b.hitWall = true
          const saved = Math.abs(b.p.u - s.keeperU) < 0.55 + 0.05 * Math.min(4, s.hits) && b.p.y < 1.5
          if (saved) { s.saved++; b.vel.v = -Math.abs(b.vel.v) * 0.35; b.vel.u += (b.p.u - s.keeperU) * 2; missed(s, ev) }
          else { s.hits++; s.streak++; s.best = Math.max(s.best, s.streak); s.lastHit = s.t; burst(s, 'confetti', {u: b.p.u, y: b.p.y, v: KICK3.goalV + 0.5}, 24); ev.push('crowd-roar') }
        }
        if (m === 'post') ev.push('bounce')
        if (m === 'over') { if (!b.hitWall) missed(s, ev); b.live = false }
        if (m === 'stop' && s.variant === 'kerb' && !b.hitWall) {
          b.hitWall = true
          const i = s.targets.findIndex(t => t.lit && Math.abs(t.at.u - b.p.u) <= t.half && Math.abs(t.at.v - b.p.v) <= t.half)
          if (i >= 0) hitTarget(s, i, ev); else missed(s, ev)
        }
      }
      // the pass: the runner takes it if it comes to him under his knees (or at his chest, he chests it down)
      if (s.variant === 'pass' && !b.hitWall && Math.hypot(b.p.u - s.runnerU, b.p.v - 7) < 0.75 && b.p.y < 1.4) {
        b.hitWall = true; s.hits++; s.streak++; s.best = Math.max(s.best, s.streak); s.lastHit = s.t
        b.vel = {u: 0, y: 0, v: 0}; burst(s, 'spark', {u: s.runnerU, y: 0.4, v: 7}, 16); ev.push('crowd-roar')
      }
    }
    if (s.variant === 'pass' && !b.hitWall && b.p.v > 8.5) { b.hitWall = true; missed(s, ev) }
    // it comes back to him: stopped, or gone, or rolling about too long
    const still = Math.hypot(b.vel.u, b.vel.v, b.vel.y) < 0.08 && b.p.y <= KICK3.r + 0.01
    // On a tile the stop event scores the shot. At 60 Hz the return threshold can precede it by a frame.
    const scoredStop = s.variant !== 'kerb' || b.hitWall
    if (!b.live || b.since > KICK3.backS || (still && scoredStop && b.since > 0.6)) { if (!b.hitWall) missed(s, ev); s.ball = restBall() }
  }
  if (s.t >= s.limit) { s.done = true; ev.push(kickStars(s) >= 2 ? 'crowd-roar' : 'objective') }
  return ev
}

/** a swipe across the glass: down holds the start, up is the kick (aimed where it ended on the aim plane) */
export function kickInput(s: KickS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aim: L3 | null}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.swipe = {from: i.p, t: i.t, path: [i.p]}; s.aim = i.aim; s.power = null; return [] }
  if (!s.swipe) return []
  if (i.k === 'move') { s.swipe.path.push(i.p); if (s.swipe.path.length > 40) s.swipe.path.shift(); s.aim = i.aim; const secs = Math.max(0.05, (i.t - s.swipe.t) / 1000); s.power = clamp(Math.hypot(i.p.x - s.swipe.from.x, i.p.y - s.swipe.from.y) / secs / KICK3.fullSwipe); return [] }
  const sw = s.swipe; s.swipe = null
  const dx = i.p.x - sw.from.x, dy = i.p.y - sw.from.y, len = Math.hypot(dx, dy), secs = Math.max(0.05, (i.t - sw.t) / 1000)
  if (len < 0.05 || dy > -0.02 || !i.aim) { s.aim = null; s.power = null; return [] }
  const power = clamp(len / secs / KICK3.fullSwipe)
  // the bend: how far the finger's path bowed off the straight line, signed (a bow to the right curls it right)
  let bow = 0
  for (const q of sw.path) { const c = ((q.x - sw.from.x) * dy - (q.y - sw.from.y) * dx) / len; if (Math.abs(c) > Math.abs(bow)) bow = c }
  s.aim = null
  return strike(s, i.aim, power, clamp(-bow * 6, -1, 1))
}

/** the tap way: a fair, straight strike at the lit square (the goal's far side from the keeper; the runner, led) */
export function kickTap(s: KickS): ActCue[] {
  if (s.done || !s.ball.rest) return []
  s.assist = true
  const lit = s.targets.find(t => t.lit)
  const aim: L3 = s.variant === 'goal' ? {u: s.keeperU > 0 ? -0.8 : 0.8, y: 0.5, v: KICK3.goalV} : s.variant === 'pass' ? {u: s.runnerU + s.runnerDir * runnerSpeed(s) * 0.55, y: 0.3, v: 7} : lit ? {...lit.at} : {u: 0, y: 1.2, v: KICK3.wallV}
  if (s.variant === 'kerb' && lit) return strike(s, aim, Math.max(0, Math.hypot(aim.u - KICK3.rest.u, aim.v - KICK3.rest.v) - 1) / 9.5, 0)
  return strike(s, aim, 0.62, 0)
}

/** U35 · Aim: a step across (−1.2 … 1.2 m), round and back */
export function kickAim(s: KickS): ActCue[] { if (s.done || !s.ball.rest) return []; const a = Math.round(((s.uAim ?? 0) + 0.4) * 10) / 10; s.uAim = a > 1.2 ? -1.2 : a; return ['tick'] }
/** U35 · the power while it is held: rises and falls (0 … 1) */
export function powerBand(s:KickS):[number,number]{
  if(s.variant!=='kerb')return [KICK3.sweet[0],KICK3.sweet[1]]
  const target=s.pickedAim??s.targets.find(t=>t.lit)?.at
  if(!target)return [.4,.82]
  const ideal=(Math.hypot(target.u+(s.uAim??0)-s.ball.p.u,target.v-s.ball.p.v)-1)/9.5
  return [clamp(ideal-.042),clamp(ideal+.042)]
}
export function kickCharge(s: Pick<KickS,'charge'|'t'> & Partial<KickS>): number {
  if(s.charge==null)return 0
  const elapsed=s.t-s.charge
  if(s.pickedAim && s.ball && s.variant==='kerb'){
    // A precise tap earns a slower sweep through the playable range, in both directions.
    const [lo,hi]=powerBand(s as KickS)
    const cycle=elapsed%2.6, t=Math.min(cycle,2.6-cycle)
    const lead=lo*1.04
    if(t<lead)return t/1.04
    if(t<lead+.26)return lo+(hi-lo)*(t-lead)/.26
    return hi+(1-hi)*(t-lead-.26)/(1.04-lead)
  }
  return .5-.5*Math.cos(Math.PI*elapsed/.9)
}
/** U35 · Hold and release: the hold charges, the release strikes at the aim with that power */
export function kickHold(s: KickS, on: boolean): ActCue[] {
  if (s.done || !s.ball.rest) return []
  if (on) { s.charge = s.t; return [] }
  if (s.charge === null || s.charge === undefined) return []
  const p = kickCharge(s); s.charge = null
  const lit = s.targets.find(t => t.lit), base: L3 = s.pickedAim ?? (s.variant==='pass'?{u:s.runnerU,y:.3,v:7}:lit ? {...lit.at} : s.variant === 'goal' ? {u: 0, y: 0.5, v: KICK3.goalV} : s.variant === 'kerb' ? {u: 0, y: KICK3.r, v: KICK3.kerbV} : {u: 0, y: 1.2, v: KICK3.wallV})
  return strike(s, {...base, u: base.u + (s.uAim ?? 0)}, p, 0)
}

export const kickStars = (s: KickS): Stars => { const at = KICK3.starsAt[s.variant], n = s.hits - s.lv; return capped(s, (n >= at[2] ? 3 : n >= at[1] ? 2 : n >= at[0] ? 1 : 0) as Stars) }

/** the flags each table's card wrote (the same keys: the story reads them) */
function kickFlags(s: KickS, stars: Stars): Record<string, string | number | boolean> {
  if (s.act === 'penalty-wall') return {'script:wall:squares': Math.min(3, s.hits)}
  if (s.act === 'tile-flick') return {'script:F08:flick': stars >= 2 ? 'won' : s.bent >= Math.max(1, s.shots - s.hits) && s.shots > 0 ? 'bent' : 'lost'}
  return {'script:OPEN:first-touch': s.hits > 0 ? (s.variant === 'pass' ? 'assist' : 'score') : 'recovered', 'script:OPEN:touches': s.hits}
}

/** the hero's body: the kick (the captured kick plays once a strike), the look down at the ball, the joy of a hit */
export function kickHero(s: KickS): ArenaActor {
  const since = s.t - s.kickT, joy = s.t - s.lastHit < 1.2
  return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: 0, gesture: since < 0.55 ? 'kick' : joy && s.streak >= 3 ? 'cheer' : null, lookDown: s.ball.rest ? 0.35 : 0, joy: joy ? 1 : 0.5, mood: joy ? 'smile' : 'neutral', crouch: s.swipe ? 0.15 : 0}}
}

export const KICK_DEF: Act3dDef<KickS> = {
  kind: 'kick',
  start: o => kickStart({seed: o.seed, level: o.level, act: o.act, variant: o.act === 'penalty-wall' ? 'wall' : o.act === 'tile-flick' ? 'kerb' : o.mode === 'shoot' ? 'goal' : 'pass'}),
  step: kickStep,
  input: kickInput,
  tap: kickTap,
  stars: kickStars,
  result: s => { const st = kickStars(s); return resultOf(st, kickFlags(s, st)) },
  words: s => ({goal: `story.act3d.kick.goal.${s.variant}${s.t > s.limit - 10 && !s.done ? '.late' : ''}`, hint: `story.act3d.kick.hint.${s.variant}`}),
  meter: s => clamp(s.hits / KICK3.starsAt[s.variant][2]),
  plane: kickPlane,
  score: s => s.hits,
  scene: s => ({k: 'kick', variant: s.variant,
    wall: s.variant === 'wall' ? {v: KICK3.wallV, w: KICK3.wallW, h: KICK3.wallH} : s.variant === 'goal' || s.variant === 'pass' ? {v: KICK3.backV, w: KICK3.wallW + 2, h: KICK3.wallH} : null,
    kerb: s.variant === 'kerb' ? KICK3.kerbV : null,
    targets: s.targets.map(t => ({at: {...t.at}, half: t.half, flat: t.flat, lit: t.lit, pop: t.pop, gone: t.gone})),
    posts: s.variant === 'goal' ? [{u: -KICK3.postU, y: 0, v: KICK3.goalV}, {u: KICK3.postU, y: 0, v: KICK3.goalV}] : null,
    ball: {...s.ball.p}, roll: s.ball.roll, spin: s.ball.spin, trail: s.ball.trail.map(p => ({...p})), aim: s.aim, power: s.power,
    keeper: s.variant === 'goal' ? {u: s.keeperU, y: 0, v: KICK3.goalV + 0.4} : wallKeeper(s) !== null ? {u: s.keeperU, y: 0, v: KICK3.wallV - 1.6} : null,
    runner: s.variant === 'pass' ? {u: s.runnerU, y: 0, v: 7} : null}),
  hero: kickHero,
  // the keeper kid and the runner are the mate (the older boy on the corner): the street's own body plays him
  cast: s => {
    const sc = KICK_DEF.scene(s) as KickScene, who = sc.keeper ?? sc.runner
    if (!who) return []
    const run = s.variant === 'pass'
    return [{who: 'mate', at: who, face: run ? (s.runnerDir > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, pose: {speed: run ? runnerSpeed(s) : Math.abs(Math.cos(s.t * 1.7)) * 1.2, crouch: run ? 0 : 0.35, gesture: run ? null : 'hold', mood: 'proud'}}]
  },
  cam: (s, aspect) => {
    const tall = aspect < 1, far = s.variant === 'kerb' ? 0.8 : 1
    return {at: {u: tall ? 0.7 : 1.15, y: tall ? 2.3 : 1.85, v: tall ? -4.4 * far : -3.3 * far}, look: {u: 0, y: s.variant === 'kerb' ? 0.2 : 1.1, v: s.variant === 'kerb' ? 5 : 6.2}, fov: tall ? 64 : 50, rate: 7}
  },
}
export const kickFx = fxAlive


