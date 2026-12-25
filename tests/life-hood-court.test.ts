import {describe, expect, it} from 'vitest'
import {courtLens, courtPlan, inCourt, onCourt, onLines} from '@/lib/life/hood/places/court'
import {HOOD, hoodLevel} from '@/lib/life/hood/level'
import {inArea} from '@/lib/life/rush/level'

const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), h = level.hood!, c = h.court!

describe('LIFE · the court (lib/life/hood/places/court.ts) — open asphalt beside the second side street', () => {
  it('is a lot of its own inside the world, beside the side street and open to it, clear of the school and the home', () => {
    expect(c.lot.x0).toBeGreaterThanOrEqual(level.bounds.x0); expect(c.lot.x1).toBeLessThan(-level.walk - 8)
    expect(c.lot.z0).toBeCloseTo(h.pitch.z + HOOD.sideW, 5)
    const apart = (a: {x0: number; x1: number; z0: number; z1: number}, b: typeof a) => a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0
    expect(apart(c.lot, h.yard!.lot)).toBe(true); for (const r of h.home!.floor) expect(apart(c.lot, r)).toBe(true)
    // the same plan from the same place, every time
    expect(courtPlan(h.pitch, HOOD.side, HOOD.sideW)).toEqual(c)
  })
  it('can be walked into from the story\'s place: the way in is a gap in the wall, and the asphalt is the level\'s floor', () => {
    // from the place's own point in the street, straight through the mouth, to the centre circle
    for (let k = 0; k <= 20; k++) { const x = h.pitch.x + (c.mouth.x - h.pitch.x) * Math.min(1, k / 6), z = h.pitch.z + (c.centre.z - h.pitch.z) * (k / 20)
      expect(inArea(level, x, z), `step ${k}`).toBe(true)
      expect(level.blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), `step ${k}`).toBe(false) }
    expect(onCourt(c, c.centre.x, c.centre.z)).toBe(true); expect(onLines(c, c.centre.x, c.centre.z)).toBe(true)
    // the wall, the cars, the mast and the palm are solid
    for (const t of c.things) { const x = (t.x0 + t.x1) / 2, z = (t.z0 + t.z1) / 2; expect(onCourt(c, x, z), t.id).toBe(false); expect(level.blocks.some(b => b.kind === 'court' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), t.id).toBe(true) }
    // nothing solid stands on the lines
    for (const t of c.things) expect(t.x1 <= c.lines.x0 || t.x0 >= c.lines.x1 || t.z1 <= c.lines.z0 || t.z0 >= c.lines.z1, t.id).toBe(true)
  })
  it('has the children who are always there inside its lines, and a lens that never goes into the blocks', () => {
    const kids = level.standers.filter(s => onLines(c, s.x, s.z))
    expect(kids.filter(k => !k.cast).length).toBe(4)
    // and the town's basketball players, who train here (castBook.ts)
    expect(kids.flatMap(k => k.cast ? [k.cast.id] : []).sort()).toEqual(['bb-centre', 'bb-forward', 'bb-guard', 'bb-shooter'])
    for (const [x, z] of [[c.lot.x0 - 9, c.centre.z], [c.centre.x, c.lot.z1 + 12], [c.lot.x1 + 5, c.lot.z0 - 30]] as const) { const q = courtLens(c, x, z); expect(inCourt(c, q.x, Math.max(q.z, c.lot.z0))).toBe(true); expect(q.z).toBeLessThan(c.lot.z1) }
  })
})
