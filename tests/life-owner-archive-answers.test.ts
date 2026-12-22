/**
 * The owner's five answers of 21.12.2026, read back from the archive and the game (rules archive-owner-witness, 18,
 * archive-single-source). The 1999 final, the 2000 final's ground and 13.5.2000 fall in 1998–2013 and are settled at the
 * top confidence; A5's date and A6's ground are earlier and are an ordinary owner source. Every stamp is a rule.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {MatchMasterFile, MatchRecord} from '@/lib/archive/match-master-types'
import {HTA_CANON} from '@/lib/clubs/life/hta-canon'
import {TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {resolveStageBAnchors, STAGE_B_ANCHOR_KEYS} from '@/lib/life/anchor-server'
import {CHAPTER} from '@/lib/life/content/chapters'
import {CANON_WORDS} from '@/lib/life/hood/story/canon'

const MM = JSON.parse(readFileSync('content/generated/match-master.json', 'utf8')) as MatchMasterFile
const row = (id: string): MatchRecord => MM.matches.find(m => m.matchId === id)!
const HE = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>
const EL = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
const card = (chapter: string) => HTA_CANON.find(c => c.chapter === chapter)!
const anchors = resolveStageBAnchors()

describe('1 · the 1999 State Cup final (rule archive-owner-witness)', () => {
  const m = row('m_1497e5549422')
  it('1–1, our goal Shalom Tikva 13′, theirs Nir Sevilia 6′, at the top confidence', () => {
    expect(m.score).toEqual({home: 1, away: 1})
    expect(m.scorers.map(s => [s.playerId, s.nameHe, s.minute])).toEqual([['p_b5d64bece3', 'שלום תקוה', 13]])
    expect(m.opponentScorers?.map(s => [s.nameHe, s.minute, s.clubSlug])).toEqual([['ניר סביליה', 6, 'בית"ר-ירושלים']])
    expect(m.confidence).toBe(3)
    expect(m.witness?.map(w => [w.rule, w.tier])).toEqual([['archive-owner-witness', 'witness']])
  })
  it('the minutes stay cited to Vikipoel; the rule settled the sides only; no venue is filled in by the rule', () => {
    const vikipoel = 'vikipoel:e8704296', rule = m.witness![0]!.sourceId
    expect(MM.sources[vikipoel]?.title).toMatch(/סביליה 6׳, תקוה 13׳/)
    expect(m.scorers.map(s => [s.sourceId, s.sideSourceId])).toEqual([[vikipoel, rule]])
    expect(m.opponentScorers?.map(s => [s.sourceId, s.sideSourceId])).toEqual([[vikipoel, rule]])
    expect(m.shootout?.sourceId).toBe(rule)
    expect(m.witness![0]!.fields).not.toContain('venue')
    expect(m.venue).toBe('אצטדיון-רמת-גן')
    const filed = (JSON.parse(readFileSync('content/manual/owner-witness.json', 'utf8')) as {records: {matchId: string; venueSlug?: string}[]}).records.find(r => r.matchId === 'm_1497e5549422')!
    expect(filed.venueSlug).toBeUndefined()
  })
  it('the shoot-out, kick by kick, won 3–1 with the decisive kick ours', () => {
    const so = m.shootout!
    expect([so.ours, so.theirs]).toEqual([3, 1])
    expect(so.kicks.map(k => [k.nameHe, k.outcome])).toEqual([
      ['שאנדור', 'saved'], ['עידן טל', 'scored'], ['אסי דומב', 'woodwork'], ["סבסטיאן סימרוטיץ'", 'scored'],
      ['שאלוי', 'scored'], ['סלים טועמה', 'missed'], ['ניר סביליה', 'saved'], ['שמעון גרשון', 'scored'],
    ])
    expect(so.kicks.at(-1)).toMatchObject({playerId: 'p_7664d34669', decisive: true, clubSlug: 'הפועל-תל-אביב'})
    expect(so.kicks.filter(k => k.outcome === 'saved').every(k => k.keeperId === 'p_9a7b6e96a1')).toBe(true)
  })
  it('the card is settled, and the score reaches the screen only through the archive night', () => {
    const c = card('10B')
    expect(c.conflict).toBeUndefined()
    expect(c.resolved).toMatch(/archive-owner-witness/)
    expect(c.fixtures[0]!.scorers).toEqual([{name: 'Shalom Tikva', minute: 13}])
    const night = trackNights('hapoel-tel-aviv')['hta-sixteen-years']!
    expect(night.title).toContain('3-1 on penalties')
    expect(night.match?.detail?.scorers).toEqual([{name: 'Shalom Tikva', minute: 13}])
    expect(night.sources.map(s => s.title)).toContain('Rule archive-owner-witness')
    expect(TRACK_RECORDS['hta-sixteen-years']!.night!.settled).toBeTruthy()
  })
  it('the radio callback says the cup came home, in three languages, with no digit', () => {
    const lines = [CANON_WORDS['story.canon.cb.radio']!, HE['story.canon.cb.radio']!, EL['story.canon.cb.radio']!]
    expect(lines[0]).toMatch(/cup still came home/)
    for (const l of lines) expect(l, l).not.toMatch(/\d/)
  })
})

describe('2 · the 2000 cup final was at Ramat Gan (rule archive-owner-witness)', () => {
  it('venue and stamp', () => {
    const m = row('m_84f165f681f3')
    expect(m.venue).toBe('אצטדיון-רמת-גן')
    expect(m.witness?.[0]).toMatchObject({rule: 'archive-owner-witness', fields: ['venue']})
    expect(card('11B-b').resolved).toMatch(/Ramat Gan/)
  })
})

describe('3 · 13.5.2000 in the Hatikva quarter (rule archive-owner-witness)', () => {
  const m = row('m_e550af63bd72')
  it('the venue, and the pitch invasion filed as a sensitive matchday record', () => {
    expect(m.venue).toBe('שכונת-התקווה')
    expect(m.matchday?.map(d => [d.kind, d.clubSlug])).toEqual([['pitch-invasion', 'הפועל-תל-אביב'], ['pitch-invasion', 'בני-יהודה'], ['crowd-violence', null]])
    expect(m.matchday?.every(d => d.sensitive)).toBe(true)
    expect(m.matchday?.[0]?.beforeFinalWhistle).toBe(true)
  })
  it('no story line plays the fighting (rule life-title-night-2000: the night is in, he is kept out)', () => {
    for (const [k, v] of Object.entries(CANON_WORDS)) expect(v, k).not.toMatch(/invasion|violence|fight/i)
  })
})

describe('4 · A5 starts from 28.9.1985 (rule 18, an ordinary owner source)', () => {
  it('chapter, anchor and card agree on 3–0 v Maccabi Yavne', () => {
    expect(CHAPTER['a5-first']!.anchorKey).toBe('1985-yavne')
    expect(STAGE_B_ANCHOR_KEYS).not.toContain('1985-hpt')
    const a = anchors['1985-yavne']!
    expect(a.match).toMatchObject({playedOn: '1985-09-28', scoredFor: 3, scoredAgainst: 0, atHome: true, opponentHe: 'מכבי יבנה'})
    expect(a.placeholder).toBeNull()
    const c = card('5A')
    expect(c.fixtures[0]!.id).toBe('m_0c413943fe32')
    expect(c.conflict).toBeUndefined()
    expect(c.resolved).toMatch(/rule 18/)
  })
})

describe('5 · A6 at Ramat Gan Stadium (rule 18, an ordinary owner source)', () => {
  it('the master row, the anchor and the card carry the venue at confidence 2', () => {
    const m = row('m_f44834ccc3d6')
    expect(m.venue).toBe('אצטדיון-רמת-גן')
    expect(m.confidence).toBe(2)
    expect(m.witness?.[0]).toMatchObject({rule: '018', tier: 'owner'})
    expect(anchors['1985-bj']!.match?.venueHe).toBe('אצטדיון רמת גן')
    expect(card('6A').fixtures[0]!.venue).toBe('Ramat Gan Stadium')
    expect(card('6A').conflict).toBeUndefined()
  })
})

describe('the stamps cite a rule, never a person', () => {
  it('owner-witness.json and the master’s witness entries name no one', () => {
    const file = readFileSync('content/manual/owner-witness.json', 'utf8')
    expect(file).not.toMatch(/מאור|הראל|Maor|Harel/)
    for (const m of MM.matches) for (const w of m.witness ?? []) expect(`${w.rule} ${w.noteHe} ${MM.sources[w.sourceId]?.title}`).not.toMatch(/מאור|הראל|Maor|Harel/)
    for (const c of HTA_CANON) if (c.resolved) expect(c.resolved, c.chapter).not.toMatch(/Maor|owner’s word|Harel/)
  })
})
