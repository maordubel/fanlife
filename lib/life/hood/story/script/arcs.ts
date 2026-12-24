/**
 * LIFE · the hood — THE OPTIONAL ARCS of the GOLD bible (file 06, Part III, A–F), as chapters of the loop: each beat is
 * a chapter offered once the life has reached it (its age, and the chapter before it), played as its own act
 * (`acts/arcs.ts`), elective and never failed. Data only and club-agnostic; words in `words-arcs.ts`.
 *   A · the terrace crew: the raid you slip or refuse (F09), the drum's tempo (F15)
 *   B · the academy: hurt at the trials, he commentates his friend's debut from the press box (F17)
 *   C · the civic hall: the personal guarantee (F21), the crest and the sixteen shirts (F22)
 *   D · stadium duty: the lost child in the concourse, then the kiosk after the shift
 *   E · community to board: leaflets, the objection ledger, tomorrow's shift confirmed
 *   F · the collector: the street tournament's combination, the exhibition with its givers' names (F32 remembers)
 */
import type {Chapter, ScriptChoice, ScriptWay} from './types'
import {go, sf, talk} from './types'

const s = (id: string, k: string) => `story.s.${id}.${k}`
const w = (id: string, steps: ScriptWay['steps'], fx: ScriptWay['fx'] = []): ScriptWay => ({id, steps, fx})
const c = (id: string, ...fx: NonNullable<ScriptChoice['fx']>): ScriptChoice => ({id, fx})

