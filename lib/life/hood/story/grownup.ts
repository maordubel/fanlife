/**
 * LIFE · the hood — GROWING UP (owner, 16.12.2026): the licence at eighteen, Dad's car and then his own, and leaving home
 * between twenty-one and twenty-five into one of three flats. Data and pure rules only; rule `life-grown-up`.
 *
 * THE LICENCE. Dad teaches him in Dad's car (a Sunday car park, the street, the lights), the neighbour drills the theory,
 * then the test. The habit he learned decides the test: a careful driver passes; a bold one fails the first time and
 * takes it again. Nobody is locked out of driving: the retest is always there.
 * THE CAR. With the licence Dad lends his car (`car = dad`); from twenty-two his own, bought with what he earned.
 * THE FLAT. Between 21 and 25 he leaves home. Three flats, each a different life:
 *   · the room by the ground (cheap): the walk to the turnstiles is two minutes, the mates drop in, the walls are thin;
 *   · the flat by the square (average): a bus to the ground, Sunday lunch at his parents' is still on;
 *   · the flat across town (luxury): quiet, a view, the money goes; the corner sees less of him.
 * Rent is paid every week from his own money (`weekRent`). A week he cannot pay he falls behind, and a flat he cannot
 * keep he leaves for a cheaper one; money and the life he leans into move him up. At 25 a life that has not left home
 * leaves before the next chapter (`mustMove`).
 */
import type {Approach, Cond, Effect, Mission, StoryState, StoryStep} from './types'
import {pathsOf} from './script/paths'

