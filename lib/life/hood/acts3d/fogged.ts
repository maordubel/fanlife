/**
 * LIFE · the acts in the street — NO RADIO TODAY (`no-radio-today`, the ride home in his father's car; court of 28.12.2026).
 * It rains, the radio is off and nobody says a word. The boy has turned to the window and breathed on it, and his finger finds
 * the fog. At the red light a second hand comes to the same glass and adds to what is there. That is the whole conversation:
 * whatever he draws, his father answers it, and never once asks him anything.
 *
 *   1  HIS OWN     nothing fades until he is answered; the light turns red when the finger lifts
 *   2  HIS FATHER'S he starts a thing, leaves half of it, and looks at the glass
 *   3  HIS OWN     now the breath goes, and what is drawn goes with it: he keeps it there until the light
 *   home           the engine is off, the fog takes everything but the last drawing, and nobody gets out
 *
 * (`his`, the boy who would not say a word: his father starts.) There is no losing: the stars are the lights at which there
 * were two hands in one drawing. Pure and deterministic: `foggedRead.ts` is what the father sees, `rush-render/acts/fogged.ts`
 * draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {HALVES, PANE, boxOf, halfOf, lengthOf, replyTo, sortOf, type P2, type Sort, type Thing} from './foggedRead'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const FOGGED_ID = 'no-radio-today'
/** the glass stands at this `u`; the two seats, and the wheel */
export const CAR = {glass: 0.6, boy: {u: 0.2, y: 0, v: -0.22}, dad: {u: -0.32, y: 0, v: 0}, wheel: {u: -0.32, y: 0.95, v: 0.45}, knob: {u: -0.1, y: 0.862, v: 0.548}} as const
export const FOG = {/** a line shorter than this is a dot */ dot: 0.02, /** how long the glass waits for him, the first time and after */ wait: [7.5, 5.5], /** the car stands this long after his last line */ lift: 1.15, most: 11,
  /** the last light: what is drawn lives this long, and the light comes then */ life: 5.6, keep: 9.5,
  arm: 0.62, /** how fast a big hand draws, metres a second */ slow: 0.34, fast: 0.62, longest: 4.4, half: 7.5, rest: 0.85, /** a finger that never leaves the glass is waited for this much longer */ held: 4, look: [1.15, 0.9, 1.9], clear: 1.5, home: 4.6, hop: 0.05} as const
export type Stroke = {by: 0 | 1; n: number; p: P2[]; /** when each point was wiped */ t: number[]; /** seconds it lives (null: it stays) */ life: number | null; from: number}
type Phase = 'drive' | 'stop' | 'home' | 'end'
type Hand = {todo: P2[][]; i: number; d: number; at: P2; t: number; pace: number; own: Stroke | null; /** a half: he waits for the other half when it is drawn */ half: boolean}
export type FoggedS = Act3dState & {kind: 'fogged'; v: 'yours' | 'his'; aspect: number; phase: Phase; pt: number; w: number; order: readonly ('me' | 'his')[]; n: number; still: boolean
  strokes: Stroke[]; rev: number; cur: Stroke | null; down: boolean; tip: P2 | null; /** when his finger last left the glass, and when it first did at this light */ lift: number; first: number; touched: boolean
  /** the boy's arm, and where his finger is */ out: number; mine: P2; dad: Hand | null; reach: number; his: P2; done2: number; waitT: number; /** when his hand set out to the glass at this light */ his0: number
  what: Thing; sort: Sort; had: Thing[]; both: number; got: boolean; red: number; speed: number; road: number; look: number; smile: number; brow: number; auto: {p: P2[]; d: number} | null; said: number}
