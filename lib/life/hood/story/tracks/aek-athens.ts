/** AEK Athens — two sides of a programme. A boyhood European run, and the autumn his daughter counts six results. */
import type {Track} from './types'
import {get, go} from './types'
import {by, t} from './kit'

export const AEK: Track = {club: 'aek-athens', key: 'aek', born: 1970, stations: [
  {n: 'empty-side', year: 1976, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['programme-hunt', 'four-journeys'], keep: 'white-side-programme', fail: 'none',
    ways: [{id: 'pencil', steps: [get('kiosk', 'paper'), go('ground')]}, {id: 'mate', steps: [t('mate'), go('ground')]}], choices: ['give-pencil', 'keep-pencil']},
  {n: 'other-room', year: 1976, giver: ['amit', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'fanzine-deadline'], keep: null, flags: ['track:aek:keeps-score'], fail: 'soft',
    ways: [{id: 'now', steps: [t('mate'), go('home')], challenge: by('tea', 75)}, {id: 'verify', steps: [t('neighbour'), t('mate')]}], choices: ['tell-now', 'wait-for-it']},
  {n: 'leaves-early', year: 1977, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-journeys', 'penalty-wall'], keep: 'signed-programme', fail: 'missed-moment',
    ways: [{id: 'keep-seat', steps: [get('home', 'ticket'), go('ground')], challenge: by('kickoff', 100)}, {id: 'leave-with-him', steps: [t('mate'), go('corner')]}], choices: ['hold-seat', 'walk-out']},
  {n: 'return-it', year: 1977, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['lost-scarf', 'who-was-there'], keep: 'half-programme', fail: 'none',
    ways: [{id: 'fold', steps: [go('ground'), t('mate')]}, {id: 'tear', steps: [t('mate'), go('ground')]}], choices: ['halves', 'whole']},
  {n: 'six-results', year: 2002, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'any', verbs: ['programme-hunt', 'sticker-triangle'], keep: 'six-squares', fail: 'none',
    ways: [{id: 'fold-six', steps: [get('home', 'paper'), t('dad')]}, {id: 'old-programme', steps: [go('kiosk'), get('kiosk', 'paper')]}], choices: ['home-first', 'away-first']},
]}
