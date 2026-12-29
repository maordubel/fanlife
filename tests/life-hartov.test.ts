import {existsSync, readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import city from '@/public/life/city/hapoel-tel-aviv.json'
import {sightAt, sightsOf} from '@/lib/life/hood/district/sights'
import {worksKit} from '@/lib/life/hood/district/hatehiya'
import {hatehiyaRow} from '@/lib/life/hood/district/streetTrees'
import {hoodWord} from '@/lib/life/hood/words'
import {baysOf, frontPieces, OPEN, workshopFront, type FrontWall} from '@/lib/life/rush-render/look/cityFronts'
import {HARTOV, HARTOV_REACH, hartovFront, hartovPlace, isHartov} from '@/lib/life/rush-render/look/hartov'

const DIR = 'public/life/city/hartov/'
type B = {id: number; h: number; kind: string; p: {x: number; z: number}[]}
const works = (city as unknown as {buildings: B[]}).buildings.find(b => b.id === HARTOV.building)!
/** the works' walls as district.ts hands them over: the outward side is the one away from its middle */
const walls = works.p.map((a, i): FrontWall => {
  const e = works.p[(i + 1) % works.p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z), c = works.p.reduce((s, q) => ({x: s.x + q.x / works.p.length, z: s.z + q.z / works.p.length}), {x: 0, z: 0})
  let nx = (e.z - a.z) / L, nz = -(e.x - a.x) / L; if (((a.x + e.x) / 2 - c.x) * nx + ((a.z + e.z) / 2 - c.z) * nz < 0) { nx = -nx; nz = -nz }
  return {id: 1, a, e, nx, nz, L, h: works.h, main: false, side: false, open: true} as FrontWall
})
const his = walls.filter(w => isHartov(HARTOV.club, works.id, w))

describe('LIFE · Har-Tov, HaTehiya 14 (rule life-hartov-front)', () => {
  it('is one door, in the long works opposite the ground, at its east end', () => {
    expect(works.kind).toBe('industrial'); expect(his).toHaveLength(1)
    const w = his[0]!, p = hartovPlace(w); expect(w.L).toBeGreaterThan(60); expect(p.x).toBe(Math.min(w.a.x, w.e.x)) // (the city's plan runs west with x)
    // it fills its bays and no more, and is hardly stretched
    expect(p.sx * HARTOV.w).toBeCloseTo(w.L / baysOf(w.L) * HARTOV.bays, 5); for (const s of [p.sx, p.sy]) { expect(s).toBeGreaterThan(0.95); expect(s).toBeLessThan(1.05) }
  })
  it('stands in no other city and no other house', () => {
    for (const club of ['panathinaikos', 'maccabi-tel-aviv', 'barcelona']) expect(isHartov(club, works.id, his[0]!)).toBe(false)
    expect(isHartov(HARTOV.club, 13137, his[0]!)).toBe(false)
  })
  it('has its bays to itself: the city kit lays no shutter over it, and lays every other bay as before', () => {
    const w = his[0]!, own = workshopFront(9, w.L, w.h, true), put = frontPieces({...w, own: hartovFront(own)}, {town: 'tlv', year: 1997}), low = put.filter(p => p.cell && p.cell[1] === 0)
    expect(hartovFront(own).ground!.filter(g => g === OPEN)).toHaveLength(HARTOV.bays)
    expect(low.map(p => p.cell![0]).sort((a, b) => a - b)).toEqual(Array.from({length: baysOf(w.L) - HARTOV.bays}, (_, i) => i + HARTOV.bays))
    // the storeys over it stand on it as they did
    expect(put.filter(p => p.cell && p.cell[1] === 1 && p.cell[0] < HARTOV.bays)).toHaveLength(HARTOV.bays)
  })
  it('is asked for before the kit takes the far wall down (cityKit.ts → REACH)', () => {
    const src = readFileSync('lib/life/rush-render/look/cityKit.ts', 'utf8'), mids = [...src.matchAll(/mid: (\d+)/g)].map(m => +m[1]!).filter(n => n > 0)
    expect(Math.min(...mids)).toBeLessThan(HARTOV_REACH.lite); expect(Math.max(...mids)).toBeLessThan(HARTOV_REACH.desk)
  })
  it('is named once to whoever stands at its door, in his own language', () => {
    // the same door in the picture and in the walk, also when the city's plan is moved to his home (level.ts moves it by 23 m)
    for (const by of [0, 23]) {
      const moved = {club: HARTOV.club, buildings: [{...works, p: works.p.map(q => ({x: q.x + by, z: q.z}))}], route: [{x: 0, z: 0}, {x: 1, z: 0}], streets: [], rooms: []} as never, q = hartovPlace(his[0]!).door
      expect(sightAt(sightsOf(moved), q.x + by, q.z, new Set())?.id).toBe('hartov'); const at = sightsOf(moved).find(z => z.id === 'hartov')!.at; expect(Math.hypot(at.x - q.x - by, at.z - q.z)).toBeLessThan(0.3)
    }
    const d = hartovPlace(his[0]!).door, list = sightsOf({club: HARTOV.club, buildings: [works], route: [{x: 0, z: 0}, {x: 1, z: 0}], streets: [], rooms: []} as never), s = sightAt(list, d.x, d.z, new Set())
    expect(sightAt(list, d.x, d.z, new Set(['hartov'] as const))).toBeNull(); expect(hoodWord(s!.key)).toContain('Har-Tov')
    for (const [l, name] of [['he', 'הר-טוב'], ['el', 'Χαρ-Τοβ']] as const) expect((JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>)[s!.key]).toContain(name)
    expect(sightsOf({club: 'panathinaikos', route: [{x: 0, z: 0}, {x: 1, z: 0}], streets: [], rooms: []} as never).some(q => q.id === 'hartov')).toBe(false)
  })
  it('has the row of trees of the air photograph before it, from the year it was planted, and none in its doorway', () => {
    const d = city as never, row = hatehiyaRow(d, 2023), w = his[0]!, door = hartovPlace(w).door
    expect(hatehiyaRow(d, 2014)).toHaveLength(0); expect(row.length).toBeGreaterThan(6)
    for (const t of row) { const out = (t.x - w.a.x) * w.nx + (t.z - w.a.z) * w.nz; expect(out).toBeGreaterThan(1.8); expect(out).toBeLessThan(3); expect(Math.hypot(t.x - door.x, t.z - door.z)).toBeGreaterThan(3.2) }
  })
  it('stands in a quarter of garages: no home with shutters and flower pots by the works, and garage things by the walls (owner, 29.12.2026)', () => {
    const near = (city as unknown as {buildings: (B & {real?: boolean; levels: number})[]}).buildings.filter(b => b.real && b.levels <= 3 && b.p.every(q => q.x > -205 && q.x < 62 && q.z > -1830 && q.z < -1700))
    expect(near.length).toBeGreaterThan(25); expect(near.filter(b => b.kind !== 'industrial').map(b => b.id)).toEqual([])
    for (const id of [3, 9, 14, 77]) expect(workshopFront(id, 40, 7, true).ground).not.toContain('g_home')
    const kit = worksKit(city as never, () => true), door = hartovPlace(his[0]!).door
    expect(new Set(kit.things.map(t => t.use))).toEqual(new Set(['tyres', 'crates', 'dumpster'])); expect(kit.stains.length).toBeGreaterThan(20)
    for (const t of kit.things) expect(Math.hypot(t.x - door.x, t.z - door.z)).toBeGreaterThan(4)
    expect(worksKit({...(city as object), club: 'panathinaikos'} as never, () => true)).toEqual({things: [], stains: []})
  })
  it('is light: one small shape, and the phone has its own pictures', () => {
    const g = readFileSync(DIR + 'front.glb'), j = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]; images?: unknown[]}
    expect(j.nodes.map(n => n.name).sort()).toEqual(['front', 'glass', 'inside', 'sign']); expect(j.images ?? []).toHaveLength(0); expect(g.length).toBeLessThan(500_000)
    for (const n of ['front', 'inside', 'sign']) { expect(existsSync(`${DIR}${n}.webp`)).toBe(true); expect(statSync(`${DIR}${n}-m.webp`).size).toBeLessThan(statSync(`${DIR}${n}.webp`).size) }
  })
})
