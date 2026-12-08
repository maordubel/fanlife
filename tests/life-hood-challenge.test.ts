/**
 * LIFE · the hood — the challenge table (owner round, 30.11.2026): a clock is on a way only where the story names its
 * deadline in the table. No default clock: a skill way, a talk and a walk with somebody are never timed out.
 */
import {describe, expect, it} from 'vitest'
import {MISSIONS} from '@/lib/life/hood/story'
import {CHALLENGES, challengeFor, clockOf} from '@/lib/life/hood/story/challenge/table'

describe('no default clock', () => {
  it('a way outside the table has no challenge and no clock, on a matchday and in the teens alike', () => {
    let free = 0
    for (const m of MISSIONS) for (const a of m.approaches) {
      const key = `${m.id}/${a.id}`, c = challengeFor(m, a.id)
      if (!(key in CHALLENGES)) { expect(c, key).toBeNull(); free++ }
      else expect(c, key).toBe(CHALLENGES[key])
    }
    expect(free).toBeGreaterThan(0)
  })
  it('the ways credited to a skill are never timed, and nothing past childhood runs on a clock it was not given', () => {
    for (const k of ['know-in-time/the-dial', 'first-away/start-the-song', 'the-end/count-them-in', 'stand-through-it/the-picture', 'stand-through-it/sing-through']) {
      const [id, way] = k.split('/') as [string, string], m = MISSIONS.find(x => x.id === id)!
      expect(m.approaches.some(a => a.id === way), k).toBe(true)
      expect(clockOf(challengeFor(m, way)), k).toBeNull()
    }
    // past childhood a clock is only the story's own deadline on a dated night (rule life-play-ways: the S1E6 away bus)
    for (const m of MISSIONS) if (m.stage !== 'child' && !m.template) for (const a of m.approaches) expect(clockOf(challengeFor(m, a.id)), `${m.id}/${a.id}`).toBeNull()
  })
  it('every clock that is left names a reason and belongs to a row of the table', () => {
    for (const m of MISSIONS) for (const a of m.approaches) { const k = clockOf(challengeFor(m, a.id)); if (k) { expect(`${m.id}/${a.id}` in CHALLENGES).toBe(true); expect(k.reason.length).toBeGreaterThan(0); expect(k.seconds).toBeGreaterThan(0) } }
  })
})
