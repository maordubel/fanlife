/**
 * LIFE · the grounds' Blender kit (scripts/life/blender, look/groundKit.ts): what ships is CC0 and recorded, small enough
 * for a phone, the phone gets the light tier, a file that fails leaves the district's own look, and nothing baked into
 * Hapoel's ground is yellow (rule yellow-hapoel-only).
 */
import {existsSync, readFileSync, statSync} from 'node:fs'
import sharp from 'sharp'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {FACADE_REPEAT, GROUND_KIT, ROOF_V, facadeKit, kitModel, kitModelFiles, kitSurface, kitSurfaceFiles, type KitTexLoad} from '@/lib/life/rush-render/look/groundKit'
import {isYellow} from '@/lib/isYellow'

const pub = (url: string) => 'public' + url
const keep = <T extends {dispose(): void}>(x: T) => x
const surfaces = GROUND_KIT.assets.filter(a => a.kind === 'surface')
const files = GROUND_KIT.assets.flatMap(a => Object.values(a.files).flatMap(f => Object.entries(f).filter(([k]) => k === 'map' || k === 'normal' || k === 'model').map(([, v]) => v as string)))

describe('the kit manifest', () => {
  it('holds the four facade walls, the four ground surfaces and the floodlight head', () => {
    expect(surfaces.map(a => a.id).sort()).toEqual(['ath-wall', 'ath-wall-old', 'bloom-frame', 'bloom-skin', 'leoforos-wall', 'terrace-soffit', 'tlv-wall', 'tlv-wall-old'])
    expect(GROUND_KIT.assets.some(a => a.id === 'floodlight-head' && a.kind === 'model')).toBe(true)
  })
  it('every source is CC0, from ambientCG, with its page recorded, and every asset names only recorded sources', () => {
    expect(GROUND_KIT.sources.length).toBeGreaterThan(0)
    for (const s of GROUND_KIT.sources) {
      expect(s.licence).toBe('CC0 1.0')
      expect(s.licenceUrl).toBe('https://creativecommons.org/publicdomain/zero/1.0/')
      expect(s.url).toBe(`https://ambientcg.com/view?id=${s.id}`)
    }
    const ids = new Set(GROUND_KIT.sources.map(s => s.id))
    for (const a of GROUND_KIT.assets) for (const s of a.sources) expect(ids.has(s)).toBe(true)
  })
  it('every file exists, its recorded size is its size, and the kit stays small', () => {
    let desk = 0, lite = 0
    for (const a of GROUND_KIT.assets) for (const [tier, f] of Object.entries(a.files)) {
      const real = Object.entries(f).filter(([k]) => k === 'map' || k === 'normal' || k === 'model').reduce((n, [, v]) => { expect(existsSync(pub(v as string))).toBe(true); return n + statSync(pub(v as string)).size }, 0)
      expect(f.bytes).toBe(real)
      if (tier === 'desk') desk += real; else lite += real
    }
    expect(desk).toBeLessThan(4_500_000)
    expect(lite).toBeLessThan(1_200_000)
    expect(files.every(f => f.startsWith('/life/blender/ground/'))).toBe(true)
  })
  it('textures are WebP, square, 1024 px at most on the desk and 512 on the phone', async () => {
    for (const a of surfaces) for (const [tier, f] of Object.entries(a.files)) {
      for (const url of [f.map, f.normal] as string[]) {
        const m = await sharp(pub(url)).metadata()
        expect(m.format).toBe('webp')
        expect(m.width).toBe(m.height)
        expect(m.width).toBe(tier === 'lite' ? 512 : 1024)
      }
    }
  })
  it('the phone head is lighter than the desk one, both a few hundred triangles at most', () => {
    const desk = kitModelFiles('floodlight-head', false)!, lite = kitModelFiles('floodlight-head', true)!
    expect(lite.triangles).toBeLessThan(desk.triangles)
    expect(desk.triangles).toBeLessThanOrEqual(700)
    expect(lite.triangles).toBeLessThanOrEqual(150)
  })
})

describe('the tier a device gets', () => {
  it('lite fetches the 512 px textures and the LOD1 head', () => {
    for (const a of surfaces) {
      expect(kitSurfaceFiles(a.id, true)!.px).toBe(512)
      expect(kitSurfaceFiles(a.id, false)!.px).toBe(1024)
    }
    expect(kitModelFiles('floodlight-head', true)!.model).toMatch(/lod1\.glb$/)
    expect(kitModelFiles('floodlight-head', false)!.model).toMatch(/lod0\.glb$/)
  })
  it('an unknown asset is no asset', () => {
    expect(kitSurfaceFiles('nope', false)).toBeNull()
    expect(kitModelFiles('bloom-skin', false)).toBeNull()
  })
})

