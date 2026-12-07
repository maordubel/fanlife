import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {ROOMS, homePlan, roomAt} from '@/lib/life/hood/places/home'
import {HOME_YAW, HUD_SAFE, PITCHES, YAW_SWING, basis, homeAims, homeFocus, homeFrame, homeFrameKeep, ndc} from '@/lib/life/hood/places/frame'

/**
 * Round 4 (owner, 7.12.2026: "the camera at home still films from a very unclear and very uncomfortable angle"): the
 * interior frame holds him AND the thing he can use in the picture, clear of the HUD, from inside the flat, at a
 * readable three-quarter pitch. Pure geometry: a real three.js frustum is built from every solved frame.
 */
const p = homePlan({x: -7.5, z: -20}, 7.5)
const SCREENS = [{name: 'phone 390', aspect: 390 / 844}, {name: 'desk 1366', aspect: 1366 / 768}] as const
const BODIES = [{name: 'a boy', tall: 1.2}, {name: 'a man', tall: 1.75}] as const

/** every spot he can stand on in every room, a hand off the furniture */
function spots(): {room: string; x: number; z: number}[] {
  const out: {room: string; x: number; z: number}[] = []
  for (const r of ROOMS) { const q = p.rooms[r]
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const x = q.x0 + 0.35 + (q.x1 - q.x0 - 0.7) * i / 5, z = q.z0 + 0.35 + (q.z1 - q.z0 - 0.7) * j / 5
      if (!p.things.some(t => x > t.x0 - 0.2 && x < t.x1 + 0.2 && z > t.z0 - 0.2 && z < t.z1 + 0.2)) out.push({room: r, x, z}) } }
  return out
}
/** the frame as a three.js camera, and whether a point is in its frustum and clear of the HUD's bands */
function camOf(F: {x: number; y: number; z: number; lx: number; ly: number; lz: number; fov: number}, aspect: number) {
  const c = new THREE.PerspectiveCamera(F.fov, aspect, 0.05, 200); c.position.set(F.x, F.y, F.z); c.lookAt(F.lx, F.ly, F.lz); c.updateMatrixWorld(); c.updateProjectionMatrix()
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
  return {c, inside: (x: number, y: number, z: number) => fr.containsPoint(new THREE.Vector3(x, y, z)), screen: (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(c)}
}

describe('LIFE · the interior frame at home (round 4)', () => {
  it('holds him and the thing he can use inside the frustum, clear of the HUD, in every room spot, on a phone and on a desk', () => {
    const all = spots(); expect(all.length).toBeGreaterThan(80)
    for (const s of SCREENS) for (const b of BODIES) for (const at of all) {
      const tg = homeFocus(p, at, null), F = homeFrame(p, at, b.tall, s.aspect, tg), safe = s.aspect < 1 ? HUD_SAFE.phone : HUD_SAFE.desk, cam = camOf(F, s.aspect), why = `${s.name} ${b.name} ${at.room} (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`
      expect(F.ok, why).toBe(true)
      const pts: [number, number, number][] = [[at.x, p.y, at.z], [at.x, p.y + b.tall, at.z]]
      if (tg) pts.push([tg.x, p.y, tg.z], [tg.x, p.y + tg.h, tg.z])
      for (const q of pts) {
        expect(cam.inside(...q), `${why}: ${q.map(v => v.toFixed(1))} is off the picture`).toBe(true)
        const n = cam.screen(...q)
        expect(n.y, `${why}: under the HUD's bottom band`).toBeGreaterThan(-1 + 2 * safe.bottom)
        expect(n.y, `${why}: under the HUD's top band`).toBeLessThan(1 - 2 * safe.top)
      }
      // the pure projection agrees with three.js
      const n0 = ndc({x: at.x, y: p.y, z: at.z}, F, basis(F.yaw, F.pitch), F.fov, s.aspect), n1 = cam.screen(at.x, p.y, at.z)
      expect(n0.x).toBeCloseTo(n1.x, 4); expect(n0.y).toBeCloseTo(n1.y, 4)
    }
  })
  it('films from inside the flat, over the cut walls, never through one', () => {
    const k = homeFrameKeep(p)
    for (const s of SCREENS) for (const at of spots()) { const F = homeFrame(p, at, 1.2, s.aspect, homeFocus(p, at, null))
      expect(F.x).toBeGreaterThanOrEqual(k.x0 - 1e-6); expect(F.x).toBeLessThanOrEqual(k.x1 + 1e-6); expect(F.z).toBeGreaterThanOrEqual(k.z0 - 1e-6); expect(F.z).toBeLessThanOrEqual(k.z1 + 1e-6)
      expect(F.x).toBeLessThan(p.wallX)
      expect(F.y).toBeGreaterThan(p.y + 1.6) }   // over the cut walls (0.95 m) and the furniture
  })
  it('is a readable three-quarter view: never over the shoulder, never straight down, gentle wherever the flat allows', () => {
    const pitches: number[] = []
    for (const s of SCREENS) for (const at of spots()) pitches.push(homeFrame(p, at, 1.2, s.aspect, homeFocus(p, at, null)).pitch)
    expect(Math.min(...pitches)).toBeGreaterThanOrEqual(PITCHES[0]); expect(Math.max(...pitches)).toBeLessThanOrEqual(62)
    const mean = pitches.reduce((a, b) => a + b, 0) / pitches.length
    expect(mean).toBeLessThan(48)   // #744's lens looked down at 55 degrees everywhere
  })
  it('keeps him on the lower part of the picture when nothing nearer the lens is in it', () => {
    let low = 0, n = 0
    for (const at of spots()) { const F = homeFrame(p, at, 1.2, 1366 / 768, null), c = camOf(F, 1366 / 768); n++; if (c.screen(at.x, p.y + 0.75, at.z).y < -0.1) low++ }
    expect(low / n).toBeGreaterThan(0.9)
  })
  it('turns only a little from the flat\'s own way up the screen, and holds its turn while he walks (no snap)', () => {
    const R = p.rooms, path: {x: number; z: number}[] = []
    const w = (a: {x: number; z: number}, b: {x: number; z: number}) => { for (let i = 0; i <= 60; i++) path.push({x: a.x + (b.x - a.x) * i / 60, z: a.z + (b.z - a.z) * i / 60}) }
    w({x: p.wallX - 0.3, z: p.door.z}, {x: R.hall.x0 - 0.4, z: p.door.z}); w({x: R.hall.x0 - 0.4, z: p.door.z}, {x: R.living.x0 + 1, z: p.door.z + 2.6}); w({x: R.living.x0 + 1, z: p.door.z + 2.6}, {x: R.kitchen.x1 - 0.6, z: R.kitchen.z0 + 1.6})
    let yaw: number | null = null, jumps = 0
    for (const at of path) { if (!roomAt(p, at.x, at.z)) continue
      const F = homeFrame(p, at, 1.2, 390 / 844, homeFocus(p, at, null), yaw)
      expect(Math.abs(Math.atan2(Math.sin(F.yaw - HOME_YAW), Math.cos(F.yaw - HOME_YAW))) * 180 / Math.PI).toBeLessThanOrEqual(Math.max(...YAW_SWING) + 1e-6)
      if (yaw !== null && Math.abs(F.yaw - yaw) > 0.27) jumps++
      yaw = F.yaw }
    expect(jumps).toBeLessThanOrEqual(3)   // a few re-compositions across three rooms; the stage eases each one
  })
  it('knows what to hold: the step first, then Dad in his room, then the nearest thing he can use', () => {
    const bed = homeAims(p).find(a => a.id === 'bed')!
    const nearBed = {x: p.spots.bed.x, z: p.spots.bed.z}
    expect(homeFocus(p, nearBed, null)).toMatchObject({x: bed.x, z: bed.z})
    const dad = {x: p.rooms.room.x1 - 1, z: p.rooms.room.z0 + 1.5}
    expect(homeFocus(p, nearBed, null, [dad])).toMatchObject({x: dad.x, z: dad.z})
    const step = p.spots.table
    expect(homeFocus(p, nearBed, step, [dad])).toMatchObject({x: step.x, z: step.z})
    for (const id of ['bed', 'drawer', 'tv', 'door']) expect(homeAims(p).some(a => a.id === id), id).toBe(true)
  })
  it('is what the stage films at home, eased toward and handed over at the door without a hop', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toMatch(/homeFrame\(hm, sim, tall, cam\.aspect, tg/)
    expect(stage).not.toMatch(/homeLens\(/)
    expect(stage).toMatch(/if \(!doorway\) cam\.position\.y \+= Math\.sin/)
    expect(stage).toMatch(/near = Math\.max\(near, t \+ 0\.15\)/)
    // the ceiling cut: what stands over the flat above its ceiling is clipped, and a dark matte stands round its outer walls
    expect(stage).toMatch(/ceilingCut\(homeRoom === 'in'/); expect(stage).toMatch(/m\.clippingPlanes = on \? \[ceilPlane\] : null/); expect(stage).toMatch(/g\.name = 'home-matte'/)
  })
})
