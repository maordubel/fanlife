/** Atalanta — three pencil lines. A father's sketch of what he could see, and the page passed on thirty-six years later. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {both, t} from './kit'

export const ATALANTA: Track = {club: 'atalanta', key: 'ata', born: 1978, stations: [
  {n: 'first-page', year: 1988, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'one-exposure'], keep: 'two-drawings', fail: 'none',
    ways: [{id: 'draw', steps: [go('ground'), get('home', 'paper')]}, {id: 'shoulders', steps: [t('dad'), go('ground')]}], choices: ['add-his', 'keep-mine']},
  {n: 'other-city', year: 2020, giver: ['ofir', 'mate'], place: 'corner', where: 'away', day: 'matchday', verbs: ['find-my-people', 'four-journeys'], keep: 'panorama', fail: 'soft',
    ways: [{id: 'platform', steps: [t('kiosk'), go('corner'), t('mate')], challenge: both('kiosk', 'mate')}, {id: 'meeting-point', steps: [get('kiosk', 'paper'), go('corner')]}], choices: ['photo', 'voice']},
  {n: 'the-window', year: 2020, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'terrace-echo'], keep: null, flags: ['track:ata:window'], fail: 'soft',
    ways: [{id: 'whistle', steps: [t('mate'), talk('neighbour', 'story.s.ata-the-window.whistle.neighbour')], challenge: both('mate', 'neighbour')}, {id: 'phone', steps: [go('home'), t('mate')]}], choices: ['talk', 'listen']},
  {n: 'dont-throw', year: 2020, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['lost-scarf', 'fanzine-deadline'], keep: 'creased-page', fail: 'none',
    ways: [{id: 'unfold', steps: [t('mate'), get('home', 'paper')]}, {id: 'sit', steps: [go('pitch'), t('mate')]}], choices: ['give-back', 'paste-in']},
  {n: 'third-drawing', year: 2024, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['one-exposure', 'four-sightlines'], keep: 'third-drawing', fail: 'none',
    ways: [{id: 'three-views', steps: [go('ground'), t('mate')]}, {id: 'cover', steps: [get('home', 'paper'), go('ground')]}], choices: ['child-draws', 'photograph']},
]}
