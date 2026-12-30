/**
 * LIFE · the club tracks (directors' book, 1.12.2026; rules life-story-watch, life-missed-it-and-retry, life-the-result-is-lived).
 * Every station is a mission of the hood's loop: a giver, at least two ways always open, a complication, one last step,
 * a fail kind; words for every key; a source for every date and score, read back from the club's own archive file.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {TRACKS, TRACK_MISSIONS, IDENTITIES, QUESTS, stationAge, stationId, trackOfMission, withTrack} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {TRACK_WORDS} from '@/lib/life/hood/story/track-words'
import {failOf} from '@/lib/life/hood/story/miss'
import {FIRST_DAY} from '@/lib/life/hood/story/first-day'
import {missionById, newLife, nextMissions} from '@/lib/life/hood/story/director'
import {startAt} from '@/lib/life/hood/story/play'
import {HTA_REGISTRY, TRACK_RECORDS, trackNights, watchAfter} from '@/lib/clubs/life/tracks'
import {knows, view} from '@/lib/life/hood/spoiler'

const CLUBS = ['hapoel-petah-tikva', 'aek-athens', 'panathinaikos', 'olympiacos', 'atalanta', 'celtic', 'st-pauli', 'partizan-belgrade', 'fenerbahce', 'raja-casablanca', 'zrinjski-mostar']
const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']

describe('the eleven club tracks', () => {
  // (the roof is the approved story's own chapter, docs/life/direction/universal: it stands beside the book's stations on the two pilots; the two away nights at the rivals' own grounds are the owner's, 25.12.2026)
  it('every club of the book has a track of four to six stations, and Hapoel Tel Aviv its registry layer', () => {
    for (const c of CLUBS) { const t = TRACKS.find(x => x.club === c); expect(t, c).toBeTruthy(); expect(t!.stations.length, c).toBeGreaterThanOrEqual(4); expect(t!.stations.filter(s => !['the-roof', 'other-side', 'same-coat'].includes(s.n)).length, c).toBeLessThanOrEqual(6) }
    expect(TRACKS.find(t => t.club === 'hapoel-tel-aviv')?.stations.length).toBeGreaterThan(0)
  })

  for (const t of TRACKS) describe(t.club, () => {
    const missions = t.stations.map(s => missionById(stationId(t, s))!)
    it('every station is a mission: a giver, two open ways, a complication, a fail kind, all in the street', () => {
      for (const [i, s] of t.stations.entries()) {
        const m = missions[i]!
        expect(m, s.n).toBeTruthy()
        expect(IDENTITIES, s.n).toContain(s.giver[0]); expect(PERSONS, s.n).toContain(s.giver[1]); expect(m.giver).toBe(s.giver[1])
        expect(m.approaches.filter(a => !a.needs).length, s.n).toBeGreaterThanOrEqual(2)
        expect(m.approaches.length, s.n).toBeLessThanOrEqual(4)
        expect(m.complication?.choices.length ?? 0, s.n).toBeGreaterThanOrEqual(2)
        expect(['missed-moment', 'soft', 'none'], s.n).toContain(failOf(m).kind)
        expect(m.needs?.has, s.n).toContain(`track:${t.club}`)
        for (const a of m.approaches) for (const st of a.steps) { if (st.do !== 'talk') expect(PLACES, `${s.n}/${a.id}`).toContain(st.at); else expect(PERSONS).toContain(st.who) }
        for (const v of s.verbs) expect(QUESTS, s.n).toContain(v)
        expect(s.verbs.length, s.n).toBeGreaterThan(0)
        // what stays: a keep or a flag
        expect(!!s.keep || !!s.flags?.length, s.n).toBe(true)
      }
    })
    it('the hero is the track’s own age in each station (from its birth year), never before he is six', () => {
      for (const [i, s] of t.stations.entries()) { expect(missions[i]!.age).toBe(stationAge(t, s)); expect(missions[i]!.age).toBeGreaterThanOrEqual(6); expect(s.year - t.born, s.n).toBeGreaterThanOrEqual(5) }
    })
    it('words for every key, short and with no year, score or club in them', () => {
      for (const m of missions) {
        const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`, ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${m.id}.c.${c.id}`), ...m.approaches.flatMap(a => a.steps.flatMap(s => s.do === 'talk' ? [s.say] : [])), ...(m.converge.do === 'talk' ? [m.converge.say] : []), ...m.aftermath.flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : [])]
        const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
        for (const k of keys) {
          expect(k in STORY_WORDS, k).toBe(true)
          if (k in TRACK_WORDS) { const v = TRACK_WORDS[k]!; expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v.length, k).toBeLessThanOrEqual(170) }
        }
      }
      const names = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel/i
      for (const [k, v] of Object.entries(TRACK_WORDS)) expect(v, k).not.toMatch(names)
    })
    it('a source for every date and score: the archive file holds the row, or the book’s documented link is recorded', () => {
      for (const s of t.stations) {
        const id = stationId(t, s), r = TRACK_RECORDS[id]
        expect(r, id).toBeTruthy()
        const n = r!.night
        if (!n) continue
        expect(n.on.slice(0, 4), id).toBe(String(s.year))
        if (n.matchId) {
          // a row of the club's match master, by id: the day and the score as recorded (home side first)
          const mm = JSON.parse(readFileSync('content/generated/match-master.json', 'utf8')) as {matches: {matchId: string; playedOn: {value: string}; score: {home: number; away: number}}[]}
          const row = mm.matches.find(x => x.matchId === n.matchId)
          expect(row, `${id} ${n.matchId}`).toBeTruthy()
          expect(row!.playedOn.value, id).toBe(n.on)
          expect([row!.score.home, row!.score.away], id).toEqual(n.score)
        }
        if ('book' in n.src) { expect(n.src.book, id).toMatch(/^https:\/\//); continue }
        const file = JSON.parse(readFileSync(n.src.archive, 'utf8')) as {matches?: {value?: {on?: string; name?: string; score?: string}}[]; archive?: {value?: {on?: string; name?: string; score?: string}}[]}
        const rows = [...(file.matches ?? []), ...(file.archive ?? [])].map(w => w.value ?? {}).filter(v => v.on === n.on)
        const score = `${n.score[0]}-${n.score[1]}`
        // (a source in Greek writes AEK in its own letters)
        expect(rows.some(v => (v.score === score || (v.name ?? '').includes(score)) && (v.name ?? '').replace('ΑΕΚ', 'AEK').includes(n.home.split(' ')[0]!)), `${id} ${n.on} ${n.home} ${score} in ${n.src.archive}`).toBe(true)
      }
    })
  })

  it('a station’s night is never shown before it is lived (the spoiler gate), and its films open only after it', () => {
    for (const c of CLUBS) {
      const nights = trackNights(c)
      for (const [id, night] of Object.entries(nights)) {
        expect(view(night, knows({mission: id, day: 2, done: []})).result, id).toBeNull()
        expect(view(night, knows({mission: id, day: 2, done: [id]})).result, id).toBeTruthy()
        expect(watchAfter(id, false)).toEqual([])
        expect(watchAfter(id, true).length, id).toBeGreaterThan(0)
      }
    }
    // a night belongs to its own club only
    expect(Object.keys(trackNights('celtic')).every(id => trackOfMission(id)?.club === 'celtic')).toBe(true)
  })

  it('a track opens only on its own club, in order, and the stand can start at any station', () => {
    // (from the morning after his first day: that day is one story and nothing else is offered inside it, first-day.ts)
    const after = {...newLife(), done: [...FIRST_DAY]}, life = withTrack(after, 'olympiacos')
    expect(nextMissions(withTrack(newLife(), 'olympiacos')).map(o => o.mission.id)).toEqual([FIRST_DAY[0]])
    expect(nextMissions(life).some(o => o.mission.id === 'oly-fold')).toBe(true)
    expect(nextMissions(withTrack(after, 'celtic')).some(o => o.mission.id === 'oly-fold')).toBe(false)
    expect(nextMissions(life).some(o => o.mission.id === 'oly-unfold')).toBe(false)
    for (const id of ['oly-unfold', 'hpt-but-we-won', 'zri-the-coat', 'raj-empty-bench']) {
      const s = startAt(trackOfMission(id)!.club, id)
      expect(nextMissions(s).some(o => o.mission.id === id), id).toBe(true)
    }
  })

  it('every track mission is in the life, and nothing else claims its id', () => {
    const ids = TRACK_MISSIONS.map(m => m.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(missionById(id)?.id).toBe(id)
  })

  it('Hapoel Tel Aviv’s registry: every row says what plays it, and a track row names a real station', () => {
    for (const r of HTA_REGISTRY) if (r.plays?.startsWith('track:')) expect(missionById(r.plays.slice(6)), r.id).toBeTruthy()
    for (const r of HTA_REGISTRY) if (r.plays?.startsWith('life:')) expect(missionById(r.plays.slice(5)), r.id).toBeTruthy()
  })
})
