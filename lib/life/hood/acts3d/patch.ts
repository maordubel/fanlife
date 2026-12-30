/**
 * LIFE · the acts in the street — TILL THE GLASS COMES (`till-the-glass`, the neighbour's window at nine; court of 28.12.2026).
 * The glass is out and swept, the lamp is on inside, and the whole kitchen shines out into the street. There is a Leah box,
 * cut up, and one roll of tape. He carries a piece up into the hole and lets go where it fits: its edge and what is printed on
 * it say where. Every piece that sits puts a blade of light out. The last move is one pull of tape across.
 *
 *   work   a piece in his hands, the rest standing in the crate beside him (a tap there changes it). To let go is to stick it,
 *          and every piece that is stuck costs a bit of tape. One that sits wrong lets the light by; a tap takes it off again
 *   pull   everything is up: the rest of the roll, from one side of the frame to the other
 *   end    what the light says: nothing gets out, a draught, or half a window and tea first
 *
 * No clock, and nothing is lost: a neighbour with half a window says leave it. Whoever broke it is not talked about here (the
 * mission has still to ask him that). Nobody touches glass. Pure and deterministic; `rush-render/acts/patch.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const PATCH_ID = 'till-the-glass'
export type P2 = {u: number; y: number}
type Phase = 'work' | 'pull' | 'end'
/** the hole in the wall, metres; the sill is as high as his eyes */
export const HOLE = {u0: -0.42, u1: 0.42, y0: 1.25, y1: 1.79} as const
/** the face of the wall, where the cardboard lies on it, and how far a piece goes over the frame */
export const WALL = 0.5, FLAT = WALL - 0.03, LIP = 0.02
export const PATCH = {pieces: [5, 5, 6, 7], /** bits of tape over the number of pieces */ spare: [2, 2, 2, 1], /** let go this near to its place, it sits (metres) */ snap: [0.062, 0.054, 0.048, 0.044],
  /** seconds: his palms on a piece that has just gone up; the last picture */ fix: 0.42, end: 2.7, /** a finger's whole way over the window with the tape */ across: 0.6,
  /** how much of the hole is still open: sealed under this, a draught under that */ sealed: 0.012, draught: 0.14} as const
/** where the pieces stand, and where he holds one he has just taken: at his other side, clear of his head */
export const CRATE: L3 = {u: 0.42, y: 0.62, v: 0.2}, REST: P2 = {u: -0.36, y: 1.16}
/** how far out from the wall he holds a piece: over the sill while it is low, near the frame when it is up */
export const heldV = (y: number): number => lerp(WALL - 0.2, FLAT - 0.055, smooth((y - 1.18) / 0.2))
const SIDE = {hand: 0.12, u0: -0.24, u1: 0.12, v: 0.1}

