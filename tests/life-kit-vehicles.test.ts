import {describe, expect, it, afterEach} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as THREE from 'three'
import sharp from 'sharp'
import {CAR_KINDS, atlasPx, busKind, carLength, carMix, lampKind, loadKit, lod, setKitLoader, SHADOW_LAYER, trafficCar, type Kit} from '@/lib/life/rush-render/look/kit'
import {kitBus, kitKiosks, kitLamps, kitParked, kitShelters} from '@/lib/life/rush-render/look/kitDress'
import {carPaints, cityDetail, fateOf} from '@/lib/life/rush-render/look/district'
import {isYellow, isYellowHex} from '@/lib/isYellow'

/**
 * LIFE · the Blender vehicles and kerb pieces (scripts/life/blender/vehicles, public/life/vehicles): what ships, what it
 * costs, where it stands, and that the street stays drawn when it does not arrive.
 */
const DIR = path.resolve('public/life/vehicles')
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')) as {licence: string; thirdParty: string; sources: unknown[]; tris: Record<string, number>; files: {file: string; bytes: number; sha256: string}[]}

/** a GLB's JSON chunk: node names and each node's POSITION bounds (positions are written unquantised: metres) */
function glbBounds(file: string): Map<string, {min: number[]; max: number[]}> {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + len).toString('utf8'))
  const out = new Map<string, {min: number[]; max: number[]}>()
  for (const n of json.nodes ?? []) {
    if (n.mesh == null) continue
    const acc = json.accessors[json.meshes[n.mesh].primitives[0].attributes.POSITION]
    out.set(n.name, {min: acc.min, max: acc.max})
  }
  return out
}
const V = glbBounds(path.join(DIR, 'vehicles.glb')), P = glbBounds(path.join(DIR, 'props.glb'))

describe('LIFE · the Blender pieces: what ships', () => {
  it('is our own work, listed file by file with its bytes and hash, under the size caps', () => {
    expect(manifest.thirdParty).toBe('none')
    expect(manifest.licence).toMatch(/generated from code in this repository/)
    expect(manifest.sources).toEqual([])
    const listed = new Set(manifest.files.map(f => f.file))
    for (const f of fs.readdirSync(DIR)) if (f !== 'manifest.json') expect(listed.has(f), f).toBe(true)
    let total = 0
    for (const f of manifest.files) {
      const buf = fs.readFileSync(path.join(DIR, f.file)); total += buf.length
      expect(buf.length, f.file).toBe(f.bytes)
      expect(crypto.createHash('sha256').update(buf).digest('hex'), f.file).toBe(f.sha256)
      expect(buf.length, f.file).toBeLessThan(f.file.endsWith('.glb') ? 200_000 : 400_000)
    }
    expect(total).toBeLessThan(2_500_000)
  })
  it('textures are 1024 px on a desk and 512 px on a phone, WebP', async () => {
    for (const f of manifest.files.filter(f => f.file.endsWith('.webp'))) {
      const m = await sharp(path.join(DIR, f.file)).metadata()
      const px = f.file.endsWith('-512.webp') ? 512 : 1024
      expect([m.format, m.width, m.height], f.file).toEqual(['webp', px, px])
    }
    expect(atlasPx(true)).toBe(512); expect(atlasPx(false)).toBe(1024)
  })
  it('has every piece the street asks for, at two levels of detail; a phone takes the light one', () => {
    for (const k of [...CAR_KINDS, 'bus60', 'bus90', 'trolley']) for (const l of ['lod0', 'lod1']) expect(V.has(`${k}_${l}`), `${k}_${l}`).toBe(true)
    for (const k of ['lamp-old', 'lamp-new', 'kiosk-ath', 'kiosk-tlv', 'shelter']) for (const l of ['lod0', 'lod1']) expect(P.has(`${k}_${l}`), `${k}_${l}`).toBe(true)
    expect(lod(true)).toBe('lod1'); expect(lod(false)).toBe('lod0')
  })
})

