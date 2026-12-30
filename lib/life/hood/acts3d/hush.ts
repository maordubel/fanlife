/**
 * LIFE · the acts in the street — THE SILENCE (script: 2ג the kitchen, 3ב the loose board, 4ג beside Dad, 7ג what Ofir
 * did not say, 9ד half a scarf). Not talking is the action. A finger that rests on the glass holds the word IN; a very
 * slow slide moves only his EYES between the things in the shot; letting go IS speaking, and what he says is what he was
 * looking at. Never letting go is an answer too. No answer is ever written on the glass.
 *
 * What makes it a game: the other one's gaze comes and goes. While they look, a finger that moves shows on him (he
 * swallows, his eyes jump) and what he hides comes out a little: the ball rolls, the board opens, the scarf slips. So he
 * moves when they look away and rests when they look, the spells get longer, the room gets louder, and once in the
 * silence something happens that would make anybody jump. Pure and deterministic: `rush-render/acts/hush.ts` draws it.
 */
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import type {FilmShot} from './film'
import type {SfxName} from '../sfx'
import type {ActCue, Pt} from '../acts/acts'
import {capped, clamp, burst, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export type HushV = 'kitchen' | 'board' | 'dad' | 'ofir' | 'scarf'
/** what happens once in the middle of the silence (two in each place, one by the seed) */
export type HushJolt = 'lid' | 'lamp' | 'coin' | 'torch' | 'lights' | 'cup' | 'wind' | 'bell' | 'fridge' | 'drip'
type Phase = 'hold' | 'said' | 'quiet' | 'seen'
export type HushS = Act3dState & {kind: 'hush'; v: HushV; aspect: number; phase: Phase; /** seconds in this phase */ pt: number
  /** how long the whole silence is, and how much of it he has held */ len: number; held: number
  /** who keeps the word in: a finger on the glass, a button, or (the tap way) he himself */ hand: boolean; key: boolean; auto: boolean
  /** the finger: where it went down, where it is, how far it has gone, how long it has been there, how fast it moves (glass heights a second) */
  down: Pt | null; last: Pt; from: Pt; moved: number; way: number; pressT: number; speed: number; loose: number
  /** where he looks on the glass, the thing he looks at (-1: at nothing yet), and since when */ gaze: Pt; look: number; lookT: number; dwell: number; been: boolean[]; eye: L3
  /** how much it shakes now, how much of what he hides is out (1: they see it) */ trem: number; show: number; swallowT: number; breathT: number
  /** when they look at him */ spells: readonly (readonly [number, number])[]; on: boolean; turn: number
  jolt: {k: HushJolt; at: number; done: boolean; flinch: boolean}; softT: number; /** the tap way asked while steps go over them: said as soon as they have gone */ wish: boolean
  said: number; faced: boolean; beat: number}
export type HushScene = {k: 'hush'; v: HushV; look: L3 | null; show: number; trem: number; turn: number; on: boolean; ball: L3 | null; plate: L3; /** the board, or the light of the fridge (0 … 1) */ open: number; /** how far across the boards the steps over them are */ pass: number | null
  jolt: {k: HushJolt; t: number} | null; phase: Phase; end: string | null; pt: number; held: number; /** his half on the table beside the other one */ laid: number}

export const HUSH_ID = 'hold-tongue'
/** a pose that turns only the head and only the eyes: the body kit has them, and the act's own bridge hands them over (`arena.ts worldPose`) */
export type FacePose = ArenaPose & {lookY?: number; eyeX?: number; eyeY?: number; speak?: number}
type Actor = ArenaActor & {pose: FacePose}

const RULE = {
  /** glass heights a second he may move while nobody looks, and while somebody does */ calm: 0.13, still: 0.05,
  /** how a finger's way becomes his eyes' */ gain: 1.5,
  /** how near a thing his eyes catch on it, and how much nearer another must be */ catch: 0.2, keep: 0.025,
  /** a silence worth breaking, and long enough on the thing to mean it */ ripe: 8, mean: 0.7,
  tap: 0.28, grace: 3.4, limit: 60, say: 2.3, end: {said: 5.6, quiet: 5.2, seen: 4.9},
} as const
const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }

/** a thing in the shot: where it is on the glass, and (when it is not there itself) where his eyes go for it */
type Thing = {id: string; at: L3; to?: L3}
type Place = {who: string; /** the other's eyes; his own */ eyes: L3; hero: {at: L3; eye: number; face: number}; /** where his eyes are before he has looked at anything */ rest: L3; things: readonly [Thing, Thing, Thing]; lens: ArenaCam; jolts: readonly [HushJolt, HushJolt]; hour: number; len: number}
export const PLACES: Readonly<Record<HushV, Place>> = {
  kitchen: {who: 'mum', eyes: p3(-0.36, 1.5, -0.55), hero: {at: p3(0.2, 0, 0), eye: 1.12, face: -0.05}, rest: p3(-0.36, 1.5, -0.55), hour: 17 * 60 + 50, len: 25, jolts: ['lid', 'lamp'],
    things: [{id: 'knee', at: p3(0.13, 0.38, 0.12)}, {id: 'ball', at: p3(-0.06, 0.11, 0.12)}, {id: 'clock', at: p3(0.32, 1.62, -1.3)}], lens: {at: p3(0, 1.02, 3), look: p3(0, 0.83, 0), fov: 40, rate: 2.4}},
  board: {who: 'boy:0', eyes: p3(-0.29, 0.86, 0), hero: {at: p3(0.35, 0, 0), eye: 0.86, face: 0.4}, rest: p3(0, 1.42, 0), hour: 19 * 60 + 30, len: 28, jolts: ['coin', 'torch'],
    things: [{id: 'pal', at: p3(-0.29, 0.88, 0.05)}, {id: 'gap', at: p3(0.33, 1.38, -0.75)}, {id: 'ball', at: p3(-0.04, 0.2, 0.26)}], lens: {at: p3(0, 0.95, 2.65), look: p3(0, 0.79, 0), fov: 43, rate: 2.4}},
  dad: {who: 'dad', eyes: p3(-0.3, 1.66, 0.02), hero: {at: p3(0.22, 0, 0.06), eye: 1.12, face: 0.06}, rest: p3(-0.3, 1.66, 0.02), hour: 17 * 60 + 40, len: 27, jolts: ['lights', 'cup'],
    things: [{id: 'pitch', at: p3(0.26, 1.72, 0), to: p3(0.6, 0.5, 9)}, {id: 'hand', at: p3(0.03, 1, 0.08)}, {id: 'scarf', at: p3(0.33, 0.52, 0.2)}], lens: {at: p3(-0.02, 1.42, 3.1), look: p3(0, 1.1, 0), fov: 42, rate: 2.4}},
  ofir: {who: 'mate', eyes: p3(-0.27, 1.25, 0.04), hero: {at: p3(0.26, 0, 0), eye: 1.28, face: 0.2}, rest: p3(0.02, 1.62, -1.8), hour: 18 * 60 + 15, len: 26, jolts: ['wind', 'bell'],
    things: [{id: 'mark', at: p3(-0.05, 0.98, 0.31)}, {id: 'face', at: p3(-0.27, 1.28, 0.05)}, {id: 'ball', at: p3(0.12, 0.11, 0.34)}], lens: {at: p3(0, 1.05, 3), look: p3(0, 0.76, 0), fov: 42, rate: 2.4}},
  scarf: {who: 'mum', eyes: p3(-0.3, 1.18, 0.05), hero: {at: p3(0.24, 0, -0.04), eye: 1.36, face: 0.02}, rest: p3(0.05, 1.72, -0.6), hour: 22 * 60 + 6, len: 30, jolts: ['fridge', 'drip'],
    things: [{id: 'half', at: p3(-0.17, 0.77, 0.66)}, {id: 'plate', at: p3(0.2, 0.79, 0.47)}, {id: 'her', at: p3(-0.3, 1.2, 0.05)}], lens: {at: p3(0, 1.18, 3), look: p3(0, 0.98, 0), fov: 38, rate: 2.4}},
}
/** where he hides a ball, and how far it has rolled out of there */
const ballAt = (s: HushS): L3 | null => {
  const k = s.show ** 1.5
  if (s.v === 'kitchen') return s.phase === 'seen' ? mix(p3(-0.2, 0.11, 0.04), p3(-0.32, 0.11, -0.24), smooth(s.pt / 1.1)) : mix(p3(-0.02, 0.11, 0.12), p3(-0.2, 0.11, 0.04), k)
  if (s.v === 'board') { const up = s.phase === 'said' && word(s) === 'ball' ? smooth((s.pt - RULE.say) / 0.9) : 0; return mix(p3(-0.04, 0.13, 0.26), p3(0.14, 0.52, 0.3), up) }
  if (s.v !== 'ofir') return null
  if (s.phase === 'seen') return mix(p3(-0.02, 0.11, 0.44), p3(-0.2, 0.11, 0.3), smooth(s.pt / 1.2))
  // the kick is the word: up from his foot to the other's chest, down it, and dead under his sole
  if (s.phase === 'said' && word(s) === 'ball') { const a = clamp((s.pt - 0.35) / 0.7), b = clamp((s.pt - 1.05) / 0.6), up = mix(p3(0.12, 0.11, 0.34), p3(-0.24, 1.0, 0.22), a); return b > 0 ? mix(p3(-0.24, 1.0, 0.22), p3(-0.2, 0.11, 0.3), b * b) : {...up, y: up.y + 0.42 * Math.sin(Math.PI * a)} }
  const wind = s.jolt.k === 'wind' && s.t > s.jolt.at ? 0.05 * Math.sin(Math.min(1, s.t - s.jolt.at) * Math.PI) : 0
  return p3(lerp(0.12, -0.02, k) + wind, 0.11, lerp(0.34, 0.44, k))
}
const thingAt = (s: HushS, i: number): L3 => { const th = PLACES[s.v].things[i]!; return th.id === 'ball' ? ballAt(s) ?? th.at : th.at }
const thingEye = (s: HushS, i: number): L3 => PLACES[s.v].things[i]!.to ?? thingAt(s, i)
const word = (s: HushS): string => (s.said < 0 ? '' : PLACES[s.v].things[s.said]!.id)
/** which end it is (`kitchen-knee`, `board-silent`, `dad-seen` …) */
export const hushEnd = (s: HushS): string | null => (s.phase === 'hold' ? null : `${s.v}-${s.phase === 'said' ? word(s) : s.phase === 'quiet' ? 'silent' : 'seen'}`)

