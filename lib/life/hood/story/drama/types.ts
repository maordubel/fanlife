/**
 * LIFE · the hood — DRAMAS: THE WORKER's conversations restored into the open neighbourhood (GOLD EXTRA, 17.12.2026).
 *
 * A drama is a real exchange with one of the cast book's people: who speaks, line by line (the speaker's plate and face
 * on every line), the camera's intent, then two to four things the hero can do, each answered in lines of its own, and
 * each leaving something that stays: fondness and trust apart, a memory he will be greeted with, a promise or a debt,
 * the way he lived the night (never a night he did not live), sometimes a game of his own hands (an act) inside it.
 *
 * Data only. Every drama carries its origin (THE WORKER source pointer or the GOLD EXTRA scene id) so the coverage ledger
 * can say what was restored, adapted or authored. Words are English, club-agnostic: names come in as `{hero}`, `{dad}`,
 * `{mum}`, `{mate}`, `{kiosk}` or a cast id in braces (`{barry}`), filled per club at print time; no club, no date, no
 * score, no real player. A dated night reaches a drama only through the chapter it names (`night`), i.e. the Fitter.
 */
import type {Cond, Effect} from '../types'
import type {ActId} from '../script/types'
import type {BridgeId} from '../../film'
import type {TalkMood} from '../../talk'

/** who says a line: a cast book id, the hero himself, or nobody (the picture tells it) */
export type Speaker = string | 'hero' | 'n'
export type DLine = {who: Speaker; text: string; mood?: TalkMood; /** the camera goes in on the faces */ close?: true; /** a words key of its own (THE WORKER's conversations carry theirs) */ key?: string}
/** how he lived the night this choice belongs to (rule: never a night he did not live) */
export type Presence = 'inside' | 'late' | 'radio' | 'home' | 'outside'
export type DChoice = {
  id: string
  label: string
  /** words keys of their own (THE WORKER's conversations): the label, and the line that says what stayed */
  key?: string; noteKey?: string
  /** THE WORKER's `goto`: the conversation that follows this choice */
  next?: string
  /** what has to hold for this choice (money he must hold, a flag earned earlier); when it fails, `short` is offered in its place */
  needs?: Cond
  /** the same intention when he cannot: a different line, a different outcome (no money is never the same as paying) */
  short?: {label: string; lines: DLine[]; fx?: Effect[]; aff?: number; trust?: number; note: string; stay?: string; presence?: Presence}
  lines: DLine[]
  fx?: Effect[]
  /** fondness and trust of the person who gives the drama */
  aff?: number; trust?: number
  /** what it does to somebody else in the scene (THE WORKER's relationship effects on a third person) */
  rel?: {who: string; aff: number; trust: number}[]
  /** a memory he keeps of you: `mem:<who>:<event>` (read back later by `needs`) */
  mem?: string
  presence?: Presence
  /** a game of his own hands that follows the choice (lib/life/hood/acts) */
  act?: ActId
  /** what the act's outcome means, by tier: the line after it */
  actAfter?: {clean: string; scrappy: string; missed: string}
  /** a transition film after the drama */
  bridge?: BridgeId
  /** the one line that tells him what stayed (the consequence, shown as it lands) */
  note: string
  /** the gesture this person greets him with on later visits */
  stay?: string
}
export type Drama = {
  id: string
  /** THE WORKER pointers (file#node) and the GOLD EXTRA scene ids it restores; `authored:` for the writers' own */
  origin: readonly string[]
  /** the cast book id of the person who gives it (he must be standing there, in his years) */
  who: string
  from: number; to: number
  /** the first thing this person does with him (plays before the cast book's own meeting) */
  first?: true
  needs?: Cond
  /** chapters (mission ids) he must have lived first */
  after?: readonly string[]
  /** a drama of one club's own canon (THE WORKER's adult screenplay plays on its club only) */
  club?: string
  /** the chapter whose archive night this drama belongs to: its recorded link is offered after (the watch card) */
  night?: string
  title: string
  titleKey?: string
  lines: DLine[]
  choices: DChoice[]
  /** an ask (ask.ts): this person offers a mission that is his to ask; the ways are its approaches, `body` the street person who carries it */
  ask?: {mission: string; body: import('../../types').PersonId; approaches: readonly string[]}
}
