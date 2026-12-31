/**
 * LIFE · the acts in the street — THE RING (`sticker-triangle`, the yard; court of 30.12.2026). Everybody brought something and
 * everybody looks at somebody else's. No two of them can swap: that is true of every yard. So one chalk line has to go from him to
 * whoever looks at what he holds, on to whoever looks at that one's, and home again; then they all give at once, on three.
 *
 *   draw   the line follows the thumb. To rest on somebody asks him; to pass him by asks nothing. Whoever is not in it does not
 *          stick, and that costs nothing. It may go either way round: to who wants mine, or to whose thing I want
 *   walk   whoever is in it walks to a real circle, in the order of the line
 *   three  on the third beat every thing goes from an open palm onto the next one's
 *   look   what is new in their hands, and whoever was left out of it
 *   end    nobody left out, one, or a few: the last ring says which
 *
 * There is a short way home and a way round by everybody; nobody tells him which is right, the picture does. No clock, no price
 * and no number. `album`: the one he wants something from has a sticker, his friend's page fills up, and one square stays empty.
 * Pure and deterministic; `rush-render/acts/ring.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const RING_ID = 'sticker-triangle'
export type G2 = {u: number; v: number}
export type ThingK = 'ball' | 'whistle' | 'cap' | 'top' | 'comic' | 'marbles' | 'caps' | 'sticker' | 'doubles'
/** what is held: which one it is, and what kind */
export type Thing = {id: number; k: ThingK}
type Phase = 'in' | 'draw' | 'walk' | 'three' | 'look' | 'end'
export type RingEnd = 'all' | 'one' | 'few'
/** everyday things, told apart by their shape alone; the album has its own two */
export const THINGS: readonly ThingK[] = ['ball', 'whistle', 'cap', 'top', 'comic', 'marbles', 'caps']

/** him first, then the others in the order they come up; all of them his own age (stage.ts) */
export const WHO = ['hero', 'girl:0', 'mate', 'boy:0', 'boy:1'] as const
const HER: ReadonlySet<number> = new Set([1])
/** the middle they look into, where each stands, and where the last two wait until they have seen it work */
const MID: G2 = {u: 0, v: 1.35}
export const PLACE: readonly G2[] = [{u: -0.22, v: 0}, {u: -0.9, v: 1.0}, {u: 0.86, v: 0.75}, {u: -0.72, v: 2.3}, {u: 0.74, v: 2.2}]
const AWAY: readonly G2[] = [PLACE[0]!, PLACE[1]!, PLACE[2]!, {u: -1.35, v: 4.7}, {u: 1.3, v: 4.9}]
/** he stands turned to his right: what he holds is beside his head on the glass, not behind it */
const HIS_FACE = -0.91
/** the others as they stand round on the glass, from the left */
export const CLOCK: readonly number[] = [1, 3, 4, 2]
export const RING = {/** the wishes beyond the one ring that takes everybody, by level and round */ extra: [[0, 1, 1], [0, 1, 2], [0, 2, 2], [0, 2, 3]], others: [2, 3, 4],
  /** seconds a thumb rests before it asks, and how far it may shiver (of 390) */ rest: 0.18, shiver: 10 / 390, /** how near to a mark (of 390, and metres) */ near: 34 / 390, reach: 0.3,
  /** how long a line lies there after the thumb is up, longer when he let go on somebody who said yes; and how fast it runs home */ keep: 1.2, keepOn: 4, fall: 0.35, /** a closed ring under a resting thumb goes by itself */ go: 1.6,
  in: 0.3, walk: 0.7, walkMax: 3.2, beat: 0.45, three: 1.7, look: 0.95, lay: 1, end: 2.5, no: 0.6, hint: 7, nudge: 16, /** seconds a link when it is drawn for him */ auto: 0.5} as const
/** the album's crate and where he stands to it; the squares of the page that were full before today */
export const CRATE: L3 = {u: 0.36, y: 0.5, v: -0.4}, HAD = 4
const AT_CRATE: G2 = {u: -0.12, v: -0.4}
/** how high a thing is held, out from the chest and to the side: over the hips of a grown man, under the chin of a boy of seven */
const HOLD = {y: 0.96, out: 0.28, side: 0.21, meet: 1.06} as const

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d), far = (a: G2, b: G2) => Math.hypot(a.u - b.u, a.v - b.v)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** the face that looks from one place to another, and the short way round to it */
const look2 = (a: G2, b: G2) => Math.atan2(-(b.u - a.u), b.v - a.v), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** a point before him: so far to his own right, so far ahead */
const before = (at: G2, face: number, right: number, ahead: number, y: number): L3 => p3(at.u + Math.cos(face) * right - Math.sin(face) * ahead, y, at.v + Math.sin(face) * right + Math.cos(face) * ahead)

/* ─── who looks at whose: the board ─── */
/** `wants[i]`: whose things `i` looks at. The line may go on from `x` to `y` when `y` wants what `x` holds (+1), or the other way round (−1) */
export type Wants = readonly (readonly number[])[]
export const links = (w: Wants, x: number, y: number, dir: number): boolean => (dir > 0 ? w[y]! : w[x]!).includes(dir > 0 ? x : y)
export const closes = (w: Wants, line: readonly number[], dir: number): boolean => line.length > 2 && !!dir && links(w, line[line.length - 1]!, 0, dir)
/** which way round the first link makes it (0: these two have nothing to do with each other) */
const wayOf = (w: Wants, y: number): 0 | 1 | -1 => (links(w, 0, y, 1) ? 1 : links(w, 0, y, -1) ? -1 : 0)
/** every ring there is, in the order things are given, from him on */
export function rings(w: Wants): number[][] {
  const out: number[][] = [], go = (p: number[]) => { const x = p[p.length - 1]!; if (closes(w, p, 1)) out.push([...p]); for (let y = 1; y < w.length; y++) if (!p.includes(y) && links(w, x, y, 1)) go([...p, y]) }
  go([0]); return out
}
/** what somebody gets who only goes round and round the yard, resting on each in turn and closing it as soon as it closes; `anew`: after every one who joins he begins at the same end again */
export function lapped(w: Wants, way: readonly number[], anew = false): number[] | null {
  const line = [0]; let dir = 0
  for (let lap = 0; lap < w.length + 1; lap++) { let on = false; for (const i of [...way, 0]) { if (!i) { if (closes(w, line, dir)) return line; continue } if (line.includes(i)) continue; const d = dir || wayOf(w, i); if (d && links(w, line[line.length - 1]!, i, d)) { line.push(i); dir = d; on = true; if (anew) break } } if (!on) return null }
  return null
}
/** the board, looked over: one ring for everybody, no two who could just swap, a short way home when there are wishes to spare, and no going round in the order they stand; `strict` 2: not by beginning at the same end every time either */
export function fair(w: Wants, extra: number, strict = 1): boolean {
  const all = rings(w), n = w.length, full = all.filter(r => r.length === n); if (full.length !== 1 || w[0]!.length !== 1) return false
  if (w.some((l, i) => l.includes(i) || l.length > 2 || l.some(j => w[j]!.includes(i)))) return false
  if (extra && all.length < 2) return false; if (n < 4) return true
  const way = CLOCK.filter(i => i < n), r = full[0]!.slice(1), same = (o: readonly number[]) => o.every((x, i) => x === r[i]); if (same(way) || same([...way].reverse())) return false
  return !strict || !extra || [way, [...way].reverse()].every(o => (strict > 1 ? [false, true] : [false]).every(a => (lapped(w, o, a)?.length ?? 0) < n))
}
/**
 * One deal: the ring that takes everybody is laid first, so there always is one; then the wishes beyond it. Nobody wishes for a thing
 * he has already had while there is anything else to wish for, and never for the one he came with.
 */
