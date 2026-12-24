/**
 * LIFE · the acts in the street — ONE TOUCH (penalty-wall; mini-games wave 7): two of them, one ball, one brick wall. You hit
 * it, it comes back, he hits it, it comes back. One touch each, and whoever cannot send it back gives the other a line of
 * chalk on the wall. First to five. The finger is his foot: when the ball is at it, FLICK, and the ball leaves the way the
 * finger went. Everything else is geometry: a wide angle comes back wide, and he has to run for it.
 *
 * One chalk square is drawn on the bricks. The ball that finds it is a line by itself, and the square is drawn again.
 * Built on the wall game every schoolyard has (it has a dozen names and one rule: one touch).
 */
import type {ActCue} from '../acts/acts'
import {glassOf, touchOn} from './project'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaCam, type L3, type Stars} from './types'

export const RALLY = {
  wallV: 7.2, wallU: 3.6, wallH: 2.9, feetV: 1.15, uMax: 1.75, to: 5, limitS: 95,
  /** the ball's pace off the foot, what each exchange adds, and the most there is */
  pace: 8.2, add: 0.42, most: 13.5, /** how much of it the wall gives back */ back: 0.62, /** how much of the angle */ angle: 0.62,
  /** a flick counts from this long before the ball is there until this long after */
  early: 0.55, late: 0.27, sweet: 0.12, half: 0.32, his: 1.2, mine: 5.2, reach: 0.55,
} as const
type Leg = {from: L3; wall: L3; to: number; t: number; out: number; all: number; mine: boolean; wide: boolean; hit: boolean}
export type RallyS = Act3dState & {kind: 'rally'; phase: 'serve' | 'fly' | 'point' | 'end'; pt: number; leg: Leg | null; me: {u: number; run: number}; him: {u: number; run: number}
  mine: number; his: number; squares: number; n: number; longest: number; square: {u: number; y: number; pop: number}; draw: {x: number; y: number; t: number; path: {x: number; y: number}[]} | null; asked: {u: number; q: number; hard: number} | null
  kickAt: number; hisAt: number; call: ActCall | null; bark: {key: string; at: number} | null; ball: L3; roll: number; thud: {u: number; y: number; at: number} | null; good: number; next: () => number}

