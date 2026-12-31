/**
 * LIFE · the acts in the street — NOT A COIN MORE (`coin-count`; spec and court of 31.12.2026). An old tin full of coins, and in
 * front of it a row of empty circles. He tips the tin with both hands and the coins come out one after another: the finger does
 * not set how far it leans, it sets how FAST they come, and a finger held still goes on pouring. So the game is to stop.
 *
 *   pour    a coin comes to the lip, leans over, and may still be taken back; past its own weight it goes. Circles are filled in
 *           order, one note each, and the scale ends on the last one. What comes after that is one too many
 *   gather  whoever stands with him sweeps the ones too many back into the tin. After three in one pour the tin is wedged by
 *           itself: a wild first slide is a joke, and the round goes on
 *   find    between two rows something falls out that was never money
 *   end     exact, near, a heap all over the counter, or short
 *
 * Who asks for it: `batteries` (six years old, the kiosk, two rows with a battery at the end of each), `one` (the one coin he owes:
 * alone, out of a full tin, best of three), `window` (all he has against the six circles: there are never too many, what counts is
 * that each lies down by itself), and with no name at all `fund`: a table, a tin, a mate, any age, and no word about what for.
 * No clock; nobody shakes the tin. Pure and deterministic; `rush-render/acts/tin.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const TIN_ID = 'coin-count'
export type TinWay = 'batteries' | 'one' | 'window' | 'fund'
type Phase = 'pour' | 'gather' | 'find' | 'end'
export type TinEnd = 'exact' | 'near' | 'heap' | 'short'
export const FINDS = ['button', 'marble', 'cap', 'whistle', 'wrapper'] as const
export type Find = (typeof FINDS)[number]

export const TIN = {/** circles in the first and in the second row, by level (and some more by the seed) */ first: [3, 4, 4], second: [4, 5, 5], /** coins in the tin over what the circles take */ spare: 6,
  /** how far he slides, in widths of an upright glass: to the lip, and from there to as fast as it goes */ lip: 0.09, run: 0.22,
  /** seconds from one coin to the next: barely over, and all the way over */ slow: [1.05, 0.95, 0.85], fast: [0.3, 0.28, 0.26],
  /** how far a coin is on its way when it is seen, and when it cannot be taken back */ peek: 0.35, gone: [0.8, 0.76, 0.72],
  /** seconds: a coin's way to its circle; quiet, and the tin upright, before a row counts as done; too many in one pour before the tin is wedged */ roll: 0.36, quiet: 0.45, upright: 0.55, wedge: 3,
  /** degrees the tin leans when it is full, and when there is nearly nothing in it; and how much further for speed */ full: 38, empty: 72, more: 13,
  /** the toffee: held over so long, two knocks, and then a breath before the next one comes */ hold: 0.35, knocks: 0.95, grace: [0.7, 0.55, 0.45],
  /** `window`: poured faster than this it does not lie down */ flat: 0.5, tries: 3, gather: 0.75, back: 1.55, find: 2.5, end: 2.6, /** he is told again what the hand does */ rest: 7, /** a finger that never came up between two rows */ stale: 3, tap: 0.42} as const

/* ─── the counter, or the table ─── */
/** how high it is, what he stands on, how big everything on it is, and where the tin stands */
export const PLACE: Readonly<Record<TinWay, {top: number; step: number; z: number; tu: number; tv: number; r: number; h: number}>> = {
  batteries: {top: 1.04, step: 0.25, z: 1, tu: 0.05, tv: 0.3, r: 0.055, h: 0.075}, one: {top: 1.04, step: 0.125, z: 1, tu: 0.05, tv: 0.3, r: 0.055, h: 0.075}, window: {top: 1.04, step: 0.125, z: 1, tu: 0.05, tv: 0.3, r: 0.055, h: 0.075},
  fund: {top: 1, step: 0, z: 1.2, tu: 0.03, tv: 0.33, r: 0.07, h: 0.095}}
export const COIN = {r: 0.024, h: 0.0045}
const PITCH = 0.056, LINE = 0.062
/** a long row is laid in two lines */
const per = (n: number): number => (n > 5 ? Math.ceil(n / 2) : n)
const lineOf = (rows: readonly number[], row: number): number => rows.slice(0, row).reduce((k, n) => k + (n > 5 ? 2 : 1), 0)
/** the middle of a circle, on the counter */
export function circleAt(v: TinWay, rows: readonly number[], row: number, i: number): L3 {
  const P = PLACE[v]; if (v === 'one') return p3(-0.05, P.top, 0.47); if (v === 'window') return p3(0.085 - i * 0.053, P.top, 0.46)
  const n = rows[row]!, w = per(n); return p3(0.085 - (i % w) * PITCH * P.z, P.top, (v === 'fund' ? 0.462 : 0.41) + (lineOf(rows, row) + Math.floor(i / w)) * LINE * P.z)
}
/** what waits at the end of a row */
export const batteryAt = (rows: readonly number[], row: number): L3 => { const n = rows[row]!, a = circleAt('batteries', rows, row, 0); return p3(0.085 - per(n) * PITCH - 0.004, a.y, a.v + (n > 5 ? LINE / 2 : 0)) }
/** where the ones too many come to lie, near the hand that sweeps them */
const OVER: Readonly<Record<'kiosk' | 'mate', readonly L3[]>> = {kiosk: [p3(-0.25, 0, 0.5), p3(-0.285, 0, 0.42), p3(-0.255, 0, 0.58)], mate: [p3(-0.27, 0, 0.44), p3(-0.31, 0, 0.36), p3(-0.29, 0, 0.52)]}
const FIND_AT: Readonly<Record<'kiosk' | 'mate', L3>> = {kiosk: p3(-0.26, 0, 0.5), mate: p3(-0.29, 0, 0.42)}

