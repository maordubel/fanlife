import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {storyNights, CHOSEN_YEARS} from '@/lib/life/hood/story/night'
import {missionById} from '@/lib/life/hood/story'

/** A night a pack chose must be a night the game plays: if the archive loses the row, or the template can no longer stand on it, this goes red. */
const chosen = Object.entries(LIFE_TIMELINE as Record<string, {birthYear: number; chapterNights?: Record<string, string>}>).filter(([, t]) => t.chapterNights && Object.keys(t.chapterNights).length)

describe('the nights a pack chose are the nights the life stands on', () => {
  it('at least one club has chosen', () => expect(chosen.length).toBeGreaterThan(0))
  for (const [id, t] of chosen) it(id, async () => {
    const club = await loadClub(id)
    if (!club?.data) throw new Error(`no club data: ${id}`)
    const nights = storyNights(rushView(club.data), t.birthYear, undefined, t.chapterNights)
    const days = new Set<string>()
    for (const [mission, day] of Object.entries(t.chapterNights!)) {
      const m = missionById(mission)
      expect(m, mission).toBeTruthy()
      expect(nights[mission]?.on, mission).toBe(day)
      expect(Math.abs(Number(day.slice(0, 4)) - t.birthYear - m!.age), mission).toBeLessThanOrEqual(CHOSEN_YEARS)
      expect(nights[mission]!.sources.length, mission).toBeGreaterThan(0)
      expect(days.has(day), `${mission} shares a night`).toBe(false)
      days.add(day)
    }
  }, 180000)
})
