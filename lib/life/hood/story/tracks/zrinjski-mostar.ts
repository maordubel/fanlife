/** Zrinjski Mostar — staying for the second half. A boy at the first title; a man who learns why two supporters remember one night differently. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {both, careful, t} from './kit'

export const ZRINJSKI: Track = {club: 'zrinjski-mostar', key: 'zri', born: 1994, stations: [
  {n: 'through-the-window', year: 2005, giver: ['kobi', 'dad'], place: 'home', where: 'street', day: 'any', verbs: ['four-journeys', 'radio-dial'], keep: 'paper-map', fail: 'none',
    ways: [{id: 'map', steps: [go('corner'), go('home')]}, {id: 'ask', steps: [t('dad'), go('home')]}], choices: ['where-he-stopped', 'my-own-answer']},
  {n: 'six-marks', year: 2023, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['terrace-echo', 'who-was-there'], keep: 'two-recordings', fail: 'soft',
    ways: [{id: 'sync', steps: [t('kiosk'), t('mate')], challenge: both('kiosk', 'mate')}, {id: 'voice', steps: [t('mate'), go('home')]}], choices: ['send-first', 'wait-to-be-asked']},
  {n: 'which-cup', year: 2023, giver: ['crowd-erez', 'mate'], place: 'pitch', where: 'street', day: 'any', verbs: ['shirt-rescue', 'banner-crew'], keep: 'patched-banner', fail: 'soft',
    ways: [{id: 'unpick', steps: [get('home', 'cloth'), go('pitch')], challenge: careful(2)}, {id: 'friend-shows', steps: [t('mate'), get('home', 'cloth')]}], choices: ['patch-it', 'turn-the-seam']},
  {n: 'the-coat', year: 2023, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-journeys', 'find-my-people'], keep: 'the-coat', fail: 'missed-moment',
    ways: [{id: 'stay', steps: [t('mate'), go('ground')], challenge: {kind: 'sneak', at: 'ground'}}, {id: 'walk-him', steps: [t('mate'), go('corner')]}, {id: 'radio-outside', steps: [go('corner'), t('kiosk')]}], choices: ['hand-him-the-coat', 'go-with-him']},
  {n: 'two-witnesses', year: 2023, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'any', verbs: ['who-was-there', 'one-exposure'], keep: 'two-sided-postcard', fail: 'none',
    ways: [{id: 'two-sided', steps: [get('home', 'paper'), t('mate')]}, {id: 'a-line-each', steps: [t('mate'), talk('neighbour', 'story.s.zri-two-witnesses.a-line-each.neighbour')]}], choices: ['no-verdict', 'settle-it']},
]}