export type Coin = {id: number; /** its way: into a circle, too many, stopped and slid back (`window`), swept back into the tin */ way: 'in' | 'over' | 'stop' | 'back'; from: L3; to: L3; t0: number; for: number; row: number; spot: number}
export type TinS = Act3dState & {kind: 'tin'; aspect: number; v: TinWay; phase: Phase; pt: number; still: boolean
  rows: number[]; row: number; /** coins on the circles of this row, too many in this pour, too many in all */ n: number; extra: number; extras: number; left: number; full: number; coins: Coin[]; ids: number
  /** `one`: how many goes went wrong; `window`: how many he owns, and how many lay down by themselves */ missed: number; own: number; flat: number
  /** the front coin's way to the edge (0 … 1), how far the tin leans (degrees), and how fast it pours (null: it does not) */ p: number; tilt: number; k: number | null
  down: boolean; x0: number; x: number; fac: number; btn: 'tip' | 'more' | null; auto: 'gift' | 'tap' | null; stale: number; touched: boolean
  jam: 'no' | 'stuck' | 'free'; over: number; knock: number | null; grace: number; wedged: boolean; quiet: number; up: number; rest: number
  find: Find; found: boolean; said: {key: string; t: number; for: number} | null}
export type TinScene = {k: 'tin'; v: TinWay; phase: Phase; pt: number; rows: readonly number[]; row: number; n: number; coins: readonly (Coin & {at: L3; /** 1: lies flat; 0: on its edge */ lie: number; turn: number})[]; left: number; full: number; tilt: number; p: number
  jam: TinS['jam']; knock: number | null; find: Find; /** where the find is, or null */ thing: L3 | null; inHand: boolean; toffee: L3 | null; end: TinEnd | null; still: boolean; done: boolean; seed: number}

function p3(u: number, y: number, v: number): L3 { return {u, y, v} }
const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d), mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
export const goneOf = (s: Pick<TinS, 'lv'>): number => lv(TIN.gone, s.lv)
const mateIs = (v: TinWay): 'mate' | 'kiosk' => (v === 'fund' ? 'mate' : 'kiosk')
/** how far it must lean for a coin to come: more, the less there is in it */
export const lipOf = (s: Pick<TinS, 'left' | 'full'>): number => lerp(TIN.full, TIN.empty, 1 - s.left / s.full)
/** a point of the tin (from its middle along u, over its floor, and towards v), as it leans over the rim it stands on */
export function tinAt(v: TinWay, tilt: number, lu: number, h: number, dv = 0): L3 { const P = PLACE[v], a = lu + P.r, t = (tilt * Math.PI) / 180, c = Math.cos(t), n = Math.sin(t); return p3(P.tu - P.r + a * c - h * n, P.top + a * n + h * c, P.tv + dv) }

function start(o: {act: TinS['act']; seed: number; level: number; v?: string; still?: boolean}): TinS {
  const r = seeded(o.seed * 41 + 17), v: TinWay = o.v === 'batteries' || o.v === 'one' || o.v === 'window' ? o.v : 'fund', L = o.level
  const own = v === 'window' ? 3 + Math.floor(r() * 4) : 0, a = lv(TIN.first, L) + (L > 0 && r() < 0.5 ? 1 : 0), b = lv(TIN.second, L) + Math.floor(r() * (L > 0 ? 4 : 2))
  const rows = v === 'one' ? [1] : v === 'window' ? [6] : L > 0 ? [a, b, 1] : [a, b], full = v === 'window' ? own : v === 'one' ? 14 : rows.reduce((x, y) => x + y, 0) + TIN.spare
  return {act: o.act, kind: 'tin', t: 0, done: false, lv: L, limit: 1e9, assist: false, fx: [], seed: o.seed, aspect: 0.46, v, phase: 'pour', pt: 0, still: !!o.still, rows, row: 0, n: 0, extra: 0, extras: 0, left: full, full, coins: [], ids: 0, missed: 0, own, flat: 0,
    p: 0, tilt: 0, k: null, down: false, x0: 0, x: 0, fac: 1, btn: null, auto: null, stale: 0, touched: false, jam: 'no', over: 0, knock: null, grace: 0, wedged: false, quiet: 0, up: 0, rest: 0, find: FINDS[Math.floor(r() * FINDS.length)]!, found: false, said: {key: `${v}.start`, t: 0.3, for: 3}}
}

/* ─── what the hand does ─── */
const say1 = (s: TinS, key: string, sec = 2.4, after = 0) => { s.said = {key, t: s.t + after, for: sec} }
/** how far his finger is from where it came down, in ways to the lip (1: at the lip) and over it (0 … 1) */
function slid(s: TinS): {a: number; k: number | null} { const S = s.aspect > 1 ? 2 : 1, d = ((s.x - s.x0) * S) / s.fac; return {a: clamp(d / TIN.lip), k: d < TIN.lip ? null : clamp((d - TIN.lip) / TIN.run)} }
/** what is asked of the tin now: how far towards the lip, and how fast over it */
function asked(s: TinS): {a: number; k: number | null} {
  if (s.phase !== 'pour' || s.wedged) return {a: 0, k: null}
  if (s.auto) return {a: 1, k: 0}
  if (s.stale > 0) return {a: 0, k: null}
  return s.btn ? {a: 1, k: s.btn === 'more' ? 0.55 : 0} : s.down ? slid(s) : {a: 0, k: null}
}
function input(s: TinS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.down = false; return [] }
  if (i.k === 'down') {
    s.down = true; s.touched = true; s.auto = s.btn = null; s.stale = 0; s.rest = 0; s.x0 = s.x = i.p.x
    // (a thumb that comes down near the edge has less glass before it, and is asked for less)
    const need = (TIN.lip + TIN.run) / (s.aspect > 1 ? 2 : 1); s.fac = i.p.x > 0.65 ? clamp((1 - i.p.x) / need, 0.5, 1) : 1; return []
  }
  if (!s.down) return []
  // (back past where he began, he begins there: the way to the lip is never longer than it was)
  s.x = i.p.x; s.x0 = Math.min(s.x0, s.x); s.rest = 0
  if (i.k === 'up') { s.down = false; s.stale = 0 } else if (s.stale > 0 && slid(s).a < 0.6) s.stale = 0
  return []
}
/** the way without a hand: one coin a press. It does not stop by itself when the row is full */
function tap(s: TinS): ActCue[] { if (s.done || s.phase !== 'pour' || s.wedged || s.auto === 'tap') return []; s.assist = s.touched = true; s.down = false; s.btn = null; s.stale = s.rest = 0; s.auto = 'tap'; return [] }
function press(s: TinS, id: string, on: boolean): ActCue[] {
  if (!on) { if (s.btn === id) { s.btn = null; s.stale = 0 } return [] }
  if (s.done || s.phase === 'end' || (id !== 'tip' && id !== 'more')) return []; s.touched = true; s.down = false; s.auto = null; s.stale = s.rest = 0; s.btn = id; return []
}
/** a finger the system took away: the coin on the edge goes back in, whatever its weight says */
function cancel(s: TinS): void { if (s.down || s.btn) s.p = Math.min(s.p, goneOf(s) - 0.01); s.down = false; s.btn = null; s.stale = 0 }

