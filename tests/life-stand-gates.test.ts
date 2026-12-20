/** LIFE · the two gates: family on a long side at halfway, ultras behind a goal, each on the side he comes from (rule life-stand-gates) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {gateFor, groundPitch, standGates} from '@/lib/life/hood/district/standGates'

const box = [{x: -50, z: -30}, {x: 50, z: -30}, {x: 50, z: 30}, {x: -50, z: 30}]

describe('the two stand gates', () => {
  it('puts the family gate on the long side and the ultras gate at the end, toward the approach', () => {
    const g = standGates(box, {x: 80, z: 60})!
    expect(g.length).toBeCloseTo(100, 0); expect(g.width).toBeCloseTo(60, 0)
    expect(Math.abs(g.family.x)).toBeLessThan(1); expect(g.family.z).toBeCloseTo(33, 0)
    expect(g.ultras.x).toBeCloseTo(53, 0); expect(Math.abs(g.ultras.z)).toBeLessThan(1)
    // he faces the ground walking in
    expect(Math.cos(g.family.ry)).toBeLessThan(-0.99)
    expect(Math.sin(g.ultras.ry)).toBeLessThan(-0.99)
  })
  it('finds two separate gates on both real grounds', () => {
    for (const c of ['hapoel-tel-aviv', 'panathinaikos']) {
      const d = JSON.parse(readFileSync(`public/life/city/${c}.json`, 'utf8')) as {groundShape: {x: number; z: number}[]; route: {x: number; z: number}[]; green: {kind: string; p: {x: number; z: number}[]}[]}
      const pitch = groundPitch(d.groundShape, d.green)
      expect(pitch, c).not.toBeNull()
      const g = standGates(d.groundShape, d.route[d.route.length - 1]!, pitch)!
      expect(g, c).not.toBeNull()
      expect(Math.hypot(g.family.x - g.ultras.x, g.family.z - g.ultras.z), c).toBeGreaterThan(30)
      // an outline clearly longer one way is longer along the pitch; a nearly square one (Bloomfield: wider across than
      // along) is checked in the pitch's own frame instead: the pitch is longer along the axis than across it
      const squarish = Math.max(g.length, g.width) / Math.min(g.length, g.width) < 1.15
      if (!squarish) expect(g.length, c).toBeGreaterThan(g.width)
      if (c === 'panathinaikos') expect(squarish, c).toBe(false)
      const along = (q: {x: number; z: number}) => (q.x - g.centre.x) * g.axis.x + (q.z - g.centre.z) * g.axis.z
      const across = (q: {x: number; z: number}) => (q.x - g.centre.x) * -g.axis.z + (q.z - g.centre.z) * g.axis.x
      const span = (f: (q: {x: number; z: number}) => number) => Math.max(...pitch!.map(f)) - Math.min(...pitch!.map(f))
      expect(span(along), c).toBeGreaterThan(span(across))
    }
  })
  it('sends Dad and a child to the family stand, the lads to the end', () => {
    expect(gateFor({age: 9, withDad: false})).toBe('family')
    expect(gateFor({age: 30, withDad: true})).toBe('family')
    expect(gateFor({age: 17, withDad: false})).toBe('ultras')
  })
})
