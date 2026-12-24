import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {cutWay} from '@/lib/life/rush-render/look/cutWay'

const area = (g: THREE.BufferGeometry, inside?: THREE.Box3) => { const p = g.getAttribute('position'), i = g.index!, t = new THREE.Triangle(), m = new THREE.Vector3(); let s = 0
  for (let k = 0; k < i.count; k += 3) { t.setFromAttributeAndIndices(p as THREE.BufferAttribute, i.getX(k), i.getX(k + 1), i.getX(k + 2)); if (!inside || inside.containsPoint(t.getMidpoint(m))) s += t.getArea() } return s }
describe('LIFE · a way cut through a model', () => {
  const wall = new THREE.PlaneGeometry(10, 5), way = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1))
  it('takes out the opening and nothing beside it', () => {
    const g = cutWay(wall, new THREE.Matrix4(), way)!
    expect(area(g)).toBeCloseTo(50 - 4, 4); expect(area(g, way)).toBeCloseTo(0, 6)
    // the wall still faces the same way, and its picture still runs straight across it
    const p = g.getAttribute('position'), uv = g.getAttribute('uv'), i = g.index!, t = new THREE.Triangle(), n = new THREE.Vector3()
    for (let k = 0; k < p.count; k++) expect(uv.getX(k)).toBeCloseTo((p.getX(k) + 5) / 10, 5)
    for (let k = 0; k < i.count; k += 3) { t.setFromAttributeAndIndices(p as THREE.BufferAttribute, i.getX(k), i.getX(k + 1), i.getX(k + 2)); if (t.getArea() > 1e-6) expect(t.getNormal(n).z).toBeCloseTo(1, 4) }
  })
  it('leaves a model it does not touch alone', () => { expect(cutWay(wall, new THREE.Matrix4().makeTranslation(0, 40, 0), way)).toBeNull() })
  it('cuts packed corners as well, through the mesh\'s own scale', () => {
    const p = new THREE.Int16BufferAttribute([-32767, -32767, 0, 32767, -32767, 0, 32767, 32767, 0, -32767, 32767, 0], 3, true), g = new THREE.BufferGeometry(); g.setAttribute('position', p); g.setIndex([0, 1, 2, 0, 2, 3])
    const out = cutWay(g, new THREE.Matrix4().makeScale(5, 5, 5), way)!
    expect(out.getAttribute('position').array).toBeInstanceOf(Int16Array); expect(area(out) * 25).toBeCloseTo(100 - 4, 1)
  })
})
