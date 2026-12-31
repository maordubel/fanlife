/**
 * LIFE · the acts in the street — CAN YOU SEE? (`four-sightlines`; court of 31.12.2026). Three big ones stand in front, the small
 * ones stand behind them, and all they have is coats. He is down on the path before the first row, and he asks: half a step?
 * A flick across a big one sends him half a step that way, and there he stays. A gap holds one of them: whoever steps into it
 * straightens up the one who was leaning there. The rule is the picture: a small face you can see is a face that sees.
 *
 *   ask   who has to stand where. Every flick is one more time that he asked; a tap only makes somebody look at him
 *   see   all of them see: a breath, and a ball goes by, every head after it. He has turned round to it himself
 *   mix   everybody shuffles, one more small one squeezes in, and it is all coats again
 *   end   the last one saw it (`clean`); or he asked too often, and the man in the hat gives his place away, and the hat (`hat`)
 *
 * No clock, nobody is angry, nobody is touched. The boards are made from the seed and kept only when the solver below says they
 * are fair: one to three asks, and never solved by sending everybody one way. Pure; `rush-render/acts/lines.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const LINES_ID = 'four-sightlines'
export type Lean = -1 | 0 | 1
type Phase = 'ask' | 'see' | 'mix' | 'end'
type Ver = 'little' | null
/** the three places of the front row, and half a step (metres): two bodies are never nearer than 0.57 */
export const COLS = [-0.86, 0, 0.86] as const, STEP = 0.285
/** a grown body from its middle to its side with its arm, and what has to be free beside it; how high his shoulders are */
export const BODY = {half: 0.225, free: 0.045, shoulder: 0.815} as const
/** where the lens stands on the pitch; the small ones' row; the step under them, and the first step over the path */
export const LENS = {v: -11, y: 2.6} as const, ROW = 0.8, RISE = 0.2
export const FLOOR = {steps: 0.55, flat: 0} as const
export const LINES = {rounds: [2, 3, 3], /** asks that a round can need, by level */ pars: [[1, 2], [1, 2, 3], [2, 3, 3]], small: [2, 3, 3], /** he may ask so often in a round; the next one is the hat's */ most: [8, 8, 6],
  /** pixels of a phone: what makes a flick, and what turns one back */ flick: 24, turn: 40,
  /** seconds: half a step; a breath, the ball, all of it; the shuffle; the hat comes off; the last picture */ step: 0.32, calm: 0.35, ball: 0.9, see: 1.55, mix: 1.1, give: 1.9, end: 2.5, /** he has not moved: somebody waves */ rest: 7} as const
/** where he stands on the path. On the flat he keeps further off, so that his head is under their faces */
const HIS = {steps: -1.2, flat: -2.4, end: -1.2}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** half a step, and a hair too far before he stands */
const stride = (k: number) => { const x = clamp(k) - 1; return 1 + 1.7 * x * x * x + 0.7 * x * x }

/* ─── who sees ─── */
/** `x`: where the line from the lens to somebody's eyes goes through the front row */
export const clears = (at: readonly number[], x: number): boolean => at.every(u => Math.abs(u - x) >= BODY.half + BODY.free - 1e-9)
const spot = (l: readonly Lean[]) => l.map((s, i) => COLS[i]! + s * STEP)
export const allSee = (l: readonly Lean[], xs: readonly number[]): boolean => { const at = spot(l); return xs.every(x => clears(at, x)) }
/** what becomes of the row when this one steps that way; null: he stands there already */
export function moved(l: readonly Lean[], i: number, d: -1 | 1): Lean[] | null {
  if (l[i] === d) return null
  const n = [...l]; n[i] = d; if (n[i + d] === -d) n[i + d] = 0; return n
}
/** the shortest way out of here: how many asks, and the first of them */
export function solve(l: readonly Lean[], xs: readonly number[]): {n: number; first: {i: number; d: -1 | 1} | null} | null {
  const q: {l: readonly Lean[]; n: number; first: {i: number; d: -1 | 1} | null}[] = [{l, n: 0, first: null}], seen = new Set([l.join()])
  for (const a of q) { if (allSee(a.l, xs)) return {n: a.n, first: a.first}
    for (let i = 0; i < 3; i++) for (const d of [-1, 1] as const) { const b = moved(a.l, i, d); if (!b || seen.has(b.join())) continue; seen.add(b.join()); q.push({l: b, n: a.n + 1, first: a.first ?? {i, d}}) } }
  return null
}
/** everybody one way, and then everybody the other way: does that do it? */
export function swept(l: readonly Lean[], xs: readonly number[]): boolean {
  for (const d of [1, -1] as const) { let a = l; for (const e of [d, d > 0 ? -1 : 1] as const) for (const i of e > 0 ? [0, 1, 2] : [2, 1, 0]) { a = moved(a, i, e) ?? a; if (allSee(a, xs)) return true } }
  return false
}
export type Board = {men: Lean[]; xs: number[]; par: number}
/** where a small one can stand behind a row of three: right behind somebody, a little to one side of him, or in the middle of a gap */
const OFF = [-0.2, -0.1, 0, 0.1, 0.2, 0.43] as const, PLACES = COLS.flatMap(c => OFF.map(o => Math.round((c + o) * 100) / 100)).filter(x => Math.abs(x) <= 0.97), APART = 0.42
/** a board for so many small ones that needs `want` asks, from the seed */
export function boardOf(seed: number, n: number, want: number): Board {
  const r = seeded(seed * 53 + n * 7 + want), lean = (): Lean => (Math.floor(r() * 3) - 1) as Lean; let spare: Board | null = null
  for (let k = 0; k < 6000; k++) {
    const men = [lean(), lean(), lean()]; if ((men[0] === 1 && men[1] === -1) || (men[1] === 1 && men[2] === -1)) continue
    const xs: number[] = []; for (let i = 0; i < 12 && xs.length < n; i++) { const x = PLACES[Math.floor(r() * PLACES.length)]!; if (xs.every(y => Math.abs(x - y) >= APART - 1e-9)) xs.push(x) }
    if (xs.length < n) continue; xs.sort((a, b) => a - b)
    const s = solve(men, xs); if (!s || !s.n || s.n > 3 || swept(men, xs)) continue
    if (s.n === want) return {men, xs, par: s.n}; spare ??= {men, xs, par: s.n}
  }
  return spare ?? {men: [0, 1, 0], xs: [0.43], par: 1}
}

