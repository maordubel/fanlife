/**
 * LIFE · the hood — THE 24 PLAYABLE MISSION CARDS (M01–M24, the checklist's "24 playable mission cards"), as the
 * open-world quest form of their moments (owner's open-world quest plan, 29.11.2026: the player comes to the mission;
 * a person in the street offers it, it can be walked past and is still there, and it is won with a supporter's skill,
 * not a clock). A card never replays its chapter: the chapter (`chapters.ts`, `chapters-late.ts`) is the scene as the
 * film tells it; the card is the same moment lived again in free roam, offered by a person once the life has reached it,
 * played as its own act (`lib/life/hood/acts/cards.ts`), and it reads and writes the chapter's own flags
 * (`script:<scene>:<what>`), so what he did in one is said back in the other.
 *
 * Data only and club-agnostic: no club, no date, no score, no real person; words in `words-cards.ts`.
 * A card is a side mission (one event, one reward id). Two of its ways are always open; a third may wait for an echo
 * of an earlier card or chapter (the cab driver he paid for at eighteen, the rival host from the café).
 * No clock past childhood (tests/life-hood-challenge): the bus that leaves and the debut that will not wait are inside
 * the acts themselves; the one way that can slip is a carry (M12's crates).
 */
import {STAGES, type Mission, type StageId} from '../types'
import type {CardActId} from '../../acts/card-ids'
import type {ActId, Chapter} from './types'
import {get, go, lean, owner, promise, sf, talk} from './types'

/** a card: a chapter's shape, plus the chapter it is the free-roam form of, the life it waits for, and its acts' variants */
/** the acts the paths own (`acts/paths.ts`, registered by id): a card opens them as they are, never a copy */
export const PATH_ACTS = ['ticket-desk', 'who-was-there', 'four-journeys', 'one-exposure', 'print-room', 'four-sightlines', 'late-shift'] as const
export type CardAct = ActId | typeof PATH_ACTS[number]

export type Card = Omit<Chapter, 'after' | 'acts'> & {
  /** the say keys of its steps that open a real act, and which (one of ours, or one of the paths') */
  acts: Readonly<Record<string, CardAct>>
  /** the card's code on the checklist (M01–M24) */
  code: string
  /** the shared chapter this card is the open-world form of (OPEN–F12: offered once it is lived) */
  of: string | null
  /** what else the life must hold first (a later chapter's age is enough; F13 on wait for the face on the wall) */
  needs?: {has?: string[]; not?: string[]; money?: number}
  /** which variant each of its card acts plays (`card-ids.ts`) */
  vary?: Partial<Record<CardActId, string>>
}

const s = (id: string, k: string) => `story.s.${id}.${k}`
/** from F13 on the shared chapters are a later round's; their cards wait for the last of these (F12, the face on the wall) */
const GROWN = ['script:F12:done']

