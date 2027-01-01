/**
 * LIFE · the look — the two new grounds from the street: Karaiskakis from June 2004 and AEK's Agia Sophia from September 2022
 * (docs/life/athens-rivals-reference.md, "from the street"). Karaiskakis is laid by its engineers' own drawings and the plan
 * its inside is built from; Agia Sophia by the map's outline and one picture from the air, so its heights are good to about
 * three metres. Nothing of the clubs is taken: no crest, no sponsor, no name. rivalOutside.ts puts it in its one mesh.
 */
import PLAN from '@/lib/life/hood/karaiskakis/plan.json'

type V = {x: number; z: number}
type RGB = [number, number, number]
export type FrontPen = {
  quad: (a: number[], b: number[], d: number[], e: number[], k: RGB, u?: number, v?: number) => void
  C: (hex: string) => RGB
  /** the outline's frame: middle, long axis, half length, half width */ fr: {c: V; u: V; L: number; W: number}
  ring: readonly V[]
  /** where the way in is: nothing stands across it */ gates: readonly V[]
  /** the way the map's north lies here */ north: V
}
/** a place round a bowl: its spot at any depth behind the first row, and which way is out */
type Station = {at: (d: number) => [number, number]; n: [number, number]; side: 'long' | 'short' | 'corner'; t: number}

/** a rounded box walked once: a station every bay or so, corners fanned */
function stations(a0: number, a1: number, b: number, r: number, bay: number, fan: number): Station[] {
  const o: Station[] = [], line = (p: [number, number], q: [number, number], n: [number, number], side: 'long' | 'short') => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(l / bay)); for (let i = 0; i < k; i++) { const m: [number, number] = [p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k]; o.push({at: d => [m[0] + n[0] * d, m[1] + n[1] * d], n, side, t: side === 'long' ? m[0] - (a0 + a1) / 2 : m[1]}) } }
  const arc = (cx: number, cy: number, from: number) => { for (let i = 0; i < fan; i++) { const g = from + i / fan * Math.PI / 2, n: [number, number] = [Math.cos(g), Math.sin(g)]; o.push({at: d => [cx + n[0] * (r + d), cy + n[1] * (r + d)], n, side: 'corner', t: i / fan}) } }
  line([a1, -b + r], [a1, b - r], [1, 0], 'short'); arc(a1 - r, b - r, 0); line([a1 - r, b], [a0 + r, b], [0, 1], 'long'); arc(a0 + r, b - r, Math.PI / 2)
  line([a0, b - r], [a0, -b + r], [-1, 0], 'short'); arc(a0 + r, -b + r, Math.PI); line([a0 + r, -b], [a1 - r, -b], [0, -1], 'long'); arc(a1 - r, -b + r, Math.PI * 1.5)
  return o
}

const lift = (k: RGB, by: number): RGB => [k[0] * by, k[1] * by, k[2] * by]