export function deal(o: {seed: number; n: number; extra: number; held: readonly (Thing | null)[]; had: readonly (readonly number[])[]; goal?: number}): number[][] {
  const r = seeded(o.seed), N = o.n + 1
  for (let tier = 0; tier < 5; tier++) for (let k = 0; k < 140; k++) {
    const l = Array.from({length: o.n}, (_, i) => i + 1); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!] }
    if (o.goal) { l.splice(l.indexOf(o.goal), 1); l.push(o.goal) }
    const w: number[][] = Array.from({length: N}, () => []); w[0]!.push(l[o.n - 1]!); l.forEach((x, i) => w[x]!.push(i ? l[i - 1]! : 0))
    const free: [number, number][] = []; for (let a = 1; a < N; a++) for (let b = 0; b < N; b++) if (a !== b && !w[a]!.includes(b) && !w[b]!.includes(a)) free.push([a, b])
    for (let x = 0; x < o.extra && free.length; x++) { const [a, b] = free.splice(Math.floor(r() * free.length), 1)[0]!; if (w[a]!.length < 2 && !w[b]!.includes(a)) w[a]!.push(b); else x-- }
    if (w.reduce((a, q) => a + q.length, 0) !== N + o.extra || !fair(w, o.extra, [2, 2, 1, 1, 0][tier]!)) continue
    const again = w.some((q, i) => q.some(j => { const id = o.held[j]?.id ?? -1, h = o.had[i] ?? []; return tier === 0 || tier === 2 ? h.includes(id) : h[0] === id })); if (again) continue
    for (const q of w) if (q.length > 1 && r() < 0.5) q.reverse(); return w
  }
  // (never came to this in twenty thousand deals; a ring in any order is still a ring)
  return Array.from({length: N}, (_, i) => [(i + N - 1) % N])
}

export type RingS = Act3dState & {kind: 'ring'; aspect: number; v: 'things' | 'album'; phase: Phase; pt: number; still: boolean; round: number
  /** how many others are in it now; whose things each looks at; what each holds, and all he ever held (the first is what he came with) */ n: number; wants: number[][]; held: (Thing | null)[]; had: number[][]; made: number
  at: G2[]; face: number[]; pace: number[]; /** at which of his sides the thing is: 1 right, −1 left */ side: number[]
  line: number[]; dir: 0 | 1 | -1; closed: boolean; shut: number; down: boolean; finger: G2 | null; tip: {x: number; y: number} | null; rest: number; asked: boolean; keep: number; fall: number
  no: {who: number; t: number} | null; yes: number[]; early: number; dead: number; deadSaid: boolean; pick: number; btn: boolean; auto: number | null; quiet: number; nudge: number; touched: boolean
  circle: {order: number[]; pos: G2[]; /** the hand they give with: 1 right, −1 left */ hand: 1 | -1} | null; given: boolean
  /** how many each ring left out, how many swapped in all, of how many */ out: number[]; swaps: number; of: number; stuck: number; /** seconds since he stood at the crate with the sticker (−1: not yet) */ lay: number
  said: {key: string; who: string; t: number; for: number} | null}
/** a thing where it is: on whose palm, and on the way to whose */
export type Lies = {k: ThingK; id: number; who: string; hand: 'r' | 'l' | 'both'; to: {who: string; hand: 'r' | 'l'; k: number} | null; at: L3; yaw: number}
export type RingScene = {k: 'ring'; v: 'things' | 'album'; phase: Phase; marks: readonly {at: G2; on: boolean; pick: boolean; ask: number; home: boolean}[]; eyes: readonly {at: G2; yaw: number; k: number}[]; line: readonly G2[]; closed: boolean; things: readonly Lies[]; page: number; book: 'none' | 'crate' | 'held'; feet: readonly G2[]; still: boolean; seed: number}

/** the chalk mark before each one's feet */
export const MARK: readonly G2[] = PLACE.map((p, i) => { if (!i) return {u: p.u - Math.sin(HIS_FACE) * 0.38, v: p.v + Math.cos(HIS_FACE) * 0.38}; const d = far(p, MID); return {u: p.u + ((MID.u - p.u) / d) * 0.38, v: p.v + ((MID.v - p.v) / d) * 0.38} })
const say1 = (s: RingS, key: string, who = 'mate', sec = 2.4) => { s.said = {key, who, t: s.t, for: sec} }

/** the wishes of a new ring; the things stay where the last one left them */
function dealt(s: RingS): void {
  s.n = lv(RING.others, s.round)
  s.wants = deal({seed: s.seed * 131 + s.round * 977 + 5, n: s.n, extra: lv(lv(RING.extra, s.lv), s.round), held: s.held, had: s.had, ...(s.v === 'album' ? {goal: lv([1, 3, 4], s.round)} : {})})
  s.line = [0]; s.dir = 0; s.closed = s.given = s.down = s.deadSaid = s.btn = false; s.finger = s.tip = null; s.no = null; s.auto = null; s.circle = null; s.fall = s.keep = s.shut = s.quiet = s.rest = 0; s.early = s.dead = -9; s.pick = s.nudge = -1; s.yes = WHO.map(() => -9)
}
function start(o: {act: RingS['act']; seed: number; level: number; v?: string; still?: boolean}): RingS {
  const r = seeded(o.seed * 53 + 11), kinds = [...THINGS], v = o.v === 'album' ? 'album' as const : 'things' as const; for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!] }
  // the album: he has his doubles, and whoever he looks at in each ring has come with a sticker; his friend's is an everyday thing
  const held: Thing[] = WHO.map((_, i) => ({id: i, k: v === 'album' && i !== 2 ? (i ? 'sticker' : 'doubles') : kinds[i]!}))
  const s: RingS = {act: o.act, kind: 'ring', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, aspect: 0.46, v, phase: 'in', pt: 0, still: !!o.still, round: 0, n: 2, wants: [], held, had: held.map(h => [h.id]), made: held.length,
    at: AWAY.map(p => ({...p})), face: AWAY.map((p, i) => (i ? look2(p, MID) : HIS_FACE)), pace: WHO.map(() => 0), side: WHO.map(() => 1), line: [0], dir: 0, closed: false, shut: 0, down: false, finger: null, tip: null, rest: 0, asked: false, keep: 0, fall: 0, no: null, yes: [], early: -9, dead: -9, deadSaid: false, pick: -1, btn: false, auto: null, quiet: 0, nudge: -1, touched: false,
    circle: null, given: false, out: [], swaps: 0, of: 0, stuck: 0, lay: -1, said: {key: v === 'album' ? 'album' : 'start', who: 'mate', t: 0.2, for: 3.2}}
  dealt(s); return s
}

