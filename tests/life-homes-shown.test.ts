import {describe, expect, it} from 'vitest'
import {DOOR_HOLD, FAMILY_FROM, heldAt, HOMES, homeShown, homesShut} from '@/lib/life/hood/homesShown'
import {VENUES} from '@/lib/life/hood/places/venue'
import {hoodLevel} from '@/lib/life/hood/level'
import {districtModel} from '@/lib/life/hood/district'
import {placeAt} from '@/lib/life/hood/run'
import {FLAT_MISSIONS, FLATS} from '@/lib/life/hood/story/grownup'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'

const life = (age: number, flags = {}, mission: string | null = null) => ({age, flags, mission})
describe('LIFE · a home is shown when the story comes to it (rule life-place-signs)', () => {
  it('a boy, a teenager and a man still at his parents’ know none of the four; everybody else’s places are never shut', () => {
    for (const age of [6, 8, 12, 18, 21, 24]) expect([...homesShut(life(age))].sort()).toEqual([...HOMES].sort())
    for (const id of VENUES.filter(v => !(HOMES as readonly string[]).includes(v))) expect(homesShut(life(6)).has(id), id).toBe(false)
  })
  it('the three flats come in together the moment he goes out to look for one, and stay known', () => {
    expect([...homesShut(life(21, {}, 'move-out'))]).toEqual(['adult_home'])
    expect([...homesShut(life(22, {'home:own': true}))]).toEqual(['adult_home'])
    expect(homeShown('flat_luxury', life(20, {}, 'move-out'))).toBe(false)
  })
  it('the family home comes in the grown years, to a man who has left his parents’', () => {
    expect(homeShown('adult_home', life(FAMILY_FROM - 1, {'home:own': true}))).toBe(false); expect(homeShown('adult_home', life(FAMILY_FROM))).toBe(false)
    expect(homesShut(life(FAMILY_FROM, {'home:own': true})).size).toBe(0)
  })
  it('no mission sends him to a door that is still shut', () => {
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) { const to = JSON.stringify([m.place, a.steps])
      for (const id of HOMES) if (to.includes(`"${id}"`)) {
        const has = m.needs?.has ?? m.needs?.any ?? [], own = m.id !== 'move-out'
        // whoever is sent to a flat after the first has one already: the mission's own needs say so
        if (own) expect(has.some(f => FLATS.some(k => f === `flat:${k}`) || f === 'flat:behind'), `${m.id}/${a.id}`).toBe(true)
        expect(homeShown(id, life(m.age, own ? {'home:own': true} : {}, m.id)), `${m.id}/${a.id} → ${id}`).toBe(true) } }
    expect(FLAT_MISSIONS.map(m => m.id)).toContain('move-out')
  })
  it('until then it has no name in the street and is not on the map', () => {
    const lv = hoodLevel({id: 'hapoel-tel-aviv', skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 7), h = lv.hood!, q = h.places.find(p => p.id === 'flat_cheap')!
    expect(placeAt(lv, q.x, q.z)?.id).toBe('flat_cheap')
    h.shut = homesShut(life(8))
    expect(placeAt(lv, q.x, q.z)?.id).not.toBe('flat_cheap'); expect(districtModel(lv).places.map(p => p.id).filter(id => (HOMES as readonly string[]).includes(id))).toEqual([])
    h.shut = homesShut(life(FAMILY_FROM, {'home:own': true})); expect(districtModel(lv).places.map(p => p.id)).toEqual(expect.arrayContaining([...HOMES]))
  })
  it('the shut door holds him on the step and nowhere else', () => {
    for (const dir of [1, -1]) { const p = {door: {x: 10, w: 1.6}, frontZ: 50, dir}
      expect(heldAt(p, 10, 50 + dir * 0.2)).toBe(50 - dir * DOOR_HOLD); expect(heldAt(p, 10, 50 - dir * 0.1)).toBe(50 - dir * DOOR_HOLD)
      expect(heldAt(p, 10, 50 - dir * 2)).toBeNull(); expect(heldAt(p, 13, 50 - dir * 0.1)).toBeNull(); expect(heldAt(p, 10, 50 + dir * 6)).toBeNull() }
  })
})
