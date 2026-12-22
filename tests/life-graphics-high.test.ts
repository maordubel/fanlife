import {afterEach, describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as THREE from 'three'
import sharp from 'sharp'
import {CAR_KINDS, HD_PX, hdTier, isHd, loadKit, setKitLoader, SHADOW_LAYER, type Kit, type KitPack} from '@/lib/life/rush-render/look/kit'
import {HD_WINDOW_REACH, kitBalconies, kitBus, kitParked, kitWindows} from '@/lib/life/rush-render/look/kitDress'
import {cityDetail} from '@/lib/life/rush-render/look/district'
import {pickQuality} from '@/lib/life/hood/bootPrefs'
import {isYellow} from '@/lib/isYellow'

/**
 * LIFE · the desk's high tier (owner, 22.12.2026: "why is the graphics level you make with Blender so low"): what ships,
 * what it costs, who fetches it, and that a phone's picture and download are what they were.
 */
type Manifest = {licence: string; thirdParty: string; sources: unknown[]; textureMax: number; tris: Record<string, number>; files: {file: string; bytes: number; sha256: string}[]}
const PACKS = {'vehicles-hd': path.resolve('public/life/vehicles-hd'), 'facade-hd': path.resolve('public/life/facades')} as const
const man = (dir: string) => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) as Manifest
const src = (f: string) => fs.readFileSync(path.resolve(f), 'utf8')

describe('LIFE · high tier: what ships', () => {
  for (const [pack, dir] of Object.entries(PACKS)) {
    it(`${pack}: our own work, listed file by file with bytes and hash, 2048 WebP, no yellow`, async () => {
      const m = man(dir)
      expect(m.thirdParty).toBe('none'); expect(m.sources).toEqual([]); expect(m.licence).toMatch(/generated from code in this repository/)
      const listed = new Set(m.files.map(f => f.file))
      for (const f of fs.readdirSync(dir)) if (f !== 'manifest.json') expect(listed.has(f), f).toBe(true)
      let total = 0
      for (const f of m.files) {
        const buf = fs.readFileSync(path.join(dir, f.file)); total += buf.length
        expect(buf.length, f.file).toBe(f.bytes)
        expect(crypto.createHash('sha256').update(buf).digest('hex'), f.file).toBe(f.sha256)
        if (f.file.endsWith('.webp')) {
          const meta = await sharp(buf).metadata()
          expect([meta.format, meta.width, meta.height], f.file).toEqual(['webp', HD_PX, HD_PX])
        }
      }
      // a desk's download for the whole tier stays under 3.5 MB a pack
      expect(total).toBeLessThan(3_500_000)
      const alb = m.files.find(f => /albedo-2048\.webp$/.test(f.file))!
      const {data, info} = await sharp(path.join(dir, alb.file)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let n = 0; for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) n++
      expect(n / (info.width * info.height)).toBeLessThan(0.0005)
    })
  }
  it('every vehicle at 10-15k triangles (buses to 18k), and an LOD1 at about half (lod-pipeline)', () => {
    const t = man(PACKS['vehicles-hd']).tris
    for (const k of [...CAR_KINDS, 'bus60', 'bus90', 'trolley']) {
      const a = t[`${k}_hd0`]!, b = t[`${k}_hd1`]!
      expect(a, k).toBeGreaterThanOrEqual(10_000); expect(a, k).toBeLessThanOrEqual(k.startsWith('bus') || k === 'trolley' ? 18_000 : 15_000)
      expect(b / a, k).toBeLessThan(0.55)
    }
  })
  it('the facade pieces: both towns\' windows and the White City balcony, each under 1.5k triangles', () => {
    const t = man(PACKS['facade-hd']).tris
    for (const k of ['window-tlv', 'window-ath', 'balcony-tlv']) { expect(t[`${k}_hd0`], k).toBeGreaterThan(300); expect(t[`${k}_hd0`], k).toBeLessThanOrEqual(1500) }
  })
})

