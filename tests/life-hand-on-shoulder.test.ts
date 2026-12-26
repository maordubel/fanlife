/** LIFE · a hand laid on him is on his shoulder, whatever his age (docs/rules/life-games-one-cast.md, 26) */
import {describe, expect, it} from 'vitest'
import {onShoulder, SHOULDER} from '@/lib/life/hood/acts3d/project'

const him = {x: 0, y: 0, z: 0}, dad = {x: -0.42, z: -0.08}
describe('a hand on him', () => {
  it('never lands on a boy’s throat: it goes down and out to the shoulder on his father’s side', () => {
    const h = onShoulder({x: -0.06, y: 1.14, z: 0.1}, him, 1.38, dad)
    expect(h.y).toBeCloseTo(SHOULDER.low * 1.38, 5); expect(h.x).toBeLessThan(-0.12); expect(h.y / 1.38).toBeLessThan(0.82)
  })
  it('stays where the act put it on a grown man’s arm, on somebody else, and over his head', () => {
    const arm = {x: -0.06, y: 1.14, z: 0.1}; expect(onShoulder(arm, him, 1.78, dad)).toBe(arm)
    const away = {x: 1, y: 1.14, z: 0}; expect(onShoulder(away, him, 1.38, dad)).toBe(away)
    const over = {x: 0, y: 1.7, z: 0}; expect(onShoulder(over, him, 1.38, dad)).toBe(over)
  })
})
