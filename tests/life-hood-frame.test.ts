import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {ROOMS, homePlan} from '@/lib/life/hood/places/home'
import {HUD_SAFE, armInFlat, ceilingY, chaseRig, flatWalls, homeAims, homeFocus, inWall, keepAim, ndcAt, rigPose, yawToward} from '@/lib/life/hood/places/frame'

/**
 * Round 4, the owner at 19:51: "make the home screens identical to the rest of the screens, and the camera identical to
 * the rest of the game". The flat is filmed by the street's own follow camera with a spring arm against its walls.
 * Pure geometry: a real three.js frustum is built from the rig in every room spot.
 */
const p = homePlan({x: -7.5, z: -20}, 7.5), walls = flatWalls(p)
const SCREENS = [{name: 'phone 390', aspect: 390 / 844}, {name: 'desk 1366', aspect: 1366 / 768}] as const
const BODIES = [{name: 'a boy', child: true, chest: 0.9, tall: 1.2}, {name: 'a man', child: false, chest: 1.3, tall: 1.75}] as const

function spots(): {room: string; x: number; z: number}[] {
  const out: {room: string; x: number; z: number}[] = []
  for (const r of ROOMS) { const q = p.rooms[r]
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const x = q.x0 + 0.35 + (q.x1 - q.x0 - 0.7) * i / 5, z = q.z0 + 0.35 + (q.z1 - q.z0 - 0.7) * j / 5
      if (!p.things.some(t => x > t.x0 - 0.2 && x < t.x1 + 0.2 && z > t.z0 - 0.2 && z < t.z1 + 0.2)) out.push({room: r, x, z}) } }
  return out
}
/** the rig as the stage builds it indoors: the street's pose, then the spring arm and the ceiling */
function lensAt(at: {x: number; z: number}, yaw: number, dusk: boolean, b: typeof BODIES[number]) {
  const rig = chaseRig(dusk, b.child), pose = rigPose(at, yaw, rig), chest = {x: at.x, y: p.y + b.chest, z: at.z}
  const A = armInFlat(p, chest, {x: pose.x, y: pose.y, z: pose.z}, walls), c = {x: A.x, y: A.y, z: A.z}
  return {c, l: keepAim(c, chest, pose, {x: pose.lx, y: pose.ly, z: pose.lz}), fov: rig.fov, k: A.k}
}