/* ─── the people ─── */
type Man = {who: string; h: number; lean: Lean; /** where he was when he set off, and since when */ from: number; t: number; for: number; asked: number}
type Small = {who: string; h: number; /** his line in the front row; and where he comes from in a shuffle */ x: number; from: number; sees: boolean}
type Said = {key: string; who: string; t: number; for: number}
/** the big ones: in nobody's colours; the one in the hat is the old one */
const BIG = [['guard:0', 1.8], ['guard:2', 1.86], ['man:3', 1.77], ['man:4', 1.8], ['man:5', 1.83]] as const, HAT = ['man:6', 1.77] as const
const TALL: Readonly<Record<string, number>> = {kid: 1.217, 'small:0': 1.235, 'small:1': 1.286, 'girl:0': 1.386}
export type LinesS = Act3dState & {kind: 'lines'; aspect: number; v: Ver; phase: Phase; pt: number; still: boolean
  round: number; rounds: number; par: number; men: Man[]; small: Small[]
  /** asks in this round, and in all of them; how many more than were needed; what was needed so far */ asks: number; all: number; over: number; need: number; hatAsks: number
  /** the finger: where it went down, how far it has been, which way, and who has answered it */ stroke: {x0: number; y0: number; far: number; u: number; d: -1 | 1 | 0; did: number[]; moved: boolean} | null
  pick: number; /** who looks round at a tap */ look: {i: number; t: number} | null; /** whom he spoke to last, which way, when */ to: {i: number; d: -1 | 1; t: number} | null
  hu: number; rest: number; way: -1 | 1; touched: boolean; end: 'clean' | 'hat' | null; left: number; said: Said | null; then: Said | null}
export type LinesScene = {k: 'lines'; v: Ver; floor: number; phase: Phase; pt: number; men: readonly {who: string; u: number; v: number; h: number}[]; small: readonly {who: string; u: number; y: number; v: number; h: number; sees: boolean}[]
  ball: L3 | null; roll: number; /** who wears it, or the hand it is in */ hat: {on: string; hand: boolean; up: number}; pick: number; near: boolean; star: string; still: boolean; done: boolean; seed: number}

export const floorOf = (s: Pick<LinesS, 'v'>): number => (s.v === 'little' ? FLOOR.flat : FLOOR.steps)
const riseOf = (s: Pick<LinesS, 'v'>): number => (s.v === 'little' ? 0 : RISE)
/** from his line in the front row to where he really stands, one row back */
const behind = (x: number, v: number = ROW) => (x * (v - LENS.v)) / -LENS.v
const uOf = (s: Pick<LinesS, 'still'>, m: Man, i: number) => lerp(m.from, COLS[i]! + m.lean * STEP, m.t >= m.for ? 1 : s.still ? smooth(m.t / 0.12) : m.for > LINES.step ? smooth(m.t / m.for) : stride(m.t / m.for))
const leans = (s: LinesS): Lean[] => s.men.map(m => m.lean)
export const seeing = (s: Pick<LinesS, 'small'>): number => s.small.filter(k => k.sees).length
const star = (s: Pick<LinesS, 'v'>) => (s.v === 'little' ? 'girl:0' : 'kid')
/** after the last cut of the act: the picture is about one small face */
const isNear = (s: Pick<LinesS, 'phase' | 'end' | 'pt'>) => s.phase === 'end' && (s.end === 'clean' || s.pt >= LINES.give)

