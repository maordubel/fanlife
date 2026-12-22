/**
 * LIFE · "The promise" made clear and lived as a whole matchday (owner, 22.12.2026: "המשימה הזו לא ברורה, לשפר אותה,
 * ובכללי תמיד להקפיד לחבר הכל למשחקים גדולים ולאווירת כדורגל"; rules life-football-first, life-matchday-day).
 * The promise is made on the last big night ("the next one, together") and kept at this one: the two of them through the
 * same turnstile and at the barrier to the whistle. Played for every club's life, every way he can take, every version of
 * the night the people lead leaves open.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {accept, missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {heistOf, leadOf, prepId, tableFlag, versionsFor, wasOf, wordFlag, type HeistVersion, type Need} from '@/lib/life/hood/story/heist'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {CANON_AWAY, DAY_PHASES, dayLines, nightDay} from '@/lib/life/hood/story/matchday-day'
import {MATCH_SCENES, visualCanHappen, wayPlays} from '@/lib/life/hood/story/matchday-scenes'
import {holdsAtBarrier, toHoodJob} from '@/lib/life/hood/story/job'
import {hoodLevel} from '@/lib/life/hood/level'
import {templateById, TEMPLATE_HE} from '@/lib/life/rush/templates'
import {footballLink} from '@/lib/life/hood/story/football-first'
import {MEMORIES} from '@/lib/life/hood/story/remember'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import type {StoryState} from '@/lib/life/hood/story/types'

const ID = 'the-promise'
const m = missionById(ID)!
const HE = he as Record<string, string>, EL = el as Record<string, string>
const CLUBS = (JSON.parse(readFileSync('docs/life/ledger/ledger.json', 'utf8')) as {clubs: {club: string; rows: {id: string}[]}[]}).clubs
  .filter(c => c.rows.some(r => r.id === ID)).map(c => c.club)
const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)

const sit = (s: StoryState): StoryState => ({...s, flags: {...s.flags, [wordFlag(ID)]: true, [tableFlag(ID)]: true}})
const play = (s: StoryState, id: string, way?: string): StoryState => {
  const o = nextMissions(s).find(x => x.mission.id === id)
  expect(o, `${id} is offered`).toBeTruthy()
  return resolve(accept(s, id, way ?? o!.approaches[0]!.id)).state
}
const PREP: Readonly<Record<HeistVersion, {money: 'coupon' | 'shift' | null}>> = {inside: {money: 'coupon'}, gate: {money: null}, radio: {money: 'coupon'}, witness: {money: 'shift'}}
/** the night lived on one way in one version, from a life of this club: what it landed and what it left */
function live(club: string, v: HeistVersion, way: string, seat: boolean) {
  let s = sit(fastForward(withTrack(newLife(), club), prepId(ID, leadOf(ID))))
  const todo: [Need, string | undefined][] = [...(PREP[v].money ? [['money', PREP[v].money] as [Need, string]] : []), ['people', undefined]]
  for (const [n, w] of todo) s = play(s, prepId(ID, n), w)
  s = fastForward(s, ID)
  if (seat) s = {...s, flags: {...s.flags, 'story:own-seat': true}}
  const o = nextMissions(s).find(x => x.mission.id === ID)
  if (!o || !o.approaches.some(a => a.id === way)) return null
  const r = resolve(accept(s, ID, way)).state
  return {was: wasOf(r.flags, ID), chose: r.flags['story:chose'], keeps: r.keeps}
}

describe('The promise: one clear goal from the first beat', () => {
  it('the offer says the goal in one line, in English, Hebrew and Greek, with no digit and no score', () => {
    for (const t of [WORDS, HE, EL]) {
      const offer = t[`story.m.${ID}.offer`]!
      expect(offer, 'offer').toBeTruthy(); expect(offer).not.toMatch(/\d/)
      // one line: one or two short sentences, never the old "the ticket or the promise" dilemma
      expect(offer.length).toBeLessThan(150)
    }
    expect(WORDS[`story.m.${ID}.offer`]).toMatch(/promised him the next one together\. Get him in with you/)
    expect(WORDS[`story.m.${ID}.offer`]).not.toMatch(/somewhere else/)
    // the promise is made on the last big night and named the week before (the word, the table)
    expect(WORDS[`story.heist.${ID}.word`]).toMatch(/the next one, we go together/)
    expect(heistOf(ID)).toMatchObject({lead: 'people', word: 'mate', gaveUp: 'dad'})
  })

  it('every key of the chapter has words in the three languages', () => {
    const keys = [`story.m.${ID}.title`, `story.m.${ID}.offer`, `story.m.${ID}.again`, `story.m.${ID}.done`, `story.m.${ID}.aftermath`, `story.m.${ID}.c`,
      ...m.approaches.map(a => `story.m.${ID}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${ID}.c.${c.id}`),
      ...m.approaches.flatMap(a => a.steps.flatMap(s => (s.do === 'talk' ? [s.say] : []))), ...dayLines(ID), 'story.mem.the-promise.aftermath.out']
    for (const k of keys) for (const [lang, t] of [['en', WORDS], ['he', HE], ['el', EL]] as const) { expect(t[k], `${lang} ${k}`).toBeTruthy(); expect(t[k]).not.toMatch(/\d/) }
    // the words of the old dilemma are gone
    for (const t of [WORDS, HE, EL]) for (const k of [`story.m.${ID}.c.answer`, `story.m.${ID}.c.let-it-ring`, 'story.s.the-promise.neighbour']) expect(t[k], k).toBeUndefined()
  })
})