export type FoggedScene = {k: 'fogged'; phase: Phase; pt: number; w: number; strokes: readonly Stroke[]; rev: number; breathes: boolean; red: number; green: number; speed: number; road: number; /** the fog over the two faces */ faces: number; thick: number; tip: P2 | null; hand: P2 | null; home: number; wide: boolean}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const mixed = (a: L3, b: L3, k: number): L3 => ({u: lerp(a.u, b.u, k), y: lerp(a.y, b.y, k), v: lerp(a.v, b.v, k)})
const near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d), far = (a: P2, b: P2) => Math.hypot(a.v - b.v, a.y - b.y)
const whose = (s: FoggedS) => s.order[Math.min(s.n, s.order.length - 1)]!
/** the last light is the one where the breath goes */
export const breathes = (s: Pick<FoggedS, 'n' | 'order'>) => s.n === s.order.length - 1
/** his own lines at this light, and all of them */
const mineAt = (s: FoggedS) => s.strokes.filter(x => x.by === 0 && x.n === s.n && x.p.length)
/** how much of a point is still on the glass: 1 fresh, 0 gone */
export const leftOf = (x: Pick<Stroke, 'life' | 'from'>, t: number, w: number): number => (x.life === null ? 1 : clamp((Math.max(t, x.from) + x.life - w) / Math.max(0.5, x.life * 0.35)))
const alive = (s: FoggedS, x: Stroke): P2[] => x.p.filter((_, i) => leftOf(x, x.t[i]!, s.w) > 0.25)

type StartO = {act: FoggedS['act']; seed: number; level: number; v?: string; still?: boolean}
export function start(o: StartO): FoggedS {
  const v = o.v === 'his' ? 'his' : 'yours', r = seeded(o.seed)
  return {act: o.act, kind: 'fogged', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: Math.floor(r() * 1e6), v, aspect: 0.46, phase: 'drive', pt: 0, w: 0, order: v === 'his' ? ['his', 'me', 'me'] : ['me', 'his', 'me'], n: 0, still: !!o.still,
    strokes: [], rev: 0, cur: null, down: false, tip: null, lift: -9, first: -1, touched: false, out: 0, mine: {v: 0.12, y: 1.04}, dad: null, reach: 0, his: {v: 0.4, y: 0.98}, done2: -1, waitT: 0, his0: 1e9,
    what: 'ring', sort: 'none', had: [], both: 0, got: false, red: 0, speed: 1, road: 0, look: 0, smile: 0, brow: 0, auto: null, said: 0}
}

