/** Raja Casablanca — four postcards. Four nights in ten days in two cities, one family; eight years on, a teenager finds them. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {by, both, t} from './kit'

export const RAJA: Track = {club: 'raja-casablanca', key: 'raj', born: 2007, stations: [
  {n: 'stamp', year: 2013, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['one-exposure', 'who-was-there'], keep: 'first-postcard', fail: 'none',
    ways: [{id: 'stamp', steps: [get('kiosk', 'paper'), go('ground')]}, {id: 'by-hand', steps: [t('mate'), go('ground')]}], choices: ['by-post', 'by-hand']},
  {n: 'empty-bench', year: 2013, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['last-bus', 'away-seats'], keep: 'second-postcard', fail: 'missed-moment',
    ways: [{id: 'stay', steps: [go('ground'), t('dad')], challenge: by('last-bus', 110)}, {id: 'early-bus', steps: [t('neighbour'), go('corner')]}], choices: ['to-the-end', 'leave-early']},
  {n: 'two-sides', year: 2013, giver: ['ofir', 'mate'], place: 'corner', where: 'street', day: 'matchday', verbs: ['find-my-people', 'away-seats'], keep: 'signed-postcard', fail: 'soft',
    ways: [{id: 'relay', steps: [t('kiosk'), talk('neighbour', 'story.s.raj-two-sides.relay.neighbour'), go('corner')], challenge: both('kiosk', 'neighbour')}, {id: 'corner-for-home', steps: [t('mate'), get('kiosk', 'paper')]}], choices: ['a-voice-on-the-phone', 'a-corner-for-home']},
  {n: 'after-a-loss', year: 2013, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'any', verbs: ['who-was-there', 'fanzine-deadline'], keep: 'fourth-postcard', fail: 'none',
    ways: [{id: 'pick-a-moment', steps: [get('home', 'paper'), t('dad')]}, {id: 'let-dad', steps: [t('dad'), go('home')]}], choices: ['his-line-too', 'only-mine']},
  {n: 'changed-hand', year: 2021, giver: ['rachel', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['terrace-echo', 'radio-dial'], keep: 'postcard-two-hands', fail: 'soft',
    ways: [{id: 'record', steps: [t('neighbour'), talk('kiosk', 'story.s.raj-changed-hand.record.kiosk')], challenge: both('neighbour', 'kiosk')}, {id: 'her-choice', steps: [go('home'), t('neighbour')]}], choices: ['her-voice', 'both-voices']},
]}
