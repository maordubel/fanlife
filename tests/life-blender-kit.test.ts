/**
 * LIFE · the Blender kit (scripts/life/blender, look/groundKit.ts): the facade kit and the grounds. What ships is CC0
 * and recorded, small enough for a phone, the phone gets the light tier, a file that fails leaves the district's own
 * look, the walls vary by building, the units hang only beside real windows, the roofs read plain plaster, and nothing
 * baked into Hapoel's town is yellow (rule yellow-hapoel-only).
 */
import {existsSync, readFileSync, statSync} from 'node:fs'
import sharp from 'sharp'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {FACADE_REPEAT, FACADE_TILE, GROUND_KIT, ROOF_UV, facadeKit, facadeOffset, eraAirCon, facadeUnits, kitModel, kitModelFiles, kitSurface, kitSurfaceFiles, splitRate, unitPlaces, type KitTexLoad} from '@/lib/life/rush-render/look/groundKit'
import {isYellow} from '@/lib/isYellow'

const pub = (url: string) => 'public' + url
const keep = <T extends {dispose(): void}>(x: T) => x
const surfaces = GROUND_KIT.assets.filter(a => a.kind === 'surface')
const FILE_KEYS = ['map', 'normal', 'model']
const urls = (f: object) => Object.entries(f).filter(([k]) => FILE_KEYS.includes(k)).map(([, v]) => v as string)
const files = GROUND_KIT.assets.flatMap(a => Object.values(a.files).flatMap(urls))
const WALLS = ['tlv-wall', 'tlv-wall-old', 'ath-wall', 'ath-wall-old']

describe('the kit manifest', () => {
  it('holds the facade walls and their units, the four ground surfaces and the floodlight head', () => {
    expect(surfaces.map(a => a.id).sort()).toEqual(['ac-unit', 'ath-wall', 'ath-wall-old', 'bloom-frame', 'bloom-skin', 'leoforos-wall', 'terrace-soffit', 'tlv-wall', 'tlv-wall-old'])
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
    for (const a of GROUND_KIT.assets) for (const f of Object.values(a.files)) {
      const real = urls(f).reduce((n, u) => { expect(existsSync(pub(u))).toBe(true); return n + statSync(pub(u)).size }, 0)
      expect(f.bytes).toBe(real)
    }
    const unique = [...new Set(files)].reduce((n, u) => n + statSync(pub(u)).size, 0)
    expect(unique).toBeLessThan(5_000_000)
    expect(files.every(f => f.startsWith('/life/blender/ground/'))).toBe(true)
  })
  it('a byte-identical file is shipped once (the weathered walls share their fresh twin\'s normal map)', () => {
    for (const town of ['tlv', 'ath'] as const) for (const lite of [false, true])
      expect(kitSurfaceFiles(facadeKit(town, true), lite)!.normal).toBe(kitSurfaceFiles(facadeKit(town, false), lite)!.normal)
  })
  it('textures are WebP, square, at the recorded size, never over 1024 px, the phone smaller than the desk', async () => {
    for (const a of surfaces) {
      expect(a.files.lite.px).toBeLessThan(a.files.desk.px)
      for (const f of Object.values(a.files)) for (const url of [f.map, f.normal] as string[]) {
        const m = await sharp(pub(url)).metadata()
        expect(m.format).toBe('webp')
        expect(m.width).toBe(m.height)
        expect(m.width).toBe(f.px)
        expect(m.width).toBeLessThanOrEqual(1024)
      }
    }
  })
  it('the phone head costs what the box it replaces cost; the desk head a few hundred triangles', () => {
    expect(kitModelFiles('floodlight-head', true)!.triangles).toBe(12)
    expect(kitModelFiles('floodlight-head', false)!.triangles).toBeLessThanOrEqual(700)
  })
})

