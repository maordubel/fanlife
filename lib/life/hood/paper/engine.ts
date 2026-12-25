/**
 * LIFE · the hood — THE PAPER FILMS, the engine (owner, 25.12.2026: "write and build" the 27 transitions of the approved script,
 * in the house's own paper edit). Pure: a film is data, and a frame of it is a function of the second it is asked for and of
 * nothing else (no clock, no random, no timers), so any second can be drawn on its own: the game plays it, a test walks it,
 * and a sheet of stills is taken from it.
 *
 * The law of the look (docs/fanlife/71-continuous-camera-edit.md): ONE camera over one big sheet, and it never cuts. The film
 * opens on the live street as a photograph that has just been taken: the camera draws back and the street is a print on the
 * paper. It glides over the objects of the year, one hero at a time, and goes down into the next print, where the same street
 * is live again and he is older. Every start and stop is eased, and a held frame still creeps.
 */
import type {Art} from '../keepArt'

export type Pt = {x: number; y: number}
/** how a thing arrives: it was there, falls, slides, is stamped, fades in; `p` runs its own drawing (a line, a typed row, hands of a clock) */
export type How = 'set' | 'drop' | 'left' | 'right' | 'up' | 'down' | 'stamp' | 'fade'
/** a move: [second of the beat, what it is by then]; what is not named stays */
export type Move = readonly [number, Partial<{x: number; y: number; r: number; s: number; o: number}>]
/** the drawn things that are not in the kept-things drawings (components/clubs/life/hood/paper/drawn.tsx) */
export const DRAWN = ['hand', 'calendar', 'jamb', 'clock', 'lamp', 'thread', 'drip', 'rain', 'dust', 'measure', 'ink', 'plaster', 'handset', 'beam', 'helmet', 'slipper', 'screw', 'scan', 'drawer', 'door', 'chalkline', 'lock', 'windows', 'pulse', 'rail', 'folds', 'laces', 'road', 'giftbox', 'press', 'puddle', 'tone', 'roof'] as const
export type Drawn = typeof DRAWN[number]
/** the faded prints and the cut-outs (public/life/paper, made by scripts/life/paper/{prints,drive}.py) */
export const PRINTS = ['airport', 'bootlaces', 'bus', 'classroom', 'hall', 'home', 'home-radio', 'kitchen', 'room', 'store', 'team-bus'] as const
export const CUTS = ['basketball', 'bigdrum', 'boombox', 'bus-seat', 'child-hand', 'envelope', 'hand', 'hug', 'keys', 'kitbag', 'leaf', 'newspaper', 'old', 'passport', 'phone10', 'phone99', 'scarf', 'shirt', 'ticket', 'transistor', 'tv80', 'walk'] as const
/** the cuttings with a part in the club's own colour (`<name>-c.webp`, a mask the page fills): one picture, every club */
export const TINTED: readonly string[] = ['bigdrum', 'bus-seat', 'child-hand', 'hug', 'keys', 'kitbag', 'newspaper', 'old', 'scarf', 'shirt', 'ticket', 'walk']
export type Thing = {
  /** the centre, from the centre of its beat, and the width, in units (a phone held upright is 390 across) */ x: number; y: number; w: number; r?: number
  /** when it arrives (seconds of its beat) and how */ in?: number; how?: How
  /** its own drawing runs from `in` for this long (default 1), so many times */ run?: number; turns?: number
  move?: readonly Move[]; /** the second it is gone */ out?: number
  /** shown only in a life (or a club) that has this */ if?: string; unless?: string
} & ({k: 'art'; art: Art} | {k: 'print'; src: typeof PRINTS[number]} | {k: 'cut'; src: typeof CUTS[number]} | {k: 'say'; key: string} | {k: 'pen'; key: string} | {k: 'drawn'; d: Drawn; n?: number; v?: string})
/** a wash over the whole picture: the photographer's flash, a dark, the blue of a screen */
export type Wash = {at: number; dur: number; kind: 'flash' | 'dark' | 'blue' | 'black'; a: number; /** how it goes: in and out, or in and held to the end of the beat */ hold?: boolean}
export type Beat = {dur: number; /** where it lies from the beat before it */ go?: Pt; /** how near: 1 is 390 units across */ z?: number; /** how much nearer by its end */ push?: number; things: readonly Thing[]; /** a sound, its second, and `seen` when the picture already says what it is (a drawer borrows the door's sound: "[A door]" would be untrue) */ cues?: readonly (readonly [number, string, 'seen'?])[]; wash?: readonly Wash[]}
export type Paper = {to: number; /** opens on the things, not on a print of him (the first one: there is no year before it) */ cold?: boolean; /** nothing plays under it */ silent?: boolean; beats: readonly Beat[]}

