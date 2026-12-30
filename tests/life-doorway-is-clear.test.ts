import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {dressHome} from '@/lib/life/rush-render/look/home'
import {dressShop} from '@/lib/life/rush-render/look/shop'
import {dressVenue} from '@/lib/life/rush-render/look/venue'
import {placesLook} from '@/lib/life/hood/places/worker'
import {hoodLevel} from '@/lib/life/hood/level'
import {LIFE_PILOTS} from '@/lib/life/hood/pilots'

/** A frame of ticket stubs hung in the open front door, a brown block in the air (owner, 30.12.2026). Nothing a room draws
 *  stands in the opening he walks through (docs/rules/life-what-is-seen-is-fixed.md). */
type Door = {x: number; z: number}
const inTheOpening = (sc: THREE.Scene, d: Door, across: 'x' | 'z', y: number): string[] => {
  sc.updateMatrixWorld(true)
  const w = {x: across === 'x' ? 0.42 : 0.3, z: across === 'z' ? 0.42 : 0.3}, out: string[] = []
  const hole = new THREE.Box3(new THREE.Vector3(d.x - w.x, y + 0.3, d.z - w.z), new THREE.Vector3(d.x + w.x, y + 1.95, d.z + w.z)), t = new THREE.Triangle(), q = [t.a, t.b, t.c]
  sc.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || m.name.startsWith('front:') /* the facade's own sheet: its door is cut in the picture */) return
    let v: THREE.Object3D | null = o; while (v) { if (!v.visible) return; v = v.parent }
    if (!new THREE.Box3().setFromObject(m).intersectsBox(hole)) return
    const P = m.geometry.getAttribute('position') as THREE.BufferAttribute, I = m.geometry.index
    for (let i = 0; i < (I ? I.count : P.count); i += 3) { q.forEach((c, k) => c.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); if (hole.intersectsTriangle(t)) { out.push(`${m.name || m.geometry.type} ${t.a.toArray().map(n => n.toFixed(2)).join()}`); return } } })
  return out
}

describe('a doorway is empty', () => {
  it.each([...LIFE_PILOTS])('nothing hangs in the way of the flat, the shops and the places: %s', town => {
    const noop = () => undefined, stub: object = new Proxy({}, {get: (_t, k) => k === 'measureText' ? () => ({width: 1}) : /Gradient|Pattern/.test(String(k)) ? () => ({addColorStop: noop}) : k === 'getImageData' ? (_a: number, _b: number, w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h}) : noop, set: () => true})
    const g = globalThis as {document?: unknown}, doc = g.document; g.document = {createElement: () => ({width: 1, height: 1, getContext: () => stub})}
    try {
      const h = hoodLevel({id: town, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 7).hood!
      const base = {skin: {p: '#c8102e', s: '#ffffff', name: 'x'}, lite: true, night: false, keep: <T,>(x: T) => x, std: (c: THREE.ColorRepresentation, o?: object) => new THREE.MeshStandardMaterial({color: c, ...o}), floor: (_k: unknown, m: unknown) => m, banned: () => false, sign: 'x', rnd: () => 0.5}
      const see = (name: string, fn: (scene: THREE.Scene) => unknown, d: Door, across: 'x' | 'z') => { const sc = new THREE.Scene(); fn(sc); expect(inTheOpening(sc, d, across, 0.16), name).toEqual([]) }
      for (const year of [1984, 1998, 2012]) see(`home ${year}`, scene => dressHome({...base, scene, plan: h.home!, year, age: 9, look: placesLook(town as never, year)} as never), {x: h.home!.wallX, z: h.home!.door.z}, 'z')
      for (const id of ['club', 'fanlife'] as const) see(id, scene => dressShop({...base, scene, plan: h.shops![id]} as never), h.shops![id].door, 'x')
      for (const [id, plan] of Object.entries(h.venues ?? {})) see(id, scene => dressVenue({...base, scene, plan} as never), plan!.door, 'x')
    } finally { g.document = doc }
  }, 60_000)
})
