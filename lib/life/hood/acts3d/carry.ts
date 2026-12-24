/**
 * LIFE · the acts in the street — THE CARRY (shirt-rescue): the rescued shirts go to the stall in a stack of crates
 * in his arms, down the pavement. Hold to walk, let go to stop; the stack leans with every step, the kerb jolts it, the
 * wet patch slides it, somebody crosses in front, and in the last seconds the wind gets up. Slide the finger to bring
 * his hands under the lean (or tilt the phone). Lean too far and the top crate goes. Everything on the stall is a star.
 * The man of the stall stands at its corner and talks him home: the kerb, the wet stone, and what a fallen crate is worth.
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, closing, resultOf, seeded, type Act3dDef, type Act3dState, type Stars} from './types'

export type CarryS = Act3dState & {kind: 'carry'
  v: number; speed: number; walking: boolean; tilt: number; spin: number; hands: number; grab: number | null
  crates: number; start: number; dropped: number; stepAt: number; steps: number; kerbsHit: boolean[]; bumped: boolean; arrived: boolean; wind: number; /** when the last crate went */ fellAt: number; next: () => number}
/** metres, seconds; `tip`: how fast a lean grows on its own (a stack is unstable); `fall`: the lean that loses a crate */
export const CARRY = {route: 16, walk: 1.5, limitS: 38, tip: 2.4, damp: 1.4, hands: 7.5, fall: 0.62, stepM: 0.62, stepKick: 0.32, kerbs: [4.5, 11] as const, puddle: {v: 7, len: 1.8}, walker: {v: 13, t0: 9, speed: 1.6}, crates: 4, /** the man of the stall, at its near corner */ man: {u: 0.3, v: 17.1}} as const

export function carryStart(o: {seed: number; level: number; act: CarryS['act']}): CarryS {
  const n = CARRY.crates + (o.level >= 2 ? 1 : 0)
  return {act: o.act, kind: 'carry', t: 0, done: false, lv: o.level, limit: CARRY.limitS, assist: false, fx: [], seed: o.seed,
    v: 0, speed: 0, walking: false, tilt: 0, spin: 0, hands: 0, grab: null, crates: n, start: n, dropped: 0, stepAt: 0, steps: 0, kerbsHit: CARRY.kerbs.map(() => false), bumped: false, arrived: false, wind: 0, fellAt: -9, next: seeded(o.seed)}
}

/** where the one who crosses is (u), while he crosses (from the shop door to the kerb and back) */
export const walkerAt = (t: number): number | null => { const k = t - CARRY.walker.t0; if (k < 0 || k > 6) return null; return -2.6 + (k / 6) * 5.2 }
/** the wind in the last seconds: a lean that comes and goes, stronger on a harder life */
export const windOf = (s: Pick<CarryS, 't' | 'limit' | 'lv'>): number => (closing(s) ? Math.sin(s.t * 0.9) * (0.9 + 0.3 * s.lv) : 0)

export function carryStep(s: CarryS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  // walking: up to pace while held (or always, on the tap way), down to a stop when he lets go
  const want = s.walking || s.assist ? CARRY.walk * (s.assist ? 0.8 : 1) : 0
  s.speed += (want - s.speed) * Math.min(1, dt * 3)
  s.v = Math.min(CARRY.route, s.v + s.speed * dt)
  // each step jolts the stack, side to side (seeded, so it is the same walk again)
  if (s.v - s.stepAt >= CARRY.stepM) { s.stepAt = s.v; s.steps++; s.spin += (s.steps % 2 ? 1 : -1) * CARRY.stepKick * (0.6 + 0.8 * s.next()) * (s.speed / CARRY.walk) }
  CARRY.kerbs.forEach((k, i) => { if (!s.kerbsHit[i] && s.v >= k) { s.kerbsHit[i] = true; s.spin += (s.next() < 0.5 ? -1 : 1) * (0.9 + 0.2 * s.lv); burst(s, 'dust', {u: 0, y: 0.05, v: k}, 8); ev.push('bounce') } })
  // the wet patch: the feet slide, the stack drifts the way it already leans
  const wet = s.v > CARRY.puddle.v && s.v < CARRY.puddle.v + CARRY.puddle.len && s.speed > 0.3
  if (wet) s.spin += Math.sign(s.tilt || 1) * 0.9 * dt * (s.speed / CARRY.walk)
  // somebody crosses: walking into him knocks the stack; stopping lets him by
  const w = walkerAt(s.t)
  if (!s.bumped && w !== null && Math.abs(w) < 0.7 && Math.abs(s.v - CARRY.walker.v) < 0.8 && s.speed > 0.2) { s.bumped = true; s.spin += 1.6 * Math.sign(w || 1); s.speed = 0; ev.push('bounce') }
  s.wind = windOf(s)
  // the lean: it grows on its own, the hands push back under it, the stack damps a little
  const under = s.assist ? clamp(s.tilt * 2.5 + s.spin * 0.8, -1, 1) : s.hands
  const acc = CARRY.tip * Math.sin(s.tilt) + s.wind * 0.8 - CARRY.hands * 0.4 * under - CARRY.damp * s.spin
  s.spin += acc * dt * (s.crates > 2 ? 1 : 0.7)
  s.tilt += s.spin * dt
  // too far: the top crate goes, the rest comes back upright under him
  if (Math.abs(s.tilt) > CARRY.fall) {
    burst(s, 'dust', {u: Math.sign(s.tilt) * 0.9, y: 0.05, v: s.v + 0.4}, 14)
    s.crates--; s.dropped++; s.fellAt = s.t; s.tilt = 0.12 * Math.sign(s.tilt); s.spin = 0; ev.push('gauge-down')
    if (s.crates <= 0) { s.done = true; return [...ev, 'objective'] }
  }
  if (s.v >= CARRY.route && !s.arrived) { s.arrived = true; s.done = true; burst(s, 'confetti', {u: 0, y: 1.4, v: CARRY.route + 0.5}, 20); ev.push('keep', 'crowd-roar') }
  if (s.t >= s.limit && !s.done) { s.done = true; ev.push('objective') }
  return ev
}

