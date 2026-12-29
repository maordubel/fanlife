/**
 * LIFE · the works on HaTehiya, opposite Bloomfield (register building 13138), the open ground floor one drives in under at
 * number 14, the court inside, and Har-Tov's door at its end (rule life-hartov-front). Pure: read off the building as the
 * district holds it (build.ts → openCourt cut the court into its footprint), so it moves with the city's plan. The plan runs
 * west with x: a wall's east end is its small x, and its left end to whoever stands on the street.
 */
import type {District} from './build'

type V = {x: number; z: number}
type Plan = Pick<District, 'club' | 'buildings'>
/** `door`: the middle of Har-Tov's door, metres from the court's left side; `board`: the first year of the board that hangs there
 *  now, the court's plants and its deck with it (the owner, 29.12.2026: the blue board hung until 2010) */
export const WORKS = {club: 'hapoel-tel-aviv', building: 13138, door: 8.35, board: 2011} as const
export type WorksWall = {a: V; e: V; L: number; nx: number; nz: number}
const inPoly = (p: readonly V[], q: V) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) on = !on } return on }
const far = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z)
/** a point before a wall: `t` metres from its east end, `out` metres from it (into the building: less than none) */
export const beforeWorks = (w: WorksWall, t: number, out: number): V => ({x: w.a.x + (w.e.x - w.a.x) * t / w.L + w.nx * out, z: w.a.z + (w.e.z - w.a.z) * t / w.L + w.nz * out})
/** the two lengths of its wall on the street, from the east */
function streetLengths(d: Plan): [V, V][] {
  const b = d.club === WORKS.club ? d.buildings?.find(q => q.id === WORKS.building) : undefined; if (!b) return []
  return b.p.map((p, i): [V, V] => { const q = b.p[(i + 1) % b.p.length]!; return p.x < q.x ? [p, q] : [q, p] }).filter(([a, e]) => far(a, e) > 20 && !inPoly(b.p, {x: (a.x + e.x) / 2 - (e.z - a.z) / far(a, e), z: (a.z + e.z) / 2 + (e.x - a.x) / far(a, e)})).sort((m, n) => m[0].x - n[0].x)
}
/** its whole street wall from the east end, the gate included, and the way out of it (the street is on its +z side) */
export function worksWall(d: Plan): WorksWall | null {
  const s = streetLengths(d); if (!s.length) return null
  const a = s[0]![0], e = s[s.length - 1]![1], L = far(a, e); return {a, e, L, nx: -(e.z - a.z) / L, nz: (e.x - a.x) / L}
}
/** the court: where its gate starts along the wall, how wide it is, how deep it goes */
export type WorksCourt = {wall: WorksWall; from: number; wide: number; deep: number}
export function worksCourt(d: Plan): WorksCourt | null {
  const s = streetLengths(d), wall = worksWall(d), b = d.buildings?.find(q => q.id === WORKS.building); if (!wall || s.length !== 2 || !b) return null
  const from = far(wall.a, s[0]![1]), wide = far(s[0]![1], s[1]![0]), mid = beforeWorks(wall, from + wide / 2, 0)
  const deep = Math.max(...b.p.filter(q => far(q, mid) < wide * 1.4).map(q => (mid.x - q.x) * wall.nx + (mid.z - q.z) * wall.nz)); return {wall, from, wide, deep}
}
/** a point of the court: `x` metres from its left side, `y` metres in from the street */
export const inCourt = (c: WorksCourt, x: number, y: number): V => beforeWorks(c.wall, c.from + x, -y)
/** is this one of the walls the court's own model draws: the street wall, or a side of the court */
export function courtDraws(c: WorksCourt, a: V, e: V): boolean {
  const q = {x: (a.x + e.x) / 2, z: (a.z + e.z) / 2}, w = c.wall, tx = (w.e.x - w.a.x) / w.L, tz = (w.e.z - w.a.z) / w.L, t = (q.x - w.a.x) * tx + (q.z - w.a.z) * tz, y = (w.a.x - q.x) * w.nx + (w.a.z - q.z) * w.nz
  return Math.abs(y) < 0.4 && t > 0 && t < w.L || t > c.from - 0.4 && t < c.from + c.wide + 0.4 && y > 0 && y < c.deep + 0.4
}
/** what a body meets in the court (its posts, the bowls' corner stays free), what it meets there from the new board's year on (`later`: the shed, the tubs), and the cars */
export function courtKit(c: WorksCourt): {later: {x: number; z: number; w: number; l: number}[]; solids: {x: number; z: number; w: number; l: number}[]; cars: {x: number; z: number; ry: number}[]} {
  const at = (x: number, y: number, w: number, l: number) => ({...inCourt(c, x, y), w, l}), W = c.wide, out = Math.atan2(c.wall.nx, c.wall.nz)
  const posts = [0.18, W / 3, 2 * W / 3, W - 0.18].map(x => at(x, -0.05 + 0.1, 0.36, 0.38)), inner = [W / 3, 2 * W / 3].flatMap(x => [at(x, 3.3, 0.4, 0.4), at(x, 6.33, 0.4, 0.4)])
  const later = [at(1.8, 9.2, 3, 0.6), at(10.75, 13, 1, 1), at(12.2, 12.6, 1, 1), at(12.65, 14, 2.1, 1.6)]
  return {later, solids: [...posts, ...inner], cars: [{...inCourt(c, W - 1.5, 3), ry: out}, {...inCourt(c, W - 1.75, 8.7), ry: out + 0.05}]}
}