export const ARCS: readonly Chapter[] = [
  {id: 'arc-a-raid', scenes: ['ARC-A.1', 'F09'], age: 17, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'f09-place', mood: 'fast', verbs: ['find-my-people'], fail: 'none',
    ways: [w('slip', [talk('mate', s('arc-a-raid', 'slip'))], [sf('ARC-A', 'went')]), w('refuse', [talk('mate', s('arc-a-raid', 'refuse'))], [sf('F09', 'raid', 'refused'), {rep: 1}]), w('dad', [talk('dad', s('arc-a-raid', 'dad'))], [sf('ARC-A', 'told-dad'), {bond: 'dad', n: 1}])],
    turn: [c('own-up', sf('ARC-A', 'owned-up'), {bond: 'dad', n: 1}), c('say-nothing', sf('ARC-A', 'silent'))],
    close: null, converge: talk('mate', s('arc-a-raid', 'end')), aftermath: [sf('ARC-A', 'raid-lived')],
    acts: {[s('arc-a-raid', 'slip')]: 'raid-slip'}},
  {id: 'arc-a-drum', scenes: ['ARC-A.2', 'F15'], age: 25, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'arc-a-raid', mood: 'fast', verbs: ['terrace-echo'], fail: 'none',
    ways: [w('drum', [talk('mate', s('arc-a-drum', 'drum'))], [sf('ARC-A', 'drum')]), w('far-row', [go('ground'), talk('neighbour', s('arc-a-drum', 'far-row'))], [sf('ARC-A', 'far-row'), {bond: 'neighbour', n: 1}])],
    turn: [c('drop', sf('ARC-A', 'dropped-beat')), c('hold', sf('ARC-A', 'held-beat'), {rep: 1})],
    close: null, converge: talk('mate', s('arc-a-drum', 'end')), aftermath: [sf('ARC-A', 'crew')],
    acts: {[s('arc-a-drum', 'drum')]: 'drum-tempo', [s('arc-a-drum', 'far-row')]: 'drum-tempo'}},
  {id: 'arc-b-commentary', scenes: ['ARC-B.1', 'F17'], age: 28, giver: ['amit', 'mate'], place: 'pitch', day: 'any', after: 'f17-almost', mood: 'slow', verbs: ['print-room'], fail: 'none',
    ways: [w('press-box', [talk('mate', s('arc-b-commentary', 'press-box'))], [sf('ARC-B', 'press-box')]), w('stand', [go('pitch'), talk('mate', s('arc-b-commentary', 'stand'))], [sf('ARC-B', 'stood'), {bond: 'mate', n: 1}])],
    turn: [c('his-name', sf('ARC-B', 'said-his-name')), c('the-game', sf('ARC-B', 'called-the-game'))],
    close: null, converge: talk('mate', s('arc-b-commentary', 'end')), aftermath: [sf('ARC-B', 'debut-heard')],
    acts: {[s('arc-b-commentary', 'press-box')]: 'touchline-mic'}},
  {id: 'arc-c-guarantee', scenes: ['ARC-C.1', 'F21'], age: 36, giver: ['efi', 'neighbour'], place: 'corner', day: 'any', after: 'f21-place', mood: 'slow', verbs: ['ticket-desk'], fail: 'none',
    ways: [w('sign', [talk('neighbour', s('arc-c-guarantee', 'sign'))], [sf('ARC-C', 'at-the-desk')]), w('ask', [talk('neighbour', s('arc-c-guarantee', 'ask'))], [sf('ARC-C', 'asked'), {bond: 'neighbour', n: 1}])],
    turn: [c('tell-home', sf('ARC-C', 'told-home'), {bond: 'dad', n: 1}), c('keep-it', sf('ARC-C', 'kept-quiet'))],
    close: null, converge: talk('neighbour', s('arc-c-guarantee', 'end')), aftermath: [sf('ARC-C', 'guarantee-lived')],
    acts: {[s('arc-c-guarantee', 'sign')]: 'guarantee-sign', [s('arc-c-guarantee', 'ask')]: 'guarantee-sign'}},
  {id: 'arc-c-crest', scenes: ['ARC-C.2', 'F22'], age: 38, giver: ['efi', 'neighbour'], place: 'corner', day: 'any', after: 'arc-c-guarantee', mood: 'fast', verbs: ['kit-detective'], fail: 'none',
    ways: [w('sketches', [talk('neighbour', s('arc-c-crest', 'sketches'))], [sf('ARC-C', 'sketched')]), w('vote', [talk('mate', s('arc-c-crest', 'vote'))], [sf('ARC-C', 'voted'), {bond: 'mate', n: 1}])],
    turn: [c('website', sf('ARC-C', 'website')), c('wall', sf('ARC-C', 'on-the-wall'))],
    close: null, converge: talk('neighbour', s('arc-c-crest', 'end')), aftermath: [sf('ARC-C', 'founded-kit')],
    acts: {[s('arc-c-crest', 'sketches')]: 'crest-kit', [s('arc-c-crest', 'vote')]: 'crest-kit'}},
  {id: 'arc-d-lost-child', scenes: ['ARC-D.1'], age: 32, giver: ['elder', 'kiosk'], place: 'ground', day: 'matchday', after: 'f19-shelf', mood: 'fast', verbs: ['who-was-there'], fail: 'none',
    ways: [w('ask-vendor', [talk('kiosk', s('arc-d-lost-child', 'ask-vendor'))], [sf('ARC-D', 'duty')]), w('colleague', [talk('mate', s('arc-d-lost-child', 'colleague'))], [sf('ARC-D', 'with-colleague')])],
    turn: [c('his-father', sf('ARC-D', 'reunited-father')), c('the-desk', sf('ARC-D', 'to-the-desk'))],
    close: null, converge: go('kiosk'), aftermath: [sf('ARC-D', 'shift-done'), {bond: 'kiosk', n: 1}],
    acts: {[s('arc-d-lost-child', 'ask-vendor')]: 'lost-child', [s('arc-d-lost-child', 'colleague')]: 'lost-child'}},
  {id: 'arc-e-ledger', scenes: ['ARC-E.1'], age: 33, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f20-picture', mood: 'slow', verbs: ['fanzine-deadline'], fail: 'none',
    ways: [w('leaflets', [talk('mate', s('arc-e-ledger', 'leaflets'))], [sf('ARC-E', 'leaflets')]), w('meeting', [go('school'), talk('neighbour', s('arc-e-ledger', 'meeting'))], [sf('ARC-E', 'meeting')])],
    turn: [c('every-one', sf('ARC-E', 'wrote-every-one'), {rep: 1}), c('the-big-ones', sf('ARC-E', 'big-ones'))],
    close: null, converge: talk('mate', s('arc-e-ledger', 'end')), aftermath: [sf('ARC-E', 'reliable')],
    acts: {[s('arc-e-ledger', 'leaflets')]: 'leaflet-ledger', [s('arc-e-ledger', 'meeting')]: 'fanzine-deadline'}},
  {id: 'arc-f-tournament', scenes: ['ARC-F.1'], /* 31, not 30: the diary that opens it is lived at 30 and the life moves on at once; at 30 the young stage had closed on it (audit, 16.12.2026) */ age: 31, giver: ['amit', 'mate'], place: 'pitch', day: 'any', after: 'f18-diary', mood: 'fast', verbs: ['first-touch'], fail: 'none',
    ways: [w('with-amit', [talk('mate', s('arc-f-tournament', 'with-amit'))], [sf('ARC-F', 'with-amit')]), w('the-prize', [go('pitch'), talk('mate', s('arc-f-tournament', 'the-prize'))], [sf('ARC-F', 'for-the-prize')])],
    turn: [c('share', sf('ARC-F', 'shared-prize'), {bond: 'mate', n: 1}), c('keep', sf('ARC-F', 'kept-prize'))],
    close: null, converge: talk('mate', s('arc-f-tournament', 'end')), aftermath: [sf('ARC-F', 'played')],
    acts: {[s('arc-f-tournament', 'with-amit')]: 'combo-two', [s('arc-f-tournament', 'the-prize')]: 'combo-two'}},
  {id: 'arc-f-exhibition', scenes: ['ARC-F.2', 'F32'], age: 44, giver: ['elder', 'kiosk'], place: 'corner', day: 'any', after: 'arc-f-tournament', mood: 'slow', verbs: ['programme-hunt'], fail: 'none',
    ways: [w('curate', [talk('kiosk', s('arc-f-exhibition', 'curate'))], [sf('ARC-F', 'curator')]), w('givers', [talk('neighbour', s('arc-f-exhibition', 'givers'))], [sf('ARC-F', 'asked-givers'), {bond: 'neighbour', n: 1}])],
    turn: [c('their-names', sf('ARC-F', 'names-on-cards')), c('no-names', sf('ARC-F', 'no-names'))],
    close: null, converge: talk('kiosk', s('arc-f-exhibition', 'end')), aftermath: [sf('ARC-F', 'exhibited')],
    acts: {[s('arc-f-exhibition', 'curate')]: 'exhibition', [s('arc-f-exhibition', 'givers')]: 'exhibition'}},
]
