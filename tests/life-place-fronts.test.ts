import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {FRONT, frontGear, frontPlan, paintFront, type FrontPlan, type Ink} from '@/lib/life/rush-render/look/placeFront'
import {FLOOR, paintFloor, paintWall, ROOM, STRIP} from '@/lib/life/rush-render/look/placeWalls'
import {hangFront, hangWalls, NEAR, planOf} from '@/lib/life/rush-render/look/placeSkin'
import {DOORS, paintDoor} from '@/lib/life/rush-render/look/placeDoor'
import {readFileSync} from 'node:fs'
import {allSkins} from '@/lib/clubs/life/skins'
import {bannedColour} from '@/lib/life/rush-render/colour'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import {openGround} from '@/lib/life/rush/sim'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {DOOR_HOLD, heldAt, HOMES, homesShut} from '@/lib/life/hood/homesShown'
import {outOfShut, restore, snapshot} from '@/lib/life/hood/save'
import {FRONT_HOLD, frontHeld, inVenue, STREET_HOLD, VENUES, venuePlan, type VenuePlan} from '@/lib/life/hood/places/venue'

const HOUSES = VENUES.filter(v => v !== 'park'), INK: Ink = {p: '#c8201f', s: '#ffffff', gr: false}, PLAIN: Ink = {p: '#808080', s: '#909090', gr: false}
/** a canvas that writes down what is painted on it */
function painted(paint: (g: CanvasRenderingContext2D) => void): string[] {
  const log: string[] = [], state: Record<string, unknown> = {}, depth = {now: 0}
  paint(new Proxy(state, {
    get: (s, k) => k in s ? s[k as string] : (...a: unknown[]) => {
      if (String(k).endsWith('Gradient')) return {addColorStop: (_: number, c: string) => log.push(c)}
      if (k === 'save') depth.now++; if (k === 'restore') depth.now--
      log.push(`${String(k)}(${a.map(x => (typeof x === 'number' ? x.toFixed(2) : typeof x === 'string' ? x : '·')).join()})`); return undefined
    },
    set: (s, k, v) => { s[k as string] = v; if (typeof v === 'string') log.push(`${String(k)}=${v}`); return true },
  }) as unknown as CanvasRenderingContext2D)
  expect(depth.now).toBe(0); return log
}
const plan = (id: string): FrontPlan => { const p = venuePlan(id as never, 100, 40, 1), r = p.rooms[0]!; return planOf(id, {x0: r.x0 - 0.16, x1: r.x1 + 0.16, h: 4.44, dir: 1, door: p.door}) }

