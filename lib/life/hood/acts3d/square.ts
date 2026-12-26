/**
 * LIFE · the acts in the street — TWO MINUTES OF QUIET (two-minutes). The hand speaks, and the one opposite answers with
 * the same word. Nobody can hit anybody here, and nobody is seen hurt (rule life-hooligan-life; the court, 38).
 *
 *   quiet   an empty square at night, a hundred on each side of it. He walks out alone, and so does one of theirs. Three
 *           words and one thumb: UP is a step, HELD is an open palm (stand, all of you), DOWN is a hat off. He says one
 *           and the man opposite says it back; then the man opposite says one. What there is instead of a meter is the
 *           two crowds: they lean in when he hurries, and stand when his palm is up. Half way something breaks far off,
 *           and the palm must not come down. In the middle both hats are off, and a traffic light changes for nobody.
 *   line    twenty years later three boys stand in a row across a gate, a scarf pulled tight between each two of them. He
 *           takes the end of it and lowers his hand, slowly, and the hand beside him goes down with it; that hand lowers
 *           the next one. Then he sings a line, and there are two of them, and then three, and then somebody answers.
 *
 * It ends by itself either way. What it costs is written in `story/ultras.ts`: a price both times, never a prize.
 */
import type {ActCue} from '../acts/acts'
import type {Control} from '../acts/controls'
import {plug} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'
import type {FilmShot} from './film'

export const SQUARE_ID = 'two-minutes'
export type SquareV = 'quiet' | 'line'
/** what a hand can say. `coat` is only ever said by the man opposite: his hand goes in, and he waits to see */
export type Word = 'step' | 'palm' | 'hat' | 'coat'
export type SquareEnd = 'home' | 'broke' | 'open' | 'stood'
type Phase = 'show' | 'mine' | 'answer' | 'his' | 'crash' | 'hat' | 'light' | 'broke' | 'arm' | 'pass' | 'sing' | 'end'
type Walker = {n: number; at: number}

export type SquareS = Act3dState & {kind: 'square'; v: SquareV; phase: Phase; pt: number; end: SquareEnd | null
  me: Walker; him: Walker; /** what the man opposite is saying, and since when he has waited for his answer */ his: Word | null; said: number; turns: Word[]; turn: number
  /** how near the two crowds are to it (0 … 1), and the most it came to */ heat: number; peak: number; wrong: number; cracked: boolean
  /** his own palm: up since; how long it has been up in the moment that asks for it */ up: number | null; held: number
  hat: number | null; hisHat: number | null; green: boolean
  /** the thumb: where it came down and when, and whether it has spoken already */ thumb: {y: number; dy: number; at: number; spent: boolean} | null; auto: number
  /* the line */
  boy: number; pull: number; want: number; rest: number; stiff: number; stiffT: number; waited: boolean; low: number[]; line: number; sung: number; breath: boolean
  touched: boolean; call: ActCall | null}
export type SquareScene = {k: 'square'; v: SquareV; phase: Phase; pt: number; end: SquareEnd | null; done: boolean; heat: number; surge: number; me: L3; him: L3; /** a thing flying over their heads (0 … 1), or null */ fly: number | null; green: boolean; dark: number; /** hats: on his head, in his hand */ hat: boolean; hisHat: boolean
  /** the scarves between them: how high each end is (hero, then the boys), 0 tight … 1 down … 2 up over their heads */ low: readonly number[]; answer: number; /** the ring the palm holds */ palm: number | null; ask: Word | null}

export const SQUARE = {
  /** steps each of them has to the middle, how long one is, and where they stop */
  steps: 7, stride: 1.16, gap: 1,
  /** how long the man opposite waits for his answer; how soon after a step a second one is hurried */
  waitS: 3.4, soonS: 0.55, holdS: 0.26, swipe: 0.05,
  palmS: 0.8, coatS: 1.7, crashS: 2.2, lightS: 5, brokeS: 3.6, endS: 3,
  /** the line: how long a finger's way down is (of the glass), how fast is too fast, and how long the hand rests there */
  draw: 0.24, fast: [1.05, 0.7, 0.9], restS: 0.45, sulkS: 1.1, lineS: 2, boys: 3,
} as const
const V = (u: number, y: number, v: number): L3 => ({u, y, v})
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
const go = (s: SquareS, p: Phase): void => { s.phase = p; s.pt = 0; s.held = 0 }

export function squareStart(o: {act: SquareS['act']; seed: number; level: number; v?: string}): SquareS {
  const next = seeded(o.seed * 11 + 7), turns: Word[] = Array.from({length: 18}, (_, i) => (i === 0 ? 'step' : i === 1 ? 'palm' : next() < 0.3 ? 'palm' : 'step'))
  return {act: o.act, kind: 'square', t: 0, done: false, lv: o.level, limit: 110, assist: false, fx: [], seed: o.seed, v: o.v === 'line' ? 'line' : 'quiet', phase: 'show', pt: 0, end: null,
    me: {n: 0, at: -9}, him: {n: 0, at: -9}, his: null, said: 0, turns, turn: 0, heat: 0.12 + 0.05 * o.level, peak: 0, wrong: 0, cracked: false, up: null, held: 0, hat: null, hisHat: null, green: false, thumb: null, auto: 0,
    boy: 0, pull: 0, want: 0, rest: 0, stiff: 0, stiffT: -9, waited: false, low: Array.from({length: SQUARE.boys + 1}, () => 0), line: 0, sung: 0, breath: false, touched: false, call: null}
}
/** metres from the middle: he comes from this side of it, the man opposite from the other */
export const farOf = (s: Pick<SquareS, 't'>, w: Walker): number => SQUARE.gap + SQUARE.stride * (SQUARE.steps - w.n + (w.n ? 1 - smooth((s.t - w.at) / 0.8) : 0))
const walking = (s: SquareS, w: Walker): boolean => w.n > 0 && s.t - w.at < 0.8
const palmUp = (s: SquareS): boolean => s.up !== null
const heat = (s: SquareS, by: number): void => { s.heat = clamp(s.heat + by); s.peak = Math.max(s.peak, s.heat) }
function over(s: SquareS, end: SquareEnd): void { s.end = end; s.up = null; s.thumb = null; s.auto = 0; go(s, end === 'broke' ? 'broke' : 'end') }

