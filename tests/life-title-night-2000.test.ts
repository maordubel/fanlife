/**
 * LIFE · the title night, 13.5.2000 in the Hatikva quarter (rule docs/rules/life-title-night-2000.md; Hapoel Tel Aviv's
 * station 11B-a, `hta-four-days`). The night is in; the hero never goes onto the pitch or into the invasion or the fighting.
 *  · the scene is reached in a Hapoel life and can be played to its end on every way;
 *  · no step, game or line of it puts him on the grass, and on each way somebody beside him keeps him where he is;
 *  · no word of it, in English, Hebrew or Greek, is a fight;
 *  · rule life-matchday-day's hooks: A (hold, challenge, the match's moment), B (who he goes with), C (the day, back in time);
 *  · the ground is the Hatikva quarter: in the archive's night, the canon card and the scene's own words.
 */
import {describe, expect, it} from 'vitest'
import {accept, missionById, newLife, nextMissions, resolve, stepsOf} from '@/lib/life/hood/story/director'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {MATCH_SCENES, raiseNow, visualCanHappen, visualOn, wayPlays, arrivesAt, holdWord} from '@/lib/life/hood/story/matchday-scenes'
import {DAY_AFTER, DAY_PHASES, dayLines} from '@/lib/life/hood/story/matchday-day'
import {KEPT_OUT, NO_FIGHT, TITLE_DAY, TITLE_LEAD, TITLE_NIGHT} from '@/lib/life/hood/story/title-night'
import {placeOfAct} from '@/lib/life/hood/acts/stage'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {CANON_WORDS, CANON_ROUTES} from '@/lib/life/hood/story/canon'
import {toHoodJob} from '@/lib/life/hood/story/job'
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
  ...WAYS.flatMap(a => dayLines(TITLE_NIGHT, a)),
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

describe('the hero never enters the pitch', () => {
  const lvl = hoodLevel({id: 'hapoel-tel-aviv', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
  it('no step reaches the pitch, no game is played on it, and both ways reach the ground once', () => {
    for (const a of WAYS) {
      const steps = stepsOf(m, a)
      expect(steps.some(s => s.do === 'reach' && s.at === 'pitch'), a).toBe(false)
      const act = wayAct(m, a)?.act
      expect(act, a).toBeTruthy()
      expect(placeOfAct(act!), `${a}: ${act}`).not.toBe('pitch')
      const keys = toHoodJob(lvl, m, a).steps.map(s => s.key)
      expect(keys.filter(k => k === 'story.o.reach.ground').length, a).toBe(1)
      expect(keys.some(k => k === 'story.o.reach.pitch'), a).toBe(false)
    }
  })
  it('on every way somebody beside him keeps him at the fence or in the stand, and the night\'s card says it', () => {
    expect(Object.keys(KEPT_OUT).sort()).toEqual([...WAYS].sort())
    for (const a of WAYS) {
      const k = KEPT_OUT[a]!
      expect(['fence', 'stand'], a).toContain(k.at)
      // the one who keeps him is the one his way went with (Dad, or the mate): the existing cast, nobody new
      expect(matchdayCardOf(m, a, {})?.with, a).toBe(k.by)
      expect(['dad', 'mate'], a).toContain(k.by)
      expect(dayLines(TITLE_NIGHT, a), a).toEqual([k.line])
      expect(DAY_AFTER[TITLE_NIGHT]).toBeTruthy()
      // he stays: the line says so, and never sends him over
      const en = WORDS[k.line]!
      expect(en, a).toMatch(k.at === 'fence' ? /You stay at the fence/ : /pulls you down beside him/)
      expect(en, a).not.toMatch(/\byou (run|go|climb|jump|get) (on|over|onto)/i)
      for (const t of [HE[k.line], EL[k.line]]) { expect(t, a).toBeTruthy(); expect(t, a).not.toMatch(/\d/) }
    }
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
    // the guard itself bites
    for (const bad of ['a fight on the grass', 'the police came', 'the pitch invasion', 'someone threw a bottle']) expect(bad).toMatch(NO_FIGHT)
  })
})

describe('rule life-matchday-day: A, B and C', () => {
  it('A · a match scene with the flag on the arrival, a challenge it plays, and the song as its moment on every way', () => {
    const s = MATCH_SCENES[TITLE_NIGHT]!
    expect(s).toBeTruthy()
    expect(s.hold).toEqual({prop: 'flag', beat: 'arrival'})
    expect(raiseNow({scene: s, hasScarf: true, lifted: false, chanting: false, fullTime: false, arrived: arrivesAt({key: 'story.o.reach.ground', last: false, stays: false})})).toBe('flag')
    for (const a of WAYS) {
      expect(wayPlays(m, a), a).toBeTruthy()
      expect(visualOn(s, a), a).toBe('song')
      expect(visualCanHappen(m, a), a).toBe(true)
    }
    expect(WAYS.map(a => wayPlays(m, a))).toContain(s.game)
    // the way into the crowd can be missed: the little ground fills before kick-off
    expect(CHALLENGES[`${TITLE_NIGHT}/crowd`]).toEqual({kind: 'timed', clock: {reason: 'kickoff', seconds: 110}})
  })
  it('B · the night is about who he goes with: each way goes with somebody else, through the canon\'s own gate', () => {
    expect(TITLE_LEAD).toBe('people')
    const company = WAYS.map(a => matchdayCardOf(m, a, {})?.with)
    expect(new Set(company).size).toBe(WAYS.length)
    expect(Object.fromEntries(Object.entries(CANON_ROUTES[TITLE_NIGHT]!).map(([w, r]) => [w, r.gate]))).toEqual({crowd: '7', 'the-steps': '5'})
  })
  it('C · the whole day in order, every phase played by a step or a line that exists, back in time through the archive\'s night', () => {
    expect(TITLE_DAY.map(d => d.phase)).toEqual([...DAY_PHASES])
    for (const d of TITLE_DAY) if (d.by.startsWith('story.') && !d.by.startsWith('story.o.')) expect(WORDS[d.by], d.by).toBeTruthy()
    const night = trackNights('hapoel-tel-aviv', [TITLE_NIGHT])[TITLE_NIGHT]!
    expect(night.on).toBe('2000-05-13')
    expect(night.precision).toBe('day')
    expect(night.match).toMatchObject({home: 'Bnei Yehuda', away: 'Hapoel Tel Aviv', homeGoals: 1, awayGoals: 1, us: 'away', result: 'drew'})
    expect(night.factId).toBe('hapoel-tel-aviv:match-m_e550af63bd72')
    // the date and the score reach the story only through that night: never in the scene's own words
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
    expect(WORDS['story.s.hta-four-days.crowd']).toMatch(/Hatikva quarter/)
    expect(HE['story.s.hta-four-days.crowd']).toMatch(/שכונת התקווה/)
    expect(EL['story.s.hta-four-days.crowd']).toMatch(/Χατικβά/)
    expect(WORDS['story.s.hta-four-days.crowd']).not.toMatch(/Bloomfield/)
  })
})
