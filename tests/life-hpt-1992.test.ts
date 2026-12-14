/**
 * Hapoel Petah Tikva, 1992 (audit 14.12, P0-03): the track's order is the archive's order, a night heard from home never
 * gives an entry ticket, and the away night is the archive's away leg.
 */
import {describe, expect, it} from 'vitest'
import {PETAH_TIKVA} from '@/lib/life/hood/story/tracks/hapoel-petah-tikva'
import {TRACK_RECORDS} from '@/lib/clubs/life/tracks'

const HPT = 'Hapoel Petah Tikva'
const rec = (n: string) => TRACK_RECORDS[`hpt-${n}`]!

describe('HPT 1992', () => {
  it('runs radio semi-final → final in the stand → paper → Rotterdam at home → the return leg in the stand, in date order', () => {
    expect(PETAH_TIKVA.stations.map(s => `${s.n}@${s.where}`)).toEqual(['scarf@home', 'final@stand', 'clippings@home', 'rotterdam@home', 'but-we-won@stand'])
    const dates = PETAH_TIKVA.stations.map(s => rec(s.n).night!.on)
    expect([...dates].sort()).toEqual(dates)
  })
  it('Rotterdam is the away leg (16.9.1992), heard from home; the return leg is at home (30.9.1992), lived in the stand', () => {
    const away = rec('rotterdam').night!, back = rec('but-we-won').night!
    expect(away.on).toBe('1992-09-16'); expect(away.away).toBe(HPT); expect(away.home).not.toBe(HPT)
    expect(back.on).toBe('1992-09-30'); expect(back.home).toBe(HPT)
  })
  it('a night followed from home never leaves an entry ticket; a night in the stand does', () => {
    for (const s of PETAH_TIKVA.stations) {
      const ticket = /ticket|stub/.test(s.keep ?? '')
      if (s.where === 'home') expect(ticket, s.n).toBe(false)
      else expect(ticket, s.n).toBe(true)
    }
  })
})