function tools(p: FrontPen, sa: number, sb: number) {
  const {c, u} = p.fr, w = {x: -u.z, z: u.x}
  /** a spot of the ground's own frame, in the world */ const P = (a: number, b: number, y: number): number[] => [c.x + (u.x * a * sa) + w.x * b * sb, y, c.z + (u.z * a * sa) + w.z * b * sb]
  const clear = (q: number[], far = 7.5) => !p.gates.some(g => Math.hypot(g.x - q[0]!, g.z - q[2]!) < far)
  /** a tube from one point to another: two crossed blades when it is thin, three faces when it is a post, four for a pier at the pavement */
  const bar = (a: number[], b: number[], r: number, k: RGB, sides = r < 0.22 ? 2 : 3) => { const d = [0, 1, 2].map(i => b[i]! - a[i]!), l = Math.hypot(d[0]!, d[1]!, d[2]!); if (l < 0.05) return
    const f = d.map(v => v / l), s = Math.abs(f[1]!) > 0.92 ? [1, 0, 0] : [f[2]!, 0, -f[0]!], sl = Math.hypot(s[0]!, s[1]!, s[2]!), e = s.map(v => v / sl), t = [f[1]! * e[2]! - f[2]! * e[1]!, f[2]! * e[0]! - f[0]! * e[2]!, f[0]! * e[1]! - f[1]! * e[0]!]
    const o = (q: number[], i: number) => { const g = (i + (sides === 4 ? 0.5 : 0)) / sides * Math.PI * 2, R = r * (sides === 4 ? Math.SQRT2 : 1.3), x = Math.cos(g) * R, y = Math.sin(g) * R; return [0, 1, 2].map(j => q[j]! + e[j]! * x + t[j]! * y) }
    if (sides === 2) { for (const m of [e, t]) { const w = (q: number[], g: number) => [0, 1, 2].map(j => q[j]! + m[j]! * r * g); p.quad(w(a, -1), w(a, 1), w(b, 1), w(b, -1), k, 1, l / 6) } return }
    for (let i = 0; i < sides; i++) p.quad(o(a, i), o(a, (i + 1) % sides), o(b, (i + 1) % sides), o(b, i), k, 1, l / 6) }
  /** a band all round, between two depths and heights */
  const loft = (S: Station[], d0: number, y0: number, d1: number, y1: number, k: RGB) => S.forEach((s, i) => { const e = S[(i + 1) % S.length]!, a = s.at(d0), b = e.at(d0), f = e.at(d1), g = s.at(d1); p.quad(P(...a, y0), P(...b, y0), P(...f, y1), P(...g, y1), k, Math.hypot(b[0] - a[0], b[1] - a[1]) / 6, Math.hypot(d1 - d0, y1 - y0) / 6) })
  /** the stretched skin of a roof: every bay rises between its beams, in cushions along its slope */
  const skin = (S: Station[], line: [number, number][], up: number, k: RGB, across = 3) => S.forEach((s, i) => { const e = S[(i + 1) % S.length]!, along = 1
    for (let j = 0; j + 1 < line.length; j++) { const [d0, y0] = line[j]!, [d1, y1] = line[j + 1]!
      const X = (f: number, g: number) => { const d = d0 + (d1 - d0) * g, a = s.at(d), b = e.at(d); return P(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, y0 + (y1 - y0) * g + up * Math.sin(Math.PI * f) * (j === 0 && g === 0 ? 0 /* (it is pulled straight at the eave) */ : 1)) }
      for (let f = 0; f < across; f++) for (let g = 0; g < along; g++) { const t = 1 - 0.1 * Math.abs(f - (across - 1) / 2); p.quad(X(f / across, g / along), X((f + 1) / across, g / along), X((f + 1) / across, (g + 1) / along), X(f / across, (g + 1) / along), [k[0] * t, k[1] * t, k[2] * t]) } } })
  /** the ground inside, seen only from above: its seats and its grass */
  const bowl = (S: Station[], d0: number, y0: number, d1: number, y1: number, seats: RGB, a: number) => { loft(S, d0, y0, d1, y1, seats); const g = p.C('#3f7a3c'), y = y0 - 0.6; p.quad(P(a - 52.5, -34, y), P(a + 52.5, -34, y), P(a + 52.5, 34, y), P(a - 52.5, 34, y), g, 8, 6) }
  return {P, clear, bar, loft, skin, bowl}
}

/**
 * Karaiskakis, June 2004. The engineers' paper: concrete to the walkway at 6.44 m with the shops under it; over it steel, a pair
 * of grey columns every 7.8 m and the stands' raked belly; a white skin on 14 red cantilevers about 39 m apart, each a pyramid
 * with its knee behind the wall, 35 m of reach and 10 m high; the boxes' long glass in the west.
 */
