/**
 * LIFE · TOWN — what a wall may say, and which city a street is (owner, 23.10.2026).
 *
 * A wall carries the designer's graffiti or bare paint: the town never letters a word of its own on it — no club
 * name, no score, no slogan, no invented school name. A street is built as its city: Glasgow and Hamburg have their own,
 * and Petah Tikva, Haifa and Thessaloniki are a city layer over their country's street. What a city put up or took
 * down stands only in the years it stood.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {REGISTRY} from '@/lib/master/registry'
import {allSkins} from '@/lib/clubs/life/skins'


function body(src: string, head: string, next: string) {
  const i = src.indexOf(head)
  expect(i, head).toBeGreaterThan(-1)
  return src.slice(i, src.indexOf(next, i + head.length))
}


describe("the designer's graffiti reaches every club's walls", () => {
  const w: {__GRAFFITI?: {rects: Record<string, [string, number, number][]>; clubs: Record<string, [string, number][]>}} = {}
  new Function('window', readFileSync('public/life/town/tex/graffiti/rects.js', 'utf8'))(w)
  const G = w.__GRAFFITI!
  const OWN = new Set(['aek-athens', 'panathinaikos', 'olympiacos', 'zrinjski-mostar'])
  it.each(REGISTRY.map(c => c.id))('%s has pieces, and none from another club', id => {
    const list = G.clubs[id]
    expect(list?.length).toBeGreaterThan(0)
    for (const [sheet, i] of list!) {
      expect(G.rects[sheet]?.[i], `${sheet}-${i}`).toBeTruthy()
      if (OWN.has(sheet)) expect(sheet).toBe(id)
    }
  })
  it('the Athens sheet stays on Athens walls', () => {
    for (const [id, list] of Object.entries(G.clubs)) if (list.some(([s]) => s === 'athens')) expect(['aek-athens', 'panathinaikos', 'olympiacos']).toContain(id)
  })
})

describe('every city its own street', () => {
  const skins = allSkins()
  it.each([
    ['hapoel-tel-aviv', 'tlv', null], ['hapoel-petah-tikva', 'tlv', 'pt'], ['maccabi-haifa', 'tlv', 'hfa'],
    ['aek-athens', 'ath', null], ['paok', 'ath', 'thes'], ['zrinjski-mostar', 'mos', null],
    ['st-pauli', 'ham', null], ['celtic', 'gla', null],
  ] as const)('%s builds as %s, layer %s', (id, town, city) => {
    expect(skins[id]!.town).toBe(town)
    expect(skins[id]!.cityLayer ?? null).toBe(city)
    expect(typeof skins[id]!.city).toBe('string')
  })
})
