/**
 * LIFE · the club treatments of the production screenplay (`LOCAL.*`) and Season One's cue sheet and reads
 * (lib/life/hood/story/script/clubs.ts, season.ts; nights in lib/clubs/life/local-nights.ts).
 * Every core club with a treatment is offered its own, and no life is ever offered another club's; each treatment is a
 * mission of the hood's loop with words for every key and no date, score, club or real name; a treatment's night is the
 * club layer's chosen archive row through the Fitter, or nothing; Season One's six missions carry their episode's cues.
 */
import {describe, expect, it} from 'vitest'
import {LOCALS, LOCAL_MISSIONS, localAge, localBorn, localNightAge, localOf, bornAfter, localsOf} from '@/lib/life/hood/story/script/clubs'
import {SEASON_ONE, SEASON_CHALLENGES} from '@/lib/life/hood/story/script/season'
import {CLUB_WORDS} from '@/lib/life/hood/story/script/words-clubs'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {accept, applyEffects, missionById, newLife, nextMissions, resolve, endDay} from '@/lib/life/hood/story/director'
import {CORE} from '@/lib/life/hood/story/order'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {failOf, witnessFlag} from '@/lib/life/hood/story/miss'
import {afterLines, remembered} from '@/lib/life/hood/story/remember'
import {QUESTS, withTrack, trackOf} from '@/lib/life/hood/story/tracks'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {CORE_CLUB_IDS} from '@/lib/clubs/resolver'
import {LOCAL_CHOSEN, LOCAL_UNDATED} from '@/lib/clubs/life/local-nights'
import type {StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const CLUB = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Dinamo|Union|Ajax|Belgrade|Glasgow|Hamburg|Mostar|Zagreb|Berlin|Athens|Pogi|Kobi|Rachel|Ofir/i
const CODES = ['LOCAL.AEK', 'LOCAL.CEL', 'LOCAL.DIN', 'LOCAL.HPT', 'LOCAL.HTA', 'LOCAL.OLY', 'LOCAL.PAO', 'LOCAL.PAR', 'LOCAL.STP', 'LOCAL.UNI', 'LOCAL.ZRI']
const ids = new Set(LOCAL_MISSIONS.map(m => m.id))

/** a seeded walk of the director: any offer, any way, any answer */
function rng(seed: number) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32) }