/* ─── his father ─── */
/** his hand comes to the glass with these lines in it */
function draws(s: FoggedS, todo: P2[][], half = false): void {
  const L = todo.reduce((n, l) => n + lengthOf(l), 0)
  s.dad = {todo, i: 0, d: 0, at: todo[0]?.[0] ?? s.his, t: 0, pace: clamp(L / FOG.longest, FOG.slow, FOG.fast), own: null, half}; s.his0 = Math.min(s.his0, s.w)
}
/** he looks at what is there and knows what to add */
function answers(s: FoggedS): void {
  const mine = mineAt(s), left = mine.map(x => thin(alive(s, x))).filter(l => l.length)
  s.sort = sortOf(left); if (s.sort !== 'rub') { const one = once(left), sum = (l: P2[][]) => l.reduce((n, x) => n + lengthOf(x), 0), over = sum(one) < 0.72 * sum(left) /* he went over it, the way the last light asks him to */; if (over || s.sort === 'wool' || s.sort === 'odd') { const k = sortOf(one); if (PLAIN.has(k)) s.sort = k } }
  const r = replyTo(s.sort, s.seed + s.n * 7, s.had, left); s.what = r.what; s.had.push(s.what)
  // the drawing they made stays while he works on it
  if (left.length) { for (const x of mine) { x.life = null; x.from = s.w } if (breathes(s)) for (const x of mine) cut(s, x) }
  // (he breathes on what was rubbed clean, and there is fog to draw on)
  if (s.sort === 'rub') for (const x of mine) { x.life = 0.9; x.from = s.w }
  s.got = left.length > 0; if (s.got) s.both++
  draws(s, r.lines); s.rev++
}
/** (a finger that ran about for ten seconds leaves thousands of points; half a centimetre is all that can be seen) */
const thin = (l: P2[]): P2[] => { const o: P2[] = []; for (const q of l) if (!o.length || far(o[o.length - 1]!, q) > 0.005) o.push(q); const z = l[l.length - 1]; if (z && o[o.length - 1] !== z) o.push(z); return o }
/** a line he went over again and again is one line: the newest of it */
function once(ls: readonly P2[][]): P2[][] {
  const kept: {q: P2; l: number; at: number}[] = [], out: P2[][] = []
  ;[...ls].reverse().forEach((l, n) => { let run: P2[] = [], at = 0; for (let i = l.length - 1; i >= 0; i--) { const q = l[i]!; if (i < l.length - 1) at += far(l[i + 1]!, q); if (kept.some(k => (k.l !== n || at - k.at > 0.06) && far(k.q, q) < 0.016)) { if (run.length) out.push(run); run = [] } else { kept.push({q, l: n, at}); run.push(q) } } if (run.length) out.push(run) })
  const most = Math.max(0, ...out.map(lengthOf)); return out.filter(l => lengthOf(l) > Math.max(FOG.dot, most * 0.2)) // (what sticks out at the ends of it is not a second line)
}
const PLAIN: ReadonlySet<Sort> = new Set<Sort>(['ring', 'heart', 'three', 'four', 'flat', 'post', 'wave', 'posts', 'smile', 'home', 'person'])
/** what the breath already took does not come back when the rest is kept: a line with a hole in it is two lines */
function cut(s: FoggedS, x: Stroke): void {
  const keep = x.p.map((_, i) => s.w - x.t[i]! < FOG.life * 0.92); if (keep.every(Boolean)) return
  const parts: Stroke[] = []; let now: Stroke | null = null
  x.p.forEach((q, i) => { if (!keep[i]) { now = null; return } if (!now) { now = {...x, p: [], t: []}; parts.push(now) } now.p.push(q); now.t.push(x.t[i]!) })
  s.strokes.splice(s.strokes.indexOf(x), 1, ...parts)
}
function hisHand(s: FoggedS, dt: number, ev: ActCue[]): void {
  const h = s.dad; if (!h) return
  h.t += dt; if (h.t < FOG.arm) return
  let go = h.pace * dt
  while (go > 1e-6 && h.i < h.todo.length) {
    const l = h.todo[h.i]!; if (!l.length) { h.i++; continue }
    // from the end of one line to the beginning of the next the finger is off the glass
    if (!h.own) { const d = far(h.at, l[0]!); if (d > 0.002) { const k = Math.min(1, (go * 2.2) / d); h.at = {v: lerp(h.at.v, l[0]!.v, k), y: lerp(h.at.y, l[0]!.y, k)}; go -= d / 2.2; if (k < 1) return } h.own = {by: 1, n: s.n, p: [l[0]!], t: [s.w], life: null, from: s.w}; s.strokes.push(h.own); h.d = 1; s.rev++; ev.push('squeak-low'); if (l.length === 1) { h.own = null; h.i++; continue } }
    const to = l[h.d]!, d = far(h.at, to), k = d < 1e-6 ? 1 : Math.min(1, go / d); h.at = {v: lerp(h.at.v, to.v, k), y: lerp(h.at.y, to.y, k)}; go -= d * k; s.rev++
    h.own.p.push(h.at); h.own.t.push(s.w); if (k >= 1) h.d++
    if (h.d >= l.length) { h.own = null; h.i++ }
  }
  if (h.i >= h.todo.length) { s.done2 = s.w; if (!h.half) s.dad = null; else { h.half = false; h.todo = []; s.dad = null; s.waitT = 1e-6 } }
}

