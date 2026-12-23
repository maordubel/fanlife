/**
 * LIFE · the acts in the street — THE ROPE (banner-crew): the banner goes up the wall on a rope, three of them on it.
 * The crew pulls on the call ("heave"): a ring closes on the rope where his hands are; pull down as it closes and the
 * banner climbs, pull off the call and it jerks crooked and slips. The call quickens as it climbs (the rising beat),
 * and in the last seconds the wind leans on it. Up, level, on the call: three stars.
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, closing, resultOf, type Act3dDef, type Act3dState, type Stars} from './types'

export type RopeS = Act3dState & {kind: 'rope'
  h: number; tilt: number; combo: number; good: number; off: number; pullAt: number; grab: {x: number; y: number} | null; phase: number; last: 'in' | 'out' | null; up: boolean}
/** `beat`: seconds between calls at the bottom and at the top; `window`: how near the call a pull counts (seconds) */
export const ROPE = {beat: [1.15, 0.78] as const, window: 0.17, gain: 0.075, slip: 0.035, sag: 0.008, limitS: 36, wallV: 3.6, top: 4.6, bottom: 0.7, drag: 0.07} as const

export const ropeStart = (o: {level: number; act: RopeS['act']; seed: number}): RopeS => ({act: o.act, kind: 'rope', t: 0, done: false, lv: o.level, limit: ROPE.limitS, assist: false, fx: [], seed: o.seed,
  h: 0, tilt: 0, combo: 0, good: 0, off: 0, pullAt: -9, grab: null, phase: 0, last: null, up: false})

/** the call's period now: quicker as the banner climbs, quicker on a harder life */
export const beatOf = (s: Pick<RopeS, 'h' | 'lv'>): number => (ROPE.beat[0] + (ROPE.beat[1] - ROPE.beat[0]) * s.h) * (1 - 0.06 * s.lv)
/** how far he is from the call: 0 on it, 0.5 a whole half-beat off (the phase runs 0..1 between calls) */
export const callOff = (s: Pick<RopeS, 'phase'>): number => Math.min(s.phase, 1 - s.phase)
export const windowOf = (s: Pick<RopeS, 'lv' | 'h'>): number => ROPE.window - 0.02 * s.lv

export function ropeStep(s: RopeS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  const was = s.phase
  s.phase = (s.phase + dt / beatOf(s)) % 1
  if (s.phase < was) ev.push('tick')
  // left alone it sags (once it is up, it is tied off); the wind leans it in the last seconds
  if (s.h < 1) s.h = Math.max(0, s.h - ROPE.sag * dt)
  if (closing(s)) s.tilt += Math.sin(s.t * 1.3) * 0.18 * dt * (1 + 0.4 * s.lv)
  s.tilt *= 1 - dt * 0.15
  if (s.h >= 1) { s.up = true; s.done = true; burst(s, 'confetti', {u: 0, y: ROPE.top, v: ROPE.wallV - 0.2}, 28); ev.push('crowd-roar', 'objective') }
  if (s.t >= s.limit && !s.done) { s.done = true; ev.push('objective') }
  return ev
}

