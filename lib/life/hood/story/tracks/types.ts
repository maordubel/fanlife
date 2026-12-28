/**
 * LIFE · the hood — the CLUB TRACKS (directors' book, 1.12.2026): each club's own run of four to six historical
 * stations, played as missions of the hood's loop (a person gives it → two to four ways, two always open → one
 * complication → one last step → an aftermath that changes people, the Box and the promises).
 *
 * Data only. A station here carries no date, no score, no club name and no real person: the dated night of a station,
 * its source and its watch links are the club layer's (`lib/clubs/life/tracks.ts`), and a person is a THE WORKER
 * identity id (`IdentityId`) whose name the club's cast gives (the cast layer, branch claude/life-cast-worker); until
 * that layer is on main, the identity is played in the street by one of the hood's four bodies (`body`).
 * Words: `story.m.<id>.*`, `story.s.<id>.*`, `story.miss.<id>`, `story.keep.<keep>` in `track-words.ts`.
 */
import type {PersonId, PlaceId} from '../../types'
import type {Challenge} from '../challenge/table'
import type {FailKind} from '../miss'
import type {Cond, Effect, StoryStep} from '../types'

/** THE WORKER's identity ids (source: THE WORKER's characters registry), the ids the cast layer names per club */
export const IDENTITIES = ['pogi', 'kobi', 'rachel', 'ofir', 'amit', 'efi', 'keren', 'teacher', 'usher', 'vendor', 'yosef', 'neighbour', 'shopkeeper', 'barry', 'liron', 'crowd-aliza', 'melamed', 'soko', 'freddy', 'crowd-dudu', 'crowd-limor', 'yaron', 'asaf', 'uli', 'batya', 'yonatan', 'melanie', 'dor', 'crowd-erez', 'crowd-inbal', 'crowd-lior', 'crowd-shani', 'crowd-noam', 'crowd-maya', 'metuki', 'roma', 'lina', 'nico', 'tamar', 'alex', 'michal', 'adam', 'veteran'] as const
export type IdentityId = typeof IDENTITIES[number]

/** the small interface the cast layer fills: an identity's name in this club (null: not cast here, the role word is used) */
export type CastNames = (identity: IdentityId) => string | null

/** the 24 active activities of the book (00-QUESTS), the reusable verbs a station's ways are made of */
export const QUESTS = ['last-bus', 'away-seats', 'paper-rain', 'tifo-mosaic', 'banner-crew', 'print-room', 'terrace-echo', 'street-two', 'penalty-wall', 'first-touch', 'sticker-triangle', 'kit-detective', 'shirt-rescue', 'programme-hunt', 'radio-dial', 'find-my-people', 'four-sightlines', 'one-exposure', 'fanzine-deadline', 'ticket-desk', 'lost-scarf', 'four-journeys', 'late-shift', 'who-was-there'] as const
export type QuestId = typeof QUESTS[number]

/** one way of doing a station */
export type Way = {id: string; steps: StoryStep[]; fx?: Effect[]; needs?: Cond; /** the way ends on its own last step, not on the giver's word (`Approach.stays`): he is not where the others are */ stays?: true; /** how it plays (`challenge/table.ts`); a way without one cannot be failed */ challenge?: Challenge}

export type Station = {
  /** short and unique inside the track: the mission's id is `<track key>-<n>` */
  n: string
  /** the year of the night it stands on: with the track's birth year, how old he is (never the 1980s for everyone) */
  year: number
  /** who gives it: the identity, and the body in the street that plays it */
  giver: [IdentityId, PersonId]
  place: PlaceId
  /** where the moment is lived: only `stand` is a physical arrival at the ground (an away night heard at home never is) */
  where: 'stand' | 'home' | 'street' | 'away'
  day: 'any' | 'matchday'
  ways: Way[]
  /** another station this one speaks of: it is not offered before that one was lived */
  after?: string
  /** the complication's answers (the line is `story.m.<id>.c`) */
  choices: [string, string, ...string[]]
  /** the turn speaks of the game: asked after it. The last age its words fit (`Mission`) */
  turnAfterGame?: true
  until?: number
  /** the night is lived in the stand to the whistle (`story/lived.ts`): when its turn is asked, and where its last line is said */
  lived?: {turn: import('../lived').TurnAt; end: 'stand' | 'home'}
  /** the book's activities this station plays */
  verbs: QuestId[]
  /** what stays: a thing in the Box, and flags a later station or person reads */
  keep: string | null
  flags?: string[]
  /** what failing it is (`miss.ts`); `missed-moment` only on a station that stands on a match moment */
  fail: FailKind
}

export type Track = {
  /** the club, as its pack id */
  club: string
  /** the short key of its mission ids */
  key: string
  /** the hero's birth year on this track (the book sets it per club) */
  born: number
  stations: Station[]
}

/** the step helpers the tracks are written with */
export const talk = (who: PersonId, say: string): StoryStep => ({do: 'talk', who, say})
export const get = (at: PlaceId, item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
export const go = (at: PlaceId): StoryStep => ({do: 'reach', at})
