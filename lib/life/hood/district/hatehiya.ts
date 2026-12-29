/**
 * LIFE · the long works on HaTehiya, opposite Bloomfield (register building 13138), and Har-Tov's door in it, HaTehiya 14
 * (rule life-hartov-front). Pure: read off the building as the district holds it, so it moves with the city's plan. The plan
 * runs west with x: the wall's east end, where the door is, is its small x.
 */
import type {District} from './build'

type V = {x: number; z: number}
export const WORKS = {club: 'hapoel-tel-aviv', building: 13138, /** metres from the wall's east end to the middle of the door */ door: 3.4} as const
/** its street wall from the east end: the longest side, and the way out of it (the street is on its +z side) */
export function worksWall(d: Pick<District, 'club' | 'buildings'>): {a: V; e: V; L: number; nx: number; nz: number} | null {
  const b = d.club === WORKS.club ? d.buildings?.find(q => q.id === WORKS.building) : undefined; if (!b) return null
  let w: {a: V; e: V; L: number; nx: number; nz: number} | null = null
  b.p.forEach((p, i) => { const q = b.p[(i + 1) % b.p.length]!, L = Math.hypot(q.x - p.x, q.z - p.z); if (w && w.L >= L) return; const [a, e] = p.x < q.x ? [p, q] : [q, p]; w = {a, e, L, nx: -(e.z - a.z) / L, nz: (e.x - a.x) / L} })
  return w
}
/** a point of the street before that wall: `t` metres from its east end, `out` metres from it */
export const beforeWorks = (w: {a: V; e: V; L: number; nx: number; nz: number}, t: number, out: number): V => ({x: w.a.x + (w.e.x - w.a.x) * t / w.L + w.nx * out, z: w.a.z + (w.e.z - w.a.z) * t / w.L + w.nz * out})

/**
 * The streets round it are a quarter of garages and workshops, not of homes (owner, 29.12.2026). What a garage keeps before its
 * shutter: worn tyres, crates, now and then a skip; and the oil that has run off the cars. Pure, by the wall: every workshop
 * wall a street passes, away from Har-Tov's own door. `road`: is there asphalt there.
 */
export type WorksThing = {use: 'tyres' | 'crates' | 'dumpster'; x: number; z: number; ry: number; w: number; d: number}
const KIT = {tyres: {w: 1.35, d: 0.85}, crates: {w: 1.1, d: 0.8}, dumpster: {w: 1.45, d: 0.95}} as const
const dice = (x: number, z: number, k: number) => { const s = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s) }
const inPoly = (p: readonly V[], q: V) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) on = !on } return on }
export function worksKit(d: Pick<District, 'club' | 'buildings'>, road: (q: V) => boolean): {things: WorksThing[]; stains: {x: number; z: number; ry: number; r: number}[]} {
  const things: WorksThing[] = [], stains: {x: number; z: number; ry: number; r: number}[] = [], w = worksWall(d); if (!w) return {things, stains}
  const door = beforeWorks(w, WORKS.door, 1)
  for (const b of d.buildings) { if (b.kind !== 'industrial' || !b.real) continue
    b.p.forEach((a, i) => { const e = b.p[(i + 1) % b.p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z); if (L < 5) return
      let nx = (e.z - a.z) / L, nz = -(e.x - a.x) / L; if (inPoly(b.p, {x: (a.x + e.x) / 2 + nx * 0.4, z: (a.z + e.z) / 2 + nz * 0.4})) { nx = -nx; nz = -nz }
      const ry = Math.atan2(nx, nz), n = Math.floor((L - 1.5) / 6.8) || 1
      for (let k = 0; k < n; k++) {
        const t = L * (k + 0.5) / n + (dice(a.x + k, a.z, 1) - 0.5) * 2, at = (o: number) => ({x: a.x + (e.x - a.x) * t / L + nx * o, z: a.z + (e.z - a.z) * t / L + nz * o}); if (![3, 4.5, 6].some(o => road(at(o)))) continue
        const r = dice(a.x + k, a.z, 2), use = r < 0.34 ? 'tyres' : r < 0.52 ? 'crates' : r < 0.6 ? 'dumpster' : null, far = Math.hypot(at(0).x - door.x, at(0).z - door.z)
        if (use && far > 5.5) things.push({use, ...at(KIT[use].d / 2 + 0.1), ry, ...KIT[use]})
        for (const j of [0, 1]) if (dice(a.x + k, a.z, 5 + j) < 0.62) { const q = at(1.6 + 3.4 * dice(a.x + k, a.z, 7 + j) + j), s = 0.5 + 0.75 * dice(a.x + k, a.z, 9 + j); stains.push({x: q.x + (j - 0.5) * 1.6 * (e.x - a.x) / L, z: q.z + (j - 0.5) * 1.6 * (e.z - a.z) / L, ry: dice(a.x + k, a.z, 11 + j) * 6.28, r: s}) }
      } }) }
  return {things, stains}
}
