import {describe, expect, it} from 'vitest'
import {planRow} from '@/lib/life/rush-render/look/cityKit'
import he from '@/lib/life/hood/i18n/worker.he.json'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {holes} from '@/lib/life/hood/i18n/lines'
import {hallMood, hallNight} from '@/lib/life/hood/places/hallStory'

describe('LIFE · a tower is a house with more storeys', () => {
  it('keeps the roof row for the roof alone, and repeats storeys above the fifteenth', () => {
    for (const fl of [1, 5, 14, 15, 16, 27, 40]) for (let r = 0; r <= fl; r++) {
      const k = planRow(r, fl)
      if (r === fl) expect(k).toBe(15); else { expect(k).toBeLessThan(15); expect(k).toBeGreaterThanOrEqual(0) }
      if (r < fl && r <= 14) expect(k).toBe(r)
    }
  })
})
describe('LIFE · THE WORKER’s talks are read in Hebrew on a Hebrew screen', () => {
  it('holds every line, with the same placeholders', () => {
    const t = he as Record<string, string>
    expect(Object.keys(DATA.words).filter(k => !t[k])).toEqual([])
    const off = Object.keys(DATA.words).filter(k => holes(t[k]!).join() !== holes(DATA.words[k]!).join())
    expect(off.map(k => [k, t[k], DATA.words[k]])).toEqual([])
    expect(t['wk.route-fan|b0|l0']).toMatch(/^[^a-zA-Z]+$/)
  }, 60_000)
})
describe('LIFE · the hall has people in it only for a game', () => {
  it('is bare when he walks in, full on a story’s game night', () => {
    expect(hallMood({year: 1990}, true).packed).toBe(false)
    expect(hallMood({year: 1990, full: true}, true).packed).toBe(true)
    expect(hallMood({year: 1990, shot: 'bank'}, true).packed).toBe(true)
    expect(hallNight('hall-the-door')).toBe(false); expect(hallNight(undefined)).toBe(false)
  })
})
