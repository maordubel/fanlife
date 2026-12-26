/** With both arms up, what his head's skin has over his shoulders came out beside the collar of the season's shirt (26.12.2026). */
import * as THREE from 'three'
import {describe, expect, it, vi} from 'vitest'
import {diskLoader} from './helpers/life-bodies'

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {underCollar} from '@/lib/life/rush-render/human/jersey'

describe('nothing of his skin is drawn under the yoke of a shirt', () => {
  for (const who of ['look-hta-pogi-6', 'look-hta-pogi-15', 'look-hta-pogi-adult']) it(who, async () => {
    const {scene} = await new GLTFLoader().loadAsync(`/life/assets/cast/${who}.glb`); scene.updateMatrixWorld(true)
    let head: THREE.SkinnedMesh | null = null; scene.traverse(n => { if (n.name === 'Head') head = n as THREE.SkinnedMesh })
    const m = head!, at = (b: string) => scene.getObjectByName(b)!.getWorldPosition(new THREE.Vector3()), neck = at('neck_01'), k = at('head').y / 1.63, i = m.skeleton.bones.findIndex(b => b.name === 'neck_01')
    const space = m.skeleton.bones[i]!.matrixWorld.clone().multiply(m.skeleton.boneInverses[i]!).multiply(m.bindMatrix)
    const wide = (g: THREE.BufferGeometry) => { const P = g.getAttribute('position'), I = g.index!, v = new THREE.Vector3(); let far = 0, top = 0; for (let q = 0; q < I.count; q++) { v.fromBufferAttribute(P, I.getX(q)).applyMatrix4(space).sub(neck); top = Math.max(top, v.y); if (v.y < 0) far = Math.max(far, Math.abs(v.x)) } return {far: far / k, top, n: I.count} }
    const was = wide(m.geometry), now = wide(underCollar(m.geometry, neck, k, space))
    expect(was.far, 'his skin runs over his shoulders').toBeGreaterThan(0.1); expect(now.far, 'it is still there').toBeLessThan(0.1)
    expect(now.top).toBe(was.top); expect(now.n, 'his face is whole').toBeGreaterThan(was.n * 0.9)
  })
})
