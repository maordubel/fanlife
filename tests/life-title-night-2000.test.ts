/**
 * LIFE · the title night, 13.5.2000 in the Hatikva quarter (rule docs/rules/life-title-night-2000.md; Hapoel Tel Aviv's
 * station 11B-a, `hta-four-days`). The night is in; the hero never goes onto the pitch or into the invasion or the fighting.
 *  · the scene is reached in a Hapoel life and can be played to its end on every way;
 *  · no step, game or line of it puts him on the grass; it is held at the barrier to the whistle, and there the one beside
 *    him keeps him where he is, as a beat with its line, before the aftermath card;
 *  · no word of it, in English, Hebrew or Greek, is a fight;
 *  · rule life-matchday-day's hooks: A (hold, challenge, the whistle), B (the night's own duty: Dad's watch strap taped),
 *    C (the whole day, back in time);
 *  · the ground is the Hatikva quarter: in the archive's night, the canon card and the scene's own words.
 */
import {describe, expect, it} from 'vitest'
import {accept, missionById, newLife, nextMissions, resolve, stepsOf} from '@/lib/life/hood/story/director'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {MATCH_SCENES, nightAtEnd, raiseNow, visualCanHappen, visualOn, wayPlays, arrivesAt, holdWord} from '@/lib/life/hood/story/matchday-scenes'
import {DAY_AFTER, DAY_PHASES, canHappen, nightDay} from '@/lib/life/hood/story/matchday-day'
import {HELD_STATIONS, KEPT_OUT, NO_FIGHT, TITLE_DUTY, TITLE_NIGHT, keptBack} from '@/lib/life/hood/story/title-night'
import {HEISTS, PREP_WAY_IDS, heistMissions} from '@/lib/life/hood/story/heist'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import {placeOfAct} from '@/lib/life/hood/acts/stage'
import {holdsAtBarrier, endsInside} from '@/lib/life/hood/story/job'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {CANON_WORDS, CANON_ROUTES} from '@/lib/life/hood/story/canon'
import {toHoodJob} from '@/lib/life/hood/story/job'
import {readFileSync} from 'node:fs'
import {hoodLevel} from '@/lib/life/hood/level'
import {matchdayCardOf} from '@/lib/life/hood/story/matchday-card'
import {TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {HTA_CANON} from '@/lib/clubs/life/hta-canon'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const HE = he as Record<string, string>, EL = el as Record<string, string>
const m = missionById(TITLE_NIGHT)!
const WAYS = m.approaches.map(a => a.id)
/** every words key the scene can put on the glass or a card */
const KEYS = [...new Set([
  ...Object.keys(WORDS).filter(k => k.includes(`.${TITLE_NIGHT}.`) || k.endsWith(`.${TITLE_NIGHT}`)),
  ...Object.keys(CANON_WORDS).filter(k => k.includes(`.${TITLE_NIGHT}.`)),
  ...Object.values(KEPT_OUT).map(k => k!.line),
  holdWord(MATCH_SCENES[TITLE_NIGHT]!.hold.prop)!,
])]
const text = (k: string): string => WORDS[k] ?? CANON_WORDS[k] ?? ''

describe('the title night is reachable in the Hapoel life', () => {
  it('is offered by Dad after Sixteen Years, and every way plays to its end', () => {
    const s = fastForward(withTrack(newLife(), 'hapoel-tel-aviv'), TITLE_NIGHT)
    const o = nextMissions(s).find(x => x.mission.id === TITLE_NIGHT)
    expect(o, 'offered').toBeTruthy()
    expect(o!.mission.giver).toBe('dad')
    expect(s.done).toContain('hta-sixteen-years')
    expect(o!.approaches.map(a => a.id).sort()).toEqual([...WAYS].sort())
    for (const a of WAYS) {
      const r = resolve(accept(s, TITLE_NIGHT, a)).state
      expect(r.done, a).toContain(TITLE_NIGHT)
      expect(r.flags[`track:${TITLE_NIGHT}:way`], a).toBe(a)
    }
  }, 120_000)
})

const lvl = hoodLevel({id: 'hapoel-tel-aviv', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)

describe('the hero never enters the pitch', () => {
  it('no step reaches the pitch, no game is played on it, and every way reaches the ground once, then the barrier', () => {
    for (const a of WAYS) {
      const steps = stepsOf(m, a)
      expect(steps.some(s => s.do === 'reach' && s.at === 'pitch'), a).toBe(false)
      const wa = wayAct(m, a)
      expect(wa, a).toBeTruthy()
      expect(placeOfAct(m, a, wa!.at), `${a}: ${wa!.act}`).toBe('ground')
      const keys = toHoodJob(lvl, m, a).steps.map(s => s.key)
      expect(keys.filter(k => k === 'story.o.reach.ground').length, a).toBe(1)
      expect(keys.at(-1), a).toBe('story.o.reach.barrier')
      expect(keys.some(k => k === 'story.o.reach.pitch'), a).toBe(false)
    }
  })
  it('at the whistle the one beside him keeps him at the fence or in the stand, as a beat with its line', () => {
    const by = WAYS.map(a => keptBack(m, a)!)
    expect(by.map(k => k.by).sort()).toEqual(['dad', 'mate'])
    for (const [i, a] of WAYS.entries()) {
      const k = by[i]!
      expect(['fence', 'stand'], a).toContain(k.at)
      // the one who keeps him is the one his way went with: the matchday card's company, the existing cast
      expect(matchdayCardOf(m, a, {})?.with, a).toBe(k.by)
      const en = WORDS[k.line]!
      expect(en, a).toMatch(k.by === 'dad' ? /hand closes on your collar/ : /pulls you down onto the top step/)
      expect(en, a).not.toMatch(/\byou (run|go|climb|jump|get) (on|over|onto)/i)
      expect(en.length, a).toBeLessThanOrEqual(170)
      for (const t of [HE[k.line], EL[k.line]]) { expect(t, a).toBeTruthy(); expect(t, a).not.toMatch(/\d/) }
    }
    // only the title night has the beat; the card no longer repeats it
    expect(keptBack(missionById('hta-the-double'), 'gate-7')).toBe(null)
    expect(DAY_AFTER[TITLE_NIGHT]).toBeUndefined()
    // the runtime plays it at full time, after the surge, and the mission ends when it is said (HoodHost → endTalk)
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toMatch(/end === 'full-time' \? keptBack\(missionById\(hd\)/)
    expect(host).toMatch(/openTalkRef\.current\(kb\.by, kb\.line\)/)
    // Dad held on past the whistle: the canon's aftermath of the crowd way agrees
    expect(CANON_WORDS['story.canon.hta-four-days.after.crowd']).toMatch(/held on past the whistle/)
  })
})

describe('no fight beat or word', () => {
  it('no key of the scene, in any language, says a fight; the invasion is only the crowd moving', () => {
    expect(KEYS.length).toBeGreaterThan(15)
    for (const k of KEYS) {
      expect(text(k), k).toBeTruthy()
      expect(text(k), k).not.toMatch(NO_FIGHT)
      for (const t of [HE[k], EL[k]]) if (t) expect(t, k).not.toMatch(/אלימות|מכות|קטטה|משטרה|פלישה|דם|βία|ξύλο|καβγά|αστυνομ|εισβολ|αίμα/)
    }
    for (const bad of ['a fight on the grass', 'the police came', 'the pitch invasion', 'someone threw a bottle']) expect(bad).toMatch(NO_FIGHT)
  })
})

describe('rule life-matchday-day: A, B and C', () => {
  it('A · held at the barrier: the flag on the arrival and at the whistle, a challenge it plays, the whistle as its moment', () => {
    const s = MATCH_SCENES[TITLE_NIGHT]!
    expect(HELD_STATIONS.has(TITLE_NIGHT)).toBe(true)
    expect(holdsAtBarrier(m)).toBe(true)
    expect(s).toMatchObject({barrier: true, visual: 'whistle', hold: {prop: 'flag', beat: 'full-time'}})
    // the whistle can happen on this night's ways: the barrier, with the archive's night behind it
    expect(canHappen('whistle', {barrier: true, archive: true, stays: false})).toBe(true)
    const none = {hasScarf: true, lifted: false, chanting: false, fullTime: false, arrived: false}
    expect(raiseNow({...none, scene: s, arrived: arrivesAt({key: 'story.o.reach.ground', last: false, stays: false})})).toBe('flag')
    expect(raiseNow({...none, scene: s, fullTime: true})).toBe('flag')
    for (const a of WAYS) {
      expect(wayPlays(m, a), a).toBeTruthy()
      expect(visualOn(s, a), a).toBe('whistle')
      expect(visualCanHappen(m, a), a).toBe(true)
      expect(endsInside(lvl, m, a), a).toBe(true)
      expect(nightAtEnd(lvl, m, a), a).toBe('barrier')
    }
    expect(WAYS.map(a => wayPlays(m, a))).toContain(s.game)
    // a way credited to a skill carries no clock: the pressure is the people and the match (tests/life-hood-challenge)
    for (const a of WAYS) expect(CHALLENGES[`${TITLE_NIGHT}/${a}`], a).toBeUndefined()
    for (const a of WAYS) expect(stepsOf(m, a).length - 1, a).toBeLessThanOrEqual(2)
    // only this station is held: every other stand station keeps its word at home
    for (const t of TRACKS) for (const st of t.stations) { const id = stationId(t, st); if (id !== TITLE_NIGHT) expect(holdsAtBarrier(missionById(id)!), id).toBe(false) }
  })
  it('B · the night\'s own duty before leaving, first on every way: the strap of Dad\'s watch, taped; no other night asks it', () => {
    for (const a of WAYS) expect(stepsOf(m, a)[0], a).toEqual({do: 'collect', at: TITLE_DUTY.at, item: TITLE_DUTY.item, n: 1})
    expect(WORDS['story.m.hta-four-days.offer']).toMatch(/strap on my watch.*tape it before we go.*You know my watch/)
    // no big night's prep, and no other station of any club, asks for it
    const preps = MISSIONS.filter(x => HEISTS.some(h => h.night === x.id)).flatMap(n => heistMissions(n))
    expect(preps.length).toBeGreaterThan(0)
    for (const p of preps) for (const a of p.approaches) expect(a.steps.some(st => st.do === 'collect' && st.item === TITLE_DUTY.item), `${p.id}/${a.id}`).toBe(false)
    expect(Object.values(PREP_WAY_IDS).flat()).not.toContain('tape')
    for (const t of TRACKS) for (const st of t.stations) { const id = stationId(t, st); if (id === TITLE_NIGHT || st.where !== 'stand') continue
      for (const w of st.ways) expect(w.steps.some(x => x.do === 'collect' && x.item === TITLE_DUTY.item), `${id}/${w.id}`).toBe(false) }
  })
  it('C · the whole day in order on every way, back in time through the archive\'s night', () => {
    for (const a of WAYS) expect(nightDay(m, a), a).toEqual([{phase: 'arrival', by: 'road'}, {phase: 'gate', by: 'gate-beat'}, {phase: 'place', by: 'concourse'}, {phase: 'stand', by: 'live'}, {phase: 'full-time', by: 'whistle'}, {phase: 'back-in-time', by: 'paper'}])
    expect(nightDay(m, WAYS[0]!).map(d => d.phase)).toEqual([...DAY_PHASES])
    const night = trackNights('hapoel-tel-aviv', [TITLE_NIGHT])[TITLE_NIGHT]!
    expect(night.on).toBe('2000-05-13')
    expect(night.precision).toBe('day')
    expect(night.match).toMatchObject({home: 'Bnei Yehuda', away: 'Hapoel Tel Aviv', homeGoals: 1, awayGoals: 1, us: 'away', result: 'drew'})
    expect(night.factId).toBe('hapoel-tel-aviv:match-m_e550af63bd72')
    for (const k of KEYS) expect(text(k), k).not.toMatch(/\d/)
  })
})

describe('the ground is the Hatikva quarter', () => {
  it('in the archive\'s night, the canon card and the scene\'s words', () => {
    expect(TRACK_RECORDS[TITLE_NIGHT]!.night!.venue).toBe('Hatikva quarter')
    expect(trackNights('hapoel-tel-aviv', [TITLE_NIGHT])[TITLE_NIGHT]!.title).toContain('Hatikva quarter')
    const card = HTA_CANON.find(c => c.chapter === '11B-a')!
    expect(card.fixtures[0]!.venue).toBe('Hatikva quarter')
    expect(card.plays.missions).toEqual([TITLE_NIGHT])
    expect(WORDS['story.m.hta-four-days.offer']).toMatch(/Hatikva quarter/)
    expect(HE['story.m.hta-four-days.offer']).toMatch(/שכונת התקווה/)
    expect(EL['story.m.hta-four-days.offer']).toMatch(/Χατικβά/)
    expect(WORDS['story.m.hta-four-days.offer']).not.toMatch(/Bloomfield/)
  })
})
