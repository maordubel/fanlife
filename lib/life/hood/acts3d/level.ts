/**
 * LIFE · the acts in the street — EYE LEVEL (eye-level): a small hand slips out of his, and from 1.80 m there is nothing
 * but heads. The thumb is HIS HEIGHT. Drag down and he kneels, and the forest of heads becomes a forest of legs, shoes
 * and light on the concrete; sideways he looks round; a thumb that keeps still calls the name, and the name carries only
 * down there, only the right way. Nobody is a needle here: first the same shoes on somebody else's boy, then one shoe on
 * its own, then two eyes that do not move. The last touch is the title: his eyes to the child's.
 *
 *   father  (chapter 25) his own child, the way he himself was once lost at eight. Low is where the answer is.
 *   third   (chapter 27) the lost one is his FATHER, at night, in somebody else's city, with his own son at his sleeve.
 *           The twist: down there every shoe is brown. The answer is above the heads, and it is the old man's whistle.
 *
 *   late    the father's own, after the last whistle of the big night: nobody goes home, the lamps are on, and the hand in
 *           his is a minute ago. His own father is in his chair at home by then, so he is not in it.
 *
 * The forty seconds are said once and then only heard (the heart, the crowd). A lost one is always found: only who found
 * him, how, and what he says are different. Pure: a seed, a clock, no dice.
 */
import type {ActCue} from '../acts/acts'
import {LAST_WHISTLE} from '../groundDay'
import type {FilmShot} from './film'
import {plug} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars} from './types'

type P2 = {u: number; v: number}
/** what his height is worth: low enough to see between the legs, high enough to see over the heads; how near his look has to be; the seconds */
export const LEVEL = {low: 0.62, high: 0.3, near: 0.3, worryS: 42, stillS: 0.26, breathS: 0.62, eyes: 0.9, aloneS: 13, shouts: 4} as const
type Leg = 'twin' | 'shoe' | 'child' | 'brown' | 'back' | 'paper'
/** a place that matters: what is there, which way it is from where he stands for it, and whether it is seen from below */
export type LevelMark = {k: Leg; at: P2; yaw: number; low: boolean}
/** one of the crowd: his place, who he is (four bodies), his shirt, and how fast he walks (0: he stands and waits) */
export type LevelFolk = {u: number; v: number; who: number; size: number; tint: number; sp: number; turn: number}
type Found = 'eyes' | 'sung' | 'brought' | 'whistle' | 'stood' | 'bench'
type Phase = 'let' | 'look' | 'walk' | 'pick' | 'meet' | 'come' | 'end'
/** the lens on its own round: what it goes round, which way from it, how far, how high, and what it looks at */
type Lens = {u: number; v: number; az: number; r: number; y: number; lu: number; ly: number; lv: number}
export type LevelS = Act3dState & {kind: 'level'; v: 'father' | 'third'; /** the father's own, at night, when the match is over */ late: boolean; phase: Phase; phaseT: number; side: 1 | -1; folk: readonly LevelFolk[]; marks: readonly LevelMark[]; leg: number; legT: number
  at: P2; from: P2; to: P2; h: number; yaw: number; /** the thumb: where it is, and what his height and look were when it came down */ thumb: {x: number; y: number; x0: number; y0: number; h: number; yaw: number} | null; /** a tap or a button on its way */ aim: {h: number | null; yaw: number | null}; turn: number
  still: number; breath: number; cool: number; voice: number; called: number; shouts: number; tries: number; wrong: number; worry: number; beat: number; hint: number; quiet: number; open: number; shoe: boolean; knew: {down: boolean; look: boolean; call: boolean}
  out: Found | null; level: number; hug: boolean; call: ActCall | null; line: {key: string; who: string; at: number; s: number} | null; lens: Lens}
export type LevelScene = {k: 'level'; v: LevelS['v']; late: boolean; phase: Phase; h: number; at: P2; yaw: number; side: 1 | -1; folk: readonly LevelFolk[]; marks: readonly LevelMark[]; leg: number; open: number; breath: number; /** seconds since he called (9: long ago), and whether it was answered */ voice: number; hint: number; worry: number; shoe: 'lost' | 'hand' | 'on' | null; level: number; out: Found | null; room: number; lens: Lens; k0: number}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
/** a step in the act's frame: 0 is away from us, positive turns to the left */
const go = (p: P2, a: number, d: number): P2 => ({u: p.u - Math.sin(a) * d, v: p.v + Math.cos(a) * d})
const l3 = (p: P2, y = 0): L3 => ({u: p.u, y, v: p.v})
/** a place told from a body: so far to its right, so high, so far before it */
const by = (p: P2, a: number, right: number, y: number, ahead: number): L3 => l3(go(go(p, a, ahead), a - Math.PI / 2, right), y)

/* ─── the place, dealt once ─── */
/** how far a child stands from a man who has gone down on his knees to him: an arm's length, two faces and the air between them */
const HOLD_D = 0.74
function deal(seed: number, v: LevelS['v']): Pick<LevelS, 'side' | 'folk' | 'marks'> {
  const n = seeded(seed), side = n() < 0.5 ? 1 : -1, folk: LevelFolk[] = [], one = (): Omit<LevelFolk, 'u' | 'v' | 'sp' | 'turn'> => ({who: Math.floor(n() * 4) % 4, size: 0.96 + 0.1 * n(), tint: Math.floor(n() * 997)}), marks: LevelMark[] = []
  const add = (k: Leg, from: P2, yaw: number, d: number, low: boolean) => { marks.push({k, at: go(from, yaw, d), yaw, low}); return go(from, yaw, d) }
  if (v === 'father') {
    // the same shoes, then one shoe on the other side, then a long way round: him
    const y0 = side * (0.6 + 0.3 * n()), twin = add('twin', {u: 0, v: 0}, y0, 3.1, true), s1 = go(twin, y0, -1.25), y1 = y0 - side * (1.35 + 0.35 * n()), shoe = add('shoe', s1, y1, 2.7, true), s2 = go(shoe, y1, -0.6), y2 = y1 - (n() < 0.5 ? side : -side) * (1.15 + 0.35 * n()); add('child', s2, y2, 3.3, true)
    // everybody waits for the gate: a place each, a step apart, and the ways he will look are kept
    const ways: [P2, P2][] = [[{u: 0, v: 0}, twin], [s1, shoe], [s2, marks[2]!.at]]
    for (let u = -6; u <= 6; u += 0.86) for (let q = -4.6; q <= 10; q += 0.86) { const p = {u: u + (n() - 0.5) * 0.44, v: q + (n() - 0.5) * 0.44}, f = one(), face = (n() - 0.5) * 0.7; if (ways.some(([a, b]) => off(p, a, b) < 0.5) || marks.some(m => Math.hypot(p.u - m.at.u, p.v - m.at.v) < 0.75)) continue; folk.push({...p, ...f, sp: 0, turn: n() < 0.14 ? Math.PI + face : face}) }
  } else {
    const y0 = side * (0.5 + 0.3 * n()), men = add('brown', {u: 0, v: 0}, y0, 3.4, true), s1 = go(men, y0, -1.7), back = Math.PI + 0.3 * (n() - 0.5); add('back', s1, back, 4.6, false); add('paper', s1, back + side * (0.75 + 0.35 * n()), 5.2, false)
    // everybody else walks to the gate behind them, and goes round the two who stand
    for (let i = 0; i < 136; i++) { const f = one(), against = n() < 0.13; folk.push({u: (n() * 2 - 1) * 6.6, v: n() * STREAM, ...f, sp: (against ? 1 : -1) * (0.85 + 0.5 * n()), turn: against ? 0 : Math.PI}) }
  }
  return {side, folk, marks}
}
/** how far a place is from the line between two others */
function off(p: P2, a: P2, b: P2): number { const du = b.u - a.u, dv = b.v - a.v, k = clamp(((p.u - a.u) * du + (p.v - a.v) * dv) / (du * du + dv * dv || 1)); return Math.hypot(p.u - a.u - du * k, p.v - a.v - dv * k) }
/** how long the stream is, end to end, before it comes round again, and where it starts */
const STREAM = 19, STREAM_AT = -10