/* ─── the box, cut up ─── */
/** one piece: where its middle belongs, and its outline round that */
export type Cut = {home: P2; poly: readonly P2[]; hw: number; hh: number}
type Way = readonly P2[]
/** the height of a jagged way at `u` */
const on = (w: Way, u: number): number => { for (let i = 1; i < w.length; i++) if (u <= w[i]!.u) { const a = w[i - 1]!, b = w[i]!; return lerp(a.y, b.y, (u - a.u) / (b.u - a.u || 1)) } return w[w.length - 1]!.y }
/** a box side cut the way a kitchen knife does it: two rows (or two columns), each cut again, and no two edges alike */
export function cutsOf(seed: number, n: number): Cut[] {
  const r = seeded(seed * 97 + 13), tall = n < 6 && r() < 0.4, W = HOLE.u1 - HOLE.u0 + LIP * 2, H = HOLE.y1 - HOLE.y0 + LIP * 2, A = tall ? H : W, B = tall ? W : H
  // (worked in the box's own numbers: `u` along the long cut, `y` across it)
  const first = Math.floor(n / 2) + (n % 2 && r() < 0.5 ? 1 : 0), rows = [first, n - first], b0 = B * (0.44 + 0.12 * r()), lean = (r() - 0.5) * 0.09
  const teeth = 7, mid: P2[] = Array.from({length: teeth + 1}, (_, i) => ({u: (A * (i + (i && i < teeth ? (r() - 0.5) * 0.5 : 0))) / teeth, y: b0 + lean * (i / teeth - 0.5) + (i % 2 ? 1 : -1) * (0.008 + 0.022 * r())}))
  const out: P2[][] = []
  rows.forEach((m, row) => {
    // the short cuts of this row, from the edge of the box to the long one
    const far = row ? B : 0, cuts = Array.from({length: m - 1}, (_, i) => { const c = A * ((i + 1) / m + (r() - 0.5) * (0.16 / m)), s = (r() - 0.5) * 0.09, end = c + s, to = on(mid, end), side = r() < 0.5 ? 1 : -1
      return [{u: c, y: far}, ...[0.3, 0.52, 0.76].map((k, j) => ({u: lerp(c, end, k) + side * (j % 2 ? -1 : 1) * (0.008 + 0.02 * r()), y: lerp(far, to, k)})), {u: end, y: to}] })
    const L: Way[] = [[{u: 0, y: far}, {u: 0, y: on(mid, 0)}], ...cuts, [{u: A, y: far}, {u: A, y: on(mid, A)}]]
    for (let i = 0; i < m; i++) { const l = L[i]!, g = L[i + 1]!, a = l[l.length - 1]!, b = g[g.length - 1]!; out.push([...l, ...mid.filter(q => q.u > a.u + 0.004 && q.u < b.u - 0.004), ...[...g].reverse()]) }
  })
  return out.map(p => { const q = p.map(x => (tall ? {u: HOLE.u0 - LIP + x.y, y: HOLE.y0 - LIP + x.u} : {u: HOLE.u0 - LIP + x.u, y: HOLE.y0 - LIP + x.y})), us = q.map(x => x.u), ys = q.map(x => x.y), u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys), home = {u: (u0 + u1) / 2, y: (y0 + y1) / 2}
    return {home, poly: q.map(x => ({u: x.u - home.u, y: x.y - home.y})), hw: (u1 - u0) / 2, hh: (y1 - y0) / 2} })
}
/** is this point under the piece that hangs there */
export function under(c: Cut, at: P2, r: number, u: number, y: number): boolean {
  const cs = Math.cos(r), sn = Math.sin(r), du = u - at.u, dy = y - at.y, x = du * cs + dy * sn, z = -du * sn + dy * cs; if (Math.abs(x) > c.hw + 0.001 || Math.abs(z) > c.hh + 0.001) return false
  let ins = false; for (let i = 0, j = c.poly.length - 1; i < c.poly.length; j = i++) { const a = c.poly[i]!, b = c.poly[j]!; if (a.y > z !== b.y > z && x < ((b.u - a.u) * (z - a.y)) / (b.y - a.y) + a.u) ins = !ins }
  return ins
}
const NU = 70, NY = 45
/** what is still open, of the whole (0 … 1), and the middle of it */
export function openOf(cuts: readonly Cut[], up: readonly Stuck[]): {k: number; at: P2} {
  let n = 0, su = 0, sy = 0
  for (let i = 0; i < NU; i++) for (let j = 0; j < NY; j++) { const u = lerp(HOLE.u0, HOLE.u1, (i + 0.5) / NU), y = lerp(HOLE.y0, HOLE.y1, (j + 0.5) / NY); if (up.some(p => under(cuts[p.id]!, p.at, p.r, u, y))) continue; n++; su += u; sy += y }
  return {k: n / (NU * NY), at: n ? {u: su / n, y: sy / n} : {u: 0, y: (HOLE.y0 + HOLE.y1) / 2}}
}

/** a piece on the window: where, how crooked, and whether it is where it belongs */
export type Stuck = {id: number; at: P2; r: number; ok: boolean}
export type PatchS = Act3dState & {kind: 'patch'; aspect: number; phase: Phase; pt: number; still: boolean; cuts: readonly Cut[]; tilt: readonly number[]
  /** what stands in the crate, what is in his hands (−1: nothing), and what is on the window, the oldest first */ bag: number[]; hand: number; up: Stuck[]; tape: number; all: number
  at: P2; to: P2; /** seconds since his palms went on the last one, and where it came from */ fix: number | null; from: P2; hung: number
  open: number; mid: P2; glow: number
  down: boolean; moved: boolean; off: P2; first: P2; on: 'crate' | number | null
  slot: number; btn: boolean; auto: boolean; touched: boolean
  /** the last strip: from which side, how far, and where the finger was when it had come so far */ side: -1 | 1; run: number; x0: number; k0: number; pulls: boolean
  hu: number; nu: number; said: {key: string; t: number; for: number} | null; wrong: number}
