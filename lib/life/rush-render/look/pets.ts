/**
 * LIFE · the family's animals, drawn (lib/life/hood/pets.ts): DUBEL, the pit bull and boxer mix, brown with a white chest,
 * blaze and socks, ears cropped upright; TUL, a grey tabby with white paws, curled on the sofa.
 * Soft rounded shapes in the flat's own light (no hard edges, no outline): the same quiet finish as the people.
 * DUBEL gets up when the hero comes in, trots to him, sits at his feet, wags; TUL breathes and flicks her tail.
 */
import * as THREE from 'three'
import type {HomePlan} from '@/lib/life/hood/places/home'
import {catSpot, DUBEL, TUL, dogStep, newDog, type DogState, type Pet} from '@/lib/life/hood/pets'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type PetsDress = {update(hero: {x: number; z: number; view?: number} | null, dt: number, t: number): void; dog(): DogState; group: THREE.Group}

const mat = (keep: Keep, hex: string, rough = 0.86) => keep(new THREE.MeshStandardMaterial({color: hex, roughness: rough, metalness: 0}))

function part(keep: Keep, parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number], scale: [number, number, number] = [1, 1, 1], rot: [number, number, number] = [0, 0, 0]): THREE.Mesh {
  const mesh = new THREE.Mesh(keep(geo), m); mesh.position.set(...at); mesh.scale.set(...scale); mesh.rotation.set(...rot); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh
}

/** a stocky short-coated dog, about 50 cm at the shoulder, facing +z */
export function buildDog(keep: Keep, pet: Pet) {
  const g = new THREE.Group(), coat = mat(keep, pet.coat.base), white = mat(keep, pet.coat.patch), nose = mat(keep, pet.coat.nose, 0.4), eye = mat(keep, pet.coat.eyes, 0.25)
  const body = new THREE.Group(); g.add(body)
  // the barrel: deep chest, tucked waist
  part(keep, body, new THREE.CapsuleGeometry(0.15, 0.34, 6, 14), coat, [0, 0.42, 0], [1.05, 1, 1.12], [Math.PI / 2, 0, 0])
  part(keep, body, new THREE.SphereGeometry(0.15, 16, 12), white, [0, 0.36, 0.2], [0.85, 1.05, 0.8])
  // the neck and the broad head: blocky skull, short muzzle, white blaze down the middle
  const head = new THREE.Group(); head.position.set(0, 0.58, 0.3); body.add(head)
  part(keep, head, new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), coat, [0, -0.06, -0.05], [1, 1, 1], [0.5, 0, 0])
  part(keep, head, new THREE.SphereGeometry(0.12, 18, 14), coat, [0, 0.04, 0.04], [1.1, 0.95, 1.05])
  part(keep, head, new THREE.BoxGeometry(0.12, 0.09, 0.11, 2, 2, 2), white, [0, -0.01, 0.15])
  part(keep, head, new THREE.CapsuleGeometry(0.018, 0.12, 4, 8), white, [0, 0.08, 0.1], [1, 1, 1], [1.2, 0, 0])
  part(keep, head, new THREE.SphereGeometry(0.028, 12, 10), nose, [0, 0.02, 0.215], [1.3, 0.9, 1])
  for (const s of [-1, 1]) {
    part(keep, head, new THREE.SphereGeometry(0.017, 10, 8), eye, [s * 0.055, 0.07, 0.12])
    // cropped ears: short, upright, pointed; natural ones fold over soft
    if (pet.ears === 'cropped') part(keep, head, new THREE.ConeGeometry(0.035, 0.11, 8), coat, [s * 0.07, 0.15, 0.0], [1, 1, 0.55], [-0.12, 0, s * -0.22])
    else part(keep, head, new THREE.SphereGeometry(0.045, 10, 8), coat, [s * 0.1, 0.09, 0.0], [0.5, 1.1, 0.9], [0, 0, s * 0.5])
  }
  // legs: brown above, white socks, the front pair under the chest
  const legs: THREE.Group[] = []
  for (const [x, z] of [[-0.085, 0.17], [0.085, 0.17], [-0.085, -0.19], [0.085, -0.19]] as const) {
    const leg = new THREE.Group(); leg.position.set(x, 0.36, z); body.add(leg)
    part(keep, leg, new THREE.CapsuleGeometry(0.038, 0.18, 4, 8), coat, [0, -0.11, 0])
    part(keep, leg, new THREE.CapsuleGeometry(0.036, 0.08, 4, 8), white, [0, -0.29, 0.005])
    legs.push(leg)
  }
  // the tail: short and thick at the root
  const tail = new THREE.Group(); tail.position.set(0, 0.5, -0.27); body.add(tail)
  part(keep, tail, new THREE.ConeGeometry(0.03, 0.22, 8), coat, [0, 0.08, -0.04], [1, 1, 1], [-0.7, 0, 0])
  g.scale.setScalar(pet.size)
  return {g, body, head, legs, tail}
}

