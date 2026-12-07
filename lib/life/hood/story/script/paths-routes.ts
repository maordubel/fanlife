/**
 * LIFE · the hood — the CONDITIONAL MID-LIFE ROUTES (master catalog part IV): R-REG, R-TER, R-WAY, R-CREATE, R-STORY,
 * R-COMM, R-ABROAD, R-DIST, R-OWNER, every scene of each as the screenplay lists them (R-TER plays S5 before S3).
 * A route is opened by earlier choices (a route fork, a biography, a scene); it is a side road that ends where it began,
 * in the street, and the written life goes on to the last away day with Dad. Persistent effects follow the screenplay
 * in our own namespace (`script:<route>:<what>`); its "heart" is reputation, its coins are pocket money.
 */
import {DAD, ELDER, MATE, NEIGHBOUR, UNTIL, bond, get, go, keep, leans, openedBy, sf, t, type PathScene} from './paths-model'
import type {CastWho} from '../../cast'
import type {PersonId, PlaceId} from '../../types'
import type {Effect, StoryStep} from '../types'
import type {QuestId} from '../tracks/types'

type R = {code: string; age: number; open?: string[]; until: string; scenes: [string, [CastWho, PersonId], PlaceId, [string, StoryStep[]][], [string, Effect[]][], Effect[], QuestId, string | null][]}

const route = (r: R): PathScene[] => r.scenes.map(([s, giver, place, ways, turn, after, verb, act], i) => {
  const id = `${r.code.toLowerCase()}-${s.toLowerCase()}`, prev = i > 0 ? `${r.code.toLowerCase()}-${r.scenes[i - 1]![0].toLowerCase()}` : undefined
  const talkKey = ways.flatMap(([, st]) => st).find(x => x.do === 'talk') as Extract<StoryStep, {do: 'talk'}> | undefined
  return {
    id, scenes: [`${r.code}-${s}`], age: r.age + i, giver, place, ...(prev ? {after: prev} : {open: r.open}), until: r.until,
    ways: ways.map(([w, st]) => [w, st] as [string, StoryStep[]]), turn, aftermath: [...after, ...(i === r.scenes.length - 1 ? [sf(r.code, 'lived')] : [])],
    mood: verb === 'four-journeys' || verb === 'banner-crew' ? 'fast' : 'slow', verbs: [verb], ...(act && talkKey ? {acts: {[talkKey.say]: act}} : {}),
  } satisfies PathScene
})
const rep = (n = 1): Effect => ({rep: n}), coins = (n: number): Effect => ({money: n})

