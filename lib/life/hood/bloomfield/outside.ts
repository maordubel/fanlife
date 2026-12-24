/**
 * LIFE · OLD BLOOMFIELD IN ITS STREET: where the outside model stands. The model is built round the district's own outline,
 * un-turned into the compass frame (scripts/life/blender/bloomfield/street.py `outline`, the same sum): this puts it back. Pure.
 */
type V = {x: number; z: number}
/** the middle of the mapped outline and the turn (radians, about y) that lays the compass frame on the district's */
export function outsidePlace(shape: readonly V[], turn: number): {x: number; z: number; ry: number} {
  const xs = shape.map(p => p.x), zs = shape.map(p => p.z)
  return {x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, ry: turn * Math.PI / 180}
}