/** the next word is the man opposite's: his palm when it is getting loud, his hand in his coat once, or a step */
function hisTurn(s: SquareS): ActCue[] {
  const both = s.me.n + s.him.n
  if (!s.cracked && both >= SQUARE.steps) { s.cracked = true; s.heat = Math.min(s.heat, 0.55); heat(s, 0.25); go(s, 'crash'); return ['stamp-miss'] }
  if (s.him.n >= SQUARE.steps && s.me.n >= SQUARE.steps) { go(s, 'hat'); return ['page'] }
  const w: Word = s.me.n >= SQUARE.steps ? 'step' : s.cracked && !s.turns.includes('coat') ? 'coat' : s.him.n >= SQUARE.steps ? 'palm' : s.heat > 0.6 ? 'palm' : s.turns[s.turn % s.turns.length]!
  if (w === 'coat') s.turns.push('coat'); s.turn++; s.his = w; s.said = 0; go(s, 'his')
  if (w === 'step') { s.him.n++; s.him.at = s.t; return ['step'] }
  return ['tick']
}
/** back to him: what the man opposite said has been answered */
function answered(s: SquareS): void { s.his = null; go(s, 'mine') }

/** he says a word */
export function speak(s: SquareS, w: Word): ActCue[] {
  if (s.done || s.v !== 'quiet') return []
  s.touched = true
  if (s.phase === 'mine') {
    // up to the middle and no further: whoever is there first stands and waits
    if (w === 'step') { if (s.me.n >= SQUARE.steps) return ['tick']; heat(s, 0.13 + (s.pt < SQUARE.soonS && s.me.n > 0 ? 0.16 : 0)); s.me.n++; s.me.at = s.t; go(s, 'answer'); return ['step'] }
    return ['tick']
  }
  if (s.phase === 'his') {
    if (w === 'step' && s.his === 'step') { if (s.me.n < SQUARE.steps) { s.me.n++; s.me.at = s.t } heat(s, -0.06); answered(s); return ['step', 'sticker'] }
    // a step at a hand that says stand, or at a hand in a coat, is the one mistake there is
    if (w === 'step') { s.wrong++; heat(s, 0.24); s.said = 0; return ['stamp-miss'] }
    return ['tick']
  }
  if (s.phase === 'crash' && w === 'step') { s.wrong++; heat(s, 0.2); return ['stamp-miss'] }
  if (s.phase === 'hat' && w === 'hat' && s.hat === null) { s.hat = s.t; return ['page'] }
  return []
}
function palm(s: SquareS, on: boolean): ActCue[] {
  if (s.done || s.v !== 'quiet') return []
  if (!on) { s.up = null; return [] }
  if (s.up !== null || !['mine', 'answer', 'his', 'crash', 'light'].includes(s.phase)) return []
  s.touched = true; s.up = s.t; s.held = 0; return ['tick']
}

export function squareStep(s: SquareS, dt: number): ActCue[] {
  if (s.done) return []
  s.t += dt; s.pt += dt
  if (s.auto > 0 && (s.auto -= dt) <= 0) { s.up = null; if (s.v === 'line') s.breath = false }
  return s.v === 'line' ? lineStep(s, dt) : quietStep(s, dt)
}
function quietStep(s: SquareS, dt: number): ActCue[] {
  const ev: ActCue[] = []
  // a thumb that lies still opens the hand
  if (s.thumb && !s.thumb.spent && s.up === null && s.t - s.thumb.at > SQUARE.holdS && Math.abs(s.thumb.dy) < SQUARE.swipe * 0.6) ev.push(...palm(s, true))
  if (s.up !== null) s.held += dt
  const loud = s.phase === 'mine' || s.phase === 'answer' || s.phase === 'his'
  if (loud) heat(s, palmUp(s) ? -0.17 * dt : s.phase === 'mine' && s.pt > 2.6 ? (0.05 + 0.01 * s.lv) * dt : 0)
  switch (s.phase) {
    case 'show': if (s.pt > 1.2) { go(s, 'mine'); ev.push('tick') } return ev
    // whoever is in the middle already stands there, and the other one comes
    case 'mine': if (s.me.n >= SQUARE.steps && s.pt > 0.9) ev.push(...hisTurn(s)); break
    // the man opposite says the same word back, and then it is his turn
    case 'answer': if (s.him.n < s.me.n && s.pt > 0.95 && s.him.n < SQUARE.steps) { s.him.n++; s.him.at = s.t; ev.push('step') } else if (s.pt > 1.95) ev.push(...hisTurn(s)); break
    case 'his': {
      s.said += dt
      if (s.his === 'step' && s.me.n >= SQUARE.steps) { if (s.said > 0.8) answered(s); break }
      if (s.his === 'palm' && s.held > SQUARE.palmS) { heat(s, -0.12); answered(s); ev.push('sticker'); break }
      if (s.his === 'coat' && s.held > SQUARE.coatS) { heat(s, -0.1); s.call = {key: 'story.act3d.call.square-coat', at: s.t, good: true}; answered(s); ev.push('sticker'); break }
      // nobody waits for ever: his hundred hears that he was not answered
      if (s.said > SQUARE.waitS - 0.3 * s.lv && !(palmUp(s) && s.his !== 'step')) { s.wrong++; heat(s, 0.2); s.said = 0; ev.push('crowd-murmur') }
      break
    }
    case 'crash': {
      if (s.pt - dt < 0.55 && s.pt >= 0.55) ev.push('crowd-groan')
      if (s.pt > 0.55) heat(s, palmUp(s) ? -0.2 * dt : (0.12 + 0.02 * s.lv) * dt)
      if (s.held > SQUARE.crashS) { s.call = {key: 'story.act3d.call.square-stood', at: s.t, good: true}; answered(s); ev.push('sticker') }
      break
    }
    case 'hat': {
      // (whoever does not take his off sees the other one's come off first: there is nothing to fail here)
      if (s.hat !== null && s.hisHat === null && s.t - s.hat > 0.8) { s.hisHat = s.t; ev.push('page') }
      if (s.hat === null && s.hisHat === null && s.pt > 5) { s.hisHat = s.t; ev.push('page') }
      if (s.hat === null && s.pt > 9) { s.hat = s.t; ev.push('page') }
      s.heat = Math.max(0, s.heat - 0.12 * dt); if (s.hat !== null && s.hisHat !== null && s.t - Math.max(s.hat, s.hisHat) > 1) { go(s, 'light'); s.green = false; s.up = null }
      break
    }
    // nothing to do but stand there, with a hand up, until a light has gone round for nobody
    case 'light': s.heat = Math.max(0, s.heat - 0.05 * dt); if ((s.held > SQUARE.lightS || s.pt > 14) && !s.green) { s.green = true; ev.push('click') } if (s.green && (s.up === null || s.held > SQUARE.lightS + 1.6)) { over(s, 'home'); ev.push('door') } break
    case 'broke': if (s.pt > SQUARE.brokeS) { s.done = true; ev.push('gauge-down') } return ev
    default: if (s.pt > SQUARE.endS) { s.done = true; ev.push('keep') } return ev
  }
  if (s.heat >= 1 && s.phase !== 'hat' && s.phase !== 'light') { over(s, 'broke'); ev.push('crowd-roar') }
  return ev
}