/** the seconds of the print it opens on, of the glide between places, and of the print it goes down into */
export const OPEN = 1.7, GLIDE = 0.75, CLOSE = 2.5, DIVE = 1.05
/** the glass, in units, and how many pixels a unit is */
export type View = {w: number; h: number; k: number}
export const viewOf = (px: number, py: number): View => { const k = Math.min(px / 390, py / 600) || 1; return {w: px / k, h: py / k, k} }

const clamp = (n: number, a = 0, b = 1) => (n < a ? a : n > b ? b : n)
const smooth = (k: number) => { const c = clamp(k); return c * c * c * (c * (c * 6 - 15) + 10) }
const out3 = (k: number) => 1 - (1 - clamp(k)) ** 3
const mix = (a: number, b: number, k: number) => a + (b - a) * k

type Stop = {t0: number; t1: number; x: number; y: number; z0: number; z1: number}
export type Layout = {len: number; /** each beat's own start, once the glide to it is over it has fully arrived */ at: readonly number[]; spot: readonly Pt[]; open: Pt | null; close: Pt; stops: readonly Stop[]; /** how near the camera stands to a print on the paper */ far: number}
/** where everything lies: the prints above and below the row of beats, clear of them on any glass */
export function layoutOf(f: Paper, v: View): Layout {
  const spot: Pt[] = [], at: number[] = [], stops: Stop[] = [], far = 0.42
  let x = 0, y = 0, t = f.cold ? 0 : OPEN
  f.beats.forEach((b, i) => { if (i) { x += b.go?.x ?? 460; y += b.go?.y ?? 60 } spot.push({x, y}); at.push(t); t += b.dur })
  const first = spot[0]!, last = spot[spot.length - 1]!
  const open = f.cold ? null : {x: first.x - 90, y: first.y - v.h * 1.12 - 260}, close = {x: last.x + 70, y: last.y + v.h * 1.12 + 260}, len = t + CLOSE
  if (open) stops.push({t0: 0, t1: 0.12, x: open.x, y: open.y, z0: 1, z1: 1}, {t0: 1.0, t1: OPEN - 0.25, x: open.x, y: open.y + 18, z0: far, z1: far * 1.03})
  f.beats.forEach((b, i) => { const s = at[i]!, z = b.z ?? 1, p = spot[i]!
    stops.push({t0: s + (i || open ? GLIDE - 0.25 : 0), t1: s + b.dur - 0.25, x: p.x, y: p.y, z0: z, z1: z * (1 + (b.push ?? 0.05))}) })
  stops.push({t0: t + GLIDE - 0.1, t1: len - DIVE, x: close.x, y: close.y + 18, z0: far, z1: far * 1.04}, {t0: len - 0.04, t1: len, x: close.x, y: close.y, z0: 1, z1: 1})
  return {len, at, spot, open, close, stops, far}
}
export const paperLength = (f: Paper): number => (f.cold ? 0 : OPEN) + f.beats.reduce((n, b) => n + b.dur, 0) + CLOSE
/** the second he turns: the print he came from is off the glass and the next is not on it */
export const paperTurn = (f: Paper): number => (f.cold ? 0 : OPEN) + GLIDE + 0.2

