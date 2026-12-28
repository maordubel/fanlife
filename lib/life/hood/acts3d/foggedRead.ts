/**
 * LIFE · the acts in the street — WHAT HE SEES IN IT (`no-radio-today`). A boy draws on a fogged window and his father answers
 * on the same glass. This file is the father's eye: it looks at the lines (never at a word, a name or a picture library) and says
 * what kind of a thing they are, and what he adds to it. Whatever the finger did, there is an answer, and it is always kind:
 * a line he cannot read gets a tiny man in a scarf who looks up at it and scratches his head.
 *
 * Two lines that cross in their middles, or bend, are always a window: he closes its four sides. Handwriting is underlined and
 * never touched. Pure: metres on the glass, `v` along the car (forward is +), `y` up.
 */
export type P2 = {v: number; y: number}
export type Line2 = readonly P2[]
/** what kind of a thing it is */
export type Sort = 'none' | 'rub' | 'dot' | 'eyes' | 'stars' | 'wheels' | 'cross' | 'words' | 'face' | 'heart' | 'smile' | 'wool' | 'ring' | 'three' | 'four' | 'posts' | 'flat' | 'post' | 'wave' | 'person' | 'home' | 'star' | 'spiral' | 'odd'
/** what it became */
export type Thing = 'ball' | 'face' | 'snail' | 'kite' | 'car' | 'window' | 'line' | 'arrow' | 'balloon' | 'sheep' | 'boat' | 'house' | 'tv' | 'goal' | 'road' | 'scarf' | 'flag' | 'flower' | 'man' | 'friend' | 'comet' | 'heart' | 'ring'
/** the pane, and what of it a hand from the driver's seat gets to */
export const PANE = {v0: -0.4, v1: 0.46, y0: 0.76, y1: 1.42} as const
export const HIS = {v0: -0.12, v1: 0.42, y0: 0.82, y1: 1.32} as const