describe('the tier a device gets', () => {
  it('lite fetches the smaller textures, the coarse Bloomfield skin and the LOD1 head', () => {
    for (const a of surfaces) expect(kitSurfaceFiles(a.id, true)!.px).toBeLessThan(kitSurfaceFiles(a.id, false)!.px)
    expect(kitSurfaceFiles('bloom-skin', true)!.px).toBe(512)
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
  it("the baked slab bands sit on the game's storey lines (3.1 m), whatever storey a building starts on", () => {
    const v = (metres: number) => metres / 4 * FACADE_REPEAT[1]
    expect(v(3.1)).toBeCloseTo(0.5, 6)
    expect(v(6.2)).toBeCloseTo(1, 6)
    expect(FACADE_REPEAT[0] * FACADE_TILE[0] / 4).toBeCloseTo(1, 6) // four 4 m bays to the tile
    for (let id = 1; id < 300; id++) {
      const [du, dv] = facadeOffset(id)
      expect(Number.isInteger(du)).toBe(true) // a whole bay across
      expect((dv * FACADE_REPEAT[1] * 2) % 1).toBeCloseTo(0, 6) // a whole storey up
    }
  })
  it('the buildings of a street start at eight different places in the tile, the same each time', () => {
    const seen = new Set<string>()
    for (let id = 1; id < 200; id++) { const o = facadeOffset(id); expect(facadeOffset(id)).toEqual(o); seen.add(o.join()) }
    expect(seen.size).toBe(8)
  })
  it('the roof reads a plain patch of every wall: no pipe, column, edge or stain round its texel', async () => {
    const [u, v] = [ROOF_UV[0] * FACADE_REPEAT[0], ROOF_UV[1] * FACADE_REPEAT[1]]
    for (const id of WALLS) {
      const {data, info} = await sharp(pub(kitSurfaceFiles(id, false)!.map)).removeAlpha().greyscale().raw().toBuffer({resolveWithObject: true})
      // ± 0.5 m along the wall and ± 0.25 m up round the texel (textures are stored top row first)
      const cx = Math.round(u * info.width), cy = Math.round((1 - v) * info.height), rx = Math.round(0.5 / FACADE_TILE[0] * info.width), ry = Math.round(0.25 / FACADE_TILE[1] * info.height)
      const px: number[] = []
      for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) px.push(data[y * info.width + x]!)
      const mean = px.reduce((a, b) => a + b, 0) / px.length
      expect(Math.max(...px.map(p => Math.abs(p - mean))), id).toBeLessThan(40)
      expect(Math.sqrt(px.reduce((a, p) => a + (p - mean) ** 2, 0) / px.length), id).toBeLessThan(9)
    }
  })
})

describe('the split units hang beside real windows', () => {
  const wall = (n: number, storeys: number) => Array.from({length: n * storeys}, (_, i) => ({x: (i % n) * 2.7, y: Math.floor(i / n) * 3.1 + 0.6, z: 0, ry: 0}))
  it('none on a blank wall, none on the ground floor', () => {
    expect(unitPlaces([], false)).toEqual([])
    expect(unitPlaces(wall(40, 1), false)).toEqual([])
  })
  it('about one window in five, each just beside its window, the same street the same each time, capped on the phone', () => {
    const wins = wall(60, 6), at = unitPlaces(wins, false)
    expect(at.length / wins.filter(w => w.y > 2.5).length).toBeGreaterThan(0.1)
    expect(at.length / wins.filter(w => w.y > 2.5).length).toBeLessThan(0.3)
    expect(unitPlaces(wins, false)).toEqual(at)
    for (const p of at) expect(Math.min(...wins.map(w => Math.hypot(w.x - p.x, w.z - p.z) + Math.abs(w.y - p.y)))).toBeLessThan(1.6)
    expect(unitPlaces(wall(200, 12), true).length).toBeLessThanOrEqual(300)
  })
  it('one instanced box for the whole street; its front waits for the baked unit, a plain box until then', () => {
    const fail: KitTexLoad = (_u, _ok, no) => { no(); return new THREE.Texture() }
    const im = facadeUnits(wall(60, 6), {lite: true, keep, load: fail})!
    expect(im).toBeInstanceOf(THREE.InstancedMesh)
    expect(im.count).toBe(unitPlaces(wall(60, 6), true).length)
    expect((im.material as THREE.MeshStandardMaterial).map).toBeNull()
    expect(facadeUnits([], {lite: true, keep, load: fail})).toBeNull()
  })
  it('as many as the street\'s years had: none before 1995 (era.ts ac-split), rare to 1999, one in five after 2005', () => {
    for (const y of [1966, 1978, 1986, 1994]) expect(splitRate(y), String(y)).toBe(0)
    expect(splitRate(1997)).toBeGreaterThan(0); expect(splitRate(1997)).toBeLessThanOrEqual(0.06)
    expect(splitRate(2002)).toBeGreaterThan(splitRate(1997))
    expect(splitRate(2010)).toBeCloseTo(0.2, 2)
    const wins = wall(60, 6), fail: KitTexLoad = (_u, _ok, no) => { no(); return new THREE.Texture() }
    expect(unitPlaces(wins, false, splitRate(1986))).toEqual([])
    expect(facadeUnits(wins, {lite: false, keep, load: fail, rate: splitRate(1986)})).toBeNull()
    expect(unitPlaces(wins, false, splitRate(1997)).length).toBeLessThan(unitPlaces(wins, false, splitRate(2010)).length / 2)
  })
  it("the district's box units follow the same table, and the split condenser piece only in the split's years", () => {
    const boxes = Array.from({length: 400}, (_, i) => ({x: i * 1.7, y: 6, z: 0}))
    const at = (y: number) => eraAirCon(boxes, y)
    expect(at(1966).here).toEqual([]); expect(at(1966).piece).toBe(false)
    // the window box years: a few boxes, never the split condenser over them
    for (const y of [1978, 1986, 1994]) { expect(at(y).piece, String(y)).toBe(false); expect(at(y).here.length, String(y)).toBeLessThan(boxes.length * 0.35) }
    expect(at(1986).here.length).toBeGreaterThan(0)
    expect(at(1986).here.length).toBeLessThan(at(2010).here.length)
    for (const y of [1995, 2005, 2021]) expect(at(y).piece, String(y)).toBe(true)
    expect(at(2010).here.length).toBe(boxes.length)
    // the same street the same each time
    expect(at(1999).here).toEqual(at(1999).here)
  })
})

describe('a file that fails leaves the drawn look', () => {
  const drawn = () => { const map = new THREE.Texture(); return {map, mat: new THREE.MeshStandardMaterial({map, color: '#f1efea'})} }
  it('a texture that never arrives changes nothing', async () => {
    const {map, mat} = drawn(), fail: KitTexLoad = (_u, _ok, no) => { no(); return new THREE.Texture() }
    expect(await kitSurface(mat, 'bloom-skin', {lite: false, keep, load: fail})).toBe(false)
    expect(mat.map).toBe(map)
    expect(mat.normalMap).toBeNull()
  })
  it('a texture that arrives takes over, tiled, coloured as colour and the normal as data', async () => {
    const {mat} = drawn(), seen: string[] = []
    const ok: KitTexLoad = (u, yes) => { seen.push(u); const t = new THREE.Texture(); yes(t); return t }
    expect(await kitSurface(mat, 'terrace-soffit', {lite: true, keep, load: ok, repeat: [0.25, 0.5]})).toBe(true)
    expect(seen).toEqual([kitSurfaceFiles('terrace-soffit', true)!.map, kitSurfaceFiles('terrace-soffit', true)!.normal])
    expect(mat.map!.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(mat.normalMap!.colorSpace).toBe(THREE.NoColorSpace)
    expect(mat.map!.wrapS).toBe(THREE.RepeatWrapping)
    expect([mat.map!.repeat.x, mat.map!.repeat.y]).toEqual([0.25, 0.5])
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
  it('a model that arrives after the district has gone is freed, never kept', async () => {
    const box = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), 2)
    const head = new THREE.BoxGeometry(1, 1, 1), kept: unknown[] = []
    let freed = false; head.addEventListener('dispose', () => { freed = true })
    expect(await kitModel([im], 'floodlight-head', {lite: true, keep: x => { kept.push(x); return x }, load: async () => head, alive: () => false})).toBe(false)
    expect(im.geometry).toBe(box)
    expect(kept).toEqual([])
    expect(freed).toBe(true)
  })
  it('the real GLB heads carry their lamp/frame split in vertex colour', () => {
    for (const lite of [false, true]) {
      const b = readFileSync(pub(kitModelFiles('floodlight-head', lite)!.model)), n = b.readUInt32LE(12)
      const j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')) as {meshes: {primitives: {attributes: Record<string, number>}[]}[]}
      expect(j.meshes[0]!.primitives[0]!.attributes.COLOR_0).toBeTypeOf('number')
    }
  })
})

describe('no yellow baked into a wall or a ground (rule yellow-hapoel-only)', () => {
  it('no surface texture has more than a trace of yellow pixels', async () => {
    for (const a of surfaces) {
      const {data, info} = await sharp(pub(kitSurfaceFiles(a.id, true)!.map)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let y = 0
      for (let i = 0; i < data.length; i += info.channels) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) y++
      expect(y / (info.width * info.height), a.id).toBeLessThan(0.002)
    }
  })
  it('the district hooks the kit only at materials and UVs, never at a colour', () => {
    const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
    expect((src.match(/kitSurface\(/g) ?? []).length).toBe(4)
    // the facade kit only where its town is: Tel Aviv's wall in Tel Aviv, Athens' in Athens, nothing for another town
    expect(src).toMatch(/if \(x\.town !== 'other'\) \{\n\s*void kitSurface\(material, facadeKit\(x\.town,/)
    expect(src).toMatch(/kitModel\(batch\([^\n]*'district-ground-floodlights'\), 'floodlight-head'/)
    expect(src).toContain('uv.push(ROOF_UV[0], ROOF_UV[1])')
  })
})
