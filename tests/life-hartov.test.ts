import {existsSync, readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import city from '@/public/life/city/hapoel-tel-aviv.json'
import {openCourt, type District} from '@/lib/life/hood/district/build'
import {inWall} from '@/lib/life/hood/district/clear'
import {addSolids, onRoad, solidAt, treeAt} from '@/lib/life/hood/district/footprints'
import {courtDraws, courtKit, inCourt, worksCourt, worksKit, worksWall, WORKS} from '@/lib/life/hood/district/hatehiya'
import {sightAt, sightsOf} from '@/lib/life/hood/district/sights'
import {HATEHIYA_ROW, hatehiyaRow} from '@/lib/life/hood/district/streetTrees'
import {hoodWord} from '@/lib/life/hood/words'
import {workshopFront} from '@/lib/life/rush-render/look/cityFronts'
import {bowlRound, CAT_PLACES, courtCoats} from '@/lib/life/rush-render/look/courtCats'
import {boardOf, HARTOV, HARTOV_REACH, streetBays} from '@/lib/life/rush-render/look/hartov'

const DIR = 'public/life/city/hartov/', d = city as unknown as District, works = d.buildings.find(b => b.id === WORKS.building)!
const court = worksCourt(d)!, wall = worksWall(d)!, foot = (q: {x: number; z: number}, r = 0.3) => ({...q, ry: 0, hw: r, hl: r})

describe('LIFE · Har-Tov, HaTehiya 14 (rule life-hartov-front)', () => {
  it('is entered from HaTehiya, under the front range, into a court; its door is at the end (owner, 29.12.2026)', () => {
    expect(works.kind).toBe('industrial'); expect(wall.nz).toBeGreaterThan(0.9); expect(wall.L).toBeGreaterThan(65)
    expect(court.wide).toBeCloseTo(HARTOV.w, 0); expect(court.deep).toBeCloseTo(HARTOV.d, 0)
    // from the road before the gate to the door nothing stands in his way: no wall, no post, no car
    const {solids, later, cars} = courtKit(court), stop = [...solids, ...later].map(q => ({x: q.x, z: q.z, ry: Math.atan2(wall.nx, wall.nz), hw: q.w / 2, hl: q.l / 2})).concat(cars.map(q => ({...q, hw: 0.98, hl: 2.32})))
    for (let y = -2; y <= court.deep - 0.8; y += 0.5) { const q = inCourt(court, y < 9 ? court.wide / 2 : WORKS.door, y); expect(inWall([works], foot(q))).toBe(false); for (const s of stop) expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeGreaterThan(Math.min(1.5, Math.hypot(s.hw, s.hl))) }
    expect(inWall([works], foot(inCourt(court, WORKS.door, court.deep + 0.6)))).toBe(true); expect([3, 5, 7].some(o => !!onRoad(d, inCourt(court, 7, -o).x, inCourt(court, 7, -o).z, 0))).toBe(true)
    for (const c of cars) expect(inWall([works], {...c, hw: 0.98, hl: 2.32})).toBe(false)
  })
  it('is cut into the footprint by the plan itself, so a new build of the city keeps it', () => {
    const p = [{x: 0, z: 0}, {x: 60, z: 0}, {x: 55, z: -20}, {x: 5, z: -20}], o = {from: 20, wide: 14, deep: 15}, cut = [{x: 20, z: 0}, {x: 20, z: -15}, {x: 34, z: -15}, {x: 34, z: 0}]
    for (const q of [p, [...p].reverse()]) { const r = openCourt(q, o); expect(r).toHaveLength(8); for (const c of cut) expect(r.some(v => Math.hypot(v.x - c.x, v.z - c.z) < 0.11)).toBe(true) }
    expect(JSON.parse(readFileSync('content/life/city/bloomfield-streets.json', 'utf8')).courts[WORKS.building]).toEqual({from: Math.round(court.from * 2) / 2, wide: 14, deep: 15})
  })
  it('stands in no other city, and draws the street wall and the court: the kit keeps the walls behind', () => {
    for (const club of ['panathinaikos', 'maccabi-tel-aviv', 'barcelona']) expect(worksCourt({...d, club})).toBeNull()
    const own = works.p.map((a, i) => courtDraws(court, a, works.p[(i + 1) % works.p.length]!)); expect(own.filter(Boolean)).toHaveLength(5)
    const bays = streetBays(court); expect(bays).toHaveLength(6); for (const b of bays) { expect(b.sx).toBeGreaterThan(0.95); expect(b.sx).toBeLessThan(1.05); expect(b.t < court.from - 1 || b.t > court.from + court.wide - 0.1).toBe(true) }
  })
  it('hangs the blue board until 2010 and the red and white one after it (owner, 29.12.2026)', () => {
    expect([1978, 1999, 2010].map(boardOf)).toEqual(['sign-old', 'sign-old', 'sign-old']); expect([2011, 2026].map(boardOf)).toEqual(['sign-new', 'sign-new'])
  })
  it('changes while he grows up in the one street: what comes later is solid only once it is there', () => {
    let year = 1987; const live = () => year >= WORKS.board, here = {...d, trees: []} as District, q = courtKit(court).later[1]!
    addSolids(here, [{x: q.x, z: q.z, r: 0.6, live}]); expect(solidAt(here, q.x, q.z)).toBeNull(); expect(treeAt(here, q.x, q.z)).toBe(false)
    year = 2015; expect(solidAt(here, q.x, q.z)).not.toBeNull(); expect(treeAt(here, q.x, q.z)).toBe(true)
    // the street is handed the year it is now, never the year it was built in
    const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8'); expect(src).toMatch(/createHartov\(\{[^\n]*year: \(\) => yearOf\(x\)/); expect(src).toMatch(/yearOf = [^\n]*x\.yearNow\?\.\(\) \?\? x\.year/)
  })
  it('has three cats by their bowls in every year, never the same three for long (owner, 29.12.2026)', () => {
    for (let y = 1965; y < 2032; y++) { const now = courtCoats(y); expect(new Set(now).size).toBe(3); expect(courtCoats(y + 12)).not.toEqual(now); expect(courtCoats(y + 1).filter((c, i) => c !== now[i]).length).toBeLessThan(2) }
    for (const p of CAT_PLACES) { const q = inCourt(court, p.x, p.y); expect(inWall([works], foot(q, 0.2))).toBe(false); for (const c of courtKit(court).cars) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(3) }
    let k = 0; for (let t = 0; t < 80; t += 0.05) { const r = bowlRound(t, 1.02); expect(Math.abs(r.k - k)).toBeLessThan(0.05); k = r.k }
  })
  it('is named once to whoever stands in the court, in his own language, wherever the plan is moved to', () => {
    for (const by of [0, 23]) {
      const moved = {club: WORKS.club, buildings: [{...works, p: works.p.map(q => ({x: q.x + by, z: q.z}))}], route: [{x: 0, z: 0}, {x: 1, z: 0}], streets: [], rooms: []} as never, q = inCourt(court, WORKS.door, court.deep - 1.5), s = sightAt(sightsOf(moved), q.x + by, q.z, new Set())
      expect(s?.id).toBe('hartov'); expect(sightAt(sightsOf(moved), q.x + by, q.z, new Set(['hartov'] as const))).toBeNull(); expect(hoodWord(s!.key)).toContain('Har-Tov')
      for (const [l, name] of [['he', 'הר-טוב'], ['el', 'Χαρ-Τοβ']] as const) expect((JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>)[s!.key]).toContain(name)
    }
    expect(sightsOf({club: 'panathinaikos', route: [{x: 0, z: 0}, {x: 1, z: 0}], streets: [], rooms: []} as never).some(q => q.id === 'hartov')).toBe(false)
  })
  it('has the row of trees of the air photograph on its street, from the year it was planted, and none in the gate', () => {
    const row = hatehiyaRow(d); expect(HATEHIYA_ROW.from).toBe(2019); expect(hatehiyaRow({...d, club: 'panathinaikos'})).toHaveLength(0); expect(row.length).toBeGreaterThan(5)
    for (const t of row) { const out = (t.x - wall.a.x) * wall.nx + (t.z - wall.a.z) * wall.nz; expect(out).toBeGreaterThan(1.8); expect(out).toBeLessThan(3); expect(Math.hypot(t.x - inCourt(court, 7, 0).x, t.z - inCourt(court, 7, 0).z)).toBeGreaterThan(4) }
  })
  it('stands in a quarter of garages: no home with shutters and flower pots by the works, and garage things by the walls', () => {
    const near = d.buildings.filter(b => b.real && b.levels <= 3 && b.p.every(q => q.x > -205 && q.x < 62 && q.z > -1830 && q.z < -1700))
    expect(near.length).toBeGreaterThan(25); expect(near.filter(b => b.kind !== 'industrial').map(b => b.id)).toEqual([])
    for (const id of [3, 9, 14, 77]) expect(workshopFront(id, 40, 7, true).ground).not.toContain('g_home')
    const kit = worksKit(d, () => true), gate = inCourt(court, 7, 0)
    expect(new Set(kit.things.map(t => t.use))).toEqual(new Set(['tyres', 'crates', 'dumpster'])); expect(kit.stains.length).toBeGreaterThan(20)
    for (const t of kit.things) expect(Math.hypot(t.x - gate.x, t.z - gate.z)).toBeGreaterThan(6)
    expect(worksKit({...d, club: 'panathinaikos'}, () => true)).toEqual({things: [], stains: []})
  })
  it('is light: one small shape, and the phone has its own pictures', () => {
    const g = readFileSync(DIR + 'court.glb'), j = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]; images?: unknown[]}
    expect(j.nodes.map(n => n.name).sort()).toEqual(['court', 'green', 'now', 'office', 'rail', 'sign', 'street']); expect(j.images ?? []).toHaveLength(0); expect(g.length).toBeLessThan(700_000); expect(HARTOV_REACH.lite).toBeLessThan(HARTOV_REACH.desk)
    for (const n of ['court', 'street', 'office', 'cutout', 'sign-old', 'sign-new']) { expect(existsSync(`${DIR}${n}.webp`)).toBe(true); expect(statSync(`${DIR}${n}-m.webp`).size).toBeLessThan(statSync(`${DIR}${n}.webp`).size) }
  })
})
