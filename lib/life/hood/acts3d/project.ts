/**
 * LIFE · the acts in the street — a finger on the glass, as a point in the act's world. The act's lens is known (its
 * `cam`), so a touch at (x, y) across the glass (0..1, y down) is a ray from the lens, and where the ray meets the act's
 * aim plane (the wall, the paving) is where he is aiming. Pure vector arithmetic, the same lens the renderer uses
 * (a perspective camera with a vertical field of view and `lookAt` with +y up).
 */
import type {ArenaCam, L3} from './types'

const sub = (a: L3, b: L3): L3 => ({u: a.u - b.u, y: a.y - b.y, v: a.v - b.v})
const dot = (a: L3, b: L3): number => a.u * b.u + a.y * b.y + a.v * b.v
const norm = (a: L3): L3 => { const n = Math.hypot(a.u, a.y, a.v) || 1; return {u: a.u / n, y: a.y / n, v: a.v / n} }
/** the cross product in the renderer's own right-handed axes (x = -u, y, z = v), handed back as u, y, v */
function cross(a: L3, b: L3): L3 {
  const ax = -a.u, az = a.v, bx = -b.u, bz = b.v
  const x = a.y * bz - az * b.y, y = az * bx - ax * bz, z = ax * b.y - a.y * bx
  return {u: -x, y, v: z}
}

/** the lens's basis: forward, the glass's right and up */
export function lensBasis(c: ArenaCam): {f: L3; r: L3; up: L3} {
  const f = norm(sub(c.look, c.at)), r = norm(cross(f, {u: 0, y: 1, v: 0})), up = cross(r, f)
  return {f, r, up}
}

/** the ray through a point of the glass */
export function rayAt(c: ArenaCam, aspect: number, x: number, y: number): {o: L3; d: L3} {
  const {f, r, up} = lensBasis(c), th = Math.tan((c.fov * Math.PI) / 360)
  const sx = (x * 2 - 1) * th * aspect, sy = (1 - y * 2) * th
  return {o: c.at, d: norm({u: f.u + r.u * sx + up.u * sy, y: f.y + r.y * sx + up.y * sy, v: f.v + r.v * sx + up.v * sy})}
}

/** where the touch meets the plane n·p = d (null: the ray runs away from it) */
export function touchOn(c: ArenaCam, aspect: number, x: number, y: number, plane: {n: L3; d: number}): L3 | null {
  const {o, d} = rayAt(c, aspect, x, y), den = dot(plane.n, d)
  if (Math.abs(den) < 1e-6) return null
  const k = (plane.d - dot(plane.n, o)) / den
  if (k <= 0) return null
  return {u: o.u + d.u * k, y: o.y + d.y * k, v: o.v + d.v * k}
}

/** a world point on the glass (0..1, y down), the inverse of `rayAt` (the HUD pins its marks on the act's things) */
export function glassOf(c: ArenaCam, aspect: number, p: L3): {x: number; y: number; front: boolean} {
  const {f, r, up} = lensBasis(c), q = sub(p, c.at), z = dot(q, f), th = Math.tan((c.fov * Math.PI) / 360)
  if (z <= 0.01) return {x: 0.5, y: 0.5, front: false}
  return {x: 0.5 + dot(q, r) / z / (th * aspect) / 2, y: 0.5 - dot(q, up) / z / th / 2, front: true}
}
