/**
 * The street's fixes of 21.12.2026, held as pure rules: no tree stands in a house or a room's lot (the owner's report: "a
 * tree in the middle of the house blocks the camera"), every trunk that is drawn is walked round (Panathinaikos' orange
 * trees were walked through), the street furniture at body height is solid, no lane dash runs into a zebra or across a
 * junction, and a person near the skinned body's line does not flip between his two bodies.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {inPoly, type District} from '@/lib/life/hood/district/build'
import {streetTrees, LOT_MARGIN} from '@/lib/life/hood/district/streetTrees'
import {treeAt} from '@/lib/life/hood/district/footprints'
import {STREET_SOLIDS} from '@/lib/life/hood/district/streetSolids'
import {CROSSING_CLEAR, dashToCrossing, laneMarks} from '@/lib/life/hood/district/laneMarks'
import {SKIN_TIER, skinnedNext} from '@/lib/life/rush-render/human/skinTier'

type V = {x: number; z: number}
const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const load = (id: string) => JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
const edgeDist = (p: V[], q: V) => { let m = Infinity; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j]!, b = p[i]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }

describe('the street on the real districts (21.12.2026)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const build = (id: string) => cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)

  for (const id of CLUBS) describe(id, () => {
    const l = build(id), d = l.hood!.city!.district, lots = l.hood!.city!.lots
    const trees = streetTrees(d, lots)

    it('the street has its trees', () => {
      expect(trees.length).toBeGreaterThan(id === 'panathinaikos' ? 150 : 500)
      if (id === 'panathinaikos') expect(trees.every(t => t.kind === 'orange')).toBe(true)
    })
    it('no tree trunk inside a room\'s lot or a building, nor within 1.5 m of either (the home included)', () => {
      expect(LOT_MARGIN).toBeGreaterThanOrEqual(1.5)
      for (const t of trees) {
        for (const r of lots) expect(t.x > r.x0 - LOT_MARGIN && t.x < r.x1 + LOT_MARGIN && t.z > r.z0 - LOT_MARGIN && t.z < r.z1 + LOT_MARGIN, `${id} tree ${t.x.toFixed(1)},${t.z.toFixed(1)} in a lot`).toBe(false)
        for (const b of d.buildings) {
          if (Math.abs(b.p[0]!.x - t.x) > 200 || Math.abs(b.p[0]!.z - t.z) > 200) continue
          expect(inPoly(b.p, t), `${id} tree in building ${b.id}`).toBe(false)
          expect(edgeDist(b.p, t), `${id} tree by building ${b.id}`).toBeGreaterThanOrEqual(LOT_MARGIN)
        }
      }
    })
    it('every trunk drawn is a collider (walked round, never through)', () => {
      for (const t of trees) expect(treeAt(d, t.x, t.z), `${id} trunk ${t.kind} at ${t.x.toFixed(1)},${t.z.toFixed(1)}`).toBe(true)
      // the shoulder meets it: a step a body's half width off the trunk's centre is still blocked
      for (const t of trees.slice(0, 50)) expect(treeAt(d, t.x + 0.3, t.z), `${id} trunk edge`).toBe(true)
    })
    it('no lane dash within 4 m of a crossing, and none on another street\'s carriageway', () => {
      const {dash, crossings} = laneMarks(d)
      expect(dash.length).toBeGreaterThan(50)
      expect(CROSSING_CLEAR).toBeGreaterThanOrEqual(4)
      for (const p of dash) for (const q of crossings) if (Math.abs(p.x - q.x) < 40 && Math.abs(p.z - q.z) < 40) expect(dashToCrossing(p, q), `${id} dash ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBeGreaterThanOrEqual(CROSSING_CLEAR - 1e-6)
      // a dash's middle lies on exactly one carriageway: its own
      const roads = d.streets.filter(s => s.road > 0)
      for (const p of dash) {
        const on = roads.filter(s => s.p.some(q => Math.abs(q.x - p.x) < 250 && Math.abs(q.z - p.z) < 250) && (() => { let m = Infinity; for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z)) } return m < s.road / 2 + 0.3 })())
        expect(on.length, `${id} dash ${p.x.toFixed(1)},${p.z.toFixed(1)} on ${on.length} carriageways`).toBe(1)
      }
    })
  })
})

describe('the street furniture at body height is solid', () => {
  it('a shop\'s planter and stool, the cabinet, the café table, the kiosk stools are in the solid list', () => {
    for (const n of ['district-planter', 'district-stool', 'district-cabinet', 'district-cafe-table', 'district-kiosk-stools', 'district-bench', 'district-bin', 'district-tree', 'district-palm'])
      expect(STREET_SOLIDS.has(n), n).toBe(true)
  })
  it('the renderer reads that list and makes a real piece without stand-in boxes solid by its own footprint', () => {
    const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
    expect(src).toMatch(/const SOLID = STREET_SOLIDS/)
    expect(src).toMatch(/if \(!boxes\.length && SOLID\.has\(name\)\) solidsOf\(UNIT_BOX, list\)/)
    // the trees are streetTrees.ts' list, not laid a second time in the picture
    expect(src).toMatch(/for \(const t of streetTrees\(d, x\.lots, x\.town\)\)/)
    // Athens' orange crown above a head (centre 3.6 m, radius about 1.5: the underside over 2 m) and its trunk to it
    expect(src).toMatch(/orange\.push\(\{x: t\.x, y: 3\.6,/)
  })
})

describe('the skinned body changes with hysteresis (skinTier.ts)', () => {
  const base = {lite: true, slot: true, now: 10, since: 0}
  it('enters inside ENTER and leaves only past EXIT', () => {
    expect(skinnedNext({...base, was: false, dist: SKIN_TIER.lite.enter + 1})).toBe(false)
    expect(skinnedNext({...base, was: false, dist: SKIN_TIER.lite.enter - 1})).toBe(true)
    expect(skinnedNext({...base, was: true, dist: SKIN_TIER.lite.enter + 2})).toBe(true)
    expect(skinnedNext({...base, was: true, dist: SKIN_TIER.lite.exit + 0.5})).toBe(false)
    expect(SKIN_TIER.full.exit).toBeGreaterThan(SKIN_TIER.full.enter)
  })
  it('holds what he has for half a second after a change', () => {
    expect(skinnedNext({...base, was: true, dist: 50, now: 10.2, since: 10})).toBe(true)
    expect(skinnedNext({...base, was: true, dist: 50, now: 10.6, since: 10})).toBe(false)
    expect(skinnedNext({...base, was: false, dist: 5, now: 10.1, since: 10})).toBe(false)
  })
  it('losing his place in the budget or leaving the picture hands it back at once', () => {
    expect(skinnedNext({...base, was: true, slot: false, dist: 5, now: 10.1, since: 10})).toBe(false)
    expect(skinnedNext({...base, was: true, dist: 1e9, now: 10.1, since: 10})).toBe(false)
    // the player and the one spoken to change at once
    expect(skinnedNext({...base, was: false, dist: -1, now: 10.1, since: 10})).toBe(true)
  })
  it('a person stepping to and fro between the two lines keeps his body; a wild swing changes at most once per hold', () => {
    const run = (amp: number, rate: number, start: boolean) => { let was = start, since = -1e9, flips = 0
      // between the two lines (the phone's tier: SKIN_TIER.lite), swinging less than half the gap
      const mid = (SKIN_TIER.lite.enter + SKIN_TIER.lite.exit) / 2
      for (let f = 0; f < 600; f++) { const now = f / 60, dist = mid + Math.sin(f * rate) * amp
        const on = skinnedNext({lite: true, slot: true, was, dist, now, since}); if (on !== was) { flips++; was = on; since = now } }
      return flips }
    const within = (SKIN_TIER.lite.exit - SKIN_TIER.lite.enter) / 2 - 0.25
    expect(run(within, 0.7, false)).toBe(0)
    expect(run(within, 0.7, true)).toBe(0)
    expect(run(8, 2.1, false)).toBeLessThanOrEqual(10 / SKIN_TIER.hold + 1)
  })
})
