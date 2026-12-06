/** Partizan — what the board says. A boy learning when one win is enough and when it is not; in his forties he is the one explaining. */
import type {Track} from './types'
import {get, go} from './types'
import {by, t} from './kit'

export const PARTIZAN: Track = {club: 'partizan-belgrade', key: 'par', born: 1960, stations: [
  {n: 'chalk', year: 1966, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['sticker-triangle', 'fanzine-deadline'], keep: 'chalk', fail: 'soft',
    ways: [{id: 'stones', steps: [get('pitch', 'coin', 3), t('dad')], challenge: by('tea', 100)}, {id: 'ask-dad', steps: [t('dad'), go('ground')]}], choices: ['mark-it-myself', 'mark-it-together']},
  {n: 'empty-side', year: 1966, giver: ['ofir', 'mate'], place: 'school', where: 'street', day: 'any', verbs: ['fanzine-deadline', 'who-was-there'], keep: 'letter', fail: 'none',
    ways: [{id: 'leave-room', steps: [go('school'), t('mate')]}, {id: 'letter', steps: [get('home', 'paper'), t('mate')]}], choices: ['leave-his-word', 'explain-it']},
  {n: 'when-to-cheer', year: 1966, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'fanzine-deadline'], keep: null, flags: ['track:par:two-numbers'], fail: 'soft',
    ways: [{id: 'board', steps: [get('kiosk', 'paper'), t('mate')], challenge: by('dark', 95)}, {id: 'aloud', steps: [t('mate'), go('home')]}], choices: ['say-it', 'mark-it']},
  {n: 'after-the-lead', year: 1966, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['fanzine-deadline', 'who-was-there'], keep: 'board-photo', fail: 'none',
    ways: [{id: 'rub-out', steps: [t('dad'), go('home')]}, {id: 'circle', steps: [get('home', 'paper'), t('dad')]}], choices: ['chalk-back', 'chalk-hidden']},
  {n: 'you-explain', year: 2003, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['penalty-wall', 'fanzine-deadline'], keep: 'closed-board', fail: 'none',
    ways: [{id: 'give-chalk', steps: [go('ground'), t('mate')]}, {id: 'two-columns', steps: [get('home', 'paper'), go('ground')]}], choices: ['stop-correcting', 'keep-correcting']},
]}
