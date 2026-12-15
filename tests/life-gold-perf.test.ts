import {describe, expect, it} from 'vitest'
import {frame, newPerf, PERF, report, summary} from '@/lib/life/hood/perf'
import {HOOD_WORDS} from '@/lib/life/hood/words'

/** GOLD 26 P1 "Performance": the meter a real phone carries; 22: 30 FPS phone, 60 desktop */
describe('the performance meter', () => {
  it('a steady 60 passes a desktop; a steady 30 passes a phone and fails a desktop', () => {
    const d = newPerf(); for (let i = 0; i < 300; i++) frame(d, 1000 / 60)
    expect(summary(d, false)).toMatchObject({fps: 60, ok: true, long: 0})
    const ph = newPerf(); for (let i = 0; i < 300; i++) frame(ph, 1000 / 30)
    expect(summary(ph, true).ok).toBe(true); expect(summary(ph, false).ok).toBe(false)
  })
  it('long frames and the worst second are caught; a hidden tab’s gap is not a frame', () => {
    const p = newPerf()
    for (let i = 0; i < 120; i++) frame(p, 16.7)
    for (let i = 0; i < 12; i++) frame(p, 90)
    frame(p, 30_000)
    const s = summary(p, true)
    expect(s.long).toBe(12); expect(s.worstFps).toBeLessThan(30); expect(s.minutes).toBeLessThan(0.2)
    expect(p.dts.length).toBeLessThanOrEqual(PERF.ring)
  })
  it('the copied line carries every number, and the switch has its words', () => {
    const p = newPerf(); for (let i = 0; i < 60; i++) frame(p, 20)
    expect(report(summary(p, true), {calls: 140, tris: '210k'})).toMatch(/^fps 50\/30 · ms 20 · p95 20 · worst 50 · long 0 · min 0 · calls 140 · tris 210k$/)
    for (const k of ['hood.set.perf', 'hood.perf.copy', 'hood.perf.fps']) expect(HOOD_WORDS[k as keyof typeof HOOD_WORDS]).toBeTruthy()
  })
})