/* ─── the finger ─── */
const onGlass = (a: L3 | null): P2 | null => (a ? {v: clamp(a.v, PANE.v0 + 0.012, PANE.v1 - 0.012), y: clamp(a.y, PANE.y0 + 0.012, PANE.y1 - 0.012)} : null)
function begins(s: FoggedS, q: P2, ev: ActCue[]): void {
  s.cur = {by: 0, n: s.n, p: [q], t: [s.w], life: lives(s), from: 0}; s.strokes.push(s.cur); s.rev++; s.touched = true; s.tip = q; if (s.first < 0) s.first = s.w; ev.push('squeak')
}
/** (what is drawn in the last light goes by itself; before it, and once he has been answered, it stays) */
const lives = (s: FoggedS): number | null => (s.phase === 'home' || s.phase === 'end' ? 1.4 : breathes(s) && s.phase === 'drive' ? FOG.life : null)
function goes(s: FoggedS, q: P2): void {
  const c = s.cur; if (!c) return; const a = c.p[c.p.length - 1]!, d = far(a, q); s.tip = q; if (d < 0.0025) return
  const n = Math.max(1, Math.ceil(d / 0.012)); for (let i = 1; i <= n; i++) { c.p.push({v: lerp(a.v, q.v, i / n), y: lerp(a.y, q.y, i / n)}); c.t.push(s.w) } s.rev++
}
function leaves(s: FoggedS): void {
  if (!s.cur) return
  s.cur = null; s.tip = null; s.lift = s.w
}
function input(s: FoggedS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  const ev: ActCue[] = [], q = onGlass(i.aim)
  if (i.k === 'down') { s.auto = null; leaves(s); s.down = true; if (q && s.phase !== 'end') begins(s, q, ev); return ev }
  if (!s.down) return ev
  if (i.k === 'up') { s.down = false; leaves(s); return ev }
  if (q) { if (s.cur) goes(s, q); else if (s.phase !== 'end') begins(s, q, ev) }
  return ev
}
/** the way without drawing: a shape goes up on the glass by itself, slowly, and it is his */
function tap(s: FoggedS): ActCue[] {
  if (s.done || s.auto || s.down || s.phase === 'home' || s.phase === 'end' || s.dad || (s.phase === 'stop' && !s.waitT)) return []
  s.assist = true; const c = {v: 0.16, y: 1.02}, ring = (r: number) => Array.from({length: 25}, (_, i) => ({v: c.v + r * Math.cos((i / 24) * Math.PI * 2), y: c.y + r * Math.sin((i / 24) * Math.PI * 2)})), b = boxOf(s.strokes.filter(x => x.n === s.n && x.by === 1).map(x => x.p))
  const half: Partial<Record<Thing, P2[]>> = {heart: [{v: b.v0, y: b.y1 - 0.04}, {v: b.v0 - 0.02, y: b.y1 - 0.005}, {v: b.v0 - 0.05, y: b.y1}, {v: b.v0 - 0.078, y: b.y1 - 0.03}, {v: b.v0 - 0.07, y: b.y1 - 0.08}, {v: b.v0 - 0.035, y: b.y0 + 0.04}, {v: b.v0, y: b.y0}], goal: [{v: b.v0, y: b.y1}, {v: b.v0, y: b.y0}], face: [{v: b.v - 0.035, y: b.y - 0.025}, {v: b.v, y: b.y - 0.045}, {v: b.v + 0.035, y: b.y - 0.025}], house: [{v: b.v0 - 0.01, y: b.y1}, {v: b.v, y: b.y1 + 0.065}, {v: b.v1 + 0.01, y: b.y1}]}
  const own = [ring(0.075), [{v: c.v - 0.07, y: c.y - 0.06}, {v: c.v - 0.07, y: c.y + 0.06}, {v: c.v + 0.08, y: c.y + 0.06}, {v: c.v + 0.08, y: c.y - 0.06}, {v: c.v - 0.07, y: c.y - 0.06}], [{v: c.v - 0.13, y: c.y}, {v: c.v + 0.13, y: c.y}]]
  s.auto = {p: s.waitT ? half[s.what] ?? ring(0.05) : own[(s.seed + s.n) % own.length]!, d: 0}; const ev: ActCue[] = []; begins(s, s.auto.p[0]!, ev); return ev
}
function byItself(s: FoggedS, dt: number): void {
  const a = s.auto; if (!a) return; if (!s.cur) { s.auto = null; return }
  let go = dt * 0.4, at = s.tip ?? a.p[0]!; while (go > 1e-6 && a.d < a.p.length) { const to = a.p[a.d]!, d = far(at, to), k = d < 1e-6 ? 1 : Math.min(1, go / d); at = {v: lerp(at.v, to.v, k), y: lerp(at.y, to.y, k)}; go -= d * k; if (k >= 1) a.d++; else break }
  goes(s, at); s.tip = at; if (a.d >= a.p.length) { s.auto = null; leaves(s) }
}