describe('LIFE · the Blender pieces: what they cost', () => {
  // the procedural car they replace: 484 triangles on a desk (shell, roof, ends, flanks, glasshouse, 4 wheels, 4 hubs,
  // contact), 452 on a phone; a lamp's pole and head 172 (8-sided pole, 10 x 8 sphere)
  it('a car costs no more triangles than the drawn car it replaces, and a phone car under half of it', () => {
    for (const k of CAR_KINDS) { expect(manifest.tris[`${k}_lod0`], k).toBeLessThanOrEqual(484); expect(manifest.tris[`${k}_lod1`], k).toBeLessThanOrEqual(220) }
    for (const k of ['bus60', 'bus90', 'trolley']) { expect(manifest.tris[`${k}_lod0`]).toBeLessThanOrEqual(1100); expect(manifest.tris[`${k}_lod1`]).toBeLessThanOrEqual(340) }
  })
  it('a lamp with its lighter head costs no more than the drawn pole and the old head', () => {
    const head = new THREE.SphereGeometry(0.22, 8, 6), headTris = head.index!.count / 3
    const oldPole = new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8), oldHead = new THREE.SphereGeometry(0.22, 10, 8)
    const before = oldPole.index!.count / 3 + oldHead.index!.count / 3
    for (const k of ['lamp-old', 'lamp-new']) expect(manifest.tris[`${k}_lod0`]! + headTris, k).toBeLessThanOrEqual(before)
    // a phone keeps the street-weight pass's own head (7 x 5); the lamp's coarse shape (42 / 40) is 16-18 triangles over its
    // 6-sided pole (24), the lantern's cage or the post-top's hood; held there, and only within 90 m (past it the drawn pole)
    const tris = (g: THREE.BufferGeometry) => g.index!.count / 3
    const liteBefore = tris(new THREE.CylinderGeometry(0.07, 0.1, 6.5, 6)) + tris(new THREE.SphereGeometry(0.22, 7, 5))
    for (const k of ['lamp-old', 'lamp-new']) expect(manifest.tris[`${k}_lod1`]! + tris(new THREE.SphereGeometry(0.22, 7, 5)), k).toBeLessThanOrEqual(liteBefore + 20)
  })
})

describe('LIFE · the Blender pieces: where they stand', () => {
  const span = (b: {min: number[]; max: number[]}, i: number) => b.max[i]! - b.min[i]!
  it('every car fits the box its collider and its kerb were made from (1.72 m wide, its era\'s length), on the road', () => {
    for (const [year, old] of [[1965, true], [1985, true], [2005, false]] as const) for (const [k] of carMix(year)) {
      for (const l of ['lod0', 'lod1']) {
        const b = V.get(`${k}_${l}`)!
        expect(span(b, 0), `${k} width`).toBeLessThanOrEqual(1.72)
        expect(span(b, 2), `${k} length in ${year}`).toBeLessThanOrEqual(carLength(old) + 1e-3)
        expect(Math.abs(b.min[1]!), `${k} on the road`).toBeLessThan(0.02)
        expect(b.max[1]!, `${k} height`).toBeLessThan(2.0)
        expect(span(b, 2), `${k} fills its box`).toBeGreaterThan(carLength(old) * 0.8)
      }
    }
  })
  it('the traffic car stays inside the sim\'s solid car (4.4 x 1.9, rush/sim.ts) ', () => {
    for (const y of [1965, 1985, 2005]) {
      const b = V.get(`${trafficCar(y)}_lod0`)!
      expect(span(b, 2)).toBeLessThanOrEqual(4.4); expect(span(b, 0)).toBeLessThanOrEqual(1.9)
    }
  })
  it('the bus fits the drawn bus (2.5 x 11.5 m); the kiosk and the lamp keep their places', () => {
    for (const k of ['bus60', 'bus90', 'trolley']) { const b = V.get(`${k}_lod0`)!; expect(span(b, 0)).toBeLessThanOrEqual(2.55); expect(span(b, 2)).toBeLessThanOrEqual(11.5) }
    const ka = P.get('kiosk-ath_lod0')!; expect(span(ka, 0)).toBeCloseTo(1.9 + 0.7, 1); expect(ka.max[1]!).toBeCloseTo(2.53, 1)
    for (const k of ['lamp-old', 'lamp-new']) { const b = P.get(`${k}_lod0`)!; expect(Math.abs(b.min[1]!)).toBeLessThan(0.01); expect(b.max[1]!).toBeGreaterThan(6.77); expect(span(b, 0)).toBeLessThan(0.8) }
  })
  it('the era tables: a decade\'s cars, its bus, Athens\' trolleybus, its lamps', () => {
    expect(carMix(1962).map(m => m[0])).toContain('compact60')
    expect(carMix(1970).map(m => m[0])).not.toContain('saloon80')   // the boxy saloon is not on a sixties street
    expect(carMix(1977).map(m => m[0])).toEqual(['compact60', 'saloon80', 'van'])
    expect(carMix(1988).map(m => m[0])).toEqual(['saloon80', 'hatch80', 'van'])
    expect(carMix(2003).map(m => m[0])).toEqual(['saloon00', 'hatch00', 'van'])
    for (const y of [1960, 1990, 2010]) expect(carMix(y).reduce((a, m) => a + m[1], 0)).toBeCloseTo(1, 6)
    expect(busKind(1970, 'tlv')).toBe('bus60'); expect(busKind(1999, 'tlv')).toBe('bus90'); expect(busKind(1970, 'ath')).toBe('trolley')
    expect(lampKind(1970)).toBe('lamp-old'); expect(lampKind(2005)).toBe('lamp-new')
  })
})