export type PatchScene = {k: 'patch'; phase: Phase; pt: number; cuts: readonly Cut[]; tilt: readonly number[]; bag: readonly number[]; hand: number; at: P2; up: readonly Stuck[]; fix: number | null; from: P2; hung: number; tape: number; all: number; side: -1 | 1; run: number; glow: number; mid: P2; way: Shut | null; still: boolean; done: boolean; seed: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
export const snapOf = (s: Pick<PatchS, 'lv'>): number => lv(PATCH.snap, s.lv)

function start(o: {act: PatchS['act']; seed: number; level: number; still?: boolean}): PatchS {
  const r = seeded(o.seed * 31 + 7), n = lv(PATCH.pieces, o.level), cuts = cutsOf(o.seed, n), order = cuts.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!] }
  // (the first one he is given has a corner of the box on it: whoever has never done this sees at once what the edge says)
  const corner = (c: Cut) => Math.abs(c.home.u) + c.hw > HOLE.u1 && (c.home.y + c.hh > HOLE.y1 || c.home.y - c.hh < HOLE.y0), f = order.findIndex(i => corner(cuts[i]!)); if (f > 0) order.unshift(...order.splice(f, 1))
  const [hand, ...bag] = order
  return {act: o.act, kind: 'patch', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, aspect: 0.46, phase: 'work', pt: 0, still: !!o.still, cuts, tilt: cuts.map(() => (r() < 0.5 ? -1 : 1) * (0.05 + 0.07 * r())), bag, hand: hand!, up: [], tape: n + lv(PATCH.spare, o.level), all: n + lv(PATCH.spare, o.level),
    at: {u: CRATE.u, y: CRATE.y + 0.2}, to: {...REST}, fix: null, from: {...REST}, hung: -1, open: 1, mid: {u: 0, y: 1.52}, glow: 1, down: false, moved: false, off: {u: 0, y: 0}, first: {u: 0, y: 0}, on: null, slot: -1, btn: false, auto: false, touched: false, side: -1, run: 0, x0: 0, k0: 0, pulls: false,
    hu: -0.1, nu: -0.06, said: {key: 'hi', t: 0.3, for: 2.9}, wrong: 0}
}

/* ─── what the hand does ─── */
const inHole = (p: P2) => p.u > HOLE.u0 - 0.03 && p.u < HOLE.u1 + 0.03 && p.y > HOLE.y0 - 0.03 && p.y < HOLE.y1 + 0.03
const say1 = (s: PatchS, key: string, sec = 2.4) => { s.said = {key, t: s.t, for: sec} }
/** the next one out of the crate; nothing left there: the last strip. No tape left: that was it */
function next(s: PatchS): ActCue[] {
  s.fix = null; s.hung = -1; s.down = s.moved = false; s.on = null
  if (!s.bag.length) { s.phase = 'pull'; s.pt = 0; s.run = 0; return [] }
  if (!s.tape) { end(s); return ['gauge-down'] }
  take(s, s.bag.shift()!); return ['flap']
}
const take = (s: PatchS, id: number, from: P2 = {u: CRATE.u, y: CRATE.y + 0.2}) => { s.hand = id; s.at = {...from}; s.to = {...REST}; s.slot = -1 }
const end = (s: PatchS) => { s.phase = 'end'; s.pt = 0; s.hand = -1; s.down = s.btn = s.auto = false; s.said = null }
/** he lets go: his palms go on it, and a bit of tape */
function stick(s: PatchS): ActCue[] {
  const id = s.hand; if (id < 0 || s.fix !== null || !s.tape) return []
  const c = s.cuts[id]!, ok = Math.hypot(s.to.u - c.home.u, s.to.y - c.home.y) <= snapOf(s), at = ok ? {...c.home} : {...s.to}
  s.from = {...s.at}; s.up.push({id, at, r: ok ? 0 : s.tilt[id]!, ok}); s.hung = id; s.hand = -1; s.tape--; s.fix = 0; s.auto = false
  const o = openOf(s.cuts, s.up); s.open = o.k; s.mid = o.at; const n = s.up.filter(p => p.ok).length
  if (!ok) { s.wrong++; say1(s, s.tape ? 'wrong' : 'out'); return ['mat', 'stamp-miss'] }
  if (n === 1) say1(s, 'right'); else if (n === Math.ceil(s.cuts.length / 2)) say1(s, 'half'); else if (s.tape === 1 && s.bag.length > 1) say1(s, 'low')
  return ['mat', `note-${Math.min(8, n + 1)}` as ActCue]
}
/** a crooked one comes off again; the bit of tape does not */
function lift(s: PatchS, id: number): ActCue[] {
  const i = s.up.findIndex(p => p.id === id); if (i < 0 || s.up[i]!.ok || !s.tape) return []
  const [p] = s.up.splice(i, 1); if (s.hand >= 0) s.bag.unshift(s.hand)
  s.phase = 'work'; s.fix = null; s.hung = -1; s.run = 0; s.btn = s.auto = false; take(s, id, p!.at); s.to = {...p!.at}; const o = openOf(s.cuts, s.up); s.open = o.k; s.mid = o.at; return ['flap']
}
const swap = (s: PatchS): ActCue[] => { if (s.hand < 0 || !s.bag.length) return []; s.bag.push(s.hand); take(s, s.bag.shift()!); return ['flap'] }
const crooked = (s: PatchS): Stuck | undefined => [...s.up].reverse().find(p => !p.ok)