/** one goes over the lip */
function drop(s: TinS, k: number): ActCue[] {
  const from = tinAt(s.v, s.tilt, -PLACE[s.v].r, PLACE[s.v].h); s.left--; s.p = 0; s.quiet = 0; s.auto = null; const id = s.ids++, base = {id, from, t0: s.t, row: s.row}
  if (s.n < s.rows[s.row]!) {
    const to = circleAt(s.v, s.rows, s.row, s.n), rolls = s.v === 'window' && k > TIN.flat; if (s.v === 'window' && !rolls) s.flat++
    s.coins.push({...base, way: rolls ? 'stop' : 'in', to, for: rolls ? 1.15 : TIN.roll, spot: s.n}); s.n++
    if (rolls && s.said?.key !== 'window.soft') say1(s, 'window.soft', 2.2, 0.5)
    // the toffee: two before the end of the second row, once in a life of this tin
    if (s.lv > 0 && (s.v === 'batteries' || s.v === 'fund') && s.row === 1 && s.jam === 'no' && s.n === s.rows[1]! - 2) { s.jam = 'stuck'; s.over = 0; say1(s, 'stuck', 3, 0.3) }
    return []
  }
  const o = OVER[mateIs(s.v)][s.extra]!; s.coins.push({...base, way: 'over', to: p3(o.u, PLACE[s.v].top, o.v), for: TIN.roll + 0.22, spot: -1}); s.extra++; s.extras++
  if (s.extra >= TIN.wedge) { s.wedged = true; say1(s, 'whoa', 2.6, 0.1) } return []
}
/** what a coin says when it comes to rest */
const lands = (s: TinS, c: Coin): ActCue[] => (c.way === 'back' ? [] : c.way === 'over' ? ['bounce'] : [`note-${s.v === 'one' ? 8 : s.v === 'window' ? c.spot + 1 : 8 - s.rows[c.row]! + c.spot + 1}` as ActCue])
const to = (s: TinS, phase: Phase) => { s.phase = phase; s.pt = 0; s.p = 0; s.k = null; s.auto = null; s.quiet = s.up = 0 }
/** the row is over: what was too many goes back in (and with one coin asked for, the one as well) */
function closes(s: TinS): ActCue[] {
  const bad = s.extra > 0, back = s.coins.filter(c => c.way === 'over' || (s.v === 'one' && bad)); to(s, 'gather'); s.wedged = false
  back.forEach((c, i) => { Object.assign(c, {way: 'back', from: {...c.to}, to: tinAt(s.v, 0, 0, PLACE[s.v].h), t0: s.t + 0.2 + i * 0.11, for: 0.95}) })
  if (bad && s.extra < TIN.wedge) say1(s, s.v === 'one' ? 'one.again' : 'over', 2.2)
  return back.length ? ['coins'] : ['mat']
}
/** and what comes after it */
function onward(s: TinS): ActCue[] {
  s.left += s.coins.filter(c => c.way === 'back').length; s.coins = s.coins.filter(c => c.way !== 'back'); const bad = s.extra > 0; s.extra = 0
  if (s.v === 'one' && bad && ++s.missed < TIN.tries) { s.n = 0; row(s); return [] }
  if (s.row === s.rows.length - 1) { ends(s); return endOf(s) === 'heap' ? ['coins'] : ['objective'] }
  if (s.row === 0) { to(s, 'find'); s.found = true; say1(s, `find.${s.find}`, 2.6, 0.35); return ['bounce'] }
  s.row++; s.n = 0; row(s); return []
}
const row = (s: TinS) => { to(s, 'pour'); s.rest = 0; if (s.btn || (s.down && slid(s).a >= 0.6)) s.stale = TIN.stale; if (s.v !== 'one' && s.row === 2) say1(s, 'last', 2.4) }
const ends = (s: TinS) => { to(s, 'end'); s.down = false; s.btn = null; say1(s, `end.${endOf(s)}`, 9, 0.35) }

