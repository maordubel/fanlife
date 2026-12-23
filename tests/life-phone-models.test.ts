import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {STUDIO} from '@/lib/life/rush-render/look/fleetCars'
import {loadModel, modelFile, setModelLoader} from '@/lib/life/rush-render/look/field'
// @ts-expect-error a plain script, no types of its own
import {imageSize} from '../scripts/life/studio/check-models.mjs'

/** LIFE · what a street model costs a phone (owner's report, 23.12.2026: the street opened and was closed two seconds later) */
const ROOT = path.resolve('public')
type Gltf = {images?: {bufferView: number}[]; bufferViews: {byteOffset?: number; byteLength: number}[]; accessors: {count: number}[]; meshes: unknown[]}
const read = (f: string) => { const b = fs.readFileSync(f), n = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + n)) as Gltf, at = 28 + n
  expect(b.length, f).toBe(b.readUInt32LE(8))
  return {g, sides: (g.images ?? []).map(im => { const v = g.bufferViews[im.bufferView]!, o = at + (v.byteOffset ?? 0); return imageSize(b.subarray(o, o + v.byteLength)) as [number, number] })} }

describe('LIFE · a phone unpacks small pictures', () => {
  const ids = Object.values(STUDIO).map(t => t.path)
  it('every street model has a phone file: the same shape, no picture over 512', () => {
    expect(ids.length).toBeGreaterThan(40)
    for (const id of ids) {
      const m = read(ROOT + modelFile(id, true)), d = read(ROOT + modelFile(id, false))
      expect(m.sides.length, id).toBe(d.sides.length); expect(Math.max(...m.sides.flat()), id).toBeLessThanOrEqual(512)
      expect(m.g.accessors.map(a => a.count), id).toEqual(d.g.accessors.map(a => a.count)); expect(m.g.meshes, id).toEqual(d.g.meshes)
    }
  })
  it('the device says which file, never the caller: a phone asks for its own, a desk on the light picture for the desk\'s', async () => {
    const g = globalThis as unknown as Record<string, unknown>, was = g.matchMedia, asked: unknown[] = []
    try { for (const phone of [true, false]) { g.matchMedia = () => ({matches: phone}); setModelLoader(async (_p, ph) => { asked.push(ph); return null }); await loadModel('vehicles/beetle') } } finally { g.matchMedia = was; setModelLoader(null) }
    expect(asked).toEqual([true, false])
    for (const f of ['fleet.ts', 'things.ts']) expect(fs.readFileSync('lib/life/rush-render/look/' + f, 'utf8'), f).not.toMatch(/loadModel\([^)]*o\.lite/)
  })
  it('nothing in the street unpacks a picture for good: a browser cannot take a bitmap back', () => {
    const dir = path.resolve('lib/life/rush-render')
    const files = (fs.readdirSync(dir, {recursive: true}) as string[]).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    expect(files.filter(f => fs.readFileSync(path.join(dir, f), 'utf8').includes('createImageBitmap('))).toEqual([])
  })
})
