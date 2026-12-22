/** Fenerbahçe — the other end of the line. A boy learning to tell a match down a phone to the one who stayed home. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {by, both, t} from './kit'

export const FENERBAHCE: Track = {club: 'fenerbahce', key: 'fen', born: 1978, stations: [
  {n: 'busy-line', year: 1985, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'terrace-echo'], keep: null, flags: ['track:fen:the-name'], fail: 'soft',
    ways: [{id: 'tune', steps: [get('home', 'battery', 2), t('neighbour')], challenge: by('kickoff', 95)}, {id: 'own-up', steps: [t('neighbour'), go('home')]}], choices: ['only-what-i-heard', 'a-guess']},
  {n: 'agreed-ring', year: 1985, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['terrace-echo', 'find-my-people'], keep: 'two-zeros-card', fail: 'none',
    ways: [{id: 'three-sounds', steps: [go('ground'), t('neighbour')]}, {id: 'describe', steps: [t('dad'), go('ground')]}], choices: ['in-sounds', 'in-words']},
  {n: 'side-a', year: 2008, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['terrace-echo', 'fanzine-deadline'], keep: 'the-tape', fail: 'soft',
    ways: [{id: 'cut', steps: [t('kiosk'), t('mate')], challenge: both('kiosk', 'mate')}, {id: 'leave-room', steps: [t('mate'), go('home')]}], choices: ['long-message', 'only-the-whistle']},
  {n: 'breaths', year: 2008, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['penalty-wall', 'terrace-echo'], keep: null, flags: ['track:fen:stayed-on'], fail: 'soft',
    ways: [{id: 'between-kicks', steps: [t('dad'), talk('mate', 'story.s.fen-breaths.between-kicks.mate')], challenge: both('dad', 'mate')}, {id: 'hand-the-line', steps: [go('home'), t('dad')]}], choices: ['quiet', 'describe', 'give-dad-the-line']},
  {n: 'dads-side', year: 2008, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['terrace-echo', 'who-was-there'], keep: 'the-edit', fail: 'none',
    ways: [{id: 'record', steps: [get('kiosk', 'tape'), t('dad')]}, {id: 'neighbours', steps: [t('neighbour'), t('dad')]}], choices: ['the-stand-first', 'the-stand-last']},
  {n: 'unsent', year: 2008, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'any', verbs: ['who-was-there', 'four-journeys'], keep: null, flags: ['track:fen:called-back'], fail: 'none',
    ways: [{id: 'call-now', steps: [go('home'), t('neighbour')]}, {id: 'knock', steps: [go('corner'), t('neighbour')]}], choices: ['on-the-phone', 'in-the-kitchen']},
]}
