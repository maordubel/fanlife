import {noteOf} from '@/lib/life/hood/note'
import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {storyLegs, storyNights, CHOSEN_YEARS} from '@/lib/life/hood/story/night'
import {isPilot} from '@/lib/life/hood/pilots'
import {missionById} from '@/lib/life/hood/story'

/** A night a pack chose must be a night the game plays: if the archive loses the row, or the template can no longer stand on it, this goes red. */
const chosen = Object.entries(LIFE_TIMELINE as Record<string, {birthYear: number; chapterNights?: Record<string, string>}>).filter(([, t]) => t.chapterNights && Object.keys(t.chapterNights).length)

/** Choices of a club that is not a pilot which the shared chapter no longer stands on: the pack stays as it is on main until
 *  the club's turn comes (rule life-two-pilots), and the Fitter's own night is played. The promise is kept at a big HOME
 *  night (rule life-football-first); Olympiacos chose a neutral cup final for it. Choose again when the club opens.
 *  And the first errand of a life stands on no night any more: the match of that day is the one on the radio in the evening
 *  (rule life-the-day-leads-to-the-game; `lib/clubs/life/radio-match.ts` names it when the club opens). */
const WAITING: Readonly<Record<string, readonly string[]>> = {olympiacos: ['the-promise', 'first-noise']}

describe('the nights a pack chose are the nights the life stands on', () => {
  it('at least one club has chosen', () => expect(chosen.length).toBeGreaterThan(0))
  for (const [id, t] of chosen) it(id, async () => {
    const club = await loadClub(id)
    if (!club?.data) throw new Error(`no club data: ${id}`)
    const nights = storyNights(rushView(club.data), t.birthYear, undefined, t.chapterNights)
    const days = new Set<string>()
    // the first leg under a night (storyLegs): every one found makes a note he can turn over, and comes before its night
    const legs = storyLegs(rushView(club.data), nights)
    for (const [mission, leg] of Object.entries(legs)) { expect(noteOf(nights[mission], leg), `${id} ${mission}`).not.toBeNull(); expect(leg.on! < nights[mission]!.on!, `${id} ${mission}`).toBe(true) }
    console.log(`LEGS ${id}: ${Object.entries(legs).map(([m, l]) => `${m} ← ${l.on} ${l.title} [${l.hint}] / [${nights[m]!.hint}]`).join(' | ') || '—'}`)
    for (const [mission, day] of Object.entries(t.chapterNights!)) {
      const m = missionById(mission)
      expect(m, mission).toBeTruthy()
      if (WAITING[id]?.includes(mission)) {
        expect(isPilot(id), `${id}: a pilot never waits`).toBe(false)
        expect(nights[mission]?.on, `${mission}: chosen night is played again, take it off WAITING`).not.toBe(day)
        if (m!.template) expect(nights[mission]?.sources.length, `${mission} still has a night of the archive`).toBeGreaterThan(0)
        else expect(nights[mission], mission).toBeUndefined()
        continue
      }
      expect(nights[mission]?.on, mission).toBe(day)
      expect(Math.abs(Number(day.slice(0, 4)) - t.birthYear - m!.age), mission).toBeLessThanOrEqual(CHOSEN_YEARS)
      expect(nights[mission]!.sources.length, mission).toBeGreaterThan(0)
      expect(days.has(day), `${mission} shares a night`).toBe(false)
      days.add(day)
    }
  }, 180000)
})
