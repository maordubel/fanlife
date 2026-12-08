/**
 * LIFE · the hood — the last rows of the screenplay (round 3): FAMEND, the person at the door before the last away day,
 * and FOUND.01–03, the founding of a supporter-owned club in the hall (Hapoel Tel Aviv's own path only: public club
 * history, never the owner's own life; no date, no name of a real person, no score). Built as the shared chapters are
 * (`chapters.ts`): ways, a complication, the last word, an aftermath; and what each choice changes is remembered.
 * Dad lives (rule life-dad-lives): FAMEND is the morning he waits at the corner with his coat on.
 *
 * Staging with the street as it is: the hall is the school's hall (`school`, as the Hapoel track's own hall station);
 * Efi and Asaf have no body yet, so the mate brings their word and Efi asks the last word in narration.
 */
import type {Mission} from '../types'
import type {ActId, Chapter} from './types'
import {get, go, owner, promise, sf, talk} from './types'
import {trackFlag} from '../tracks'

const s = (id: string, k: string) => `story.s.${id}.${k}`
export const FOUND_CLUB = 'hapoel-tel-aviv'

/** who is at the door on the morning of the last away day: the one his life actually has, first match wins */
export type DoorPerson = 'trainee' | 'partner' | 'child' | 'alone'
export function doorPerson(flags: Readonly<Record<string, unknown>>): DoorPerson {
  if (flags['bio:yard'] || flags['bio:opens:JOB02']) return 'trainee'
  if (flags['script:F14:tie'] === 'deeper' || flags['script:F18:home'] === 'planned') return 'partner'
  if (flags['story:done:their-first']) return 'child'
  return 'alone'
}

export const FAMEND: Chapter = {
  id: 'famend-door', scenes: ['FAMEND', 'FAMEND.01'], age: 60, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'last-knock', mood: 'slow', verbs: ['ticket-desk'], fail: 'none',
  ways: [
    {id: 'check-twice', steps: [go('home'), talk('dad', s('famend-door', 'check'))], fx: [sf('FAMEND', 'way', 'checked')]},
    {id: 'travel-light', steps: [talk('dad', s('famend-door', 'light')), go('home')], fx: [sf('FAMEND', 'way', 'light')]},
  ],
  // the person at the door hands him something (an album, the calendar, a pair of boots, or only the door itself)
  turn: [
    {id: 'take-it', fx: [sf('FAMEND', 'door', 'took'), promise('bring-it-back', 'made')]},
    {id: 'leave-it', fx: [sf('FAMEND', 'door', 'left')]},
    {id: 'a-word', fx: [sf('FAMEND', 'door', 'word')]},
  ],
  close: {who: 'dad', choices: [{id: 'ready', fx: [sf('FAMEND', 'go', 'ready'), {bond: 'dad', n: 1}]}, {id: 'one-look', fx: [sf('FAMEND', 'go', 'looked')]}]},
  converge: talk('dad', s('famend-door', 'end')),
  aftermath: [sf('FAMEND', 'done')],
  acts: {[s('famend-door', 'check')]: 'pocket-check', [s('famend-door', 'light')]: 'pocket-check'},
}