describe('The promise is a whole matchday on a big match of the archive', () => {
  it('stands on the big one through the Fitter (a final, a European night, a title or a derby), never a typed date', () => {
    expect(m.template).toBe('big-match')
    const t = templateById('big-match')!
    expect(t.needs.find(n => n.grade === 'critical')).toMatchObject({of: {anchor: ['final', 'europe', 'title', 'derby']}, day: true})
    expect(t.weight.final).toBeGreaterThan(t.weight.europe!)
    expect(TEMPLATE_HE['big-match']!.title).toMatch(/\{date\}/); expect(TEMPLATE_HE['big-match']!.neutralTitle).not.toMatch(/\{date\}/)
    expect(footballLink(m)).toBe('matchday')
  })

  it('every way ends at the ground and is held at the barrier to the whistle: the six phases, the stand, something raised, a challenge, the goal', () => {
    expect(CANON_AWAY[ID]).toBeUndefined()
    expect(m.converge).toEqual({do: 'reach', at: 'ground'})
    const scene = MATCH_SCENES[ID]!
    expect(scene).toMatchObject({barrier: true, hold: {prop: 'scarf', beat: 'goal'}, visual: 'goal'})
    expect(scene.game).toBeTruthy()
    for (const a of m.approaches) {
      expect(a.stays, a.id).toBeFalsy()
      expect(holdsAtBarrier(m, a.id), a.id).toBe(true)
      expect(nightDay(m, a.id).map(b => b.phase), a.id).toEqual([...DAY_PHASES])
      expect(visualCanHappen(m, a.id), a.id).toBe(true)
      expect(wayPlays(m, a.id), `${a.id}: a game`).toBeTruthy()
      const keys = toHoodJob(level, m, a.id).steps.map(s => s.key)
      expect(keys.slice(-2), a.id).toEqual(['story.o.reach.ground', 'story.o.reach.barrier'])
    }
    // what is said at the whistle is the promise kept
    expect(WORDS[dayLines(ID)[0]!]).toMatch(/The next one, together/)
    // going back in time: the morning paper with the archive's row follows every way
    for (const a of m.approaches) expect(nightDay(m, a.id).at(-1), a.id).toEqual({phase: 'back-in-time', by: 'paper'})
  })

  it('the complication is a choice he can live with, and the card after the whistle remembers going out for him', () => {
    expect(m.complication!.choices.map(c => c.id)).toEqual(['talk-him-through', 'go-out-for-him'])
    expect(MEMORIES.find(x => x.key === `story.m.${ID}.aftermath` && x.to === 'story.mem.the-promise.aftermath.out')!.when({flags: {'story:out-for-him': true}, keeps: []} as never)).toBe(true)
  })
})

describe('The promise, played for every club, every way, every version', () => {
  it('the clubs are every club whose life holds it', () => { expect(CLUBS.length).toBeGreaterThanOrEqual(12) })
  for (const club of CLUBS) {
    it(`${club}: each way lands the version he prepared for and keeps the two stubs`, () => {
      const versions = versionsFor(ID)
      expect(versions).toEqual(['inside', 'gate', 'witness'])
      for (const v of versions) for (const a of m.approaches) {
        const seat = !!a.needs?.has?.includes('story:own-seat')
        const got = live(club, v, a.id, seat)
        expect(got, `${club} ${v}/${a.id}`).not.toBeNull()
        expect(got!.was, `${club} ${v}/${a.id}`).toBe(v)
        expect(got!.chose, `${club} ${v}/${a.id}`).toBe(a.id === 'the-final' ? 'club' : a.id === 'the-promise' ? 'promise' : 'both')
        expect(got!.keeps, `${club} ${v}/${a.id}`).toContain('two-tickets')
      }
    }, 120_000)
  }
})