/* ─── where they stand now ─── */
type Room = Pick<LevelScene, 'at' | 'room' | 'lens' | 'marks' | 'v' | 'leg'>
const step1 = {u: 0, v: 0}
/** round him it is clear, and nobody stands before the lens: whoever would be there has stepped back */
export function aside(s: Pick<Room, 'at' | 'room' | 'lens'>, p: P2, out: P2 = {u: 0, v: 0}): P2 {
  let u = p.u, v = p.v
  for (let i = 0; i < 2; i++) { const c = i ? s.lens : s.at, du = u - c.u, dv = v - c.v, r = Math.hypot(du, dv) || 1e-3, w = i ? 1 - smooth((Math.abs(wrap(Math.atan2(-du, dv) - s.lens.az)) - 0.5) / 0.95) : 1, want = i ? (s.lens.r + 0.8) * w : s.room; if (r < want) { u = c.u + du / r * want; v = c.v + dv / r * want } }
  out.u = u; out.v = v; return out
}
/** one of the crowd at this moment: his place, or where he has walked to; round the ones who stand still, and round the lens */
export function folkAt(s: Room, f: LevelFolk, t: number, out: P2): P2 {
  step1.u = f.u; step1.v = f.sp ? STREAM_AT + ((f.v + f.sp * t) % STREAM + STREAM) % STREAM : f.v
  if (s.v === 'third') for (const m of s.marks) { const R = m.k === 'brown' ? 1.35 : m.k === 'paper' && s.leg === 2 ? 0.8 : 0, du = step1.u - m.at.u, dv = step1.v - m.at.v, r = Math.hypot(du, dv) || 1e-3; if (r < R) { step1.u = m.at.u + du / r * R; step1.v = m.at.v + dv / r * R } }
  return aside(s, step1, out)
}

/* ─── the lens: at his shoulder, at his own height ─── */
const BACK = 2.02, SIDE = 0.62, LOW_BACK = 2.45
/** who stands before him at the end, and how near */
const FACE = {father: 0.8, third: 0.74} as const
function lensFor(s: LevelS): Lens {
  const mid = go(s.at, s.yaw, FACE[s.v] / 2)
  if (s.phase === 'meet' || (s.phase === 'end' && (s.out === 'eyes' || s.out === 'whistle' || s.out === 'sung'))) { const y = s.v === 'third' ? 1.55 : 1.18; return {...mid, az: s.yaw - Math.PI / 2 - 0.42, r: s.v === 'third' ? 3.05 : s.phase === 'end' ? 2.75 : 2.1, y, lu: mid.u, ly: y - (s.v === 'third' ? 0.14 : 0.2), lv: mid.v} }
  // a neighbour stands at the child's other side: seen from the side that is free
  if (s.phase === 'end' && s.out === 'brought') return {...mid, az: s.yaw + Math.PI / 2 + 0.5, r: 2.7, y: 1.3, lu: mid.u, ly: 1, lv: mid.v}
  // two on a bench and he before them: past his shoulder, wide enough for the empty place beside them
  if (s.phase === 'end' && s.out === 'bench') { const b = go(s.at, s.yaw, 1.5); return {...s.at, az: s.yaw + Math.PI + 0.68, r: 2.9, y: 1.62, lu: b.u, ly: 0.78, lv: b.v} }
  // the hand comes from behind him: from before him, so we see it first
  if (s.out === 'stood') return {...s.at, az: s.yaw - 0.24, r: 2.4, y: 1.56, lu: go(s.at, s.yaw + Math.PI / 2, 0.2).u, ly: 1.34, lv: go(s.at, s.yaw + Math.PI / 2, 0.2).v}
  const home = s.out !== null, k = smooth(s.h), back = home ? BACK : lerp(BACK, LOW_BACK, k), ahead = go(go(s.at, s.yaw, 3.4), s.yaw - Math.PI / 2, -0.12)
  // (down there it looks at the ground: above the belt there is nothing to see, and nothing is seen)
  return {...s.at, az: s.yaw + Math.PI + Math.atan2(SIDE, back), r: Math.hypot(back, SIDE), y: home ? lerp(1.85, 1.3, k) : lerp(1.96, 0.84, k), lu: ahead.u, ly: home ? 0.98 : lerp(1.72, -0.34, k), lv: ahead.v}
}
function follow(s: LevelS, dt: number): void {
  const w = lensFor(s), q = 1 - Math.exp(-dt * (s.phase === 'look' || s.phase === 'let' ? 11 : 3.4)), c = s.lens
  for (const k of ['u', 'v', 'r', 'y', 'lu', 'ly', 'lv'] as const) c[k] += (w[k] - c[k]) * q
  c.az += wrap(w.az - c.az) * q
}

