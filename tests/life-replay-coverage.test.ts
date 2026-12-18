import {describe, expect, it} from 'vitest'

// production audit 18.12.2026 §3.3: lives played through the real director and dramas, nothing injected
describe('LIFE replay coverage', async () => {
  const {coverage, playLife} = await import('../scripts/life/audit/replay-coverage')
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: every sampled life finishes, paths differ, the same seed replays the same life`, () => {
    const c = coverage(club, 12)
    expect(c.stuck).toEqual([])
    expect(c.finished).toBe(12)
    expect(c.paths).toBe(12)
    expect(c.endings).toBeGreaterThanOrEqual(4)
    expect(playLife(club, 7)).toEqual(playLife(club, 7))
  }, 120000)
})
