import {readFileSync, statSync} from 'node:fs'
import sharp from 'sharp'
import {describe, expect, it} from 'vitest'
import world from '@/club-packs/hapoel-tel-aviv/world.json'
import {HAPOEL_TA} from '@/lib/life/hood/story/tracks/hapoel-tel-aviv'
import {isYellow} from '@/lib/isYellow'
import {standsIn, type District} from '@/lib/life/hood/district/build'
import {inWall} from '@/lib/life/hood/district/clear'
import {centred} from '@/lib/life/hood/district/level'
import {cellOf, lifeYear, REAL_SIGNS, signFront, signUp, signWall} from '@/lib/life/hood/district/realSigns'
import CELLS from '@/lib/life/hood/district/signCells.json'
import {yearOf} from '@/lib/life/hood/things'
import {hoodLevel} from '@/lib/life/hood/level'
import {sightAt, sightsOf} from '@/lib/life/hood/district/sights'
import {baysOf, frontPieces} from '@/lib/life/rush-render/look/cityFronts'
import {riseOf, signShape} from '@/lib/life/rush-render/look/realSigns'
import city from '@/public/life/city/hapoel-tel-aviv.json'

const d = city as unknown as District, by = (id: string) => REAL_SIGNS.find(s => s.id === id)!
const mid = (id: string) => { const w = signWall(d, by(id))!; return {x: (w.l.x + w.r.x) / 2, z: (w.l.z + w.r.z) / 2} }
/** how far a point is from a street's line */
const toStreet = (name: string, q: {x: number; z: number}) => Math.min(...d.streets.filter(s => s.name === name).flatMap(s => s.p.slice(1).map((b, i) => { const a = s.p[i]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) })))

