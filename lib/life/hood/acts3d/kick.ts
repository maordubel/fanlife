/**
 * LIFE · the acts in the street — STREET FOOTBALL (street-football): two bins for posts, the same boy in goal every time,
 * five balls off his own foot. He reads where your finger STARTS: draw straight at a corner and he goes with you, draw one
 * way and curl it back and he is on the ground on the wrong side. He remembers the corner you like. Miss, and he takes one
 * at you: dive the side he looks, and the ball you wasted is yours again.
 * The finger DRAWS THE BALL'S WAY: it flies the line that was drawn, bend for bend. Drawn quicker it is hit harder. No clock:
 * so many balls, and the last three are the hard ones. (The wall, the caps and the give and go each have a game of their
 * own since wave 7: `rally.ts`, `caps.ts`, `moves.ts`.)
 */
import type {ActCue} from '../acts/acts'
import {type ActCall, burst, capped, clamp, fxAlive, resultOf, seeded, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export type Ball = {p: L3; vel: L3; spin: number; roll: number; live: boolean; rest: boolean; since: number; hitWall: boolean; trail: L3[]
  /** the way that was drawn: how far off the straight line at each ninth of it (metres), and the flight it is flown in */
  way: {off: number[]; from: L3; to: L3; T: number} | null}
export type KickS = Act3dState & {kind: 'kick'
  ball: Ball; hits: number; shots: number; streak: number; best: number
  swipe: {from: {x: number; y: number}; t: number; path: {x: number; y: number}[]} | null; aim: L3 | null; power: number | null
  /** U35 · the aim set by its button (across, metres) and the power being held (when the hold began) */
  uAim?: number; charge?: number | null
  kickT: number; balls: number
  /** how each ball ended, in order (the scoreboard's row of balls), and the last big moment: its word is stamped over the picture */
  log: boolean[]; call: ActCall | null
  /** the boy in goal: what he has seen (the side each ball went), where he throws himself, and what he says about it */
  keeperTo: number | null; seen: number[]; fooled: boolean; feints: number; draw: {aim: L3; off: number[]} | null; bark: {key: string; at: number} | null
  /** his turn: he runs up, looks at a side, and shoots at you; a save gives a wasted ball back */
  his: {t: number; look: number; side: number; dive: number | null; over: boolean; saved: boolean} | null; owed: number; back: number
  keeperU: number; next: () => number; lastHit: number; saved: number
  /** how far he has stepped in to the ball, 0..1: at rest he waits off it, and the ball and the goal are open to the eye */
  stepIn: number}

/** the table's measures, metres and seconds */
export const KICK3 = {
  r: 0.11, g: 9.8, rest: {u: 0.32, v: 0.55} as {u: number; v: number},
  wallW: 10, wallH: 3.4, goalV: 8, postU: 1.45, barY: 1.7, backV: 10.5,
  /** the speed range off the foot (m/s), and the band of the swipe's power that puts the ball where he aimed */
  speed: [7, 24] as const, sweet: [0.4, 0.82] as const,
  /** a swipe this fast across the glass (glass widths a second) is full power */
  fullSwipe: 2.6,
  /** rolling: how fast the paving takes the ball's pace (m/s²), the wall's bounce, the bounce off the ground */
  rollDecel: 2.1, wallBounce: 0.55, groundBounce: 0.5,
  /** the ball comes back to his feet when it stops, runs off, or after this long */
  backS: 3.4, curl: 0.16,
  /** the balls, and how many of them are the hard ones */
  balls: 5, late: 3,
  /** a drawn way bends this far at most (m), and this much counts as a feint the keeper can fall for */
  bend: 2.4, feint: 0.3,
  /** the keeper: his reach, how fast he throws himself, how early he goes; his own kick at you: the run-up, the flight, the turns he gets */
  keeper: {reach: 0.52, dive: 3.1, late: 0.16}, his: {runS: 1.25, lookS: 0.35, flyS: 0.62, doneS: 1.1, turns: 2},
  /** stars by goals, the same on every life: a harder life has a quicker keeper, never a longer bar */
  starsAt: [1, 3, 4] as readonly [number, number, number],
} as const

const restBall = (): Ball => ({p: {u: KICK3.rest.u, y: KICK3.r, v: KICK3.rest.v}, vel: {u: 0, y: 0, v: 0}, spin: 0, roll: 0, live: false, rest: true, since: 0, hitWall: false, trail: [], way: null})

export function kickStart(o: {seed: number; level: number; act: KickS['act']}): KickS {
  const s: KickS = {act: o.act, kind: 'kick', t: 0, done: false, lv: o.level, limit: 0, assist: false, fx: [], seed: o.seed,
    ball: restBall(), hits: 0, shots: 0, streak: 0, best: 0, swipe: null, aim: null, power: null, kickT: -9, balls: KICK3.balls,
    keeperTo: null, seen: [], fooled: false, feints: 0, draw: null, bark: null, his: null, owed: 0, back: 0,
    keeperU: 0, next: seeded(o.seed), lastHit: -9, saved: 0, stepIn: 0, log: [], call: null}
  say(s, o.level > 0 ? 'again' : 'hello')
  return s
}
const call = (s: KickS, key: string, good = false): void => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const say = (s: KickS, key: string): void => { s.bark = {key: `story.act3d.kick.say.${key}`, at: s.t} }
/** the last balls: the keeper is quicker */
export const lateOn = (s: Pick<KickS, 'shots' | 'balls'>): boolean => s.balls - s.shots <= KICK3.late

/** the plane a finger aims on: the goal mouth */
export const kickPlane = (): {n: L3; d: number} => ({n: {u: 0, y: 0, v: 1}, d: KICK3.goalV})

/** how fast the ball leaves his foot for a power 0..1 */
export const footSpeed = (power: number): number => KICK3.speed[0] + (KICK3.speed[1] - KICK3.speed[0]) * clamp(power)
/** the error of a power off the band: too soft drops (negative), too hard rises (metres at the wall) */
export const powerError = (power: number): number => (power < KICK3.sweet[0] ? -(KICK3.sweet[0] - power) * 5 : power > KICK3.sweet[1] ? (power - KICK3.sweet[1]) * 9 : 0)

/**
 * The strike: a velocity that would put the ball on `aim` if the power is in the band (the ballistic solution for the
 * flight time its pace gives), the miss a bad power makes, and the curl the bend adds (which he aims against).
 */
export function strike(s: KickS, aim: L3, power: number, bend: number, off?: readonly number[]): ActCue[] {
  if (s.done || s.his || !s.ball.rest || s.shots >= s.balls) return []
  const b = s.ball, p0 = {...b.p}
  s.draw = null
  s.shots++; s.kickT = s.t; s.power = power; b.rest = false; b.live = true; b.since = 0; b.hitWall = false; b.trail = []
  b.spin = clamp(bend, -1, 1)
  const sp = footSpeed(power), dv = Math.max(1, aim.v - p0.v), du = aim.u - p0.u
  const T = Math.hypot(du, dv) / (sp * 0.92)
  if (off) {
    // the drawn way: it leaves his foot along the line and arrives where the line ended
    b.way = {off: [...off], from: p0, to: {...aim, y: Math.max(KICK3.r, aim.y)}, T}; b.spin = clamp((off[4] ?? 0) / KICK3.bend, -1, 1)
    b.vel = {u: du / T, y: 0, v: dv / T}
    keeperReads(s, aim, off)
    return ['kick']
  }
  keeperReads(s, aim, null)
  // the bend curls it in flight (aimed against: it bends round the boy in goal and still arrives), the power error lifts or drops it
  const curl = 0.5 * KICK3.curl * b.spin * sp * T * T
  const ty = Math.max(KICK3.r, aim.y + powerError(power))
  b.vel = {u: (du - curl) / T, y: (ty - p0.y + 0.5 * KICK3.g * T * T) / T, v: dv / T}
  return ['kick']
}

/**
 * The boy in goal makes up his mind the moment the ball is struck: he goes where the line STARTED. A straight ball he
 * reads right (and has to get there in time); one that sets off to one side and comes back sends him the wrong way.
 * A corner used twice running he expects: he is already leaning there.
 */
export function keeperReads(s: KickS, aim: L3, off: readonly number[] | null): void {
  const early = off ? (off[2] ?? 0) + (aim.u - KICK3.rest.u) * 0.25 : 0, side = Math.sign(aim.u) || 1
  const feint = !!off && Math.abs(off[3] ?? 0) >= KICK3.feint && Math.sign(early) !== 0 && Math.sign(early) !== side
  // sold twice running, he stops buying it: the third needs a straight one in between
  s.fooled = feint && s.feints < 2; s.feints = feint ? s.feints + 1 : 0
  s.keeperTo = clamp(s.fooled ? Math.sign(early) * 1.1 : aim.u, -1.2, 1.2)
  s.seen.push(side); if (s.seen.length > 3) s.seen.shift()
}
/** the drawn way's own point at `k` (0..1): the straight line, the bow the finger gave it, and a low arc */
export function wayAt(w: {off: readonly number[]; from: L3; to: L3}, k: number): L3 {
  const x = clamp(k) * 8, i = Math.min(7, Math.floor(x)), f = x - i, o = (w.off[i] ?? 0) * (1 - f) + (w.off[i + 1] ?? 0) * f
  return {u: w.from.u + (w.to.u - w.from.u) * k + o, y: w.from.y + (w.to.y - w.from.y) * k + Math.sin(Math.PI * clamp(k)) * (0.25 + w.to.y * 0.25), v: w.from.v + (w.to.v - w.from.v) * k}
}

type Met = 'wall' | 'ground' | 'over' | 'stop' | 'post' | 'net'
/** the ball's flight and roll for one small step; returns what it met */
function fly(s: KickS, dt: number): Met[] {
  const b = s.ball, out: Met[] = []
  if (!b.live) return out
  if (b.way) {
    // flown as drawn until it is there; from then on it is a loose ball like any other
    const w = b.way, k0 = (b.p.v - w.from.v) / (w.to.v - w.from.v), k1 = k0 + dt / w.T
    const q = wayAt(w, Math.min(1, k1)), was = b.p
    if (k1 < 1) { b.vel = {u: (q.u - was.u) / dt, y: (q.y - was.y) / dt, v: (q.v - was.v) / dt}; b.p = q; b.roll += Math.hypot(b.vel.u, b.vel.v) * dt / KICK3.r; b.trail.push({...q}); if (b.trail.length > 10) b.trail.shift(); return out }
    b.way = null; b.vel.v = (w.to.v - w.from.v) / w.T
  }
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
  if (b.vel.v > 0 && b.p.v + KICK3.r >= KICK3.backV && pv + KICK3.r < KICK3.backV + 0.3) {
    if (b.p.y - KICK3.r > KICK3.wallH) out.push('over')
    else { b.p.v = KICK3.backV - KICK3.r; b.vel.v = -b.vel.v * KICK3.wallBounce; b.vel.u *= 0.8; b.vel.y *= 0.7; b.spin *= -0.4; out.push('wall') }
  }
  // the goal mouth: between the jackets and under the bar it is in; a jacket turns it away
  if (pv < KICK3.goalV && b.p.v >= KICK3.goalV) {
    const au = Math.abs(b.p.u)
    if (au < KICK3.postU - 0.15 && b.p.y < KICK3.barY) out.push('net')
    else if (au < KICK3.postU + 0.15 && b.p.y < 0.5) { b.vel.v = -Math.abs(b.vel.v) * 0.4; out.push('post') }
  }
  if (b.p.u < -9 || b.p.u > 9 || b.p.v > 14 || b.p.v < -4) out.push('over')
  if (b.p.v > 2 || b.since < 0.5) { b.trail.push({...b.p}); if (b.trail.length > 10) b.trail.shift() }
  return out
}

/** the boy in goal between two balls: he shuffles, and leans to the corner you like (two in a row and he waits there) */
export const keeperAt = (s: Pick<KickS, 't' | 'hits' | 'lv' | 'seen'>): number => guessOf(s.seen) * (0.36 + 0.1 * s.lv) + Math.sin(s.t * (1.5 + 0.2 * s.lv)) * 0.32
/** the corner he expects: twice running he waits there, side-side-side he has read too (−1, 1, or 0: no idea) */
export function guessOf(seen: readonly number[]): number {
  const [a, b, c] = [seen[seen.length - 3], seen[seen.length - 2], seen[seen.length - 1]]
  if (c === undefined || b === undefined) return 0
  return b === c ? c : a === c ? b : 0
}
/** how fast he throws himself: quicker for every goal and on the last balls */
export const diveSpeed = (s: Pick<KickS, 'hits' | 'lv' | 'shots' | 'balls'>): number => KICK3.keeper.dive + 0.22 * s.hits + 0.4 * s.lv + (lateOn(s) ? 0.3 : 0)
function missed(s: KickS, ev: ActCue[]): void {
  s.streak = 0; s.log.push(false); ev.push('bounce')
  if (!s.call || s.call.at < s.kickT) call(s, 'miss')
  if (s.back < KICK3.his.turns) s.owed = 1
}
/** he takes his turn: a run-up, a look at the side he wants (a harder life: a look at the other one first), the strike */
function hisStep(s: KickS, dt: number): ActCue[] {
  const h = s.his!, H = KICK3.his, ev: ActCue[] = [], was = h.t
  h.t += dt
  if (s.lv >= 2 && was < H.runS * 0.7 && h.t >= H.runS * 0.7) h.look = h.side
  if (was < H.runS && h.t >= H.runS) ev.push('kick')
  if (!h.over && h.t >= H.runS + H.flyS) {
    h.over = true; h.saved = (h.dive ?? 0) === h.side
    if (h.saved) { s.balls++; say(s, 'you-saved'); call(s, 'keep', true); burst(s, 'spark', {u: h.side * 0.95, y: 0.8, v: KICK3.goalV}, 18); ev.push('crowd-roar') } else { say(s, 'he-scored'); call(s, 'beaten'); ev.push('gauge-down') }
  }
  if (h.t >= H.runS + H.flyS + H.doneS) { s.his = null; s.ball = restBall() }
  return ev
}
/** the dive at his kick: left, right or stay (−1, 1, 0). One go, any time before the ball is there */
export function dive(s: KickS, side: number): ActCue[] { const h = s.his; if (!h || h.over || h.dive !== null || h.t < KICK3.his.lookS) return []; h.dive = Math.sign(side); return ['step'] }

export function kickStep(s: KickS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  if (s.his) { s.stepIn = 0; return ev.concat(hisStep(s, dt)) }
  const near = !!s.swipe || typeof s.charge === 'number' || s.t - s.kickT < 0.7
  s.stepIn += clamp((near ? 1 : 0) - s.stepIn, -dt * 1.6, dt * 7)
  // he goes a heartbeat after the foot, and then only as fast as he can throw himself
  if (s.ball.live && s.keeperTo !== null) { if (s.t - s.kickT > KICK3.keeper.late) s.keeperU += clamp(s.keeperTo - s.keeperU, -diveSpeed(s) * dt, diveSpeed(s) * dt) }
  else s.keeperU += (keeperAt(s) - s.keeperU) * Math.min(1, dt * 5)
  const b = s.ball
  if (b.live) {
    b.since += dt
    const N = 4
    for (let k = 0; k < N && b.live; k++) {
      const met = fly(s, dt / N)
      for (const m of met) {
        if (m === 'wall') { burst(s, 'chalk', {u: b.p.u, y: b.p.y, v: KICK3.backV - 0.02}, 14); ev.push('bounce') }
        if (m === 'net' && !b.hitWall) {
          b.hitWall = true
          const saved = Math.abs(b.p.u - s.keeperU) < KICK3.keeper.reach && b.p.y < 1.5, same = guessOf(s.seen.slice(0, -1)) === s.seen[s.seen.length - 1]
          if (saved) { s.saved++; call(s, 'saved'); b.vel.v = -Math.abs(b.vel.v) * 0.35; b.vel.u += (b.p.u - s.keeperU) * 2; say(s, s.feints > 2 ? 'feint' : same ? 'same' : 'saved'); missed(s, ev) }
          else { say(s, s.fooled ? 'fooled' : s.hits >= 2 ? 'three' : 'goal'); s.hits++; s.streak++; s.best = Math.max(s.best, s.streak); s.lastHit = s.t; s.log.push(true); call(s, 'goal', true); burst(s, 'confetti', {u: b.p.u, y: b.p.y, v: KICK3.goalV + 0.5}, 60); ev.push('crowd-roar') }
        }
        if (m === 'post') { call(s, 'post'); ev.push('bounce') }
        if (m === 'over') { if (!b.hitWall) missed(s, ev); b.live = false }
      }
    }
    // the net takes a goal: it hangs there and drops
    if (b.hitWall && s.lastHit >= s.kickT && b.p.v > KICK3.goalV + 0.62 && b.vel.v > 0) { b.vel.v = -0.5; b.vel.u *= 0.15; b.vel.y = Math.min(0, b.vel.y) }
    // it comes back to him: stopped, or gone, or rolling about too long
    const still = Math.hypot(b.vel.u, b.vel.v, b.vel.y) < 0.08 && b.p.y <= KICK3.r + 0.01
    if (!b.live || b.since > KICK3.backS || (still && b.since > 0.6)) { if (!b.hitWall) missed(s, ev); s.ball = restBall(); s.keeperTo = null; s.fooled = false
      if (s.owed) { s.owed = 0; s.back++; const side = [-1, 1, 1, -1, 0][Math.floor(s.next() * 5) % 5]!; s.his = {t: 0, look: s.lv >= 2 ? -side : side, side, dive: null, over: false, saved: false}; say(s, 'my-turn') }
      else if (s.balls - s.shots === 1) say(s, 'last') }
  }
  if (!s.his && s.ball.rest && s.shots >= s.balls) { s.done = true; ev.push(kickStars(s) >= 2 ? 'crowd-roar' : 'objective') }
  return ev
}

/** the lens over the yard: how far behind the ball it stands, and how wide it opens (the goal fills half a phone's width) */
const lensAt = (tall: boolean) => ({v: tall ? -4.4 : -3.5, fov: 42})
/**
 * The line a finger drew, as the ball will fly it: how far it bows off the straight one at each ninth of the way, in
 * metres. Read through the lens, so the ball goes over the very glass the finger went over: near the foot a finger's
 * width is a hand of road, at the goal it is half a post, and half way up the glass is already most of the way there.
 */
export function drawnWay(path: readonly {x: number; y: number}[], toV: number = KICK3.goalV, aspect = 0.5): number[] {
  const a = path[0]!, z = path[path.length - 1]!, dy = a.y - z.y || 1e-6, lens = lensAt(aspect < 1), half = Math.tan((lens.fov * Math.PI) / 360) * aspect
  const near = KICK3.rest.v - lens.v, far = toV - lens.v, pts = path.map(q => { const k = clamp((a.y - q.y) / dy); return {k, o: q.x - (a.x + (z.x - a.x) * k)} })
  const out: number[] = []
  for (let i = 0; i <= 8; i++) {
    const d = near + ((far - near) * i) / 8, k = (1 / near - 1 / d) / (1 / near - 1 / far); let sum = 0, w = 0
    for (const q of pts) { const g = Math.exp(-(((q.k - k) * 9) ** 2)); sum += q.o * g; w += g }
    out.push(i === 0 || i === 8 ? 0 : clamp(w > 0.02 ? (sum / w) * 2 * d * half : 0, -KICK3.bend, KICK3.bend))
  }
  return out
}
/** a finger on the glass: down holds the start, the line follows it, up is the kick. While he shoots at you, a swipe is your dive */
export function kickInput(s: KickS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aim: L3 | null; aspect?: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.swipe = {from: i.p, t: i.t, path: [i.p]}; s.aim = s.his ? null : i.aim; s.power = null; s.draw = null; return [] }
  if (!s.swipe) return []
  if (s.his) { if (i.k === 'up') { // a swipe either way, or a tap on the side he goes to (the middle: he stays)
    const dx = i.p.x - s.swipe.from.x, far = Math.abs(dx) >= 0.05, side = i.p.x < 0.36 ? -1 : i.p.x > 0.64 ? 1 : 0; s.swipe = null; return dive(s, far ? dx : side) } return [] }
  const sw = s.swipe
  sw.path.push(i.p); if (sw.path.length > 90) sw.path.splice(1, 1)
  const len = Math.hypot(i.p.x - sw.from.x, i.p.y - sw.from.y), secs = Math.max(0.05, (i.t - sw.t) / 1000), up = i.p.y - sw.from.y < -0.02
  const off = len >= 0.05 && up ? drawnWay(sw.path, i.aim?.v ?? KICK3.goalV, i.aspect ?? 0.5) : null
  if (i.k === 'move') { s.aim = i.aim; s.draw = off && i.aim ? {aim: i.aim, off} : null; return [] }
  s.swipe = null; s.draw = null; s.aim = null
  if (len < 0.05 || !up || !i.aim) { s.power = null; return [] }
  const raw = clamp(len / secs / KICK3.fullSwipe)
  // a drawn ball goes where it was drawn: quicker is harder, never higher
  return off ? strike(s, i.aim, 0.42 + 0.4 * raw, 0, off) : strike(s, i.aim, raw, 0)
}

