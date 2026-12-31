/**
 * LIFE · the acts in the street — SINCE IT WAS NEW (`since-new`, the neighbour's car, 1987; six-short/car at seven, 31.12.2026).
 * The car has not been washed since it was new, and nobody remembers the colour. He soaps one stripe of its door upward; across
 * the roof the neighbour tips a bottle, the water comes over the roof to him, and he follows its edge down with the cloth. Close
 * behind it the paint shines. Ahead of it he only pushes foam; far behind, the drops have dried.
 *
 *   wash   five stripes and seven bottles. The water is alive: it stops and swells on the chrome strip and then drops faster, it
 *          parts round the door's handle, and on one stripe it comes in two pours. All of it is seen before it happens
 *   walk   a cut: the neighbour comes round the car with his stool
 *   look   two faces in the clean door, and a spot on one of them that no cloth takes off. It is on the man, not on the car
 *   end    MIRROR he is told, RUBS he is not, STRIPED there was only half a door to look in
 *
 * No clock at all. The stars are the washing's; what he says about the spot is his own business. Pure, seeded and
 * deterministic; `rush-render/acts/wash.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {lensBasis} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const WASH_ID = 'since-new'
/** the door that is washed, metres: five stripes side by side, from the sill to the lower glass; the chrome strip runs across it */
export const DOOR = {n: 5, w: 0.22, u0: -0.55, y0: 0.48, y1: 1.22, belt: 1.02, v: 0.55, lean: 0.3} as const
/** the roof over it: its near and its far edge, how high, and where the bottles stand on it */
export const ROOF = {near: 0.64, far: 1.92, y: 1.32, row: 1.74, land: 1.62} as const
export const LANES: readonly number[] = Array.from({length: DOOR.n}, (_, i) => DOOR.u0 + DOOR.w * (i + 0.5))
export const ROWS = 37, BOTTLES = 7, ROW_H = (DOOR.y1 - DOOR.y0) / ROWS
/** the door's own skin: upright paint, and the glass over it that leans in */
export const skinV = (y: number): number => DOOR.v + Math.max(0, y - DOOR.belt) * DOOR.lean
export const WASH = {/** seconds over the roof, and metres a second down the door */ cross: [0.8, 0.7, 0.62, 0.55], fall: [0.55, 0.62, 0.68, 0.76],
  /** how far ahead of the edge and how far behind it still shines, how much of a stripe has to, and how many stripes for all the stars */ early: [0.08, 0.06, 0.05, 0.04], late: [0.33, 0.27, 0.26, 0.22], need: [0.7, 0.75, 0.8, 0.85], three: [4, 4, 5, 5],
  /** the cloth over the finger, its pace, by the button, and how near the top the bottle begins to tip */ over: 0.3, pace: 2, climb: 0.9, tip: 0.15, /** ahead of the water it goes heavier (the first levels) */ heavy: 0.7,
  /** after the strip it drops faster; round the handle slower; how long the second pour is waited for */ after: 1.4, round: 0.42, again: 0.5, /** the drops have dried */ dry: 0.9, /** enough of them to be looked in */ enough: 3} as const
export const REST = 7, LOOK_S = 8
const HANDLE = {y0: 0.79, y1: 0.89} as const

type Kind = 'plain' | 'handle' | 'two'
type Res = 'shine' | 'soapy' | 'drops'
/** a stripe, row by row from the sill up: soap on it, and what became of it (0 nothing yet, 1 clean, 2 soap left, 3 drops) */
export type Stripe = {kind: Kind; soap: number[]; ok: number[]; res: Res | null; /** seconds the water stands on the strip, where the first of two pours runs out, and how fast this one comes (no two are alike) */ stand: number; stop: number; rate: number}
/** the water of one bottle: over the roof (0 … 1), then its edge on the door */
export type Pour = {t: number; wait: number; roof: number; y: number; /** what it stands on, and for how long yet */ on: 'belt' | 'two' | null; left: number; of: number; past: {belt: boolean; two: boolean}; foot: number; judged: boolean}
type Phase = 'wash' | 'walk' | 'look' | 'end'
export type WashEnd = 'mirror' | 'rubs' | 'striped'
export type WashS = Act3dState & {kind: 'wash'; aspect: number; phase: Phase; pt: number; still: boolean; /** which way the car stands: its handle is on that side */ nose: 1 | -1
  stripes: Stripe[]; cur: number; cloth: {u: number; y: number}; want: number; down: boolean; /** the button: 1 up, −1 down */ btn: -1 | 0 | 1; auto: boolean; touched: boolean; up: number; /** foam on its way down from where he began, rows */ drip: number; pour: Pour | null; pours: number
  /** the bottles on the roof (0 full, 1 empty on its side, 2 in his hand), the one his hand is on, his hand, how far it is tipped, and himself */ row: number[]; next: number; mh: L3; tip: number; nu: number
  bu: number; idle: number; over: number; flash: {i: number; at: number} | null; said: {key: string; t: number; for: number} | null; quiet: Record<string, number>
  /** the last joke: how far everything stands along the door, rubs, where his head is (−1 … 1), how near he leans, and the finger on a face */ du: number; rub: number; rubs: number; sway: number; near: number; pend: number | null; off: {u: number; y: number}; /** when he last rubbed: the cloth lies on the spot then, and under it otherwise, or nobody would see that it stayed */ rubT: number; last: {u: number; y: number} | null; pointed: number | null; how: WashEnd | null; /** a hole rubbed in a door that did not come clean anywhere: it counts for nothing */ hole: number | null; seed0: number}
export type WashScene = {k: 'wash'; phase: Phase; pt: number; nose: 1 | -1; stripes: readonly Stripe[]; cur: number; cloth: L3; /** whose hand it is in, or on the door under his */ clothIn: 'door' | 'hero' | 'neighbour'; water: Pour | null; heap: number; row: readonly number[]; next: number; hand: L3; tip: number; flash: {i: number; k: number} | null; hole: {i: number; k: number} | null
  stool: L3 | null; /** foam on his face: on it, on his finger, or gone */ fleck: 'face' | 'finger' | null; face: L3; faces: {boy: number; man: number}; hint: L3 | null; how: WashEnd | null; /** how far everything stands along the door in the last joke, and the bottles so far */ du: number; pours: number; still: boolean; done: boolean; seed: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d), mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
