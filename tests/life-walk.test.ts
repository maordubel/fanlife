import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {WALK_LIGHTS, litOf, walkEra, walkSrc, type WalkEra, type WalkShape} from '@/lib/life/hood/walk'

/** the first minute (owner, 20.12.2026): one picture from the loading to the film, and a street that asks for one thing at a time */
const read = (f: string) => readFileSync(f, 'utf8')
describe('the way to the light', () => {
  it('grows old with the life he comes back to; a new life is the child', () => {
    expect([null, undefined, 0, 6, 17].map(walkEra)).toEqual(['child', 'child', 'child', 'child', 'child'])
    expect([18, 33].map(walkEra)).toEqual(['grown', 'grown'])
    expect([34, 70].map(walkEra)).toEqual(['father', 'father'])
  })
  it('has a picture and a club cloth for each age, upright and wide, and four floodlights that are inside it', () => {
    for (const e of ['child', 'grown', 'father'] as WalkEra[]) for (const s of ['p', 'l'] as WalkShape[]) {
      const {pic, club} = walkSrc(e, s)
      expect(existsSync('public' + pic), pic).toBe(true); expect(existsSync('public' + club), club).toBe(true)
      const L = WALK_LIGHTS[`${e}-${s}`]
      expect(L).toHaveLength(4)
      for (const [x, y] of L) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(100); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(60) }
    }
  })
  it('lights a floodlight for every quarter of the street, and never more than there are', () => {
    expect([-1, 0, 0.24, 0.25, 0.5, 0.75, 0.99, 1, 3].map(k => litOf(k))).toEqual([0, 0, 0, 1, 2, 3, 3, 4, 4])
  })
  it('stands under all three screens from one place, so nothing jumps between them', () => {
    const host = read('components/clubs/life/hood/HoodHost.tsx')
    expect(host.match(/<Walk /g)).toHaveLength(1)
    const walk = host.slice(host.indexOf('<Walk '), host.indexOf('</Walk>'))
    for (const s of ['<Boot ', '<Title ', '<NameEntry ']) expect(walk).toContain(s)
  })
  it('keeps the map, the car and the bag off the glass until he has talked to his father', () => {
    const css = read('components/clubs/life/hood/hud.module.css')
    expect(css).toContain(".hud[data-first='true'] :is(.stub, .mapBtn)")
    expect(read('components/clubs/life/hood/HoodHost.tsx')).toContain('place={hint || firstEvening ? null : placeName} first={!!hint}')
  })
})