/** the tap way: past him it is a feint and the far corner, the ball drawn for him */
export function kickTap(s: KickS): ActCue[] {
  if (s.done) return []
  if (s.his) { s.assist = true; return dive(s, s.his.look) }
  if (!s.ball.rest) return []
  s.assist = true
  const u = s.keeperU > 0 ? -1.08 : 1.08, d = u > 0 ? -1 : 1
  return strike(s, {u, y: 0.5, v: KICK3.goalV}, 0.6, 0, [0, 0.5, 0.9, 1.1, 1.05, 0.85, 0.55, 0.25, 0].map(x => x * d))
}

/** U35 · Aim: a step across (−1.2 … 1.2 m), round and back */
export function kickAim(s: KickS): ActCue[] { if (s.done || !s.ball.rest) return []; const a = Math.round(((s.uAim ?? 0) + 0.4) * 10) / 10; s.uAim = a > 1.2 ? -1.2 : a; return ['tick'] }
/** U35 · the power while it is held: rises and falls (0 … 1) */
export const kickCharge = (s: Pick<KickS, 'charge' | 't'>): number => (s.charge == null ? 0 : 0.5 - 0.5 * Math.cos((Math.PI * (s.t - s.charge)) / 0.9))
/** U35 · Hold and release: the hold charges, the release strikes at the aim with that power */
export function kickHold(s: KickS, on: boolean): ActCue[] {
  if (s.done || s.his || !s.ball.rest) { s.charge = null; return [] }
  if (on) { s.charge = s.t; return [] }
  if (s.charge === null || s.charge === undefined) return []
  const p = kickCharge(s); s.charge = null
  return strike(s, {u: s.uAim ?? 0, y: 0.5, v: KICK3.goalV}, p, 0)
}

