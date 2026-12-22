import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {LOW_MEMORY_DPR, PHONE_CITY_DPR, phoneCityLadder} from '@/lib/life/rush-render/look/sharp'

const drawn = (l: ReturnType<typeof phoneCityLadder>) => l.scales.map(s => Math.round(s * l.max * 100) / 100)

describe('LIFE · a phone draws the real streets sharp (owner, 22.12.2026)', () => {
  it('an iPhone opens sharper than one pixel per pixel and may climb to two', () => {
    const l = phoneCityLadder(3)
    expect(l.max).toBe(PHONE_CITY_DPR)
    expect(drawn(l)[l.start]).toBe(1.4)
    expect(drawn(l)[0]).toBe(2)
  })
  it('a slow phone can still come down as far as it could before', () => {
    for (const dpr of [1, 1.5, 2, 2.625, 3]) {
      const d = drawn(phoneCityLadder(dpr))
      expect(d.at(-1)).toBe(0.5)
      expect(d).toContain(1)
      for (let i = 1; i < d.length; i++) expect(d[i]!).toBeLessThan(d[i - 1]!)
    }
  })
  it('never draws more pixels than the screen has, and spares a small memory', () => {
    expect(phoneCityLadder(1).max).toBe(1)
    expect(phoneCityLadder(1).start).toBe(0)
    expect(phoneCityLadder(3, 2).max).toBe(LOW_MEMORY_DPR)
    expect(phoneCityLadder(3, 8).max).toBe(PHONE_CITY_DPR)
  })
  it('the stage uses the ladder for a phone in a real city only', () => {
    const src = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(src).toContain('const sharp = lite && realCity ? phoneCityLadder(')
    expect(src).toContain('gov > govTop')
  })
})
