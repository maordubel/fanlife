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
import {GIVEN_BY} from '@/lib/life/hood/story/givers-map'
import {byOf} from '@/lib/life/hood/story/givers'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {WALLS, stationId, trackBorn, trackOf, wallId} from '@/lib/life/hood/story/tracks'
import {LOCALS, localBorn, localNightAge} from '@/lib/life/hood/story/script/clubs'
import type {ArchiveRef} from '@/lib/life/universal/types'

const CLUB = 'panathinaikos', BORN = 1978
const track = trackOf(CLUB)!

/** a score written in words: two number words side by side or joined as a score is said ("two-nil", "three to one",
 *  "τρία ένα"), or a number word followed by whose it is ("one to us", "ארבע להם", "ένα εμείς"); "twice, once for each" is not */
const NUM: Record<'en' | 'he' | 'el', ReadonlySet<string>> = {
  en: new Set(['nil', 'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']),
  he: new Set(['אפס', 'אחד', 'אחת', 'שתיים', 'שניים', 'שלוש', 'שלושה', 'ארבע', 'ארבעה', 'חמש', 'חמישה', 'שש', 'שישה', 'שבע', 'שבעה', 'שמונה', 'תשע', 'תשעה', 'עשר', 'עשרה']),
  el: new Set(['μηδέν', 'ένα', 'έναν', 'μία', 'δύο', 'δυο', 'τρία', 'τρεις', 'τέσσερα', 'τέσσερις', 'πέντε', 'έξι', 'επτά', 'εφτά', 'οκτώ', 'οχτώ', 'εννιά', 'εννέα', 'δέκα']),
}
const WHOSE: Record<'en' | 'he' | 'el', ReadonlySet<string>> = {en: new Set(['us', 'them']), he: new Set(['לנו', 'להם']), el: new Set(['εμείς', 'αυτοί', 'μας', 'τους'])}
const JOIN: Record<'en' | 'he' | 'el', ReadonlySet<string>> = {en: new Set(['to', 'against', 'and']), he: new Set(['נגד', 'מול']), el: new Set(['προς', 'κατά', 'με'])}
const OF: Record<'en' | 'he' | 'el', ReadonlySet<string>> = {en: new Set(['of']), he: new Set(['מ', 'מהם', 'מאיתנו']), el: new Set(['από'])}
export function scoreInWords(line: string, lang: 'en' | 'he' | 'el'): boolean {
  const w = (line.toLowerCase().match(/\p{L}+/gu) ?? []), n = NUM[lang], who = WHOSE[lang]
  const join = JOIN[lang], at = (i: number) => w[i] ?? ''
  // "one of us" / "one of them" is who, not a score
  const of = (i: number) => OF[lang].has(at(i))
  return w.some((x, i) => n.has(x) && (n.has(at(i + 1)) || (join.has(at(i + 1)) && n.has(at(i + 2))) || who.has(at(i + 1)) || (who.has(at(i + 2)) && !of(i + 1))))
}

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

  it('Dad asks for his own seat: the station is his, not the street’s (givers OWN_MOUTH: "my card", "sit where I sit")', () => {
    const m = missionById('pao-dads-seat')!
    expect(m.giver).toBe('dad')
    expect(GIVEN_BY['pao-dads-seat']).toBeUndefined()
    expect(byOf(m)).toBe('dad')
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

  it('nor a score written in words, in English, Hebrew or Greek (every Panathinaikos story line)', () => {
    // the check itself catches the line this branch replaced, in all three languages
    expect(scoreInWords('“Four to them, one to us. Write it down.”', 'en')).toBe(true)
    expect(scoreInWords('“ארבע להם, אחד לנו. תרשום.”', 'he')).toBe(true)
    expect(scoreInWords('«Τέσσερα αυτοί, ένα εμείς. Γράψ\' το.»', 'el')).toBe(true)
    expect(scoreInWords('They won three to one.', 'en')).toBe(true)
    expect(scoreInWords('You are one of us now, one of them too.', 'en')).toBe(false)
    expect(scoreInWords('A man two rows down held up three fingers until you saw.', 'en')).toBe(false)
    expect(scoreInWords('τα είπε δύο φορές, μία για τον καθένα σας.', 'el')).toBe(false)
    const HE = he as Record<string, string>, EL = el as Record<string, string>
    const keys = Object.keys(STORY_WORDS).filter(k => /\.pao-/.test(k))
    expect(keys.length).toBeGreaterThan(50)
    for (const k of keys) for (const [lang, v] of [['en', STORY_WORDS[k]], ['he', HE[k]], ['el', EL[k]]] as const) {
      if (!v) continue
      expect(v, `${lang} ${k}`).not.toMatch(/\d/)
      expect(scoreInWords(v, lang), `${lang} ${k}: ${v}`).toBe(false)
    }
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
    expect(nights['the-way-in']?.on).toBe('1986-05-28')
    expect(nights['the-way-in']?.on).not.toBe(trackNights(CLUB)['pao-first-to-see']!.on)
  })

  /** OWNER DECISION PENDING (review of #893, 21.12.2026): the 2004 cup final is the only final in the archive for his
   *  years 2001–2005, so the shared chapter's cup-final trip and the track's own station both stand on it. The owner decides
   *  whether the Fitter skips track nights (every club) or the two share the night. Exactly this one pair is allowed. */
  const SHARED_NIGHT_ALLOWED: Readonly<Record<string, string>> = {'pao-first-look': 'the-promise'}
  it('no track night is also a shared chapter’s or the treatment’s night (one named exception, waiting on the owner)', () => {
    const others = [...Object.entries(nights).map(([id, n]) => ({id, on: n.on!})), ...LOCALS.filter(c => c.club === CLUB && LOCAL_CHOSEN[c.id]).map(c => ({id: c.id, on: LOCAL_CHOSEN[c.id]!}))]
    const clashes: string[] = []
    for (const [id, n] of Object.entries(trackNights(CLUB))) for (const o of others) if (o.on === n.on && SHARED_NIGHT_ALLOWED[id] !== o.id) clashes.push(`${id} = ${o.id} (${n.on})`)
    expect(clashes).toEqual([])
    // the exception stays real: it names a clash that exists today; when it is resolved, the entry must go
    for (const [id, other] of Object.entries(SHARED_NIGHT_ALLOWED)) expect(nights[other]?.on, `${id}/${other}`).toBe(trackNights(CLUB)[id]!.on)
  })
})