export function rallyStart(o: {act: RallyS['act']; seed: number; level: number}): RallyS {
  const next = seeded(o.seed)
  const s: RallyS = {act: o.act, kind: 'rally', t: 0, done: false, lv: o.level, limit: RALLY.limitS, assist: false, fx: [], seed: o.seed, phase: 'serve', pt: 0, leg: null, me: {u: -0.3, run: 0}, him: {u: 1.35, run: 0},
    mine: 0, his: 0, squares: 0, n: 0, longest: 0, square: {u: 0, y: 1.3, pop: 0}, draw: null, asked: null, kickAt: -9, hisAt: -9, call: null, bark: null, ball: {u: 0, y: 0.11, v: 0}, roll: 0, thud: null, good: 0, next}
  chalk(s); rest(s); s.bark = {key: say('hello'), at: 0}
  return s
}
const say = (k: string) => `story.act3d.rally.say.${k}`
const call = (s: RallyS, k: string, good: boolean) => { s.call = {key: `story.act3d.call.rally.${k}`, at: s.t, good} }
const go = (s: RallyS, p: RallyS['phase']) => { s.phase = p; s.pt = 0 }
const rest = (s: RallyS) => { s.ball = {u: s.me.u + 0.3, y: 0.11, v: RALLY.feetV + 0.42} }
/** the square is drawn again, somewhere it was not */
function chalk(s: RallyS): void { const was = s.square.u; let u = 0; do u = (s.next() * 2 - 1) * 2.5; while (Math.abs(u - was) < 1.1); s.square = {u, y: 1.1 + s.next() * 0.7, pop: 0} }
export const paceOf = (s: Pick<RallyS, 'n' | 'lv'>, hard = 0): number => Math.min(RALLY.most, RALLY.pace + RALLY.add * s.n + 0.35 * s.lv + 1.6 * hard)
/** where a ball struck from `u` at the wall's `w` comes back to: the angle it went in with, a little less of it, and the yard's fences keep it in */
export function comesBack(u: number, w: number): number {
  const d = RALLY.wallV - RALLY.feetV, x = w + (w - u) * RALLY.angle * (d / d), m = RALLY.uMax
  return Math.abs(x) > m ? Math.sign(x) * Math.max(0.2, 2 * m - Math.abs(x)) : x
}
/** the wall's point that sends it from `u` to `to` */
export const wallFor = (u: number, to: number): number => (to + u * RALLY.angle) / (1 + RALLY.angle)
function strike(s: RallyS, mine: boolean, w: number, hard: number): void {
  const from = {u: mine ? s.me.u + 0.3 : s.him.u + 0.3, y: 0.2, v: RALLY.feetV + 0.42}, pace = paceOf(s, hard), wide = Math.abs(w) > RALLY.wallU
  const wall = {u: w, y: clamp(0.75 + 0.5 * hard + 0.35 * s.next(), 0.6, 1.7), v: RALLY.wallV - 0.12}, out = Math.hypot(w - from.u, wall.v - from.v) / pace, to = comesBack(from.u, clamp(w, -RALLY.wallU, RALLY.wallU))
  s.leg = {from, wall, to, t: 0, out, all: out + Math.hypot(to - w, wall.v - from.v) / (pace * RALLY.back), mine: !mine, wide, hit: false}
  if (mine) s.kickAt = s.t; else s.hisAt = s.t
  s.n++; s.longest = Math.max(s.longest, s.n); s.asked = null; go(s, 'fly')
}
/** the ball on its way: a low arc to the bricks, and back over one bounce to a foot */
export function ballOn(l: Leg, t: number): L3 {
  if (t <= l.out) { const k = t / l.out; return {u: lerp(l.from.u, l.wall.u, k), y: lerp(l.from.y, l.wall.y, k) + 0.35 * Math.sin(Math.PI * k), v: lerp(l.from.v, l.wall.v, k)} }
  const k = (t - l.out) / (l.all - l.out), B = 0.6, y = k < B ? l.wall.y * (1 - (k / B) ** 2) + 0.11 : 0.11 + 0.42 * Math.sin(Math.PI * Math.min(1, (k - B) / (1.15 - B)))
  return {u: lerp(l.wall.u, l.to, k), y: Math.max(0.11, y), v: lerp(l.wall.v, l.from.v, k)}
}
/** how long until it is at a foot (negative: it is going past) */
export const dueIn = (s: Pick<RallyS, 'leg'>): number => (s.leg ? s.leg.all - s.leg.t : 9)
export const myBall = (s: Pick<RallyS, 'phase' | 'leg'>): boolean => s.phase === 'serve' || (s.phase === 'fly' && !!s.leg?.mine && !s.leg.wide)

