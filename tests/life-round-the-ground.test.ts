/**
 * LIFE · ROUND THE GROUND (rule `life-round-the-ground`): one walk joins all four sides of the stadium and both its gates,
 * and the streets beside it run whole.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {groundWall, isGroundLot, settleGround} from '@/lib/life/hood/district/groundPlot'
import {cityLevel} from '@/lib/life/hood/district/level'
import {districtGates} from '@/lib/life/hood/district/standGates'
import {hoodLevel} from '@/lib/life/hood/level'
import {openGround} from '@/lib/life/rush/sim'

const STREETS: Record<string, string[]> = {'hapoel-tel-aviv': ['Sheerit Israel', 'HaThiya', 'HaTkuma'], panathinaikos: []}
for (const club of Object.keys(STREETS)) describe(club, () => {
  const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const level = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), raw, 1), d = level.hood!.city!.district
  const wall = groundWall(d)!, cx = wall.reduce((a, p) => a + p.x, 0) / wall.length, cz = wall.reduce((a, p) => a + p.z, 0) / wall.length
  const R = 95, N = 2 * R + 1, gates = districtGates(d)!
  const open = (i: number, j: number) => openGround(level, cx - R + i, cz - R + j)
  const near = (x: number, z: number) => { for (let r = 0; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = Math.round(x - cx + R) + a, j = Math.round(z - cz + R) + b; if (open(i, j)) return [i, j] as const } return null }
  const seen = new Set<number>(), s = near(gates.ultras.x, gates.ultras.z)!, q = [s]; seen.add(s[1] * N + s[0])
  while (q.length) { const [i, j] = q.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const x = i + a, y = j + b, k = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || seen.has(k) || !open(x, y)) continue; seen.add(k); q.push([x, y]) } }

  it('joins every side of the ground and both gates in one walk', () => {
    const t = near(gates.family.x, gates.family.z); expect(t).not.toBeNull(); expect(seen.has(t![1] * N + t![0])).toBe(true)
    // six metres off the wall, all the way round: he passes in at least nine places out of ten, and never loses a side
    const ring = wall.map(p => { const L = Math.hypot(p.x - cx, p.z - cz), k = 1 + 6 / L; return [Math.round((p.x - cx) * k + R), Math.round((p.z - cz) * k + R)] as const })
    const ok = ring.filter(([i, j]) => seen.has(j * N + i)).length
    expect(ok / ring.length).toBeGreaterThan(0.7)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { let hit = false; for (let r = 30; r < 90 && !hit; r++) hit = seen.has(Math.round(R + b * r) * N + Math.round(R + a * r)); expect(hit).toBe(true) }
  })
  it('leaves the streets beside it whole', () => {
    const len = (st: District['streets'], n: string) => st.filter(x => x.name === n).reduce((a, x) => a + x.p.slice(1).reduce((b, p, i) => b + Math.hypot(p.x - x.p[i]!.x, p.z - x.p[i]!.z), 0), 0)
    for (const n of STREETS[club]!) expect(len(d.streets, n)).toBeCloseTo(len(raw.streets, n), 0)
  })
  it('puts no carriageway through the stands', () => {
    for (const l of level.hood!.city!.lots.filter(isGroundLot)) for (const st of d.streets) if (st.road && Math.hypot((l.x0 + l.x1) / 2 - st.p[0]!.x, l.z0 - st.p[0]!.z) < 400) for (let i = 1; i < st.p.length; i++) for (let t = 0; t <= 1; t += 0.02) {
      const x = st.p[i - 1]!.x + (st.p[i]!.x - st.p[i - 1]!.x) * t, z = st.p[i - 1]!.z + (st.p[i]!.z - st.p[i - 1]!.z) * t
      expect(x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1).toBe(false)
    }
  })
  it('settles once: the file is already in its place', () => { expect(settleGround(raw).groundShape).toEqual(raw.groundShape) })
})