/* ─── the line ─── */
const last = (s: RingS) => s.line[s.line.length - 1]!
/** he comes into the line, or he does not: a no costs nothing */
function link(s: RingS, y: number): ActCue[] {
  const d = s.dir || wayOf(s.wants, y); s.quiet = 0; s.nudge = -1
  if (!d || !links(s.wants, last(s), y, d)) { s.no = {who: y, t: s.t}; return ['mat'] }
  s.line.push(y); s.dir = d; s.yes[y] = s.t; s.fall = 0; s.no = null; s.dead = -9
  // nobody left who could go on, and it does not close: said once in a ring
  if (!closes(s.wants, s.line, d) && !s.wants.some((_, i) => i && !s.line.includes(i) && links(s.wants, y, i, d)) && !s.deadSaid) { s.dead = s.t; s.deadSaid = true }
  return ['tick', `note-${Math.min(8, s.line.length)}` as ActCue]
}
const undo = (s: RingS): ActCue[] => { if (s.closed) { s.closed = false; return ['tick'] } if (s.line.length < 2) return []; s.line.pop(); if (s.line.length < 2) s.dir = 0; s.dead = -9; s.quiet = 0; return ['tick'] }
/** whoever is under the thumb is asked: the one before him takes the last link off, and his own mark closes it */
function ask(s: RingS, w: number): ActCue[] {
  if (w < 0 || s.phase !== 'draw') return []; const l = s.line
  if (s.closed) return w === last(s) ? undo(s) : []
  if (!w && closes(s.wants, l, s.dir)) { s.closed = true; s.shut = 0; s.quiet = 0; return ['reveal'] }
  if (l.length > 1 && w === l[l.length - 2]) return undo(s)
  if (!w) { if (l.length > 1) s.early = s.t; return [] }
  return l.includes(w) ? [] : link(s, w)
}
/** they go to it: the circle they will stand in is laid so that nobody has far to walk, and whoever gives left-handed does so for all of them */
function go(s: RingS): ActCue[] {
  if (!s.closed || s.phase !== 'draw') return []
  const order = s.dir > 0 ? [...s.line] : [0, ...s.line.slice(1).reverse()], m = order.length, r = 0.33 / Math.sin(Math.PI / m), rest = PLACE.filter((_, i) => i <= s.n && !order.includes(i)); let best = 1e9
  for (const hand of [1, -1] as const) for (let k = 0; k < 48; k++) { const pos = order.map((_, i) => { const a = (k / 48 + (hand * i) / m) * Math.PI * 2; return {u: MID.u + Math.cos(a) * r, v: MID.v - 0.1 + Math.sin(a) * r} })
    const cost = order.reduce((a, x, i) => a + far(s.at[x]!, pos[i]!) ** 2, 0) + pos.reduce((a, p) => a + rest.reduce((b, q) => b + Math.max(0, 0.62 - far(p, q)) * 30, 0), 0) + (hand < 0 ? 0.15 : 0); if (cost < best) { best = cost; s.circle = {order, pos, hand} } }
  s.phase = 'walk'; s.pt = 0; s.down = s.btn = false; s.auto = null; s.finger = null; s.no = null; s.said = null; return ['step']
}
/** what lies on each palm lies on the next one's */
function give(s: RingS): void {
  const {order, hand} = s.circle!, was = order.map(i => s.held[i]!); order.forEach((_, k) => { const y = order[(k + 1) % order.length]!; s.held[y] = was[k]!; s.had[y]!.push(was[k]!.id); s.side[y] = -hand })
  s.given = true; s.swaps += order.length; s.of += s.n + 1; s.out.push(s.n + 1 - order.length)
}

/* ─── what the hand does ─── */
const px = (aspect: number, a: {x: number; y: number}, b: {x: number; y: number}) => { const w = Math.min(1, aspect); return Math.hypot((a.x - b.x) * aspect, a.y - b.y) / w }
/** whose mark this is (−1: nobody's): the nearest within a thumb */
export function under(s: RingS, p: {x: number; y: number}, aim: L3 | null): number {
  let w = -1, d = 1e9; const c = ringCam(s, s.aspect)
  for (let i = 0; i <= s.n; i++) { const q = px(s.aspect, glassOf(c, s.aspect, p3(MARK[i]!.u, 0, MARK[i]!.v)), p); if (q < d && (q <= RING.near || (aim && far(aim, MARK[i]!) <= RING.reach))) { d = q; w = i } }
  return w
}
function input(s: RingS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (i.k === 'down') s.touched = true
  if (s.done || s.phase !== 'draw') { s.down = false; return [] }
  const aim = i.aim ? {u: clamp(i.aim.u, -1.6, 1.6), v: clamp(i.aim.v, -0.7, 3.6)} : null
  if (i.k === 'down') {
    s.down = true; s.auto = null; s.btn = false; s.pick = -1; s.finger = aim; s.tip = {...i.p}; s.rest = 0; s.asked = false; s.shut = 0; s.fall = 0
    // wherever he puts it down the line begins at him, or goes on from where it lies; on his own mark he begins again
    if (!s.closed && s.line.length > 2 && under(s, i.p, i.aim) === 0 && !closes(s.wants, s.line, s.dir)) { s.line = [0]; s.dir = 0; s.dead = -9 }
    return []
  }
  if (!s.down) return []
  if (i.k === 'move') { if (aim) s.finger = aim; if (!s.tip || px(s.aspect, s.tip, i.p) > RING.shiver) { s.tip = {...i.p}; s.rest = 0; s.asked = false; s.quiet = Math.min(s.quiet, RING.hint - 2) } return [] }
  s.down = false; s.finger = null; if (s.closed) return go(s)
  const was = s.line.length, ev = s.asked ? [] : ask(s, under(s, i.p, i.aim)); s.asked = false; s.keep = s.line.length > was ? RING.keepOn : RING.keep; return s.closed ? [...ev, ...go(s)] : ev
}
/** drawn for him: the short way home, one link after another, and the next ring is his again */
function tap(s: RingS): ActCue[] {
  if (s.done || s.phase !== 'draw') return []; s.assist = s.touched = true; s.down = s.btn = false; s.finger = null; if (s.closed) return go(s); if (s.auto === null) s.auto = RING.auto; return []
}
function draws(s: RingS): ActCue[] {
  const all = rings(s.wants).flatMap(r => [{d: 1, r}, {d: -1, r: [0, ...r.slice(1).reverse()]}]).filter(q => (!s.dir || q.d === s.dir) && s.line.every((x, i) => q.r[i] === x)).sort((a, b) => a.r.length - b.r.length), to = all[0]
  if (!to) return undo(s); return s.line.length === to.r.length ? ask(s, 0) : link(s, to.r[s.line.length]!)
}
/** by the buttons: whom it could go to next, from the left; himself when there is a way home to try */
const free = (s: RingS): number[] => [...CLOCK.filter(i => i <= s.n && !s.line.includes(i)), ...(s.line.length > 2 ? [0] : [])]
function press(s: RingS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase !== 'draw' || !on) return []; s.touched = s.btn = true; s.down = false; s.finger = null; s.auto = null; s.fall = 0
  if (id === 'go') return go(s); if (id === 'back') { s.pick = -1; return undo(s) } if (s.closed) return []
  const l = free(s); if (id === 'who') { s.pick = l[(l.indexOf(s.pick) + 1) % l.length] ?? -1; return ['tick'] }
  if (s.pick < 0 || !l.includes(s.pick)) { s.pick = l[0] ?? -1; return ['tick'] }
  const was = s.line.length, ev = ask(s, s.pick); if (s.line.length > was || s.closed) s.pick = -1; return ev
}

