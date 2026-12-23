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

import {aisleRows, bowlToWorld, e2Inside, e2Outside, hallHeight, hallPlan, HALL, rowDepth, rowHeight, SEAT, standTop} from '@/lib/life/hood/places/hall'
describe('the hall is climbed (owner, 15.12.2026: depth in the hall)', () => {
  const h = hallPlan(-60, 5, 40)
  it('every stair is floor from the court to its top; the seats beside it are solid', () => {
    const hit = (rs: readonly {x0: number; x1: number; z0: number; z1: number}[], p: {x: number; z: number}) => rs.some(r => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1)
    for (const s of h.bowl.stands.filter(b => b.face !== 'x0')) {
      const m = s.aisles[0]!, back = (d: number) => s.face === 'z' ? s.v1 - d : s.v0 + d
      expect(aisleRows(s, m), s.id).toBeGreaterThan(9)
      for (let r = 0; r < aisleRows(s, m); r++) { const d = rowDepth(s, r) - s.tread / 2
        const step = bowlToWorld(h, m, back(d)), seat = bowlToWorld(h, m + 1.4, back(d))
        expect(hit(h.floor, step) && !hit(h.things, step), `${s.id} row ${r}`).toBe(true)
        if (!(s.id === SEAT.stand && r === SEAT.row)) expect(hit(h.things, seat), `${s.id} row ${r}`).toBe(true) }
    }
  })
  it('each row is a step up: the top row is the highest, the court is none', () => {
    // every long bank, whichever way it rises (S2 at −v in two flights, S1 at +v in one: Ussishkin's banks are not mirrored)
    for (const s of h.bowl.stands.filter(b => b.face !== 'x0')) {
      const u = (s.u0 + s.u1) / 2, lip = s.face === 'z' ? s.v1 - 0.1 : s.v0 + 0.1, back = s.face === 'z' ? s.v0 + 0.2 : s.v1 - 0.2
      const front = bowlToWorld(h, u, lip), top = bowlToWorld(h, u, back)
      expect(hallHeight(h, front.x, front.z), s.id).toBeCloseTo(HALL.y + rowHeight(s, 0))
      expect(hallHeight(h, top.x, top.z), s.id).toBeCloseTo(HALL.y + standTop(s))
      expect(standTop(s)).toBeGreaterThan(3)
    }
    expect(h.bowl.stands.find(b => b.id === 'near')!.rise).toBe(HALL.rise)
    expect(hallHeight(h, (h.court.x0 + h.court.x1) / 2, (h.court.z0 + h.court.z1) / 2)).toBeNull()
  })
  it('the street door opens into the corridor under the basket stand, which reaches both long banks and the court (owner, 17.12.2026)', () => {
    const walk = (u: number, v: number) => { const p = bowlToWorld(h, u, v); return h.floor.some(r => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1) && !h.things.some(t => p.x > t.x0 && p.x < t.x1 && p.z > t.z0 && p.z < t.z1) }
    const co = h.bowl.corridor, cu = (v: number) => (e2Outside(v) + e2Inside(v)) / 2 + 0.1 // it follows the wall as it turns
    expect(Math.abs(h.door.z - h.frontZ)).toBeLessThan(0.01)
    for (let v = co.v0 + 0.2; v < co.v1 - 0.2; v += 0.5) if (!(v > h.bowl.kiosk.v0 - 0.1 && v < h.bowl.kiosk.v1 + 0.1) && !(v > h.bowl.toilets.v0 - 0.1 && v < h.bowl.toilets.v1 + 0.1)) expect(walk(cu(v), v), `corridor v ${v.toFixed(1)}`).toBe(true)
    expect(walk(co.u0 + 0.1, (h.bowl.kiosk.v0 + h.bowl.kiosk.v1) / 2)).toBe(false)
    for (const m of h.bowl.stands.find(s => s.face === 'x0')!.aisles) for (let u = e2Inside(m); u < -15.7; u += 0.4) expect(walk(u, m), `way in ${m} u ${u.toFixed(1)}`).toBe(true)
    expect(walk(0, 0)).toBe(true)
  })
})
