/**
 * LIFE · the hood — STREET FOOTBALL (Wave 4, item 12): the kick-about in the street with the mate (Ofir on Hapoel's
 * cast), two wheelie bins for posts, a chalk bar on the wall behind, the blocks all round and the windows coming on.
 * He puts himself in goal (it is what he does) and sways from bin to bin; you get five balls, and the last one is
 * always "next goal wins".
 *
 *   PLAY   swipe up from the ball: the direction is where it goes, the ball takes a beat to get there and Ofir keeps
 *          moving, so you shoot where he is going to be, not where he is. Too soft and it rolls to him; wide hits the
 *          kerb; a bin clangs.
 *   TAP    a tap puts it in the side he is leaving (no aim, no timing needed).
 *   STORY  the street keeps whether you won it (`script:KID:street`), and how many went in.
 *
 * Never a score of a real match: this is two boys and a ball. Pure and deterministic; drawn from the card's ink and the
 * close-up look's palette (`look.ts`), no colour of its own.
 */
import type {ActCue, ActResult, Pt} from '../acts'
import {bark, registerAct, type ExtraState} from '../registry'
import {rr, shade, TAU, verdictMark, vignette} from './paint'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export type ShotKind = 'goal' | 'saved' | 'post' | 'wide' | 'weak'
export type Shot = {x: number; at: number; power: number}
export type Street = ExtraState & {
  act: 'street-football'; lv: number; phase: number; speed: number
  shots: ShotKind[]; ball: Shot | null; next: number; press: {p: Pt; at: number} | null; aim: Pt | null; last: {kind: ShotKind; x: number; at: number} | null
}
/** the street: the ball's spot, the goal line under the wall, the bins' inner edges (the posts) and their width */
export const STREET = {ball: {x: 0.5, y: 0.82}, line: 0.3, postL: 0.3, postR: 0.7, bin: 0.075, reach: 0.075, flyS: 0.5, pauseS: 0.7, balls: 5, need: 3, weak: 0.1, limitS: 40} as const

/** where Ofir is at `t`: bin to bin, quicker on a life that has scored on him before */
export const keeperAt = (s: Pick<Street, 'phase' | 'speed'>, t: number): number => 0.5 + 0.15 * Math.sin(t * s.speed + s.phase)
export const goalsOf = (s: Pick<Street, 'shots'>): number => s.shots.filter(k => k === 'goal').length
/** what a ball struck at `x` on the line meets when it gets there at `t` */
export function judge(s: Pick<Street, 'phase' | 'speed'>, x: number, power: number, t: number): ShotKind {
  if (power < STREET.weak) return 'weak'
  if (x < STREET.postL - STREET.bin || x > STREET.postR + STREET.bin) return 'wide'
  if (x < STREET.postL || x > STREET.postR) return 'post'
  return Math.abs(x - keeperAt(s, t)) <= STREET.reach ? 'saved' : 'goal'
}
/** a swipe from `a` to `b` as a strike: where it crosses the line, and how hard (null: not a strike, it went down) */
export function strike(a: Pt, b: Pt): {x: number; power: number} | null {
  const dx = b.x - a.x, dy = b.y - a.y
  if (dy > -0.03) return null
  return {x: STREET.ball.x + dx * ((STREET.ball.y - STREET.line) / -dy), power: Math.hypot(dx, dy)}
}

function kick(s: Street, x: number, power: number): ActCue[] {
  if (s.ball || s.t < s.next || s.done) return []
  s.ball = {x, at: s.t, power}
  if (s.shots.length === STREET.balls - 1) bark(s, 'last')
  return ['kick']
}

registerAct<Street>({
  id: 'street-football', px: {w: 720, h: 900},
  start: o => { const r = seeded(o.seed), lv = o.level ?? 0; return {extra: true, act: 'street-football', t: 0, done: false, lv, phase: r() * TAU, speed: 1.7 + 0.45 * lv + r() * 0.4, shots: [], ball: null, next: 0.4, press: null, aim: null, last: null} },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    const out: ActCue[] = []
    if (s.ball && s.t - s.ball.at >= STREET.flyS) {
      const kind = judge(s, s.ball.x, s.ball.power, s.t)
      s.shots.push(kind); s.last = {kind, x: s.ball.x, at: s.t}; s.ball = null; s.next = s.t + STREET.pauseS
      const won = goalsOf(s) >= STREET.need
      bark(s, kind === 'goal' && s.shots.length === STREET.balls ? 'winner' : kind)
      out.push(kind === 'goal' ? 'crowd-roar' : kind === 'post' ? 'bounce' : kind === 'saved' ? 'clap' : 'gauge-down')
      if (s.shots.length >= STREET.balls) { s.done = true; out.push(won ? 'keep' : 'whistle') }
    }
    if (!s.done && s.t >= STREET.limitS) { s.done = true; out.push('whistle') }
    return out
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; s.aim = i.p; return [] }
    if (i.k === 'move') { if (s.press) s.aim = i.p; return [] }
    const pr = s.press; s.press = null; s.aim = null
    if (!pr) return []
    const k = strike(pr.p, i.p)
    return k ? kick(s, k.x, k.power) : []
  },
  // the tap way: into the side he is leaving, inside the bin
  tap: s => {
    if (s.done || s.ball || s.t < s.next) return []
    const there = keeperAt(s, s.t + STREET.flyS)
    return kick(s, there > 0.5 ? STREET.postL + 0.035 : STREET.postR - 0.035, 0.5)
  },
  result: (s): ActResult => {
    const n = goalsOf(s), v = n >= STREET.need ? 'won' : n >= 1 ? 'close' : 'lost'
    return {grade: n >= STREET.need ? 'clean' : 'part', flags: {'script:KID:street': v, 'script:KID:street-goals': n}, keep: null}
  },
  limit: () => STREET.limitS,
  tier: s => { const n = goalsOf(s); return n >= STREET.need ? 'clean' : n >= 1 ? 'scrappy' : 'missed' },
  words: s => { const ph = s.shots.length >= STREET.balls - 1 ? 'last' : s.shots.length && s.shots[s.shots.length - 1] === 'saved' ? 'lead' : 'aim'; return {goal: `story.act.street-football.goal.${ph}`, hint: `story.act.street-football.hint.${ph}`} },
  meter: s => clamp(goalsOf(s) / STREET.need),
})