/* ─── they walk ─── */
export const ringEnd = (s: Pick<RingS, 'out'>): RingEnd => { const l = s.out[s.out.length - 1] ?? 9; return l <= 0 ? 'all' : l === 1 ? 'one' : 'few' }
/** the one the last ring went without */
const forgot = (s: RingS): number => { const o = s.circle?.order ?? []; for (const i of [2, 1, 3, 4]) if (i <= s.n && !o.includes(i)) return i; return -1 }
/** where everybody stands in the last picture: him in front; with somebody left out, the two of them */
function endPlace(s: RingS, i: number): {at: G2; face: number} {
  const f = forgot(s), w = ringEnd(s), back: G2[] = [{u: -0.62, v: 1.15}, {u: 0.66, v: 1.2}, {u: -0.3, v: 1.95}, {u: 0.36, v: 2.05}]
  if (s.v === 'album') { if (!i) return {at: {u: -0.1, v: 0.3}, face: Math.PI + 0.06}; if (i === 2) return {at: {u: 0.48, v: 0.72}, face: Math.PI + 0.9} }
  else if (w === 'all') { if (!i) return {at: {u: -0.02, v: 0.3}, face: Math.PI + 0.05} }
  else if (w === 'one') { if (!i) return {at: {u: -0.27, v: 0.16}, face: -Math.PI + 0.75}; if (i === f) return {at: {u: 0.3, v: 0.36}, face: Math.PI - 0.5} }
  else if (!i) return {at: {u: -0.24, v: 0.2}, face: Math.PI - 0.35}
  const rest = [1, 2, 3, 4].filter(x => !(s.v === 'album' && x === 2) && !(w === 'one' && s.v !== 'album' && x === f)).sort((a, b) => s.at[a]!.u - s.at[b]!.u), k = rest.indexOf(i), lefts = [back[0]!, back[2]!, back[3]!, back[1]!], at = rest.length < 4 ? [back[0]!, {u: 0.05, v: 1.9}, back[1]!][k]! : lefts[k]!
  return {at, face: w === 'all' ? Math.PI - at.u * 0.5 : look2(at, {u: -0.24, v: 0.2})}
}
function target(s: RingS, i: number): G2 {
  if (s.phase === 'end') return endPlace(s, i).at
  if (s.v === 'album' && s.phase === 'look' && !i && s.pt > 0.3) return AT_CRATE
  const k = s.circle && s.phase !== 'draw' && s.phase !== 'in' ? s.circle.order.indexOf(i) : -1; return k >= 0 ? s.circle!.pos[k]! : i <= s.n ? PLACE[i]! : AWAY[i]!
}
/** one step of them all: each to his place, everybody passing everybody on the same side, and nobody through anybody */
function walks(s: RingS, dt: number): boolean {
  const was = s.at.map(p => ({...p})), to = s.at.map((_, i) => target(s, i)), late = s.pt > 1.3 && (s.phase === 'walk' || s.phase === 'end'); let there = true
  s.at.forEach((p, i) => { const d = far(p, to[i]!); if (d < 0.004) { s.at[i] = {...to[i]!}; return }
    let u = (to[i]!.u - p.u) / d, v = (to[i]!.v - p.v) / d; const sp = Math.min(1.45, 0.25 + d * 4)
    for (let j = 0; j < s.at.length; j++) { if (j === i) continue; const q = was[j]!, e = far(p, q), ahead = ((q.u - p.u) * u + (q.v - p.v) * v) / (e || 1); if (e < 0.85 && e < d + 0.3 && ahead > 0.2) { const k = (0.85 - e) * 3.2 * ahead; [u, v] = [u + v * k, v - u * k] } }
    const l = Math.hypot(u, v) || 1, m = Math.min(d, sp * dt); s.at[i] = {u: p.u + (u / l) * m, v: p.v + (v / l) * m} })
  for (let it = 0; it < 4; it++) for (let i = 0; i < s.at.length; i++) for (let j = i + 1; j < s.at.length; j++) { const a = s.at[i]!, b = s.at[j]!, d = far(a, b) || 0.001, o = (late ? 0.47 : 0.53) - d; if (o <= 0) continue
    // (whoever stands where he belongs stays there and the other one goes round him; one who cannot get by is let through)
    const sa = !late && far(was[i]!, to[i]!) < 0.01, sb = !late && far(was[j]!, to[j]!) < 0.01, ka = sa && !sb ? 0 : sb && !sa ? 1 : 0.5, du = ((a.u - b.u) / d) * o, dv = ((a.v - b.v) / d) * o; s.at[i] = {u: a.u + du * ka, v: a.v + dv * ka}; s.at[j] = {u: b.u - du * (1 - ka), v: b.v - dv * (1 - ka)} }
  s.at.forEach((p, i) => { const m = far(p, was[i]!), sp = m / Math.max(dt, 1e-4); s.pace[i] = near(s.pace[i]!, sp, dt * 9); if (far(p, to[i]!) > 0.02) there = false
    const f = sp > 0.45 ? look2(was[i]!, p) : faceOf(s, i); s.face[i] = wrap(s.face[i]! + clamp(wrap(f - s.face[i]!), -dt * 6, dt * 6)) })
  return there
}
/** whose thing he looks at now: with two wishes he looks from the one to the other */
export const gaze = (s: RingS, i: number): number => { const w = i <= s.n ? s.wants[i]! : []; return w.length ? w[Math.floor((s.t + i * 0.4) / 1.3) % w.length]! : -1 }
function faceOf(s: RingS, i: number): number {
  const at = s.at[i]!; if (s.phase === 'end') return endPlace(s, i).face
  if (s.v === 'album' && s.phase === 'look' && !i && s.pt > 0.3) return -Math.PI / 2
  if (s.circle?.order.includes(i)) return look2(s.circle.pos[s.circle.order.indexOf(i)]!, {u: MID.u, v: MID.v - 0.1})
  const base = i ? look2(at, MID) : HIS_FACE, g = s.phase === 'draw' ? gaze(s, i) : -1; return g < 0 ? base : base + clamp(wrap(look2(at, s.at[g]!) - base) * 0.16, -0.2, 0.2)
}