export type Lens = {x: number; y: number; z: number; r: number}
/** the camera at a second: a glide with no corner in it (the speed it leaves a hold with is the speed it had in it) */
export function lensAt(L: Layout, t: number): Lens {
  const S = L.stops
  let i = 0; while (i < S.length - 1 && t >= S[i + 1]!.t0) i++
  const a = S[i]!, b = S[i + 1]
  let x = a.x, y = a.y, z = mix(a.z0, a.z1, a.t1 > a.t0 ? clamp((t - a.t0) / (a.t1 - a.t0)) : 1)
  if (b && t > a.t1) {
    const d = b.t0 - a.t1, k = clamp((t - a.t1) / d), e = smooth(k), lift = Math.min(0.16, Math.hypot(b.x - a.x, b.y - a.y) / 4200)
    x = mix(a.x, b.x, e); y = mix(a.y, b.y, e)
    // the zoom is even to the eye (its logarithm moves), and a long glide draws back a little on its way
    z = Math.exp(mix(Math.log(a.z1), Math.log(b.z0), e)) * (1 - lift * Math.sin(Math.PI * k) ** 2)
  }
  // a hand holds it: nothing at the two ends, where the print must be the glass itself
  const h = (L.open ? smooth(t / 0.9) : 1) * smooth((L.len - t) / 0.9)
  return {x: x + h * (3.2 * Math.sin(t * 1.31) + 1.4 * Math.sin(t * 2.9 + 1)), y: y + h * (2.6 * Math.sin(t * 1.07 + 2) + 1.2 * Math.sin(t * 2.3)), z, r: h * (0.55 * Math.sin(t * 0.9 + 0.6) + 0.2 * Math.sin(t * 2.1))}
}

