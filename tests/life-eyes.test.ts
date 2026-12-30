/** THROUGH HIS EYES (rule life-free-roam): the look is the player's, the stick is read against it, the hands are his own */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {dragOf, EYES, eyesFov, eyesStep, handAt, lookBy, lookFrom, lookStep} from '@/lib/life/hood/eyes'

const run = (l = lookFrom(0), secs = 1, side = 0, walking = true) => { for (let t = 0; t < secs; t += 1 / 60) l = lookStep(l, 1 / 60, side, walking); return l }
describe('LIFE · through his eyes (eyes.ts)', () => {
  it('nothing turns the look but the hand: walking on and back never spins it', () => {
    expect(run(lookFrom(1), 5).y).toBeCloseTo(1, 5)
    const s = eyesStep({x: 0, y: -1}, 1); expect(Math.atan2(s.x, s.z)).toBeCloseTo(1, 5)
    const b = eyesStep({x: 0, y: 1}, 1); expect(Math.hypot(b.x, b.z)).toBeCloseTo(EYES.back, 5); expect(Math.sin(1) * b.x + Math.cos(1) * b.z).toBeLessThan(0)
  })
  it('sideways is a step to the side of the look, on his right hand for a push to the right', () => {
    const s = eyesStep({x: 1, y: 0}, 0); expect(s.x).toBeCloseTo(-EYES.side, 5); expect(s.z).toBeCloseTo(0, 5)
  })
  it('a drag turns by the glass, the same both ways, and arrives within a tenth of a second', () => {
    let l = lookBy(lookFrom(0), -dragOf(390, 390), 0); expect(l.yaw).toBeCloseTo(-EYES.drag, 5)
    l = run(l, 0.1); expect(Math.abs(l.y - l.yaw)).toBeLessThan(EYES.drag * 0.1)
  })
  it('he never looks over his own back: the pitch stops up and down', () => {
    expect(lookBy(lookFrom(0), 0, 9).pitch).toBe(EYES.up); expect(lookBy(lookFrom(0), 0, -9).pitch).toBe(-EYES.down)
  })
  it('one thumb is enough: a push to the side turns him to that side, and a hand on the look stops it', () => {
    expect(run(lookFrom(0), 1, 1).yaw).toBeLessThan(-1); expect(run(lookFrom(0), 1, -1).yaw).toBeGreaterThan(1)
    expect(run(lookBy(lookFrom(0), 0, 0), 0.4, 1).yaw).toBe(0)
  })
  it('no fisheye and no keyhole on any glass', () => {
    for (const a of [0.42, 0.46, 0.56, 0.75, 1, 1.33, 1.78, 2.16, 2.4]) { const f = eyesFov(a); expect(f).toBeGreaterThanOrEqual(EYES.least); expect(f).toBeLessThanOrEqual(EYES.most); expect(eyesFov(a, 1) - f).toBeLessThanOrEqual(3) }
  })
  it('standing his hands hang at his sides, out of the picture; walking they are inside the foot of it', () => {
    const half = (eyesFov(1.78) * Math.PI) / 360
    for (const s of [1, -1] as const) for (let b = 0; b < 6.3; b += 0.3) {
      const rest = handAt(s, 0, b, half), go = handAt(s, 1, b, half); expect(Math.sign(go.side)).toBe(s)
      expect(rest.down / Math.max(0.01, rest.ahead)).toBeGreaterThan(Math.tan(half) * 3); expect(go.down / go.ahead).toBeLessThan(Math.tan(half)); expect(go.ahead).toBeLessThan(0.55)
    }
  })
  it('there is no second pair of hands in the street (stage.ts)', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8'); expect(s).not.toContain('makeHand('); expect(s).not.toContain('cam.add(hands)'); expect(s).toContain('eyes.hands(eyeAt()')
  })
})
