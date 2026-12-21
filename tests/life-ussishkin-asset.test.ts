import {createHash} from 'node:crypto'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import sharp from 'sharp'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {isYellow} from '@/lib/isYellow'
import {HALL, HALL_STANDS, SEAT, SEAT_VIEW, fromLip, hallHeight, hallPlan, rowDepth, rowHeight, seatBowl, bowlToWorld} from '@/lib/life/hood/places/hall'
import {ussishkinPlan} from '../scripts/life/blender/ussishkin/plan'
import {HALL_ATLASES, HALL_NORMALS, hallTexture, hallTier, loadHallAsset, setHallAssetLoader, type HallAsset} from '@/lib/life/rush-render/look/hallAsset'

// the rooms' props fetch over the network; the hall's skin only places them
vi.mock('@/lib/life/rush-render/look/props', () => ({placeProp: () => new T.Group()}))

const DIR = 'public/life/ussishkin'
const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8')) as {
  licence: string; treatment: string[]; brands: string; triangles: number; bytes: number
  files: {file: string; bytes: number; sha256: string; atlas?: string; kind?: string; size?: number}[]
}

describe('Ussishkin · the shipped building', () => {
  it('every file is listed with its true sha256 and size, and the licence is own work', () => {
    const onDisk = readdirSync(DIR).filter(f => f !== 'manifest.json').sort()
    expect(manifest.files.map(f => f.file).sort()).toEqual(onDisk)
    for (const f of manifest.files) {
      const buf = readFileSync(join(DIR, f.file))
      expect(buf.length, f.file).toBe(f.bytes)
      expect(createHash('sha256').update(buf).digest('hex'), f.file).toBe(f.sha256)
    }
    expect(manifest.licence).toMatch(/own work/)
    expect(manifest.treatment).toContain('bake')
    expect(manifest.brands).toMatch(/^none/)
  })

  it('every textured atlas mesh keeps its UVs through gltfpack (a mesh without them draws black)', () => {
    const glb = readFileSync(join(DIR, 'arena.glb')), n = glb.readUInt32LE(12)
    const json = JSON.parse(glb.subarray(20, 20 + n).toString('utf8')) as {meshes: {name: string; primitives: {attributes: Record<string, number>; material?: number}[]}[]; materials: {name: string}[]}
    const textured = new Set<string>(HALL_ATLASES)
    let checked = 0
    for (const m of json.meshes) for (const p of m.primitives) {
      const name = json.materials[p.material ?? -1]?.name?.replace(/^ussk-/, '') ?? ''
      if (!textured.has(name)) continue
      expect(p.attributes, name).toHaveProperty('TEXCOORD_0'); checked++
    }
    expect(checked).toBeGreaterThanOrEqual(HALL_ATLASES.length)
  })

  it('is registered in the provenance audit and the import register', () => {
    const audit = readFileSync('scripts/life/asset-provenance.mjs', 'utf8')
    expect(audit).toContain(`'${DIR}'`)
    expect(audit).toContain(`'bake'`)
    const records = JSON.parse(readFileSync('content/manual/asset-provenance.json', 'utf8')).records as {folder: string; origin: string; treatment: string[]}[]
    const row = records.find(r => r.folder === DIR)
    expect(row?.origin).toBe('procedural')
    expect(row?.treatment).toContain('bake')
    expect(readFileSync('docs/fanlife/import-register.md', 'utf8')).toContain('public/life/ussishkin')
  })

  it('stays in budget: under 1.5 MB in all, the phone set under 700 KB, few triangles', () => {
    expect(manifest.bytes).toBeLessThan(1_500_000)
    const phone = manifest.files.filter(f => f.file === 'arena.glb' || (f.kind === 'color' && (f.size === 512 && f.atlas !== 'fixtures' || f.size === 256)))
    expect(phone.reduce((s, f) => s + f.bytes, 0)).toBeLessThan(700_000)
    expect(manifest.triangles).toBeGreaterThan(2000)
    expect(manifest.triangles).toBeLessThan(40_000)
  })

  it('the phone loads 512 maps and no normals; the desk 1024 with normals; each one exists', () => {
    expect(hallTier(true)).toBe(512)
    expect(hallTier(false)).toBe(1024)
    for (const tier of [512, 1024] as const) for (const a of HALL_ATLASES) {
      const file = hallTexture(a, 'color', tier).replace('/life/ussishkin/', '')
      expect(existsSync(join(DIR, file)), file).toBe(true)
    }
    for (const a of HALL_NORMALS) expect(existsSync(join(DIR, hallTexture(a, 'normal', 1024).replace('/life/ussishkin/', '')))).toBe(true)
    expect(hallTexture('fixtures', 'color', 512)).toMatch(/fixtures-color-256\.webp$/)
  })

  it('no yellow texel in any decoded map (Hapoel shares this building)', async () => {
    for (const f of manifest.files.filter(f => f.kind === 'color')) {
      const {data} = await sharp(join(DIR, f.file)).removeAlpha().raw().toBuffer({resolveWithObject: true})
      let yellow = 0
      for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) yellow++
      expect(yellow, f.file).toBe(0)
    }
  })

  it('the numbers Blender built from are the game\'s numbers (plan.json is held to its generator)', () => {
    const json = JSON.parse(readFileSync('scripts/life/blender/ussishkin/plan.json', 'utf8'))
    expect(json).toEqual(JSON.parse(JSON.stringify(ussishkinPlan())))
  })
})