/* ─── the ride ─── */
function to(s: FoggedS, phase: Phase): void { s.phase = phase; s.pt = 0 }
/** the light is green: he breathes on the glass again, and it is empty */
function green(s: FoggedS): void {
  for (const x of s.strokes) if (x.life === null || x.from + x.life > s.w + FOG.clear) { x.life = FOG.clear; x.from = s.w }
  if (s.cur) { s.cur = null; s.tip = null } s.n++; s.first = -1; s.waitT = 0; s.done2 = -1; s.his0 = 1e9; s.got = false; to(s, 'drive'); s.rev++
}
function step(s: FoggedS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.w += dt; s.pt += dt; byItself(s, dt); hisHand(s, dt, ev)
  const mine = mineAt(s), stops = s.phase !== 'drive', busy = !!s.cur
  if (s.phase === 'drive') {
    const idle = s.pt > (s.touched || s.n ? FOG.wait[1] : FOG.wait[0]), red = whose(s) === 'his' ? s.pt > (s.n ? 1.7 : 1.1) : s.first < 0 ? idle && !busy : breathes(s) ? s.w - s.first > FOG.keep - 2.4 || !mine.some(x => alive(s, x).length) : !busy && s.w - s.lift > FOG.lift || s.w - s.first > FOG.most
    if (red) { s.red = Math.min(1, s.red + dt / 0.5); if (s.red >= 1) { to(s, 'stop') } } else s.red = Math.max(0, s.red - dt / 0.8)
  } else if (s.phase === 'stop') {
    if (!s.dad && s.done2 < 0 && !s.waitT) {
      // the big hand waits for the small one: it never draws over a line that is still being drawn
      if (whose(s) === 'his') { if (s.pt > 0.35 && (!busy || s.pt > 2.4)) { if (busy) leaves(s); const k = HALVES[s.seed % HALVES.length]!; s.what = k; s.had.push(k); draws(s, halfOf(k), true) } }
      else if (s.pt > 0.45 && (!busy || s.pt > 2.4)) { if (busy) leaves(s); answers(s) }
    } else if (s.waitT && !s.dad && s.done2 >= 0) {
      const more = mine.filter(x => x.t[0]! > s.done2 - 3 && (lengthOf(x.p) > 0.012 || x.p.length === 1))
      s.waitT += dt
      if (more.length && (busy ? s.waitT > FOG.half + FOG.held : s.w - s.lift > FOG.rest)) { if (busy) leaves(s); s.waitT = 0; s.done2 = -1; s.got = true; s.both++; const b = boxOf(s.strokes.filter(x => x.n === s.n).map(x => x.p)), c = {v: clamp(b.v1 + 0.03, 0, 0.42), y: Math.max(0.83, b.y0)}
        // one dot after it, the way a sentence ends
        draws(s, [Array.from({length: 7}, (_, i) => ({v: c.v + 0.005 * Math.cos((i * Math.PI) / 3), y: c.y + 0.005 * Math.sin((i * Math.PI) / 3)}))]) }
      else if (!more.length && !busy && s.waitT > FOG.half) { s.waitT = 0; s.done2 = s.w }
    } else if (!s.dad && s.done2 >= 0 && s.w - s.done2 > FOG.look[s.n]! && (!busy || s.w - s.done2 > FOG.look[s.n]! + 3)) {
      // he left it to his father, and then put something of his own to it: that is two hands as well
      if (!s.got && mine.some(x => (x.t[x.t.length - 1] ?? 0) >= s.his0 && (lengthOf(x.p) > 0.012 || x.p.length === 1))) { s.got = true; s.both++ }
      if (s.n >= s.order.length - 1) { to(s, 'home'); for (const x of s.strokes) if (x.n !== s.n && x.life === null) { x.life = 1.2; x.from = s.w } if (s.cur) { s.cur = null; s.tip = null } s.rev++; ev.push('engine-off') } else green(s)
    }
  } else if (s.phase === 'home' && s.pt > FOG.home) { to(s, 'end'); s.done = true }
  // the car, the lamps, the two of them
  const going = s.phase === 'drive' ? 1 - 0.85 * s.red : 0; s.speed = near(s.speed, going, dt * (going > s.speed ? 0.5 : 0.9)); s.road += s.speed * 7.5 * dt; if (stops) s.red = s.phase === 'stop' ? 1 : Math.max(0, s.red - dt)
  s.out = near(s.out, s.cur ? 1 : s.w - s.lift < 0.7 ? 1 : 0, dt * (s.cur ? 7 : 1.6)); if (s.tip) { const k = Math.min(1, dt * 22); s.mine = {v: lerp(s.mine.v, s.tip.v, k), y: lerp(s.mine.y, s.tip.y, k)} }
  s.reach = near(s.reach, s.dad ? 1 : 0, dt / (s.dad ? FOG.arm * 0.92 : 0.8)); if (s.dad) { const k = Math.min(1, dt * 30); s.his = s.dad.t < 0.1 ? s.dad.at : {v: lerp(s.his.v, s.dad.at.v, k), y: lerp(s.his.y, s.dad.at.y, k)} }
  const looks = s.phase === 'home' || (s.phase === 'stop' && s.n === 2 && s.done2 >= 0 && !s.dad), glass = s.phase === 'stop' || s.reach > 0
  s.look = near(s.look, looks ? 1 : glass ? 0.45 : 0, dt * 2.4); s.smile = near(s.smile, looks && s.both ? 1 : 0, dt * 1.6)
  return ev
}
export const foggedStars = (s: FoggedS): Stars => capped(s, (s.phase !== 'end' ? 0 : Math.max(1, s.both)) as Stars)
/** `apart`: there was a finger on the glass, and never at the same light as the other */
export const howOf = (s: Pick<FoggedS, 'both' | 'touched'>): 'all' | 'some' | 'one' | 'apart' | 'quiet' => (s.both >= 3 ? 'all' : s.both === 2 ? 'some' : s.both ? 'one' : s.touched ? 'apart' : 'quiet')