/* ─── the line: his hand goes down, and the hand beside it ─── */
const fastOf = (s: SquareS): number => SQUARE.fast[Math.min(s.boy, 2)]! - 0.06 * s.lv
/** the third one looks at him half way, and the hand has to wait until he has */
export const waitsNow = (s: SquareS): boolean => s.v === 'line' && s.phase === 'arm' && s.boy === 2 && !s.waited && s.pull > 0.46
function lineStep(s: SquareS, dt: number): ActCue[] {
  const ev: ActCue[] = []
  if (s.t > s.limit - 6 && s.end === null) { over(s, 'stood'); return ['page'] }
  switch (s.phase) {
    case 'show': if (s.pt > 1.2) { go(s, 'arm'); ev.push('tick') } return ev
    case 'arm': {
      const sulk = s.t - s.stiffT < SQUARE.sulkS
      if (sulk) { s.pull = Math.max(0, s.pull - dt * 2.2); s.low[s.boy] = s.pull; return ev }
      if (s.want <= 0 && s.thumb === null && s.auto <= 0) s.pull = Math.max(0, s.pull - dt * 0.35)
      // a button or a key held down goes on lowering, at the pace he takes
      if (s.auto > 0) s.want = Math.min(1, Math.max(s.want, s.pull + 0.3))
      const ahead = s.want - s.pull, cap = s.boy === 2 && !s.waited ? 0.5 : 1
      // pulled down is not lowered: the scarf snaps tight and it begins again
      if (ahead > 0.42 && s.pull < 0.9 && !(cap < 1 && s.pull > 0.46)) { s.stiff++; s.stiffT = s.t; s.want = 0; if (s.thumb) s.thumb.spent = true; s.rest = 0; return ['stamp-miss'] }
      s.pull = Math.min(cap, s.pull + Math.max(0, Math.min(ahead, fastOf(s) * dt))); s.low[s.boy] = s.pull; s.low[s.boy + 1] = Math.max(s.low[s.boy + 1]!, smooth(s.pull - 0.12))
      if (waitsNow(s)) { s.rest += dt; if (s.rest > 0.9) { s.waited = true; s.rest = 0; s.want = Math.max(s.want, 0.5); if (s.thumb) s.thumb.y = s.thumb.y + s.thumb.dy - 0.5 * SQUARE.draw; ev.push('sticker') } return ev }
      if (s.pull > 0.95) { s.rest += dt; if (s.rest > SQUARE.restS) { s.low[s.boy] = 1; s.low[s.boy + 1] = 1; ev.push('sticker'); go(s, 'pass') } }
      return ev
    }
    case 'pass': if (s.pt > 1.15) { s.boy++; s.pull = s.want = s.rest = 0; if (s.thumb) s.thumb.spent = true; if (s.boy >= SQUARE.boys) { s.boy = SQUARE.boys - 1; go(s, 'sing'); s.breath = false; s.auto = 0 } else go(s, 'arm'); ev.push('tick') } return ev
    // one line to a breath: alone, with the boy beside him, with all of them; and the last one is answered from the other side
    case 'sing': {
      if (s.breath) { s.sung += dt / SQUARE.lineS; if (s.sung >= 1) { s.line++; s.sung = 0; s.breath = false; if (s.thumb) s.thumb.spent = true; s.auto = 0; ev.push(s.line >= 3 ? 'crowd-roar' : 'clap'); if (s.line >= 3) { s.call = {key: 'story.act3d.call.square-answer', at: s.t, good: true}; over(s, 'open') } } }
      else s.sung = Math.max(0, s.sung - dt * 0.6)
      return ev
    }
    default: if (s.pt > SQUARE.endS) { s.done = true; ev.push('keep') } return ev
  }
}