function start(o: {act: LinesS['act']; seed: number; level: number; v?: string | null; still?: boolean}): LinesS {
  const v: Ver = o.v === 'little' ? 'little' : null, r = seeded(o.seed * 41 + 3), big = [...BIG]; for (let i = big.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [big[i], big[j]] = [big[j]!, big[i]!] }
  const men: (readonly [string, number])[] = [big[0]!, big[1]!]; men.splice(Math.floor(r() * 3), 0, HAT)
  const s: LinesS = {act: o.act, kind: 'lines', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, aspect: 0.46, v, phase: 'ask', pt: 0, still: !!o.still, round: 0, rounds: lv(LINES.rounds, o.level), par: 1,
    men: men.map(([who, h], i) => ({who, h, lean: 0, from: COLS[i]!, t: 9, for: LINES.step, asked: 9})), small: [], asks: 0, all: 0, over: 0, need: 0, hatAsks: 0, stroke: null, pick: -1, look: null, to: null, hu: v ? 0.3 : -0.15, rest: 0, way: r() < 0.5 ? -1 : 1, touched: false, end: null, left: 0, said: null, then: null}
  deal(s); for (const [i, m] of s.men.entries()) { m.from = COLS[i]! + m.lean * STEP; m.t = 9 } for (const k of s.small) k.from = behind(k.x)
  s.said = {key: v ? 'hi.little' : 'hi', who: star(s), t: 0.5, for: 2.8}; return s
}
/** the next round's places. Everybody keeps his neighbours, so nobody walks through anybody; whoever is new comes in from the side */
function deal(s: LinesS): void {
  const n = s.v === 'little' ? (s.round ? 2 : 1) : s.round ? 3 : 2, b = boardOf(s.seed * 11 + s.round * 101 + s.lv * 7, n, s.v === 'little' && !s.round ? 1 : lv(lv(LINES.pars, s.lv), s.round))
  s.par = b.par; s.need += b.par; s.asks = s.hatAsks = 0
  const at = s.men.map((m, i) => uOf(s, m, i)); s.men.forEach((m, i) => { m.lean = b.men[i]!; m.from = at[i]!; m.t = 0; m.for = LINES.mix })
  const ids = s.v === 'little' ? ['girl:0', 'small:1'] : ['kid', 'small:1', 'small:0'], had = s.small.map(k => ({...k})), row: {who: string; from: number}[] = had.length ? had.map(k => ({who: k.who, from: behind(k.x)})) : (s.seed % 2 ? ids.slice(0, n) : ids.slice(0, n).reverse()).map(who => ({who, from: 0}))
  while (row.length < n) { const who = ids[row.length]!, left = (s.seed + s.round) % 2 === 0; if (left) row.unshift({who, from: -1.9}); else row.push({who, from: 1.9}) }
  s.small = row.map((k, i) => ({who: k.who, h: TALL[k.who]!, x: b.xs[i]!, from: k.from, sees: false})); look(s)
}
/** who sees now, by where they are going to stand; gives back who has just won it and who has just lost it */
function look(s: LinesS): {won: Small[]; lost: Small[]} {
  const at = spot(leans(s)), won: Small[] = [], lost: Small[] = []
  for (const k of s.small) { const now = clears(at, k.x); if (now && !k.sees) won.push(k); if (!now && k.sees) lost.push(k); k.sees = now }
  return {won, lost}
}

/* ─── what the hand does ─── */
/** he asks one of them, this way. `by`: the help never uses up anybody's patience */
function ask(s: LinesS, i: number, d: -1 | 1, by: 'hand' | 'help' = 'hand'): ActCue[] {
  if (s.phase !== 'ask') return []
  s.rest = 0; s.touched = true; const l = moved(leans(s), i, d), m = s.men[i]!; if (!l) { s.look = {i, t: 0}; return ['tick'] } // (he stands there already: he looks at his feet, and it costs nothing)
  if (by === 'hand' && s.asks >= lv(LINES.most, s.lv)) return give(s)
  s.asks++; s.all++; s.to = {i, d, t: 0}; m.asked = 0; s.look = null
  const at = s.men.map((x, j) => uOf(s, x, j)), pushed = l.findIndex((x, j) => j !== i && x !== s.men[j]!.lean)
  for (const j of pushed < 0 ? [i] : [i, pushed]) { const x = s.men[j]!; x.from = at[j]!; x.lean = l[j]!; x.t = 0; x.for = LINES.step }
  const {won, lost} = look(s), hat = m.who === HAT[0] ? ++s.hatAsks : 0, first = s.all === 1 || s.all % 4 === 0
  // his own voice first, now and then, and one answer to it: what this did to somebody
  const said = (key: string, who: string, wait: number, sec = 1.9): Said => ({key, who, t: s.t + wait, for: sec}), answer = won.length ? said('seen', won[0]!.who, 0.3) : lost.length ? said('back', lost[0]!.who, 0.3) : hat === 2 ? said('hat', m.who, 0.2) : pushed >= 0 ? said('pushed', s.men[pushed]!.who, 0.25) : null
  if (first) { s.said = said(`please.${1 + (Math.floor(s.all / 4) + s.seed) % 3}`, 'hero', 0, 1.3); s.then = answer ? {...answer, t: s.t + 1.35} : null } else { s.said = answer ?? s.said; s.then = null }
  if (allSee(l, s.small.map(k => k.x))) { s.phase = 'see'; s.pt = 0; s.over += Math.max(0, s.asks - s.par); s.stroke = null; s.pick = -1 }
  return ['step', ...(won.length ? [`note-${Math.min(8, 1 + seeing(s) + s.round)}` as ActCue] : [])]
}
/** once too often: the man in the hat gives his own place away */
function give(s: LinesS): ActCue[] { s.left = Math.max(0, s.small.filter(k => !k.sees && k.who !== star(s)).length); s.phase = 'end'; s.end = 'hat'; s.pt = 0; s.stroke = null; s.pick = -1; s.said = s.then = s.look = s.to = null; return ['breath'] }
/** whose column that is on the glass; null: beside them all */
function under(s: LinesS, u: number, r = 0.43): number | null { let k: number | null = null, d = r; s.men.forEach((m, i) => { const x = Math.abs(uOf(s, m, i) - u); if (x < d) { d = x; k = i } }); return k }

