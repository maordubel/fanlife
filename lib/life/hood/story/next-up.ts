/**
 * THE MATCH GOES ON. The small chapters of a matchday are pieces of one match (story/slice.ts), told one after another: the
 * kick-off, the goal, the whistle, the way out. After each of them he was put back at his own front door, 1,600 metres from
 * the grass, and somebody came up to him in the street with the next minute of the match he had just been taken out of (seen
 * 28.12.2026, half-time played through). Now he stays where he is: his card goes, a little of the match has gone by, and
 * whoever has the next moment for him is already at his shoulder. Pure.
 */
import {sliceLine, sliceOf} from './job'
import {MATCH_SECONDS, minuteAt} from '../liveMatch'
import {sliceMatch, SLICES} from './slice'
import {resolve, sameMatchday, stepsOf} from './director'
import type {PersonId} from '../types'
import type {Mission, StoryState} from './types'

/** where the next moment finds him: in his place at the rail; under the stand, where the break is; or in his place with the match over and the stairs filling */
export type NextUp = {id: string; who: PersonId; at: 'rail' | 'under' | 'out'}
/** the moment that is said to somebody who is not back in his place yet ("and you are still down here?") */
const UNDER: ReadonlySet<string> = new Set(['md12-back'])
/** the way out of the ground: it is asked in the stand, and walked after it */
const OUT = 'md18-way-out'
/** ways that begin with the stairs down, whatever he stands on: the counter and the crush are under the stand */
const DOWN: ReadonlySet<string> = new Set(['md11-halftime/buy', 'md11-halftime/concourse'])

/** the next moment of the same match, for one who has just lived `was` by `way` and still stands there; null: his day goes on somewhere else */
export function nextUp(s: StoryState, was: Mission, way: string, next: Mission | null): NextUp | null {
  const a = sliceOf(was, way); if (!a || !next || !sameMatchday(s, was)) return null
  const who = next.giver as PersonId
  if (next.id === OUT) return a.from !== null && sliceMatch(a).seconds <= a.from + a.last ? {id: next.id, who, at: 'out'} : null
  const b = SLICES[next.id]; if (!b || !next.approaches.some(x => sliceOf(next, x.id)) || b.from === null || (a.from ?? -1) >= b.from) return null
  return {id: next.id, who, at: UNDER.has(next.id) ? 'under' : 'rail'}
}

/** what the glass says as the card goes: where in the match he is now, never what the score is */
export function upSlate(up: NextUp): {key: 'hood.up.on' | 'hood.up.half' | 'hood.up.after'; minute: number | null} {
  const s = SLICES[up.id]
  if (up.at === 'under') return {key: 'hood.up.half', minute: null}
  if (!s || s.from === null || s.from >= MATCH_SECONDS) return {key: 'hood.up.after', minute: null}
  if (s.rest) return {key: 'hood.up.half', minute: null}
  const m = sliceMatch(s); return {key: 'hood.up.on', minute: minuteAt(s.from, m.seconds, m.long)}
}

/** he is in the stand already: how many steps of this way are behind him (the gate, the climb). 0: it is walked as it is written */
export function stepsBehind(m: Mission, way: string): number {
  if (!sliceOf(m, way) || DOWN.has(`${m.id}/${way}`)) return 0
  const own = stepsOf(m, way), line = sliceLine(m, way)?.say, left = own.filter(x => !(line && x.do === 'talk' && x.say === line))
  if (!left.every(x => x.do === 'reach' && x.at === 'ground')) return 0
  // (one written step to the ground is two in the street, the gate and then his place: job.ts → toHoodJob)
  return Math.max(1, left.length - 1)
}

/** what is said about the whistle is said after it: "that's it, it is over" waits for the end, "a quarter of an hour" for the break (the second of the match clock he hears first) */
const HEARS: Readonly<Record<string, number>> = {'md16-whistle': MATCH_SECONDS, 'md11-halftime': MATCH_SECONDS / 2}
/** he stands in it this long before that whistle goes, and as long as a breath after it (seconds) */
const RUN_IN = 2.4
/** where the match is as his card goes, when the next word waits for its whistle; null: it is on its way to his moment, as for one who comes up the stairs */
export const hearsFrom = (up: NextUp): number | null => { const s = up.at === 'rail' ? HEARS[up.id] : undefined; return s === undefined ? null : s - RUN_IN }
/** how long he sees where he is before anybody speaks */
export const upBreath = (up: NextUp): number => UP_BREATH + (hearsFrom(up) === null ? 0 : RUN_IN)

/** he sees where he is before anybody speaks (seconds) */
const UP_BREATH = 2.6

/**
 * This was the last thing the afternoon asks of him, and the match is not over: the rest of it is seen, to the whistle and out
 * through the passage (film.ts → MATCH_REST), and only then his street. A match he was in for one minute of the thirty-ninth, and
 * then his own front door, was no match at all (seen 28.12.2026, the song played through). `sec`: where the match is; null: it
 * has not begun (the warm-up).
 */
export function restOf(s: StoryState, was: Mission, way: string, choice: string | null, sec: number | null, focus: (after: StoryState) => Mission | null): boolean {
  if (!sliceOf(was, way) || (sec !== null && sec >= MATCH_SECONDS)) return false
  const after = resolve(s, choice).state; return nextUp(after, was, way, focus(after)) === null
}