export const kickStars = (s: KickS): Stars => { const at = KICK3.starsAt, n = s.hits; return capped(s, (n >= at[2] ? 3 : n >= at[1] ? 2 : n >= at[0] ? 1 : 0) as Stars) }

/** the flags its card wrote (the same keys: the story reads them) */
const kickFlags = (s: KickS): Record<string, string | number | boolean> => ({'script:KID:street': s.hits >= 3 ? 'won' : s.hits >= 1 ? 'close' : 'lost', 'script:KID:street-goals': s.hits})

/** the hero's body: the kick (the captured kick plays once a strike), the look down at the ball, the joy of a hit */
export function kickHero(s: KickS): ArenaActor {
  const h = s.his
  if (h) {
    // in goal himself: on his toes, then thrown to the side he chose
    const k = h.dive === null ? 0 : clamp((h.t - KICK3.his.runS * 0.8) / 0.45)
    return {at: {u: (h.dive ?? 0) * 0.45 * k, y: 0, v: KICK3.goalV - 0.25}, face: Math.PI, pose: {speed: 0, crouch: 0.35 * (1 - k), dive: (h.dive ?? 0) * k, gesture: k > 0 ? 'cheer' : 'hold', joy: h.saved ? 1 : 0.5, mood: h.over ? (h.saved ? 'laugh' : 'worried') : 'neutral'}}
  }
  const since = s.t - s.kickT, joy = s.t - s.lastHit < 1.2
  const off = 1 - s.stepIn, going = off > 0.02 && off < 0.98
  return {at: {u: -0.18 * off, y: 0, v: -0.5 * off}, face: -0.3 * off, pose: {speed: going ? 1.6 : 0, celebrate: s.done && s.hits >= KICK3.starsAt[1], gesture: since < 0.55 ? 'kick' : joy && s.streak >= 3 ? 'cheer' : null, lookDown: s.ball.rest ? 0.35 : 0, joy: joy ? 1 : 0.5, mood: joy ? 'smile' : 'neutral', crouch: s.swipe ? 0.15 : 0}}
}

