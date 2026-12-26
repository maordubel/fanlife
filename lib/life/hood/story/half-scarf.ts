/**
 * LIFE · the hood — HALF A SCARF: the approved script's second, fourth, seventh, ninth and tenth chapters as evenings of a childhood
 * (`docs/life/direction/universal/1-childhood-youth.md`), each around the game that was drawn for it. One thread: what the
 * other street took, what his friend never said, and the half that comes back. Side chapters, so nobody has to; no club, no
 * date, no score, no real person. Words in `half-scarf-words.ts`.
 *
 * His mother asks two of them herself, at home (`scripts/life/story/givers.ts`); the street's body for a word at home is
 * Dad's, so the lines of the second are Dad's.
 *
 * The scarf that tears is not his first one (that one is a keep of his, whole for life): it is the old one from the hook by the
 * door. The yards and their street both cost him half of it (`story:half-scarf`), and it is what comes back at thirteen.
 *
 * Every way is a word with somebody, not a walk: the running is in the game. Two of them end where the script puts
 * their question (`turnAtEnd`): the kitchen door, the emptied steps; and where the answer is itself the going
 * (`call.ts → TURN_ACTS`) a second, quiet game opens on it: the yards and then the kitchen, their street and then Dad's hand.
 */
import type {Approach, Effect, Mission, StoryStep} from './types'

const talk = (who: Extract<StoryStep, {do: 'talk'}>['who'], say: string): StoryStep => ({do: 'talk', who, say})
const a = (id: string, steps: StoryStep[], effects: Effect[]): Approach => ({id, steps, effects})
const side = {kind: 'side', template: null, episode: null} as const, child = {...side, stage: 'child'} as const, teen = {...side, stage: 'teen'} as const
const s = (id: string, line: string) => `story.s.${id}.${line}`

export const HALF_SCARF_CHILD: Mission[] = [
  /* chapter 2 · bread, a ball, three big ones, and the kitchen */
  {
    ...child, id: 'half-a-loaf', age: 6, giver: 'dad', place: 'home', day: 'any', hour: 17 * 60 + 15, needs: {has: ['story:done:first-noise']}, turnAfterGame: true, turnAtEnd: true,
    approaches: [
      a('the-yards', [talk('mate', s('half-a-loaf', 'yards'))], [{bond: 'mate', n: 1}, {flag: 'story:half-scarf'}]),
      a('the-road', [talk('mate', s('half-a-loaf', 'road'))], [{rep: 1}]),
    ],
    complication: {choices: [{id: 'not-yet', effects: [{bond: 'mate', n: 1}]}, {id: 'all-of-it', effects: [{bond: 'dad', n: 1}]}]},
    converge: {do: 'reach', at: 'home'}, aftermath: [{bond: 'dad', n: 1}],
  },
  /* chapter 4 · the shirt, their street, and then beside Dad: the evening of an open training, so nobody misses a match for it */
  {
    ...child, id: 'wrong-shirt', age: 8, giver: 'mate', place: 'corner', day: 'any', hour: 17 * 60, needs: {has: ['story:done:the-way-in']}, turnAfterGame: true, turnAtEnd: true,
    approaches: [
      a('as-it-is', [talk('mate', s('wrong-shirt', 'as-it-is'))], [{rep: 1}]),
      a('inside-out', [talk('mate', s('wrong-shirt', 'inside-out'))], [{bond: 'mate', n: 1}]),
    ],
    complication: {choices: [{id: 'beside-him', effects: [{bond: 'dad', n: 1}]}, {id: 'run-ahead', effects: [{rep: 1}]}]},
    converge: {do: 'reach', at: 'ground'}, aftermath: [{flag: 'story:half-scarf'}],
  },
  /* chapter 7 · the picture in the paper, before the bell */
  {
    ...child, id: 'the-photo', age: 11, giver: 'mate', place: 'school', day: 'any', needs: {has: ['story:been-inside']}, complication: null,
    approaches: [
      a('after-it', [talk('mate', s('the-photo', 'after-it'))], [{rep: 1}]),
      a('ask-for-it', [talk('neighbour', s('the-photo', 'ask-for-it'))], [{bond: 'neighbour', n: 1}]),
    ],
    converge: talk('mate', s('the-photo', 'end')), aftermath: [{rep: 1}],
  },
  /* … and what a friend did not say, in the last light of the yard */
  {
    ...child, id: 'rubber-band', age: 11, giver: 'mate', place: 'school', day: 'any', hour: 18 * 60, needs: {has: ['story:done:the-photo']}, complication: null,
    approaches: [
      a('sit', [talk('mate', s('rubber-band', 'sit'))], [{bond: 'mate', n: 2}]),
      a('kick', [talk('mate', s('rubber-band', 'kick'))], [{bond: 'mate', n: 1}]),
    ],
    converge: talk('mate', s('rubber-band', 'end')), aftermath: [{rep: 1}],
  },
]

export const HALF_SCARF_TEEN: Mission[] = [
  /* chapter 9 · the kitchen at night, and the other half on the table */
  {
    ...teen, id: 'other-half', age: 13, giver: 'dad', place: 'home', day: 'any', hour: 21 * 60 + 50, needs: {has: ['story:half-scarf']}, complication: null,
    approaches: [
      a('sit-down', [talk('dad', s('other-half', 'sit-down'))], [{bond: 'dad', n: 2}]),
      a('beside-it', [talk('dad', s('other-half', 'beside-it'))], [{bond: 'dad', n: 1}]),
    ],
    converge: talk('dad', s('other-half', 'end')), aftermath: [{rep: 1}],
  },
  /* chapter 10 · good tickets, one seat */
  {
    ...teen, id: 'good-tickets', age: 14, giver: 'mate', place: 'kiosk', day: 'any', hour: 12 * 60, complication: null,
    approaches: [
      a('after-him', [talk('mate', s('good-tickets', 'after-him'))], [{bond: 'mate', n: 1}]),
      a('warn-them', [talk('neighbour', s('good-tickets', 'warn-them'))], [{rep: 2}]),
    ],
    converge: talk('mate', s('good-tickets', 'end')), aftermath: [{rep: 1}],
  },
]