function input(s: LinesS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.stroke = null; return [] }
  const px = 390 * Math.max(1, s.aspect), x = i.p.x * px, y = (i.p.y * px) / s.aspect, u = i.aim?.u ?? null
  if (i.k === 'down') { s.rest = 0; if (s.phase === 'see' && s.pt > 0.5) s.pt = LINES.see; s.stroke = s.phase === 'ask' && u !== null ? {x0: x, y0: y, far: x, u, d: 0, did: [], moved: false} : null; return [] }
  const f = s.stroke; if (!f) return []
  if (i.k === 'up') { s.stroke = null; if (f.moved || s.phase !== 'ask') return []; const m = under(s, f.u); if (m === null) return []; s.look = {i: m, t: 0}; s.touched = true; if (s.men[m]!.who === HAT[0] && !s.hatAsks) s.said = {key: 'me', who: HAT[0], t: s.t, for: 1.6}; return ['tick'] }
  const dx = x - f.x0; if (Math.hypot(dx, y - f.y0) > 14) f.moved = true
  if (!f.d) { if (Math.abs(dx) < LINES.flick || Math.abs(dx) < Math.abs(y - f.y0) * 1.2) return []; f.d = dx > 0 ? 1 : -1; f.far = x; const m = under(s, f.u); if (m === null) return []; f.did.push(m); return ask(s, m, f.d) }
  // the same finger, turned back: that is another flick, and it begins with whoever is under it
  if ((x - f.far) * f.d > 0) f.far = x; else if ((f.far - x) * f.d >= LINES.turn) { f.d = f.d > 0 ? -1 : 1; f.far = x; f.did = []; const m = u === null ? null : under(s, u, 0.3); if (m === null) return []; f.did.push(m); return ask(s, m, f.d) }
  // over the next one's middle: he goes along
  const m = u === null ? null : under(s, u, 0.14); if (m === null || f.did.includes(m)) return []; f.did.push(m); return ask(s, m, f.d as -1 | 1)
}
/** the way without playing: he asks the right one, once, and the next is the player's again */
function tap(s: LinesS): ActCue[] {
  if (s.done || s.phase !== 'ask') return []; s.assist = s.touched = true; s.stroke = null; s.rest = 0
  const n = solve(leans(s), s.small.map(k => k.x))?.first; return n ? ask(s, n.i, n.d, 'help') : []
}
function press(s: LinesS, id: string, down: boolean): ActCue[] {
  if (!down || s.done || s.phase !== 'ask') return []; s.touched = true; s.rest = 0; s.stroke = null
  if (id === 'who') { s.pick = (s.pick + 1) % 3; s.look = null; return ['tick'] }
  if (s.pick < 0) s.pick = 1; return ask(s, s.pick, id === 'right' ? 1 : -1)
}

function step(s: LinesS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], was = s.pt; s.t += dt; s.pt += dt; for (const m of s.men) { m.t += dt; m.asked += dt } if (s.look && (s.look.t += dt) > 0.9) s.look = null; if (s.to) s.to.t += dt
  if (s.said && s.t > s.said.t + s.said.for) s.said = null; if (s.then && s.t >= s.then.t) { s.said = s.then; s.then = null }
  s.hu = near(s.hu, hisPlace(s), dt * 0.9)
  if (s.phase === 'ask') { s.rest += dt; return ev }
  if (s.phase === 'see') {
    if (was < LINES.calm && s.pt >= LINES.calm) { s.said = {key: 'ball', who: s.small[(s.seed + s.round) % s.small.length]!.who, t: s.t, for: 1.3}; s.then = null; ev.push('kick') }
    if (s.pt >= LINES.see) { if (s.round + 1 < s.rounds) { s.round++; s.phase = 'mix'; s.pt = 0; s.way = s.way > 0 ? -1 : 1; deal(s); s.said = {key: `more.${1 + s.round % 2}`, who: 'hero', t: s.t, for: 1.5}; s.then = null; ev.push('step') } else { s.phase = 'end'; s.end = 'clean'; s.pt = 0; s.said = s.then = null; ev.push('objective') } }
    return ev
  }
  if (s.phase === 'mix') { if (s.pt >= LINES.mix) { s.phase = 'ask'; s.pt = 0; s.rest = 0; s.to = null } return ev }
  const all = s.end === 'hat' ? LINES.give + LINES.end : LINES.end; if (s.end === 'hat' && was < LINES.give && s.pt >= LINES.give) ev.push('flap', 'objective'); if (s.pt >= all) s.done = true; return ev
}
/** he goes to stand before the one he asks; on the flat he keeps out of the way of the one he brought */
function hisPlace(s: LinesS): number {
  if (s.phase !== 'ask' || !s.to) return s.hu; const to = COLS[s.to.i]! * 0.42; if (s.v !== 'little') return to
  const her = s.small.find(k => k.who === star(s))!.x; return Math.abs(to - her) > 0.4 ? to : her > 0 ? her - 0.42 : her + 0.42
}

