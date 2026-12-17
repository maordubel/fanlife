import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {inPoly, nearestOn} from '@/lib/life/hood/district/build'
import type {District} from '@/lib/life/hood/district/build'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos']
describe('LIFE city district (real map, 17.12.2026)', () => {
  it('geometry helpers', () => {
    expect(inPoly([{x: 0, z: 0}, {x: 10, z: 0}, {x: 10, z: 10}, {x: 0, z: 10}], {x: 5, z: 5})).toBe(true)
    expect(nearestOn([{x: 0, z: 0}, {x: 10, z: 0}], {x: 5, z: 3}).d).toBeCloseTo(3)
  })
  for (const club of CLUBS) it(`${club}: rooms stand on real streets, never inside green, ground ahead (−z)`, () => {
    expect(existsSync(`public/life/city/${club}.json`)).toBe(true)
    const d = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
    expect(d.licence).toMatch(/OpenStreetMap/)
    const ids = new Set(d.rooms.map(r => r.id))
    for (const id of ['home', 'ground', 'kiosk', 'school', 'pitch', 'cafe', 'club-store', 'fanlife-store']) expect(ids.has(id as never)).toBe(true)
    const ground = d.rooms.find(r => r.id === 'ground')!
    expect(ground.at.z).toBeLessThan(-400)
    expect(Math.abs(ground.at.x)).toBeLessThan(120)
    for (const r of d.rooms) {
      if (r.basis === 'design') expect(d.green.some(g => inPoly(g.p, r.at))).toBe(false)
      const onStreet = Math.min(...d.streets.filter(s => s.cls !== 'pedestrian').map(s => nearestOn(s.p, r.door).d - (s.road / 2 + s.walk)))
      expect(onStreet).toBeLessThan(1)
    }
  })
})