/**
 * The streets round it are a quarter of garages and workshops, not of homes (owner, 29.12.2026). What a garage keeps before its
 * shutter: worn tyres, crates, now and then a skip; and the oil that has run off the cars. Pure, by the wall: every workshop
 * wall a street passes, away from the gate of the court. `road`: is there asphalt there.
 */
export type WorksThing = {use: 'tyres' | 'crates' | 'dumpster'; x: number; z: number; ry: number; w: number; d: number}
const KIT = {tyres: {w: 1.25, d: 1.07}, crates: {w: 1.1, d: 0.45}, dumpster: {w: 1.66, d: 1.62}} as const
const dice = (x: number, z: number, k: number) => { const s = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s) }
export function worksKit(d: Pick<District, 'club' | 'buildings'>, road: (q: V) => boolean): {things: WorksThing[]; stains: {x: number; z: number; ry: number; r: number}[]} {
  const things: WorksThing[] = [], stains: {x: number; z: number; ry: number; r: number}[] = [], c = worksCourt(d); if (!c) return {things, stains}
  const gate = inCourt(c, c.wide / 2, 0)
  for (const b of d.buildings) { if (b.kind !== 'industrial' || !b.real) continue
    b.p.forEach((a, i) => { const e = b.p[(i + 1) % b.p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z); if (L < 5) return
      let nx = (e.z - a.z) / L, nz = -(e.x - a.x) / L; if (inPoly(b.p, {x: (a.x + e.x) / 2 + nx * 0.4, z: (a.z + e.z) / 2 + nz * 0.4})) { nx = -nx; nz = -nz }
      const ry = Math.atan2(nx, nz), n = Math.floor((L - 1.5) / 6.8) || 1
      for (let k = 0; k < n; k++) {
        const t = L * (k + 0.5) / n + (dice(a.x + k, a.z, 1) - 0.5) * 2, at = (o: number) => ({x: a.x + (e.x - a.x) * t / L + nx * o, z: a.z + (e.z - a.z) * t / L + nz * o}); if (![3, 4.5, 6].some(o => road(at(o)))) continue
        const r = dice(a.x + k, a.z, 2), use = r < 0.34 ? 'tyres' : r < 0.52 ? 'crates' : r < 0.6 ? 'dumpster' : null, off = far(at(0), gate)
        if (use && off > c.wide / 2 + 1) things.push({use, ...at(KIT[use].d / 2 + 0.1), ry, ...KIT[use]})
        for (const j of [0, 1]) if (dice(a.x + k, a.z, 5 + j) < 0.62) { const q = at(1.6 + 3.4 * dice(a.x + k, a.z, 7 + j) + j), s = 0.5 + 0.75 * dice(a.x + k, a.z, 9 + j); stains.push({x: q.x + (j - 0.5) * 1.6 * (e.x - a.x) / L, z: q.z + (j - 0.5) * 1.6 * (e.z - a.z) / L, ry: dice(a.x + k, a.z, 11 + j) * 6.28, r: s}) }
      } }) }
  return {things, stains}
}
