/**
 * LIFE · the drone (owner, 23.12.2026: "put the drone shots right"). Pure. Two flights:
 *   - over his street (the title, a card over the live town): it hangs where it can see him over the roofs and swings
 *     slowly there; it never circles blind, so it is never inside a building.
 *   - over the bus: it flies the road itself, behind the bus and above it, so walls stay on its two sides.
 */
export type P2 = {x: number; z: number}
export type P3 = P2 & {y: number}
type Building = {p: readonly P2[]; h: number}

/** the roofs near a point, once: the tallest roof within `r` metres of a place */
export function roofsNear(buildings: readonly Building[], at: P2, reach: number): (x: number, z: number, r: number) => number {
  const near = buildings.filter(b => b.p.some(p => Math.hypot(p.x - at.x, p.z - at.z) < reach + 40))
  const inside = (b: Building, x: number, z: number) => { let on = false; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const p = b.p[i]!, q = b.p[j]!; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) on = !on } return on }
  const off = (b: Building, x: number, z: number) => { let m = Infinity; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const p = b.p[i]!, q = b.p[j]!, vx = q.x - p.x, vz = q.z - p.z, u = Math.max(0, Math.min(1, ((x - p.x) * vx + (z - p.z) * vz) / (vx * vx + vz * vz || 1))); m = Math.min(m, Math.hypot(x - p.x - vx * u, z - p.z - vz * u)) } return m }
  return (x, z, r) => { let h = 0; for (const b of near) if (b.h > h && (inside(b, x, z) || off(b, x, z) < r)) h = b.h; return h }
}

export const HANG = {r: 24, low: 11, high: 34, clear: 3.5, steps: 72, half: 9} as const
export type Hang = {/** the middle of the swing, and how far to each side */ mid: number; swing: number; y: number}
/** where the drone hangs over him: the widest quiet arc from which the street round him is seen over every roof */
export function hangOver(roof: (x: number, z: number, r: number) => number, c: P2): Hang {
  const N = HANG.steps, need = Array.from({length: N}, (_, i) => {
    const a = i / N * Math.PI * 2, x = c.x + Math.sin(a) * HANG.r, z = c.z + Math.cos(a) * HANG.r
    let y = Math.max(HANG.low, roof(x, z, 3) + HANG.clear)
    // the line down to him, up to the last steps of it, passes over the roofs
    for (let f = 0.08; f < 0.86; f += 0.07) { const h = roof(x + (c.x - x) * f, z + (c.z - z) * f, 0.6); if (h) y = Math.max(y, (h + 0.8 - 1.2 * f) / (1 - f)) }
    return y })
  // the arc of nineteen steps (95 degrees) whose highest need is the lowest
  let best = 0, by = Infinity
  for (let i = 0; i < N; i++) { let m = 0, s = 0; for (let k = -HANG.half; k <= HANG.half; k++) { const v = need[(i + k + N) % N]!; m = Math.max(m, v); s += v } const score = m + s / 200; if (score < by) { by = score; best = i } }
  let top = 0; for (let k = -HANG.half; k <= HANG.half; k++) top = Math.max(top, need[(best + k + N) % N]!)
  // boxed in on every side (a yard): it goes above everything there is round him rather than through it
  const over = top > HANG.high ? Math.max(HANG.high, Math.max(...Array.from({length: HANG.half * 2 + 1}, (_, k) => { const a = (best + k - HANG.half) / N * Math.PI * 2; return roof(c.x + Math.sin(a) * HANG.r, c.z + Math.cos(a) * HANG.r, 3) + HANG.clear }))) : top
  return {mid: best / N * Math.PI * 2, swing: HANG.half / N * Math.PI * 2, y: over}
}
/** the lens at a moment of the swing (about fifty seconds there and back) */
export function hangAt(h: Hang, c: P2, t: number, y0 = 0): {at: P3; look: P3} {
  const a = h.mid + Math.sin(t * 0.125) * h.swing * 0.94
  return {at: {x: c.x + Math.sin(a) * HANG.r, z: c.z + Math.cos(a) * HANG.r, y: y0 + h.y + (1 + Math.sin(t * 0.09)) * 0.8}, look: {x: c.x, y: y0 + 1.5, z: c.z}}
}

/** a point along a line of road, and straight on past its ends */
export function alongRoad(line: readonly P2[], cum: readonly number[], d: number): P2 {
  const n = line.length - 1, i = d <= 0 ? 0 : d >= cum[n]! ? n - 1 : Math.max(0, cum.findIndex(c => c > d) - 1), a = line[i]!, b = line[i + 1]!, L = cum[i + 1]! - cum[i]! || 1, u = (d - cum[i]!) / L
  return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u}
}
const smooth = (line: readonly P2[], cum: readonly number[], d: number, w: number): P2 => { const o = {x: 0, z: 0}; for (let k = -2; k <= 2; k++) { const p = alongRoad(line, cum, d + k * w / 2); o.x += p.x / 5; o.z += p.z / 5 } return o }
/** the widest the lens may look away from the bus: 9 degrees (a phone held upright sees 16 to a side) */
export const BUS_IN = 9 * Math.PI / 180
/** over the bus: `k` 0 at a stop, 1 in the middle of the ride (district/bus.ts → droneK). It looks along the street, not down
 *  at it: the bus low in the frame, the fronts on both sides, the sky over the end of the road (24.12.2026: it was all asphalt) */
export function overBus(line: readonly P2[], cum: readonly number[], u: number, back: boolean, k: number): {at: P3; look: P3; fov: number} {
  const s = back ? -1 : 1, p = smooth(line, cum, u - s * (12 + 5 * k), 5), l = smooth(line, cum, u + s * (10 + 32 * k), 14)
  // round a corner the end of the road is off to the side: the lens turns to it only as far as the bus stays in the frame
  const b = alongRoad(line, cum, u), wb = Math.atan2(b.x - p.x, b.z - p.z), wl = Math.atan2(l.x - p.x, l.z - p.z), off = Math.atan2(Math.sin(wl - wb), Math.cos(wl - wb)), w = wb + Math.max(-BUS_IN, Math.min(BUS_IN, off)), far = Math.hypot(l.x - p.x, l.z - p.z)
  return {at: {...p, y: 4.6 + 3.8 * k}, look: {x: p.x + Math.sin(w) * far, y: 3.2 + 2.2 * k, z: p.z + Math.cos(w) * far}, fov: 54 + 6 * k}
}