/** one long shot: it only comes a hair nearer the longer nobody speaks */
export function hushCam(s: HushS): ArenaCam {
  const c = PLACES[s.v].lens, k = smooth(s.held / s.len), jump = s.jolt.done && s.t - s.jolt.at < 0.5 ? 0.012 * Math.sin((s.t - s.jolt.at) * 26) * (1 - (s.t - s.jolt.at) * 2) : 0
  return {...c, at: {...c.at, y: c.at.y + jump, v: c.at.v - 0.24 * k}, fov: c.fov - 2.5 * k}
}
const onGlass = (s: HushS, p: L3): Pt => { const g = glassOf(hushCam(s), s.aspect, p); return {x: g.x, y: g.y} }
const apart = (s: HushS, a: Pt, b: Pt): number => Math.hypot((a.x - b.x) * s.aspect, a.y - b.y)
const nearest = (s: HushS, p: Pt): {i: number; d: number} => { let i = 0, d = 9; for (let k = 0; k < 3; k++) { const q = apart(s, p, onGlass(s, thingAt(s, k))); if (q < d) { d = q; i = k } } return {i, d} }

/** when they look at him: short at first and far between, long and close at the end */
function spellsOf(next: () => number, level: number): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = []; let t = 3.4 + 0.8 * next()
  for (let i = 0; t < RULE.limit + 8; i++) { const on = Math.min(3.2, 1.5 + 0.3 * i + 0.25 * level) + 0.5 * next(); out.push([t, t + on]); t += on + Math.max(1.7, 3.1 - 0.25 * i - 0.25 * level) + 0.5 * next() }
  return out
}
function start(o: {act: Act3dState['act']; seed: number; level: number; v?: string}): HushS {
  const v: HushV = o.v && o.v in PLACES ? o.v as HushV : 'kitchen', P = PLACES[v], next = seeded(o.seed * 7919 + v.length * 31 + 5)
  const s: HushS = {act: o.act, kind: 'hush', t: 0, done: false, lv: o.level, limit: RULE.limit, assist: false, fx: [], seed: o.seed, v, aspect: 390 / 844, phase: 'hold', pt: 0, len: P.len + 2 * o.level, held: 0, hand: false, key: false, auto: false,
    down: null, last: {x: 0.5, y: 0.5}, from: {x: 0.5, y: 0.5}, moved: 0, way: 0, pressT: 0, speed: 0, loose: 0, gaze: {x: 0.5, y: 0.5}, look: -1, lookT: 0, dwell: 0, been: [false, false, false], eye: {...P.eyes}, trem: 0, show: 0, swallowT: -9, breathT: -9,
    spells: spellsOf(next, o.level), on: false, turn: 0, jolt: {k: P.jolts[next() < 0.5 ? 0 : 1], at: 9 + 5 * next(), done: false, flinch: false}, softT: -9, wish: false, said: -1, faced: false, beat: 0}
  s.gaze = onGlass(s, P.rest); s.from = {...s.gaze}
  return s
}
const holding = (s: HushS): boolean => s.hand || s.key || s.auto

/** he looks at a thing by name of its place (a tap, an arrow): his eyes go there by themselves */
function glance(s: HushS, i: number): ActCue[] {
  s.gaze = onGlass(s, thingAt(s, i)); s.from = {...s.gaze}; s.down = s.hand ? {...s.last} : null
  if (s.look !== i) { s.look = i; s.lookT = s.t; s.dwell = 0; s.been[i] = true; if (s.on && !s.auto) s.show = clamp(s.show + 0.12) }
  return ['tick']
}
function speak(s: HushS): ActCue[] {
  s.phase = 'said'; s.pt = 0; s.said = s.look; s.faced = s.on; s.hand = s.key = s.wish = false
  return [word(s) === 'ball' && s.v === 'ofir' ? 'kick' : word(s) === 'gap' ? 'step' : 'page']
}
/** letting go is speaking. With his eyes on nothing it is only breath; under the steps it is being found */
function release(s: HushS): ActCue[] {
  if (s.phase !== 'hold') return []
  if (s.look < 0) { s.breathT = s.t; s.show = clamp(s.show + 0.08); s.loose = 0; return ['sniff'] }
  if (s.v === 'board' && s.on) return found(s)
  return speak(s)
}
function found(s: HushS): ActCue[] { s.phase = 'seen'; s.pt = 0; s.hand = s.key = s.auto = s.wish = false; s.show = 1; return ['gauge-down'] }

