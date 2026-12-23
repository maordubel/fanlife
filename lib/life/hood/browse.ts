/**
 * LIFE · the other shoppers (owner, 22.12.2026: a true walk through the shop). Pure. Each one looks at a thing for a
 * while, then walks to another he can reach in a straight line past the fixtures, and steps aside for whoever comes by.
 */
import {shopKeep, type ShopPlan} from './places/shop'
import type {ShopSlot} from './shopSlots'

export type Browser = {x: number; z: number; face: number; /** seconds left before he moves on */ rest: number; to: {x: number; z: number; face: number} | null; /** metres a second now */ v: number; seed: number}
export const BROWSE = {pace: 0.75, body: 0.3, way: 0.85, rest: [9, 20]} as const

const next = (s: number) => { const n = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0; return {n, r: ((n ^ (n >>> 13)) >>> 0) / 4294967296} }
const inFixture = (p: ShopPlan, x: number, z: number, m: number = BROWSE.body) => p.things.some(t => t.kind !== 'mirror' && x > t.x0 - m && x < t.x1 + m && z > t.z0 - m && z < t.z1 + m)
const inRoom = (p: ShopPlan, x: number, z: number) => { const r = shopKeep(p); return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 }
/** a straight way past the fixtures */
export function clearWay(p: ShopPlan, a: {x: number; z: number}, b: {x: number; z: number}): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2)
  for (let i = 1; i <= n; i++) if (inFixture(p, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 0.2)) return false
  return true
}
export const browser = (x: number, z: number, face: number, seed: number): Browser => ({x, z, face, rest: 4 + (seed % 9), to: null, v: 0, seed})

export function browseStep(p: ShopPlan, slots: readonly ShopSlot[], b: Browser, he: {x: number; z: number}, others: readonly {x: number; z: number}[], dt: number): void {
  const dx = b.x - he.x, dz = b.z - he.z, d = Math.hypot(dx, dz)
  // he comes by: a step to the side, never into a fixture, and he waits until the way is his again
  if (d < BROWSE.way) { const k = d > 0.01 ? 1 / d : 1, ux = d > 0.01 ? dx * k : 1, uz = d > 0.01 ? dz * k : 0
    for (const a of [0, 0.7, -0.7, 1.4, -1.4]) { const x = b.x + (ux * Math.cos(a) - uz * Math.sin(a)) * dt * 1.1, z = b.z + (ux * Math.sin(a) + uz * Math.cos(a)) * dt * 1.1; if (inRoom(p, x, z) && !inFixture(p, x, z, 0.12)) { b.x = x; b.z = z; b.v = 0.7; return } }
    b.v = 0; return }
  if (b.to) { const x = b.to.x - b.x, z = b.to.z - b.z, l = Math.hypot(x, z), s = BROWSE.pace * dt
    if (l <= s) { b.x = b.to.x; b.z = b.to.z; b.face = b.to.face; b.to = null; b.v = 0; const q = next(b.seed); b.seed = q.n; b.rest = BROWSE.rest[0] + q.r * (BROWSE.rest[1] - BROWSE.rest[0]) }
    else if (d < 1.3 && (x * -dx + z * -dz) / l > 0) b.v = 0 // he is in the way he was going: he lets him pass
    else { b.x += x / l * s; b.z += z / l * s; b.face = Math.atan2(x, z); b.v = BROWSE.pace }
    return }
  b.v = 0; b.rest -= dt; if (b.rest > 0) return
  const free = slots.filter(s => Math.hypot(s.stand.x - b.x, s.stand.z - b.z) > 1 && Math.hypot(s.stand.x - he.x, s.stand.z - he.z) > 1.6 && !others.some(o => o !== b && Math.hypot(o.x - s.stand.x, o.z - s.stand.z) < 1) && inRoom(p, s.stand.x, s.stand.z) && clearWay(p, b, s.stand))
  const q = next(b.seed); b.seed = q.n; b.rest = 4
  const s = free[Math.floor(q.r * free.length)]; if (s) b.to = {x: s.stand.x, z: s.stand.z, face: Math.atan2(s.x - s.stand.x, s.z - s.stand.z)}
}
