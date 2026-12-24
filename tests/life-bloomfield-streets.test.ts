/** The streets round Bloomfield as they stood (the municipality's own air photograph of 1997, docs/life/bloomfield-reference.md). */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {inPoly, nearestOn, standsIn, type DBuilding, type District} from '@/lib/life/hood/district/build'
import {behindFront, setGroundYear} from '@/lib/life/hood/district/footprints'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'

const d = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8')) as District
const mid = (b: DBuilding) => ({x: b.p.reduce((s, q) => s + q.x, 0) / b.p.length, z: b.p.reduce((s, q) => s + q.z, 0) / b.p.length})
const ground = {x: -24, z: -1658}, near = (r: number) => d.buildings.filter(b => { const m = mid(b); return Math.hypot(m.x - ground.x, m.z - ground.z) < r })
const park = d.green.find(g => g.name === 'Groningen')!

describe('the streets round Bloomfield', () => {
  it('stands no invented block near the ground', () => {
    expect(near(170).length).toBeGreaterThan(40)
    expect(near(170).filter(b => b.kind === 'fill')).toEqual([])
    expect(near(170).filter(b => !b.real)).toEqual([])
  })
  it('keeps Gan Groningen a garden: no house in it in his childhood, and its crowns', () => {
    expect(d.buildings.filter(b => standsIn(b, 1986) && inPoly(park.p, mid(b)))).toEqual([])
    expect(d.trees!.filter(t => inPoly(park.p, t)).length).toBeGreaterThan(80)
    expect(d.paths!.length).toBeGreaterThan(8)
  })
  it('runs one long works along HaThiya, as long as it was, and it is a works', () => {
    const b = d.buildings.find(q => q.id === 13138)!, xs = b.p.map(q => q.x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(75); expect(b.kind).toBe('industrial')
  })
  it('raises nothing before its year and keeps nothing after it: a house of 2019, the sheds before the rebuild', () => {
    const later = d.buildings.find(b => b.id === 71210)!; expect([standsIn(later, 1986), standsIn(later, 2020)]).toEqual([false, true])
    const gone = d.buildings.filter(b => b.to); expect(gone.length).toBeGreaterThan(12)
    for (const b of gone) expect([standsIn(b, 1986), standsIn(b, 2020)]).toEqual([true, false])
  })
  it('is no wall where nothing is drawn: a shed that is gone is walked over, and stood in his childhood', () => {
    const city = cityLevel(hoodLevel({id: 'hapoel-tel-aviv', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), d, 1).hood!.city!.district
    const solid = (b: DBuilding) => { const m = mid(b); return behindFront(city, m.x, m.z) }, gone = city.buildings.filter(b => b.to), later = city.buildings.find(b => b.real && b.y && b.y > 1990 && !city.buildings.some(q => q !== b && inPoly(q.p, mid(b))))!
    setGroundYear(city, 1986); const then = gone.filter(solid); expect(then.length).toBeGreaterThan(12); expect(solid(later)).toBe(false)
    setGroundYear(city, 2020); expect(solid(later)).toBe(true)
    for (const b of then) { const m = mid(b); if (!city.buildings.some(q => !q.to && inPoly(q.p, m))) expect(solid(b), String(b.id)).toBe(false) }
    setGroundYear(city, null)
  })
  it('leaves every street its width', () => {
    for (const b of near(170)) for (const s of d.streets) if (s.road > 0) for (const q of b.p) expect(nearestOn(s.p, q).d, `${b.id} in ${s.name}`).toBeGreaterThan(s.road / 2)
  })
  it('puts the basketball hall in the north of the town, by the river, not beside the football', () => {
    const hall = d.rooms.find(r => r.id === 'hall')!; expect(hall.door.z).toBeGreaterThan(180)
  })
})
