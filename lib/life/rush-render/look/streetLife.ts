/**
 * LIFE · the street's own life on the city's pavements (owner, 19.12.2026: "people walking their dogs, people with
 * shopping bags, everything that makes a living stage"). Not new people: the street's walkers already there, some of
 * them now with a dog on a lead beside them or a shopping bag in each hand.
 *   · dogs: a small pool of real dogs (the family dog's own light body in other coats, look/petBody.ts; the drawn build until it comes) handed to the nearest dog walkers,
 *     recoated per owner; the lead runs from his hand to the collar; they trot when he walks;
 *   · bags: one instanced batch (white, blue and striped carrier bags), swinging a little from the hand.
 * Day only for most of it (a few late dog walkers after dark). Cost: a fixed pool, nothing per walker beyond a number.
 */
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {humanGrip} from '../human/human'
import * as THREE from 'three'
import {walkerAt, type Level} from '@/lib/life/rush/level'
import {buildDog} from './pets'
import {loadPet, newPlay, playPet, standPet, type PetBody} from './petBody'
import {onceDrawn} from './props'
import type {Pet} from '@/lib/life/hood/pets'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type StreetLife = {update(t: number, cam: {x: number; z: number}): void; probe(): {dogs: number; bags: number; shown: number}}

const COATS: readonly Pet['coat'][] = [
  {base: '#2b2622', patch: '#e9e1d4', nose: '#121010', eyes: '#3a2414'}, {base: '#c9a26b', patch: '#f3ead9', nose: '#2a1d16', eyes: '#4a2e18'},
  {base: '#6e6a66', patch: '#ece7df', nose: '#1a1818', eyes: '#3d3020'}, {base: '#a0613a', patch: '#f2e6d6', nose: '#1c1612', eyes: '#3a2414'},
  {base: '#efe8dc', patch: '#efe8dc', nose: '#1a1616', eyes: '#2e2016'}, {base: '#4a3526', patch: '#c8a27a', nose: '#141010', eyes: '#2e2016'},
]
const BAG_COLOURS = ['#f4f2ee', '#3d6fb4', '#e8e4dc', '#c8102e', '#f4f2ee', '#2f6b4a'] as const
const rng = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }

