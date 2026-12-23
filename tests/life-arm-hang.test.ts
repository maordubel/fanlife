import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {reachTwoBone} from '@/lib/life/rush-render/human/ik'

/** a raised hand with the elbow out to the side: `hang` drops the elbow under the arm's line and leaves the hand where it is */
const arm = () => {
  const root = new THREE.Group(), u = new THREE.Object3D(), l = new THREE.Object3D(), e = new THREE.Object3D()
  root.add(u); u.add(l); l.add(e); u.position.set(0, 1.4, 0); l.position.set(0.3, 0.05, 0); e.position.set(0.2, -0.05, 0.2); root.updateMatrixWorld(true)
  return {root, u, l, e}
}
const world = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
describe('an elbow that hangs under a raised hand', () => {
  it('drops the elbow and keeps the hand on its point', () => {
    const at = new THREE.Vector3(0.1, 1.62, 0.18), a = arm(), b = arm()
    reachTwoBone(a.u, a.l, a.e, at, 1); a.root.updateMatrixWorld(true)
    reachTwoBone(b.u, b.l, b.e, at, 1, 0.985, 1); b.root.updateMatrixWorld(true)
    expect(world(a.e).distanceTo(at)).toBeLessThan(0.005)
    expect(world(b.e).distanceTo(at)).toBeLessThan(0.005)
    expect(world(b.l).y).toBeLessThan(world(a.l).y)
    // as low as that arm can hold it: any turn round the arm's line lifts it
    const line = at.clone().sub(world(b.u)).normalize(), rel = world(b.l).sub(world(b.u))
    for (const d of [-0.3, 0.3]) expect(rel.clone().applyAxisAngle(line, d).y).toBeGreaterThan(rel.y)
  })
})
