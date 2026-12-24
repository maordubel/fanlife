/**
 * LIFE · the hood — the EIGHT EARLY BIOGRAPHIES (the owner's master catalog, part I): the habits a childhood and a youth
 * leave, opened by the early choices of OPEN and F01–F12 (each such choice sets `bio:lean:<bio>`). A biography's early
 * beat is a small job of the hood's loop that only a life leaning that way is offered; living it records the biography
 * (`bio:<id>`) and what it opens later (`bio:opens:<career or identity>`), the flags the careers and the identities read.
 *
 * Every path converges: a beat is optional, never on the spine, and a life that lived none still reaches the last away
 * day with Dad. The catalog's ids (`JOB01`, `T15` …) are recorded as written; their words come with the careers.
 */
import type {Mission, StoryState} from '../types'
import type {CastWho} from '../../cast'
import type {PersonId, PlaceId} from '../../types'
import {get, go, talk, sf} from './types'

export type BioId = 'yard' | 'kiosk' | 'crew' | 'maker' | 'hall' | 'music' | 'away' | 'family'
export type Bio = {id: BioId; code: string; age: number; giver: [CastWho, PersonId]; place: PlaceId; opens: readonly string[]}

/** the catalog's eight, in order; `opens` is what each one opens later (careers JOB*, identities T*, routes R-*). Every path of
 *  the catalog has a biography that opens it (owner, 19.12.2026, ledger question 9: "put it in order and make every path openable
 *  logically"): the radio to the music, the kit room to the yard, the steward's seat to the family, the camera and the
 *  fanzine to the maker, the civic roads to the hall, the far roads to the away days, the chronicler to the kiosk's ledger */
export const BIOS: readonly Bio[] = [
  {id: 'yard', code: 'BIO-01', age: 11, giver: ['amit', 'mate'], place: 'pitch', opens: ['T01', 'JOB01', 'JOB03', 'JOB26', 'JOB02', 'JOB23', 'JOB18', 'JOB25', 'JOB05', 'R-STORY']},
  {id: 'kiosk', code: 'BIO-02', age: 11, giver: ['kiosk', 'kiosk'], place: 'kiosk', opens: ['T01', 'JOB09', 'JOB27', 'JOB03', 'JOB18', 'JOB25', 'JOB20', 'JOB13', 'T05', 'T22', 'R-OWNER']},
  {id: 'crew', code: 'BIO-03', age: 16, giver: ['mate', 'mate'], place: 'corner', opens: ['T01', 'JOB07', 'T15', 'JOB18', 'JOB20', 'JOB15', 'JOB03', 'JOB06', 'T11', 'T26', 'R-TER']},
  {id: 'maker', code: 'BIO-04', age: 16, giver: ['mate', 'mate'], place: 'school', opens: ['T01', 'T15', 'JOB10', 'JOB11', 'JOB14', 'JOB20', 'JOB24', 'JOB08', 'JOB16', 'JOB17', 'T14', 'R-CREATE']},
  {id: 'hall', code: 'BIO-05', age: 9, giver: ['efi', 'neighbour'], place: 'school', opens: ['T01', 'JOB14', 'JOB21', 'JOB20', 'JOB09', 'JOB02', 'JOB19', 'T16', 'T19', 'R-COMM']},
  {id: 'music', code: 'BIO-06', age: 17, giver: ['keren', 'neighbour'], place: 'school', opens: ['T01', 'JOB24', 'JOB11', 'JOB27', 'JOB03', 'JOB22', 'JOB04', 'T12', 'T17', 'R-CREATE']},
  {id: 'away', code: 'BIO-07', age: 18, giver: ['mate', 'mate'], place: 'corner', opens: ['T01', 'JOB22', 'JOB12', 'T10', 'JOB15', 'JOB23', 'JOB18', 'T09', 'T21', 'R-ABROAD', 'R-WAY', 'R-DIST']},
  {id: 'family', code: 'BIO-08', age: 17, giver: ['dad', 'dad'], place: 'home', opens: ['T01', 'T04', 'JOB07', 'JOB18', 'T07', 'JOB03', 'T18', 'T02', 'T03', 'T20', 'T23', 'T24', 'T25']},
]
export const leanFlag = (b: BioId) => `bio:lean:${b}`
export const bioFlag = (b: BioId) => `bio:${b}`
export const bioMissionId = (b: BioId) => `bio-${b}`
/** a club-specific founder role (the hall's JOB21) is recorded, and only Hapoel Tel Aviv's own path plays it */
export const opensFlag = (code: string) => `bio:opens:${code}`

