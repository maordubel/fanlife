import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {routeTo} from '@/lib/life/hood/district'
import type {District} from '@/lib/life/hood/district/build'
import type {Level} from '@/lib/life/rush/level'

describe('LIFE real district streets', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(club + ' connects every mapped destination from home', () => {
    const district = JSON.parse(readFileSync('public/life/city/' + club + '.json', 'utf8')) as District
    const level = {hood: {city: {district}}, crossings: [], blocks: []} as unknown as Level
    const home = district.rooms.find(r => r.id === 'home')!.door
    for (const room of district.rooms) {
      const points = routeTo(level, home, room.door)
      expect(points[0]).toEqual({x: home.x, z: home.z})
      expect(points[points.length - 1]).toEqual({x: room.door.x, z: room.door.z})
      const gaps = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.z - points[i]!.z))
      expect(Math.max(...gaps), room.id).toBeLessThan(24)
      if (room.id === 'ground') expect(points.length).toBeGreaterThan(20)
    }
  })
})
