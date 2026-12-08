/**
 * LIFE · the acts in the street — THE CHANT (terrace-echo): call and response with the crowd. The crowd calls a
 * rhythm (their marks roll toward him along the ground and they clap them); then it is his: the same marks come again in
 * his colour, and he taps as each one lands in the ring at his feet. Every clean answer and they answer back louder,
 * scarves up. The calls get longer and quicker (the rising beat).
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, resultOf, type Act3dDef, type Act3dState, type L3, type Stars} from './types'

export type ChantS = Act3dState & {kind: 'chant'
  round: number; rounds: number; phase: 'call' | 'answer' | 'rest'; phaseT: number; pattern: readonly number[]; answers: number[]; hits: number[]; inTime: number; carried: number; roar: number; lastTap: number; streak: number}
/** `travelS`: how long a mark takes from the crowd to his ring; the crowd stands `crowdV` in front */
export const CHANT = {beatS: [0.55, 0.42] as const, window: 0.15, restS: 1.1, travelS: 1.5, crowdV: 5.2, ringV: 0.75, rounds: 4} as const
export const PATTERNS: readonly (readonly number[])[] = [[0, 1, 2], [0, 1, 1.5, 2], [0, 0.5, 1, 2, 2.5], [0, 0.5, 1, 1.5, 2, 3], [0, 0.5, 1, 1.5, 2, 2.5, 3]]

export const chantStart = (o: {level: number; act: ChantS['act']; seed: number}): ChantS => ({act: o.act, kind: 'chant', t: 0, done: false, lv: o.level, limit: 0, assist: false, fx: [], seed: o.seed,
  round: 0, rounds: CHANT.rounds + (o.level >= 1 ? 1 : 0), phase: 'call', phaseT: 0, pattern: PATTERNS[0]!, answers: [], hits: [], inTime: 0, carried: 0, roar: 0.25, lastTap: -9, streak: 0})

/** the beat of this round: quicker as the rounds go */
export const beatS = (s: Pick<ChantS, 'round' | 'rounds'>): number => CHANT.beatS[0] + (CHANT.beatS[1] - CHANT.beatS[0]) * (s.round / Math.max(1, s.rounds - 1))
/** a phase's length: the marks of the pattern, plus the travel of the last one */
const phaseLen = (s: ChantS): number => (s.pattern[s.pattern.length - 1]! + 1) * beatS(s) + CHANT.travelS
/** when each mark of this phase lands in his ring (seconds into the phase) */
export const landings = (s: Pick<ChantS, 'pattern' | 'round' | 'rounds'>): number[] => s.pattern.map(b => b * beatS(s) + CHANT.travelS)
export const windowOf = (s: Pick<ChantS, 'lv'>): number => CHANT.window - 0.015 * s.lv

export function chantStep(s: ChantS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], before = s.phaseT
  s.t += dt; s.phaseT += dt
  s.roar = Math.max(0.2, s.roar - dt * 0.03)
  const lands = landings(s)
  if (s.phase === 'call') {
    // the crowd claps its own marks as they land
    for (const l of lands) if (before < l && s.phaseT >= l) ev.push('clap')
    if (s.phaseT >= phaseLen(s)) { s.phase = 'answer'; s.phaseT = 0; s.answers = []; s.hits = []; ev.push('whistle') }
  } else if (s.phase === 'answer') {
    // a mark that went by untouched is a miss
    lands.forEach((l, i) => { if (before < l + windowOf(s) && s.phaseT >= l + windowOf(s) && !s.hits.includes(i)) { s.streak = 0; s.roar = Math.max(0.2, s.roar - 0.06) } })
    if (s.phaseT >= phaseLen(s) + 0.2) {
      const clean = s.hits.length === s.pattern.length && s.answers.length <= s.pattern.length + 1
      if (clean) { s.inTime++; s.roar = Math.min(1, s.roar + 0.18); burst(s, 'confetti', {u: 0, y: 2.2, v: CHANT.crowdV}, 26) }
      s.phase = 'rest'; s.phaseT = 0; ev.push(clean ? 'crowd-roar' : 'crowd-murmur')
    }
  } else if (s.phaseT >= CHANT.restS) {
    s.round++
    if (s.round >= s.rounds) { s.done = true; ev.push('objective') }
    else { s.pattern = PATTERNS[Math.min(PATTERNS.length - 1, s.round)]!; s.phase = 'call'; s.phaseT = 0 }
  }
  return ev
}