function step(s: RingS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], was = s.pt; s.t += dt; s.pt += dt; const there = walks(s, dt), past = (x: number) => was < x && s.pt >= x
  if (s.said && s.t - s.said.t > s.said.for) s.said = null; if (s.no && s.t - s.no.t > 1.5) s.no = null
  // the thing goes over to the hand it is needed in: both hands are under it on the way
  s.side = s.side.map((x, i) => { const c = s.circle, w = c?.order.includes(i) && (s.phase === 'walk' || s.phase === 'three') ? (s.given ? -c.hand : c.hand) : s.phase === 'look' && s.pt < 0.25 ? x : 1; return near(x, w, dt * 3) })
  if (s.phase === 'in') { if (s.pt >= RING.in) { s.phase = 'draw'; s.pt = 0 } }
  else if (s.phase === 'draw') {
    s.quiet += dt
    if (s.down) { s.rest += dt; if (s.closed) { s.shut += dt; if (s.shut >= RING.go) ev.push(...go(s)) } if (s.phase === 'draw' && s.rest >= RING.rest && !s.asked && s.tip) { s.asked = true; ev.push(...ask(s, under(s, s.tip, s.finger ? p3(s.finger.u, 0, s.finger.v) : null))) } }
    else if (s.auto !== null) { s.auto -= dt; if (s.auto <= 0) { s.auto = RING.auto; ev.push(...(s.closed ? go(s) : draws(s))) } }
    else if (s.line.length > 1 && !s.closed && !s.btn) { s.keep -= dt; if (s.keep <= 0) { s.fall += dt / RING.fall; if (s.fall >= 1) { s.line = [0]; s.dir = 0; s.fall = 0; s.dead = -9 } } }
    // nobody hurries him: after a while his friend looks at one of them, and says no more than that
    if (s.phase === 'draw' && s.nudge < 0 && s.quiet >= RING.nudge) { const w = [1, 3, 4].find(i => i <= s.n && !s.line.includes(i)) ?? -1; s.nudge = w < 0 ? 0 : w; if (w > 0) say1(s, HER.has(w) ? 'her' : 'him') }
  } else if (s.phase === 'walk') { if ((there && s.pt > RING.walk) || s.pt > RING.walkMax) { s.phase = 'three'; s.pt = 0; say1(s, 'three', 'mate', 1.5) } }
  else if (s.phase === 'three') {
    for (let k = 0; k < 3; k++) if (past(0.02 + k * RING.beat)) ev.push(k < 2 ? 'tick' : 'clap')
    if (!s.given && s.pt >= 1.06) { give(s); ev.push(`note-${Math.min(8, s.circle!.order.length + 2)}` as ActCue) }
    if (s.pt >= RING.three) { s.phase = 'look'; s.pt = 0; s.lay = -1; const f = forgot(s); if (f === 2) say1(s, 'me'); else if (f > 0) say1(s, HER.has(f) ? 'her' : 'him'); else if (s.round >= 2) say1(s, 'all') }
  } else if (s.phase === 'look') {
    const lay = s.lay; if (s.v === 'album' && (lay >= 0 || (s.pt > 0.5 && far(s.at[0]!, AT_CRATE) < 0.03 && Math.abs(wrap(s.face[0]! + Math.PI / 2)) < 0.12) || s.pt > 2.4)) s.lay = Math.max(0, lay) + dt
    if (lay < 0.45 && s.lay >= 0.45) { s.stuck++; s.held[0] = null; ev.push('sticker'); say1(s, s.round < 2 ? 'in' : 'last', 'mate', 1.8) }
    if (s.v === 'album' ? s.lay >= RING.lay : s.pt >= RING.look) {
      if (s.round >= RING.others.length - 1) { s.phase = 'end'; s.pt = 0; ev.push('objective') }
      else { s.round++; if (!s.held[0]) { s.held[0] = {id: s.made++, k: 'doubles'}; s.had[0]!.push(s.held[0].id); s.side[0] = 1 } dealt(s); s.phase = 'in'; s.pt = 0; say1(s, 'more', WHO[s.n], 2); ev.push('step') }
    }
  } else if (s.pt >= RING.end && ((s.pace[0]! < 0.05 && Math.abs(wrap(s.face[0]! - endPlace(s, 0).face)) < 0.05) || s.pt > RING.end + 2)) { s.done = true; ev.push('objective') }
  return ev
}

/* ─── what became of it ─── */
export function ringStars(s: RingS): Stars {
  if (!s.touched || !s.out.length) return 0; const l = s.out[s.out.length - 1]!, over = s.phase === 'end' || s.done
  return capped(s, !over ? 1 : l <= 0 && s.out.slice(0, -1).reduce((a, x) => a + x, 0) <= 1 ? 3 : l <= 1 ? 2 : 1)
}

/* ─── the picture ─── */
export function ringCam(s: Pick<RingS, 'phase' | 'v'>, aspect: number): ArenaCam {
  if (s.phase === 'end') { const l = lastLens(s.v, aspect); return {...l, rate: 2.6} }
  return aspect < 1 ? {at: p3(0, 3.9, -3.6), look: p3(0, 0.45, 1.35), fov: 48, rate: 9} : {at: p3(-0.3, 3.6, -3.4), look: p3(0, 0.5, 1.4), fov: 38, rate: 9}
}
/** the last picture: his whole face, whether he is seven or forty, over the card; the album nearer, for the page */
const lastLens = (v: RingS['v'], aspect: number): Omit<ArenaCam, 'rate'> => { const wide = aspect > 1 ? 0.12 : 0; return v === 'album' ? {at: p3(0.04, 1.5, -1.65), look: p3(0.02, 0.93, 0.3), fov: 46} : {at: p3(0.06, 1.55, -1.85 - wide), look: p3(0.02, 0.88, 0.3), fov: 50} }