export const rowY = (i: number): number => DOOR.y0 + ROW_H * (i + 0.5)
export const shine = (s: Pick<WashS, 'stripes'>): number => s.stripes.filter(x => x.res === 'shine').length
export const left = (s: Pick<WashS, 'row'>): number => s.row.filter(b => b === 0).length
/** where a bottle stands on the roof */
export const bottleU = (i: number): number => (i - (BOTTLES - 1) / 2) * 0.145
const TOP = DOOR.y1, LOW = DOOR.y0 + 0.02

function start(o: {act: WashS['act']; seed: number; level: number; still?: boolean}): WashS {
  const r = seeded(o.seed * 53 + 11); r(); const nose = r() < 0.5 ? 1 : -1, handle = nose > 0 ? [0, 1] : [3, 4], other = nose > 0 ? [3, 4] : [0, 1], two = other[Math.floor(r() * 2)]!
  const stripes = LANES.map((_, i): Stripe => ({kind: handle.includes(i) ? 'handle' : i === two ? 'two' : 'plain', soap: Array<number>(ROWS).fill(0), ok: Array<number>(ROWS).fill(0), res: null, stand: 0.25 + 0.25 * r(), stop: 0.66 + 0.12 * r(), rate: 0.86 + 0.24 * r()}))
  return {act: o.act, kind: 'wash', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, seed0: Math.floor(r() * 1e6), aspect: 0.46, phase: 'wash', pt: 0, still: !!o.still, nose, stripes, cur: 2, cloth: {u: LANES[2]!, y: 0.72}, want: 0.72, down: false, btn: 0, auto: false, touched: false, up: 0, drip: 0, pour: null, pours: 0,
    row: Array<number>(BOTTLES).fill(0), next: 3, mh: p3(bottleU(3), ROOF.y + 0.14, ROOF.row), tip: 0, nu: bottleU(3) + 0.15, bu: standBy(2), idle: 0, over: 0, flash: null, said: {key: 'hi', t: 0.3, for: 3}, quiet: {}, du: 0, rub: 0, rubs: 0, sway: -1, near: 0, pend: null, off: {u: 0, y: 0}, rubT: -9, last: null, pointed: null, how: null, hole: null}
}
/** he stands beside the stripe and never before it: to its left on the right half of the door, to its right on the left one */
const standBy = (i: number): number => LANES[i]! + (i < 2 ? 0.3 : -0.3)
const say1 = (s: WashS, key: string, sec = 2.4, every = 0) => { if (every && s.t - (s.quiet[key] ?? -99) < every) return; s.quiet[key] = s.t; s.said = {key, t: s.t, for: sec} }

