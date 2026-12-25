/**
 * LIFE · touch the world (owner, 25.12.2026: "tap things, not only one action button"; rule life-touch-the-world).
 * A short tap that is not a drag asks what stands under the finger: a person, DUBEL or TUL, a thing he can use. The hero
 * walks there by himself and it begins; a thumb on the stick takes him back at any moment. The button stays: a tap never
 * does anything the button could not, so nobody has to know it to finish the game.
 * Pure: a ray from the lens, a list of what is near, the nearest one under it.
 */
export type TouchKind = 'person' | 'dog' | 'cat' | 'spot'
export type Touchable = {k: TouchKind; id: string; x: number; z: number; /** its height over the ground, from and to */ lo: number; hi: number; /** how wide a finger may miss it by, in metres */ wide: number; /** how near he has to stand */ r: number}
export type Ray = {o: readonly [number, number, number]; d: readonly [number, number, number]}

export const TAP = {far: 14, ms: 380, px: 14, /** he gives up a walk that gets nowhere */ giveUp: 18} as const
export const isTap = (dx: number, dy: number, ms: number): boolean => ms < TAP.ms && Math.hypot(dx, dy) < TAP.px

/** how far off the ray passes a thing that stands between two heights: metres beside it, and along the ray to it */
export function passes(ray: Ray, t: Pick<Touchable, 'x' | 'z' | 'lo' | 'hi'>, base = 0): {miss: number; at: number} | null {
  const [ox, oy, oz] = ray.o, [dx, dy, dz] = ray.d, flat = dx * dx + dz * dz
  if (flat < 1e-6) { const miss = Math.hypot(t.x - ox, t.z - oz); return dy < 0 ? {miss, at: oy - base - t.hi} : null }
  // the point of the ray nearest the thing's middle, on the ground plan; then how far over or under it that is
  let best: {miss: number; at: number} | null = null
  const mid = ((t.x - ox) * dx + (t.z - oz) * dz) / flat
  // a steep look (the lens of the flat) meets a low thing before or after that point: the two heights are asked too
  for (const s of [mid, dy ? (base + t.lo - oy) / dy : mid, dy ? (base + t.hi - oy) / dy : mid]) {
    if (s <= 0) continue
    const y = oy + dy * s - base, over = y > t.hi ? y - t.hi : y < t.lo ? t.lo - y : 0, miss = Math.hypot(ox + dx * s - t.x, oz + dz * s - t.z, over)
    if (!best || miss < best.miss) best = {miss, at: s}
  }
  return best
}
/** what the finger means: the one it is truest to, a nearer one before a far one; null: it touched the street */
export function touched(ray: Ray, list: readonly Touchable[], hero: {x: number; z: number}, base = 0): Touchable | null {
  let best: Touchable | null = null, bs = Infinity
  for (const t of list) {
    if (Math.hypot(t.x - hero.x, t.z - hero.z) > TAP.far) continue
    const p = passes(ray, t, base); if (!p || p.miss > t.wide) continue
    const score = p.miss / t.wide + p.at * 0.02 + (t.k === 'spot' ? 0.25 : 0)
    if (score < bs) { bs = score; best = t }
  }
  return best
}

/**
 * The way there, round the furniture: asked once, at the tap (a ring of cells over the open ground, never every frame).
 * The corners only; null when nothing he can stand on is within reach of it, and then the tap says nothing.
 */
export function pathTo(open: (x: number, z: number) => boolean, from: {x: number; z: number}, to: {x: number; z: number}, r: number, cell = 0.25): {x: number; z: number}[] | null {
  const n = Math.ceil((TAP.far + 2) / cell), w = 2 * n + 1, at = (i: number, j: number) => ({x: from.x + i * cell, z: from.z + j * cell}), id = (i: number, j: number) => (i + n) * w + j + n
  const prev = new Int32Array(w * w).fill(-1), q: [number, number][] = [[0, 0]]; prev[id(0, 0)] = id(0, 0)
  const clear = (a: {x: number; z: number}, b: {x: number; z: number}) => { const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.ceil(d / 0.12); for (let s = 1; s <= k; s++) if (!open(a.x + (b.x - a.x) * s / k, a.z + (b.z - a.z) * s / k)) return false; return true }
  let end: [number, number] | null = null
  for (let h = 0; h < q.length; h++) {
    const [i, j] = q[h]!, p = at(i, j)
    if (Math.hypot(p.x - to.x, p.z - to.z) < r) { end = [i, j]; break }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const x = i + a, y = j + b; if (Math.abs(x) > n || Math.abs(y) > n || prev[id(x, y)] !== -1) continue
      const c = at(x, y); if (!open(c.x, c.z) || (a && b && (!open(p.x + a * cell, p.z) || !open(p.x, p.z + b * cell)))) continue
      prev[id(x, y)] = id(i, j); q.push([x, y])
    }
  }
  if (!end) return null
  const way: {x: number; z: number}[] = []; let k = id(...end)
  for (;;) { way.unshift(at(Math.floor(k / w) - n, k % w - n)); if (prev[k] === k) break; k = prev[k]! }
  // only the corners: from where he is, the farthest point he can walk straight to, and again from there
  const out: {x: number; z: number}[] = []; let here = 0
  while (here < way.length - 1) { let far = way.length - 1; while (far > here + 1 && !clear(way[here]!, way[far]!)) far--; out.push(way[far]!); here = far }
  return out
}