/** how far each arm is out to the next one, and back with what lies on it */
const outK = (pt: number) => smooth((pt - 0.15) / 0.5), backK = (pt: number) => smooth((pt - 1.22) / 0.4), slideK = (pt: number) => smooth((pt - 0.94) / 0.2)
/** where two palms lie side by side: his who gives, and his who gets it */
function meet(s: RingS, k: number): {g: L3; t: L3} {
  const {order, pos} = s.circle!, a = pos[k]!, b = pos[(k + 1) % order.length]!, d = far(a, b), u = (b.u - a.u) / d, v = (b.v - a.v) / d, m = {u: (a.u + b.u) / 2, v: (a.v + b.v) / 2}, c = far(m, {u: MID.u, v: MID.v - 0.1}) || 1, in1 = Math.min(0.08, c * 0.3)
  m.u += ((MID.u - m.u) / c) * in1; m.v += ((MID.v - 0.1 - m.v) / c) * in1; return {g: p3(m.u - u * 0.065, HOLD.meet, m.v - v * 0.065), t: p3(m.u + u * 0.065, HOLD.meet, m.v + v * 0.065)}
}
const mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
/** the thing before him, at the side it is on */
const holds = (s: RingS, i: number): L3 => { const x = s.side[i]!, hop = s.phase === 'draw' && !s.still && !i && s.line.length < 2 && !s.down && s.quiet > 1.5 ? 0.045 * Math.max(0, Math.sin(((s.quiet - 1.5) % 3) * 9)) * Number((s.quiet - 1.5) % 3 < 0.35) : 0
  return before(s.at[i]!, s.face[i]!, HOLD.side * x, HOLD.out + 0.03 * (1 - Math.abs(x)), HOLD.y + hop) }

function person(s: RingS, i: number): ArenaActor {
  const at = p3(s.at[i]!.u, 0, s.at[i]!.v), face = s.face[i]!, go = s.pace[i]!, g = s.phase === 'draw' || s.phase === 'in' ? gaze(s, i) : -1, inLine = s.line.includes(i), age = s.t - (s.yes[i] ?? -9), has = !!s.held[i], x = s.side[i]!
  const pose: ArenaPose = {speed: go > 0.12 ? go : 0, mood: 'neutral'}, T = holds(s, i), R = (r: number, a: number, y: number) => before(s.at[i]!, face, r, a, y), turnTo = (p: G2) => clamp(wrap(look2(s.at[i]!, p) - face), -1.15, 1.15)
  const mine = (p: L3) => { if (x > 0) pose.reachR = p; else pose.reachL = p; pose.flat = x > 0 ? 'under-r' : 'under-l' }
  const both = () => { pose.reachR = R(HOLD.side * x + 0.07, HOLD.out + 0.02, T.y); pose.reachL = R(HOLD.side * x - 0.07, HOLD.out + 0.02, T.y); pose.flat = 'under' }
  if (has) { if (Math.abs(x) < 0.5) both(); else mine(T) }
  const k = s.circle?.order.indexOf(i) ?? -1
  if (s.phase === 'three' && k >= 0) {
    const {order, hand} = s.circle!, A = meet(s, k).g, B = meet(s, (k + order.length - 1) % order.length).t, o = outK(s.pt), b = backK(s.pt)
    // the hand that gives, and the open one that waits for what the one before him has
    const gives = s.given ? mix(A, R(hand * 0.25, 0.22, 0.9), b) : mix(T, A, o), gets = s.given ? mix(B, holds(s, i), b) : mix(R(-hand * 0.25, 0.22, 0.9), B, o)
    pose.flat = 'under'; if (hand > 0) { pose.reachR = gives; pose.reachL = gets } else { pose.reachL = gives; pose.reachR = gets }
    pose.mood = s.given ? 'surprised' : 'smile'; pose.lookDown = 0.22; pose.lookY = clamp((s.given ? -hand : hand) * -0.4, -0.5, 0.5); return {at, face, pose}
  }
  if (s.phase === 'draw' && i <= s.n && g >= 0 && go < 0.2) {
    const no = s.no?.who === i ? (s.t - s.no.t) / RING.no : -1; pose.lookY = turnTo(s.at[g]!); pose.lookDown = 0.12; pose.mood = age < 0.7 ? 'surprised' : inLine && i ? 'smile' : 'neutral'
    if (has && Math.abs(x) > 0.5) {
      // his other palm is open to what he wants; a no is that hand over his own thing, and one shake of the head
      if (no >= 0 && no < 1) { pose.lookY = clamp(pose.lookY * 0.3 + 0.36 * Math.sin(no * Math.PI * 4), -1.1, 1.1); pose.mood = 'smile'; pose.grip = 0; pose.reachL = R(HOLD.side - 0.13, HOLD.out + 0.01, T.y + 0.16) }
      else { pose.flat = 'under'; pose.reachL = R(-HOLD.side, HOLD.out + (inLine ? 0.06 : 0.02), HOLD.y - (inLine ? 0.02 : 0.06)) }
    }
    if (i === 2 && s.nudge > 0) { pose.lookY = turnTo(s.at[s.nudge]!); pose.mood = 'warm' }
  } else if (s.phase === 'look') {
    const out = i <= s.n && k < 0; pose.lookDown = out ? 0.12 : 0.36; pose.mood = out ? 'neutral' : i === 2 ? 'smile' : 'warm'; if (out) pose.lookY = turnTo(s.at[0]!)
    if (i === 2 && forgot(s) > 0 && forgot(s) !== 2) { pose.lookY = turnTo(s.at[forgot(s)]!); pose.lookDown = 0.05 }
    // his friend's page: he goes to the crate and lays it in its square
    if (s.v === 'album' && !i && s.lay >= 0) { const q = smooth(s.lay / 0.32) * (1 - smooth((s.lay - 0.62) / 0.3)), to = p3(CRATE.u - 0.1, CRATE.y + 0.07, CRATE.v + 0.05); pose.lean = 0.3 * q; pose.grip = 0; if (s.held[0]) { pose.reachR = mix(T, to, q); pose.reachL = null; pose.flat = q > 0.6 ? 'r' : 'under-r' } else { pose.reachR = q > 0.05 ? mix(T, to, q) : null; pose.flat = 'r' } pose.lookDown = 0.4 }
  } else if (s.phase === 'end') {
    const w = ringEnd(s), f = forgot(s), here = go < 0.2
    if (!i) { pose.lookDown = 0.02; pose.mood = s.v === 'album' ? 'smile' : w === 'all' ? 'proud' : w === 'one' ? 'worried' : 'smile'; if (w === 'one' && f >= 0 && s.v !== 'album') pose.lookY = turnTo(s.at[f]!) * 0.6
      if (w === 'few' && s.v !== 'album') { pose.lookDown = 0.2; pose.lookY = -0.2 }
      if (s.v === 'album' && here) { pose.reachR = R(0.215, 0.27, 0.88); pose.reachL = R(-0.215, 0.27, 0.88); pose.flat = 'under'; pose.lookDown = 0.12 } }
    else if (s.v === 'album' && i === 2) { pose.mood = 'surprised'; pose.lookY = 0.5; pose.lookDown = -0.02 }
    else if (w === 'all') { pose.lookDown = i === 2 ? 0 : 0.4; pose.mood = i === 2 ? 'smile' : 'warm'; if (i === 2) pose.lookY = turnTo(s.at[0]!) }
    else { pose.mood = 'neutral'; pose.lookY = turnTo(s.at[0]!); pose.lookDown = i === f ? 0.22 : 0.12 }
  } else if (i > s.n) { pose.lookY = turnTo(MID); pose.lookDown = 0.05 }
  return {at, face, pose}
}
const cast = (s: RingS): (ArenaActor & {who: string})[] => WHO.slice(1).map((who, i) => ({who, ...person(s, i + 1)}))