export const CARDS: readonly Card[] = [
  /* M01 · OPEN.02–03 — another morning, the same radio: hold the bulletin, and give the set back when Mum asks */
  {id: 'm01-frequency', code: 'M01', scenes: ['M01', 'OPEN.02', 'OPEN.03'], of: 'open-radio', age: 6, giver: ['dad', 'dad'], place: 'home', day: 'any', mood: 'fast', verbs: ['radio-dial'], fail: 'none',
    ways: [
      {id: 'dial', steps: [talk('dad', s('m01-frequency', 'dial'))], fx: [promise('mum-radio', 'made'), sf('OPEN', 'radio-again', 'dial')]},
      {id: 'window', steps: [go('home'), talk('dad', s('m01-frequency', 'window'))], fx: [promise('mum-radio', 'made'), sf('OPEN', 'radio-again', 'window')]},
      {id: 'yard', steps: [go('pitch'), talk('mate', s('m01-frequency', 'yard'))], fx: [sf('OPEN', 'radio-again', 'yard'), lean('yard')]},
    ],
    turn: [{id: 'release', fx: [promise('mum-radio', 'kept', ['promise:mum-radio', 'made']), sf('OPEN', 'radio-back', 'on-time')]}, {id: 'last-line', fx: [promise('mum-radio', 'broken', ['promise:mum-radio', 'made']), {bond: 'dad', n: 1}, sf('OPEN', 'radio-back', 'late')]}, {id: 'together', fx: [sf('OPEN', 'radio-back', 'shared'), lean('family')]}],
    close: null, converge: talk('dad', s('m01-frequency', 'end')),
    aftermath: [sf('OPEN', 'frequency')],
    acts: {[s('m01-frequency', 'dial')]: 'radio-dial', [s('m01-frequency', 'window')]: 'radio-dial'}},
  /* M02 · OPEN.04 — the pick-up game in the yard: drop the shoulder, wait, thread it */
  {id: 'm02-left-foot', code: 'M02', scenes: ['M02', 'OPEN.04'], of: 'open-wall', age: 6, giver: ['mate', 'mate'], place: 'pitch', day: 'any', mood: 'fast', verbs: ['first-touch', 'street-two'], fail: 'none',
    ways: [
      {id: 'thread', steps: [go('pitch'), talk('mate', s('m02-left-foot', 'thread'))], fx: [sf('OPEN', 'pickup', 'played')]},
      {id: 'shoot', steps: [go('pitch'), talk('mate', s('m02-left-foot', 'shoot'))], fx: [sf('OPEN', 'pickup', 'shot')]},
      {id: 'wall', steps: [go('school'), go('pitch')], fx: [sf('OPEN', 'pickup', 'watched'), sf('OPEN', 'amit-clue')]},
    ],
    turn: [{id: 'return-pass', fx: [{bond: 'mate', n: 1}, sf('F07', 'trial-invite')]}, {id: 'his-left', fx: [sf('OPEN', 'amit-clue'), lean('yard')]}, {id: 'orange-ball', fx: [sf('OPEN', 'hall-invite'), lean('hall')]}],
    close: null, converge: talk('mate', s('m02-left-foot', 'end')),
    aftermath: [{keep: 'yard-chalk'}],
    acts: {[s('m02-left-foot', 'thread')]: 'first-touch', [s('m02-left-foot', 'shoot')]: 'first-touch'}},
  /* M03 · S3A / S3C / F03 — the kiosk bank: his coins from Mum's change, the giant shirt, a name on a paper bag */
  {id: 'm03-rafis-bank', code: 'M03', scenes: ['M03', 'F03'], of: 'f03-window', age: 9, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', mood: 'fast', verbs: ['kit-detective', 'shirt-rescue'], fail: 'none',
    ways: [
      {id: 'count', steps: [get('home', 'tin'), talk('kiosk', s('m03-rafis-bank', 'count'))], fx: [sf('F03', 'bank', 'counted')]},
      {id: 'reserve', steps: [talk('kiosk', s('m03-rafis-bank', 'count'))], fx: [sf('F03', 'bank', 'reserved'), promise('friday-rest', 'made')]},
      {id: 'family', steps: [talk('dad', s('m03-rafis-bank', 'family')), go('home')], fx: [sf('F03', 'bank', 'family'), {bond: 'dad', n: 1}]},
    ],
    turn: [{id: 'honest', fx: [sf('F03', 'mum-heard', 'honest'), lean('family')]}, {id: 'bluff', fx: [sf('F03', 'mum-heard', 'bluff')]}, {id: 'ask', fx: [sf('F03', 'mum-heard', 'asked'), {bond: 'kiosk', n: 1}]}],
    close: {who: 'kiosk', choices: [
      {id: 'buy', fx: [{keep: 'giant-shirt'}, sf('F03', 'shirt', 'bought')]},
      {id: 'bag', fx: [sf('F03', 'shirt', 'bag'), {bond: 'kiosk', n: 1}]},
      {id: 'cuffs', fx: [sf('F03', 'shirt', 'family'), {bond: 'dad', n: 1}, {keep: 'rolled-cuffs'}]}]},
    converge: talk('kiosk', s('m03-rafis-bank', 'end')),
    aftermath: [sf('F03', 'bank')],
    acts: {[s('m03-rafis-bank', 'count')]: 'kit-detective', [s('m03-rafis-bank', 'family')]: 'cuff-roll'}, vary: {'kit-detective': 'coins'}},
  /* M04 · S3B / F06 / F08 — the last square: check the back, flick for it, paste it for good */
  {id: 'm04-last-square', code: 'M04', scenes: ['M04', 'F06', 'F08'], of: 'f06-envelope', age: 10, giver: ['mate', 'mate'], place: 'kiosk', day: 'any', mood: 'fast', verbs: ['sticker-triangle'], fail: 'none',
    ways: [
      {id: 'audit', steps: [go('kiosk'), talk('mate', s('m04-last-square', 'audit'))], fx: [sf('F06', 'square', 'traded')]},
      {id: 'flick', steps: [go('kiosk'), talk('mate', s('m04-last-square', 'flick'))], fx: [sf('F06', 'square', 'flicked'), lean('yard')]},
      {id: 'first-in-line', steps: [go('school'), go('kiosk')], fx: [sf('F06', 'square', 'promised')]},
    ],
    turn: [{id: 'to-him', fx: [owner('last-copy', 'mate'), sf('F06', 'last', 'given'), {bond: 'mate', n: 2}]}, {id: 'to-the-kid', fx: [sf('F06', 'last', 'kid'), {bond: 'neighbour', n: 1}]}, {id: 'keep', fx: [sf('F06', 'last', 'kept'), {keep: 'last-square'}]}],
    close: null, converge: talk('mate', s('m04-last-square', 'end')),
    aftermath: [promise('friday-rest', 'kept', ['promise:friday-rest', 'made'])],
    acts: {[s('m04-last-square', 'audit')]: 'sticker-triangle', [s('m04-last-square', 'flick')]: 'tile-flick'}},
  /* M05 · F01 — where you hide gold: the first stub, carried without tearing to the place he chooses */
  {id: 'm05-gold', code: 'M05', scenes: ['M05', 'F01-S1', 'F01-S3'], of: 'f01-drawer', age: 7, giver: ['dad', 'dad'], place: 'home', day: 'any', mood: 'slow', verbs: ['ticket-desk', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'stash', steps: [talk('dad', s('m05-gold', 'stash'))], fx: [sf('F01', 'stub', 'chosen')]},
      {id: 'ask-first', steps: [go('home'), talk('dad', s('m05-gold', 'ask'))], fx: [sf('F01', 'stub', 'asked'), {bond: 'dad', n: 1}]},
      {id: 'pocket', steps: [get('home', 'ticket'), go('school')], fx: [sf('F01', 'stash', 'pocket')]},
    ],
    turn: [{id: 'invite', fx: [sf('F01', 'witness', 'dad'), {bond: 'dad', n: 1}]}, {id: 'alone', fx: [sf('F01', 'witness', 'nobody')]}, {id: 'tell-mum', fx: [sf('F01', 'witness', 'mum'), lean('family')]}],
    close: null, converge: talk('dad', s('m05-gold', 'end')),
    aftermath: [{keep: 'first-stub'}],
    acts: {[s('m05-gold', 'stash')]: 'shirt-memory', [s('m05-gold', 'ask')]: 'drawer-pull'}},
  /* M06 · F02 — the double knot before kick-off, and the boy on the stairs who cannot make the loop stay */
  {id: 'm06-double-knot', code: 'M06', scenes: ['M06', 'F02-S1'], of: 'f02-colour', age: 7, giver: ['mate', 'mate'], place: 'home', day: 'any', mood: 'fast', verbs: ['lost-scarf'], fail: 'none',
    ways: [
      {id: 'knot', steps: [go('home'), talk('mate', s('m06-double-knot', 'knot'))], fx: [sf('F02', 'rush', 'knotted')]},
      {id: 'mirror', steps: [get('home', 'scarf'), talk('mate', s('m06-double-knot', 'knot'))], fx: [sf('F02', 'rush', 'mirror')]},
      {id: 'bolt', steps: [get('home', 'scarf'), go('pitch')], fx: [sf('F02', 'rush', 'loose')]},
    ],
    turn: [{id: 'help', fx: [sf('F02', 'kid-helped'), {bond: 'neighbour', n: 2}]}, {id: 'show', fx: [sf('F02', 'kid-shown'), {bond: 'neighbour', n: 1}]}, {id: 'go', fx: [sf('F02', 'kickoff', 'on-time'), {bond: 'mate', n: 1}]}],
    close: null, converge: talk('mate', s('m06-double-knot', 'end')),
    aftermath: [{keep: 'the-knot'}],
    acts: {[s('m06-double-knot', 'knot')]: 'lost-scarf'}},
  /* M07 · F05 — breakfast the morning after: the goal again, with the salt and the spoons, and Dad's version */
  {id: 'm07-chalk', code: 'M07', scenes: ['M07', 'F05-S1', 'F05-S3'], of: 'f05-after', age: 10, giver: ['dad', 'dad'], place: 'home', day: 'any', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      {id: 'table', steps: [talk('dad', s('m07-chalk', 'table'))], fx: [sf('F05', 'retold', 'table')]},
      {id: 'paper', steps: [get('home', 'paper'), talk('dad', s('m07-chalk', 'table'))], fx: [sf('F05', 'retold', 'paper')]},
      {id: 'yard', steps: [go('school'), go('pitch')], fx: [sf('F05', 'retold', 'chalk'), lean('yard')]},
    ],
    turn: [{id: 'his-line', fx: [sf('F05', 'line', 'dad'), {bond: 'dad', n: 1}]}, {id: 'my-line', fx: [sf('F05', 'line', 'mine')]}, {id: 'both', fx: [sf('F05', 'line', 'both'), {bond: 'dad', n: 1}]}],
    close: null, converge: talk('dad', s('m07-chalk', 'end')),
    aftermath: [{keep: 'goal-sketch'}],
    acts: {[s('m07-chalk', 'table')]: 'chalk-goal'}},
  /* M08 · F07 — trials at the dust pitch: beat your friend to it, or sing from behind the fence */
  {id: 'm08-dust-pitch', code: 'M08', scenes: ['M08', 'F07'], of: 'f07-holder', needs: {not: ['bio:yard', 'story:done:train-two-names']}, age: 11, giver: ['mate', 'mate'], place: 'pitch', day: 'any', mood: 'slow', verbs: ['first-touch', 'terrace-echo'], fail: 'none',
    ways: [
      {id: 'shoot', steps: [go('pitch'), talk('mate', s('m08-dust-pitch', 'shoot'))], fx: [sf('F07', 'trial', 'played')]},
      {id: 'fence', steps: [go('pitch'), talk('mate', s('m08-dust-pitch', 'fence'))], fx: [sf('F07', 'trial', 'fence'), lean('crew')]},
      {id: 'invited', needs: {has: ['script:F07:trial-invite']}, steps: [talk('mate', s('m08-dust-pitch', 'invited')), go('pitch')], fx: [sf('F07', 'trial', 'invited'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'sign', fx: [sf('F07', 'roster', 'signed'), lean('yard')]}, {id: 'friend', fx: [sf('F07', 'roster', 'friend'), {bond: 'mate', n: 2}]}, {id: 'fence', fx: [sf('F07', 'roster', 'fence'), lean('crew')]}],
    close: null, converge: talk('mate', s('m08-dust-pitch', 'end')),
    aftermath: [sf('F07', 'trials')],
    acts: {[s('m08-dust-pitch', 'shoot')]: 'dust-trials', [s('m08-dust-pitch', 'fence')]: 'terrace-echo'}},
  /* M09 · F09 — the wind on the terrace: hold the corner of the cloth, or run for a friend's debut */
  {id: 'm09-wind', code: 'M09', scenes: ['M09', 'F09-S2'], of: 'f09-place', age: 16, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', mood: 'fast', verbs: ['banner-crew', 'terrace-echo'], fail: 'none',
    ways: [
      {id: 'rope', steps: [go('ground'), talk('mate', s('m09-wind', 'rope'))], fx: [sf('F09', 'display', 'rope')]},
      {id: 'run', steps: [go('ground'), go('pitch')], fx: [sf('F09', 'display', 'ran')]},
      {id: 'deputy', needs: {has: ['script:F09:sound']}, steps: [talk('mate', s('m09-wind', 'deputy')), go('ground')], fx: [sf('F09', 'display', 'deputy'), lean('crew')]},
    ],
    turn: [{id: 'hold', fx: [sf('F09', 'debut', 'heard'), {bond: 'mate', n: 2}, sf('F15', 'ofir-trust')]}, {id: 'debut', fx: [sf('F09', 'debut', 'seen'), {keep: 'debut-seen'}]}, {id: 'hand-over', fx: [sf('F09', 'debut', 'both'), {bond: 'mate', n: 1}]}],
    close: null, converge: talk('mate', s('m09-wind', 'end')),
    aftermath: [sf('F09', 'wind')],
    acts: {[s('m09-wind', 'rope')]: 'banner-crew', [s('m09-wind', 'deputy')]: 'banner-crew'}},
  /* M10 · F10 / F11 — the station at dusk: through the crowd, the rival's bus, the cab with one seat too few */
  {id: 'm10-rival-bus', code: 'M10', scenes: ['M10', 'F10-S1', 'F11-S1'], of: 'f10-way', needs: {not: ['story:bus', 'script:LOYAL.01:bus']}, age: 18, giver: ['mate', 'mate'], place: 'corner', day: 'any', mood: 'fast', verbs: ['four-journeys', 'ticket-desk'], fail: 'none',
    ways: [
      {id: 'crowd', steps: [go('corner'), talk('mate', s('m10-rival-bus', 'crowd'))], fx: [sf('F10', 'station', 'crowd')]},
      {id: 'rival', steps: [go('corner'), talk('kiosk', s('m10-rival-bus', 'rival'))], fx: [sf('F10', 'station', 'rival')]},
      {id: 'cab', steps: [get('kiosk', 'coin', 2), go('corner')], fx: [sf('F10', 'station', 'cab')]},
    ],
    turn: [{id: 'board', fx: [sf('F10', 'rival-bus'), lean('away')]}, {id: 'refuse', fx: [sf('F10', 'loyal'), {rep: 1}]}, {id: 'fare', fx: [sf('F11', 'fare-covered'), {money: -2}]}],
    close: null, converge: talk('mate', s('m10-rival-bus', 'end')),
    aftermath: [sf('F11', 'cab')], acts: {}},
  /* M11 · F12 — the portrait after the defeat: straighten it and write on the back, or take it down */
  {id: 'm11-wall', code: 'M11', scenes: ['M11', 'F12-S2'], of: 'f12-face', age: 20, giver: ['mate', 'mate'], place: 'home', day: 'any', mood: 'slow', verbs: ['one-exposure'], fail: 'none',
    ways: [
      {id: 'frame', steps: [go('home'), talk('mate', s('m11-wall', 'frame'))], fx: [sf('F12', 'frame', 'mate')]},
      {id: 'dad', steps: [talk('dad', s('m11-wall', 'dad')), go('home')], fx: [sf('F12', 'frame', 'dad'), {bond: 'dad', n: 1}]},
      {id: 'cool', steps: [go('school'), go('home')], fx: [sf('F12', 'frame', 'cooled')]},
    ],
    turn: [{id: 'his-side', fx: [sf('F12', 'side', 'mate'), {bond: 'mate', n: 1}]}, {id: 'the-goal', fx: [sf('F12', 'side', 'dad'), {bond: 'dad', n: 1}]}, {id: 'sorry', fx: [sf('F12', 'side', 'apology'), sf('F12', 'class-return')]}],
    close: null, converge: talk('mate', s('m11-wall', 'end')),
    aftermath: [sf('F14', 'back-note')],
    acts: {[s('m11-wall', 'frame')]: 'one-exposure', [s('m11-wall', 'dad')]: 'one-exposure'}},
  /* M12 · F13 — the first wage, in three envelopes: what he owes, the shirt, his pocket */
  {id: 'm12-paycheck', code: 'M12', scenes: ['M12', 'F13'], of: null, needs: {has: [...GROWN, 'story:done:f13-wage']}, age: 22, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', mood: 'slow', verbs: ['kit-detective', 'late-shift'], fail: 'soft',
    ways: [
      {id: 'crates', steps: [get('kiosk', 'bottle', 2), talk('kiosk', s('m12-paycheck', 'glass'))], fx: [sf('F13', 'shift', 'crates')], challenge: {kind: 'carry', knocks: 2}},
      {id: 'wages', steps: [go('kiosk'), talk('kiosk', s('m12-paycheck', 'wages'))], fx: [sf('F13', 'shift', 'counter')]},
      {id: 'dad', steps: [talk('dad', s('m12-paycheck', 'dad')), go('kiosk')], fx: [sf('F13', 'shift', 'advice'), {bond: 'dad', n: 1}]},
    ],
    turn: [{id: 'repay', fx: [sf('F13', 'first', 'repaid'), promise('pay-back', 'kept', ['promise:pay-back', 'made'])]}, {id: 'shirt', fx: [sf('F13', 'first', 'shirt'), {keep: 'away-shirt-deposit'}]}, {id: 'pocket', fx: [sf('F13', 'first', 'pocket')]}],
    close: null, converge: talk('kiosk', s('m12-paycheck', 'end')),
    aftermath: [{money: 6}, sf('F13', 'first-wage')],
    acts: {[s('m12-paycheck', 'glass')]: 'crate-shift', [s('m12-paycheck', 'wages')]: 'kit-detective'}, vary: {'kit-detective': 'wages'}},
  /* M13 · F14 — one chair too many: fold the shirts off it, and one goes into the other person's hands */
  {id: 'm13-one-chair', code: 'M13', scenes: ['M13', 'F14'], of: null, needs: {has: [...GROWN, 'story:done:f14-evening']}, age: 24, giver: ['mate', 'mate'], place: 'home', day: 'any', mood: 'slow', verbs: ['kit-detective'], fail: 'none',
    ways: [
      {id: 'sort', steps: [go('home'), talk('mate', s('m13-one-chair', 'sort'))], fx: [sf('F14', 'chair', 'sorted')]},
      {id: 'box', steps: [get('home', 'bag'), talk('mate', s('m13-one-chair', 'sort'))], fx: [sf('F14', 'chair', 'boxed')]},
      {id: 'the-back', needs: {has: ['script:F14:back-note']}, steps: [talk('mate', s('m13-one-chair', 'back')), go('home')], fx: [sf('F14', 'chair', 'note-found'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'give', fx: [owner('gift-shirt', 'mate'), sf('F14', 'given'), {bond: 'mate', n: 2}]}, {id: 'room', fx: [sf('F14', 'room', 'shared'), {bond: 'mate', n: 1}]}, {id: 'keep', fx: [sf('F14', 'room', 'kept')]}],
    close: null, converge: talk('mate', s('m13-one-chair', 'end')),
    aftermath: [sf('F14', 'room-made')],
    acts: {[s('m13-one-chair', 'sort')]: 'kit-detective', [s('m13-one-chair', 'back')]: 'keepsake-give'}, vary: {'kit-detective': 'shirts'}},
  /* M14 · F15 — two jobs, one whistle: teach the deputy the tempo, prove the legs, then trust him or stay */
  {id: 'm14-two-jobs', code: 'M14', scenes: ['M14', 'F15'], of: null, needs: {has: GROWN}, age: 25, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', mood: 'fast', verbs: ['penalty-wall', 'terrace-echo'], fail: 'none',
    ways: [
      {id: 'teach', steps: [go('ground'), talk('mate', s('m14-two-jobs', 'teach'))], fx: [sf('F15', 'jobs', 'taught')]},
      {id: 'bench', steps: [go('pitch'), talk('mate', s('m14-two-jobs', 'bench'))], fx: [sf('F15', 'jobs', 'bench')]},
      {id: 'rail', steps: [go('ground'), talk('mate', s('m14-two-jobs', 'rail'))], fx: [sf('F15', 'jobs', 'rail'), lean('crew')]},
    ],
    turn: [
      {id: 'trust-him', fx: [{flag: 'script:F15:delegation', v: 'held', when: ['act:m14-two-jobs', 'clean']}, {flag: 'script:F15:delegation', v: 'collapsed', when: ['act:m14-two-jobs', 'part']}, sf('F15', 'took', 'bench')]},
      {id: 'stay', fx: [sf('F15', 'took', 'rail'), {bond: 'mate', n: 1}]},
      {id: 'bluff', fx: [sf('F15', 'delegation', 'collapsed'), sf('F15', 'took', 'bench')]}],
    close: null, converge: talk('mate', s('m14-two-jobs', 'end')),
    aftermath: [sf('F15', 'two-jobs')],
    acts: {[s('m14-two-jobs', 'teach')]: 'terrace-echo', [s('m14-two-jobs', 'rail')]: 'terrace-echo', [s('m14-two-jobs', 'bench')]: 'penalty-wall'}},
  /* M15 · F16 — espresso in their town: the goal again with cups across the table, then a toast or the door */
  {id: 'm15-espresso', code: 'M15', scenes: ['M15', 'F16'], of: null, needs: {has: GROWN}, age: 27, giver: ['neighbour', 'neighbour'], place: 'corner', day: 'any', mood: 'slow', verbs: ['who-was-there', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'cups', steps: [go('corner'), talk('neighbour', s('m15-espresso', 'cups'))], fx: [sf('F16', 'cafe', 'argued')]},
      {id: 'napkin', steps: [get('kiosk', 'paper'), talk('neighbour', s('m15-espresso', 'cups'))], fx: [sf('F16', 'cafe', 'napkin')]},
      {id: 'pass-by', steps: [go('corner')], fx: [sf('F16', 'cafe', 'passed')]},
    ],
    turn: [{id: 'toast', fx: [sf('F16', 'host'), {bond: 'neighbour', n: 2}, lean('away')]}, {id: 'sign', fx: [sf('F16', 'napkin-signed'), {bond: 'neighbour', n: 1}]}, {id: 'go', fx: [sf('F16', 'left-early')]}],
    close: null, converge: talk('neighbour', s('m15-espresso', 'end')),
    aftermath: [sf('F16', 'espresso')],
    acts: {[s('m15-espresso', 'cups')]: 'cup-table'}},
  /* M16 · F17 — twenty seconds live: steady mic, the right number, and give it back in time */
  {id: 'm16-twenty-seconds', code: 'M16', scenes: ['M16', 'F17'], of: null, needs: {has: GROWN}, age: 26, giver: ['neighbour', 'neighbour'], place: 'ground', day: 'matchday', mood: 'slow', verbs: ['print-room', 'fanzine-deadline'], fail: 'none',
    ways: [
      {id: 'mic', steps: [go('ground'), talk('neighbour', s('m16-twenty-seconds', 'mic'))], fx: [sf('F17', 'live', 'mic')]},
      {id: 'cassette', steps: [talk('dad', s('m16-twenty-seconds', 'cassette')), go('ground')], fx: [sf('F17', 'live', 'taped'), {bond: 'dad', n: 1}]},
      {id: 'pass', steps: [go('ground'), go('pitch')], fx: [sf('F17', 'live', 'passed')]},
    ],
    turn: [{id: 'number', fx: [sf('F17', 'press-gate'), {rep: 1}]}, {id: 'tape', fx: [{keep: 'rough-cassette'}, sf('F17', 'tape', 'kept')]}, {id: 'quiet', fx: [sf('F17', 'tape', 'none')]}],
    close: null, converge: talk('neighbour', s('m16-twenty-seconds', 'end')),
    aftermath: [sf('F17', 'on-air')],
    acts: {[s('m16-twenty-seconds', 'mic')]: 'touchline-mic'}},
  /* M17 · F18 — two circles on the calendar: ring before the coat is on, whichever he chooses */
  {id: 'm17-two-circles', code: 'M17', scenes: ['M17', 'F18'], of: null, needs: {has: GROWN}, age: 30, giver: ['dad', 'dad'], place: 'home', day: 'any', mood: 'slow', verbs: ['late-shift'], fail: 'none',
    ways: [
      {id: 'ring', steps: [go('home'), talk('dad', s('m17-two-circles', 'ring'))], fx: [sf('F18', 'phone', 'home')]},
      {id: 'kiosk-phone', steps: [go('kiosk'), talk('kiosk', s('m17-two-circles', 'kiosk'))], fx: [sf('F18', 'phone', 'kiosk')]},
      {id: 'just-go', steps: [go('ground')], fx: [sf('F18', 'phone', 'none'), sf('F18', 'call', 'missed')]},
    ],
    turn: [
      {id: 'match', fx: [sf('F18', 'chose', 'match'), {flag: 'script:F18:trust', v: 'kept', when: ['script:F18:call', 'early']}, {flag: 'script:F18:trust', v: 'hurt', when: ['script:F18:call', 'missed']}]},
      {id: 'evening', fx: [sf('F18', 'chose', 'evening'), sf('F18', 'trust', 'kept')]},
      {id: 'both', fx: [sf('F18', 'chose', 'both'), {flag: 'script:F18:trust', v: 'kept', when: ['script:F18:call', 'early']}]}],
    close: null, converge: talk('dad', s('m17-two-circles', 'end')),
    aftermath: [sf('F18', 'circles')],
    acts: {[s('m17-two-circles', 'ring')]: 'phone-call', [s('m17-two-circles', 'kiosk')]: 'phone-call'}},
  /* M18 · F19 / F20 — loupe and stitch: the odd seam, the kit it belongs to, the knot in the corner of the photo */
  {id: 'm18-loupe', code: 'M18', scenes: ['M18', 'F19', 'F20'], of: null, needs: {has: GROWN}, age: 32, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', mood: 'fast', verbs: ['programme-hunt', 'kit-detective'], fail: 'none',
    ways: [
      {id: 'loupe', steps: [go('kiosk'), talk('kiosk', s('m18-loupe', 'loupe'))], fx: [sf('F19', 'table', 'loupe')]},
      {id: 'prints', steps: [get('kiosk', 'paper'), talk('kiosk', s('m18-loupe', 'loupe'))], fx: [sf('F19', 'table', 'prints')]},
      {id: 'the-knot', needs: {has: ['script:F02:kid-helped']}, steps: [talk('kiosk', s('m18-loupe', 'knot')), go('kiosk')], fx: [sf('F20', 'knot-known'), {bond: 'neighbour', n: 1}]},
    ],
    turn: [{id: 'publish', fx: [sf('F20', 'caption', 'published'), {rep: 1}]}, {id: 'consent', fx: [sf('F20', 'caption', 'asked'), {bond: 'mate', n: 1}]}, {id: 'open', fx: [sf('F20', 'caption', 'open')]}],
    close: null, converge: talk('kiosk', s('m18-loupe', 'end')),
    aftermath: [sf('F19', 'archive')],
    acts: {[s('m18-loupe', 'loupe')]: 'programme-hunt'}},
  /* M19 · F21 / F22 — the hall that was: where the old court stood; the morning after, who gets the keys */
  {id: 'm19-ghost-hall', code: 'M19', scenes: ['M19', 'F21', 'F22'], of: null, needs: {has: GROWN}, age: 36, giver: ['neighbour', 'neighbour'], place: 'school', day: 'any', mood: 'slow', verbs: ['who-was-there', 'kit-detective'], fail: 'none',
    ways: [
      {id: 'stub', steps: [go('school'), talk('neighbour', s('m19-ghost-hall', 'stub'))], fx: [sf('F21', 'hall', 'stub')]},
      {id: 'brooms', steps: [go('school'), talk('neighbour', s('m19-ghost-hall', 'brooms'))], fx: [sf('F22', 'morning', 'brooms')]},
      {id: 'walk', steps: [go('corner'), go('school')], fx: [sf('F21', 'hall', 'walked')]},
    ],
    turn: [{id: 'to-the-worker', fx: [sf('F22', 'keys', 'worker'), {rep: 1}]}, {id: 'keep-them', fx: [sf('F22', 'keys', 'mine')]}, {id: 'to-the-loud', fx: [sf('F22', 'keys', 'talker')]}],
    close: null, converge: talk('neighbour', s('m19-ghost-hall', 'end')),
    aftermath: [sf('F21', 'hall-found')],
    acts: {[s('m19-ghost-hall', 'stub')]: 'who-was-there', [s('m19-ghost-hall', 'brooms')]: 'kit-detective'}, vary: {'kit-detective': 'tasks'}},
  /* M20 · F23 / F24 — his step taken: a place beside him where the near post still shows; years on, a door and a tub */
  {id: 'm20-barrys-step', code: 'M20', scenes: ['M20', 'F23', 'F24'], of: null, needs: {has: GROWN}, age: 40, giver: ['neighbour', 'neighbour'], place: 'ground', day: 'matchday', mood: 'fast', verbs: ['four-sightlines', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'step', steps: [go('ground'), talk('neighbour', s('m20-barrys-step', 'step'))], fx: [sf('F23', 'step', 'looked')]},
      {id: 'front', steps: [go('ground'), go('pitch')], fx: [sf('F23', 'step', 'front')]},
      {id: 'tub', steps: [get('home', 'sandwich'), talk('neighbour', s('m20-barrys-step', 'tub'))], fx: [sf('F24', 'door', 'tub')]},
    ],
    turn: [{id: 'the-tub', fx: [sf('F24', 'icebreaker', 'tub'), {bond: 'neighbour', n: 1}]}, {id: 'the-photo', fx: [sf('F24', 'icebreaker', 'photo')]}, {id: 'the-song', fx: [sf('F24', 'icebreaker', 'song'), lean('music')]}],
    close: {who: 'neighbour', choices: [{id: 'truth', fx: [sf('F24', 'told', 'truth'), {bond: 'neighbour', n: 2}]}, {id: 'excuse', fx: [sf('F24', 'told', 'excuse')]}]},
    converge: talk('neighbour', s('m20-barrys-step', 'end')),
    aftermath: [sf('F24', 'batya')],
    acts: {[s('m20-barrys-step', 'step')]: 'four-sightlines'}},
  /* M21 · F25 / F26 — covering a friend's shift with the score in his pocket; then the encore, or the gear */
  {id: 'm21-alexs-shift', code: 'M21', scenes: ['M21', 'F25', 'F26'], of: null, needs: {has: GROWN}, age: 44, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', mood: 'fast', verbs: ['late-shift'], fail: 'none',
    ways: [
      {id: 'cover', steps: [go('kiosk'), talk('kiosk', s('m21-alexs-shift', 'cover'))], fx: [sf('F25', 'friday', 'covered'), promise('cup-ticket', 'made')]},
      {id: 'swap', steps: [talk('mate', s('m21-alexs-shift', 'swap')), go('kiosk')], fx: [sf('F25', 'friday', 'swapped'), {bond: 'mate', n: 1}]},
      {id: 'gear', steps: [go('school'), talk('mate', s('m21-alexs-shift', 'gear'))], fx: [sf('F26', 'evening', 'gear'), lean('music')]},
    ],
    turn: [{id: 'the-song', fx: [sf('F26', 'heard', 'encore')]}, {id: 'the-cases', fx: [sf('F26', 'heard', 'packed'), {bond: 'mate', n: 1}]}, {id: 'the-till', fx: [sf('F26', 'heard', 'chairs'), {bond: 'kiosk', n: 1}]}],
    close: null, converge: talk('kiosk', s('m21-alexs-shift', 'end')),
    aftermath: [promise('cup-ticket', 'kept', ['promise:cup-ticket', 'made'])],
    acts: {[s('m21-alexs-shift', 'cover')]: 'late-shift', [s('m21-alexs-shift', 'gear')]: 'encore-beat'}},
  /* M22 · F27 — the last bus gone, Dad's pace: beside him, not ahead; and maybe the driver he once paid for */
  {id: 'm22-dads-pace', code: 'M22', scenes: ['M22', 'F27'], of: null, needs: {has: GROWN}, age: 48, giver: ['dad', 'dad'], place: 'ground', day: 'any', mood: 'fast', verbs: ['four-journeys', 'last-bus'], fail: 'none',
    ways: [
      {id: 'walk', steps: [go('ground'), talk('dad', s('m22-dads-pace', 'walk'))], fx: [sf('F27', 'home', 'walked')]},
      {id: 'wait', steps: [go('corner'), talk('dad', s('m22-dads-pace', 'walk'))], fx: [sf('F27', 'home', 'waited')]},
      {id: 'the-cab', needs: {has: ['script:F11:fare-covered']}, steps: [talk('dad', s('m22-dads-pace', 'cab')), go('home')], fx: [sf('F27', 'home', 'cab'), sf('F27', 'fare-back')]},
    ],
    turn: [{id: 'bench', fx: [sf('F27', 'rest', 'bench'), {bond: 'dad', n: 1}]}, {id: 'talk', fx: [sf('F27', 'rest', 'talked'), {bond: 'dad', n: 2}]}, {id: 'call', fx: [sf('F27', 'rest', 'called')]}],
    close: null, converge: talk('dad', s('m22-dads-pace', 'end')),
    aftermath: [{keep: 'dads-pace'}],
    acts: {}},
  /* M23 · F28 / F29 — the child's first match: down to his eye, find the gap; then a thing of yours into his hands */
  {id: 'm23-eye-level', code: 'M23', scenes: ['M23', 'F28', 'F29'], of: null, needs: {has: GROWN}, age: 36, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', mood: 'fast', verbs: ['one-exposure', 'four-sightlines'], fail: 'none',
    ways: [
      {id: 'kneel', steps: [go('ground'), talk('mate', s('m23-eye-level', 'kneel'))], fx: [sf('F28', 'first', 'knelt')]},
      {id: 'boots', steps: [get('home', 'shoes'), talk('mate', s('m23-eye-level', 'kneel'))], fx: [sf('F28', 'first', 'boots')]},
      {id: 'rail', steps: [go('ground'), go('pitch')], fx: [sf('F28', 'first', 'rail')]},
    ],
    turn: [{id: 'give', fx: [owner('keepsake', 'mate'), sf('F28', 'gift', 'given')]}, {id: 'keep', fx: [sf('F28', 'gift', 'kept')]}, {id: 'come-again', fx: [sf('F28', 'gift', 'mentor'), promise('next-match', 'made')]}],
    close: {who: 'mate', choices: [{id: 'their-story', fx: [sf('F29', 'page', 'theirs'), {bond: 'mate', n: 2}]}, {id: 'my-story', fx: [sf('F29', 'page', 'mine')]}, {id: 'leave-open', fx: [sf('F29', 'page', 'open')]}]},
    converge: talk('mate', s('m23-eye-level', 'end')),
    aftermath: [sf('F29', 'page-open')],
    acts: {[s('m23-eye-level', 'kneel')]: 'four-sightlines'}},
  /* M24 · F30–F32 — two seats side by side, the tunnel at his pace, the nod for the song, the walk back */
  {id: 'm24-two-tickets', code: 'M24', scenes: ['M24', 'F30', 'F31', 'F32'], of: null, needs: {has: GROWN, not: ['story:done:f32-road']}, age: 58, giver: ['dad', 'dad'], place: 'home', day: 'any', mood: 'fast', verbs: ['ticket-desk', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'window', steps: [go('kiosk'), talk('kiosk', s('m24-two-tickets', 'window'))], fx: [sf('F30', 'tickets', 'window')]},
      {id: 'knock', steps: [talk('dad', s('m24-two-tickets', 'knock')), go('home')], fx: [sf('F30', 'tickets', 'knocked'), {bond: 'dad', n: 1}]},
      {id: 'host', needs: {has: ['script:F16:host']}, steps: [talk('neighbour', s('m24-two-tickets', 'host')), go('ground')], fx: [sf('F31', 'host', 'greeted'), {bond: 'neighbour', n: 1}]},
    ],
    turn: [{id: 'his-pace', fx: [sf('F31', 'tunnel', 'his-pace'), {bond: 'dad', n: 1}]}, {id: 'early', fx: [sf('F31', 'tunnel', 'early')]}, {id: 'the-host', fx: [sf('F31', 'tunnel', 'with-host')]}],
    close: {who: 'dad', choices: [{id: 'the-nod', fx: [sf('F32', 'end', 'chant'), {bond: 'dad', n: 2}]}, {id: 'keepsake', fx: [sf('F32', 'end', 'keepsake'), owner('last-keepsake', 'dad')]}, {id: 'walk', fx: [sf('F32', 'end', 'walk'), {bond: 'dad', n: 1}]}]},
    converge: talk('dad', s('m24-two-tickets', 'end')),
    aftermath: [{keep: 'europe-tickets'}],
    acts: {[s('m24-two-tickets', 'window')]: 'ticket-desk', [s('m24-two-tickets', 'host')]: 'concourse-walk'}},
]

