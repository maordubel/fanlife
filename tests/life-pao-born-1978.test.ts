/**
 * LIFE · the Panathinaikos hero is born in 1978 (owner, 21.12.2026; rule docs/rules/life-pao-born-1978.md). The year is
 * written once, in the pack's timeline, and the track reads it; every station is lived at 1978 + his age; nothing he lives
 * comes before he is born (the 1971 spring is Dad's memory); the nights the Fitter gives his shared chapters are his own years.
 */
import {beforeAll, describe, expect, it} from 'vitest'
import timeline from '@/club-packs/panathinaikos/life/timeline.json'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {lifeBorn} from '@/lib/clubs/life/great'
import {TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {LOCAL_CHOSEN} from '@/lib/clubs/life/local-nights'
import {loadClubBase} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {storyNights} from '@/lib/life/hood/story/night'
import {missionById} from '@/lib/life/hood/story/director'
import {TRACK_WORDS} from '@/lib/life/hood/story/track-words'
import {WALLS, stationId, trackBorn, trackOf, wallId} from '@/lib/life/hood/story/tracks'
import {LOCALS, localBorn, localNightAge} from '@/lib/life/hood/story/script/clubs'
import type {ArchiveRef} from '@/lib/life/universal/types'

const CLUB = 'panathinaikos', BORN = 1978
const track = trackOf(CLUB)!

describe('Panathinaikos: born in 1978, written once', () => {
  it('the pack timeline is the one source, owner-approved, and the track, the page and the treatments read it', () => {
    expect(timeline.birthYear).toBe(BORN)
    expect(timeline.status).toBe('approved')
    expect(LIFE_TIMELINE[CLUB]!.birthYear).toBe(BORN)
    expect(track.born).toBe(timeline.birthYear)
    expect(trackBorn(CLUB)).toBe(BORN)
    expect(lifeBorn(CLUB)).toBe(BORN)
    expect(localBorn(CLUB)).toBe(BORN)
  })
})

describe('Panathinaikos: every station is 1978 + his age, and nothing lived comes before him', () => {
  it('each station: the mission’s age is its year less the birth year, at six or older, and its night is that year', () => {
    for (const s of track.stations) {
      const id = stationId(track, s), m = missionById(id)!
      expect(m.age, id).toBe(s.year - BORN)
      expect(BORN + m.age, id).toBe(s.year)
      expect(m.age, id).toBeGreaterThanOrEqual(6)
      const n = TRACK_RECORDS[id]?.night
      if (n) { expect(Number(n.on.slice(0, 4)), id).toBe(s.year); expect(n.on >= `${BORN}-01-01`, id).toBe(true) }
    }
  })

  it('the stations run in order, and his own life is not empty from seven to thirty-eight (three or four between 1984 and 2000)', () => {
    const years = track.stations.map(s => s.year)
    expect([...years].sort((a, b) => a - b)).toEqual(years)
    const mid = years.filter(y => y >= 1984 && y <= 2000).length
    expect(mid).toBeGreaterThanOrEqual(3)
    expect(mid).toBeLessThanOrEqual(4)
  })

  it('the wall and the club’s treatment are lived after birth too', () => {
    const w = WALLS[track.key]!, wm = missionById(wallId(track.key))!
    expect(wm.age).toBe(w.year - BORN)
    expect(wm.age).toBeGreaterThanOrEqual(6)
    for (const c of LOCALS.filter(x => x.club === CLUB && x.year !== null)) {
      expect(localNightAge(c), c.id).toBe(c.year! - BORN)
      expect(localNightAge(c), c.id).toBeGreaterThanOrEqual(6)
      const day = LOCAL_CHOSEN[c.id]
      if (day) expect(Number(day.slice(0, 4)), c.id).toBe(c.year)
    }
  })

  it('no line of the track carries a number (a date or a score reaches him only through the archive night)', () => {
    for (const [k, v] of Object.entries(TRACK_WORDS)) if (k.includes('.pao-')) expect(v, k).not.toMatch(/\d/)
  })
})

describe('Panathinaikos: the shared chapters’ nights are his own years', () => {
  let nights: Record<string, ArchiveRef> = {}
  beforeAll(async () => {
    const data = (await loadClubBase(CLUB))!.data
    nights = storyNights(rushView(data), trackBorn(CLUB), undefined, LIFE_TIMELINE[CLUB]?.chapterNights)
  }, 120_000)

  it('every night the Fitter gives is after he is born and within two years of his age in the chapter', () => {
    expect(Object.keys(nights).length).toBeGreaterThan(0)
    for (const [id, n] of Object.entries(nights)) {
      const y = Number(n.on!.slice(0, 4)), age = missionById(id)!.age
      expect(y, id).toBeGreaterThan(BORN)
      expect(Math.abs(y - BORN - age), id).toBeLessThanOrEqual(2)
    }
  })

  it('the track’s nights, the treatment’s and the shared chapters’ run in the order he lives them (an older age never on an earlier night)', () => {
    const own = Object.entries(trackNights(CLUB)).map(([id, n]) => ({id, on: n.on!}))
    const locals = LOCALS.filter(c => c.club === CLUB && LOCAL_CHOSEN[c.id]).map(c => ({id: c.id, on: LOCAL_CHOSEN[c.id]!}))
    const lived = [...Object.entries(nights).map(([id, n]) => ({id, on: n.on!})), ...own, ...locals].map(x => ({...x, age: missionById(x.id)!.age})).sort((a, b) => a.age - b.age || a.on.localeCompare(b.on))
    for (let i = 1; i < lived.length; i++) {
      const a = lived[i - 1]!, b = lived[i]!
      if (b.age > a.age) expect(b.on >= a.on, `${a.id} (${a.age}) ${a.on} then ${b.id} (${b.age}) ${b.on}`).toBe(true)
    }
    // the Fitter's first step is pinned off the track's own night (timeline chapterNights)
    expect(nights['the-way-in']?.on).not.toBe(trackNights(CLUB)['pao-first-to-see']!.on)
  })
})
