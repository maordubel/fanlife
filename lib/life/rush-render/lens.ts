/**
 * LIFE · nobody walks through the lens (QA 01.12.2026: a passer-by crossing the over-the-shoulder camera was cut by its
 * near plane and showed the inside of his head).
 *
 * The GTA way: whoever's head comes within reach of the lens is simply not in the picture for those frames. The reach is
 * at least 1.1 m and always clears the camera's near plane by a head's width, because a head standing just beyond the
 * near plane is the one that gets sliced (the chase camera keeps a 1.6 m near plane so posts and awnings never fill it).
 *
 * Instanced people are packed out (their slot is simply not used); a mesh the game shows and hides itself is taken off
 * the camera's layer, never through `visible`.
 */
import * as THREE from 'three'

/** the least distance from the lens to a head that may be drawn, in metres */
export const LENS_CLEAR = 1.1
/** what a head is, beyond the near plane, so the plane can never cut it */
const HEAD = 0.45

/** how close to the lens a head may come with this near plane */
export const lensReach = (near: number): number => Math.max(LENS_CLEAR, near + HEAD)

type P = {x: number; y: number; z: number}
/** the distance from the lens to a standing person's head and shoulders (the segment from 0.62 to 1.0 of his height
 *  over his feet at `x, y, z`) */
export function headToLens(eye: P, x: number, y: number, z: number, height: number): number {
  const y0 = y + height * 0.62, y1 = y + height
  const cy = Math.max(y0, Math.min(y1, eye.y))
  const dx = x - eye.x, dy = cy - eye.y, dz = z - eye.z
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}
/** true when this person is too close to the lens to be drawn */
export const inLens = (eye: P, x: number, y: number, z: number, height: number, reach: number): boolean => reach > 0 && headToLens(eye, x, y, z, height) < reach

const HELD = '__lensHeld'
/** take a figure off the camera's layer (and give it back): only the nodes this took off are given back. Called every
 *  frame while hidden, because a body that arrives late (a loaded model) comes in on the default layer. */
export function lensHide(o: THREE.Object3D, hide: boolean): void {
  const u = o.userData as Record<string, unknown>
  let held = u[HELD] as THREE.Object3D[] | undefined
  if (hide) {
    if (!held) held = u[HELD] = []
    const list = held
    o.traverse(n => { if (n.layers.isEnabled(0)) { n.layers.disable(0); list.push(n) } })
  } else if (held) {
    for (const n of held) n.layers.enable(0)
    delete u[HELD]
  }
}
export const lensHidden = (o: THREE.Object3D): boolean => !!(o.userData as Record<string, unknown>)[HELD]

/** a part of a person (a skinned figure the troupe made, the player, a stand-in): never held off the camera piece by piece.
 *  A look, a new age or a shirt gives one of his meshes a new material while the rest keep theirs; holding only that mesh
 *  off while its program builds left him standing with no torso (frames 22.12.2026, rule life-hero-waited-for) */
export function inPerson(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) { const u = p.userData as {human?: unknown; standIn?: unknown}; if (u.human || u.standIn) return true }
  return false
}