export function karaiskakisFront(p: FrontPen) {
  const R = PLAN.ring, sa = Math.min(1, p.fr.L / 102.8), sb = Math.min(1, p.fr.W / 85.5), T = tools(p, sa, sb), {P, bar} = T, S = stations(-R.x, R.x, R.z, R.r, PLAN.roof.bays, 9)
  const red = p.C('#b5202b'), white = p.C('#eeece6'), steel = p.C('#8d9296'), /** (nothing under the stand throws light back up in the game, as the walkway does) */ belly = lift(p.C('#c4c3be'), 2.2), con = p.C('#c6c2b8'), glass = p.C('#2b3c52'), deck = 6.44
  const [tipD, tipY] = PLAN.roof.tip as [number, number], [backD, backY] = PLAN.roof.back as [number, number], rear = PLAN.roof.truss.rear
  // the pavement: shop glass set back under the walkway, a column every bay, and the walkway's edge with its rail
  const ring = p.ring, inTo = (q: V, m: number) => { const x = p.fr.c.x - q.x, z = p.fr.c.z - q.z, l = Math.hypot(x, z) || 1; return {x: q.x + x / l * m, z: q.z + z / l * m} }
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!, l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.3) return; const f = inTo(a, 1.6), g = inTo(b, 1.6), W = (s: V, e: V, y0: number, y1: number, k: RGB) => p.quad([s.x, y0, s.z], [e.x, y0, e.z], [e.x, y1, e.z], [s.x, y1, s.z], k, l / 6, (y1 - y0) / 6)
    W(f, g, 0, 4.4, glass); W(f, g, 4.4, 5.6, con); W(a, b, 5.6, deck + 0.35, white); W(a, b, deck + 1.35, deck + 1.45, red)
    p.quad([a.x, 5.6, a.z], [b.x, 5.6, b.z], [g.x, 5.6, g.z], [f.x, 5.6, f.z], con, l / 6)
    p.quad([a.x, deck, a.z], [b.x, deck, b.z], [p.fr.c.x + (b.x - p.fr.c.x) * 0.72, deck, p.fr.c.z + (b.z - p.fr.c.z) * 0.72], [p.fr.c.x + (a.x - p.fr.c.x) * 0.72, deck, p.fr.c.z + (a.z - p.fr.c.z) * 0.72], con, l / 6, 4)
    const n = Math.max(1, Math.round(l / 7.8)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, q = [a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t], h = inTo({x: q[0]!, z: q[2]!}, 0.5); if (T.clear(q)) bar([h.x, 0, h.z], [h.x, 5.7, h.z], 0.36, con) } })
  // the stands over it: the raked belly, its steel rakers, the wall behind the last row, and the seats seen from above
  T.loft(S, 17, deck, 36.4, 16.4, belly); T.loft(S, 36.4, 16.4, 36.8, 19.4, p.C('#c9c9c5')); T.bowl(S, 4, 1.8, 36, 17.6, p.C('#a81f2a'), 0)
  const twin = (s: Station, d: number, y0: number, y1: number) => { const [a, b] = s.at(d), tx = -s.n[1], ty = s.n[0]; for (const k of [-0.42, 0.42]) bar(P(a + tx * k, b + ty * k, y0), P(a + tx * k, b + ty * k, y1), 0.17, steel) }
  S.forEach(s => { bar(P(...s.at(18), deck - 0.2), P(...s.at(36.6), 16.2), 0.2, steel); twin(s, 38, deck, backY)  })
  // the roof: its white skin between the beams, the thin lip behind, the ring truss that carries the lights in front
  const rise = (d: number) => backY + (tipY + 0.6 - backY) * (backD + 1 - d) / (backD + 1 - tipD)
  T.skin(S, [[backD + 1, backY], [27, rise(27)], [14.5, rise(14.5)], [tipD, tipY + 0.6]], 0.9, white, 2); T.loft(S, backD + 1, backY - 0.7, backD + 1, backY, white); T.loft(S, tipD, tipY - 1.5, tipD, tipY + 0.5, steel)
  // the boxes: a long dark window over the stand on the west
  const w = {x: -p.fr.u.z, z: p.fr.u.x}, east = {x: -p.north.z, z: p.north.x}, west = w.x * east.x + w.z * east.z > 0 ? -1 : 1
  for (const [y0, y1, k] of [[19.4, 20.1, white], [20.1, 22.9, glass], [22.9, 23.4, white]] as const) p.quad(P(-51, west * (R.z + 36.9), y0), P(51, west * (R.z + 36.9), y0), P(51, west * (R.z + 36.9), y1), P(-51, west * (R.z + 36.9), y1), k, 13, 0.5)
  // the fourteen red cantilevers
  const macro = (o: [number, number], n: [number, number]) => { const t = [-n[1], n[0]] as const, X = (d: number, k: number, y: number) => P(o[0] + n[0] * d + t[0] * k, o[1] + n[1] * d + t[1] * k, y), B = (a: number[], b: number[], r = 0.26) => bar(a, b, r, red)
    const h = 3.9, knee = [X(rear, -h, 26.4), X(rear, h, 26.4)], post = 37.7, apex = X(34.6, 0, backY + PLAN.roof.truss.deep + 2), tip = [X(tipD, -1.5, 28.4), X(tipD, 1.5, 28.4)], last = X(tipD + 4, 0, 30.2)
    for (const s of [0, 1]) { const k = s ? h : -h; B(X(40.4, k, deck), knee[s]!, 0.34); B(X(post, k, deck), X(post, k, 26.8), 0.34); B(knee[s]!, apex, 0.3); B(knee[s]!, tip[s]!, 0.32); B(X(post, k, 26.8), apex, 0.3); B(X(post, k, 18), knee[s]!, 0.24) }
    B(knee[0]!, knee[1]!, 0.3); B(tip[0]!, tip[1]!); B(apex, last, 0.32); B(last, tip[0]!); B(last, tip[1]!)
    for (let y = deck, i = 0; y < 25; y += 6.6, i++) { B(X(post, -h, y), X(post, h, y + 6.6), 0.16); B(X(post, h, y), X(post, -h, y + 6.6), 0.16); if (i > 1) B(X(post, -h, y), X(post, h, y), 0.18) }
    const N = 4, low = (i: number, s: number) => { const q = i / N, k = (h + (1.5 - h) * q) * s; return X(rear + (tipD - rear) * q, k, 26.4 + 2 * q) }, top = (i: number) => { const q = (i + 0.5) / N; return X(34.6 + (tipD + 4 - 34.6) * q, 0, backY + PLAN.roof.truss.deep + 2 + (30.2 - backY - PLAN.roof.truss.deep - 2) * q) }
    for (let i = 1; i < N; i++) for (const s of [-1, 1]) { B(low(i, s), top(i - 1), 0.14); B(low(i, s), top(Math.min(N - 1, i)), 0.14) } }
  for (const s of [-1, 1]) { for (const a of [-39, 0, 39]) macro([a, s * R.z], [0, s]); for (const b of [-19.5, 19.5]) macro([s * R.x, b], [s, 0]); for (const q of [-1, 1]) { const n: [number, number] = [s * Math.SQRT1_2, q * Math.SQRT1_2]; macro([s * (R.x - R.r) + n[0] * R.r, q * (R.z - R.r) + n[1] * R.r], n) } }
}

