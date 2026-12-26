/**
 * LIFE · the inside of a mouth. The heads have none: an open mouth was a hole, and between the teeth of somebody who cheered
 * one saw the sky. And packing the bodies had welded the upper row of teeth to the lower one, so an opening jaw drew the
 * triangles between them out into fangs (24.12.2026).
 *
 * A small dark hollow sits behind the lips on the head bone, with a plain upper row of teeth in it when the body's own are
 * welded: one mesh, one draw, on only while the mouth is open and he is near.
 */
import * as THREE from 'three'
import type {Anatomy} from './anatomy'
import {shadeTeeth} from './skin'

type Mouth = {g: THREE.BufferGeometry; at: THREE.Vector3; welded: boolean}
const mouths = new WeakMap<THREE.Object3D, Mouth | null>()
let inside: THREE.Material | null = null
const isTeeth = (o: THREE.Object3D) => /Teeth/.test(o.name + (o.parent?.name ?? ''))
const DARK = new THREE.Color('#1c0807'), TOOTH = new THREE.Color('#d9d0c0')

function measure(scene: THREE.Object3D, A: Anatomy): Mouth | null {
  scene.updateMatrixWorld(true)
  const all = new THREE.Box3(), upper = new THREE.Box3(), v = new THREE.Vector3(), inv = scene.matrixWorld.clone().invert(); let welded = false
  scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !isTeeth(m)) return
    const p = m.geometry.getAttribute('position'), j = m.morphTargetDictionary?.jawOpen, D = j === undefined ? undefined : m.geometry.morphAttributes.position?.[j], I = m.geometry.index
    const far = (n: number) => D ? Math.hypot(D.getX(n), D.getY(n), D.getZ(n)) : 0; let max = 0; for (let n = 0; n < p.count; n++) max = Math.max(max, far(n))
    m.skeleton.update()
    for (let n = 0; n < p.count; n++) { m.applyBoneTransform(n, v.fromBufferAttribute(p, n)); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); all.expandByPoint(v); if (far(n) < max * 0.15) upper.expandByPoint(v) }
    if (I && max > 0) for (let f = 0; f + 2 < I.count && !welded; f += 3) { const l = [0, 1, 2].map(c => far(I.getX(f + c))); welded = Math.max(...l) - Math.min(...l) > max * 0.5 } })
  if (all.isEmpty() || !A.p.head || !A.q.head) return null
  const c = all.getCenter(new THREE.Vector3()), s = all.getSize(new THREE.Vector3()), pos: number[] = [], col: number[] = [], idx: number[] = []
  // open to the front: the back half of a ball, its rim behind the lips
  const ball = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI).rotateY(Math.PI).scale(s.x * 0.5, s.y * 0.46, s.z * 0.5), bp = ball.getAttribute('position')
  for (let i = 0; i < bp.count; i++) { pos.push(bp.getX(i), bp.getY(i), bp.getZ(i)); col.push(DARK.r, DARK.g, DARK.b) }
  // (turned to face the lips: the back half of a ball faces away, and was never drawn)
  const bi = ball.index!.array; for (let f = 0; f < bi.length; f += 3) idx.push(bi[f]!, bi[f + 2]!, bi[f + 1]!)
  ball.dispose()
  if (welded && !upper.isEmpty()) {
    const u = upper.getSize(new THREE.Vector3()), n = 12, w = u.x * 0.46, y0 = upper.min.y - c.y - 0.0035 * A.k, zf = upper.max.z - c.z - 0.001 * A.k, base = pos.length / 3
    for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 2.5, side = Math.abs(i / n - 0.5) * 2, lit = 1 - 0.75 * side * side * side
      for (const top of [0, 1]) { pos.push(w * Math.sin(a) / Math.sin(1.25), y0 + (top ? 0.013 * A.k : 0.0012 * A.k * side), zf - u.z * 0.75 * (1 - Math.cos(a))); const k = lit * (top ? 0.8 : 1); col.push(TOOTH.r * k, TOOTH.g * k, TOOTH.b * k) }
      if (i < n) { const q = base + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
  // it takes the light the lips take: from in front
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 2 ? 1 : 0), 3))
  const q = A.q.head.clone().invert(); g.applyQuaternion(q)
  return {g, at: c.sub(A.p.head).applyQuaternion(q), welded}
}
/** the mouth of one body, to hang on its head bone, and whether it takes the place of the body's own teeth; null when it has none */
export function mouthOf(scene: THREE.Object3D, A: Anatomy): {mesh: THREE.Mesh; welded: boolean} | null {
  let M = mouths.get(scene); if (M === undefined) mouths.set(scene, M = measure(scene, A)); if (!M) return null
  inside ??= Object.assign(shadeTeeth(new THREE.MeshLambertMaterial({vertexColors: true})), {name: 'mouth_inside'})
  const mesh = new THREE.Mesh(M.g, inside); mesh.name = 'Mouth_inside'; mesh.position.copy(M.at); mesh.castShadow = false; mesh.frustumCulled = false; return {mesh, welded: M.welded}
}
