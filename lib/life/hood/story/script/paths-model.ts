/**
 * LIFE · the hood — THE ADULT PATHS of a life (the owner's master catalog, parts II–IV), one model for all three kinds:
 *   · a CAREER (`JOB01`–`JOB27`): Apprentice → Trusted → Responsible, three stages;
 *   · an IDENTITY (`T01`–`T26`): who he is as a supporter, alongside or without a job, three stages;
 *   · a ROUTE (`R-REG` … `R-OWNER`): a mid-life run of four or five scenes.
 * A stage is a mission of the hood's loop (a person gives it → two ways always open → one turn → one last step → an
 * aftermath). One scene can be a stage of several paths ("transferable proof persists"): a path's progress is read off
 * the missions lived (`pathProgress`), never stored twice.
 *
 * What opens a path is what he chose earlier: the eight biographies record `bio:opens:<code>` (bio.ts, from the catalog),
 * and a scene's answer records `path:open:<code>` (`opens`). A path's first scene is open on either (`Cond.any`).
 * Every path is a side road, never the spine: whatever he takes, the written life walks on to the last away day with
 * Dad (`LAST`); a route's last scene only leaves a flag that last day reads (`coveringToday`).
 *
 * Data only, club-agnostic: no club, no date, no score, no real person. Words in `words-paths*.ts`.
 */
import type {PersonId, PlaceId} from '../../types'
import type {CastWho} from '../../cast'
import type {FailKind} from '../miss'
import type {QuestId} from '../tracks/types'
import type {Cond, Effect, StoryStep} from '../types'
import {sf} from './types'

export type PathKind = 'career' | 'identity' | 'route'

/** one scene of the shooting script (or one stage of a career that has no scene of its own), as data */
export type PathScene = {
  id: string
  /** the screenplay / catalog ids it plays (KIT.01, R-TER-S5, JOB02.1 …) */
  scenes: readonly string[]
  age: number
  giver: [CastWho, PersonId]
  place: PlaceId
  day?: 'any' | 'matchday'
  /** open when ANY of these is set (an earlier choice, a biography, a path opened by a scene) */
  open?: string[]
  /** the scene before it (lived in order) */
  after?: string
  /** flags that must hold too (a scene that follows one particular answer) */
  has?: string[]
  /** the spine chapter that closes it: once lived, this scene is no longer offered (its age window) */
  until: string
  /** how he goes about it: id, steps (a talk with a short line key is this scene's own line), effects, condition */
  ways: [string, StoryStep[], Effect[]?, Cond?][]
  /** the scene's decision (the screenplay's "play and cut"): two or three answers, none a dead end */
  turn: [string, Effect[]][]
  /** the last step every way ends on (default: the giver's last line) */
  end?: StoryStep
  aftermath: Effect[]
  fail?: FailKind
  mood: 'slow' | 'fast'
  verbs: QuestId[]
  /** the short line key of a step that opens a real act, and which act */
  acts?: Readonly<Record<string, string>>
}

export type PathDef = {
  code: string
  kind: PathKind
  /** the scenes that are its stages, in order: entry, the defining moment(s), the exit or turn */
  stages: readonly string[]
}

/* ─────────── authoring helpers ─────────── */
export const t = (who: PersonId, say: string): StoryStep => ({do: 'talk', who, say})
export const get = (at: PlaceId, item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
export const go = (at: PlaceId): StoryStep => ({do: 'reach', at})
/** a scene's persistent answer, in the screenplay's own namespace (`script:<scene>:<what>`) */
export {sf}
export const openFlag = (code: string) => `path:open:${code}`
/** this answer opens a path later (a career, an identity or a route) */
export const opens = (...codes: string[]): Effect[] => codes.map(c => ({flag: openFlag(c)}))
/** what opens a path: the biography that records it, or a scene that opened it */
export const openedBy = (...codes: string[]): string[] => codes.flatMap(c => [`bio:opens:${c}`, openFlag(c)])
/** a biography leaned toward or lived */
export const leans = (...bios: string[]): string[] => bios.flatMap(b => [`bio:lean:${b}`, `bio:${b}`])
export const bond = (who: string, n = 1): Effect => ({bond: who, n})
export const keep = (k: string): Effect => ({keep: k})

/* the cast of the shooting script, as THE WORKER's roles played by the hood's four bodies */
export const KIOSK: [CastWho, PersonId] = ['kiosk', 'kiosk']
export const AMIT: [CastWho, PersonId] = ['amit', 'mate']
export const MATE: [CastWho, PersonId] = ['mate', 'mate']
export const EFI: [CastWho, PersonId] = ['efi', 'neighbour']
export const DAD: [CastWho, PersonId] = ['dad', 'dad']
export const KEREN: [CastWho, PersonId] = ['keren', 'neighbour']
export const YONATAN: [CastWho, PersonId] = ['yonatan', 'mate']
export const ELDER: [CastWho, PersonId] = ['elder', 'neighbour']
export const NEIGHBOUR: [CastWho, PersonId] = ['neighbour', 'neighbour']

/** the spine chapters that close an age window (`until`) */
export const UNTIL = {
  boyhood: 'stand-through-it', // 17
  youth: 'the-news', // 30
  thirties: 'their-saturday', // 38
  midlife: 'handed-on', // 48
  life: 'the-way-home', // 60
} as const