describe('the eleven club treatments', () => {
  it('every catalog code is played once, as a mission of the life', () => {
    expect(LOCALS.map(c => c.code).sort()).toEqual(CODES)
    for (const m of LOCAL_MISSIONS) expect(missionById(m.id), m.id).toBeTruthy()
  })

  for (const c of LOCALS) it(`${c.code}: a giver, two open ways, a complication, the last word, a fail kind, in the street`, () => {
    const m = missionById(c.id)!
    expect(m.shared).toEqual([c.code])
    expect(CAST_WHO).toContain(c.giver[0]); expect(PERSONS).toContain(c.giver[1])
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2)
    expect(m.close!.choices.length).toBeGreaterThanOrEqual(2); expect(CAST_WHO).toContain(c.close!.who)
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of c.verbs) expect(QUESTS).toContain(v)
    const f = failOf(m)
    expect(['missed-moment', 'soft', 'none']).toContain(f.kind)
    // MISSED IT only on the scene that is about a match moment, on a matchday, with a template the Fitter can date
    if (f.kind === 'missed-moment') {
      expect(m.day).toBe('matchday'); expect(m.template).toBeTruthy(); expect(LOCAL_CHOSEN[m.id]).toBeTruthy()
      expect(m.approaches.some(a => CHALLENGES[`${m.id}/${a.id}`]?.kind === 'timed')).toBe(true)
      // retry or carry on is always there, and a way that helps somebody (or stays beside Dad) is never one that can be missed
      expect(m.approaches.some(a => !CHALLENGES[`${m.id}/${a.id}`])).toBe(true)
    }
    // the age is the catalog's year from the hero's birth on that club's track (rule 139's where there is none)
    if (c.year !== null) expect(m.age).toBe(Math.max(6, c.year - localBorn(c.club)))
    expect(m.age).toBe(localAge(c))
  })

  it('words for every key; short; no year, no score, no club, no real or canon name', () => {
    for (const m of LOCAL_MISSIONS) {
      const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`, `story.m.${m.id}.z`,
        ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${m.id}.c.${c.id}`), ...m.close!.choices.map(c => `story.m.${m.id}.z.${c.id}`),
        ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => s.do === 'talk' ? [s.say] : []),
        ...[...m.aftermath, ...m.close!.choices.flatMap(c => c.effects), ...m.complication!.choices.flatMap(c => c.effects), ...m.approaches.flatMap(a => a.effects)]
          .flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])]
      const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
      for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
    }
    for (const [k, v] of Object.entries(CLUB_WORDS)) {
      expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v, k).not.toMatch(CLUB); expect(v.length, k).toBeLessThanOrEqual(170)
    }
  })

  it('every core club with a treatment is offered its own, at its age, and none of another club\'s', () => {
    const withLocal = CORE_CLUB_IDS.filter(id => localsOf(id).length)
    expect(withLocal.length).toBeGreaterThanOrEqual(9)
    for (const club of CORE_CLUB_IDS) {
      const own = localsOf(club).map(c => c.id)
      // a club with a treatment has a track: the life starts on it
      if (own.length) expect(trackOf(club), club).toBeTruthy()
      // the shared chapters lived (order.ts rule 3: the club's own chapter waits while a shared one is in front of him)
      const s: StoryState = {...withTrack(newLife(), club), age: 60, done: [...CORE]}
      const offered = nextMissions(s).map(o => o.mission.id).filter(id => ids.has(id))
      expect(offered.sort(), club).toEqual([...own].sort())
      for (const id of own) if (missionById(id)!.age > 6) expect(nextMissions({...s, age: missionById(id)!.age - 1}).some(o => o.mission.id === id), `${id} before its age`).toBe(false)
    }
    // a life with no club is offered none
    expect(nextMissions({...newLife(), age: 60, done: [...CORE]}).some(o => ids.has(o.mission.id))).toBe(false)
  })

  it('a club with no pack here (Dinamo Zagreb, Union Berlin) keeps its treatment dormant: no core life is offered it', () => {
    for (const id of ['local-din', 'local-uni']) for (const club of CORE_CLUB_IDS) expect(nextMissions({...withTrack(newLife(), club), age: 60, done: [...CORE]}).some(o => o.mission.id === id), `${club} ${id}`).toBe(false)
  })

  it.each(CORE_CLUB_IDS.map(id => [id]))('%s: seeded random lives never meet another club\'s treatment, and every own one converges whatever is chosen', club => {
    const own = new Set(localsOf(club).map(c => c.id))
    for (let seed = 1; seed <= 6; seed++) {
      const r = rng(seed * 97 + club.length); let s = withTrack(newLife(), club)
      for (let i = 0; i < 160; i++) {
        const offers = nextMissions(s)
        expect(offers.length, `${club} ${seed} ${i}`).toBeGreaterThan(0)
        for (const o of offers) if (ids.has(o.mission.id)) expect(own.has(o.mission.id), `${club} offered ${o.mission.id}`).toBe(true)
        if (r() < 0.25) { s = endDay(s).state; continue }
        const o = offers[Math.floor(r() * offers.length)]!, a = o.approaches[Math.floor(r() * o.approaches.length)]!
        const m = o.mission, pick = m.complication?.choices[Math.floor(r() * m.complication.choices.length)]?.id
        s = resolve(accept(s, m.id, a.id), pick).state
        if (m.close) s = applyEffects(s, m.close.choices[Math.floor(r() * m.close.choices.length)]!.effects).state
        if (own.has(m.id)) expect(s.done, m.id).toContain(m.id)
      }
    }
    // every own treatment, every way, every answer, every last word: it ends and is not offered again
    for (const id of own) {
      const m = missionById(id)!
      for (const a of m.approaches) for (const c of m.complication!.choices) for (const z of m.close!.choices) {
        const s0: StoryState = {...withTrack(newLife(), club), age: 60, done: [...CORE]}
        const s1 = applyEffects(resolve(accept(s0, id, a.id), c.id).state, z.effects).state
        expect(s1.done).toContain(id)
        expect(nextMissions(s1).some(o => o.mission.id === id)).toBe(false)
      }
    }
  })

  it('nobody lives a scene before he is born; under five it is the companion\'s view, dated at his real age', () => {
    expect(LOCALS.filter(bornAfter).map(c => c.id)).toEqual([])
    for (const c of LOCALS) if (c.year !== null && localNightAge(c) < 5) expect(c.seen, c.id).toBe('companion')
    // Petah Tikva (owner, 7.12.2026): born 1984, the first visit at about one, from his father's arms
    expect(localBorn('hapoel-petah-tikva')).toBe(1984); expect(localNightAge(localOf('local-hpt')!)).toBe(1)
    // every treatment is either given a night to try, or says why it has none
    for (const c of LOCALS) expect(!!LOCAL_CHOSEN[c.id] !== !!LOCAL_UNDATED[c.id], c.id).toBe(true)
    // a treatment with no template stands on no night
    for (const c of LOCALS) if (!c.template) expect(LOCAL_CHOSEN[c.id], c.id).toBeUndefined()
  })
})

