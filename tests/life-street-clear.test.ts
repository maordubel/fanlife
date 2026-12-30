import {streetTrees} from '@/lib/life/hood/district/streetTrees'
import {afterAll, beforeAll, describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {standsIn, type District} from '@/lib/life/hood/district/build'
import {cityLevel} from '@/lib/life/hood/district/level'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {homeCar, roadsOf} from '@/lib/life/hood/drive'
import {homeAt, inWall, wallsOf, corners, overlap, type Foot} from '@/lib/life/hood/district/clear'
import {hoodLevel} from '@/lib/life/hood/level'
import {setModelLoader, type Item, type Raw} from '@/lib/life/rush-render/look/field'
import {STUDIO} from '@/lib/life/rush-render/look/fleetCars'
import {bendKerb, dressDistrict, ribbon} from '@/lib/life/rush-render/look/district'

/** LIFE · nothing stands in a wall (owner, 23.12.2026): the two real streets are dressed as the game dresses them, and
 *  every car and every thing is held, at its real size and turn, against every house. */
const g = globalThis as unknown as Record<string, unknown>, was: Record<string, unknown> = {}
const ctx2d = (): unknown => new Proxy(function () {}, {get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === 'width' ? 10 : ctx2d()), apply: () => ctx2d(), set: () => true})
beforeAll(() => {
  for (const k of ['document', 'Image']) was[k] = g[k]
  const el = () => ({width: 1, height: 1, style: {}, getContext: () => ctx2d(), addEventListener() {}, removeEventListener() {}, setAttribute() {}})
  g.document = {createElement: el, createElementNS: el}; g.Image = class { width = 1; height = 1 }
  setModelLoader(async (): Promise<Raw> => ({lods: [new THREE.BoxGeometry(1, 1, 1)], source: null}))
})
afterAll(() => { setModelLoader(null); for (const k of Object.keys(was)) g[k] = was[k] })
const seeded = (a: number) => () => { a = (a * 16807) % 2147483647; return a / 2147483647 }

async function dressed(club: 'hapoel-tel-aviv' | 'panathinaikos', year: number, lite = true) {
  const raw = JSON.parse(fs.readFileSync(path.resolve('public/life/city', `${club}.json`), 'utf8')) as District
  const level = cityLevel(hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1978} as never, 7), raw, 7), city = level.hood!.city!, scene = new THREE.Scene(), h = level.hood!.home
  const m = () => new THREE.MeshStandardMaterial()
  const street = dressDistrict({scene, district: city.district, lots: city.lots, night: false, lite, keep: (x: unknown) => x, rnd: seeded(99), roadMat: m(), paveMat: m(), facadeTex: new THREE.Texture(), plaster: ['#d8cdb8', '#c9b9a0'], banned: () => false, year, town: club === 'panathinaikos' ? 'ath' : 'tlv', seats: city.seats, door: level.hood!.door,
    home: homeAt(h)} as never)
  await new Promise(r => setTimeout(r, 50))
  // (a phone reads a thing on the way to it, rule life-only-what-is-due: he walks the whole town, so that every one of them stands)
  const cam = new THREE.PerspectiveCamera(), all = city.district.buildings.flatMap(b => b.p); for (let x = Math.min(...all.map(q => q.x)); x < Math.max(...all.map(q => q.x)) + 90; x += 90) for (let z = Math.min(...all.map(q => q.z)); z < Math.max(...all.map(q => q.z)) + 90; z += 90) { cam.position.set(x, 2, z); cam.updateMatrixWorld(); street.view(cam) }
  await new Promise(r => setTimeout(r, 50))
  const items = (n: string): Item[] => { let l: Item[] = []; scene.traverse(o => { if (o.name === n && o.userData.standing) l = (o.userData.standing as () => Item[])() }); return l }
  return {level, d: city.district, cars: items('fleet'), things: items('things')}
}
// (a pole's own size is its crossarm's, nine metres up: at the ground it is its post)
const foot = (i: Item): Foot => { const s = i.kind === 'pole' ? [0.3, 0.3] : STUDIO[i.kind]!.size, k = i.s ?? 1; return {x: i.x, z: i.z, ry: i.ry ?? 0, hw: s[0]! / 2 * k, hl: s[1]! / 2 * k} }

