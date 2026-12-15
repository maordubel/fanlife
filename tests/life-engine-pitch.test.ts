import {describe, expect, it} from 'vitest'
import {inNet, pitchAt, pitchPlay, PITCH} from '@/lib/life/hood/pitchPlay'
import type {Timeline} from '@/lib/life/hood/liveMatch'

/** the match on the pitch follows the night's timeline to the second (owner, 15.12.2026: the terrace experience) */
const r = {x0: -52, x1: 52, z0: -100, z1: -32}
const tl = (evs: {kind: 'goal' | 'against' | 'half' | 'end'; t: number}[], seconds = 270): Timeline => ({events: evs.map(e => ({...e, minute: null, scorer: null, us: 0, them: 0, sure: false})), seconds, ours: 0, theirs: 0, certain: false, us: 'home'} as unknown as Timeline)

describe('the match on the pitch', () => {
  const night = tl([{kind: 'goal', t: 60}, {kind: 'half', t: 135}, {kind: 'against', t: 190}, {kind: 'end', t: 270}])
  const p = pitchPlay(night, r, 7)
  it('the ball is in the net exactly at each lived goal, for the side that scored it, and never else', () => {
    for (const g of p.goals) { const f = pitchAt(p, g.t); expect(inNet(p, f), `goal at ${g.t}`).toBe(true); expect(f.phase).toBe('celebrate') }
    for (let s = 0; s < 270; s += 0.5) { if (p.goals.some(g => s >= g.t - 0.01 && s < g.t + PITCH.celebrate + PITCH.kickoff)) continue; expect(inNet(p, pitchAt(p, s)), `t ${s}`).toBe(false) }
  })
  it('our goal goes in at the end we attack in that half; theirs at ours', () => {
    expect(pitchAt(p, 60).ball.x).toBeGreaterThan(r.x1)  // first half: we attack x1
    expect(pitchAt(p, 190).ball.x).toBeGreaterThan(r.x1) // second half: they attack x1
  })
  it('a function of the clock alone: the same second is the same picture; twenty-two men on the grass', () => {
    expect(JSON.stringify(pitchAt(p, 101.3))).toBe(JSON.stringify(pitchAt(pitchPlay(night, r, 7), 101.3)))
    const f = pitchAt(p, 30); expect(f.men.length).toBe(22)
    for (const m of f.men) { expect(m.x).toBeGreaterThan(r.x0 - 2); expect(m.x).toBeLessThan(r.x1 + 2); expect(m.z).toBeGreaterThan(r.z0 - 2); expect(m.z).toBeLessThan(r.z1 + 2) }
  })
  it('a night with no lived goal never puts the ball in a net', () => {
    const q = pitchPlay(tl([{kind: 'half', t: 135}, {kind: 'end', t: 270}]), r, 3)
    for (let s = 0; s <= 270; s += 0.25) expect(inNet(q, pitchAt(q, s))).toBe(false)
  })
  it('the ball moves continuously: no jump between two frames a tenth apart, except the restart at the centre', () => {
    let prev = pitchAt(p, 0).ball
    for (let s = 0.1; s < 270; s += 0.1) { const b = pitchAt(p, s).ball, d = Math.hypot(b.x - prev.x, b.z - prev.z); if (d > 8) expect(Math.hypot(b.x - (r.x0 + r.x1) / 2, b.z - (r.z0 + r.z1) / 2), `t ${s.toFixed(1)}`).toBeLessThan(1); prev = b }
  })
})