export function dressStreetLife(c: {scene: THREE.Scene; level: Level; keep: Keep; seed: number; night: boolean; lite: boolean; /** his hands are full already (a drum, a tray, a tote): no carrier bags in them too */ full?: (w: Level['walkers'][number]) => boolean; /** the person the street has standing there for walker `i`, once he is in */ body?: (i: number) => THREE.Object3D | null | undefined}): StreetLife | null {
  const ws = c.level.walkers
  if (!ws.length) return null
  const r = rng(c.seed ^ 0x5ee7)
  const dogOf: number[] = [], bagOf: number[] = []
  ws.forEach((w, i) => { if (w.look.kit) return; const q = r(); if (q < (c.night ? 0.07 : 0.17)) dogOf.push(i); else if (!c.night && q < 0.4) bagOf.push(i) })
  const group = new THREE.Group(); group.name = 'street-life'; c.scene.add(group)

  /* the dogs: a pool, handed to the nearest dog walkers each half second */
  const POOL = Math.min(dogOf.length, c.lite ? 3 : 6)
  const pool = Array.from({length: POOL}, (_, k) => {
    const coat = COATS[k % COATS.length]!, d = buildDog(c.keep, {id: `street-dog-${k}`, kind: 'dog', name: '', coat, ears: k % 3 === 0 ? 'cropped' : 'natural', size: 0.8, family: false})
    const at = new THREE.Group(); at.name = 'street-dog'; at.visible = false; at.add(d.g); group.add(at)
    const lead = new THREE.Line(c.keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])), c.keep(new THREE.LineBasicMaterial({color: '#2b2622'})))
    lead.frustumCulled = false; lead.visible = false; group.add(lead)
    return {d, at, coat, lead, owner: -1, ph: k * 0.37, body: null as PetBody | null, asked: false, play: newPlay('walk'), x: 0, z: 0, t: 0}
  })

  /* the bags: one instanced batch, two per walker */
  // it hangs by its two handles from the hand (0, 0, 0): it had none, and hung in the air a hand's width under his fingers (26.12.2026)
  const box = new THREE.BoxGeometry(0.26, 0.32, 0.1, 1, 2, 1), loops = [0.045, -0.045].map(z => { const h = new THREE.TorusGeometry(0.058, 0.0065, 4, 10, Math.PI); h.scale(1, 1.75, 1); h.rotateX(z * 9); h.translate(0, -0.095, z); return h })
  { const p = box.attributes.position!; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (y > 0.1) p.setX(i, x * 0.8); if (y < -0.1) p.setZ(i, p.getZ(i) * 1.25) } box.computeVertexNormals(); box.translate(0, -0.25, 0) }
  const bagGeo = c.keep(mergeGeometries([box, ...loops], false)!); box.dispose(); loops.forEach(h => h.dispose())
  const bags = new THREE.InstancedMesh(bagGeo, c.keep(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.55})), Math.max(1, bagOf.length * 2))
  bags.name = 'street-bags'; bags.castShadow = !c.lite; bags.frustumCulled = false
  bagOf.forEach((_, k) => { for (const s of [0, 1]) bags.setColorAt(k * 2 + s, new THREE.Color(BAG_COLOURS[(k + s * 3) % BAG_COLOURS.length]!)) })
  if (bags.instanceColor) bags.instanceColor.needsUpdate = true
  group.add(bags)

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), axis = new THREE.Vector3()
  let handed = -1, shown = 0
  const along = (i: number, t: number) => { const a = walkerAt(ws[i]!, t), b = walkerAt(ws[i]!, t + 0.25), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return {x: a.x, z: a.z, fx: dx / L, fz: dz / L, moving: L > 0.05} }
  return {
    probe: () => ({dogs: dogOf.length, bags: bagOf.length, shown}),
    update(t, cam) {
      // the pool goes to the nearest dog walkers (re-handed twice a second, so a dog never pops beside the hero)
      if (POOL && Math.floor(t * 2) !== handed) {
        handed = Math.floor(t * 2)
        const near = dogOf.map(i => { const a = walkerAt(ws[i]!, t); return {i, d: Math.hypot(a.x - cam.x, a.z - cam.z)} }).filter(o => o.d < 60 && !ws[o.i]!.off).sort((a, b) => a.d - b.d).slice(0, POOL).map(o => o.i)
        const keepers = new Set(near)
        for (const p of pool) if (p.owner >= 0 && !keepers.has(p.owner)) p.owner = -1
        for (const i of near) if (!pool.some(p => p.owner === i)) { const free = pool.find(p => p.owner < 0); if (free) free.owner = i }
      }
      shown = 0
      for (const p of pool) {
        const on = p.owner >= 0 && !ws[p.owner]!.off; p.at.visible = on; p.lead.visible = on
        if (!on) continue
        shown++
        const w = along(p.owner, t), rx = w.fz, rz = -w.fx
        // the dog a lead's length ahead and to the side; trotting while his owner walks
        const dx = w.x + w.fx * 0.75 + rx * 0.45, dz = w.z + w.fz * 0.75 + rz * 0.45
        p.at.position.set(dx, 0.02, dz); p.at.rotation.y = Math.atan2(w.fx, w.fz)
        // the real body, asked for once a dog walks within sight of the hero
        if (!p.asked && Math.hypot(dx - cam.x, dz - cam.z) < 26) { p.asked = true
          void loadPet('dubel-lod1').then(src => { const b = src && standPet(src, c.keep, p.coat, !c.lite); if (!b) return
            b.group.scale.setScalar(0.8); p.at.add(b.group); onceDrawn(b.group, () => { p.d.g.visible = false }); p.body = b }) }
        const metres = Math.hypot(dx - p.x, dz - p.z), dt = Math.min(0.1, Math.max(0, t - p.t)); p.x = dx; p.z = dz; p.t = t
        if (p.body) playPet(p.body, p.play, 'dog', w.moving ? 'walk' : 'idle', metres < 1 ? metres / 0.8 : 0, dt, 0.4)
        p.ph += 0.016 * 2.6
        const sw = Math.sin(p.ph * Math.PI * 2) * 0.5 * (w.moving ? 1 : 0)
        p.d.legs.forEach((leg, k) => { leg.rotation.x = k === 0 || k === 3 ? sw : -sw })
        p.d.tail.rotation.y = Math.sin(t * 9 + p.ph) * 0.5
        const hand = new THREE.Vector3(w.x + rx * 0.28, 0.82, w.z + rz * 0.28), fig = c.body?.(p.owner); if (fig?.visible) humanGrip(fig, 'l', hand, axis)
        const collar = new THREE.Vector3(dx - w.fx * -0.2, 0.42, dz - w.fz * -0.2)
        const g = p.lead.geometry as THREE.BufferGeometry, a = g.attributes.position as THREE.BufferAttribute
        a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, collar.x, collar.y, collar.z); a.needsUpdate = true
      }
      // the bags: only those within sight are laid; the rest fold to nothing (packed, not hidden: rule of the instances)
      let n = 0
      bagOf.forEach(i => {
        const a = walkerAt(ws[i]!, t)
        if (Math.hypot(a.x - cam.x, a.z - cam.z) > 55 || ws[i]!.off || c.full?.(ws[i]!)) return
        const w = along(i, t), rx = w.fz, rz = -w.fx, swing = Math.sin(t * 4.2 + i) * 0.12, fig = c.body?.(i), near = fig?.visible && Math.hypot(a.x - cam.x, a.z - cam.z) < 24 ? fig : null
        for (const s of [1, -1]) {
          if (!(near && humanGrip(near, s > 0 ? 'l' : 'r', pos, axis))) pos.set(w.x + rx * 0.27 * s, 0.8, w.z + rz * 0.27 * s); e.set(swing * s, Math.atan2(w.fx, w.fz), 0); q.setFromEuler(e)
          m.compose(pos, q, sc); bags.setMatrixAt(n++, m)
        }
      })
      bags.count = n; bags.instanceMatrix.needsUpdate = true
    },
  }
}