function point(s: RallyS, mine: boolean, why: string, ev: ActCue[]): void {
  if (mine) s.mine++; else s.his++
  call(s, why, mine); ev.push(mine ? 'crowd-roar' : 'crowd-groan'); s.leg = s.leg && {...s.leg}
  s.bark = {key: say(mine ? (why === 'past' && s.mine === 2 ? 'wide' : s.mine >= RALLY.to - 1 ? 'nearly' : s.mine % 2 ? 'far' : 'far-2') : s.his >= RALLY.to - 1 ? 'one-more' : s.his % 2 ? 'mine' : 'mine-2'), at: s.t}
  go(s, 'point')
}
export function rallyStep(s: RallyS, dt0: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], l = s.leg
  // the first time it comes to him the world waits half a breath for his foot
  const dt = s.phase === 'fly' && l?.mine && s.n <= 2 && !s.asked && dueIn(s) < 0.45 ? dt0 * 0.45 : dt0
  s.t += dt; s.pt += dt; s.square.pop = Math.max(0, s.square.pop - dt * 1.8)
  const move = (p: {u: number; run: number}, to: number, speed: number) => { const was = p.u; p.u += clamp(to - p.u, -speed * dt, speed * dt); p.run = (p.u - was) / Math.max(1e-4, dt) }
  if (s.phase === 'serve') { s.limit += dt; move(s.me, -0.3, 2); move(s.him, 1.35, 2); rest(s); if (s.asked) { strike(s, true, s.asked.u, s.asked.hard); ev.push('kick') } return ev }
  if (s.phase === 'fly' && l) {
    const was = l.t; l.t += dt; s.ball = ballOn(l, l.t)
    // whoever it is coming to runs for it; the other gets out of his way
    const mark = l.to - 0.3
    move(s.me, l.mine ? mark : clamp(mark > 0 ? mark - 1.5 : mark + 1.5, -RALLY.uMax, RALLY.uMax), l.mine ? RALLY.mine : 2.4)
    move(s.him, l.mine ? clamp(mark > 0 ? mark - 1.5 : mark + 1.5, -RALLY.uMax, RALLY.uMax) : was > 0.16 ? mark : s.him.u, l.mine ? 2.2 : RALLY.his + 0.22 * s.lv + 0.06 * s.n)
    if (was < l.out && l.t >= l.out) {
      if (l.wide) { ev.push('bounce'); point(s, l.mine, 'wide', ev); return ev }
      burst(s, 'chalk', l.wall, 12); ev.push('bounce'); s.thud = {u: l.wall.u, y: l.wall.y, at: s.t}
      if (Math.abs(l.wall.u - s.square.u) < RALLY.half + (l.mine ? 0.04 : 0.05)) { l.hit = true; s.square.pop = 1; burst(s, 'spark', {u: s.square.u, y: s.square.y, v: RALLY.wallV - 0.1}, 22); if (l.mine) { s.his++; call(s, 'his-square', false); ev.push('objective'); s.bark = {key: say(['square', 'square-2', 'square-3'][(s.his - 1) % 3]!), at: s.t} } else { s.squares++; s.mine++; call(s, 'square', true); ev.push('clap', 'sticker') } chalk(s); if (s.mine >= RALLY.to || s.his >= RALLY.to) { finish(s, ev); return ev } }
    }
    if (l.mine) { if (s.asked && dueIn(s) <= RALLY.sweet * 0.4) { s.good += s.asked.q; ev.push('kick'); strike(s, true, s.asked.u, s.asked.hard) } else if (dueIn(s) < -RALLY.late) point(s, false, 'late', ev) }
    else if (l.t >= l.all) {
      if (Math.abs(s.him.u - mark) > RALLY.reach) point(s, true, 'past', ev)
      else {
        // he looks where the other one is not. The longer it goes on, the likelier he is to want too much
        const greedy = s.n > 7 && s.next() < 0.1 + 0.02 * (s.n - 7), side = s.me.u > 0 ? -1 : 1, to = side * (0.35 + (1.1 + 0.2 * s.lv) * s.next())
        ev.push('kick'); strike(s, false, greedy ? side * (RALLY.wallU + 0.5) : s.n > 2 && s.next() < 0.5 + 0.07 * s.lv ? s.square.u + (s.next() - 0.5) * (1.7 - 0.25 * s.lv) : wallFor(s.him.u + 0.3, to), 0.2 * s.next())
      }
    }
    return ev
  }
  if (s.phase === 'point') {
    // the ball nobody reached rolls away behind them
    s.ball = {u: s.ball.u + (s.leg ? Math.sign(s.leg.to - s.leg.wall.u) * 0.6 : 0) * dt, y: Math.max(0.11, s.ball.y - 1.6 * dt), v: s.ball.v - 2.6 * dt * Math.max(0, 1 - s.pt)}
    move(s.me, -0.3, 1.6); move(s.him, 1.35, 1.6)
    if (s.pt > 1.5) { if (s.mine >= RALLY.to || s.his >= RALLY.to || (s.t > s.limit && s.mine !== s.his)) finish(s, ev); else { s.leg = null; s.n = 0; s.asked = null; go(s, 'serve') } }
    return ev
  }
  // the last ball comes down off the bricks while they walk up to each other
  if (s.phase === 'end') s.ball = {...s.ball, y: Math.max(0.11, s.ball.y - 3 * dt), v: s.ball.v - 1.5 * dt * Math.max(0, 1 - s.pt)}
  if (s.phase === 'end' && s.pt > 1.5) { s.done = true; ev.push(s.mine > s.his ? 'crowd-roar' : 'objective') }
  return ev
}
function finish(s: RallyS, ev: ActCue[]): void { const won = s.mine > s.his; call(s, won ? 'won' : 'lost', won); s.bark = {key: say(won ? 'won' : 'lost'), at: s.t}; if (won) burst(s, 'confetti', {u: s.me.u, y: 1.9, v: RALLY.feetV}, 30); ev.push('whistle'); go(s, 'end') }

