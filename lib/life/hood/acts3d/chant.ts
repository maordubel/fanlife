/**
 * LIFE · the acts in the street — THE CHANT (terrace-echo): he leads the end. He stands on the track with his back to us
 * and the whole end in front of him, in three parts. The drum plays and the parts leap one after another; then it is
 * his: he points at the same parts in the same order, and each one leaps for him. He sets the time himself: the song
 * starts on his first point, and near enough to the beat is on the beat. A part out of order and the song falls apart,
 * and the end hums on and gives him the next one. There is no meter: how much of the end is off its feet is the meter.
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type Stars} from './types'

/** the parts of the end as he faces it: 0 left, 1 the middle, 2 right */
export type Part = 0 | 1 | 2
export type Note = {b: number; part: Part}
export type ChantS = Act3dState & {kind: 'chant'
  round: number; rounds: number; phase: 'call' | 'answer' | 'rest'; phaseT: number; pattern: readonly Note[]
  /** how far into the answer he is, when he began it, and how many came on the beat */
  i: number; t0: number | null; onBeat: number; inTime: number; carried: number; roar: number; lastTap: number; lastPart: Part; streak: number
  /** how high each part is off its feet now (0..1) */
  lift: [number, number, number]; /** a song that fell apart: the next one is shown to him as he plays it */ help: boolean; call: ActCall | null; next: () => number}
/** `beatS`: a beat in the first song and in the last; `window`: how near it counts as on it; `patience`: how long they wait for his first point, `drop`: beats they wait for the next */
export const CHANT = {beatS: [0.62, 0.48] as const, window: 0.24, leadS: 0.7, tailS: 0.55, restS: 1.5, patience: 7, drop: 2.6, rounds: 4, fall: 2.1} as const
/** the drum's figures, in beats */
export const FIGURES: readonly (readonly number[])[] = [[0, 1], [0, 1, 2], [0, 1, 1.5, 2.5], [0, 0.5, 1.5, 2, 3], [0, 0.5, 1, 2, 2.5, 3.5]]

export function song(round: number, next: () => number): Note[] {
  const out: Note[] = []
  for (const b of FIGURES[Math.min(FIGURES.length - 1, round)]!) {
    let part = Math.floor(next() * 3) as Part
    // the same part twice running, never three times; the first song always moves
    const a = out[out.length - 1]?.part, c = out[out.length - 2]?.part
    if (part === a && (a === c || round === 0)) part = ((part + 1 + Math.floor(next() * 2)) % 3) as Part
    out.push({b, part})
  }
  return out
}
export function chantStart(o: {level: number; act: ChantS['act']; seed: number}): ChantS {
  const next = seeded(o.seed)
  return {act: o.act, kind: 'chant', t: 0, done: false, lv: o.level, limit: 0, assist: false, fx: [], seed: o.seed, round: 0, rounds: CHANT.rounds + (o.level >= 1 ? 1 : 0), phase: 'call', phaseT: 0, pattern: song(0, next),
    i: 0, t0: null, onBeat: 0, inTime: 0, carried: 0, roar: 0.25, lastTap: -9, lastPart: 1, streak: 0, lift: [0, 0, 0], help: true, call: null, next}
}
/** the beat of this song: quicker as they go */
export const beatS = (s: Pick<ChantS, 'round' | 'rounds'>): number => CHANT.beatS[0] + (CHANT.beatS[1] - CHANT.beatS[0]) * (s.round / Math.max(1, s.rounds - 1))
/** when each part leaps in the call (seconds into it) */
export const calls = (s: Pick<ChantS, 'pattern' | 'round' | 'rounds'>): number[] => s.pattern.map(n => CHANT.leadS + n.b * beatS(s))
/** when the next point is due (seconds into the answer); null before he has begun */
export const dueAt = (s: Pick<ChantS, 'pattern' | 'round' | 'rounds' | 'i' | 't0'>): number | null => (s.t0 === null || s.i >= s.pattern.length ? null : s.t0 + (s.pattern[s.i]!.b - s.pattern[0]!.b) * beatS(s))
/** the part the end is waiting for, while it helps him (the first song, and the one after a song that fell apart) */
export const waiting = (s: ChantS): Part | null => (s.phase === 'answer' && s.help && !s.done ? s.pattern[s.i]?.part ?? null : null)

const leap = (s: ChantS, p: Part, k = 1) => { s.lift[p] = Math.max(s.lift[p], k) }
function rest(s: ChantS, clean: boolean): ActCue[] {
  s.phase = 'rest'; s.phaseT = 0
  if (clean) { s.inTime++; s.help = false; s.roar = Math.min(1, s.roar + 0.2); s.lift = [1, 1, 1]; s.call = {key: 'story.act3d.call.loud', at: s.t, good: true}; for (const u of [-3.4, 0, 3.4]) burst(s, 'confetti', {u, y: 4.6, v: 8}, 20); return ['crowd-roar'] }
  s.help = true; s.streak = 0; s.roar = Math.max(0.15, s.roar - 0.08); s.call = {key: 'story.act3d.call.mixed', at: s.t, good: false}
  return ['crowd-murmur']
}
export function chantStep(s: ChantS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], before = s.phaseT
  s.t += dt; s.phaseT += dt
  // they come down again: a leap is over in half a beat, a whole end that has won it stays up for the rest
  const fall = s.phase === 'rest' && s.lift[0] + s.lift[1] + s.lift[2] > 1.5 ? 0.45 : CHANT.fall
  s.lift = s.lift.map(l => Math.max(0, l - fall * dt)) as ChantS['lift']
  if (s.phase === 'call') {
    const at = calls(s)
    at.forEach((l, i) => { if (before < l && s.phaseT >= l) { leap(s, s.pattern[i]!.part); ev.push('clap') } })
    if (s.phaseT >= at[at.length - 1]! + CHANT.tailS) { s.phase = 'answer'; s.phaseT = 0; s.i = 0; s.t0 = null; s.onBeat = 0; ev.push('whistle') }
  } else if (s.phase === 'answer') {
    const due = dueAt(s)
    if (due === null ? s.phaseT > CHANT.patience : s.phaseT > due + CHANT.drop * beatS(s)) ev.push(...rest(s, false))
  } else if (s.phaseT >= CHANT.restS) {
    s.round++
    if (s.round >= s.rounds) { s.done = true; s.lift = s.inTime ? [1, 1, 1] : [0, 0, 0]; ev.push('objective') }
    else { s.pattern = song(s.round, s.next); s.phase = 'call'; s.phaseT = 0 }
  }
  return ev
}

