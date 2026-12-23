import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {fastRays} from '@/lib/life/rush-render/look/fastRay'

/** a bumpy sheet of `n` x `n` squares */
const sheet = (n: number, seed: number) => {
  const g = new THREE.PlaneGeometry(40, 40, n, n).rotateX(-Math.PI / 2), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(i * 12.9898 + seed) * 0.4)
  return g
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
const rays = Array.from({length: 60}, () => { const from = new THREE.Vector3(rnd() * 50 - 25, 6, rnd() * 50 - 25); return {from, dir: new THREE.Vector3(rnd() * 30 - 15, -2, rnd() * 30 - 15).sub(from).normalize()} })
const ask = (list: THREE.Object3D[]) => rays.map(r => new THREE.Raycaster(r.from, r.dir, 0.2, 60).intersectObjects(list, false).map(h => [list.indexOf(h.object), h.instanceId ?? -1, h.faceIndex, +h.distance.toFixed(4)]))
const scene = () => {
  const mat = new THREE.MeshBasicMaterial(), wall = new THREE.Mesh(sheet(40, 1), mat); wall.position.set(3, 1, -2); wall.rotation.set(0.3, 1, 0.1)
  const many = new THREE.InstancedMesh(sheet(24, 2), mat, 3); for (let i = 0; i < 3; i++) many.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i).setPosition(i * 5, -i, 0))
  const list = [wall, many, new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), mat)]; list.forEach(o => o.updateMatrixWorld()); return list
}

describe('LIFE · a ray does not read the whole street', () => {
  it('gives three\'s own answers, for one shape and for many of it', () => {
    const list = scene(), slow = ask(list); expect(slow.flat().length).toBeGreaterThan(20)
    const index = Array.from((list[0]!.geometry.index!.array as Uint16Array).slice(0, 300))
    expect(ask(fastRays(list))).toEqual(slow)
    expect(Array.from((list[0]!.geometry.index!.array as Uint16Array).slice(0, 300))).toEqual(index) // nothing goes to the card again
  })
  it('sees a shape that was changed', () => {
    const list = fastRays(scene()); ask(list)
    const p = list[0]!.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 2)
    p.needsUpdate = true; list[0]!.geometry.computeBoundingSphere()
    const plain = scene(); (plain[0] as THREE.Mesh).geometry = list[0]!.geometry.clone()
    expect(ask(list)).toEqual(ask(plain))
  })
  it('reads far fewer triangles', () => {
    const g = sheet(220, 3), a = [new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial())], b = fastRays([new THREE.Mesh(g, new THREE.MeshBasicMaterial())]); ask(b)
    const time = (l: THREE.Object3D[]) => { const t = performance.now(); ask(l); return performance.now() - t }
    expect(time(b)).toBeLessThan(time(a) / 5)
  })
})
