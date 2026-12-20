/**
 * LIFE · the Hapoel Tel Aviv canon chapters converted to playable scenes (rule life-playable-screenplay; the spec's
 * section 7, rows 1A to 11B-b). Every real fixture is read back from the club's match master; every route of a station has
 * its own verb; every night that can be missed has its late and outside scenes; no key without words in three languages.
 */
import {readFileSync, readdirSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HTA_CANON, HTA_NAMES, canonCardOf, fixtureLine} from '@/lib/clubs/life/hta-canon'
import {TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {CANON_AFTER, CANON_CALLBACKS, CANON_MISSABLE, CANON_ROUTES, CANON_WORDS, gateHistory, gateLine} from '@/lib/life/hood/story/canon'
import {TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {missionById, newLife} from '@/lib/life/hood/story/director'
import {failOf} from '@/lib/life/hood/story/miss'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {afterLines} from '@/lib/life/hood/story/remember'
import {acceptVoice} from '@/lib/life/hood/story/feel/voice'

type Row = {matchId: string; playedOn: {value: string}; sport: string; home: string; away: string; score: {home: number; away: number}; venue?: string | null; scorers?: {nameHe: string; minute: number | null; playerId?: string}[]}
const MM = JSON.parse(readFileSync('content/generated/match-master.json', 'utf8')) as {matches: Row[]}
const BY_ID = new Map(MM.matches.map(m => [m.matchId, m]))
const EN = (JSON.parse(readFileSync('content/generated/player-names-en.json', 'utf8')) as Record<string, Record<string, {name: string}>>)['hapoel-tel-aviv'] ?? {}
const HE = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>
const EL = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
const HTA = TRACKS.find(t => t.club === 'hapoel-tel-aviv')!
const PILOTS = ['hta-how-many', 'hta-two-gates', 'the-way-in']

describe('the canon fixtures are the archive’s, and only the archive’s', () => {
  for (const card of HTA_CANON) for (const x of card.fixtures) it(`${card.chapter} · ${x.id}`, () => {
    const row = BY_ID.get(x.id)
    expect(row, x.id).toBeTruthy()
    expect(row!.playedOn.value).toBe(x.on)
    expect(row!.sport).toBe(x.sport)
    expect(HTA_NAMES[row!.home], row!.home).toBe(x.home)
    expect(HTA_NAMES[row!.away], row!.away).toBe(x.away)
    expect([row!.score.home, row!.score.away]).toEqual(x.score)
    if (x.venue === null) expect(row!.venue ?? null).toBeNull()
    else expect(HTA_NAMES[row!.venue ?? ''], `${x.id} venue ${row!.venue}`).toBe(x.venue)
    // every scorer the card prints is a scorer of the row, by English name and minute; none invented
    const rows = row!.scorers ?? []
    expect(x.scorers.length).toBeLessThanOrEqual(rows.length)
    for (const s of x.scorers) {
      const hit = rows.find(r => (r.playerId ? EN[r.playerId]?.name === s.name : HTA_NAMES[r.nameHe] === s.name) && (r.minute ?? null) === s.minute)
      expect(hit, `${x.id} ${s.name} ${s.minute}`).toBeTruthy()
    }
    expect(fixtureLine(x)).toContain(`${x.score[0]}`)
  })

  it('the stations’ nights are the same rows as their canon cards (date, score, scorers)', () => {
    for (const [mission, rec] of Object.entries(TRACK_RECORDS)) {
      if (!mission.startsWith('hta-') || !rec.night) continue
      const card = canonCardOf(mission)
      expect(card, mission).toBeTruthy()
      const fx = card!.fixtures.find(f => f.on === rec.night!.on)
      expect(fx, mission).toBeTruthy()
      expect(rec.night.score).toEqual(fx!.score)
      expect(rec.night.matchId, mission).toBe(fx!.id)
      for (const s of rec.night.scorers ?? []) expect(fx!.scorers.map(y => y.name)).toContain(s.name)
    }
    // the Double: both scorers come through to the live match
    const dbl = trackNights('hapoel-tel-aviv')['hta-the-double']
    expect(dbl?.match?.detail?.scorers.length).toBe(2)
  })

  it('every card names its chapter, routes and a question; pilots are listed, never changed here', () => {
    for (const c of HTA_CANON) {
      expect(c.question.length, c.chapter).toBeGreaterThan(0)
      if (c.fixtures.length) expect(c.routes.length, c.chapter).toBeGreaterThan(0)
      if (c.status === 'implemented') { for (const m of c.plays.missions) expect(missionById(m), m).toBeTruthy() }
      if (c.status === 'conversation') expect(c.plays.talks.length + c.plays.missions.length, c.chapter).toBeGreaterThan(0)
    }
    for (const m of PILOTS) expect(Object.keys(CANON_ROUTES)).not.toContain(m)
    // every talk a card names exists: a node of THE WORKER's chapters, a hood talk, or a scene's act
    const content = readdirSync('lib/life/content').filter(f => f.endsWith('.ts')).map(f => readFileSync(`lib/life/content/${f}`, 'utf8')).join('\n')
    const talks = readFileSync('lib/life/hood/story/drama/worker-talks.gen.ts', 'utf8'), scenes = readFileSync('lib/life/world/scenes.ts', 'utf8')
    for (const c of HTA_CANON) for (const t of c.plays.talks)
      expect(content.includes(`id: '${t}'`) || talks.includes(`"${t}":`) || scenes.includes(`act: '${t}'`) || scenes.includes(`talk: '${t}'`), `${c.chapter} ${t}`).toBe(true)
  })
})

describe('the routes are played, each its own way', () => {
  it('CANON_ROUTES are exactly the stations’ ways', () => {
    for (const [m, ways] of Object.entries(CANON_ROUTES)) {
      const s = HTA.stations.find(x => stationId(HTA, x) === m)
      expect(s, m).toBeTruthy()
      expect(Object.keys(ways).sort()).toEqual(s!.ways.map(w => w.id).sort())
    }
  })
  it('every way of a station has its own verb', () => {
    for (const [m, ways] of Object.entries(CANON_ROUTES)) {
      const verbs = Object.values(ways).map(w => w.verb)
      expect(new Set(verbs).size, m).toBe(verbs.length)
    }
  })
  it('no route the canon does not allow (no television where the canon has none)', () => {
    for (const [m, ways] of Object.entries(CANON_ROUTES)) {
      const card = canonCardOf(m)
      expect(card, m).toBeTruthy()
      for (const [w, r] of Object.entries(ways)) {
        expect(card!.routes, `${m}/${w}`).toContain(r.route)
        if (r.gate) expect(card!.gates, `${m}/${w}`).toContain(r.gate)
      }
    }
  })
  it('the pace: every way is a beat, its own game, then the football (two steps at most, a game on every way, none twice in a station)', () => {
    for (const m of Object.keys(CANON_ROUTES)) {
      const mission = missionById(m)!
      for (const a of mission.approaches) expect(a.steps.length, `${m}/${a.id}`).toBeLessThanOrEqual(2)
      const acts = mission.approaches.map(a => wayAct(mission, a.id)?.act)
      for (const [i, x] of acts.entries()) expect(x, `${m}/${mission.approaches[i]!.id}`).toBeTruthy()
      expect(new Set(acts).size, m).toBe(acts.length)
    }
  })
  it('the Double goes in by Gate 7 or Gate 5, named on screen', () => {
    expect(STORY_WORDS['story.m.hta-the-double.a.gate-7']).toMatch(/7/)
    expect(STORY_WORDS['story.m.hta-the-double.a.gate-5']).toMatch(/5/)
    expect(HE['story.m.hta-the-double.a.gate-7']).toMatch(/7/)
    expect(HE['story.m.hta-the-double.a.gate-5']).toMatch(/5/)
  })
})

describe('missed and late nights are scenes, and old choices come back', () => {
  it('every missable station can fail, and has its late, outside and miss words', () => {
    for (const m of CANON_MISSABLE) {
      expect(failOf(missionById(m)!).kind, m).not.toBe('none')
      for (const k of [`story.canon.${m}.after.late`, `story.canon.${m}.after.outside`, `story.miss.${m}`, `story.miss.${m}.hint`]) expect(STORY_WORDS[k], k).toBeTruthy()
    }
  })
  it('the after-line follows the witness first, then the gates, then the way, beside the aftermath (never instead of it)', () => {
    const pick = (flags: Record<string, unknown>, m: string) => afterLines({flags, keeps: []} as never, m).find(k => k.startsWith('story.canon.'))
    expect(pick({'story:witness:hta-the-double': 'late', 'track:hta-the-double:way': 'gate-7'}, 'hta-the-double')).toBe('story.canon.hta-the-double.after.late')
    expect(pick({'track:hta-the-double:way': 'gate-5'}, 'hta-the-double')).toBe('story.canon.hta-the-double.after.gate-5')
    expect(pick({'track:hta-four-days:way': 'the-steps', 'track:hta-the-double:way': 'gate-5'}, 'hta-the-double')).toBe('story.canon.gates.five')
    expect(pick({'story:witness:hta-cup-stall': 'heard-outside', 'track:hta-cup-stall:way': 'close-it'}, 'hta-cup-stall')).toBe('story.canon.hta-cup-stall.after.outside')
    // the station's own aftermath line is untouched: no canon swap of it exists
    for (const m of Object.keys(CANON_ROUTES)) expect(CANON_AFTER.filter(a => a.mission === m).every(a => a.key.startsWith('story.canon.')), m).toBe(true)
  })
  it('the Double remembers the gate of 1996–97 first (Pilot C), then the canon’s chain', () => {
    const at = (flags: Record<string, unknown>) => acceptVoice({...newLife(), flags} as never, missionById('hta-the-double')!, new Set())
    expect(at({'track:hta:two-ends': true, 'track:hta-two-gates:way': 'dads-gate', 'track:hta-four-days:way': 'crowd'})).toBe('feel.cb.gate-dad')
    expect(at({'track:hta:two-ends': true, 'track:hta-two-gates:way': 'friends-gate', 'track:hta-four-days:way': 'the-steps'})).toBe('feel.cb.gate-friends')
    // once that is said, the four days come back
    const said = new Set(['feel.cb.gate-dad'])
    expect(acceptVoice({...newLife(), flags: {'track:hta:two-ends': true, 'track:hta-two-gates:way': 'dads-gate', 'track:hta-four-days:way': 'crowd'}} as never, missionById('hta-the-double')!, said)).toBe('story.canon.cb.his-hand')
  })
  it('a card plays the missed night: its routes hold late and outside where its station can be missed', () => {
    for (const m of CANON_MISSABLE) { const c = canonCardOf(m)!; expect(c.routes, m).toContain('late'); expect(c.routes, m).toContain('outside') }
  })
  it('the Double remembers the gates: always 7, always 5, or both', () => {
    expect(gateLine({'track:hta-the-double:way': 'gate-7'})).toBeNull()
    expect(gateLine({'track:hta-sixteen-years:way': 'dads-car', 'track:hta-the-double:way': 'gate-7'})).toBe('story.canon.gates.seven')
    expect(gateLine({'track:hta-four-days:way': 'the-steps', 'track:hta-the-double:way': 'gate-5'})).toBe('story.canon.gates.five')
    // a switch, even once, is both doors
    expect(gateLine({'track:hta-two-gates:way': 'dads-gate', 'track:hta-four-days:way': 'the-steps', 'track:hta-the-double:way': 'gate-7'})).toBe('story.canon.gates.both')
    expect(gateHistory({'track:hta-two-gates:way': 'friends-gate', 'track:hta-sixteen-years:way': 'dads-car'})).toEqual(['5', '7'])
    expect(CANON_AFTER.filter(a => a.key.startsWith('story.canon.gates.')).every(a => a.mission === 'hta-the-double')).toBe(true)
  })
  it('every flag the callbacks and memories read is written by a way', () => {
    const written = new Set(HTA.stations.flatMap(s => s.ways.map(w => `${stationId(HTA, s)}:${w.id}`)))
    const probe = (when: (s: never) => boolean, m: string, w: string) => when({flags: {[`track:${m}:way`]: w}, keeps: []} as never)
    for (const c of CANON_CALLBACKS) expect([...written].some(k => { const [m, ...rest] = k.split(':'); return probe(c.when, m!, rest.join(':')) }), c.key).toBe(true)
  })
})

describe('words in three languages', () => {
  const keys = [
    ...Object.keys(CANON_WORDS),
    ...Object.keys(CANON_ROUTES).flatMap(m => [`story.m.${m}.title`, `story.m.${m}.offer`, `story.m.${m}.aftermath`, `story.m.${m}.c`, ...Object.keys(CANON_ROUTES[m]!).map(w => `story.m.${m}.a.${w}`)]),
    ...CANON_AFTER.map(x => x.key), ...CANON_CALLBACKS.map(x => x.key),
  ]
  it('every key has English, Hebrew and Greek', () => {
    for (const k of new Set(keys)) {
      expect(STORY_WORDS[k], `en ${k}`).toBeTruthy()
      expect(HE[k], `he ${k}`).toBeTruthy()
      expect(EL[k], `el ${k}`).toBeTruthy()
    }
  })
  it('the hood’s words print no year or score (those come through the night)', () => {
    for (const k of Object.keys(CANON_WORDS)) expect(CANON_WORDS[k], k).not.toMatch(/\b(19|20)\d\d\b|\b\d+\s*[-–]\s*\d+\b/)
  })
})