function step(s: TinS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], t = s.t; s.t += dt; s.pt += dt; s.quiet += dt; if (s.said && s.t - s.said.t > s.said.for) s.said = null
  for (const c of s.coins) if (t - c.t0 < c.for && s.t - c.t0 >= c.for) ev.push(...lands(s, c))
  const moving = s.coins.some(c => s.t - c.t0 < c.for)
  if (s.phase === 'pour') {
    // the first one comes by itself: this is what the tin does (with one asked for, that one is his own)
    if (s.v !== 'one' && !s.touched && !s.ids && !s.auto && s.pt >= 1) s.auto = 'gift'
    if (s.stale > 0) s.stale = Math.max(0, s.stale - dt)
    const q = asked(s), lip = lipOf(s), G = goneOf(s), going = s.p >= G
    s.tilt = near(s.tilt, s.left <= 0 ? lip * q.a : q.k !== null ? lip + TIN.more * q.k : going ? lip : lip * 0.94 * q.a, dt * 260); const over = q.k !== null && s.tilt >= lip - 1.5; s.k = over ? q.k : null
    if (s.jam === 'stuck') {
      s.p = 0; if (over && s.knock === null) { s.over += dt; if (s.over >= TIN.hold) s.knock = 0 }
      if (s.knock !== null) { const w = s.knock; s.knock += dt; for (const at of [0.12, 0.62]) if (w < at && s.knock >= at) ev.push('mat'); if (s.knock >= TIN.knocks) { s.jam = 'free'; s.knock = null; s.grace = lv(TIN.grace, s.lv); ev.push('page') } }
    } else if (s.grace > 0) s.grace -= dt
    else if (s.left > 0 && !s.wedged) {
      const was = s.p
      if (over || going) s.p += dt / (s.auto ? TIN.tap : over ? lerp(lv(TIN.slow, s.lv), lv(TIN.fast, s.lv), q.k!) : 0.8)
      else if (s.p > 0) { s.p = Math.max(0, s.p - dt / 0.35); if (was > TIN.peek && s.p <= TIN.peek) ev.push('tick') }
      if (s.p >= 1) ev.push(...drop(s, q.k ?? 0))
    }
    s.up = q.a < 0.5 ? s.up + dt : 0; s.rest = s.down || s.btn || s.auto || moving ? 0 : s.rest + dt
    if (s.rest >= TIN.rest && s.rest - dt < TIN.rest && s.touched && s.v !== 'window') say1(s, s.n === s.rows[s.row]! - 1 ? 'more' : 'idle')
    // a full row is done when nothing comes any more; in front of the window, when there is nothing left
    const still = !moving && s.quiet >= TIN.quiet
    if (s.v === 'window') { if (s.left <= 0 && still) { ends(s); ev.push(s.own === 6 ? 'objective' : 'mat') } } else if (s.n >= s.rows[s.row]! && still && !s.coins.some(c => s.t - c.t0 < c.for) && (s.wedged || (s.p < G && !s.auto && (s.up >= TIN.upright || (q.k === null && s.quiet > 1.6))))) ev.push(...closes(s))
  } else {
    s.tilt = near(s.tilt, 0, dt * 260)
    if (s.phase === 'gather') { const back = s.coins.some(c => c.way === 'back'); if (back && s.pt >= 0.95 && s.pt - dt < 0.95) ev.push('coins'); if (s.pt >= (back ? TIN.back : TIN.gather)) ev.push(...onward(s)) }
    else if (s.phase === 'find') { if (s.pt >= TIN.find) { s.row++; s.n = 0; row(s) } }
    else if (s.pt >= TIN.end) { s.done = true; ev.push('reveal') }
  }
  return ev
}

/* ─── what became of it ─── */
export const endOf = (s: Pick<TinS, 'v' | 'own' | 'extras' | 'missed'>): TinEnd => (s.v === 'window' ? (s.own >= 6 ? 'exact' : 'short') : s.extras >= TIN.wedge && (s.v !== 'one' || s.missed >= TIN.tries) ? 'heap' : s.v === 'one' ? (s.missed >= TIN.tries ? 'near' : 'exact') : s.extras ? 'near' : 'exact')
export const tinStars = (s: TinS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : s.v === 'window' ? (s.flat >= s.own ? 3 : s.flat * 2 >= s.own ? 2 : 1) : s.v === 'one' ? Math.max(1, 3 - s.missed) : !s.extras ? 3 : s.extras < TIN.wedge ? 2 : 1) as Stars)
/** circles with a coin on them, of all there were */
export const filled = (s: Pick<TinS, 'rows' | 'row' | 'n'>): {n: number; of: number} => ({n: s.rows.slice(0, s.row).reduce((a, b) => a + b, 0) + s.n, of: s.rows.reduce((a, b) => a + b, 0)})