describe("the facade kit on the street's walls", () => {
  it("each town's wall, fresh and weathered, is in the kit", () => {
    for (const town of ['tlv', 'ath'] as const) for (const old of [false, true]) expect(kitSurfaceFiles(facadeKit(town, old), true)).not.toBeNull()
  })
  it("the baked slab bands sit on the game's storey lines (3.1 m) and the roof reads plain plaster", () => {
    // the district's walls: uv = metres / 4; the kit's tile is two storeys of 3.1 m
    const v = (metres: number) => metres / 4 * FACADE_REPEAT[1]
    expect(v(3.1)).toBeCloseTo(0.5, 6)
    expect(v(6.2)).toBeCloseTo(1, 6)
    expect(FACADE_REPEAT[0]).toBeCloseTo(0.5, 6) // a 4 m bay is half the tile across
    const roof = ROOF_V * FACADE_REPEAT[1]
    expect(roof).toBeGreaterThan(0.16) // over the sill course (0.92 m of 6.2)
    expect(roof).toBeLessThan(0.35)    // under the lowest unit (2.2 m of 6.2)
  })
})

describe('a file that fails leaves the drawn look', () => {
  const drawn = () => { const map = new THREE.Texture(); return {map, mat: new THREE.MeshStandardMaterial({map, color: '#f1efea'})} }
  it('a texture that never arrives changes nothing', () => {
    const {map, mat} = drawn(), fail: KitTexLoad = (_u, _ok, no) => { no(); return new THREE.Texture() }
    expect(kitSurface(mat, 'bloom-skin', {lite: false, keep, load: fail})).toBe(true)
    expect(mat.map).toBe(map)
    expect(mat.normalMap).toBeNull()
  })
  it('a texture that arrives takes over, tiled, coloured as colour and the normal as data', () => {
    const {mat} = drawn(), seen: string[] = []
    const ok: KitTexLoad = (u, yes) => { seen.push(u); const t = new THREE.Texture(); yes(t); return t }
    kitSurface(mat, 'terrace-soffit', {lite: true, keep, load: ok})
    expect(seen).toEqual([kitSurfaceFiles('terrace-soffit', true)!.map, kitSurfaceFiles('terrace-soffit', true)!.normal])
    expect(mat.map!.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(mat.normalMap!.colorSpace).toBe(THREE.NoColorSpace)
    expect(mat.map!.wrapS).toBe(THREE.RepeatWrapping)
    expect(mat.userData.groundKit).toBe('terrace-soffit')
  })
  it('a model that never arrives leaves the boxes; one that arrives takes their place in the same draw', async () => {
    const box = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial()
    const im = new THREE.InstancedMesh(box, mat, 4)
    expect(await kitModel([im], 'floodlight-head', {lite: true, keep, load: async () => null})).toBe(false)
    expect(im.geometry).toBe(box)
    expect(await kitModel([im], 'floodlight-head', {lite: true, keep, load: async () => { throw new Error('offline') }})).toBe(false)
    expect(im.geometry).toBe(box)
    const head = new THREE.BoxGeometry(1, 1, 1); head.setAttribute('color', new THREE.Float32BufferAttribute(new Array(head.getAttribute('position').count * 3).fill(1), 3))
    expect(await kitModel([im], 'floodlight-head', {lite: true, keep, load: async () => head})).toBe(true)
    expect(im.geometry).toBe(head)
    expect(mat.vertexColors).toBe(true)
    expect(im.count).toBe(4)
  })
  it('the real GLB heads carry their lamp/frame split in vertex colour', () => {
    for (const lite of [false, true]) {
      const b = readFileSync(pub(kitModelFiles('floodlight-head', lite)!.model)), n = b.readUInt32LE(12)
      const j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')) as {meshes: {primitives: {attributes: Record<string, number>}[]}[]}
      expect(j.meshes[0]!.primitives[0]!.attributes.COLOR_0).toBeTypeOf('number')
    }
  })
})

describe('no yellow baked into a ground (rule yellow-hapoel-only)', () => {
  it('no surface texture has more than a trace of yellow pixels', async () => {
    for (const a of surfaces) {
      const {data, info} = await sharp(pub(kitSurfaceFiles(a.id, true)!.map)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let y = 0
      for (let i = 0; i < data.length; i += info.channels) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) y++
      expect(y / (info.width * info.height), a.id).toBeLessThan(0.002)
    }
  })
  it('the district hooks the kit only at the ground, never at a colour', () => {
    const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
    const calls = src.match(/kitSurface\([^)]*\)/g) ?? []
    expect(calls.length).toBe(4)
    // the facade kit only where its town is: Tel Aviv's wall in Tel Aviv, Athens' in Athens, nothing for another town
    expect(src).toMatch(/if \(x\.town !== 'other'\) kitSurface\(material, facadeKit\(x\.town,/)
    expect(src).toMatch(/kitModel\(batch\([^\n]*'district-ground-floodlights'\), 'floodlight-head'/)
  })
})