const hyp = Math.hypot, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const lengthOf = (l: Line2): number => { let n = 0; for (let i = 1; i < l.length; i++) n += hyp(l[i]!.v - l[i - 1]!.v, l[i]!.y - l[i - 1]!.y); return n }
export type Box = {v0: number; v1: number; y0: number; y1: number; w: number; h: number; v: number; y: number}
export const boxOf = (ls: readonly Line2[]): Box => {
  let v0 = 9, v1 = -9, y0 = 9, y1 = -9; for (const l of ls) for (const p of l) { v0 = Math.min(v0, p.v); v1 = Math.max(v1, p.v); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
  return {v0, v1, y0, y1, w: v1 - v0, h: y1 - y0, v: (v0 + v1) / 2, y: (y0 + y1) / 2}
}
const diag = (b: Box) => hyp(b.w, b.h)
/** the corners of a line, the wobble of a finger taken out (Ramer, Douglas, Peucker) */
export function simple(l: Line2, eps: number): P2[] {
  if (l.length < 3) return [...l]
  const a = l[0]!, b = l[l.length - 1]!, L = hyp(b.v - a.v, b.y - a.y); let far = 0, at = 0
  for (let i = 1; i < l.length - 1; i++) { const p = l[i]!, d = L < 1e-4 ? hyp(p.v - a.v, p.y - a.y) : Math.abs((b.v - a.v) * (p.y - a.y) - (b.y - a.y) * (p.v - a.v)) / L; if (d > far) { far = d; at = i } }
  return far <= eps ? [a, b] : [...simple(l.slice(0, at + 1), eps).slice(0, -1), ...simple(l.slice(at), eps)]
}
const areaOf = (l: Line2) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i]!, b = l[(i + 1) % l.length]!; s += a.v * b.y - b.v * a.y } return Math.abs(s) / 2 }
/** how often a line crosses itself: a star, a knot, a ring gone round twice */
function knots(l: Line2): number { const s = simple(l, 0.006); let n = 0; for (let i = 1; i < s.length; i++) for (let j = i + 2; j < s.length; j++) { if (i === 1 && j === s.length - 1) continue; if (meets(s[i - 1]!, s[i]!, s[j - 1]!, s[j]!)) n++ } return n }
/** a ring a child draws in a moving car does not meet itself: a gap of a sixth of the way round is closed */
const closes = (l: Line2) => { const n = lengthOf(l), b = boxOf([l]), a = l[0]!, z = l[l.length - 1]!; return n > 0.07 && Math.min(b.w, b.h) > 0.28 * Math.max(b.w, b.h) && hyp(a.v - z.v, a.y - z.y) < Math.max(0.016, 0.17 * n) && areaOf(l) > 0.4 * b.w * b.h && knots(l) < 3 }
/** two pieces of line cross, and how far along each */
const meets = (a: P2, b: P2, c: P2, d: P2): [number, number] | null => { const rx = b.v - a.v, ry = b.y - a.y, sx = d.v - c.v, sy = d.y - c.y, k = rx * sy - ry * sx; if (Math.abs(k) < 1e-9) return null; const t = ((c.v - a.v) * sy - (c.y - a.y) * sx) / k, u = ((c.v - a.v) * ry - (c.y - a.y) * rx) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null }
/** do two lines cross in the middle of both? */
function crossed(p: Line2, q: Line2): boolean {
  const a = simple(p, 0.008), b = simple(q, 0.008), A = lengthOf(a), B = lengthOf(b); let x = 0
  for (let i = 1; i < a.length; i++) { const la = hyp(a[i]!.v - a[i - 1]!.v, a[i]!.y - a[i - 1]!.y); let y = 0
    for (let j = 1; j < b.length; j++) { const lb = hyp(b[j]!.v - b[j - 1]!.v, b[j]!.y - b[j - 1]!.y), m = meets(a[i - 1]!, a[i]!, b[j - 1]!, b[j]!); if (m) { const s = (x + m[0] * la) / A, t = (y + m[1] * lb) / B; if (s > 0.22 && s < 0.78 && t > 0.22 && t < 0.78) return true } y += lb }
    x += la }
  return false
}
/** how often it turns back, up or down */
const turnsBack = (l: Line2, by: number): number => { let n = 0, dir = 0, top = l[0]!.y; for (const p of l) { if (dir >= 0 && p.y < top - by) { if (dir) n++; dir = -1; top = p.y } else if (dir <= 0 && p.y > top + by) { if (dir) n++; dir = 1; top = p.y } else if (dir > 0 ? p.y > top : dir < 0 ? p.y < top : false) top = p.y } return n }
const inside = (b: Box, c: Box) => c.v > b.v0 && c.v < b.v1 && c.y > b.y0 && c.y < b.y1 && c.w < b.w * 0.8 && c.h < b.h * 0.8
/** how high the line stands at `v` (its top) */
const topAt = (l: Line2, v: number, r: number) => l.reduce((m, p) => (Math.abs(p.v - v) <= r ? Math.max(m, p.y) : m), -9)

/** the star of one line: five points, and it crosses itself five times */
const star = (l: Line2): boolean => { const b = boxOf([l]), a = l[0]!, z = l[l.length - 1]!; if (l.length < 6 || hyp(a.v - z.v, a.y - z.y) > 0.3 * diag(b)) return false; const k = simple(l, 0.09 * diag(b)).length - 1, x = knots(l); return k === 5 && x >= 4 && x <= 6 }

/** how much of its own box is touched (a ring gone round four times is still a ring) */
function covers(ls: readonly Line2[], B: Box): number { const c = 0.012, w = Math.ceil(B.w / c), h = Math.ceil(B.h / c), on = new Set<number>(); for (const l of ls) for (const q of l) on.add(Math.min(w - 1, Math.floor((q.v - B.v0) / c)) + w * Math.min(h - 1, Math.floor((q.y - B.y0) / c))); return on.size / Math.max(1, w * h) }

