import {describe, expect, it} from 'vitest'
import {alonePicture, inTheLens, opensBehind, roundTalk, throughHim, TALK_ROOM} from '@/lib/life/rush-render/lens'
import {hoodLevel} from '@/lib/life/hood/level'
import {startHood} from '@/lib/life/hood/run'
import {walkerAt} from '@/lib/life/rush/level'
import {streetOn, streetT} from '@/lib/life/rush/sim'

/** 30.12.2026: the print of two years was half of Dad's face, cut by the frame, before the boy it was of */
describe('a picture of him alone', () => {
  const cam = {x: 0, z: 0}, him = {x: 0, z: 1.8}
  it('has nobody between the lens and him, nor half of somebody at its edge', () => {
    expect(inTheLens(cam, him, {x: 0.1, z: 1})).toBe(true)
    expect(inTheLens(cam, him, {x: -0.7, z: 0.9})).toBe(true)
  })
  it('keeps the street behind him and beside him', () => {
    expect(inTheLens(cam, him, {x: 0.6, z: 3.5})).toBe(false)
    expect(inTheLens(cam, him, {x: 3, z: 1})).toBe(false)
    expect(inTheLens(cam, him, {x: 0, z: -2})).toBe(false)
  })
  it('is only a film with nobody else in it', () => {
    expect(alonePicture({cast: []})).toBe(true)
    expect(alonePicture({cast: [{who: 'dad'}]})).toBe(false)
    expect(alonePicture({cast: [], roar: 1})).toBe(false)
  })
})

describe('LIFE · two people talk on a pavement (30.12.2026)', () => {
  it('a passer goes round them, without a jump, and comes back to his own line', () => {
    let was: {x: number; z: number} | null = null
    for (const x of [0.9, -0.3, 0.05]) { was = null; for (let z = -8; z <= 8; z += 0.05) { const p = roundTalk({x, z, face: 0}, {x: 0, z: 0}, 1)
      expect(Math.hypot(p.x, p.z), `x ${x} z ${z}`).toBeGreaterThan(2.3); if (was) expect(Math.hypot(p.x - was.x, p.z - was.z)).toBeLessThan(0.075); was = p } }
    expect(TALK_ROOM.near).toBeGreaterThan(2.4); expect(roundTalk({x: 0.9, z: 6, face: 0}, {x: 0, z: 0}, 1)).toEqual({x: 0.9, z: 6}); expect(roundTalk({x: 0.9, z: 1, face: 0}, {x: 0, z: 0}, 0).x).toBeCloseTo(0.9)
  })
  it('a face behind the lens is cut to, one in front of it is moved to', () => {
    const at = (a: number) => ({x: Math.sin(a), z: Math.cos(a)}), o = {x: 0, z: 0}
    expect(opensBehind(o, at(0), o, at(2.4))).toBe(true); expect(opensBehind(o, at(3), o, at(-3))).toBe(false); expect(opensBehind(o, at(0), o, at(0.6))).toBe(false)
  })
  it('nobody stands at his elbow in a picture that is of him', () => {
    expect(inTheLens({x: 0, z: 0}, {x: 0, z: 3}, {x: 1.1, z: 3.4})).toBe(true); expect(inTheLens({x: 0, z: 0}, {x: 0, z: 3}, {x: 1.6, z: 4.4})).toBe(false)
  })
  it('the street does not stop while he talks', () => {
    const L = hoodLevel({id: 'hapoel-tel-aviv', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), s = startHood(L).sim, w = L.walkers.find(q => Math.hypot(walkerAt(q, 0).x - walkerAt(q, 1).x, walkerAt(q, 0).z - walkerAt(q, 1).z) > 0.4)!, t = s.t, a = walkerAt(w, streetT(s))
    for (let i = 0; i < 60; i++) streetOn(L, s, 1 / 60)
    const b = walkerAt(w, streetT(s)); expect(s.t).toBe(t); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.3)
  })
  it('a move that would go through him is a cut, and one beside him is not (31.12.2026)', () => {
    const him = {x: 30.3, z: 0.78}
    expect(throughHim({x: 30.35, z: 1.4}, {x: 31.16, z: -0.36}, him)).toBe(true); expect(throughHim({x: 30.3, z: 1.9}, {x: 30.4, z: -1}, him)).toBe(true)
    expect(throughHim({x: 31.28, z: -0.44}, {x: 31.17, z: -0.36}, him)).toBe(false); expect(throughHim({x: 28, z: 3}, {x: 33, z: 3}, him)).toBe(false)
  })
})