/* ─── what became of it ─── */
export const linesStars = (s: LinesS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : s.end === 'hat' ? (s.round + 1 >= s.rounds ? 2 : 1) : s.over <= 1 ? 3 : s.over <= 4 ? 2 : 1) as Stars)

/* ─── where everybody is ─── */
type Spot = {men: {who: string; h: number; at: L3}[]; small: {who: string; h: number; sees: boolean; at: L3}[]}
export function places(s: LinesS): Spot {
  const F = floorOf(s), R = riseOf(s), k = s.phase === 'mix' ? smooth(s.pt / LINES.mix) : 1, close = isNear(s), who = star(s), hatAt = s.men.findIndex(m => m.who === HAT[0]), one = s.small.find(x => x.who === who)!
  const men = s.men.map((m, i) => { let u = uOf(s, m, i), v = 0
    // the last picture: whoever is beside that face makes a hand's room more; the man who gave his place stands right behind it
    if (close && s.end === 'clean' && Math.abs(u - one.x) < 0.42) u += u > one.x ? 0.07 : -0.07
    if (close && s.end === 'hat' && i === hatAt) v = 0.24
    return {who: m.who, h: m.h, at: p3(u, F, v)} })
  const small = s.small.map(x => { const at = close && x.who === who ? (s.end === 'hat' ? p3(men[hatAt]!.at.u, F, -0.3) : p3(behind(x.x, 0.55), F + R, 0.55)) : p3(lerp(x.from, behind(x.x), k), F + R, ROW); return {who: x.who, h: x.h, sees: x.sees || (close && x.who === who), at} })
  return {men, small}
}
/** where he stands in the last picture: beside that face and not before it, on the side of the middle */
const hisEnd = (s: LinesS): L3 => { const l = lensEnd(s), side = l.x > 0.02 ? -1 : l.x < -0.02 ? 1 : s.seed % 2 ? 1 : -1; return p3(l.on(HIS.end) + side * 0.36, 0, HIS.end) }
/** the last lens stands on the very line the face was freed on */
function lensEnd(s: LinesS): {x: number; on(v: number): number} {
  if (s.end === 'hat') { const i = s.men.findIndex(m => m.who === HAT[0]), u = uOf(s, s.men[i]!, i); return {x: u, on: v => lerp(u, u * 0.6, clamp((v + 0.3) / -5.3, 0, 2))} }
  const x = s.small.find(k => k.who === star(s))!.x; return {x, on: v => behind(x, v)}
}
function ballAt(s: LinesS): L3 | null {
  if (s.phase !== 'see' || s.pt < LINES.calm) return null; const k = (s.pt - LINES.calm) / LINES.ball; if (k > 1) return null
  return p3(s.way * lerp(-2.9, 2.9, k), 0.11 + 0.62 * Math.abs(Math.sin((k * 2 + 0.25) * Math.PI)), -3.4)
}

