/**
 * LIFE on Panathinaikos, end to end through the SHARED script (the owner, 19.12.2026: "שדרוג התסריט צריך להתבצע גם על
 * התסריט הכללי של כלל המועדונים ולהיות פעיל על פאנאתייקאוס"). The club-agnostic chapters are walked as a Panathinaikos
 * life lives them: every night the Fitter gives a chapter is a real Panathinaikos match of the club's own archive (date,
 * score, side and, where the archive names them all, the scorers), no line of a chapter he can be offered names
 * THE WORKER's people, Hapoel's grounds or gates, and every key resolves in Hebrew and in Greek.
 */
import {beforeAll, describe, expect, it} from 'vitest'
import {loadClubBase} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {storyNights} from '@/lib/life/hood/story/night'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {TRACKS, stationId, trackBorn} from '@/lib/life/hood/story/tracks'
import {LOCALS} from '@/lib/life/hood/story/script/clubs'
import {missionById} from '@/lib/life/hood/story/director'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {castName, packNamesOf} from '@/lib/life/hood/cast'
import {readMatch} from '@/lib/life/universal/match'
import {lifeAnchors} from '@/lib/clubs/life/pack'
import type {ClubData} from '@/lib/clubs/contract'
import type {ArchiveRef} from '@/lib/life/universal/types'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const CLUB = 'panathinaikos'
const HE = he as Record<string, string>, EL = el as Record<string, string>
// THE WORKER's people, Hapoel's grounds, gates and town, in the three languages (Hebrew matched as a whole word)
const H = '(?<![\\u0590-\\u05FF])', E = '(?![\\u0590-\\u05FF])'
const HAPOEL_ONLY = new RegExp(`\\b(Pogi|Kobi|Rachel|Ofir|Rafi|Batya|Barry|Efi|Ussishkin|Bloomfield|Gate 7|Gate 5|Hapoel|Jaffa|Shachor)\\b|${H}(פוגי|קובי|אפי|אופיר|בתיה|אוסישקין|בלומפילד|שער 5|שער 7|הפועל|יפו)${E}|Πόγκι|Κόμπι|Έφι|Ουσίσκιν|Μπλούμφιλντ|Χαποέλ|Γιάφα`)

let data: ClubData, nights: Record<string, ArchiveRef>
type Row = {on?: string; name?: string; title?: string; scorers?: {name?: string | null; minute?: number | null}[]}
type Fact = {status: string; confidence: number; value: unknown}
/** the club's approved records of that day: its match rows, its archive entries and its timeline (the Fitter's sources) */
const rowsOn = (day: string): Row[] => (['matches', 'archive', 'timeline'] as const).flatMap(k => ((data as unknown as Record<string, Fact[] | null>)[k] ?? []))
  .filter(f => f.status === 'approved' && f.confidence >= 2).map(f => f.value as Row).filter(v => v.on === day && typeof (v.name ?? v.title) === 'string')
  .map(v => ({...v, name: v.name ?? v.title}))

beforeAll(async () => {
  const c = await loadClubBase(CLUB)
  data = c!.data
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>}>)[CLUB]
  nights = storyNights(rushView(data), trackBorn(CLUB) ?? life?.birthYear ?? 1978, undefined, life?.chapterNights)
}, 120_000)

describe('Panathinaikos: the club is open to LIFE', () => {
  it('its pack is playable', () => {
    expect(clubLife(data, {}).readiness.playable).toBe(true)
  })
  it('the people it names are its own, never THE WORKER’s', () => {
    const pack = packNamesOf(clubLife(data, {}) as never)
    for (const who of ['dad', 'mum', 'mate', 'kiosk', 'neighbour', 'efi'] as const) {
      const n = castName(CLUB, who, pack, k => STORY_WORDS[k] ?? k)
      if (n) expect(n, who).not.toMatch(HAPOEL_ONLY)
    }
  })
})

