import {describe, expect, it} from 'vitest'
import {beamAt} from '@/lib/life/rush-render/look/beams'
import {breakPane, stepShards} from '@/lib/life/rush-render/look/shatter'

const area = (p: [number, number][]) => Math.abs(p.reduce((s, q, i) => { const n = p[(i + 1) % p.length]!; return s + q[0] * n[1] - n[0] * q[1] }, 0)) / 2

describe('LIFE · the pane that breaks', () => {
  const s = breakPane(0.95, 1.15, 1.75, 0.08, -0.1, 7)
  it('the shards are the pane: nothing missing, nothing twice, small at the blow', () => {
    expect(s.length).toBeGreaterThan(30); expect(s.length).toBeLessThan(80)
    const sum = s.reduce((n, p) => n + area(p.pts), 0); expect(sum).toBeGreaterThan(0.95 * 1.15 * 0.8); expect(sum).toBeLessThan(0.95 * 1.15 * 1.05)
    const near = s.filter(p => Math.hypot(p.x - 0.08, p.y - 1.65) < 0.2), far = s.filter(p => Math.hypot(p.x - 0.08, p.y - 1.65) > 0.4), mean = (a: typeof s) => a.reduce((n, p) => n + area(p.pts), 0) / a.length
    expect(mean(near)).toBeLessThan(mean(far))
  })
  it('it all comes down on the pavement within three seconds, out of the wall, and lies still', () => {
    let on = true, n = 0; while (on && n < 600) { on = stepShards(s, 1 / 60); n++ }
    expect(n).toBeLessThan(180); expect(s.filter(p => p.stays).length).toBeGreaterThan(3)
    for (const p of s.filter(p => !p.stays)) { expect(p.rest).toBe(true); expect(p.y).toBeCloseTo(0.02); expect(p.z).toBeGreaterThanOrEqual(0.05); expect(p.z).toBeLessThan(5) }
  })
})

describe('LIFE · headlamps on the road', () => {
  it('light falls ahead, two lamps wide, and is gone at its edge', () => {
    expect(beamAt(-1, 0)).toBe(0); expect(beamAt(3, 0)).toBeGreaterThan(0.4); expect(beamAt(13, 0)).toBeLessThan(0.02); expect(beamAt(3, 5)).toBeLessThan(0.02); expect(beamAt(3, 0.6)).toBeCloseTo(beamAt(3, -0.6))
  })
})