function input(s: PatchS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.down = false; return [] }
  const a = i.aim ? {u: i.aim.u, y: i.aim.y} : null
  if (i.k === 'down') {
    s.touched = true; s.auto = s.btn = false; const ev = s.fix !== null ? next(s) : []; if ((s.phase as Phase) === 'end' || !a) return ev
    s.down = true; s.moved = false; s.first = a; s.on = null
    const g = glassOf(patchCam(s, s.aspect), s.aspect, {...CRATE, y: CRATE.y + 0.14}); if (s.phase === 'work' && s.bag.length && Math.abs(i.p.x - g.x) < 0.19 && Math.abs(i.p.y - g.y) < 0.085) s.on = 'crate'
    else { const p = [...s.up].reverse().find(q => under(s.cuts[q.id]!, q.at, q.r, a.u, a.y)); if (p && !p.ok) s.on = p.id }
    if (s.phase === 'pull') { if (!s.run) s.side = a.u > 0.05 ? 1 : -1; s.x0 = a.u; s.k0 = s.run }
    // the piece stays as far from the finger as it was, and never under it
    s.off = {u: s.at.u - a.u, y: s.at.y - a.y}; if (Math.hypot(s.off.u, s.off.y) < 0.24) s.off = {u: s.off.u * 0.5, y: Math.max(0.13, s.off.y)}
    // far off to the side, it comes along nearer the finger: or the glass would end before the window does
    s.off.u = clamp(s.off.u, -0.16, 0.16)
    return ev
  }
  if (!s.down) return []
  if (i.k === 'up') {
    s.down = false; s.pulls = false; const was = s.on; s.on = null
    if (!s.moved) return was === 'crate' ? swap(s) : typeof was === 'number' ? lift(s, was) : []
    return s.phase === 'work' && inHole(s.to) ? stick(s) : []
  }
  if (!a) return []
  if (!s.moved && Math.hypot(a.u - s.first.u, a.y - s.first.y) < 0.03) return []; s.moved = true
  if (s.phase === 'pull') { s.pulls = true; return pull(s, s.k0 + ((a.u - s.x0) * -s.side) / PATCH.across) }
  s.to = {u: clamp(a.u + s.off.u, -0.6, 0.6), y: clamp(a.y + s.off.y, 1.02, HOLE.y1 + 0.02)}; return []
}
/** the last of the roll goes over; it does not come back */
function pull(s: PatchS, to: number): ActCue[] { const was = s.run; s.run = Math.max(s.run, clamp(to)); if (s.run >= 0.97) { s.run = 1; end(s); return ['page', 'objective'] } return Math.floor(s.run * 6) > Math.floor(was * 6) ? ['tick'] : [] }

