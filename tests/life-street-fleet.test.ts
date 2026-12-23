import {afterEach, describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import sharp from 'sharp'
import {createField, modelOf, setModelLoader, type Raw} from '@/lib/life/rush-render/look/field'
import {createFleet, fleetFor, pickCar, plateRow} from '@/lib/life/rush-render/look/fleet'
import {BUSES, FLEET, STUDIO, busOf} from '@/lib/life/rush-render/look/fleetCars'
import {createThings, thingFor, type ThingUse} from '@/lib/life/rush-render/look/things'
import {isYellow, isYellowHex} from '@/lib/isYellow'

/** LIFE · the street's real cars and things (look/field.ts, fleet.ts, things.ts; public/life/studio): what a year parks,
 *  that nothing goes over its triangles, that the drawn ones stay when a model does not arrive, and the colour rules. */
const DIR = path.resolve('public/life/studio'), keep = <T,>(x: T) => x
const raw = (): Raw => ({lods: [40, 20, 8].map(n => new THREE.SphereGeometry(1, n, n)), source: null})
const cam = (x = 0, z = 0) => { const c = new THREE.PerspectiveCamera(60, 1, 0.1, 500); c.position.set(x, 1.6, z); c.lookAt(x, 1, z - 10); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c }
const USES: ThingUse[] = ['bicycle', 'moped', 'bin', 'dumpster', 'bench', 'payphone', 'stop', 'pole', 'chairs', 'crates', 'fruit', 'bottles', 'plants', 'scarves', 'cat', 'rack', 'shelf', 'papers', 'cafe', 'tavli', 'garage', 'home', 'school', 'tyres', 'rings', 'market', 'domino', 'goal', 'building']
afterEach(() => setModelLoader(null))

describe('LIFE · the fleet by year', () => {
  it('has ten cars and more, and every year from 1950 to 2026 has a mix and a bus of its own', () => {
    expect(FLEET.length).toBeGreaterThanOrEqual(10); expect(BUSES.length).toBeGreaterThanOrEqual(3)
    for (let y = 1950; y <= 2026; y++) for (const town of ['tlv', 'ath'] as const) { const m = fleetFor(y, town, true); expect(m.length, `${y} ${town}`).toBeGreaterThanOrEqual(2); expect(m.length).toBeLessThanOrEqual(4); expect(busOf(y), String(y)).toBeTruthy() }
    expect(fleetFor(2020, 'tlv', false).some(c => c.id === 'beetle')).toBe(false)
  })
  it('parks the same car at the same place, and never one beside its twin', () => {
    const mix = fleetFor(1985, 'tlv', false); let before: {id: string; paint: string} | undefined
    for (let i = 0; i < 60; i++) { const a = pickCar(mix, i * 6.2, 4, before); expect(pickCar(mix, i * 6.2, 4, before)).toEqual(a); if (before) expect(a.car.id === before.id && a.paint === before.paint).toBe(false); before = {id: a.car.id, paint: a.paint} }
  })
  it('the plates follow the year and the town', () => {
    expect(plateRow(1972, 'tlv', 5)).toBeLessThan(2); expect(plateRow(1999, 'tlv', 5)).toBeGreaterThanOrEqual(2); expect(plateRow(1999, 'tlv', 5)).toBeLessThan(7); expect(plateRow(1990, 'ath', 3)).toBeGreaterThanOrEqual(7)
  })
})

describe('LIFE · the field', () => {
  it('gives the nearest its full shape and keeps the whole inside its triangles', () => {
    const f = createField({name: 't', lite: true, budget: 9000, reach: [10, 40, 200], contact: true}, keep), r = raw()
    f.add(modelOf('a', r, new THREE.MeshStandardMaterial())); f.put(Array.from({length: 30}, (_, i) => ({kind: 'a', x: 0, z: -4 - i * 5})))
    f.update(cam()); expect(f.seen[0]!.level).toBe(0); expect(f.seen[f.seen.length - 1]!.level).toBe(2); expect(f.tris).toBeLessThanOrEqual(9000)
    expect(f.group.children.filter(o => o.visible).length).toBeLessThanOrEqual(4)
    f.update(cam(0, -400), true); expect(f.seen.length).toBe(0); expect(f.group.children.every(o => !o.visible)).toBe(true)
  })
  it('a moving thing that is off, or a day thing on another day, is not drawn', () => {
    const f = createField({name: 't', lite: true, budget: 9000, reach: [10, 40, 200]}, keep), day = {on: false}
    f.add(modelOf('a', raw(), new THREE.MeshStandardMaterial())); f.put([{kind: 'a', x: 0, z: -5, when: day}]); f.moving.push({kind: 'a', x: 0, z: -8, off: true})
    f.update(cam()); expect(f.seen.length).toBe(0); day.on = true; f.update(cam()); expect(f.seen.length).toBe(1)
  })
})

describe('LIFE · when a model does not arrive', () => {
  const o = {parent: new THREE.Group(), lite: true, year: 1986, town: 'tlv' as const, banned: () => false}
  it('the drawn cars and things stay; when they all arrive the drawn ones leave', async () => {
    for (const ok of [false, true]) {
      setModelLoader(async () => (ok ? raw() : null))
      const drawn = new THREE.Mesh(), stand = new THREE.Mesh(), G = new THREE.Group(); G.add(drawn, stand)
      expect(await createFleet(o, keep).park([{x: 0, z: 0, ry: 0}], [drawn])).toBe(ok); expect(!drawn.parent).toBe(ok)
      expect(await createThings(o, keep).stand('bin', [{x: 0, z: 0}], [stand])).toBe(ok); expect(!stand.parent).toBe(ok)
    }
  })
  it('a district taken down before they arrive is left alone', async () => {
    setModelLoader(async () => raw()); const drawn = new THREE.Mesh(), G = new THREE.Group(); G.add(drawn)
    expect(await createFleet({...o, gone: () => true}, keep).park([{x: 0, z: 0, ry: 0}], [drawn])).toBe(false); expect(drawn.parent).toBe(G)
  })
})

describe('LIFE · what ships', () => {
  it('every model the street asks for is there with its lighter shapes, at three levels', () => {
    const ids = new Set([...FLEET, ...BUSES].map(c => c.id)); for (const u of USES) for (const y of [1960, 1986, 1999, 2010]) for (const t of ['tlv', 'ath'] as const) for (const k of thingFor(u, y, t, false)) ids.add(k)
    for (const id of ids) { const t = STUDIO[id]; expect(t, id).toBeTruthy(); for (const f of ['.glb', '-lod1.glb']) expect(fs.existsSync(path.join(DIR, t!.path + f)), t!.path + f).toBe(true); expect(t!.tris.length, id).toBe(3); expect(t!.tris[1]!, id).toBeLessThanOrEqual(t!.tris[0]! / 4 + 1100) }
  })
  it('no paint is yellow, and no map carries more yellow than the rule allows a street (0.6 % on a thing, none in a paint)', async () => {
    for (const [id, t] of Object.entries(STUDIO)) {
      for (const p of t.paints ?? []) expect(isYellowHex(p), id + p).toBe(false)
      const b = fs.readFileSync(path.join(DIR, t.path + '.glb')), n = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + n)), v = g.bufferViews[g.images[0].bufferView]
      const {data} = await sharp(b.subarray(28 + n + v.byteOffset, 28 + n + v.byteOffset + v.byteLength)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let y = 0; for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) y++
      expect(y / (data.length / 3), id).toBeLessThan(0.006)
    }
  }, 120_000)
  it('every shape carries its places on the map as they are: packed ones draw as one flat dark colour (seen in the game, 22.12.2026)', () => {
    for (const t of Object.values(STUDIO)) for (const f of ['.glb', '-lod1.glb']) {
      const b = fs.readFileSync(path.join(DIR, t.path + f)), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as {meshes: {primitives: {attributes: Record<string, number>}[]}[]; accessors: {componentType: number}[]}
      for (const m of g.meshes) for (const p of m.primitives) expect(g.accessors[p.attributes.TEXCOORD_0!]!.componentType, t.path + f).toBe(5126)
    }
  })
})