describe('LIFE · the Blender pieces: colour', () => {
  it('the atlases carry no yellow (rule 8: at most 0.05 % of texels), whatever the paint', async () => {
    for (const f of manifest.files.filter(f => /albedo-1024\.webp$/.test(f.file))) {
      const {data, info} = await sharp(path.join(DIR, f.file)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let n = 0; for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) n++
      expect(n / (info.width * info.height), f.file).toBeLessThan(0.0005)
    }
  })
  it('a car\'s paint goes through the club\'s bans before it reaches the instance (never yellow on Hapoel)', async () => {
    const {bannedColour} = await import('@/lib/life/rush-render/colour')
    const {loadClub} = await import('@/lib/clubs/resolver')
    const {clubLife} = await import('@/lib/clubs/life/pack')
    const skin = clubLife((await loadClub('hapoel-tel-aviv'))!.data).skin
    // the district's own path (dressKerbs: paintOf, then kitParked), through to the colour each instance is drawn in
    const box = new THREE.BoxGeometry(1.6, 1.4, 4).translate(0, 0.7, 0)
    const atlas = {map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()}
    setKitLoader(async () => ({pack: 'vehicles', geometry: () => box, atlas} as Kit))
    try {
      for (const old of [true, false]) {
        const paints = carPaints(old), G = new THREE.Group()
        const cars = paints.map((h, i) => ({p: {x: i * 6, y: 0.62, z: 3, ry: 0, sx: 1.72, sy: 0.62, sz: 4.1}, paint: bannedColour(h, skin) ? '#8a8f99' : h}))
        expect(await kitParked(G, {lite: false, year: old ? 1983 : 2000, keep: <T,>(x: T) => x}, old, cars, [], bannedColour('#922f29', skin) ? '#7b6662' : '#922f29')).toBe(true)
        const c = new THREE.Color(); let n = 0
        for (const im of G.children.filter(o => o.name === 'district-parked' && o.layers.isEnabled(0)) as THREE.InstancedMesh[]) for (let i = 0; i < im.count; i++) { im.getColorAt(i, c); n++; expect(isYellowHex('#' + c.getHexString()), c.getHexString()).toBe(false) }
        expect(n).toBe(paints.length)
        const trim = ((G.children[0] as THREE.Mesh).material as THREE.Material).userData.kitTrim.value as THREE.Color
        expect(isYellowHex('#' + trim.getHexString())).toBe(false)
      }
    } finally { setKitLoader(null) }
  }, 120_000)
})