const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id
/** a card as a side mission of every life: offered by its person once the life holds what it needs, walked past freely */
export function cardMission(c: Card): Mission {
  const has = [...(c.of ? [`story:done:${c.of}`] : []), ...(c.needs?.has ?? [])]
  const needs = {...(c.needs ?? {}), ...(has.length ? {has} : {})}
  return {
    id: c.id, kind: 'side', stage: stageAt(c.age), age: c.age, giver: c.giver[1], place: c.place, day: c.day,
    ...(Object.keys(needs).length ? {needs} : {}),
    approaches: c.ways.map(w => ({id: w.id, steps: w.steps, effects: [...(w.fx ?? [])], ...(w.needs ? {needs: w.needs} : {})})),
    complication: {choices: c.turn.map(t => ({id: t.id, effects: t.fx ?? []}))},
    converge: c.converge, aftermath: c.aftermath, template: null, episode: null,
    ...(c.close ? {close: {choices: c.close.choices.map(t => ({id: t.id, effects: t.fx ?? []}))}} : {}),
    fail: c.fail === 'none' ? {kind: 'none', words: ''} : {kind: c.fail, words: `story.miss.${c.id}`, hint: `story.miss.${c.id}.hint`},
  }
}
export const CARD_MISSIONS: readonly Mission[] = CARDS.map(cardMission)
export const cardOf = (id: string): Card | null => CARDS.find(c => c.id === id) ?? null
/** the variant a card's act plays (`card-ids.ts`), from the mission that opened it (null: the act's default) */
/** the act a card's step line opens (ours, the chapters' or the paths', by id) */
const CARD_ACT_BY_SAY: ReadonlyMap<string, CardAct> = new Map(CARDS.flatMap(c => Object.entries(c.acts)))
export const cardActAfterSay = (say: string | null | undefined): ActId | null => (say ? (CARD_ACT_BY_SAY.get(say) as ActId | undefined) ?? null : null)
/** the games whose first table belongs to one scene (his coins and hers; the seam in the old photo): any other mission plays them on a plain table, so the screen never talks about things the story did not say */
const PLAIN: Partial<Record<string, {v: string; own: string}>> = {'kit-detective': {v: 'match', own: 'm03-rafis-bank'}, 'programme-hunt': {v: 'page', own: 'm18-loupe'}, /* the phone at the end belongs to the night the last bus went */ 'dads-pace': {v: 'walk', own: 'm22-dads-pace'}}
/** the run (acts3d/run.ts): there is a bus only where the words name one; where he walks away he is alone, and somebody calls after him; everywhere else it is a race with a friend */
const RUN_FOR_A_BUS: ReadonlySet<string> = new Set(['cel-way-home', 'r-way-s2', 'r-way-s3', 'ata-other-city', 'f10-way', 'm10-rival-bus', 'bus-saturday', 'away-abroad'])
const RUN_AWAY: ReadonlySet<string> = new Set(['ul05-banner', 'grounded'])
/** and a line of the script that opens a game asks for its own table by name (his tin against the card in the window, the kitchen drawer with Dad on his knees, the first packet of his life) */
const SAID_V: Readonly<Record<string, Partial<Record<string, string>>>> = {'f03-window': {'coin-count': 'window'}, 'f01-drawer': {'drawer-pull': 'sink'}, 'f06-envelope': {'packet-open': 'first'}}
export const actVariant = (missionId: string | null | undefined, act: ActId): string | undefined => {
  // (no mission at all is a story of the drama: its table is the plain one too)
  const own = missionId ? (cardOf(missionId)?.vary as Partial<Record<string, string>> | undefined)?.[act] : undefined, plain = PLAIN[act]
  if (act === 'four-journeys' && !own && missionId) return RUN_AWAY.has(missionId) ? 'leave' : RUN_FOR_A_BUS.has(missionId) ? undefined : 'street'
  return own ?? (missionId ? SAID_V[missionId]?.[act] : undefined) ?? (plain && plain.own !== missionId ? plain.v : undefined)
}