/** the way without drawing: this one is put where it belongs for him, and the next is his again */
function tap(s: PatchS): ActCue[] {
  if (s.done || s.phase === 'end') return []; s.assist = s.touched = true; s.down = s.btn = false; const ev = s.fix !== null ? next(s) : []; if ((s.phase as Phase) === 'end') return ev
  if (s.phase === 'pull') { const p = crooked(s); if (p && s.tape) ev.push(...lift(s, p.id)); s.auto = true } else s.auto = true
  if (s.hand >= 0) s.to = {...s.cuts[s.hand]!.home}; return ev
}
/** the places nobody has filled, from the top left */
const places = (s: PatchS): P2[] => s.cuts.filter((_, i) => !s.up.some(p => p.id === i && p.ok)).map(c => c.home).sort((a, b) => Math.round((b.y - a.y) * 8) || a.u - b.u)
function press(s: PatchS, id: string, down: boolean): ActCue[] {
  if (s.done || s.phase === 'end') return []; if (!down) { if (id === 'press') s.btn = false; return [] }
  s.touched = true; s.auto = false; s.down = false; const ev = s.fix !== null ? next(s) : []; if ((s.phase as Phase) === 'end') return ev
  if (id === 'other') { const p = s.phase === 'pull' ? crooked(s) : undefined; return [...ev, ...(p ? lift(s, p.id) : swap(s))] }
  if (s.phase === 'pull') { if (id === 'press') s.btn = true; return ev }
  const go = () => { const l = places(s); s.slot = (s.slot < 0 ? (s.hand * 7 + s.seed + s.tape * 3) % l.length : s.slot + 1) % l.length; s.to = {...l[s.slot]!} }
  if (id === 'move') { go(); return [...ev, 'tick'] }
  if (inHole(s.to)) return [...ev, ...stick(s)]; go(); return [...ev, 'tick']
}

function step(s: PatchS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.glow = near(s.glow, s.open, dt * 0.9)
  const want = s.hand >= 0 ? s.at.u * 0.6 + 0.19 * smooth((1.42 - s.at.y) / 0.22) * (s.at.u < 0.05 ? 1 : -1) : s.hung >= 0 ? s.up.find(p => p.id === s.hung)!.at.u * 0.6 : s.phase === 'pull' ? tapeU(s) * 0.55 : -0.05
  s.hu = near(s.hu, clamp(want, SIDE.u0, SIDE.u1), dt * 0.75); s.nu = near(s.nu, clamp(s.open > 0.02 ? s.mid.u : 0, -0.22, 0.22), dt * 0.35)
  if (s.said && s.t - s.said.t > s.said.for) s.said = null
  if (s.phase === 'end') { if (s.pt - dt < 0.75 && s.pt >= 0.75 && shut(s) === 'sealed') ev.push('step'); if (s.pt - dt < 1.0 && s.pt >= 1.0 && shut(s) === 'sealed') ev.push('step'); if (s.pt >= PATCH.end) { s.done = true; ev.push('objective') } return ev }
  if (s.hand >= 0) { const k = 1 - Math.exp(-dt * 13); s.at = {u: lerp(s.at.u, s.to.u, k), y: lerp(s.at.y, s.to.y, k)}; if (s.auto && Math.hypot(s.at.u - s.to.u, s.at.y - s.to.y) < 0.012) ev.push(...stick(s)) }
  if (s.fix !== null) { s.fix += dt; if (s.fix >= PATCH.fix) ev.push(...next(s)) }
  else if (s.phase === 'pull' && (s.btn || s.auto)) ev.push(...pull(s, s.run + dt / 1.2))
  return ev
}

/* ─── what became of it ─── */
export type Shut = 'sealed' | 'draught' | 'half'
export const shut = (s: Pick<PatchS, 'open'>): Shut => (s.open <= PATCH.sealed ? 'sealed' : s.open <= PATCH.draught ? 'draught' : 'half')
export const placed = (s: Pick<PatchS, 'up'>): number => s.up.filter(p => p.ok).length
export const patchStars = (s: PatchS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : {sealed: 3, draught: 2, half: 1}[shut(s)]) as Stars)

