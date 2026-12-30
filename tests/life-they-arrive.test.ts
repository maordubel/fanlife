/** LIFE · rule life-one-yes (29.12.2026): whoever sets off for him gets to him. He stands still in the real street, facing every way, and nobody is lost on the way for good. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {comesStep, setOff, type Comes} from '@/lib/life/hood/district/comes'
import {hoodLevel} from '@/lib/life/hood/level'
import {startHood} from '@/lib/life/hood/run'
import {openGround} from '@/lib/life/rush/sim'

const AT: Record<string, [number, number][]> = {'hapoel-tel-aviv': [[-5, 101], [27.8, 0.7]], 'panathinaikos': [[8, 36], [-5.9, -23.8]]}
describe('LIFE · they arrive', () => {
  for (const id of Object.keys(AT)) it(`${id}: on the pitch and by his door, whichever way he faces`, () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const level = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), raw, 1), lost: string[] = []; let n = 0
    const homes = level.hood!.people.map(p => ({id: p.id, x: p.x, z: p.z}))
    for (const [px, pz] of AT[id]!) for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]] as const) for (let h = 0; h < 8; h++) for (const who of ['mate', 'kiosk']) {
      const run = startHood(level), x = px + dx, z = pz + dz; if (!openGround(level, x, z)) continue
      for (const s of homes) { const p = level.hood!.people.find(q => q.id === s.id)!; p.x = s.x; p.z = s.z; delete (p as {from?: unknown}).from }
      Object.assign(run.sim, {x, z, heading: h * Math.PI / 4}); if (homes.some(p => p.id === who && Math.hypot(p.x - x, p.z - z) < 6)) continue
      let c: Comes | null = null, tries = 0, last = -9, t = 0, here = false
      while (t < 90 && !here) { if (!c && t - last > 2) { last = t; c = setOff(run, who, tries++) } if (c) { const s = comesStep(c, run, 1 / 30, false); c = s.c; here = s.here } t += 1 / 30 }
      n++; if (!here) lost.push(`${who} to ${x},${z} facing ${h}/8 (${tries} tries)`)
    }
    expect(n).toBeGreaterThan(60); expect(lost).toEqual([])
  }, 240_000)
})