/** the flick: `w` is where on the wall it goes. Early is kept until the ball is there; right on it is hit cleanest */
export function flick(s: RallyS, w: number, hard: number): ActCue[] {
  if (s.done || !myBall(s) || s.asked) return []
  if (s.phase === 'serve') { s.asked = {u: clamp(w, -RALLY.wallU + 0.1, RALLY.wallU - 0.1), q: 1, hard: hard * 0.5}; return ['step'] }
  const d = dueIn(s); if (d > RALLY.early || (s.leg && s.leg.t < s.leg.out)) return []
  const q = Math.abs(d) <= RALLY.sweet ? 1 : clamp(1 - (Math.abs(d) - RALLY.sweet) / 0.5)
  // a hurried foot pulls it back to the middle, where he is
  s.asked = {u: lerp(s.me.u * 0.3 + w * 0.7, w, q), q, hard: hard * (0.4 + 0.6 * q)}; return q === 1 ? ['tick'] : ['step']
}
/** where on the wall the way of a finger points: out from the ball, through the lens */
export function wallOf(s: RallyS, from: {x: number; y: number}, to: {x: number; y: number}, aspect: number): number {
  const cam = rallyCam(s, aspect), b = glassOf(cam, aspect, {u: s.phase === 'serve' ? s.ball.u : (s.leg?.to ?? 0), y: 0.2, v: RALLY.feetV + 0.42}), w = glassOf(cam, aspect, {u: 0, y: 1.2, v: RALLY.wallV}), dy = Math.max(0.02, from.y - to.y)
  const p = touchOn(cam, aspect, b.x + ((to.x - from.x) / dy) * (b.y - w.y), w.y, {n: {u: 0, y: 0, v: 1}, d: RALLY.wallV})
  return clamp(p?.u ?? 0, -5, 5)
}
export function rallyInput(s: RallyS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.draw = {...i.p, t: i.t, path: [i.p]}; return [] }
  const d = s.draw; if (!d) return []
  d.path.push(i.p); if (d.path.length > 40) d.path.splice(1, 1)
  const up = d.y - i.p.y, len = Math.hypot(i.p.x - d.x, up)
  // the flick is read as it leaves, not when the finger lifts: the foot must not wait for a hand
  if (up > 0.03 && (len > 0.13 || i.k === 'up')) { s.draw = null; return flick(s, wallOf(s, d, i.p, i.aspect ?? 0.5), clamp((len / Math.max(0.05, (i.t - d.t) / 1000) - 0.6) / 1.8)) }
  if (i.k === 'up') s.draw = null
  else if (i.t - d.t > 320 && len < 0.06) { d.x = i.p.x; d.y = i.p.y; d.t = i.t; d.path = [i.p] }
  return []
}
/** to one side by a button: left, straight, right */
export const rallySide = (s: RallyS, side: number): ActCue[] => flick(s, clamp((s.phase === 'serve' ? s.ball.u : (s.leg?.to ?? 0)) * 0.4 + side * 2.3, -3.2, 3.2), 0.35)
/** the tap way: when the ball is there, away from him */
export function rallyTap(s: RallyS): ActCue[] {
  if (!myBall(s) || (s.phase === 'fly' && dueIn(s) > 0.3)) return []
  s.assist = true; return rallySide(s, s.him.u > s.me.u ? -0.7 : 0.7)
}
export const rallyStars = (s: RallyS): Stars => capped(s, (s.mine > s.his ? (s.his <= 2 ? 3 : 2) : s.mine >= 2 ? 1 : 0) as Stars)
export function rallyCam(s: RallyS, aspect: number): ArenaCam {
  const tall = aspect < 1, u = clamp((s.me.u + s.him.u) / 2, -1, 1) * 0.42
  return tall ? {at: {u, y: 2.55, v: -5.2}, look: {u: u * 0.7, y: 1.0, v: 5}, fov: 56, rate: 5} : {at: {u: u + 0.3, y: 2.3, v: -4.6}, look: {u: u * 0.6, y: 1.05, v: 5}, fov: 42, rate: 5}
}
/** at the end they walk up to each other, side by side */
const endU = (s: RallyS, u: number, side: number) => (s.phase === 'end' ? u + (side * 0.42 - u) * clamp(s.pt / 0.9) : u)
const recent = (s: RallyS, at: number, secs: number) => s.t - at >= 0 && s.t - at < secs

