import {describe, expect, it} from 'vitest'
import {crewHere, crewsNow} from '@/lib/life/hood/crews'
import {cityLevel} from '@/lib/life/hood/district/level'
import {readDistrict} from '@/lib/life/hood/district/load'
import {hoodLevel} from '@/lib/life/hood/level'

describe('LIFE · who comes and goes together (hood/crews.ts)', {timeout: 120_000}, () => {
  it('nobody waits at the gate of a ground with no match, and the yard empties after school', () => {
    expect(crewHere('gate', {clock: 17 * 60, ground: false})).toBe(false); expect(crewHere('gate', {clock: 17 * 60, ground: true})).toBe(true)
    expect(crewHere('yard', {clock: 10 * 60, ground: false})).toBe(true); expect(crewHere('yard', {clock: 20 * 60, ground: true})).toBe(false)
    expect(crewHere(undefined, {clock: 3 * 60, ground: false})).toBe(true)
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: in the built city too, each of them once`, async () => {
    const lv = cityLevel(hoodLevel({id, skin: {strings: {}}, cast: {}, born: 1977} as never, 3), (await readDistrict(id))!, 3)
    const kids = lv.hood!.yardKids!, crews = lv.hood!.crews!
    expect(new Set(crews)).toEqual(new Set(lv.standers.filter(s => s.crew)))
    expect(kids.length).toBeGreaterThan(4); for (const k of kids) expect(lv.standers).toContain(k)
    expect(crews.filter(s => s.crew === 'gate')).toHaveLength(26)
    // everybody along the barrier inside the ground goes home with them (24.12.2026: a row of people stood in an empty stand at noon)
    expect(crews.filter(s => s.crew === 'terrace').length).toBeGreaterThan(20)
    const wall = lv.hood!.stand!.wallZ; expect(crewsNow(lv.standers, crews, {clock: 12 * 60, ground: false})!.filter(s => s.z < wall && s.role === 'fan' && !s.cast && !s.work && Math.abs(s.x) < 30 && s.z > wall - 40)).toHaveLength(0)
    const night = crewsNow(lv.standers, crews, {clock: 22 * 60, ground: false})!
    expect(night).toHaveLength(lv.standers.length - crews.length)
    expect(crewsNow(night, crews, {clock: 22 * 60, ground: false})).toBeNull()
    expect(new Set(crewsNow(night, crews, {clock: 17 * 60, ground: true}))).toEqual(new Set(lv.standers))
  })
})
