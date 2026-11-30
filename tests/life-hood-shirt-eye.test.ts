import {describe, expect, it} from 'vitest'
import {EYE_FROM, eyeFlag, shirtEye} from '@/lib/life/hood/shirtEye'
import {hoodWord} from '@/lib/life/hood/words'

const kits = (years: number[]) => ({crest: null, cards: [], kits: years.map(y => ({year: y, season: `${y}`, src: `/k/${y}.svg`}))})

describe('LIFE · an eye for a shirt (lib/life/hood/shirtEye.ts) — the club\'s real shirts, the seasons he has lived', () => {
  const things = kits([1985, 1986, 1987, 1988, 1990, 1995])
  it('hangs one shirt a week from a season he has lived, with the two nearest seasons beside it, in order of years', () => {
    for (let week = 1; week < 30; week++) { const e = shirtEye({things, born: 1978, age: 12, week, flags: {}})!
      expect(e.options.length).toBe(3); expect(e.options[e.right]).toBe(e.kit); expect(new Set(e.options.map(k => k.year)).size).toBe(3)
      expect([...e.options].sort((a, b) => a.year - b.year)).toEqual(e.options)
      for (const k of e.options) { expect(k.year).toBeGreaterThanOrEqual(1985); expect(k.year).toBeLessThanOrEqual(1990) }
      expect(shirtEye({things, born: 1978, age: 12, week, flags: {}})).toEqual(e) }
    // not the same shirt every week
    expect(new Set(Array.from({length: 29}, (_, i) => shirtEye({things, born: 1978, age: 12, week: i + 1, flags: {}})!.kit.year)).size).toBeGreaterThan(1)
  })
  it('is there once a week, from nine, and only where three seasons of kit are on file for his years', () => {
    expect(shirtEye({things, born: 1978, age: 12, week: 4, flags: {[eyeFlag(4)]: true}})).toBeNull()
    expect(shirtEye({things, born: 1978, age: 12, week: 5, flags: {[eyeFlag(4)]: true}})).not.toBeNull()
    expect(shirtEye({things, born: 1978, age: EYE_FROM - 1, week: 4, flags: {}})).toBeNull()
    expect(shirtEye({things: kits([1985, 1986]), born: 1978, age: 12, week: 4, flags: {}})).toBeNull()
    expect(shirtEye({things: null, born: 1978, age: 12, week: 4, flags: {}})).toBeNull(); expect(shirtEye({things, born: null, age: 12, week: 4, flags: {}})).toBeNull()
    // a future season is never in the window
    expect(shirtEye({things: kits([1995, 1996, 1997]), born: 1978, age: 12, week: 4, flags: {}})).toBeNull()
  })
  it('has words', () => { for (const k of ['hood.eye.see', 'hood.eye.kicker', 'hood.eye.title', 'hood.eye.say', 'hood.eye.right', 'hood.eye.right.sub', 'hood.eye.wrong', 'hood.eye.wrong.sub']) expect(hoodWord(k), k).not.toBe(k) })
})