describe('the nights of the treatments: the chosen archive row through the Fitter, or nothing', () => {
  it('binds the row as recorded, the first leg beside a two-legged tie, and nothing it should not', async () => {
    const {loadClub} = await import('@/lib/clubs/resolver')
    const {rushView} = await import('@/lib/clubs/life/rush')
    const {localNights} = await import('@/lib/clubs/life/local-nights')
    const {storyNights, storyLegs} = await import('@/lib/life/hood/story/night')
    const {trackBorn} = await import('@/lib/life/hood/story/tracks')
    const {LIFE_TIMELINE} = await import('@/lib/clubs/life/packs')
    const nightsOf = async (club: string) => {
      const view = rushView((await loadClub(club))!.data), tl = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>}>)[club]
      const born = trackBorn(club) ?? tl?.birthYear ?? null, life = storyNights(view, born, undefined, tl?.chapterNights)
      const own = localNights(view, born, life)
      return {own, legs: storyLegs(view, own), view, life}
    }
    // a two-legged European tie: the night itself, and the first leg the archive records beside it
    for (const [club, id, first] of [['panathinaikos', 'local-pao', '1996-04-03'], ['partizan-belgrade', 'local-par', '1989-09-12']] as const) {
      const {own, legs, view} = await nightsOf(club)
      expect(own[id]?.on, id).toBe(LOCAL_CHOSEN[id])
      expect(view.anchors.some(a => a.factId === own[id]!.factId && a.title === own[id]!.title), id).toBe(true)
      expect(legs[id]?.on, `${id} first leg`).toBe(first)
    }
    // the cup final, printed as recorded (a title that reads as no scoreline keeps no score)
    { const {own} = await nightsOf('olympiacos'); expect(own['local-oly']?.on).toBe(LOCAL_CHOSEN['local-oly']) }
    // the first visit, about a year old: the night itself, as recorded
    { const {own, view} = await nightsOf('hapoel-petah-tikva'); expect(own['local-hpt']?.on).toBe(LOCAL_CHOSEN['local-hpt']); expect(view.anchors.some(a => a.factId === own['local-hpt']!.factId)).toBe(true) }
    // a report with no sides and no score cannot carry a night: personal
    { const {own} = await nightsOf('aek-athens'); expect(own['local-aek']).toBeUndefined() }
    // never a night other than the chosen one, and never one the life's chapters already stand on
    { const {own, life} = await nightsOf('hapoel-tel-aviv'); const n = own['local-hta']
      if (n) { expect(n.on).toBe(LOCAL_CHOSEN['local-hta']); expect(Object.values(life).some(x => x.factId === n.factId)).toBe(false) } }
  }, 600_000)
})

describe('Season One: the six episodes, wired to the missions that carry them', () => {
  it('each episode is one mission, with its keep and its clock', () => {
    expect(SEASON_ONE.map(e => e.episode)).toEqual(['S1E1', 'S1E2', 'S1E3', 'S1E4', 'S1E5', 'S1E6'])
    for (const e of SEASON_ONE) {
      const m = missionById(e.mission)!
      expect(m.episode, e.mission).toBe(e.episode)
      // in what every way leaves, or in what one way does (the fence's thread comes home only with the one who climbed)
      expect([...m.aftermath, ...m.approaches.flatMap(a => a.effects)].some(x => 'keep' in x && x.keep === e.keep), e.mission).toBe(true)
      // the episode races its clock on at least one way, and that way can slip; the first day has none, on any way
      if (!e.clock) { expect(e.episode).toBe('S1E1'); expect(m.approaches.some(a => CHALLENGES[`${m.id}/${a.id}`]), e.mission).toBe(false); expect(failOf(m).kind, e.mission).toBe('none'); continue }
      expect(m.approaches.some(a => { const c = CHALLENGES[`${m.id}/${a.id}`]; return !!c && ('clock' in c && !!c.clock || c.kind === 'promise') }), e.mission).toBe(true)
      expect(failOf(m).kind, e.mission).not.toBe('none')
    }
  })
  it('the away bus has its clock now: a soft fail, two ways with no clock still open', () => {
    expect(CHALLENGES['first-away/the-crew']).toEqual(SEASON_CHALLENGES['first-away/the-crew'])
    const m = missionById('first-away')!
    expect(failOf(m).kind).toBe('soft')
    expect(m.approaches.filter(a => !a.needs && !CHALLENGES[`${m.id}/${a.id}`]).length).toBeGreaterThanOrEqual(1)
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
  })
  it('carry on after the slip: the aftermath is said the episode\'s late way; the next episode\'s hook is on the card', () => {
    for (const e of SEASON_ONE) {
      const late = {flags: {[witnessFlag(e.mission)]: 'late'}, keeps: []}, onTime = {flags: {}, keeps: []}
      expect(remembered(onTime, `story.m.${e.mission}.aftermath`)).toBe(`story.m.${e.mission}.aftermath`)
      const k = remembered(late, `story.m.${e.mission}.aftermath`)
      expect(k).toBe(`story.s1.${e.episode}.${e.missed}`); expect(k in STORY_WORDS, k).toBe(true)
      if (e.next) { const lines = afterLines(onTime, e.mission); expect(lines.some(l => l === `story.s1.${e.episode}.tease`) || lines.length === 2, e.mission).toBe(true); expect(`story.s1.${e.episode}.tease` in STORY_WORDS).toBe(true) }
    }
  })
})
