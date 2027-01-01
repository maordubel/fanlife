import {READY} from '@/lib/life/hood/ready'
import {createHash} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {BLOOMFIELD_REBUILT, BLOOMFIELD_WEST_ROOF} from '@/lib/life/hood/district/groundEra'
import {oldBloomfield} from '@/lib/life/hood/bloomfield/era'
import {BLOOMFIELD_SEATS, farRows, oldBloomfieldSlots, oldGatePeople, ownRows, toStand, turnStand} from '@/lib/life/hood/bloomfield/slots'
import {outsidePlace} from '@/lib/life/hood/bloomfield/outside'
import {bearingIn} from '@/lib/life/hood/district/standGates'
import {Box3, Matrix4, Mesh, PropertyBinding, Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {nodeName} from '@/lib/life/rush-render/look/bloomfieldAsset'
import {dayShows, HIDDEN, outsideShows} from '@/lib/life/rush-render/look/bloomfieldOld'
import PLAN from '@/lib/life/hood/bloomfield/plan.json'
import ROWS from '@/lib/life/hood/bloomfield/rows.json'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'
import {isYellowHex} from '@/lib/isYellow'

// this file judges the new places themselves, shown or not (lib/life/hood/ready.ts)
READY.stand = true

/** rule docs/rules/life-bloomfield-before-the-rebuild.md */
const ROOT = join(__dirname, '..'), read = (p: string) => readFileSync(join(ROOT, p), 'utf8')
const OLD_YEARS = [1983, 1986, 1992, 1993, 1999, 2000, 2008, 2015]
type Manifest = {bytes: number; files: {file: string; bytes: number; sha256: string; triangles?: number; nodes?: Record<string, number>}[]}
const manifest = () => JSON.parse(read('public/life/bloomfield/manifest.json')) as Manifest

describe('the old ground and the rebuilt one', () => {
  it('stands on leaning piers in every year before the rebuild, and is not used after it', () => {
    for (const y of OLD_YEARS) expect(oldBloomfield(y)?.piers, String(y)).toBe('leaning')
    for (const y of [BLOOMFIELD_REBUILT, 2020, 2026]) expect(oldBloomfield(y)).toBeNull()
    expect(PLAN.under.lean).toBeGreaterThan(0.1)
    expect(PLAN.under.wide[0]!).toBeGreaterThan(0.8) // a monolith, not a pole
    // the piers are in the outside model for all of those years: their node has no year of its own
    const out = manifest().files.find(f => f.file === 'outside.glb')!.nodes!
    expect(out['out.trim']).toBeGreaterThan(5000)
    for (const y of OLD_YEARS) expect(outsideShows('out.trim', oldBloomfield(y)!, true)).toBe(true)
  })
  it("keeps the renovated ground's upright columns to the rebuilt era", () => {
    const src = read('lib/life/rush-render/look/district.ts'), a = src.indexOf('if (newFace) {'), b = src.indexOf('} else if (!onMap) {', src.indexOf('const cols: Put[]', a)), cols = src.indexOf('const cols: Put[]')
    expect(a).toBeGreaterThan(0); expect(cols).toBeGreaterThan(a); expect(cols).toBeLessThan(b); const end = src.indexOf('\nfunction leafy('); expect(end).toBeGreaterThan(b); expect(src.slice(b, end)).not.toContain('const cols: Put[]')
    expect(src).toMatch(/d\.club === 'hapoel-tel-aviv' && !newFace && d\.turn != null\) G\.userData\.oldGround = dressOldOutside/)
    for (const f of manifest().files) for (const n of Object.keys(f.nodes ?? {})) expect(n).not.toMatch(/col(umn)?s?\b/)
  })
  it('has its scoreboard behind the halfway line of the east stand, and behind the goals only once rebuilt', () => {
    for (const y of OLD_YEARS) expect(oldBloomfield(y)!.scoreboard).toBe('east-halfway')
    const s = PLAN.scoreboard; expect(s.x).toBeGreaterThan(48); expect(Math.abs((s.z0 + s.z1) / 2)).toBeLessThan(5)
    expect(read('lib/life/rush-render/look/terraceSeason.ts')).toMatch(/if\(modern&&c\.pilotClub==='hapoel-tel-aviv'\)newBoards\(\)/)
  })
  it('changes with the years it is known to have changed in', () => {
    expect(oldBloomfield(BLOOMFIELD_WEST_ROOF - 1)!.roof).toBe(false); expect(oldBloomfield(BLOOMFIELD_WEST_ROOF)!.roof).toBe(true)
    expect(oldBloomfield(BLOOMFIELD_SEATS - 1)).toMatchObject({banks: 'terrace', pitchFence: true}); expect(oldBloomfield(BLOOMFIELD_SEATS)).toMatchObject({banks: 'seats', pitchFence: false})
    const e86 = oldBloomfield(1986)!, e01 = oldBloomfield(2001)!
    expect(outsideShows('roof.trim', e86, true)).toBe(false); expect(outsideShows('roof.trim', e01, true)).toBe(true)
    expect(outsideShows('seats.trim', e86, true)).toBe(false); expect(outsideShows('terrace.trim', e01, true)).toBe(false)
  })
  it('numbers its gates as the club does', () => { expect(Object.keys(PLAN.under.gates).sort()).toEqual([CLUB_GATES['hapoel-tel-aviv']!.ultras, CLUB_GATES['hapoel-tel-aviv']!.family].sort()) })
})

