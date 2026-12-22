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
import {heistMissions, heistOf, leadOf, NIGHT_PLACE, prepId, tableFlag, versionOf, versionsFor, wasOf, wordFlag, type HeistVersion, type Need} from '@/lib/life/hood/story/heist'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {CANON_AWAY, DAY_PHASES, dayLines, nightDay} from '@/lib/life/hood/story/matchday-day'
import {MATCH_SCENES, visualCanHappen, wayPlays} from '@/lib/life/hood/story/matchday-scenes'
import {holdsAtBarrier, toHoodJob} from '@/lib/life/hood/story/job'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {nightAtEnd} from '@/lib/life/hood/story/matchday-scenes'
import {hoodLevel} from '@/lib/life/hood/level'
import {templateById, TEMPLATE_HE} from '@/lib/life/rush/templates'
import {footballLink} from '@/lib/life/hood/story/football-first'
import {MEMORIES, remembered} from '@/lib/life/hood/story/remember'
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
  // where the walk leaves him: the plan the host walks for this version (play.ts → versionPlanKey), and how the night ends
  const v0 = versionOf(s, ID), keys = toHoodJob(level, m, way, v0).steps.map(st => st.key)
  const r = resolve(accept(s, ID, way)).state
  return {place: keys.at(-1)!, through: keys.includes('story.o.reach.barrier'), end: nightAtEnd(level, m, way, v0), was: wasOf(r.flags, ID), chose: r.flags['story:chose'], keeps: r.keeps, aftermath: remembered(r, `story.m.${ID}.aftermath`), after: dayLines(ID, way).map(k => remembered(r, k))}
}

describe('The promise: one clear goal from the first beat', () => {
  it('the offer says the goal in one line, in English, Hebrew and Greek, with no digit and no score', () => {
    for (const t of [WORDS, HE, EL]) {
      const offer = t[`story.m.${ID}.offer`]!
      expect(offer, 'offer').toBeTruthy(); expect(offer).not.toMatch(/\d/)
      // one line: one or two short sentences, never the old "the ticket or the promise" dilemma
      expect(offer.length).toBeLessThan(150)
    }
    // who the promise is to is said: his mate, in every language
    expect(WORDS[`story.m.${ID}.offer`]).toMatch(/you promised your mate the next one together\. Get him in with you/)
    expect(HE[`story.m.${ID}.offer`]).toMatch(/לחבר שלך/); expect(EL[`story.m.${ID}.offer`]).toMatch(/στον φίλο σου/)
    expect(WORDS[`story.m.${ID}.offer`]).not.toMatch(/somewhere else/)
    // the promise is made on the last big night and named the week before (the word, the table)
    expect(WORDS[`story.heist.${ID}.word`]).toMatch(/the next one, we go together/)
    expect(heistOf(ID)).toMatchObject({lead: 'people', word: 'mate', gaveUp: 'dad', with: 'mate'})
    // nobody answers for the mate: the week's "who comes" is him, in his own line, and no other way
    const people = heistMissions(m).find(x => x.id === prepId(ID, 'people'))!
    expect(people.approaches.map(a => a.id)).toEqual(['mate', 'ring'])
    expect(people.approaches[0]!.steps).toEqual([{do: 'reach', at: 'corner'}, {do: 'talk', who: 'mate', say: 'story.s.heist.the-promise.people'}])
    // ringing him is the phone: a card from the kiosk and the dial, and his voice on the line is what the week keeps
    expect(people.approaches[1]!.steps).toEqual([{do: 'collect', at: 'kiosk', item: 'phonecard', n: 1}])
    expect(wayAct(people, 'ring')?.act).toBe('phone-call')
    for (const t of [WORDS, HE, EL]) {
      expect(t['story.m.the-promise-people.a.ring'], 'ring label').toBeTruthy()
      expect(t['story.m.the-promise-people.aftermath.ring'], 'his voice on the line').toBeTruthy()
    }
    expect(remembered({flags: {'story:how:the-promise-people': 'ring'}, keeps: []} as never, 'story.m.the-promise-people.aftermath')).toBe('story.m.the-promise-people.aftermath.ring')
    // rung and not answered: never his voice down the line
    const missed = remembered({flags: {'story:how:the-promise-people': 'ring', 'script:F18:call': 'missed'}, keeps: []} as never, 'story.m.the-promise-people.aftermath')
    expect(missed).toBe('story.m.the-promise-people.aftermath.no-answer')
    for (const t of [WORDS, HE, EL]) { expect(t[missed], 'no answer').toBeTruthy(); expect(t[missed]).not.toMatch(/down the line|בקו|στη γραμμή/) }
    // the kiosk's pair is counted out at its counter, and every way reaches the mate
    expect(wayAct(m, 'the-final')).toMatchObject({act: 'coin-count', at: 0}); expect(m.approaches.find(a => a.id === 'the-final')!.steps[0]).toMatchObject({do: 'talk', who: 'kiosk'})
    for (const a of m.approaches) expect(a.steps.some(st => st.do === 'talk' && st.who === 'mate'), a.id).toBe(true)
  })

  it('every key of the chapter has words in the three languages', () => {
    const keys = [`story.m.${ID}.title`, `story.m.${ID}.offer`, `story.m.${ID}.again`, `story.m.${ID}.done`, `story.m.${ID}.aftermath`, `story.m.${ID}.c`,
      ...m.approaches.map(a => `story.m.${ID}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${ID}.c.${c.id}`),
      ...m.approaches.flatMap(a => a.steps.flatMap(s => (s.do === 'talk' ? [s.say] : []))), ...dayLines(ID), `story.m.${ID}.aftermath.gate`, `story.m.${ID}.aftermath.witness`, 'story.mem.the-promise.aftermath.long-way',
      'story.s.the-promise.after.gate', 'story.s.the-promise.after.witness', 'story.s.heist.the-promise.people', 'story.keep.two-tickets',
      ...['pair', 'door', 'seat', 'promise', 'club', 'both'].map(v => `story.m.the-calendar.offer.${v}`)]
    for (const k of keys) for (const [lang, t] of [['en', WORDS], ['he', HE], ['el', EL]] as const) { expect(t[k], `${lang} ${k}`).toBeTruthy(); expect(t[k]).not.toMatch(/\d/) }
    // the words of the old dilemma are gone
    for (const t of [WORDS, HE, EL]) for (const k of [`story.m.${ID}.c.answer`, `story.m.${ID}.c.let-it-ring`, 'story.s.the-promise.neighbour', `story.m.${ID}.c.talk-him-through`, `story.m.${ID}.c.go-out-for-him`, 'story.mem.the-promise.aftermath.out']) expect(t[k], k).toBeUndefined()
  })
})