/* ─── the water ─── */
/** its own pace where it is now, were nothing in its way */
export function paceOf(s: WashS): number { const p = s.pour!; return lv(WASH.fall, s.lv) * s.stripes[s.cur]!.rate * (shine(s) >= 2 ? 1.05 : 1) * (p.past.belt ? WASH.after : 1) }
/** the bottle is tipped: it is spent, and the water is on its way */
function pour(s: WashS): ActCue[] {
  const i = s.next; if (s.row[i] !== 0) return []
  s.row[i] = 2; s.pours++; s.idle = 0; { const x = s.stripes[s.cur]!; x.soap = x.soap.map((q, j) => (rowY(j) > TOP - WASH.tip ? 1 : q)) }
  // (on the last stripe of a hard one he tips it, looks at the boy, and only then pours: it is seen in the bottle)
  s.pour = {t: 0, wait: s.lv >= 2 && shine(s) === DOOR.n - 1 ? 0.35 : 0, roof: 0, y: ROOF.y - 0.02, on: null, left: 0, of: 1, past: {belt: false, two: false}, foot: 0, judged: false}; return ['dip']
}
function runs(s: WashS, dt: number): void {
  const p = s.pour!, x = s.stripes[s.cur]!; p.t += dt; if (p.t < p.wait) return
  if (p.roof < 1) { p.roof = Math.min(1, p.roof + dt / lv(WASH.cross, s.lv)); return }
  if (p.y <= DOOR.y0) { p.foot += dt; return }
  if (p.on) { p.left -= dt; if (p.left > 0) return; p.past[p.on] = true; p.on = null }
  const slow = x.kind === 'handle' && p.y < HANDLE.y1 && p.y > HANDLE.y0 ? WASH.round : 1, to = p.y - paceOf(s) * slow * dt
  // the strip holds it: it swells there, and then all of it goes at once
  if (!p.past.belt && to <= DOOR.belt) { p.y = DOOR.belt; p.on = 'belt'; p.left = p.of = x.stand; return }
  // the bottle gave a breath's worth and stops to breathe: the rest comes down after it
  if (x.kind === 'two' && !p.past.two && to <= x.stop) { p.y = x.stop; p.on = 'two'; p.left = p.of = WASH.again; return }
  p.y = Math.max(DOOR.y0, to)
}
/** the cloth went over these rows, from `a` to `b` */
function passes(s: WashS, a: number, b: number): ActCue[] {
  const x = s.stripes[s.cur]!, p = s.pour, falls = !!p && p.roof >= 1, ev: ActCue[] = []; if (x.res === 'shine') return ev
  if (!falls) {
    // on a stripe that did not come off well he begins again by going up it
    if (x.res) { s.up = b > a ? s.up + b - a : 0; if (s.up < 0.1 || !left(s)) return ev; x.res = null; x.ok.fill(0); x.soap.fill(0) }
    const lo = Math.min(a, b) - 0.045, hi = Math.max(a, b) + 0.045; let fresh = 0; x.soap.forEach((q, i) => { const y = rowY(i); if (y >= lo && y <= hi && !q) { x.soap[i] = 1; fresh++ } }); if (fresh && b > a && Math.floor(b / 0.24) !== Math.floor(a / 0.24)) ev.push('brush'); return ev
  }
  if (b >= a) return ev
  // each row is what it is the moment the cloth goes over it, once
  const from = p!.judged ? a : a > TOP - WASH.tip - 0.02 ? 9 : a + 0.075, to = b <= DOOR.y0 + 0.036 ? DOOR.y0 - 1 : b; p!.judged = true
  for (let i = ROWS - 1; i >= 0; i--) { const y = rowY(i); if (y > from || y <= to || x.ok[i]) continue
    const gap = Math.min(y, a) - p!.y; x.ok[i] = !x.soap[i] || gap < -lv(WASH.early, s.lv) ? 2 : gap <= lv(WASH.late, s.lv) ? 1 : 3
    if (x.ok[i] === 2 && y < TOP - 0.1) say1(s, 'early', 2, 6); if (x.ok[i] === 3) say1(s, 'late', 2, 6) }
  return ev
}
const cleanOf = (x: Stripe) => x.ok.filter(k => k === 1).length / ROWS
/** the water is gone: what the stripe is now */
function dries(s: WashS): ActCue[] {
  const x = s.stripes[s.cur]!; x.ok = x.ok.map(k => k || 3); const good = cleanOf(x) >= lv(WASH.need, s.lv), soap = x.ok.filter(k => k === 2).length, drops = x.ok.filter(k => k === 3).length
  x.res = good ? 'shine' : soap >= drops ? 'soapy' : 'drops'; x.soap.fill(0); s.up = 0; s.idle = 0; s.auto = false; s.btn = 0; putBack(s)
  const n = shine(s), l = left(s); if (good) { s.flash = {i: s.cur, at: s.t}; s.quiet.early = s.quiet.late = s.t }
  if (good && n === 1) say1(s, 'colour', 2.6); else if (good && n === 3) say1(s, 'half', 2.8); else if (l === 2 && n < DOOR.n) say1(s, 'low', 2.4)
  // (a squeak, and the colour comes up: no scale is climbed here)
  return good ? (n === 1 ? ['squeak', 'reveal'] : ['squeak']) : ['squeak-low']
}
/** the bottle goes back empty, and his hand to the next one, the nearest to where the boy will be */
function putBack(s: WashS, full = false): void {
  const i = s.row.indexOf(2); if (i >= 0) s.row[i] = full ? 0 : 1; s.pour = null; nextOne(s)
}
const nextOne = (s: WashS) => { let b = -1; s.row.forEach((q, i) => { if (q === 0 && (b < 0 || Math.abs(bottleU(i) - LANES[s.cur]!) < Math.abs(bottleU(b) - LANES[s.cur]!))) b = i }); if (b >= 0) s.next = b }
const open = (s: WashS) => s.stripes.map((x, i) => (x.res === 'shine' ? -1 : i)).filter(i => i >= 0)
/** the stripe under his finger, or the nearest one there is still something to do on */
function pick(s: WashS, u: number): void { const l = open(s); if (s.pour || !l.length) return; const d = (i: number) => Math.abs(LANES[i]! - u), i = l.reduce((a, b) => (d(b) < d(a) ? b : a)); if (i !== s.cur) { s.cur = i; s.up = 0; nextOne(s) } }

/* ─── the finger ─── */
/** how far the ray of the lens to `p` comes from the ray to `q`, metres where `q` is */
const beside = (s: WashS, aim: L3): number => { const f = manFace(s); return Math.hypot(aim.u - f.u, aim.y - f.y, aim.v - f.v) }
export const FACE_R = 0.17
function input(s: WashS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end' || s.phase === 'walk') { s.down = false; s.last = null; return [] }
  const a = i.aim; s.idle = 0
  if (s.phase === 'look') return lookInput(s, i)
  if (i.k === 'up') { s.down = false; return [] }
  if (i.k === 'down') { s.touched = true; s.auto = false; s.btn = 0; if (!a) return []; s.down = true; pick(s, a.u) } else if (!s.down || !a) return []
  // a stripe is his until its water is gone; then the same finger slides over to the next
  else if (s.stripes[s.cur]!.res && Math.abs(a.u - LANES[s.cur]!) > DOOR.w * 0.6) pick(s, a.u)
  s.want = clamp(a.y + WASH.over, LOW, TOP); return []
}
function lookInput(s: WashS, i: Touch3): ActCue[] {
  if (s.pointed !== null) return []
  if (i.k === 'up') { const on = s.pend !== null; s.down = false; s.last = null; s.pend = null; return on ? point(s) : [] }
  if (!i.aim || (i.k === 'move' && !s.down)) return []
  s.touched = s.down = true; s.auto = false; s.btn = 0
  if (beside(s, i.aim) < FACE_R * (1 + 0.2 * s.near)) { s.pend ??= 0; s.last = null; return [] }
  s.pend = null; const {r} = lensBasis(lookCam(s)), at = {u: i.aim.u * r.u + i.aim.v * r.v, y: i.aim.y}, was = s.last; s.last = at
  if (!was) return []; const du = at.u - was.u, dy = at.y - was.y; s.off = {u: clamp(s.off.u + du, -0.06, 0.06), y: clamp(s.off.y + dy, -0.07, 0.05)}; return rubbed(s, Math.hypot(du, dy))
}
/** a rub: the spot stays, and he moves his head to see it better */
function rubbed(s: WashS, d: number): ActCue[] {
  const n = Math.floor(s.rub / 0.24); if (d > 0.002) s.rubT = s.pt; s.rub += Math.min(d, 0.12); if (Math.floor(s.rub / 0.24) === n || s.pointed !== null) return []
  s.rubs++; s.auto = false; if (s.rubs === 2) say1(s, 'stays', 2.6); return [s.rubs % 2 ? 'squeak' : 'squeak-low']
}
function point(s: WashS): ActCue[] { if (s.phase !== 'look' || s.pointed !== null) return []; s.pointed = s.pt; s.pend = null; s.down = false; s.btn = 0; s.auto = false; s.touched = true; say1(s, 'me', 2.2); return ['flick'] }

