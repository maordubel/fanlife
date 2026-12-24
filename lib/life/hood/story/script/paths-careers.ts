/**
 * LIFE · the hood — the stages of the careers that have no scene of their own in the shooting script, written from the
 * master catalog's progressions (Apprentice `.1` → Trusted `.2` → Responsible `.3`). A career whose stages are scenes
 * (TRAIN, PLAYER, BADGE, INTL, AGENT, BUS …) is mapped in `paths.ts` and gets nothing here.
 * Data only (`paths-model.ts`); the words in `words-paths-careers.ts`.
 */
import {AMIT, ELDER, KEREN, KIOSK, MATE, NEIGHBOUR, UNTIL, bond, get, go, keep, openedBy, sf, t, type PathScene} from './paths-model'
import type {CastWho} from '../../cast'
import type {PersonId, PlaceId} from '../../types'
import type {Effect, StoryStep} from '../types'
import type {QuestId} from '../tracks/types'

type Stage = [id: string, stage: string, age: number, giver: [CastWho, PersonId], place: PlaceId, ways: [string, StoryStep[]][], turn: [string, Effect[]][], after: Effect[], verb: QuestId, act: string | null]
/** a career's own stages: the first opens on the career (or on the scene that is its entry), each after the one before */
const career = (code: string, o: {open?: string[]; first?: string; until?: string}, stages: Stage[]): PathScene[] => stages.map(([id, stage, age, giver, place, ways, turn, after, verb, act], i) => {
  const talkKey = ways.flatMap(([, st]) => st).find(x => x.do === 'talk') as Extract<StoryStep, {do: 'talk'}> | undefined
  const prev = i > 0 ? stages[i - 1]![0] : o.first
  return {
    id, scenes: [`${code}.${stage}`], age, giver, place, open: o.open ?? openedBy(code), ...(prev ? {after: prev} : {}), until: o.until ?? UNTIL.life,
    ways: ways.map(([w, st]) => [w, st] as [string, StoryStep[]]), turn, aftermath: [...after, ...(i === stages.length - 1 ? [sf(code, 'held')] : [])],
    mood: 'slow', verbs: [verb], ...(act && talkKey ? {acts: {[talkKey.say]: act}} : {}),
  } satisfies PathScene
})