export const FOUND: readonly Chapter[] = [
  /* FOUND + FOUND.01 — the quiet morning: the hall opened by whoever says yes */
  {id: 'found-morning', scenes: ['FOUND', 'FOUND.01'], age: 39, giver: ['efi', 'mate'], place: 'school', day: 'any', after: 'f22-left', mood: 'slow', verbs: ['late-shift', 'banner-crew'], fail: 'soft',
    ways: [
      {id: 'shutters', steps: [go('school'), talk('mate', s('found-morning', 'shutters'))], fx: [sf('FOUND', 'morning', 'shutters')]},
      {id: 'chairs', steps: [get('kiosk', 'bag', 2), go('school')], fx: [sf('FOUND', 'morning', 'chairs'), {rep: 1}], challenge: {kind: 'carry', knocks: 2}},
      {id: 'trained-hand', needs: {has: ['bio:hall']}, steps: [talk('neighbour', s('found-morning', 'trained')), go('school')], fx: [sf('FOUND', 'morning', 'trained'), {bond: 'neighbour', n: 1}]},
    ],
    turn: [
      {id: 'a-real-yes', fx: [sf('FOUND', 'opener', 'asked'), {bond: 'mate', n: 1}]},
      {id: 'open-it-yourself', fx: [sf('FOUND', 'opener', 'self')]},
      {id: 'wait-for-efi', fx: [sf('FOUND', 'opener', 'waited')]},
    ],
    close: {who: 'efi', choices: [
      {id: 'finish-and-hand-back', fx: [sf('FOUND', 'steward'), {keep: 'hall-key'}]},
      {id: 'leave-before-relief', fx: [sf('FOUND', 'role', 'volunteer')]}]},
    converge: talk('mate', s('found-morning', 'end')), aftermath: [sf('FOUND', 'hall-opened')]},
  /* FOUND.02 — three people who said yes: the table, the jobs, the evenings, the ink */
  {id: 'found-yeses', scenes: ['FOUND.02'], age: 39, giver: ['mate', 'mate'], place: 'school', day: 'any', after: 'found-morning', mood: 'slow', verbs: ['who-was-there', 'late-shift'], fail: 'none',
    ways: [
      {id: 'the-table', steps: [go('school'), talk('mate', s('found-yeses', 'table'))], fx: [sf('FOUND', 'asked', 'table')]},
      {id: 'one-by-one', steps: [talk('kiosk', s('found-yeses', 'cashbook')), talk('mate', s('found-yeses', 'table'))], fx: [sf('FOUND', 'asked', 'each'), {bond: 'kiosk', n: 1}]},
    ],
    turn: [
      {id: 'separate-cashbook', fx: [sf('FOUND', 'books', 'separate'), {rep: 1}]},
      {id: 'one-tin', fx: [sf('FOUND', 'books', 'one-tin')]},
      {id: 'ask-the-room', fx: [sf('FOUND', 'books', 'the-room'), {bond: 'mate', n: 1}]},
    ],
    close: {who: 'mate', choices: [
      {id: 'sign', fx: [sf('FOUND', 'mandate', 'signed'), promise('open-tuesday', 'made')]},
      {id: 'witness', fx: [sf('FOUND', 'mandate', 'witness')]}]},
    converge: talk('mate', s('found-yeses', 'end')), aftermath: [{keep: 'three-yeses-in-ink'}]},
  /* FOUND.03 — the first whistle: a key, a kit that is real and finite, and somebody standing on the centre spot */
  {id: 'found-whistle', scenes: ['FOUND.03'], age: 39, giver: ['efi', 'mate'], place: 'school', day: 'any', after: 'found-yeses', mood: 'fast', verbs: ['kit-detective', 'terrace-echo'], fail: 'none',
    ways: [
      {id: 'the-kit', steps: [get('kiosk', 'bag'), talk('mate', s('found-whistle', 'kit'))], fx: [sf('FOUND', 'whistle', 'kit')]},
      {id: 'the-team-sheet', steps: [get('kiosk', 'paper'), go('school')], fx: [sf('FOUND', 'whistle', 'sheet')]},
      {id: 'turn-the-key', needs: {has: ['script:FOUND:steward']}, steps: [go('school'), talk('mate', s('found-whistle', 'key'))], fx: [sf('FOUND', 'whistle', 'key'), promise('open-tuesday', 'kept', ['promise:open-tuesday', 'made'])]},
    ],
    turn: [
      {id: 'the-mop', fx: [sf('FOUND', 'floor', 'mopped'), sf('FOUND', 'chair', 'kept')]},
      {id: 'give-the-key', fx: [sf('FOUND', 'floor', 'handed'), owner('hall-key', 'efi'), sf('FOUND', 'chair', 'signature')]},
      {id: 'off-the-spot', fx: [sf('FOUND', 'floor', 'laughed'), {rep: 1}]},
    ],
    close: {who: 'efi', choices: [
      {id: 'blow-it', fx: [sf('FOUND', 'first-whistle', 'blew')]},
      {id: 'hand-it-on', fx: [sf('FOUND', 'first-whistle', 'handed'), {bond: 'mate', n: 1}]}]},
    converge: talk('mate', s('found-whistle', 'end')), aftermath: [{keep: 'the-first-whistle'}, sf('FOUND', 'founded')]},
]

export const FOUND_ACTS: Readonly<Record<string, ActId>> = {
  ...FAMEND.acts,
  [s('found-yeses', 'table')]: 'three-yeses', [s('found-yeses', 'cashbook')]: 'three-yeses',
  [s('found-whistle', 'kit')]: 'spot-the-shirt', [s('found-whistle', 'key')]: 'spot-the-shirt',
}

/** the founding is Hapoel Tel Aviv's own path: open only on that club's track */
export const foundGate = (m: Mission): Mission => ({...m, needs: {...m.needs, has: [trackFlag(FOUND_CLUB), ...(m.needs?.has ?? [])]}})
