/**
 * Panathinaikos — the goal Dad circled. Born in 1978 (owner, 21.12.2026; rule docs/rules/life-pao-born-1978.md): the
 * spring Dad went all the way is his memory and his drawer, never lived; the boy's own nights run from the circle at
 * seven to the night he is the one somebody calls. The birth year is the pack's timeline (one source, never written here).
 * The new station's walks are paid for inside the track (owner, 20.12.2026: cut walks): the copied circle and the told
 * chair are lived where he already stands.
 */
import timeline from '@/club-packs/panathinaikos/life/timeline.json'
import type {Track} from './types'
import {get, go} from './types'
import {both, by, t} from './kit'

export const PANATHINAIKOS: Track = {club: 'panathinaikos', key: 'pao', born: timeline.birthYear, stations: [
  // 7: an away night on the radio; Dad's own circled page from his youth comes out of the drawer, and the boy starts his
  {n: 'circle', year: 1985, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'fanzine-deadline'], keep: 'circled-note', fail: 'none',
    ways: [{id: 'start-again', steps: [get('home', 'paper'), t('dad')]}, {id: 'copy', steps: [t('dad')]}], choices: ['keep-page', 'throw-it']},
  // 7, the autumn after (chapter 5 of the approved story): an away night, the storm, one radio for the whole building, and
  // the last aerial two roofs away (acts3d/roof.ts)
  {n: 'the-roof', year: 1985, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial'], keep: null, flags: ['story:roof'], fail: 'none', turnAfterGame: true, until: 11,
    ways: [{id: 'ladder', steps: [t('neighbour')]}, {id: 'tape', steps: [get('home', 'tape'), t('mate')]}], choices: ['tell', 'rain']},
  // 9: at the ground with Dad, the night the away defeat is turned round
  {n: 'first-to-see', year: 1987, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'find-my-people'], keep: 'away-note', fail: 'missed-moment',
    lived: {turn: 'gate', end: 'stand'},
    ways: [{id: 'rail', steps: [go('ground'), t('dad')], challenge: by('kickoff', 110)}, {id: 'rows', steps: [get('home', 'paper'), go('ground')]}], choices: ['his-hand', 'whole-page']},
  // 14: an away night round the neighbour's set, and out of the cup
  {n: 'the-chair', year: 1992, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['four-sightlines', 'who-was-there'], keep: null, flags: ['track:pao:chair'], fail: 'none',
    ways: [{id: 'turn', steps: [t('neighbour'), go('home')]}, {id: 'front', steps: [t('neighbour')]}], choices: ['turn-chair', 'tell-him']},
  // 17: Dad's seat, for one night, without Dad (GOLD EXTRA: a new beat on a recorded night, no history changed)
  {n: 'dads-seat', year: 1995, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['ticket-desk', 'find-my-people'], keep: 'dads-card', fail: 'none',
    lived: {turn: 'gate', end: 'home'},
    ways: [{id: 'his-card', steps: [t('dad'), go('ground')]}, {id: 'early', steps: [go('ground')]}], choices: ['his-row', 'with-mates']},
  // 21: across the city to the rival's own ground, with the scarf under a coat (the ground is drawn from the record: rivals/ground.ts)
  {n: 'other-side', year: 1999, giver: ['crowd-noam', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-journeys', 'terrace-echo'], keep: 'far-side-ticket', fail: 'none',
    lived: {turn: 'gate', end: 'stand'},
    ways: [{id: 'with-him', steps: [t('mate'), go('ground')]}, {id: 'alone-early', steps: [go('ground'), t('mate')]}], choices: ['fever', 'one-button']},
  {n: 'first-look', year: 2004, giver: ['crowd-noam', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'find-my-people'], keep: 'cup-final-ticket', fail: 'none',
    lived: {turn: 'gate', end: 'stand'},
    ways: [{id: 'steady', steps: [t('mate'), go('ground')]}, {id: 'front-place', steps: [go('ground'), t('mate')]}], choices: ['hold-on', 'give-place']},
  {n: 'call-me', year: 2008, giver: ['crowd-noam', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'late-shift'], keep: 'his-version', fail: 'soft',
    ways: [{id: 'wait-call', steps: [go('home'), t('mate')]}, {id: 'broadcast', steps: [t('kiosk'), t('mate')], challenge: both('kiosk', 'mate')}], choices: ['tell-him', 'let-him-tell']},
  // 44: the same two, the same coat, the other rival's ground
  {n: 'same-coat', year: 2022, after: 'other-side', giver: ['crowd-noam', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-journeys', 'find-my-people'], keep: 'one-button-coat', fail: 'none',
    lived: {turn: 'gate', end: 'stand'},
    ways: [{id: 'by-train', steps: [t('mate'), go('ground')]}, {id: 'strangers', steps: [go('ground'), t('mate')]}], choices: ['hold-breath', 'leave-open']},
]}