export const ROUTE_SCENES: readonly PathScene[] = [
  /* R-REG · a fan without a role: nobody gave you a job; they saved you a seat anyway */
  ...route({code: 'R-REG', age: 22, until: UNTIL.life, scenes: [
    ['S1', MATE, 'ground', [['on-time', [go('ground'), t('mate', 'saved')]], ['the-flask', [get('kiosk', 'bottle'), go('ground')]]],
      [['joke', [sf('R-REG', 'usual', 'joke'), bond('mate', 3), rep()]], ['move', [sf('R-REG', 'usual', 'moved'), bond('mate', 2)]], ['part', [sf('R-REG', 'usual', 'part')]]], [], 'four-journeys', null],
    ['S2', MATE, 'corner', [['argue', [go('corner'), t('mate', 'argue')]], ['the-thing', [get('home', 'ticket'), t('mate', 'thing')]]],
      [['argue', [sf('R-REG', 'memory', 'played'), bond('mate', 3)]], ['thing', [sf('R-REG', 'memory', 'thing'), bond('mate', 2)]], ['invent', [sf('R-REG', 'memory', 'invented'), rep(), bond('mate', 3)]]], [], 'who-was-there', 'who-was-there'],
    ['S3', MATE, 'corner', [['the-board', [go('corner'), t('mate', 'board')]], ['walk-with-him', [go('pitch'), go('corner')]]],
      [['decline', [sf('R-REG', 'ask', 'declined-came'), bond('mate', 3)]], ['today', [sf('R-REG', 'ask', 'today'), rep()]], ['other', [sf('R-REG', 'ask', 'other'), bond('mate', 2)]]], [], 'four-journeys', null],
    ['S4', MATE, 'ground', [['the-flag', [go('ground'), t('mate', 'flag')]], ['bring-someone', [t('neighbour', 'bring'), go('ground')]]],
      [['keep', [sf('R-REG', 'end', 'kept'), bond('mate', 3), rep(2)]], ['new', [sf('R-REG', 'end', 'new'), rep()]], ['add', [sf('R-REG', 'end', 'added'), bond('child', 2), rep()]]], [keep('the-usual')], 'four-journeys', null],
  ]}),
  /* R-TER · the terrace: somebody noticed what your hands do */
  ...route({code: 'R-TER', age: 26, open: ['story:route:ultras', ...leans('crew', 'maker'), ...openedBy('R-TER', 'T11', 'T15')], until: UNTIL.life, scenes: [
    ['S1', ELDER, 'pitch', [['the-cloth', [get('home', 'cloth'), t('neighbour', 'edge')]], ['the-meeting', [go('school'), go('pitch')]]],
      [['hands', [sf('R-TER', 'role', 'hands'), bond('mate', 3)]], ['organise', [sf('R-TER', 'role', 'organise'), bond('neighbour', 2), rep()]], ['crowd', [sf('R-TER', 'role', 'crowd'), rep()]]], [], 'banner-crew', 'banner-crew'],
    ['S2', ELDER, 'pitch', [['the-cans', [get('kiosk', 'paint'), t('neighbour', 'stroke')]], ['ask-the-team', [t('mate', 'team'), go('pitch')]]],
      [['fix', [sf('R-TER', 'mistake', 'fixed'), sf('R-TER', 'stroke', 'fixed'), bond('neighbour', 3)]], ['stay', [sf('R-TER', 'mistake', 'kept'), sf('R-TER', 'stroke', 'kept'), bond('mate', 3), rep()]], ['hand', [sf('R-TER', 'mistake', 'handed'), sf('R-TER', 'stroke', 'handed'), bond('mate', 3)]]], [], 'print-room', 'print-room'],
    ['S5', ELDER, 'corner', [['the-lane', [go('corner'), t('neighbour', 'lane')]], ['the-long-way', [go('school'), go('corner')]]],
      [['go', [sf('R-TER', 'raid', 'go'), rep(2)]], ['lookout', [sf('R-TER', 'raid', 'lookout'), bond('neighbour', 3)]], ['declined', [sf('R-TER', 'raid', 'declined'), rep()]]], [], 'banner-crew', null],
    ['S3', ELDER, 'ground', [['roll-it', [get('home', 'cloth'), t('neighbour', 'tangle')]], ['carry-it-in', [go('ground'), t('mate', 'carry')]]],
      [['handle', [sf('R-TER', 'night', 'handled'), bond('neighbour', 3)]], ['pass', [sf('R-TER', 'night', 'passed'), bond('mate', 2), rep()]], ['smaller', [sf('R-TER', 'night', 'smaller'), rep(2), bond('mate', 2)]]], [], 'banner-crew', 'banner-crew'],
    ['S4', NEIGHBOUR, 'ground', [['the-tunnel', [go('ground'), t('neighbour', 'started')]], ['the-sign', [get('kiosk', 'paint'), go('ground')]]],
      [['join', [sf('R-TER', 'next', 'joined'), bond('child', 3), rep()]], ['another', [sf('R-TER', 'next', 'another'), bond('child', 1), rep()]], ['leave', [sf('R-TER', 'next', 'left'), bond('child', 2)]]], [keep('banner-offcut')], 'banner-crew', null],
  ]}),
  /* R-WAY · the road: you are the one who knows which bus */
  ...route({code: 'R-WAY', age: 26, open: ['story:route:away', ...leans('away'), ...openedBy('R-WAY', 'JOB12', 'T09')], until: UNTIL.life, scenes: [
    ['S1', MATE, 'corner', [['the-board', [go('corner'), t('mate', 'seats')]], ['the-fund', [get('home', 'tin'), go('corner')]]],
      [['group', [sf('R-WAY', 'role', 'organiser'), bond('mate', 2), coins(-2)]], ['rider', [sf('R-WAY', 'role', 'rider'), bond('mate', 3)]], ['stay', [sf('R-WAY', 'role', 'stayed'), rep(), bond('mate', 1)]]], [], 'four-journeys', 'four-journeys'],
    ['S2', NEIGHBOUR, 'corner', [['the-stop', [go('corner'), t('neighbour', 'list')]], ['count-again', [get('kiosk', 'paper'), go('corner')]]],
      [['alt', [sf('R-WAY', 'late', 'alternative'), coins(-3), bond('neighbour', 3)]], ['guard', [sf('R-WAY', 'late', 'kept-list'), bond('neighbour', 1), rep()]], ['yield', [sf('R-WAY', 'late', 'yielded'), rep(2), bond('neighbour', 3)]]], [], 'four-journeys', null],
    ['S3', MATE, 'corner', [['the-sign', [go('pitch'), t('mate', 'delay')]], ['the-phone', [get('kiosk', 'phonecard'), go('corner')]]],
      [['go', [sf('R-WAY', 'delay', 'continued')]], ['watch', [sf('R-WAY', 'delay', 'watched'), rep(), bond('mate', 2)]], ['cancel', [sf('R-WAY', 'delay', 'cancelled'), rep(2), bond('mate', 3)]]], [], 'four-journeys', 'four-journeys'],
    ['S4', MATE, 'corner', [['sit-down', [go('corner'), t('mate', 'sit')]], ['the-last-check', [get('kiosk', 'paper'), go('corner')]]],
      [['lead', [sf('R-WAY', 'next', 'trusted'), bond('mate', 3), rep()]], ['share', [sf('R-WAY', 'next', 'shared'), bond('mate', 2), rep()]], ['rider', [sf('R-WAY', 'next', 'passenger'), rep()]]], [keep('road-map')], 'four-journeys', null],
  ]}),
  /* R-CREATE · the maker: what you make in a drawer is yours, in daylight it is everyone's */
  ...route({code: 'R-CREATE', age: 26, open: [...leans('maker', 'music'), ...openedBy('R-CREATE', 'JOB10', 'JOB24', 'T17')], until: UNTIL.life, scenes: [
    ['S1', MATE, 'home', [['the-desk', [go('home'), t('mate', 'sketch')]], ['the-drawer', [get('home', 'paper'), go('home')]]],
      [['crew', [sf('R-CREATE', 'shown', 'group'), bond('mate', 2), rep()]], ['one', [sf('R-CREATE', 'shown', 'one'), bond('mate', 3)]], ['keep', [sf('R-CREATE', 'shown', 'kept'), rep()]]], [], 'terrace-echo', null],
    ['S2', MATE, 'school', [['the-wall', [go('school'), t('mate', 'theirs')]], ['listen-first', [go('pitch'), go('school')]]],
      [['theirs', [sf('R-CREATE', 'version', 'theirs'), bond('mate', 3), rep()]], ['both', [sf('R-CREATE', 'version', 'both'), rep(2)]], ['stop', [sf('R-CREATE', 'version', 'withdrawn'), bond('mate', -2), rep()]]], [], 'terrace-echo', null],
    ['S3', ELDER, 'school', [['the-board', [go('school'), t('neighbour', 'evening')]], ['the-partner', [t('mate', 'partner'), go('school')]]],
      [['finish', [sf('R-CREATE', 'eve', 'finished'), rep()]], ['raw', [sf('R-CREATE', 'eve', 'raw'), rep(2)]], ['partner', [sf('R-CREATE', 'eve', 'partner'), bond('mate', 3)]]], [], 'print-room', 'print-room'],
    ['S4', NEIGHBOUR, 'ground', [['the-terrace', [go('ground'), t('neighbour', 'singing')]], ['the-pitch-side', [go('pitch'), go('ground')]]],
      [['listen', [sf('R-CREATE', 'heard', 'quiet'), rep(2)]], ['tell', [sf('R-CREATE', 'heard', 'told'), bond('child', 2), rep()]], ['give', [sf('R-CREATE', 'heard', 'gave'), bond('child', 3), rep()]]], [keep('the-tune')], 'terrace-echo', null],
  ]}),
  /* R-STORY · the storyteller: you were always the one who asked */
  ...route({code: 'R-STORY', age: 27, open: [...leans('kiosk'), ...openedBy('R-STORY', 'JOB03', 'JOB27', 'JOB08', 'T05')], until: UNTIL.life, scenes: [
    ['S1', MATE, 'home', [['the-table', [go('home'), t('mate', 'how')]], ['the-sources', [get('kiosk', 'paper', 2), go('home')]]],
      [['memory', [sf('R-STORY', 'telling', 'memory'), rep(2)]], ['facts', [sf('R-STORY', 'telling', 'facts'), bond('mate', 1)]], ['spoken', [sf('R-STORY', 'telling', 'spoken'), bond('mate', 3)]]], [], 'fanzine-deadline', 'fanzine-deadline'],
    ['S2', ELDER, 'corner', [['the-stop', [go('corner'), t('neighbour', 'detail')]], ['the-anchor', [get('kiosk', 'paper'), t('neighbour', 'anchor')]]],
      [['both', [sf('R-STORY', 'detail', 'two-angles'), bond('neighbour', 2), rep()]], ['check', [sf('R-STORY', 'detail', 'checked'), sf('R-STORY', 'source', 'marked')]], ['leave', [sf('R-STORY', 'detail', 'left-talking'), bond('neighbour', 3)]]], [], 'ticket-desk', 'ticket-desk'],
    ['S3', MATE, 'ground', [['the-frame', [go('ground'), t('mate', 'frame')]], ['ask-someone', [t('neighbour', 'ask'), go('ground')]]],
      [['shoot', [sf('R-STORY', 'frame', 'took'), sf('R-STORY', 'picture', 'kept'), rep()]], ['lower', [sf('R-STORY', 'frame', 'put-down'), bond('mate', 3), rep(2)]], ['ask', [sf('R-STORY', 'frame', 'asked'), sf('R-STORY', 'picture', 'shared'), bond('mate', 2)]]], [], 'one-exposure', 'one-exposure'],
    ['S4', NEIGHBOUR, 'home', [['the-kitchen', [go('home'), t('neighbour', 'tells')]], ['the-tape', [get('kiosk', 'tape'), go('home')]]],
      [['famous', [sf('R-STORY', 'told', 'known-night'), sf('R-STORY', 'public', 'yes'), rep()]], ['ordinary', [sf('R-STORY', 'told', 'ordinary-day'), sf('R-STORY', 'public', 'yes'), rep(2), bond('neighbour', 2)]], ['private', [sf('R-STORY', 'told', 'private'), sf('R-STORY', 'public', 'no'), rep()]]], [keep('the-telling')], 'who-was-there', null],
  ]}),
  /* R-COMM · the community: somebody has to open the door */
  ...route({code: 'R-COMM', age: 26, open: ['story:route:member', ...leans('hall'), ...openedBy('R-COMM', 'JOB14', 'T16')], until: UNTIL.life, scenes: [
    ['S1', ELDER, 'school', [['the-board', [go('school'), t('neighbour', 'open')]], ['the-tin', [get('home', 'tin'), go('school')]]],
      [['key', [sf('R-COMM', 'opening', 'key'), sf('R-COMM', 'key', 'borrowed'), bond('neighbour', 2), rep()]], ['help', [sf('R-COMM', 'opening', 'helper'), bond('neighbour', 1)]], ['friend', [sf('R-COMM', 'opening', 'friend'), bond('neighbour', 3)]]], [], 'late-shift', 'late-shift'],
    ['S2', NEIGHBOUR, 'school', [['the-table', [go('school'), t('neighbour', 'room')]], ['more-chairs', [get('home', 'bag'), go('school')]]],
      [['grow', [sf('R-COMM', 'room', 'grew'), bond('child', 2)]], ['small', [sf('R-COMM', 'room', 'two-evenings'), rep()]], ['proposal', [sf('R-COMM', 'room', 'proposed'), sf('R-COMM', 'voice', 'given'), bond('child', 3)]]], [], 'who-was-there', 'who-was-there'],
    ['S3', MATE, 'school', [['open-the-tin', [get('home', 'tin'), t('mate', 'tin')]], ['ask-them-all', [go('school'), go('kiosk')]]],
      [['agreed', [sf('R-COMM', 'tin', 'as-agreed'), bond('mate', 1)]], ['ask', [sf('R-COMM', 'tin', 'asked'), sf('R-COMM', 'voice', 'asked-all'), bond('mate', 2)]], ['own', [sf('R-COMM', 'tin', 'own-pocket'), coins(-3), rep(2)]]], [], 'ticket-desk', 'ticket-desk'],
    ['S4', MATE, 'school', [['the-window', [go('school'), t('mate', 'window')]], ['walk-past', [go('corner'), go('school')]]],
      [['guest', [sf('R-COMM', 'after', 'guest'), bond('mate', 2), rep()]], ['share', [sf('R-COMM', 'after', 'shared'), bond('mate', 3)]], ['return', [sf('R-COMM', 'after', 'returned'), sf('R-COMM', 'key', 'handed-back'), rep(2)]]], [keep('lent-key')], 'who-was-there', null],
  ]}),
  /* R-ABROAD · across the water: a case, a door that closes behind you, another clock on the wall */
  ...route({code: 'R-ABROAD', age: 29, open: ['story:route:far', ...openedBy('R-ABROAD', 'T21')], until: UNTIL.thirties, scenes: [
    ['S1', MATE, 'home', [['the-case', [get('home', 'bag'), t('mate', 'case')]], ['the-box', [go('home'), t('mate', 'box')]]],
      [['take', [sf('R-ABROAD', 'case', 'took'), sf('R-ABROAD', 'item', 'abroad'), rep()]], ['leave', [sf('R-ABROAD', 'case', 'lent'), sf('R-ABROAD', 'item', 'with-friend'), bond('mate', 3)]], ['empty', [sf('R-ABROAD', 'case', 'none'), rep(2)]]], [], 'who-was-there', 'who-was-there'],
    ['S2', NEIGHBOUR, 'home', [['the-laptop', [go('home'), t('neighbour', 'hour')]], ['the-local-bar', [go('kiosk'), go('home')]]],
      [['watch', [sf('R-ABROAD', 'hour', 'local-gathering'), bond('neighbour', 2)]], ['brief', [sf('R-ABROAD', 'hour', 'brief-contact'), bond('mate', 2)]], ['late', [sf('R-ABROAD', 'hour', 'later-update'), rep(), bond('mate', 1)]]], [], 'four-journeys', null],
    ['S3', DAD, 'home', [['the-table', [go('home'), t('dad', 'table')]], ['the-old-crowd', [t('mate', 'crowd'), go('home')]]],
      [['family', [sf('R-ABROAD', 'visit', 'family'), bond('dad', 3), rep()]], ['friends', [sf('R-ABROAD', 'visit', 'friends'), bond('mate', 3)]], ['both', [sf('R-ABROAD', 'visit', 'joint'), rep()]]], [], 'who-was-there', null],
    ['S4', DAD, 'home', [['the-banner', [go('home'), t('dad', 'yours')]], ['a-match-there', [get('kiosk', 'ticket'), go('home')]]],
      [['life', [sf('R-ABROAD', 'welcome', 'showed-life'), rep(2), bond('dad', 2)]], ['game', [sf('R-ABROAD', 'welcome', 'went-out'), coins(-3), bond('dad', 3)]], ['stay', [sf('R-ABROAD', 'welcome', 'stayed-in'), bond('dad', 2), rep()]]], [keep('two-clocks')], 'who-was-there', null],
  ]}),
  /* R-DIST · distance and return: you said you wanted less; nobody called it a punishment */
  ...route({code: 'R-DIST', age: 41, open: ['story:mate-drifted', ...openedBy('R-DIST', 'T03', 'T23')], until: UNTIL.life, scenes: [
    ['S1', MATE, 'corner', [['the-stop', [go('corner'), t('mate', 'saturday')]], ['a-short-walk', [go('pitch'), go('corner')]]],
      [['slow', [sf('R-DIST', 'pace', 'slower'), bond('mate', 2)]], ['pause', [sf('R-DIST', 'pace', 'pause'), rep()]], ['open', [sf('R-DIST', 'pace', 'undecided'), rep(2)]]], [], 'four-journeys', 'four-journeys'],
    ['S2', NEIGHBOUR, 'kiosk', [['the-crates', [go('kiosk'), t('neighbour', 'meantime')]], ['the-old-box', [get('home', 'tin'), go('kiosk')]]],
      [['finish', [sf('R-DIST', 'meantime', 'finished-thing'), rep(2)]], ['people', [sf('R-DIST', 'meantime', 'with-people'), bond('neighbour', 3), rep()]], ['box', [sf('R-DIST', 'meantime', 'old-box'), rep(2)]]], [], 'who-was-there', 'who-was-there'],
    ['S3', MATE, 'home', [['his-table', [go('home'), t('mate', 'eat')]], ['bring-something', [get('kiosk', 'sandwich'), go('home')]]],
      [['dinner', [sf('R-DIST', 'dinner', 'dinner-only'), bond('mate', 3)]], ['night', [sf('R-DIST', 'dinner', 'match-evening'), sf('R-DIST', 'return', 'gradual'), bond('mate', 2), rep()]], ['decline', [sf('R-DIST', 'dinner', 'declined'), sf('R-DIST', 'return', 'none'), rep()]]], [], 'who-was-there', null],
    ['S4', NEIGHBOUR, 'ground', [['the-board', [go('ground'), t('neighbour', 'now')]], ['the-gate', [go('corner'), go('ground')]]],
      [['plain', [sf('R-DIST', 'now', 'plain-fan'), rep(2)]], ['new', [sf('R-DIST', 'now', 'new-role'), bond('neighbour', 3)]], ['far', [sf('R-DIST', 'now', 'at-distance'), rep()]]], [keep('what-stayed')], 'four-journeys', null],
  ]}),
  /* R-OWNER · ownership in an alternate history: drawn in pencil, kept apart from the archive, never a real result */
  ...route({code: 'R-OWNER', age: 28, open: ['script:BUS.04:viable', ...openedBy('R-OWNER', 'JOB20')], until: UNTIL.midlife, scenes: [
    ['S1', ELDER, 'corner', [['the-window', [go('corner'), t('neighbour', 'pencil')]], ['the-ledger', [get('home', 'paper'), go('corner')]]],
      [['enter', [sf('R-OWNER', 'branch', 'entered'), sf('R-OWNER', 'what-if', 'yes'), rep()]], ['supporter', [sf('R-OWNER', 'branch', 'supporter-business'), sf('R-OWNER', 'what-if', 'no'), coins(1)]], ['decline', [sf('R-OWNER', 'branch', 'declined'), sf('R-OWNER', 'what-if', 'no'), rep(2)]]], [], 'four-journeys', 'four-journeys'],
    ['S2', MATE, 'kiosk', [['the-tools', [go('kiosk'), t('mate', 'team')]], ['the-partner', [t('kiosk', 'partner'), go('kiosk')]]],
      [['budget', [sf('R-OWNER', 'team', 'own-budget'), coins(-3), bond('mate', 2)]], ['partner', [sf('R-OWNER', 'team', 'partner'), bond('mate', 3), rep()]], ['stop', [sf('R-OWNER', 'team', 'stopped'), rep(2)]]], [], 'ticket-desk', null],
    ['S3', MATE, 'corner', [['the-crates', [get('kiosk', 'bag', 2), t('mate', 'monday')]], ['the-shutter', [go('kiosk'), go('corner')]]],
      [['service', [sf('R-OWNER', 'monday', 'service'), coins(-4), rep(2)]], ['reserve', [sf('R-OWNER', 'monday', 'reserve'), coins(2)]], ['delegate', [sf('R-OWNER', 'monday', 'delegated'), bond('mate', 1)]]], [], 'four-journeys', 'who-was-there'],
    ['S4', MATE, 'home', [['the-wardrobe', [go('home'), t('mate', 'evening')]], ['the-office', [go('kiosk'), go('home')]]],
      [['go', [sf('R-OWNER', 'evening', 'went'), bond('mate', 3), rep(2)]], ['later', [sf('R-OWNER', 'evening', 'postponed'), sf('R-OWNER', 'cost', 'personal'), bond('mate', -1), coins(2)]], ['exit', [sf('R-OWNER', 'evening', 'left-the-branch'), sf('R-OWNER', 'what-if', 'closed'), rep(2), bond('mate', 2)]]], [keep('what-if-ledger')], 'four-journeys', null],
  ]}),
]
