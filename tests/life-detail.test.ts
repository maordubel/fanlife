import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {readFileSync} from 'node:fs'
import {createDetail} from '@/lib/life/rush-render/look/detail'

const town = (n: number, x: number) => { const s = new THREE.Scene(), things = Array.from({length: n}, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial()); m.position.set(x + (i % 20), 0, 0); s.add(m); return m }); s.updateMatrixWorld(true); return {s, things} }
const drawn = (list: THREE.Object3D[]) => list.filter(o => o.layers.isEnabled(0)).length

describe('LIFE · what is far and small is not drawn (rule life-card-in-portions)', () => {
  it('a thing that was held back to be made ready, and given back while far, goes out of the picture again', () => {
    const {s, things} = town(500, 300), d = createDetail(s, true), eye = new THREE.Vector3(0, 1.7, 0)
    d.update(eye); expect(drawn(things)).toBe(0)
    things.forEach(o => o.layers.enable(0)); expect(drawn(things)).toBe(500)
    d.again(); d.update(eye); expect(drawn(things)).toBe(0)
  })
  it('what comes to the street is judged where it stands, before its first picture', () => {
    const {s} = town(1, 300), d = createDetail(s, true); d.update(new THREE.Vector3(0, 1.7, 0))
    const place = new THREE.Group(); place.position.set(300, 0, 0); const late = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial()); place.add(late); s.add(place)
    d.scan(); expect(drawn([late])).toBe(0)
  })
  it('a near thing somebody holds back is left to them', () => {
    const {s, things} = town(3, 2), d = createDetail(s, true), eye = new THREE.Vector3(0, 1.7, 0); d.update(eye); expect(drawn(things)).toBe(3)
    things[0]!.layers.disable(0); d.again(); d.update(eye); expect(drawn(things)).toBe(2)
  })
  it('the stage asks for all of them before the first whole picture, and whenever it gives things back', () => {
    const src = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(src).toMatch(/warmBusy = false; detail\?\.again\(\)/); expect(src).toMatch(/detail\?\.again\(\); try \{ render\(first\.sim, first\.view/)
  })
  it('the loading draws the street he will stand in: a new life in the open, with nothing to pick up that the story keeps back', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), first = host.slice(host.indexOf('const firstStand ='), host.indexOf('const firstStand =') + 1200)
    expect(first).toContain('openSpot(club.id'); expect(first).toContain('bare: true')
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toContain('!view.bare')
  })
})