function input(s: HushS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.phase !== 'hold') return []
  if (i.k === 'down') { s.hand = true; s.auto = false; s.down = {...i.p}; s.last = {...i.p}; s.from = {...s.gaze}; s.way = s.moved = s.pressT = 0; return ['click'] }
  if (!s.down) return []
  const d = apart(s, i.p, s.last); s.moved += d; s.way += d; s.last = {...i.p}
  // his eyes follow how far the finger went, never where it is: the thumb covers nothing
  s.gaze = {x: clamp(s.from.x + (i.p.x - s.down.x) * RULE.gain, 0.04, 0.96), y: clamp(s.from.y + (i.p.y - s.down.y) * RULE.gain, 0.06, 0.96)}
  if (i.k === 'move') return []
  const quick = s.pressT < RULE.tap && s.way < 0.03; s.hand = false; s.down = null
  if (!quick) return release(s)
  // a touch, not a hold: the first looks at what is under it, the second on the same one says it
  s.auto = true; const n = nearest(s, i.p).i
  if (n !== s.look) return glance(s, n)
  s.assist = true; return aloud(s)
}
/** the tap way never speaks into the steps: it waits for them to pass */
const aloud = (s: HushS): ActCue[] => { if (s.v === 'board' && s.on) { s.wish = true; return ['tick'] } return speak(s) }
function tap(s: HushS): ActCue[] {
  if (s.phase !== 'hold') return []
  s.assist = s.auto = true
  return s.look >= 0 && (s.t - s.lookT > 0.9 || s.been.every(Boolean)) ? aloud(s) : glance(s, s.been.indexOf(false))
}

const mark = (a: number, b: number, at: number): boolean => a < at && b >= at
function step(s: HushS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], t0 = s.t; s.t += dt
  const eyes = s.phase === 'hold' ? gazeOf(s) : after(s), e = Math.min(1, dt * 5); s.eye = mix(s.eye, eyes, e)
  if (s.phase !== 'hold') {
    const a = s.pt; s.pt += dt; s.on = true; s.turn += (1 - s.turn) * Math.min(1, dt * 2.6); s.trem *= 1 - Math.min(1, dt * 3)
    const well = s.phase !== 'seen' && word(s) !== 'clock'
    if (mark(a, s.pt, s.phase === 'said' ? RULE.say : 1)) ev.push(s.phase === 'seen' && s.v === 'board' ? 'door' : well ? 'gauge-up' : 'page')
    if (s.v === 'ofir' && word(s) === 'ball' && mark(a, s.pt, 1.05)) ev.push('bounce')
    if (word(s) === 'gap') for (let k = 0; k < 6; k++) if (mark(a, s.pt, 2.5 + 0.4 * k)) { ev.push('drum'); burst(s, 'dust', p3(-0.1, 1.45, -0.5), 8) }
    if (s.pt >= RULE.end[s.phase]) s.done = true
    return ev
  }
  s.pt += dt; s.pressT += dt; s.beat += dt
  // are they looking
  const was = s.on; s.on = s.spells.some(([a, b]) => s.t >= a && s.t < b); s.turn += ((s.on ? 1 : 0) - s.turn) * Math.min(1, dt * 3.4)
  if (s.on && !was && s.v !== 'board') ev.push(s.v === 'kitchen' ? 'step' : 'click')
  // the finger: how fast it goes, and how much of that shows on him
  s.speed += (s.moved / dt - s.speed) * Math.min(1, dt * 7); s.moved = 0
  const over = clamp((s.speed - (s.on ? RULE.still : RULE.calm)) / 0.24), kept = holding(s); s.trem += (over - s.trem) * Math.min(1, dt * (over > s.trem ? 9 : 2.4))
  if (over > 0.4 && s.t - s.swallowT > 1.4) { s.swallowT = s.t; ev.push('gauge-down') }
  if (kept) { s.held += dt; s.loose = 0; s.show = clamp(s.show + (over ? over * dt * (s.on ? 0.62 : 0.34) * (1 + 0.35 * s.lv) : -0.02 * dt)) } else { s.loose += dt; if (s.loose > RULE.grace) s.show = clamp(s.show + 0.075 * dt) }
  // what his eyes are on: they catch on a thing, and let go of it only for a nearer one
  const n = nearest(s, s.gaze); if (n.i !== s.look && n.d < RULE.catch * (s.look < 0 ? 0.65 : 1) && (s.look < 0 || n.d < apart(s, s.gaze, onGlass(s, thingAt(s, s.look))) - RULE.keep)) { s.look = n.i; s.lookT = s.t; s.dwell = 0; s.been[n.i] = true; ev.push('tick') }
  if (s.look >= 0 && over < 0.1) s.dwell += dt
  room(s, t0, ev)
  if (s.wish && !s.on) return [...ev, ...speak(s)]
  if (s.show >= 1) return [...ev, ...found(s)]
  if (s.held >= s.len || s.t >= s.limit) { if (s.held < s.len * 0.6) return [...ev, ...found(s)]; if (s.auto && !s.been.every(Boolean)) s.assist = true; s.phase = 'quiet'; s.pt = 0; s.hand = s.key = s.auto = false; ev.push('sniff') }
  return ev
}
/** the steps over the board: how far across they are, and where that is */
const passOf = (s: HushS): number | null => { const sp = s.v === 'board' && s.phase === 'hold' ? s.spells.find(([a, b]) => s.t >= a && s.t < b) : undefined; return sp ? (s.t - sp[0]) / (sp[1] - sp[0]) : null }
export const passU = (k: number): number => lerp(0.7, -0.7, k)
/** the room comes up in the silence: a clock that was always there, steps over their heads; and once, something that makes you jump */
function room(s: HushS, t0: number, ev: ActCue[]): void {
  const every = s.v === 'board' ? (s.on ? 0.46 : 99) : s.v === 'kitchen' || s.v === 'scarf' ? (s.t < 4 ? 99 : s.held > s.len * 0.5 ? 1 : 2) : 99
  if (s.beat >= every) { s.beat = 0; ev.push(s.v === 'board' ? 'step' : 'tick'); if (s.v === 'board') burst(s, 'dust', p3(passU(passOf(s) ?? 0.5), 1.55, -0.1), 6) }
  const J = s.jolt
  if (mark(t0, s.t, J.at)) { J.done = true; ev.push(({lid: 'coins', lamp: 'click', coin: 'coins', torch: 'click', lights: 'door', cup: 'flick', wind: 'brush', bell: 'bell', fridge: 'door', drip: 'tick'} as const)[J.k]) }
  if (!J.done || s.t > J.at + 1.5) return
  if (s.trem > 0.2) J.flinch = true
  // he did not move a hair: somebody noticed that as well
  if (mark(t0, s.t, J.at + 1.4) && !J.flinch && holding(s)) { s.softT = s.t; s.show = Math.max(0, s.show - 0.12) }
}
/** where his eyes go for a place on the glass: between the things, and caught by the near one */
function gazeOf(s: HushS): L3 {
  const P = PLACES[s.v], w = (p: L3) => 1 / (apart(s, s.gaze, onGlass(s, p)) ** 3 + 0.0006); let sum = w(P.rest), out = p3(P.eyes.u * sum, P.eyes.y * sum, P.eyes.v * sum)
  for (let i = 0; i < 3; i++) { const k = w(thingAt(s, i)), q = thingEye(s, i); sum += k; out = p3(out.u + q.u * k, out.y + q.y * k, out.v + q.v * k) }
  return p3(out.u / sum, out.y / sum, out.v / sum)
}
/** and after it is said he looks at whoever heard it; at the thing itself when it has given him away */
const after = (s: HushS): L3 => (s.phase === 'seen' ? (s.v === 'board' ? p3(0.05, 1.7, -1.1) : s.v === 'dad' ? p3(0.36, 0.1, 0.3) : ballAt(s) ?? p3(0.1, 0.8, 0.3)) : word(s) === 'gap' ? p3(0.3, 1.3, -2) : word(s) === 'pitch' && s.pt < 1.6 ? p3(0.6, 0.5, 9) : PLACES[s.v].eyes)

