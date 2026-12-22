import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_ANCHORS, LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {chapterFits, nightFor, storyNights, CHOSEN_YEARS} from '@/lib/life/hood/story/night'
import {missionById} from '@/lib/life/hood/story'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import momentsFile from '@/content/manual/moments.json'
import {TRACK_RECORDS} from '@/lib/clubs/life/tracks'

/** rule life-hta-anchors-approved: the owner approved Hapoel Tel Aviv's four archive nights on 21.12.2026; a chapter the pack
 *  dates on one of them plays it only through the Fitter's archive night, READY, and its words carry no number. */
const ID = 'hapoel-tel-aviv'
const selection = LIFE_ANCHORS[ID]!
const timeline = LIFE_TIMELINE[ID]!
/** the night the chapter already stood on before the approval (an approved archive row, not one of the four) */
const EARLIER: Record<string, string> = {'the-coach': '2001-11-01'}

describe('Hapoel Tel Aviv: the owner-approved nights', () => {
  it('the four nights are approved by the owner on 21.12.2026, facts unchanged', () => {
    expect(selection.status).toBe('approved')
    expect(selection.approvedBy).toBe('rule:life-hta-anchors-approved')
    expect(selection.approvedOn).toBe('2026-12-21')
    expect(selection.nights).toEqual(['1986-05-24', '1990-05-12', '2001-10-18', '2002-03-14'])
  })

  it('every wired chapter night is an approved night, READY in the Fitter, and reaches the screen dated', async () => {
    const club = await loadClub(ID)
    if (!club?.data) throw new Error('no club data')
    const view = rushView(club.data)
    const chosen = timeline.chapterNights ?? {}
    const born = timeline.birthYear
    const wired = Object.entries(chosen).filter(([m]) => !EARLIER[m])
    // (18.10.2001, Chelsea, is THE WORKER's w-e01: no chapter takes it too, rule life-one-night-one-scene)
    expect(wired.length).toBeGreaterThanOrEqual(1)
    // a night the club's track already plays (a station) is never a chapter's too: two scenes do not share one night
    const trackDays = new Set(Object.entries(TRACK_RECORDS).filter(([k]) => k.startsWith('hta-')).map(([, r]) => r.night?.on).filter(Boolean))
    expect(trackDays.has('1990-05-12')).toBe(true)
    for (const [mission, day] of Object.entries(chosen)) expect(trackDays.has(day), `${mission} ${day} is a track station's night`).toBe(false)
    const missions = Object.keys(chosen).map(id => missionById(id)!)
    const fits = chapterFits(view, born, missions, chosen)
    const nights = storyNights(view, born, undefined, chosen)
    for (const [mission, day] of Object.entries(chosen)) {
      const m = missionById(mission)
      expect(m, mission).toBeTruthy()
      if (EARLIER[mission]) expect(day, mission).toBe(EARLIER[mission])
      else expect(selection.nights, mission).toContain(day)
      // the row is in the approved archive (approved, confidence ≥ 2, sourced) — the only rows the view holds
      const row = view.anchors.find(a => a.on === day)
      expect(row, `${mission} ${day}`).toBeTruthy()
      expect(row!.sources.length, mission).toBeGreaterThan(0)
      expect(Math.abs(row!.year - born - m!.age), mission).toBeLessThanOrEqual(CHOSEN_YEARS)
      // night.ts: the Fitter is READY for the chapter and the night is the chosen row
      expect(fits[mission]?.state, mission).toBe('READY')
      const n = nightFor(m!, fits, born, CHOSEN_YEARS)
      expect(n.dated, mission).toBe(true)
      if (n.dated) expect(n.anchor.on, mission).toBe(day)
      // what the page hands the hood: the row as recorded, with its scoreline read from the archive, never from words
      expect(nights[mission]?.on, mission).toBe(day)
      expect(nights[mission]?.match, mission).toBeTruthy()
    }
  }, 180000)

  it('the wired chapters say no number in their own words: the score is the archive night’s alone', () => {
    for (const mission of Object.keys(timeline.chapterNights ?? {})) {
      const lines = Object.entries(STORY_WORDS).filter(([k]) => k.startsWith(`story.s.${mission}.`) || k.startsWith(`story.m.${mission}.`))
      expect(lines.length, mission).toBeGreaterThan(0)
      for (const [k, v] of lines) expect(/\d/.test(v), k).toBe(false)
    }
  })

  it('Milan, 14.3.2002: venue and scorer settled by rule archive-owner-witness at the top confidence, and not wired to a home chapter', () => {
    type Moment = {slug: string; happenedOn: string | null; confidence: number; venueHe?: string; scorersHe?: string[]; approval?: {rule: string; facts: string[]; confidence: number}}
    const milan = (momentsFile.records as Moment[]).find(r => r.happenedOn === '2002-03-14')!
    expect(milan.venueHe).toBe('ניקוסיה, קפריסין')
    expect(milan.scorersHe).toEqual(['סרגיי קלשנקו'])
    expect(milan.confidence).toBe(3)
    expect(milan.approval).toEqual({rule: 'archive-owner-witness', facts: ['venueHe', 'scorersHe', 'score 1-0'], confidence: 3})
    // a stamp names a rule, never a person (rule archive-single-source)
    expect(Object.keys(milan.approval!).sort()).toEqual(['confidence', 'facts', 'rule'])
    // a night abroad is not played by a chapter that runs through the home town to the home ground
    expect(Object.values(timeline.chapterNights ?? {})).not.toContain('2002-03-14')
  })
})
