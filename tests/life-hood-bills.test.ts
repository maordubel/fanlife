import {describe, expect, it} from 'vitest'
import {BILL, billSpots, lampPosts, type BillFront, type BillLevel} from '@/lib/life/hood/boards'
import {allPaperColours, billsFor, CLUB_SHARE, eraOf, PAPER, TOWN_SCRIPT, townOfClub, kindOfVariant, PAPER_KINDS} from '@/lib/life/hood/bills'
import {LIFE_TOWNS} from '@/lib/life/flowArtSpec'

const level: BillLevel = {
  half: 7, walk: 11, seed: 12345, crossings: [-62, -134, -212], goal: {z: -327}, bounds: {z1: 20},
  hood: {door: {x: -10.6, z: 6.5}, school: {x: 38, z: -69}, kiosk: {x: -9.9, z: -51.5}, pitch: {z: -134, d: 12.4}, people: [{x: -9.1, z: 7.2}, {x: 8.9, z: 3.5}, {x: -8, z: -51.5}, {x: 8.6, z: -125}], home: {rooms: {room: {z0: -0.1}, kitchen: {z1: 13.1}}}},
}
// a street of fronts that touch: widths 7..16, both sides
const fronts: BillFront[] = []
for (const s of [-1, 1]) { let z = 36; let i = 0; while (z > -320) { const W = 7 + ((i * 5 + (s > 0 ? 3 : 0)) % 10); fronts.push({s, zc: z - W / 2, W, lift: i % 9 === 4 ? 3 : 0}); z -= W; i++ } }
const trees = [-1, 1].flatMap(s => { const t: {x: number; z: number; r: number}[] = []; for (let z = 18; z > -300; z -= 15) t.push({x: s * 8.25, z, r: 1.6}); return t })

describe('LIFE · where the street\'s paper hangs (billSpots)', () => {
  const spots = billSpots(level, {fronts, blockers: trees})
  it('has paper, within the draw budget, deterministic', () => {
    expect(spots.length).toBeGreaterThan(20); expect(spots.length).toBeLessThanOrEqual(BILL.max)
    expect(billSpots(level, {fronts, blockers: trees})).toEqual(spots)
    expect(billSpots(level, {fronts, blockers: trees, lite: true}).length).toBeLessThanOrEqual(BILL.lite)
  })
  it('hangs on the wall band, flat to the wall, facing the road', () => {
    for (const s of spots.filter(b => b.kind !== 'kiosk')) {
      expect(Math.abs(s.x)).toBeGreaterThan(level.walk - 0.15); expect(Math.abs(s.x)).toBeLessThan(level.walk); expect(s.nx).toBe(-Math.sign(s.x)); expect(s.nz).toBe(0)
      expect(s.y - s.h / 2).toBeGreaterThanOrEqual(BILL.foot - 1e-9); expect(s.y + s.h / 2).toBeLessThanOrEqual(s.kind === 'hoarding' ? BILL.hoardTop : BILL.head + 1e-9)
    }
  })
  it('is never behind a tree or a post, over a side street, a door, the school, the kiosk, a person, the flat or the court', () => {
    const block = [...lampPosts(level), ...trees]
    for (const s of spots.filter(b => b.kind !== 'kiosk')) {
      const side = Math.sign(s.x)
      for (const b of block) if (Math.sign(b.x) === side) expect(Math.abs(b.z - s.z), `bill at ${s.z} behind a blocker at ${b.z}`).toBeGreaterThanOrEqual(b.r + BILL.view + s.w / 2 - 1e-9)
      for (const c of level.crossings) expect(Math.abs(s.z - c)).toBeGreaterThanOrEqual(BILL.cross + s.w / 2 - 1e-9)
      const h = level.hood!
      for (const f of [h.door, h.school, h.kiosk, ...h.people]) expect(Math.hypot(f.x - s.x, f.z - s.z)).toBeGreaterThanOrEqual(BILL.fixture + s.w / 2 - 1e-9)
      if (side < 0) expect(s.z < -0.7 - s.w / 2 || s.z > 13.7 + s.w / 2).toBe(true)
      expect(Math.abs(s.z - h.pitch.z)).toBeGreaterThanOrEqual(h.pitch.d / 2 + BILL.court)
    }
  })
  it('never on a front raised on pilotis', () => {
    const lifted = fronts.filter(f => f.lift)
    for (const s of spots.filter(b => b.kind === 'party')) for (const f of lifted) if (Math.sign(f.s) === Math.sign(s.x)) expect(Math.abs(s.z - f.zc) < f.W / 2 - 1.5 && Math.abs(s.z - f.zc) > f.W / 2 + 1.5).toBe(false)
  })
  it('puts the kiosk\'s two sides last, facing along the street', () => {
    const k = spots.filter(b => b.kind === 'kiosk'); expect(k.length).toBe(2); expect(k.map(b => b.nz).sort()).toEqual([-1, 1])
    expect(spots.slice(-2).every(b => b.kind === 'kiosk')).toBe(true)
  })
  it('low claims (mopeds, bins) do not hide a wall; trees do', () => {
    const low = [-1, 1].flatMap(s => { const a: {x: number; z: number; r: number}[] = []; for (let z = 30; z > -320; z -= 2.2) a.push({x: s * 7.95, z, r: 0.45}); return a })
    expect(billSpots(level, {fronts, blockers: [...trees, ...low]})).toEqual(spots)
  })
  it('without fronts only the kiosk is papered', () => { expect(billSpots(level).every(b => b.kind === 'kiosk')).toBe(true) })
})