/** his clap: on a mark in the ring it rings out and the crowd gets louder; off it, a thud */
export function clap(s: ChantS): ActCue[] {
  if (s.done || s.phase !== 'answer') return []
  s.answers.push(s.phaseT); s.lastTap = s.t
  const lands = landings(s), w = windowOf(s)
  const i = lands.findIndex((l, k) => !s.hits.includes(k) && Math.abs(s.phaseT - l) <= w)
  if (i >= 0) { s.hits.push(i); s.streak++; s.roar = Math.min(1, s.roar + 0.07); burst(s, 'spark', {u: 0, y: 0.1, v: CHANT.ringV}, 10); return ['clap'] }
  s.streak = 0; s.roar = Math.max(0.2, s.roar - 0.05)
  return ['bounce']
}
export const chantInput = (s: ChantS, i: {k: 'down' | 'move' | 'up'}): ActCue[] => (i.k === 'down' ? clap(s) : [])
/** the tap way: sing along: the round's answer is carried by the end (no timing asked; it counts, at most two stars) */
export function chantTap(s: ChantS): ActCue[] {
  s.assist = true
  if (s.phase !== 'answer' || s.hits.length) return ['clap']
  s.hits = s.pattern.map((_, i) => i); s.answers = [...landings(s)]; s.carried++; s.streak += s.pattern.length
  return ['clap']
}

export const chantStars = (s: ChantS): Stars => capped(s, (s.inTime >= s.rounds ? 3 : s.inTime >= s.rounds - 1 ? 2 : s.inTime >= 1 ? 1 : 0) as Stars)

/** where a mark is on the ground: from the crowd to his ring, landing at its time */
export const markAt = (land: number, phaseT: number): L3 | null => { const k = 1 - (land - phaseT) / CHANT.travelS; if (k < 0 || k > 1.15) return null; return {u: 0, y: 0.02, v: CHANT.crowdV + (CHANT.ringV - CHANT.crowdV) * k} }

/** the end: three of the street's own people in a knot in front of him (the hood's bodies, never Dad: he may be gone by then), arms up as the roar grows */
const CROWD = [{who: 'mate', u: -1.2, v: 5.6}, {who: 'neighbour', u: 1.3, v: 5.9}, {who: 'kiosk', u: 0.1, v: 6.8}] as const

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
  scene: s => {
    const lands = landings(s)
    const markers = s.phase === 'rest' ? [] : lands.map((l, i) => { const at = markAt(l, s.phaseT); return at ? {at, mine: s.phase === 'answer', hit: s.phase === 'answer' ? (s.hits.includes(i) ? 'in' as const : s.phaseT > l + windowOf(s) ? 'out' as const : null) : null} : null }).filter(<T,>(x: T | null): x is T => !!x)
    return {k: 'chant', markers, ring: {u: 0, y: 0.02, v: CHANT.ringV}, roar: s.roar, call: s.phase === 'call'}
  },
  hero: s => { const k = Math.max(0, 1 - (s.t - s.lastTap) / 0.3); return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: 0, gesture: k > 0 ? 'cheer' : s.phase === 'answer' ? 'lift' : null, joy: 0.4 + 0.6 * s.roar, mood: s.roar > 0.6 ? 'laugh' : 'smile', scarfUp: s.roar > 0.5, celebrate: s.done && s.inTime >= s.rounds - 1}} },
  cast: s => CROWD.map((c, i) => {
    const lands = landings(s), on = s.phase === 'call' && lands.some(l => Math.abs(s.phaseT - l) < 0.12)
    return {who: c.who, at: {u: c.u, y: 0, v: c.v}, face: Math.PI + Math.atan2(c.u, c.v) * 0.6, pose: {speed: 0, gesture: on || (s.phase === 'rest' && s.roar > 0.45) ? 'cheer' : s.roar > 0.7 && (i + Math.floor(s.t * 2)) % 2 ? 'cheer' : null, celebrate: s.roar > 0.85, scarfUp: s.roar > 0.4, joy: s.roar, mood: s.roar > 0.6 ? 'laugh' : 'smile'}}
  }),
  cam: (s, aspect) => ({at: {u: aspect < 1 ? 0.6 : 1.1, y: aspect < 1 ? 2.1 : 1.75, v: aspect < 1 ? -3.6 : -2.7}, look: {u: 0, y: 1.0, v: 4.2}, fov: aspect < 1 ? 64 : 52, rate: 6}),
}