/* ─── the picture ─── */
const onPane = (q: P2): L3 => p3(CAR.glass, q.y, q.v), WHEEL = {l: p3(CAR.wheel.u - 0.15, CAR.wheel.y + 0.02, CAR.wheel.v), r: p3(CAR.wheel.u + 0.15, CAR.wheel.y + 0.02, CAR.wheel.v)} as const
function hero(s: FoggedS, film = false): ArenaActor {
  // turned to the window; the arm that is further from it draws, so the elbow stays in the car
  const k = film ? 0 : smooth(s.out), lap = p3(0.3, 0.66, 0.22), at = mixed(lap, onPane(s.mine), k), home = s.phase === 'home' || s.phase === 'end' ? smooth((s.pt - 0.6) / 1.2) : 0
  return {at: {...CAR.boy}, /* the knees stay in front of the seat, only the shoulders and the head go to the window */ face: lerp(-0.4 - 0.3 * k * clamp((0.05 - s.mine.v) / 0.3), -0.35, home), pose: {speed: 0, sit: true, lean: lerp(-0.05, 0.04, k), mood: s.smile > 0.4 ? 'smile' : s.both ? 'neutral' : 'worried', lookY: lerp(-0.6, 0.2, home), lookDown: k > 0.4 ? 0.12 : 0.05, ...(k > 0.03 ? {reachL: at} : {}), ...(k > 0.45 ? {tip: 'l' as const} : {})}}
}
function dad(s: FoggedS, film = false): ArenaActor & {who: string} {
  const k = film ? 0 : smooth(s.reach), off = s.phase === 'home' || s.phase === 'end', key = p3(-0.12, 0.88, 0.44)
  const rest = film ? {...CAR.knob} : off ? mixed(WHEEL.r, key, smooth(s.pt / 0.7)) : WHEEL.r
  return {who: 'dad', at: p3(CAR.dad.u + 0.2 * k, 0, CAR.dad.v), face: lerp(0, -0.6, k) - 0.25 * (1 - k) * (s.look > 0.5 ? (s.look - 0.5) * 2 : 0), pose: {speed: 0, sit: true, grip: 0.85, mood: s.smile > 0.45 ? 'smile' : 'neutral', lookY: -(s.look <= 0.45 ? s.look * 1.5 : 0.68 + (s.look - 0.45) * 1.05), lookDown: k > 0.5 ? 0.12 : 0, reachL: WHEEL.l, reachR: mixed(rest, onPane(s.his), k), ...(k > 0.4 || film ? {tip: 'r' as const} : {})}}
}
/** the one lens of the ride: outside his window, a little to the front, so there is a face on each side of what they draw */
export function foggedCam(s: Pick<FoggedS, 'phase' | 'pt'>, aspect: number): ArenaCam {
  const D = 2.9, a = 0.33, half = Math.max(aspect < 1 ? 0.5 : 0.47, 0.475 / Math.max(0.4, aspect)), y = aspect < 1 ? 1.06 : 1.08, v = 0.05, k = s.phase === 'home' || s.phase === 'end' ? smooth(s.pt / FOG.home) : 0
  return {at: p3(CAR.glass + D * Math.cos(a), y + 0.1, v + D * Math.sin(a)), look: p3(CAR.glass, y, v), fov: (2 * Math.atan(half / D) * 180) / Math.PI * (1 - 0.06 * k), rate: 9}
}
const scene = (s: FoggedS): FoggedScene => { const home = s.phase === 'home' || s.phase === 'end' ? smooth(s.pt / 1.6) : 0
  return {k: 'fogged', phase: s.phase, pt: s.pt, w: s.w, strokes: s.strokes, rev: s.rev, breathes: s.strokes.some(x => x.life !== null && x.p.length > 0 && s.w - Math.max(x.from, x.t[x.t.length - 1]!) < x.life + 0.1), red: s.red * (1 - home), green: s.phase === 'drive' && s.n > 0 ? 1 - smooth(s.pt / 1.6) : 0, speed: s.speed, road: s.road,
    faces: Math.max(smooth(s.look * 1.4), home), thick: s.phase === 'drive' && s.n > 0 ? 1 : 1, tip: s.cur ? s.mine : null, hand: s.reach > 0.9 && s.dad ? s.his : null, home, wide: false} }

