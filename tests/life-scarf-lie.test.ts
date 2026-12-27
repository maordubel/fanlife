import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {drape, frontOf, lieOn} from '../lib/life/rush-render/human/scarfLie'

/** a chest on one bone: a sheet of cloth standing `z(y)` before it, and a jacket that can be taken off */
function chest(z: (y: number) => number, jacket = 0) {
  const g = new THREE.PlaneGeometry(0.4, 0.6, 20, 40), P = g.getAttribute('position'), n = P.count
  for (let i = 0; i < n; i++) P.setZ(i, z(P.getY(i)))
  const skin = (q: THREE.BufferGeometry) => { const c = q.getAttribute('position').count, w = new Float32Array(c * 4); for (let i = 0; i < c; i++) w[i * 4] = 1
    q.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(c * 4), 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return q }
  const root = new THREE.Group(), bone = new THREE.Bone(); bone.name = 'spine_03'; root.add(bone); root.updateMatrixWorld(true)
  const skel = new THREE.Skeleton([bone]), put = (q: THREE.BufferGeometry, name: string) => { const m = new THREE.SkinnedMesh(skin(q)); m.name = name; m.bind(skel, new THREE.Matrix4()); root.add(m); return m }
  put(g, 'kit_shirt'); const coat = put(g.clone().translate(0, 0, jacket), 'coat')
  return {root, coat}
}
const Q = new THREE.Quaternion(), LEN = 0.3, THICK = 0.012, LOOP = 0.1
const read = (root: THREE.Object3D) => frontOf(root, 'spine_03', Q, 0.03, 0.04, 0, LEN)

describe('the end of a scarf lies on what he wears', () => {
  for (const [name, z] of [['a flat chest', () => 0.1], ['a chest that comes out', (y: number) => 0.1 - y * 0.35], ['a hollow throat', (y: number) => 0.07 + 0.05 * Math.sin(Math.min(1, -y / 0.15) * Math.PI / 2)]] as const) it(name, () => {
    const {root, coat} = chest(z); coat.visible = false
    const line = lieOn(read(root), THICK, LOOP)!
    line.forEach((at, i) => { const gap = at - z(-LEN * i / 8); expect(gap, 'it goes into him').toBeGreaterThan(0); if (i > 2) expect(gap, 'it hangs in the air').toBeLessThan(0.025) })
  })
  it('his jacket comes off and the scarf comes back to his shirt', () => {
    const {root, coat} = chest(() => 0.12, 0.06), end = () => lieOn(read(root), THICK, LOOP)![8]!
    const over = end(); coat.visible = false
    expect(over - end()).toBeCloseTo(0.06, 3)
  })
  it('it comes out of its loop, and with nothing under it nothing is claimed', () => {
    expect(lieOn(new Array(9).fill(0.05), THICK, LOOP)![0]).toBeCloseTo(LOOP, 5)
    expect(lieOn(new Float32Array(9).fill(-Infinity), THICK, LOOP)).toBeNull()
  })
  it('the strip and the bars on it are bent along the same line', () => {
    const line = [0.1, 0.105, 0.11, 0.115, 0.12, 0.12, 0.12, 0.12, 0.12], box = new THREE.BoxGeometry(1, 1, 0.2, 1, 8, 1).translate(0, -0.5, 0)
    const far = (g: THREE.BufferGeometry, k: number) => { g.computeBoundingBox(); return g.boundingBox!.max.z * k }
    const strip = drape(box, line, LEN, new THREE.Vector3(0.05, LEN, 0.06), 0), bar = drape(box, line, LEN, new THREE.Vector3(0.05, 0.03, 0.06), -0.26)
    expect(far(strip, 0.06)).toBeCloseTo(0.02 + 0.006, 5); expect(far(bar, 0.06)).toBeCloseTo(0.02 + 0.006, 5); expect(far(box, 0.06)).toBeCloseTo(0.006, 5)
  })
})
