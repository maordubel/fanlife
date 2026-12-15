import {describe, expect, it} from 'vitest'
import {TERRACE, beatPhase, joinChant, keepBeat, leaveTerrace, newTerrace, stepTerrace, switchSection, terraceFlags, unity, type Terrace} from '@/lib/life/hood/terrace'

/** a leader who taps on the drum, always facing the section that is furthest off */
function lead(s: Terrace, off = 0, seconds = 60) {
  joinChant(s)
  const P = 60 / s.bpm
  for (let t = 0; t < seconds && !s.done; t += 0.01) {
    stepTerrace(s, 0.01)
    const ph = beatPhase(s)
    if (Math.abs(ph * P - off) < 0.005 && !s.free) {
      const worst = s.sections.map((x, k) => ({k, c: x.coh})).sort((a, b) => a.c - b.c)[0]!.k
      while (s.target !== worst) switchSection(s, 1)
      keepBeat(s)
    }
  }
  return s
}

describe('U14 · the terrace (GOLD 23 terrace leader)', () => {
  it('on the drum, facing the section that drifts, he brings all three together; then they sing on their own: full', () => {
    const s = lead(newTerrace({seed: 3}))
    expect(s.done).toBe('full')
    expect(terraceFlags(s, 'first-noise')).toEqual({'terrace:first-noise': 'led', 'terrace:led': 'yes'})
  })
  it('off the drum (a third of a beat late) he only pushes them further: never full', () => {
    const s = lead(newTerrace({seed: 3}), 0.2, 30)
    expect(s.done).toBeNull(); expect(s.misses).toBeGreaterThan(s.hits)
    leaveTerrace(s); expect(s.done).toBe('partial'); expect(terraceFlags(s, 'x')).toEqual({'terrace:x': 'sang'})
  })
  it('the help widens the window to ±250 ms', () => {
    const P = 60 / TERRACE.bpm
    const a = newTerrace({assist: true}), n = newTerrace()
    joinChant(a); joinChant(n)
    stepTerrace(a, P + 0.2); stepTerrace(n, P + 0.2)
    expect(keepBeat(a)).toBe('hit'); expect(keepBeat(n)).toBe('miss')
  })
  it('a song never started records nothing (decline); Keep beat does nothing before Join chant', () => {
    const s = newTerrace(); stepTerrace(s, 5)
    expect(keepBeat(s)).toBeNull()
    leaveTerrace(s); expect(s.done).toBe('decline'); expect(terraceFlags(s, 'x')).toEqual({})
  })
  it('one section loses the beat first, and somebody says so', () => {
    const s = newTerrace({seed: 5}); joinChant(s)
    for (let i = 0; i < 2000 && !s.say?.key.endsWith('losing'); i++) stepTerrace(s, 0.01)
    expect(s.say?.key).toBe('hood.terrace.say.losing')
    expect(s.sections[s.drifting]!.coh).toBeLessThan(Math.max(...s.sections.map(x => x.coh)))
    expect(unity(s)).toBeGreaterThanOrEqual(0); expect(unity(s)).toBeLessThanOrEqual(1)
  })
  it('switching walks round the three sections both ways', () => {
    const s = newTerrace(); expect(s.target).toBe(1)
    switchSection(s, 1); expect(s.target).toBe(2); switchSection(s, 1); expect(s.target).toBe(0); switchSection(s, -1); expect(s.target).toBe(2)
  })
})

import {concourseOf, metFlag} from '@/lib/life/hood/concourse'
import {inTunnel, onWalkway, standPlan, walkwaySpot} from '@/lib/life/hood/places/stand'

describe('U15 · the concourse', () => {
  it('knows the time as the concourse knows it, and never a score', () => {
    const before = concourseOf({minute: null, over: false, companion: 'dad', companionNear: true, metAlready: false})
    expect(before.phase).toBe('before'); expect(before.time.key).toBe('hood.concourse.time.before')
    const on = concourseOf({minute: 63, over: false, companion: null, companionNear: false, metAlready: false})
    expect(on.time).toEqual({key: 'hood.concourse.time.on', vars: {minute: '63'}}); expect(on.enter).toEqual({can: true, key: 'hood.concourse.enter.late'})
    const over = concourseOf({minute: 90, over: true, companion: null, companionNear: false, metAlready: false})
    expect(over.enter.can).toBe(false); expect(over.sign).toBe('hood.concourse.sign.out')
    for (const v of [before, on, over]) expect(JSON.stringify(v)).not.toMatch(/score|–|\d-\d/)
  })
  it('Meet only with the one he came with, when they are by him; alone is said, not faked', () => {
    expect(concourseOf({minute: null, over: false, companion: 'dad', companionNear: true, metAlready: false}).meet).toMatchObject({can: 'here', key: 'hood.concourse.meet.dad'})
    expect(concourseOf({minute: null, over: false, companion: 'mate', companionNear: false, metAlready: false}).meet.can).toBe('away')
    expect(concourseOf({minute: null, over: false, companion: null, companionNear: false, metAlready: false}).meet.can).toBe('alone')
    expect(concourseOf({minute: null, over: false, companion: 'mate', companionNear: true, metAlready: true}).meet.key).toBe('hood.concourse.meet.again')
    expect(metFlag('the-way-in')).toBe('concourse:met:the-way-in')
  })
  it('the tunnel is the concourse, the walkway the terrace, and Enter stand walks to the walkway', () => {
    const p = standPlan(-60), t = {x: 0, z: (p.tunnel.z0 + p.wallZ) / 2}, w = walkwaySpot(p)
    expect(inTunnel(p, t.x, t.z)).toBe(true); expect(onWalkway(p, t.x, t.z)).toBe(false)
    expect(onWalkway(p, w.x, w.z)).toBe(true); expect(inTunnel(p, w.x, w.z)).toBe(false)
  })
})
