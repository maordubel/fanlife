import {describe, expect, it} from 'vitest'
import {groundFull} from '@/lib/life/hood/groundDay'
import {soundScene} from '@/lib/life/hood/soundScene'

const H = (h: number, m = 0) => h * 60 + m
describe('people in the ground only when there is a match', () => {
  it('is empty on an ordinary day at every hour', () => { for (let m = 0; m < 1440; m += 15) expect(groundFull({matchday: false, clock: m})).toBe(false) })
  it('fills and empties on a match day', () => {
    expect(groundFull({matchday: true, clock: H(10)})).toBe(false); expect(groundFull({matchday: true, clock: H(17)})).toBe(true); expect(groundFull({matchday: true, clock: H(23)})).toBe(false)
  })
  it('is full for a live match or a film of one, whatever the day', () => { expect(groundFull({matchday: false, clock: H(9), live: true})).toBe(true); expect(groundFull({matchday: false, clock: H(9), film: true})).toBe(true) })
  it('the crowd is heard exactly when it is seen', () => {
    for (const matchday of [true, false]) for (let m = 0; m < 1440; m += 30) {
      const s = soundScene({clock: m, toGround: 40, matchday, speed: 0, sprinting: false, covered: false, talking: false} as Parameters<typeof soundScene>[0])
      expect(JSON.stringify(s).includes('crowd-bed'), `${matchday} ${m}`).toBe(groundFull({matchday, clock: m}))
    }
  })
})
