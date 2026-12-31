/**
 * LIFE · the acts in the street — THE BACK WAY (`platform-run`; court of 30.12.2026). A short cut through the yards behind the
 * houses. In the middle of every yard stands one iron post, and there are three ways out. He runs in, catches the post and
 * swings round it; where he is facing when he lets go, there he runs. One release is the choice and the skill.
 *
 *   run    the street before the first yard. A finger put down now is remembered: he catches the post on that side
 *   round  the finger is down, he goes round. The half of the glass it is on is the way he goes. Let go: he runs where he faces
 *   lean   no finger: he stands with a hand on the post. It costs nothing, however long
 *   fling  through a door, wall into a wall, wrong through a door that goes nowhere: back at the post in a breath
 *   lane   between two yards
 *   end    out of the last door
 *
 * Which door is said by whoever knows the way: a neighbour over the wall, or the friend who has just gone out of it; the thing
 * at the door is drawn on a card over his head, and the wind comes in by it. No clock. What costs is a round for nothing: a wall,
 * a wrong door, a second time round. Pure and deterministic; `rush-render/acts/post.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const POST_ID = 'platform-run'
/** the versions that are the way itself: when it is over he is where it led */
export const RIDES_V = ['kickoff'] as const
export type PostV = 'kickoff' | 'two' | null
export type V2 = {u: number; v: number}
export type Side = -1 | 1
/** left, straight on, right */
export type Door = 0 | 1 | 2
/** what stands at a door, and is called by its name */
export const MARKS = ['bins', 'wash', 'crates', 'tree', 'gate'] as const
export type Mark = (typeof MARKS)[number]
type Phase = 'run' | 'round' | 'lean' | 'fling' | 'wall' | 'wrong' | 'lane' | 'end'

/** the yard, metres round its post; from one yard to the next, and to the place he comes out at */
export const YARD = {door: 58, away: 1.65, wide: 1.2, side: 1.72, high: 2.2, low: 0.9, pier: 0.86, post: 0.025, tall: 1.5, next: {u: 3.9, v: 4.2}, out: 6.6} as const
export const POST = {
  /** yards on the way, by the level; and one more on some days */ yards: [6, 6, 6, 8],
  /** degrees a second: as he catches it, and once he is round to the first door */ grab: 280, turn: [170, 195, 220, 245],
  /** a door takes him this many degrees off its middle, and this long after he has passed it */ tol: [27, 24, 21, 18], late: 0.1,
  /** a touch shorter than this is straight on */ tap: 0.15,
  /** rounds for nothing that still leave the good end, and three stars */ waste: [3, 3, 2, 2], clean: 1,
  /** metres a second */ run: 3.4, kick: 3.8, lane: 4.6,
  /** seconds */ wall: 0.9, wrong: 1.45, end: 4, rest: 7, busy: 100, dizzy: 8, /** rounds he can go before he has to let go */ rounds: 4} as const

export type Yard = {o: V2; right: Door; marks: readonly [Mark, Mark, Mark]; /** which side the neighbour looks over the wall */ pier: Side}
export type Line = {key: string; who: string; t: number; for: number}
export type PostS = Act3dState & {kind: 'post'; v: PostV; aspect: number; phase: Phase; pt: number; still: boolean; touched: boolean
  yards: readonly Yard[]; out: V2; k: number; /** seconds since he set out for this yard */ yt: number
  /** where he is, where he looks (degrees, 0 ahead, + to the right), how fast he goes */ at: V2; h: number; sp: number
  side: Side; held: Side | null; finger: number | null; /** the finger has been down for so long that he let go by himself */ spent: boolean
  /** this time at the post: degrees gone, seconds held, the times round already paid for, the way over to the other side */ turn: number; hold: number; paid: number; slip: number
  /** where he is flung to and from, and what it is */ from: V2; to: V2; door: Door | null; wallAt: V2; wallN: V2; way: V2[]; far: number
  shut: Door[]; waste: number; yw: number; rest: number; busy: number; auto: number; late: boolean
  lines: Line[]; told: {round: boolean; wall: boolean}
  pal: {u: number; v: number; f: number; sp: number; side: Side} | null; crumbs: V2[]}
export type PostScene = {k: 'post'; v: PostV; phase: Phase; pt: number; yards: readonly Yard[]; out: V2; at: number; shut: readonly Door[]
  /** the wedge on the ground: from him, where he would run */ wedge: {at: V2; h: number; long: number; takes: boolean} | null
  /** the card: what the way out looks like, the next ones after it */ card: {list: readonly Mark[]; at: L3; /** over his friend's head it grows upwards, hung on the wall it grows down */ up: 1 | -1} | null
  /** the door somebody shows him, after two tries */ show: Door | null; gust: number | null; gag: {mark: Mark; door: Door; k: number; o: V2} | null; step: number | null; hand: number; end: End | null; still: boolean; done: boolean; seed: number}