const stars = (s: HushS): Stars => capped(s, s.phase === 'seen' || s.phase === 'hold' ? 1 : s.phase === 'quiet' ? (s.show < 0.45 ? 3 : 2) : s.held >= RULE.ripe && s.dwell >= RULE.mean && s.show < 0.45 ? 3 : s.held >= RULE.ripe / 2 && s.show < 0.8 ? 2 : 1)

/* ─── the acting ─── */
/** a head (and a little of the body) turned to a place; `down` his chin */
function faceTo(at: L3, eye: number, face: number, to: L3, lead = 0.28): {face: number; lookY: number; lookDown: number} {
  const du = to.u - at.u, dv = to.v - at.v, yaw = Math.atan2(-du, dv), rel = Math.atan2(Math.sin(yaw - face), Math.cos(yaw - face)), turn = clamp(rel * lead, -0.5, 0.5)
  return {face: face + turn, lookY: clamp(rel - turn, -1.15, 1.15), lookDown: clamp(Math.atan2(eye - to.y, Math.max(0.25, Math.hypot(du, dv))), -0.5, 0.68)}
}
const lips = (s: HushS, from: number, to: number): number => (s.pt > from && s.pt < to ? 0.55 + 0.45 * Math.sin(s.pt * 15) : 0)
function hero(s: HushS): Actor {
  const P = PLACES[s.v], H = P.hero, f = faceTo(H.at, H.eye, H.face, s.eye), shake = s.trem * Math.sin(s.t * 33), gulp = Math.max(0, 1 - (s.t - s.swallowT) / 0.5), end = word(s), talk = s.phase === 'said' ? lips(s, 0.1, 1.7) : s.t - s.breathT < 0.4 ? 0.6 : 0
  const happy = s.phase === 'said' ? (end === 'ball' && s.v !== 'kitchen' ? 'smile' : end === 'pitch' || end === 'hand' || end === 'half' ? 'proud' : 'neutral') : s.phase === 'quiet' ? 'warm' : s.phase === 'seen' ? 'surprised' : s.trem > 0.3 || s.show > 0.6 ? 'worried' : s.t - s.softT < 2 ? 'warm' : 'neutral'
  const pose: FacePose = {speed: 0, mood: happy, lookY: f.lookY + 0.035 * shake, lookDown: clamp(f.lookDown + 0.14 * gulp, -0.5, 0.7), eyeX: clamp(s.trem * 1.1 * Math.sin(s.t * 21), -1, 1), eyeY: -0.3 * gulp, speak: talk, effort: s.trem > 0.25 || (s.on && s.show > 0.5) ? 0.65 : 0.1, lean: 0.03 + 0.03 * s.turn, grip: 0.35 + 0.5 * s.trem}
  const at = {...H.at}; let face = f.face
  // his hands lie flat and apart on the table, where she can see them: nothing in his body may be read a second way (rule life-mini-games-hand 42)
  if (s.v === 'kitchen') { pose.reachL = p3(-0.03, 0.765, 0.38); pose.reachR = p3(0.43, 0.765, 0.38); pose.grip = 0.15 + 0.3 * s.trem; /* his eyes go up to her, his chin does not */ pose.lookDown = Math.max(-0.22, pose.lookDown ?? 0) }
  if (s.v === 'board') { const run = end === 'gap' ? smooth((s.pt - 1.3) / 1.1) : 0; pose.knees = run < 0.05; pose.crouch = run < 0.05 ? 1 : 0.35; if (run > 0) { at.v = -1.0 * run; at.u = lerp(0.25, 0.34, run); face = lerp(face, Math.PI, run); pose.speed = 1.7 * Math.sin(Math.PI * clamp(run)) } else if (end === 'ball' && s.pt > RULE.say) { pose.reachL = p3(0.035, 0.49, 0.3); pose.reachR = p3(0.245, 0.49, 0.3); pose.grip = 0.12 } else { /* both hands on the knee that is up, one over the other (measured on the body, 25.12.2026: they hung before his lap) */ pose.reachR = p3(0.17, 0.53, 0.19); pose.reachL = p3(0.09, 0.5, 0.25); pose.grip = 0; pose.flat = true } }
  if (s.v === 'dad') { pose.reachR = p3(0.43, 0.66 - 0.05 * s.show + 0.006 * shake, 0.2); pose.grip = s.phase === 'seen' ? 0 : 0.9 * (1 - 0.5 * s.show) }
  if (s.v === 'ofir') { if (end === 'ball' && s.pt < 0.9) pose.gesture = 'kick'; if (s.phase === 'seen') pose.lean = 0.12 }
  if (s.v === 'scarf') { const laid = laidOf(s), hem = p3(0.39, 0.9, 0.16); pose.reachR = laid > 0 && laid < 1 ? mix(hem, p3(0.03, 0.8, 0.6), smooth(laid * 1.4)) : laid >= 1 ? p3(0.12, 0.78, 0.4) : hem; pose.reachL = p3(0.12, 0.775, 0.34); pose.grip = 0.8 }
  return {at, face, pose}
}
const laidOf = (s: HushS): number => (s.v === 'scarf' && word(s) === 'half' ? clamp((s.pt - 0.3) / 1.4) : 0)
/** the other one (kneeling or seated he is on the same floor: `y` is where a body stands, and one that was lowered by it sat under the table, 26.12.2026): the face that reads him, away and back again, and what they do with his answer */
function cast(s: HushS): (Actor & {who: string})[] {
  const P = PLACES[s.v], H = P.hero, his = p3(H.at.u, H.eye, H.at.v), end = word(s), late = s.phase === 'said' ? clamp((s.pt - RULE.say) / 1.1) : s.phase === 'hold' ? 0 : clamp((s.pt - 0.6) / 1.1), k = smooth(late), warm = clamp(s.held / s.len) * (1 - s.show), soft = s.t - s.softT < 2.4
  const read: ArenaPose['mood'] = s.phase === 'seen' ? (late < 0.6 ? 'surprised' : 'warm') : soft ? 'warm' : s.show > 0.55 ? 'worried' : warm > 0.62 ? 'warm' : 'neutral', talk = s.t < 2.6 && s.phase === 'hold' ? 0.5 + 0.5 * Math.sin(s.t * 14) : s.phase === 'said' ? lips(s, RULE.say, RULE.say + 1.7) : lips(s, 0.9, 2.8)
  // `to`: where they look while they do not look at him
  const make = (at: L3, eye: number, base: number, to: L3, more: FacePose, turn = s.turn): Actor => { const a = faceTo(at, eye, base, to), b = faceTo(at, eye, base, his), tilt = 0.05 * warm * turn; return {at, face: lerp(a.face, b.face, turn), pose: {speed: 0, mood: read, lookY: lerp(a.lookY, b.lookY, turn), lookDown: lerp(a.lookDown, b.lookDown, turn), speak: talk, lean: 0.02 + tilt, ...more}} }
  if (s.v === 'kitchen') {
    // her back, the bread, the pot; and then only her head and her shoulders, over to him
    const sews = s.phase === 'quiet' || end === 'knee', at = sews ? mix(p3(-0.36, 0, -0.55), KNEELS, k) : p3(-0.36, 0, -0.55), turn = end === 'clock' ? 1 - k : s.phase === 'hold' ? s.turn : 1, base = lerp(-2.45, sews ? lerp(-0.79, -0.9, k) : -0.79, turn)
    const a = make(at, 1.52, base, p3(0.02, 1.05, -1.1), {}, turn), low = s.phase === 'seen' || end === 'ball' ? k : 0
    a.face = base; /* two stitches, and then she looks up at him: that is the picture that stays */ const up = sews ? smooth((s.pt - (s.phase === 'said' ? RULE.say + 1.4 : 2.4)) / 0.8) : 0; a.pose.lookY = lerp(0, sews ? lerp(-0.3, 0.1, up) : 0.1, turn); if (sews) { a.pose.lookDown = lerp(lerp(0.3, 0.5, k), -0.35, up); a.pose.speed = late > 0 && late < 1 ? 0.7 : 0; a.pose.mood = s.phase === 'quiet' ? 'smile' : 'warm'; if (k > 0.5) { a.pose.knees = true; a.pose.speed = 0; const pull = 0.5 + 0.5 * Math.sin(s.t * 2.2); /* at the knee nearest to her, from the outside, her head away from him: a hem being sewn and nothing else */ a.pose.reachR = p3(-0.16 - 0.08 * pull, 0.5 + 0.12 * pull, 0.18); a.pose.grip = 0.8 } }
    if (low) { a.pose.lookDown = lerp(0.3, 0.6, low); a.pose.lookY = -0.25; if (end === 'ball') a.pose.mood = 'neutral' }
    if (turn < 0.5) { a.pose.reachR = p3(-0.1, 1.0, -0.98); a.pose.grip = 0.7 }
    return [{who: P.who, ...a}]
  }
  if (s.v === 'board') {
    const a = make(p3(-0.35, 0, 0), 0.86, -0.4, p3(-0.04, 0.2, 0.34), {knees: true, crouch: 1, reachL: p3(-0.38, 0.36, 0.26), reachR: p3(-0.2, 0.36, 0.28), grip: 0.4}, s.phase === 'hold' ? 1 - 0.85 * s.turn : 1)
    // steps: his eyes go up to them, his hand goes out to your arm
    if (s.phase === 'hold') { a.pose.lookDown = lerp(a.pose.lookDown ?? 0, -0.45, s.turn); if (s.turn > 0.25) { a.pose.reachR = mix(p3(-0.12, 0.36, 0.26), p3(0.12, 0.55, 0.17), s.turn); a.pose.mood = 'worried' } }
    if (end === 'pal') a.pose.mood = k > 0 ? 'smile' : 'neutral'
    if (end === 'gap' && k > 0) { a.pose.mood = 'laugh'; a.pose.reachR = p3(-0.1, 1.16 + 0.1 * Math.sin(s.t * 15), -0.4); a.pose.reachL = p3(-0.4, 1.16 - 0.1 * Math.sin(s.t * 15), -0.4) }
    if (end === 'ball') { a.pose.mood = 'warm'; if (k < 0.6) { a.pose.grip = 0.12; a.pose.reachL = p3(-0.165, 0.2 + 0.4 * k, 0.3); a.pose.reachR = p3(0.085, 0.2 + 0.4 * k, 0.3) } }
    if (s.phase === 'quiet') { a.pose.mood = 'proud'; a.pose.lookY = 0; a.pose.lookDown = 0.55; a.pose.reachR = p3(-0.17, 0.24, 0.32); a.pose.grip = 0.3 }
    const both: (Actor & {who: string})[] = [{who: P.who, ...a}]
    if (s.phase === 'seen') { a.pose.lookDown = -0.5; a.pose.mood = late < 0.7 ? 'surprised' : 'worried'; both.push({who: 'steward', at: p3(0.3, 0, -1.75), face: 0.1, pose: {speed: 0, mood: late > 0.8 ? 'warm' : 'neutral', lookDown: 0.5, lookY: 0.1, lean: 0.14, speak: talk, reachR: p3(0.6, 1.42, -1.3), grip: 0.7}}) }
    return both
  }
  if (s.v === 'dad') {
    const a = make(p3(-0.3, 0, 0), 1.66, 0.04, p3(0.3, 0.6, 9), {reachR: p3(0.08, 0.98, 0.03), grip: 0.3}, s.phase === 'hold' ? s.turn : 1)
    if (end === 'pitch') { a.pose.mood = 'proud'; if (k > 0) a.pose.lookDown = 0.3 + 0.16 * Math.max(0, Math.sin((s.pt - RULE.say) * 3.4)) }
    if (end === 'hand' && k > 0) { a.pose.lookY = lerp(a.pose.lookY ?? 0, 0.95, k); a.pose.lookDown = -0.05; a.pose.mood = 'warm'; a.pose.reachL = mix(p3(-0.5, 0.95, 0.1), p3(-0.36, 1.66, 0.17), k) }
    if (end === 'scarf') a.pose.mood = k > 0 ? 'smile' : 'neutral'
    if (s.phase === 'quiet') { a.pose.mood = 'warm'; a.pose.lookY = lerp(a.pose.lookY ?? 0, 0, k); a.pose.lookDown = lerp(a.pose.lookDown ?? 0, 0.05, k) }
    if (s.phase === 'seen') { a.pose.lean = 0.16 * k; a.at = p3(a.at.u - 0.1 * k, a.at.y, a.at.v); a.pose.reachL = mix(p3(-0.4, 0.95, 0.15), p3(0.16, 1.0, 0.24), k) }
    return [{who: P.who, ...a}]
  }
  if (s.v === 'ofir') {
    const wrist = {reachR: p3(-0.02, 0.98, 0.33), reachL: p3(-0.1, 1.0, 0.31), grip: 0.75}, a = make(p3(-0.27, 0, 0.02), 1.25, -0.22, p3(-0.9, 0.3, 1.6), wrist, s.phase === 'hold' ? s.turn : 1)
    if (end === 'mark') { a.pose.mood = 'worried'; if (k > 0) { a.pose.lookY = lerp(a.pose.lookY ?? 0, 0.4, k); a.pose.lookDown = lerp(a.pose.lookDown ?? 0, 0.5, k) } }
    if (end === 'face') { a.pose.mood = k > 0 ? 'warm' : 'neutral'; if (k > 0) a.pose.lookDown = (a.pose.lookDown ?? 0) + 0.16 * Math.max(0, Math.sin((s.pt - RULE.say) * 5)) }
    if (end === 'ball') { a.pose.mood = s.pt < 0.9 ? 'surprised' : 'laugh'; if (s.pt > 0.4) { a.pose.reachR = p3(-0.02, 1.02, 0.04); a.pose.reachL = p3(-0.55, 1.02, 0.04); a.pose.lean = s.pt < 1.2 ? -0.16 : 0.05; a.pose.grip = 0 } }
    if (s.phase === 'seen') a.pose.mood = late < 0.6 ? 'surprised' : 'neutral'
    return [{who: P.who, ...a}]
  }
  const shove = plateAt(s), a = make(p3(-0.3, 0, -0.02), 1.18, -0.15, p3(-0.17, 0.77, 0.66), {sit: true, reachR: p3(-0.1, 0.775, 0.46), reachL: p3(-0.42, 0.775, 0.44), grip: 0.2}, s.phase === 'hold' ? s.turn : 1)
  a.pose.lookDown = Math.min(a.pose.lookDown ?? 0, 0.36) // (over the wool, but her face stays in the picture, not only her hair)
  if (end === 'plate' && k > 0) { a.pose.reachR = p3(shove.u - 0.1, 0.8, shove.v); a.pose.lookDown = 0.3; a.pose.mood = 'neutral' }
  if (end === 'her' && k > 0) a.pose.mood = 'smile'
  if (end === 'half') a.pose.mood = 'warm'
  if (s.phase === 'seen') a.pose.reachR = mix(p3(-0.1, 0.775, 0.46), p3(0.1, 0.88, 0.3), k)
  return [{who: P.who, ...a}]
}
/** her plate of rice: across the table to him, when that is her answer */
const plateAt = (s: HushS): L3 => mix(p3(0.2, 0.765, 0.47), p3(0.32, 0.765, 0.44), word(s) === 'plate' ? smooth((s.pt - RULE.say) / 0.9) : 0)
function scene(s: HushS): HushScene {
  const end = hushEnd(s), J = s.jolt, wide = s.v === 'board' ? (s.phase === 'seen' ? smooth((s.pt - 0.3) / 0.6) : end === 'board-gap' ? smooth((s.pt - 1.1) / 0.7) : 0.16 * s.show) : s.v === 'scarf' ? (J.k === 'fridge' && s.t > J.at ? Math.max(0, 1 - (s.t - J.at) * 5) + clamp((s.t - J.at - 1.3) * 2) : 1) : 0
  return {k: 'hush', v: s.v, look: s.phase === 'hold' && s.look >= 0 ? thingAt(s, s.look) : null, show: s.show, trem: s.trem, turn: s.turn, on: s.on, ball: ballAt(s), plate: plateAt(s), open: Math.min(1, wide), pass: passOf(s), jolt: J.done ? {k: J.k, t: s.t - J.at} : null, phase: s.phase, end, pt: s.pt, held: clamp(s.held / s.len), laid: laidOf(s)}
}

