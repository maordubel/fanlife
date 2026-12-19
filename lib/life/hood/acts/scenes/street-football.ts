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
import {LOOK} from './look'
import {alpha, disc, grain, hash, lin, noShadow, rr, shade, TAU, verdictMark, vignette} from './paint'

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
  draw: (g, W, H, s, ink, now, fx) => {
    const u = W / 720, X = (x: number) => x * W, Y = (y: number) => y * H
    // dusk over the blocks
    g.fillStyle = lin(g, 0, 0, 0, Y(0.32), [[0, ink.b3], [1, ink.bg]]); g.fillRect(0, 0, W, Y(0.32))
    // the blocks either side: plaster, balconies, the windows coming on one by one
    const block = (x0: number, w: number, top: number, seed: number) => {
      g.fillStyle = ink.b2; g.fillRect(X(x0), Y(top), X(w), Y(0.3 - top))
      g.globalAlpha = 0.35; g.fillStyle = ink.line; for (let r = 0; r < 6; r++) g.fillRect(X(x0), Y(top + 0.03 + r * 0.045), X(w), 3 * u); g.globalAlpha = 1
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        const lit = hash(seed * 31 + r * 7 + c) < 0.25 + s.t / 80
        g.fillStyle = lit ? LOOK.paper : LOOK.night; g.globalAlpha = lit ? 0.55 : 0.7
        g.fillRect(X(x0 + w * (0.15 + c * 0.28)), Y(top + 0.012 + r * 0.045), X(w * 0.16), Y(0.022)); g.globalAlpha = 1
      }
    }
    block(0, 0.24, 0.04, 1); block(0.76, 0.24, 0.07, 2)
    // the wall behind the goal, the bar chalked on it
    g.fillStyle = lin(g, 0, Y(0.12), 0, Y(STREET.line), [[0, LOOK.crowdA], [1, LOOK.crowdB]]); g.fillRect(X(0.22), Y(0.12), X(0.56), Y(STREET.line - 0.12))
    g.strokeStyle = LOOK.paper; g.globalAlpha = 0.75; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(X(STREET.postL), Y(STREET.line)); g.lineTo(X(STREET.postL), Y(0.17)); g.lineTo(X(STREET.postR), Y(0.17)); g.lineTo(X(STREET.postR), Y(STREET.line)); g.stroke(); g.globalAlpha = 1
    // the street: asphalt, the kerbs, a drain
    g.fillStyle = lin(g, 0, Y(STREET.line), 0, H, [[0, LOOK.night], [1, ink.bg]]); g.fillRect(0, Y(STREET.line), W, H - Y(STREET.line))
    g.globalAlpha = 0.5; g.fillStyle = LOOK.paperDark; g.fillRect(0, Y(STREET.line), W, 5 * u); g.globalAlpha = 1
    for (let i = 0; i < 160; i++) { g.fillStyle = alpha(i % 2 ? LOOK.white : LOOK.shadow, 0.08); g.fillRect(hash(i * 3.3) * W, Y(STREET.line) + hash(i * 9.1) * (H - Y(STREET.line)), 2.4 * u, 2.4 * u) }
    rr(g, X(0.08), Y(0.9), X(0.12), Y(0.025), 4 * u); g.fillStyle = LOOK.inkDark; g.fill()
    // the bins: the posts
    const bin = (cx: number) => {
      const w = X(STREET.bin), top = Y(STREET.line - 0.095)
      shade(g, 12 * u, 6 * u, 0.5); rr(g, cx - w / 2, top, w, Y(0.095), 6 * u); g.fillStyle = lin(g, cx - w / 2, 0, cx + w / 2, 0, [[0, LOOK.felt], [0.5, LOOK.feltLit], [1, LOOK.felt]]); g.fill(); noShadow(g)
      rr(g, cx - w * 0.56, top - 8 * u, w * 1.12, 12 * u, 4 * u); g.fillStyle = LOOK.feltLit; g.fill()
      disc(g, cx - w * 0.3, Y(STREET.line), 7 * u, LOOK.inkDark); disc(g, cx + w * 0.3, Y(STREET.line), 7 * u, LOOK.inkDark)
    }
    const shake = s.last?.kind === 'post' && !fx?.reduced ? Math.max(0, 1 - (s.t - s.last.at) * 3) * Math.sin(now * 60) * 4 * u : 0
    bin(X(STREET.postL - STREET.bin / 2) + (s.last && s.last.x < 0.5 ? shake : 0)); bin(X(STREET.postR + STREET.bin / 2) + (s.last && s.last.x >= 0.5 ? shake : 0))
    // Ofir in goal: track jacket in the club's colour, shorts, buzz cut; he leans for a save
    const kx = X(keeperAt(s, s.t)), ky = Y(STREET.line - 0.01), lean = s.last?.kind === 'saved' ? Math.max(0, 1 - (s.t - s.last.at) * 2.5) * Math.sign(s.last.x - 0.5) * 0.5 : 0
    g.save(); g.translate(kx, ky); g.rotate(fx?.reduced ? 0 : lean)
    g.fillStyle = LOOK.denim; g.fillRect(-14 * u, -40 * u, 11 * u, 40 * u); g.fillRect(3 * u, -40 * u, 11 * u, 40 * u)
    rr(g, -22 * u, -92 * u, 44 * u, 56 * u, 10 * u); g.fillStyle = ink.accent; g.fill()
    g.strokeStyle = ink.accent; g.lineWidth = 10 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20 * u, -84 * u); g.lineTo(-44 * u, -98 * u); g.moveTo(20 * u, -84 * u); g.lineTo(44 * u, -98 * u); g.stroke()
    disc(g, -46 * u, -100 * u, 7 * u, LOOK.skin); disc(g, 46 * u, -100 * u, 7 * u, LOOK.skin)
    disc(g, 0, -108 * u, 17 * u, LOOK.skin); g.fillStyle = LOOK.inkDark; g.beginPath(); g.arc(0, -110 * u, 17 * u, Math.PI, TAU); g.fill()
    g.restore()
    // the five balls along the wall: in, or not
    for (let k = 0; k < STREET.balls; k++) {
      const r = s.shots[k], cx = X(0.36 + k * 0.07), cy = Y(0.07)
      disc(g, cx, cy, 13 * u, r === 'goal' ? ink.accent : r ? ink.dim : ink.line)
      if (k === STREET.balls - 1 && !r) { g.strokeStyle = ink.cream; g.lineWidth = 2 * u; g.beginPath(); g.arc(cx, cy, 18 * u, 0, TAU); g.stroke() }
    }
    // the aim while the finger is down
    if (s.press && s.aim) {
      const k = strike(s.press.p, s.aim)
      if (k) { g.setLineDash([14 * u, 12 * u]); g.strokeStyle = ink.cream; g.globalAlpha = 0.6; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(X(STREET.ball.x), Y(STREET.ball.y)); g.lineTo(X(k.x), Y(STREET.line)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1 }
    }
    // the ball: on its spot, or on its way (smaller as it goes)
    const fly = s.ball ? clamp((s.t - s.ball.at) / STREET.flyS) : 0
    const bx = s.ball ? STREET.ball.x + (s.ball.x - STREET.ball.x) * fly : STREET.ball.x
    const by = s.ball ? STREET.ball.y + (STREET.line - 0.03 - STREET.ball.y) * fly - Math.sin(fly * Math.PI) * 0.06 * Math.min(1, s.ball.power * 2) : STREET.ball.y
    const br = (26 - 12 * fly) * u
    if (!s.ball && s.t < s.next) g.globalAlpha = clamp((s.t - (s.next - STREET.pauseS)) / STREET.pauseS)
    shade(g, 8 * u, 5 * u, 0.5); disc(g, X(bx), Y(by), br, LOOK.chromeHi); noShadow(g)
    g.fillStyle = LOOK.inkDark; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + fly * 9; g.beginPath(); g.arc(X(bx) + Math.cos(a) * br * 0.55, Y(by) + Math.sin(a) * br * 0.55, br * 0.22, 0, TAU); g.fill() }
    g.globalAlpha = 1
    // what the last ball did, stamped where it ended
    if (s.last && s.t - s.last.at < 0.8) verdictMark(g, X(clamp(s.last.x, 0.1, 0.9)), Y(STREET.line - 0.06), 34 * u, s.last.kind === 'goal', s.last.kind === 'goal' ? ink.accent : ink.cream, Math.min(1, (s.t - s.last.at) * 4))
    vignette(g, W, H, 0.4); grain(g, W, H, Math.floor(now * 24), 0.035)
  },
})
