/**
 * Hapoel Tel Aviv — Pogi's life. The written life (childhood to the last away) is THE WORKER's own screenplay, already the
 * hood's spine; this track adds the registry's stations that spine does not play, as missions of their own. The life
 * opens on a film (`birthFilm.ts`), never a mission; 1983 is told in the family's talk. The rest of the registry is listed in
 * `lib/clubs/life/tracks.ts` (`HTA_REGISTRY`) with what plays each station today.
 */
import type {Track} from './types'
import {get, go} from './types'
import {by, careful, t} from './kit'

export const HAPOEL_TA: Track = {club: 'hapoel-tel-aviv', key: 'hta', born: 1978, stations: [
  // 7 (chapter 5 of the approved story, docs/life/direction/universal/1-childhood-youth.md): the storm takes the aerial in the
  // middle of an away match (canon 6A: Dad went alone in the rain, the transistor died half an hour in) and the building goes
  // quiet round one radio. The roofs are one run (acts3d/roof.ts).
  {n: 'the-roof', year: 1985, giver: ['neighbour', 'neighbour'], place: 'home', where: 'home', day: 'matchday', verbs: ['radio-dial'], keep: null, flags: ['story:roof'], fail: 'none', turnAfterGame: true, until: 11,
    ways: [{id: 'ladder', steps: [t('neighbour')]}, {id: 'tape', steps: [get('home', 'tape'), t('mate')]}], choices: ['tell', 'rain']},
  {n: 'how-many', year: 1990, giver: ['amit', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['fanzine-deadline', 'radio-dial'], keep: 'double-board', fail: 'soft',
    // Pilot B (story/knowing.ts): three ways of knowing the other ground — Dad's radio in his ear, another radio two rows down,
    // the board kept from what the terrace passes along — and the news reported, checked or passed on. No television.
    lived: {turn: 72, end: 'stand'},
    ways: [{id: 'dads-radio', steps: [t('dad'), go('ground')]}, {id: 'board', steps: [get('kiosk', 'paper'), go('ground')], challenge: by('kickoff', 110)}, {id: 'radio', steps: [t('mate'), go('ground')]}], choices: ['pass-it-now', 'at-the-whistle', 'check-it']},
  // 2B (1991): the note signed at home and shown at the hall door, hands for the hall, or the derby through the wall,
  // which is its own ending (spec §7). Three routes, three verbs: show, sweep, listen (canon.ts → CANON_ROUTES).
  {n: 'another-home', year: 1991, giver: ['efi', 'mate'], place: 'school', where: 'street', day: 'any', verbs: ['late-shift', 'who-was-there'], keep: null, flags: ['track:hta:the-hall'], fail: 'none',
    ways: [{id: 'the-note', steps: [t('dad'), go('school')]}, {id: 'broom', steps: [get('home', 'cloth'), go('school')]}, {id: 'the-door', steps: [go('school'), t('mate')]}], choices: ['come-back', 'not-yet']},
  // 3B (1993): the cup final is in a hall that is not ours. The 18:30 bus with the stall handed over (on time), the stall
  // shut first and the second half (late, its own entry), or the set at home with Dad, who does not do basketball but does
  // his son (the canon's television). The final itself is never played: the walk after is.
  {n: 'cup-stall', year: 1993, giver: ['efi', 'mate'], place: 'kiosk', where: 'street', day: 'matchday', verbs: ['late-shift', 'ticket-desk'], keep: null, flags: ['track:hta:stall'], fail: 'soft',
    ways: [{id: 'hand-it-over', steps: [t('kiosk')]}, {id: 'close-it', steps: [get('kiosk', 'bag', 2), t('kiosk')], challenge: careful(2)}, {id: 'tv-with-dad', steps: [go('home'), t('dad')], stays: true}], choices: ['shut-it', 'trust-him']},
  // Pilot C (1996–97): his father's gate (the family stand, the long side) or his friends' (the end behind the goal, rule
  // life-stand-gates): two places, two sounds (cinema/gate.ts),
  // and the Double remembers which (feel/voice.ts → CALLBACKS). The gate numbers stay off the glass until the owner says them.
  {n: 'two-gates', year: 1997, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['find-my-people', 'terrace-echo'], keep: null, flags: ['track:hta:two-ends'], fail: 'none',
    lived: {turn: 'whistle', end: 'home'},
    ways: [{id: 'dads-gate', steps: [t('dad'), go('ground')]}, {id: 'friends-gate', steps: [t('mate'), go('ground')]}], choices: ['stay-your-end', 'cross-at-the-whistle']},
  // 10B (1999): Gate 7 and Gate 5 arrive separately (canon 1999-cup). Ofir's lot in the Gate 5 minibus, in early with the
  // ticket, Dad's car with the Gate 7 men, or the radio somewhere else (the army, a shift): arriving at the penalties and
  // listening elsewhere each close on their own. In the shoot-out he controls breath and looking, never the kicks.
  {n: 'sixteen-years', year: 1999, giver: ['ofir', 'mate'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['penalty-wall', 'four-sightlines'], keep: 'cup-ticket', fail: 'soft',
    lived: {turn: 121, end: 'stand'},
    ways: [{id: 'stand-with-him', steps: [t('mate'), go('ground')], challenge: careful(2)}, {id: 'early', steps: [t('kiosk'), go('ground')]}, {id: 'dads-car', steps: [t('dad'), go('ground')]}, {id: 'elsewhere', steps: [go('home'), t('neighbour')], stays: true}], choices: ['tell-it', 'let-him-hear', 'turn-away']},
  // 11B-a (2000): a small ground in the Hatikva quarter, where a draw is enough. How and with whom he arrives matters more
  // than the score: Dad's hand among the Gate 7 men, or the away end's steps with the Gate 5 lot. First the night's duty
  // (the strap of Dad's watch is gone: he tapes it, the watch he finds Dad by), then across town to the ground: Dad's
  // taped watch found in the crowd, or the away end's top step with the lads (their word at home is the invitation; the view and the sightlines
  // game come at the ground). Held at the barrier to the whistle (`title-night.ts → HELD_STATIONS`); when the end goes over
  // the fence in the closing minutes he stays where he is, kept by the one beside him (rule life-title-night-2000): never on
  // the grass, no fight seen.
  {n: 'four-days', year: 2000, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['find-my-people', 'four-sightlines'], keep: null, flags: ['track:hta:his-watch'], fail: 'soft',
    ways: [{id: 'crowd', steps: [get('home', 'tape'), go('ground')], challenge: careful(2)}, {id: 'the-steps', steps: [get('home', 'tape'), t('mate')]}], choices: ['his-hand', 'from-the-steps']},
  // 11B-b (2000): the cup final four days later, lived (it was a page at home). Which gate he goes in by (Gate 7 with Dad,
  // Gate 5 with the lads); the page of two half-tickets, and where Mum lets it hang, is what the next day keeps. The Double recalls his gates.
  {n: 'the-double', year: 2000, giver: ['kobi', 'dad'], place: 'ground', where: 'stand', day: 'matchday', verbs: ['find-my-people', 'who-was-there'], keep: 'double-page', fail: 'soft',
    lived: {turn: 'home', end: 'home'},
    ways: [{id: 'gate-7', steps: [t('dad'), go('ground')]}, {id: 'gate-5', steps: [t('mate'), go('ground')], challenge: careful(2)}], choices: ['kitchen-wall', 'his-room']},
]}
