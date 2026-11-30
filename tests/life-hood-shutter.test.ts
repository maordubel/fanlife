import {describe, expect, it} from 'vitest'
import {SHUTTER, SHUTTER_KEYS, canShoot, frameAt, frameFlag, momentsKept, printed, printedOf, shutterAim, shutterPress, shutterStart, shutterStep} from '@/lib/life/hood/shutter'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · the camera (lib/life/hood/shutter.ts) — anticipation, three frames, one print', () => {
  it('the mark comes up with false starts, is between the posts at the moment, and is gone', () => {
    const s = shutterStart(0)
    expect(shutterAim(s, 0)).toBeLessThan(-0.9); expect(Math.abs(shutterAim(s, SHUTTER.swell))).toBeLessThan(0.01); expect(shutterAim(s, SHUTTER.swell * 2)).toBe(1)
    // it does not sit between the posts before its time: early presses are early
    let inside = 0; for (let t = 0; t < SHUTTER.swell * 0.7; t += 0.05) if (frameAt(shutterAim(s, t)) === 'moment') inside++
    expect(inside).toBe(0)
    // a false start: it goes back at least once on the way up
    let back = 0; for (let t = 0.05; t < SHUTTER.swell; t += 0.05) if (shutterAim(s, t) < shutterAim(s, t - 0.05) - 1e-6) back++
    expect(back).toBeGreaterThan(0)
    // the moment is a breath, not a blink and not a minute
    let held = 0; for (let t = 0; t < SHUTTER.swell * 2; t += 0.01) if (frameAt(shutterAim(s, t)) === 'moment') held += 0.01
    expect(held).toBeGreaterThan(0.6); expect(held).toBeLessThan(2.5)
  })
  it('three frames on the roll; a press says what it caught; the roll closes by itself when the moment is long gone', () => {
    let s = shutterStart(0)
    s = shutterPress(s, 1); expect(s.frames).toEqual(['early']); s = shutterPress(s, SHUTTER.swell); expect(s.frames).toEqual(['early', 'moment']); expect(s.over).toBe(false)
    s = shutterPress(s, SHUTTER.swell * 1.6); expect(s.frames).toEqual(['early', 'moment', 'late']); expect(s.over).toBe(true); expect(shutterPress(s, 99).frames.length).toBe(3)
    const idle = shutterStep(shutterStart(0), SHUTTER.swell * 2 + 0.1); expect(idle.over).toBe(true); expect(idle.frames).toEqual([]); expect(shutterStep(shutterStart(0), 3).over).toBe(false)
  })
  it('once a matchday, after kick-off, when he is old enough; the print keeps the kind and where he stood', () => {
    const o = {age: 15, kicked: true, flags: {}, dayKey: 'w3d6'}
    expect(canShoot(o)).toBe(true); expect(canShoot({...o, age: SHUTTER.from - 1})).toBe(false); expect(canShoot({...o, kicked: false})).toBe(false)
    expect(canShoot({...o, flags: {[frameFlag('w3d6')]: printed('late', 'stand')}})).toBe(false)
    expect(printedOf(printed('moment', 'barrier'))).toEqual({kind: 'moment', angle: 'barrier'}); expect(printedOf(true)).toBeNull(); expect(printedOf('x:y')).toBeNull()
    expect(momentsKept({[frameFlag('a')]: printed('moment', 'stand'), [frameFlag('b')]: printed('early', 'stand'), [frameFlag('c')]: printed('moment', 'barrier'), other: 'moment:stand'})).toBe(2)
  })
  it('has its words', () => { for (const k of SHUTTER_KEYS) expect(hoodWord(k), k).not.toBe(k) })
})
