import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {QUARTERS, type QuarterId} from '@/lib/life/hood/district/quarters'
import {isQuarter} from '@/lib/life/hood/district/pilot'
import {atSea} from '@/lib/life/hood/district/sea'
import {GREEN_MOST, streetTrees} from '@/lib/life/hood/district/streetTrees'
import {atMouth, framed, groundIn, outOf, quarterLevel, type QuarterDistrict} from '@/lib/life/hood/quarter/level'
import {linesAt, nameAt, ride, STOPS, stopById, stopsIn} from '@/lib/life/hood/quarter/metro'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {ownerRoute} from '@/lib/life/lock/pilots'
import {isLifePath} from '@/lib/life/lock/paths'
import {openGround} from '@/lib/life/rush/sim'
import {groundFrame, rivalOutside} from '@/lib/life/rush-render/look/rivalOutside'
import {HOOD_WORDS as EN} from '@/lib/life/hood/words'
import NAMED from '@/lib/life/hood/quarter/named.json'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8')), map = read('public/life/city/athens/map.json')
const file = (id: QuarterId): QuarterDistrict => read(`public/life/city/athens/${id}.json`)
const club = {id: 'panathinaikos', skin: {p: '#1c6a3d', s: '#ffffff', t: '#333333', strings: {}}, cast: {}, given: {}, nights: [], town: 'Athens', born: 1979} as never
const WALKED = ['exarchia', 'kentro', 'kypseli', 'nea-filadelfeia', 'piraeus'] as const

describe('the metro by its years (rule life-athens-map: a line only from the year it carried passengers there)', () => {
  it('every stop stands on the map\'s own line', () => {
    for (const s of STOPS) for (const [line, i] of s.on) { const p = map.metro.find((m: {line: number}) => m.line === line).stops[i]; expect(Math.hypot(p[0] - s.at.x, p[1] - s.at.z), `${s.id} line ${line}`).toBeLessThan(130) }
  })
  it('opens Syntagma with lines 2 and 3 and the port\'s theatre with the last stretch, and never earlier', () => {
    const at = (y: number) => stopsIn(map, y).map(s => s.id)
    expect(at(1990)).toContain('omonia'); expect(at(1990)).not.toContain('syntagma'); expect(at(1999)).not.toContain('syntagma'); expect(at(2001)).toContain('syntagma')
    expect(at(2021)).not.toContain('dimotiko-theatro'); expect(at(2023)).toContain('dimotiko-theatro')
    for (const s of stopsIn(map, 1990)) expect(linesAt(map, s, 1990).every(l => l === 1), s.id).toBe(true)
  })
  it('every open stop is reached from every other, in every year', () => {
    for (const y of [1984, 1995, 2001, 2010, 2024]) { const open = stopsIn(map, y); for (const a of open) for (const b of open) { if (a.id === b.id) continue
      const legs = ride(map, a, b, y); expect(legs.length, `${y} ${a.id} to ${b.id}`).toBeGreaterThan(0); expect(nameAt(legs[legs.length - 1]!.to)?.id).toBe(b.id); for (const l of legs) { if (l.by === 'metro') expect(l.n).toBeGreaterThan(0) } } }
  })
  it('has a name in every language', () => {
    for (const s of STOPS) for (const t of [EN, he, el] as Record<string, string>[]) expect(t[`city.stop.${s.id}`], s.id).toBeTruthy()
  })
})

describe('the quarters he walks', () => {
  for (const id of WALKED) it(`${id}: he comes up on open ground, every stair leads out, nobody of the story stands there`, {timeout: 60000}, () => {
    const d = file(id); expect(isQuarter(d.club)).toBe(true)
    for (const year of [1995, 2022]) { const open = stopsIn(map, year).map(s => ({id: s.id, name: s.sign, lines: linesAt(map, s, year) as number[]})), {level, mouths} = quarterLevel(club, d, 1, {open}), city = level.hood!.city!.district
      expect(mouths.length).toBeGreaterThan(0); expect(openGround(level, level.start.x, level.start.z)).toBe(true); expect(level.hood!.people).toEqual([]); expect(level.hood!.jobs).toEqual([])
      const trees = streetTrees(city, level.hood!.city!.lots)
      expect(trees.filter(t => t.kind === 'tree').length).toBeLessThanOrEqual(GREEN_MOST)
      for (const m of mouths) { const p = outOf(level, m); expect(openGround(level, p.x, p.z), m.stop.id).toBe(true); expect(atMouth(mouths, p)?.stop.id, m.stop.id).toBe(m.stop.id); expect(trees.some(t => Math.hypot(t.x - m.x, t.z - m.z) < 2.5), `${m.stop.id}: a tree in the stairs`).toBe(false); if (city.sea) expect(atSea(city.sea, p)).toBe(false) }
      // (the walk steps without a story: a street with no job in it once threw on every frame)
      const run = startHood(level); for (let i = 0; i < 60; i++) stepHood(run, {x: 0, z: 1, sprint: false, act: false}, 1 / 60)
      expect(Number.isFinite(run.sim.x)).toBe(true) }
  })
  it('the file he walks is not changed by the walk', () => { const d = file('exarchia'), was = JSON.stringify(d); quarterLevel(club, d, 1); expect(JSON.stringify(d)).toBe(was) })
})