/** the way without drawing: this stripe is done with him, soap and water, and the next is his again. It never says where the spot is */
function tap(s: WashS): ActCue[] { if (s.done || s.phase === 'end' || s.phase === 'walk' || s.pointed !== null) return []; s.assist = s.touched = true; s.down = false; s.btn = 0; s.idle = 0; if (s.auto) return []; if (s.phase === 'wash' && s.stripes[s.cur]!.res) pick(s, LANES[s.cur]!); s.auto = true; return [] }
function press(s: WashS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end' || s.phase === 'walk') return []; if (!on) { if (id === 'press') s.btn = 0; return [] }
  s.touched = true; s.auto = s.down = false; s.idle = 0; if (id === 'point') return point(s)
  if (id === 'side') { const l = open(s), n = l.find(i => i > s.cur) ?? l[0]; if (s.phase !== 'wash' || s.pour || n === undefined) return []; s.cur = n; s.up = 0; nextOne(s); return ['tick'] }
  // held before the water it goes up; held again while there is water it goes down, whether the water is there yet or not
  if (s.phase === 'wash' && s.stripes[s.cur]!.res === 'shine') pick(s, LANES[s.cur]!); s.btn = s.phase === 'wash' && s.pour ? -1 : 1; return []
}
/** the glass took his finger, or the game stands still: the bottle is not spent and nothing is said by it */
function cancel(s: WashS): void {
  s.down = false; s.btn = 0; s.auto = false; s.pend = null; s.last = null; if (!s.pour || s.phase !== 'wash') return
  const x = s.stripes[s.cur]!; if (cleanOf(x) >= lv(WASH.need, s.lv)) return
  x.ok.fill(0); x.soap = x.soap.map(() => 1); s.cloth.y = s.want = Math.min(s.cloth.y, TOP - WASH.tip - 0.06); s.pours--; putBack(s, true)
}

/* ─── its time ─── */
function step(s: WashS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; if (s.said && s.t - s.said.t > s.said.for) s.said = null
  if (s.phase === 'wash') washes(s, dt, ev); else if (s.phase === 'walk') { if (s.pt - dt < WALK.in && s.pt >= WALK.in) ev.push('step'); if (s.pt >= WALK.all) { if (s.how) to(s, 'end'); else { to(s, 'look'); say1(s, 'spot', 2.8) } } } else if (s.phase === 'look') looks(s, dt, ev); else {
    const all = END_S[s.how!]; s.sway = near(s.sway, s.how === 'striped' ? Math.sin(s.pt * 1.9) : 0, dt * 2.4); s.near = near(s.near, s.how === 'mirror' ? 0 : 1, dt * 2); if (s.how === 'rubs' && Math.floor(s.pt / 0.8) !== Math.floor((s.pt - dt) / 0.8) && s.pt > 1 && s.pt < 2.6) ev.push('squeak-low'); if (s.pt >= all) { s.done = true; ev.push('objective') } }
  return ev
}
const to = (s: WashS, phase: Phase) => { s.phase = phase; s.pt = 0; s.down = s.auto = false; s.btn = 0; s.pend = null; s.last = null }
export const WALK = {in: 1.35, all: 1.9} as const
const END_S: Record<WashEnd, number> = {mirror: 3.2, rubs: 3, striped: 3.2}
function washes(s: WashS, dt: number, ev: ActCue[]): void {
  s.idle += dt; const lane = LANES[s.cur]!, y0 = s.cloth.y; if (s.pour) { runs(s, dt); s.idle = 0 }
  const p = s.pour, falls = !!p && p.roof >= 1, x = s.stripes[s.cur]!
  s.cloth.u = near(s.cloth.u, lane, dt * 1.9); const there = Math.abs(s.cloth.u - lane) < 0.03
  let aim = s.down ? s.want : y0, pace: number = WASH.pace
  if (s.btn) { aim = s.btn < 0 ? LOW : p || ready(x) || y0 <= LOW + 0.05 || s.up > 0 || (!x.res && x.soap.some(q => q)) ? TOP : LOW; pace = s.btn > 0 ? WASH.climb : p ? paceOf(s) * 1.1 : WASH.climb }
  else if (s.auto) { const soaped = ready(x); aim = falls ? Math.min(TOP, p!.y + 0.1) : p || soaped || y0 <= LOW + 0.05 || s.up > 0 ? TOP : LOW; pace = falls || aim === LOW ? WASH.pace : WASH.climb; if (there && !falls && y0 <= LOW + 0.05) s.up = 1e-3 }
  // ahead of the water the cloth is full of foam and goes heavily
  if (falls && s.lv <= 1 && aim < y0 && y0 < p!.y) pace *= WASH.heavy
  if (there || x.res === 'shine') s.cloth.y = near(y0, aim, pace * dt)
  if (there && s.cloth.y !== y0) { ev.push(...passes(s, y0, s.cloth.y)); s.idle = 0 }
  // whoever begins in the middle has it whole all the same: foam runs down a door by itself
  if (!s.pour && !x.res) { const low = x.soap.indexOf(1); s.drip = low > 0 ? s.drip + (dt * 0.35) / ROW_H : 0; if (s.drip >= 1) { s.drip -= 1; x.soap[low - 1] = 1 } }
  // the bottle tips while the cloth is on its last hand's width: at the top the water is there
  if (!s.pour && there && !x.res && s.cloth.y >= TOP - WASH.tip && (s.cloth.y > y0 || s.cloth.y > TOP - 0.03)) { if (ready(x)) ev.push(...pour(s)); else if (s.cloth.y > TOP - 0.03 && s.cloth.y === y0 && !x.soap.some(q => q)) say1(s, 'soap', 2.4, 6) }
  if (s.pour && (x.ok.every(k => k) || s.pour.foot > WASH.dry)) ev.push(...dries(s))
  // the two of them go along with it
  s.bu = near(s.bu, standBy(s.cur), dt * 1.5)
  const now = s.pour, held = now ? p3(LANES[s.cur]!, ROOF.y + 0.2, ROOF.row) : p3(bottleU(s.next), ROOF.y + (left(s) ? 0.14 : 0.02), ROOF.row), tips = now && (now.roof < 0.75 || (now.on === 'two' && now.left < now.of * 0.7)) ? 1 : 0
  s.mh = p3(near(s.mh.u, held.u, dt * 3), near(s.mh.y, held.y, dt * 1.6), held.v); s.tip = near(s.tip, tips, dt * 6); s.nu = near(s.nu, s.mh.u + 0.15, dt * 2.6)
  if (s.idle > REST * 2 && !s.said) say1(s, 'hi', 3, 20)
  if (!open(s).length || (!left(s) && !s.pour)) { s.over += dt; if (s.over > 0.75) comes(s) }
}
/** enough soap under the place where the bottle begins to tip */
const ready = (x: Stripe) => { let n = 0, all = 0; for (let i = 0; i < ROWS; i++) if (rowY(i) < TOP - WASH.tip) { all++; n += x.soap[i]! } return n >= all * 0.85 }
/** there is nothing left to wash with, or nothing left to wash: he comes round to look at himself in it */
function comes(s: WashS): void {
  const good = s.stripes.map((x, i) => (x.res === 'shine' ? i : -1)).filter(i => i >= 0), has = (i: number) => s.stripes[i]?.res === 'shine'
  s.said = null; to(s, 'walk')
  if (good.length >= WASH.enough) { const g = good.reduce((a, b) => { const k = (i: number) => (has(i - 1) ? 1 : 0) + (has(i + 1) ? 1 : 0) - Math.abs(i - 1.6) * 0.3; return k(b) > k(a) ? b : a }); s.du = LANES[g]! - SPOT_U; s.how = null }
  // (he sits so that his face falls on the edge of the good stripe: half of him is in it)
  else { const g = good[0] ?? 2; if (!good.length) s.hole = g; s.du = LANES[g]! + DOOR.w / 2 - SPOT_U; s.how = 'striped' }
  s.rubT = -9; { const q = spotAt(s); s.cloth = {u: q.u, y: q.y - 0.15} }; s.near = s.how ? 0.4 : 0
}
function looks(s: WashS, dt: number, ev: ActCue[]): void {
  if (s.btn || s.auto) { s.off = {u: 0.04 * Math.sin(s.pt * 9), y: 0.03 * Math.cos(s.pt * 9)}; ev.push(...rubbed(s, dt * 0.55)) }
  if (s.pend !== null && (s.pend += dt) > 0.14) ev.push(...point(s))
  const side = s.rubs % 2 ? 1 : -1; s.sway = near(s.sway, side, dt * 4.5); s.near = near(s.near, s.rubs >= 2 && s.pointed === null ? 1 : 0, dt * 2)
  { const q = spotAt(s), k = Math.min(1, dt * 12); s.cloth = {u: lerp(s.cloth.u, q.u + s.off.u, k), y: lerp(s.cloth.y, q.y + (s.pt - s.rubT < 0.4 ? s.off.y : -0.15), k)} }
  if (s.pointed !== null) { if (s.pt - s.pointed > 1.9) finish(s, 'mirror') } else if (s.pt > LOOK_S && s.pend === null) finish(s, 'rubs')
}
const finish = (s: WashS, how: WashEnd) => { s.how = how; s.said = null; to(s, 'end') }

