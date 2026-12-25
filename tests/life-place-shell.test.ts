import {describe, expect, it} from 'vitest'
import {VENUES, venuePlan} from '@/lib/life/hood/places/venue'
import {frontPieces} from '@/lib/life/rush-render/look/cityFronts'
import EL from '@/lib/life/hood/i18n/el.json'
import HE from '@/lib/life/hood/i18n/he.json'
import {placeShell} from '@/lib/life/rush-render/look/placeShell'

/** LIFE · a place he walks into is the ground floor of a house (owner, 23.12.2026), never a bare box */
describe('LIFE · the house round a place', () => {
  for (const dir of [1, -1] as const) for (const ath of [false, true]) it(`${ath ? 'Athens' : 'Tel Aviv'}, facing ${dir}`, () => {
    let dressed = 0
    for (const id of VENUES) {
      const p = venuePlan(id, 100, 200, dir), s = placeShell(p, ath); if (!s) { expect(p.rooms[0]!.open, id).toBe(true); continue }
      dressed++
      // three walls to the ground and the two corners beside the glass, and nothing of the house in front of his door or his glass
      expect(s.walls.filter(w => !w.y0)).toHaveLength(5)
      for (const w of s.walls) {
        const puts = frontPieces(w, {town: ath ? 'ath' : 'tlv', year: 1990}); expect(puts.length, id).toBeGreaterThan(1)
        for (const q of puts) { expect(q.y, `${id} ${q.m}`).toBeGreaterThanOrEqual(w.y0 ?? 0); expect(Number.isFinite(q.x + q.y + q.z)).toBe(true) }
        if (w.nz === -dir && w.L < 0.6) expect(Math.min(Math.abs(w.a.x - s.rect.x0), Math.abs(w.e.x - s.rect.x1)), id).toBeLessThan(0.01)
        else if (w.nz === -dir) expect(w.y0!, id).toBeGreaterThan(p.y + p.ceiling + 1)
      }
      // it stands round every closed room, and close to it
      for (const r of p.rooms.filter(q => !q.open)) { expect(r.x0 - s.rect.x0).toBeGreaterThan(0.4); expect(s.rect.x1 - r.x1).toBeGreaterThan(0.4) }
      expect(new Set(s.walls.map(w => w.id)).size).toBe(s.walls.length)
    }
    expect(dressed).toBeGreaterThan(7)
  })
})

describe('LIFE · what is written over a door', () => {
  it('is in the town\'s own language, and a home has a number and no board until its moment', async () => {
    const {doorSign, homeSign, HOME_PLACES} = await import('@/lib/life/hood/places/venueSigns')
    for (const id of VENUES) {
      if (HOME_PLACES.has(id)) { expect(doorSign('panathinaikos', id, 'x')).toBeNull(); expect(homeSign('panathinaikos', id, 'x'), id).toBe((EL as Record<string, string>)[`hood.place.${id}`]); expect(homeSign('hapoel-tel-aviv', id, 'x'), id).toBe((HE as Record<string, string>)[`hood.place.${id}`]); continue }
      expect(doorSign('panathinaikos', id, 'x'), id).toMatch(/^[Α-Ω ]+$/); expect(doorSign('hapoel-tel-aviv', id, 'x'), id).toMatch(/^[א-ת ]+$/); expect(doorSign('arsenal', id, 'The café')).toBe('The café')
    }
  })
})
