/**
 * LIFE · a film that walks him down his own street (reviewer, 25.12.2026: the first shirt walked him ACROSS the street,
 * and the game set him down on the asphalt or metres away). In the real districts, from any pavement: he walks along the
 * street, the picture's last frame is a place he may stand, and the game takes him up in it.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {filmEnds, filmWay, type FilmWorld} from '@/lib/life/hood/film'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {hoodLevel} from '@/lib/life/hood/level'
import {handBack, openGround, streetYawAt} from '@/lib/life/rush/sim'

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s · the first shirt in his street', club => {
  const district = JSON.parse(readFileSync('public/life/city/' + club + '.json', 'utf8')) as District
  const level = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), district, 1)
  const off = (x: number, z: number) => { const q = handBack(level, x, z); return Math.hypot(q.x - x, q.z - z) }
  it('ends on the pavement he walked, never on the road or in a house', () => {
    let n = 0, stayed = 0
    for (let x = -120; x <= 120; x += 7) for (let z = -120; z <= 120; z += 7) {
      const H = {x: level.start.x + x, z: level.start.z + z}, yaw = streetYawAt(level, H.x, H.z)
      if (Math.hypot(x, z) < 9 || yaw === null || !openGround(level, H.x, H.z) || onRoad(level.hood!.city!.district, H.x, H.z, 0)) continue
      const s = Math.sign(Math.sin(yaw) * (level.goal.x - H.x) + Math.cos(yaw) * (level.goal.z - H.z)) || 1
      const w = filmWay('shirt-in-street', {hero: H, who: H, seenFrom: level.start, toward: {x: H.x + Math.sin(yaw) * s * 60, z: H.z + Math.cos(yaw) * s * 60}} as FilmWorld, (a, b) => off(a, b) < 0.5)
      n++
      const e = filmEnds('shirt-in-street', w); if (!e) { stayed++; continue }
      expect(off(e.x, e.z), `${H.x},${H.z}`).toBeLessThan(1)
      // along the street, whichever way, give or take a bend
      expect(Math.abs((e.x - H.x) * Math.cos(yaw) - (e.z - H.z) * Math.sin(yaw)), `${H.x},${H.z}`).toBeLessThan(2.6)
    }
    expect(n).toBeGreaterThan(60); expect(stayed / n, `${stayed} of ${n}`).toBeLessThan(0.02)
  })
})
