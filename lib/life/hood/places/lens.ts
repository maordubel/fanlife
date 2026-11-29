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
