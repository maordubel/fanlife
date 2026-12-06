/** Panathinaikos — the goal Dad circled. A spring of nights in a boyhood, and the boy grown, making room for somebody younger. */
import type {Track} from './types'
import {get, go} from './types'
import {both, by, t} from './kit'

export const PANATHINAIKOS: Track = {club: 'panathinaikos', key: 'pao', born: 1965, stations: [
  {n: 'circle', year: 1971, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'fanzine-deadline'], keep: 'circled-note', fail: 'none',
    ways: [{id: 'start-again', steps: [get('home', 'paper'), t('dad')]}, {id: 'copy', steps: [t('dad'), go('home')]}], choices: ['keep-page', 'throw-it']},
  {n: 'first-to-see', year: 1971, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'find-my-people'], keep: 'away-note', fail: 'missed-moment',
    ways: [{id: 'rail', steps: [go('ground'), t('dad')], challenge: by('kickoff', 110)}, {id: 'rows', steps: [get('home', 'paper'), go('ground')]}], choices: ['his-hand', 'whole-page']},
  {n: 'the-chair', year: 1971, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['four-sightlines', 'who-was-there'], keep: null, flags: ['track:pao:chair'], fail: 'none',
    ways: [{id: 'turn', steps: [t('neighbour'), go('home')]}, {id: 'front', steps: [go('kiosk'), t('neighbour')]}], choices: ['turn-chair', 'tell-him']},
  {n: 'first-look', year: 2004, giver: ['crowd-noam', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'find-my-people'], keep: 'cup-final-ticket', fail: 'none',
    ways: [{id: 'steady', steps: [t('mate'), go('ground')]}, {id: 'front-place', steps: [go('ground'), t('mate')]}], choices: ['hold-on', 'give-place']},
  {n: 'call-me', year: 2008, giver: ['crowd-noam', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'late-shift'], keep: 'his-version', fail: 'soft',
    ways: [{id: 'wait-call', steps: [go('home'), t('mate')]}, {id: 'broadcast', steps: [t('kiosk'), t('mate')], challenge: both('kiosk', 'mate')}], choices: ['tell-him', 'let-him-tell']},
]}
