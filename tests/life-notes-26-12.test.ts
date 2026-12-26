/** LIFE · the owner's play notes of 26.12.2026: the court's way in, people through walls, the ride he could not enjoy */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodAmbient, spotAt} from '@/lib/life/hood/ambient'
import {hoodLevel} from '@/lib/life/hood/level'
import {BUS, drive, rideTo} from '@/lib/life/hood/district/bus'
import {cityLevel} from '@/lib/life/hood/district/level'
import {behindFront} from '@/lib/life/hood/district/footprints'
import {cityAir} from '@/lib/life/hood/soundScene'
import {walkerAt} from '@/lib/life/rush/level'
import {openGround} from '@/lib/life/rush/sim'
import type {District} from '@/lib/life/hood/district/build'

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: the street he walks', club => {
  const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const L = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1), H = L.hood!, D = H.city!.district
  it('the court is walked into from his own door, and two can pass at its mouth', () => {
    const C = H.court!, S = 0.5, key = (i: number, j: number) => i * 100_003 + j, i0 = Math.round(L.start.x / S), j0 = Math.round(L.start.z / S), q = [[i0, j0]], seen = new Set([key(i0, j0)])
    const mid = {x: C.mouth.x, z: C.mouth.z + 1.5}; let there = false
    for (let h = 0; h < q.length && !there; h++) { const [i, j] = q[h] as [number, number]; if (Math.hypot(i * S - mid.x, j * S - mid.z) < 1) there = true
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) if (!seen.has(key(a, b)) && Math.hypot(a * S - L.start.x, b * S - L.start.z) < 320 && openGround(L, a * S, b * S)) { seen.add(key(a, b)); q.push([a, b]) } }
    expect(there).toBe(true)
    let wide = 0; for (let x = C.mouth.x - 5; x <= C.mouth.x + 5; x += 0.25) if (openGround(L, x, C.mouth.z + 0.4)) wide += 0.25
    expect(wide).toBeGreaterThan(4)
  })
  it('nobody walks through a wall, a fence or a parked thing', () => {
    const through = (p: {x: number; z: number}) => behindFront(D, p.x, p.z) || L.blocks.some(b => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1)
    const lines = [...new Map(L.walkers.map(w => [w.path, w])).values()], bad = lines.filter(w => { const T = w.path!.cum.at(-1)! / w.v; for (let t = 0; t < T; t += 0.3) if (through(walkerAt({...w, z0: 0}, t))) return true; return false })
    expect(lines.length).toBeGreaterThan(50); expect(bad.length).toBe(0)
    const amb = hoodAmbient(L), walk = amb.spots.filter(s => s.v); expect(walk.length).toBeGreaterThan(2); expect(amb.ball).toBeTruthy()
    for (const s of amb.spots) for (let t = 0; t < 200; t += 0.5) expect(through(spotAt(s, t)) && s.kind !== 'kiosk' && s.kind !== 'kids', `${s.id} ${t}`).toBe(false)
  })
  it('the bus drives at a street\'s pace on every ride, and never leaps but behind the dark', () => {
    const bus = D.bus!
    for (let i = 0; i < bus.stops.length; i += 5) for (let j = 0; j < bus.stops.length; j += 7) { if (i === j) continue; const total = i * 137 + j * 211 + 60, dur = rideTo(bus, i, j).dur
      let u = 0; for (let t = 0; t <= dur; t += 0.05) { const d = drive(t, Math.min(BUS.maxRide, Math.max(BUS.minRide, Math.min(total, BUS.leg * 2) / BUS.speed + BUS.ramp)), total); expect(d.u).toBeGreaterThanOrEqual(u - 0.01); if (d.u - u > 0.05 * 17) expect(d.dark).toBeGreaterThan(0.85); u = d.u } }
    const end = drive(99, 10, 400); expect(end.u).toBeCloseTo(400, 3); expect(end.k).toBeCloseTo(1, 5)
  })
})

it('far from the sea its wash is not heard at all', () => {
  const at = (toSea: number) => cityAir({club: 'hapoel-tel-aviv', year: 1983, clock: 20 * 60, covered: false, toSea}).level
  expect(at(900)).toBe(0); expect(at(40)).toBeGreaterThan(0.2)
})