describe('LIFE · nothing stands in a wall', () => {
  for (const [club, years] of [['hapoel-tel-aviv', [1984, 1999]], ['panathinaikos', [1984, 2004]]] as const) for (const year of years) it(`${club} ${year}`, async () => {
    const {d, cars, things, level} = await dressed(club, year); expect(cars.length).toBeGreaterThan(200); expect(things.length).toBeGreaterThan(300)
    const city = level.hood!.city!, houses = wallsOf({...d, buildings: d.buildings.filter(b => standsIn(b, year))}, city.lots, homeAt(level.hood!.home)), say = (i: Item) => `${i.kind} ${i.x.toFixed(1)},${i.z.toFixed(1)}`
    expect([...cars, ...things].filter(i => inWall(houses, foot(i))).map(say)).toEqual([])
    // (the car being mended is worked on from the road)
    expect(things.filter(t => t.kind !== 'set-garage' && onRoad(d, t.x, t.z, 0)).map(say)).toEqual([])
    // a car at the kerb is on the road with all four corners (the ground's own car park is off it, on purpose)
    expect(cars.filter(c => onRoad(d, c.x, c.z, 0.5) && corners({...foot(c), hw: Math.min(0.9, foot(c).hw)}, -0.03).some(q => !onRoad(d, q.x, q.z, 0))).map(say)).toEqual([])
    // everybody the street opens with, and everybody with a name, stands on the pavement with his shoulders out of the wall
    const lot = (q: {x: number; z: number}) => city.lots.some(l => q.x > l.x0 - 0.5 && q.x < l.x1 + 0.5 && q.z > l.z0 - 0.5 && q.z < l.z1 + 0.5)
    const body = [...level.standers.filter(s => !s.sit && !s.work), ...level.hood!.people].filter(q => !lot(q))
    // (whoever is busy with something too: a woman wrote her list 40 cm out in the road by the kiosk, 23.12.2026)
    expect(level.standers.filter(q => !lot(q) && onRoad(d, q.x, q.z, 0)).map(q => `${q.x.toFixed(1)},${q.z.toFixed(1)}`)).toEqual([])
    expect(body.length).toBeGreaterThan(20); expect(body.filter(q => onRoad(d, q.x, q.z, 0) || inWall(d.buildings, {x: q.x, z: q.z, ry: 0, hw: 0.3, hl: 0.3})).map(q => `${q.x.toFixed(1)},${q.z.toFixed(1)}`)).toEqual([])
    // nothing through anything else: the kiosk's own goods stand against each other, and the mended car over its tools
    const all = [...cars, ...things], own = /kiosk|news|bottles|chairs|crates/, on: string[] = []
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i]!, b = all[j]!; if (Math.hypot(a.x - b.x, a.z - b.z) > 6 || own.test(a.kind) && own.test(b.kind) || [a, b].some(q => q.kind === 'set-garage') && [a, b].some(q => cars.includes(q))) continue
      if (overlap(corners(foot(a), -0.05), corners(foot(b), -0.05))) on.push(say(a) + ' + ' + say(b))
    }
    expect(on).toEqual([])
    // nor is anything set down on a tree
    const trunks = streetTrees(d, city.lots, club === 'panathinaikos' ? 'ath' : 'tlv'); expect(trunks.length).toBeGreaterThan(50)
    expect(all.flatMap(i => trunks.filter(t => Math.hypot(t.x - i.x, t.z - i.z) < 6 && overlap(corners(foot(i), -0.05), corners({x: t.x, z: t.z, ry: 0, hw: 0.13, hl: 0.13}))).map(t => `${say(i)} on a ${t.kind} ${t.x.toFixed(1)},${t.z.toFixed(1)}`))).toEqual([])
    // the family's car: at a real kerb by the door, whole on the road, and nothing else in its place
    const door = level.hood!.door!, car = homeCar(roadsOf(level, club))!, me: Foot = {x: car.x, z: car.z, ry: car.heading, hw: 0.95, hl: 2.32}
    expect(Math.hypot(car.x - door.x, car.z - door.z)).toBeLessThan(12); expect(inWall(houses, me, 0.2)).toBe(false); expect(corners(me, -0.1).every(q => onRoad(d, q.x, q.z, 0))).toBe(true)
    expect(all.filter(i => overlap(corners(foot(i)), corners(me))).map(say)).toEqual([])
  }, 60_000)
})

