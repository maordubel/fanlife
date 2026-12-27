import {describe, expect, it} from 'vitest'
import {CAST_WEAR} from '@/lib/life/rush-render/human/castWear'
import {fits} from '@/lib/life/rush-render/human/fitCast'

/** Owner, 27.12.2026: every person has the build his description asks for, and nobody borrows another's outline (docs/rules/life-drive-sheets-bind.md). */
describe('the builds of the cast', () => {
  const ids = Object.keys(CAST_WEAR), build = (id: string) => fits[`cast:${id}`]
  it('gives everybody of the book a whole build of his own: arms, chest, waist, thighs, shoulders and belly', () => {
    for (const id of ids) expect(build(id), id).toHaveLength(7)
    const seen = ids.map(id => [CAST_WEAR[id]!.body, CAST_WEAR[id]!.height, ...build(id)!].join('|'))
    expect(new Set(seen).size).toBe(ids.length)
  })
  it('keeps every build a person: no balloon, no stick, and hands that stay where the bones are', () => {
    for (const id of ids) for (const v of build(id)!) expect(Math.abs(v!), id).toBeLessThanOrEqual(0.27)
    for (const id of ids) expect(Math.abs(build(id)![5]!), id).toBeLessThanOrEqual(0.1)
  })
  it('reads as they are described: the big ones are big and the slight ones slight', () => {
    const belly = (id: string) => build(id)![6]!, shoulder = (id: string) => build(id)![5]!
    for (const big of ['shachor', 'fan-azoulay', 'crowd-dudu', 'organiser', 'nico']) for (const slim of ['melanie', 'yosef', 'liron', 'soko', 'roma']) expect(belly(big), `${big} / ${slim}`).toBeGreaterThan(belly(slim) + 0.1)
    for (const wide of ['yosef', 'asaf', 'yevgeny', 'gur-katamin']) for (const narrow of ['soko', 'barry', 'dor', 'teacher']) expect(shoulder(wide), `${wide} / ${narrow}`).toBeGreaterThan(shoulder(narrow))
  })
})