const talk = (who: Extract<StoryStep, {do: 'talk'}>['who'], say: string): StoryStep => ({do: 'talk', who, say})
const go = (at: Extract<StoryStep, {do: 'reach'}>['at']): StoryStep => ({do: 'reach', at})
const get = (at: Extract<StoryStep, {do: 'collect'}>['at'], item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
const a = (id: string, steps: StoryStep[], effects: Effect[], needs?: Cond): Approach => ({id, steps, effects, ...(needs ? {needs} : {})})
const s = (m: string, k: string) => `story.s.${m}.${k}`
const side = (o: Pick<Mission, 'id' | 'age' | 'giver' | 'place'> & Partial<Mission>): Mission => ({kind: 'side', stage: o.age >= 31 ? 'adult' : o.age >= 19 ? 'young' : 'teen', day: 'any', template: null, episode: null, complication: null, aftermath: [], approaches: [], converge: talk(o.giver, s(o.id, 'end')), fail: {kind: 'none', words: ''}, ...o})
const done = (id: string) => `story:done:${id}`

/* ───────────── the licence ───────────── */
export const LICENCE = 'drive:licence', CAR = 'car'
export const LICENCE_AGE = 17
export const DRIVE_MISSIONS: readonly Mission[] = [
  side({id: 'drive-car-park', age: 17, giver: 'dad', place: 'home',
    approaches: [a('his-keys', [talk('dad', s('drive-car-park', 'keys')), go('ground')], [{bond: 'dad', n: 1}]), a('the-manual', [get('home', 'paper'), go('ground')], [{flag: 'drive:read-the-book'}])],
    complication: {choices: [{id: 'laugh', effects: [{bond: 'dad', n: 1}, {flag: 'drive:habit', v: 'careful'}]}, {id: 'again-faster', effects: [{flag: 'drive:habit', v: 'bold'}]}]},
    aftermath: [{flag: 'drive:lesson', v: 1}]}),
  side({id: 'drive-the-street', age: 17, giver: 'dad', place: 'home', needs: {has: [done('drive-car-park')]},
    approaches: [a('the-mirror', [talk('dad', s('drive-the-street', 'mirror')), go('kiosk')], [{flag: 'drive:habit', v: 'careful'}]), a('the-long-way', [go('corner'), talk('dad', s('drive-the-street', 'long'))], [{bond: 'dad', n: 1}])],
    complication: {choices: [{id: 'wait-for-the-bus', effects: [{flag: 'drive:habit', v: 'careful'}]}, {id: 'go-round-it', effects: [{flag: 'drive:habit', v: 'bold'}, {rep: 1}]}]},
    aftermath: [{flag: 'drive:lesson', v: 2}]}),
  side({id: 'drive-the-lights', age: 18, giver: 'dad', place: 'home', needs: {has: [done('drive-the-street')]},
    approaches: [a('three-junctions', [go('corner'), go('school'), talk('dad', s('drive-the-lights', 'three'))], [{bond: 'dad', n: 1}]), a('to-the-ground', [talk('dad', s('drive-the-lights', 'ground')), go('ground')], [{rep: 1}])],
    complication: {choices: [{id: 'stop-on-amber', effects: [{flag: 'drive:habit', v: 'careful'}]}, {id: 'make-the-amber', effects: [{flag: 'drive:habit', v: 'bold'}]}]},
    aftermath: [{flag: 'drive:lesson', v: 3}, {bond: 'dad', n: 1}]}),
  side({id: 'drive-the-theory', age: 18, giver: 'neighbour', place: 'home', needs: {has: [done('drive-car-park')]},
    approaches: [a('the-book', [get('kiosk', 'paper'), talk('neighbour', s('drive-the-theory', 'book'))], [{bond: 'neighbour', n: 1}]), a('quiz-me', [talk('mate', s('drive-the-theory', 'quiz')), go('school')], [{bond: 'mate', n: 1}])],
    complication: {choices: [{id: 'learn-the-signs', effects: [{flag: 'drive:theory', v: 'learned'}]}, {id: 'guess-the-rest', effects: [{flag: 'drive:theory', v: 'guessed'}]}]},
    aftermath: [{flag: 'drive:theory:passed'}]}),
  side({id: 'drive-the-test', age: 18, giver: 'dad', place: 'home', needs: {has: [done('drive-the-lights'), done('drive-the-theory')], not: [LICENCE]},
    approaches: [a('dad-drives-you-there', [talk('dad', s('drive-the-test', 'there')), go('station')], [{bond: 'dad', n: 1}]), a('the-bus-there', [go('station'), talk('dad', s('drive-the-test', 'bus'))], [{flag: 'drive:alone'}])],
    // the habit he learned decides the test: careful passes, bold fails the first time (and takes it again)
    complication: {choices: [{id: 'as-dad-taught', effects: [{flag: LICENCE, v: true, when: ['drive:habit', 'careful']}, {flag: 'drive:failed', v: true, when: ['drive:habit', 'bold']}]}, {id: 'show-the-examiner', effects: [{flag: 'drive:failed', v: true}]}]},
    aftermath: [{keep: 'licence', ifFlag: [LICENCE, true]}, {flag: CAR, v: 'dad', when: [LICENCE, true]}]}),
  side({id: 'drive-the-retest', age: 18, giver: 'dad', place: 'home', needs: {has: ['drive:failed'], not: [LICENCE]},
    approaches: [a('one-more-lesson', [talk('dad', s('drive-the-retest', 'lesson')), go('corner')], [{bond: 'dad', n: 1}, {flag: 'drive:habit', v: 'careful'}]), a('on-your-own', [go('station'), talk('dad', s('drive-the-retest', 'alone'))], [{rep: 1}, {flag: 'drive:habit', v: 'careful'}])],
    complication: {choices: [{id: 'slow-and-sure', effects: [{flag: LICENCE, v: true}]}, {id: 'nerves', effects: [{flag: LICENCE, v: true}, {bond: 'dad', n: 1}]}]},
    aftermath: [{keep: 'licence'}, {flag: CAR, v: 'dad'}, {flag: 'drive:failed', v: false}]}),
  side({id: 'drive-own-car', age: 22, giver: 'kiosk', place: 'kiosk', needs: {has: [LICENCE]},
    approaches: [a('the-one-in-the-window', [talk('kiosk', s('drive-own-car', 'window')), go('corner')], [{money: -8}], {money: 8}), a('the-cousins-old-one', [talk('mate', s('drive-own-car', 'cousin')), go('corner')], [{money: -5}, {bond: 'mate', n: 1}], {money: 5})],
    complication: {choices: [{id: 'give-dad-his-keys', effects: [{bond: 'dad', n: 2}]}, {id: 'keep-a-spare', effects: [{flag: 'car:spare-of-dads'}]}]},
    aftermath: [{flag: CAR, v: 'own'}, {keep: 'car-keys'}]}),
]

/* ───────────── the flat ───────────── */
export type FlatKind = 'cheap' | 'average' | 'luxury'
export const FLATS: readonly FlatKind[] = ['cheap', 'average', 'luxury']
export const FLAT = 'flat', OWN_HOME = 'home:own', BEHIND = 'flat:behind'
export const flatFlag = (k: FlatKind) => `flat:${k}`
/** the flat he lives in now, as the street's venue (places/venue.ts FLAT_VENUES), or null while he lives at his parents' */
export function homeVenue(flags: Readonly<Record<string, string | number | boolean>>): 'flat_cheap' | 'flat_average' | 'flat_luxury' | null {
  const k = flags[FLAT]
  return flags[OWN_HOME] && (k === 'cheap' || k === 'average' || k === 'luxury') ? `flat_${k}` : null
}
/** rent a week, and what moving in takes (the deposit; he must also hold the first week's rent), in the life's own money */
export const RENT: Readonly<Record<FlatKind, number>> = {cheap: 1, average: 2, luxury: 4}
export const DEPOSIT: Readonly<Record<FlatKind, number>> = {cheap: 0, average: 4, luxury: 10}
/** the first age he may leave, and the age by which he has */
export const MOVE_FROM = 21, MOVE_BY = 25, MOVE_OUT = 'move-out'

/** what living there does to the rest of his life: who sees him, how the matchday walk goes */
const LIVING: Readonly<Record<FlatKind, Effect[]>> = {
  cheap: [{bond: 'mate', n: 2}, {flag: 'flat:walk', v: 'two-minutes'}],
  average: [{bond: 'dad', n: 1}, {flag: 'flat:walk', v: 'the-bus'}, {flag: 'flat:sunday-lunch'}],
  luxury: [{rep: 2}, {bond: 'mate', n: -1}, {flag: 'flat:walk', v: 'the-drive'}],
}
const into = (k: FlatKind): Effect[] => [{flag: FLAT, v: k}, ...FLATS.map(f => ({flag: flatFlag(f), v: f === k})), {flag: OWN_HOME}, {flag: BEHIND, v: false}, ...(DEPOSIT[k] ? [{money: -DEPOSIT[k]}] : []), ...LIVING[k]]

export const FLAT_MISSIONS: readonly Mission[] = [
  side({id: 'move-out', age: MOVE_FROM, giver: 'dad', place: 'home', needs: {not: [OWN_HOME]},
    approaches: [
      a('the-room-by-the-ground', [go('flat_cheap'), talk('kiosk', s('move-out', 'room'))], into('cheap')),
      a('the-flat-by-the-square', [go('flat_average'), talk('neighbour', s('move-out', 'square'))], into('average'), {money: DEPOSIT.average + RENT.average}),
      a('the-flat-across-town', [go('flat_luxury'), talk('mate', s('move-out', 'across'))], into('luxury'), {money: DEPOSIT.luxury + RENT.luxury}),
    ],
    complication: {choices: [{id: 'take-the-radio', effects: [{flag: 'flat:took', v: 'radio'}, {bond: 'dad', n: -1}]}, {id: 'leave-the-room-as-it-is', effects: [{flag: 'flat:took', v: 'nothing'}, {bond: 'dad', n: 1}]}, {id: 'take-the-poster', effects: [{flag: 'flat:took', v: 'poster'}]}]},
    aftermath: [{keep: 'own-key'}]}),
  side({id: 'move-up-square', age: MOVE_FROM + 1, giver: 'neighbour', place: 'flat_average', needs: {has: [flatFlag('cheap')], not: [BEHIND], money: DEPOSIT.average + RENT.average},
    approaches: [a('take-it', [go('flat_average'), talk('neighbour', s('move-up-square', 'take'))], into('average')), a('take-it-with-a-mate', [talk('mate', s('move-up-square', 'mate')), go('flat_average')], [...into('average'), {money: 2}, {bond: 'mate', n: 1}])],
    aftermath: []}),
  side({id: 'move-up-across', age: MOVE_FROM + 2, giver: 'mate', place: 'flat_luxury', needs: {any: [flatFlag('cheap'), flatFlag('average')], not: [BEHIND], money: DEPOSIT.luxury + RENT.luxury},
    approaches: [a('the-view', [go('flat_luxury'), talk('mate', s('move-up-across', 'view'))], into('luxury')), a('the-quiet', [talk('neighbour', s('move-up-across', 'quiet')), go('flat_luxury')], into('luxury'))],
    aftermath: []}),
  side({id: 'move-down', age: MOVE_FROM, giver: 'kiosk', place: 'kiosk', needs: {has: [BEHIND], not: [flatFlag('cheap')]},
    approaches: [a('the-room-again', [talk('kiosk', s('move-down', 'room')), go('flat_cheap')], into('cheap')), a('the-mates-sofa', [talk('mate', s('move-down', 'sofa')), go('corner')], [...into('cheap'), {bond: 'mate', n: 1}])],
    complication: {choices: [{id: 'tell-dad', effects: [{bond: 'dad', n: 1}]}, {id: 'tell-nobody', effects: [{flag: 'flat:kept-quiet'}]}]},
    aftermath: [{flag: 'flat:came-down'}]}),
]

/** the week turns: the rent is paid from his money, or he falls behind (pure; the director calls it at each new week) */
export function weekRent(st: StoryState): StoryState {
  const k = st.flags[FLAT] as FlatKind | undefined
  if (!k || !(k in RENT)) return st
  const rent = RENT[k]
  if (st.money >= rent) return {...st, money: st.money - rent, flags: {...st.flags, [BEHIND]: false}}
  return {...st, money: 0, flags: {...st.flags, [BEHIND]: true}}
}
/* ───────────── the week's money (owner, 16.12.2026: "economy, work, wages, like real life") ───────────── */
/**
 * A boy's money is his own doing (the papers, the crates, the kiosk shift: the standing work and the chapters). From
 * nineteen he has a job and a WAGE comes every week whether or not he does the extra shift; a trade he has made his own
 * pays more (a career entered +1, trusted +2, held +3: `script/paths.ts`). Out of it go, every week, his place on the
 * terrace (a man pays his own way in), and once he has left home the rent and the bills, and his own car once he has
 * one (insurance and petrol; Dad's costs him nothing). What is left is his: the deposit for a better flat, a car, the
 * collector's shirts in the two shops (`stores.ts`), the chapters that cost.
 * Balance (16.12.2026): at home a young man saves 3 a week; the room by the ground leaves 1; the flat by the square
 * breaks even; the flat across town costs 2 more than a plain wage and is kept only by a man who has made a trade his.
 */
export const WAGE = {young: 4, adult: 5} as const, TICKET_WEEK = 1, BILLS_WEEK = 1, OWN_CAR_WEEK = 1
export const LEDGER = {wage: 'ledger:wage', rent: 'ledger:rent', car: 'ledger:car', out: 'ledger:out'} as const
export function wageOf(st: Pick<StoryState, 'age' | 'done'>): number {
  if (st.age < 19) return 0
  const base = st.age >= 31 ? WAGE.adult : WAGE.young
  const best = pathsOf(st).filter(p => p.kind === 'career').reduce((n, p) => Math.max(n, p.rank === 'held' ? 3 : p.rank === 'trusted' ? 2 : 1), 0)
  return base + best
}
/** the week turns: the wage comes in; the terrace, the bills, the rent and the car go out (a wage week pays its own rent) */
export function weekLedger(st: StoryState): StoryState {
  const wage = wageOf(st), car = st.flags[CAR] === 'own' ? OWN_CAR_WEEK : 0, own = !!st.flags[FLAT]
  const living = (st.age >= 19 ? TICKET_WEEK : 0) + (own ? BILLS_WEEK : 0)
  const paid = weekRent({...st, money: Math.max(0, st.money + wage - living)})
  const k = st.flags[FLAT] as FlatKind | undefined, rent = k && k in RENT ? RENT[k] : 0
  return {...paid, money: Math.max(0, paid.money - car), flags: {...paid.flags, [LEDGER.wage]: wage, [LEDGER.rent]: rent, [LEDGER.car]: car, [LEDGER.out]: living}}
}

/** at 25 a life still in his parents' flat leaves before the next chapter */
export const mustMove = (st: Pick<StoryState, 'age' | 'flags'>): boolean => st.age >= MOVE_BY && !st.flags[OWN_HOME]

export const GROWN_MISSIONS: readonly Mission[] = [...DRIVE_MISSIONS, ...FLAT_MISSIONS]
