/**
 * LIFE · the teeth of somebody who speaks to him. The cast's teeth were thinned with the rest of the body (a thousand
 * triangles for two jaws), and from as near as a conversation what was left of them is a comb: gaps, points, fangs. A
 * drawn face does not count teeth. One smooth band follows the front of the upper jaw instead, bound to the same bones and
 * in the same place, and the dark of the mouth is behind it. It is cut from the bounds of the teeth it stands in for, so
 * whoever comes into the cast gets his own.
 */
import * as THREE from 'three'
import {lift, TEETH_LIFT} from './skin'

/** across (0 the middle, 1 the last tooth), how far forward and how low the front of the row is, in the teeth's own box */
const ROW: readonly (readonly [number, number, number])[] = [[-0.86, 0.74, 0.76], [-0.7, 0.84, 0.735], [-0.5, 0.915, 0.71], [-0.26, 0.962, 0.69], [0, 0.98, 0.684], [0.26, 0.962, 0.69], [0.5, 0.915, 0.71], [0.7, 0.84, 0.735], [0.86, 0.74, 0.76]]
const HEIGHT = 0.24
/** off-white, with the small fixed lift the whites of the eyes have */
export const enamel = lift(new THREE.MeshStandardMaterial({color: '#e8ddcf', roughness: 0.42, side: THREE.DoubleSide}), TEETH_LIFT, '#fff2e6')
const bands = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>()

function bandOf(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const known = bands.get(src); if (known) return known
  const p = src.getAttribute('position'), si = src.getAttribute('skinIndex'), sw = src.getAttribute('skinWeight'), min = new THREE.Vector3(Infinity, Infinity, Infinity), max = min.clone().negate(), v = new THREE.Vector3()
  let top = 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); min.min(v); max.max(v); if (v.y > p.getY(top)) top = i }
  const n = ROW.length, pos: number[] = [], nor: number[] = [], bone: number[] = [], weight: number[] = [], index: number[] = []
  for (const up of [0, 1]) for (const [x, z, y] of ROW) {
    pos.push((min.x + max.x) / 2 + (x * (max.x - min.x)) / 2, min.y + (y + up * HEIGHT) * (max.y - min.y), min.z + z * (max.z - min.z)); v.set(x * 0.8, 0, 1).normalize(); nor.push(v.x, v.y, v.z)
    for (let k = 0; k < 4; k++) { bone.push(si.getComponent(top, k)); weight.push(sw.getComponent(top, k)) }
  }
  for (let i = 0; i < n - 1; i++) index.push(i, i + 1, n + i, i + 1, n + i + 1, n + i)
  const g = new THREE.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4))
  bands.set(src, g); return g
}

/** the band that is seen instead of `teeth`; `mat`: enamel, off-white, with the fixed lift the eyes have */
export function toothBand(teeth: THREE.SkinnedMesh, mat: THREE.Material): THREE.SkinnedMesh {
  const m = new THREE.SkinnedMesh(bandOf(teeth.geometry), mat)
  m.name = 'Teeth_band'; m.frustumCulled = false; m.castShadow = false; m.position.copy(teeth.position); m.quaternion.copy(teeth.quaternion); m.scale.copy(teeth.scale)
  m.bind(teeth.skeleton, teeth.bindMatrix.clone()); m.bindMode = teeth.bindMode
  return m
}
