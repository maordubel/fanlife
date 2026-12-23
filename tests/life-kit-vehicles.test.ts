import {describe, expect, it, afterEach} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as THREE from 'three'
import sharp from 'sharp'
import {atlasPx, lampKind, loadKit, lod, setKitLoader, type Kit} from '@/lib/life/rush-render/look/kit'
import {kitKiosks, kitLamps, kitShelters} from '@/lib/life/rush-render/look/kitDress'
import {cityDetail, fateOf} from '@/lib/life/rush-render/look/district'
import {isYellow} from '@/lib/isYellow'

/**
 * LIFE · the Blender kerb pieces (scripts/life/blender/vehicles, public/life/vehicles): what ships, what it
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
const P = glbBounds(path.join(DIR, 'props.glb'))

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
    for (const k of ['lamp-old', 'lamp-new', 'kiosk-ath', 'kiosk-tlv', 'shelter']) for (const l of ['lod0', 'lod1']) expect(P.has(`${k}_${l}`), `${k}_${l}`).toBe(true)
    expect(lod(true)).toBe('lod1'); expect(lod(false)).toBe('lod0')
  })
})

describe('LIFE · the Blender pieces: what they cost', () => {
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
  it('the kiosk and the lamp keep their places', () => {
    const ka = P.get('kiosk-ath_lod0')!; expect(span(ka, 0)).toBeCloseTo(1.9 + 0.7, 1); expect(ka.max[1]!).toBeCloseTo(2.53, 1)
    for (const k of ['lamp-old', 'lamp-new']) { const b = P.get(`${k}_lod0`)!; expect(Math.abs(b.min[1]!)).toBeLessThan(0.01); expect(b.max[1]!).toBeGreaterThan(6.77); expect(span(b, 0)).toBeLessThan(0.8) }
  })
  it('the lamps of a decade', () => {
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
})

describe('LIFE · the Blender pieces: when they do not arrive', () => {
  afterEach(() => setKitLoader(null))
  const ctx = {lite: false, year: 1990, keep: <T,>(x: T) => x}
  it('a pack that fails resolves to nothing, never an error, and the drawn lamps stay', async () => {
    setKitLoader(() => Promise.reject(new Error('offline')))
    await expect(loadKit('props', false)).resolves.toBeNull()
    const geo = new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8), poles = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial(), 2)
    expect(await kitLamps(poles, ctx)).toBe(false); expect(poles.geometry).toBe(geo)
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
    setKitLoader(async () => ({pack: 'props', geometry: () => box, atlas} as Kit))
    const G = new THREE.Group(), drawn = new THREE.Mesh(), kept: unknown[] = []; G.add(drawn); G.userData.gone = true
    expect(await kitShelters(G, {...ctx, keep: <T,>(x: T) => { kept.push(x); return x }}, [{x: 0, z: 0, ry: 0}], [drawn])).toBe(false)
    expect(kept).toEqual([]); expect(G.children).toEqual([drawn])
  })
})
