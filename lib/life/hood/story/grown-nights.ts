/**
 * LIFE · the hood — GROWN NIGHTS: the approved script's chapters of twenty-two to thirty-nine as evenings of a life
 * (`docs/life/direction/universal/2-grown.md`), each around the game that was drawn for it. One thread: everybody needs him at
 * once, and what he looks for in the crowd is always one of his own. Side chapters, so nobody has to; no club, no date, no
 * score, no real person. Words in `grown-nights-words.ts`; who asks is somebody of that world (`scripts/life/story/givers.ts`).
 *
 *   his friend stopped coming (`the-drift`), and on a night when the whole city is outside he knows him by his walk;
 *   a drum with his coin in it; forty people and one gate; a small hall of their own, from its first wall to its third night
 *   (GOLD EXTRA: the neighbourhood's own room, never a claim about a club); a lamp beside a small bed; a row that has to be
 *   full; and another city, where the one who is lost is his father.
 *
 * Every first way is a word with somebody and the running is in the game; every second one is a different evening with a
 * smaller game. What a game may end in, the last word never denies: it is true whoever was found, late, wet or asleep.
 */
import type {Approach, Effect, Mission, StoryStep} from './types'

const talk = (who: Extract<StoryStep, {do: 'talk'}>['who'], say: string): StoryStep => ({do: 'talk', who, say})
const get = (at: Extract<StoryStep, {do: 'collect'}>['at'], item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
const go = (at: Extract<StoryStep, {do: 'reach'}>['at']): StoryStep => ({do: 'reach', at})
const a = (id: string, steps: StoryStep[], effects: Effect[]): Approach => ({id, steps, effects})
const side = {kind: 'side', template: null, episode: null, complication: null, day: 'any'} as const, young = {...side, stage: 'young'} as const, adult = {...side, stage: 'adult'} as const
const s = (id: string, line: string) => `story.s.${id}.${line}`
const at = (h: number, m = 0) => h * 60 + m

const NIGHTS_YOUNG: Mission[] = [
  /* chapter 16 · everybody is outside, and one of them limps: the friend who stopped coming */
  {
    ...young, id: 'happy-city', age: 22, giver: 'neighbour', place: 'corner', hour: at(22, 10), needs: {has: ['story:done:the-drift']},
    approaches: [
      a('the-walk', [talk('neighbour', s('happy-city', 'walk'))], [{bond: 'mate', n: 2}]),
      a('the-kiosk', [go('corner')], [{bond: 'mate', n: 1}]),
    ],
    converge: talk('kiosk', s('happy-city', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 18 · the drum with his coin in it, lent to a man with a van */
  {
    ...young, id: 'lent-drum', age: 24, giver: 'mate', place: 'corner', hour: at(19),
    approaches: [
      a('by-ear', [talk('mate', s('lent-drum', 'by-ear'))], [{bond: 'mate', n: 1}]),
      a('ring-round', [get('kiosk', 'phonecard')], [{rep: 1}]),
    ],
    converge: talk('mate', s('lent-drum', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 17 · forty people and one gate; and the one who has no ticket */
  {
    ...young, id: 'forty-people', age: 25, giver: 'mate', place: 'corner', hour: at(21, 20), turnAfterGame: true,
    approaches: [
      a('all-of-it', [talk('mate', s('forty-people', 'all-of-it'))], [{bond: 'mate', n: 1}]),
      a('the-tickets', [get('kiosk', 'ticket')], [{rep: 1}]),
    ],
    complication: {choices: [{id: 'yours', effects: [{rep: 2}]}, {id: 'all-wait', effects: [{bond: 'mate', n: 1}]}]},
    converge: talk('mate', s('forty-people', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 20 · the night before a small hall opens: what was saved from the old place goes up on another wall */
  {
    ...young, id: 'our-own-wall', age: 30, giver: 'dad', place: 'school', hour: at(4, 50), needs: {has: ['story:done:the-new-gate']},
    approaches: [
      a('hang-it', [talk('dad', s('our-own-wall', 'hang-it'))], [{bond: 'dad', n: 1}]),
      a('the-lines', [get('home', 'paint')], [{rep: 1}]),
    ],
    converge: talk('dad', s('our-own-wall', 'end')), aftermath: [{flag: 'story:small-hall'}],
  },
]

const NIGHTS_ADULT: Mission[] = [
  /* the founder's door · a pipe, and the children play tonight */
  {
    ...adult, id: 'wet-socks', age: 31, giver: 'mate', place: 'school', hour: at(17, 45), needs: {has: ['story:small-hall']},
    approaches: [
      a('by-hand', [talk('mate', s('wet-socks', 'by-hand'))], [{rep: 1}]),
      a('the-yard', [go('pitch')], [{bond: 'mate', n: 1}]),
    ],
    converge: talk('mate', s('wet-socks', 'end')), aftermath: [{rep: 1}],
  },
  /* … and its third night: the phone, the press, a child asleep */
  {
    ...adult, id: 'until-morning', age: 33, giver: 'mate', place: 'school', hour: at(0, 50), needs: {has: ['story:small-hall', 'story:parent']},
    approaches: [
      a('all-three', [talk('mate', s('until-morning', 'all-three'))], [{rep: 1}, {bond: 'child', n: 1}]),
      a('the-press', [go('school')], [{rep: 2}]),
    ],
    converge: talk('mate', s('until-morning', 'end')), aftermath: [{rep: 1}],
  },
  /* a lamp, a small bed, and Dad on the last bus back: once it was the other way round */
  {
    ...adult, id: 'the-small-lamp', age: 35, giver: 'neighbour', place: 'home', hour: at(4, 50), needs: {has: ['story:parent'], little: true},
    approaches: [
      a('beside-the-bed', [talk('neighbour', s('the-small-lamp', 'bed'))], [{bond: 'child', n: 2}]),
      a('down-to-the-stop', [go('corner')], [{bond: 'child', n: 1}, {bond: 'dad', n: 1}]),
    ],
    converge: talk('dad', s('the-small-lamp', 'end')), aftermath: [{bond: 'dad', n: 1}],
  },
  /* three of them need him by eight, and the row has to be full */
  {
    ...adult, id: 'one-more-seat', age: 38, giver: 'mate', place: 'corner', hour: at(19, 15),
    approaches: [
      a('all-of-them', [talk('mate', s('one-more-seat', 'all-of-them'))], [{bond: 'mate', n: 2}]),
      a('hold-the-row', [get('kiosk', 'scarf', 2)], [{rep: 1}]),
    ],
    converge: talk('mate', s('one-more-seat', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 27, on this side of the sea · another city at night, and the lost one is his father; and what he asks after it, only him */
  {
    ...adult, id: 'count-them-back', age: 39, giver: 'neighbour', place: 'corner', hour: at(20, 25), needs: {has: ['story:done:their-first']}, turnAfterGame: true,
    approaches: [
      a('in-front', [talk('dad', s('count-them-back', 'in-front'))], [{bond: 'dad', n: 2}]),
      a('his-arm', [go('corner')], [{bond: 'dad', n: 1}]),
    ],
    complication: {choices: [{id: 'tell-him', effects: [{bond: 'dad', n: 1}]}, {id: 'me-neither', effects: [{bond: 'dad', n: 2}]}]},
    converge: talk('dad', s('count-them-back', 'end')), aftermath: [{bond: 'child', n: 1}],
  },
]

/** they stand with the grown-up chapters (`stages.ts`), and not among a stage's own sides: two of them turn */
export const GROWN_NIGHTS: readonly Mission[] = [...NIGHTS_YOUNG, ...NIGHTS_ADULT]
