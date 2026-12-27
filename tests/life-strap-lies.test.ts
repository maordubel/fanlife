/** What is slung over a shirt lies on that shirt (owner, 27.12.2026: nothing he wears stands in the air). */
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {Hull, inShirt, type Body} from '@/lib/life/rush-render/human/outfit'

const tube = (r: number, y0: number, y1: number) => { const out: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) for (let j = 0; j < 64; j++) { const a = j / 64 * Math.PI * 2; out.push(new THREE.Vector3(Math.sin(a) * r, y0 + (y1 - y0) * i / 60, Math.cos(a) * r)) } return out }
const cloth = (pts: THREE.Vector3[], bone: number) => { const g = new THREE.BufferGeometry().setFromPoints(pts); const n = pts.length; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Array.from({length: n * 4}, (_, i) => i % 4 ? 0 : bone), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({length: n * 4}, (_, i) => i % 4 ? 0 : 1), 4)); return g }
const bones = ['spine_03', 'upperarm_l'], man = {k: 1, trunk: new Hull(tube(0.2, 0, 1.4), 0, () => 0, 0, 1.4, 64)} as unknown as Body

describe('LIFE · what is worn over a shirt lies on the shirt he has on', () => {
  it('his chest is measured in the shirt, not in the coat he was built in; below its hem he is himself', () => {
    const B = inShirt(man, cloth(tube(0.14, 0.8, 1.3), 0), bones)
    expect(B.trunk.r(1.1, 0)).toBeCloseTo(0.14, 2); expect(B.trunk.r(0.4, 0)).toBeCloseTo(0.2, 2); expect(man.trunk.r(1.1, 0)).toBeCloseTo(0.2, 2)
  })
  it('a sleeve is not his chest, and with nothing to measure he stays as he was', () => { expect(inShirt(man, cloth(tube(0.5, 0.8, 1.3), 1), bones)).toBe(man) })
})