export function squareInput(s: SquareS, i: Pick<Touch3, 'k' | 'p'>): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.touched = true; s.auto = 0; s.thumb = {y: i.p.y, dy: 0, at: s.t, spent: false}; if (s.v === 'line') { if (s.phase === 'sing') s.breath = true; else if (s.phase === 'arm') { s.thumb.y = i.p.y - s.pull * SQUARE.draw; s.want = s.pull } } return [] }
  if (i.k === 'up') { s.thumb = null; s.up = null; if (s.v === 'line') { s.breath = false; if (s.phase === 'arm') s.want = 0 } return [] }
  const h = s.thumb; if (!h) return []
  h.dy = i.p.y - h.y
  if (h.spent) return []
  if (s.v === 'line') { if (s.phase === 'arm') s.want = clamp(h.dy / SQUARE.draw); return [] }
  if (s.up !== null || Math.abs(h.dy) < SQUARE.swipe) return []
  h.spent = true; return speak(s, h.dy < 0 ? 'step' : 'hat')
}
/** the word that is right now, or null when there is nothing to say yet */
export function wordNow(s: SquareS): Word | null {
  if (s.v !== 'quiet') return null
  if (s.phase === 'mine') return s.heat > 0.62 ? 'palm' : 'step'
  if (s.phase === 'his') return s.his === 'step' ? 'step' : 'palm'
  return s.phase === 'crash' || s.phase === 'light' ? 'palm' : s.phase === 'hat' && s.hat === null ? 'hat' : null
}
/** the tap way: the right word each time, a breath after it was asked */
export function squareTap(s: SquareS): ActCue[] {
  if (s.done) return []
  s.assist = true; s.touched = true
  if (s.v === 'line') { if (s.phase === 'arm' && s.auto <= 0 && s.t - s.stiffT > SQUARE.sulkS) { s.want = Math.min(1, s.pull + 0.3); return ['tick'] } if (s.phase === 'sing' && !s.breath) { s.breath = true; s.auto = SQUARE.lineS + 0.4; return ['tick'] } return [] }
  const w = wordNow(s); if (!w || s.auto > 0) return []
  if (w === 'palm') { s.up = null; s.auto = s.phase === 'light' ? SQUARE.lightS + 0.4 : s.phase === 'crash' ? SQUARE.crashS + 0.3 : s.his === 'coat' ? SQUARE.coatS + 0.2 : 1; return palm(s, true) }
  return s.phase === 'mine' && s.pt < SQUARE.soonS ? [] : speak(s, w)
}
function squarePress(s: SquareS, id: string, on: boolean): ActCue[] {
  if (s.done) return []
  if (id === 'step' || id === 'hat') return on ? speak(s, id) : []
  if (id === 'palm') { s.auto = 0; return palm(s, on) }
  if (id === 'low') { s.touched = true; if (!on) { s.auto = 0; s.want = 0; return [] } if (s.phase !== 'arm') return []; s.auto = 9; s.want = Math.min(1, s.pull + 0.3); return ['tick'] }
  if (id === 'sing') { s.touched = true; s.breath = on && s.phase === 'sing'; return on ? ['tick'] : [] }
  return []
}
export const squareStars = (s: SquareS): Stars => capped(s, (!s.touched || s.end === 'broke' || s.end === 'stood' || s.end === null ? 0 : s.v === 'line' ? (s.stiff > 3 ? 1 : s.stiff > 1 ? 2 : 3) : s.wrong > 2 || s.peak > 0.92 ? 1 : s.wrong > 0 || s.peak > 0.84 ? 2 : 3) as Stars)

