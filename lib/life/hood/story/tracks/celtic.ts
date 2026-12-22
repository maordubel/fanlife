/** Celtic — who we kept a seat for. The boy of a cup final, who fifteen years later is the one organising the road. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {both, t} from './kit'

export const CELTIC: Track = {club: 'celtic', key: 'cel', born: 1978, stations: [
  {n: 'folding-chair', year: 1988, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['who-was-there', 'one-exposure'], keep: 'album-page', fail: 'none',
    ways: [{id: 'stand-here', steps: [t('dad'), go('ground')]}, {id: 'kiosk', steps: [get('kiosk', 'ticket'), go('ground')]}], choices: ['by-what-i-saw', 'family-page']},
  {n: 'two-names', year: 2002, giver: ['veteran', 'neighbour'], place: 'corner', where: 'away', day: 'matchday', verbs: ['away-seats', 'last-bus'], keep: 'pencil-list', fail: 'soft',
    ways: [{id: 'pair', steps: [t('neighbour'), talk('mate', 'story.s.cel-two-names.pair.mate')], challenge: both('neighbour', 'mate')}, {id: 'promised-seat', steps: [go('corner'), t('neighbour')]}], choices: ['seat-the-late-one', 'keep-the-seat']},
  {n: 'postcard', year: 2003, giver: ['kobi', 'dad'], place: 'corner', where: 'away', day: 'matchday', verbs: ['terrace-echo', 'one-exposure'], keep: 'postcard', fail: 'soft',
    ways: [{id: 'record', steps: [t('kiosk'), talk('dad', 'story.s.cel-postcard.record.dad')], challenge: both('kiosk', 'dad')}, {id: 'mix', steps: [t('mate'), get('kiosk', 'phonecard')]}], choices: ['short', 'whole']},
  {n: 'way-home', year: 2003, giver: ['crowd-limor', 'neighbour'], place: 'corner', where: 'away', day: 'matchday', verbs: ['last-bus', 'find-my-people'], keep: 'album-postcard', fail: 'soft',
    ways: [{id: 'ask-three', steps: [t('neighbour'), talk('mate', 'story.s.cel-way-home.ask-three.mate'), go('corner')], challenge: both('neighbour', 'mate')}, {id: 'address', steps: [t('kiosk'), go('corner')]}], choices: ['wait-with-him', 'give-address']},
]}