describe('LIFE · the real city\'s signs (rule life-real-signs)', () => {
  it('hang on real walls of the plan, on their own streets, and nowhere but in Tel Aviv', () => {
    for (const s of REAL_SIGNS) { const w = signWall(d, s); expect(w, s.id).not.toBeNull(); expect(signWall({...d, club: 'panathinaikos'}, s)).toBeNull()
      // whoever stands before it sees it: no house within six metres of the sign
      for (const o of [1.6, 3, 4.5, 6]) expect(inWall(d.buildings, {x: (w!.l.x + w!.r.x) / 2 + w!.nx * o, z: (w!.l.z + w!.r.z) / 2 + w!.nz * o, ry: 0, hw: 0.3, hl: 0.3}), `${s.id} ${o}`).toBe(false)
      for (const p of s.parts) for (const o of [1.6, 3, 4.5]) { const t = p.t ?? 0.5; expect(inWall(d.buildings, {x: w!.l.x + (w!.r.x - w!.l.x) * t + w!.nx * o, z: w!.l.z + (w!.r.z - w!.l.z) * t + w!.nz * o, ry: 0, hw: 0.3, hl: 0.3}), `${s.id} ${p.cell} ${o}`).toBe(false) } }
    for (const [id, street, far] of [['french-kiss', 'Sheerit Israel', 9], ['home-center', 'Sderot Jerusalem', 8], ['home-center-corner', 'Sheerit Israel', 9], ['abouelafia', 'Yefet', 10], ['dr-shakshuka', 'Beit Eshel', 9], ['photo-house', 'Allenby', 10]] as const) expect(toStreet(street, mid(id)), id).toBeLessThan(far)
  })
  it('stay on their walls when the game moves the plan (level.ts puts the ground\'s door on x = 0)', () => {
    const moved = centred(d), by = -d.rooms.find(r => r.id === 'ground')!.door.x; expect(by).toBeGreaterThan(20)
    for (const s of REAL_SIGNS) { const w = signWall(d, s)!, m = signWall(moved, s); expect(m, s.id).not.toBeNull(); expect(m!.l.x - w.l.x).toBeCloseTo(by, 3); expect(m!.L).toBeCloseTo(w.L, 3); expect(signFront(moved, moved.buildings.find(b => b.id === s.building)!, m!.l, m!.r)).toEqual({...s.front, bare: true}) }
  })
  it('fit their walls, above a head, and no two of one wall touch', () => {
    for (const s of REAL_SIGNS) { const w = signWall(d, s)!, h = d.buildings.find(b => b.id === s.building)!.h
      const at = s.parts.filter(p => p.kind !== 'blade').map(p => { const c = cellOf(p.cell), x = (p.t ?? 0.5) * w.L; return {x0: x - p.w / 2, x1: x + p.w / 2, y0: p.y - p.w * c.h / c.w / 2, y1: p.y + p.w * c.h / c.w / 2, kind: p.kind} })
      for (const q of at) { expect(q.x0, s.id).toBeGreaterThan(-0.3); expect(q.x1, s.id).toBeLessThan(w.L + 0.3); expect(q.y0, s.id).toBeGreaterThan(2.2); expect(q.y1, s.id).toBeLessThan(h) }
      expect(signShape(s, w).getAttribute('position').count).toBeGreaterThanOrEqual(16)
      // a plain board covers the kit's shop names (2.56 to 3 m on the kit's own storey) however tall the house's storeys are
      if (s.fascia) { const g = signShape({...s, parts: []}, w, riseOf(h)); g.computeBoundingBox(); expect(g.boundingBox!.min.y, s.id).toBeLessThan(2.56 * riseOf(h)); expect(g.boundingBox!.max.y, s.id).toBeGreaterThan(3 * riseOf(h)); expect(g.boundingBox!.max.z, s.id).toBeGreaterThan(0.11) } }
  })
  it('have their own plain front under them: no balcony, no awning of the kit before the letters', () => {
    for (const s of REAL_SIGNS) { const w = signWall(d, s)!, f = signFront(d, d.buildings.find(b => b.id === s.building)!, w.l, w.r)!; expect(f, s.id).toBeTruthy(); expect(f.plan).toHaveLength(baysOf(w.L)); expect(f.ground).toHaveLength(baysOf(w.L)); expect(f.plan).toMatch(/^[WKNS]+$/)
      const put = frontPieces({id: 1, a: w.l, e: w.r, nx: w.nx, nz: w.nz, L: w.L, h: d.buildings.find(b => b.id === s.building)!.h, main: true, open: true, own: f}, {town: 'tlv', year: 2026}); expect(put.some(p => /bal|round|box|enc|d_ac/.test(p.m)), s.id).toBe(false) }
    expect(signFront({club: 'panathinaikos'}, d.buildings.find(b => b.id === 8269)!, signWall(d, by('french-kiss'))!.l, signWall(d, by('french-kiss'))!.r)).toBeNull()
  })
  it('come and go with their years', () => {
    const kiss = (world as {rituals?: unknown[]} & Record<string, unknown>), line = JSON.stringify(kiss); expect(line).toContain('"id":"hapoel-tel-aviv-meetup-french-kiss"'); const until = /meetup-french-kiss".*?"untilYear":(\d+)/.exec(line)![1]; expect(by('french-kiss').until).toBe(Number(until))
    // the street is drawn once, in his ninth year, and stays: whatever year that is, the bakery hangs on the house that is drawn, to its last year
    for (const drawn of [1983, 1987, 1998, 1999, 2010]) { const street = {...d, buildings: d.buildings.filter(b => standsIn(b, drawn))}, up = (y: number) => REAL_SIGNS.filter(q => signUp(q, y) && signWall(street, q)).map(q => q.id)
      expect(up(2015).filter(id => id.startsWith('french-kiss')), String(drawn)).toHaveLength(1); expect(up(2016).some(id => id.startsWith('french-kiss'))).toBe(false); if (drawn >= 1987) expect(up(2005), String(drawn)).toEqual(expect.arrayContaining(['home-center', 'home-center-corner'])) }
    // the street counts two years behind his life: at 37 (2015) the bakery is there, at 38 (2016) it is not
    { const at = (age: number) => { const l = hoodLevel({id: d.club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: HAPOEL_TA.born} as never, 1).hood!.year!; return lifeYear(l + age - 11) }; expect(at(37)).toBe(yearOf(HAPOEL_TA.born, 37)); expect([37, 38].map(a => signUp(by('french-kiss-depot'), at(a)))).toEqual([true, false]) }
    // he of the game was born in 1978: not one sign is lost to his street but the bakery's later house
    { const built = HAPOEL_TA.born + 9, street = {...d, buildings: d.buildings.filter(b => standsIn(b, built))}; expect(REAL_SIGNS.filter(q => !signWall(street, q)).map(q => q.id)).toEqual(['french-kiss']) }
    // the bakery stays at its corner when its house changes, and each of its signs hangs on the house of its years
    { const w = signWall(d, by('french-kiss-depot'))!, t = by('french-kiss-depot').parts[0]!.t!, q = mid('french-kiss'); expect(Math.hypot(w.l.x + (w.r.x - w.l.x) * t - q.x, w.l.z + (w.r.z - w.l.z) * t - q.z)).toBeLessThan(3) }
    expect([1986, 1987].map(y => signUp(by('mugrabi'), y))).toEqual([true, false]); expect([2010, 2011].map(y => signUp(by('photo-house'), y))).toEqual([true, false])
    // one wall never carries two names in one year
    for (let y = 1960; y < 2032; y++) { const on = REAL_SIGNS.filter(s => signUp(s, y)).map(s => `${s.building}:${s.wall.x}`); expect(new Set(on).size, String(y)).toBe(on.length) }
    expect(REAL_SIGNS.filter(s => s.building === 31676).map(s => signUp(s, 1997))).toEqual([true, false])
  })
  it('say where they come from, and own up where the look is ours', () => {
    for (const s of REAL_SIGNS) expect(s.source.length, s.id).toBeGreaterThan(20)
    expect(REAL_SIGNS.filter(s => s.look === 'ours').map(s => s.id).sort()).toEqual(['dr-shakshuka', 'esther', 'french-kiss', 'french-kiss-depot', 'mugrabi'])
  })
  it('are one small picture, with no yellow in it and nothing over anything else', async () => {
    const box = Object.values(CELLS.cells) as number[][]
    for (const [i, a] of box.entries()) { expect(a[0]! + a[2]!).toBeLessThanOrEqual(CELLS.size); expect(a[1]! + a[3]!).toBeLessThanOrEqual(CELLS.size); for (const b of box.slice(i + 1)) expect(a[0]! < b[0]! + b[2]! && b[0]! < a[0]! + a[2]! && a[1]! < b[1]! + b[3]! && b[1]! < a[1]! + a[3]!).toBe(false) }
    for (const [n, w, kb] of [['signs', 2048, 260], ['signs-m', 1024, 130]] as const) {
      const f = `public/life/city/signs/${n}.webp`; expect(statSync(f).size / 1024).toBeLessThan(kb); const {data, info} = await sharp(readFileSync(f)).ensureAlpha().raw().toBuffer({resolveWithObject: true}); expect(info.width).toBe(w)
      let bad = 0, all = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 127) { all++; if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) bad++ } expect(bad / all).toBeLessThan(0.0005)
    }
  })
  it('the French Kiss is said once, in his own language, only while it is there', () => {
    const q = mid('french-kiss'), s = sightAt(sightsOf(d), q.x + 0.5, q.z - 4, new Set(['floodlights', 'hartov'] as const), 1990); expect(s?.id).toBe('kiss'); expect(sightAt(sightsOf(d), q.x + 0.5, q.z - 4, new Set(['floodlights', 'hartov'] as const), 2018)).toBeNull()
    expect(sightsOf({...d, club: 'panathinaikos'}).some(q => q.id === 'kiss')).toBe(false)
    for (const [l, name] of [['he', 'הנשיקה הצרפתית'], ['el', 'French Kiss']] as const) expect((JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>)['hood.sight.kiss']).toContain(name)
  })
})