/* ─── who stands where ─── */
/** how high a hand is: the scarf tight across the chest, down, or up over the head */
export const HAND_Y = {tight: 1.13, down: 0.9, up: [2.02, 1.86]} as const
/** the row across the gate: him, and the three beside him, away from the lens */
export const ROW = {u: (i: number): number => 1.6 - i * 1.08, v: (i: number): number => -i * 0.16, out: 0.36, fore: 0.16} as const
/** 0 tight … 1 down … 2 up: what each pair of hands does now */
export function scarves(s: SquareS): number[] {
  if (s.phase === 'end' && s.end === 'open') return s.low.map(() => 1 + smooth(s.pt / 0.8))
  // the whistle went and they stood there: tight again, but for a pair that did come down
  if (s.phase === 'end' && s.end === 'stood') { const some = s.low.some((l, i) => i > 0 && l >= 1), k = smooth(s.pt / 0.8); return s.low.map((l, i) => (some && (i === 0 || l >= 1) ? l : l * (1 - k))) }
  // whoever sings has it over his head
  return s.low.map((l, i) => (s.phase === 'sing' && i <= s.line ? 1 + smooth(i === s.line ? (s.breath || s.sung > 0 ? s.sung * 3 : 0) : 1) : l))
}
const handY = (k: number, i: number): number => (k <= 1 ? lerp(HAND_Y.tight, HAND_Y.down, k) : lerp(HAND_Y.down, HAND_Y.up[i === 0 ? 0 : 1], k - 1))
type Extra = ArenaActor & {who: string}
const onStep = (s: SquareS): boolean => s.v === 'line' && s.done && s.end === 'open'
function rowActor(s: SquareS, i: number): ArenaActor {
  const u = ROW.u(i), v = ROW.v(i), k = scarves(s)[i]!, y = handY(k, i), out = ROW.out + (k > 1 ? 0.04 * (k - 1) : -0.06 * clamp(k)), sulk = i === s.boy + 1 && s.t - s.stiffT < SQUARE.sulkS && s.phase === 'arm', sings = s.phase === 'end' ? s.end === 'open' : s.phase === 'sing' && k > 1.3
  // the one whose turn it is looks away, or at the hand that comes down beside him; after it he looks up
  const look = i === 0 ? 0.12 : s.phase === 'arm' && i === s.boy + 1 ? (s.boy === 1 ? -0.3 : i === 3 && waitsNow(s) ? -0.75 * smooth(s.rest / 0.5) : 0) : 0
  const stood = s.phase === 'end' && s.end === 'stood'
  const mood = stood ? (i ? 'neutral' : 'worried') : sings ? 'laugh' : sulk ? 'worried' : i === 0 ? 'warm' : k > 0.8 ? 'smile' : 'neutral'
  return {at: V(u, 0, v), face: stood ? -0.3 : look, pose: {speed: 0, joy: sings ? 0.35 : 0, mood, lookDown: i > 0 && s.phase === 'arm' && i === s.boy + 1 && !sulk ? 0.22 : 0, reachR: V(u + out, y, v + ROW.fore), reachL: V(u - out, y, v + ROW.fore), grip: 0.9}}
}
function squareHero(s: SquareS): ArenaActor {
  /* (his hands lie on his own knees by themselves: reached for, they hung beside them half shut, 26.12.2026) */
  if (onStep(s)) return {at: V(0.42, 0, -1.7), face: -0.18, pose: {speed: 0, sit: true, mood: 'warm', lookDown: 0.12}}
  if (s.v === 'line') return rowActor(s, 0)
  const v = -farOf(s, s.me), home = s.end === 'home' ? smooth(s.pt / 0.7) : 0, back = s.end === 'home' ? Math.max(0, s.pt - 0.5) * 1.15 : 0, at = V(0, 0, v - back)
  const lift = s.up !== null ? smooth((s.t - s.up) / 0.22) : 0, off = s.hat === null ? 0 : smooth((s.t - s.hat) / 0.75)
  // open and held up at the height of his own eyes, out in front of him: it says stand to both sides
  const reachR = !s.end && lift > 0 ? V(at.u + 0.3, lerp(1.0, 1.72, lift), at.v + 0.42 * lift) : null
  // the hat comes off with the other hand, and stays in it: the one that speaks is free
  const reachL = s.end || off <= 0 ? null : off < 0.45 ? V(at.u - 0.12, 1.78, at.v + 0.1) : V(lerp(at.u - 0.12, at.u - 0.2, (off - 0.45) / 0.55), lerp(1.78, 1.12, (off - 0.45) / 0.55), at.v + 0.3)
  return {at, face: Math.PI * home, pose: {speed: walking(s, s.me) || back > 0 ? 1.5 : 0, joy: 0, mood: s.end === 'broke' ? 'worried' : 'neutral', lookDown: s.end === 'broke' ? 0.35 : off * 0.12, reachR, reachL, grip: off > 0.2 ? 0.8 : 0}}
}
const saysCoat = (s: SquareS): number => (s.phase === 'his' && s.his === 'coat' ? smooth(s.pt / 0.35) : 0)
function squareCast(s: SquareS): Extra[] {
  if (onStep(s)) return [{who: 'teen:2', at: V(-0.4, 0, -1.7), face: 0.2, pose: {speed: 0, sit: true, mood: 'neutral', lookDown: 0.3}}]
  if (s.v === 'line') return [...[1, 2, 3].map(i => ({who: `teen:${i - 1}`, ...rowActor(s, i)})), {who: 'kiosk', at: V(2.75, 0, -0.7), face: 0.55, pose: {speed: 0, joy: 0, mood: s.phase === 'sing' || s.end === 'open' ? 'smile' : 'neutral'}}]
  const v = farOf(s, s.him), home = s.end === 'home' ? smooth((s.pt - 0.15) / 0.7) : 0, back = s.end ? Math.max(0, s.pt - 0.6) * (s.end === 'broke' ? 3.4 : 1.15) : 0, at = V(0, 0, v + back), off = s.hisHat === null ? 0 : smooth((s.t - s.hisHat) / 0.75), coat = saysCoat(s)
  // his palm: his own word, or his answer to a palm
  const up = s.phase === 'his' && s.his === 'palm' ? smooth(s.pt / 0.25) : s.up !== null && s.phase !== 'his' ? smooth((s.t - s.up - 0.35) / 0.3) : 0
  const reachR = !s.end && up > 0 ? V(-0.3, lerp(1.0, 1.76, up), at.v - 0.42 * up) : null
  const reachL = s.end ? null : off > 0 ? (off < 0.45 ? V(0.12, 1.84, at.v - 0.1) : V(lerp(0.12, 0.2, (off - 0.45) / 0.55), lerp(1.84, 1.16, (off - 0.45) / 0.55), at.v - 0.3)) : coat > 0 ? V(-0.05, lerp(0.95, 1.24, coat), at.v - 0.16) : null
  return [{who: 'opposite', at, face: Math.PI * (1 - (s.end === 'broke' ? smooth(s.pt / 0.4) : home)), pose: {speed: walking(s, s.him) || back > 0 ? (s.end === 'broke' ? 4 : 1.5) : 0, joy: 0, mood: s.phase === 'crash' ? 'surprised' : 'neutral', reachR, reachL, grip: off > 0.2 ? 0.8 : 0}},
    {who: 'mate', at: V(1.45, 0, -(SQUARE.gap + SQUARE.stride * SQUARE.steps) - 2.5), face: 0, pose: {speed: 0, joy: 0, mood: s.heat > 0.5 ? 'worried' : 'neutral'}}]
}