describe('LIFE · the mix (billsFor)', () => {
  const spots = billSpots(level, {fronts, blockers: trees})
  const urls = ['/k/1986.webp', '/crest.webp', '/c/a.webp', '/c/b.webp', '/k/1983.webp', '/c/c.webp', '/c/d.webp', '/c/e.webp', '/c/f.webp', '/c/g.webp', '/c/h.webp', '/c/i.webp']
  const plan = billsFor({spots, urls, crest: '/crest.webp', seed: 99})
  it('is at most one in five the club\'s, the crest once, on the kiosk', () => {
    const club = plan.filter(p => p.what === 'club'); expect(club.length).toBeLessThanOrEqual(Math.max(2, Math.floor(spots.length / CLUB_SHARE)))
    const crests = plan.map((p, i) => p.what === 'club' && p.url === '/crest.webp' ? i : -1).filter(i => i >= 0)
    expect(crests.length).toBe(1); expect(spots[crests[0]!]!.kind).toBe('kiosk')
    expect(plan.length).toBe(spots.length)
  })
  it('is mostly the town\'s own paper, in every kind, and a sheet is one kind', () => {
    const town = plan.filter(p => p.what === 'town'); expect(town.length / plan.length).toBeGreaterThanOrEqual(0.7)
    expect(new Set(town.map(p => p.what === 'town' ? p.kind : '')).size).toBeGreaterThanOrEqual(5)
    const kind = new Map<number, string>(); for (const p of town) if (p.what === 'town') { expect(kind.get(p.variant) ?? p.kind).toBe(p.kind); kind.set(p.variant, p.kind) }
    for (const [v, k] of kind) expect(kindOfVariant(99, v)).toBe(k)
  })
  it('a club with nothing on file has the town\'s paper only', () => { expect(billsFor({spots, urls: [], crest: null, seed: 1}).every(p => p.what === 'town')).toBe(true) })
  it('the same life and year the same paper, another year another', () => {
    expect(billsFor({spots, urls, crest: '/crest.webp', seed: 99})).toEqual(plan); expect(billsFor({spots, urls, crest: '/crest.webp', seed: 100})).not.toEqual(plan)
  })
})

describe('LIFE · the town and the decade', () => {
  it('every town has a script; unknown clubs fall back to eur (latin)', () => {
    for (const t of LIFE_TOWNS) expect(TOWN_SCRIPT[t]).toBeTruthy()
    expect(townOfClub('olympiacos')).toBe('ath'); expect(TOWN_SCRIPT[townOfClub('olympiacos')]).toBe('greek'); expect(TOWN_SCRIPT[townOfClub('hapoel-tel-aviv')]).toBe('hebrew')
    expect(townOfClub('al-ahly')).toBe('cai'); expect(TOWN_SCRIPT[townOfClub('partizan-belgrade')]).toBe('cyrillic'); expect(townOfClub('nobody', null)).toBe('eur'); expect(townOfClub('nobody', 'gla')).toBe('gla')
  })
  it('eras: 1986 letterpress, 2004 glossy, nothing known the 2010s', () => {
    expect(eraOf(1986)).toBe('80s'); expect(PAPER[eraOf(1986)].mode).toBe('letterpress'); expect(PAPER[eraOf(2004)].mode).toBe('glossy'); expect(eraOf(null)).toBe('10s'); expect(eraOf(1975)).toBe('80s')
  })
  it('no yellow in any stock, ink or gloss (rule 8: hue 38 to 70 at saturation 0.35 or more)', () => {
    for (const hex of allPaperColours()) {
      const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
      let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360
      expect(h >= 38 && h <= 70 && (mx ? d / mx : 0) >= 0.35, `${hex} is yellow`).toBe(false)
    }
    expect(PAPER_KINDS.length).toBe(8)
  })
})
