/**
 * LIFE · the family's animals in their flat (rules: lib/life/hood/pets.ts): DUBEL, the pit bull and boxer mix, and TUL, the
 * grey tabby. Their real bodies come from public/life/pets (look/petBody.ts) when the hero is near; the shapes drawn here
 * in code stand in until a body is on the screen, and stay when no file comes.
 * What the two of them do is hood/petMind.ts: he meets him at the door, has errands of his own and a ball he brings; she
 * sleeps, stretches, takes the warm place on the floor. Here it is only drawn.
 */
import * as THREE from 'three'
import type {HomePlan} from '@/lib/life/hood/places/home'
import {onceDrawn} from './props'
import {loadPet, newPlay, playPet, standPet, type PetBody, type PetFile, type PetPlay} from './petBody'
import {DUBEL, TUL, type Pet} from '@/lib/life/hood/pets'
import {catSpot, kickBall, newPets, petsStep, strokeCat, strokeDog, type HeroAt, type Pets} from '@/lib/life/hood/petMind'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type PetsDress = {update(hero: HeroAt | null, dt: number, t: number, /** a film is on: where its lens is, and how near it a thing is cut */ lens?: {x: number; z: number; near: number} | null): void; dog(): Pets['dog']; now(): Pets; /** he does something with them (hood/petMind.ts) */ play(what: 'stroke-dog' | 'stroke-cat' | 'kick', hero: {x: number; z: number; face: number}): void; group: THREE.Group}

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

const inHome = (p: HomePlan, x: number, z: number, m: number) => Object.values(p.rooms).some(r => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m)

/** the height of what really lies under a spot (a rug, a bed, the sofa's own cushion): the animals rest on what is seen */
function restOn(root: THREE.Object3D, not: THREE.Object3D, x: number, z: number, from: number, to: number): number | null {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, from, z), new THREE.Vector3(0, -1, 0), 0, from - to)
  for (const h of ray.intersectObjects(root.children.filter(k => k !== not), true)) {
    if (!h.face || h.face.normal.clone().transformDirection(h.object.matrixWorld).y < 0.5) continue
    let o: THREE.Object3D | null = h.object, seen = true
    while (o) { if (!o.visible) seen = false; o = o.parent }
    if (seen) return h.point.y
  }
  return null
}

/** a body that comes in two steps: the light one first, the full one when he is close; the drawn animal leaves with the first */
function bodies(slot: THREE.Group, drawn: THREE.Object3D, ids: {far: PetFile; near: PetFile}, keep: Keep) {
  let body: PetBody | null = null, has = 0, asked = 0
  const ask = (step: 1 | 2) => {
    if (asked >= step) return
    asked = step
    void loadPet(step === 2 ? ids.near : ids.far).then(src => {
      if (!src || has >= step) return
      const b = standPet(src, keep); if (!b) return
      const old = body; has = step; slot.add(b.group)
      onceDrawn(b.group, () => { drawn.visible = false; old?.group.removeFromParent() })
      body = b
    })
  }
  return {ask, now: () => body}
}

