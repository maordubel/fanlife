import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {FOOTFALL, footfall, fromWay} from '@/lib/life/hood/district/footfall'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'
import {lane, walkerAt, type Walker} from '@/lib/life/rush/level'

const walker = (x: number, z = 0): Walker => ({path: lane([[x, z], [x, z + 90]]), x: 0, z0: 5, v: 1.2, span: [0, 0], look: {} as Walker['look']})
describe('LIFE · the people walk where he walks (lib/life/hood/district/footfall.ts)', () => {
  const way = [{x: 0, z: 0}, {x: 0, z: 90}]
  it('takes from the far streets, gives to his, and never makes more people', () => {
    const was = [walker(5), walker(100), ...Array.from({length: 12}, (_, i) => walker(400 + i * 50))], now = footfall(was, way, path => ({...walker(5), path}))
    const at = (l: readonly Walker[], a: number, b: number) => l.filter(w => { const d = fromWay(w.path!, way); return d >= a && d < b }).length
    expect(now.length).toBeLessThanOrEqual(was.length); expect(at(now, 0, FOOTFALL.near)).toBe(Math.floor(90 / FOOTFALL.every))
    expect(at(now, FOOTFALL.near, FOOTFALL.far)).toBe(1); expect(at(now, FOOTFALL.far, Infinity)).toBe(4)
  })
  for (const [id, least] of [['hapoel-tel-aviv', 5], ['panathinaikos', 2.8]] as const) it(`${id}: on his way there are people about, wherever he is on it`, () => {
    const l = cityLevel(hoodLevel({id, cast: {}, skin: {}} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District, 1), line = l.hood!.city!.district.bus!.line
    let sum = 0, n = 0
    for (const t of [60, 300, 900]) { const p = l.walkers.map(w => walkerAt(w, t)); for (const q of line) { sum += p.filter(b => Math.hypot(b.x - q.x, b.z - q.z) < 30).length; n++ } }
    expect(sum / n).toBeGreaterThan(least)
  }, 60000)
})
