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

/** a film's picture of him and of nobody else (the print of a year, a look up at a window): not the opening's street, not a stand */
export const alonePicture = (f: {cast: readonly unknown[]; open?: unknown; roar?: number}): boolean => !f.cast.length && !f.open && f.roar === undefined
/** he is between the lens and the one the picture is of, or so near its edge that only a part of him would be in it */
export function inTheLens(cam: {x: number; z: number}, him: {x: number; z: number}, p: {x: number; z: number}): boolean {
  const dx = him.x - cam.x, dz = him.z - cam.z, d = Math.hypot(dx, dz)
  if (d < 0.2 || d > 6) return false
  if (Math.hypot(p.x - him.x, p.z - him.z) < 1.5) return true // (at his elbow: a man and his jacket were half of the picture of his first packet)
  const fx = dx / d, fz = dz / d, deep = (p.x - cam.x) * fx + (p.z - cam.z) * fz, side = Math.abs((p.x - cam.x) * -fz + (p.z - cam.z) * fx)
  return deep > -0.3 && deep < d - 0.2 && side < 0.6 + Math.max(0, deep) * 0.55
}
/** a talk opens on a face the lens would have to turn to by more than this (radians): then it is a cut, as in a film, and never a sweep through the street */
export const CUT_FROM = 1.15
/** or that stands farther off than this (metres): from the street into the flat the lens passed through the wall of the house */
export const CUT_OVER = 7
type At = {x: number; z: number}
export function opensBehind(pos: At, look: At, toPos: At, toLook: At): boolean {
  const a = Math.atan2(look.x - pos.x, look.z - pos.z), b = Math.atan2(toLook.x - toPos.x, toLook.z - toPos.z), d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return Math.abs(d) > CUT_FROM || Math.hypot(toPos.x - pos.x, toPos.z - pos.z) > CUT_OVER
}
/** a move of the lens that would go through somebody: it is a cut (called from the door to his father's table, it flew over the board and through the boy to get behind him, 31.12.2026) */
export function throughHim(pos: At, to: At, him: At, near = 0.4): boolean {
  const dx = to.x - pos.x, dz = to.z - pos.z, u = Math.max(0, Math.min(1, ((him.x - pos.x) * dx + (him.z - pos.z) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(pos.x + dx * u - him.x, pos.z + dz * u - him.z) < near
}
/** where a passer walks while two people talk on his pavement: his own pace along his own way (`face`), and a step aside that opens before them and closes after. `k` is how far into the talk we are */
export const TALK_ROOM = {near: 2.7, far: 5} as const
export function roundTalk(p: At & {face: number}, mid: At, k: number): At {
  const ux = Math.sin(p.face), uz = Math.cos(p.face), dx = p.x - mid.x, dz = p.z - mid.z, t = dx * ux + dz * uz, l = dx * uz - dz * ux
  if (Math.abs(t) >= TALK_ROOM.far || Math.abs(l) >= TALK_ROOM.near) return {x: p.x, z: p.z}
  const want = TALK_ROOM.near * (1 + Math.cos(Math.PI * t / TALK_ROOM.far)) / 2, off = (Math.max(Math.abs(l), want) * (l < 0 ? -1 : 1) - l) * Math.min(1, Math.max(0, k))
  return {x: p.x + uz * off, z: p.z - ux * off}
}
