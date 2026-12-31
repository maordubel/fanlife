/**
 * LIFE · the hood — SEASON ONE's six episodes, wired to the hood's missions that already carry them (`episode` on
 * first-noise, six-short, the-way-in, missing-square, no-ticket, first-away). Nothing here rebuilds an episode: the
 * missions stay where they are (childhood.ts, teen.ts); this file is the episode's cue sheet and its conditional reads.
 *
 *   · the cue sheet: which episode a mission plays, what it keeps, its clock (the episode's own deadline, seconds as the
 *     screenplay sets them), the film and the paper it opens and closes on (ids for the art pass), and what comes next;
 *   · the reads: when he carried on after the slip (`story:witness:<mission>`, `miss.ts`), the aftermath is said the way
 *     the episode says it for a late life; at the end of each episode, the next one's hook is said on the card;
 *   · the one gap: the away bus (S1E6) had no clock in the hood. It has one now, on the crew's way (a soft fail: missing
 *     a bus is not missing a match moment), and the other ways stay open with no clock.
 * Words in `words-season.ts`. No date, no score, no club: a night reaches an episode only through the Fitter.
 */
import type {Challenge, Reason} from '../challenge/table'
import {witnessFlag} from '../miss'
import type {StoryState} from '../types'

export type EpisodeCue = {
  episode: 'S1E1' | 'S1E2' | 'S1E3' | 'S1E4' | 'S1E5' | 'S1E6'
  mission: string
  /** the hood's keep for the episode's keep */
  keep: string
  /** the episode's own clock: what it races, and for how long (null: no clock hurries a child of six; the street that leaves for the match says how late it is, rule life-the-day-leads-to-the-game) */
  clock: {reason: Reason; seconds: number} | null
  /** what the episode calls missing it (its fail flag's last word) */
  missed: 'late' | 'gone' | 'bell' | 'missed'
  /** the episode's opening film and paper, and the two papers it closes on (ids, for the art pass) */
  opens: readonly string[]
  closes: readonly [string, string]
  /** the episode after it (null: the last of the season) */
  next: EpisodeCue['episode'] | null
}

export const SEASON_ONE: readonly EpisodeCue[] = [
  {episode: 'S1E1', mission: 'first-noise', keep: 'scarf', clock: null, missed: 'late', opens: ['e1-cold', 'e1-open'], closes: ['e1-mum', 'e1-dad'], next: 'S1E2'},
  {episode: 'S1E2', mission: 'six-short', keep: 'shirt', clock: {reason: 'kiosk-shuts', seconds: 210}, missed: 'gone', opens: ['e2-open'], closes: ['e2-ofir', 'e2-tal'], next: 'S1E3'},
  {episode: 'S1E3', mission: 'the-way-in', keep: 'ticket', clock: {reason: 'kickoff', seconds: 150}, missed: 'late', opens: ['e3-open'], closes: ['e3-dad', 'e3-mum'], next: 'S1E4'},
  {episode: 'S1E4', mission: 'missing-square', keep: 'album', clock: {reason: 'bell', seconds: 150}, missed: 'bell', opens: ['e4-open'], closes: ['e4-tal', 'e4-dudu'], next: 'S1E5'},
  {episode: 'S1E5', mission: 'no-ticket', keep: 'fence-thread', clock: {reason: 'kickoff', seconds: 140}, missed: 'late', opens: ['e5-open'], closes: ['e5-dad', 'e5-dudu'], next: 'S1E6'},
  {episode: 'S1E6', mission: 'first-away', keep: 'away-ticket', clock: {reason: 'last-bus', seconds: 160}, missed: 'missed', opens: ['e6-open'], closes: ['e6-ofir', 'e6-mum'], next: null},
]
export const episodeCue = (mission: string): EpisodeCue | null => SEASON_ONE.find(e => e.mission === mission) ?? null

/** the gap filled: the away bus on the crew's way (the episode's clock, as the screenplay sets it) */
export const SEASON_CHALLENGES: Readonly<Record<string, Challenge>> = {
  'first-away/the-crew': {kind: 'timed', clock: {reason: 'last-bus', seconds: 160}},
}

type S = Pick<StoryState, 'flags' | 'keeps'>
/** he carried on after the slip: the aftermath is the episode's late one */
export const SEASON_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = SEASON_ONE.map(e => ({
  key: `story.m.${e.mission}.aftermath`, when: (s: S) => s.flags[witnessFlag(e.mission)] !== undefined, to: `story.s1.${e.episode}.${e.missed}`,
}))
/** the next episode's hook, said on the card that ends this one (last among the reads: an older choice says it first) */
export const SEASON_AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = SEASON_ONE.filter(e => e.next).map(e => ({
  mission: e.mission, when: () => true, key: `story.s1.${e.episode}.tease`,
}))
