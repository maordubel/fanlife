import {describe, expect, it} from 'vitest'
import {readDistrict} from '@/lib/life/hood/district/load'
import {groundWall} from '@/lib/life/hood/district/groundPlot'
import {leoforosParts, SHEET, signGeometry, wallSpots, type WallSpot} from '@/lib/life/rush-render/look/leoforosOutside'

// one straight wall along +z, the street on its +x side
const wall: WallSpot[] = Array.from({length: 9}, (_, i) => ({x: 0, z: i * 7.5, ry: 0, out: {x: 1, z: 0}}))

describe('Leoforos from the street', () => {
  it('has a gate every third bay and a shop in the others, all of it on the street side of the wall', () => {
    const p = leoforosParts(wall, false)
    expect(p.signs.filter(s => s.cell === 'gate')).toHaveLength(3)
    expect(p.shutter).toHaveLength(6)
    for (const b of [...p.steel, ...p.bars, ...p.stone, ...p.shutter, ...p.iron, ...p.lamp]) expect(b.x).toBeGreaterThan(0)
  })
  it('keeps every bay inside its own 7.5 metres, so nothing of a gate stands in the shop beside it', () => {
    const p = leoforosParts(wall.slice(0, 1), false), q = leoforosParts([{...wall[0]!}, wall[1]!], false)
    const gate = Math.max(...p.signs.map(s => s.u + s.w / 2)), shop = 7.5 - Math.max(...q.shutter.map(s => s.sz / 2), 1.87)
    expect(gate).toBeLessThan(shop)
    expect(Math.min(...p.signs.map(s => s.u - s.w / 2))).toBeGreaterThan(-(7.5 - 1.87))
  })
  it('the writing reads from the street: left to right for one who faces the wall', () => {
    const g = signGeometry([{at: wall[0]!, u: 0, y: 2, w: 2, h: 1, off: 0.1, cell: 'gate'}]), pos = g.getAttribute('position'), uv = g.getAttribute('uv')
    // facing −x with the street behind, right is −z
    expect(pos.getZ(1)).toBeLessThan(pos.getZ(0)); expect(uv.getX(1)).toBeGreaterThan(uv.getX(0)); expect(uv.getY(2)).toBeGreaterThan(uv.getY(1))
  })
  it('the sheet’s pictures do not overlap and lie inside it', () => {
    const c = Object.values(SHEET)
    for (const [x, y, w, h] of c) { expect(x + w).toBeLessThanOrEqual(1024); expect(y + h).toBeLessThanOrEqual(1024) }
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const [a, b, w, h] = c[i]!, [p, q, r, s] = c[j]!; expect(a < p + r && p < a + w && b < q + s && q < b + h).toBe(false) }
  })
  it('on the real outline: gates and shops all round it, none across a corner or a doorway', async () => {
    const ring = groundWall((await readDistrict('panathinaikos'))!)!, line = [...ring, ring[0]!], along: {x: number; z: number; ry: number; nx: number; nz: number}[] = []
    let carry = 3.75
    for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
      for (; carry < L; carry += 7.5) along.push({x: a.x + dx * carry, z: a.z + dz * carry, ry: Math.atan2(dx, dz), nx: dz, nz: -dx}); carry -= L }
    const door = along[4]!, spots = wallSpots(line, along, 1, p => Math.hypot(p.x - door.x, p.z - door.z) < 3.4), parts = leoforosParts(spots, true)
    expect(spots.length).toBeGreaterThan(along.length * 0.6)
    expect(spots.length).toBeLessThan(along.length)
    expect(parts.signs.filter(s => s.cell === 'gate').length).toBeGreaterThan(5)
    for (const s of spots) expect(Math.hypot(s.x - door.x, s.z - door.z)).toBeGreaterThan(5)
  })
})
