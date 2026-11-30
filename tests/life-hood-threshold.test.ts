import {describe, expect, it} from 'vitest'
import {THRESHOLD, thresholdBall, thresholdHis, thresholdStart, thresholdStep} from '@/lib/life/hood/threshold'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · the ball at the threshold (lib/life/hood/threshold.ts)', () => {
  const me = {x: -9, z: 14}
  it('rolls down to his feet and stops; passing it back is his, and so is walking on', () => {
    let b = thresholdStart(0, me); expect(thresholdBall(b, 0)!.z).toBeCloseTo(me.z - THRESHOLD.from, 5); expect(thresholdHis(b, me)).toBe(false)
    // a press while it is still rolling does nothing
    expect(thresholdStep(b, 1, me, true).ev).toBeNull()
    let r = thresholdStep(b, THRESHOLD.roll, me, false); expect(r.ev).toBe('stopped'); b = r.b; expect(thresholdHis(b, me)).toBe(true)
    expect(Math.hypot(thresholdBall(b, 3)!.x - me.x, thresholdBall(b, 3)!.z - me.z)).toBeLessThan(1)
    r = thresholdStep(b, 5, me, true); expect(r.ev).toBe('passed'); b = r.b
    expect(thresholdBall(b, 5 + THRESHOLD.back / 2)!.y).toBeGreaterThan(0.5)
    r = thresholdStep(b, 5 + THRESHOLD.back + 0.01, me, false); expect(r.b.phase).toBe('gone'); expect(thresholdBall(r.b, 9)).toBeNull()
    // walking on: it is left where it stopped, and that is all
    const w = thresholdStep(thresholdStep(thresholdStart(0, me), THRESHOLD.roll, me, false).b, 30, {x: me.x, z: me.z + THRESHOLD.forget + 1}, false)
    expect(w.ev).toBe('left'); expect(w.b.phase).toBe('gone')
    // too far to reach is not his
    expect(thresholdStep(thresholdStep(thresholdStart(0, me), THRESHOLD.roll, me, false).b, 4, {x: me.x + 5, z: me.z}, true).ev).toBeNull()
  })
  it('has words', () => { for (const k of ['hood.threshold.shout', 'hood.threshold.shout.sub', 'hood.threshold.pass', 'hood.threshold.passed', 'hood.threshold.passed.sub']) expect(hoodWord(k), k).not.toBe(k) })
})
