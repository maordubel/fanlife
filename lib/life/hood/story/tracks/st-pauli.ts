/** St. Pauli — who holds the sign. From the child who sees only the bottom of the banner to the man who says when it comes down. */
import type {Track} from './types'
import {get, go} from './types'
import {careful, t} from './kit'

export const ST_PAULI: Track = {club: 'st-pauli', key: 'stp', born: 1978, stations: [
  {n: 'backwards', year: 1988, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['print-room', 'banner-crew'], keep: 'cardboard-letter', fail: 'none',
    ways: [{id: 'glue-lines', steps: [go('ground'), get('home', 'glue')]}, {id: 'read-aloud', steps: [t('dad'), get('home', 'paper')]}], choices: ['letter-upside-down', 'straighten-it']},
  {n: 'ink-runs', year: 2005, giver: ['crowd-erez', 'mate'], place: 'pitch', where: 'street', day: 'matchday', verbs: ['print-room', 'fanzine-deadline'], keep: 'smeared-poster', fail: 'soft',
    ways: [{id: 'stencil', steps: [get('kiosk', 'paint'), go('pitch')], challenge: careful(2)}, {id: 'skip-letter', steps: [t('mate'), go('pitch')]}], choices: ['skip-a-letter', 'finish-it']},
  {n: 'low-window', year: 2006, giver: ['asaf', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['banner-crew', 'four-sightlines'], keep: null, flags: ['track:stp:held'], fail: 'soft',
    ways: [{id: 'grips', steps: [get('pitch', 'cloth'), go('ground')], challenge: careful(2)}, {id: 'far-holder', steps: [t('mate'), go('ground')]}], choices: ['lower-it', 'hold-it']},
  {n: 'black-card', year: 2006, giver: ['crowd-erez', 'mate'], place: 'pitch', where: 'street', day: 'any', verbs: ['print-room', 'shirt-rescue'], keep: 'poster-card', fail: 'none',
    ways: [{id: 'cut', steps: [get('home', 'scissors'), go('pitch')]}, {id: 'fold', steps: [t('mate'), go('pitch')]}], choices: ['two-postcards', 'keep-whole']},
  {n: 'next-hands', year: 2024, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['banner-crew', 'tifo-mosaic'], keep: 'card-signed-twice', fail: 'none',
    ways: [{id: 'let-him', steps: [go('ground'), t('mate')]}, {id: 'sign', steps: [get('home', 'paper'), go('ground')]}], choices: ['up-now', 'down-now']},
]}
