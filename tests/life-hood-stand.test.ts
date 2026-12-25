import {describe, expect, it} from 'vitest'
import {FRONT, frontRows, inStand, rowY, rowZ, standFloor, standHeight, standPlan, walkwayCrowd, GANGWAY} from '@/lib/life/hood/places/stand'
import {rng} from '@/lib/life/rush/level'

const GATE = -330, p = standPlan(GATE)

describe('LIFE · the stand is part of the street (lib/life/hood/places/stand.ts)', () => {
  it('is one floor from the street through the tunnel to the walkway, and nothing else', () => {
    expect(p.tunnel.z1).toBeGreaterThanOrEqual(GATE + 1)          // it meets the street's floor
    expect(p.tunnel.z0).toBe(p.walkway.z1)                         // and opens onto the walkway
    expect(p.wallZ).toBeLessThan(p.tunnel.z1); expect(p.wallZ).toBeGreaterThan(p.tunnel.z0) // through the wall
    expect(p.gate.w).toBeGreaterThanOrEqual(p.tunnel.x1 - p.tunnel.x0)
    expect(standFloor(p)).toHaveLength(5) // tunnel, walkway, two gangways, the rows
    expect(inStand(p, 0, p.walkway.z0 + 1)).toBe(true)
    expect(inStand(p, 0, p.walkway.z0 + 0.2)).toBe(false)          // he stops short of the barrier, not inside it
    expect(inStand(p, 0, p.walkway.z0 - 0.5)).toBe(false)          // over the barrier, no: only through a gangway
    expect(inStand(p, GANGWAY.x, p.walkway.z0 - 0.5)).toBe(true)   // the gangway goes down (owner, 15.12.2026: among the fans)
    expect(inStand(p, 0, p.walkway.z0 - 4.5)).toBe(true)           // and along the rows below
    expect(inStand(p, p.tunnel.x1 + 2, p.wallZ)).toBe(false)       // nor the wall
  })
  it('climbs to the walkway, goes down to a pitch below the street and up again across it', () => {
    expect(p.floor).toBeGreaterThan(2); expect(rowY(p, 0)).toBeCloseTo(p.floor - p.terrace.riser); expect(p.pitch.y).toBeLessThan(0)
    for (let i = 1; i < p.terrace.rows; i++) { expect(rowY(p, i)).toBeLessThan(rowY(p, i - 1)); expect(rowZ(p, i)).toBeLessThan(rowZ(p, i - 1)) }
    expect(p.pitch.y).toBeLessThan(rowY(p, p.terrace.rows - 1))
    expect(p.pitch.z1).toBeLessThan(rowZ(p, p.terrace.rows - 1))
    expect(p.pitch.x1 - p.pitch.x0).toBeGreaterThanOrEqual(100); expect(p.pitch.z1 - p.pitch.z0).toBeGreaterThanOrEqual(64)
    expect(p.far.z0).toBeLessThan(p.pitch.z0)
    expect(standHeight(p, 0, rowZ(p, 3))).toBeCloseTo(rowY(p, 3)); expect(standHeight(p, 0, p.walkway.z0 + 1)).toBe(p.floor); expect(standHeight(p, 0, p.wallZ + 1)).toBeNull()
  })
  it('leaves him the way from the tunnel to the barrier, and stands everybody where there is floor or a row', () => {
    for (const seed of [1, 7, 42]) {
      const w = walkwayCrowd(p, rng(seed))
      expect(w.length).toBeGreaterThan(4)
      for (const s of w) { expect(inStand(p, s.x, s.z)).toBe(true); expect(Math.abs(s.x)).toBeGreaterThanOrEqual(2.2) }
      const f = frontRows(p, rng(seed))
      expect(f.length).toBeGreaterThan(8)
      for (const s of f) { expect(Math.abs(s.x)).toBeLessThanOrEqual(FRONT.half + 0.2); expect(standHeight(p, s.x, s.z)).not.toBeNull(); expect(Math.abs(s.face - Math.PI)).toBeLessThan(0.2) }
    }
  })
})