const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
/** seconds of the film before the glass goes white: the renderer lays the car, the click and the breath to these */
export const CUTS = {car: 1.9, click: 1.7, glass: 2.1} as const
function entry(s: FoggedS): FilmShot[] {
  const c = foggedCam({phase: 'drive', pt: 0}, s.aspect)
  return [
    // two people in a car in the rain, through the windscreen: he drives, the boy has turned to his window
    shot(CUTS.car, [p3(0.95, 1.5, 4.7), p3(-0.05, 0.97, 0), 25], [p3(0.8, 1.42, 4.3), p3(-0.05, 0.98, 0), 24], 'car'),
    // from the boy's side: one finger, and it is quiet
    shot(CUTS.click, [p3(0.5, 1.2, 0.0), p3(-0.03, 0.8, 0.46), 50], [p3(0.47, 1.17, 0.05), p3(-0.01, 0.78, 0.5), 44], 'knob'),
    // he turned to the window, and breathed on it
    shot(CUTS.glass, [p3(1.75, 1.2, 0.42), p3(CAR.glass, 1.12, 0), 40], [c.at, c.look, c.fov], 'breath'),
  ]
}
function exit(s: FoggedS, _hero: L3, good: boolean): FilmShot[] {
  const c = foggedCam({phase: 'end', pt: FOG.home}, s.aspect), tall = s.aspect < 1
  // together: slowly in, to the last thing on the glass and a face on each side of it. A quieter ride is seen from further off, in the rain, with the lamp over them
  return good ? [shot(6, [c.at, c.look, c.fov], [p3(2.75, 1.17, 0.78), p3(CAR.glass, 1.1, 0.06), tall ? 40 : 24])] : [shot(6, [c.at, c.look, c.fov], [p3(3.75, 1.35, 1.35), p3(CAR.glass, 1.12, 0.06), tall ? 42 : 25])]
}

