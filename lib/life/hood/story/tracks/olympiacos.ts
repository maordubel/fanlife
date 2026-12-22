/** Olympiacos — a ticket folded from four goals. A childhood night kept, and the spring the child takes somebody younger. */
import type {Track} from './types'
import {get, go, talk} from './types'
import {both, t} from './kit'

export const OLYMPIACOS: Track = {club: 'olympiacos', key: 'oly', born: 1977, stations: [
  {n: 'fold', year: 1983, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['programme-hunt', 'ticket-desk'], keep: 'folded-ticket', fail: 'none',
    ways: [{id: 'with-dad', steps: [t('dad'), go('ground')]}, {id: 'kiosk', steps: [get('kiosk', 'ticket'), go('ground')]}], choices: ['book', 'coat', 'give']},
  {n: 'dont-throw', year: 2024, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['lost-scarf', 'who-was-there'], keep: 'cracked-ticket', fail: 'none',
    ways: [{id: 'open-hand', steps: [go('ground'), t('mate')]}, {id: 'old-ticket', steps: [get('home', 'ticket'), go('ground')]}, {id: 'let-him', steps: [t('mate'), go('home')]}], choices: ['wait', 'swap', 'pocket']},
  {n: 'unfold', year: 2024, giver: ['amit', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'four-sightlines'], keep: 'two-scores', fail: 'missed-moment',
    ways: [{id: 'screen', steps: [t('kiosk'), talk('mate', 'story.s.oly-unfold.screen.mate'), go('home')], challenge: both('kiosk', 'mate', [50, 100])}, {id: 'corridor', steps: [t('mate'), go('home')]}, {id: 'phone', steps: [go('corner'), t('mate')]}], choices: ['corridor', 'screen']},
  {n: 'may-slot', year: 2024, giver: ['rachel', 'neighbour'], place: 'home', where: 'home', day: 'any', verbs: ['away-seats', 'who-was-there'], keep: 'calendar-page', fail: 'soft',
    ways: [{id: 'swap-evening', steps: [t('neighbour'), talk('mate', 'story.s.oly-may-slot.swap-evening.mate'), go('home')], challenge: both('neighbour', 'mate')}, {id: 'friend-watch', steps: [go('corner'), t('mate')]}], choices: ['invite-now', 'after-closing']},
  {n: 'hands-up', year: 2024, giver: ['rachel', 'neighbour'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'one-exposure'], keep: 'march-ticket-open', fail: 'none',
    ways: [{id: 'stand', steps: [get('home', 'ticket'), go('ground')]}, {id: 'home', steps: [t('neighbour'), go('home')]}], choices: ['let-him-see', 'describe']},
]}