const RAD = Math.PI / 180, p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** an angle between −180 and 180 */
export const norm = (d: number): number => { const x = ((d + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x }
export const doorAt = (d: Door): number => (d - 1) * YARD.door
const dir = (h: number): V2 => ({u: Math.sin(h * RAD), v: Math.cos(h * RAD)}), add = (a: V2, b: V2, k = 1): V2 => ({u: a.u + b.u * k, v: a.v + b.v * k}), dist = (a: V2, b: V2) => Math.hypot(a.u - b.u, a.v - b.v)
/** the way from one place to another, in degrees; and what the engine calls it */
const toward = (a: V2, b: V2) => Math.atan2(b.u - a.u, b.v - a.v) / RAD, faceOf = (h: number) => -h * RAD
/** a child stands nearer to the post than a man does; both have a bent elbow */
export const armOf = (v: PostV): {r: number; y: number} => (v === 'kickoff' ? {r: 0.47, y: 1.06} : {r: 0.52, y: 1.14})
const isKick = (s: Pick<PostS, 'v'>) => s.v === 'kickoff'
export const tolOf = (s: Pick<PostS, 'lv'>): number => lv(POST.tol, s.lv)
export const wasteOf = (s: Pick<PostS, 'lv'>): number => lv(POST.waste, s.lv)

/* ─── the way through ─── */
/**
 * The yards of this evening. The first door is one to swing to. Straight on is the way once or twice, never twice running, and
 * both sides come up: so nobody gets through by always doing the same, or by going from side to side without looking.
 */
export function routeOf(seed: number, level: number): {yards: Yard[]; out: V2} {
  const r = seeded(seed * 53 + 29); r(); const n = lv(POST.yards, level) + (r() < 0.45 ? 1 : 0), pick = (m: number) => Math.min(m - 1, Math.floor(r() * m))
  const ahead = new Set([2 + pick(n - 3)]); if (r() < 0.5) { const j = 2 + pick(n - 2); if (![...ahead].some(i => Math.abs(i - j) < 2)) ahead.add(j) }
  const doors = Array.from({length: n}, (_, i): Door => (ahead.has(i) ? 1 : r() < 0.5 ? 0 : 2)), sides = doors.flatMap((d, i) => (d === 1 ? [] : [i]))
  // (never three to one side in a row, and never all of them)
  sides.forEach((i, j) => { if (j > 1 && doors[sides[j - 1]!] === doors[i] && doors[sides[j - 2]!] === doors[i]) doors[i] = (2 - doors[i]!) as Door })
  let o: V2 = {u: 0, v: 0}, last: Mark | null = null; const yards: Yard[] = []
  for (const right of doors) {
    const m = [...MARKS] as Mark[]; for (let i = m.length - 1; i > 0; i--) { const j = pick(i + 1); [m[i], m[j]] = [m[j]!, m[i]!] }
    // the same word is not called twice running
    if (m[right] === last) { [m[right], m[3]] = [m[3]!, m[right]!] } last = m[right]!
    yards.push({o, right, marks: [m[0]!, m[1]!, m[2]!], pier: r() < 0.5 ? -1 : 1}); o = {u: o.u + (right - 1) * YARD.next.u, v: o.v + (yards.length === n ? YARD.out : YARD.next.v)}
  }
  return {yards, out: o}
}
const here = (s: PostS): Yard => s.yards[Math.min(s.k, s.yards.length - 1)]!
/** how many yards are called in one breath */
const groupOf = (s: Pick<PostS, 'lv'>) => s.lv + 1
const START: V2 = {u: -0.4, v: -5.6}, GATE = -YARD.away

function start(o: {act: PostS['act']; seed: number; level: number; v?: string; still?: boolean}): PostS {
  const v: PostV = o.v === 'kickoff' || o.v === 'two' ? o.v : null, {yards, out} = routeOf(o.seed, o.level)
  const s: PostS = {act: o.act, kind: 'post', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, v, aspect: 0.46, phase: 'run', pt: 0, still: !!o.still, touched: false, yards, out, k: 0, yt: 0,
    at: {...START}, h: 0, sp: 0, side: 1, held: null, finger: null, spent: false, turn: 0, hold: 0, paid: 0, slip: 0, from: {...START}, to: {...START}, door: null, wallAt: {u: 0, v: 0}, wallN: {u: 0, v: 1}, way: [], far: 1, shut: [], waste: 0, yw: 0, rest: 0, busy: 0, auto: -1, late: false,
    lines: [], told: {round: false, wall: false}, pal: v === 'two' ? {u: 0.4, v: START.v, f: 0, sp: 0, side: 1} : null, crumbs: []}
  s.way = [{u: 0, v: GATE - 0.4}, {...START}]; tell(s, 0.35); return s
}

/* ─── who says what ─── */
const NEXT_DOOR = ['elder', 'neighbour', 'man:3', 'man:6', 'man:4'] as const
/** who knows the way here: his friend, or the one who looks over the wall of this yard */
export const callerOf = (s: Pick<PostS, 'v' | 'k'>): string => (s.v ? 'mate' : NEXT_DOOR[s.k % NEXT_DOOR.length]!)
const say1 = (s: PostS, key: string, who: string, sec = 1.9, wait = 0) => { s.lines = [...s.lines.filter(l => l.t + l.for > s.t && l.t < s.t + wait), {key, who, t: s.t + wait, for: sec}] }
/** the ways out he is told of now: this one, or this one and those after it */
const called = (s: PostS): Mark[] => { const g = groupOf(s), i = s.k - (s.k % g); return s.yards.slice(Math.max(i, s.k), i + g).map(y => y.marks[y.right]) }
function tell(s: PostS, wait: number): void { if (s.k % groupOf(s) && !s.yw && s.rest < POST.rest) return; called(s).forEach((m, i) => say1(s, `${K}.at.${m}`, callerOf(s), i ? 1.15 : 1.7, wait + i * 1.2)) }

/* ─── round the post ─── */
/** how fast he goes round: a sling at the catch, settled before the first door, a breath slower at a door */
export function turnRate(s: Pick<PostS, 'lv' | 'turn' | 'hold' | 'h' | 'yw'>): number {
  const base = lv(POST.turn, s.lv), k = smooth(s.turn < 0 ? 0 : s.turn / (YARD.door - tolOf(s))), w = POST.grab + (base - POST.grab) * k, d = Math.min(...([0, 1, 2] as const).map(i => Math.abs(norm(s.h - doorAt(i)))))
  // (as he sets off he is at the straight door: nothing slows him there)
  const n = s.turn > 30 ? Math.max(0, 1 - d / 35) : 0; return w * (1 - 0.3 * Math.sin(n * Math.PI / 2)) * (s.turn > 2 * 360 ? 0.6 : 1) * (s.yw >= 3 ? 0.75 : 1)
}
/** the door he would run through if he let go now, or none: the wedge at his feet and the release ask the same thing */
export function would(s: Pick<PostS, 'lv' | 'turn' | 'hold' | 'h' | 'yw' | 'side'>): Door | null {
  if (s.hold < POST.tap && Math.abs(norm(s.h)) < 50) return 1
  const by = ([0, 1, 2] as const).map(d => ({d, off: norm(s.h - doorAt(d))})).sort((a, b) => Math.abs(a.off) - Math.abs(b.off))
  if (Math.abs(by[0]!.off) <= tolOf(s)) return by[0]!.d
  const past = by.find(x => x.off * s.side > 0 && x.off * s.side <= tolOf(s) + turnRate(s) * POST.late); return past ? past.d : null
}
const ring = (s: PostS): V2 => add(here(s).o, dir(s.h - 90 * s.side + s.slip), armOf(s.v).r)
function begin(s: PostS): ActCue[] {
  const to = s.held!; if (s.phase === 'lean' && to !== s.side) s.slip = -180 * to
  s.side = to; s.phase = 'round'; s.pt = 0; s.turn = to * norm(s.h); s.hold = 0; s.paid = 0; s.rest = 0; return ['tick']
}
const lost = (s: PostS) => { s.waste++; s.yw++; if (s.yw >= 2) s.rest = Math.max(s.rest, POST.rest - 1.5) }
function letGo(s: PostS): ActCue[] {
  const y = here(s), d = would(s); s.from = {...s.at}; s.pt = 0; s.hold = 0; s.sp = POST.lane
  if (d !== null && !s.shut.includes(d)) {
    s.door = d; s.h = doorAt(d); s.to = add(y.o, dir(doorAt(d)), YARD.away + (d === y.right ? 0.1 : 0.42)); s.phase = d === y.right ? 'fling' : 'wrong'; if (d !== y.right) lost(s); return ['step']
  }
  // a wall, or a door he has shut himself: the hands are there before the face
  const go = d === null ? dir(s.h) : dir(doorAt(d)), rel = add(s.at, y.o, -1), walls: V2[] = [{u: 0, v: 1}, dir(YARD.door), dir(-YARD.door), {u: 1, v: 0}, {u: -1, v: 0}, {u: 0, v: -1}]
  const hit = walls.map(n => { const f = n.u * go.u + n.v * go.v; return {n, t: f < 0.08 ? 99 : ((Math.abs(n.u) === 1 ? YARD.side : YARD.away) - n.u * rel.u - n.v * rel.v) / f} }).sort((a, b) => a.t - b.t)[0]!
  s.wallAt = add(s.at, go, hit.t); s.wallN = hit.n; s.to = add(s.wallAt, hit.n, -0.36); s.door = d; s.phase = 'wall'; lost(s); return ['step']
}
function lean(s: PostS): void { s.phase = 'lean'; s.pt = 0; s.turn = 0; s.hold = 0; s.door = null; s.sp = 0 }
/** on to the next yard, or out */
function pass(s: PostS): ActCue[] {
  const y = here(s); s.k++; s.yt = 0; s.pt = 0; s.phase = 'lane'; s.shut = []; s.yw = 0; s.rest = 0; s.door = null; s.lines = []; const out = s.k >= s.yards.length, o = out ? s.out : here(s).o
  s.way = out ? [{u: o.u, v: o.v - 2.4}, stand(s)] : [{u: o.u, v: o.v + GATE - 0.35}, {...s.at}]; s.far = Math.max(1, dist(s.at, stand(s))); s.from = {...y.o}
  if (out) return [`note-8`]
  tell(s, isKick(s) && s.lv < 2 ? 0.55 : 0.35); const close = isKick(s) && s.k === s.yards.length - 2; if (close) say1(s, `${K}.near`, 'mate', 1.8, 2.3)
  return [`note-${Math.min(7, s.k)}` as ActCue, ...(isKick(s) && s.k >= 2 ? [close ? 'crowd-swell' : 'crowd-murmur'] as ActCue[] : [])]
}
/** he has been at it for too long: somebody comes and takes him through */
function fetch(s: PostS): ActCue[] { s.late = true; const y = here(s), d = dir(doorAt(y.right)); s.held = null; s.finger = null; s.auto = -1; s.k = s.yards.length - 1; const ev = pass(s); s.from = {...y.o}; s.way = [add(y.o, d, YARD.away + 0.3), ...s.way]; say1(s, `${K}.fetch`, callerOf(s), 2.2); return ev }

/* ─── the finger ─── */
function down(s: PostS, side: Side): ActCue[] { s.touched = true; s.auto = -1; s.held = side; s.rest = 0; return s.phase === 'lean' && !s.spent ? begin(s) : [] }
function up(s: PostS): ActCue[] { const was = s.held; s.held = null; s.finger = null; s.spent = false; return was !== null && s.phase === 'round' ? letGo(s) : [] }
function input(s: PostS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') return []
  const id = i.id ?? 0
  if (i.k === 'down') { if (s.held !== null && s.finger !== null) return []; s.finger = id; return down(s, i.p.x < 0.5 ? -1 : 1) }
  // (only the finger that caught the post lets go of it, and where it moves to says nothing)
  return i.k === 'up' && s.finger === id ? up(s) : []
}
function press(s: PostS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end') return []; const side: Side = id === 'left' ? -1 : 1
  if (on) return s.held !== null ? [] : down(s, side)
  return s.held === side && s.finger === null ? up(s) : []
}
/** a finger the system took away lets go of nothing: he stops, with his hand on the post */
function cancel(s: PostS): void { const was = s.held; s.held = null; s.finger = null; s.spent = false; s.auto = -1; if (was !== null && s.phase === 'round') { s.h = norm(s.h); lean(s) } }
/** the way without a steady hand: he does this yard for him, and the next is his again */
function tap(s: PostS): ActCue[] { if (s.done || s.phase === 'end') return []; s.assist = s.touched = true; s.rest = 0; s.auto = s.phase === 'fling' ? s.k + 1 : s.k; return [] }

/* ─── the clockwork ─── */
/** one step of the way that is left; true when he is there */
function go(s: PostS, sp: number, dt: number): boolean {
  let left = sp * dt; s.sp = sp
  while (left > 0 && s.way.length) { const w = s.way[0]!, d = dist(s.at, w); if (d <= left || (s.way.length > 1 && d < 0.22)) { s.way.shift(); if (!s.way.length) s.at = {...w}; left -= Math.min(d, left); continue } const q = toward(s.at, w); s.at = add(s.at, dir(q), left); s.h = norm(s.h + clamp(norm(q - s.h), -700 * dt, 700 * dt)); left = 0 }
  return !s.way.length
}
const stand = (s: PostS): V2 => (endOf(s) === 'good' ? {u: s.out.u - 0.43, v: s.out.v - 0.02} : {u: s.out.u + 0.05, v: s.out.v + 0.4})
function friend(s: PostS, dt: number): void {
  const p = s.pal; if (!p) return; const y = here(s), moving = s.phase === 'run' || s.phase === 'lane' || s.phase === 'fling', o = y.o; let to: V2, sp = POST.lane
  if (s.phase === 'end') to = {u: s.out.u + (endOf(s) === 'good' ? 0.26 : 0.42), v: s.out.v + (endOf(s) === 'good' ? 0.6 : 0.95)}
  else if (moving) {
    if (!s.crumbs.length || dist(s.crumbs[s.crumbs.length - 1]!, s.at) > 0.25) s.crumbs = [...s.crumbs, {...s.at}].slice(-24)
    while (s.crumbs.length > 1 && dist(p, s.crumbs[0]!) < 0.3) s.crumbs = s.crumbs.slice(1); to = dist(p, s.at) < 0.95 ? p : s.crumbs[0]!; sp = POST.lane + 0.3
  } else {
    s.crumbs = []; const spot = (q: Side): V2 => ({u: o.u + q * 1.2, v: o.v - 1.12}); if ((s.phase === 'wall' || s.phase === 'wrong') && dist(s.to, spot(p.side)) < 0.9) p.side = -p.side as Side; to = spot(p.side)
  }
  const d = dist(p, to), step = Math.min(d, sp * dt); let at: V2 = {u: p.u, v: p.v}
  if (d > 0.02) { at = add(at, dir(toward(p, to)), step); p.f = norm(p.f + clamp(norm(toward(p, to) - p.f), -600 * dt, 600 * dt)); p.sp = near(p.sp, sp, dt * 30) } else { p.sp = near(p.sp, 0, dt * 30); const w = s.phase === 'end' ? 180 : toward(p, s.at); p.f = norm(p.f + clamp(norm(w - p.f), -400 * dt, 400 * dt)) }
  // round the post, and round him who swings on it, never through them
  const c = s.phase === 'end' ? s.out : o, r = Math.hypot(at.u - c.u, at.v - c.v), keep = s.phase === 'round' || s.phase === 'lean' ? 0.95 : 0.4; if (r < keep && r > 1e-4) at = add(c, {u: (at.u - c.u) / r, v: (at.v - c.v) / r}, keep)
  const b = dist(at, s.at); if (b < 0.55 && b > 1e-4) at = add(s.at, {u: (at.u - s.at.u) / b, v: (at.v - s.at.v) / b}, 0.55)
  p.u = at.u; p.v = at.v
}
function step(s: PostS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.yt += dt; s.lines = s.lines.filter(l => l.t + l.for > s.t); friend(s, dt)
  if (s.phase !== 'end' && (s.phase !== 'lean' || s.held !== null)) s.busy += dt
  if (s.busy > POST.busy && s.k < s.yards.length && s.phase !== 'fling' && s.phase !== 'lane') return fetch(s)
  s.slip = near(s.slip, 0, dt * 1100)
  if (s.phase === 'run' || s.phase === 'lane') {
    if (s.k < s.yards.length) s.way[s.way.length - 1] = add(here(s).o, dir(-90 * (s.held ?? s.side)), armOf(s.v).r)
    if (go(s, s.phase === 'run' ? (isKick(s) ? POST.kick : POST.run) : POST.lane, dt)) {
      if (s.k >= s.yards.length) { s.phase = 'end'; s.pt = 0; s.sp = 0; ending(s); return [...ev, ...(isKick(s) ? ['crowd-roar'] as ActCue[] : ['clap'] as ActCue[])] }
      s.h = 0; if (s.held !== null) s.side = s.held; lean(s); if (s.held !== null && !s.spent) ev.push(...begin(s))
    }
  } else if (s.phase === 'round') {
    s.hold += dt; const w = turnRate(s); s.turn += w * dt; s.h = norm(s.side * s.turn); s.at = ring(s); s.sp = w * RAD * armOf(s.v).r
    // once round is a look. The second time past the first door is a carousel
    if (s.turn > 450 + 360 * s.paid) { s.paid++; lost(s); if (!s.told.round) { s.told.round = true; say1(s, `${K}.round.1`, callerOf(s), 2.2) } else say1(s, `${K}.round.2`, callerOf(s), 2.2) }
    if (s.auto === s.k && Math.abs(norm(s.h - doorAt(here(s).right))) < (here(s).right === 1 ? 20 : 3)) { s.held = null; s.finger = null; ev.push(...letGo(s)) }
    else if (s.paid >= POST.rounds) { s.spent = true; s.h = norm(s.h); lean(s); ev.push('bounce') }
  } else if (s.phase === 'lean') {
    s.h = near(norm(s.h), 0, dt * 420); s.at = ring(s)
    if (s.held === null) s.rest += dt
    if (s.spent && s.pt > POST.dizzy) return [...ev, ...fetch(s)]
    if (s.auto === s.k) { const d = here(s).right; s.held = d === 1 ? s.side : d === 2 ? 1 : -1; s.finger = null; s.spent = false; ev.push(...begin(s)) }
    // nothing for seven seconds: he is told again, and again after that
    else if (s.rest - dt < POST.rest && s.rest >= POST.rest) tell(s, 0); else if (s.rest > POST.rest * 2) s.rest = POST.rest - 1e-6
  } else if (s.phase === 'fling') {
    const d = dist(s.from, s.to), k = s.pt * POST.lane / d; s.at = k >= 1 ? {...s.to} : {u: lerp(s.from.u, s.to.u, k), v: lerp(s.from.v, s.to.v, k)}; if (k >= 1) ev.push(...pass(s))
  } else if (s.phase === 'wall' || s.phase === 'wrong') {
    const all = s.phase === 'wall' ? POST.wall : POST.wrong, home = add(here(s).o, dir(-90 * (s.held ?? s.side)), armOf(s.v).r), there = Math.min(0.34, dist(s.from, s.to) / 5), back = all - 0.4, x = s.pt
    if (x - dt < there && x >= there) { const m = s.door !== null ? here(s).marks[s.door] : null
      if (s.phase === 'wall') { ev.push('bounce'); burst(s, 'dust', p3(s.wallAt.u, 1, s.wallAt.v), 6); if (s.door === null && !s.told.wall) { s.told.wall = true; say1(s, `${K}.wrong.wall`, callerOf(s), 1.7) } }
      else { ev.push(m === 'bins' ? 'lid' : m === 'gate' ? 'door' : m === 'crates' ? 'mat' : 'flap', 'stamp-miss'); if (m !== 'gate') burst(s, 'dust', p3(s.to.u, 0.5, s.to.v), 8); say1(s, `${K}.wrong.${m}`, s.v === 'kickoff' ? 'neighbour' : callerOf(s), 2) } }
    const a = clamp(x / there), b = clamp((x - back) / 0.4); s.at = {u: lerp(lerp(s.from.u, s.to.u, a), home.u, smooth(b)), v: lerp(lerp(s.from.v, s.to.v, a), home.v, smooth(b))}; s.sp = a < 1 || (b > 0 && b < 1) ? POST.lane : 0
    if (b > 0) s.h = norm(s.h + clamp(norm((b < 0.7 ? toward(s.to, home) : 0) - s.h), -900 * dt, 900 * dt)); else if (s.phase === 'wall' && a > 0.5) s.h = norm(s.h + clamp(norm(toward({u: 0, v: 0}, s.wallN) - s.h), -900 * dt, 900 * dt))
    if (x >= all) { if (s.phase === 'wrong' && s.door !== null) s.shut = [...s.shut, s.door]; s.side = s.held ?? s.side; s.h = 0; lean(s); if (s.held !== null && !s.spent) ev.push(...begin(s)) }
  } else if (s.phase === 'end' && s.pt >= POST.end) { s.done = true; ev.push('objective') }
  return ev
}

/* ─── what became of it ─── */
export type End = 'before' | 'roar' | 'first' | 'round'
const endOf = (s: Pick<PostS, 'waste' | 'late' | 'lv'>): 'good' | 'long' => (!s.late && s.waste <= wasteOf(s) ? 'good' : 'long')
export const endName = (s: Pick<PostS, 'waste' | 'late' | 'lv' | 'v'>): End => { const g = endOf(s) === 'good'; return s.v === 'kickoff' ? (g ? 'before' : 'roar') : g ? 'first' : 'round' }
export const postStars = (s: PostS): Stars => capped(s, s.phase !== 'end' || !s.touched ? 0 : endOf(s) === 'long' ? 1 : s.waste <= POST.clean ? 3 : 2)
function ending(s: PostS): void {
  const e = endName(s); s.lines = []
  if (e === 'before') { say1(s, `${K}.end.before`, 'mate', 1.5, 0.7); say1(s, `${K}.end.before.me`, 'hero', 1.7, 2.25) } else if (s.v === 'two') say1(s, `${K}.end.two.${e}`, 'mate', 2.4, 0.8); else say1(s, `${K}.end.${e}`, 'hero', 2.5, 0.8)
}

/* ─── the bodies ─── */
/** his friend, one yard ahead: he does here, first, what is to be done here (seconds from when he set out) */
const AHEAD = {first: 1.08, later: 0.44, swing: 0.34, sp: 4.8, on: 2.4}
const leaves = (s: PostS): number => (s.k ? (s.lv < 2 ? AHEAD.later : -1) : AHEAD.first)
/** seconds until the friend is out of this yard (−1: here he does not show it) */
export const leadOver = (s: PostS): number => { const t = leaves(s), d = here(s).right; return t < 0 ? 0 : t + (d === 1 ? 0.1 : AHEAD.swing) + (YARD.away + AHEAD.on) / AHEAD.sp }
function lead(s: PostS): (ArenaActor & {who: string}) | null {
  const t1 = leaves(s), x = s.yt; if (t1 < 0 || s.k >= s.yards.length || x >= leadOver(s) || (s.phase !== 'run' && s.phase !== 'lane' && s.phase !== 'lean' && s.phase !== 'round')) return null
  const y = here(s), d = y.right, w: Side = d === 0 ? -1 : 1, {r, y: hy} = armOf(s.v), a = s.k ? {u: 0, v: GATE - 0.5} : {u: 0.4, v: START.v}, on = {u: -w * r, v: 0}, who = 'mate', sw = d === 1 ? 0.1 : AHEAD.swing
  if (x < t1) { const k = x / t1, h = toward(a, on); return {who, at: p3(y.o.u + lerp(a.u, on.u, k), 0, y.o.v + lerp(a.v, on.v, k)), face: faceOf(h), pose: {speed: AHEAD.sp, mood: 'laugh', lean: 0.12}} }
  if (x < t1 + sw && d !== 1) { const h = w * YARD.door * ((x - t1) / sw), p = add(y.o, dir(h - 90 * w), r); return {who, at: p3(p.u, 0, p.v), face: faceOf(h), pose: {speed: 3, mood: 'laugh', grip: 1, dive: out(h, w, s.still), ...(w > 0 ? {reachR: p3(y.o.u, hy, y.o.v)} : {reachL: p3(y.o.u, hy, y.o.v)})}} }
  const h = doorAt(d), p0 = add(y.o, dir(h - 90 * w), r), p1 = add(y.o, dir(h), YARD.away + AHEAD.on), k = (x - t1 - sw) / Math.max(0.01, leadOver(s) - t1 - sw), door = add(y.o, dir(h), YARD.away), q = k < 0.45 ? {u: lerp(p0.u, door.u, k / 0.45), v: lerp(p0.v, door.v, k / 0.45)} : {u: lerp(door.u, p1.u, (k - 0.45) / 0.55), v: lerp(door.v, p1.v, (k - 0.45) / 0.55)}
  return {who, at: p3(q.u, 0, q.v), face: faceOf(h), pose: {speed: AHEAD.sp, mood: 'laugh', lean: 0.12}}
}
/** he hangs out from the post: his body rolls away from the hand that holds it, whichever way he faces */
const out = (h: number, side: Side, still: boolean): number => -side * (Math.cos(faceOf(h)) < 0 ? -1 : 1) * (still ? 0.04 : 0.09)
/** the head over the wall: where he stands behind it, and how far up he is */
export const pierOf = (s: PostS): {at: V2; up: number} | null => {
  if (s.v === 'two' || s.k >= s.yards.length) return null; const y = here(s), at = {u: y.o.u + y.pier * YARD.pier, v: y.o.v + YARD.away + 0.33}
  if (!s.v) return {at, up: 1}
  const upK = smooth((s.yt - leadOver(s) - 0.25) / 0.25) * (s.phase === 'fling' ? 1 - smooth(s.pt / 0.2) : 1); return {at, up: upK}
}
/** what he stands on behind the wall: a man needs less of it than a boy */
export const stepOf = (s: Pick<PostS, 'v'>): number => (isKick(s) ? 1.24 : 0.92)
const lookAt = (from: V2, face: number, to: V2, most = 0.7) => { let d = faceOf(toward(from, to)) - face; d = Math.atan2(Math.sin(d), Math.cos(d)); return clamp(d, -most, most) }
/** where whoever knows looks: at him; and when he has missed twice, at the door */
const eyes = (s: PostS): V2 => (s.yw >= 2 || s.rest >= POST.rest ? add(here(s).o, dir(doorAt(here(s).right)), YARD.away) : s.at)

const inFilm = (s: PostS, film?: boolean) => !!film && s.phase === 'run' && s.t === 0
function hero(s: PostS, film?: boolean): ArenaActor {
  const {y} = armOf(s.v), at = p3(s.at.u, 0, s.at.v), face = faceOf(s.h), o = here(s).o, post = p3(o.u, y, o.v), run = (sp: number, more: ArenaPose = {}): ArenaActor => ({at, face, pose: {speed: sp, lean: 0.12, mood: 'smile', ...more}})
  // in the film he has his face to the lens, and to his friend if he has one
  if (inFilm(s, film)) return {at, face: s.v ? -2.55 : Math.PI, pose: {speed: 0, mood: s.v ? 'smile' : 'neutral'}}
  if (s.phase === 'round' || s.phase === 'lean') { const on: ArenaPose = s.side > 0 ? {reachR: post} : {reachL: post}, dizzy = s.spent || s.turn > 720
    return s.phase === 'round' ? {at, face, pose: {speed: Math.max(1.6, s.sp), grip: 1, dive: out(s.h, s.side, s.still), joy: 0.6, mood: s.turn > 400 ? 'laugh' : 'smile', lookDown: dizzy ? 0.12 : 0, ...on}}
      : {at, face, pose: {speed: Math.abs(s.h) > 4 || s.slip ? 2 : 0, grip: 1, mood: dizzy ? 'laugh' : s.rest > POST.rest ? 'neutral' : 'smile', lookY: s.rest > 1.2 && !s.spent ? clamp(0.5 * Math.sin((s.rest - 1.2) * 1.1), -0.5, 0.5) : 0, ...on}} }
  if (s.phase === 'wall') { const there = Math.min(0.34, dist(s.from, s.to) / 5), flat = s.pt > there * 0.6 && s.pt < POST.wall - 0.36; if (!flat) return run(s.sp)
    const side = {u: s.wallN.v, v: -s.wallN.u}, low = s.wallN.v === -1, hy = low ? YARD.low + 0.03 : y * 0.98, w = low ? 0.26 : 0.19, c = add(s.wallAt, s.wallN, low ? 0.04 : -0.02), r = add(c, side, w), l = add(c, side, -w)
    return {at, face, pose: {speed: 0, flat: true, lean: 0.06, mood: 'laugh', lookY: 0.35 * s.side, reachR: p3(r.u, hy, r.v), reachL: p3(l.u, hy, l.v)}} }
  if (s.phase === 'wrong') return s.sp ? run(s.sp, {mood: 'laugh'}) : {at, face, pose: {speed: 0, mood: 'surprised', lean: -0.05}}
  if (s.phase === 'end') { const q = smooth(s.pt / 0.45), good = endOf(s) === 'good', e = s.out, f = faceOf(norm(s.h + norm(180 - s.h) * q)), far = isKick(s) ? 1.02 : y
    if (q < 0.6) return {at, face: f, pose: {speed: 1, mood: 'smile'}}
    // out before anybody: one hand on the last post and his chest to the street. The long way round: both hands on it, and he looks up
    return good ? {at, face: Math.PI, pose: {speed: 0, grip: 1, dive: s.still ? -0.03 : -0.06, mood: 'proud', lookDown: -0.06, reachL: p3(e.u, far, e.v)}} : {at, face: Math.PI, pose: {speed: 0, grip: 1, mood: s.pt > 1.4 ? 'laugh' : 'surprised', lookDown: -0.3, reachR: p3(e.u - 0.02, far - 0.06, e.v + 0.01), reachL: p3(e.u + 0.02, far + 0.1, e.v + 0.01)}} }
  return run(s.sp || POST.run)
}
function cast(s: PostS, film?: boolean): (ArenaActor & {who: string})[] {
  const all: (ArenaActor & {who: string})[] = []
  if (inFilm(s, film) && s.v) return [{who: 'mate', at: p3(0.4, 0, START.v), face: 2.55, pose: {speed: 0, mood: 'laugh'}}]
  if (s.pal) { const p = s.pal, f = faceOf(p.f), at = p3(p.u, 0, p.v); return [{who: 'mate', at, face: f, pose: {speed: p.sp, mood: s.phase === 'wrong' || s.phase === 'wall' ? 'laugh' : 'smile', ...(p.sp > 1 ? {lean: 0.1} : s.phase === 'end' ? {} : {lookY: lookAt(p, f, eyes(s))})}}] }
  if (isKick(s)) { const a = inFilm(s, film) ? null : lead(s); if (a) all.push(a)
    // out there: he comes running after him, or he is there already
    if (s.phase === 'end') { const good = endOf(s) === 'good', k = good ? smooth((s.pt - 0.1) / 0.75) : 1, to = {u: s.out.u + (good ? 0.27 : 0.5), v: s.out.v + (good ? 0.6 : 1.05)}, u = lerp(to.u + 2.1, to.u, k), v = lerp(to.v + 0.5, to.v, k); all.push({who: 'mate', at: p3(u, 0, v), face: k < 0.98 ? faceOf(-103) : Math.PI + 0.35, pose: {speed: k < 0.98 ? 3.4 : 0, mood: good ? 'surprised' : 'smile'}}) } }
  const p = pierOf(s); if (p && p.up > 0.05) { const top = YARD.high + 0.03, v = here(s).o.v + YARD.away + 0.05, y = stepOf(s) - (1 - p.up) * 0.95, hands = p.up > 0.9
    all.push({who: callerOf(s), at: p3(p.at.u, y, p.at.v), face: Math.PI, pose: {speed: 0, mood: s.lines.length ? 'laugh' : 'smile', lookDown: 0.3, lookY: lookAt(p.at, Math.PI, eyes(s)), ...(hands ? {flat: true, reachR: p3(p.at.u - 0.27, top, v), reachL: p3(p.at.u + 0.27, top, v)} : {})}}) }
  return all
}

/* ─── the lens ─── */
/** from over the near wall, high enough for the whole yard; it never turns with him */
const over = (aspect: number): [L3, L3, number] => (aspect < 1 ? [p3(0, 7.0, -5.2), p3(0, 0.75, 0.2), 52] : [p3(0, 6.1, -5.0), p3(0, 1.15, 0.2), 48])
const last = (s: PostS, aspect: number): [L3, L3, number][] => { const tall = aspect < 1, e = s.out, q = (u: number, y: number, v: number) => p3(e.u + u, y, e.v + v)
  return endOf(s) === 'good' ? [[q(-0.42, 1.5, -3.1), q(-0.14, 1.12, 0.1), tall ? 50 : 30], [q(-0.36, 1.46, -2.75), q(-0.14, 1.15, 0.1), tall ? 49 : 30]] : [[q(-0.95, 2.35, -2.0), q(0.14, 1.12, 0.45), tall ? 50 : 30], [q(-0.8, 2.25, -1.75), q(0.14, 1.14, 0.45), tall ? 49 : 30]] }
export function postCam(s: PostS, aspect: number): ArenaCam {
  const [a, l, fov] = over(aspect), put = (o: V2): ArenaCam => ({at: p3(o.u + a.u, a.y, o.v + a.v), look: p3(o.u + l.u, l.y, o.v + l.v), fov, rate: 14}), mix = (x: ArenaCam, y: ArenaCam, k: number): ArenaCam => { const m = (p: L3, q: L3) => p3(lerp(p.u, q.u, k), lerp(p.y, q.y, k), lerp(p.v, q.v, k)); return {at: m(x.at, y.at), look: m(x.look, y.look), fov: lerp(x.fov, y.fov, k), rate: 14} }
  if (s.phase === 'run') { const k = s.still ? 1 : smooth(s.pt / 1.3); return put({u: 0, v: -2.4 * (1 - k)}) }
  const e = (): ArenaCam => { const x = last(s, aspect)[0]!; return {at: x[0], look: x[1], fov: x[2], rate: 14} }
  if (s.phase === 'end') return e()
  if (s.phase !== 'lane') return put(here(s).o)
  if (s.k >= s.yards.length) { const k = 1 - clamp(dist(s.at, stand(s)) / s.far); return s.still ? e() : mix(put(s.from), e(), smooth(k)) }
  return s.still ? put(here(s).o) : mix(put(s.from), put(here(s).o), smooth(s.pt / 0.95))
}
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: PostS): FilmShot[] {
  const tall = s.aspect < 1, c = postCam({...s, phase: 'run', pt: 0}, s.aspect), f = START.v, u = s.v ? 0 : START.u, px = s.yards[0]!.pier * YARD.pier
  return [
    // him, and whoever is with him, from the front
    shot(1.8, [p3(u + 0.05, 1.42, f + (s.v ? 3 : 2.5)), p3(u, 1.12, f), tall ? 48 : 32], [p3(u - 0.02, 1.4, f + (s.v ? 2.75 : 2.2)), p3(u, 1.14, f), tall ? 48 : 32], 'step'),
    // the one over the wall; or, from behind the two of them, the yard and its post
    s.v ? shot(1.8, [p3(0.04, 2.15, f - 3.5), p3(0, 0.75, 0), tall ? 47 : 33], [p3(0, 2.05, f - 3.1), p3(0, 0.8, 0), tall ? 46 : 31], 'flap') : shot(1.8, [p3(px * 0.35, 1.9, -0.9), p3(px, 2.42, 1.98), tall ? 42 : 30], [p3(px * 0.45, 1.95, -0.6), p3(px, 2.44, 1.98), tall ? 40 : 29], 'flap'),
    shot(1.8, [p3(1.1, 2.6, -3.6), p3(0, 0.8, 0), tall ? 54 : 40], [c.at, c.look, c.fov], 'tick'),
  ]
}
/** the good end and the long one are two pictures: one from the street, one from above, because he looks up */
function exit(s: PostS, _h: L3, good: boolean): FilmShot[] { const [a, b] = last(good === (endOf(s) === 'good') ? s : {...s, late: !good, waste: good ? 0 : 99}, s.aspect); return [shot(6, a!, b!)] }

/* ─── the picture ─── */
const wedgeOf = (s: PostS): PostScene['wedge'] => {
  if (s.phase === 'lean') return s.rest >= POST.rest ? {at: {...s.at}, h: s.h, long: 0.9, takes: false} : null
  if (s.phase !== 'round') return null
  const d = would(s), open = d !== null && !s.shut.includes(d); if (!open) return {at: {...s.at}, h: s.h, long: 0.9, takes: false}
  // over a door that takes him it jumps to that door: what he sees is what a finger that lifts will do
  const to = add(here(s).o, dir(doorAt(d!)), YARD.away - 0.12); return {at: {...s.at}, h: toward(s.at, to), long: Math.max(0.5, dist(s.at, to)), takes: true}
}
function cardOf(s: PostS): PostScene['card'] {
  if (s.k >= s.yards.length || s.phase === 'end') return null; const g = groupOf(s), again = s.yw > 0 || s.rest >= POST.rest, first = s.k % g === 0, x = s.yt - 0.35
  if (!(g === 1 || again || (first && x < 1.2 * g + 1.4)) || x < 0) return null
  // hung from the hands of whoever looks over the wall, down the bit of wall between two doors
  const o = here(s).o, list = again && !first ? called(s).slice(0, 1) : called(s); return s.pal ? {list, at: p3(s.pal.u, 2.15, s.pal.v), up: 1} : {list, at: p3(o.u + here(s).pier * YARD.pier, 1.72, o.v + YARD.away - 0.08), up: -1}
}
const GUST = 1.9
const scene = (s: PostS): PostScene => { const p = pierOf(s), y = here(s), g = s.phase === 'wrong' && s.door !== null ? {mark: y.marks[s.door], door: s.door, k: s.pt, o: y.o} : null, wind = s.k < s.yards.length && s.phase !== 'end' ? (s.yt % GUST) / 0.6 : 9
  return {k: 'post', v: s.v, phase: s.phase, pt: s.pt, yards: s.yards, out: s.out, at: s.k, shut: s.shut, wedge: wedgeOf(s), card: cardOf(s), show: s.k < s.yards.length && s.yw >= 2 && s.phase !== 'fling' ? y.right : null, gust: wind < 1 ? wind : null, gag: g, step: p ? stepOf(s) : null, hand: armOf(s.v).y, end: s.phase === 'end' ? endName(s) : null, still: s.still, done: s.done, seed: s.seed} }

const K = 'story.act3d.post', A = 'story.act.platform-run'
const WORDS: PlugWords = {
  [`${A}.title`]: 'The back way', [`${A}.title.kickoff`]: 'Round the back', [`${A}.title.two`]: 'The two of us',
  [`${A}.cut.1`]: 'Is there a way through here?', [`${A}.cut.2`]: 'There is. I’ll call it out.', [`${A}.cut.3`]: 'Catch the post. Let go.',
  [`${A}.cut.1.kickoff`]: 'Behind the pitch.', [`${A}.cut.2.kickoff`]: 'Why is nobody here?', [`${A}.cut.3.kickoff`]: 'Nobody knows it. Run!',
  [`${A}.cut.1.two`]: 'This way. I know it.', [`${A}.cut.2.two`]: 'Post to post.', [`${A}.cut.3.two`]: 'Catch it, then let go.',
  [`${A}.story.before`]: 'Out of the last door, and he is still behind you. He wants to know who showed you the way.',
  [`${A}.story.roar`]: 'The long way round the yards. Then the roar came over the wall, and you were under it.',
  [`${A}.story.first`]: 'Door after door, straight through. As if you had always lived there.',
  [`${A}.story.round`]: 'You have seen every yard there is. By now they know you in all of them.',
  'story.act3d.do.platform-run': 'Through the yards, post to post',
  'story.act3d.how.post': 'Hold: he swings. Let go: he runs.',
  'story.act3d.tap.post': 'Do this yard for me',
  'story.act3d.score.post': 'yards behind you',
  'story.act3d.stat.post': 'Rounds for nothing: {n}',
  [`${K}.goal.play`]: 'Let go facing the way out', [`${K}.goal.end`]: 'You’re through', [`${K}.hint`]: 'The card shows what stands at the way out.',
  [`${K}.ctl.left`]: 'Swing left', [`${K}.ctl.right`]: 'Swing right',
  [`${K}.at.bins`]: '“Bins!”', [`${K}.at.wash`]: '“Washing!”', [`${K}.at.crates`]: '“Crates!”', [`${K}.at.tree`]: '“Tree!”', [`${K}.at.gate`]: '“The old gate!”',
  [`${K}.round.1`]: '“Coming, or are you a carousel?”', [`${K}.round.2`]: '“You’ll wear that post out.”',
  [`${K}.wrong.bins`]: '“Who’s in my bins?”', [`${K}.wrong.wash`]: '“That’s my sheet!”', [`${K}.wrong.crates`]: '“My oranges!”', [`${K}.wrong.tree`]: '“Leave that tree alone.”', [`${K}.wrong.gate`]: '“It’s been locked for years.”', [`${K}.wrong.wall`]: '“That’s a wall.”',
  [`${K}.near`]: '“I can hear them already!”', [`${K}.fetch`]: '“Come on. After me.”',
  [`${K}.end.before`]: '“Who showed you that way?”', [`${K}.end.before.me`]: '“You did. I was faster.”', [`${K}.end.roar`]: '“It started. And I was inside it.”',
  [`${K}.end.first`]: '“Straight through. Like I live here.”', [`${K}.end.round`]: '“I saw the whole neighbourhood. Good.”',
  [`${K}.end.two.first`]: '“Told you I know it.”', [`${K}.end.two.round`]: '“We took the long short cut.”',
  'story.act.cue.post-hold': 'Hold: left or right', 'story.act.cue.post-wait': 'Wait for the way out', 'story.act.cue.post-now': 'Let go!', 'story.act.cue.post-lift': 'Lift your finger',
}
const say = (s: PostS): {key: string; who: string} | null => { const l = [...s.lines].reverse().find(x => x.t <= s.t && s.t < x.t + x.for); return l ? {key: l.key, who: l.who} : null }
/** the counter: yards he has behind him */
export const passed = (s: Pick<PostS, 'k' | 'yards'>): number => Math.min(s.k, s.yards.length)

export const POST_PLUG = plug<PostS>({
  id: POST_ID, kind: 'post', home: 'street', family: 'run', calm: true, track: 'cobblestone-pursuit', demo: 1e9, words: WORDS, cancel,
  guide: ['Swing through', 'Hold: he swings. Let go: he runs.', 'Your side of the glass is the way he turns. He runs where he is facing: the wedge shows it. A quick tap is straight on. The card shows what stands at the way out.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, hold: true, keys: ['ArrowLeft', 'a']}, {id: 'right', label: `${K}.ctl.right`, hold: true, keys: ['ArrowRight', 'd', ' ', 'Enter']}],
  shows: s => s.phase !== 'end', press,
  // the first yard is the lesson: when to hold, when to let go. After that the wedge says it
  cue: (s, L) => s.phase === 'end' || s.auto === s.k ? {line: ''} : s.spent ? {line: L('post-lift')} : s.phase === 'round' && !s.k ? (would(s) === here(s).right && s.hold >= POST.tap ? {line: L('post-now'), hot: true} : {line: L('post-wait')}) : s.held === null && (s.phase === 'lean' || s.phase === 'run') && (!s.k || s.rest > POST.rest) ? {line: L('post-hold')} : {line: ''},
  count: s => ({n: passed(s), of: s.yards.length}),
  stat: s => ({key: 'story.act3d.stat.post', vars: {n: String(s.waste)}}),
  entry, exit, mouth: (who, s) => (s && who !== 'hero' && isKick(s as PostS) ? 1.5 : 1.95), under: s => s.aspect > 1 || s.phase !== 'end', air: () => null,
  def: {
    kind: 'post', start, step, input, tap, stars: postStars,
    result: s => resultOf(postStars(s), s.phase !== 'end' ? {} : {'act:post:end': endName(s)}),
    words: s => ({goal: `${K}.goal.${s.phase === 'end' ? 'end' : 'play'}`, hint: `${K}.hint`}),
    say, meter: s => clamp(passed(s) / s.yards.length), plane: () => null, scene, hero: (s, film) => hero(s, film), cast: (s, film) => cast(s, film), cam: postCam, score: s => passed(s), clock: () => 17 * 60 + 40,
  },
})