/** the cards that play one of the paths' acts, and the ways whose own game the card's words describe */
export const PATH_WAYS = {
  'm05-gold': ['stash', 'ask-first', 'pocket'], 'm07-chalk': ['table', 'paper'], 'm10-rival-bus': ['crowd', 'rival', 'cab'], 'm11-wall': ['frame', 'dad'],
  'm15-espresso': ['cups', 'napkin'], 'm16-twenty-seconds': ['mic'], 'm20-barrys-step': ['step'], 'm21-alexs-shift': ['cover'], 'm22-dads-pace': ['walk', 'wait'],
  'm23-eye-level': ['kneel', 'boots'], 'm24-two-tickets': ['window'],
} as const
/** what a card's act left, said on its aftermath card (`remember.ts → AFTER`) */
type S = {flags: Record<string, string | number | boolean>}
/** he went one of these ways (a save from before the way was written down is taken at its word) */
const wentBy = (m: keyof typeof PATH_WAYS, how: unknown) => how === undefined || (PATH_WAYS[m] as readonly string[]).includes(String(how))
const is = (f: string, v: string | number | boolean) => (st: S) => st.flags[f] === v
/** the older memory of a game is said only where his answer's own card (answers.ts) does not already tell it; a save from before the answer was kept hears it as it did */
const saidBy = (m: string, ...a: readonly string[]) => (st: S) => { const met = st.flags[`story:met:${m}`]; return met === undefined || a.includes(String(met)) }
export const CARD_AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = [
  ...(['true', 'false'] as const).map(v => ({mission: 'm03-rafis-bank', when: is('script:F03:honest', v === 'true'), key: `story.mem.card.honest.${v}`})),
  ...(['straight', 'crooked'] as const).map(v => ({mission: 'm04-last-square', when: is('script:F08:paste', v), key: `story.mem.card.paste.${v}`})),
  ...(['won', 'lost', 'bent'] as const).map(v => ({mission: 'm04-last-square', when: is('script:F08:flick', v), key: `story.mem.card.flick.${v}`})),
  ...(['tied', 'left'] as const).map(v => ({mission: 'm06-double-knot', when: is('script:F02:kid', v), key: `story.mem.card.kid.${v}`})),
  ...(['level', 'crooked'] as const).map(v => ({mission: 'm09-wind', when: (st: S) => st.flags['script:banner:held'] === v && st.flags['story:how:m09-wind'] !== 'run', key: `story.mem.card.banner.${v}`})),
  {mission: 'm12-paycheck', when: is('script:F13:debt', 'paid'), key: 'story.mem.card.debt.paid'},
  // (the piles left it short, and then he paid it all the same: nothing waits)
  {mission: 'm12-paycheck', when: st => st.flags['script:F13:debt'] === 'owed' && st.flags['script:F13:first'] !== 'repaid', key: 'story.mem.card.debt.owed'},
  ...(['genuine', 'copy'] as const).map(v => ({mission: 'm13-one-chair', when: (st: S) => is('script:F14:gift', v)(st) && saidBy('m13-one-chair', 'give')(st), key: `story.mem.card.gift.${v}`})),
  ...(['held', 'collapsed'] as const).map(v => ({mission: 'm14-two-jobs', when: (st: S) => is('script:F15:delegation', v)(st) && saidBy('m14-two-jobs', 'trust-him')(st), key: `story.mem.card.deputy.${v}`})),
  ...(['early', 'late', 'missed'] as const).map(v => ({mission: 'm17-two-circles', when: is('script:F18:call', v), key: `story.mem.card.call.${v}`})),
  ...(['matched', 'second-look'] as const).map(v => ({mission: 'm18-loupe', when: is('script:F19:seam', v), key: `story.mem.card.seam.${v}`})),
  ...(['worker', 'talker'] as const).map(v => ({mission: 'm19-ghost-hall', when: (st: S) => is('script:F22:key', v)(st) && saidBy('m19-ghost-hall')(st), key: `story.mem.card.key.${v}`})),
  {mission: 'm22-dads-pace', when: st => !!st.flags['script:F27:fare-back'], key: 'story.mem.card.fare-back'},
  // a card that plays one of the paths' acts: said by how the act went (its own grade, `act:<mission>`), and only on the way
  // whose game the words are about (he who nodded and walked on moved no cups)
  ...(Object.keys(PATH_WAYS) as (keyof typeof PATH_WAYS)[]).flatMap(m => (['clean', 'part'] as const).map(v => ({mission: m as string, when: (st: S) => st.flags[`act:${m}`] === v && wentBy(m, st.flags[`story:how:${m}`]), key: `story.mem.card.${m}.${v}`}))),
]