/* ─── its film ─── */
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const ENTRY: Readonly<Record<HushV, readonly FilmShot[]>> = {
  // under the table first: a torn knee, a ball that should not be here (from the knee down: the lens never rests on his lap). Then the wall
  kitchen: [shot(1.9, [p3(0.34, 0.3, 1.75), p3(0.2, 0.19, 0.1), 23], [p3(0.2, 0.28, 1.6), p3(0.15, 0.17, 0.2), 22], 'bounce'), shot(1.9, [p3(-0.05, 1.45, 1.2), p3(0.2, 1.68, -1.2), 40], [p3(0, 1.42, 0.95), p3(0.24, 1.72, -1.2), 34], 'tick')],
  // the steps from below, dust in the slits; then two boys and what is between their knees
  board: [shot(1.9, [p3(0.35, 0.5, 1.5), p3(-0.05, 1.6, -0.4), 46], [p3(0.1, 0.55, 1.4), p3(-0.2, 1.6, -0.4), 44], 'step'), shot(1.9, [p3(0.45, 0.45, 1.6), p3(-0.04, 0.3, 0.2), 34], [p3(0.2, 0.7, 1.95), p3(-0.06, 0.66, 0.05), 36])],
  // from behind them, everything that was; then the hand
  dad: [shot(2, [p3(0.05, 1.75, -2.5), p3(0, 0.7, 9), 46], [p3(0, 1.68, -2.1), p3(0, 0.75, 9), 43], 'crowd-hush'), shot(1.9, [p3(0.62, 1.12, 1.5), p3(0.04, 1.0, 0.04), 32], [p3(0.42, 1.16, 1.45), p3(0.02, 1.08, 0.04), 30])],
  ofir: [shot(1.9, [p3(0.62, 0.3, 2.3), p3(0.05, 0.3, 0.1), 36], [p3(0.4, 0.34, 2.05), p3(0.02, 0.42, 0.1), 34], 'bounce'), shot(1.9, [p3(0.15, 1.02, 1.55), p3(-0.2, 0.84, 0.22), 30], [p3(0.05, 1.02, 1.4), p3(-0.21, 0.88, 0.2), 27])],
  scarf: [shot(1.9, [p3(0.2, 1.24, 1.9), p3(-0.08, 0.77, 0.64), 34], [p3(0.06, 1.2, 1.75), p3(-0.12, 0.78, 0.64), 30], 'tick'), shot(1.9, [p3(0.62, 1.16, 1.75), p3(0.26, 0.98, 0), 32], [p3(0.5, 1.14, 1.6), p3(0.25, 0.95, 0), 28])],
}
/** where she kneels to sew his knee, a step to his side, and where her face is then (measured on her own body: tests/life-hands-reach.test.ts) */
const KNEELS = p3(-0.4, 0, -0.1), SEWS = p3(-0.26, 1.02, 0.07)
/** it went well: slowly in on the face that read him, and nothing else. It did not: the place backs away from him, and he is small in it */
function exit(s: HushS, _hero: L3, good: boolean): FilmShot[] {
  const c = hushCam(s), low = s.v === 'board', e = s.v === 'kitchen' && s.phase !== 'hold' && (s.phase === 'quiet' || word(s) === 'knee') ? SEWS : PLACES[s.v].eyes
  if (good) return [shot(7, [c.at, c.look, c.fov], [p3(0.1, e.y + 0.04, e.v + 1.85), p3(e.u + 0.04, e.y - 0.07, e.v), 31])]
  // (his mother stands: the lens goes back to hold her face over the card, and gets there sooner)
  if (s.v === 'kitchen') return [shot(3.2, [c.at, p3(0, 1.02, 0), c.fov + 4], [p3(0.3, 1.45, 3.6), p3(0, 1.1, -0.1), c.fov + 7])]
  return [shot(7, [c.at, c.look, c.fov], [p3(0.34, low ? 0.55 : Math.min(1.9, c.at.y + 0.45), low ? 2.75 : 3.3), p3(0.06, 0.8, 0), c.fov + 6])]
}

