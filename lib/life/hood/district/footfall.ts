/**
 * LIFE · the hood — WHERE THE PEOPLE WALK. The city spread its walkers evenly over every mapped street, so the streets of
 * his own way had one or two people in sight while hundreds walked back streets nobody ever sees. The same number of people,
 * where they are seen: a street of his way (the bus's road from home's quarter to the ground) is busy, of the walkers far
 * from it one in three stays. No more bodies than before in the city. Pure.
 */
import type {Walker} from '@/lib/life/rush/level'

export const FOOTFALL = {/** m from his way: a street of it */ near: 45, /** m from his way: a street he rarely sees */ far: 170, /** m of pavement to one more person there */ every: 18, /** of the walkers of the far streets, one in so many stays */ keep: 3} as const
type P = {x: number; z: number}
type Path = NonNullable<Walker['path']>
const segD = (p: P, a: P, b: P) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)) : 0; return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) }
/** m from his way to the nearer half of a pavement: a long street that only touches it is not a street of it */
export function fromWay(path: Path, way: readonly P[]): number {
  const ds = path.pts.map(([x, z]) => { let m = Infinity; for (let i = 0; i + 1 < way.length; i++) m = Math.min(m, segD({x, z}, way[i]!, way[i + 1]!)); return m }).sort((a, b) => a - b)
  return ds[Math.floor((ds.length - 1) / 2)]!
}
/** every walker brings a path of his own: a pavement is known by its ends and its length */
const keyOf = (p: Path) => `${p.pts[0]!.join()}|${p.pts[p.pts.length - 1]!.join()}|${p.cum[p.cum.length - 1]!.toFixed(1)}`

/** `way`: his way as a line; `more`: another walker for a pavement (its own seeded hand: nothing else in the city moves) */
export function footfall(walkers: readonly Walker[], way: readonly P[], more: (path: Path) => Walker): Walker[] {
  if (way.length < 2) return [...walkers]
  const pave = new Map<string, {path: Path; d: number; n: number}>(), out: Walker[] = []
  let spare = 0, away = 0
  for (const w of walkers) { if (!w.path) { out.push(w); continue }
    const k = keyOf(w.path); let q = pave.get(k); if (!q) pave.set(k, q = {path: w.path, d: fromWay(w.path, way), n: 0})
    if (q.d < FOOTFALL.far || away++ % FOOTFALL.keep === 0) { out.push(w); q.n++ } else spare++ }
  // whoever was taken off the far pavements walks the near ones, round by round, the emptiest for its length first
  const near = [...pave.values()].filter(q => q.d < FOOTFALL.near).map(q => ({...q, len: q.path.cum[q.path.cum.length - 1]!}))
  while (spare > 0) { const q = near.reduce<typeof near[number] | null>((a, b) => (!a || b.len / (b.n + 1) > a.len / (a.n + 1) ? b : a), null)
    if (!q || q.len / (q.n + 1) < FOOTFALL.every) break
    q.n++; spare--; out.push(more(q.path)) }
  return out
}