export type Spot = {x: number; y: number; r: number; s: number; o: number; /** its own drawing, 0 to 1 */ p: number}
/** a thing at a second of its beat; `dim` is how much of the light it has (the hero of another beat stands back) */
export function thingAt(th: Thing, sec: number, beatLen: number): Spot {
  const at = th.in ?? 0, how = th.how ?? 'set', k = how === 'set' ? 1 : clamp((sec - at) / (how === 'stamp' ? 0.2 : how === 'fade' ? 0.4 : 0.46)), e = out3(k)
  let x = th.x, y = th.y, r = th.r ?? 0, s = 1, o = how === 'set' ? 1 : clamp((sec - at) / 0.12)
  if (how === 'drop') { s = 1 + 0.42 * (1 - e); r += (1 - e) * 9; y -= (1 - e) * 46 }
  else if (how === 'stamp') { s = k < 1 ? mix(2.1, 0.96, k * k) : 1 - 0.04 * Math.exp(-(sec - at - 0.2) * 14) }
  else if (how === 'left') { x -= (1 - e) * 420; r -= (1 - e) * 14 } else if (how === 'right') { x += (1 - e) * 420; r += (1 - e) * 14 }
  else if (how === 'up') y += (1 - e) * 460; else if (how === 'down') y -= (1 - e) * 460
  let from = {x: th.x, y: th.y, r: th.r ?? 0, s: 1, o: 1}, t0 = at
  for (const [t1, to] of th.move ?? []) {
    const next = {...from, ...to}, m = smooth((sec - t0) / Math.max(0.01, t1 - t0))
    x += (next.x - from.x) * m; y += (next.y - from.y) * m; r += (next.r - from.r) * m; s *= mix(from.s, next.s, m) / from.s; o *= from.o > 0.001 ? mix(from.o, next.o, m) / from.o : sec > t0 ? 1 : 0
    from = next; t0 = t1
  }
  if (th.out !== undefined) o *= 1 - clamp((sec - th.out) / 0.12)
  void beatLen
  return {x, y, r, s, o: clamp(o), p: clamp((sec - at) / (th.run ?? 1)) * (th.turns ?? 1)}
}
/** how much light a beat has: the one in the picture all of it, its neighbours a third */
export const focusOf = (L: Layout, i: number, t: number): number => {
  const a = L.at[i]!, z = L.at[i + 1] ?? L.len - CLOSE
  return mix(0.34, 1, Math.min(i || L.open ? smooth((t - a + 0.1) / 0.5) : 1, 1 - smooth((t - z) / 0.6)))
}
/** a light that is held goes out while the lens travels, never in one frame */
const FADE = 0.55
export type WashNow = {kind: Wash['kind']; a: number} | null
export function washAt(f: Paper, L: Layout, t: number, /** a held frame has the light of the middle of its beat, whole: nothing comes or goes in it */ still = false): WashNow {
  // the photograph is taken: the light of it is still on the glass when the film opens
  if (L.open && t < 0.5) return {kind: 'flash', a: (1 - smooth(t / 0.5)) * 0.9}
  let best: WashNow = null
  f.beats.forEach((b, i) => { const sec = t - L.at[i]!, held = still && sec >= 0 && sec < b.dur
    for (const w of b.wash ?? []) { const x = (held ? b.dur / 2 : sec) - w.at, over = w.hold && !held ? FADE : 0; if (x < 0 || x > w.dur + over) continue
      const k = Math.min(1, x / w.dur), a = w.a * (w.kind === 'flash' ? (1 - k) ** 2 : held ? 1 : Math.min(1, k * 5, w.hold ? 1 - smooth((x - w.dur) / FADE) : (1 - k) * 5)); if (!best || a > best.a) best = {kind: w.kind, a} } })
  return best
}
/** the sounds of the film by its own second */
export function paperCues(f: Paper): {at: number; cue: string; seen?: boolean}[] {
  const out: {at: number; cue: string; seen?: boolean}[] = f.cold ? [] : [{at: 0, cue: 'flash'}]
  let t = f.cold ? 0 : OPEN
  for (const b of f.beats) { for (const [at, cue, seen] of b.cues ?? []) out.push({at: t + at, cue, ...(seen ? {seen: true} : {})}); t += b.dur }
  out.push({at: t + 0.85, cue: 'year'})
  return out.sort((a, b) => a.at - b.at)
}
/** with less motion asked for, the film is its held frames: the middle of each place, cut to cut, everything already there */
export const heldAt = (f: Paper, L: Layout, t: number): number => {
  if (L.open && t < OPEN) return OPEN - 0.26
  for (let i = f.beats.length - 1; i >= 0; i--) if (t >= L.at[i]!) { const e = L.at[i]! + f.beats[i]!.dur; return t < e ? e - 0.26 : L.len - DIVE - 0.02 }
  return OPEN - 0.26
}
/** where a point of the paper is on the glass, in pixels */
export const toGlass = (c: Lens, v: View, p: Pt): Pt => { const a = (c.r * Math.PI) / 180, dx = (p.x - c.x) * c.z * v.k, dy = (p.y - c.y) * c.z * v.k; return {x: (v.w * v.k) / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: (v.h * v.k) / 2 + dx * Math.sin(a) + dy * Math.cos(a)} }
/** a print is the glass itself, laid on the paper: the street under it is drawn at the print's own size and angle */
export type Hole = {x: number; y: number; z: number; r: number}
export function holeAt(L: Layout, v: View, t: number, c: Lens): Hole | null {
  const mid = (L.stops[L.open ? 2 : 0]!.t0 + L.at[L.at.length - 1]!) / 2, p = t < Math.max(mid, L.at[0]! + GLIDE) ? L.open : L.close
  if (!p) return null
  const g = toGlass(c, v, p), cs = Math.abs(Math.cos((c.r * Math.PI) / 180)), sn = Math.abs(Math.sin((c.r * Math.PI) / 180)), hx = (v.w * cs + v.h * sn) * v.k * c.z / 2, hy = (v.w * sn + v.h * cs) * v.k * c.z / 2
  if (g.x < -hx || g.x > v.w * v.k + hx || g.y < -hy || g.y > v.h * v.k + hy) return null
  return {x: g.x, y: g.y, z: c.z, r: c.r}
}
/** nothing of the street is in the picture now, nor in the half second to come: it need not be drawn */
export const coveredAt = (f: Paper, v: View, t: number): boolean => { const L = layoutOf(f, v); return [0, 0.25, 0.5].every(d => !holeAt(L, v, t + d, lensAt(L, t + d))) }
