import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {filmFrame, filmLength, type FilmId, type FilmWorld} from '@/lib/life/hood/film'

const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 4, z: -10}, toward: {x: 0, z: -60}, scarf: true}
/** the crown of a grown man and the chin of a boy: both heads must stand inside the frame */
const TOP = 1.92, CHIN = 1.2

function inFrame(id: FilmId, w: FilmWorld, aspect: number) {
  let shot = -1
  for (let t = 0; t <= filmLength(id); t += 1 / 15) {
    const f = filmFrame(id, t, w, shot); shot = f.shot
    if (f.lens !== 'close') continue
    const c = new THREE.PerspectiveCamera(f.cam.fov, aspect, 0.1, 500); c.position.set(f.cam.x, f.cam.y, f.cam.z); c.lookAt(f.cam.lx, f.cam.ly, f.cam.lz); c.updateMatrixWorld(); c.updateProjectionMatrix()
    for (const p of [f.hero, ...f.cast]) for (const y of [TOP, CHIN]) {
      const v = new THREE.Vector3(p.x, y, p.z).project(c)
      expect(Math.abs(v.y), `${id} t=${t.toFixed(2)} y=${y} aspect=${aspect.toFixed(2)}`).toBeLessThan(0.97)
      expect(Math.abs(v.x), `${id} t=${t.toFixed(2)} x aspect=${aspect.toFixed(2)}`).toBeLessThan(0.97)
    }
  }
}

describe('LIFE · the walk home close shot holds both heads (owner QA 01.12.2026: Dad\'s head cropped on a desk)', () => {
  for (const id of ['walk-home-won', 'walk-home-drew'] as FilmId[]) {
    it(`${id}: 16:9 desk`, () => inFrame(id, W, 16 / 9))
    it(`${id}: a phone upright, 390×844`, () => inFrame(id, {...W, tall: true}, 390 / 844))
  }
})