/* ─── the picture ─── */
/** from the pitch, far and narrow, so that a row is a row: as wide as the three of them when the phone stands, as high as their heads and his when it lies */
export function linesCam(s: Pick<LinesS, 'v' | 'phase' | 'end' | 'pt'>, aspect: number): ArenaCam {
  if (isNear(s)) { const x = s as LinesS, k = smooth((s.pt - (s.end === 'hat' ? LINES.give : 0)) / LINES.end); return {...endCam(x, aspect, k), rate: s.pt - (s.end === 'hat' ? LINES.give : 0) < 0.1 ? 1e3 : 8} }
  const F = floorOf(s), D = -LENS.v, tall = aspect < 1, hh = tall ? 1.13 / aspect : 1.12, top = F + 1.86, y = top - (tall ? 0.23 : 0.235) * 2 * hh
  return {at: p3(0, LENS.y, LENS.v), look: p3(0, y, 0), fov: (Math.atan(hh / D) * 360) / Math.PI, rate: 6}
}
/** the small face and his, both whole: `k` 0 … 1 goes a little nearer */
function endCam(s: LinesS, aspect: number, k: number, w: 'clean' | 'hat' | 'row' = s.end ?? 'clean'): ArenaCam {
  const F = floorOf(s), tall = aspect < 1, l = lensEnd(s), v = (w === 'hat' ? -5.9 : w === 'row' ? -7.4 : -6.1) + 0.45 * k, u = l.on(v), him = hisEnd(s), it = places({...s, phase: 'end', pt: 99} as LinesS).small.find(x => x.who === star(s))!.at
  const a = (p: L3) => (p.u - u) / (p.v - v), d = -0.3 - v
  return {at: p3(u, F + (w === 'hat' ? 1.25 : 1.4), v), look: p3(u + ((a(him) + a(it)) / 2) * d, F ? (w === 'hat' ? 1.5 : 1.46) : 1.18, -0.3), fov: tall ? 28 : 19, rate: 6}
}
const mix2 = (a: number, b: number, k: number) => a + (b - a) * k
function hero(s: LinesS, film?: boolean): ArenaActor {
  const hisV = s.v === 'little' ? HIS.flat : HIS.steps
  // before the first word he stands and looks along them, half turned to whoever films it from the side
  if (film && s.phase === 'ask' && !s.touched) return {at: p3(s.hu, 0, hisV), face: -0.6, pose: {speed: 0, mood: 'worried', lookDown: -0.22}}
  if (isNear(s)) { const at = hisEnd(s), it = lensEnd(s).x; return {at, face: Math.PI, pose: {speed: 0, mood: s.end === 'hat' ? 'laugh' : 'proud', lookY: clamp((it - at.u) * 0.12, -0.12, 0.12), lookDown: 0}} }
  const at = p3(s.hu, 0, hisV), walks = Math.abs(hisPlace(s) - s.hu) > 0.02 ? 0.9 : 0
  // a ball goes by behind his back: he turns round to it, and while they shuffle he is still laughing; then he asks again
  if (s.phase === 'see' || s.phase === 'mix') { const b = ballAt(s), k = s.phase === 'see' ? smooth(s.pt / 0.45) : 1 - smooth((s.pt - LINES.mix + 0.45) / 0.45); return {at, face: Math.PI * k, pose: {speed: 0, mood: s.phase === 'see' ? 'smile' : 'laugh', joy: 0.4 * k, lookY: b ? clamp((b.u - at.u) * 0.5, -0.7, 0.7) : 0}} }
  // he asks with an open hand, on the side he means; nobody is touched
  const go = s.to && s.to.t < 1.0 ? s.to : null, out = go ? smooth(go.t / 0.16) * (1 - smooth((go.t - 0.78) / 0.22)) : 0, hand = go && out > 0.05 ? p3(at.u + go.d * mix2(0.24, 0.4, out), mix2(0.95, 1.14, out), hisV + mix2(0.12, 0.28, out)) : null, who = go ? COLS[go.i]! : 0
  return {at, face: clamp((at.u - who) * (go ? 0.35 : 0.1), -0.4, 0.4), pose: {speed: walks, mood: s.end === 'hat' ? 'surprised' : go ? 'warm' : 'neutral', lookDown: -0.2, grip: 0.15, ...(hand ? (go!.d > 0 ? {reachR: hand} : {reachL: hand}) : {})}}
}
function cast(s: LinesS): (ArenaActor & {who: string})[] {
  const {men, small} = places(s), b = ballAt(s), close = isNear(s), F = floorOf(s), giving = s.phase === 'end' && s.end === 'hat' && !close, late = s.phase === 'ask' && s.rest >= LINES.rest, wave = late ? small.findIndex(k => !k.sees) : -1, next = s.phase === 'ask' && s.rest >= LINES.rest * 2 ? solve(leans(s), s.small.map(k => k.x))?.first?.i ?? -1 : -1
  // (all of them face the pitch, so to look to +u is a turn to the plus)
  const after = (u: number) => (b ? clamp((b.u - u) * 0.36, -0.8, 0.8) : 0)
  return [
    ...men.map((m, i) => { const x = s.men[i]!, u = m.at.u, glance = smooth(1 - Math.abs(x.asked - 0.45) / 0.55), look1 = s.look?.i === i ? Math.sin(s.look.t * 7.5) * 0.45 * (1 - s.look.t / 0.9) : i === next ? Math.sin(s.rest * 4) * 0.35 : 0, hat = m.who === HAT[0]
      // asked, he looks down at whoever asks and goes; the one in the hat lifts it
      const lift = hat && !close ? (giving ? 1 : glance > 0.12 ? glance : 0) : 0, off = giving ? smooth((s.pt - 0.35) / 0.5) : 0
      return {who: m.who, at: m.at, face: Math.PI, pose: {speed: x.t < x.for && Math.abs(x.from - (COLS[i]! + x.lean * STEP)) > 0.05 ? 0.7 : 0, mood: close || giving ? 'smile' : s.phase === 'see' ? 'warm' : glance > 0.2 ? 'warm' : 'neutral', lookDown: clamp(0.34 * glance + (i === s.pick ? -0.16 : 0) + (giving && hat ? 0.3 : 0) + (close && s.end === 'hat' && hat ? 0.42 : 0), -0.2, 0.45), lookY: clamp(look1 + after(u) + glance * (s.hu - u) * 0.35, -0.8, 0.8),
        ...(lift > 0.1 ? {grip: 0.2 + 0.4 * off, reachR: p3(u - lerp(0.24, 0.27, off), F + m.h * lerp(0.95, 0.76, off), lerp(-0.1, -0.34, off))} : {})}} as ArenaActor & {who: string} }),
    ...small.map((k, i) => { const it = close && k.who === star(s), u = k.at.u
      return {who: k.who, at: k.at, face: Math.PI, pose: {speed: s.phase === 'mix' && Math.abs(s.small[i]!.from - behind(s.small[i]!.x)) > 0.08 && s.pt < LINES.mix * 0.85 ? 0.8 : 0, mood: it ? (s.end === 'hat' ? 'laugh' : 'smile') : k.sees ? 'smile' : 'worried', joy: s.phase === 'see' && s.pt > LINES.calm ? 0.6 : 0, lookDown: k.sees ? 0.04 : -0.14, lookY: b ? after(u) : k.sees || s.still ? 0 : 0.3 * Math.sin(s.t * 1.7 + i * 2.1), gesture: i === wave ? 'wave' : null}} as ArenaActor & {who: string} }),
  ]
}
function scene(s: LinesS): LinesScene {
  const {men, small} = places(s), b = ballAt(s), close = isNear(s), hat = s.men.find(m => m.who === HAT[0])!, giving = s.phase === 'end' && s.end === 'hat' && !close, up = giving ? 0 : smooth(1 - Math.abs(hat.asked - 0.45) / 0.45)
  return {k: 'lines', v: s.v, floor: floorOf(s), phase: s.phase, pt: s.pt, men: men.map(m => ({who: m.who, u: m.at.u, v: m.at.v, h: m.h})), small: small.map(k => ({who: k.who, u: k.at.u, y: k.at.y, v: k.at.v, h: k.h, sees: k.sees})), ball: b, roll: b ? b.u / 0.11 : 0,
    hat: {on: close && s.end === 'hat' ? star(s) : HAT[0], hand: giving && s.pt > 0.45, up}, pick: s.phase === 'ask' ? s.pick : -1, near: close, star: star(s), still: s.still, done: s.done, seed: s.seed}
}

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: LinesS): FilmShot[] {
  const c = linesCam(s, s.aspect), tall = s.aspect < 1, F = floorOf(s), it = s.small.find(k => k.who === star(s))!, u = behind(it.x), h = hero(s, true).at
  return [
    // from behind the smallest: his head, and a wall of coats
    shot(1.9, [p3(u * 0.7 + 0.25, F + 1.62, 3.1), p3(u, F + 1.2, 0), tall ? 44 : 27], [p3(u * 0.8 + 0.12, F + 1.56, 2.85), p3(u, F + 1.22, 0), tall ? 42 : 26], 'step'),
    // from along the path: him, looking up at all those backs that are fronts from here
    shot(1.8, [p3(h.u + 1.75, 1.45, h.v + 0.34), p3(h.u, 1.4, h.v), tall ? 47 : 30], [p3(h.u + 1.62, 1.45, h.v + 0.36), p3(h.u, 1.42, h.v), tall ? 46 : 29]),
    shot(1.8, [p3(-1.1, 1.9, -7.4), p3(0, F + 1.0, 0.3), tall ? 40 : 21], [c.at, c.look, c.fov], 'step'),
  ]
}
function exit(s: LinesS, _h: L3, good: boolean): FilmShot[] {
  // clean: in through the opening to that one face, with his beside it. Asked too often on the way: from further off, more of the row in it. The hat: the hat
  const w = s.end === 'hat' ? 'hat' : good ? 'clean' : 'row', a = endCam(s, s.aspect, w === 'row' ? 0.2 : 0.6, w), b = endCam(s, s.aspect, w === 'hat' && !good ? 1.2 : 1.6, w); return [shot(6, [a.at, a.look, a.fov], [b.at, b.look, b.fov])]
}

