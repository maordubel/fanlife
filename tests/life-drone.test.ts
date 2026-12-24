import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {alongRoad, hangAt, hangOver, overBus, roofsNear} from '@/lib/life/hood/cinema/drone'
import {lineStops} from '@/lib/life/hood/district/bus'
import {cumOf} from '@/lib/life/hood/district/bus'
import type {District} from '@/lib/life/hood/district/build'

const load = (c: string) => JSON.parse(readFileSync(`public/life/city/${c}.json`, 'utf8')) as District
for (const club of ['hapoel-tel-aviv', 'panathinaikos']) describe(`the drone over ${club}`, () => {
  const d = load(club)
  it('is never inside a building or under a roof, over every place he can stand at', () => {
    for (const r of d.rooms) { const c = {x: r.door.x, z: r.door.z}, roof = roofsNear(d.buildings, c, 30), h = hangOver(roof, c)
      for (let t = 0; t < 60; t += 1.5) { const {at} = hangAt(h, c, t); expect(at.y, `${r.id} ${t}`).toBeGreaterThan(roof(at.x, at.z, 1) + 1) } }
  })
  it('flies the road over the bus: never inside a building, and never a jump', () => {
    const bus = d.bus!, cum = cumOf(bus.line), end = lineStops(bus).at(-1)!.d // (a ride runs between stops, never past them)
    let last = null as null | {x: number; z: number}, hits = 0, n = 0
    for (let u = lineStops(bus)[0]!.d; u < end; u += 2) { const {at} = overBus(bus.line, cum, u, false, 1); n++
      if (roofsNear(d.buildings, at, 2)(at.x, at.z, 0) > at.y) hits++
      if (last) expect(Math.hypot(at.x - last.x, at.z - last.z), `${u}`).toBeLessThan(3.2); last = at }
    expect(hits, `${hits} of ${n}`).toBe(0)
  })
  it('looks along the street over the bus, never down at the asphalt: the end of the road stands in the upper half', () => {
    const bus = d.bus!, cum = cumOf(bus.line), a = lineStops(bus)[0]!.d, b = lineStops(bus).at(-1)!.d
    for (const k of [0, 0.5, 1]) for (let u = a + 20; u < b - 20; u += 25) { const {at, look, fov} = overBus(bus.line, cum, u, false, k), down = Math.atan2(at.y - look.y, Math.hypot(at.x - look.x, at.z - look.z)) * 180 / Math.PI
      expect(down, `${k} ${u}`).toBeGreaterThan(0); expect(down, `${k} ${u}`).toBeLessThan(fov / 2 - 8)
      const b = alongRoad(bus.line, cum, u), q = Math.atan2(b.x - at.x, b.z - at.z) - Math.atan2(look.x - at.x, look.z - at.z); expect(Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) * 180 / Math.PI, `the bus at ${u}`).toBeLessThan(9.1) }
  })
  it('a line of road goes straight on past its ends', () => { const bus = d.bus!, cum = cumOf(bus.line), p = alongRoad(bus.line, cum, -10), q = bus.line[0]!; expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(10, 3) })
})