describe('LIFE · high tier: who gets it', () => {
  afterEach(() => setKitLoader(null))
  it('only a desk in a pilot district; a phone never fetches a high-detail pack', async () => {
    expect(hdTier(false, 'hapoel-tel-aviv')).toBe(true); expect(hdTier(false, 'panathinaikos')).toBe(true)
    expect(hdTier(true, 'hapoel-tel-aviv')).toBe(false); expect(hdTier(false, 'other-club')).toBe(false)
    expect(isHd('vehicles-hd')).toBe(true); expect(isHd('vehicles')).toBe(false)
    let asked: KitPack[] = []
    setKitLoader(async p => { asked.push(p); return null })
    expect(await loadKit('vehicles-hd', true)).toBeNull(); expect(await loadKit('facade-hd', true)).toBeNull()
    expect(asked).toEqual([])
    asked = []
  })
  it('a desk opens high in a district too; a phone stays lite', () => {
    const q = (o: Partial<Parameters<typeof pickQuality>[0]>) => pickQuality({gpuDown: false, saved: null, asked: undefined, coarse: false, district: true, ...o})
    expect(q({})).toBe('high'); expect(q({coarse: true})).toBe('lite'); expect(q({gpuDown: true})).toBe('lite')
  })
  it('the stage: sharpness to 2x, the 2048 shadow, ambient occlusion and bloom only on the high tier; the phone unchanged', () => {
    const s = src('lib/life/rush-render/stage.ts')
    expect(s).toMatch(/const hiTier = pilotCity && hdTier\(lite, cityClub\)/)
    expect(s).toMatch(/realCity \? \(lite \? 1 : hiTier \? 2 : 1\.25\)/)
    expect(s).toMatch(/setScalar\(hiTier \? 2048 : realCity \? 1024 : 1536\)/)
    expect(s).toMatch(/const gtao = hiTier \? new GTAOPass/)
    expect(s).toMatch(/const bloom = lite \|\| \(pilotCity && !hiTier\) \? null/)
    // the governor sheds the occlusion first, with the edge smoothing
    expect(s).toMatch(/if \(gtao\) gtao\.enabled = n === 0/)
    expect(s).toMatch(/seats: level\.hood\.city\.seats, hd: hiTier, shade: phoneSun\}/)
    // the phone's sun: a pilot district only, hard PCF
    expect(s).toMatch(/const phoneSun = lite && pilotCity/)
  })
})

