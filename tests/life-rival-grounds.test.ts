/** LIFE · Nikos Goumas and Karaiskakis (rule life-rival-grounds): their years, their people, their boards and their files. */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import PLAN from '@/lib/life/hood/oaka/plan.json'
import {viewThere} from '@/lib/life/rush-render/look/groundTonight'
import {modelOf, RIVALS, rivalGround, rivalNight, rivalRows, rivalStands, type RivalId} from '@/lib/life/hood/rivals/ground'
import {toMeasured, turnMeasured} from '@/lib/life/hood/measured'
import {rivalBoards, rivalShows, RIVAL_HIDDEN} from '@/lib/life/rush-render/look/rivalBowl'
import {partFile} from '@/lib/life/rush-render/look/bloomfieldAsset'
import {movedHome, oakaYear} from '@/lib/life/hood/rivals/ground'
import {nightGround, standRoute, turnBack} from '@/lib/life/hood/standRoute'
import {hoodWord} from '@/lib/life/hood/words'
import {OUTDOOR_CELLS} from '@/lib/life/outdoorAds'

const IDS: RivalId[] = ['goumas', 'karaiskakis', 'oaka-panathinaikos']
describe('the two Athens rivals', () => {
  it('belong to their clubs and stand only in their own years', () => {
    expect(rivalGround('aek-athens')).toBe('goumas'); expect(rivalGround('olympiacos')).toBe('karaiskakis'); expect(rivalGround('panathinaikos')).toBeNull(); expect(rivalGround(null)).toBeNull()
    expect([1978, 1979, 2003, 2004].map(y => rivalStands('goumas', y))).toEqual([false, true, true, false])
    expect([2003, 2004, 2026].map(y => rivalStands('karaiskakis', y))).toEqual([false, true, true])
  })
  it('take an away night by the home side and its day, and leave the rest to the three grounds', () => {
    expect(rivalNight('AEK', '1995-04-02')).toBe('goumas'); expect(rivalNight('AEK', '1979-02-02')).toBeNull(); expect(rivalNight('AEK', '2003-12-02')).toBeNull(); expect(rivalNight('AEK', '2023-02-02')).toBeNull()
    expect(rivalNight('Olympiacos', '2005-02-02')).toBe('karaiskakis'); expect(rivalNight('Olympiacos', '1995-02-02')).toBeNull(); expect(rivalNight('PAOK', '1995-02-02')).toBeNull()
  })
  for (const id of IDS) for (const view of ['family', 'ultras', 'visitors'] as const) it(`${id}, ${view}: the crowd faces him across the grass, and his own stand is left to his own end`, () => {
    const rows = rivalRows(id, view, 2002, false)
    expect(rows.length).toBeGreaterThan(400); expect(rows.every(r => r.z < (id.startsWith('oaka') ? 30 : 20) && r.y > -6 && r.y < (id.startsWith('oaka') ? 19 : 16))).toBe(true)
    expect(rows.some(r => r.z < -90)).toBe(true); expect(rows.length, 'a crowd a phone can hold').toBeLessThan(6000); expect(rivalRows(id, view, 2002, true).length).toBeLessThan(rows.length)
    for (const z of RIVAL_HIDDEN[view]) { expect(rivalShows(`${z}.trim`, view)).toBe(false); expect(rivalShows(`${z}-mix.trim`, view)).toBe(false) }
    const y = id === 'goumas' ? 1990 : 2010, b = rivalBoards(id, view, y)
    expect(b.length).toBeGreaterThan(40); for (const q of b) expect(Object.keys(OUTDOOR_CELLS), q.ad).toContain(q.ad)
  })
  it('put his end at the other goal on an away night, looking at theirs', () => {
    for (const id of IDS) { const own = RIVALS[id].own, a = own.visitors!.at as [number, number], u = own.ultras.at as [number, number]
      expect(a[0]).toBeCloseTo(-u[0]); const gate = toMeasured(own, 'visitors', u[0], 6, 0); expect(gate.x).toBeCloseTo(0); expect(gate.z).toBeLessThan(-150)
      const face = turnMeasured('visitors', -1, 0); expect(face.x).toBeCloseTo(0); expect(face.z).toBeCloseTo(-1) }
  })
  it('ship every file a year can ask for, inside a phone\'s weight', () => {
    for (const p of ['goumas/inside-terrace', 'goumas/inside-seats', 'karaiskakis/inside-seats', 'oaka/inside-terrace', 'oaka/inside-seats', 'oaka/outside-terrace', 'oaka/outside-seats'] as const) {
      expect(existsSync(`public${partFile(p)}`), p).toBe(true); const [g, n] = p.split('/')
      const m = JSON.parse(readFileSync(`public/life/${g}/manifest.json`, 'utf8')) as {files: {file: string; bytes: number; tris: Record<string, number>}[]}, f = m.files.find(f => f.file.startsWith(n!))!; expect(f, p).toBeTruthy()
      expect(f.bytes).toBeLessThan(2_100_000)
    }
    expect(RIVALS.goumas.seats).toBe(1998)
  })
})