export function sortOf(all: readonly Line2[]): Sort {
  const ls = all.filter(l => l.length); if (!ls.length) return 'none'
  const B = boxOf(ls), D = diag(B), T = ls.reduce((n, l) => n + lengthOf(l), 0)
  if (ls.every(l => diag(boxOf([l])) < 0.022)) return ls.length === 1 ? 'dot' : ls.length === 2 ? 'eyes' : 'stars'
  // the flat of a hand going back and forth: there is no line left in it
  if (B.w * B.h > 0.006 && T * 0.02 > 0.62 * B.w * B.h && covers(ls, B) > 0.6) return 'rub'
  // a head, and arms and legs under it (whatever crosses there is his arms, not a window)
  { const heads = ls.filter(l => diag(boxOf([l])) >= 0.022 && closes(l)); if (heads.length) { const h = heads.reduce((a, b) => (boxOf([b]).y > boxOf([a]).y ? b : a)), H = boxOf([h]), under = ls.filter(l => l !== h && diag(boxOf([l])) >= 0.022), U = boxOf(under.length ? under : [h]); if (under.length > 1 && H.w < 0.8 * B.w && H.h < 0.55 * B.h && B.h > 0.9 * B.w && U.y1 < H.y + 0.3 * H.h && Math.abs(U.v - H.v) < 0.5 * B.w && !under.some(closes)) return 'person' } }
  const big = ls.filter(l => diag(boxOf([l])) >= 0.022), rings = big.filter(closes), rest = ls.filter(l => !rings.includes(l))
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) if (!closes(big[i]!) && !closes(big[j]!) && Math.min(lengthOf(big[i]!), lengthOf(big[j]!)) > 0.3 * D && crossed(big[i]!, big[j]!)) return 'cross'
  if (rings.length === 2) { const a = boxOf([rings[0]!]), b = boxOf([rings[1]!]), k = diag(a) / diag(b); if (k > 0.5 && k < 2 && Math.abs(a.y - b.y) < 0.6 * Math.max(a.h, b.h) && Math.abs(a.v - b.v) > 0.7 * Math.max(a.w, b.w)) return 'wheels' }
  const out = [...rings].sort((a, b) => areaOf(b) - areaOf(a))[0]
  if (out && ls.some(l => l !== out && inside(boxOf([out]), boxOf([l])))) return 'face'
  // small marks side by side: he wrote something
  if (ls.length >= 3 && B.w > 1.5 * B.h && ls.filter(l => boxOf([l]).w < 0.45 * B.w).length >= 0.75 * ls.length) return 'words'
  if (ls.length > 2 && !rings.length) { const e = ends(ls, B); if (e) return e; return 'odd' }
  if (rings.length === 1 && lengthOf(rest.flat()) < 0.35 * D || (rings.length === 1 && !rest.length)) {
    const l = rings[0]!, b = boxOf([l]), mid = topAt(l, b.v, 0.08 * b.w), left = Math.max(topAt(l, b.v0 + 0.27 * b.w, 0.07 * b.w)), right = topAt(l, b.v0 + 0.73 * b.w, 0.07 * b.w), low = l.reduce((m, p) => (p.y < m.y ? p : m))
    if (mid < Math.min(left, right) - 0.07 * b.h && Math.abs(low.v - b.v) < 0.25 * b.w) return 'heart'
    if (star(l)) return 'star'
    if (areaOf(l) > 1.02 * b.w * b.h) return 'spiral'
    if (lengthOf(l) > 3.4 * (b.w + b.h)) return 'wool'
    // walls and a roof in one line: a point on top, a corner on each side under it
    { const near = (v: number, y: number) => Math.min(...l.map(q => hyp((q.v - v) / b.w, (q.y - y) / b.h))); if (mid > Math.max(left, right) + 0.1 * b.h && near(b.v0, b.y0) < 0.12 && near(b.v1, b.y0) < 0.12 && areaOf(l) > 0.64 * b.w * b.h) return 'home' }
    const s = simple([...l, l[0]!], 0.075 * diag(b)), k = s.length - 1, fill = areaOf(l) / (b.w * b.h)
    if (fill < 0.63 && k <= 5) return 'three'
    if (fill > 0.84 || (k === 4 && fill > 0.8)) return 'four'
    return 'ring'
  }
  if (ls.length === 1 && star(ls[0]!)) return 'star'
  if (ls.length === 1) {
    const l = ls[0]!, n = lengthOf(l), a = l[0]!, z = l[l.length - 1]!, far = hyp(a.v - z.v, a.y - z.y)
    if (far / n > 0.93) return Math.abs(a.v - z.v) >= Math.abs(a.y - z.y) ? 'flat' : 'post'
    const back = turnsBack(l, 0.18 * Math.max(B.h, 0.02))
    if (B.w > 1.5 * B.h && back >= 2 && back <= 14 && n < 4.4 * B.w) return 'wave'
    if (n > 3.6 * D) return 'wool'
    const e = ends(ls, B); if (e) return e
    return B.h < 0.22 * B.w ? 'flat' : B.w < 0.2 * B.h ? 'post' : 'odd'
  }
  return ends(ls, B) ?? 'odd'
}
/** open below (posts and a bar) or open above (a smile) */
function ends(ls: readonly Line2[], B: Box): Sort | null {
  if (B.w < 0.03 || B.h < 0.2 * B.w) return null
  const pts = ls.flat(), at = (v: number, y: number) => Math.min(...pts.map(p => hyp((p.v - v) / B.w, (p.y - y) / B.h)))
  const bl = at(B.v0, B.y0), br = at(B.v1, B.y0), bm = at(B.v, B.y0), tl = at(B.v0, B.y1), tr = at(B.v1, B.y1), tm = at(B.v, B.y1)
  if (bl < 0.24 && br < 0.24 && bm > 0.3 && tm < 0.24) return 'posts'
  if (tl < 0.24 && tr < 0.24 && tm > 0.3 && bm < 0.24) return 'smile'
  return null
}