/* ─── the picture ─── */
/** from the other side of the counter: his whole face over the tin, and the row in front of him. Something fell out: it is seen near, and then the lens goes back for the two who look at it, as it does when all is poured (he comes closer then, and nobody so near the lens is drawn) */
export function tinCam(s: Pick<TinS, 'v' | 'phase'> & {pt?: number}, aspect: number): ArenaCam {
  const tall = aspect < 1, f = s.v === 'fund', find = s.phase === 'end' || (s.phase === 'find' && (s.pt ?? 0) > 0.8)
  if (f) return tall ? {at: p3(-0.23, 2.02, 2.0), look: p3(-0.23, 1.03, 0.1), fov: 56, rate: 5} : {at: p3(-0.27, 1.95, 2.0), look: p3(-0.27, 1.16, 0.15), fov: 46, rate: 5}
  return tall ? (find ? {at: p3(-0.45, 1.85, 2.5), look: p3(-0.45, 1.12, 0.2), fov: 62, rate: 5} : {at: p3(-0.09, 1.94, 1.27), look: p3(-0.09, 1.06, 0.3), fov: 57, rate: 5}) : {at: p3(-0.3, 1.88, 1.85), look: p3(-0.3, 1.2, 0.25), fov: 44, rate: 5}
}
/** where a coin is, how flat it lies, and how far it has turned */
export function coinAt(s: Pick<TinS, 't' | 'v'>, c: Coin): {at: L3; lie: number; turn: number} {
  const top = PLACE[s.v].top, a = s.t - c.t0, k = clamp(a / c.for), h = COIN.r * PLACE[s.v].z
  if (k >= 1) return {at: c.to, lie: 1, turn: 0}
  if (c.way === 'back') { // along the counter to the palm, and from there in an arc into the tin
    if (a < 0) return {at: c.from, lie: 1, turn: 0}
    const palm = p3(s.v === 'fund' ? -0.33 : -0.32, top, c.from.v); if (k < 0.45) return {at: mix(c.from, palm, smooth(k / 0.45)), lie: 1, turn: 0}
    const q = (k - 0.45) / 0.55, m = mix(palm, c.to, q); return {at: p3(m.u, m.y + 0.17 * 4 * q * (1 - q), m.v), lie: 0.5 + 0.5 * Math.cos(q * 9), turn: q * 9} }
  const stop = OVER.kiosk[2]!, legs = c.way === 'stop' ? [[0, 0.42, c.from, p3(stop.u, top, stop.v)], [0.62, 1, p3(stop.u, top, stop.v), c.to]] as const : [[0, 1, c.from, c.to]] as const, l = legs.find(x => k <= x[1]) ?? legs[legs.length - 1]!, q = clamp((k - l[0]) / (l[1] - l[0])), m = mix(l[2], l[3], 1 - (1 - q) * (1 - q)), first = l[0] === 0
  // off the lip onto its edge, along the wood, and down on its side with a little shiver
  const lie = first && c.way !== 'stop' ? smooth((q - 0.7) / 0.3) : first ? smooth((q - 0.85) / 0.15) : 1, base = first ? lerp(l[2].y, top + h * (1 - lie), smooth(q * 3)) : top
  return {at: p3(m.u, base + (c.way === 'over' && q > 0.45 && q < 0.8 ? 0.03 * Math.sin(((q - 0.45) / 0.35) * Math.PI) : 0), m.v), lie, turn: q * 14}
}
const toward = (a: {u: number; v: number}, b: {u: number; v: number}): number => Math.atan2(-(b.u - a.u), b.v - a.v)
/** both hands on the tin: the far one under its side, his other one on the side that is his own; it leans over the rim it stands on */
export const tinHands = (v: TinWay, tilt: number): {r: L3; l: L3} => { const P = PLACE[v]; return {r: tinAt(v, tilt, P.r + 0.012, P.h * 0.5, -0.012), l: tinAt(v, tilt, -P.r * 0.35, P.h * 0.42, -P.r - 0.012)} }
/** where his fists are when he has a battery in each */
export const FISTS: readonly [L3, L3] = [p3(-0.12, 1.04 + 0.045, 0.27), p3(0.12, 1.04 + 0.045, 0.27)]