describe('The promise is a whole matchday on a big match of the archive', () => {
  it('stands on a big HOME night through the Fitter (a title, a European night of the competition proper, a derby), never a qualifier, an away night or a neutral final, never a typed date', () => {
    expect(m.template).toBe('big-match')
    const t = templateById('big-match')!
    expect(t.needs.filter(n => n.grade === 'critical')).toEqual([
      expect.objectContaining({of: {anchor: ['title', 'europe', 'derby']}, day: true, not: ['qualifier', 'away', 'final', 'neutral']}),
      expect.objectContaining({of: {anchor: ['home']}, day: true}),
    ])
    expect(t.weight.title).toBeGreaterThan(t.weight.europe!); expect(t.weight.europe).toBeGreaterThan(t.weight.derby!); expect(t.weight.final).toBeUndefined()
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

  it('the turn is on the road wherever it fires (a police line, no phone, nobody who is standing beside him), and the card remembers the long way round', () => {
    expect(m.complication!.choices.map(c => c.id)).toEqual(['through-the-line', 'the-long-way'])
    for (const t of [WORDS, HE, EL]) expect(t[`story.m.${ID}.c`]).not.toMatch(/phone|stuck|τηλέφων|κινητ|טלפון|תקוע/i)
    expect(MEMORIES.find(x => x.key === `story.m.${ID}.aftermath` && x.to === 'story.mem.the-promise.aftermath.long-way')!.when({flags: {'story:long-way': true}, keeps: []} as never)).toBe(true)
  })

  it('an older save keeps its own lines: "the club, or the promise" is read as it was lived; the new answers are the mate\'s', () => {
    const cal = (v: string) => remembered({flags: {'story:chose': v}, keeps: []} as never, 'story.m.the-calendar.offer')
    expect(WORDS[cal('club')]).toMatch(/You went to the final/)
    expect(WORDS[cal('promise')]).toMatch(/kept your word/)
    expect(WORDS[cal('door')]).toMatch(/your mate’s door/)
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
        expect(got!.chose, `${club} ${v}/${a.id}`).toBe(a.id === 'the-final' ? 'pair' : a.id === 'the-promise' ? 'door' : 'seat')
        expect(got!.keeps, `${club} ${v}/${a.id}`).toContain('two-tickets')
        // what the card says is the night he had: two stubs and the whistle only inside
        // and he ends where the card says he was: at the barrier only inside; at the gate outside the wall; behind the counter
        expect(NIGHT_PLACE[v]).toBe(v === 'inside' ? 'barrier' : v === 'gate' ? 'ground' : 'kiosk')
        expect(got!.place, `${club} ${v}/${a.id} place`).toBe(`story.o.reach.${NIGHT_PLACE[v]}`)
        expect(got!.through, `${club} ${v}/${a.id} through the turnstile`).toBe(v === 'inside')
        // the live match is played where he is: at the barrier inside, heard to the whistle at the gate or the counter
        expect(got!.end, `${club} ${v}/${a.id} the live match`).toBe(v === 'inside' ? 'barrier' : 'radio')
        if (v === 'inside') { expect(WORDS[got!.aftermath]).toMatch(/Two stubs/); expect(got!.after.map(k => WORDS[k])).toEqual([expect.stringMatching(/here we are at the whistle/)]) }
        else {
          expect(got!.aftermath, `${club} ${v}`).toBe(`story.m.${ID}.aftermath.${v}`); expect(got!.after).toEqual([`story.s.the-promise.after.${v}`])
          expect(WORDS[got!.aftermath]).not.toMatch(/Two stubs|torn at the same turnstile, yours/); expect(WORDS[got!.after[0]!]).not.toMatch(/here we are/)
        }
      }
    }, 120_000)
  }
})
