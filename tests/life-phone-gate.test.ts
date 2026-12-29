import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
// @ts-expect-error a plain script, shared with the gate
import {judge, LIMITS} from '../scripts/qa/life-phone-limits.mjs'

const frame = (o: object = {}) => ({t: 1000, programs: 7, shapes: 7e6, pictures: 8e6, draws: 378, ...o})
const run = (o: object = {}) => ({frames: [frame()], reached: true, errors: [], held: 97, lost: null, wasLost: false, sorry: false, ...o})

describe('LIFE · an update that would crash a phone is refused (28.12.2026)', () => {
  it('the repaired street goes up, the street that crashed does not', () => {
    expect(judge(run())).toEqual([])
    expect(judge(run({frames: [frame({programs: 22}), frame({shapes: 39.3e6})]}))).toHaveLength(2)
  })
  it('refuses a street that never opens, a silent measurement, a full card, a page error and the crash page', () => {
    for (const bad of [{reached: false}, {frames: []}, {held: 191}, {errors: ['x']}, {sorry: true}, {frames: [frame({draws: 1129})]}, {wasLost: true}, {frames: [frame({pictures: 23e6})]}]) expect(judge(run(bad)).length, JSON.stringify(bad)).toBeGreaterThan(0)
    expect(judge(run({wasLost: true, lost: 5000}))).toEqual([]); expect(judge(run({wasLost: true, lost: 5000, held: 150}))).toHaveLength(1)
  })
  it('refuses an opening film that was not played, and one that fills the card beside the street', () => {
    expect(judge(run({filmDue: true, film: 27, filmHeld: 150}))).toEqual([]); expect(judge(run({filmDue: true, film: 0, filmHeld: null}))).toHaveLength(1); expect(judge(run({filmDue: true, film: 27, filmHeld: 220}))).toHaveLength(1)
  })
  it('the limits only go down, and the gate stands before every merge', () => {
    expect(LIMITS.programs).toBeLessThanOrEqual(14); expect(LIMITS.shapes).toBeLessThanOrEqual(11e6); expect(LIMITS.pictures).toBeLessThanOrEqual(16e6); expect(LIMITS.draws).toBeLessThanOrEqual(900); expect(LIMITS.held).toBeLessThanOrEqual(190)
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8')
    expect(ci).toMatch(/run: npm run life:phone-gate/); expect(ci).toMatch(/needs: \[[^\]]*\bphone\b[^\]]*\]/)
    expect(ci.slice(ci.indexOf('\n  phone:'), ci.indexOf('\n  doctor:'))).not.toMatch(/continue-on-error|\n    if:/)
  })
  it('refuses a loading card that goes while the graphics card is away', () => {
    expect(judge(run({wasLost: true, lost: 1, held: 90, early: true}))).toHaveLength(1)
    expect(judge(run({wasLost: true, lost: 1, held: 90, early: false, loading: true}))).toHaveLength(0)
  })
})