function hero(s: TinS, film = false): ArenaActor {
  const P = PLACE[s.v], at = p3(0, P.step, 0), eyes = s.p > TIN.peek ? 0.05 : 0
  const h = tinHands(s.v, s.tilt), on: ArenaPose = {speed: 0, lookDown: film && !s.touched ? 0.05 : 0.34 + eyes, reachR: h.r, reachL: h.l, grip: 0.7, lean: 0.03}
  if (s.phase === 'end') {
    const e = endOf(s), k = smooth((s.pt - 0.1) / 0.5), y = P.top + 0.012, flat = (l: L3, r: L3): Partial<ArenaPose> => ({reachL: mix(h.l, l, k), reachR: mix(h.r, r, k), ...(k > 0.6 ? {flat: true} : {}), grip: 1 - k})
    const base = {speed: 0, lookDown: 0.06, lookY: 0.32 * k, lean: 0.03}
    if (e === 'short') { const i = Math.min(s.n, 5), c = circleAt(s.v, s.rows, 0, i); return {at, face: 0, pose: {...base, mood: 'worried', lookDown: 0.2, reachR: tinHands(s.v, 0).r, reachL: mix(h.l, p3(c.u + 0.012, P.top + 0.012, c.v - 0.034), k), grip: 0.7, ...(k > 0.6 ? {tip: 'l' as const} : {})}} }
    if (e === 'exact' && s.v === 'batteries') return {at, face: 0, pose: {...base, mood: 'proud', joy: 0.5, reachL: mix(h.l, FISTS[0], k), reachR: mix(h.r, FISTS[1], k), grip: 1}}
    if (e === 'exact') return {at, face: 0, pose: {...base, mood: 'proud', joy: 0.4, ...flat(p3(-0.13, y, 0.27), p3(P.tu + P.r + 0.07, y, 0.27))}}
    return {at, face: 0, pose: {...base, mood: e === 'heap' ? 'laugh' : 'smile', joy: e === 'heap' ? 1 : 0.5, ...flat(p3(-0.17, y, 0.26), p3(0.2, y, 0.26))}}
  }
  const full = s.n >= s.rows[s.row]!, w: ArenaPose['mood'] = film && !s.touched ? 'neutral' : s.phase === 'find' ? 'surprised' : s.extra >= TIN.wedge || (s.phase === 'gather' && s.extra) ? 'laugh' : s.phase === 'gather' ? 'smile' : s.p > goneOf(s) * 0.8 && full ? 'worried' : 'neutral'
  return {at, face: 0, pose: {...on, mood: w, ...(s.phase === 'find' ? {lookY: 0.3 * smooth(s.pt / 0.5) * (1 - smooth((s.pt - TIN.find + 0.4) / 0.4))} : {})}}
}
/** the hand that sweeps: at rest on the wood, over the ones too many, a knuckle that knocks, two fingers on what fell out */
function sweeper(s: TinS): {at: L3; pose: Partial<ArenaPose>} {
  const m = mateIs(s.v), top = PLACE[s.v].top, y = top + 0.012, rest = m === 'mate' ? p3(-0.37, y, 0.33) : s.v === 'one' ? p3([-0.34, -0.3, -0.25][Math.min(2, s.missed)]!, y, [0.44, 0.46, 0.48][Math.min(2, s.missed)]!) : p3(-0.335, y, 0.46), lie = m === 'mate' ? {flat: 'r' as const} : {flat: 'l' as const}
  const back = s.coins.filter(c => c.way === 'back'), stop = s.coins.find(c => c.way === 'stop' && s.t - c.t0 < c.for)
  if (s.phase === 'gather' && back.length) { const a = s.t - back[0]!.t0, out = p3(-0.27, y + 0.012, m === 'mate' ? 0.43 : 0.5), k = a < 0 ? smooth((a + 0.2) / 0.2) : 1 - smooth(a / 0.4); return {at: mix(rest, out, k), pose: lie} }
  if (stop) { const a = (s.t - stop.t0) / stop.for, k = Math.min(smooth(a / 0.35), 1 - smooth((a - 0.62) / 0.2)), q = OVER.kiosk[2]!; return {at: mix(rest, p3(q.u - 0.02, y + 0.01, q.v), k), pose: lie} }
  if (s.phase === 'find') { const q = FIND_AT[m], up = m === 'mate' ? p3(-0.36, top + 0.3, 0.34) : p3(-0.4, top + 0.28, 0.5), k = smooth((s.pt - 0.35) / 0.3), l = smooth((s.pt - 0.75) / 0.4), b = smooth((s.pt - TIN.find + 0.35) / 0.35); return {at: mix(mix(mix(rest, p3(q.u, top + 0.03, q.v), k), up, l), rest, b), pose: s.pt > 0.55 && b < 0.4 ? {grip: 0.8} : {grip: 0.2}} }
  if (s.knock !== null) { const w = [0.12, 0.62].reduce((k, at) => Math.max(k, 1 - Math.min(1, Math.abs(s.knock! - at) / 0.16)), 0); return {at: p3(rest.u + 0.05, top + 0.035 + 0.075 * (1 - w), rest.v), pose: {grip: 1}} }
  return {at: rest, pose: lie}
}
function cast(s: TinS, film = false): (ArenaActor & {who: string})[] {
  const m = mateIs(s.v), top = PLACE[s.v].top, e = s.phase === 'end' ? endOf(s) : null, h = sweeper(s), talk = !!s.said && s.t >= s.said.t, mood: ArenaPose['mood'] = e === 'heap' ? 'laugh' : e === 'short' ? 'warm' : e ? 'smile' : s.wedged || (s.phase === 'gather' && s.extra) ? 'laugh' : talk || film ? 'smile' : 'warm'
  const to = {u: 0, v: 0.12}
  if (m === 'mate') { const at = {u: -0.56, v: 0}, face = e ? -0.12 : -0.2; return [{who: 'mate', at: p3(at.u, 0, at.v), face, pose: {speed: 0, mood, joy: e === 'heap' ? 1 : 0.4, lean: 0.04, lookDown: e ? 0.05 : 0.3, lookY: e ? -0.35 : -0.25, grip: 0.8, ...h.pose, reachR: h.at, reachL: p3(-0.75, top + 0.012, 0.3), ...(h.pose.flat ? {flat: true} : {flat: 'l' as const})}}] }
  // at the end of the counter: his face is in the film, at the find and at the end; in the play it is his hand that is there
  const at = {u: lerp(-0.86, -0.72, e ? smooth(s.pt / 0.6) : 0), v: 0.42}, face = toward(at, e ? {u: 0, v: 0.62} : to)
  return [{who: 'kiosk', at: p3(at.u, 0, at.v), face, pose: {speed: 0, mood, joy: e === 'heap' ? 1 : 0.3, lean: 0.05, lookDown: e || film ? 0.12 : 0.3, ...(e ? {lookY: toward(at, to) - face} : {}), grip: 0.8, ...h.pose, reachL: h.at, reachR: p3(-0.56, top + 0.012, 0.26), ...(h.pose.flat ? {flat: true} : {flat: 'r' as const})}}]
}
function scene(s: TinS): TinScene {
  const m = mateIs(s.v), top = PLACE[s.v].top, q = FIND_AT[m], k = clamp(s.pt / 0.32), lip = tinAt(s.v, 20, -PLACE[s.v].r, PLACE[s.v].h), here = s.phase === 'find', shown = s.jam === 'free' ? (s.grace > 0 ? 1 - clamp(s.grace / lv(TIN.grace, s.lv)) : 1) : 0
  return {k: 'tin', v: s.v, phase: s.phase, pt: s.pt, rows: s.rows, row: s.row, n: s.n, coins: s.coins.map(c => ({...c, ...coinAt(s, c)})), left: s.left, full: s.full, tilt: s.tilt, p: s.p, jam: s.jam, knock: s.knock, find: s.find,
    thing: here ? (s.pt < 0.75 ? mix(lip, p3(q.u, top + 0.008, q.v), smooth(k)) : s.pt < TIN.find - 0.35 ? {...sweeper(s).at} : null) : null, inHand: here && s.pt >= 0.6 && s.pt < TIN.find - 0.35, toffee: shown ? mix(lip, p3(0.13, top + 0.012, PLACE[s.v].tv + 0.1), smooth(shown * 1.6)) : null, end: s.phase === 'end' ? endOf(s) : null, still: s.still, done: s.done, seed: s.seed}
}

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: TinS): FilmShot[] {
  const c = tinCam(s, s.aspect), tall = s.aspect < 1, P = PLACE[s.v], tin = p3(P.tu - 0.02, P.top + 0.05, P.tv + 0.05)
  if (s.v === 'fund') return [
    // the tin, near, and who stands over it
    shot(1.8, [p3(0.62, 1.22, 1.25), p3(P.tu, P.top + 0.09, P.tv), tall ? 40 : 28], [p3(0.5, 1.24, 1.12), p3(P.tu, P.top + 0.1, P.tv), tall ? 38 : 27], 'coins'),
    // the empty circles, from over them
    shot(1.7, [p3(0.02, 1.86, 1.1), p3(-0.04, P.top, 0.47), tall ? 44 : 32], [p3(0.04, 1.8, 1.04), p3(-0.04, P.top, 0.48), tall ? 45 : 33]),
    shot(1.8, [p3(-1.0, 1.75, 2.35), p3(-0.27, 1.25, 0.05), tall ? 56 : 40], [c.at, c.look, c.fov], 'tick'),
  ]
  return [
    // from the street: his back, the hatch, and the man in it
    shot(1.9, [p3(0.95, 1.62, -1.75), p3(-0.42, 1.38, 0.3), tall ? 56 : 38], [p3(0.8, 1.6, -1.5), p3(-0.44, 1.4, 0.3), tall ? 54 : 36], 'step'),
    // (the tin and the whole of the face over it)
    shot(1.7, [p3(0.55, 1.4, 1.42), p3(tin.u + 0.02, tin.y + 0.14, tin.v), tall ? 54 : 38], [p3(0.44, 1.38, 1.3), p3(tin.u + 0.02, tin.y + 0.14, tin.v), tall ? 53 : 37], 'coins'),
    shot(1.8, [p3(-0.3, 1.75, 1.95), p3(-0.16, 1.24, 0.2), tall ? 54 : 38], [c.at, c.look, c.fov], 'tick'),
  ]
}
function exit(s: TinS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, w = s.phase === 'end' ? endOf(s) : good ? 'exact' : 'near', f = s.v === 'fund', y = h.y + (f ? 1.3 : 1.05), mid = h.u - (f ? 0.28 : tall ? 0.41 : 0.4), b = tall && !f ? 0.35 : 0 // (upright the lens stands back for the two of them)
  // exact: straight at him, and what is his now. Near: from the side of the tin. A heap: all of it, and the two of them. Short: down the row to the circle under his finger
  return w === 'exact' ? [shot(6, [p3(mid + 0.1, y + 0.3, 2.5 + b), p3(mid, y - 0.05, 0.1), tall ? 58 : 38], [p3(mid + 0.06, y + 0.26, 2.3 + b), p3(mid, y - 0.03, 0.1), tall ? 58 : 38])]
    : w === 'near' ? [shot(6, [p3(mid + 0.6, y + 0.2, 2.3 + b), p3(mid + 0.02, y - 0.04, 0.12), tall ? 60 : 38], [p3(mid + 0.52, y + 0.18, 2.15 + b), p3(mid + 0.02, y - 0.02, 0.12), tall ? 60 : 38])]
      : w === 'heap' ? [shot(6, [p3(mid, y + 0.42, 2.2 + b), p3(mid, y - 0.1, 0.2), tall ? 60 : 40], [p3(mid, y + 0.62, 2.55 + b), p3(mid, y - 0.16, 0.2), tall ? 60 : 40])]
        : [shot(6, [p3(mid - 0.35, y + 0.3, 2.3 + b), p3(mid + 0.02, y + 0.02, 0.12), tall ? 60 : 40], [p3(mid - 0.42, y + 0.28, 2.2 + b), p3(mid + 0.02, y + 0.04, 0.12), tall ? 60 : 40])]
}