describe('the Olympic Stadium, one model the three clubs took in turn', () => {
  it('is the ground of a night by whose home it was that season', () => {
    const at = (who: string, days: string[]) => days.map(d => rivalNight(who, d))
    expect(at('Panathinaikos', ['1984-03-01', '1985-03-01', '1989-03-01', '1995-03-01', '2001-03-01', '2006-03-01', '2008-03-01', '2010-03-01', '2015-03-01'])).toEqual([null, 'oaka-panathinaikos', null, 'oaka-panathinaikos', null, 'oaka-panathinaikos', null, 'oaka-panathinaikos', null])
    expect(at('Olympiacos', ['1983-11-01', '1986-03-01', '1993-03-01', '1999-03-01', '2003-03-01', '2005-03-01'])).toEqual([null, 'oaka-olympiacos', null, 'oaka-olympiacos', null, 'karaiskakis'])
    expect(at('AEK', ['1984-03-01', '1986-02-02', '1999-03-01', '2005-03-01', '2021-03-01'])).toEqual(['goumas', 'oaka-aek', 'goumas', 'oaka-aek', 'oaka-aek'])
  })
  it('never counts as a club\'s own ground, and is not drawn while it was a building site', () => {
    for (const c of ['panathinaikos', 'olympiacos', 'aek-athens']) expect(rivalGround(c) ?? '').not.toContain('oaka')
    expect([1981, 1982, 2002, 2003, 2004].map(y => rivalStands('oaka-aek', y))).toEqual([false, true, true, false, true]); expect(modelOf('oaka-aek')).toBe('oaka')
  })
  it('puts him at his own end when his club is at home there, at the other goal when it is not', () => {
    expect(viewThere('oaka-panathinaikos', 'panathinaikos', 'ultras')).toBe('ultras'); expect(viewThere('oaka-panathinaikos', 'panathinaikos', 'family')).toBe('family'); expect(viewThere('oaka-olympiacos', 'panathinaikos', 'family')).toBe('visitors')
  })
  it('keeps the measures it was built from', () => {
    const [a, b] = PLAN.arch.feet as [number, number]; expect(b - a).toBe(304); expect(PLAN.arch.rise).toBe(72); expect(PLAN.arch.r * 2).toBeCloseTo(3.2); expect(PLAN.torsion.r * 2).toBeCloseTo(3.6)
    // the track is the map's: its inner edge 39 metres from the long axis, and the first row clears its outer edge
    expect(PLAN.oval.track[0]).toBe(39); expect(PLAN.oval.r).toBeGreaterThan(PLAN.oval.track[1]! + 1)
  })
})

describe('a home night in the seasons home was the Olympic Stadium', () => {
  const home = (club: string, on: string) => ({on, match: {us: 'home', home: club}})
  it('is played there, and only there', () => {
    expect(nightGround(home('Panathinaikos', '1987-10-21'))).toBe('moved'); expect(nightGround(home('Panathinaikos', '1996-04-17'))).toBe('moved')
    expect(nightGround(home('Panathinaikos', '2002-12-12'))).toBe('home'); expect(nightGround(home('Panathinaikos', '1988-10-02'))).toBe('home')
    expect(nightGround(home('AEK Athens', '1995-04-02'))).toBe('home'); expect(nightGround(home('AEK Athens', '2010-04-02'))).toBe('moved'); expect(nightGround({match: {us: 'home'}})).toBe('home')
    expect(movedHome('AEK Athens', '1995-04-02')).toBeNull(); expect(movedHome('Panathinaikos', '1995-09-27')).toBe('oaka-panathinaikos')
    expect([1983, 1984, 1987, 1988, 1989, 1999, 2000].map(y => oakaYear('panathinaikos', y))).toEqual([false, true, true, false, true, true, false])
  })
  it('names no gate of his own ground, and has him in the stand he went in by', () => {
    for (const stand of ['family', 'ultras'] as const) { const r = standRoute('panathinaikos', stand, {away: 'moved'})
      expect(r.gate).toBeNull(); expect(r.stand).toBe(stand); for (const k of [r.label, r.after]) { expect(hoodWord(k)).not.toBe(k); expect(hoodWord(k)).toContain('Olympic Stadium'); expect(hoodWord(k)).not.toMatch(/\{|\d/) }
      expect(viewThere('oaka-panathinaikos', 'panathinaikos', stand)).toBe(stand) }
    expect(turnBack('panathinaikos', 'family', {age: 20, approach: 'friends-gate', mission: 'hta-two-gates', away: true})?.gate).toBeNull()
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toContain("nightGround(nights[id]) !== 'moved'"); expect(host).toContain("=== 'moved' ? null : storyVars.ultras")
  })
})