const line = (s: HushS): {key: string; who: string} | null => {
  const P = PLACES[s.v], k = 'story.act3d.hush'
  if (s.done) return null
  if (s.phase === 'hold') return s.t < 3.2 ? {key: `${k}.ask.${s.v}`, who: P.who} : null
  if (s.phase === 'said') return s.pt < RULE.say ? {key: `${k}.say.${s.v}.${word(s)}`, who: 'hero'} : {key: `${k}.ans.${s.v}.${word(s)}`, who: P.who}
  return s.pt < 0.9 ? null : {key: `${k}.ans.${s.v}.${s.phase === 'quiet' ? 'silent' : 'seen'}`, who: s.phase === 'seen' && s.v === 'board' ? 'steward' : P.who}
}
const WORDS: PlugWords = {
  'story.act.hold-tongue.title': 'The silence',
  'story.act.hold-tongue.title.board': 'Under the stand',
  'story.act.hold-tongue.title.dad': 'Beside Dad',
  'story.act.hold-tongue.title.ofir': 'What he didn’t say',
  'story.act.hold-tongue.title.scarf': 'Half a scarf',
  'story.act.hold-tongue.cut.1': 'Half a loaf. Half a knee.',
  'story.act.hold-tongue.cut.2': 'And a clock that knows',
  'story.act.hold-tongue.cut.1.board': 'Somebody is walking on you',
  'story.act.hold-tongue.cut.2.board': 'And somebody was here first',
  'story.act.hold-tongue.cut.1.dad': 'They all went home',
  'story.act.hold-tongue.cut.2.dad': 'His hand did not',
  'story.act.hold-tongue.cut.1.ofir': 'The last light of the yard',
  'story.act.hold-tongue.cut.2.ofir': 'A red line on his wrist',
  'story.act.hold-tongue.cut.1.scarf': 'The other half',
  'story.act.hold-tongue.cut.2.scarf': 'And yours, under the coat',
  'story.act.hold-tongue.story.kitchen-knee': 'She sewed for ten minutes. You held the thread, and that was the whole punishment.',
  'story.act.hold-tongue.story.kitchen-ball': 'Tomorrow he will pay for it. He won’t say a word to you about it, and that is worse.',
  'story.act.hold-tongue.story.kitchen-clock': 'She had seen the trousers when you were still at the door.',
  'story.act.hold-tongue.story.kitchen-silent': 'You didn’t say, she didn’t ask twice. She sewed the knee with you inside the trousers.',
  'story.act.hold-tongue.story.kitchen-seen': 'The ball said it for you. It rolled out and stopped at her slipper.',
  'story.act.hold-tongue.story.board-pal': 'He didn’t tell you his name. He told you his place in the line.',
  'story.act.hold-tongue.story.board-gap': 'He banged on the planks with both hands so that they would look at him. You didn’t look back.',
  'story.act.hold-tongue.story.board-ball': 'You held it with two hands in the dark. It weighed like something that matters.',
  'story.act.hold-tongue.story.board-silent': 'A ticket, a marble, a photo with a corner missing. Now two people know.',
  'story.act.hold-tongue.story.board-seen': 'The old usher looked at the two of you for a long time. Then he put out his torch.',
  'story.act.hold-tongue.story.dad-pitch': 'He nodded, slowly, as if you had passed something he had to pass too.',
  'story.act.hold-tongue.story.dad-hand': 'He looked away. He said it was the sun.',
  'story.act.hold-tongue.story.dad-scarf': 'Two people who didn’t say it, walking home with one scarf.',
  'story.act.hold-tongue.story.dad-silent': 'He never asked again. His hand stayed there all the way to the bus.',
  'story.act.hold-tongue.story.dad-seen': 'The scarf fell. He picked it up and put it round you, twice.',
  'story.act.hold-tongue.story.ofir-mark': 'He almost told you. You saw how close it was.',
  'story.act.hold-tongue.story.ofir-face': 'You gave him until tomorrow. He nodded like somebody who had got a year.',
  'story.act.hold-tongue.story.ofir-ball': 'He took it on the chest, and it was over. For fourteen years.',
  'story.act.hold-tongue.story.ofir-silent': 'He waited for you to ask. You waited for him to say.',
  'story.act.hold-tongue.story.ofir-seen': 'You didn’t say you knew. Your foot did.',
  'story.act.hold-tongue.story.scarf-half': 'She heard all of it, to the end. She never brought it up again. That is a debt too.',
  'story.act.hold-tongue.story.scarf-plate': 'You ate all of it. She watched you, and she knew exactly what you were chewing.',
  'story.act.hold-tongue.story.scarf-her': 'She had given him a plate as well. At that same table, on that same chair.',
  'story.act.hold-tongue.story.scarf-silent': 'She turned off the light. In the morning the half was folded on your bed.',
  'story.act.hold-tongue.story.scarf-seen': 'She pulled the end of it, gently, until it lay beside the other one. It fitted.',
  'story.act3d.do.hold-tongue': 'Mum asks. Don’t say it yet',
  'story.act3d.do.hold-tongue.board': 'Not a word while they pass',
  'story.act3d.do.hold-tongue.dad': 'He asks once. Take your time',
  'story.act3d.do.hold-tongue.ofir': 'He is telling you something',
  'story.act3d.do.hold-tongue.scarf': 'It’s under your coat. She asks',
  'story.act3d.how.hush': 'Hold it in. Look slowly. Let go, and he says it.',
  'story.act3d.tap.hush': 'Look, then say',
  'story.act3d.score.hush': 'seconds of silence',
  'story.act3d.stat.hush.spoke': 'Seconds before you said it: {n}',
  'story.act3d.stat.hush.silent': '{n} seconds, and not a word',
  'story.act3d.stat.hush.seen': 'You kept quiet. It showed anyway',
  'story.act3d.hush.goal.kitchen': 'She is waiting',
  'story.act3d.hush.goal.board': 'Quiet',
  'story.act3d.hush.goal.dad': 'He asked you something',
  'story.act3d.hush.goal.ofir': 'He isn’t looking at you',
  'story.act3d.hush.goal.scarf': 'She already knows',
  'story.act3d.hush.goal.after': 'It’s said',
  'story.act3d.hush.goal.quiet': 'Not a word',
  'story.act3d.hush.goal.seen': 'It showed',
  'story.act3d.hush.hint': 'Move only while nobody is looking.',
  'story.act3d.hush.ask.kitchen': '“How much was half a loaf?”',
  'story.act3d.hush.ask.board': '“I keep things here that nobody may find. Now you’re one of them.”',
  'story.act3d.hush.ask.dad': '“If they asked whose you are, what did you say?”',
  'story.act3d.hush.ask.ofir': '“Say somebody found something. Till when is it finding, and since when is it stealing?”',
  'story.act3d.hush.ask.scarf': '“Somebody was here. Very polite. He asked about a boy. Who is he?”',
  'story.act3d.hush.say.kitchen.knee': '“I fell. With the bread.”',
  'story.act3d.hush.ans.kitchen.knee': '“Come here. And bring the needle.”',
  'story.act3d.hush.say.kitchen.ball': '“It isn’t mine. It’s my friend’s.”',
  'story.act3d.hush.ans.kitchen.ball': '“Then he can come tomorrow and explain.”',
  'story.act3d.hush.say.kitchen.clock': '“There was a queue at the baker’s.”',
  'story.act3d.hush.ans.kitchen.clock': '“Go and wash.”',
  'story.act3d.hush.ans.kitchen.silent': '“Sit. Give me that knee.”',
  'story.act3d.hush.ans.kitchen.seen': '“And who’s our guest?”',
  'story.act3d.hush.say.board.pal': '“Who are you?”',
  'story.act3d.hush.ans.board.pal': '“Fifth. Fifth on the bench. Come when I’m first.”',
  'story.act3d.hush.say.board.gap': '“I’m going. Now!”',
  'story.act3d.hush.ans.board.gap': '“Go! The noise is on me.”',
  'story.act3d.hush.say.board.ball': '“Can I hold it?”',
  'story.act3d.hush.ans.board.ball': '“Two hands. It’s older than both of us.”',
  'story.act3d.hush.ans.board.silent': '“You can keep quiet. Look what’s down here.”',
  'story.act3d.hush.ans.board.seen': '“First time? Then I saw nobody.”',
  'story.act3d.hush.say.dad.pitch': '“Theirs.”',
  'story.act3d.hush.ans.dad.pitch': '“Good answer.”',
  'story.act3d.hush.say.dad.hand': '“Yours.”',
  'story.act3d.hush.ans.dad.hand': '“That sun. Right in the eyes.”',
  'story.act3d.hush.say.dad.scarf': '“I didn’t say.”',
  'story.act3d.hush.ans.dad.scarf': '“I didn’t always say, either.”',
  'story.act3d.hush.ans.dad.silent': '“All right. Let’s go home.”',
  'story.act3d.hush.ans.dad.seen': '“You’re shivering. Come here.”',
  'story.act3d.hush.say.ofir.mark': '“Depends whose it is.”',
  'story.act3d.hush.ans.ofir.mark': '“Somebody big’s.”',
  'story.act3d.hush.say.ofir.face': '“Till tomorrow.”',
  'story.act3d.hush.ans.ofir.face': '“Tomorrow. Right.”',
  'story.act3d.hush.say.ofir.ball': '“Catch!”',
  'story.act3d.hush.ans.ofir.ball': '“Again.”',
  'story.act3d.hush.ans.ofir.silent': '“Never mind.”',
  'story.act3d.hush.ans.ofir.seen': '“You know already. Don’t you?”',
  'story.act3d.hush.say.scarf.half': '“It’s mine. Both halves. I’ll tell you.”',
  'story.act3d.hush.ans.scarf.half': '“From the beginning. And sit.”',
  'story.act3d.hush.say.scarf.plate': '“No idea.”',
  'story.act3d.hush.ans.scarf.plate': '“Your rice. Eat.”',
  'story.act3d.hush.say.scarf.her': '“What did you tell him?”',
  'story.act3d.hush.ans.scarf.her': '“That you left the light on. And that he looked hungry too.”',
  'story.act3d.hush.ans.scarf.silent': '“He ate here too. Go to bed.”',
  'story.act3d.hush.ans.scarf.seen': '“And what’s that under the coat?”',
  'story.act3d.hush.ctl.keep': 'Hold it in',
  'story.act3d.hush.ctl.look': 'Look on',
  'story.act3d.hush.ctl.say': 'Say it',
  'story.act.cue.hush-hold': 'Finger down: he keeps it in',
  'story.act.cue.hush-look': 'Slide very slowly: only his eyes',
  'story.act.cue.hush-say': 'Let go, and he says it. Or don’t',
  'story.act.cue.hush-breath': 'No word yet. Look at something first',
  'story.act.cue.hush-steps': 'Steps. Don’t let go',
  'story.act.cue.hush-still': 'Eyes on you. Rest',
}
export const HUSH_PLUG = plug<HushS>({
  id: HUSH_ID, kind: 'hush', home: 'home', family: 'find', calm: true, track: 'against-the-concrete-wall', demo: 2.6, words: WORDS, cancel: s => { s.hand = s.key = false; s.down = null; s.moved = 0; s.loose = -2 },
  guide: ['Hold it', 'Finger down: hold it in. Slide slowly: his eyes. Let go: he says it.', 'While your finger rests, he keeps it in. Slide it slowly: only his eyes move. Let go and he says what he was looking at. To hold on to the end is an answer too.'],
  controls: [{id: 'keep', label: 'story.act3d.hush.ctl.keep', hold: true, keys: [' ']}, {id: 'look', label: 'story.act3d.hush.ctl.look', keys: ['ArrowRight', 'ArrowDown', 'd', 's']}, {id: 'say', label: 'story.act3d.hush.ctl.say', keys: ['Enter']}, {id: 'back', label: '', keys: ['ArrowLeft', 'ArrowUp', 'a', 'w']}],
  shows: (s, id) => s.phase === 'hold' && (id !== 'say' || s.look >= 0),
  press: (s, id, on) => {
    if (s.phase !== 'hold') return []
    if (id === 'keep') { if (on) { s.key = true; s.auto = false; return ['click'] } if (!s.key) return []; s.key = false; return release(s) }
    if (!on) return []
    // one thumb cannot hold a button and press another: with the buttons he keeps it in himself
    if (!s.key) s.auto = true
    return id === 'say' ? (s.look < 0 ? release(s) : aloud(s)) : glance(s, s.look < 0 ? 0 : (s.look + (id === 'back' ? 2 : 1)) % 3)
  },
  cue: (s, L) => {
    if (s.phase !== 'hold') return {line: ''}
    if (s.v === 'board' && s.on && holding(s) && s.spells[1] && s.t < s.spells[1][1]) return {line: L('hush-steps'), hot: true}
    if (s.t - s.breathT < 2.6 && s.breathT > 0) return {line: L('hush-breath'), hot: true}
    if (!holding(s)) return {line: L('hush-hold')}
    if (s.on && s.t - s.swallowT < 1.6) return {line: L('hush-still'), hot: true}
    // once he has looked at two things he knows how; after that the picture is left alone
    return {line: s.look < 0 && s.t < 14 ? L('hush-look') : s.look >= 0 && s.been.filter(Boolean).length < 2 && s.t < 16 ? L('hush-say') : ''}
  },
  stat: s => ({key: `story.act3d.stat.hush.${s.phase === 'quiet' ? 'silent' : s.phase === 'seen' ? 'seen' : 'spoke'}`, vars: {n: String(Math.round(s.held))}}),
  entry: s => [...ENTRY[s.v]], exit,
  // the place itself, and no more of it than there would be: a street under a kitchen window has nothing to say tonight
  air: (s, phase) => (s.v === 'dad' ? {name: 'crowd-real-murmur', level: phase === 'play' ? 0.12 * (1 - 0.7 * clamp(s.held / s.len)) : 0.05} : s.v === 'board' ? {name: 'crowd-real-murmur', level: s.on ? 0.3 : 0.16} : s.v === 'ofir' ? {name: 'amb-park', level: 0.14} : null),
  mouth: (who, s) => (who === 'mum' && s?.v === 'kitchen' ? (s.phase !== 'hold' && s.pt > RULE.say + 0.55 && word(s) === 'knee' || s.phase === 'quiet' && s.pt > 1.15 ? 1.24 : 1.5) /* bent over her board: over her head, never down on his knee */ : who === 'hero' ? 1.52 : who === 'mum' ? 1.62 : who === 'boy:0' ? 1.2 /* on his knees */ : who === 'mate' ? 1.48 : who === 'steward' ? 1.95 : 1.88),
  def: {
    kind: 'hush', start, step, input, tap, stars,
    result: s => resultOf(stars(s), {'script:hold-tongue:end': hushEnd(s) ?? `${s.v}-seen`, 'script:hold-tongue:way': s.phase === 'said' ? 'spoke' : s.phase === 'quiet' ? 'silent' : 'seen', 'script:hold-tongue:faced': s.faced, 'script:hold-tongue:held': Math.round(s.held)}),
    words: s => ({goal: `story.act3d.hush.goal.${s.phase === 'hold' ? s.v : s.phase === 'said' ? 'after' : s.phase}`, hint: 'story.act3d.hush.hint'}),
    say: line, meter: s => clamp(s.phase === 'hold' ? s.held / s.len : 1), plane: () => null, scene, hero, cast, cam: s => hushCam(s), score: s => Math.round(s.held), clock: s => PLACES[s.v].hour,
  },
})
