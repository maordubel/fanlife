import {describe, expect, it} from 'vitest'
import {DISPLAY, DISPLAY_KEYS, canLift, countNow, displayAim, displayFlag, displayPress, displayStart, displayStep, type DisplayEvent} from '@/lib/life/hood/display'
import {hoodWord} from '@/lib/life/hood/words'

/** the moment the n-th count is said */
const at = (n: number) => DISPLAY.lead + (n - 0.5) * Math.PI / DISPLAY.speed
describe('LIFE · the display (lib/life/hood/display.ts) — one press, on three', () => {
  it('the row counts one, two, three aloud as the mark crosses the middle', () => {
    let d = displayStart(0); const said: number[] = []
    for (let t = 0; t <= at(3) + 0.05; t += 0.05) { const r = displayStep(d, t); d = r.d; for (const e of r.ev) if (e.k === 'count') said.push(e.n) }
    expect(said).toEqual([1, 2, 3]); expect(d.lift).toBeNull()
    // a breath before the count: nothing is said, and the mark does not move
    expect(displayStep(displayStart(0), DISPLAY.lead).ev).toEqual([]); expect(displayAim(displayStart(0), DISPLAY.lead / 2)).toBe(1)
    expect(countNow(displayStart(0), at(1))).toBe(1); expect(countNow(displayStart(0), at(3))).toBe(3); expect(Math.abs(displayAim(displayStart(0), at(2)))).toBeLessThan(0.01)
  })
  it('on three it goes up with the end; on one or two it stands alone; after three it comes up late', () => {
    const lift = (t: number) => displayPress(displayStart(0), t).d.lift
    expect(lift(at(3))).toBe('clean'); expect(lift(at(3) + 0.1)).toBe('clean'); expect(lift(at(3) - 0.1)).toBe('clean')
    expect(lift(at(1))).toBe('early'); expect(lift(at(2))).toBe('early'); expect(lift(0.01)).toBe('early'); expect(lift(at(2) + 0.4)).toBe('early')
    expect(lift(at(3) + 0.5)).toBe('late'); expect(lift(at(4))).toBe('late')
    // one press only
    const once = displayPress(displayStart(0), at(1)); expect(displayPress(once.d, at(3)).d.lift).toBe('early'); expect(displayPress(once.d, at(3)).ev).toEqual([])
  })
  it('a card never lifted comes up late by itself, once', () => {
    let d = displayStart(0); const ev: DisplayEvent[] = []
    for (let t = 0; t <= at(5); t += 0.05) { const r = displayStep(d, t); d = r.d; ev.push(...r.ev) }
    expect(d.lift).toBe('late'); expect(ev.filter(e => e.k === 'lift')).toEqual([{k: 'lift', how: 'late'}])
  })
  it('once a matchday, when the teams are out, from twelve', () => {
    const o = {age: 12, kicked: true, flags: {}, dayKey: 'w2d6'}
    expect(canLift(o)).toBe(true); expect(canLift({...o, age: 11})).toBe(false); expect(canLift({...o, kicked: false})).toBe(false); expect(canLift({...o, flags: {[displayFlag('w2d6')]: 'early'}})).toBe(false)
  })
  it('has its words', () => { for (const k of DISPLAY_KEYS) expect(hoodWord(k), k).not.toBe(k) })
})
