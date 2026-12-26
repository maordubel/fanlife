/**
 * LIFE · the hood — WHAT THEY WERE DOING BEFORE HE CAME (rule life-first-minutes; owner, 25.12.2026: "more life in the characters").
 * The mate chips a ball up and lets it drop, the neighbour sweeps the step, the man at the kiosk counts his coins. Each stops when the
 * boy is near (`MEET.stop`), keeps the thing by him while they talk, and puts it down when he walks away from it. Two small
 * things of plain geometry: no file is loaded for them.
 */
import * as THREE from 'three'
import {BUSINESS, chip, MEET, sweep, type Business} from '@/lib/life/hood/meet'
import {pose, type Pose} from './figure'

type P3 = {x: number; y: number; z: number}
type Keep = <T extends {dispose(): void}>(x: T) => T
export type AtWork = {
  /** he is at it now: draws him and his thing, and says so; false when he is not (somebody is near, or he has none) */
  work(f: THREE.Object3D, o: {d: number; calls: boolean; child: boolean}, t: number, dt: number): boolean
  /** his thing while he is not at it: by him as he stands, or left where he works when he walks off; where his left hand holds it */
  idle(f: THREE.Object3D, o: {home: {x: number; z: number}; away: boolean; child: boolean}): P3 | null
  hide(): void
}

export function atWork(id: string, scene: THREE.Scene, keep: Keep, ball?: string): AtWork | null {
  const kind: Business | undefined = BUSINESS[id]; if (!kind) return null
  const g = new THREE.Group(); g.visible = false; g.name = `business-${id}`
  const std = (c: string) => keep(new THREE.MeshStandardMaterial({color: c, roughness: 0.8}))
  if (kind === 'chip') {
    const m = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.11, 2)), std(ball ?? '#efece4')); m.castShadow = true
    m.add(new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.1115, 0)), keep(new THREE.MeshStandardMaterial({color: '#23262e', wireframe: true})))); g.add(m)
  } else if (kind === 'sweep') { // its foot is the group's own place, its shaft goes up
    const shaft = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.013, 0.015, 1.25, 8).translate(0, 0.72, 0)), std('#a07a50')), head = new THREE.Mesh(keep(new THREE.BoxGeometry(0.34, 0.05, 0.07).translate(0, 0.115, 0)), std('#5b3a26')), hair = new THREE.Mesh(keep(new THREE.BoxGeometry(0.33, 0.1, 0.06).translate(0, 0.05, 0)), std('#b89a62'))
    shaft.castShadow = head.castShadow = true; g.add(shaft, head, hair)
  }
  if (g.children.length) scene.add(g)
  // from his own body to the street: x to his left, z ahead of him
  const at = (f: THREE.Object3D, x: number, y: number, z: number, o: THREE.Vector3) => { const c = Math.cos(f.rotation.y), s = Math.sin(f.rotation.y); return o.set(f.position.x + x * c + z * s, f.position.y + y, f.position.z - x * s + z * c) }
  const foot = new THREE.Vector3(), top = new THREE.Vector3(), r = new THREE.Vector3(), l = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), home = new THREE.Vector3(), spin = new THREE.Quaternion()
  let been = false
  const shaftTo = (yaw: number) => { dir.copy(top).sub(foot).normalize(); g.position.copy(foot); g.quaternion.setFromUnitVectors(UP, dir).multiply(spin.setFromAxisAngle(UP, yaw)) }
  return {
    work(f, o, t, dt) {
      if (o.d < MEET.stop || o.calls || o.d > MEET.drawn || (kind === 'chip' && !o.child)) return false
      const p: Pose = {speed: 0, mood: 'neutral'}
      if (kind === 'chip') { const c = chip(t); g.visible = true; at(f, -0.08, c.y, c.z, g.position); g.rotation.x = c.spin; been = true; p.gesture = c.kick ? 'kick' : null; p.lookDown = c.look; p.mood = c.kick ? 'neutral' : 'smile' }
      else if (kind === 'sweep') { const s = sweep(t); g.visible = true; at(f, s.x, 0.01, s.z, foot); at(f, 0.05 - s.x * 0.25, 1.3, 0.2, top); shaftTo(f.rotation.y); been = true
        r.copy(foot).lerp(top, 0.62); l.copy(foot).lerp(top, 0.9); p.reach = r; p.reachL = l; p.grip = 1; p.bend = 0.12; p.lookDown = 0.42; p.lean = 0.04 }
      else { p.idle = 'count'; p.lookDown = 0.34 }
      pose(f, p, t, dt); return true
    },
    idle(f, o) {
      if (kind === 'count' || (kind === 'chip' && !o.child) || (!been && o.away)) { g.visible = false; return null }
      g.visible = true
      if (kind === 'chip') { if (o.away) g.position.copy(home); else { at(f, -0.1, 0.11, 0.3, g.position); home.copy(g.position) } return null }
      if (o.away) { foot.copy(home); top.set(home.x + 1, home.y + 0.02, home.z + 0.3); shaftTo(0); return null }
      at(f, 0.3, 0.01, 0.12, foot); at(f, 0.27, 1.3, 0.1, top); shaftTo(f.rotation.y); home.copy(foot); home.y += 0.03; been = true
      return l.copy(foot).lerp(top, 0.78)
    },
    hide() { g.visible = false },
  }
}