const K = 'story.act3d.tin', A = 'story.act.coin-count'
const WORDS: PlugWords = {
  [`${A}.title`]: 'Not a coin more',
  [`${A}.cut.1`]: 'An old tin, full of coins', [`${A}.cut.2`]: 'Every circle wants one', [`${A}.cut.3`]: 'And not one more',
  [`${A}.cut.1.batteries`]: 'Dad’s radio went quiet', [`${A}.cut.2.batteries`]: 'You brought the tin', [`${A}.cut.3.batteries`]: 'A row for each battery',
  [`${A}.cut.1.one`]: 'You still owe him one', [`${A}.cut.2.one`]: 'The tin is full', [`${A}.cut.3.one`]: 'He wants one. Only one',
  [`${A}.cut.1.window`]: 'The shirt in the window', [`${A}.cut.2.window`]: 'This is all you have', [`${A}.cut.3.window`]: 'Six circles. Is it enough?',
  [`${A}.story.exact`]: 'Every circle full, and not a coin more.',
  [`${A}.story.near`]: 'One too many came along for the walk. Back in the tin it went, and you both laughed.',
  [`${A}.story.heap`]: 'Coins everywhere. You were both laughing too hard to count.',
  [`${A}.story.short`]: 'It’s short. Now you know exactly how much is missing.',
  'story.act3d.do.coin-count': 'Fill the circles. Not a coin more', 'story.act3d.do.coin-count.one': 'Tip out one coin. Only one', 'story.act3d.do.coin-count.window': 'Lay down every coin you have',
  'story.act3d.how.tin': 'Slide right to tip the tin. Slide back to stop.',
  'story.act3d.tap.tin': 'Tip one out for me',
  'story.act3d.score.tin': 'circles',
  'story.act3d.stat.tin': 'Circles filled: {n} of {of}', 'story.act3d.stat.tin.over': 'Coins over: {n}', 'story.act3d.stat.tin.flat': 'Lay down by themselves: {n} of {of}',
  [`${K}.goal.fill`]: 'Fill every circle', [`${K}.goal.stop`]: 'Now stop', [`${K}.goal.stuck`]: 'Hold it over', [`${K}.goal.one`]: 'One coin. Only one', [`${K}.goal.flat`]: 'Lay them down gently', [`${K}.goal.wait`]: 'Look what came out', [`${K}.goal.end`]: 'Look up',
  [`${K}.hint`]: 'The further you slide, the faster they come.',
  [`${K}.ctl.tip`]: 'Tip', [`${K}.ctl.more`]: 'Faster',
  [`${K}.say.batteries.start`]: '“Fill the circles. Not one more.”',
  [`${K}.say.one.start`]: '“One coin. I remember which.”',
  [`${K}.say.window.start`]: '“Put them down gently. No chasing.”',
  [`${K}.say.fund.start`]: '“You pour. I’ll catch the runners.”',
  [`${K}.say.more`]: '“One circle’s still hungry.”',
  [`${K}.say.idle`]: '“Take your time.”',
  [`${K}.say.last`]: '“And one to go. Just one.”',
  [`${K}.say.over`]: '“That one’s only visiting.”',
  [`${K}.say.whoa`]: '“Whoa! They’re all coming!”',
  [`${K}.say.one.again`]: '“Not him. Back in. Again.”',
  [`${K}.say.window.soft`]: '“Got it! Slowly. They like to run.”',
  [`${K}.say.stuck`]: '“Toffee. Hold it over, I’ll knock.”',
  [`${K}.say.find.button`]: '“A button. Somebody’s coat is open.”',
  [`${K}.say.find.marble`]: '“A marble. That’s worth more.”',
  [`${K}.say.find.cap`]: '“A bottle cap. It wanted to be money.”',
  [`${K}.say.find.whistle`]: '“A whistle. So you’re the referee.”',
  [`${K}.say.find.wrapper`]: '“Only the wrapper. Who ate the rest?”',
  [`${K}.say.end.exact`]: '“Not a coin more. Who taught you?”',
  [`${K}.say.end.near`]: '“One came along for the walk.”',
  [`${K}.say.end.heap`]: '“You bought the whole counter!”', [`${K}.say.end.heap.fund`]: '“I said pour, not flood!”',
  [`${K}.say.end.short`]: '“The circles will wait for you.”',
  'story.act.cue.tin-tip': 'Slide right to tip, back to stop', 'story.act.cue.tin-last': 'One more, then back', 'story.act.cue.tin-stop': 'Stop!', 'story.act.cue.tin-hold': 'Hold it over', 'story.act.cue.tin-soft': 'Slower: let it lie down', 'story.act.cue.tin-off': 'Lift your finger first',
}
const goal = (s: TinS): string => (s.phase === 'end' ? 'end' : s.phase === 'find' ? 'wait' : s.v === 'one' ? (s.n ? 'stop' : 'one') : s.v === 'window' ? 'flat' : s.n >= s.rows[s.row]! ? 'stop' : s.jam === 'stuck' ? 'stuck' : 'fill')
/** the one who stands with him: his hand is in the picture, so the words are under it */
function say(s: TinS): {key: string; who: string} | null { if (!s.said || s.t < s.said.t) return null; const own = `${K}.say.${s.said.key}.${s.v}`; return {key: own in WORDS ? own : `${K}.say.${s.said.key}`, who: mateIs(s.v)} }