/** a finger down walks him; sliding it sideways brings his hands under the lean (the tilt of the phone does the same) */
export function carryInput(s: CarryS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.walking = true; s.grab = i.p.x; return ['step'] }
  if (i.k === 'up') { s.walking = false; s.grab = null; s.hands = 0; return [] }
  if (s.grab !== null) s.hands = clamp((i.p.x - s.grab) * 4, -1, 1)
  return []
}
/** the phone itself, tilted (degrees left/right): the same as the finger's slide */
export const carryTilt = (s: CarryS, gamma: number): void => { if (!s.done && s.grab === null) s.hands = clamp(gamma / 25, -1, 1) }
/** the tap way: he walks on his own and steadies the stack himself; a tap gives a steadying hand */
export function carryTap(s: CarryS): ActCue[] { if (s.done) return []; s.assist = true; s.tilt *= 0.3; s.spin *= 0.2; return ['step'] }

export const carryStars = (s: CarryS): Stars => !s.arrived ? 0 : capped(s, (s.crates >= s.start ? 3 : s.crates >= s.start - 1 ? 2 : 1) as Stars)

/** what the man of the stall calls out now: the crate that went, then what is under his feet next, then the last steps */
export const homeWord = (s: CarryS): 'fall' | 'kerb' | 'wet' | 'home' | null => (s.t - s.fellAt < 2.8 ? 'fall' : CARRY.kerbs.some(k => s.v > k - 2 && s.v < k + 0.4) ? 'kerb' : s.v > CARRY.puddle.v - 1.5 && s.v < CARRY.puddle.v + 0.8 ? 'wet' : s.v > CARRY.route - 2.6 ? 'home' : null)

export const CARRY_DEF: Act3dDef<CarryS> = {
  kind: 'carry',
  start: o => carryStart({seed: o.seed, level: o.level, act: o.act}),
  step: carryStep,
  input: carryInput,
  tap: carryTap,
  stars: carryStars,
  result: s => { const st = carryStars(s); return resultOf(st, {'script:shirt:rescued': st >= 2 ? 'saved' : 'faded'}) },
  words: s => ({goal: `story.act3d.carry.goal.${s.done ? 'done' : !s.walking && !s.assist ? 'hold' : Math.abs(s.tilt) > 0.3 ? 'lean' : closing(s) ? 'wind' : 'walk'}`, hint: 'story.act3d.carry.hint'}),
  say: s => { const k = homeWord(s); return k ? {key: `story.act3d.carry.say.${k}`, who: 'guard:1'} : null },
  meter: s => s.v / CARRY.route,
  plane: () => null,
  score: s => s.crates,
  scene: s => ({k: 'carry', crates: s.crates, dropped: s.dropped, tilt: s.tilt, hands: {u: 0, y: 1.05, v: s.v + 0.42}, finish: CARRY.route, kerbs: [...CARRY.kerbs], puddles: [{...CARRY.puddle}], walker: walkerAt(s.t) === null ? null : {u: walkerAt(s.t)!, y: 0, v: CARRY.walker.v}, wind: s.wind}),
  hero: s => ({at: {u: 0, y: 0, v: s.v}, face: 0, pose: {speed: s.speed, carry: true, effort: 0.4 + Math.min(0.6, Math.abs(s.tilt)), mood: s.arrived ? 'proud' : Math.abs(s.tilt) > 0.35 ? 'worried' : 'neutral'}}),
  cast: s => { const w = walkerAt(s.t), M = CARRY.man, k = homeWord(s), near = s.v > CARRY.route - 2.6
    // he waves him on from the corner, points at what is under his feet, and at the end his hands are out for the top one
    const man = {who: 'guard:1', at: {u: M.u, y: 0, v: M.v}, face: Math.atan2(M.u, s.v - M.v), pose: {speed: 0, mood: k === 'fall' ? 'warm' as const : near ? 'smile' as const : 'neutral' as const, gesture: near ? null : k === 'kerb' || k === 'wet' ? 'point' as const : k === 'fall' || Math.sin(s.t * 0.9) > 0.2 ? 'wave' as const : null, ...(near ? {reachR: {u: M.u + 0.04, y: 1.28, v: M.v - 0.46}, reachL: {u: M.u - 0.3, y: 1.28, v: M.v - 0.42}} : {})}}
    return w === null ? [man] : [man, {who: 'neighbour', at: {u: w, y: 0, v: CARRY.walker.v}, face: -Math.PI / 2, pose: {speed: CARRY.walker.speed}}] },
  cam: (s, aspect) => ({at: {u: 1.55, y: aspect < 1 ? 2.05 : 1.95, v: s.v - (aspect < 1 ? 3.1 : 2.9)}, look: {u: -0.12, y: 1.2, v: s.v + 1.5}, fov: aspect < 1 ? 64 : 52, rate: 6}),
}
