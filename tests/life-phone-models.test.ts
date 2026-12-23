import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {STUDIO} from '@/lib/life/rush-render/look/fleetCars'
import {sendCut} from '@/lib/life/rush-render/look/diet'
import {HELPER} from '@/lib/life/rush-render/look/packed'
import {loadModel, modelFile, setModelLoader} from '@/lib/life/rush-render/look/field'

/** LIFE · what a model costs a phone's card (owner, 23.12.2026: the street was closed two seconds after it opened, and what
 *  they see must be the level of the pictures sent to them). Packed pictures (KTX2) hold a 1024 in less than an unpacked 512 */
const ROOT = path.resolve('public'), CAST = path.join(ROOT, 'life/assets/cast')
type Gltf = {images?: {bufferView: number; mimeType: string}[]; bufferViews: {byteOffset?: number; byteLength: number}[]; accessors: {count: number}[]; meshes: unknown[]; materials?: {name?: string}[]; nodes: unknown[]}
const MARK = 'ab4b5458203230bb'
const read = (f: string) => { const b = fs.readFileSync(f), n = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + n)) as Gltf, at = 28 + n
  expect(b.length, f).toBe(b.readUInt32LE(8))
  return {g, pictures: (g.images ?? []).map(im => { const v = g.bufferViews[im.bufferView]!, o = at + (v.byteOffset ?? 0)
    // a KTX2 head: the mark, then type size, width, height ..., the number of mips, and how it is packed (1: the small form)
    expect(im.mimeType, f).toBe('image/ktx2'); expect(b.subarray(o, o + 8).toString('hex'), f).toBe(MARK)
    const w = b.readUInt32LE(o + 20), h = b.readUInt32LE(o + 24), mips = b.readUInt32LE(o + 40), small = b.readUInt32LE(o + 44) === 1
    expect(mips, f).toBeGreaterThan(5); expect([w % 4, h % 4], f).toEqual([0, 0])
    return {w, h, bytes: w * h * (small ? 0.5 : 1) * 4 / 3} })} }
const doc = (f: string) => { const b = fs.readFileSync(f); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as Gltf }
const same = (m: Gltf, d: Gltf, id: string) => { expect(m.accessors.map(a => a.count), id).toEqual(d.accessors.map(a => a.count)); expect(m.meshes, id).toEqual(d.meshes); expect(m.nodes, id).toEqual(d.nodes); expect(m.materials!.map(x => x.name), id).toEqual(d.materials!.map(x => x.name)) }
const MB = 1024 * 1024

describe('LIFE · a phone holds its pictures packed', () => {
  const ids = Object.values(STUDIO).map(t => t.path)
  it('every street model has a phone file: the same shape, its pictures packed and light on the card', () => {
    expect(ids.length).toBeGreaterThan(40)
    for (const id of ids) { const m = read(ROOT + modelFile(id, true)); same(m.g, doc(ROOT + modelFile(id, false)), id); expect(m.pictures.reduce((n, p) => n + p.bytes, 0), id).toBeLessThan(2.2 * MB) }
  })
  it('every person has one too, with his whole colour: no picture is unpacked, and nobody weighs more than five megabytes', () => {
    const all = fs.readdirSync(CAST).filter(f => f.endsWith('.glb') && !f.endsWith('-m.glb')); expect(all.length).toBeGreaterThan(100)
    for (const f of all) { const m = read(path.join(CAST, f.replace('.glb', '-m.glb'))); same(m.g, doc(path.join(CAST, f)), f); expect(m.pictures.reduce((n, p) => n + p.bytes, 0), f).toBeLessThan(5 * MB) }
    expect(Math.max(...read(path.join(CAST, 'look-hero-6-hi-m.glb')).pictures.map(p => p.w))).toBe(1024)
  }, 60_000)
  it('every room piece, pet and scanned piece has one too', () => {
    const all = ['props', 'pets', 'scans'].flatMap(d => (fs.readdirSync(path.join(ROOT, 'life', d), {recursive: true}) as string[]).map(f => path.join(ROOT, 'life', d, f))).filter(f => f.endsWith('.glb') && !f.endsWith('-m.glb')); expect(all.length).toBeGreaterThan(140)
    for (const f of all) same(read(f.replace('.glb', '-m.glb')).g, doc(f), f)
  }, 60_000)
  it('the picture that tells paint from chrome and glass is packed in the fine form, everywhere', () => {
    const all = ['assets/cast', 'studio', 'props', 'pets', 'scans'].flatMap(d => (fs.readdirSync(path.join(ROOT, 'life', d), {recursive: true}) as string[]).map(f => path.join(ROOT, 'life', d, f))).filter(f => f.endsWith('-m.glb'))
    const rough: string[] = []
    for (const f of all) {
      const b = fs.readFileSync(f), n = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + n)) as Gltf & {textures?: {extensions?: {KHR_texture_basisu?: {source: number}}}[]; materials?: {pbrMetallicRoughness?: {metallicRoughnessTexture?: {index: number}}}[]}
      for (const m of g.materials ?? []) { const t = m.pbrMetallicRoughness?.metallicRoughnessTexture; if (!t) continue
        const v = g.bufferViews[g.images![g.textures![t.index]!.extensions!.KHR_texture_basisu!.source]!.bufferView]!
        if (b.readUInt32LE(28 + n + (v.byteOffset ?? 0) + 44) === 1) rough.push(path.basename(f)) }
    }
    expect(rough).toEqual([])
  }, 60_000)
  it('what unpacks them is served beside them, and a packed picture is never drawn smaller', () => {
    for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) expect(fs.readFileSync(ROOT + HELPER + f).equals(fs.readFileSync('node_modules/three/examples/jsm/libs/basis/' + f)), f).toBe(true)
    const t = new THREE.CompressedTexture([], 1024, 1024), sent: number[] = []; expect(sendCut(t, 512, new WeakSet(), () => sent.push(1))).toBe(false); expect(sent).toEqual([1])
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