/** every thing, and whose palm it lies on; for a moment it lies on two */
function lies(s: RingS): Lies[] {
  const out: Lies[] = []
  s.held.forEach((h, i) => { if (!h) return; const x = s.side[i]!, hand = Math.abs(x) < 0.5 ? 'both' as const : x > 0 ? 'r' as const : 'l' as const, k = s.circle?.order.indexOf(i) ?? -1
    if (s.phase === 'three' && k >= 0) { const {order, hand: m} = s.circle!, n = order.length, a = m > 0 ? 'r' as const : 'l' as const, b = m > 0 ? 'l' as const : 'r' as const, from = s.given ? (k + n - 1) % n : k, q = meet(s, from), sl = slideK(s.pt)
      const g = order[from]!, t = order[(from + 1) % n]!, pg = person(s, g).pose, pt = person(s, t).pose, A = (m > 0 ? pg.reachR : pg.reachL) ?? q.g, B = (m > 0 ? pt.reachL : pt.reachR) ?? q.t
      out.push(sl >= 1 ? {k: h.k, id: h.id, who: WHO[t]!, hand: b, to: null, at: B, yaw: s.face[t]!} : {k: h.k, id: h.id, who: WHO[g]!, hand: a, to: sl > 0 ? {who: WHO[t]!, hand: b, k: sl} : null, at: mix(A, B, sl), yaw: s.face[g]! + wrap(s.face[t]! - s.face[g]!) * sl}); return }
    const q = person(s, i).pose, at = hand === 'both' ? holds(s, i) : (hand === 'r' ? q.reachR : q.reachL) ?? holds(s, i); out.push({k: h.k, id: h.id, who: WHO[i]!, hand, to: null, at, yaw: s.face[i]!}) })
  return out
}
/** the line on the ground: from him, by everybody in it, to the thumb or home; falling, it runs back the way it went */
function chalk(s: RingS): G2[] {
  if (s.phase !== 'draw') return []; const l: G2[] = s.line.map(i => ({...MARK[i]!})); if (s.closed) return [...l, {...MARK[0]!}]
  if (s.down && s.finger && far(s.finger, l[l.length - 1]!) > 0.05) l.push({...s.finger}); if (s.fall <= 0) return l.length > 1 ? l : []
  let left = l.slice(1).reduce((a, p, i) => a + far(p, l[i]!), 0) * (1 - s.fall); const out = [l[0]!]; for (let i = 1; i < l.length && left > 0; i++) { const d = far(l[i]!, l[i - 1]!), k = Math.min(1, left / (d || 1)); out.push({u: lerp(l[i - 1]!.u, l[i]!.u, k), v: lerp(l[i - 1]!.v, l[i]!.v, k)}); left -= d } return out.length > 1 ? out : []
}
function scene(s: RingS): RingScene {
  const on = s.phase === 'draw' || s.phase === 'in', w = s.down && s.tip && !s.asked ? under(s, s.tip, null) : -1, eyes: {at: G2; yaw: number; k: number}[] = []
  // who looks at whose lies on the ground as chalk, at every level: from the toes to that one
  if (on) for (let i = 0; i <= s.n; i++) if (far(s.at[i]!, PLACE[i]!) < 0.3) for (const g of s.wants[i]!) { const a = PLACE[i]!, b = PLACE[g]!, d = far(a, b); eyes.push({at: {u: a.u + ((b.u - a.u) / d) * 0.36, v: a.v + ((b.v - a.v) / d) * 0.36}, yaw: look2(a, b), k: gaze(s, i) === g ? 1 : 0.55}) }
  return {k: 'ring', v: s.v, phase: s.phase, marks: on ? MARK.slice(0, s.n + 1).map((at, i) => ({at, on: s.closed || s.line.includes(i), pick: s.btn && s.pick === i, ask: w === i ? clamp(s.rest / RING.rest) : 0, home: !i})) : [], eyes, line: chalk(s), closed: s.closed, things: lies(s), page: s.stuck, book: s.v !== 'album' ? 'none' : s.phase === 'end' && s.pace[0]! < 0.2 ? 'held' : 'crate', feet: s.at, still: s.still, seed: s.seed}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: RingS): FilmShot[] {
  const c = ringCam(s, s.aspect), tall = s.aspect < 1
  return [
    // along the palms: what his friend has, and past it to what she has
    shot(1.9, [p3(0.55, 1.5, -1.15), p3(0.7, 0.98, 0.7), tall ? 48 : 32], [p3(0.42, 1.5, -1.35), p3(0.6, 1.0, 0.8), tall ? 50 : 34], 'step'),
    // from the side, all of them: nobody looks at his own
    shot(1.9, [p3(-2.35, 1.75, -1.35), p3(-0.1, 0.92, 0.75), tall ? 60 : 38], [p3(-2.2, 1.7, -1.45), p3(-0.1, 0.92, 0.75), tall ? 58 : 37], 'flap'),
    shot(1.7, [p3(0.1, 2.4, -4.4), p3(0, 0.7, 1.2), tall ? 50 : 36], [c.at, c.look, c.fov], 'step'),
  ]
}
function exit(s: RingS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, w = ringEnd(s), l = lastLens(s.v, s.aspect), k = good && w === 'few' ? 'one' : w
  if (s.v === 'album') return [shot(6, [p3(h.u + 0.18, 1.5, l.at.v - 0.1), p3(h.u + 0.1, 0.93, h.v), l.fov], [p3(h.u + 0.06, 1.47, l.at.v + 0.06), p3(h.u + (tall ? 0.06 : 0.12), 0.93, h.v), l.fov])]
  // all: him in front of everybody. One: the two of them, an arm's length apart. A few: him alone in front, from the other side, and their eyes behind him
  return k === 'all' ? [shot(6, [p3(h.u + 0.1, 1.6, h.v - 2.4), p3(h.u + 0.02, 0.88, h.v), 50], [p3(h.u + 0.04, 1.55, h.v - 2.12), p3(h.u + 0.02, 0.88, h.v), 50])]
    : k === 'one' ? [shot(6, [p3(h.u + 0.4, 1.5, h.v - 2.5), p3(h.u + 0.29, 0.86, h.v + 0.1), 50], [p3(h.u + 0.32, 1.48, h.v - 2.32), p3(h.u + 0.29, 0.87, h.v + 0.1), 50])]
      : [shot(6, [p3(h.u - 0.62, 1.48, h.v - 2.25), p3(h.u + 0.12, 0.88, h.v), 49], [p3(h.u - 0.5, 1.46, h.v - 2.05), p3(h.u + 0.12, 0.88, h.v), 49])]
}