describe('LIFE · the Blender pieces: when they do not arrive', () => {
  afterEach(() => setKitLoader(null))
  const ctx = {lite: false, year: 1990, keep: <T,>(x: T) => x}
  it('a pack that fails resolves to nothing, never an error, and the drawn cars and lamps stay', async () => {
    setKitLoader(() => Promise.reject(new Error('offline')))
    await expect(loadKit('vehicles', false)).resolves.toBeNull()
    const G = new THREE.Group(), drawn = new THREE.Mesh(); G.add(drawn)
    const ok = await kitParked(G, ctx, true, [{p: {x: 1, y: 0.62, z: 2, ry: 0, sx: 1.72, sy: 0.62, sz: 4.1}, paint: '#8a2f26'}], [drawn])
    expect(ok).toBe(false); expect(drawn.parent).toBe(G); expect(G.children.length).toBe(1)
    const geo = new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8), poles = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial(), 2)
    expect(await kitLamps(poles, ctx)).toBe(false); expect(poles.geometry).toBe(geo)
  })
  it('when it arrives the cars are one draw per kind, each car in its paint, and the drawn ones leave', async () => {
    const box = new THREE.BoxGeometry(1.6, 1.4, 4).translate(0, 0.7, 0)
    const atlas = {map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()}
    setKitLoader(async () => ({pack: 'vehicles', geometry: () => box, atlas} as Kit))
    const G = new THREE.Group(), drawn = [new THREE.Mesh(), new THREE.Mesh()]; G.add(...drawn)
    const cars = Array.from({length: 40}, (_, i) => ({p: {x: i * 6, y: 0.62, z: 3, ry: 0, sx: 1.72, sy: 0.62, sz: 4.1}, paint: i % 2 ? '#8a2f26' : '#2f4a6a'}))
    expect(await kitParked(G, ctx, true, cars, drawn)).toBe(true)
    for (const d of drawn) expect(d.parent).toBeNull()
    const ims = G.children.filter(o => o.name === 'district-parked' && o.layers.isEnabled(0)) as THREE.InstancedMesh[]
    const casters = G.children.filter(o => o.name === 'district-parked-shadow') as THREE.InstancedMesh[]
    // each cell's coarse car, off the lens until cityDetail changes it over, sharing the instances and their paint
    const far = ims.map(m => m.userData.lod as THREE.InstancedMesh)
    for (const [i, lo] of far.entries()) { expect(lo.parent).toBe(G); expect(lo.layers.mask).toBe(1 << 1); expect(lo.instanceMatrix).toBe(ims[i]!.instanceMatrix); expect(lo.instanceColor).toBe(ims[i]!.instanceColor) }
    expect(ims.length * 2 + casters.length).toBe(G.children.length)
    expect(ims.every(m => m.isInstancedMesh)).toBe(true)
    expect(ims.reduce((a, m) => a + m.count, 0)).toBe(40)
    expect(new Set(ims.map(m => m.geometry.uuid)).size).toBeLessThanOrEqual(3 * 3)   // kinds x 96 m cells
    expect(new Set(ims.map(m => (m.material as THREE.Material).uuid)).size).toBe(1)   // one material, one program
    const c = new THREE.Color(); ims[0]!.getColorAt(0, c); expect(['8a2f26', '2f4a6a']).toContain(c.getHexString())
    // the geometry is carried into the district's unit box: the road at -1, the roof under +1.5
    ims[0]!.geometry.computeBoundingBox(); const bb = ims[0]!.geometry.boundingBox!
    expect(bb.min.y).toBeCloseTo(-1, 5); expect(bb.max.x).toBeCloseTo(0.8 / 1.72, 5)
    // the distance cut takes them as it took the drawn cars (look/district.ts cityDetail): a car leaves with the trim
    expect(ims.every(m => m.userData.mid === true && m.userData.detail === undefined)).toBe(true)
    // a desk: the sun's shadow grounds a car where no contact mask is, cast by the coarse car on the shadow camera's layer
    expect(ims.every(m => !m.castShadow)).toBe(true); expect(casters.length).toBe(ims.length)
    for (const c of casters) { expect(c.castShadow).toBe(true); expect(c.layers.mask).toBe(1 << SHADOW_LAYER); expect(c.userData.mid).toBeUndefined() }
  })
  it('the pieces keep the fate of what they replace (one thing, one fate) and are cut in the district\'s cells', async () => {
    const box = new THREE.BoxGeometry(2, 2.5, 2).translate(0, 1.25, 0)
    const atlas = {map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()}
    setKitLoader(async () => ({pack: 'props', geometry: () => box, atlas} as Kit))
    const G = new THREE.Group(), body = new THREE.Mesh(), window = new THREE.Mesh()
    body.userData = {whole: 7, detail: 1.6}; window.userData = {whole: 7, detail: 1.6}; G.add(body, window)
    const kiosks = Array.from({length: 6}, (_, i) => ({x: i * 40, y: 1.2, z: 0}))
    expect(await kitKiosks(G, {...ctx, lite: true}, 'tlv', kiosks, '#8a8f99', [body])).toBe(true)
    const ims = G.children.filter(o => o.name === 'district-kiosk') as THREE.InstancedMesh[]
    expect(ims.every(m => m.userData.whole === 7 && m.userData.detail === 1.6 && !m.userData.mid)).toBe(true)
    expect(ims.length).toBe(3)   // 0..200 m in 96 m cells: a small thing's cell
    expect(ims.every(m => !m.castShadow)).toBe(true)   // a phone
    // nothing to inherit: a small thing by its own radius, as props.ts tags its pieces
    const H = new THREE.Group()
    expect(await kitShelters(H, ctx, [{x: 0, z: 0, ry: 0}], [])).toBe(true)
    expect((H.children[0] as THREE.InstancedMesh).userData.detail).toBeCloseTo(box.boundingSphere!.radius, 5)
  })
  it('the lamps: the Blender lamp near, the drawn pole down the street, changed over by cell as the trees are', async () => {
    const atlas = {map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()}
    const geos: Record<string, THREE.BufferGeometry> = {}
    setKitLoader(async () => ({pack: 'props', geometry: (n: string) => (geos[n] ??= new THREE.BoxGeometry(0.3, 6.8, 0.3).translate(0, 3.4, 0)), atlas} as Kit))
    const G = new THREE.Group(), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8), new THREE.MeshStandardMaterial(), 3)
    ;[[0, 0], [10, 0], [500, 0]].forEach(([px, pz], i) => poles.setMatrixAt(i, new THREE.Matrix4().makeTranslation(px!, 3.25, pz!))); G.add(poles)
    expect(await kitLamps(poles, ctx)).toBe(true)
    expect(poles.parent).toBeNull()
    const near = G.children.filter(o => o.userData.lod) as THREE.InstancedMesh[]
    expect(near.length).toBe(2); expect(near.reduce((a, m) => a + m.count, 0)).toBe(3)
    for (const m of near) { const lo = m.userData.lod as THREE.InstancedMesh; expect(lo.parent).toBe(G); expect(lo.layers.mask).toBe(1 << 1); expect(lo.count).toBe(m.count); expect(lo.geometry).toBe(poles.geometry); expect(lo.material).toBe(poles.material) }
    expect(G.children.length).toBe(4)
  })
  it('a car\'s cell: the full car near, the coarse one down the street, nothing past the trim\'s distance (cityDetail)', () => {
    const G = new THREE.Group(), g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshBasicMaterial()
    const im = new THREE.InstancedMesh(g, m, 1), lo = new THREE.InstancedMesh(g, m, 1)
    im.setMatrixAt(0, new THREE.Matrix4()); lo.setMatrixAt(0, new THREE.Matrix4()); lo.layers.mask = 1 << 1
    im.userData = {mid: true, lod: lo, whole: 3}; G.add(im, lo)
    const cut = cityDetail(G, true), on = (o: THREE.Object3D) => o.layers.isEnabled(0)
    cut({x: 10, z: 0}); expect([on(im), on(lo)]).toEqual([true, false])     // a phone: LOD 72 m
    cut({x: 200, z: 0}); expect([on(im), on(lo)]).toEqual([false, true])
    cut({x: 1000, z: 0}); expect([on(im), on(lo)]).toEqual([false, false])  // past MID (400 m)
    cut({x: 10, z: 0}); expect([on(im), on(lo)]).toEqual([true, false])
    expect(fateOf(im)).toBe('mid')   // one fate with the car's contact shadow (wholeSplit stays empty)
  })
  it('a district taken down before the pack arrives is left alone', async () => {
    const box = new THREE.BoxGeometry(1, 1, 1)
    const atlas = {map: new THREE.Texture(), orm: new THREE.Texture(), normal: new THREE.Texture()}
    setKitLoader(async () => ({pack: 'vehicles', geometry: () => box, atlas} as Kit))
    const G = new THREE.Group(), drawn = new THREE.Mesh(), kept: unknown[] = []; G.add(drawn); G.userData.gone = true
    const cars = [{p: {x: 0, y: 0.62, z: 0}, paint: '#2f4a6a'}]
    expect(await kitParked(G, {...ctx, keep: <T,>(x: T) => { kept.push(x); return x }}, true, cars, [drawn])).toBe(false)
    expect(kept).toEqual([]); expect(G.children).toEqual([drawn])
    const bus = new THREE.Group(); G.add(bus)
    expect(await kitBus(bus, {...ctx, town: 'tlv', body: '#ece6d8', stripe: '#a8453a', night: true})).toBe(false)
  })
})