describe('the two ends he watches from', () => {
  it('turns the real ground to him: the west across from the family stand, the east on his left behind the north goal', () => {
    expect(turnStand('family', -1, 0).z).toBeCloseTo(-1); expect(turnStand('family', 0, -1).x).toBeCloseTo(1)
    expect(turnStand('ultras', 0, 1).z).toBeCloseTo(-1); expect(turnStand('ultras', 1, 0).x).toBeCloseTo(-1)
    const c = toStand('family', 0, 0, 0); expect(c.x).toBeCloseTo(0); expect(c.z).toBeLessThan(-40); expect(c.y).toBeCloseTo(-PLAN.own.y)
  })
  it('stands its people on the steps, all round the ground but his own end', () => {
    for (const v of ['family', 'ultras'] as const) for (const lite of [true, false]) {
      const far = farRows(v, 1986, {lite}); expect(far.length).toBeGreaterThan(300); expect(far.length).toBeLessThan(lite ? 1400 : 2600)
      for (const p of far) { const step = (p.y + PLAN.own.y - PLAN.bank.y) / PLAN.bank.riser; expect(Math.abs(step - Math.round(step))).toBeLessThan(1e-6) }
      const b = v === 'family' ? {x0: -12, x1: 12, z0: -22, z1: 0} : {x0: -12, x1: 12, z0: -18, z1: 0}
      expect(far.some(p => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1)).toBe(false)
    }
    expect(ROWS.stretches.length).toBeGreaterThan(20)
  })
  it('gives the drums, the flags and the leader to the gate 5 end alone; seats sit from 2000', () => {
    const fam = ownRows('family', 1986).flatMap(s => s.slots), ul = ownRows('ultras', 2001).flatMap(s => s.slots)
    expect(fam.length).toBeGreaterThan(50); expect(fam.every(p => p.role === undefined || p.role === 'scarf')).toBe(true); expect(ul.some(p => p.role === 'drum')).toBe(true)
    expect(oldBloomfieldSlots('family', 1986, {lite: true}).leader).toBeNull(); expect(oldBloomfieldSlots('ultras', 1986, {lite: true}).leader).not.toBeNull()
    expect(farRows('family', 1999, {lite: true}).some(p => p.seated)).toBe(false); expect(farRows('family', 2000, {lite: true}).every(p => p.seated)).toBe(true)
  })
  it('is laid on the street the way the district is turned', () => {
    const city = JSON.parse(read('public/life/city/hapoel-tel-aviv.json')) as {turn: number; groundShape: {x: number; z: number}[]}, p = outsidePlace(city.groundShape, city.turn), e = bearingIn(city.turn, 90)
    expect(Math.cos(p.ry)).toBeCloseTo(e.x, 5); expect(-Math.sin(p.ry)).toBeCloseTo(e.z, 5) // the model's +x (east) turned about y
  })
  it('stands with a pier on each side of the way in, and none in it', async () => {
    const city = JSON.parse(read('public/life/city/hapoel-tel-aviv.json')) as {turn: number; groundShape: {x: number; z: number}[]; rooms: {id: string; door: {x: number; z: number}}[]}, p = outsidePlace(city.groundShape, city.turn), door = city.rooms.find(r => r.id === 'ground')!.door
    // the shapes only: the pictures are taken off, node has no way to read them
    const b = readFileSync(join(ROOT, 'public/life/bloomfield/outside.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')) as Record<string, unknown> & {materials?: unknown[]}
    delete j.textures; delete j.images; j.materials = (j.materials ?? []).map(() => ({}))
    let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const rest = b.subarray(20 + n), head = Buffer.alloc(20)
    head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + rest.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16)
    const all = Buffer.concat([head, js, rest]), l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder)
    const g = await l.parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength) as ArrayBuffer, '')
    g.scene.updateMatrixWorld(true); const world = new Matrix4().makeRotationY(p.ry).setPosition(p.x, 0, p.z), xs: number[] = [], v = new Vector3()
    // the feet of the piers, in front of the wall, up to where their paint ends
    const at = new Box3(new Vector3(door.x - 5, 0.1, door.z - 5), new Vector3(door.x + 5, 2.8, door.z + 1))
    g.scene.traverse(o => { if (!(o instanceof Mesh) || !/^outtrim/.test(o.name)) return; const q = o.geometry.getAttribute('position'); for (let i = 0; i < q.count; i++) if (at.containsPoint(v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).applyMatrix4(world))) xs.push(v.x - door.x) })
    expect(xs.some(x => x < -2.8)).toBe(true); expect(xs.some(x => x > 2.8)).toBe(true); expect(xs.filter(x => Math.abs(x) < 2.6)).toEqual([])
  })
})

