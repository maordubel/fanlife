/** LIFE · the world survey (the map builder's method, rule life-grown-up): every door, room, person and thing in the
 *  district is reached on foot from his front door, through gaps a body fits through, and the roads are drivable. */
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {roadsOf} from '@/lib/life/hood/drive'
import {survey} from '../scripts/life/audit/world-survey'

describe('LIFE · the district, surveyed', {timeout: 240_000}, () => {
  for (const club of ['hapoel-tel-aviv', 'olympiacos']) it(`${club}: nothing he is sent to is out of reach`, () => {
    const lv = hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1977} as never, 3)
    const r = survey(lv)
    expect(r.miss).toEqual([])
    expect(r.narrow).toEqual([])
    // every stop line of every junction stands on floor he could walk (the road is the street)
    const area = (x: number, z: number) => lv.areas.some(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1)
    for (const j of roadsOf(lv, club).junctions) for (const s of j.stops) expect(area(s.x, s.z), `${club} junction ${j.id}`).toBe(true)
  })
})
