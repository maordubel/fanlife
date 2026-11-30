import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {STEP, startSim, stepSim} from '@/lib/life/rush/sim'

/** the owner (30.11.2026): a game that flows, is not heavy, quick natural movement that is a pleasure */
describe('LIFE · his legs in the open neighbourhood (rush/sim.ts, level.hood)', () => {
  const l = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
  const run = (secs: number, input: {x: number; z: number; sprint: boolean}, s = startSim(l)) => { for (let i = 0; i < secs / STEP; i++) s = stepSim(l, s, {...input, act: false}); return s }
  it('he is at his pace within a third of a second, and standing still a third of a second after the stick is let go', () => {
    const up = run(0.33, {x: 0, z: -1, sprint: false}); expect(up.speed).toBeGreaterThan(5)
    const stop = run(0.3, {x: 0, z: 0, sprint: false}, up); expect(stop.speed).toBeLessThan(0.4)
  })
  it('he can sprint for twelve seconds without the legs going, and never drops below his walk when they do', () => {
    const far = run(12, {x: 0, z: -1, sprint: true}); expect(far.sprinting).toBe(true); expect(far.speed).toBeGreaterThan(8)
    const spent = run(20, {x: 0, z: -1, sprint: true}); expect(spent.speed).toBeGreaterThan(5.4)
    // and two seconds of walking give him his legs back
    const back = run(2, {x: 0, z: -1, sprint: false}, spent); expect(back.stamina).toBeGreaterThan(0.9)
  })
})