describe('what it weighs', () => {
  it('keeps its files as packed and inside the phone', () => {
    const m = manifest()
    for (const f of m.files) { const b = readFileSync(join(ROOT, 'public/life/bloomfield', f.file)); expect(b.length, f.file).toBe(f.bytes); expect(createHash('sha256').update(b).digest('hex'), f.file).toBe(f.sha256) }
    for (const f of m.files) if (f.triangles) expect(f.triangles, f.file).toBeLessThan(115000)
    expect(m.bytes).toBeLessThan(9e6)
    expect(existsSync(join(ROOT, 'public/life/bloomfield/trim-color-1024.webp'))).toBe(true)
  })
  it('paints nothing yellow', () => {
    for (const p of ['lib/life/rush-render/look/bloomfieldOld.ts', 'lib/life/rush-render/look/bloomfieldAsset.ts', 'lib/life/hood/bloomfield/slots.ts']) for (const h of read(p).match(/#[0-9a-f]{6}/gi) ?? []) expect(isYellowHex(h), `${p} ${h}`).toBe(false)
  })
})

describe('the names the loader hands over', () => {
  it('still tell the zone after three.js has taken the dot out of them', () => {
    const loaded = (n: string) => ({name: PropertyBinding.sanitizeNodeName(n), userData: {name: n}}) as unknown as Parameters<typeof nodeName>[0]
    expect(PropertyBinding.sanitizeNodeName('east.trim')).toBe('easttrim')
    const zones = (f: string) => Object.keys(manifest().files.find(x => x.file === f)!.nodes!).map(n => nodeName(loaded(n)).split('.')[0])
    for (const f of ['inside-terrace.glb', 'inside-seats.glb']) for (const z of [...HIDDEN.family, ...HIDDEN.ultras, 'roof']) expect(zones(f), `${f} ${z}`).toContain(z)
    const shown = Object.keys(manifest().files.find(x => x.file === 'outside.glb')!.nodes!).filter(n => outsideShows(nodeName(loaded(n)), oldBloomfield(1986)!, true)).map(n => n.split('.')[0])
    expect(shown).toContain('mast-old'); for (const z of ['mast-late', 'roof', 'seats']) expect(shown).not.toContain(z)
    expect(read('lib/life/rush-render/look/bloomfieldAsset.ts')).toMatch(/const own = nodeName\(m\)/)
  })
})

it('never shows the inside to somebody walking beside the ground', () => {
  expect(read('lib/life/rush-render/look/stand.ts')).toMatch(/eyeZ < p\.wallZ \? Math\.abs\(eyeX\) < p\.terrace\.x1 \+ 4/)
})

describe('its matchday', () => {
  it('hangs its own end only, and leaves loose things on open concrete, before the seats', () => {
    const terrace = oldBloomfield(1986)!, seats = oldBloomfield(2001)!
    expect(dayShows('inside-cloth.day', 'family', terrace)).toBe(true)
    expect(dayShows('ultras-cloth.day', 'family', terrace)).toBe(false)
    expect(dayShows('family.day', 'family', terrace)).toBe(true)
    expect(dayShows('family.day', 'family', seats)).toBe(false)
    for (const n of ['gate.day', 'gate-cloth.day', 'cart.day', 'cart-bulb.lamp', 'tub.day']) expect(dayShows(n, 'ultras', terrace), n).toBe(false)
  })
  it('gives the crowd a place at the gates: sellers, a queue, fathers with a child up', () => {
    const at = oldGatePeople({x: 10, z: 20, ry: 0.3}), n = (r: string) => at.filter(p => p.role === r).length
    expect(n('sellers')).toBeGreaterThanOrEqual(6); expect(n('queue')).toBeGreaterThanOrEqual(20); expect(n('shoulders')).toBeGreaterThanOrEqual(4)
    // nobody inside anybody
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.45)
  })
})