/** the ball he hits at you: still while he runs up, then to the side he chose */
export function hisBall(s: KickS): L3 {
  const h = s.his!, k = clamp((h.t - KICK3.his.runS) / KICK3.his.flyS), out = h.over && h.saved ? clamp((h.t - KICK3.his.runS - KICK3.his.flyS) / 0.8) : 0
  return {u: KICK3.rest.u * (1 - k) + h.side * 1 * k, y: KICK3.r + Math.sin(k * Math.PI) * 0.35 + 0.45 * k * (1 - out), v: KICK3.rest.v + (KICK3.goalV - 0.3 - KICK3.rest.v) * k - 4 * out}
}

export const KICK_DEF: Act3dDef<KickS> = {
  kind: 'kick',
  start: o => kickStart({seed: o.seed, level: o.level, act: o.act}),
  step: kickStep,
  input: kickInput,
  tap: kickTap,
  stars: kickStars,
  result: s => { const st = kickStars(s); return resultOf(st, kickFlags(s)) },
  say: s => (s.bark && s.t - s.bark.at < 2.4 ? {key: s.bark.key, who: 'mate'} : null),
  words: s => ({goal: s.his ? 'story.act3d.kick.goal.dive' : `story.act3d.kick.goal.goal${lateOn(s) && !s.done ? '.late' : ''}`, hint: 'story.act3d.kick.hint.goal'}),
  meter: s => clamp(s.hits / KICK3.starsAt[2]),
  plane: kickPlane,
  score: s => s.hits,
  scene: s => ({k: 'kick', wall: {v: KICK3.backV, w: KICK3.wallW, h: KICK3.wallH}, posts: [{u: -KICK3.postU, y: 0, v: KICK3.goalV}, {u: KICK3.postU, y: 0, v: KICK3.goalV}],
    ball: s.his ? hisBall(s) : {...s.ball.p}, roll: s.his ? s.his.t * 14 : s.ball.roll, spin: s.ball.spin,
    path: s.draw ? Array.from({length: 24}, (_, i) => wayAt({off: s.draw!.off, from: s.ball.p, to: s.draw!.aim}, ((i + 1) / 24) ** 1.6)) : [], trail: s.ball.trail.map(p => ({...p})), aim: s.aim, power: s.power,
    bulge: s.lastHit >= s.kickT && s.t - s.lastHit < 0.9 ? {u: s.ball.p.u, y: s.ball.p.y, k: Math.exp(-(s.t - s.lastHit) * 4) * Math.abs(Math.cos((s.t - s.lastHit) * 7))} : null,
    keeper: {u: s.keeperU, y: 0, v: KICK3.goalV + 0.4}}),
  hero: kickHero,
  // the boy in goal is the mate: the street's own body plays him
  cast: s => {
    if (s.his) {
      // he runs at the ball; his eyes and his shoulder give the side away
      const h = s.his, k = clamp(h.t / KICK3.his.runS), hit = h.t - KICK3.his.runS
      return [{who: 'mate', at: {u: h.t < KICK3.his.runS ? -h.look * 0.5 * (1 - k) : 0, y: 0, v: -1.7 + 2 * k}, face: h.t > KICK3.his.lookS ? -h.look * 0.42 : 0, pose: {speed: hit < 0 ? 2.4 : 0, gesture: hit >= 0 && hit < 0.5 ? 'kick' : h.over && !h.saved ? 'cheer' : null, lean: -h.look * 0.18, mood: h.over ? (h.saved ? 'surprised' : 'laugh') : 'proud'}}]
    }
    const d = s.ball.live && s.keeperTo !== null && s.t - s.kickT > KICK3.keeper.late ? clamp(Math.abs(s.keeperU) / 0.9) * Math.sign(s.keeperU) : 0
    return [{who: 'mate', at: {u: s.keeperU - 0.6 * d, y: 0, v: KICK3.goalV + 0.4}, face: Math.PI, pose: {speed: d ? 0 : Math.abs(Math.cos(s.t * 1.7)) * 1.2, crouch: d ? 0 : 0.35, dive: d, gesture: d ? 'cheer' : 'hold', mood: s.fooled && s.ball.live ? 'surprised' : 'proud'}}]
  },
  cam: (s, aspect) => {
    const tall = aspect < 1, lens = lensAt(tall)
    // the last ball is played: round in front of him, his face is the picture
    if (s.done) return {at: {u: 0.75, y: 1.35, v: KICK3.rest.v + 3.2}, look: {u: KICK3.rest.u - 0.62, y: 1.0, v: KICK3.rest.v - 0.8}, fov: tall ? 50 : 38, rate: 2.4}
    return {at: {u: tall ? 0.7 : 1.15, y: tall ? 2.3 : 1.85, v: lens.v}, look: {u: tall ? -0.07 : 0, y: tall ? 0.62 : 1.1, v: 6.2}, fov: lens.fov, rate: 7}
  },
}
export const kickFx = fxAlive


