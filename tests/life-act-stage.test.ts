/**
 * LIFE · where a mini-game is staged in the real district (the playtest's shots, 23.12.2026: at Hapoel's pitch the yard's
 * goal stood behind a house front and the run went through the houses, with every check green). Whatever door he asks
 * at, the act gets ground that is open all the way.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {anchorInCity, toWorld} from '@/lib/life/hood/acts3d'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {hoodLevel} from '@/lib/life/hood/level'
import {openGround, streetYawAt} from '@/lib/life/rush/sim'

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s', club => {
  const district = JSON.parse(readFileSync('public/life/city/' + club + '.json', 'utf8')) as District
  const level = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), district, 1), open = (x: number, z: number) => openGround(level, x, z)
  const doors = district.rooms.filter(r => ['home', 'pitch', 'school', 'kiosk', 'cafe', 'shop', 'ground'].includes(r.id))
  it.each([['kick', 10, 50], ['run', 80, 120], ['carry', 21, 50]] as const)('a %s has its whole way open from every door', (kind, need, far) => {
    expect(doors.length).toBeGreaterThan(3)
    for (const r of doors) {
      const at = {x: r.door.x + r.face.x * 3, z: r.door.z + r.face.z * 3}, t0 = performance.now()
      const a = anchorInCity(kind, at, open, streetYawAt(level, at.x, at.z), level.paths), ms = performance.now() - t0
      let bad = 0
      for (let v = -3; v <= need; v++) for (const u of [-1.5, 0, 1.5]) { const p = toWorld(a, {u, v}); if (!open(p.x, p.z)) bad++ }
      if (process.env.STAGE_LOG) console.log('ZZ', club, kind, r.id, 'bad', bad, 'off', Math.round(Math.hypot(a.x - at.x, a.z - at.z)), Math.round(ms) + 'ms')
      expect(bad, `${kind} at ${r.id}`).toBe(0); expect(Math.hypot(a.x - at.x, a.z - at.z), `${kind} at ${r.id}`).toBeLessThan(far)
    }
  })
})