const K = 'story.act3d.fogged'
const WORDS: PlugWords = {
  'story.act.no-radio-today.title': 'No radio today',
  'story.act.no-radio-today.cut.1': 'Nobody says a word',
  'story.act.no-radio-today.cut.2': 'Not even the radio',
  'story.act.no-radio-today.cut.3': 'So the window does',
  'story.act.no-radio-today.story.all': 'Not one word all the way home. You told each other everything.',
  'story.act.no-radio-today.story.some': 'Not one word all the way home. The window did the talking.',
  'story.act.no-radio-today.story.one': 'He answered once. It was enough to go on.',
  'story.act.no-radio-today.story.apart': 'You drew, he drew. Only never the same thing.',
  'story.act.no-radio-today.story.quiet': 'He drew alone. He left you room on the glass.',
  'story.act3d.do.no-radio-today': 'Draw on the window. Dad answers',
  'story.act3d.how.fogged': 'Draw anything on the fogged window.',
  'story.act3d.tap.fogged': 'Draw something for me',
  'story.act3d.score.fogged': 'drawn by two',
  'story.act3d.stat.fogged.both': 'Drawings by the two of you: {n}',
  'story.act3d.stat.fogged.none': 'He drew alone tonight',
  [`${K}.goal.mine`]: 'Draw anything', [`${K}.goal.his`]: 'Finish what he started', [`${K}.goal.keep`]: 'Keep it alive till the light', [`${K}.goal.look`]: 'Look what he’s doing', [`${K}.goal.home`]: 'Home',
  [`${K}.hint`]: 'Draw with your finger. There are no wrong drawings.',
  [`${K}.ctl.draw`]: 'Draw for me',
  'story.act.cue.fog-draw': 'Draw on the window', 'story.act.cue.fog-half': 'Your half', 'story.act.cue.fog-keep': 'It’s fading. Go over it',
}
const goal = (s: FoggedS): string => (s.phase === 'home' || s.phase === 'end' ? 'home' : s.waitT ? 'his' : s.phase === 'stop' || whose(s) === 'his' ? 'look' : breathes(s) ? 'keep' : 'mine')

export const FOGGED_PLUG = plug<FoggedS>({
  id: FOGGED_ID, kind: 'fogged', home: 'street', family: 'hands', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.auto = null; leaves(s) }, again: true, rides: true,
  guide: ['Get in', 'Draw anything on the fogged window. Dad answers.', 'Nobody talks on the way home. Draw with a finger on the window; at every red light Dad adds something. At the last light the fog comes back, so keep your drawing alive.'],
  controls: [{id: 'draw', label: `${K}.ctl.draw`, keys: [' ', 'Enter']}],
  shows: s => s.phase === 'drive' ? whose(s) === 'me' && s.first < 0 && !s.touched : s.phase === 'stop' && s.waitT > 2.5,
  press: (s, _id, on) => (on ? tap(s) : []),
  cue: (s, L) => s.cur || s.phase === 'home' || s.phase === 'end' ? {line: ''} : s.waitT > 0.6 ? {line: L('fog-half')} : s.phase === 'drive' && whose(s) === 'me' ? !s.touched ? {line: L('fog-draw')} : breathes(s) && s.first > 0 && s.w - s.first > 1.6 && s.red < 0.2 ? {line: L('fog-keep')} : {line: ''} : {line: ''},
  count: () => null,
  stat: s => ({key: `story.act3d.stat.fogged.${s.touched ? 'both' : 'none'}`, vars: {n: String(s.both)}}),
  entry, exit,
  // (no air under it: the quiet in this car is what the game is about, and a finger on wet glass is heard in it)
  air: () => null,
  mouth: () => 1.42,
  def: {
    kind: 'fogged', start, step, input, tap, stars: foggedStars,
    result: s => resultOf(foggedStars(s), s.phase !== 'end' ? {} : {'act:fogged:how': howOf(s)}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}),
    meter: s => clamp((s.n + (s.phase === 'stop' ? 0.6 : s.phase === 'drive' ? 0.3 * clamp(s.pt / 5) : 1)) / 3), plane: () => ({n: p3(1, 0, 0), d: CAR.glass}), scene, hero, cast: (s, film) => [dad(s, film)], cam: foggedCam, score: s => s.both, clock: () => 19 * 60 + 50,
  },
})
