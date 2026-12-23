import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {fastRays, plantAll, planted} from '@/lib/life/rush-render/look/fastRay'

/** a bumpy sheet of `n` x `n` squares */
const sheet = (n: number, seed: number) => {
  const g = new THREE.PlaneGeometry(40, 40, n, n).rotateX(-Math.PI / 2), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(i * 12.9898 + seed) * 0.4)
  return g
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
const rays = Array.from({length: 60}, () => { const from = new THREE.Vector3(rnd() * 50 - 25, 6, rnd() * 50 - 25); return {from, dir: new THREE.Vector3(rnd() * 30 - 15, -2, rnd() * 30 - 15).sub(from).normalize()} })
const ask = (list: THREE.Object3D[]) => rays.map(r => new THREE.Raycaster(r.from, r.dir, 0.2, 60).intersectObjects(list, false).map(h => [list.indexOf(h.object), h.instanceId ?? -1, h.faceIndex, +h.distance.toFixed(4)]))
/** the list, with every tree standing */
const quick = <T extends THREE.Object3D>(l: T[]) => { fastRays(l); plantAll(); return l }
const scene = (side: THREE.Side = THREE.FrontSide) => {
  const mat = new THREE.MeshBasicMaterial({side}), wall = new THREE.Mesh(sheet(40, 1), mat); wall.position.set(3, 1, -2); wall.rotation.set(0.3, 1, 0.1)
  const many = new THREE.InstancedMesh(sheet(24, 2), mat, 3); for (let i = 0; i < 3; i++) many.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i).setPosition(i * 5, -i, 0))
  const list = [wall, many, new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), mat)]; list.forEach(o => o.updateMatrixWorld()); return list
}

describe('LIFE · a ray does not read the whole street', () => {
  it('gives three\'s own answers, for one shape and for many of it', () => {
    for (const side of [THREE.BackSide, THREE.DoubleSide]) { const l = scene(side), was = ask(l); expect(ask(quick(l))).toEqual(was) }
    const list = scene(), slow = ask(list); expect(slow.flat().length).toBeGreaterThan(20)
    const index = Array.from((list[0]!.geometry.index!.array as Uint16Array).slice(0, 300))
    expect(ask(quick(list))).toEqual(slow)
    expect(Array.from((list[0]!.geometry.index!.array as Uint16Array).slice(0, 300))).toEqual(index) // nothing goes to the card again
  })
  it('sees a shape that was changed', () => {
    const list = quick(scene()); ask(list)
    const p = list[0]!.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 2)
    p.needsUpdate = true; list[0]!.geometry.computeBoundingSphere()
    const plain = scene(); (plain[0] as THREE.Mesh).geometry = list[0]!.geometry.clone()
    expect(ask(list)).toEqual(ask(plain))
  })
  it('reads far fewer triangles', () => {
    const g = sheet(220, 3), a = [new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial())], b = quick([new THREE.Mesh(g, new THREE.MeshBasicMaterial())])
    const time = (l: THREE.Object3D[]) => { const t = performance.now(); ask(l); return performance.now() - t }
    expect(time(b)).toBeLessThan(time(a) / 5)
  })
  it('asks the ground straight down, and stops where the ray stops', () => {
    const down = (y: number, far: number, m: THREE.Mesh) => { const h = new THREE.Raycaster(new THREE.Vector3(1.03, y, 2.07), new THREE.Vector3(0, -1, 0), 0, far).intersectObject(m, false); return h.map(x => +x.point.y.toFixed(5)) }
    const a = new THREE.Mesh(sheet(40, 5), new THREE.MeshBasicMaterial()), b = quick([new THREE.Mesh(sheet(40, 5), new THREE.MeshBasicMaterial())])[0]!
    expect(down(0.9, 1.4, a).length).toBeGreaterThan(0); expect(down(0.9, 1.4, b)).toEqual(down(0.9, 1.4, a)); expect(down(200, 4, b)).toEqual([])
  })
  it('never builds inside a question, and reads the old way until the tree stands', async () => {
    const m = new THREE.Mesh(sheet(40, 6), new THREE.MeshBasicMaterial()), was = ask([m]); fastRays([m])
    expect(ask([m])).toEqual(was); expect(planted(m.geometry)).toBe(false)
    await new Promise(r => setTimeout(r, 200)); expect(planted(m.geometry)).toBe(true); expect(ask([m])).toEqual(was)
  })
  it('a shape cut or edited afterwards goes back to the old way', () => {
    const m = quick([new THREE.Mesh(sheet(40, 7), new THREE.MeshBasicMaterial())])[0]!, all = ask([m]).flat().length
    m.geometry.setDrawRange(0, 600); const cut = ask([m]); expect(cut.flat().length).toBeLessThan(all); expect(planted(m.geometry)).toBe(false)
    const g = m.geometry.clone(); g.setDrawRange(0, 600); expect(cut).toEqual(ask([new THREE.Mesh(g, m.material)]))
  })
})