/* ─── the picture ─── */
/** from over his head, near enough for the whole window and the crate, and a little nearer as it closes; lying down, it sinks at the end, so that what is said inside is read under his face and not on it */
export function patchCam(s: Pick<PatchS, 'glow'> & {phase?: Phase}, aspect: number): ArenaCam {
  const tall = aspect < 1, k = 1 - s.glow; return {at: p3(0.02, 1.85, -2.05 + 0.1 * k), look: p3(0.02, tall ? 1.17 : s.phase === 'end' ? 1.07 : 1.35, WALL), fov: tall ? 61 : 42, rate: 6}
}
/** where the end of the last strip is */
const tapeU = (s: PatchS) => s.side * lerp(0.47, -0.47, s.run), TAPE_Y = 1.5
function hero(s: PatchS, film?: boolean): ArenaActor {
  // before the first piece he only stands there and looks up
  if (film && s.phase === 'work' && !s.touched) return {at: p3(-0.05, 0, SIDE.v), face: 0, pose: {speed: 0, mood: 'worried', lookDown: -0.3}}
  const c = s.hand >= 0 ? s.cuts[s.hand]! : s.hung >= 0 ? s.cuts[s.hung]! : null, k = s.fix === null ? 1 : smooth(s.fix / 0.16), on1 = s.hung >= 0 ? s.up.find(p => p.id === s.hung)!.at : s.at, at = s.hung >= 0 ? {u: lerp(s.from.u, on1.u, k), y: lerp(s.from.y, on1.y, k)} : s.at
  if (s.phase === 'end') {
    // he turns round to the street and then to whoever talks to him; with half a window he turns the other way, along the wall, and both of them are laughing
    const w = shut(s), q = smooth((s.pt - 0.7) / 0.8), back = w === 'half' ? -1.75 : Math.PI - 0.3
    return {at: p3(lerp(s.hu, w === 'half' ? -0.2 : 0.02, q), 0, lerp(SIDE.v, w === 'half' ? 0.05 : -0.1, q)), face: -back * q, pose: {speed: 0, mood: w === 'sealed' ? 'proud' : 'laugh', lookDown: -0.05}}
  }
  const base = {at: p3(s.hu, 0, SIDE.v), face: 0}
  if (c) { const w = Math.min(SIDE.hand, c.hw * 0.82), y = at.y - c.hh * (s.fix === null ? 0.8 : 0.45), v = s.fix === null ? heldV(at.y) : FLAT - 0.02
    // while it is low and beside him he is turned to it, so that his far arm has not to cross his chest
    const yaw = clamp((s.hu - at.u) * 1.7, -0.6, 0.6) * (1 - smooth((at.y - 1.18) / 0.26))
    return {...base, face: yaw, pose: {speed: 0, mood: s.fix !== null && !on2(s) ? 'worried' : 'neutral', lean: 0.04, lookDown: clamp((1.35 - at.y) * 0.8, -0.3, 0.3), lookY: clamp((s.hu - at.u) * 0.9 - yaw * 0.6, -0.5, 0.5), ...(s.fix === null ? {grip: 0.5} : {flat: true}), reachR: p3(at.u + w, y, v), reachL: p3(at.u - w, y, v)}} }
  const u = tapeU(s), h = p3(u, TAPE_Y, FLAT - 0.03), d = u - s.hu
  return {...base, pose: {speed: 0, mood: 'neutral', lean: 0.03, lookDown: -0.2, lookY: clamp(-d, -0.5, 0.5), grip: 0.6, ...(d > 0 ? {reachR: h} : {reachL: h})}}
}
const on2 = (s: PatchS) => !!s.up.find(p => p.id === s.hung)?.ok
function cast(s: PatchS, film?: boolean): (ArenaActor & {who: string})[] {
  // in the film the talk is through the hole: leaning out of it, over him
  if (film && s.phase === 'work' && !s.touched) return [{who: 'neighbour', at: p3(-0.13, 0, WALL + 0.36), face: Math.PI, pose: {speed: 0, mood: 'smile', lean: 0.12, lookDown: 0.34, flat: true, reachR: p3(-0.33, HOLE.y0 + 0.015, WALL + 0.14), reachL: p3(0.07, HOLE.y0 + 0.015, WALL + 0.14)}}]
  const w = s.phase === 'end' ? shut(s) : null, talk = !!s.said || w === 'half'
  // on the other side of the hole, both hands on the inner sill: a face in the light until the last piece
  return [{who: 'neighbour', at: p3(s.nu, 0, WALL + 0.52), face: Math.PI, pose: {speed: 0, mood: w === 'half' ? 'laugh' : talk ? 'smile' : 'warm', lean: 0.05, lookDown: s.phase === 'end' ? 0.12 : 0.1, lookY: clamp((s.nu - (s.hand >= 0 ? s.at.u : s.hu)) * -0.5, -0.3, 0.3), flat: true, reachR: p3(s.nu - 0.2, HOLE.y0 + 0.015, WALL + 0.2), reachL: p3(s.nu + 0.2, HOLE.y0 + 0.015, WALL + 0.2)}}]
}
const scene = (s: PatchS): PatchScene => ({k: 'patch', phase: s.phase, pt: s.pt, cuts: s.cuts, tilt: s.tilt, bag: s.bag, hand: s.hand, at: s.at, up: s.up, fix: s.fix, from: s.from, hung: s.hung, tape: s.tape, all: s.all, side: s.side, run: s.run, glow: s.glow, mid: s.mid, way: s.phase === 'end' ? shut(s) : null, still: s.still, done: s.done, seed: s.seed})