describe('the two grounds from the street, by the year', () => {
  const G = (id: 'piraeus' | 'nea-filadelfeia', y: number) => { const d = file(id); return rivalOutside(id, y, d.groundShape!, d.turn) }, top = (m: {pos: number[]}) => Math.max(...m.pos.filter((_, i) => i % 3 === 1))
  it('stands where the map says, in one mesh', () => {
    for (const [id, y] of [['piraeus', 1995], ['piraeus', 2010], ['nea-filadelfeia', 1970], ['nea-filadelfeia', 1995], ['nea-filadelfeia', 2010], ['nea-filadelfeia', 2023]] as const) {
      const m = G(id, y), f = groundFrame(file(id).groundShape!); expect(m.pos.length).toBeGreaterThan(100); expect(m.pos.every(Number.isFinite)).toBe(true); expect(Math.max(...m.idx)).toBeLessThan(m.pos.length / 3); expect(m.idx.length / 3).toBeLessThan(6000)
      for (let i = 0; i < m.pos.length; i += 3) expect(Math.hypot(m.pos[i]! - f.c.x, m.pos[i + 2]! - f.c.z)).toBeLessThan(Math.hypot(f.L, f.W) + 12) }
  })
  it('Nea Filadelfeia is an empty plot between the two grounds, and the new Karaiskakis has its roof only from 2004', () => {
    expect(groundIn('nea-filadelfeia', 2010)).toBe(false); expect(top(G('nea-filadelfeia', 2010))).toBeLessThan(3); expect(top(G('nea-filadelfeia', 1995))).toBeGreaterThan(8)
    expect(top(G('piraeus', 1995))).toBeLessThan(14); expect(G('piraeus', 1995).masts).toHaveLength(4); expect(top(G('piraeus', 2010))).toBeGreaterThan(22); expect(G('piraeus', 2010).masts).toHaveLength(0)
  })
  it('the two new ones by their measures: fourteen red cantilevers over a white roof, four towers over cream walls', () => {
    const red = (m: {col: number[]; pos: number[]}, y: number) => { let n = 0; for (let i = 0; i < m.col.length; i += 3) if (m.col[i]! > 0.3 && m.col[i + 1]! < 0.06 && m.pos[i + 1]! > y) n++; return n }
    const k = G('piraeus', 2010), f = groundFrame(file('piraeus').groundShape!); expect(top(k)).toBeGreaterThan(35); expect(top(k)).toBeLessThan(38)
    // one point for each cantilever, over everything else
    const peaks = new Set<string>(); for (let i = 0; i < k.pos.length; i += 3) if (k.pos[i + 1]! > 36) peaks.add(`${Math.round(k.pos[i]! / 6)},${Math.round(k.pos[i + 2]! / 6)}`); expect(peaks.size).toBeGreaterThanOrEqual(14); expect(red(k, 24)).toBeGreaterThan(400)
    for (let i = 0; i < k.pos.length; i += 3) expect(Math.hypot(k.pos[i]! - f.c.x, k.pos[i + 2]! - f.c.z)).toBeLessThan(135)
    const a = G('nea-filadelfeia', 2023), g = groundFrame(file('nea-filadelfeia').groundShape!), high: number[] = []; expect(top(a)).toBe(35); expect(a.masts).toHaveLength(0)
    for (let i = 0; i < a.pos.length; i += 3) if (a.pos[i + 1]! > 34) high.push(Math.sign((a.pos[i]! - g.c.x) * g.u.x + (a.pos[i + 2]! - g.c.z) * g.u.z) * 2 + Math.sign(-(a.pos[i]! - g.c.x) * g.u.z + (a.pos[i + 2]! - g.c.z) * g.u.x)); expect(new Set(high).size).toBe(4)
  })
})

describe('the city\'s own list of its squares (athens-places, City of Athens open data)', () => {
  it('agrees with the map he walks: Omonia, Victoria, Monastiraki and Syntagma stand by their squares', () => {
    const N = NAMED as unknown as Record<string, [string, string, number, number][]>
    for (const [q, stop, name] of [['exarchia', 'omonia', 'ΟΜΟΝΟΙΑΣ'], ['kypseli', 'victoria', 'ΒΙΚΤΩΡΙΑΣ'], ['kentro', 'monastiraki', 'ΜΟΝΑΣΤΗΡΑΚΙΟΥ'], ['kentro', 'syntagma', 'ΣΥΝΤΑΓΜΑΤΟΣ']] as const) {
      const s = framed(file(q), stopById(stop)!.at), n = N[q]!.find(r => r[0].includes(name)); expect(n, name).toBeTruthy(); expect(Math.hypot(n![2] - s.x, n![3] - s.z), name).toBeLessThan(130) }
  })
})

describe('the door', () => {
  it('is locked with the game, and opens for Panathinaikos alone', () => {
    expect(isLifePath('/clubs/panathinaikos/life/athens')).toBe(true); expect(ownerRoute('/clubs/panathinaikos/life/athens', null, false)).toBe(true)
    for (const c of ['aek-athens', 'olympiacos', 'hapoel-tel-aviv']) expect(ownerRoute(`/clubs/${c}/life/athens`, null, false)).toBe(false)
  })
  it('leads to every quarter but his own', () => { for (const q of QUARTERS) expect(STOPS.some(s => s.quarter === q.id), q.id).toBe(true); expect(stopById('nowhere')).toBeFalsy() })
})