/* ─── what became of it ─── */
export const washStars = (s: WashS): Stars => { const n = shine(s); return capped(s, (s.phase !== 'end' || !s.touched ? 0 : n >= lv(WASH.three, s.lv) ? 3 : n >= WASH.enough ? 2 : 1) as Stars) }

/* ─── the picture ─── */
/** the wash: from behind him and over his head, so the roof, the row of bottles and the whole face behind it are over the door */
export const washCam = (aspect: number): ArenaCam => (aspect < 1 ? {at: p3(0, 1.95, -2.05), look: p3(0, 1.02, DOOR.v), fov: 60, rate: 6} : {at: p3(0.12, 1.86, -2.35), look: p3(0, 0.9, 0.6), fov: 42, rate: 6})
/** where the two of them are when they look in the door (before `du`), and where on it his face is then, seen from there */
export const BOY0 = p3(-0.4, 0, 0.1), MAN0 = p3(0.5, 0, -0.1), LENS0 = p3(-2.1, 0.5, -0.7)
const FACE0 = p3(0.342, 1.1, 0.1), cross = (l: L3, f: L3): L3 => { const k = (DOOR.v - l.v) / (2 * DOOR.v - f.v - l.v); return p3(lerp(l.u, f.u, k), lerp(l.y, f.y, k), DOOR.v) }
const SPOT_U = cross(LENS0, FACE0).u
export function lookCam(s: Pick<WashS, 'du' | 'near' | 'aspect'>): ArenaCam { const k = 0.14 * smooth(s.near); return s.aspect < 1 ? {at: p3(LENS0.u + s.du + k, LENS0.y + 0.2 * k, LENS0.v + 0.3 * k), look: p3(-0.16 + s.du, 0.86, 0.3), fov: 60, rate: 1000} : {at: p3(LENS0.u + s.du + k, LENS0.y + 0.1, LENS0.v), look: p3(-0.16 + s.du, 0.86, 0.2), fov: 36, rate: 1000} }
export const camOf = (s: Pick<WashS, 'phase' | 'du' | 'near' | 'aspect'>, aspect = s.aspect): ArenaCam => (s.phase === 'wash' ? washCam(aspect) : lookCam({...s, aspect}))
/** the man on his stool: he shifts on it to see the spot better, and leans in when it will not go */
function sits(s: WashS): {at: L3; face: number; lean: number; lookY: number} {
  const k = s.sway * 0.06; return {at: p3(MAN0.u + s.du + 0.7 * k, 0, MAN0.v + 0.7 * k), face: 0.35 + 0.1 * s.near, lean: 0.16 + 0.2 * smooth(s.near), lookY: 0.6}
}
/** the middle of his face there (measured on the body that plays him) */
export function manFace(s: WashS): L3 { const q = sits(s); return p3(q.at.u - 0.11 - 0.3 * q.lean, 1.156 - 0.35 * q.lean, q.at.v + 0.16 + 0.25 * q.lean) }
/** the spot as it is seen in the door from here: it goes where his head goes */
export function spotAt(s: WashS): {u: number; y: number} { const q = cross(lookCam({...s, near: 0}).at, manFace({...s, near: 0})); return {u: q.u, y: Math.min(q.y, 0.97)} }
/** which of his hands is on the cloth */
const right = (s: WashS) => s.cloth.u >= s.bu
const hip = (at: L3, face: number, side: 1 | -1, out = 0.17): L3 => p3(at.u + side * Math.cos(face) * out - Math.sin(face) * 0.02, 0.62, at.v + side * Math.sin(face) * out + Math.cos(face) * 0.02)
const onDoor = (q: {u: number; y: number}): L3 => p3(q.u, q.y, skinV(q.y) - 0.025)
function hero(s: WashS): ArenaActor {
  if (s.phase === 'wash') {
    const at = p3(s.bu, 0, 0.16), low = smooth((0.78 - s.cloth.y) / 0.25), r = right(s), c = onDoor(s.cloth), idle = hip(at, 0, r ? -1 : 1, 0.17 + 0.09 * low)
    return {at, face: 0, pose: {speed: 0, mood: shine(s) ? 'smile' : 'neutral', lookDown: clamp((1.0 - s.cloth.y) * 0.5, -0.2, 0.25), grip: 0.6, ...(r ? {reachR: c, reachL: idle} : {reachL: c, reachR: idle})}}
  }
  const at = p3(BOY0.u + s.du, 0, BOY0.v), c = onDoor(s.cloth), t = s.pt
  if (s.phase !== 'end') {
    // his right hand has the cloth on the spot; when he shows it to the man, the left one keeps it there
    if (s.pointed === null) return {at, face: 0, pose: {speed: 0, mood: s.rubs > 1 ? 'surprised' : 'neutral', lookY: s.rubs > 1 ? -0.35 : -0.1, grip: 0.6, reachR: c, reachL: hip(at, 0, -1)}}
    return pointing(at, c)
  }
  if (s.how === 'mirror' && t < 0.7) return pointing(at, c)
  // he turns away from the man, to us, and it is all over his face
  const w = s.how === 'mirror' ? smooth((t - 0.7) / 0.6) : s.how === 'rubs' ? smooth((t - 0.75) / 0.6) : smooth((t - 0.5) / 0.7), face = 2.0 * w
  if (s.how === 'rubs' && t < 0.75) return {at, face: -0.2, pose: {speed: 0, mood: 'smile', grip: 0.6, reachR: clothAt(s), reachL: hip(at, -0.2, -1)}}
  return {at, face, pose: {speed: 0, mood: s.how === 'mirror' ? 'laugh' : 'smile', joy: s.how === 'mirror' ? 0.9 : 0.5, lookDown: 0.02, grip: 0.6, reachR: hip(at, face, 1), reachL: hip(at, face, -1, 0.19)}}
}
/** low, from his own chest, and well short of anybody's face */
const pointing = (at: L3, c: L3): ArenaActor => ({at, face: -0.7, pose: {speed: 0, mood: 'laugh', joy: 0.8, lookY: 0, grip: 0.6, tip: 'r', reachR: p3(at.u + 0.32, 0.86, at.v + 0.02), reachL: c}})
/** the cloth: on the door, in his hand, or in the man's */
function clothAt(s: WashS): L3 {
  if (s.phase !== 'end') return onDoor(s.cloth); const at = p3(BOY0.u + s.du, 0, BOY0.v), t = s.pt
  if (s.how === 'rubs') { const pass = p3(s.du - 0.06, 0.87, 0.36), his = p3(MAN0.u + s.du - 0.3 + 0.04 * Math.sin(t * 7.5), 0.93 + 0.03 * Math.cos(t * 7.5), DOOR.v - 0.025); return t < 0.4 ? mix(onDoor(s.cloth), pass, smooth(t / 0.35)) : mix(pass, his, smooth((t - 0.55) / 0.4)) }
  const w = s.how === 'mirror' ? smooth((t - 0.7) / 0.6) : smooth((t - 0.5) / 0.7); return mix(onDoor(s.cloth), hip(at, 2 * w, -1, 0.19), w)
}
function cast(s: WashS): (ArenaActor & {who: string})[] {
  const who = 'neighbour'
  if (s.phase === 'wash') {
    // across the roof, his right hand round the next bottle and the other on the roof: his whole face is to us all the time
    const falls = s.pour && s.pour.roof > 0.2, look = clamp((s.nu - s.bu) * 0.35, -0.35, 0.35)
    return [{who, at: p3(s.nu, 0, 2.25), face: Math.PI, pose: {speed: 0, mood: s.flash && s.t - s.flash.at < 1.6 ? 'laugh' : s.said ? 'smile' : 'warm', lookDown: falls ? 0.24 : 0.14, lookY: look, grip: 0.8, flat: 'l', reachR: {...s.mh}, reachL: p3(s.nu + 0.25, ROOF.y + 0.015, ROOF.far)}}]
  }
  const q = sits(s), t = s.pt
  if (s.phase === 'walk') {
    // round the front of it, the stool in his right hand
    const from = p3(Math.max(2.3, q.at.u + 1.1), 0, 0.62), k = clamp(t / WALK.in), at = mix(from, q.at, k), face = Math.atan2(from.u - q.at.u, q.at.v - from.v)
    if (k < 1) return [{who, at, face, pose: {speed: 1.4, mood: 'warm', grip: 0.8, reachR: stoolAt(s)!}}]
    return [{who, at: q.at, face: q.face, pose: {speed: 0, sit: true, lean: 0.1, mood: 'warm', lookY: 0.3}}]
  }
  const base = {who, at: q.at, face: q.face}, f = manFace(s), pose: ArenaPose = {speed: 0, sit: true, lean: q.lean, lookY: q.lookY}
  if (s.phase === 'look') { const shows = s.pointed === null ? s.pt < 2.6 : s.pt - s.pointed > 0.35
    return [{...base, pose: {...pose, mood: s.pointed !== null ? 'surprised' : s.rubs > 1 ? 'worried' : 'warm', ...(shows ? {tip: 'l' as const, reachL: p3(q.at.u - 0.42, 0.95, q.at.v + 0.33)} : {})}}] }
  if (s.how === 'mirror') return [{...base, pose: {...pose, lean: 0.1, ...(t < 0.95 ? {mood: 'surprised' as const, tip: 'l' as const, reachL: p3(f.u - 0.05, f.y, f.v - 0.05)} : t < 1.7 ? {mood: 'surprised' as const, tip: 'l' as const, lookDown: 0.28, reachL: p3(q.at.u - 0.24, 0.98, q.at.v + 0.22)} : {mood: 'laugh' as const, joy: 1, lookDown: -0.04, lookY: 0.85})}}]
  if (s.how === 'rubs') return [{...base, pose: {...pose, mood: 'worried', lean: 0.24, lookY: 0.55, grip: 0.6, ...(t > 0.1 ? {reachL: clothAt(s)} : {})}}]
  return [{...base, pose: {...pose, mood: t < 1.1 ? 'neutral' : 'smile', joy: 0.4}}]
}
function stoolAt(s: WashS): L3 | null {
  if (s.phase === 'wash') return null; const q = sits({...s, sway: 0}); if (s.phase !== 'walk' || s.pt >= WALK.in) return q.at
  const from = p3(Math.max(2.3, q.at.u + 1.1), 0, 0.62), k = clamp(s.pt / WALK.in), at = mix(from, q.at, k), face = Math.atan2(from.u - q.at.u, q.at.v - from.v), down = smooth((k - 0.86) / 0.14); return mix(p3(at.u + Math.cos(face) * 0.3, 0.66, at.v + Math.sin(face) * 0.3), p3(q.at.u, 0.44, q.at.v), down)
}
/** where his thumb would go now, shown until he has done it once and again when he has long done nothing */
function ghost(s: WashS): L3 | null {
  if (s.phase !== 'wash' || s.auto || s.btn) return null; const u = LANES[s.cur]!, p = s.pour
  if (p && p.roof >= 1 && !shine(s) && s.pours < 3) return p3(u, clamp(p.y + 0.07, LOW, TOP) - WASH.over, 0.5)
  if (p || (s.pours && s.idle < REST) || (s.down && s.idle < REST)) return null; const k = (s.idle * 0.62) % 1.35; return k > 1.1 ? null : p3(u, lerp(LOW, TOP, smooth(k)) - WASH.over, 0.5)
}
const scene = (s: WashS): WashScene => {
  const p = s.pour, t = s.pt, m = s.how === 'mirror' && s.phase === 'end'
  return {k: 'wash', phase: s.phase, pt: t, nose: s.nose, stripes: s.stripes, cur: s.cur, cloth: clothAt(s), clothIn: s.phase === 'end' ? (s.how === 'rubs' ? (t > 0.5 ? 'neighbour' : 'hero') : t > 0.7 ? 'hero' : 'door') : 'door', water: p, heap: p && p.roof >= 1 ? smooth((p.y - s.cloth.y) / 0.16) : 0, row: s.row, next: s.next, hand: s.mh, tip: s.tip, flash: s.flash && s.t - s.flash.at < 0.7 ? {i: s.flash.i, k: (s.t - s.flash.at) / 0.35} : null,
    hole: s.hole === null ? null : {i: s.hole, k: s.phase === 'walk' ? smooth(t / 1.2) : 1}, stool: stoolAt(s), fleck: s.phase === 'wash' ? null : m && t > 1.7 ? null : m && t > 0.95 ? 'finger' : 'face', face: manFace(s), faces: s.phase === 'wash' ? {boy: shine(s) >= 3 ? 0.8 : 0, man: 0} : {boy: 1, man: smooth((t - (s.phase === 'walk' ? WALK.in : -1)) / 0.4)}, hint: ghost(s), how: s.how, du: s.du, pours: s.pours, still: s.still, done: s.done, seed: s.seed0}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: WashS): FilmShot[] {
  const c = washCam(s.aspect), tall = s.aspect < 1
  return [
    // all of it, and it is the colour of the road
    shot(1.8, [p3(-2.9, 1.15, -2.5), p3(0.15, 0.72, 0.9), tall ? 58 : 38], [p3(-2.5, 1.1, -2.3), p3(0.15, 0.74, 0.9), tall ? 56 : 37], 'step'),
    // seven bottles on its roof, and the man who filled them
    shot(1.8, [p3(0.75, 1.58, 0.3), p3(0.08, 1.45, 1.95), tall ? 54 : 34], [p3(0.55, 1.58, 0.36), p3(0.08, 1.46, 1.95), tall ? 52 : 33], 'tick'),
    // and the smallest of the two, with a cloth
    shot(1.8, [p3(1.1, 1.3, -1.35), p3(-0.12, 0.95, 0.35), tall ? 52 : 34], [c.at, c.look, c.fov], 'brush'),
  ]
}
function exit(s: WashS, h: L3): FilmShot[] {
  const tall = s.aspect < 1, d = s.du, c = lookCam({...s, near: 0})
  // MIRROR: a little nearer to the two of them and the face in the door. RUBS: from higher, over the work, the boy's back to it. STRIPED: from far enough for all of the stripes, and in
  return s.how === 'rubs' ? [shot(6, [p3(d - 1.55, 1.42, -1.8), p3(d - 0.14, 0.92, 0.14), tall ? 56 : 34], [p3(d - 1.47, 1.4, -1.68), p3(d - 0.14, 0.93, 0.14), tall ? 56 : 33])]
    : s.how === 'striped' ? [shot(6, [p3(d - 1.9, 1.05, -2.3), p3(d + 0.02, 0.8, 0.2), tall ? 54 : 34], [p3(d - 1.95, 0.72, -1.25), p3(d - 0.06, 0.86, 0.2), tall ? 55 : 35])]
      : [shot(6, [c.at, c.look, c.fov], [p3(lerp(c.at.u, h.u, 0.1), c.at.y + 0.04, c.at.v + 0.06), p3(d - 0.13, 0.9, 0.27), c.fov])]
}

