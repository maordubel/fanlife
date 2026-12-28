import {describe, expect, it} from 'vitest'
import {courtFolk} from '@/lib/life/hood/courtFolk'
import {hoodLevel} from '@/lib/life/hood/level'
import {onLines} from '@/lib/life/hood/places/court'

const club = (id: string) => ({id, skin: {strings: {}}, cast: {}, born: 1978}) as never
describe('LIFE · who is at the court (lib/life/hood/courtFolk.ts)', () => {
  const base = hoodLevel(club('x'), 7), c = base.hood!.court!, folk = courtFolk(c)
  it('each of them is doing something: smoking, drinking, reading, or sitting on a bench and watching', () => {
    expect(new Set(folk.map(q => q.idle).filter(Boolean))).toEqual(new Set(['smoke', 'beer', 'paper'])); expect(folk.every(q => q.sit || q.idle)).toBe(true)
    for (const q of folk.filter(q => q.sit)) expect(c.benches.some(b => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1)).toBe(true)
  })
  it('none of them stands in the way in, on the lines, in a thing, or in another', () => {
    folk.forEach((q, i) => { expect(onLines(c, q.x, q.z), `${i}`).toBe(false); expect(Math.abs(q.x - c.mouth.x) > 2.9 || q.z > c.lines.z1, `${i} in the way in`).toBe(true)
      if (!q.sit) expect(c.things.some(b => q.x > b.x0 - 0.2 && q.x < b.x1 + 0.2 && q.z > b.z0 - 0.2 && q.z < b.z1 + 0.2), `${i} in a thing`).toBe(false)
      folk.forEach((p, j) => { if (j > i) expect(Math.hypot(p.x - q.x, p.z - q.z), `${i}/${j}`).toBeGreaterThan(0.6) }) })
  })
  it('the ones on the lines are children, and hold a ball, never a bottle', () => {
    const kids = base.standers.filter(s => !s.hidden && onLines(c, s.x, s.z) && s.look.size < 0.86); expect(kids).toHaveLength(4)
    for (const k of kids) expect([undefined, 'bounce']).toContain(k.idle)
    expect(kids.some(k => k.idle === 'bounce')).toBe(true)
  })
})