export const TIN_PLUG = plug<TinS>({
  id: TIN_ID, kind: 'tin', home: 'kiosk', family: 'hands', calm: true, track: 'cobblestones-and-saltwater', demo: 1e9, words: WORDS, cancel,
  guide: ['Tip it', 'Slide right to tip the tin. Slide back to stop.', 'The further you slide, the faster they come, and they don’t stop by themselves. A coin that leans out can still go back in. Stop when the last circle is full.'],
  controls: [{id: 'tip', label: `${K}.ctl.tip`, hold: true, keys: ['ArrowRight', ' ', 'Enter']}, {id: 'more', label: `${K}.ctl.more`, hold: true, keys: ['ArrowUp', 'd']}],
  shows: s => s.phase === 'pour', press, value: (s, id) => (s.btn === id && s.phase === 'pour' ? clamp(s.p) : null),
  cue: (s, L) => {
    const n = s.rows[s.row]!; if (s.phase !== 'pour' || s.wedged || s.auto) return {line: ''}
    if (s.stale > 0) return {line: L('tin-off')}
    if (s.v !== 'window' && s.n >= n) return s.k !== null ? {line: L('tin-stop'), hot: true} : {line: ''}
    if (s.jam === 'stuck') return {line: s.knock === null ? L('tin-hold') : '', hot: s.knock === null}
    if (!s.touched || s.rest >= TIN.rest) return {line: L('tin-tip')}
    if (s.v === 'window') return {line: s.k !== null && s.k > TIN.flat ? L('tin-soft') : ''}
    return {line: s.row === 0 && s.n === n - 1 && n > 1 && s.k !== null ? L('tin-last') : ''}
  },
  count: s => ({n: s.n, of: s.rows[s.row]!}),
  stat: (s): {key: string; vars: Record<string, string>} => { const e = endOf(s), f = filled(s); return s.v === 'window' ? {key: 'story.act3d.stat.tin.flat', vars: {n: String(s.flat), of: String(s.own)}} : e === 'exact' ? {key: 'story.act3d.stat.tin', vars: {n: String(f.n), of: String(f.of)}} : {key: 'story.act3d.stat.tin.over', vars: {n: String(s.extras)}} },
  entry, exit, under: () => true, air: () => null,
  def: {
    kind: 'tin', start, step, input, tap, stars: tinStars,
    result: s => resultOf(tinStars(s), s.phase !== 'end' ? {} : {'act:tin:end': endOf(s), ...(s.found ? {'act:tin:found': s.find} : {}), ...(s.v === 'window' ? {'script:F03:gap': 6 - s.own, 'script:F03:counted': s.own} : {})}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}),
    say, meter: s => clamp(s.n / s.rows[s.row]!), plane: () => ({n: p3(0, 1, 0), d: 1.04}), scene, hero: (s, film) => hero(s, film), cast: (s, film) => cast(s, film), cam: tinCam, score: s => filled(s).n, clock: () => 15 * 60 + 40,
  },
})
