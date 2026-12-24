/** LIFE · the world survey (the map builder's method, rule life-grown-up): every door, room, prop, person, sticker and
 *  thing he is sent for in the district is reached on foot from his front door, through gaps a body fits through, and the
 *  roads are drivable. */
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {roadsOf} from '@/lib/life/hood/drive'
import {storyLevel} from '@/lib/life/hood/story/play'
import {survey} from '../scripts/life/audit/world-survey'

describe('LIFE · the district, surveyed', {timeout: 240_000}, () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos', 'olympiacos']) it(`${club}: nothing he is sent to, nothing lying about, is out of reach`, () => {
    const lv = hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1977} as never, 3)
    const sl = storyLevel(lv)
    // every step of every mission, and every thing on the ground: what he is sent for and the stickers on the pavements
    const extra = [...sl.level.pickups.map((p, i) => ({id: `${p.kind === 'sticker' ? 'sticker' : 'pickup'}:${i}`, x: p.x, z: p.z})), ...sl.level.steps.filter(s => s.kind !== 'talk').map((s, i) => ({id: `step:${i}:${s.key}`, x: s.x, z: s.z}))]
    const r = survey(lv, extra)
    expect(r.miss).toEqual([])
    expect(r.narrow).toEqual([])
    const area = (x: number, z: number) => lv.areas.some(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1)
    for (const j of roadsOf(lv, club).junctions) for (const s of j.stops) expect(area(s.x, s.z), `${club} junction ${j.id}`).toBe(true)
  })
})