describe('Ussishkin · the fallback', () => {
  afterEach(() => setHallAssetLoader(null))
  it('a failed load answers null, never throws; the street keeps the hall drawn in code', async () => {
    setHallAssetLoader(async () => { throw new Error('404') })
    await expect(loadHallAsset(true)).resolves.toBeNull()
    setHallAssetLoader(async () => null)
    await expect(loadHallAsset(false)).resolves.toBeNull()
  })
  it('one load per tier for the visit', async () => {
    let calls = 0
    setHallAssetLoader(async () => { calls++; return null })
    await Promise.all([loadHallAsset(true), loadHallAsset(true), loadHallAsset(false)])
    expect(calls).toBe(2)
  })
})

/** a 2D canvas that accepts every call: the skin's paint runs, nothing is drawn */
function fakeCanvas() {
  const ctx: unknown = new Proxy({}, {get: (_t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({addColorStop() {}}) : k === 'measureText' ? () => ({width: 10}) : () => {}, set: () => true})
  return {width: 0, height: 0, getContext: () => ctx, style: {}}
}

describe('Ussishkin · one building, many skins', () => {
  it('two clubs dress the same building objects; only the skin differs', async () => {
    vi.stubGlobal('document', {createElement: () => fakeCanvas()})
    vi.stubGlobal('Image', class { onload: (() => void) | null = null; set src(_v: string) {} })
    const {buildHall} = await import('@/lib/life/rush-render/look/hallBowl')
    const interior = new T.Group(), exterior = new T.Group()
    const steel = new T.MeshBasicMaterial(), stands = new T.MeshBasicMaterial({color: '#ffffff'})
    interior.add(new T.Mesh(new T.BoxGeometry(), steel), new T.Mesh(new T.BoxGeometry(), stands))
    const asset: HallAsset = {interior, exterior, materials: new Map<string, T.MeshBasicMaterial>([['steel', steel], ['stands', stands]]), triangles: 24}
    const plan = hallPlan(-60, 5, 40), frame = {year: 2004, night: true, shot: 'bank' as const}
    const hapoel = buildHall(plan, {ink: '#c8102e', paper: '#ffffff', name: 'Hapoel', initials: 'HTA'}, frame, true, true, asset)
    expect(hapoel.group.name).toBe('hall-bowl-ussishkin')
    expect(interior.parent).toBe(hapoel.group)
    const red = steel.color.getHexString()
    hapoel.dispose()
    expect(interior.parent).toBeNull()
    const other = buildHall(plan, {ink: '#1a3d8f', paper: '#ffffff', name: 'Other', initials: 'OTH'}, {...frame, year: 2004}, false, true, asset)
    expect(interior.parent).toBe(other.group)
    expect(steel.color.getHexString()).not.toBe(red)
    // the hall drawn in code only when no building came
    const code = buildHall(plan, {ink: '#1a3d8f', paper: '#ffffff', name: 'Other', initials: 'OTH'}, frame, false, true, null)
    expect(code.group.name).toBe('hall-bowl-code')
    other.dispose(); code.dispose()
    for (const c of [red, steel.color.getHexString()]) {
      const k = new T.Color('#' + c)
      expect(isYellow(k.r * 255, k.g * 255, k.b * 255)).toBe(false)
    }
    vi.unstubAllGlobals()
  })
})

describe('Ussishkin · the supporter\'s seat (B 00:00)', () => {
  const s1 = HALL_STANDS.find(s => s.id === SEAT.stand)!
  it('sits on a real S1 row, on its tread, the eye 1.15-1.25 m above it', () => {
    expect(s1.face).toBe('near')
    const sb = seatBowl()
    expect(sb.v).toBeGreaterThan(s1.v0); expect(sb.v).toBeLessThan(s1.v1)
    expect(sb.u).toBeGreaterThan(s1.u0); expect(sb.u).toBeLessThan(s1.u1)
    const d = fromLip(s1, sb.u, sb.v)
    expect(d).toBeGreaterThan(rowDepth(s1, SEAT.row) - s1.tread); expect(d).toBeLessThan(rowDepth(s1, SEAT.row))
    expect(sb.y).toBeCloseTo(rowHeight(s1, SEAT.row), 6)
    expect(SEAT.eye).toBeGreaterThanOrEqual(1.15); expect(SEAT.eye).toBeLessThanOrEqual(1.25)
  })
  it('the game\'s floor under the seat is that row, and he can stand there', () => {
    const plan = hallPlan(-60, 5, 40), sb = seatBowl(), w = bowlToWorld(plan, sb.u, sb.v)
    expect(plan.seat.x).toBeCloseTo(w.x, 3); expect(plan.seat.z).toBeCloseTo(w.z, 3)
    expect(hallHeight(plan, w.x, w.z)).toBeCloseTo(HALL.y + sb.y, 3)
    expect(plan.floor.some(r => w.x >= r.x0 && w.x <= r.x1 && w.z >= r.z0 && w.z <= r.z1)).toBe(true)
    expect(plan.things.some(r => w.x > r.x0 && w.x < r.x1 && w.z > r.z0 && w.z < r.z1)).toBe(false)
  })
  it('the lens is the fit to B 00:00: looks across the court toward E2, a little down', () => {
    expect(SEAT_VIEW.medianErrorPctWidth).toBeLessThan(2.5)
    expect(SEAT_VIEW.pitch).toBeLessThan(0); expect(SEAT_VIEW.pitch).toBeGreaterThan(-0.3)
    expect(SEAT_VIEW.vfov).toBeGreaterThan(35); expect(SEAT_VIEW.vfov).toBeLessThan(55)
    // facing −v (toward S2) and −u (toward E2's basket)
    expect(Math.cos(SEAT_VIEW.yaw)).toBeGreaterThan(0); expect(Math.sin(SEAT_VIEW.yaw)).toBeGreaterThan(0)
  })
  it('a portrait screen keeps the seat and the eye, and only opens the lens', async () => {
    vi.stubGlobal('document', {createElement: () => fakeCanvas()})
    const {seatView} = await import('@/lib/life/rush-render/look/hallBowl')
    const wide = seatView(16 / 9), tall = seatView(390 / 844)
    expect(tall.eye).toEqual(wide.eye)
    expect(wide.fov).toBeCloseTo(SEAT_VIEW.vfov, 3)
    expect(tall.fov).toBeGreaterThan(wide.fov); expect(tall.fov).toBeLessThanOrEqual(78)
    expect(wide.eye[1] - seatBowl().y).toBeCloseTo(SEAT.eye, 6)
    vi.unstubAllGlobals()
  })
})
