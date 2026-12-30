/**
 * LIFE · the world survey (the map builder's method, 16.12.2026): every cell of each club's district is unreviewed until
 * checked. It walks the level as the body walks it (0.5 m grid, 0.35 m body), from his front door, and reports:
 *   · targets he cannot reach (a place, a door, a person, a pickup);
 *   · the narrowest gap on the way to each (a doorway under 0.9 m is a trap);
 *   · islands: floor nobody can walk onto;
 *   · empty cells: 10 m of walkable street with nothing in it (a world "full of itself" has none).
 * Pure; prints a table and writes /tmp/world-survey.json.
 */
import {hoodLevel} from '@/lib/life/hood/level'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import type {Level} from '@/lib/life/rush/level'
import {writeFileSync} from 'node:fs'

const G = 0.5, BODY = 0.35
type T = {id: string; x: number; z: number}
export type Target = T
export function survey(level: Level, extra: readonly T[] = []) {
  const b0 = level.bounds, b = {x0: Math.min(b0.x0, ...level.areas.map(a => a.x0)) - 1, x1: Math.max(b0.x1, ...level.areas.map(a => a.x1)) + 1, z0: Math.min(b0.z0, ...level.areas.map(a => a.z0)) - 1, z1: Math.max(b0.z1, ...level.areas.map(a => a.z1)) + 1}, nx = Math.ceil((b.x1 - b.x0) / G) + 1, nz = Math.ceil((b.z1 - b.z0) / G) + 1
  const ix = (x: number) => Math.round((x - b.x0) / G), iz = (z: number) => Math.round((z - b.z0) / G)
  const free = new Uint8Array(nx * nz)
  // the union of the floor, less what stands on it (the body's own width is taken off after, from the union: shrinking
  // each rectangle alone would open a false wall at every seam between two of them)
  const lo = (v: number) => Math.ceil(v - 1e-6), hi = (v: number) => Math.floor(v + 1e-6)
  for (const a of level.areas) for (let i = Math.max(0, lo((a.x0 - b.x0) / G)); i <= Math.min(nx - 1, hi((a.x1 - b.x0) / G)); i++) for (let j = Math.max(0, lo((a.z0 - b.z0) / G)); j <= Math.min(nz - 1, hi((a.z1 - b.z0) / G)); j++) free[j * nx + i] = 1
  for (const k of level.blocks) for (let i = Math.max(0, hi((k.x0 - b.x0) / G)); i <= Math.min(nx - 1, lo((k.x1 - b.x0) / G)); i++) for (let j = Math.max(0, hi((k.z0 - b.z0) / G)); j <= Math.min(nz - 1, lo((k.z1 - b.z0) / G)); j++) free[j * nx + i] = 0
  // clearance: distance to the nearest blocked cell (BFS, metres)
  const clear = new Float32Array(nx * nz).fill(99), q: number[] = []
  for (let c = 0; c < free.length; c++) if (!free[c]) { clear[c] = 0; q.push(c) }
  for (let h = 0; h < q.length; h++) { const c = q[h]!, i = c % nx, j = (c - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di!, bj = j + dj!; if (a < 0 || bj < 0 || a >= nx || bj >= nz) continue; const n = bj * nx + a; if (clear[n]! > clear[c]! + G) { clear[n] = clear[c]! + G; q.push(n) } } }
  for (let c = 0; c < free.length; c++) if (free[c] && clear[c]! < BODY) free[c] = 0
  // walk from the front door: widest-path (bottleneck) BFS
  const s0 = iz(level.start.z) * nx + ix(level.start.x), reach = new Uint8Array(nx * nz), neck = new Float32Array(nx * nz)
  const nearestFree = (x: number, z: number, r = 3) => { let best = -1, bd = 1e9; for (let i = ix(x - r); i <= ix(x + r); i++) for (let j = iz(z - r); j <= iz(z + r); j++) { if (i < 0 || j < 0 || i >= nx || j >= nz || !free[j * nx + i]) continue; const d = Math.hypot(b.x0 + i * G - x, b.z0 + j * G - z); if (d < bd) { bd = d; best = j * nx + i } } return best }
  const start = free[s0] ? s0 : nearestFree(level.start.x, level.start.z)
  const qq = [start]; reach[start] = 1; neck[start] = clear[start]!
  for (let h = 0; h < qq.length; h++) { const c = qq[h]!, i = c % nx, j = (c - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di!, bj = j + dj!; if (a < 0 || bj < 0 || a >= nx || bj >= nz) continue; const n = bj * nx + a; if (!free[n] || reach[n]) continue; reach[n] = 1; neck[n] = Math.min(neck[c]!, clear[n]!); qq.push(n) } }
  const hood = level.hood!
  const targets: T[] = [
    ...hood.places.map(p => ({id: `place:${p.id}`, x: p.x, z: p.z})),
    ...hood.people.map(p => ({id: `person:${p.id}`, x: p.x, z: p.z})),
    ...Object.values(hood.venues ?? {}).flatMap(v => [{id: `door:${v!.id}`, x: v!.door.x, z: v!.frontZ + v!.dir * 0.8}, ...v!.rooms.map((r, k) => ({id: `room:${v!.id}:${k}`, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2}))]),
    ...(hood.shops ? [hood.shops.club, hood.shops.fanlife] : []).map(s => ({id: `door:shop-${s.id}`, x: s.door.x, z: s.frontZ - s.dir * 0.8})),
    {id: 'door:home', x: hood.door.x, z: hood.door.z},
    ...level.pickups.map((p, k) => ({id: `pickup:${k}`, x: p.x, z: p.z})),
    ...(hood.cast ?? []).map(c => ({id: `cast:${c.id}`, x: c.x, z: c.z})),
    ...Object.values(hood.venues ?? {}).flatMap(v => v!.spots.filter(sp => sp.shape !== 'door').map(sp => ({id: `spot:${sp.id}`, x: sp.x, z: sp.z}))),
    ...extra,
  ]
  const miss: string[] = [], narrow: string[] = []
  // (how near he must come: a person is talked to at 2.2 m; a thing on the ground is picked up at about 1.1 m; a spot used at 1 m)
  const reachOf = (id: string) => id.startsWith('person') || id.startsWith('cast') ? 2.6 : id.startsWith('pickup') || id.startsWith('sticker') || id.startsWith('spot') ? 1.1 : 3
  // (half a metre is too coarse for a doorway of 1.2 m or a balcony: what the grid above did not reach is walked again round it at ten
  //  centimetres, from the ground that was reached, with the same body and the same narrowest gap: 30.12.2026)
  const close = (t: T, r: number): {got: boolean; gap: number} => {
    const g = 0.1, R = 8, n = Math.round(2 * R / g) + 1, ox = t.x - R, oz = t.z - R, on = new Uint8Array(n * n), far = new Float32Array(n * n)
    const inside = (k: {x0: number; x1: number; z0: number; z1: number}, x: number, z: number) => x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1
    const near = <K extends {x0: number; x1: number; z0: number; z1: number}>(ks: readonly K[]) => ks.filter(k => k.x1 > ox - 1 && k.x0 < ox + 2 * R + 1 && k.z1 > oz - 1 && k.z0 < oz + 2 * R + 1), areas = near(level.areas), blocks = near(level.blocks)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ox + i * g, z = oz + j * g; if (areas.some(a => inside(a, x, z)) && !blocks.some(k => inside(k, x, z))) on[j * n + i] = 1 }
    // how far each point is from the nearest thing, measured to the middle of the ten centimetres it stands in
    const M = 6; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (on[j * n + i]) { let d = M * g; for (let dj = -M; dj <= M; dj++) for (let di = -M; di <= M; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < n && b < n && !on[b * n + a]) d = Math.min(d, Math.hypot(di, dj) * g) } far[j * n + i] = d }
    const w = new Float32Array(n * n), todo: number[] = []
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ox + i * g, z = oz + j * g, a = ix(x), b1 = iz(z); if (a < 0 || b1 < 0 || a >= nx || b1 >= nz || far[j * n + i]! < BODY || !reach[b1 * nx + a] || Math.hypot(b.x0 + a * G - x, b.z0 + b1 * G - z) > g) continue; w[j * n + i] = far[j * n + i]!; todo.push(j * n + i) }
    for (let h = 0; h < todo.length; h++) { const c = todo[h]!, i = c % n, j = (c - i) / n; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const a = i + di, bj = j + dj, m = bj * n + a; if (a < 0 || bj < 0 || a >= n || bj >= n || far[m]! < BODY) continue; const v = Math.min(w[c]!, far[m]!); if (v > w[m]!) { w[m] = v; todo.push(m) } } }
    let best = 0; for (let c = 0; c < w.length; c++) if (w[c]! && Math.hypot(ox + (c % n) * g - t.x, oz + Math.floor(c / n) * g - t.z) <= r) best = Math.max(best, w[c]!)
    return {got: best > 0, gap: best * 2}
  }
  for (const t of targets) { const c = nearestFree(t.x, t.z, reachOf(t.id)); if (c < 0 || !reach[c]) { const q = close(t, reachOf(t.id)); if (!q.got) miss.push(t.id); else if (q.gap < 0.9) narrow.push(`${t.id}(${q.gap.toFixed(1)}m)`) } else if (neck[c]! < 0.45) narrow.push(`${t.id}(${(neck[c]! * 2 + BODY * 2).toFixed(1)}m)`) }
  let islands = 0; for (let c = 0; c < free.length; c++) if (free[c] && !reach[c]) islands++
  // emptiness: 10 m cells of walkable street with nothing in 10 m
  const things = [...targets, ...level.blocks.map(k => ({id: 'b', x: (k.x0 + k.x1) / 2, z: (k.z0 + k.z1) / 2})), ...level.standers.map(s => ({id: 's', x: s.x, z: s.z}))]
  const empty: string[] = []; let cells = 0
  for (let x = b.x0 + 5; x < b.x1; x += 10) for (let z = b.z0 + 5; z < b.z1; z += 10) { const c = nearestFree(x, z, 1); if (c < 0 || !reach[c]) continue; cells++; if (!things.some(t => Math.hypot(t.x - x, t.z - z) < 10)) empty.push(`${Math.round(x)},${Math.round(z)}`) }
  const probe = (x: number, z: number) => { const c = iz(z) * nx + ix(x); return {free: free[c], reach: reach[c], clear: clear[c]} }
  return {targets: targets.length, miss, narrow, islandsM2: islands * G * G, cells, empty, probe}
}

if (process.argv[1]?.endsWith('world-survey.ts')) {
  const out: Record<string, unknown> = {}
  for (const t of TRACKS) for (const seed of [1, 2]) {
    const lv = hoodLevel({id: t.club, skin: {strings: {}}, cast: {}, born: t.born} as never, seed)
    const r = survey(lv); out[`${t.club}#${seed}`] = r
    console.log(t.club.padEnd(20), seed, 'targets', r.targets, 'miss', r.miss.length, r.miss.slice(0, 6).join(' '), '| narrow', r.narrow.length, r.narrow.slice(0, 4).join(' '), '| islands m²', r.islandsM2, '| empty', r.empty.length, '/', r.cells)
  }
  writeFileSync('/tmp/world-survey.json', JSON.stringify(out, null, 1))
}
