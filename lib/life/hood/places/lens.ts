/**
 * LIFE · the open world — the lens of a room. Indoors nothing follows over his shoulder (a wall is always in the way) and
 * nothing looks straight down: a room is filmed from high in one of its corners, a hand in from both walls, turning to
 * keep him in the picture. It is the corner FARTHEST from him among the ones the room allows (`from`), so the picture is
 * the room with him in it; it changes corner only when another is clearly farther (`prev` holds, 1.5 m of grace), so
 * walking about a room is not a string of cuts. Pure.
 */
export type Rect = {x0: number; x1: number; z0: number; z1: number}
export type Lens = {x: number; y: number; z: number; fov: number; corner: number}

/** corners are numbered (x0,z0) (x1,z0) (x1,z1) (x0,z1); `y` is the lens's height */
export function cornerLens(q: Rect, y: number, at: {x: number; z: number}, prev: number | null, from: readonly number[], fov: number, m = 0.3): Lens {
  const corners = [[q.x0 + m, q.z0 + m], [q.x1 - m, q.z0 + m], [q.x1 - m, q.z1 - m], [q.x0 + m, q.z1 - m]] as const
  const d = corners.map(([x, z]) => Math.hypot(x - at.x, z - at.z))
  let best = from[0]!; for (const i of from) if (d[i]! > d[best]!) best = i
  const use = prev !== null && from.includes(prev) && d[prev]! > d[best]! - 1.5 ? prev : best
  return {x: corners[use]![0], y, z: corners[use]![1], fov, corner: use}
}

/**
 * One lens for a whole place (owner, 1.12.2026: "one fixed kind of camera; it may change only in a mission"). The
 * angle never changes: the lens stands at a fixed offset from the point it looks at, follows him, and is held inside
 * `keep` (the place's footprint). When it is held, the point it looks at moves with it, so the angle — and with it which
 * way the stick points on the screen — is the same in every room. Nothing here cuts: the stage eases toward it.
 */
export type Offset = {dx: number; dy: number; dz: number; look: number; fov: number}
export type FollowLens = {x: number; y: number; z: number; lx: number; ly: number; lz: number; fov: number}
/** `far` pulls the lens back along its own line (a phone held upright sees a narrow picture: 1.3 there) */
export function followLens(keep: Rect, floorY: number, at: {x: number; z: number}, o: Offset, far = 1): FollowLens {
  const dx = o.dx * far, dz = o.dz * far, dy = o.look + (o.dy - o.look) * far
  const x = Math.min(keep.x1, Math.max(keep.x0, at.x + dx)), z = Math.min(keep.z1, Math.max(keep.z0, at.z + dz)), y = floorY + dy
  return {x, y, z, lx: x - dx, ly: floorY + o.look, lz: z - dz, fov: o.fov}
}
/** the lens's yaw (the way it looks across the floor), for the stick: atan2(x, z) of the look direction */
export const followYaw = (o: Offset) => Math.atan2(-o.dx, -o.dz)
