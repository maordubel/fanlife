/**
 * LIFE · the look — a harbour's water and its quay (hood/district/sea.ts). The water's outlines are laid in a mesh of
 * squares, so every corner knows how far the shore is: the shallows, the foam and the deep are the Mediterranean's own
 * (district.ts seaMaterial). Past the box the last squares run on to the horizon. The quay is one stone edge along every
 * stretch of shore a street passes: a body stops at it, and the water lies under it.
 */
import type {District} from '@/lib/life/hood/district/build'
import {atSea, turn2, type V} from '@/lib/life/hood/district/sea'

const CELL = 32, FAR = 2600
/** the piece of an outline inside one square (Sutherland–Hodgman: the square is convex, the outline need not be) */
function inCell(p: readonly V[], x0: number, z0: number, s: number): V[] {
  let o = p as V[]
  for (const [ax, sign, at] of [['x', 1, x0], ['x', -1, x0 + s], ['z', 1, z0], ['z', -1, z0 + s]] as const) {
    const n: V[] = []
    for (let i = 0; i < o.length; i++) { const a = o[i]!, b = o[(i + 1) % o.length]!, da = (a[ax] - at) * sign, db = (b[ax] - at) * sign
      if (da >= 0) n.push(a)
      if (da >= 0 !== db >= 0) { const t = da / (da - db); n.push({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t}) } }
    o = n; if (!o.length) break
  }
  return o
}
export type SeaMesh = {pos: number[]; uv: number[]; idx: number[]; shore: number[]}
/** `tri` cuts one outline into triangles (three's ShapeUtils); `shore` is the distance to land over the material's 3000 m */
export function seaMesh(sea: NonNullable<District['sea']>, tri: (p: V[]) => number[][]): SeaMesh {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], shore: number[] = []
  const all = sea.water.flat(), x0 = Math.min(...all.map(q => q.x)), x1 = Math.max(...all.map(q => q.x)), z0 = Math.min(...all.map(q => q.z)), z1 = Math.max(...all.map(q => q.z))
  const edge = (a: V, b: V) => (Math.abs(a.x - b.x) < 0.2 && (Math.abs(a.x - x0) < 0.2 || Math.abs(a.x - x1) < 0.2)) || (Math.abs(a.z - b.z) < 0.2 && (Math.abs(a.z - z0) < 0.2 || Math.abs(a.z - z1) < 0.2))
  const land: [V, V][] = [...sea.water, ...sea.islands].flatMap(p => p.map((q, i) => [q, p[(i + 1) % p.length]!] as [V, V])).filter(([a, b]) => !edge(a, b))
  // the shore's pieces by the square they pass, so a corner asks only its neighbours
  const book = new Map<string, [V, V][]>(), key = (i: number, j: number) => i + ':' + j
  for (const s of land) for (let i = Math.floor(Math.min(s[0].x, s[1].x) / CELL); i <= Math.floor(Math.max(s[0].x, s[1].x) / CELL); i++) for (let j = Math.floor(Math.min(s[0].z, s[1].z) / CELL); j <= Math.floor(Math.max(s[0].z, s[1].z) / CELL); j++) { const k = key(i, j), l = book.get(k); if (l) l.push(s); else book.set(k, [s]) }
  const dist = (q: V) => { let m = CELL * 3; const i0 = Math.floor(q.x / CELL), j0 = Math.floor(q.z / CELL)
    for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) for (const [a, b] of book.get(key(i, j)) ?? []) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) }
    return m }
  const at = new Map<string, number>(), put = (q: V, deep?: number) => { const k = q.x.toFixed(1) + '/' + q.z.toFixed(1), had = at.get(k); if (had !== undefined && deep === undefined) return had
    const n = pos.length / 3; pos.push(q.x, -0.05, q.z); uv.push(q.x / 40, q.z / 40); shore.push((deep ?? dist(q)) / 3000); at.set(k, n); return n }
  const flat = (p: V[], deep?: number) => { for (const t of tri(p)) { const a = p[t[0]!]!, b = p[t[1]!]!, c = p[t[2]!]!, up = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) < 0
    idx.push(put(a, deep), put(up ? b : c, deep), put(up ? c : b, deep)) } }
  for (let i = Math.floor(x0 / CELL); i * CELL < x1; i++) for (let j = Math.floor(z0 / CELL); j * CELL < z1; j++) {
    const x = i * CELL, z = j * CELL, q = [{x, z}, {x: x + CELL, z}, {x: x + CELL, z: z + CELL}, {x, z: z + CELL}]
    const whole = !book.has(key(i, j)) && x >= x0 && x + CELL <= x1 && z >= z0 && z + CELL <= z1
    if (whole) { if (atSea(sea, {x: x + CELL / 2, z: z + CELL / 2})) flat(q); continue }
    for (const w of sea.water) { const p = inCell(w, x, z, CELL); if (p.length > 2 && Math.abs(turn2(p)) > 0.2) flat(p) }
  }
  // on to the horizon: every stretch of the box's edge that is water, pushed straight out, and its corners
  for (const w of sea.water) w.forEach((a, i) => { const b = w[(i + 1) % w.length]!; if (!edge(a, b) || Math.hypot(a.x - b.x, a.z - b.z) < 0.5) return
    const ox = Math.abs(a.x - b.x) < 0.2 ? (Math.abs(a.x - x0) < 0.2 ? -FAR : FAR) : 0, oz = ox ? 0 : Math.abs(a.z - z0) < 0.2 ? -FAR : FAR
    flat([a, b, {x: b.x + ox, z: b.z + oz}, {x: a.x + ox, z: a.z + oz}], 400) })
  for (const [cx, cz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) if (atSea(sea, {x: cx + (cx === x0 ? 1 : -1), z: cz + (cz === z0 ? 1 : -1)})) {
    const ox = cx === x0 ? -FAR : FAR, oz = cz === z0 ? -FAR : FAR; flat([{x: cx, z: cz}, {x: cx + ox, z: cz}, {x: cx + ox, z: cz + oz}, {x: cx, z: cz + oz}], 400) }
  return {pos, uv, idx, shore}
}
export type QuayPut = {x: number; y: number; z: number; ry: number; sx: number; sy: number; sz: number}
/** the quay's stone edge, one block a stretch, and an iron bollard every so often where a road passes within `reach` */
export function quay(d: Pick<District, 'sea' | 'streets' | 'bounds'>, reach = 60): {stone: QuayPut[]; bollards: V[]} {
  const stone: QuayPut[] = [], bollards: V[] = []; if (!d.sea) return {stone, bollards}
  const b = d.bounds, near = (q: V) => d.streets.some(s => s.p.some((p, i) => { const n = s.p[i + 1]; if (!n) return false; const dx = n.x - p.x, dz = n.z - p.z, t = Math.max(0, Math.min(1, ((q.x - p.x) * dx + (q.z - p.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x + dx * t - q.x, p.z + dz * t - q.z) < reach }))
  let run = 0
  for (const w of [...d.sea.water, ...d.sea.islands]) w.forEach((p, i) => {
    const n = w[(i + 1) % w.length]!, L = Math.hypot(n.x - p.x, n.z - p.z), m = {x: (p.x + n.x) / 2, z: (p.z + n.z) / 2}
    if (L < 0.2 || [p, n].some(q => q.x < b.x0 - 60 || q.x > b.x1 + 60 || q.z < b.z0 - 60 || q.z > b.z1 + 60) || !(near(m) || near(p) || near(n))) return
    stone.push({x: m.x, y: 0.05, z: m.z, ry: Math.atan2(-(n.z - p.z), n.x - p.x), sx: L + 0.3, sy: 0.42, sz: 0.7})
    // (the land lies on the outline's left as it turns: the bollard stands a metre in from the edge)
    const nx = (n.z - p.z) / L, nz = -(n.x - p.x) / L
    for (let t = 9 - run % 18; t < L; t += 18) if (t > 0) bollards.push({x: p.x + (n.x - p.x) * t / L + nx * 0.95, z: p.z + (n.z - p.z) * t / L + nz * 0.95})
    run += L
  })
  return {stone, bollards}
}
