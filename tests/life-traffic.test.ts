import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {carAt, lane, type Car} from '@/lib/life/rush/level'
import {alongOf, bendsOf, driveTraffic} from '@/lib/life/rush/traffic'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'

const DT = 1 / 60
const car = (path: Car['path'], p0: number, v: number, colour = 0): Car => ({path, axis: 'z', lane: 0, dir: 1, v, p0, span: [0, 0], len: 4.4, wid: 1.9, police: false, colour})
const FAR = {x: 60, z: 30}
const drive = (cars: Car[], s: number, him: {x: number; z: number}, each?: (t: number) => void) => { let t = 0; for (let i = 0; i < s / DT; i++) { driveTraffic(cars, t, DT, him); t += DT; each?.(t) } return t }

describe('LIFE · the traffic', () => {
  const road = lane([[0, 0], [0, -200]])
  it('a car brakes before whoever stands in the road, with its lamps on, and drives on when he has gone', () => {
    const c = car(road, 0, 8), him = {x: 0, z: -70}; let hardest = 0, last = 8
    let t = drive([c], 16, him, () => { hardest = Math.max(hardest, (last - c.now!) / DT); last = c.now! })
    const p = carAt(c, t); expect(c.now).toBeLessThan(0.05); expect(c.brake).toBeGreaterThan(0.9)
    expect(p.z - him.z).toBeGreaterThan(c.len / 2 + 0.5); expect(p.z - him.z).toBeLessThan(9); expect(hardest).toBeLessThan(7.1)
    him.x = 30; for (let i = 0; i < 300; i++) { driveTraffic([c], t, DT, him); t += DT }
    expect(c.now).toBeGreaterThan(5); expect(c.brake).toBeLessThan(0.1)
  })
  it('a faster car never drives into the one in front', () => {
    const cars = [car(road, 30, 4), car(road, 8, 10)]; let least = Infinity
    drive(cars, 24, FAR, t => { least = Math.min(least, alongOf(cars[0]!, t) - alongOf(cars[1]!, t)) })
    expect(least).toBeGreaterThan(4.6)
  })
  it('it slows for a corner and swings through it', () => {
    const bent = lane([[0, 0], [0, -60], [60, -60], [60, -160]]), c = car(bent, 0, 9); let slowest = 9, click = 0, h = 0
    expect(bendsOf(bent)[1]).toBeLessThan(6)
    drive([c], 12, FAR, t => { slowest = Math.min(slowest, c.now!); const p = carAt(c, t); click = Math.max(click, Math.abs(Math.atan2(Math.sin(p.head! - h), Math.cos(p.head! - h)))); h = p.head! })
    expect(slowest).toBeLessThan(6); expect(click).toBeLessThan(0.12)
  })
  it('at the end of its street it turns into the next one and never jumps', () => {
    const a = lane([[0, 0], [0, -80]]), b = lane([[4, -84], [90, -84]]), cars = [car(a, 0, 8), car(b, 60, 7)]
    let q = carAt(cars[0]!, 0), jump = 0; drive(cars, 14, FAR, t => { const p = carAt(cars[0]!, t); jump = Math.max(jump, Math.hypot(p.x - q.x, p.z - q.z)); q = p })
    expect(jump).toBeLessThan(0.4); expect(q.x).toBeGreaterThan(5)
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: three minutes of the real street: nobody jumps beside him, nobody is inside another, and it never jams`, () => {
    const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8'))
    const l = cityLevel(hoodLevel({id, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), d, 1), him = {x: l.start.x, z: l.start.z}
    // he stands on the pavement: in no car's way
    let jumps = 0, inside = 0, looks = 0, moving = 0; const was = new Map<Car, {x: number; z: number}>()
    let t = 0; for (let i = 0; i < 180 / DT; i++) {
      driveTraffic(l.cars, t, DT, him); t += DT
      if (i % 6) continue
      const on = l.cars.filter(c => c.path).map(c => ({c, p: carAt(c, t)})).filter(o => Math.hypot(o.p.x - him.x, o.p.z - him.z) < 90)
      for (const {c, p} of on) { const w = was.get(c); if (w && Math.hypot(w.x - p.x, w.z - p.z) > 3) jumps++; looks++; if ((c.now ?? 0) > 0.5) moving++ }
      for (let m = 0; m < on.length; m++) for (let n = m + 1; n < on.length; n++) if (Math.hypot(on[m]!.p.x - on[n]!.p.x, on[m]!.p.z - on[n]!.p.z) < 1.6) inside++
      was.clear(); for (const {c, p} of l.cars.filter(c => c.path).map(c => ({c, p: carAt(c, t)}))) was.set(c, p)
    }
    expect(looks).toBeGreaterThan(500); expect(jumps / looks).toBeLessThan(0.002); expect(inside / looks).toBeLessThan(0.01); expect(moving / looks).toBeGreaterThan(0.6)
  }, 120_000)
})