/* ─── what he adds ─── */
const MADE: Readonly<Record<Sort, readonly Thing[]>> = {none: ['ring'], rub: ['ball'], dot: ['ball', 'flower'], eyes: ['face'], stars: ['kite'], wheels: ['car'], cross: ['window'], words: ['line'], face: ['scarf', 'face'], heart: ['balloon', 'arrow'], smile: ['face', 'boat'], wool: ['sheep'],
  ring: ['ball', 'snail', 'face'], three: ['boat', 'house'], four: ['house', 'tv'], posts: ['goal', 'house'], flat: ['road', 'scarf'], post: ['flag', 'flower'], wave: ['boat', 'snail'], person: ['friend'], home: ['house'], star: ['comet'], spiral: ['snail'], odd: ['man']}
/** which of them it is this time: never the same twice in one ride, while there is another */
export const thingOf = (k: Sort, seed: number, had: readonly Thing[]): Thing => { const all = MADE[k], from = Math.abs(Math.floor(seed)) % all.length, turn = [...all.slice(from), ...all.slice(0, from)]; return turn.find(x => !had.includes(x)) ?? (k === 'none' ? 'ring' : had.includes('man') ? turn[0]! : 'man') }

const p = (v: number, y: number): P2 => ({v, y})
const arc = (v: number, y: number, rv: number, ry: number, a0 = 0, a1 = Math.PI * 2, n = 18): P2[] => Array.from({length: n + 1}, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return p(v + Math.cos(a) * rv, y + Math.sin(a) * ry) })
const poly = (...q: readonly (readonly [number, number])[]): P2[] => q.map(([v, y]) => p(v, y))
const dot = (v: number, y: number, r = 0.004): P2[] => arc(v, y, r, r, 0, Math.PI * 2, 6)