/** what waits on the counter in there: his ball, and beside it all that was the window */
export const BALL_AT = p3(-0.5, 1.03, 2.18)
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: PatchS): FilmShot[] {
  const c = patchCam(s, s.aspect), tall = s.aspect < 1
  return [
    // through the empty frame: the ball on the counter, and the dustpan
    shot(1.9, [p3(0.16, 1.62, -0.1), p3(-0.5, 1.1, 2.1), tall ? 46 : 30], [p3(0.12, 1.6, 0.12), p3(-0.52, 1.08, 2.1), tall ? 44 : 29], 'bounce'),
    // the two of them, from along the wall: one outside with his face in the light, one leaning out of it
    shot(1.9, [p3(-1.42, 1.36, -0.8), p3(-0.1, 1.33, 0.38), tall ? 55 : 36], [p3(-1.34, 1.36, -0.74), p3(-0.1, 1.35, 0.38), tall ? 54 : 35], 'step'),
    shot(1.7, [p3(-0.75, 1.75, -3.1), p3(0.05, 1.15, WALL), tall ? 54 : 36], [c.at, c.look, c.fov], 'flap'),
  ]
}
function exit(s: PatchS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, k = shut(s), w = good && k === 'half' ? 'sealed' : k
  // sealed: him in front of it, the whole word behind him. A draught: nearer, from the other side, laughing at the sock. Half: from the wall, his face in what still gets out
  return w === 'sealed' ? [shot(6, [p3(h.u - 0.55, 1.42, -2.35), p3(h.u + 0.02, 1.22, 0.1), tall ? 50 : 34], [p3(h.u - 0.42, 1.4, -2.1), p3(h.u + 0.02, 1.24, 0.1), tall ? 49 : 33])]
    : w === 'draught' ? [shot(6, [p3(h.u + 0.85, 1.36, -1.7), p3(h.u - 0.02, 1.2, 0), tall ? 48 : 32], [p3(h.u + 0.72, 1.36, -1.5), p3(h.u - 0.02, 1.22, 0), tall ? 47 : 31])]
      : [shot(6, [p3(h.u - 1.5, 1.32, -0.62), p3(h.u + 0.1, 1.24, 0.22), tall ? 46 : 31], [p3(h.u - 1.36, 1.32, -0.5), p3(h.u + 0.1, 1.26, 0.22), tall ? 45 : 30])]
}