const K = 'story.act3d.wash'
const WORDS: PlugWords = {
  'story.act.since-new.title': 'Since it was new',
  'story.act.since-new.cut.1': 'Nobody remembers the colour',
  'story.act.since-new.cut.2': 'Seven bottles of water',
  'story.act.since-new.cut.3': 'And a cloth from home',
  'story.act.since-new.story.mirror': 'The spot was on him, not on the car. Somebody had to say it.',
  'story.act.since-new.story.rubs': 'He is still rubbing. You said nothing, all the way home.',
  'story.act.since-new.story.striped': 'A striped car. It drives just the same.',
  'story.act3d.do.since-new': 'Wash the door, stripe by stripe',
  'story.act3d.how.wash': 'Soap up. Then down with the water.',
  'story.act3d.tap.wash': 'Do this one with me',
  'story.act3d.score.wash': 'stripes that shine',
  'story.act3d.stat.wash': 'Stripes that shine: {n} of 5',
  [`${K}.goal.wash`]: 'Five stripes, till it shines', [`${K}.goal.look`]: 'One spot left', [`${K}.goal.end`]: 'Look in the door',
  [`${K}.hint`]: 'Too soon leaves soap. Too late leaves drops.',
  [`${K}.ctl.press`]: 'Cloth', [`${K}.ctl.side`]: 'Next stripe', [`${K}.ctl.point`]: 'Point it out',
  [`${K}.say.hi`]: '“Soap up. I’ll send the water down.”',
  [`${K}.say.colour`]: '“So that’s the colour.”',
  [`${K}.say.soap`]: '“Soap first. Then I pour.”',
  [`${K}.say.early`]: '“Wait for the water.”',
  [`${K}.say.late`]: '“It’s getting away from you!”',
  [`${K}.say.half`]: '“There’s a boy in my door.”',
  [`${K}.say.low`]: '“Two bottles left.”',
  [`${K}.say.spot`]: '“Missed a bit. There.”',
  [`${K}.say.stays`]: '“Funny. It won’t come off.”',
  [`${K}.say.me`]: '“Me? No. There, on the door.”',
  [`${K}.say.end.mirror`]: '“Ah. That one’s mine.”',
  [`${K}.say.end.rubs`]: '“Give me that. I’ll show you.”',
  [`${K}.say.end.striped`]: '“Half of me looks well.”',
  'story.act.cue.wash-up': 'Slide up with the soap', 'story.act.cue.wash-down': 'Down, just behind the water', 'story.act.cue.wash-spot': 'Look closely before you rub',
}
function say(s: WashS): {key: string; who: string} | null {
  if (s.phase === 'end') return s.pt < (s.how === 'mirror' ? 1.7 : s.how === 'rubs' ? 0.1 : 1.1) ? null : {key: `${K}.say.end.${s.how}`, who: 'neighbour'}
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: 'neighbour'} : null
}

