/**
 * LIFE · the hood — LIVES' NIGHTS: the doors, the summits and the reverse days of the script's twelve lives as evenings of one life
 * (`docs/life/direction/universal/3-lives.md`, and the tin and the envelope of chapters 10 and 19), each around the scene
 * that was drawn for it (`acts/scenes/variants.ts`). Side chapters, so nobody has to; no club, no date, no score, no real
 * person. Words in `lives-nights-words.ts`; who asks is somebody of that world (`scripts/life/story/givers.ts`).
 *
 *   One thread runs under it: the tin that is a third short at fourteen, two old notes in it that no shop takes, and at
 *   twenty-eight a brown envelope under a loose board. His friend knew all along, and never said.
 *   What the hands learned (a drum, a page, a song, a hall) is given away in the later ones: a bag that is emptied, a
 *   microphone that is not spoken into, a ring of keys.
 *
 * The other five scenes of the twelve lives stand on roads that were already written (`way-acts.ts → IN_FULL_AT`).
 * GOLD EXTRA: every one of them is invented, for the owner's review; none is a fact of a club or a man.
 * What a scene may end in, the last word never denies. The envelope and the bad day of the club carry no joke.
 */
import type {Approach, Effect, Mission, StoryStep} from './types'

const talk = (who: Extract<StoryStep, {do: 'talk'}>['who'], say: string): StoryStep => ({do: 'talk', who, say})
const get = (at: Extract<StoryStep, {do: 'collect'}>['at'], item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
const go = (at: Extract<StoryStep, {do: 'reach'}>['at']): StoryStep => ({do: 'reach', at})
const a = (id: string, steps: StoryStep[], effects: Effect[]): Approach => ({id, steps, effects})
const side = {kind: 'side', template: null, episode: null, complication: null, day: 'any'} as const, teen = {...side, stage: 'teen'} as const, young = {...side, stage: 'young'} as const, adult = {...side, stage: 'adult'} as const
const s = (id: string, line: string) => `story.s.${id}.${line}`
const at = (h: number, m = 0) => h * 60 + m

/** the tin, and the drum: the morning and the evening of one cup day; the tickets are its noon (half-scarf.ts) */
export const LIVES_TEEN: readonly Mission[] = [
  {
    ...teen, id: 'a-third-short', age: 14, giver: 'mate', place: 'school', hour: at(9),
    approaches: [
      a('who-stood-where', [talk('mate', s('a-third-short', 'where'))], [{bond: 'mate', n: 1}]),
      a('on-you', [get('home', 'tin')], [{rep: 2}]),
    ],
    converge: talk('mate', s('a-third-short', 'end')), aftermath: [{flag: 'story:old-note'}],
  },
  {
    ...teen, id: 'two-minutes', age: 14, giver: 'mate', place: 'ground', hour: at(19, 40), needs: {has: ['story:done:good-tickets']},
    approaches: [
      a('take-the-drum', [talk('mate', s('two-minutes', 'drum'))], [{rep: 2}]),
      a('at-the-stop', [go('corner')], [{bond: 'mate', n: 1}]),
    ],
    converge: talk('mate', s('two-minutes', 'end')), aftermath: [{rep: 1}],
  },
]

const LIVES_YOUNG: readonly Mission[] = [
  /* the journalist's door · one phone box, and a pocket of coins */
  {
    ...young, id: 'one-phone-box', age: 21, giver: 'mate', place: 'corner', hour: at(22, 40), needs: {any: ['story:done:the-arts-page', 'bio:opens:JOB03', 'path:open:JOB03']},
    approaches: [
      a('read-it-out', [talk('mate', s('one-phone-box', 'read'))], [{rep: 1}]),
      a('the-numbers', [get('home', 'ticket')], [{rep: 1}]),
    ],
    converge: talk('mate', s('one-phone-box', 'end')), aftermath: [{rep: 1}],
  },
  /* the songwriter's door · the last row of a night bus */
  {
    ...young, id: 'the-back-seat', age: 21, giver: 'mate', place: 'corner', hour: at(23, 50), needs: {any: ['bio:lean:music', 'bio:music', 'bio:lean:maker', 'bio:maker', 'story:done:home-encore']},
    approaches: [
      a('four-lines', [talk('mate', s('the-back-seat', 'lines'))], [{bond: 'mate', n: 1}]),
      a('up-front', [go('corner')], [{rep: 1}]),
    ],
    converge: talk('mate', s('the-back-seat', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 19 · under the loose board, twenty years */
  {
    ...young, id: 'under-the-board', age: 28, giver: 'mate', place: 'school', hour: at(5, 10), needs: {has: ['story:done:the-new-gate']},
    approaches: [
      a('open-it', [talk('mate', s('under-the-board', 'open'))], [{bond: 'mate', n: 3}]),
      a('hold-it-out', [talk('mate', s('under-the-board', 'hold'))], [{bond: 'mate', n: 2}]),
    ],
    converge: talk('mate', s('under-the-board', 'end')), aftermath: [{bond: 'mate', n: 1}],
  },
]

const LIVES_ADULT: readonly Mission[] = [
  /* chapter 26 · somebody has found the little one, and it is the one who found him */
  {
    ...adult, id: 'this-ones-on-me', age: 36, giver: 'dad', place: 'ground', hour: at(16, 20), needs: {has: ['story:done:their-first', 'story:parent'], little: true},
    approaches: [
      a('your-scarf', [talk('dad', s('this-ones-on-me', 'him'))], [{bond: 'child', n: 2}]),
      a('through-them', [talk('dad', s('this-ones-on-me', 'go'))], [{bond: 'child', n: 1}, {bond: 'dad', n: 1}]),
    ],
    converge: talk('dad', s('this-ones-on-me', 'end')), aftermath: [{bond: 'dad', n: 1}],
  },
  /* the traveller's reverse day · the bag that was always packed */
  {
    ...adult, id: 'bag-under-the-bed', age: 37, giver: 'neighbour', place: 'home', hour: at(20, 30), needs: {has: ['story:parent'], little: true, any: ['bio:lean:away', 'bio:away', 'story:route:away', 'story:route:far', 'story:been-abroad']},
    approaches: [
      a('empty-it', [talk('neighbour', s('bag-under-the-bed', 'empty'))], [{bond: 'child', n: 2}]),
      a('down-to-the-stop', [go('corner')], [{rep: 1}]),
    ],
    converge: talk('neighbour', s('bag-under-the-bed', 'end')), aftermath: [{bond: 'child', n: 1}],
  },
  /* the broadcaster's reverse day · a bad day for the club, and the light is red */
  {
    ...adult, id: 'forty-seconds', age: 43, giver: 'neighbour', place: 'ground', hour: at(15), needs: {has: ['story:done:the-bucket'], any: ['story:done:player-live', 'bio:opens:JOB04', 'path:open:JOB04']},
    approaches: [
      a('say-nothing', [talk('neighbour', s('forty-seconds', 'nothing'))], [{rep: 2}]),
      a('the-old-tape', [get('home', 'tape')], [{rep: 1}]),
    ],
    converge: talk('neighbour', s('forty-seconds', 'end')), aftermath: [{rep: 1}],
  },
  /* the founder's reverse day · seventeen keys, and she opens tomorrow */
  {
    ...adult, id: 'seventeen-keys', age: 42, giver: 'mate', place: 'school', hour: at(18, 10), needs: {has: ['story:small-hall']},
    approaches: [
      a('all-of-them', [talk('mate', s('seventeen-keys', 'all'))], [{rep: 2}]),
      a('once-more', [go('school')], [{rep: 1}]),
    ],
    converge: talk('mate', s('seventeen-keys', 'end')), aftermath: [{rep: 1}],
  },
]

/** they stand with the grown-up chapters (`stages.ts`), and not among a stage's own sides */
export const LIVES_NIGHTS: readonly Mission[] = [...LIVES_TEEN, ...LIVES_YOUNG, ...LIVES_ADULT]