/** the biographies this life has lived, in the catalog's order */
export const biosOf = (s: Pick<StoryState, 'flags'>): BioId[] => BIOS.filter(b => !!s.flags[bioFlag(b.id)]).map(b => b.id)
/** the biographies this life leans toward but has not lived yet */
export const leaningsOf = (s: Pick<StoryState, 'flags'>): BioId[] => BIOS.filter(b => !!s.flags[leanFlag(b.id)] && !s.flags[bioFlag(b.id)]).map(b => b.id)
/** everything the lived biographies open later (careers and identities), once each */
export const opensOf = (s: Pick<StoryState, 'flags'>): string[] => [...new Set(BIOS.filter(b => !!s.flags[bioFlag(b.id)]).flatMap(b => b.opens))]

const sw = (id: BioId, k: string) => `story.s.${bioMissionId(id)}.${k}`
/** each beat's two open ways and its turn (the words are `story.m.bio-<id>.*`) */
const BEATS: Readonly<Record<BioId, {ways: [string, ReturnType<typeof go>[]][]; turn: [string, string]}>> = {
  yard: {ways: [['trials', [go('pitch'), talk('mate', sw('yard', 'trials'))]], ['left-foot', [get('home', 'shoes'), go('pitch')]]], turn: ['pass-it', 'take-it-on']},
  kiosk: {ways: [['ledger', [talk('kiosk', sw('kiosk', 'ledger')), go('home')]], ['the-tin', [get('home', 'tin'), talk('kiosk', sw('kiosk', 'tin'))]]], turn: ['note-it', 'trust-him']},
  crew: {ways: [['follow', [talk('mate', sw('crew', 'follow')), go('ground')]], ['hold-back', [go('corner'), go('ground')]]], turn: ['stand-by-it', 'step-back']},
  maker: {ways: [['paint', [get('kiosk', 'paint', 2), go('school')]], ['drum', [talk('mate', sw('maker', 'drum')), go('school')]]], turn: ['fix-the-letter', 'hand-it-on']},
  hall: {ways: [['chairs', [go('school'), talk('neighbour', sw('hall', 'chairs'))]], ['the-ball', [get('home', 'bag'), go('school')]]], turn: ['lock-up', 'stay-late']},
  music: {ways: [['soundcheck', [go('school'), talk('neighbour', sw('music', 'soundcheck'))]], ['teardown', [get('home', 'cloth'), go('school')]]], turn: ['encore', 'pack-down']},
  away: {ways: [['manifest', [talk('mate', sw('away', 'manifest')), go('corner')]], ['the-fare', [get('kiosk', 'coin', 2), go('corner')]]], turn: ['pool-it', 'go-ahead']},
  family: {ways: [['the-step', [talk('dad', sw('family', 'step')), go('ground')]], ['the-table', [go('home'), talk('dad', sw('family', 'table'))]]], turn: ['with-him', 'with-mum']},
}

/** each beat's real act, opened by its step line (`index.ts → actAfterSay`) */
export const BIO_ACTS: Readonly<Record<string, import('./types').ActId>> = {
  [sw('yard', 'trials')]: 'combo-two', [sw('kiosk', 'ledger')]: 'ticket-desk', [sw('kiosk', 'tin')]: 'packet-open', [sw('crew', 'follow')]: 'find-my-people',
  [sw('maker', 'drum')]: 'encore-beat', [sw('hall', 'chairs')]: 'shirt-rescue', [sw('music', 'soundcheck')]: 'terrace-echo', [sw('away', 'manifest')]: 'ticket-desk',
  [sw('family', 'step')]: 'four-sightlines', [sw('family', 'table')]: 'radio-dial',
}

/** the eight beats as small jobs: open only on a life that leans that way, once */
export const BIO_MISSIONS: readonly Mission[] = BIOS.map(b => {
  const beat = BEATS[b.id], id = bioMissionId(b.id)
  return {
    id, kind: 'side', stage: b.age >= 13 ? 'teen' : 'child', age: b.age, giver: b.giver[1], place: b.place, day: 'any',
    // (he folds the hall's chairs after he has found its door; one trial at the yard per life, whichever road reached it first)
    needs: {has: [leanFlag(b.id)], not: [bioFlag(b.id), ...(b.id === 'yard' ? ['story:done:m08-dust-pitch', 'story:done:train-two-names'] : [])]},
    approaches: beat.ways.map(([w, steps]) => ({id: w, steps, effects: [sf(b.code, 'way', w)]})),
    complication: {choices: beat.turn.map(c => ({id: c, effects: [sf(b.code, 'turn', c)]}))},
    converge: talk(b.giver[1], sw(b.id, 'end')),
    aftermath: [{flag: bioFlag(b.id), v: b.code}, ...b.opens.map(o => ({flag: opensFlag(o)})), {bond: b.giver[1], n: 1}],
    template: null, episode: null, fail: {kind: 'none', words: ''},
  } satisfies Mission
})
