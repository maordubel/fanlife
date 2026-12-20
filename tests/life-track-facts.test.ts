/**
 * LIFE · every archive fact a club station carries is the archive's own (spec 19.12.2026 §3 "the Matchday Card"; rules 2,
 * 11, 16, 18; life-true-story-package). The competition, the ground and our scorers of each station's night are read
 * back from the very row `TRACK_RECORDS` names; a field the row does not hold is not carried, an unnamed scorer is never
 * named, and an anachronistic competition label is never printed.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {TRACK_FACTS, TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {timeline} from '@/lib/life/hood/liveMatch'

type Scorer = {name: string | null; minute: number | null; ownGoal?: boolean}
type Row = {on?: string; name?: string; score?: string; competition?: string; venue?: string | null; scorers?: (Scorer | string)[]}
/** a scorer as the row writes it: an object, or (Raja's rows) a bare name with no minute */
const scorersOf = (v: Row): Scorer[] => (v.scorers ?? []).map(s => (typeof s === 'string' ? {name: s, minute: null} : s))
const rowOf = (id: string): Row | null => {
  const n = TRACK_RECORDS[id]?.night
  if (!n || !('archive' in n.src)) return null
  const f = JSON.parse(readFileSync(n.src.archive, 'utf8')) as {matches?: {value?: Row}[]}
  const score = `${n.score[0]}-${n.score[1]}`
  return (f.matches ?? []).map(w => w.value ?? {}).find(v => v.on === n.on && (v.score === score || (v.name ?? '').includes(score))) ?? null
}
/** the names a competition took only later: UEFA's records file older nights under them */
const BORN: Record<string, number> = {'UEFA Champions League': 1992, 'UEFA Europa League': 2009, 'UEFA Conference League': 2021, 'UEFA Europa Conference League': 2021}
const CLUBS = ['olympiacos', 'hapoel-petah-tikva', 'aek-athens', 'panathinaikos', 'atalanta', 'celtic', 'st-pauli', 'partizan-belgrade', 'fenerbahce', 'raja-casablanca', 'zrinjski-mostar']

describe('the matchday card facts of every club station', () => {
  it('every station with an archive night has a facts entry, and every facts entry a night', () => {
    for (const [id, r] of Object.entries(TRACK_RECORDS)) if (r.night && 'archive' in r.night.src) expect(TRACK_FACTS[id], id).toBeTruthy()
    for (const id of Object.keys(TRACK_FACTS)) expect(rowOf(id), id).toBeTruthy()
  })

  for (const [id, f] of Object.entries(TRACK_FACTS)) it(`${id}: competition, ground and scorers are the row's own`, () => {
    const v = rowOf(id)!, year = Number(v.on!.slice(0, 4))
    if (f.comp) {
      expect(f.comp, id).toBe(v.competition)
      const born = Object.entries(BORN).find(([name]) => f.comp!.startsWith(name))?.[1]
      if (born) expect(year, `${id}: ${f.comp} did not exist yet`).toBeGreaterThanOrEqual(born)
    } else if (v.competition) {
      // left out only because the label is younger than the night
      const born = Object.entries(BORN).find(([name]) => v.competition!.startsWith(name))?.[1]
      expect(born && year < born, `${id}: the row names "${v.competition}" and it is left out`).toBe(true)
    }
    if (f.venue) expect(f.venue, id).toBe(v.venue)
    else expect(v.venue ?? null, `${id}: the row records a ground`).toBeNull()
    // ours are the named goals that are not marked as an own goal (a row that lists the whole night marks the other side's that way)
    const named = scorersOf(v).filter(s => s.name && !s.ownGoal)
    const n = TRACK_RECORDS[id]!.night!, ours = /Olympiacos|Petah Tikva|AEK|Panathinaikos|Atalanta|Celtic|St\. Pauli|Partizan|Fenerbah|Raja|Zrinjski/.test(n.home) ? n.score[0] : n.score[1]
    if (f.scorers) expect(f.scorers.map(([nm, m]) => ({name: nm, minute: m})), id).toEqual(named.map(s => ({name: s.name, minute: s.minute ?? null})))
    // a station carries no scorers only where the row has none of ours, or not all of them
    else expect(named.length === 0 || named.length !== ours, `${id}: the row names every one of our goals`).toBe(true)
    if (f.scorers) expect(f.scorers.length, id).toBe(ours)
    // a row with an unnamed scorer carries no scorer at all
    if (scorersOf(v).some(s => !s.name)) expect(f.scorers, id).toBeUndefined()
  })

  it('the live match names our scorers only when the row names every one of our goals', () => {
    for (const c of CLUBS) for (const [id, n] of Object.entries(trackNights(c))) {
      const f = TRACK_FACTS[id], m = n.match!, ours = m.us === 'home' ? m.homeGoals : m.awayGoals
      if (m.detail) { expect(m.detail.scorers.length, id).toBe(ours); expect(f?.scorers?.length, id).toBe(ours) }
      else expect(f?.scorers?.length === ours && ours > 0, id).toBe(false)
      const tl = timeline(n)
      const end = tl.events.at(-1)!
      expect([end.us, end.them], id).toEqual([ours, m.us === 'home' ? m.awayGoals : m.homeGoals])
      for (const e of tl.events) if (e.scorer) expect(m.detail!.scorers.map(s => s.name), id).toContain(e.scorer)
      if (f?.venue) expect(n.title, id).toContain(f.venue)
      expect(n.hint, id).toBe(f?.comp ?? '')
    }
  })
})