export const CAREER_SCENES: readonly PathScene[] = [
  /* JOB02 · academy coach */
  ...career('JOB02', {open: [...openedBy('JOB02'), 'story:done:train-last-sub'], until: UNTIL.midlife}, [
    ['coach-cones', '1', 31, AMIT, 'pitch', [['eye-level', [get('home', 'bag'), t('mate', 'cones')]], ['kneel', [go('pitch'), t('mate', 'kneel')]]],
      [['low', [sf('JOB02', 'drill', 'eye-level')]], ['fast', [sf('JOB02', 'drill', 'quick')]]], [bond('child')], 'first-touch', 'four-sightlines'],
    ['coach-rotate', '2', 32, AMIT, 'pitch', [['the-bibs', [get('home', 'cloth'), t('mate', 'bibs')]], ['the-shy-one', [go('pitch'), t('neighbour', 'shy')]]],
      [['fair', [sf('JOB02', 'minutes', 'fair'), bond('child', 2)]], ['best', [sf('JOB02', 'minutes', 'best')]]], [], 'first-touch', 'three-yeses'],
    ['coach-step-back', '3', 33, AMIT, 'pitch', [['the-touchline', [go('pitch'), t('mate', 'step')]], ['say-nothing', [go('corner'), go('pitch')]]],
      [['let-them', [sf('JOB02', 'final', 'theirs'), {rep: 2}]], ['call-it', [sf('JOB02', 'final', 'called')]]], [keep('coach-whistle')], 'first-touch', null],
  ]),
  /* JOB26 · local club scout (entry: TRAIN.01, the off-ball run) */
  ...career('JOB26', {first: 'train-third-run', until: UNTIL.midlife}, [
    ['scout-bad-day', '2', 25, AMIT, 'pitch', [['the-rain', [get('home', 'paper'), t('mate', 'rain')]], ['the-second-look', [go('pitch'), go('ground')]]],
      [['both-reports', [sf('JOB26', 'looks', 'both')]], ['one-report', [sf('JOB26', 'looks', 'one')]]], [], 'four-sightlines', 'four-sightlines'],
    ['scout-report', '3', 26, NEIGHBOUR, 'school', [['the-table', [go('school'), t('neighbour', 'report')]], ['ask-consent', [t('mate', 'consent'), go('school')]]],
      [['honest', [sf('JOB26', 'report', 'balanced'), {rep: 1}]], ['promise-more', [sf('JOB26', 'report', 'inflated')]]], [keep('scout-notebook')], 'ticket-desk', 'ticket-desk'],
  ]),
  /* JOB04 · radio commentator (entry: PLAYER.02, live in three) */
  ...career('JOB04', {first: 'player-live', until: UNTIL.midlife}, [
    ['radio-clean-channel', '2', 26, NEIGHBOUR, 'ground', [['the-mic', [go('ground'), t('neighbour', 'channel')]], ['the-cable', [get('kiosk', 'battery'), go('ground')]]],
      [['wait-for-it', [sf('JOB04', 'goal', 'waited')]], ['jump', [sf('JOB04', 'goal', 'early')]]], [], 'radio-dial', 'radio-dial'],
    ['radio-late-sub', '3', 27, NEIGHBOUR, 'ground', [['the-board', [go('ground'), t('neighbour', 'sub')]], ['the-clock', [go('pitch'), go('ground')]]],
      [['correct-it', [sf('JOB04', 'call', 'corrected'), {rep: 1}]], ['let-it-go', [sf('JOB04', 'call', 'uncorrected')]]], [keep('headphones')], 'radio-dial', 'touchline-mic'],
  ]),
  /* JOB08 · photographer (entry: PRESS.02, who was cropped out) */
  ...career('JOB08', {first: 'press-cropped', until: UNTIL.life}, [
    ['photo-refusal', '2', 30, MATE, 'ground', [['raise-it', [go('ground'), t('mate', 'refuse')]], ['the-wide-one', [get('kiosk', 'tape'), go('ground')]]],
      [['lower', [sf('JOB08', 'refusal', 'respected'), bond('mate', 2)]], ['shoot', [sf('JOB08', 'refusal', 'ignored'), bond('mate', -2)]]], [], 'one-exposure', 'one-exposure'],
    ['photo-reunion', '3', 31, NEIGHBOUR, 'ground', [['the-family', [go('ground'), t('neighbour', 'reunion')]], ['step-back', [go('corner'), go('ground')]]],
      [['whole', [sf('JOB08', 'frame', 'whole'), keep('reunion-print')]], ['tight', [sf('JOB08', 'frame', 'cropped')]]], [], 'one-exposure', 'one-exposure'],
  ]),
  /* JOB17 · fanzine editor (entry: PRESS.01, seven seconds shorter) */
  ...career('JOB17', {first: 'press-shorter', until: UNTIL.life}, [
    ['fanzine-letter', '2', 29, ELDER, 'school', [['the-letter', [get('kiosk', 'paper'), t('neighbour', 'letter')]], ['the-page', [go('school'), t('mate', 'page')]]],
      [['print-it', [sf('JOB17', 'dissent', 'printed'), {rep: 1}]], ['cut-it', [sf('JOB17', 'dissent', 'cut')]]], [], 'fanzine-deadline', 'fanzine-deadline'],
    ['fanzine-proof', '3', 30, ELDER, 'school', [['show-the-proof', [go('school'), t('mate', 'proof')]], ['the-press', [get('kiosk', 'paper', 2), go('school')]]],
      [['shown', [sf('JOB17', 'proof', 'shown'), bond('mate', 1)]], ['straight-to-press', [sf('JOB17', 'proof', 'unseen')]]], [keep('first-issue')], 'fanzine-deadline', null],
  ]),
  /* JOB27 · supporter documentary producer (entry: PRESS.02) */
  ...career('JOB27', {first: 'press-cropped', until: UNTIL.life}, [
    ['doc-rebuild', '2', 31, ELDER, 'school', [['shoes-and-ticket', [get('home', 'ticket'), t('neighbour', 'rebuild')]], ['room-tone', [go('ground'), go('school')]]],
      [['rebuild', [sf('JOB27', 'cut', 'rebuilt')]], ['blur-it', [sf('JOB27', 'cut', 'used-anyway')]]], [], 'one-exposure', 'kit-detective'],
    ['doc-screening', '3', 32, ELDER, 'school', [['the-screening', [go('school'), t('neighbour', 'screen')]], ['the-chairs', [get('home', 'bag'), go('school')]]],
      [['keep-dispute', [sf('JOB27', 'screen', 'both-memories'), {rep: 2}]], ['smooth-it', [sf('JOB27', 'screen', 'smoothed')]]], [keep('screening-ticket')], 'who-was-there', null],
  ]),
  /* JOB24 · working musician (entry: HOME.04, the encore; then HOME.05) */
  ...career('JOB24', {first: 'home-two-bars', until: UNTIL.life}, [
    ['musician-paid-set', '3', 21, KEREN, 'school', [['the-set', [go('school'), t('neighbour', 'set')]], ['the-credit', [get('kiosk', 'paper'), t('mate', 'credit')]]],
      [['finish-first', [sf('JOB24', 'set', 'finished'), {money: 3}]], ['check-the-score', [sf('JOB24', 'set', 'distracted')]]], [keep('paid-setlist')], 'terrace-echo', null],
  ]),
  /* JOB05 · kit attendant (entry: KIT.03, the practice shirt) */
  ...career('JOB05', {first: 'kit-practice-shirt', until: UNTIL.midlife}, [
    ['kit-dry-top', '2', 20, AMIT, 'ground', [['the-peg', [go('ground'), t('mate', 'peg')]], ['the-hamper', [get('home', 'cloth'), go('ground')]]],
      [['protect', [sf('JOB05', 'top', 'kept'), {rep: 1}]], ['give-way', [sf('JOB05', 'top', 'given')]]], [], 'kit-detective', 'shirt-memory'],
    ['kit-close-the-bag', '3', 21, AMIT, 'ground', [['count-it', [go('ground'), t('mate', 'count')]], ['the-log', [get('kiosk', 'paper'), go('ground')]]],
      [['verified', [sf('JOB05', 'count', 'verified')]], ['short', [sf('JOB05', 'count', 'logged-short'), {rep: 1}]]], [keep('kit-log')], 'kit-detective', 'kit-detective'],
  ]),
  /* JOB06 · stadium steward (entry: HOME.03, the seat that moved) */
  ...career('JOB06', {first: 'home-the-seat', until: UNTIL.life}, [
    ['steward-spots', '2', 23, NEIGHBOUR, 'ground', [['the-corridor', [go('ground'), t('neighbour', 'corridor')]], ['the-sign', [go('pitch'), go('ground')]]],
      [['legal', [sf('JOB06', 'spots', 'clear')]], ['squeeze', [sf('JOB06', 'spots', 'blocked')]]], [], 'four-sightlines', 'four-sightlines'],
    ['steward-escort', '3', 24, NEIGHBOUR, 'ground', [['the-meeting-point', [go('ground'), t('neighbour', 'escort')]], ['the-gate', [go('corner'), go('ground')]]],
      [['walk-them', [sf('JOB06', 'escort', 'walked'), {rep: 2}]], ['point', [sf('JOB06', 'escort', 'pointed'), {rep: -1}]]], [keep('steward-bib')], 'find-my-people', 'concourse-walk'],
  ]),
  /* JOB12 · matchday travel coordinator (LOYAL.03, AWAY.01, then the last rider home) */
  ...career('JOB12', {first: 'away-the-list', until: UNTIL.life}, [
    ['travel-last-rider', '3', 28, MATE, 'corner', [['the-fund', [get('home', 'tin'), t('mate', 'fund')]], ['the-last-stop', [go('corner'), go('home')]]],
      [['home', [sf('JOB12', 'rider', 'home'), {rep: 2}]], ['next-coach', [sf('JOB12', 'rider', 'next-day')]]], [keep('coach-ledger')], 'four-journeys', null],
  ]),
  /* JOB15 · supporter liaison (entry: AWAY.02) */
  ...career('JOB15', {first: 'away-other-table', until: UNTIL.life}, [
    ['liaison-explain', '2', 30, NEIGHBOUR, 'ground', [['both-gates', [go('ground'), t('neighbour', 'gates')]], ['the-notice', [get('kiosk', 'paper'), go('ground')]]],
      [['private', [sf('JOB15', 'complaint', 'protected'), {rep: 1}]], ['name-him', [sf('JOB15', 'complaint', 'exposed')]]], [], 'ticket-desk', 'concourse-walk'],
    ['liaison-verify', '3', 31, NEIGHBOUR, 'ground', [['in-person', [go('ground'), t('neighbour', 'verify')]], ['by-phone', [get('kiosk', 'phonecard'), go('ground')]]],
      [['checked', [sf('JOB15', 'remedy', 'verified'), {rep: 1}]], ['assumed', [sf('JOB15', 'remedy', 'assumed')]]], [keep('liaison-card')], 'find-my-people', null],
  ]),
  /* JOB10 · printmaker and shirt designer (entry: HOME.01, the red wall) */
  ...career('JOB10', {first: 'home-red-wall', until: UNTIL.life}, [
    ['print-line', '2', 24, MATE, 'kiosk', [['the-screen', [get('kiosk', 'paint'), t('mate', 'screen')]], ['the-fabric', [get('home', 'cloth'), go('kiosk')]]],
      [['bold', [sf('JOB10', 'line', 'bold')]], ['fine', [sf('JOB10', 'line', 'fine')]]], [], 'print-room', 'print-room'],
    ['print-cutoff', '3', 25, MATE, 'kiosk', [['the-credit', [go('kiosk'), t('mate', 'credit')]], ['the-drying-rack', [go('home'), go('kiosk')]]],
      [['on-time', [sf('JOB10', 'shirt', 'delivered'), {money: 3}]], ['one-more-pull', [sf('JOB10', 'shirt', 'late')]]], [keep('test-print')], 'print-room', 'print-room'],
  ]),
  /* JOB13 · kiosk proprietor (entry: KIT.01, the bag with a name) */
  ...career('JOB13', {first: 'kit-bag', until: UNTIL.life}, [
    ['kiosk-reserved', '2', 26, KIOSK, 'kiosk', [['two-bags', [go('kiosk'), t('kiosk', 'bags')]], ['the-shelf', [get('kiosk', 'bag', 2), go('kiosk')]]],
      [['refuse', [sf('JOB13', 'packet', 'kept-for-the-kid'), {rep: 1}]], ['sell', [sf('JOB13', 'packet', 'sold'), {money: 2}]]], [], 'kit-detective', 'kit-detective'],
    ['kiosk-till', '3', 27, KIOSK, 'kiosk', [['the-till', [go('kiosk'), t('kiosk', 'till')]], ['lock-up', [go('corner'), go('kiosk')]]],
      [['reconcile', [sf('JOB13', 'till', 'balanced'), keep('kiosk-keys')]], ['tomorrow', [sf('JOB13', 'till', 'tomorrow')]]], [bond('kiosk', 2)], 'late-shift', 'late-shift'],
  ]),
  /* JOB14 · community organiser (HALL.02, CIVIC.01, then the written promise as a staffed shift) */
  ...career('JOB14', {first: 'civic-leaflet', until: UNTIL.life}, [
    ['organiser-shift', '3', 29, NEIGHBOUR, 'school', [['the-rota', [get('kiosk', 'paper'), t('neighbour', 'rota')]], ['ask-her', [go('school'), t('mate', 'ask')]]],
      [['staffed', [sf('JOB14', 'promise', 'staffed'), {rep: 2}]], ['do-it-yourself', [sf('JOB14', 'promise', 'alone')]]], [keep('rota-sheet')], 'late-shift', 'three-yeses'],
  ]),
  /* JOB16 · exhibition curator (entry: DRAW.02, the window) */
  ...career('JOB16', {first: 'draw-the-window', until: UNTIL.life}, [
    ['curator-hanger', '2', 33, ELDER, 'school', [['the-empty-hanger', [go('school'), t('neighbour', 'hanger')]], ['the-donor-note', [get('kiosk', 'paper'), go('school')]]],
      [['story-panel', [sf('JOB16', 'refusal', 'panel')]], ['ask-again', [sf('JOB16', 'refusal', 'pressed')]]], [], 'who-was-there', 'exhibition'],
    ['curator-opening', '3', 34, ELDER, 'school', [['the-credits', [go('school'), t('neighbour', 'credits')]], ['the-loans', [get('home', 'bag'), go('school')]]],
      [['on-time', [sf('JOB16', 'opening', 'on-time'), keep('exhibition-card')]], ['late', [sf('JOB16', 'opening', 'late')]]], [{rep: 1}], 'who-was-there', 'kit-detective'],
  ]),
]
