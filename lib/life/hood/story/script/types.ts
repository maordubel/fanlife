/**
 * LIFE · the hood — the SHARED CHAPTERS of the owner's production screenplay (OPEN, F01–F12), played in the hood's loop:
 * a person gives it → two to four ways (two always open) → one complication (the screenplay's middle scene) → the last
 * word (its third scene, `close`) on the last step → one last step → an aftermath that changes people, things and promises.
 *
 * Data only and club-agnostic: no club, no date, no score, no real person, and none of the screenplay's own sentences
 * (the words are ours, short, in `words.ts`). A person is THE WORKER's cast role (`CastWho`, named per club by the cast
 * layer) played in the street by one of the hood's four bodies; a role with no body (Mum, Amit, Efi, the boy who has the
 * sticker) is heard in narration and the step is a place, never somebody else's face.
 */
import type {PersonId, PlaceId} from '../../types'
import type {CastWho} from '../../cast'
import type {Challenge} from '../challenge/table'
import type {FailKind} from '../miss'
import type {QuestId} from '../tracks/types'
import type {Cond, Effect, StoryStep} from '../types'
import {CARD_ACTS} from '../../acts/card-ids'
import {PATH_ACTS} from '../../acts/path-ids'
import {BIBLE_ACTS} from '../../acts/bible-ids'
import {ARC_ACTS} from '../../acts/arc-ids'
import {MINI_ACTS} from '../../acts/mini-ids'

/** the activities played as a real act on touch (`lib/life/hood/acts`), each opened by one line of the street */
export const ACTS = ['radio-dial', 'first-touch', 'drawer-pull', 'coin-count', 'packet-open', 'terrace-echo', 'last-bus', 'spot-the-shirt', 'shirt-rescue', 'banner-crew', 'penalty-wall', 'find-my-people', 'pocket-check', 'three-yeses', ...CARD_ACTS, ...PATH_ACTS, ...BIBLE_ACTS, ...ARC_ACTS, ...MINI_ACTS] as const
export type ActId = typeof ACTS[number]

export type ScriptWay = {
  id: string
  steps: StoryStep[]
  fx?: Effect[]
  needs?: Cond
  /** sent home, or listening there: the way ends on its own last step, not on the shared one (`Approach.stays`) */ stays?: true
  challenge?: Challenge
}
export type ScriptChoice = {id: string; fx?: Effect[]}

export type Chapter = {
  /** the mission id */
  id: string
  /** the screenplay's scene ids it plays (OPEN.02, F01-S1 …) */
  scenes: readonly string[]
  age: number
  /** who gives it: the cast role and the body that plays it in the street */
  giver: [CastWho, PersonId]
  place: PlaceId
  day: 'any' | 'matchday'
  /** the chapter before it (a shared chapter is lived in order) */
  after: string | null
  /** the first scene's choices: how he goes about it */
  ways: ScriptWay[]
  /** the middle scene's choices: the thing that turns */
  turn: [ScriptChoice, ScriptChoice, ...ScriptChoice[]]
  /** the last scene: who asks it (a role with no body asks it in narration), and its answers */
  close: {who: CastWho; choices: [ScriptChoice, ScriptChoice, ...ScriptChoice[]]} | null
  /** the last step every way ends on */
  converge: StoryStep
  aftermath: Effect[]
  fail: FailKind
  /** the music director's mood for the chapter (the checklist column) */
  mood: 'slow' | 'fast'
  /** the book's activities it plays */
  verbs: QuestId[]
  /** its turn is about the game just played, so it is asked after it (play.ts → wantsComplication) */
  turnAfterGame?: true
  /** a match he is at, from the gate to the whistle, and where its turn and its last word belong (story/lived.ts) */
  lived?: import('../lived').Lived
  /** the kind of night the archive is asked for (rush/templates.ts) */
  template?: string | null
  /** the say keys of its steps that open a real act, and which */
  acts?: Readonly<Record<string, ActId>>
}

export const talk = (who: PersonId, say: string): StoryStep => ({do: 'talk', who, say})
export const get = (at: PlaceId, item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
export const go = (at: PlaceId): StoryStep => ({do: 'reach', at})
/** the screenplay's persistent flag, in our own namespace: `script:<scene>:<what>` */
export const sf = (scene: string, what: string, v: string | number | boolean = true): Effect => ({flag: `script:${scene}:${what}`, v})
/** a lean toward one of the eight early biographies (`bio.ts`) */
export const lean = (bio: string): Effect => ({flag: `bio:lean:${bio}`})
export const promise = (id: string, v: 'made' | 'kept' | 'broken', when?: [string, string]): Effect => ({flag: `promise:${id}`, v, ...(when ? {when} : {})})
/** who holds it now: a street person, or a cast role the indicator names (`hood.who.*`, the club's own name first) */
export const owner = (thing: string, who: PersonId | 'amit' | 'efi' | 'holder' | 'child' | 'mum' | 'elder'): Effect => ({flag: `owner:${thing}`, v: who})
