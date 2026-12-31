/**
 * LIFE · the look — AEK's and Olympiacos' grounds from the street, by the year (docs/life/athens-rivals-reference.md; the map
 * only, rule life-athens-map). Where they stand and which way they lie is the map's own outline; their stands, heights and
 * roofs are the measured plans the inside is built from. One mesh, one draw. Pure: district.ts lays it.
 *
 * Nikos Goumas: to 2003, the Skepasti's two decks at its south end from October 1979. 2004 to 2021: a fenced empty plot.
 * From 2022 the new ground's outline and height, no more. Karaiskakis: from 2004 the red trusses over the white roof; before
 * it the old bowl with its four masts, as a plain concrete wall.
 */
import GOUMAS from '@/lib/life/hood/goumas/plan.json'
import type {QuarterId} from '@/lib/life/hood/district/quarters'

type V = {x: number; z: number}
type RGB = [number, number, number]
export type OutsideMesh = {pos: number[]; uv: number[]; col: number[]; idx: number[]; masts: {x: number; z: number; h: number}[]}
type Stand = {id: string; y0: number; rs: number; rs2?: number; rows: number; f: number[][]; b: number[][]}
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16), f = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)] }

/** the outline's own frame: its middle, its long axis (unit), half its length and half its width (the smallest box round it) */
export function groundFrame(p: readonly V[]): {c: V; u: V; L: number; W: number} {
  let best = {a: Infinity, c: {x: 0, z: 0}, u: {x: 1, z: 0}, L: 0, W: 0}
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!, l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 1) continue
    const u = {x: (b.x - a.x) / l, z: (b.z - a.z) / l}, s = p.map(q => q.x * u.x + q.z * u.z), t = p.map(q => -q.x * u.z + q.z * u.x), s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), A = (s1 - s0) * (t1 - t0)
    if (A < best.a) { const cs = (s0 + s1) / 2, ct = (t0 + t1) / 2, c = {x: cs * u.x - ct * u.z, z: cs * u.z + ct * u.x}, long = s1 - s0 >= t1 - t0; best = {a: A, c, u: long ? u : {x: -u.z, z: u.x}, L: Math.max(s1 - s0, t1 - t0) / 2, W: Math.min(s1 - s0, t1 - t0) / 2} } }
  return best
}

/** the outline the opening film sets its people beside: a ground of the usual size with its long side at `x`, north up −z */
export function filmOutline(x: number): V[] {
  const W = 66, L = 98, R = 24, o: V[] = []
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; o.push({x: x - W + sx * (W - R) + Math.cos(a) * R, z: sz * (L - R) + Math.sin(a) * R}) }
  return o
}

