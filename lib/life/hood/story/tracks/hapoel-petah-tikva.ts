/** Hapoel Petah Tikva — the child who knows the scorer. One summer: a radio on the floor, a final, two lines in the paper, an away night and a home one. */
import type {Track} from './types'
import {get, go} from './types'
import {by, t} from './kit'

export const PETAH_TIKVA: Track = {club: 'hapoel-petah-tikva', key: 'hpt', born: 1986, stations: [
  {n: 'scarf', year: 1992, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'lost-scarf'], keep: 'scarf-thread', fail: 'none',
    ways: [{id: 'tune', steps: [get('home', 'scarf'), t('dad')], challenge: {kind: 'play', skill: 'tune', at: 'home'}}, {id: 'mum', steps: [go('home'), t('dad')].map(st => st.do === 'talk' ? {...st, say: 'story.s.hpt-scarf.mum'} : st)}], choices: ['lower', 'chair', 'mum']},
  {n: 'final', year: 1992, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-sightlines', 'find-my-people'], keep: 'final-stub', fail: 'soft',
    ways: [{id: 'tickets', steps: [get('home', 'ticket'), go('ground')], challenge: by('gates', 110)}, {id: 'low-kid', steps: [t('mate'), go('ground')]}], choices: ['straighten', 'keep-it']},
  {n: 'clippings', year: 1992, giver: ['amit', 'mate'], place: 'home', where: 'home', day: 'any', verbs: ['fanzine-deadline', 'programme-hunt'], keep: 'paired-clippings', fail: 'none',
    ways: [{id: 'match-two', steps: [get('kiosk', 'paper', 2), t('mate')], challenge: {kind: 'find'}}, {id: 'ask-dad', steps: [t('dad'), get('home', 'scissors')]}], choices: ['paste-one', 'letter']},
  {n: 'rotterdam', year: 1992, giver: ['ofir', 'mate'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial', 'fanzine-deadline'], keep: 'blank-note', fail: 'none',
    ways: [{id: 'wait', steps: [go('kiosk'), t('kiosk')]}, {id: 'promise', steps: [t('mate'), go('home')]}], choices: ['blank-note', 'wait-on']},
  {n: 'but-we-won', year: 1992, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['four-journeys', 'four-sightlines'], keep: 'home-leg-ticket', fail: 'soft',
    ways: [{id: 'lead', steps: [go('corner'), go('ground')], challenge: by('kickoff', 120)}, {id: 'with-friend', steps: [t('mate'), go('ground')]}], choices: ['tiptoe', 'stay-low']},
]}