describe('LIFE · a street is as wide as it is all the way round its bends', () => {
  const under = (pos: number[], idx: number[], x: number, z: number) => { for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [pos[idx[i + k]! * 3]!, pos[idx[i + k]! * 3 + 2]!]) as [number[], number[], number[]], s = (p: number[], q: number[]) => (q[0]! - p[0]!) * (z - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!), d = [s(a, b), s(b, c), s(c, a)]; if (d.every(v => v >= -1e-6) || d.every(v => v <= 1e-6)) return true } return false }
  for (const club of ['hapoel-tel-aviv', 'panathinaikos'] as const) it(club, () => {
    const d = JSON.parse(fs.readFileSync(path.resolve('public/life/city', `${club}.json`), 'utf8')) as District, bare: string[] = []
    for (const s of d.streets) { if (s.road <= 0) continue
      const pos: number[] = [], idx: number[] = []; ribbon(s.p, s.road, 0.03, pos, [], idx)
      // every corner of the road's own edge, a hand in from the kerb, on both sides of every stretch
      for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.5) continue
        for (const t of [0.02, 0.5, 0.98]) for (const sd of [1, -1]) { const o = sd * (s.road / 2 - 0.1), x = a.x + (b.x - a.x) * t - (b.z - a.z) / L * o, z = a.z + (b.z - a.z) * t + (b.x - a.x) / L * o; if (!under(pos, idx, x, z)) bare.push(`${s.id} ${i} ${t}`) } }
      // the bend's own kerb stands on the edge, never on the road (one that would is not laid: district.ts)
      for (const q of bendKerb(s.p, s.road / 2 + 0.07, 1.4)) if (!onRoad(d, q.x + q.nx * 0.35, q.z + q.nz * 0.35, 0) && under(pos, idx, q.x, q.z)) bare.push(`${s.id} kerb`)
    }
    expect(bare).toEqual([])
  })
})

describe('LIFE · nobody stands inside another person', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos'] as const) for (const seed of [1, 7, 42, 1986]) it(`${club} seed ${seed}`, () => {
    const raw = JSON.parse(fs.readFileSync(path.resolve(`public/life/city/${club}.json`), 'utf8')) as District, L = cityLevel(hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1978} as never, seed), raw, seed), all = [...L.standers.filter(s => !s.sit && !(s as {hidden?: boolean}).hidden), ...L.hood!.people].map(p => ({x: p.x, z: p.z})), close: string[] = []
    all.forEach((a, i) => { for (const b of all.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 0.35) close.push(`${a.x.toFixed(2)},${a.z.toFixed(2)} · ${b.x.toFixed(2)},${b.z.toFixed(2)}`) })
    expect(close).toEqual([])
    // whoever can be spoken to stands where he is spoken to
    const cast = L.hood!.cast ?? []; expect(cast.length).toBeGreaterThan(0)
    for (const c of cast) expect(L.standers.some(s => Math.hypot(s.x - c.x, s.z - c.z) < 0.01), JSON.stringify(c).slice(0, 80)).toBe(true)
    // and each of the story's people is where his own solid body is
    for (const p of L.hood!.people) expect(L.standers.some(s => (s as {hidden?: boolean}).hidden && Math.hypot(s.x - p.x, s.z - p.z) < 0.01), p.id).toBe(true)
  }, 60_000)
})