/** the lines he adds, in the order he draws them; they stay where his hand gets to */
export function answerOf(k: Sort, what: Thing, ls: readonly Line2[]): P2[][] {
  const raw = ls.length ? boxOf(ls) : boxOf([[p(0.1, 1.02), p(0.2, 1.12)]])
  // (a dot has no size: what is drawn round it does)
  const m = Math.max(0.05, 0), B: Box = raw.w < 0.02 && raw.h < 0.02 ? {v0: raw.v - m, v1: raw.v + m, y0: raw.y - m, y1: raw.y + m, w: 2 * m, h: 2 * m, v: raw.v, y: raw.y} : raw
  const {v, y, w, h, v0, v1, y0, y1} = B, r = Math.max(0.03, Math.min(w, h) / 2), s = clamp(Math.max(w, h) * 0.5, 0.06, 0.13)
  const lines = ((): P2[][] => { switch (what) {
    case 'ring': return [arc(0.16, 1.06, 0.032, 0.032, Math.PI / 2, Math.PI * 2.5)]
    case 'ball': { const five = [0, 1, 2, 3, 4].map(i => Math.PI / 2 + (i * Math.PI * 2) / 5), q = r * 0.36, own = k === 'rub' || k === 'dot', R = own ? (k === 'dot' ? 0.05 : 0.055) : r
      // (into what he rubbed clean: a breath, and a ball in the new fog)
      const c = own ? p(v, y) : p(v, y), rv = own ? R : w / 2, ry = own ? R : h / 2, g = own ? R * 0.38 : q
      return [...(own ? [arc(c.v, c.y, R, R, Math.PI / 2, Math.PI * 2.5)] : []), [...five, five[0]!].map(a => p(c.v + Math.cos(a) * g, c.y + Math.sin(a) * g)), ...five.map(a => [p(c.v + Math.cos(a) * g, c.y + Math.sin(a) * g), p(c.v + Math.cos(a) * rv * 0.9, c.y + Math.sin(a) * ry * 0.9)])] }
    case 'face': {
      if (k === 'eyes') { const e = Math.max(0.035, w * 0.9); return [arc(v, y - e * 0.35, e * 1.35, e * 1.45, Math.PI / 2, Math.PI * 2.5, 24), arc(v, y - e * 0.55, e * 0.6, e * 0.42, Math.PI * 1.12, Math.PI * 1.88, 8)] }
      if (k === 'smile') return [arc(v, y + h * 0.35, w * 0.86, Math.max(h, w * 0.8) * 0.95, Math.PI * 1.5, Math.PI * 3.5, 24), dot(v - w * 0.27, y1 + h * 0.18), dot(v + w * 0.27, y1 + h * 0.18)]
      // the hat of a man who goes to matches, and a ball of wool on it
      if (k === 'face') return [arc(v, y1 - h * 0.12, w * 0.46, h * 0.36, Math.PI, 0, 12), poly([v0 + w * 0.01, y1 - h * 0.12], [v1 - w * 0.01, y1 - h * 0.12]), arc(v, y1 + h * 0.33, w * 0.1, w * 0.1, -Math.PI / 2, Math.PI * 1.5, 10)]
      return [dot(v - w * 0.18, y + h * 0.12), dot(v + w * 0.18, y + h * 0.12), arc(v - w * 0.13, y - h * 0.14, w * 0.13, h * 0.09, 0, Math.PI, 7), arc(v + w * 0.13, y - h * 0.14, w * 0.13, h * 0.09, Math.PI, 0, 7)] }
    case 'snail': { const f = k === 'wave' ? 0.7 : 1; return k === 'wave' ? [arc(v1 + 0.02, y, 0.03, 0.03, Math.PI, Math.PI * 3), poly([v1 + 0.03, y + 0.03], [v1 + 0.04, y + 0.06]), poly([v1 + 0.015, y + 0.03], [v1 + 0.01, y + 0.06])]
      : [poly([v0 - w * 0.12, y0], [v1 + w * 0.3, y0], [v1 + w * 0.46, y0 + h * 0.2], [v1 + w * 0.42, y0 + h * 0.52 * f], [v1 + w * 0.22, y0 + h * 0.4]), poly([v1 + w * 0.42, y0 + h * 0.52], [v1 + w * 0.52, y0 + h * 0.82]), poly([v1 + w * 0.34, y0 + h * 0.5], [v1 + w * 0.32, y0 + h * 0.84]), ...(k === 'spiral' ? [] : [arc(v, y, w * 0.24, h * 0.24, 0, Math.PI * 1.6, 10)])] }
    case 'kite': { const pts = ls.map(l => { const b = boxOf([l]); return p(b.v, b.y) }).sort((a, b) => Math.atan2(a.y - y, a.v - v) - Math.atan2(b.y - y, b.v - v)), low = pts.reduce((a, b) => (b.y < a.y ? b : a)); return [[...pts, pts[0]!], Array.from({length: 13}, (_, i) => p(low.v + 0.018 * Math.sin(i * 1.1), low.y - i * 0.011))] }
    case 'car': return [poly([v0 - w * 0.04, y - h * 0.1], [v0 - w * 0.04, y1 + h * 0.18], [v0 + w * 0.2, y1 + h * 0.24], [v0 + w * 0.32, y1 + h * 0.85], [v1 - w * 0.34, y1 + h * 0.85], [v1 - w * 0.18, y1 + h * 0.24], [v1 + w * 0.05, y1 + h * 0.14], [v1 + w * 0.05, y - h * 0.1]), poly([v, y1 + h * 0.8], [v, y1 + h * 0.24])]
    case 'window': { const g = 0.012, a = v0 - g, b = v1 + g, c = y0 - g, d = y1 + g; return [poly([a, d], [b, d], [b, c], [a, c], [a, d]), arc(a, d, w * 0.34, h * 0.5, 0, -Math.PI / 2, 8), arc(b, d, w * 0.34, h * 0.5, Math.PI, Math.PI * 1.5, 8)] }
    case 'line': return [poly([v0 - 0.005, y0 - 0.02], [v0 + w * 0.5, y0 - 0.024], [v1 + 0.005, y0 - 0.02])]
    case 'arrow': return [poly([v0 - w * 0.3, y - h * 0.22], [v1 + w * 0.32, y + h * 0.3]), poly([v1 + w * 0.12, y + h * 0.36], [v1 + w * 0.32, y + h * 0.3], [v1 + w * 0.24, y + h * 0.08]), poly([v0 - w * 0.3, y - h * 0.22], [v0 - w * 0.42, y - h * 0.14]), poly([v0 - w * 0.3, y - h * 0.22], [v0 - w * 0.34, y - h * 0.38])]
    case 'balloon': return [Array.from({length: 12}, (_, i) => p(v + 0.012 * Math.sin(i * 0.9), y0 - i * 0.012)), arc(v, y0 - 0.155, 0.011, 0.011, Math.PI / 2, Math.PI * 2.5, 8), poly([v, y0 - 0.166], [v, y0 - 0.2]), poly([v, y0 - 0.17], [v + 0.004, y0 - 0.14])]
    case 'sheep': return [arc(v1 + w * 0.08, y + h * 0.12, Math.max(0.022, w * 0.16), Math.max(0.026, h * 0.2), Math.PI / 2, Math.PI * 2.5, 12), dot(v1 + w * 0.1, y + h * 0.16), ...[0.22, 0.38, 0.62, 0.78].map(q => poly([v0 + w * q, y0 + h * 0.04], [v0 + w * q, y0 - Math.max(0.03, h * 0.24)]))]
    case 'boat': return k === 'three' ? [poly([v, y0], [v, y0 - h * 0.16]), poly([v0 - w * 0.1, y0 - h * 0.16], [v1 + w * 0.1, y0 - h * 0.16], [v1 - w * 0.12, y0 - h * 0.42], [v0 + w * 0.12, y0 - h * 0.42], [v0 - w * 0.1, y0 - h * 0.16])]
      : k === 'smile' ? [poly([v0, y1], [v1, y1]), poly([v, y1], [v, y1 + w * 0.7], [v + w * 0.36, y1 + w * 0.16], [v, y1 + w * 0.16])]
        : [poly([v - s * 0.5, y1 + s * 0.24], [v + s * 0.5, y1 + s * 0.24], [v + s * 0.32, y1 + 0.004], [v - s * 0.32, y1 + 0.004], [v - s * 0.5, y1 + s * 0.24]), poly([v, y1 + s * 0.24], [v, y1 + s * 0.95], [v + s * 0.36, y1 + s * 0.36], [v, y1 + s * 0.36])]
    // (it has its roof: a door, a chimney, and somebody is in)
    case 'house': return k === 'home' ? [poly([v - w * 0.12, y0], [v - w * 0.12, y0 + h * 0.32], [v + w * 0.12, y0 + h * 0.32], [v + w * 0.12, y0]), poly([v + w * 0.2, y1 - h * 0.13], [v + w * 0.2, y1 + h * 0.08], [v + w * 0.34, y1 + h * 0.08], [v + w * 0.34, y1 - h * 0.21]), Array.from({length: 10}, (_, i) => p(v + w * 0.27 - i * w * 0.045 + w * 0.05 * Math.sin(i * 1.3), y1 + h * 0.14 + i * h * 0.03))] : k === 'three' ? [poly([v0 + w * 0.08, y0], [v0 + w * 0.08, y0 - w * 0.62], [v1 - w * 0.08, y0 - w * 0.62], [v1 - w * 0.08, y0]), poly([v - w * 0.1, y0 - w * 0.62], [v - w * 0.1, y0 - w * 0.3], [v + w * 0.1, y0 - w * 0.3], [v + w * 0.1, y0 - w * 0.62])]
      : [poly([v0 - w * 0.08, y1], [v, y1 + w * 0.45], [v1 + w * 0.08, y1]), poly([v - w * 0.12, y0], [v - w * 0.12, y0 + h * 0.45], [v + w * 0.12, y0 + h * 0.45], [v + w * 0.12, y0]), ...(k === 'posts' ? [poly([v0, y0], [v1, y0])] : [])]
    case 'tv': return [poly([v, y1], [v - w * 0.24, y1 + h * 0.4]), poly([v, y1], [v + w * 0.24, y1 + h * 0.4]), poly([v0 + w * 0.2, y0], [v0 + w * 0.14, y0 - h * 0.16]), poly([v1 - w * 0.2, y0], [v1 - w * 0.14, y0 - h * 0.16]), dot(v1 - w * 0.13, y1 - h * 0.2), dot(v1 - w * 0.13, y1 - h * 0.4)]
    case 'goal': return [...[0.25, 0.5, 0.75].map(q => poly([v0 + w * q, y1 - h * 0.03], [v0 + w * q, y0])), ...[0.36, 0.68].map(q => poly([v0 + w * 0.02, y1 - h * q], [v1 - w * 0.02, y1 - h * q])), arc(v0 + w * 0.62, y0 + 0.016, 0.014, 0.014, Math.PI / 2, Math.PI * 2.5, 8)]
    case 'road': { const c = v, q = Math.min(0.055, Math.max(0.035, w * 0.2)), b = y1 + q * 0.34; return [arc(c - q * 0.62, b, q * 0.3, q * 0.3, Math.PI / 2, Math.PI * 2.5, 10), arc(c + q * 0.62, b, q * 0.3, q * 0.3, Math.PI / 2, Math.PI * 2.5, 10), poly([c - q * 1.2, b], [c - q * 1.2, b + q * 0.6], [c - q * 0.6, b + q * 0.66], [c - q * 0.4, b + q * 1.25], [c + q * 0.4, b + q * 1.25], [c + q * 0.7, b + q * 0.66], [c + q * 1.25, b + q * 0.55], [c + q * 1.25, b])] }
    case 'scarf': return k === 'flat' ? [poly([v0, y0], [v0, y0 - 0.045], [v1, y0 - 0.045], [v1, y0]), ...[0.012, 0.024, 0.036].flatMap(q => [poly([v0, y0 - q], [v0 - 0.02, y0 - q]), poly([v1, y0 - q], [v1 + 0.02, y0 - q])]), poly([v0 + w * 0.25, y0], [v0 + w * 0.25, y0 - 0.045]), poly([v0 + w * 0.75, y0], [v0 + w * 0.75, y0 - 0.045])]
      : [arc(v, y0 + h * 0.16, w * 0.42, h * 0.2, Math.PI * 1.04, Math.PI * 1.96, 10), arc(v, y0 + h * 0.02, w * 0.46, h * 0.2, Math.PI * 1.04, Math.PI * 1.96, 10), poly([v + w * 0.2, y0 - h * 0.12], [v + w * 0.24, y0 - h * 0.5], [v + w * 0.42, y0 - h * 0.47], [v + w * 0.36, y0 - h * 0.08])]
    case 'flag': { const q = Math.max(0.05, h * 0.42); return [poly([v, y1], [v + q * 1.3, y1 - q * 0.12], [v + q * 1.22, y1 - q * 0.72], [v, y1 - q * 0.66]), poly([v, y1 - q * 0.33], [v + q * 1.26, y1 - q * 0.42])] }
    case 'flower': { const q = k === 'dot' ? 0.022 : clamp(h * 0.16, 0.016, 0.03), c = p(v, k === 'dot' ? y : y1 + q); return [...[0, 1, 2, 3, 4].map(i => { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; return arc(c.v + Math.cos(a) * q * 1.1, c.y + Math.sin(a) * q * 1.1, q * 0.55, q * 0.55, a + Math.PI, a + Math.PI * 3, 9) }), k === 'dot' ? poly([v, y - q * 1.6], [v, y - 0.12]) : poly([v, y0 + h * 0.3], [v + q * 1.8, y0 + h * 0.48], [v + q * 1.2, y0 + h * 0.3], [v, y0 + h * 0.3])] }
    case 'heart': return []
    // somebody next to him, as big as he is, hand in hand
    case 'friend': { const d = v1 + w * 1.05 < HIS.v1 ? 1 : -1, c = d > 0 ? v1 + w * 0.55 : v0 - w * 0.55, q = h * 0.12, n = y1 - 2 * q; return [arc(c, y1 - q, q, q, -Math.PI / 2, Math.PI * 1.5, 14), poly([c, n], [c, y0 + h * 0.36], [c - w * 0.26, y0]), poly([c, y0 + h * 0.36], [c + w * 0.26, y0]), poly([c, n - h * 0.12], [c + d * w * 0.36, y0 + h * 0.42]), poly([c, n - h * 0.12], [d > 0 ? v1 : v0, n - h * 0.2])] }
    case 'comet': return [0.2, 0.5, 0.8].map((q, i) => poly([v0 - w * 0.06 + (i === 1 ? 0 : w * 0.06), y0 + h * q], [v0 - w * (i === 1 ? 0.95 : 0.7), y0 + h * (q - 0.22)]))
    case 'man': {
      // a tiny man in a scarf looks up at it, and scratches his head
      const right = v1 + 0.1 < HIS.v1, c = right ? Math.max(HIS.v0 + 0.05, v1 + 0.055) : Math.max(HIS.v0 + 0.05, v0 - 0.055), d = right ? 1 : -1, b = clamp(y0, HIS.y0 + 0.01, HIS.y1 - 0.15)
      return [arc(c, b + 0.118, 0.017, 0.018, Math.PI * 1.5, Math.PI * 3.5, 12), poly([c, b + 0.1], [c, b + 0.042], [c - 0.018, b]), poly([c, b + 0.042], [c + 0.018, b]), poly([c - 0.014, b + 0.097], [c + 0.014, b + 0.093], [c + 0.026 * d, b + 0.07]), poly([c, b + 0.084], [c + 0.034 * d, b + 0.1], [c + 0.016 * d, b + 0.134]), poly([c, b + 0.084], [c - 0.022 * d, b + 0.056])] }
  } })()
  return lines
}
/** what his hand gets to from the driver's seat, for a line that hangs on one of the boy's */
const FAR = {v0: -0.2, v1: 0.445, y0: PANE.y0 + 0.015, y1: PANE.y1 - 0.015} as const
const over = (b: Box) => Math.max(FAR.v0 - b.v0, b.v1 - FAR.v1, FAR.y0 - b.y0, b.y1 - FAR.y1)
/** moved, and made smaller if it must be, so that all of it is on the glass: never bent */
export function fit(ls: P2[][]): P2[][] {
  if (!ls.length) return ls
  const b = boxOf(ls), k = Math.min(1, (FAR.v1 - FAR.v0) / Math.max(1e-6, b.w), (FAR.y1 - FAR.y0) / Math.max(1e-6, b.h)), hw = (b.w * k) / 2, hh = (b.h * k) / 2, v = clamp(b.v, FAR.v0 + hw, FAR.v1 - hw), y = clamp(b.y, FAR.y0 + hh, FAR.y1 - hh)
  return ls.map(l => l.map(q => p(v + (q.v - b.v) * k, y + (q.y - b.y) * k)))
}
/** what he adds this time: something that has its place there. A hat with no room over the head is another thing, and where nothing has room the little man looks up at it */
export function replyTo(k: Sort, seed: number, had: readonly Thing[], ls: readonly Line2[]): {what: Thing; lines: P2[][]} {
  const first = thingOf(k, seed, had), tries: Thing[] = [first, ...MADE[k].filter(x => x !== first && !had.includes(x)), 'man']
  for (const what of tries) { const lines = answerOf(k, what, ls); if (over(boxOf(lines)) < 0.012) return {what, lines: fit(lines)} }
  return {what: 'man', lines: fit(answerOf(k, 'man', ls))}
}
/** he starts a thing and leaves it: half a heart, a goal with one post, a face with one eye, a house with no roof */
export const HALVES = ['heart', 'goal', 'face', 'house'] as const satisfies readonly Thing[]
export function halfOf(what: (typeof HALVES)[number], at: P2 = p(0.17, 1.04)): P2[][] {
  const {v, y} = at
  switch (what) {
    case 'heart': return [[...arc(v + 0.04, y + 0.03, 0.04, 0.04, Math.PI, 0, 9), p(v + 0.07, y - 0.012), p(v + 0.04, y - 0.05), p(v, y - 0.085)]]
    case 'goal': return [poly([v + 0.11, y - 0.07], [v + 0.11, y + 0.07], [v - 0.11, y + 0.07])]
    case 'face': return [arc(v, y, 0.075, 0.08, Math.PI / 2, Math.PI * 2.5, 24), dot(v + 0.027, y + 0.022)]
    case 'house': return [poly([v - 0.07, y + 0.02], [v - 0.07, y - 0.08], [v + 0.07, y - 0.08], [v + 0.07, y + 0.02])]
  }
}
