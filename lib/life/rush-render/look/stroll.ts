/**
 * LIFE · the look — Yosef and Shahor on their round (hood/quarter/stroll.ts says where they are and what they do). He is the
 * cast book's own Yosef; the dog is a body of his own (public/life/pets/shahor), the light one from afar and the full one beside
 * the hero. Neither is asked for before somebody is near enough to see them, and the full one a while after the light one.
 */
import * as THREE from 'three'
import {STROLL, type Stroll} from '@/lib/life/hood/quarter/stroll'
import {humanGrip} from '../human/human'
import type {Pose} from '../figure'
import {furLayers} from './petFur'
import {loadPet, newPlay, playPet, standPet, type PetBody} from './petBody'

type Keep = <T extends {dispose(): void}>(x: T) => T
/** metres: `hair` from the lens, the others from the hero */
export const STROLL_FAR = {man: 78, dog: 60, full: 10, hair: 4.5} as const
/** his height at rest, paws to crown, in metres (scripts/life/pets/labrador.py) */
const TALL = 0.775
const RINGS = 9, SIDES = 4
export type StrollDress = {update(o: Stroll, hero: {x: number; z: number}, t: number, dt: number): void; /** where a hand is laid on him */ hand(out: THREE.Vector3): THREE.Vector3}
export function dressStroll(c: {scene: THREE.Scene; keep: Keep; lite: boolean; man: () => THREE.Object3D; pose: (f: THREE.Object3D, p: Pose, t: number, dt: number) => void; groundAt: (x: number, z: number) => number; eye: THREE.Object3D}): StrollDress {
  const lens = (q: {x: number; z: number}) => Math.hypot(c.eye.position.x - q.x, c.eye.position.z - q.z)
  const at = new THREE.Group(); at.name = 'stroll-dog'; at.visible = false; c.scene.add(at)
  const geo = c.keep(new THREE.BufferGeometry()), pos = new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3), idx: number[] = []
  for (let i = 0; i + 1 < RINGS; i++) for (let k = 0; k < SIDES; k++) { const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES; idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES) }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx)
  // an orange rope, and the red sleeve its end is sewn in
  { const rope = new THREE.Color('#d8682a'), sleeve = new THREE.Color('#a5231d'), col = new Float32Array(RINGS * SIDES * 3); for (let n = 0; n < RINGS * SIDES; n++) (n >= (RINGS - 2) * SIDES ? sleeve : rope).toArray(col, n * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  const lead = new THREE.Mesh(geo, c.keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8}))); lead.name = 'stroll-lead'; lead.frustumCulled = false; lead.visible = false; c.scene.add(lead)
  let man: THREE.Object3D | null = null, light: PetBody | null = null, full: PetBody | null = null, asked = 0, fur: THREE.Object3D | null = null
  const play = newPlay('walk'), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), sx = new THREE.Vector3(), sy = new THREE.Vector3()
  const ask = (id: 'shahor' | 'shahor-lod1', on: (x: PetBody) => void) => { void loadPet(id).then(src => { const x = src && standPet(src, c.keep, undefined, !c.lite); if (!x) return; x.group.visible = false; at.add(x.group); on(x) }) }
  const bone = (n: string) => (full?.group.visible ? full : light)?.group.getObjectByName(n)
  return {
    hand(out) { const h = bone('head'); return h ? h.getWorldPosition(out).add(p.set(0, 0.07, 0)) : out.set(at.position.x, at.position.y + 0.62, at.position.z) },
    update(o, hero, t, dt) {
      const d = Math.hypot(hero.x - o.dog.x, hero.z - o.dog.z)
      if (!man && d < STROLL_FAR.man) man = c.man()
      if (man) { man.visible = d < STROLL_FAR.man + 6
        if (man.visible) { man.position.set(o.man.x, c.groundAt(o.man.x, o.man.z), o.man.z); man.rotation.y = o.man.face
          c.pose(man, {speed: o.man.v, mood: o.mode === 'wait' ? 'smile' : 'warm', gaze: o.mode === 'wait', speak: o.pet > 0.5 && o.pet < 1.9 ? 1 : 0, lookDown: o.mode === 'sniff' ? 0.25 : 0}, t, dt) } }
      if (!asked && d < STROLL_FAR.dog) { asked = 1; ask('shahor-lod1', x => { light = x }) }
      if (asked === 1 && light && d < STROLL_FAR.full + 4) { asked = 2; ask('shahor', x => { full = x; fur = furLayers(x.mesh, c.keep, TALL) }) }
      const best = full && d < STROLL_FAR.full ? full : light
      at.visible = !!best && d < STROLL_FAR.dog + 6; lead.visible = at.visible && !!man?.visible; if (!best || !at.visible) return
      for (const x of [light, full]) if (x) x.group.visible = x === best
      at.position.set(o.dog.x, c.groundAt(o.dog.x, o.dog.z), o.dog.z); at.rotation.y = o.dog.face
      if (fur) fur.visible = best === full && lens(o.dog) < STROLL_FAR.hair
      const met = o.mode === 'wait', want = met ? (o.t > 0.7 || o.pet >= 0 ? 'sit' : 'idle') : o.mode === 'sniff' ? 'look' : o.dog.v > 0.12 ? 'walk' : 'idle'
      playPet(best, play, 'dog', want, Math.min(2, o.dog.v) * dt, dt, o.pet >= 0 ? 1 : met ? 0.8 : 0.25)
      if (!lead.visible) return
      // the lead: from his left hand to the ring of the collar, slack between them by what is left of its length
      a.set(o.man.x + Math.cos(o.man.face) * 0.26, at.position.y + 0.86, o.man.z - Math.sin(o.man.face) * 0.26); humanGrip(man, 'l', a, way)
      const nk = bone('neck1'); if (nk) nk.getWorldPosition(b).add(p.set(0, -0.03, 0)); else b.set(at.position.x, at.position.y + 0.5, at.position.z)
      const span = a.distanceTo(b), sag = Math.min(0.5, Math.sqrt(Math.max(0, (STROLL.ahead + 0.45) ** 2 - span * span)) * 0.36)
      way.subVectors(b, a).normalize(); sx.crossVectors(way, up).normalize(); sy.crossVectors(sx, way)
      for (let i = 0; i < RINGS; i++) { const k = i / (RINGS - 1); p.lerpVectors(a, b, k); p.y = Math.max(at.position.y + 0.02, p.y - sag * 4 * k * (1 - k))
        for (let q = 0; q < SIDES; q++) { const w = q * Math.PI / 2, u = Math.cos(w), v = Math.sin(w), n = i * SIDES + q; nor.setXYZ(n, sx.x * u + sy.x * v, sx.y * u + sy.y * v, sx.z * u + sy.z * v); pos.setXYZ(n, p.x + nor.getX(n) * 0.008, p.y + nor.getY(n) * 0.008, p.z + nor.getZ(n) * 0.008) } }
      pos.needsUpdate = true; nor.needsUpdate = true
    },
  }
}