/**
 * Agia Sophia, September 2022: cream walls like a castle's with a row of small square openings under the eave, glass between
 * piers at the pavement, a gate between two tall slabs in the middle of each long side, a white skin in cushions with a dark
 * line at its foot, and a tower at every corner with stays to the roof. The low block at one end is the map's; its height is a guess.
 */
export function agiaSophiaFront(p: FrontPen) {
  const {c, u} = p.fr, w = {x: -u.z, z: u.x}, L = p.ring.map(q => [(q.x - c.x) * u.x + (q.z - c.z) * u.z, (q.x - c.x) * w.x + (q.z - c.z) * w.z] as const)
  // the bowl's own length is where the outline is wider than its low blocks
  const wide = L.filter(q => Math.abs(q[1]) > 0.57 * p.fr.W).map(q => q[0]), a0 = Math.min(...wide), a1 = Math.max(...wide), b = p.fr.W, T = tools(p, 1, 1), {P, bar} = T, mid = (a0 + a1) / 2, S = stations(a0, a1, b, 33, 7.2, 8)
  const cream = lift(p.C('#e6dcc6'), 1.12), pale = lift(p.C('#efe9da'), 1.12), stone = p.C('#d6cab0'), dark = p.C('#34383d'), hole = p.C('#5f5443'), line = p.C('#3d3a36'), white = p.C('#f1efe9'), eave = 14
  // the block at the end, only where the outline runs past the bowl
  const over = p.ring.map((q, i) => ({q, i, a: L[i]![0]})), low = over.filter(o => o.a > a1 + 6 || o.a < a0 - 6)
  if (low.length > 1) { const s = low[0]!.a > mid ? 1 : -1, e = s > 0 ? Math.max(...L.map(q => q[0])) : Math.min(...L.map(q => q[0])), h = 33.5, i = s > 0 ? a1 - 6 : a0 + 6, y = 5.4
    for (const [m, n, o, r] of [[e, -h, e, h], [i, -h, e, -h], [i, h, e, h]] as const) { p.quad(P(m, n, 0), P(o, r, 0), P(o, r, y), P(m, n, y), stone, 8, 1); p.quad(P(m, n, y), P(o, r, y), P(o, r, y + 0.9), P(m, n, y + 0.9), pale, 8, 0.2) } p.quad(P(i, -h, y), P(e, -h, y), P(e, h, y), P(i, h, y), stone, 5, 10)
    for (let k = -h + 5; k < h; k += 7.6) p.quad(P(e + s * 0.08, k - 2.2, 0.2), P(e + s * 0.08, k + 2.2, 0.2), P(e + s * 0.08, k + 2.2, 3.8), P(e + s * 0.08, k - 2.2, 3.8), dark) }
  // glass under the wall, the wall leaning out a little, its cornice, the dark foot of the roof
  T.loft(S, -1.6, 0, -1.6, 4.4, dark); T.loft(S, -1.6, 4.4, 0, 4.4, stone); T.loft(S, 0, 4.4, 0.7, 11.6, cream); T.loft(S, 0.85, 11.6, 0.85, 13.4, pale); T.loft(S, 0.7, 11.6, 0.85, 11.6, stone); T.loft(S, 1, 13.4, 1, eave, stone); T.loft(S, 1.1, eave, 0.7, eave + 0.4, line)
  S.forEach((s, i) => { const e = S[(i + 1) % S.length]!, q = s.at(-0.7), X = (d: number, f: number, y: number) => { const m = s.at(d), n = e.at(d); return P(m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f, y) }
    if (T.clear(P(...q, 0))) bar(P(...q, 0), P(...q, 4.5), 0.75, cream, 4)
    for (const f of [0.17, 0.5, 0.83]) p.quad(X(0.92, f - 0.075, 12.1), X(0.92, f + 0.075, 12.1), X(0.92, f + 0.075, 12.95), X(0.92, f - 0.075, 12.95), hole) })
  // the roof in three cushions to its inner edge, and the stand under it
  T.skin(S, [[0.6, eave + 0.4], [-8, 17.6], [-20, 19.4], [-32, 19]], 1.3, white); T.loft(S, -32, 17, -32, 19, p.C('#b9b6ab')); T.bowl(S, -30, 1.6, -1, 13.6, p.C('#c79a1c'), mid)
  // the gate in the middle of each long side: two slabs, and dark glass between them
  for (const s of [-1, 1]) { const Y = (a: number, d: number, y: number) => P(mid + a, s * (b + d), y), slab = (a: number, hw: number, y: number, d: number, k: RGB) => { p.quad(Y(a - hw, d, 0), Y(a + hw, d, 0), Y(a + hw, d, y), Y(a - hw, d, y), k, 1, 2); for (const e of [-hw, hw]) p.quad(Y(a + e, -0.5, 0), Y(a + e, d, 0), Y(a + e, d, y), Y(a + e, -0.5, y), k, 0.5, 2); p.quad(Y(a - hw, -0.5, y), Y(a + hw, -0.5, y), Y(a + hw, d, y), Y(a - hw, d, y), k) }
    for (const a of [-27, 27]) { slab(a, 4, 13.2, 2, pale); p.quad(Y(a - 2, 2.06, 4.6), Y(a + 2, 2.06, 4.6), Y(a + 2, 2.06, 11.4), Y(a - 2, 2.06, 11.4), hole) }
    p.quad(Y(-23, 1, 0.3), Y(23, 1, 0.3), Y(23, 1, 8.4), Y(-23, 1, 8.4), dark, 8, 1); p.quad(Y(-23, 1.3, 8.4), Y(23, 1.3, 8.4), Y(23, 1.3, 9.2), Y(-23, 1.3, 9.2), pale, 8, 0.2)
    for (let a = -23; a <= 23; a += 4.6) bar(Y(a, 1.05, 0), Y(a, 1.05, 8.4), 0.09, line); for (const y of [3, 5.7]) bar(Y(-23, 1.05, y), Y(23, 1.05, y), 0.07, line) }
  // the four towers, wide at the foot, a slot down the face, and their stays
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const o = [(s > 0 ? a1 : a0) - s * 33, q * (b - 33)] as const, n = [s * Math.SQRT1_2, q * Math.SQRT1_2] as const, t = [-n[1], n[0]] as const, X = (d: number, k: number, y: number) => P(o[0] + n[0] * (33 + d) + t[0] * k, o[1] + n[1] * (33 + d) + t[1] * k, y), top = 35
    const foot = [[-3.4, -2.9], [3.6, -2.9], [3.6, 2.9], [-3.4, 2.9]] as const, head = [[-2.2, -2.3], [1, -2.3], [1, 2.3], [-2.2, 2.3]] as const
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.quad(X(foot[i]![0], foot[i]![1], 0), X(foot[j]![0], foot[j]![1], 0), X(head[j]![0], head[j]![1], top), X(head[i]![0], head[i]![1], top), i % 2 ? pale : cream, 1, 6) } p.quad(X(-2.2, -2.3, top), X(1, -2.3, top), X(1, 2.3, top), X(-2.2, 2.3, top), stone)
    const F = (y: number, k: number) => X(3.6 + (1 - 3.6) * y / top + 0.06, k, y); p.quad(F(16, -0.35), F(16, 0.35), F(31, 0.35), F(31, -0.35), hole)
    for (const k of [-5, 0, 5]) bar(X(-2.2, k / 4, 32), X(-17, k * 1.6, 19.6), 0.16, white) }
}