export const WASH_PLUG = plug<WashS>({
  id: WASH_ID, kind: 'wash', home: 'street', family: 'hands', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel,
  guide: ['Wash the door', 'Soap up. Then down with the water.', 'Slide up and leave soap. He pours, and you come down close behind the water. Where it stops, wait. Too soon leaves soap, too late leaves drops.'],
  controls: [{id: 'side', label: `${K}.ctl.side`, keys: ['ArrowRight', 'd']}, {id: 'point', label: `${K}.ctl.point`, keys: ['Enter']}, {id: 'press', label: `${K}.ctl.press`, hold: true, keys: [' ', 'ArrowUp', 'ArrowDown']}],
  shows: (s, id) => (id === 'side' ? s.phase === 'wash' && !s.pour && open(s).length > 1 : id === 'point' ? s.phase === 'look' && s.pointed === null : s.phase === 'wash' || (s.phase === 'look' && s.pointed === null)),
  press, value: (s, id) => (id === 'press' && s.phase === 'wash' ? clamp((s.cloth.y - LOW) / (TOP - LOW)) : null),
  cue: (s, L) => s.auto ? {line: ''} : s.phase === 'look' ? {line: s.pointed === null && s.pt > 2.4 && s.pt < 5.4 ? L('wash-spot') : ''} : s.phase !== 'wash' || s.over ? {line: ''} : s.pour ? {line: !shine(s) && s.pours < 3 ? L('wash-down') : '', hot: s.pour.roof >= 1} : {line: !s.pours || s.idle > REST ? L('wash-up') : ''},
  count: s => ({n: shine(s), of: DOOR.n}),
  stat: s => ({key: 'story.act3d.stat.wash', vars: {n: String(shine(s))}}),
  entry, exit: (s, h) => exit(s, h), under: s => s.aspect > 1, mouth: (_w, s) => (s && s.phase !== 'wash' && !(s.phase === 'walk' && s.pt < WALK.in) ? 1.4 : 1.84), air: () => null,
  def: {
    kind: 'wash', start, step, input, tap, stars: washStars,
    result: s => resultOf(washStars(s), s.phase !== 'end' ? {} : {'act:since-new:end': s.how!, 'act:since-new:shine': shine(s)}),
    words: s => ({goal: `${K}.goal.${s.phase === 'walk' ? (s.how ? 'end' : 'look') : s.phase}`, hint: `${K}.hint`}),
    // the finger is read on the door while he washes it, and on the glass at the man's own distance when there are two faces to choose from
    say, meter: s => shine(s) / DOOR.n, plane: s => { if (s.phase === 'wash') return {n: p3(0, 0, 1), d: DOOR.v}; const {f} = lensBasis(lookCam(s)), q = manFace(s); return {n: f, d: f.u * q.u + f.y * q.y + f.v * q.v} }, scene, hero: s => hero(s), cast: s => cast(s), cam: camOf, score: s => shine(s), clock: () => 9 * 60 + 30,
  },
})
