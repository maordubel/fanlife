/** LIFE · story holes found by the whole-game audit (16.12.2026): each stays closed. */
import {describe, expect, it} from 'vitest'
import {MISSIONS, missionById, newLife} from '@/lib/life/hood/story/director'
import {expired} from '@/lib/life/hood/story/order'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {stationAge} from '@/lib/life/hood/story/tracks/build'

describe('LIFE · the story has no holes the audit found', () => {
  it('every club night is lived at the age the calendar gives him (no night at 6 that was really at 5)', () => {
    for (const t of TRACKS) for (const s of t.stations) expect(stationAge(t, s), `${t.club} ${s.n} ${s.year}`).toBe(s.year - t.born)
  })
  it('a lean to a biography that lands on the last chapter of its stage still has a way to follow it', () => {
    const away = missionById('bio-away')!
    expect(expired({age: 19}, away)).toBe(false)
    expect(expired({age: 31}, away)).toBe(true)
  })
  it('the street tournament is not closed by the chapter that opens it', () => {
    const diary = missionById('f18-diary')!, t = missionById('arc-f-tournament')!
    expect(t.age).toBeGreaterThan(diary.age)
    expect(expired({age: t.age}, t)).toBe(false)
  })
  it('every mission is in the life from six to sixty', () => {
    for (const m of MISSIONS) { expect(m.age, m.id).toBeGreaterThanOrEqual(newLife().age); expect(m.age, m.id).toBeLessThanOrEqual(60) }
  })
})