const K = 'story.act3d.lines', A = `story.act.${LINES_ID}`
const WORDS: PlugWords = {
  [`${A}.title`]: 'Can you see?',
  [`${A}.cut.1`]: 'Nothing but coats up there', [`${A}.cut.2`]: 'Somebody has to ask', [`${A}.cut.3`]: 'Half a step is enough',
  [`${A}.story.clean`]: 'You moved the big ones half a step. The small ones saw all of it.',
  [`${A}.story.clean.little`]: 'You moved the big ones half a step. She saw all of it.',
  [`${A}.story.hat`]: 'You asked once too often. The man gave up his place, and the hat.',
  [`story.act3d.do.${LINES_ID}`]: 'Make room for the small ones',
  'story.act3d.how.lines': 'Flick a big one half a step to the side.',
  'story.act3d.tap.lines': 'Ask one for me',
  'story.act3d.score.lines': 'rounds',
  'story.act3d.stat.lines': 'You asked {n} times. {least} was enough.',
  [`${K}.goal.ask`]: 'Every small one has to see', [`${K}.goal.see`]: 'Here it comes', [`${K}.goal.mix`]: 'Everybody shuffles', [`${K}.goal.end`]: 'Look at that face',
  [`${K}.hint`]: 'If you can see a small face, that small one sees the pitch.',
  [`${K}.ctl.who`]: 'Next person', [`${K}.ctl.left`]: 'Half a step left', [`${K}.ctl.right`]: 'Half a step right',
  [`${K}.say.hi`]: '“Can you see? I only see coats.”',
  [`${K}.say.hi.little`]: '“Is it there? I only see coats.”',
  [`${K}.say.please.1`]: '“Excuse me. Half a step?”',
  [`${K}.say.please.2`]: '“Sorry. A bit that way?”',
  [`${K}.say.please.3`]: '“There’s a small one behind you.”',
  [`${K}.say.seen`]: '“I can see you! And the goal!”',
  [`${K}.say.back`]: '“Hey! I had the goal there!”',
  [`${K}.say.me`]: '“Who, me?”',
  [`${K}.say.hat`]: '“Again? I paid too, you know.”',
  [`${K}.say.pushed`]: '“All right, I’m straight, I’m straight.”',
  [`${K}.say.ball`]: '“There! There it goes!”',
  [`${K}.say.more.1`]: '“Thanks! Oh no. Once more.”',
  [`${K}.say.more.2`]: '“And now they’ve all moved again.”',
  [`${K}.say.give`]: '“Here. Stand where I stand.”',
  [`${K}.say.give.little`]: '“Here. Stand where I stand.”',
  [`${K}.say.end.clean`]: '“I saw it! I saw all of it!”',
  [`${K}.say.end.little`]: '“It’s bigger than you said.”',
  [`${K}.say.end.hat`]: '“I see it all! It smells of coffee.”',
  'story.act.cue.lines-flick': 'Flick a big one half a step', 'story.act.cue.lines-face': 'See a small face? It sees too', 'story.act.cue.lines-last': 'One more ask, then the hat',
}
function say(s: LinesS): {key: string; who: string} | null {
  const it = star(s)
  if (s.phase === 'end') return s.end === 'hat' ? (s.pt < LINES.give ? {key: `${K}.say.give${s.v ? '.little' : ''}`, who: HAT[0]} : s.pt < LINES.give + 0.5 ? null : {key: `${K}.say.end.hat`, who: it}) : s.pt < 0.45 ? null : {key: `${K}.say.end.${s.v ?? 'clean'}`, who: it}
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: s.said.who} : null
}