describe('LIFE · no two places look alike (rule life-place-fronts)', () => {
  it('every place with a roof has a front, a wall and a lamp of its own', () => {
    for (const id of HOUSES) { expect(FRONT, id).toHaveProperty(id); expect(ROOM, id).toHaveProperty(id) }
    for (const of of [Object.values(FRONT).map(f => f.tone), Object.values(FRONT).map(f => f.cap), Object.values(ROOM).map(r => r.wall), Object.values(ROOM).map(r => r.light)]) expect(new Set(of).size).toBe(HOUSES.length)
  })
  it('no two are the same picture, outside or in, and each paints the same way twice', () => {
    const one = frontPlan('office', 7, 4.4, [2.7, 4.3]), out = HOUSES.map(id => painted(g => paintFront(g, id, one, INK)).join('|')), within = HOUSES.map(id => painted(g => paintWall(g, id, INK)).join('|'))
    expect(new Set(out).size).toBe(HOUSES.length); expect(new Set(within).size).toBe(HOUSES.length)
    expect([...DOORS].sort()).toEqual([...HOUSES].sort()); expect(new Set(HOUSES.map(id => painted(g => paintDoor(g, id, INK)).join('|'))).size).toBe(HOUSES.length)
    expect(painted(g => paintFront(g, 'cafe', one, INK)).join('|')).toBe(out[HOUSES.indexOf('cafe')])
    for (const id of Object.keys(FLOOR)) expect(painted(g => paintFloor(g, id, INK)).length, id).toBeGreaterThan(20)
  })
  it('the glass stands clear of the door and inside the wall, in every place as it is built', () => {
    for (const id of HOUSES) { const p = plan(id); expect(p.wins.length, id).toBeGreaterThan(0); expect(p.door[1] - p.door[0], id).toBeCloseTo(1.6)
      for (const q of p.wins) { expect(q.u0, id).toBeGreaterThan(0); expect(q.u1, id).toBeLessThan(p.w); expect(q.u1 - q.u0, id).toBeGreaterThan(0.3); expect(q.v1, id).toBeLessThanOrEqual(2.4); expect(q.v1 - q.v0, id).toBeGreaterThan(0.5); expect(q.u1 < p.door[0] || q.u0 > p.door[1], id).toBe(true) } }
  })
  it('nothing hung on a front stands in its doorway or further out than the pavement can spare', () => {
    for (const id of HOUSES) { const p = plan(id); for (const b of frontGear(id, p, INK)) { const across = b.u + b.w / 2 > p.door[0] + 0.01 && b.u - b.w / 2 < p.door[1] - 0.01
      if (across) expect(b.v, `${id} over the door`).toBeGreaterThanOrEqual(2.15); if (b.v < 2) expect(b.out + b.deep, `${id} on the pavement`).toBeLessThanOrEqual(0.5); expect(b.out + b.deep, id).toBeLessThanOrEqual(1.4) } }
  })
  it('no yellow and no colour of somebody else’s club is painted on a wall', () => {
    for (const gr of [false, true]) for (const id of HOUSES) for (const line of [...painted(g => paintFront(g, id, plan(id), {...PLAIN, gr})), ...painted(g => paintWall(g, id, {...PLAIN, gr})), ...painted(g => paintFloor(g, id, {...PLAIN, gr})), ...painted(g => paintDoor(g, id, {...PLAIN, gr})), ...frontGear(id, plan(id), {...PLAIN, gr}).map(b => b.c), ...Object.values(ROOM[id as keyof typeof ROOM]), FRONT[id as keyof typeof FRONT].cap]) for (const m of line.matchAll(/#([0-9a-f]{6})\b/gi)) {
      const n = parseInt(m[1]!, 16), [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255] as const
      expect(r > 170 && g > 140 && b < 110, `${id} yellow ${m[0]}`).toBe(false)
      expect(r > 150 && g < 70 && b < 70, `${id} red ${m[0]}`).toBe(false)
      expect(g - Math.max(r, b) > 45, `${id} a shirt’s green, not a leaf’s ${m[0]}`).toBe(false)
    }
  })
  it('the pilots’ own colour policies agree: no colour painted for a town is one its club never shows', () => {
    const skins = allSkins()
    for (const [club, gr] of [['hapoel-tel-aviv', false], ['panathinaikos', true]] as const) { const skin = skins[club]!, bad = new Set<string>()
      for (const id of HOUSES) for (const line of [...painted(g => paintFront(g, id, plan(id), {...PLAIN, gr})), ...painted(g => paintWall(g, id, {...PLAIN, gr})), ...painted(g => paintDoor(g, id, {...PLAIN, gr})), ...frontGear(id, plan(id), {...PLAIN, gr}).map(b => b.c)]) for (const m of line.matchAll(/#[0-9a-f]{6}/g)) if (bannedColour(m[0], skin)) bad.add(`${id} ${m[0]}`)
      expect([...bad], club).toEqual([]) }
  })
  it('a wall hides nothing before its picture is there, is one piece for the lens, and the way through stays open', () => {
    const kept: {dispose(): void}[] = [], base = {ink: INK, lite: true, keep: <T extends {dispose(): void}>(x: T) => { kept.push(x); return x }, std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({color: c, ...o})}
    for (const id of HOUSES) for (const dir of [1, -1] as const) {
      const p = venuePlan(id, 100, 40, dir), r0 = p.rooms[0]!, f = hangFront({id, plan: planOf(id, {x0: r0.x0, x1: r0.x1, h: 4.4, dir, door: p.door}), x0: r0.x0, x1: r0.x1, y: 0, z: p.frontZ, dir, ...base})
      const map = (f.mesh.material as THREE.MeshStandardMaterial).map as THREE.DataTexture; expect((map.image.data as Uint8Array)[3], id).toBe(0)
      const through = (p.lot.x0 + p.lot.x1) / 2, w = hangWalls({id, rooms: p.rooms.map((r, i) => ({...r, on: i < p.rooms.length - 1})).filter(r => !r.open), front: {z: p.frontZ, a: p.door.x - 0.8, b: p.door.x + 0.8, sill: 0.9, head: 2.4}, y: 0, high: p.ceiling, dir, through, ...base})!
      const keys = w.walls.map(q => { q.mesh.geometry.computeBoundingBox(); const b = q.mesh.geometry.boundingBox!; return `${q.axis}${((b.min.x + b.max.x) / 2).toFixed(2)},${((b.min.z + b.max.z) / 2).toFixed(2)}` }); expect(new Set(keys).size, id).toBe(keys.length)
      // a ray at a man's height down the middle of the place meets no paper in any doorway
      const ray = new THREE.Raycaster(new THREE.Vector3(p.door.x, 1.2, p.frontZ - dir), new THREE.Vector3(0, 0, dir), 0, 1.3); for (const q of w.walls) { (q.mesh.material as THREE.Material).side = THREE.DoubleSide; q.mesh.updateMatrixWorld(true) }
      expect(ray.intersectObjects(w.walls.map(q => q.mesh)).length, `${id} the street door`).toBe(0)
      p.rooms.slice(0, -1).forEach(r => { const z = dir > 0 ? r.z1 : r.z0, q = new THREE.Raycaster(new THREE.Vector3(through, 1.2, z - dir * 0.4), new THREE.Vector3(0, 0, dir), 0, 0.8); expect(q.intersectObjects(w.walls.map(x => x.mesh)).length, `${id} between rooms`).toBe(0) })
    }
    expect(NEAR.front[0]).toBeLessThan(NEAR.front[1]); expect(NEAR.room[0]).toBeLessThan(NEAR.room[1]); expect(STRIP.h).toBeGreaterThan(3)
  })
})

describe('LIFE · a front is a wall (rule life-place-fronts §7)', () => {
  it('in both real cities he goes into a place by its door and never through the wall beside it, and comes out the same way', () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const lv = cityLevel(hoodLevel({id, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')), 1)
      const go = (v: VenuePlan, x: number, z: number, dx: number, dz: number) => { const run = startHood(lv); run.sim.x = x; run.sim.z = z
        for (let k = 0; k < 110; k++) { stepHood(run, {x: dx, z: dz, sprint: true, act: false}); const q = frontHeld(v, run.sim.x, run.sim.z); if (q) { if (q.x !== run.sim.x) run.sim.vx = 0; if (q.z !== run.sim.z) run.sim.vz = 0; run.sim.x = q.x; run.sim.z = q.z } } return {x: run.sim.x, deep: (run.sim.z - v.frontZ) * v.dir} }
      for (const [k, v] of Object.entries(lv.hood!.venues ?? {}) as [string, VenuePlan][]) { if (v.rooms[0]!.open) continue
        expect(go(v, v.door.x, v.frontZ - v.dir * 1.5, 0, v.dir).deep, `${id} ${k}: the door lets him in`).toBeGreaterThan(0.5)
        expect(go(v, v.door.x, v.frontZ + v.dir * 0.8, 0, -v.dir).deep, `${id} ${k}: the door lets him out`).toBeLessThan(-0.5)
        for (let x = v.lot.x0 + 0.3; x < v.lot.x1; x += 0.5) if (Math.abs(x - v.door.x) > v.door.w / 2 + 0.1 && openGround(lv, x, v.frontZ - v.dir * 1.5)) expect(go(v, x, v.frontZ - v.dir * 1.5, 0, v.dir).deep, `${id} ${k}: through the wall at ${(x - v.door.x).toFixed(1)}`).toBeLessThan(0.05)
        for (const [at, s] of [[v.lot.x0, 1], [v.lot.x1, -1]] as const) for (let deep = 0.05; deep < Math.max(...v.rooms.filter(q => !q.open).map(q => Math.abs((v.dir > 0 ? q.z1 : q.z0) - v.frontZ))) - 0.3; deep += 0.25) { const x = at - s * 1.2, z = v.frontZ + v.dir * deep; if (openGround(lv, x, z)) { const e = go(v, x, z, s, 0); expect((e.x - at) * s < 0.05 || e.deep < 0, `${id} ${k}: through the side, ${deep.toFixed(2)} m behind the front`).toBe(true) } } }
    }
  }, 120_000)
  it('a life saved in the corner behind a front wakes at that place’s door, and not walled in', () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const lv = cityLevel(hoodLevel({id, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')), 1)
      for (const [k, v] of Object.entries(lv.hood!.venues ?? {}) as [string, VenuePlan][]) { if (v.rooms[0]!.open) continue
        const old = startHood(lv); old.sim.x = v.lot.x1 - 0.4; old.sim.z = v.frontZ + v.dir * 0.9; const run = startHood(lv); restore(run, snapshot(old, 'Old', null, true))
        expect(openGround(lv, run.sim.x, run.sim.z), `${id} ${k}`).toBe(true); expect(frontHeld(v, run.sim.x, run.sim.z), `${id} ${k}`).toBeNull()
        if (inVenue(v, run.sim.x, run.sim.z)) expect(Math.abs(run.sim.x - v.door.x) < 0.5 || (run.sim.z - v.frontZ) * v.dir >= 2.5, `${id} ${k}`).toBe(true) }
    }
  })
  it('a life saved deep in a home whose time has not come wakes on its step, outside and free to walk', () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const lv = cityLevel(hoodLevel({id, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')), 1), shut = homesShut({age: 12, flags: {}, mission: null})
      for (const k of HOMES) { const v = lv.hood!.venues![k]!
        for (let x = v.lot.x0 + 0.4; x < v.lot.x1; x += 0.9) for (let u = 0.4; u < Math.abs((v.dir > 0 ? v.lot.z1 : v.lot.z0) - v.frontZ); u += 0.9) {
          const run = startHood(lv); run.sim.x = x; run.sim.z = v.frontZ + v.dir * u; const back = startHood(lv); restore(back, snapshot(run, 'Old', null, true)); outOfShut(back, shut)
          expect(inVenue(v, back.sim.x, back.sim.z), `${id} ${k} ${x} ${u}`).toBe(false); expect(openGround(lv, back.sim.x, back.sim.z)).toBe(true)
          const z = heldAt(v, back.sim.x, back.sim.z); if (z !== null) expect((z - v.frontZ) * v.dir, 'held on the street side').toBeLessThan(0) } }
    }
  })
  it('from the street he is held a step off the painted wall, so the lens has it behind him and not in front', () => {
    const v = venuePlan('cafe', 100, 200, 1), x = v.lot.x0 + 0.6
    expect(frontHeld(v, x, v.frontZ - 0.2)).toEqual({x, z: v.frontZ - STREET_HOLD}); expect(STREET_HOLD - 0.17).toBeGreaterThan(0.35)
    expect(frontHeld(v, x, v.frontZ + 0.2)).toEqual({x, z: v.frontZ + FRONT_HOLD}); expect(DOOR_HOLD).toBe(STREET_HOLD)
  })
  it('no way in between a front and its corner', () => {
    const v = venuePlan('cafe', 100, 200, 1)
    for (const at of [v.lot.x0, v.lot.x1]) for (let dx = -0.14; dx <= 0.14; dx += 0.02) for (let deep = -0.28; deep < -0.001; deep += 0.02) { const q = frontHeld(v, at + dx, v.frontZ + deep); expect(q, `${dx} ${deep}`).not.toBeNull(); expect(inVenue(v, q!.x, q!.z)).toBe(false) }
  })
})