const K = 'story.act3d.patch'
const WORDS: PlugWords = {
  'story.act.till-the-glass.title': 'Till the glass comes',
  'story.act.till-the-glass.cut.1': 'Your ball is in there',
  'story.act.till-the-glass.cut.2': 'You rang the bell',
  'story.act.till-the-glass.cut.3': 'A box, and a roll of tape',
  'story.act.till-the-glass.story.sealed': 'Not a crack of light. From inside, somebody knocks on the cardboard twice.',
  'story.act.till-the-glass.story.draught': 'One thin draught left, and one old sock to stop it. It holds.',
  'story.act.till-the-glass.story.half': 'Half a window, and tea first. The rest you close together.',
  'story.act3d.do.till-the-glass': 'Close the window with the box',
  'story.act3d.how.patch': 'Drag a piece up to where it fits, and let go.',
  'story.act3d.tap.patch': 'Put this one up for me',
  'story.act3d.score.patch': 'pieces in place',
  'story.act3d.stat.patch': 'Light still getting out: {n}%',
  [`${K}.goal.work`]: 'Close it, piece by piece', [`${K}.goal.pull`]: 'One strip across', [`${K}.goal.end`]: 'Listen',
  [`${K}.hint`]: 'The letters and the edges say where each one goes.',
  [`${K}.ctl.other`]: 'Another piece', [`${K}.ctl.move`]: 'Next place', [`${K}.ctl.press`]: 'Stick it',
  [`${K}.say.hi`]: '“I’ve swept up. Let’s start.”',
  [`${K}.say.right`]: '“There. That one’s home.”',
  [`${K}.say.half`]: '“The street’s going dark. Keep going.”',
  [`${K}.say.wrong`]: '“Look at the letters.”',
  [`${K}.say.low`]: '“Easy. There isn’t much tape.”',
  [`${K}.say.out`]: '“And that was the tape.”',
  [`${K}.say.end.sealed`]: '“Now I can’t see you. Good.”',
  [`${K}.say.end.draught`]: '“I’ve got just the sock for that.”',
  [`${K}.say.end.half`]: '“Leave it. Tea first.”',
  'story.act.cue.patch-drag': 'Drag it up to where it fits', 'story.act.cue.patch-off': 'Tap it to take it off', 'story.act.cue.patch-tape': 'Last bit of tape', 'story.act.cue.patch-pull': 'Pull the tape across',
}
/** a face in the hole; with the hole shut it is a voice from the other side of the cardboard */
function say(s: PatchS): {key: string; who: string} | null {
  if (s.phase === 'end') { const w = shut(s); return s.pt < 1.2 ? null : {key: `${K}.say.end.${w}`, who: 'neighbour'} }
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: 'neighbour'} : null
}

export const PATCH_PLUG = plug<PatchS>({
  id: PATCH_ID, kind: 'patch', home: 'street', family: 'hands', calm: true, track: 'cobblestones-and-saltwater', demo: 1e9, words: WORDS, cancel: s => { s.down = s.moved = s.btn = s.pulls = false; s.on = null },
  guide: ['Close it up', 'Drag a piece up to where it fits, and let go.', 'Letters and edges say where a piece goes. Let go and it’s stuck: that costs a bit of tape. Tap a crooked one to take it off, or the crate for another piece.'],
  controls: [{id: 'other', label: `${K}.ctl.other`, keys: ['ArrowDown', 's']}, {id: 'move', label: `${K}.ctl.move`, keys: ['ArrowRight', 'd']}, {id: 'press', label: `${K}.ctl.press`, hold: true, keys: ['ArrowUp', ' ', 'Enter']}],
  shows: (s, id) => s.phase !== 'end' && (id === 'press' || (id === 'move' ? s.phase === 'work' : s.phase === 'work' ? s.bag.length > 0 : !!crooked(s) && s.tape > 0)),
  press, value: (s, id) => (id === 'press' && s.phase === 'pull' ? s.run : null),
  cue: (s, L) => s.phase === 'end' || s.auto ? {line: ''} : s.phase === 'pull' ? {line: L(crooked(s) && s.tape && s.pt < 2.5 && !s.run ? 'patch-off' : 'patch-pull'), hot: !crooked(s)} : !s.up.length ? {line: s.moved ? '' : L('patch-drag')} : crooked(s) && s.tape && s.wrong < 3 && !s.down ? {line: L('patch-off')} : s.tape === 1 ? {line: L('patch-tape'), hot: true} : {line: ''},
  count: s => ({n: placed(s), of: s.cuts.length}),
  stat: s => ({key: 'story.act3d.stat.patch', vars: {n: String(s.open <= PATCH.sealed ? 0 : Math.max(1, Math.round(s.open * 100)))}}),
  entry, exit: (s, h, good) => exit(s, h, good), under: s => s.aspect > 1, air: () => null,
  def: {
    kind: 'patch', start, step, input, tap, stars: patchStars,
    result: s => resultOf(patchStars(s), s.phase !== 'end' ? {} : {'act:patch:shut': shut(s)}),
    words: s => ({goal: `${K}.goal.${s.phase}`, hint: `${K}.hint`}),
    say, meter: s => clamp(1 - s.glow), plane: () => ({n: p3(0, 0, 1), d: FLAT}), scene, hero: (s, film) => hero(s, film), cast: (s, film) => cast(s, film), cam: patchCam, score: s => placed(s), clock: () => 18 * 60 + 35,
  },
})