const K = 'story.act3d.ring', A = `story.act.${RING_ID}`
const WORDS: PlugWords = {
  [`${A}.title`]: 'The ring', [`${A}.title.album`]: 'One square short',
  [`${A}.cut.1`]: 'Everyone brought something', [`${A}.cut.2`]: 'Everyone wants another’s', [`${A}.cut.3`]: 'Nobody lets go first',
  [`${A}.cut.1.album`]: 'Somebody has the sticker', [`${A}.cut.2.album`]: 'But not for your doubles', [`${A}.cut.3.album`]: 'So it goes round',
  [`${A}.story.all`]: 'Nobody went home with what he brought.', [`${A}.story.one`]: 'One pair of hands never swapped.', [`${A}.story.few`]: 'You got yours. They’re still looking.', [`${A}.story.none`]: 'Everyone took his own thing back.',
  [`${A}.story.all.album`]: 'Three in. One square still laughs at you.', [`${A}.story.one.album`]: 'The page fills up. Somebody was left out.', [`${A}.story.few.album`]: 'The page fills up. They’re still looking.',
  [`story.act3d.do.${RING_ID}`]: 'One ring of swaps, and nobody left out', [`story.act3d.do.${RING_ID}.album`]: 'Swap all round, till the sticker is yours',
  'story.act3d.how.ring': 'Draw from you to whoever looks at yours, on and on, and home.', 'story.act3d.how.ring.album': 'Draw from you to whoever looks at yours, on and on, and home.',
  'story.act3d.tap.ring': 'Draw it for me', 'story.act3d.score.ring': 'swapped', 'story.act3d.stat.ring': 'In the ring: {n} of {of}',
  [`${K}.goal.draw`]: 'Who’s looking at yours?', [`${K}.goal.on`]: 'And who wants that one?', [`${K}.goal.back`]: 'And what does that one want?', [`${K}.goal.home`]: 'It can close now. Is that everyone?', [`${K}.goal.go`]: 'Let go', [`${K}.goal.three`]: 'On three', [`${K}.goal.left`]: 'Anyone left out?',
  [`${K}.hint`]: 'Watch their eyes, not their hands.',
  [`${K}.say.start`]: '“Nobody gives first. So everybody at once.”', [`${K}.say.album`]: '“Doubles for them. The sticker for us.”', [`${K}.say.more`]: '“Wait! Me too!”', [`${K}.say.three`]: '“One, two, three!”',
  [`${K}.say.him`]: '“And him?”', [`${K}.say.her`]: '“And her?”', [`${K}.say.me`]: '“Hey! And me?”', [`${K}.say.all`]: '“Look at that. All of us.”', [`${K}.say.in`]: '“It’s in. Next!”', [`${K}.say.last`]: '“And one more to go.”', [`${K}.say.wall`]: '“That boy there. Look what he’s holding.”',
  [`${K}.ctl.who`]: 'Who’s looking?', [`${K}.ctl.to`]: 'Draw to there', [`${K}.ctl.back`]: 'Back one', [`${K}.ctl.go`]: 'Let go!',
  'story.act.cue.ring-draw': 'Go to whoever looks at yours, and stop there', 'story.act.cue.ring-no': 'Those eyes are somewhere else', 'story.act.cue.ring-early': 'It isn’t closed yet', 'story.act.cue.ring-dead': 'No way on from here. Go back one', 'story.act.cue.ring-go': 'Let go', 'story.act.cue.ring-eyes': 'Watch their eyes, not their hands',
}
function say(s: RingS): {key: string; who: string} | null {
  if (s.phase === 'end' && s.pt > 0.7) { if (s.v === 'album') return {key: `${K}.say.wall`, who: 'mate'}; const w = ringEnd(s), f = forgot(s); return w === 'all' ? {key: `${K}.say.all`, who: 'mate'} : f === 2 ? {key: `${K}.say.me`, who: 'mate'} : {key: `${K}.say.${HER.has(f) ? 'her' : 'him'}`, who: 'mate'} }
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: s.said.who} : null
}
const goal = (s: RingS): string => (s.phase === 'draw' || s.phase === 'in' ? (s.closed ? 'go' : s.line.length < 2 ? 'draw' : closes(s.wants, s.line, s.dir) ? 'home' : s.dir > 0 ? 'on' : 'back') : s.phase === 'walk' || s.phase === 'three' ? 'three' : 'left')

export const RING_PLUG = plug<RingS>({
  id: RING_ID, kind: 'ring', home: 'school', family: 'hands', calm: true, track: 'street-match-point', demo: 1e9, words: WORDS,
  // (a finger that was taken away asked nobody and let nobody go: the line lies there until he comes back to it)
  cancel: s => { s.down = false; s.finger = s.tip = null; s.rest = s.shut = 0; s.asked = false; s.keep = 1e9; s.fall = 0 },
  guide: ['Draw the ring', 'Draw from you to whoever looks at yours, on and on, and home.', 'Rest on somebody to ask. Only one who’s looking stays in the line; a no costs nothing. Slide back to undo. There’s a short way home, and a way round by everybody.'],
  controls: [{id: 'who', label: `${K}.ctl.who`, keys: [' ', 'ArrowRight', 'd']}, {id: 'to', label: `${K}.ctl.to`, keys: ['Enter', 'ArrowUp', 'w']}, {id: 'back', label: `${K}.ctl.back`, keys: ['Backspace', 'ArrowLeft', 'a']}, {id: 'go', label: `${K}.ctl.go`, keys: ['Enter', ' ', 'ArrowDown']}],
  shows: (s, id) => s.phase === 'draw' && (id === 'go' ? s.closed : id === 'back' ? s.line.length > 1 && !s.closed : !s.closed),
  press, value: () => null,
  cue: (s, L) => s.phase !== 'draw' || s.auto !== null ? {line: ''} : s.closed ? {line: L('ring-go'), hot: true} : s.no ? {line: L('ring-no')} : s.t - s.early < 1.8 ? {line: L('ring-early')} : s.t - s.dead < 4 ? {line: L('ring-dead')} : s.quiet > RING.hint ? {line: L('ring-eyes')} : !s.round && s.line.length < 2 && !s.down ? {line: L('ring-draw')} : {line: ''},
  count: () => null,
  stat: s => ({key: 'story.act3d.stat.ring', vars: {n: String(s.swaps), of: String(s.of)}}),
  none: s => !s.out.length, entry, exit, air: () => null, under: s => s.aspect > 1,
  def: {
    kind: 'ring', start, step, input, tap, stars: ringStars,
    // (the two older flags are still read by the memories of the last square: the same words as before)
    result: s => resultOf(ringStars(s), s.phase !== 'end' ? {} : {'act:ring:end': ringEnd(s), 'script:F06:audit': s.swaps, 'script:F08:paste': ringEnd(s) === 'all' ? 'straight' : 'crooked'}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}), say, meter: s => clamp((s.closed || s.phase !== 'draw' ? s.line.length : s.line.length - 1 + 0.001) / (s.n + 1)),
    plane: () => ({n: p3(0, 1, 0), d: 0}), scene, hero: s => person(s, 0), cast: s => cast(s), cam: (s, a) => ringCam(s, a), score: s => s.swaps, clock: () => 16 * 60,
  },
})
