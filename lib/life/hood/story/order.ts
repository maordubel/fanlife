/**
 * LIFE · the hood — THE ORDER OF A LIFE (owner, 7.12.2026: "the chronological order of the story still does not start
 * well … close the gaps, connect the dots"). Pure.
 *
 * Three rules the director keeps on top of the spine (`director.nextMissions`), each one a gap a seeded life showed:
 *
 *   1. THE SHARED CHAPTERS ARE LIVED AT THEIR AGE. The screenplay's chapters (OPEN, F01–F32) are the spine of every life,
 *      written for an age. The next written chapter does not move the life on past one of them: while a shared chapter
 *      of a younger age (or the OPEN morning, which comes before anything else) is waiting for him, the next main
 *      chapter waits too. Before this, a life of six reached twenty-one with the drawer of seven still offered.
 *   2. AN ELECTIVE BELONGS TO ITS STAGE. A small chapter of childhood (a card, a path scene, a biography) that was never
 *      taken is not offered to a man of twenty: it closes when the stage it was written for is behind him.
 *   3. ONE CHAPTER AT A TIME. While a shared chapter is in front of him, the club's own chapter (`local-*`, `found-*`) waits for the
 *      next free day, so two chapters never fight over the same afternoon.
 */
import {passedFlag} from '../roam'
import {STAGES, type Mission, type StageId, type StoryState} from './types'
import {CHAPTERS, CHAPTERS_LATE} from './script'
import {behind} from './first-day'

/** the shared chapters every life lives, in the screenplay's order */
export const CORE: readonly string[] = [...CHAPTERS, ...CHAPTERS_LATE].map(c => c.id)
const CORE_SET = new Set(CORE)
export const isCore = (id: string): boolean => CORE_SET.has(id)
/**
 * Rule 5 (29.12.2026, played from the first morning): A YEAR IS LIVED BEFORE IT TURNS. The bread with half the scarf, the
 * voice he finds on the dial and the left foot against the wall are written for the boy of six, and nobody of six ever
 * met them: the first match turned the year the moment it ended, and they lay in the list of a boy of seven under
 * the next chapter. So these few hold their year open, in this order; they hold nothing once the year is behind him.
 */
export const OF_A_YEAR: readonly string[] = ['half-a-loaf', 'm01-frequency', 'm02-left-foot']
export const isOfAYear = (id: string): boolean => OF_A_YEAR.includes(id)
/** the shared chapters lived before the main chapter of their own age (the first morning comes before the first match) */
export const BEFORE_SAME_AGE: ReadonlySet<string> = new Set(['one-ticket', 'the-street-empties', 'open-radio', 'open-wall'])
/** a club's own station whose recorded night came before the night the main chapter of the same age stands on: that
 *  chapter waits for it, so no life walks back to an earlier night (held by tests/life-plate-year.test.ts) */
export const NIGHT_BEFORE: Readonly<Record<string, readonly string[]>> = {'know-in-time': ['hta-another-home'], 'away-abroad': ['hta-sixteen-years', 'pao-other-side'], 'first-away': ['pao-the-chair']}
/** the other way round: a club's own station whose night came after the night of a main chapter of younger years waits for that chapter, as long as it is still in front of him */
export const NIGHT_AFTER: Readonly<Record<string, string>> = {'hta-how-many': 'no-ticket'}
export const tooSoon = (id: string, state: Pick<StoryState, 'done'>, isAhead: (chapter: string) => boolean): boolean => { const c = NIGHT_AFTER[id]; return !!c && !state.done.includes(c) && isAhead(c) }

/**
 * Rule 4 (28.12.2026): A NIGHT OF THE CLUB IS NEVER PASSED BY. A club's own station stands on a real night. A boy who
 * followed the story from chapter to chapter turned twenty-two and then twenty-three with the title and the cup still
 * offered to him in the list, and nobody ever said that they had happened. So the life moves on to a station's own year
 * (`director.nextAge`), and the next chapter of a later year waits for it: he is there, or hears it, or stays away, by
 * the way he picks; the night itself is not skipped.
 */
export const isStation = (m: Pick<Mission, 'id' | 'kind' | 'aftermath'>): boolean => m.kind === 'side' && m.aftermath.some(e => 'flag' in e && e.flag === `track:${m.id}:where`)

/** (the life also moves on to a shared chapter's own age: `director.nextAge`) */
const stageIx = (age: number): number => { const i = STAGES.findIndex(s => age >= s.ages[0] && age <= s.ages[1]); return i < 0 ? STAGES.length - 1 : i }
export const stageAtAge = (age: number): StageId => STAGES[stageIx(age)]!.id

/** a small chapter he may take or leave: not shared, not a big night's week, not a club's own track, not the ending's chain */
export function isElective(m: Pick<Mission, 'id' | 'kind' | 'prep' | 'needs'>): boolean {
  if (m.kind !== 'side' || isCore(m.id) || m.prep) return false
  if ((m.needs?.has ?? []).some(f => f.startsWith('track:'))) return false
  // (growing up is never closed by a stage: the licence and the move out wait for him: grownup.ts)
  return !/^(found-|famend|last-|drive-|move-)/.test(m.id)
}

/** rule 2: an elective whose stage is behind him */
export const expired = (state: Pick<StoryState, 'age'> & {flags?: StoryState['flags']}, m: Pick<Mission, 'id' | 'kind' | 'prep' | 'needs' | 'age'>): boolean =>
  isElective(m) && (stageIx(state.age) > stageIx(m.age) + grace(m.id) || state.flags?.[passedFlag(m.id)] === true)
/** what may pass him by while he roams (roam.ts): a small thing of a person, and never a night of his club, a year's own chapter or a matchday's */
export const mayPassBy = (m: Pick<Mission, 'id' | 'kind' | 'prep' | 'needs' | 'aftermath' | 'day'>): boolean => isElective(m) && m.day !== 'matchday' && !isStation(m) && !isOfAYear(m.id)
/** a biography's beat stays open one stage longer: the lean that opens it can land on the very chapter that ends its
 *  stage (F10 and F11 lean to the away life at 18 and 19), and a lean with no way left to follow it is a hole (audit, 16.12.2026) */
/** (so does an arc of the screenplay: somebody who came over with a thing of his own may be what the last weeks of a stage
 *  went on, and the arc is still his the year after) */
const grace = (id: string): number => (id.startsWith('bio-') || id.startsWith('arc-') ? 1 : 0)

/**
 * Rule 1: the shared chapter the next main chapter waits for, or null. `available` says whether a mission could be
 * offered now (its age is reached and its needs hold): a chapter that cannot be offered never holds anything up.
 */
export function heldBy(state: Pick<StoryState, 'age' | 'done'>, next: Pick<Mission, 'id' | 'age'> | null, available: (id: string) => boolean, stations: readonly Pick<Mission, 'id' | 'age'>[] = []): string | null {
  if (!next) return null
  const station = state.age === next.age ? NIGHT_BEFORE[next.id]?.find(s => !state.done.includes(s) && available(s)) : undefined
  if (station) return station
  const night = stations.find(s => s.age < next.age && !state.done.includes(s.id) && available(s.id))
  if (night) return night.id
  for (const id of CORE) {
    if (behind(state, id) || !available(id)) continue
    const c = [...CHAPTERS, ...CHAPTERS_LATE].find(x => x.id === id)!
    if (c.age < next.age || (c.age === next.age && BEFORE_SAME_AGE.has(id))) return id
  }
  return null
}

/** rule 3: the club's own chapter waits while a shared one is in front of him */
export const isLocal = (id: string): boolean => id.startsWith('local-') || id.startsWith('found-')
