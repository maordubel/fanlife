/**
 * Hapoel Tel Aviv — Pogi's life. The written life (childhood to the last away) is THE WORKER's own screenplay, already the
 * hood's spine; this track adds the registry's stations that spine does not play, as missions of their own. The 1983
 * opening is a film (`film.ts`, `on-the-shoulders`), never a mission. The rest of the registry is listed in
 * `lib/clubs/life/tracks.ts` (`HTA_REGISTRY`) with what plays each station today.
 */
import type {Track} from './types'
import {get, go} from './types'
import {both, by, careful, t} from './kit'

export const HAPOEL_TA: Track = {club: 'hapoel-tel-aviv', key: 'hta', born: 1978, stations: [
  {n: 'how-many', year: 1990, giver: ['amit', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['fanzine-deadline', 'radio-dial'], keep: 'double-board', fail: 'soft',
    // Pilot B (story/knowing.ts): three ways of knowing the other ground — Dad's radio in his ear, another radio two rows down,
    // the board kept from what the terrace passes along — and the news reported, checked or passed on. No television.
    ways: [{id: 'dads-radio', steps: [t('dad'), go('ground')]}, {id: 'board', steps: [get('kiosk', 'paper'), go('ground')], challenge: by('kickoff', 110)}, {id: 'radio', steps: [t('mate'), go('ground')]}], choices: ['pass-it-now', 'at-the-whistle', 'check-it']},
  {n: 'another-home', year: 1991, giver: ['efi', 'mate'], place: 'school', where: 'street', day: 'any', verbs: ['late-shift', 'who-was-there'], keep: null, flags: ['track:hta:the-hall'], fail: 'none',
    ways: [{id: 'broom', steps: [get('home', 'cloth'), go('school')]}, {id: 'the-door', steps: [go('school'), t('mate')]}], choices: ['come-back', 'not-yet']},
  {n: 'cup-stall', year: 1993, giver: ['efi', 'mate'], place: 'kiosk', where: 'street', day: 'matchday', verbs: ['late-shift', 'ticket-desk'], keep: null, flags: ['track:hta:stall'], fail: 'soft',
    ways: [{id: 'close-it', steps: [get('kiosk', 'bag', 2), t('kiosk')], challenge: careful(2)}, {id: 'hand-it-over', steps: [t('kiosk'), t('mate')]}], choices: ['shut-it', 'trust-him']},
  // Pilot C (1996–97): his father's gate (the family stand, the long side) or his friends' (the end behind the goal, rule
  // life-stand-gates): two places, two sounds (cinema/gate.ts),
  // and the Double remembers which (feel/voice.ts → CALLBACKS). The gate numbers stay off the glass until the owner says them.
  {n: 'two-gates', year: 1997, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['find-my-people', 'terrace-echo'], keep: null, flags: ['track:hta:two-ends'], fail: 'none',
    ways: [{id: 'dads-gate', steps: [t('dad'), go('ground')]}, {id: 'friends-gate', steps: [t('mate'), go('ground')]}], choices: ['stay-your-end', 'cross-at-the-whistle']},
  {n: 'sixteen-years', year: 1999, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['penalty-wall', 'four-sightlines'], keep: 'cup-ticket', fail: 'soft',
    ways: [{id: 'stand-with-him', steps: [t('mate'), go('ground')]}, {id: 'early', steps: [t('kiosk'), t('mate'), go('ground')], challenge: both('kiosk', 'mate')}], choices: ['tell-it', 'let-him-hear']},
  {n: 'four-days', year: 2000, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['find-my-people', 'four-sightlines'], keep: null, flags: ['track:hta:his-watch'], fail: 'soft',
    ways: [{id: 'crowd', steps: [t('mate'), go('ground'), t('dad')], challenge: both('mate', 'dad')}, {id: 'the-steps', steps: [t('mate'), go('ground')]}], choices: ['his-hand', 'from-the-steps']},
  {n: 'the-double', year: 2000, giver: ['kobi', 'dad'], place: 'home', where: 'home', day: 'any', verbs: ['who-was-there', 'programme-hunt'], keep: 'double-page', fail: 'none',
    ways: [{id: 'one-page', steps: [get('home', 'glue'), t('dad')]}, {id: 'the-wall', steps: [t('neighbour'), go('home')]}], choices: ['kitchen-wall', 'his-room']},
]}