export function dressPets(c: {parent: THREE.Object3D; plan: HomePlan; keep: Keep}): PetsDress {
  const group = new THREE.Group(); group.name = 'home-pets'; c.parent.add(group)
  const dogAt = new THREE.Group(), catAt = new THREE.Group(); dogAt.name = 'pet-dubel'; catAt.name = 'pet-tul'; group.add(dogAt, catAt)
  const d = buildDog(c.keep, DUBEL); dogAt.add(d.g)
  const cat = buildCat(c.keep, TUL); catAt.add(cat.g); cat.g.rotation.y = 0.4
  const cs = catSpot(c.plan); catAt.position.set(cs.x, cs.y, cs.z)
  const real = {dog: bodies(dogAt, d.g, {far: 'dubel-lod1', near: 'dubel'}, c.keep), cat: bodies(catAt, cat.g, {far: 'tul-lod1', near: 'tul'}, c.keep)}
  const dogPlay: PetPlay = newPlay('lying'), catPlay: PetPlay = newPlay('asleep')
  let all = newPets(c.plan), s = all.dog, lie = 1, still = 0, catStill = 0, feel = 0, dogY = c.plan.y, sofaY = cs.y
  // the ball he brings: an old small leather one, chewed soft
  const ball = new THREE.Mesh(c.keep(new THREE.IcosahedronGeometry(0.062, 2)), mat(c.keep, '#b9a68c', 0.95)); ball.name = 'pet-ball'; ball.castShadow = true; group.add(ball)
  return {
    group,
    dog: () => s, now: () => all,
    play(what, hero) { all = what === 'kick' ? kickBall(all, c.plan, hero, hero.face) : what === 'stroke-dog' ? strokeDog(all) : strokeCat(all); s = all.dog },
    update(hero, dt, t, lens) {
      dt = Math.min(dt, 0.1)
      if (hero && inHome(c.plan, hero.x, hero.z, 9)) { real.dog.ask(1); real.cat.ask(1) }
      if (hero && inHome(c.plan, hero.x, hero.z, 1)) { real.dog.ask(2); real.cat.ask(2) }
      const body = real.dog.now(), was = s, wasCat = all.cat, rolled = all.ball
      all = petsStep(all, c.plan, hero, dt); s = all.dog
      // he gets up before he goes: no dog slides along the floor lying down
      if (body && dogPlay.down > 0 && s.mode !== 'lie') { s = {...s, x: was.x, z: was.z}; all = {...all, dog: s} }
      // a film: he does not come into the lens (seen 28.12.2026: his back filled the foot of the picture while Dad spoke), and where the lens comes to him he is not in it: half a dog, cut by the glass, was a muzzle in the air
      if (lens) { const d = Math.hypot(s.x - lens.x, s.z - lens.z); if (d < lens.near + 1.6 && d < Math.hypot(was.x - lens.x, was.z - lens.z)) { s = {...s, x: was.x, z: was.z}; all = {...all, dog: s} } dogAt.visible = d > lens.near + 0.75; catAt.visible = Math.hypot(cs.x - lens.x, cs.z - lens.z) > lens.near + 0.45 } else dogAt.visible = catAt.visible = true
      ball.position.set(all.ball.x, c.plan.y + all.ball.y, all.ball.z); { const m = Math.hypot(all.ball.x - rolled.x, all.ball.z - rolled.z); if (m > 0 && !all.ball.held) ball.rotation.x += m / 0.062 }
      const metres = Math.hypot(s.x - was.x, s.z - was.z)
      still = metres > 0.0005 ? 0 : still + dt
      // what they lie on is measured on the room itself, now and then, while they rest
      feel -= dt
      if (feel < 0 && hero && inHome(c.plan, hero.x, hero.z, 3)) { feel = 2.5
        if (still > 0.2) dogY = restOn(c.parent, group, s.x, s.z, c.plan.y + 0.3, c.plan.y - 0.05) ?? c.plan.y
        sofaY = restOn(c.parent, group, cs.x, cs.z, cs.y + 0.35, c.plan.y + 0.2) ?? cs.y }
      const goY = still > 0.2 ? dogY : c.plan.y
      dogAt.position.set(s.x, dogAt.position.y + (goY - dogAt.position.y) * (t < 1 || !dogAt.position.y ? 1 : Math.min(1, dt * 6)), s.z); dogAt.rotation.y = s.face
      const q = all.cat; catAt.position.set(q.x, c.plan.y + (sofaY - c.plan.y) * q.up + Math.sin(q.up * Math.PI) * 0.12, q.z)
      if (body) {
        // he comes, stands a moment wagging, then sits; left alone he stands and looks round for the hero
        const v = metres / Math.max(dt, 0.001), here = s.alone === 0, glad = s.act === 'greet' || s.act === 'stroked' || s.act === 'wait' || s.act === 'bring'
        const want = s.mode === 'lie' ? 'lying' : metres > 0.0005 ? (v < 1 ? 'walk' : 'trot') : s.mode === 'sit' ? (still < 0.5 ? 'idle' : 'sit') : !here || s.act === 'cat' ? 'look' : 'idle'
        playPet(body, dogPlay, 'dog', want, metres, dt, s.mode === 'lie' ? 0 : glad ? 1 : here ? (want === 'trot' ? 0.3 : 0.6 * (0.5 + 0.5 * Math.sin(t * 0.5))) : 0)
      } else {
        // the drawn dog: lying folds the legs and lowers the barrel; sitting drops the hind end; trotting swings the legs in pairs
        lie += ((s.mode === 'lie' ? 1 : 0) - lie) * Math.min(1, dt * 3)
        const sit = s.mode === 'sit' ? 1 : 0, trot = s.mode === 'trot' ? 1 : 0, sw = Math.sin(s.ph * Math.PI * 2) * 0.55 * trot
        d.body.position.y = -0.26 * lie
        d.body.rotation.x = -0.32 * sit * (1 - lie)
        d.legs.forEach((leg, i) => { const front = i < 2; leg.rotation.x = (i === 0 || i === 3 ? sw : -sw) - (front ? 0 : 0.9 * sit) - 1.2 * lie * (front ? 1 : -1); leg.scale.y = 1 - 0.35 * lie })
        d.tail.rotation.y = Math.sin(t * (sit || trot ? 11 : 2)) * (sit || trot ? 0.6 : 0.15)
        d.head.rotation.x = lie * 0.35 + Math.sin(t * 1.3) * 0.03; d.head.rotation.y = s.mode === 'sit' ? Math.sin(t * 0.6) * 0.18 : 0
      }
      const her = real.cat.now()
      if (her) {
        const m = Math.hypot(q.x - wasCat.x, q.z - wasCat.z); catStill = q.mode === 'walk' ? 0 : catStill + dt
        her.group.rotation.y = q.face; playPet(her, catPlay, 'cat', q.mode === 'asleep' ? 'asleep' : q.mode === 'sit' ? 'sit' : q.mode === 'walk' ? 'walk' : 'idle', q.mode === 'walk' ? m : 0, dt)
      } else {
        cat.body.scale.y = 0.62 + Math.sin(t * 1.7) * 0.018
        cat.tail.rotation.y = Math.max(0, Math.sin(t * 0.37)) ** 8 * 0.25
      }
    },
  }
}
