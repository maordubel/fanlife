/**
 * LIFE · where the front end of a scarf lies (owner, 26.12.2026: nothing hangs in the air). It used to stand where a jacket's
 * lapel would be, tipped forward by a fixed angle: over a football shirt it floated a hand's breadth off his chest. Now it is
 * read from what he really wears: the front of the cloth under it, slice by slice, from the knot to the scarf's end.
 *
 * Everything is in the chest's own space (`chest-anchor` in human.ts): x to his left, y up, z the way he faces, as he was
 * built, so it can be read while he moves.
 */
import * as THREE from 'three'

const BARE = /^(Acc_|Hair|Head|Eyes|Brows|Lashes|Teeth|Tongue|Shoes)/, SLICES = 9
const v = new THREE.Vector3(), m4 = new THREE.Matrix4()

/** how far in front his clothes stand at `x`, from `top` down over `len`, in `SLICES` heights (−Infinity where there is nothing) */
export function frontOf(model: THREE.Object3D, bone: string, turn: THREE.Quaternion, x: number, wide: number, top: number, len: number): Float32Array {
  const out = new Float32Array(SLICES).fill(-Infinity)
  model.traverse(n => {
    const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.visible || BARE.test(m.name) || m.userData.standIn) return
    const i = m.skeleton.bones.findIndex(b => b.name === bone), P = m.geometry.getAttribute('position'), I = m.geometry.index; if (i < 0 || !P) return
    m4.multiplyMatrices(m.skeleton.boneInverses[i]!, m.bindMatrix)
    const seen = new Uint8Array(P.count), N = I ? I.count : P.count
    for (let k = 0; k < N; k++) {
      const q = I ? I.getX(k) : k; if (seen[q]) continue; seen[q] = 1
      v.fromBufferAttribute(P, q).applyMatrix4(m4).applyQuaternion(turn); if (Math.abs(v.x - x) > wide || v.z < 0) continue
      const s = Math.round((top - v.y) / len * (SLICES - 1)); if (s >= 0 && s < SLICES && v.z > out[s]!) out[s] = v.z
    }
  })
  return out
}

/** the line it hangs in, top to bottom: out of the loop, over his chest, and straight down from the furthest point of it (cloth does not follow a belly back in); null when nothing is under it */
export function lieOn(front: ArrayLike<number>, thick: number, loop: number): Float32Array | null {
  const n = front.length, out = new Float32Array(n); let i0 = 0; while (i0 < n && !Number.isFinite(front[i0]!)) i0++
  if (i0 > n / 2) return null
  const on = (i: number) => Number.isFinite(front[i]!) ? front[i]! + thick : -Infinity
  out[0] = Math.max(loop, on(i0)); for (let i = 1; i < n; i++) out[i] = Math.max(out[i - 1]!, on(i))
  // a cloth has no corners, and it never goes into him
  for (let pass = 0; pass < 2; pass++) { const was = out.slice(); for (let i = 1; i < n - 1; i++) out[i] = Math.max((was[i - 1]! + 2 * was[i]! + was[i + 1]!) / 4, on(i) - thick * 0.3) }
  return out
}

/** a strip (or a bar on it) that stands straight, bent along `line`: `size` and `y` are the mesh's own scale and place over the strip's length */
export function drape(flat: THREE.BufferGeometry, line: ArrayLike<number>, len: number, size: THREE.Vector3, y: number): THREE.BufferGeometry {
  const g = flat.clone(), P = g.getAttribute('position'), n = line.length
  for (let i = 0; i < P.count; i++) { const f = Math.min(n - 1, Math.max(0, -(P.getY(i) * size.y + y) / len * (n - 1))), j = Math.min(n - 2, Math.floor(f)), at = line[j]! + (line[j + 1]! - line[j]!) * (f - j); P.setZ(i, P.getZ(i) + (at - line[0]!) / size.z) }
  g.computeVertexNormals(); return g
}
