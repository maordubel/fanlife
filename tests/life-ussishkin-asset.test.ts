import {createHash} from 'node:crypto'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import sharp from 'sharp'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {isYellow} from '@/lib/isYellow'
import {aisleRows, HALL, HALL_FIXTURES, HALL_STANDS, SEAT, SEAT_VIEW, fromLip, hallHeight, hallPlan, rowDepth, rowHeight, seatBowl, bowlToWorld} from '@/lib/life/hood/places/hall'
import {hallSeats} from '@/lib/life/hood/places/hallSeats'
import {ussishkinPlan} from '../scripts/life/blender/ussishkin/plan'
import {HALL_ATLASES, HALL_BUILD, HALL_MODEL, HALL_NORMALS, hallTexture, hallTier, loadHallAsset, setHallAssetLoader, type HallAsset} from '@/lib/life/rush-render/look/hallAsset'

// The hall's own era (2003-2005): a frame for the picture, not a memory stamped on the life's timeline (see life-guards).
const HALL_SEASON = 2004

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
    // one parent each, by its exact name: a mesh called `exterior` once took the parent's name and the billboard was lost
    const nodes = (json as unknown as {nodes: {name: string; children?: number[]}[]}).nodes, kids = (name: string) => nodes.filter(x => x.name === name).flatMap(x => (x.children ?? []).map(k => nodes[k]!.name)).sort()
    expect(kids('exterior')).toEqual(['billboard', 'shell']); expect(kids('interior').length).toBe(7)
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
      const file = hallTexture(a, 'color', tier).replace('/life/ussishkin/', '').replace(/\?.*/, '')
      expect(existsSync(join(DIR, file)), file).toBe(true)
    }
    for (const a of HALL_NORMALS) expect(existsSync(join(DIR, hallTexture(a, 'normal', 1024).replace('/life/ussishkin/', '').replace(/\?.*/, '')))).toBe(true)
    expect(hallTexture('fixtures', 'color', 512)).toMatch(/fixtures-color-256\.webp\?v=/)
    // every file is asked for by this bake's hash: a day-old cache never mixes two bakes (seen on production, 23.12.2026)
    expect(HALL_BUILD).toBe(createHash('sha256').update(readFileSync(join(DIR, 'manifest.json'))).digest('hex').slice(0, 8))
    for (const u of [HALL_MODEL, hallTexture('roof', 'color', 1024), hallTexture('roof', 'normal', 1024)]) expect(u.endsWith(`?v=${HALL_BUILD}`)).toBe(true)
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
    const plan = hallPlan(-60, 5, 40), frame = {year: HALL_SEASON, night: true, shot: 'bank' as const}
    const hapoel = buildHall(plan, {ink: '#c8102e', paper: '#ffffff', name: 'Hapoel', initials: 'HTA'}, frame, true, true, asset)
    expect(hapoel.group.name).toBe('hall-bowl-ussishkin')
    expect(interior.parent).toBe(hapoel.group)
    const red = steel.color.getHexString()
    hapoel.dispose()
    expect(interior.parent).toBeNull()
    const other = buildHall(plan, {ink: '#1a3d8f', paper: '#ffffff', name: 'Other', initials: 'OTH'}, {...frame, year: HALL_SEASON}, false, true, asset)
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

  it('a rebuild keeps the building: the next bowl is built first, then the old one disposed (places.ts order)', async () => {
    vi.stubGlobal('document', {createElement: () => fakeCanvas()})
    vi.stubGlobal('Image', class { onload: (() => void) | null = null; set src(_v: string) {} })
    const {buildHall} = await import('@/lib/life/rush-render/look/hallBowl')
    const interior = new T.Group(), steel = new T.MeshBasicMaterial()
    interior.add(new T.Mesh(new T.BoxGeometry(), steel))
    const asset: HallAsset = {interior, exterior: new T.Group(), materials: new Map([['steel', steel]]), triangles: 12}
    const plan = hallPlan(-60, 5, 40), kit = {ink: '#c8102e', paper: '#ffffff', name: 'Hapoel', initials: 'HTA'}
    // walking in (no shot), then sitting at the seat (shot 'bank'): two keys, two builds
    const first = buildHall(plan, kit, {year: HALL_SEASON, night: true}, true, true, asset)
    const second = buildHall(plan, kit, {year: HALL_SEASON, night: true, shot: 'bank'}, true, true, asset)
    expect(interior.parent).toBe(second.group)
    first.dispose()
    expect(interior.parent).toBe(second.group)
    const third = buildHall(plan, kit, {year: HALL_SEASON, night: true, shot: 'door'}, true, true, asset)
    second.dispose()
    expect(interior.parent).toBe(third.group)
    third.dispose()
    expect(interior.parent).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('Ussishkin · a failed load leaks nothing', () => {
  it('releaseLoaded gives back textures and every mesh of a glTF scene', async () => {
    const {releaseLoaded} = await import('@/lib/life/rush-render/look/hallAsset')
    const tex = new T.Texture(), g = new T.BoxGeometry(), m = new T.MeshBasicMaterial(), scene = new T.Group()
    scene.add(new T.Mesh(g, m))
    const seen: string[] = []
    tex.addEventListener('dispose', () => seen.push('tex')); g.addEventListener('dispose', () => seen.push('geo')); m.addEventListener('dispose', () => seen.push('mat'))
    releaseLoaded(tex); releaseLoaded({scene}); releaseLoaded(null)
    expect(seen.sort()).toEqual(['geo', 'mat', 'tex'])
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
  it('the four-sided board, lowered for the match, is in the seat frame where B 00:00 shows it (upper right of centre)', async () => {
    vi.stubGlobal('document', {createElement: () => fakeCanvas()})
    const {seatView} = await import('@/lib/life/rush-render/look/hallBowl')
    const b = {...HALL_FIXTURES.scoreboard, y: HALL_FIXTURES.scoreboard.match}
    for (const aspect of [16 / 9, 390 / 844]) {
      const s = seatView(aspect), cam = new T.PerspectiveCamera(s.fov, aspect, 0.05, 200)
      cam.position.set(...s.eye); cam.lookAt(s.eye[0] + s.dir[0], s.eye[1] + s.dir[1], s.eye[2] + s.dir[2]); cam.updateMatrixWorld(); cam.updateProjectionMatrix()
      for (const du of [-b.w / 2, b.w / 2]) for (const dy of [-b.h / 2, b.h / 2]) {
        const p = new T.Vector3(b.u + du, b.y + dy, b.v).project(cam)
        expect(Math.abs(p.x), `aspect ${aspect.toFixed(2)} x`).toBeLessThan(1); expect(Math.abs(p.y), `aspect ${aspect.toFixed(2)} y`).toBeLessThan(1); expect(p.z).toBeLessThan(1)
      }
      if (aspect > 1) { // B 00:00: the board's centre at about pixel (1468, 115) of 1920 x 1080
        const c = new T.Vector3(b.u, b.y, b.v).project(cam)
        // within 5% of the frame's width: the hand-held frame leans 3 degrees and the game's horizon does not
        expect(Math.hypot((c.x + 1) / 2 * 1920 - 1468, (1 - c.y) / 2 * 1080 - 115)).toBeLessThan(96)
      }
    }
    vi.unstubAllGlobals()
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

describe('Ussishkin · every seat', () => {
  it('is one list: S1 lettered in Hapoel\'s words, S2 pale with its dark block, E2 plain; none in a stair', () => {
    const seats = hallSeats(), n = (id: string, paint?: string) => seats.filter(s => s.stand === id && (!paint || s.paint === paint)).length
    expect(seats.length).toBeGreaterThan(1200); expect(seats.length).toBeLessThan(1700)
    expect(n('near', 'letter')).toBeGreaterThan(80); expect(n('far', 'dark')).toBeGreaterThan(60); expect(n('far', 'pale')).toBeGreaterThan(n('far', 'dark')); expect(n('end-w', 'end')).toBe(n('end-w'))
    for (const s of seats) { const bank = HALL_STANDS.find(b => b.id === s.stand)!
      if (bank.face !== 'x0') for (const m of bank.aisles) if (s.row < aisleRows(bank, m)) expect(Math.abs(s.a - m), `${s.stand} row ${s.row}`).toBeGreaterThan(HALL.aisle)
      expect(s.y).toBeCloseTo(rowHeight(bank, s.row), 6) }
  })
  it('the seat list the reference pairs draw is the game\'s own', () => {
    expect(readFileSync('scripts/life/blender/ussishkin/plan.ts', 'utf8')).toMatch(/hallSeats\(/)
  })
})
