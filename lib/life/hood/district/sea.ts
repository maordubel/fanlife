/**
 * LIFE · the city — A HARBOUR'S SEA. A straight shore is a strip pushed out to the horizon (look/district.ts); Piraeus is a
 * peninsula with three harbours, and those strips lay over its streets. Here the mapped coastline (land on its left, sea on
 * its right, as OpenStreetMap draws it) is cut to a box and closed round the box's edge into the water's own outlines.
 * Built once into the quarter's file (scripts/life/city/athens.ts). Pure.
 */
export type V = {x: number; z: number}
export type Box = {x0: number; x1: number; z0: number; z1: number}
const same = (a: V, b: V) => Math.abs(a.x - b.x) < 0.06 && Math.abs(a.z - b.z) < 0.06

/** the pieces of coast joined end to end, each kept in its own direction */
export function chain(pieces: readonly V[][]): V[][] {
  const left = pieces.filter(p => p.length > 1).map(p => [...p]), out: V[][] = []
  while (left.length) {
    let p = left.pop()!
    for (let go = true; go && !same(p[0]!, p[p.length - 1]!);) { go = false
      for (let i = 0; i < left.length; i++) { const q = left[i]!
        if (same(q[0]!, p[p.length - 1]!)) p = [...p, ...q.slice(1)]; else if (same(q[q.length - 1]!, p[0]!)) p = [...q, ...p.slice(1)]; else continue
        left.splice(i, 1); go = true; break } }
    out.push(p)
  }
  return out
}
const within = (b: Box, q: V) => q.x >= b.x0 && q.x <= b.x1 && q.z >= b.z0 && q.z <= b.z1
/** the stretches of a line inside the box, each cut exactly on its edge */
export function cut(p: readonly V[], b: Box): V[][] {
  const out: V[][] = []; let run: V[] = []
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, c = p[i + 1]!, dx = c.x - a.x, dz = c.z - a.z; let t0 = 0, t1 = 1, hit = true
    for (const [q, r] of [[-dx, a.x - b.x0], [dx, b.x1 - a.x], [-dz, a.z - b.z0], [dz, b.z1 - a.z]] as const) {
      if (q === 0) { if (r < 0) hit = false; continue }
      const t = r / q; if (q < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t)
    }
    if (!hit || t0 >= t1) { if (run.length > 1) out.push(run); run = []; continue }
    const s = {x: a.x + dx * t0, z: a.z + dz * t0}, e = {x: a.x + dx * t1, z: a.z + dz * t1}
    if (!run.length) run = [s]; run.push(e)
    if (t1 < 1) { out.push(run); run = [] }
  }
  if (run.length > 1) out.push(run)
  return out
}
/** where a point of the edge lies on the way round it, 0..4, from the corner (x0, z0) by (x1, z0), (x1, z1), (x0, z1) */
const round = (b: Box, q: V): number => {
  const w = b.x1 - b.x0, h = b.z1 - b.z0, d = [Math.abs(q.z - b.z0), Math.abs(q.x - b.x1), Math.abs(q.z - b.z1), Math.abs(q.x - b.x0)], k = d.indexOf(Math.min(...d))
  return k === 0 ? (q.x - b.x0) / w : k === 1 ? 1 + (q.z - b.z0) / h : k === 2 ? 2 + (b.x1 - q.x) / w : (3 + (b.z1 - q.z) / h) % 4
}
const corner = (b: Box, k: number): V => [{x: b.x0, z: b.z0}, {x: b.x1, z: b.z0}, {x: b.x1, z: b.z1}, {x: b.x0, z: b.z1}][((k % 4) + 4) % 4]!
/** twice the signed area: positive when the outline turns from x towards z */
export const turn2 = (p: readonly V[]) => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]!; return a + q.x * n.z - n.x * q.z }, 0)

/**
 * The water's outlines inside the box, and the islands in it. With x to the right and z down, the sea on a line's right is
 * the inside of an outline that turns from x towards z: so from where a coast leaves the box the way goes on round the edge
 * in that turn to the next coast that comes in.
 */
export function seaOf(coast: readonly V[][], box: Box): {water: V[][]; islands: V[][]} {
  const water: V[][] = [], islands: V[][] = [], runs: V[][] = []
  for (const c of chain(coast)) {
    if (same(c[0]!, c[c.length - 1]!) && c.every(q => within(box, q))) { const p = c.slice(0, -1); (turn2(p) > 0 ? water : islands).push(p); continue }
    // a closed line that crosses the box starts again outside it, so no stretch is cut in two at its first corner
    const at = same(c[0]!, c[c.length - 1]!) ? c.findIndex(q => !within(box, q)) : 0
    runs.push(...cut(at > 0 ? [...c.slice(at, -1), ...c.slice(0, at + 1)] : c, box))
  }
  // a coast the extract leaves open inside the box closes nothing: it is not this water's edge
  const edge = (q: V) => Math.min(Math.abs(q.x - box.x0), Math.abs(q.x - box.x1), Math.abs(q.z - box.z0), Math.abs(q.z - box.z1)) < 0.01
  const list = runs.filter(r => edge(r[0]!) && edge(r[r.length - 1]!)), used = new Set<number>(), starts = list.map(r => round(box, r[0]!))
  for (let i = 0; i < list.length; i++) {
    if (used.has(i)) continue
    const out: V[] = []; let k = i
    do { used.add(k); out.push(...list[k]!)
      const from = round(box, list[k]![list[k]!.length - 1]!)
      let best = -1, bd = Infinity; starts.forEach((s, j) => { if (used.has(j) && j !== i) return; const d = ((s - from) % 4 + 4) % 4 || 4; if (d < bd) { bd = d; best = j } })
      for (let c = Math.floor(from) + 1; c < from + bd; c++) out.push(corner(box, c))
      k = best
    } while (k !== i && k >= 0)
    water.push(out)
  }
  return {water, islands}
}
export const inRing = (p: readonly V[], q: V) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) o = !o } return o }
export const atSea = (s: {water: readonly V[][]; islands: readonly V[][]} | null | undefined, q: V): boolean => !!s && s.water.some(p => inRing(p, q)) && !s.islands.some(p => inRing(p, q))