describe('LIFE · high tier: in the street', () => {
  afterEach(() => setKitLoader(null))
  const atlas = () => ({map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()})
  const kits = (hd: (n: string) => THREE.BufferGeometry | null) => setKitLoader(async p => ({pack: p, geometry: isHd(p) ? hd : () => new THREE.BoxGeometry(1.6, 1.4, 4).translate(0, 0.7, 0), atlas: atlas()} as Kit))
  const keep = <T,>(x: T) => x
  it('the near cars are the high-detail car in 32 m cells, the 460-triangle car past NEAR, the hd1 casting the shadow', async () => {
    const hd0 = new THREE.BoxGeometry(1.6, 1.4, 4, 8, 8, 8).translate(0, 0.7, 0), hd1 = new THREE.BoxGeometry(1.6, 1.4, 4, 2, 2, 2).translate(0, 0.7, 0)
    kits(n => (n.endsWith('_hd0') ? hd0 : n.endsWith('_hd1') ? hd1 : null))
    const G = new THREE.Group(), drawn = [new THREE.Mesh()]; G.add(...drawn)
    const cars = Array.from({length: 30}, (_, i) => ({p: {x: i * 6, y: 0.62, z: 3, ry: 0, sx: 1.72, sy: 0.62, sz: 4.1}, paint: '#2f4a6a'}))
    expect(await kitParked(G, {lite: false, year: 1995, keep, hd: true}, true, cars, drawn)).toBe(true)
    const ims = G.children.filter(o => o.name === 'district-parked' && o.layers.isEnabled(0)) as THREE.InstancedMesh[]
    expect(ims.length).toBeGreaterThan(3)   // 180 m of kerb in 32 m cells
    for (const im of ims) {
      expect(im.userData.lodNear).toBe(true); expect(im.userData.mid).toBe(true)
      const lo = im.userData.lod as THREE.InstancedMesh
      expect(lo.material).not.toBe(im.material)   // the far car reads its own 1024 atlas
      expect(lo.instanceMatrix).toBe(im.instanceMatrix)
    }
    const casters = G.children.filter(o => o.name === 'district-parked-shadow') as THREE.InstancedMesh[]
    expect(casters.length).toBe(ims.length); for (const c of casters) expect(c.layers.mask).toBe(1 << SHADOW_LAYER)
    // a phone in the same street parks the ordinary cars
    const P = new THREE.Group()
    expect(await kitParked(P, {lite: true, year: 1995, keep, hd: false}, true, cars, [])).toBe(true)
    expect(P.children.some(o => o.userData.lodNear)).toBe(false)
  })
  it('a missing high-detail kind leaves the ordinary cars', async () => {
    kits(() => null)
    const G = new THREE.Group()
    const cars = [{p: {x: 0, y: 0.62, z: 0}, paint: '#2f4a6a'}]
    expect(await kitParked(G, {lite: false, year: 1995, keep, hd: true}, true, cars, [])).toBe(true)
    expect(G.children.some(o => o.userData.lodNear)).toBe(false)
  })
  it('the bus is the high-detail bus on a desk on high', async () => {
    const hd0 = new THREE.BoxGeometry(2.5, 3, 11, 4, 4, 4)
    kits(n => (n.endsWith('_hd0') ? hd0 : null))
    const bus = new THREE.Group(); bus.add(new THREE.Mesh())
    expect(await kitBus(bus, {lite: false, year: 1995, keep, hd: true, town: 'tlv', body: '#ece6d8', stripe: '#8a8f99', night: false})).toBe(true)
    expect((bus.children[0] as THREE.InstancedMesh).geometry).toBe(hd0)
  })
  it('windows: a modelled surround over the panes, cut past its reach; balconies replace their boxes, a box past NEAR', async () => {
    const g = new THREE.BoxGeometry(1.4, 2, 0.2)
    kits(() => g)
    const G = new THREE.Group()
    const wins = Array.from({length: 60}, (_, i) => ({x: (i % 10) * 3, y: 3.7 + Math.floor(i / 10) * 3.1, z: 0, ry: 0}))
    expect(await kitWindows(G, {lite: false, keep, hd: true}, 'tlv', wins, '#e9e2d3')).toBe(true)
    const w = G.children.filter(o => o.name === 'district-window-hd') as THREE.InstancedMesh[]
    expect(w.length).toBeGreaterThan(0); for (const m of w) expect(m.userData.reach).toBe(HD_WINDOW_REACH)
    // the distance cut takes them by their own reach
    const cut = cityDetail(G, false); cut({x: 0, z: 0}); expect(w[0]!.layers.isEnabled(0)).toBe(true)
    cut({x: 2000, z: 2000}); expect(w.every(m => !m.layers.isEnabled(0))).toBe(true)
    // not on a phone, nor in a town without a piece
    expect(await kitWindows(new THREE.Group(), {lite: true, keep, hd: false}, 'tlv', wins, '#fff')).toBe(false)
    expect(await kitWindows(new THREE.Group(), {lite: false, keep, hd: true}, 'other', wins, '#fff')).toBe(false)
    const B = new THREE.Group(), boxes = [new THREE.Mesh()]; B.add(...boxes)
    expect(await kitBalconies(B, {lite: false, keep, hd: true}, [{x: 0, y: 3.2, z: 0.55, ry: 0, sx: 3.5, c: '#eee8dc'}], boxes)).toBe(true)
    expect(boxes[0]!.parent).toBeNull()
    const bal = B.children.find(o => o.name === 'district-balcony-hd' && o.layers.isEnabled(0)) as THREE.InstancedMesh
    expect(bal.userData.lodNear).toBe(true); expect((bal.userData.lod as THREE.InstancedMesh).geometry).toBeInstanceOf(THREE.BoxGeometry)
  })
  it('the district hands the tier down and keeps the phone\'s layout (no new random draws)', () => {
    const d = src('lib/life/rush-render/look/district.ts')
    expect(d).toMatch(/if \(x\.hd\) void kitWindows\(/)
    expect(d).toMatch(/const hdBal = !!x\.hd && x\.town === 'tlv'/)
  })
})
