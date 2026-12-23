import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {describe, expect, it} from 'vitest'
import {HALL_STANDS, bowlToWorld, hallCentre, hallPlan, inHall, standTop} from '@/lib/life/hood/places/hall'

// Owner, 22.12.2026 (rule life-ussishkin-handedness): standing at the entrance and facing into the hall, the pale bank
// (S2, `far`) is on the LEFT and the deep red/blue bank (S1, `near`) on the right. These tests pin it in the world the
// player walks, in the transform the renderer gives the shipped building, and in the building's own vertices.

const plan = hallPlan(-60, 5, 40)
const far = HALL_STANDS.find(s => s.id === 'far')!, near = HALL_STANDS.find(s => s.id === 'near')!
const mid = (s: typeof far) => ({u: (s.u0 + s.u1) / 2, v: (s.v0 + s.v1) / 2})

/** + when the world point lies to his right as he stands in the doorway facing into the hall (three.js: y up) */
function sideFromDoor(p: {x: number; z: number}): number {
  // into the hall: from the door toward the court's centre
  const c = hallCentre(plan), f = new T.Vector3(c.x - plan.door.x, 0, c.z - plan.door.z).normalize()
  const right = new T.Vector3().crossVectors(f, new T.Vector3(0, 1, 0))
  return right.dot(new T.Vector3(p.x - plan.door.x, 0, p.z - plan.door.z))
}

describe('Ussishkin · which bank is on which hand from the entrance', () => {
  it('the door is on the street and the hall lies behind it', () => {
    expect(inHall(plan, plan.door.x, plan.door.z - 1)).toBe(true)
    expect(inHall(plan, plan.door.x, plan.door.z + 1)).toBe(false)
  })

  it('in the world he walks: the pale bank (S2) on the left, the red/blue bank (S1) on the right; the kiosk left, the toilets right', () => {
    const s2 = mid(far), s1 = mid(near)
    expect(sideFromDoor(bowlToWorld(plan, s2.u, s2.v)), 'S2').toBeLessThan(-5)
    expect(sideFromDoor(bowlToWorld(plan, s1.u, s1.v)), 'S1').toBeGreaterThan(5)
    const k = plan.bowl.kiosk, t = plan.bowl.toilets
    expect(sideFromDoor(bowlToWorld(plan, k.u0, (k.v0 + k.v1) / 2))).toBeLessThan(0)
    expect(sideFromDoor(bowlToWorld(plan, t.u0, (t.v0 + t.v1) / 2))).toBeGreaterThan(0)
    // the world rectangles the sim reads agree
    const rect = (id: string) => plan.stands.find(s => s.id === id)!
    const c = (r: {x0: number; x1: number; z0: number; z1: number}) => ({x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2})
    expect(sideFromDoor(c(rect('far')))).toBeLessThan(0); expect(sideFromDoor(c(rect('near')))).toBeGreaterThan(0)
  })

  it('the renderer turns the building with a rotation, never a mirror, onto the same world points', () => {
    const g = new T.Group(); g.rotation.y = plan.bowl.turn; g.updateMatrixWorld(true)
    expect(g.matrixWorld.determinant()).toBeCloseTo(1, 6)
    for (const s of [far, near]) {
      const m = mid(s), local = new T.Vector3(m.u, 0, m.v).applyMatrix4(g.matrixWorld), c = hallCentre(plan), w = bowlToWorld(plan, m.u, m.v)
      expect(local.x + c.x).toBeCloseTo(w.x, 6); expect(local.z + c.z).toBeCloseTo(w.z, 6)
    }
    const src = readFileSync('lib/life/rush-render/look/hallBowl.ts', 'utf8')
    expect(src).toMatch(/group\.rotation\.y = plan\.bowl\.turn/)
    expect(src).not.toMatch(/group\.scale\.set\([^)]*-|scale\.[xz]\s*=\s*-/)
  })

  it('the shipped building has its deep bank (S1, one straight flight, a little taller) at +v, so it lands on the right', async () => {
    const buf = readFileSync('public/life/ussishkin/arena.glb'), loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder)
    const gltf = await new Promise<{scene: T.Group}>((ok, no) => loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', ok as never, no))
    const stands = gltf.scene.getObjectByName('stands') as T.Mesh
    expect(stands).toBeTruthy()
    gltf.scene.updateMatrixWorld(true)
    const pos = stands.geometry.getAttribute('position'), v = new T.Vector3(), topS2 = standTop(far), topS1 = standTop(near)
    expect(topS1).toBeGreaterThan(topS2 + 0.2)
    // S1's top row reaches the wall at +21 m; S2's stops short of it on the other side, with a cross-aisle half way up
    let high = 0, wrong = 0
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(stands.matrixWorld)
      if (v.y > topS2 + 0.2) { high++; if (v.z < 0) wrong++ }
    }
    expect(high).toBeGreaterThan(20); expect(wrong).toBe(0)
    // and through the renderer's turn: right of the door
    const g = new T.Group(); g.rotation.y = plan.bowl.turn; g.updateMatrixWorld(true)
    const c = hallCentre(plan), p = new T.Vector3(0, 0, (near.v0 + near.v1) / 2).applyMatrix4(g.matrixWorld)
    expect(sideFromDoor({x: c.x + p.x, z: c.z + p.z})).toBeGreaterThan(0)
  })
})
