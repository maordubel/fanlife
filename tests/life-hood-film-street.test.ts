/**
 * LIFE · a film that walks him down his own street (reviewer, 25.12.2026: the first shirt walked him ACROSS the street,
 * and the game set him down on the asphalt or metres away). In the real districts, from any pavement: he walks along the
 * street, the picture's last frame is a place he may stand, and the game takes him up in it.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {filmEnds, filmFrame, filmWay, type FilmWorld} from '@/lib/life/hood/film'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {hoodLevel} from '@/lib/life/hood/level'
import {handBack, openGround, streetYawAt} from '@/lib/life/rush/sim'

it('Act One is left alone: it goes out through his own door, and he is handed back outside it', () => {
  const w = {hero: {x: 0, z: 0}, who: {x: 1, z: 0}, toward: {x: 0, z: 9}, door: {x: 4, z: 0}} as FilmWorld
  expect(filmWay('act-child', w, () => false)).toBe(w)
})

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s · the first shirt in his street', club => {
  const district = JSON.parse(readFileSync('public/life/city/' + club + '.json', 'utf8')) as District
  const level = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), district, 1)
  const off = (x: number, z: number) => { const q = handBack(level, x, z); return Math.hypot(q.x - x, q.z - z) }
  it('ends on the pavement he walked, never on the road or in a house', () => {
    let n = 0, stayed = 0, seen = 0
    for (let x = -120; x <= 120; x += 7) for (let z = -120; z <= 120; z += 7) {
      const H = {x: level.start.x + x, z: level.start.z + z}, yaw = streetYawAt(level, H.x, H.z)
      if (Math.hypot(x, z) < 9 || yaw === null || !openGround(level, H.x, H.z) || onRoad(level.hood!.city!.district, H.x, H.z, 0)) continue
      const s = Math.sign(Math.sin(yaw) * (level.goal.x - H.x) + Math.cos(yaw) * (level.goal.z - H.z)) || 1
      const w = filmWay('shirt-in-street', {hero: H, who: H, seenFrom: level.start, toward: {x: H.x + Math.sin(yaw) * s * 60, z: H.z + Math.cos(yaw) * s * 60}} as FilmWorld, (a, b) => off(a, b) < 0.5)
      n++
      // somebody notices, on ground he may stand on, inside an upright phone's picture (half its width: 34 degrees tall at 390 x 844)
      const f = filmFrame('shirt-in-street', 3, {...w, tall: true}), c = f.cam, look = Math.atan2(c.lx - c.x, c.lz - c.z), half = Math.atan(Math.tan(17 * Math.PI / 180) * 390 / 844)
      for (const q of f.cast) { expect(off(q.x, q.z)).toBeLessThan(0.5); const d = Math.atan2(q.x - c.x, q.z - c.z) - look; expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))).toBeLessThan(half) }
      if (f.cast.length) seen++
      const e = filmEnds('shirt-in-street', w); if (!e) { stayed++; continue }
      expect(off(e.x, e.z), `${H.x},${H.z}`).toBeLessThan(1)
      // along the street, whichever way, give or take a bend
      expect(Math.abs((e.x - H.x) * Math.cos(yaw) - (e.z - H.z) * Math.sin(yaw)), `${H.x},${H.z}`).toBeLessThan(2.6)
    }
    expect(n).toBeGreaterThan(60); expect(stayed / n, `${stayed} of ${n}`).toBeLessThan(0.02); expect(seen / n, `${seen} of ${n} are noticed`).toBeGreaterThan(0.9)
  })
})
