/** A met player's best documented season comes from the connected archive index, inside his years, or not at all (17.12.2026). */
import {beforeAll, describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeThings} from '@/lib/clubs/life/things'
import {bestBy, type HoodThings} from '@/lib/life/hood/things'
import {playerMeet} from '@/lib/life/hood/story/drama/players'

let things: HoodThings
describe('the player’s best season', () => {
  beforeAll(async () => { const c = await loadClub('olympiacos'); things = lifeThings(c!.data) }, 120000)
  it('many men carry one, each inside the years he wore the shirt, with real numbers', () => {
    const withRuns = things.cards.filter(c => c.runs?.length)
    expect(withRuns.length).toBeGreaterThan(20)
    for (const c of withRuns) for (const r of c.runs!) expect(r[2] + r[3]).toBeGreaterThan(0)
    // never a season not yet played by the year of the meeting
    const c = withRuns.find(x => x.runs!.length > 1)!
    expect(bestBy(c, c.runs![0]![0])!.year).toBe(c.runs![0]![0])
    expect(bestBy(c, c.runs![0]![0] - 1)).toBeNull()
  })
  it('a teenager can tell a man about his season, in the archive’s own numbers', () => {
    const c = things.cards.find(x => x.runs?.some(r => r[2] > 0 && r[0] >= x.from && r[0] <= x.to))!
    const r = c.runs!.find(x => x[2] > 0 && x[0] >= c.from && x[0] <= c.to)!
    const born = r[0] - 15
    let found = false
    for (let day = 1; day < 90 && !found; day++) {
      const m = playerMeet({club: 'olympiacos', cards: [c], born, place: 'kiosk', state: {age: 15, week: 2, day, flags: {}}, have: [], shirts: []})
      if (!m) continue
      found = true
      const season = m.drama.choices.find(x => x.id === 'season')
      expect(season).toBeTruthy()
      expect(Object.values(m.words).join(' ')).toContain(bestBy(c, r[0])!.label)
    }
    expect(found).toBe(true)
  })
})
