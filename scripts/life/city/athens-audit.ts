/**
 * LIFE · the city — every street of Athens' quarters checked (owner, 23.12.2026: "make sure of all the streets, in Tel
 * Aviv and in Athens"). Per quarter: what cannot be reached on foot from its station, a house standing on the carriageway,
 * a place or a stop on the road, two houses in one another. tests/life-athens.test.ts holds the same numbers.
 * Run: node --import tsx scripts/life/city/athens-audit.ts [quarter]
 */
import {readFileSync} from 'node:fs'
import {inPoly} from '@/lib/life/hood/district/build'
import {fitWalks, onRoad} from '@/lib/life/hood/district/footprints'
import {QUARTERS, type QuarterId} from '@/lib/life/hood/district/quarters'
import type {QuarterFile} from './athens'

type V = {x: number; z: number}
export type QuarterFaults = {streets: number; cut: string[]; houses: number; onRoad: number[]; nested: number[]; blockedWalk: number}
export function auditQuarter(raw: QuarterFile): QuarterFaults {
  const d = fitWalks(raw), C = 1, b = d.bounds, W = Math.ceil((b.x1 - b.x0) / C) + 2, H = Math.ceil((b.z1 - b.z0) / C) + 2
  const open = new Uint8Array(W * H), at = (x: number, z: number) => { const i = Math.floor((x - b.x0) / C) + 1, j = Math.floor((z - b.z0) / C) + 1; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i }
  const paint = (x0: number, x1: number, z0: number, z1: number, v: 0 | 1, hit: (x: number, z: number) => boolean) => { for (let z = Math.floor(z0) + 0.5; z <= z1; z += C) for (let x = Math.floor(x0) + 0.5; x <= x1; x += C) { const k = at(x, z); if (k >= 0 && hit(x, z)) open[k] = v } }
  for (const s of d.streets) for (let i = 0; i + 1 < s.p.length; i++) { const p = s.p[i]!, q = s.p[i + 1]!, r = s.road / 2 + s.walk, dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz || 1
    paint(Math.min(p.x, q.x) - r, Math.max(p.x, q.x) + r, Math.min(p.z, q.z) - r, Math.max(p.z, q.z) + r, 1, (x, z) => { const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / L2)); return Math.hypot(p.x + dx * t - x, p.z + dz * t - z) <= r }) }
  const box = (p: V[]) => [Math.min(...p.map(q => q.x)), Math.max(...p.map(q => q.x)), Math.min(...p.map(q => q.z)), Math.max(...p.map(q => q.z))] as const
  for (const k of [...raw.squares, ...d.green]) { const [x0, x1, z0, z1] = box(k.p); paint(x0, x1, z0, z1, 1, (x, z) => inPoly(k.p, {x, z})) }
  for (const h of d.buildings) { const [x0, x1, z0, z1] = box(h.p); paint(x0, x1, z0, z1, 0, (x, z) => inPoly(h.p, {x, z})) }
  const seen = new Uint8Array(W * H), from = raw.places[0]!.at, q0: number[] = []
  for (let r = 0; r < 20 && !q0.length; r++) for (let a = 0; a < 16; a++) { const k = at(from.x + Math.cos(a) * r, from.z + Math.sin(a) * r); if (k >= 0 && open[k]) { q0.push(k); seen[k] = 1; break } }
  while (q0.length) { const k = q0.pop()!; for (const n of [k - 1, k + 1, k - W, k + W]) if (n >= 0 && n < open.length && open[n] && !seen[n]) { seen[n] = 1; q0.push(n) } }
  const cut = d.streets.filter(s => !s.p.some((p, i) => { const n = s.p[i + 1] ?? p; for (let t = 0; t <= 1; t += 0.1) { const k = at(p.x + (n.x - p.x) * t, p.z + (n.z - p.z) * t); if (k >= 0 && seen[k]) return true } return false }))
  const mid = (p: V[]) => ({x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length})
  // a house's edge more than a metre into the carriageway, along a tenth of its outline or more
  const road = d.buildings.filter(h => { let n = 0, bad = 0; h.p.forEach((p, i) => { const q = h.p[(i + 1) % h.p.length]!, L = Math.hypot(q.x - p.x, q.z - p.z); for (let t = 0; t < L; t += 1) { n++; if (onRoad(d, p.x + (q.x - p.x) * t / L, p.z + (q.z - p.z) * t / L, -1)) bad++ } }); return bad > 1 && bad / n > 0.1 })
  const cells = new Map<string, typeof d.buildings>(); for (const h of d.buildings) { const [x0, x1, z0, z1] = box(h.p); for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = i + ',' + j; cells.set(k, [...(cells.get(k) ?? []), h]) } }
  const nested = d.buildings.filter(h => { const m = mid(h.p); return inPoly(h.p, m) && (cells.get(Math.floor(m.x / 40) + ',' + Math.floor(m.z / 40)) ?? []).some(o => o !== h && inPoly(o.p, m) && h.p.every(p => inPoly(o.p, {x: m.x + (p.x - m.x) * 0.9, z: m.z + (p.z - m.z) * 0.9}))) })
  let blocked = 0; for (let i = 0; i + 1 < d.route!.length; i++) { const p = d.route![i]!, q = d.route![i + 1]!, L = Math.hypot(q.x - p.x, q.z - p.z); for (let t = 0; t < L; t += 1) { const x = p.x + (q.x - p.x) * t / L, z = p.z + (q.z - p.z) * t / L; if (d.buildings.some(h => Math.abs(h.p[0]!.x - x) < 90 && Math.abs(h.p[0]!.z - z) < 90 && inPoly(h.p, {x, z}))) blocked++ } }
  return {streets: d.streets.length, cut: cut.map(s => `${s.id} ${s.name ?? s.cls}`), houses: d.buildings.length, onRoad: road.map(h => h.id), nested: nested.map(h => h.id), blockedWalk: blocked}
}
if (process.argv[1]?.endsWith('athens-audit.ts')) for (const q of QUARTERS) { if (process.argv[2] && process.argv[2] !== q.id) continue
  const f = auditQuarter(JSON.parse(readFileSync(`public/life/city/athens/${q.id as QuarterId}.json`, 'utf8')) as QuarterFile); console.log(q.id, 'streets', f.streets, 'cut off', f.cut.length, f.cut.slice(0, 6).join(' · '), '| houses', f.houses, 'on the road', f.onRoad.length, 'inside another', f.nested.length, '| walk blocked', f.blockedWalk + 'm') }