describe('Panathinaikos: the shared chapters’ nights are its own archive', () => {
  it('the Fitter gives the shared chapters real Panathinaikos nights', () => {
    expect(Object.keys(nights).length).toBeGreaterThanOrEqual(10)
    for (const id of ['first-noise', 'the-way-in', 'the-banner', 'away-abroad', 'dads-last-away']) expect(nights[id], id).toBeTruthy()
  })

  it('the nights run in the order the chapters are lived (the owner, 20.12.2026: exact chronology)', () => {
    const born = trackBorn(CLUB)!
    const lived = Object.entries(nights).map(([id, n]) => ({id, age: missionById(id)!.age, on: n.on!})).sort((a, b) => a.age - b.age)
    for (let i = 1; i < lived.length; i++) if (lived[i]!.age > lived[i - 1]!.age) expect(lived[i]!.on > lived[i - 1]!.on, `${lived[i - 1]!.id} ${lived[i - 1]!.on} then ${lived[i]!.id} ${lived[i]!.on}`).toBe(true)
    for (const x of lived) expect(Math.abs(Number(x.on.slice(0, 4)) - born - x.age), x.id).toBeLessThanOrEqual(2)
  })

  it('every night is a recorded row; a scoreline is a recorded match of that day: the same score, the same side, and the archive’s scorers or none', () => {
    const names = rushView(data).ownNames
    let scored = 0
    for (const [id, n] of Object.entries(nights)) {
      expect(n.on, id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      const m = readMatch(n.title, names)
      // a night that is not a scoreline (a trophy, a record) is one of the club's own approved rows, printed as recorded
      if (!m) { expect(lifeAnchors(data).some(a => a.factId === n.factId && a.title === n.title), `${id} ${n.title}`).toBe(true); expect(n.match ?? null, id).toBeNull(); continue }
      expect(n.title, id).toMatch(/Panathinaikos/)
      const rows = rowsOn(n.on!).map(r => ({r, f: readMatch(r.name!, names)})).filter(x => x.f && x.f.homeGoals === m!.homeGoals && x.f.awayGoals === m!.awayGoals && x.f.us === m!.us)
      expect(rows.length, `${id} ${n.on} ${n.title}: no archive row`).toBeGreaterThan(0)
      const sc = n.match?.detail?.scorers
      if (sc?.length) {
        scored++
        const ours = m!.us === 'home' ? m!.homeGoals : m!.awayGoals
        expect(sc.length, id).toBe(ours)
        const rec = rows.find(x => x.r.scorers?.length)!.r.scorers!
        expect(sc.map(x => x.name), id).toEqual(rec.map((x: {name?: string | null}) => x.name))
        expect(sc.map(x => x.minute), id).toEqual(rec.map((x: {minute?: number | null}) => (Number.isInteger(x.minute) ? x.minute : null)))
      }
    }
    // the club's own recorded scorers reach the shared chapters (the owner: as many real results and names as the archive holds)
    expect(scored).toBeGreaterThanOrEqual(6)
  })
})

describe('Panathinaikos: the words of every chapter it can be offered', () => {
  const other = new Set<string>()
  for (const t of TRACKS) if (t.club !== CLUB) for (const s of t.stations) other.add(stationId(t, s))
  for (const c of LOCALS) if (c.club !== CLUB) other.add(c.id)
  const walk = LIFE_MISSIONS.filter(m => !other.has(m.id)).map(m => m.id)
  const keys = Object.keys(STORY_WORDS).filter(k => walk.some(id => k.startsWith(`story.m.${id}.`) || k.startsWith(`story.s.${id}.`) || k.startsWith(`feel.v.${id}.`) || k.startsWith(`feel.cb.${id}.`) || k === `story.miss.${id}` || k === `story.miss.${id}.hint`))

  it('the walk holds the shared chapters, its own track and its own treatment, and none of another club’s', () => {
    for (const id of ['first-noise', 'her-seat', 'lead-the-way', 'the-banner', 'found-morning', 'last-away', 'pao-circle', 'pao-call-me', 'local-pao']) expect(walk, id).toContain(id)
    for (const id of ['hpt-scarf', 'oly-fold', 'local-oly']) expect(walk, id).not.toContain(id)
    expect(keys.length).toBeGreaterThan(3000)
  })

  it('no line names THE WORKER’s people or Hapoel’s grounds and gates, in any language', () => {
    for (const k of keys) for (const [l, v] of [['en', STORY_WORDS[k]], ['he', HE[k]], ['el', EL[k]]] as const) if (v) expect(v, `${l} ${k}`).not.toMatch(HAPOEL_ONLY)
  })

  it('every key resolves in Hebrew and in Greek', () => {
    const missing = keys.filter(k => !HE[k] || !EL[k])
    expect(missing).toEqual([])
  })
})