/* ─── the lens: high over the square, so nobody has a face; close to the hands on the line ─── */
function squareCam(s: SquareS, aspect: number): ArenaCam {
  const wide = aspect > 0.7
  // they sit on the step: a cut to it, the same picture its last shot begins with
  if (onStep(s)) return {...STEP_SHOT.a, rate: 999}
  if (s.v === 'line') {
    if (s.phase === 'sing' || s.phase === 'end') return wide ? {at: V(3.0, 1.75, 4.9), look: V(0, 1.2, -0.2), fov: 38, rate: 1.8} : {at: V(5.6, 2, 4.2), look: V(0.4, 1.2, -0.1), fov: 38, rate: 1.8}
    // the two hands it is about, and both faces over them
    const b = s.boy + (s.phase === 'pass' ? smooth(s.pt / 1.1) : 0), u = lerp(ROW.u(Math.floor(b)), ROW.u(Math.floor(b) + 1), 0.5) - (b % 1) * 1.08
    return {at: V(u + 0.75, 1.62, wide ? 4.0 : 5.2), look: V(u, wide ? 1.2 : 1.12, -0.1), fov: wide ? 38 : 32, rate: 3}
  }
  const near = s.phase === 'hat' || s.phase === 'light' || s.end === 'home', mid = -farOf(s, s.me)
  if (near) return {at: V(-2.1, 4.6, -9.6), look: V(wide ? 0 : 0.42, 1.35, 0.9), fov: wide ? 32 : 33, rate: 1.2}
  if (s.end === 'broke') return {at: V(0.5, 12.5, mid - 8.6), look: V(0, 0, mid + 1.2), fov: 42, rate: 1.1}
  // it goes with him, and it always has the other one and his hundred at the top of the glass
  const k = smooth(s.me.n / SQUARE.steps); return {at: V(0.9, lerp(9.4, 6.6, k), mid - lerp(11, 8.7, k)), look: V(0, 0.55, lerp(mid + 5.4, 0.2, k)), fov: wide ? 36 : 42, rate: 2.2}
}

function squareSay(s: SquareS): {key: string; who: string} | null {
  const K = 'story.act3d.square.say.'
  if (s.v === 'line') {
    if (s.phase === 'pass' && s.boy === 0) return {key: K + 'answer', who: 'kiosk'}
    if (s.phase === 'arm') return s.t - s.stiffT < SQUARE.sulkS ? {key: K + 'stiff', who: `teen:${s.boy}`} : s.boy === 0 && s.pull < 0.15 ? {key: K + 'line', who: 'teen:0'} : waitsNow(s) ? {key: K + 'who', who: 'teen:2'} : null
    return s.end === 'open' && s.pt > 1.1 ? {key: K + 'open', who: 'kiosk'} : null
  }
  if (s.phase === 'mine' && s.me.n === 0 && s.pt < 3) return {key: K + 'go', who: 'mate'}
  if (s.phase === 'crash') return s.pt > 0.7 ? {key: K + 'crash', who: 'mate'} : null
  if (s.phase === 'light') return s.pt > 1.2 && !s.green ? {key: K + 'light', who: 'opposite'} : null
  return s.end === 'home' && s.pt < 2 ? {key: K + 'home', who: 'opposite'} : null
}

/* ─── its film ─── */
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: FilmShot['cue'], stay?: true): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {}), ...(stay ? {stay} : {})})
/** the two of them on the step: his last picture, and the frame it begins from */
const STEP_SHOT: FilmShot = shot(9, [V(1.0, 1.45, 3.2), V(0.02, 0.62, -1.62), 34], [V(0.6, 1.35, 2.6), V(0.02, 0.62, -1.62), 33])
function squareEntry(s: SquareS): FilmShot[] {
  // the square from the roofs with nobody in the middle of it; then his back, and how far it is
  if (s.v === 'quiet') return [shot(2.6, [V(-2, 15, -13), V(0, 0, 0.5), 44], [V(-0.6, 13.2, -12.4), V(0, 0, 0.2), 42], 'click'), shot(2.2, [V(-1.2, 3.1, -13.4), V(0, 1.2, 0), 36], [V(-0.9, 2.8, -12.4), V(0, 1.2, 0), 35], 'heart', true)]
  // three backs and the people they will not let through: he has seen this from inside
  return [shot(2.4, [V(-1.3, 2.05, -4.2), V(-0.5, 1.15, 1.5), 42], [V(-0.7, 1.9, -3.7), V(-0.5, 1.2, 1.5), 40], 'crowd-murmur'), shot(2.2, [V(3.2, 1.7, 5.4), V(0.7, 1.1, 0), 36], [V(2.2, 1.65, 5.2), V(0.9, 1.12, 0), 33], 'step', true)]
}
function squareExit(s: SquareS, hero: L3, good: boolean): FilmShot[] {
  if (s.v === 'line') return /* they sit on the step whatever it cost him */ s.end === 'open' ? [STEP_SHOT] : [shot(8, /* along the row, him first: four faces and four scarves that stayed up (it was two backs and hands by the hips, 26.12.2026) */ [V(hero.u + 2.3, 1.7, 2.1), V(hero.u - 0.75, 1.15, 0), 50], [V(hero.u + 2.6, 1.75, 2.4), V(hero.u - 0.75, 1.12, 0), 50])]
  // up and away until it is only a square with a light in it; or the same picture with him alone in it
  return good ? [shot(9, /* (the two of them over the card) */ [V(-1.4, 7.5, -10.5), V(0, 0, -2.6), 40], [V(-0.4, 15.5, -13), V(0, 0, -5.6), 48])] : [shot(9, [V(1.6, 3.6, hero.v - 4.4), V(0, 0.2, hero.v), 40], [V(0.6, 12.5, hero.v - 9), V(0, 0, hero.v - 4.4), 46])]
}

const ctl = (id: string, keys: readonly string[], hold = false): Control => ({id, label: `story.act3d.square.ctl.${id}`, hold, keys})
/** what the coach line goes on teaching: until he has said it twice */
const seen = (s: SquareS): number => s.me.n