/** a cat curled asleep: a round loaf, the head tucked on the forepaws, the tail round her */
function buildCat(keep: Keep, pet: Pet) {
  const g = new THREE.Group(), coat = mat(keep, pet.coat.base, 0.9), white = mat(keep, pet.coat.patch, 0.9), stripe = mat(keep, '#5f5c58', 0.9), nose = mat(keep, pet.coat.nose, 0.5)
  const body = part(keep, g, new THREE.SphereGeometry(0.16, 18, 14), coat, [0, 0.1, 0], [1.15, 0.62, 0.95])
  for (const k of [-1, 0, 1]) part(keep, g, new THREE.TorusGeometry(0.11, 0.012, 6, 16, Math.PI), stripe, [k * 0.07, 0.15, 0], [1, 1, 1], [0, Math.PI / 2, 0])
  const head = new THREE.Group(); head.position.set(0.13, 0.12, 0.1); g.add(head)
  part(keep, head, new THREE.SphereGeometry(0.075, 16, 12), coat, [0, 0, 0], [1, 0.9, 1])
  part(keep, head, new THREE.SphereGeometry(0.045, 12, 10), white, [0.02, -0.03, 0.05], [1, 0.8, 0.9])
  part(keep, head, new THREE.SphereGeometry(0.012, 8, 6), nose, [0.03, -0.005, 0.072])
  for (const s of [-1, 1]) part(keep, head, new THREE.ConeGeometry(0.028, 0.06, 6), coat, [s * 0.035 + 0.01, 0.065, -0.005], [1, 1, 0.6], [0, 0, s * -0.3])
  for (const s of [-1, 1]) part(keep, g, new THREE.SphereGeometry(0.03, 10, 8), white, [0.17, 0.03, 0.06 + s * 0.035], [1.4, 0.7, 1])
  const tail = new THREE.Group(); tail.position.set(-0.15, 0.05, 0); g.add(tail)
  part(keep, tail, new THREE.TorusGeometry(0.16, 0.025, 8, 20, Math.PI * 0.9), coat, [0.15, 0, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI * 0.55])
  g.scale.setScalar(pet.size)
  return {g, body, head, tail}
}

export function dressPets(c: {parent: THREE.Object3D; plan: HomePlan; keep: Keep}): PetsDress {
  const group = new THREE.Group(); group.name = 'home-pets'; c.parent.add(group)
  const d = buildDog(c.keep, DUBEL); d.g.name = 'pet-dubel'; group.add(d.g)
  const cat = buildCat(c.keep, TUL); cat.g.name = 'pet-tul'; group.add(cat.g)
  const cs = catSpot(c.plan); cat.g.position.set(cs.x, cs.y, cs.z); cat.g.rotation.y = 0.4
  let s = newDog(c.plan), lie = 1
  const y = c.plan.y
  return {
    group,
    dog: () => s,
    update(hero, dt, t) {
      s = dogStep(s, c.plan, hero, Math.min(dt, 0.1))
      d.g.position.set(s.x, y, s.z); d.g.rotation.y = s.face
      // lying folds the legs and lowers the barrel; sitting drops the hind end; trotting swings the legs in pairs
      lie += ((s.mode === 'lie' ? 1 : 0) - lie) * Math.min(1, dt * 3)
      const sit = s.mode === 'sit' ? 1 : 0, trot = s.mode === 'trot' ? 1 : 0, sw = Math.sin(s.ph * Math.PI * 2) * 0.55 * trot
      d.body.position.y = -0.26 * lie
      d.body.rotation.x = -0.32 * sit * (1 - lie)
      d.legs.forEach((leg, i) => { const front = i < 2; leg.rotation.x = (i === 0 || i === 3 ? sw : -sw) - (front ? 0 : 0.9 * sit) - 1.2 * lie * (front ? 1 : -1); leg.scale.y = 1 - 0.35 * lie })
      d.tail.rotation.y = Math.sin(t * (sit || trot ? 11 : 2)) * (sit || trot ? 0.6 : 0.15)
      d.head.rotation.x = lie * 0.35 + Math.sin(t * 1.3) * 0.03; d.head.rotation.y = s.mode === 'sit' ? Math.sin(t * 0.6) * 0.18 : 0
      // TUL: slow breath, a flick of the tail now and then
      cat.body.scale.y = 0.62 + Math.sin(t * 1.7) * 0.018
      cat.tail.rotation.y = Math.max(0, Math.sin(t * 0.37)) ** 8 * 0.25
    },
  }
}
