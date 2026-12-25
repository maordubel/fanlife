/** LIFE · the neighbourhood court put in order (owner, 25.12.2026: "order, cleaning and improvement in the whole area of the neighbourhood pitch") */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import {onCourt} from '@/lib/life/hood/places/court'
import {openGround} from '@/lib/life/rush/sim'
import type {District} from '@/lib/life/hood/district/build'

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: the court', club => {
  const d = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const L = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), d, 1), h = L.hood!, c = h.court!, D = h.city!.district
  const hits = (p: {x: number; z: number}[], pad = 0) => p.some(q => q.x > c.lot.x0 - pad && q.x < c.lot.x1 + pad && q.z > c.lot.z0 - pad && q.z < c.lot.z1 + pad)
  it('stands on ground of its own: no house and no second pitch under it', () => { expect(D.buildings.some(b => hits(b.p))).toBe(false); expect(D.green.some(g => g.kind === 'pitch' && hits(g.p))).toBe(false) })
  it('builds no block of ours where the town has its own houses', () => { expect(readFileSync('lib/life/rush-render/look/court.ts', 'utf8')).toContain('if (!c.town)'); expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toContain('town: !!level.hood.city') })
  it('is walked into from the street and across, and its cars stand outside the fence', () => {
    for (let z = c.mouth.z + 0.7; z < c.centre.z; z += 0.4) expect(onCourt(c, c.mouth.x, z), `z ${z}`).toBe(true)
    expect(openGround(L, c.mouth.x, c.mouth.z + 1.2)).toBe(true); expect(openGround(L, c.centre.x, c.centre.z)).toBe(true)
    const east = Math.max(...c.fence.map(f => f.x1)); for (const k of c.cars) expect(k.x0).toBeGreaterThan(east)
    for (const w of c.walls) expect(w.x1).toBeLessThanOrEqual(east + 0.01)
  })
  it('puts each of its things where it is drawn, and none in a solid one', () => {
    const f = h.fixtures!.filter(q => q.place === 'pitch'); expect(f.length).toBe(6)
    for (const q of f) expect(onCourt(c, q.x, q.z), q.object).toBe(true)
    const b = f.find(q => q.object === 'bench')!; expect(c.benches.some(r => Math.abs((r.x0 + r.x1) / 2 - b.x) < 0.2 && Math.abs(r.z0 - b.z) < 0.6)).toBe(true)
  })
})