export const SQUARE_PLUG = plug<SquareS>({
  id: SQUARE_ID, kind: 'square', home: 'street', family: 'find',
  controls: [ctl('step', ['ArrowUp', 'w']), ctl('palm', [' ', 'Enter'], true), ctl('hat', ['ArrowDown', 's']), ctl('low', ['ArrowDown', 's'], true), ctl('sing', [' ', 'Enter'], true)],
  shows: (s, id) => (s.v === 'line' ? (id === 'low' ? s.phase !== 'sing' && s.phase !== 'end' : id === 'sing' && s.phase === 'sing') : id === 'hat' ? s.phase === 'hat' : (id === 'step' || id === 'palm') && s.phase !== 'hat'),
  press: squarePress, value: (s, id) => (id === 'palm' && s.up !== null ? clamp(s.held / (s.phase === 'light' ? SQUARE.lightS : s.phase === 'crash' ? SQUARE.crashS : s.his === 'coat' ? SQUARE.coatS : SQUARE.palmS)) : id === 'low' ? s.pull : id === 'sing' ? s.sung : null),
  cancel: s => { s.thumb = null; s.up = null; s.auto = 0; s.breath = false; s.want = s.pull },
  cue: (s, L) => {
    if (s.v === 'line') return s.phase === 'arm' ? (s.t - s.stiffT < SQUARE.sulkS ? {line: L('square-fast'), hot: true} : waitsNow(s) ? {line: L('square-look'), hot: true} : s.boy < 2 && s.pull < 0.6 ? {line: L('square-low'), hot: true} : {line: ''}) : s.phase === 'sing' ? {line: s.breath ? '' : L(s.line ? 'square-again' : 'square-sing'), hot: true} : {line: ''}
    if (s.phase === 'crash') return {line: L('square-stand'), hot: true}
    if (s.phase === 'hat') return {line: s.hat === null ? L('square-hat') : '', hot: true}
    if (s.phase === 'light') return {line: s.green ? L('square-go') : s.up === null ? L('square-light') : '', hot: true}
    if (s.phase === 'his') return s.his === 'step' ? (seen(s) < 3 ? {line: L('square-back'), hot: true} : {line: ''}) : s.up === null ? {line: L(s.his === 'coat' ? 'square-coat' : 'square-palm'), hot: true} : {line: ''}
    if (s.phase === 'mine') return s.heat > 0.62 && s.up === null ? {line: L('square-calm'), hot: true} : seen(s) < 2 ? {line: L('square-step'), hot: true} : {line: ''}
    return {line: ''}
  },
  calm: true, stat: s => (s.v === 'line' ? {key: 'story.act3d.stat.square.line', vars: {n: String(s.low.filter((l, i) => i > 0 && l >= 1).length)}} : {key: 'story.act3d.stat.square' + (s.end === 'broke' ? '.broke' : ''), vars: {n: String(s.me.n)}}), none: s => s.end === 'broke' || s.end === 'stood',
  entry: squareEntry, exit: squareExit, track: 'against-the-concrete-wall',
  // two hundred people who say nothing are not silent: it swells as they lean in, and falls when his hand is up
  air: (s, ph) => (s.v === 'line' ? {name: s.end === 'open' ? 'crowd-real-build' : 'crowd-real-murmur', level: s.end === 'open' ? 0.5 : s.phase === 'sing' ? 0.12 + 0.1 * s.line : 0.14} : {dry: true, name: s.end === 'broke' ? 'crowd-real-build' : 'crowd-real-murmur', level: s.end === 'broke' ? (ph === 'result' ? 0.02 : Math.max(0.04, 0.5 - 0.14 * s.pt)) : s.phase === 'hat' || s.phase === 'light' || s.end === 'home' ? 0.02 : 0.04 + 0.4 * s.heat * (s.up !== null ? 0.6 : 1)}),
  demo: 0.9, mouth: who => (who === 'teen:0' || who === 'teen:1' || who === 'teen:2' ? 1.8 : 1.98),
  guide: ['Walk out', 'Up: a step. Hold: stand. Down: hat off', 'Say it with your hand and the man opposite says it back. Slide up for a step, hold for an open palm, slide down for your hat. Hurry, and both sides lean in.'],
  words: {
    'story.act.two-minutes.title': 'Two minutes of quiet', 'story.act.two-minutes.title.line': 'Three lines',
    'story.act.two-minutes.cut.1': 'A hundred on each side', 'story.act.two-minutes.cut.2': 'And you in the middle',
    'story.act.two-minutes.cut.1.line': 'Three boys and a tight scarf', 'story.act.two-minutes.cut.2.line': 'You know that row',
    'story.act.two-minutes.verb.line': 'Take the end', 'story.act.two-minutes.touch.line': 'Slide down slowly. Then hold, and sing',
    'story.act.two-minutes.detail.line': 'Slide down slowly: your hand goes down, and the hand beside it. Pull, and the scarf snaps tight. When all three are down, hold to sing a line, and see who comes in.',
    'story.act.two-minutes.story.home': 'Two hundred people went home. You never told anybody, and there was nobody to tell.',
    'story.act.two-minutes.story.broke': 'The lamps went out and they all ran. You were asked questions until morning, and your name is on a list for two years.',
    'story.act.two-minutes.story.open': 'The gate opened. One of them stayed on the step, with a lip that had swollen. You sat down beside him.',
    'story.act.two-minutes.story.stood': 'They stood there until the last whistle. You went in by the other gate.',
    'story.act3d.do.two-minutes': 'Get to the middle, and home', 'story.act3d.do.two-minutes.quiet': 'Get to the middle, and home', 'story.act3d.do.two-minutes.line': 'Lower the hands, open the gate',
    'story.act3d.how.square': 'Up: a step. Hold: stand.', 'story.act3d.how.square.line': 'Slide down. Slowly.', 'story.act3d.tap.square': 'Say it with your hand', 'story.act3d.stat.square': '{n} steps, and nobody ran', 'story.act3d.stat.square.broke': 'They all ran. You were still standing', 'story.act3d.stat.square.line': '{n} pairs of hands came down', 'story.act3d.score.square': 'steps',
    'story.act3d.square.goal.show': 'Nobody has moved yet', 'story.act3d.square.goal.mine': 'Your word', 'story.act3d.square.goal.answer': 'He says it back', 'story.act3d.square.goal.his': 'His word. Say it back', 'story.act3d.square.goal.crash': 'Something broke. Stand', 'story.act3d.square.goal.hat': 'The middle', 'story.act3d.square.goal.light': 'Wait for the light', 'story.act3d.square.goal.home': 'Everybody goes home', 'story.act3d.square.goal.broke': 'They all run',
    'story.act3d.square.goal.arm': 'Lower the hand beside you', 'story.act3d.square.goal.pass': 'And the next one', 'story.act3d.square.goal.sing': 'Sing, and see who comes in', 'story.act3d.square.goal.open': 'They open', 'story.act3d.square.goal.stood': 'They are still standing',
    'story.act3d.square.hint': 'Up, hold, or down', 'story.act3d.square.hint-line': 'Down, slowly',
    'story.act.cue.square-step': 'Slide up: one step', 'story.act.cue.square-back': 'He took one. Slide up', 'story.act.cue.square-palm': 'His palm is up. Hold yours up', 'story.act.cue.square-coat': 'His hand is in his coat. Hold', 'story.act.cue.square-stand': 'Hold! Nobody moves', 'story.act.cue.square-calm': 'They are leaning in. Hold', 'story.act.cue.square-hat': 'Slide down: hat off', 'story.act.cue.square-light': 'Hold until the light changes', 'story.act.cue.square-go': 'Let go, and walk home',
    'story.act.cue.square-low': 'Slide down, slowly', 'story.act.cue.square-fast': 'Too fast. Again, slower', 'story.act.cue.square-look': 'Stop there. Let him look at you', 'story.act.cue.square-sing': 'Hold: sing one line', 'story.act.cue.square-again': 'Breathe, and hold again',
    'story.act3d.square.ctl.step': 'Step', 'story.act3d.square.ctl.palm': 'Palm', 'story.act3d.square.ctl.hat': 'Hat off', 'story.act3d.square.ctl.low': 'Lower', 'story.act3d.square.ctl.sing': 'Sing',
    'story.act3d.call.square-coat': 'An empty hand', 'story.act3d.call.square-stood': 'They stood', 'story.act3d.call.square-answer': 'They answer',
    'story.act3d.square.say.go': '“One step. Let him answer.”', 'story.act3d.square.say.crash': '“Who threw that? Who?”', 'story.act3d.square.say.light': '“Who is that light for?”', 'story.act3d.square.say.home': '“Good night.”',
    'story.act3d.square.say.line': '“Nobody gets through here.”', 'story.act3d.square.say.stiff': '“Don’t pull me!”', 'story.act3d.square.say.who': '“Who are you, anyway?”', 'story.act3d.square.say.answer': '“Want them to fear you, or answer you?”', 'story.act3d.square.say.open': '“There. They answered.”',
  },
  def: {
    kind: 'square', start: squareStart, step: squareStep, input: squareInput, tap: squareTap, stars: squareStars,
    // left in the middle, it has no end: nobody is on a list for a night that did not happen
    result: s => { const end = s.end; if (!end) return resultOf(0, s.v === 'quiet' && s.touched ? {'square:walked': true} : {}); return resultOf(squareStars(s), {'script:two-minutes:end': end, ...(s.v === 'line' ? {'square:line': end === 'open'} : {'square:walked': true, 'square:listed': end === 'broke'})}) },
    words: s => ({goal: 'story.act3d.square.goal.' + (s.phase === 'end' || s.phase === 'broke' ? s.end : s.phase), hint: `story.act3d.square.hint${s.v === 'line' ? '-line' : ''}`}),
    say: squareSay, meter: s => (s.v === 'line' ? clamp((s.low.filter((l, i) => i > 0 && l >= 1).length + s.line + s.sung) / 6) : s.end === 'home' ? 1 : clamp((s.me.n + s.him.n) / (2 * SQUARE.steps + 1))), plane: () => null,
    scene: s => ({k: 'square', v: s.v, phase: s.phase, pt: s.pt, end: s.end, done: s.done, heat: s.heat, surge: s.phase === 'crash' ? smooth((s.pt - 0.5) / 0.4) * (s.up !== null ? 1 - smooth(s.held / 1.4) : 1) : 0, me: squareHero(s).at, him: V(0, 0, farOf(s, s.him)), fly: s.phase === 'crash' && s.pt < 0.6 ? s.pt / 0.6 : null,
      green: s.phase === 'light' || s.end === 'home' ? s.green : s.phase !== 'hat' && Math.floor(s.t / 6.5) % 2 === 1, dark: s.end === 'broke' ? smooth(s.pt / 0.5) : 0, hat: s.hat === null || s.t - s.hat < 0.34, hisHat: s.hisHat === null || s.t - s.hisHat < 0.34, low: scarves(s), answer: s.end === 'open' ? smooth((s.pt - 0.3) / 0.8) : 0, palm: s.up !== null ? clamp(s.held) : null, ask: s.phase === 'his' ? s.his : null}),
    hero: squareHero, cast: squareCast, cam: squareCam,
    // the first quiet hour of a night; an hour before kick-off
    clock: s => (s.v === 'line' ? 18 * 60 + 10 : 23 * 60 + 40), score: s => (s.v === 'line' ? s.line : s.me.n),
  },
})