describe('LIFE · one camera indoors: the street\'s rig with a spring arm (round 4)', () => {
  it('is the street\'s rig: the same distances, heights and lens', () => {
    expect(chaseRig(true, false)).toMatchObject({back: 6.4, high: 3.5, side: 0.9, ahead: 24, fov: 64})
    expect(chaseRig(false, true)).toMatchObject({back: 3.1, high: 1.55, side: 0.75, ahead: 7, fov: 54})
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toMatch(/const rig = chaseRig\(dusk, child, sp\)/)
    expect(stage).toMatch(/const fov = view\.intro > 0 \? 48 \+ Math\.min\(sp, 10\) \* 1\.2 : rig\.fov/)
    // the flat is not a lens of its own any more: no dollhouse, no matte, no solver; the school keeps its follow lens
    expect(stage).not.toMatch(/homeFrame|home-matte|ceilingCut|homeLens\(/)
    expect(stage).toMatch(/armInFlat\(hmIn, chest\.set/)
    expect(stage).toMatch(/schoolLens\(level\.hood\.yard, sim\)/)
  })
  it('never stands in a wall or behind one, never above the ceiling, from any spot facing any way', () => {
    for (const at of spots()) for (let a = 0; a < 16; a++) for (const dusk of [true, false]) for (const b of BODIES) {
      const L = lensAt(at, a * Math.PI / 8, dusk, b), why = `${at.room} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${a}`
      expect(inWall(p, L.c.x, L.c.z, walls), why).toBe(false)
      expect(L.c.y, why).toBeLessThanOrEqual(ceilingY(p) + 1e-9)
      // nothing solid between his chest and the lens: the line from one to the other crosses no wall
      for (let k = 1; k < 20; k++) { const x = at.x + (L.c.x - at.x) * k / 20, z = at.z + (L.c.z - at.z) * k / 20; expect(inWall(p, x, z, walls), `${why}: a wall between`).toBe(false) }
      expect(L.k).toBeGreaterThan(0); expect(L.k).toBeLessThanOrEqual(1)
    }
  })
  it('holds him in the picture clear of the HUD in every room spot, and the thing he can use in all but a few, once the lens has turned toward it', () => {
    // (the hood's street is the dusk rig: back 6.4, high 3.5; indoors the arm comes in and the lens keeps him where the street would)
    let n = 0, held = 0
    for (const s of SCREENS) for (const b of BODIES) for (const at of spots()) {
      const tg = homeFocus(p, at, null); if (!tg || Math.hypot(tg.x - at.x, tg.z - at.z) < 0.8) continue
      const L = lensAt(at, yawToward(at, tg), true, b), safe = s.aspect < 1 ? HUD_SAFE.phone : HUD_SAFE.desk, why = `${s.name} ${b.name} ${at.room} (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`
      const cam = new THREE.PerspectiveCamera(L.fov, s.aspect, 0.2, 200); cam.position.set(L.c.x, L.c.y, L.c.z); cam.lookAt(L.l.x, L.l.y, L.l.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix()
      const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      const ok = (q: {x: number; y: number; z: number}) => { const v = new THREE.Vector3(q.x, q.y, q.z).project(cam); return fr.containsPoint(new THREE.Vector3(q.x, q.y, q.z)) && v.y > -1 + 2 * safe.bottom && v.y < 1 - 2 * safe.top }
      for (const q of [{x: at.x, y: p.y + b.chest, z: at.z}, {x: at.x, y: p.y + b.tall, z: at.z}]) {
        expect(ok(q), `${why}: he is off the picture or under the HUD`).toBe(true)
        const m = ndcAt(q, L.c, L.l, L.fov, s.aspect), v = new THREE.Vector3(q.x, q.y, q.z).project(cam); expect(m.x).toBeCloseTo(v.x, 4); expect(m.y).toBeCloseTo(v.y, 4)
      }
      n++; if (ok({x: tg.x, y: p.y + Math.min(tg.h, 1.2) / 2, z: tg.z})) held++
    }
    expect(n).toBeGreaterThan(150)
    expect(held / n).toBeGreaterThan(0.97)
  })
  it('turns softly toward the step when he walks into a room, and knows what to hold', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toMatch(/if \(rm !== flatRoom\) \{ flatRoom = rm; flatTurn = 1\.8 \}/)
    expect(stage).toMatch(/lens = \{yaw: lens\.yaw \+ off \* Math\.min\(1, dt \* 2\.2\), at: 0\}/)
    const bed = homeAims(p).find(a => a.id === 'bed')!, nearBed = {x: p.spots.bed.x, z: p.spots.bed.z}
    expect(homeFocus(p, nearBed, null)).toMatchObject({x: bed.x, z: bed.z})
    const dad = {x: p.rooms.room.x1 - 1, z: p.rooms.room.z0 + 1.5}
    expect(homeFocus(p, nearBed, null, [dad])).toMatchObject({x: dad.x, z: dad.z})
    expect(homeFocus(p, nearBed, p.spots.table, [dad])).toMatchObject({x: p.spots.table.x, z: p.spots.table.z})
  })
  it('wears the street\'s look: its plaster on the walls, its slabs on the tiled floors, the hour\'s light', () => {
    const home = readFileSync('lib/life/rush-render/look/home.ts', 'utf8'), surf = readFileSync('lib/life/rush-render/surfaces.ts', 'utf8'), stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(home).toMatch(/\/life\/town\/tex\/scn\/plaster/)
    expect(surf).toMatch(/tiles: \{set: 'sidewalk'/)
    expect(stage).toMatch(/h\.l\.intensity = h\.base \* \(0\.3 \+ 0\.9 \* lit\)/); expect(stage).toMatch(/homeWindow\.intensity = 60 \* Math\.max\(0, 1 - lit\)/)
  })
})
