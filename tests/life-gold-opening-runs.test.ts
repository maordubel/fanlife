/**
 * LIFE GOLD · the audit's P0 (14.12.2026): two full opening runs on Hapoel Petah Tikva, from the title to the morning
 * after the first match, once with Dad and once with the friend; neither gets stuck, and they differ in who he meets,
 * what he does and what the life keeps. A European away night heard at home never puts a stub in his box.
 */
import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {missionById, storyNights} from '@/lib/life/hood/story'
import {playthrough} from '@/lib/life/hood/story/feel/playthrough'
import {stubKept} from '@/lib/life/hood/cupboard'
import type {StoryPlay} from '@/lib/life/hood/story/play'

const ID = 'hapoel-petah-tikva'
async function club() {
  const c = (await loadClub(ID))!, pack = clubLife(c.data)
  const b = (LIFE_TIMELINE as Record<string, {birthYear?: number} | undefined>)[ID]?.birthYear
  const born = typeof b === 'number' ? b : null
  return {hood: {id: ID, skin: pack.skin, cast: pack.cast, born, country: c.data.identity.country}, nights: storyNights(rushView(c.data), born), born}
}
/** stop on the morning after the first time in: the chapter is done and the day has turned */
function morningAfter() {
  let at: string | null = null
  return (p: StoryPlay) => {
    const s = p.state
    if (!s.done.includes('the-way-in')) return false
    at ??= `${s.week}:${s.day}`
    return `${s.week}:${s.day}` !== at
  }
}

describe('two opening runs, title to the morning after', {timeout: 600_000}, () => {
  it('with Dad, and with the friend: both reach the morning, by different roads', async () => {
    const c = await club()
    const runs = (['with-dad', 'short-cut'] as const).map(way => ({way, x: playthrough({club: c.hood, nights: c.nights, born: c.born, feel: true, seconds: 5400, prefer: [`story.m.the-way-in.a.${way}`], until: morningAfter()})}))
    for (const {way, x} of runs) {
      expect(x.stuck, way).toBe(false); expect(x.empty, way).toBe(0)
      expect(x.play.state.done, way).toContain('the-way-in')
      const m = x.missions.find(q => q.id === 'the-way-in')
      expect(m?.approach, way).toBe(way)
      expect(x.firstControl, way).toBeLessThanOrEqual(20)
    }
    const [dad, mate] = runs.map(r => r.x.play.state)
    // who he meets, what he does, what the life keeps
    expect(dad!.flags['story:hand-held']).toBeTruthy(); expect(mate!.flags['story:hand-held']).toBeFalsy()
    expect((mate!.bonds.mate ?? 0)).toBeGreaterThan(dad!.bonds.mate ?? 0)
    expect((dad!.bonds.dad ?? 0)).toBeGreaterThan(mate!.bonds.dad ?? 0)
    for (const s of [dad!, mate!]) { expect(s.keeps).toContain('ticket'); expect(s.flags['story:been-inside']).toBeTruthy() }
  })
  it('one canonical first visit: the first time in is the night with a stub; heard-at-home nights keep none', () => {
    expect(stubKept(missionById('the-way-in'))).toBe(true)
    // the Cup Winners' Cup night is lived at the kiosk by the radio: no turnstile, no stub
    expect(stubKept(missionById('know-in-time'))).toBe(false)
    expect(stubKept(missionById('first-noise'))).toBe(false)
  })
})