export function rivalOutside(id: QuarterId, year: number, outline: readonly V[], turn: number, ok: (h: string) => string = h => h, /** the ways in: no pier, bay or pole stands across one */ gates: readonly V[] = []): OutsideMesh {
  const m: OutsideMesh = {pos: [], uv: [], col: [], idx: [], masts: []}, C = (h: string) => hex(ok(h)), first = outline[0]!, lastP = outline[outline.length - 1]!
  const ring = first.x === lastP.x && first.z === lastP.z ? outline.slice(0, -1) : [...outline], fr = groundFrame(ring), {c, L, W} = fr
  const quad = (a: number[], b: number[], d: number[], e: number[], k: RGB, u = 1, v = 1) => { const n = m.pos.length / 3; m.pos.push(...a, ...b, ...d, ...e); m.uv.push(0, 0, u, 0, u, v, 0, v); for (let i = 0; i < 4; i++) m.col.push(...k); m.idx.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  const wall = (a: V, b: V, y0: number, y1: number, k: RGB) => { const l = Math.hypot(b.x - a.x, b.z - a.z); if (l > 0.3) quad([a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], [a.x, y1, a.z], k, l / 6, (y1 - y0) / 6) }
  const round = (p: readonly V[], y0: number, y1: number, k: RGB) => p.forEach((a, i) => wall(a, p[(i + 1) % p.length]!, y0, y1, k))
  const out = (p: readonly V[], d: number) => p.map(q => { const l = Math.hypot(q.x - c.x, q.z - c.z) || 1; return {x: q.x + (q.x - c.x) / l * d, z: q.z + (q.z - c.z) / l * d} })
  const box = (o: V, u: V, hx: number, hz: number, y0: number, y1: number, k: RGB) => { const w = {x: -u.z, z: u.x}, P = ([a, b]: readonly [number, number]) => ({x: o.x + u.x * a + w.x * b, z: o.z + u.z * a + w.z * b}), q = ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as const).map(P); round(q, y0, y1, k); quad([q[0]!.x, y1, q[0]!.z], [q[1]!.x, y1, q[1]!.z], [q[2]!.x, y1, q[2]!.z], [q[3]!.x, y1, q[3]!.z], k) }
  /** along the outline, a spot every `step` metres and the way out of it */
  const along = (p: readonly V[], step: number) => { const o: (V & {u: V; n: V})[] = []; let carry = step / 2; p.forEach((a, i) => { const b = p[(i + 1) % p.length]!, l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.01) return; const u = {x: (b.x - a.x) / l, z: (b.z - a.z) / l}; let t = carry; for (; t < l; t += step) { const q = {x: a.x + u.x * t, z: a.z + u.z * t}, w = {x: u.z, z: -u.x}, sgn = (q.x - c.x) * w.x + (q.z - c.z) * w.z > 0 ? 1 : -1; o.push({...q, u, n: {x: w.x * sgn, z: w.z * sgn}}) } carry = t - l }); return gates.length ? o.filter(q => !gates.some(g => Math.hypot(g.x - q.x, g.z - q.z) < 7.5)) : o }
  const masts = (h: number, k = 1.02) => { const w = {x: -fr.u.z, z: fr.u.x}; for (const a of [-1, 1]) for (const b of [-1, 1]) m.masts.push({x: c.x + fr.u.x * L * k * a * 0.86 + w.x * W * k * b, z: c.z + fr.u.z * L * k * a * 0.86 + w.z * W * k * b, h}) }
  const concrete = C('#cbc5b7'), dark = C('#4b4a48'), pale = C('#d9d4c8')

  if (id === 'nea-filadelfeia') {
    if (year >= 2004 && year <= 2021) { round(ring, 0, 2.3, C('#8f9693')); for (const q of along(ring, 3)) box({x: q.x + q.n.x * 0.08, z: q.z + q.n.z * 0.08}, q.u, 0.05, 0.06, 0, 2.45, dark); return m }
    if (year >= 2022) {
      // (its outline and its height only)
      round(ring, 0, 6, C('#a89a86')); round(ring, 6, 19, C('#77736c')); round(out(ring, 0.4), 19, 20.4, pale)
      for (const q of along(ring, 9)) { box({x: q.x + q.n.x * 0.3, z: q.z + q.n.z * 0.3}, q.u, 0.5, 0.45, 0, 19, C('#8d8375')); box({x: q.x + q.u.x * 4.5 + q.n.x * 0.1, z: q.z + q.u.z * 4.5 + q.n.z * 0.1}, q.u, 1.6, 0.12, 0, 3.6, dark) }
      const inn = out(ring, -26); ring.forEach((a, i) => { const j = (i + 1) % ring.length, b = ring[j]!, e = inn[j]!, f = inn[i]!; quad([a.x, 20.2, a.z], [b.x, 20.2, b.z], [e.x, 23, e.z], [f.x, 23, f.z], pale) }); return m }
    // the plan lies along the pitch with the Skepasti, the south end, at -x: north is the plan's +x
    const north = {x: -Math.sin(turn * Math.PI / 180), z: -Math.cos(turn * Math.PI / 180)}, s = fr.u.x * north.x + fr.u.z * north.z >= 0 ? 1 : -1, u = {x: fr.u.x * s, z: fr.u.z * s}, w = {x: -u.z, z: u.x}, P = ([a, b]: number[]): V => ({x: c.x + u.x * a! + w.x * b!, z: c.z + u.z * a! + w.z * b!})
    for (const st of (GOUMAS as unknown as {stands: Stand[]}).stands) { if (st.id === 'deck' && year < 1979) continue
      const back = st.b.map(P), front = st.f.map(P), top = st.y0 + st.rows * (st.rs2 ?? st.rs) + 0.9, low = st.id === 'deck' ? 7.3 : 0
      back.forEach((a, i) => { const b = back[i + 1]; if (b) { wall(a, b, low, top - 1.1, concrete); wall(a, b, top - 1.1, top, pale) } const dx = a.x - c.x, dz = a.z - c.z, l = Math.hypot(dx, dz) || 1; box({x: a.x + dx / l * 0.35, z: a.z + dz / l * 0.35}, {x: -dz / l, z: dx / l}, 0.3, 0.45, 0, top - 0.6, concrete) })
      // the stand's own two ends, a slope from the back wall down to its first row
      for (const [f, b] of [[front[0]!, back[0]!], [front[front.length - 1]!, back[back.length - 1]!]] as const) quad([b.x, low, b.z], [f.x, low, f.z], [f.x, st.y0, f.z], [b.x, top - 0.9, b.z], concrete, 3, 2) }
    // the wall on the street, its iron gates and the slim poles of its lights
    round(ring, 0, 3.1, pale); round(out(ring, 0.05), 0, 0.7, C('#8f897d')); for (const q of along(ring, 24)) box({x: q.x + q.n.x * 0.1, z: q.z + q.n.z * 0.1}, q.u, 1.7, 0.1, 0, 2.6, C('#3a3a3c'))
    if (year >= 1971) masts(33, 0.9)
    return m
  }
  if (id === 'piraeus') {
    if (year < 2004) { const old = ring; round(old, 0, 11, concrete); round(out(old, 0.3), 10.6, 12, pale); for (const q of along(old, 8)) { box({x: q.x + q.n.x * 0.4, z: q.z + q.n.z * 0.4}, q.u, 0.35, 0.5, 0, 11, C('#a39d90')); box({x: q.x + q.u.x * 4 + q.n.x * 0.1, z: q.z + q.u.z * 4 + q.n.z * 0.1}, q.u, 1.4, 0.1, 0, 3, C('#56646b')); const o = {x: q.x + q.u.x * 4 + q.n.x * 0.14, z: q.z + q.u.z * 4 + q.n.z * 0.14}; box(o, q.u, 1.7, 0.16, 3, 3.35, pale); box(o, q.u, 2.6, 0.06, 6.4, 8.2, dark); box(o, q.u, 2.8, 0.2, 8.2, 8.5, pale); box(o, q.u, 2.8, 0.2, 6.1, 6.4, pale) } masts(42); return m }
    const red = C('#b3222c'), white = C('#eceae4')
    // shops at the pavement, the red walls of its openings, the ribs, and the walkway's slab between them
    round(ring, 0, 5.2, C('#3b3f45')); round(ring, 5.2, 17.4, C('#c9c7c1')); round(out(ring, 1.2), 5, 5.9, white)
    for (const q of along(ring, 7.8)) { box({x: q.x + q.n.x * 0.5, z: q.z + q.n.z * 0.5}, q.u, 0.4, 0.7, 0, 20, white); const o = {x: q.x + q.u.x * 3.9 + q.n.x * 0.12, z: q.z + q.u.z * 3.9 + q.n.z * 0.12}; box(o, q.u, 2.5, 0.1, 6.6, 16.4, red) }
    // the white roof leans in over the seats, and a red truss lies on it over every bay
    const inn = out(ring, -30), eave = out(ring, 2.2); eave.forEach((a, i) => { const j = (i + 1) % eave.length, b = eave[j]!, e = inn[j]!, f = inn[i]!; quad([a.x, 20, a.z], [b.x, 20, b.z], [e.x, 23.5, e.z], [f.x, 23.5, f.z], white); wall(a, b, 19.2, 20, white) })
    for (const q of along(eave, 15.6)) { const l = Math.hypot(q.x - c.x, q.z - c.z) || 1, n = {x: (c.x - q.x) / l, z: (c.z - q.z) / l}, side = {x: -n.z, z: n.x}, A = (t: number, y: number, k = 0) => [q.x + n.x * t + side.x * k, y, q.z + n.z * t + side.z * k]
      for (const k of [-0.45, 0.45]) { quad(A(0, 20.4, k), A(30, 23.8, k), A(30, 24.2, k), A(0, 20.8, k), red); quad(A(0, 22.6, k), A(30, 26.4, k), A(30, 26.8, k), A(0, 23, k), red); for (let t = 0; t < 30; t += 5) quad(A(t, 20.6 + t * 0.113, k), A(t + 0.4, 20.6 + t * 0.113, k), A(t + 2.9, 22.9 + t * 0.127, k), A(t + 2.5, 22.9 + t * 0.127, k), red) }
      quad(A(0, 23, -0.45), A(30, 26.8, -0.45), A(30, 26.8, 0.45), A(0, 23, 0.45), red) }
    return m
  }
  return m
}