export const RALLY_DEF: Act3dDef<RallyS> = {
  kind: 'rally', start: o => rallyStart(o), step: rallyStep, input: rallyInput, tap: rallyTap, stars: rallyStars,
  result: s => resultOf(rallyStars(s), {'script:wall:squares': Math.min(3, s.squares), 'act:wall:won': s.mine > s.his, 'act:wall:longest': s.longest}),
  words: s => ({goal: `story.act3d.rally.goal.${s.phase === 'end' ? 'done' : s.phase === 'serve' ? 'serve' : s.phase === 'point' ? 'point' : s.leg?.mine ? 'mine' : 'his'}`, hint: 'story.act3d.rally.hint'}),
  say: s => (s.bark && !s.draw && s.t - s.bark.at < 2.2 ? {key: s.bark.key, who: 'mate'} : null),
  meter: s => clamp(Math.max(s.mine, s.his) / RALLY.to), plane: () => null, score: s => s.mine,
  scene: s => ({k: 'rally', ball: {...s.ball}, due: s.phase === 'fly' && s.leg && !s.leg.wide && s.leg.t > s.leg.out * 0.6 ? {u: s.leg.to, k: clamp(dueIn(s) / 0.9), mine: s.leg.mine, now: s.leg.mine && dueIn(s) <= RALLY.early * 0.6} : s.phase === 'serve' ? {u: s.ball.u, k: 0, mine: true, now: true} : null,
    square: {...s.square}, tally: [s.mine, s.his], thud: s.thud ? {u: s.thud.u, y: s.thud.y, k: clamp(1 - (s.t - s.thud.at) / 0.5)} : null}),
  hero: s => { const end = s.phase === 'end', won = s.mine > s.his, hit = recent(s, s.kickAt, 0.5), run = Math.abs(s.me.run)
    return {at: {u: endU(s, s.me.u, s.me.u <= s.him.u ? -1 : 1), y: 0, v: RALLY.feetV}, face: end ? Math.PI * (s.me.u <= s.him.u ? -0.93 : 0.93) : clamp(-s.me.run * 0.3, -1.15, 1.15) * (hit ? 0 : 1), pose: {speed: hit ? 0 : Math.min(3.2, run), crouch: !hit && run < 0.4 && s.phase === 'fly' ? 0.22 : 0, effort: 0.4, gesture: hit ? 'kick' : null, lookDown: s.phase === 'serve' ? 0.3 : 0, celebrate: end && won && s.pt > 0.2, mood: end ? (won ? 'laugh' : 'worried') : s.phase === 'point' ? (s.call?.good ? 'smile' : 'surprised') : 'neutral'}} },
  cast: s => { const end = s.phase === 'end', won = s.mine > s.his, hit = recent(s, s.hisAt, 0.5), run = Math.abs(s.him.run)
    return [{who: 'mate', at: {u: endU(s, s.him.u, s.me.u <= s.him.u ? 1 : -1), y: 0, v: RALLY.feetV + 0.1 - (s.leg?.mine ? 1 : -0.15) * 0.75 * Math.exp(-(((s.him.u - s.me.u) / 0.65) ** 2))}, face: end ? Math.PI * (s.me.u <= s.him.u ? 0.9 : -0.9) : clamp(-s.him.run * 0.3, -1.15, 1.15) * (hit ? 0 : 1), pose: {speed: hit ? 0 : Math.min(3, run), crouch: !hit && run < 0.4 && s.phase === 'fly' ? 0.22 : 0, effort: 0.4, gesture: hit ? 'kick' : null, celebrate: end && !won, mood: end ? (won ? 'worried' : 'laugh') : s.phase === 'point' && !s.call?.good ? 'laugh' : 'neutral'}}] },
  cam: (s, aspect) => (s.phase === 'end' ? {at: {u: 0.5, y: 1.4, v: RALLY.feetV - 4.2}, look: {u: 0, y: 1.0, v: RALLY.feetV}, fov: aspect < 1 ? 50 : 38, rate: 2.6} : rallyCam(s, aspect)),
}
