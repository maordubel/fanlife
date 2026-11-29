import {describe, expect, it} from 'vitest'
import {STEER, lensYaw, steerFrame, toWorld, wayTo, wrap, type LensYaw, type Way} from '@/lib/life/hood/steer'

const near = (a: number, b: number, e = 1e-6) => Math.abs(a - b) < e
const UP = {x: 0, y: -1}, LEFT = {x: -1, y: 0}, DOWN = {x: 0, y: 1}, REST = {x: 0, y: 0}

describe('LIFE · the stick follows the picture (lib/life/hood/steer.ts)', () => {
  it('walks him away from the lens on "up", whichever way the lens looks', () => {
    for (const yaw of [Math.PI, 0, Math.PI / 2, -Math.PI / 2, 0.7]) {
      const w = toWorld(UP, yaw); expect(near(w.x, Math.sin(yaw)) && near(w.z, Math.cos(yaw)), String(yaw)).toBe(true)
      // right on the stick is the picture's right: a quarter turn clockwise from "away", seen from above with −z up the screen
      const r = toWorld({x: 1, y: 0}, yaw); expect(near(r.x * Math.sin(yaw) + r.z * Math.cos(yaw), 0)).toBe(true)
    }
    // the street as it opens (the lens looks up the street, −z): exactly what the stick did before
    expect(toWorld({x: 1, y: 0}, Math.PI).x).toBeCloseTo(1); expect(toWorld(UP, Math.PI).z).toBeCloseTo(-1); expect(toWorld(DOWN, Math.PI).z).toBeCloseTo(1)
  })
  it('holds the frame while the stick is held: the lens can come round and he still walks a straight line', () => {
    let f = steerFrame(null, LEFT, Math.PI)
    const first = toWorld(LEFT, f.ref)
    for (const lens of [2.6, 2.0, 1.2, Math.PI / 2]) { f = steerFrame(f, LEFT, lens); const w = toWorld(LEFT, f.ref); expect(near(w.x, first.x) && near(w.z, first.z)).toBe(true) }
    // a small correction of the thumb is still the same walk
    f = steerFrame(f, {x: -1, y: -0.2}, Math.PI / 2); expect(f.ref).toBe(Math.PI)
  })
  it('reads the picture again when he lets go, and when he turns the stick to a new direction', () => {
    let f = steerFrame(null, LEFT, Math.PI)
    f = steerFrame(f, UP, Math.PI / 2)                    // a new decision: up is now away from where the lens has come to
    expect(f.ref).toBe(Math.PI / 2); expect(toWorld(UP, f.ref).x).toBeCloseTo(1)
    f = steerFrame(f, REST, 0.3); expect(f.held).toBe(false)
    f = steerFrame(f, UP, 0.3); expect(f.ref).toBe(0.3)
    expect(steerFrame(null, {x: 0.05, y: 0.05}, 1).held).toBe(false)
  })
})

describe('LIFE · the street\'s lens is lazy (steer.ts → lensYaw)', () => {
  const run = (from: LensYaw, move: number | null, secs: number) => { let l = from; for (let i = 0; i < secs * 60; i++) l = lensYaw(l, move, 1 / 60); return l }
  it('stays where it is while he stands, however he turns on the spot', () => {
    expect(run({yaw: 1, at: 0}, null, 3).yaw).toBe(1)
  })
  it('comes round behind a walk to the side, slowly, and never overshoots', () => {
    const half = run({yaw: Math.PI, at: 0}, Math.PI / 2, 0.5), done = run({yaw: Math.PI, at: 0}, Math.PI / 2, 4)
    expect(Math.abs(wrap(half.yaw - Math.PI))).toBeGreaterThan(0.3); expect(Math.abs(wrap(half.yaw - Math.PI / 2))).toBeGreaterThan(0.5)
    expect(Math.abs(wrap(done.yaw - Math.PI / 2))).toBeLessThan(0.02)
  })
  it('waits when he walks at it, then comes round in one move', () => {
    const start = {yaw: Math.PI, at: 0}
    expect(run(start, 0, STEER.wait * 0.9).yaw).toBe(Math.PI)                          // a step back is not a journey
    expect(Math.abs(wrap(run(start, 0, STEER.wait + 1.6).yaw))).toBeLessThan(0.1)      // a journey: the lens is behind him again
    // stopping forgets the wait
    expect(lensYaw(run(start, 0, 0.5), null, 1 / 60).at).toBe(0)
  })
})

describe('LIFE · the way there goes round corners and through doors (steer.ts → wayTo)', () => {
  const home = {inside: (x: number, z: number) => x < -11 && Math.abs(z) < 5, door: {x: -9.9, z: 0}}
  const w: Way = {walk: 10.5, crossings: [-62, -134], sideW: 7, rooms: [home]}
  it('points straight at it along the main street', () => {
    expect(wayTo(w, {x: 2, z: 10}, {x: -3, z: -40})).toEqual({x: -3, z: -40})
  })
  it('points at the mouth of the side street first, then down it', () => {
    const school = {x: 35, z: -66}
    const a = wayTo(w, {x: 2, z: 10}, school); expect(a.z).toBe(-62); expect(Math.abs(a.x)).toBeLessThanOrEqual(10.5)
    expect(wayTo(w, {x: 4, z: -61}, school)).toEqual(school)
    expect(wayTo(w, {x: 20, z: -63}, school)).toEqual(school)
  })
  it('brings him back to the main street from a side street that is not the target\'s', () => {
    const a = wayTo(w, {x: 30, z: -60}, {x: 0, z: -200}); expect(a.z).toBe(-62); expect(a.x).toBeGreaterThan(0); expect(a.x).toBeLessThan(10.5)
    const b = wayTo(w, {x: -30, z: -60}, {x: 30, z: -134}); expect(b.x).toBeLessThan(0); expect(b.z).toBe(-62)
  })
  it('goes by the door: out of the room first, into the room last', () => {
    expect(wayTo(w, {x: -15, z: 1}, {x: 0, z: -100})).toEqual(home.door)
    expect(wayTo(w, {x: 3, z: -80}, {x: -15, z: 1})).toEqual(home.door)
    expect(wayTo(w, {x: -9.8, z: 0.2}, {x: -15, z: 1})).toEqual({x: -15, z: 1})   // at the door: in
    expect(wayTo(w, {x: -14, z: 0}, {x: -16, z: 2})).toEqual({x: -16, z: 2})       // both inside
  })
})