/** one pull on the rope: on the call it climbs (more for a run of good pulls) and steadies; off it, it jerks and slips */
export function pull(s: RopeS, window = windowOf(s) / beatOf(s)): ActCue[] {
  if (s.done) return []
  s.pullAt = s.t
  if (callOff(s) <= window) {
    s.combo++; s.good++; s.last = 'in'
    s.h = Math.min(1, s.h + ROPE.gain * (1 + 0.15 * Math.min(4, s.combo - 1)))
    s.tilt *= 0.6
    burst(s, 'spark', {u: 0, y: ROPE.bottom + s.h * (ROPE.top - ROPE.bottom), v: ROPE.wallV - 0.1}, 8)
    return s.combo >= 4 ? ['clap', 'crowd-roar'] : ['clap']
  }
  s.combo = 0; s.off++; s.last = 'out'
  s.h = Math.max(0, s.h - ROPE.slip); s.tilt = clamp(s.tilt + (s.off % 2 ? 0.22 : -0.22), -0.8, 0.8)
  return ['bounce']
}
/** a pull is a drag down the glass (the hands come down the rope) */
export function ropeInput(s: RopeS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.grab = i.p; return [] }
  if (!s.grab) return []
  if (i.p.y - s.grab.y >= ROPE.drag) { s.grab = i.k === 'up' ? null : {...i.p, y: i.p.y + 1}; return pull(s) }
  if (i.k === 'up') s.grab = null
  return []
}
/** the tap way: a tap is a pull, and the call is forgiving (most of the beat counts) */
export function ropeTap(s: RopeS): ActCue[] { s.assist = true; return pull(s, 0.42) }

export const ropeStars = (s: RopeS): Stars => capped(s, (s.up ? (Math.abs(s.tilt) < 0.15 && s.off <= 2 ? 3 : 2) : s.h >= 0.5 ? 1 : 0) as Stars)

export const ROPE_DEF: Act3dDef<RopeS> = {
  kind: 'rope',
  start: o => ropeStart({level: o.level, act: o.act, seed: o.seed}),
  step: ropeStep,
  input: ropeInput,
  tap: ropeTap,
  stars: ropeStars,
  result: s => { const st = ropeStars(s); return resultOf(st, {'script:banner:held': st >= 2 ? 'level' : 'crooked'}) },
  words: s => ({goal: `story.act3d.rope.goal.${s.done ? (s.up ? 'up' : 'short') : Math.abs(s.tilt) > 0.3 ? 'crooked' : closing(s) ? 'wind' : 'pull'}`, hint: 'story.act3d.rope.hint'}),
  meter: s => s.h,
  plane: () => null,
  score: s => s.combo,
  scene: s => ({k: 'rope', wall: {v: ROPE.wallV, w: 8, h: 5.6}, banner: {h: s.h, tilt: s.tilt, ripple: s.t}, pull: Math.max(0, 1 - (s.t - s.pullAt) / 0.35), beat: s.phase, window: windowOf(s) / beatOf(s)}),
  hero: s => { const k = Math.max(0, 1 - (s.t - s.pullAt) / 0.35), y = 1.75 - 0.45 * k; return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: 0, effort: 0.5 + 0.5 * k, crouch: 0.2 * k, grip: 1, reachR: {u: 0.05, y, v: 0.35}, reachL: {u: -0.03, y: y + 0.22, v: 0.36}, mood: s.up ? 'proud' : s.last === 'out' ? 'worried' : 'neutral', celebrate: s.done && s.up}} },
  // the crew pull on every call, on time (they are the beat he joins)
  cast: s => { const k = Math.max(0, 1 - Math.min(s.phase, 1 - s.phase) / 0.12), y = 1.75 - 0.45 * k
    return (['mate', 'neighbour'] as const).map((who, i) => ({who, at: {u: i ? 1.1 : -1.1, y: 0, v: 0.25}, face: 0, pose: {speed: 0, effort: 0.6 * k, crouch: 0.2 * k, grip: 1, reachR: {u: (i ? 1.1 : -1.1) + 0.05, y, v: 0.6}, reachL: {u: (i ? 1.1 : -1.1) - 0.03, y: y + 0.22, v: 0.61}, celebrate: s.done && s.up}})) },
  cam: (s, aspect) => ({at: {u: aspect < 1 ? -0.7 : -1.8, y: (aspect < 1 ? 2.5 : 2.3) + 1.6 * s.h, v: (aspect < 1 ? -5 : -4.4) - 1.1 * s.h}, look: {u: 0, y: (aspect < 1 ? 1 : 2.1) + 0.7 * s.h, v: 9}, fov: aspect < 1 ? 62 : 50, rate: 4}),
}
