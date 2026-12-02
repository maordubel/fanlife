import {describe, expect, it} from 'vitest'
import {OPEN, openMeasure, openingShows, slateKey, slateMayFire} from '@/lib/life/hood/accept'

describe('opening a mission', () => {
  it('the slate fires on a new part of the day or age, not on an accept', () => {
    const k = slateKey('morning', 1)
    expect(slateMayFire('', 'morning', 1)).toBe(true)
    expect(slateMayFire(k, 'morning', 1)).toBe(false)
    expect(slateMayFire(k, 'evening', 1)).toBe(true)
    expect(slateMayFire(k, 'morning', 2)).toBe(true)
  })
  it('the mark shows from accept until the step is live, and never past the cap', () => {
    expect(openingShows({since: null, now: 5, live: false, screen: 'playing'})).toBe(false)
    expect(openingShows({since: 0, now: 100, live: false, screen: 'dialogue'})).toBe(true)
    expect(openingShows({since: 0, now: 100, live: false, screen: 'playing'})).toBe(true)
    expect(openingShows({since: 0, now: 100, live: true, screen: 'playing'})).toBe(false)
    expect(openingShows({since: 0, now: OPEN.capMs, live: false, screen: 'playing'})).toBe(false)
    expect(openingShows({since: 0, now: 100, live: false, screen: 'map'})).toBe(false)
  })
  it('the measure needs both marks in order', () => {
    expect(openMeasure({accept: 10, control: 410.4})).toBe(400)
    expect(openMeasure({accept: null, control: 4})).toBeNull()
    expect(openMeasure({accept: 9, control: 4})).toBeNull()
  })
  it('every cut is shorter than the old delay', () => {
    expect(OPEN.typeMs).toBeLessThan(22); expect(OPEN.slateMs).toBeLessThan(5200); expect(OPEN.voiceMs).toBeLessThan(4200)
    expect(OPEN.printMs).toBeLessThan(1500); expect(OPEN.stagger).toBeLessThan(1400)
  })
})
