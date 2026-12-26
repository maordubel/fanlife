/**
 * LIFE · THE COURT'S FRONT (owner, 26.12.2026, standing before it: "the entrance is almost all blocked, one cannot pass").
 * The court stands back from its pavement. Only a strip three metres wide in front of its mouth was walkable in Tel Aviv, and
 * in Athens nothing was: he met a wall that nobody could see. Pure. The paving between the pavement and the low wall is
 * walked wherever no house stands on it, and a court with no pavement before it gets the short way to the nearest street.
 */
type R = {x0: number; x1: number; z0: number; z1: number}
type P = {x: number; z: number}
type Way = {ax: number; az: number; bx: number; bz: number; r: number}
/** how far before the court the pavement is looked for, and how far the way to a street may be */
export const FRONT = {deep: 14, reach: 60, r: 1.7} as const

export function courtFront(lot: R, mouth: P, walked: (x: number, z: number) => boolean, house: (x: number, z: number) => boolean): {open: R[]; join: Way[]} {
  const open: R[] = []
  for (let x = lot.x0; x < lot.x1 - 0.01; x += 1) for (let z = lot.z0 - 0.5; z > lot.z0 - FRONT.deep; z -= 0.5) {
    if (house(x + 0.5, z)) break
    if (walked(x + 0.5, z)) { open.push({x0: x, x1: Math.min(lot.x1, x + 1), z0: z - 0.3, z1: lot.z0 + 0.1}); break }
  }
  if (open.some(o => mouth.x >= o.x0 && mouth.x <= o.x1)) return {open, join: []}
  // no pavement before the mouth: the shortest way out over open ground, a metre at a time, round the court and the houses
  const N = FRONT.reach, W = N * 2 + 1, from = new Int32Array(W * W).fill(-1), at = (i: number, j: number) => (j + N) * W + i + N
  const inLot = (x: number, z: number) => x > lot.x0 - 0.6 && x < lot.x1 + 0.6 && z > lot.z0 - 0.4 && z < lot.z1 + 0.6
  const shut = (x: number, z: number) => inLot(x, z) || house(x, z) || house(x + 1, z) || house(x - 1, z) || house(x, z + 1) || house(x, z - 1)
  const q: [number, number][] = [[0, 0]], z0 = lot.z0 - 1; from[at(0, 0)] = at(0, 0)
  for (let h = 0; h < q.length; h++) { const [i, j] = q[h]!, x = mouth.x + i, z = z0 + j
    if (walked(x, z)) { const pts: P[] = []; let k = at(i, j)
      for (;;) { pts.push({x: mouth.x + k % W - N, z: z0 + Math.floor(k / W) - N}); if (from[k] === k) break; k = from[k]! }
      pts.push({x: mouth.x, z: lot.z0 + 0.2})
      // straight runs only: a corner is kept, the metres between two are not
      const turn = pts.filter((p, n) => n === 0 || n === pts.length - 1 || Math.abs((p.x - pts[n - 1]!.x) * (pts[n + 1]!.z - p.z) - (p.z - pts[n - 1]!.z) * (pts[n + 1]!.x - p.x)) > 0.01)
      return {open, join: turn.slice(1).map((b, n) => ({ax: turn[n]!.x, az: turn[n]!.z, bx: b.x, bz: b.z, r: FRONT.r}))} }
    for (const [di, dj] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]] as const) { const a = i + di, b = j + dj; if (Math.abs(a) > N || Math.abs(b) > N || from[at(a, b)] !== -1 || shut(mouth.x + a, z0 + b)) continue; from[at(a, b)] = at(i, j); q.push([a, b]) }
  }
  return {open, join: []}
}