/** he points at a part: the next one in the song leaps for him; any other and the song falls apart */
export function lead(s: ChantS, part: Part): ActCue[] {
  if (s.done || s.phase !== 'answer') return []
  s.lastTap = s.t; s.lastPart = part
  if (s.pattern[s.i]!.part !== part) { leap(s, part, 0.45); return ['bounce', ...rest(s, false)] }
  const due = dueAt(s); if (due === null) s.t0 = s.phaseT
  const on = due === null || Math.abs(s.phaseT - due) <= CHANT.window - 0.02 * s.lv
  if (on) { s.onBeat++; s.streak++ } else s.streak = 0
  leap(s, part, on ? 1 : 0.7); s.roar = Math.min(1, s.roar + (on ? 0.04 : 0.01)); s.i++
  // half of it on the beat is a song; less is a shout, and they want it again
  return s.i < s.pattern.length ? ['clap'] : ['clap', ...rest(s, s.onBeat * 2 >= s.pattern.length)]
}
/** the glass is the end itself: his thumb on the left of it, the middle or the right */
export const partAt = (x: number): Part => (x < 0.36 ? 0 : x > 0.64 ? 2 : 1)
export const chantInput = (s: ChantS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}}): ActCue[] => (i.k === 'down' ? lead(s, partAt(i.p.x)) : [])
/** the tap way: sing along: every tap is the next part, in time (it counts, at most two stars) */
export function chantTap(s: ChantS): ActCue[] {
  s.assist = true
  if (s.phase !== 'answer') return []
  if (s.i === 0) s.carried++
  s.t0 = s.phaseT - (s.pattern[s.i]!.b - s.pattern[0]!.b) * beatS(s)
  return lead(s, s.pattern[s.i]!.part)
}
export const chantStars = (s: ChantS): Stars => capped(s, (s.inTime >= s.rounds ? 3 : s.inTime >= s.rounds - 1 ? 2 : s.inTime >= 1 ? 1 : 0) as Stars)

export const CHANT_DEF: Act3dDef<ChantS> = {
  kind: 'chant',
  start: o => chantStart({level: o.level, act: o.act, seed: o.seed}),
  step: chantStep,
  input: chantInput,
  tap: chantTap,
  stars: chantStars,
  result: s => { const st = chantStars(s); return resultOf(st, {'script:F09:echo': s.inTime}) },
  words: s => ({goal: `story.act3d.chant.goal.${s.done ? 'done' : s.phase}`, hint: 'story.act3d.chant.hint'}),
  meter: s => clamp((s.round + (s.phase === 'rest' ? 1 : 0)) / s.rounds),
  plane: () => null,
  score: s => s.streak,
  scene: s => ({k: 'chant', lift: [...s.lift], roar: s.roar, call: s.phase === 'call', wait: waiting(s), drum: s.phase === 'call' ? Math.max(0, ...s.lift) : 0}),
  // his arm goes to the part he points at; both go up when it is won
  hero: s => { const k = Math.max(0, 1 - (s.t - s.lastTap) / 0.45), up = s.phase === 'rest' && s.lift[1] > 0.3 && s.phaseT > 0.12, side = s.lastPart - 1
    return {at: {u: 0, y: 0, v: 0}, face: -side * 0.35 * k, pose: {speed: 0, celebrate: up || (s.done && s.inTime > 0), gesture: null, joy: 0.4 + 0.6 * s.roar, mood: s.roar > 0.6 ? 'laugh' : 'smile', scarfUp: false,
      ...(k > 0 && !up ? {[side < 0 ? 'reachL' : 'reachR']: {u: side * 0.75 + (side ? 0 : 0.12), y: 1.5 + 0.35 * Math.min(1, k * 1.6), v: 0.55}} : {})}} },
  cast: s => { const hit = s.phase === 'call' ? Math.max(0, ...s.lift) : 0
    return [{who: 'mate', at: {u: 1.35, y: 0, v: 1.1}, face: -0.05, pose: {speed: 0, effort: hit, joy: s.roar, mood: 'smile', grip: 1, reachR: {u: 1.5, y: 1.0 + 0.4 * (1 - hit), v: 1.5}, reachL: {u: 1.18, y: 1.4 - 0.35 * (1 - hit), v: 1.5}}}] },
  cam: (s, aspect) => ({at: {u: aspect < 1 ? -0.35 : -1, y: aspect < 1 ? 2.35 : 2.2, v: aspect < 1 ? -5.1 : -4.4}, look: {u: 0, y: aspect < 1 ? 1.75 : 2.4, v: 9}, fov: (aspect < 1 ? 62 : 48) + 3 * s.roar, rate: 6}),
}