export const LINES_PLUG = plug<LinesS>({
  id: LINES_ID, kind: 'lines', home: 'ground', family: 'find', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel: s => { s.stroke = null },
  guide: ['Make some room', 'Flick a big one half a step to the side.', 'A gap holds one of them: step into it, and whoever was leaning there straightens up. See a small face, and it sees the pitch. Fewer asks, more stars.'],
  controls: [{id: 'who', label: `${K}.ctl.who`, keys: ['ArrowUp', 'ArrowDown', 'w', 's']}, {id: 'left', label: `${K}.ctl.left`, keys: ['ArrowLeft', 'a']}, {id: 'right', label: `${K}.ctl.right`, keys: ['ArrowRight', 'd']}],
  shows: s => s.phase === 'ask', press,
  cue: (s, L) => s.phase !== 'ask' ? {line: ''} : s.asks >= lv(LINES.most, s.lv) ? {line: L('lines-last'), hot: true} : s.rest >= LINES.rest && s.rest < LINES.rest * 1.6 ? {line: L('lines-face')} : !s.all || s.rest >= LINES.rest ? {line: L('lines-flick')} : {line: ''},
  count: s => ({n: seeing(s), of: s.small.length}),
  stat: s => ({key: 'story.act3d.stat.lines', vars: {n: String(s.all), least: String(s.need)}}),
  // his own line, and everything when the phone lies down, stands under the picture: over his head are the faces
  mouth: who => (who.startsWith('man') || who.startsWith('guard') ? 2.02 : (TALL[who] ?? 1.8) + 0.2), entry, exit, under: s => s.aspect > 1 || say(s)?.who === 'hero', air: () => null,
  def: {
    kind: 'lines', start, step, input, tap, stars: linesStars,
    // (the number is what this act has always told: how many of them still see nothing)
    result: s => resultOf(linesStars(s), s.phase !== 'end' || !s.end ? {} : {'act:lines:end': s.end, 'act:four-sightlines:blocked': s.left}),
    words: s => ({goal: `${K}.goal.${s.phase}`, hint: `${K}.hint`}),
    say, meter: s => clamp((s.round + (s.phase === 'end' ? 1 : seeing(s) / Math.max(1, s.small.length) * 0.9)) / s.rounds), plane: () => ({n: p3(0, 0, 1), d: 0}), scene, hero: (s, film) => hero(s, film), cast: s => cast(s), cam: linesCam, score: s => s.round + (s.phase === 'end' && s.end === 'clean' ? 1 : 0),
  },
})
/** where a small face is on the glass: its middle, and half its width (parts of the glass) */
export const faceOn = (s: LinesS, who: string, aspect: number): {x: number; y: number; half: number} => { const k = places(s).small.find(x => x.who === who)!, c = linesCam(s, aspect), a = glassOf(c, aspect, {...k.at, y: k.at.y + k.h * 0.93}), b = glassOf(c, aspect, {...k.at, u: k.at.u + k.h * 0.0705, y: k.at.y + k.h * 0.93}); return {x: a.x, y: a.y, half: Math.abs(b.x - a.x)} }