/* ─── the rules ─── */
export function levelStart(o: {act: LevelS['act']; seed: number; level: number; v?: string}): LevelS {
  const v = o.v === 'third' ? 'third' : 'father'
  const s: LevelS = {act: o.act, kind: 'level', v, late: o.v === 'late', t: 0, done: false, lv: o.level, limit: 110, assist: false, fx: [], seed: o.seed, phase: 'let', phaseT: 0, ...deal(o.seed, v), leg: 0, legT: 0, at: {u: 0, v: 0}, from: {u: 0, v: 0}, to: {u: 0, v: 0}, h: 0, yaw: 0, thumb: null, aim: {h: null, yaw: null}, turn: 0,
    still: 0, breath: 0, cool: 0, voice: 9, called: 0, shouts: 0, tries: 0, wrong: 0, worry: 0, beat: 0, hint: 0, quiet: 0, open: 0, shoe: false, knew: {down: false, look: false, call: false}, out: null, level: 0, hug: false, call: null, line: null, lens: {u: 0, v: 0, az: 0, r: 0, y: 0, lu: 0, ly: 0, lv: 0}}
  s.lens = lensFor(s); return s
}
const LET_S = 2.1, GONE_S = 0.6
const stamp = (s: LevelS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.level.${key}`, at: s.t, good} }
const speak = (s: LevelS, key: string, who: string, secs = 2.8, wait = 0) => { s.line = {key: `story.act3d.level.say.${key}`, who, at: s.t + wait, s: secs} }
/** a new moment of it: his thumb stays where it is and starts again from how he stands now */
function to(s: LevelS, p: Phase): void { s.phase = p; s.phaseT = 0; s.still = 0; s.breath = 0; s.turn = 0; s.aim = {h: null, yaw: null}; rest(s) }
const rest = (s: LevelS) => { if (s.thumb) s.thumb = {x: s.thumb.x, y: s.thumb.y, x0: s.thumb.x, y0: s.thumb.y, h: s.h, yaw: s.yaw} }
const markOf = (s: LevelS): LevelMark => s.marks[Math.min(s.leg, 2)]!
const awry = (s: LevelS): number => wrap(markOf(s).yaw - s.yaw)
/** his height is the one this place is seen from, and he looks at it */
const right = (s: LevelS): boolean => (markOf(s).low ? s.h > LEVEL.low : s.h < LEVEL.high)
const facing = (s: LevelS): boolean => Math.abs(awry(s)) < LEVEL.near
const walkTo = (s: LevelS, p: P2) => { s.from = {...s.at}; s.to = p; to(s, 'walk') }
const ends = (s: LevelS, out: Found, p: Phase) => { s.out = out; to(s, p) }

/** a breath held long enough: the name, or the two fingers. What comes back depends on how high he is and where he looks */
function voice(s: LevelS): ActCue[] {
  s.still = 0; s.breath = 0; s.cool = 1.15; s.voice = 0; s.called++; s.knew.call = true
  const m = markOf(s), hit = right(s) && facing(s), high = s.h < LEVEL.high
  if (hit) {
    s.hint = 0
    if (m.k === 'twin') { stamp(s, 'twin', false); speak(s, 'twin', 'guard:1', 3); walkTo(s, go(m.at, m.yaw, -1.25)); return ['step', 'gauge-down'] }
    if (m.k === 'shoe') { walkTo(s, go(m.at, m.yaw, -0.6)); return ['reveal'] }
    if (m.k === 'child') { stamp(s, 'eyes', true); speak(s, 'child', 'kid', 2.4, 0.2); s.out = 'eyes'; walkTo(s, go(m.at, m.yaw, -FACE.father)); return ['tune', 'reveal'] }
    if (m.k === 'brown') { stamp(s, 'twin', false); speak(s, 'brown', 'kid', 2.8); walkTo(s, go(m.at, m.yaw, -1.7)); return ['step', 'gauge-down'] }
    if (m.k === 'back') { if (++s.tries < 2) { stamp(s, 'air', false); speak(s, 'air', 'kid', 2); return ['static'] } stamp(s, 'answer', true); speak(s, 'answer', 'kid', 3, 0.5); next(s); return ['whistle', 'reveal'] }
    stamp(s, 'note', true); s.out = 'whistle'; walkTo(s, go(m.at, m.yaw, -3.1)); return ['whistle', 'crowd-roar']
  }
  s.wrong++; s.hint = 1
  if (s.v === 'father' && high) {
    // up here nobody hears one man; again and again, and it is not one man any more
    s.shouts++; s.cool = 1.8; if (s.shouts >= LEVEL.shouts) { stamp(s, 'sung', true); speak(s, 'crowd', 'hero', 2); ends(s, 'sung', 'come'); return ['crowd-roar', 'clap'] }
    speak(s, `name.${Math.min(3, s.shouts)}`, 'hero', 1.7); return s.shouts === 1 ? ['crowd-murmur'] : ['crowd-murmur', 'clap']
  }
  if (s.v === 'third' && !high) { speak(s, 'under', 'hero', 1.8); return ['static'] }
  speak(s, s.v === 'father' ? 'where' : 'spit', s.v === 'father' ? 'hero' : 'kid', 1.8); return [s.v === 'father' ? 'crowd-murmur' : 'static']
}
function next(s: LevelS): void { s.leg++; s.legT = 0; s.open = 0; s.quiet = 0; s.hint = 0 }

export function levelStep(s: LevelS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; if (s.late && s.phase === 'let' && s.phaseT < GONE_S) s.phaseT = GONE_S - 1e-4 /* his hand was a minute ago: the film says it */; s.t += dt; s.phaseT += dt; s.legT += dt; s.voice += dt; s.cool = Math.max(0, s.cool - dt); s.hint = Math.max(0, s.hint - dt / 3.2)
  const moves = s.phase === 'look' || s.phase === 'meet', q = 1 - Math.exp(-dt * 13)
  if (moves) {
    const f = s.thumb, h0 = s.h, y0 = s.yaw
    if (f) { s.h += (clamp(f.h + (f.y - f.y0) / 0.26) - s.h) * q; if (s.phase === 'look') s.yaw += (f.yaw - (f.x - f.x0) * 3.1 - s.yaw) * q }
    else {
      if (s.aim.h !== null) { s.h += clamp(s.aim.h - s.h, -dt * 2.4, dt * 2.4); if (Math.abs(s.aim.h - s.h) < 0.005) s.aim.h = null }
      if (s.aim.yaw !== null) { const d = wrap(s.aim.yaw - s.yaw); s.yaw += clamp(d, -dt * 3.4, dt * 3.4); if (Math.abs(d) < 0.01) s.aim.yaw = null }
      s.yaw += s.turn * dt * 1.9
    }
    // past the knees going down, past the shoulders coming up: a step of the whole street
    if (h0 < LEVEL.low && s.h >= LEVEL.low) { s.knew.down = true; ev.push('step') }
    if (h0 > LEVEL.high && s.h <= LEVEL.high) ev.push('tick')
    if (Math.abs(s.yaw - y0) > 0.002 && Math.abs(wrap(s.yaw)) > 0.35) s.knew.look = true
  }
  if (s.phase === 'let') { if (s.phaseT > 0.6 && s.phaseT - dt <= 0.6) { stamp(s, 'gone', false); ev.push('crowd-murmur', 'gauge-down') } if (s.phaseT > LET_S) { to(s, 'look'); s.legT = 0; if (s.v === 'father' && !s.late) speak(s, 'dad', 'dad', 3.4, 2.2) } }
  else if (s.phase === 'look') {
    s.worry = clamp(s.worry + dt / (LEVEL.worryS - 2 * s.lv)); s.quiet += dt
    // no clock after the first look: his own heart
    s.beat += dt / lerp(1.25, 0.46, s.worry); if (s.beat >= 1) { s.beat -= 1; ev.push(BEAT) }
    const near = right(s) && Math.abs(awry(s)) < 0.5; s.open = clamp(s.open + (near ? dt * 1.9 : -dt * 1.2)); if (near && s.open > 0.02 && s.open - dt * 1.9 <= 0.02) ev.push('tick')
    // near enough is taken for near: his look settles on what is there
    if (s.thumb && near) { const d = awry(s) * Math.min(1, dt * 1.6); s.yaw += d; s.thumb.yaw += d }
    if (s.thumb && s.cool <= 0) { s.still += dt; s.breath = clamp((s.still - LEVEL.stillS) / LEVEL.breathS) } else { s.still = 0; s.breath = 0 }
    if (s.breath >= 1) ev.push(...voice(s))
    if (s.quiet > 6.5 && s.phase === 'look') { s.hint = 1; s.quiet = 2.5 }
    if (s.phase === 'look') {
      if (s.v === 'third' && s.leg === 1 && s.legT < 0.1 + dt && s.legT >= 0.1) speak(s, 'back', 'kid', 3.2)
      // he who stands where he is, and does nothing, is found: it is his father's own rule
      if (s.v === 'third' && !s.thumb && !s.assist && !s.called && s.t - LET_S > LEVEL.aloneS && s.h < LEVEL.high) { stamp(s, 'stood', true); ends(s, 'stood', 'come'); ev.push('reveal') }
      else if (s.worry >= 1) { const out = s.v === 'father' ? 'brought' : 'bench'; stamp(s, out, true); if (out === 'bench') { s.from = {...s.at}; s.to = benchFor(s) } ends(s, out, 'come'); ev.push('reveal', 'step') } }
  } else if (s.phase === 'walk') {
    const D = s.out ? 1.9 : 1.5, k = smooth(s.phaseT / D); s.at = {u: lerp(s.from.u, s.to.u, k), v: lerp(s.from.v, s.to.v, k)}; s.h += (0 - s.h) * (1 - Math.exp(-dt * 6)); s.yaw += awry(s) * Math.min(1, dt * 4); s.open = clamp(s.open + dt * 3)
    if (Math.floor(s.phaseT / 0.44) !== Math.floor((s.phaseT - dt) / 0.44)) ev.push('step')
    if (s.phaseT >= D) { s.at = {...s.to}
      if (markOf(s).k === 'shoe') { to(s, 'pick'); ev.push('step') }
      else if (s.out) { s.h = s.v === 'father' ? 0.25 : 0.62; to(s, 'meet'); if (s.v === 'father') speak(s, 'meet', 'kid', 2.6, 0.4); ev.push('tick') }
      else { s.h = 0; next(s); to(s, 'look') } }
  } else if (s.phase === 'pick') {
    s.h += ((s.phaseT < 1.25 ? 1 : 0) - s.h) * (1 - Math.exp(-dt * 6))
    if (!s.shoe && s.phaseT > 0.85) { s.shoe = true; stamp(s, 'shoe', true); speak(s, 'shoe', 'hero', 2.4); ev.push('keep', 'crowd-murmur') }
    if (s.phaseT > 1.9) { s.h = 0; next(s); to(s, 'look') }
  } else if (s.phase === 'meet') {
    // the last of it: not to him, to his eyes. A thumb that does not know is helped
    if (!s.thumb && s.phaseT > 5) s.aim.h = s.v === 'father' ? 1 : 0
    const at = s.v === 'father' ? s.h > LEVEL.eyes : s.h < 1 - LEVEL.eyes, was = s.level; s.level = clamp(s.level + (at ? dt / 0.7 : -dt * 2)); if (at && was === 0) ev.push('tick')
    if (s.level >= 1) { s.hug = !!s.thumb || s.assist; stamp(s, 'level', true); speak(s, `end.${s.out}${s.out === 'eyes' && !s.hug ? s.late ? '.late' : '.hand' : ''}`, s.v === 'father' ? 'kid' : 'dad', 6, 0.9); burst(s, 'confetti', by(s.at, s.yaw, 0, 2, 0.4), 12); ends(s, s.out!, 'end'); ev.push('objective', 'keep') }
  } else if (s.phase === 'come') {
    if (s.out === 'bench') { const k = smooth(s.phaseT / COME_S); s.at = {u: lerp(s.from.u, s.to.u, k), v: lerp(s.from.v, s.to.v, k)}; s.yaw += wrap(benchYaw(s) - s.yaw) * Math.min(1, dt * 3) }
    const low = s.out === 'sung' || s.out === 'brought' ? smooth((s.phaseT - COME_S * 0.55) / 0.9) : 0; s.h += (low - s.h) * (1 - Math.exp(-dt * 7))
    if (s.out === 'sung' && Math.floor(s.phaseT / 0.55) !== Math.floor((s.phaseT - dt) / 0.55)) ev.push('clap')
    if (s.phaseT >= COME_S) { speak(s, `end.${s.out}`, s.out === 'sung' ? 'kid' : s.out === 'stood' ? 'dad' : 'neighbour', 6, 0.2); s.hug = s.out === 'sung'; to(s, 'end'); ev.push('objective', 'keep') }
  } else if (s.phaseT > 3) { s.done = true; ev.push('objective') }
  if (s.phase === 'end' && s.v === 'father') s.h += (1 - s.h) * (1 - Math.exp(-dt * 6))
  follow(s, dt); return ev
}
/** his heart, heard and felt: the crew's drum, once (the game's own `heart` is not among an act's cues) */
const BEAT: ActCue = 'drum'
const COME_S = 2.6
/** the bench under the gate's lamp, and where he stops before it */
const BENCH: P2 = {u: 0, v: -5.4}
const benchOf = (s: Pick<LevelS, 'side'>): P2 => ({u: s.side * 3.1, v: BENCH.v})
const benchYaw = (s: LevelS): number => Math.atan2(-(benchOf(s).u - s.from.u), benchOf(s).v - s.from.v)
const benchFor = (s: LevelS): P2 => { const b = benchOf(s), d = Math.hypot(b.u - s.at.u, b.v - s.at.v), k = (d - 1.9) / d; return {u: lerp(s.at.u, b.u, k), v: lerp(s.at.v, b.v, k)} }

export function levelInput(s: LevelS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}}): ActCue[] {
  if (s.done) return []
  s.quiet = 0
  if (i.k === 'up') { s.thumb = null; s.still = 0; s.breath = 0; return [] }
  if (i.k === 'down' || !s.thumb) { s.thumb = {x: i.p.x, y: i.p.y, x0: i.p.x, y0: i.p.y, h: s.h, yaw: s.yaw}; s.aim = {h: null, yaw: null}; s.turn = 0; s.still = 0; return ['tick'] }
  // a thumb is never quite still: less than a hair is still
  if (Math.hypot(i.p.x - s.thumb.x, i.p.y - s.thumb.y) > 0.011) { s.still = 0; s.thumb.x = i.p.x; s.thumb.y = i.p.y
    // dragged past the end of his reach, it starts again from there: coming back up answers at once
    const f = s.thumb, h = f.h + (f.y - f.y0) / 0.26; if (h > 1 || h < 0) { f.h = clamp(h); f.y0 = f.y } }
  return []
}
/** one touch, the right next thing: his height, then his look, then his voice */
export function levelTap(s: LevelS): ActCue[] {
  if (s.done) return []
  s.assist = true; s.thumb = null; s.quiet = 0
  if (s.phase === 'meet') { s.aim.h = s.v === 'father' ? 1 : 0; return ['step'] }
  if (s.phase !== 'look') return []
  if (!right(s)) { s.aim.h = markOf(s).low ? 1 : 0; return ['step'] }
  if (Math.abs(awry(s)) > 0.12) { s.aim.yaw = markOf(s).yaw; return ['tick'] }
  return s.cool > 0 ? [] : voice(s)
}
export const levelStars = (s: LevelS): Stars => capped(s, (!s.out ? 0 : s.out === 'eyes' || s.out === 'whistle' ? (s.worry < 0.82 ? 3 : 2) : s.out === 'sung' || s.out === 'stood' ? 2 : 1) as Stars)

/* ─── the people in it ─── */
type Cast = ArenaActor & {who: string}
/** how low he is, as his body does it: bent, then on his knees */
const bent = (h: number): ArenaPose => (h > 0.86 ? {knees: true} : h > 0.03 ? {crouch: h / 0.86} : {})
/** the child's hand in his, before it slips */
const HOLD: L3 = {u: -0.31, y: 0.8, v: 0.14}
function hero(s: LevelS, film = false): ArenaActor {
  const {at, yaw, h} = s, up = lerp(1.57, 1.08, smooth(h)), ahead = lerp(0.17, 0.36, smooth(h)), walk = s.phase === 'walk' || (s.phase === 'come' && s.out === 'bench'), before = (r: number, y: number, a: number) => by(at, yaw, r, y, a)
  const pose: ArenaPose = {speed: walk ? 1.5 : 0, mood: s.phase === 'end' ? 'smile' : s.phase === 'meet' ? 'warm' : 'worried', lookDown: s.phase === 'pick' ? 0.6 : s.phase === 'meet' && s.v === 'father' ? lerp(0.5, 0, h) : 0, ...(walk ? {} : bent(h))}
  if (s.phase === 'let') { if (s.v === 'father' && s.phaseT < GONE_S && (!s.late || film)) { pose.reachL = HOLD; pose.grip = 0.7; pose.mood = 'smile' } else if (s.v === 'third') pose.mood = s.phaseT < 0.6 ? 'smile' : 'surprised'; else pose.mood = 'surprised' }
  // hands round the mouth for a name; two fingers for a whistle
  const calls = s.phase === 'look' ? Math.max(smooth(s.breath * 1.5), s.voice < 0.7 ? 1 : 0) : 0
  if (calls > 0.15) { pose.reachR = before(0.07, up, ahead); if (s.v === 'father') pose.reachL = before(-0.07, up, ahead) }
  if (s.phase === 'pick') pose.reachR = s.phaseT < 0.9 ? before(0.05, lerp(0.5, 0.09, smooth(s.phaseT / 0.7)), 0.56) : before(0.12, 0.92, 0.4)
  if (s.shoe && s.phase !== 'end' && !pose.reachR && s.phase !== 'pick') { pose.reachR = before(0.24, lerp(1.02, 0.72, smooth(h)), 0.3); pose.grip = 0.6 }
  if (s.phase === 'end') {
    const k = smooth(s.phaseT / 0.7)
    if (s.out === 'eyes' || s.out === 'sung') { if (s.hug) { /* two hands on two small shoulders, and nothing between their eyes */ pose.reachL = before(-0.17, 0.93, lerp(0.4, HOLD_D - 0.07, k)); pose.reachR = before(0.17, 0.93, lerp(0.4, HOLD_D - 0.07, k)); pose.grip = 0 /* open: a closed one before a small neck reads as a hold */; pose.mood = 'laugh' } else pose.reachR = before(-0.12, 0.78, 0.52) }
    else if (s.out === 'brought') pose.reachR = before(-0.1, 0.8, 0.55)
    else if (s.out === 'whistle') { pose.reachR = before(0.19, 1.46, lerp(0.3, 0.62, k)); pose.grip = 0 /* open, on the shoulder: a fist there was a shove (26.12.2026) */; pose.mood = 'laugh' }
    else if (s.out === 'stood') pose.reachR = before(-0.22, 1.36, 0.12)
  }
  return {at: l3(at), face: yaw, pose}
}
function cast(s: LevelS, film = false): Cast[] {
  const out: Cast[] = [], {at, yaw} = s, over = s.phase === 'end', k = s.phase === 'come' ? smooth(s.phaseT / COME_S) : 1, put = (who: string, p: P2, face: number, pose: ArenaPose, clear = true) => out.push({who, at: l3(clear ? aside(roomOf(s), p) : p), face, pose}), facingHim = yaw + Math.PI
  if (s.v === 'father') {
    // his father beside him, the paper folded: he has stood where the child stands now
    if (!s.late && s.leg === 0 && s.phase !== 'come' && !over) put('dad', {u: 1.15, v: 1.9}, s.phase === 'let' ? 0.3 : Math.atan2(-(at.u - 1.15), at.v - 1.9), {speed: 0, mood: s.phase === 'let' ? 'warm' : 'worried', reachL: by({u: 1.15, v: 1.9}, s.phase === 'let' ? 0.3 : 2.6, -0.2, 1.02, 0.3), grip: 0.5})
    if (s.phase === 'let' && (!s.late || film)) { const run = clamp((s.phaseT - 0.6) / 1.3), p = {u: lerp(-0.6, -1.5, run), v: lerp(0.1, 2.1, run)}; put('kid', p, run > 0 ? 0.42 : 0, {speed: run > 0 && run < 1 ? 1.7 : 0, mood: 'laugh', ...(s.phaseT < 0.6 ? {reachR: HOLD, grip: 0.7} : {})}, false) }
    // between him and the place he looks for stand two backs; a man on his knees, and they step aside and look down
    const m = markOf(s), eyes = s.out === 'eyes', backs = m.k === 'shoe' ? [['guard:2', 0.6]] as const : [['guard:0', 0.46], ['guard:1', 0.7]] as const, o = smooth(s.open), base = s.phase === 'walk' ? s.from : at, look = s.phase === 'look' || s.phase === 'walk' || s.phase === 'let' || (eyes && s.phase === 'meet')
    if (look) { const from = eyes && s.phase === 'meet' ? s.from : base, d = Math.hypot(m.at.u - from.u, m.at.v - from.v); backs.forEach(([who, f], i) => { const his = m.k === 'twin' && i === 1, sd = i ? -1 : 1, p = by(from, m.yaw, lerp(0.3 * (1 - f), sd * (his ? 0.62 : 0.86), o), 0, d * f), him = Math.atan2(-(at.u - p.u), at.v - p.v)
      put(who, p, m.yaw + (him - m.yaw) * smooth(o * 1.6 - 0.5), {speed: 0, mood: o > 0.5 ? 'warm' : 'neutral', lookDown: o > 0.5 ? 0.45 * s.h : 0, ...(his && s.phase === 'walk' && s.phaseT < 1.2 ? {gesture: 'point' as const} : {})}) }) }
    // two eyes that do not move
    if (m.k === 'child' && (look || (over && eyes))) { const heard = eyes ? 1 : 0, happy = over; const hugs = over && s.hug, by0 = hugs ? by(at, yaw, 0, 0, lerp(0.86, HOLD_D, smooth(s.phaseT / 0.7))) : m.at; put('kid', by0, hugs ? yaw + Math.PI : m.yaw + Math.PI, {speed: 0, mood: happy ? 'laugh' : heard ? 'smile' : 'worried', lookDown: heard ? lerp(-0.45, 0, clamp(s.h * (s.phase === 'walk' ? 0 : 1))) : 0.35, ...(over ? (s.hug ? {/* he holds on to the arms that hold him */ reachL: by(at, yaw, 0.17, 0.8, HOLD_D - 0.3), reachR: by(at, yaw, -0.17, 0.8, HOLD_D - 0.3), grip: 0.15} : {reachR: by(at, yaw, -0.12, 0.78, 0.52)}) : {})}, false) }
    if (s.out === 'sung') put('kid', by(at, yaw, 0.05, 0, lerp(4.6, FACE.father, k)), facingHim, {speed: over ? 0 : k < 0.96 ? 1.5 : 0, mood: 'laugh', joy: 1, celebrate: !over && s.phaseT < COME_S - 0.5, ...(over ? {/* he holds on to the arms that hold him */ reachL: by(at, yaw, 0.17, 0.8, HOLD_D - 0.3), reachR: by(at, yaw, -0.17, 0.8, HOLD_D - 0.3), grip: 0.15} : {})}, false)
    if (s.out === 'brought') { const d = lerp(4.6, 0.92, k), hold = by(at, yaw, 0.2, 0.86, d); put('neighbour', by(at, yaw, 0.52, 0, d + 0.14), facingHim, {speed: k < 0.96 ? 1.4 : 0, mood: 'warm', lookDown: 0.25, reachR: hold, grip: 0.7}, false); put('kid', by(at, yaw, -0.08, 0, d), facingHim, {speed: k < 0.96 ? 1.4 : 0, mood: over ? 'smile' : 'neutral', reachL: hold, ...(over ? {reachR: by(at, yaw, -0.1, 0.8, 0.55)} : {}), grip: 0.6}, false) }
  } else {
    // his son at his sleeve; when he knows which way, he shows it
    const m = markOf(s), leads = s.leg === 1 && (s.phase === 'look' || s.phase === 'walk'), shows = leads && s.legT > 0.05, near = s.phase === 'let' ? {u: 0.55, v: 1.0} : shows ? l3(go(at, m.yaw, 1.5)) : by(at, yaw, -0.66, 0, over || s.phase === 'meet' ? -0.25 : 0.2), alone = s.out === 'stood'
    put('kid', alone ? by(at, yaw, 0.6, 0, 0.1) : near, shows ? (s.legT < 2.4 ? m.yaw + Math.PI : m.yaw) : s.phase === 'let' ? Math.PI * 0.86 : yaw, {speed: s.phase === 'walk' ? 1.5 : 0, mood: s.phase === 'let' ? 'laugh' : over || s.out ? 'smile' : 'worried', ...(shows ? {gesture: 'point' as const} : {}), ...(s.leg === 0 && s.phase === 'look' ? bent(s.h * 0.8) : {})}, false)
    if (s.phase === 'let') { const run = smooth((s.phaseT - 0.7) / 1.4); put('mate', {u: lerp(1.2, 3.4, run), v: lerp(1.75, 2.6, run)}, run > 0 ? -1.3 : 2.5, {speed: run > 0.02 && run < 0.98 ? 1.6 : 0, mood: 'neutral'}, false)
      const back = smooth((s.phaseT - 0.3) / 1.8); put('dad', {u: lerp(-0.8, -1.9, back), v: lerp(0.35, -2.4, back)}, back > 0 ? 2.75 : 0.1, {speed: back > 0.02 && back < 0.98 ? 1.4 : 0, mood: 'warm', lookDown: 0.3, reachR: back > 0 ? null : {u: -0.62, y: 1.12, v: 0.72}, grip: 0.4}, false) }
    // the folded paper over all the heads
    if (s.leg === 2 && (s.phase === 'look' || s.out === 'whistle')) { const done = s.phase === 'meet' || over, w = s.phase === 'walk' ? smooth(s.phaseT / 1.9) : done ? 1 : 0, end = go(done ? at : s.to, m.yaw, FACE.third), p = w > 0 ? {u: lerp(m.at.u, end.u, w), v: lerp(m.at.v, end.v, w)} : m.at, f = m.yaw + Math.PI
      put('dad', p, f, {speed: w > 0 && w < 1 ? 1.2 : 0, mood: over ? 'laugh' : 'smile', grip: over ? 0 : 0.6, reachR: w > 0.4 ? (over ? by(p, f, 0.19, 1.43, lerp(0.3, 0.6, smooth(s.phaseT / 0.7))) : null) : by(p, f, 0.2 + 0.1 * Math.sin(s.t * 5), 2.04, 0.16)}, false) }
    if (alone) { const a = lerp(2.6, 0.2, k), p = by(at, yaw, lerp(-1.3, -0.46, k), 0, -a); put('dad', p, yaw + 0.12, {speed: k < 0.96 ? 0.9 : 0, mood: 'warm', ...(over || k > 0.75 ? {reachR: by(at, yaw, -0.14, 1.46, -0.02)} : {})}, false) }
    if (s.out === 'bench') { const b = benchOf(s), f = Math.atan2(-(s.to.u - b.u), s.to.v - b.v); put('dad', l3(by(b, f, -0.36, 0, 0)), f, {sit: true, mood: over ? 'smile' : 'warm', lookDown: 0.1}, false); put('neighbour', l3(by(b, f, 0.36, 0, 0)), f, {sit: true, mood: 'warm'}, false) }
    if (over && !alone) put('mate', by(at, yaw, 1.05, 0, -0.5), yaw + 0.25, {speed: 0, mood: 'smile'}, false)
  }
  return out
}
/** how much room they give: they close in when the hand is gone, and open again when he has found him */
const roomFor = (s: LevelS): number => (s.phase === 'let' ? lerp(2.15, 1.05, smooth(s.phaseT / 1.8)) : s.phase === 'come' ? lerp(1.05, 2.3, smooth(s.phaseT / 1.6)) : s.phase === 'meet' ? lerp(1.05, 1.9, smooth(s.phaseT)) : s.phase === 'end' ? 2.4 : 1.05)
const roomOf = (s: LevelS) => ({at: s.at, room: roomFor(s), lens: s.lens})
const scene = (s: LevelS): LevelScene => ({k: 'level', v: s.v, late: s.late, phase: s.phase, h: s.h, at: {...s.at}, yaw: s.yaw, side: s.side, folk: s.folk, marks: s.marks, leg: s.leg, open: s.open, breath: s.breath, voice: Math.min(9, s.voice), hint: s.hint, worry: s.worry, shoe: s.v === 'third' ? null : s.phase === 'end' && s.out === 'eyes' ? 'on' : s.shoe ? 'hand' : 'lost', level: s.level, out: s.out, room: roomFor(s), lens: {...s.lens}, k0: s.phaseT})
const cam = (s: LevelS, aspect: number): ArenaCam => { const c = s.lens, p = go(c, c.az, c.r), close = s.phase === 'meet' || s.phase === 'end', low = smooth(s.h); return {at: l3(p, c.y), look: {u: c.lu, y: c.ly, v: c.lv}, fov: aspect < 1 ? (close ? 52 : lerp(62, 52, low)) : close ? 38 : lerp(46, 40, low), rate: 16} }

/* ─── its film: the hand, the shoes, and then only heads ─── */
type View = [L3, L3, number]
const shot = (s: number, a: View, b: View, cue?: FilmShot['cue']): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const v3 = (u: number, y: number, v: number): L3 => ({u, y, v})
function entry(s: LevelS): FilmShot[] {
  if (s.v === 'third') return [
    // three of them and the old one, facing us, everybody else going past
    shot(1.7, [v3(0.35, 1.5, 1.95), v3(-0.45, 1.35, 0.2), 52], [v3(0.1, 1.5, 1.85), v3(-0.55, 1.35, 0.2), 46], 'crowd-swell'),
    shot(1.5, [v3(-1.5, 0.26, 1.45), v3(-0.8, 0.12, 0.45), 32], [v3(-1.35, 0.26, 1.3), v3(-0.8, 0.12, 0.45), 28], 'step'),
    shot(2, [v3(0.5, 1.2, -1.75), v3(0, 1.3, 3), 58], [v3(0.62, 2, -1.85), v3(0.1, 1.72, 4), 60], 'heart')]
  return [
    // one small hand in his; the shoes, which are the whole game; and then up, to where there is nothing but heads
    shot(1.6, [v3(-0.95, 1.0, 1.75), v3(-0.35, 0.82, 0.1), 34], [v3(-0.85, 0.95, 1.5), v3(-0.33, 0.8, 0.1), 29], 'crowd-swell'),
    shot(1.6, [v3(-1.15, 0.3, 1.55), v3(-0.6, 0.13, 0.16), 44], [v3(-1.05, 0.27, 1.35), v3(-0.6, 0.11, 0.16), 38], 'step'),
    shot(2, [v3(0.55, 0.75, -1.8), v3(-0.1, 0.75, 3), 58], [v3(0.62, 2, -1.9), v3(0.05, 1.74, 4), 60], 'heart')]
}
/** the side of the two of them with the fewest people standing close behind it: their faces are the picture, not a stranger's belt */
function clearSide(s: LevelS): 1 | -1 {
  const sc = scene(s), out: P2 = {u: 0, v: 0}, mid = by(s.at, s.yaw, 0, 0, 0.4); let far = 0
  for (const f of s.folk) { folkAt(sc, f, s.t, out); const du = out.u - mid.u, dv = out.v - mid.v, a = by({u: 0, v: 0}, s.yaw, 1, 0, 0), side = du * a.u + dv * a.v, along = Math.abs(-du * a.v + dv * a.u); if (along < 1.1 && Math.abs(side) < 5) far += Math.sign(side) / Math.max(1, Math.abs(side)) }
  return far > 0 ? -1 : 1
}
function exit(s: LevelS, _hero: L3, good: boolean): FilmShot[] {
  const {at, yaw} = s, eye = s.v === 'father' ? 1.05 : 1.42, mid = by(at, yaw, 0, eye, 0.4), q = good ? clearSide(s) : 1, w = (r: number, y: number, a: number) => by(at, yaw, r * q, y, a)
  // close on two faces at one height, then up through the heads until they are two among all of them
  if (good) return [shot(3.6, [w(1.75, eye + 0.12, 0.05), mid, 40], [w(1.6, eye + 0.1, 0.15), mid, 38]), shot(7, [w(2.3, 2.7, -1.6), mid, 46], [w(3.6, 5.4, -4.2), w(0, 1.1, 1.2), 50])]
  return [shot(8, [w(-2.4, 3.1, -2.6), w(0, 1, 0.3), 46], [w(-3.4, 4.4, -4.4), w(0.2, 1.1, 1.4), 44])]
}

/* ─── what is said ─── */
const goalOf = (s: LevelS): string => {
  const m = markOf(s), r = right(s)
  if (s.phase === 'let') return s.phaseT < 0.6 ? 'with' : 'gone'
  if (s.phase === 'walk') return s.out ? 'there' : 'through'
  if (s.phase === 'pick') return 'pick'
  if (s.phase === 'meet') return s.v === 'father' ? 'eyes' : 'straight'
  if (s.phase === 'come' || s.phase === 'end') return `end.${s.out}`
  if (s.leg === 0 && s.legT < 2.4) return s.v === 'father' ? 'forty' : 'forty.third'
  if (m.k === 'back') return r && facing(s) ? 'fingers' : r ? 'back' : 'over'
  if (m.k === 'paper') return r && facing(s) ? 'whistle' : r ? 'paper' : 'over'
  if (!r) return m.k === 'brown' ? 'brown' : 'heads'
  return facing(s) ? (m.k === 'shoe' ? 'one' : m.k === 'child' ? 'two' : 'still') : 'shoes'
}
export const LEVEL_ID = 'eye-level'
const CTL = {down: 'story.act3d.level.ctl.down', up: 'story.act3d.level.ctl.up', left: 'story.act3d.level.ctl.left', right: 'story.act3d.level.ctl.right', call: 'story.act3d.level.ctl.call', whistle: 'story.act3d.level.ctl.whistle'} as const

export const LEVEL_PLUG = plug<LevelS>({
  id: LEVEL_ID, kind: 'level', home: 'street', family: 'find', calm: true, track: 'steps-to-the-terrace', demo: 0.85,
  controls: [{id: 'down', label: CTL.down, keys: ['ArrowDown', 's']}, {id: 'up', label: CTL.up, keys: ['ArrowUp', 'w']}, {id: 'left', label: CTL.left, hold: true, keys: ['ArrowLeft', 'a']}, {id: 'right', label: CTL.right, hold: true, keys: ['ArrowRight', 'd']}, {id: 'call', label: CTL.call, keys: [' ', 'Enter']}, {id: 'whistle', label: CTL.whistle, keys: [' ', 'Enter']}],
  shows: (s, id) => (s.phase === 'meet' ? id === (s.v === 'father' ? 'down' : 'up') : s.phase === 'look' && (id === 'down' ? s.h < 0.5 : id === 'up' ? s.h >= 0.5 : id === 'call' ? s.v === 'father' : id === 'whistle' ? s.v === 'third' : true)),
  press: (s, id, on) => {
    if (id === 'left' || id === 'right') { s.turn = on ? (id === 'left' ? 1 : -1) : 0; s.quiet = 0; if (on) { s.thumb = null; s.aim.yaw = null } return [] }
    if (!on || s.done) return []
    s.quiet = 0; if (id === 'down' || id === 'up') { s.thumb = null; s.aim.h = id === 'down' ? 1 : 0; return ['step'] }
    return s.phase === 'look' && s.cool <= 0 ? voice(s) : []
  },
  // (a finger the phone took is not a man who stopped looking: he stays as he is)
  cancel: s => { s.thumb = null; s.turn = 0; s.still = 0; s.breath = 0 },
  cue: (s, L) => { const slow = s.quiet > 4, up = !markOf(s).low, f = facing(s), r = right(s)
    if (s.phase === 'meet') return {line: L(s.v === 'father' ? 'level-down' : 'level-up'), value: s.level}
    if (s.phase !== 'look') return {line: ''}
    if (!r) return up ? {line: s.leg === 1 || slow ? L('level-up') : ''} : {line: !s.knew.down || slow ? L('level-down') : ''}
    if (!f) return {line: !s.knew.look || slow ? L('level-look') : ''}
    return {line: !s.knew.call || slow || (s.v === 'third' && s.leg === 1) ? L('level-still') : '', hot: true, value: s.breath} },
  stat: s => ({key: `story.act3d.stat.level${s.out && s.out !== 'eyes' ? '.' + s.out : ''}`, vars: {n: String(Math.max(1, Math.round(s.worry * (LEVEL.worryS - 2 * s.lv))))}}),
  entry, exit, mouth: who => (who === 'kid' ? 1.42 : who === 'hero' ? 1.66 : 2),
  // from up there it is loud and it is nobody; down there it is far away, as if under water
  air: (s, phase) => (phase === 'intro' ? {name: 'crowd-real-murmur', level: 0.3} : phase === 'result' ? {name: 'crowd-real-after', level: 0.28} : s.out === 'sung' ? {name: 'crowd-real-build', level: 0.75} : {name: 'crowd-real-murmur', level: s.phase === 'meet' || s.phase === 'end' ? 0.08 : lerp(0.62, 0.12, smooth(s.h)) + 0.14 * s.worry}),
  guide: ['Go down to his height', 'Down: kneel. Sideways: look. Still: call.', 'Your thumb is how tall you are. Down: you see between the legs. Sideways: you look round. Keep still and you call his name. Up: you stand and see over the heads.'],
  def: {
    kind: 'level', start: levelStart, step: levelStep, input: levelInput, tap: levelTap, stars: levelStars, plane: () => null, score: s => s.leg, meter: s => clamp((s.out ? 3 : s.leg) / 3), clock: s => (s.v === 'third' ? 20 * 60 + 35 : s.late ? LAST_WHISTLE + 4 : 17 * 60 + 12),
    result: s => resultOf(levelStars(s), {'script:eye-level:found': s.out ?? (s.v === 'third' ? 'bench' : 'brought'), 'script:eye-level:hug': s.hug, 'script:eye-level:calls': s.called, ...(s.v === 'father' ? {'script:eye-level:shoe': s.shoe} : {'script:eye-level:whistled': s.out === 'whistle'})}),
    words: s => ({goal: `story.act3d.level.goal.${goalOf(s)}`, hint: `story.act3d.level.hint${s.v === 'third' ? '.third' : ''}`}),
    say: s => (s.phase === 'let' && s.v === 'third' && s.phaseT > 0.7 ? {key: 'story.act3d.level.say.mate', who: 'mate'} : s.line && s.t >= s.line.at && s.t < s.line.at + s.line.s ? {key: s.line.key, who: s.line.who} : null),
    scene, hero, cast, cam,
  },
  words: {
    'story.act.eye-level.title': 'Eye level',
    'story.act.eye-level.title.third': 'The third time',
    'story.act.eye-level.cut.1': 'A small hand in yours',
    'story.act.eye-level.cut.2': 'His shoes. Remember them',
    'story.act.eye-level.cut.3': 'And then only heads',
    'story.act.eye-level.cut.1.late': 'His hand, a minute ago',
    'story.act.eye-level.cut.1.third': 'Somebody else’s city',
    'story.act.eye-level.cut.2.third': 'His shoes: brown, as ever',
    'story.act.eye-level.cut.3.third': 'He was right behind us',
    'story.act.eye-level.story.eyes': 'You went down to him. He had not moved.',
    'story.act.eye-level.story.sung': 'The whole end called his name. He thinks he has a song.',
    'story.act.eye-level.story.brought': 'Somebody brought him to you by the hand. Once somebody carried you.',
    'story.act.eye-level.story.whistle': 'He taught you that whistle for forty years. Tonight he answered it.',
    'story.act.eye-level.story.stood': 'You stood still, and he found you. As it always was.',
    'story.act.eye-level.story.bench': 'He was not alone for a minute. Somebody sat with him.',
    'story.act3d.do.eye-level': 'Find him before the match does',
    'story.act3d.do.eye-level.late': 'Nobody goes home. Find him',
    'story.act3d.do.eye-level.third': 'This time it is your father',
    'story.act3d.how.level': 'Your thumb is your height. Down to kneel, sideways to look, still to call.',
    'story.act3d.tap.level': 'Look for him',
    'story.act3d.score.level': 'Found',
    'story.act3d.stat.level': '{n} seconds, and then his eyes',
    'story.act3d.stat.level.sung': 'One name, a whole end',
    'story.act3d.stat.level.brought': '{n} seconds that felt like a season',
    'story.act3d.stat.level.whistle': '{n} seconds, two fingers, one answer',
    'story.act3d.stat.level.stood': 'You did not move. He did',
    'story.act3d.stat.level.bench': 'A bench, a lamp, two men',
    'story.act3d.level.goal.with': 'Hold his hand',
    'story.act3d.level.goal.gone': 'His hand is gone',
    'story.act3d.level.goal.forty': 'Forty seconds. Find him',
    'story.act3d.level.goal.forty.third': 'He always stays behind',
    'story.act3d.level.goal.heads': 'Only heads. Go down',
    'story.act3d.level.goal.shoes': 'His shoes. Look round',
    'story.act3d.level.goal.still': 'Those shoes. Still, and call',
    'story.act3d.level.goal.one': 'One small shoe. Keep still',
    'story.act3d.level.goal.two': 'Two eyes. Keep still, call',
    'story.act3d.level.goal.brown': 'Brown shoes. Go down',
    'story.act3d.level.goal.back': 'Turn right round',
    'story.act3d.level.goal.over': 'Stand up. Over the heads',
    'story.act3d.level.goal.fingers': 'Two fingers. Keep still',
    'story.act3d.level.goal.paper': 'A whistle. Where from?',
    'story.act3d.level.goal.whistle': 'His paper! Whistle back',
    'story.act3d.level.goal.through': 'Through them',
    'story.act3d.level.goal.pick': 'His shoe',
    'story.act3d.level.goal.there': 'There he is',
    'story.act3d.level.goal.eyes': 'Down to his eyes',
    'story.act3d.level.goal.straight': 'Stand up straight',
    'story.act3d.level.goal.end.eyes': 'Here',
    'story.act3d.level.goal.end.sung': 'All of them, one name',
    'story.act3d.level.goal.end.brought': 'By the hand',
    'story.act3d.level.goal.end.whistle': 'He answered',
    'story.act3d.level.goal.end.stood': 'A hand behind you',
    'story.act3d.level.goal.end.bench': 'He was not alone',
    'story.act3d.level.hint': 'Whoever is lost and stands still is easy to find. If you go down to him.',
    'story.act3d.level.hint.third': 'Down there every shoe is brown. He is taller than that.',
    'story.act3d.level.say.dad': '“You stood still once. So will he.”',
    'story.act3d.level.say.twin': '“This one’s mine. Same shoes, eh?”',
    'story.act3d.level.say.where': '“It’s me. Where are you?”',
    'story.act3d.level.say.name.1': '[His name. It goes up and stays up]',
    'story.act3d.level.say.name.2': '[His name again. A few turn round]',
    'story.act3d.level.say.name.3': '[Now ten of them are calling him]',
    'story.act3d.level.say.crowd': '[All of them, his name]',
    'story.act3d.level.say.shoe': '“That’s his.”',
    'story.act3d.level.say.child': '“Here!”',
    'story.act3d.level.say.meet': '“My shoe went.”',
    'story.act3d.level.say.mate': '“I’ll take the other side.”',
    'story.act3d.level.say.brown': '“That’s not Grandpa. He does a double knot.”',
    'story.act3d.level.say.back': '“Grandpa always goes backwards. Turn round.”',
    'story.act3d.level.say.air': '“That’s only spit. Again.”',
    'story.act3d.level.say.spit': '“Not that way.”',
    'story.act3d.level.say.under': '[A whistle does not get past the coats]',
    'story.act3d.level.say.answer': '“That’s his! That’s Grandpa’s whistle!”',
    'story.act3d.level.say.end.eyes': '“I stood still. Like you.”',
    'story.act3d.level.say.end.eyes.hand': '“You took ages. Can we go in?”',
    'story.act3d.level.say.end.eyes.late': '“You took ages. Did you hear us?”',
    'story.act3d.level.say.end.sung': '“Did you hear? They sang my song!”',
    'story.act3d.level.say.end.brought': '“Found him for you. This one’s on me.”',
    'story.act3d.level.say.end.whistle': '“Forty years I’ve been teaching you that.”',
    'story.act3d.level.say.end.stood': '“You stood still. Good boy.”',
    'story.act3d.level.say.end.bench': '“He took me for his son. I agreed.”',
    'story.act3d.level.ctl.down': 'Kneel',
    'story.act3d.level.ctl.up': 'Stand up',
    'story.act3d.level.ctl.left': 'Look left',
    'story.act3d.level.ctl.right': 'Look right',
    'story.act3d.level.ctl.call': 'Call him',
    'story.act3d.level.ctl.whistle': 'Whistle',
    'story.act3d.call.level.gone': 'Gone',
    'story.act3d.call.level.twin': 'Not him',
    'story.act3d.call.level.shoe': 'His shoe',
    'story.act3d.call.level.eyes': 'There he is',
    'story.act3d.call.level.air': 'Only air',
    'story.act3d.call.level.answer': 'He answered!',
    'story.act3d.call.level.note': 'That’s the one!',
    'story.act3d.call.level.sung': 'Everybody!',
    'story.act3d.call.level.stood': 'A hand',
    'story.act3d.call.level.brought': 'Found',
    'story.act3d.call.level.bench': 'Over there',
    'story.act3d.call.level.level': 'Eye level',
    'story.act.cue.level-down': 'Drag down: kneel',
    'story.act.cue.level-up': 'Drag up: stand',
    'story.act.cue.level-look': 'Slide sideways: look round',
    'story.act.cue.level-still': 'Keep the thumb still',
  },
})
