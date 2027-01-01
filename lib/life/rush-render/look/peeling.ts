import * as THREE from 'three'
import {paintedParts} from '../human/print'
import {placeProp} from './props'

/**
 * LIFE · WHAT HIS MOTHER HAS IN HER HANDS AT THE KITCHEN TABLE (owner, 31.12.2026: "the movements of the mother's hands are
 * still odd"). Her hands went round one another over an empty cloth. Now there is a bowl under them, a potato in the left
 * and a small knife in the right that draws the peel toward her, and the potato turns when a strip is off.
 */
type Grip = (side: 'l' | 'r', at: THREE.Vector3, axis: THREE.Vector3) => boolean
export type Peeling = {/** her two hands have been posed: the things lie in them */ show(at: {x: number; y: number; z: number}, turn: number, k: number, grip: Grip): void; /** at the top of a picture: nothing is in anybody's hand yet */ rest(): void}

/** where a stroke is (0 to 1 with the blade on the potato, then back over it), by the clock */
export function stroke(t: number): {k: number; on: boolean; turns: number} {
  const u = t / 1.5, n = Math.floor(u), f = u - n
  return f < 0.62 ? {k: f / 0.62, on: true, turns: n} : {k: 1 - (f - 0.62) / 0.38, on: false, turns: n + (f - 0.62) / 0.38}
}

export function createPeeling(scene: THREE.Object3D, keep: <T extends {dispose(): void}>(x: T) => T): Peeling {
  let set: {root: THREE.Group; potato: THREE.Mesh; knife: THREE.Mesh} | null = null
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion()
  const spud = (x: number, y: number, z: number, s: number): THREE.BufferGeometry => { const g = new THREE.SphereGeometry(0.03 * s, 12, 9), P = g.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) { const d = 1 + 0.07 * Math.sin(P.getX(i) * 130 + s * 9) + 0.05 * Math.cos(P.getZ(i) * 150 + s * 5); P.setXYZ(i, P.getX(i) * 1.35 * d, P.getY(i) * d, P.getZ(i) * 1.05 * d) }
    g.computeVertexNormals(); return g.rotateY(s * 5).translate(x, y, z) }
  const build = (at: {x: number; y: number; z: number}, turn: number) => {
    const root = new THREE.Group(), paint = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8})), mesh = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const m = new THREE.Mesh(keep(g), paint); m.castShadow = true; to.add(m); return m }
    root.name = 'peeling'; root.position.set(at.x, at.y, at.z); root.rotation.y = turn; scene.add(root)
    placeProp(root, 'bowl-wood', {x: 0, y: 0, z: 0.02, w: 0.3, h: 0.095}, keep)
    // four in the bowl still in their skins, one peeled beside it, and the strips on the cloth
    const strip = (x: number, z: number, r: number) => new THREE.TorusGeometry(0.021, 0.0045, 4, 10, 4.1).rotateX(Math.PI / 2).rotateY(r).translate(x, 0.005, z)
    mesh(paintedParts([[spud(-0.05, 0.075, 0.03, 1), '#9a7442'], [spud(0.045, 0.078, 0.05, 1.08), '#a57e4a'], [spud(0.01, 0.08, -0.035, 0.94), '#8f6b3c'], [spud(0.0, 0.1, 0.03, 0.9), '#a07745'], [spud(-0.21, 0.031, 0.03, 1), '#e6d29a'], [spud(-0.25, 0.031, -0.05, 0.95), '#e2cd93'], [strip(0.2, -0.02, 0.4), '#8d6a3b'], [strip(0.23, 0.05, 2.1), '#a07745'], [strip(0.185, 0.045, 4), '#97713f']]), root)
    const potato = mesh(paintedParts([[spud(0, 0, 0, 1.05), '#c9ab6c']]), scene)
    // along +y: the blade up, the handle down in the fist
    const knife = mesh(paintedParts([[new THREE.BoxGeometry(0.011, 0.085, 0.019).translate(0, -0.012, 0), '#5a3a24'], [new THREE.BoxGeometry(0.0016, 0.075, 0.015).translate(0, 0.067, 0.001), '#c9ced3']]), scene)
    potato.visible = knife.visible = false
    set = {root, potato, knife} }
  return {
    rest() { if (set) set.potato.visible = set.knife.visible = false },
    show(at, turn, k, grip) {
      if (!set) build(at, turn)
      const {potato, knife} = set!
      if (grip('l', a, n)) { potato.position.copy(a); potato.rotation.set(0.3, turn + 0.5, k * 1.1); potato.visible = true }
      if (grip('r', b, n)) { knife.position.copy(b); // the blade lies across to the potato
        n.subVectors(potato.position, b); if (n.lengthSq() < 1e-6) return; n.normalize(); knife.quaternion.copy(q.setFromUnitVectors(up, n)); knife.visible = true } },
  }
}
