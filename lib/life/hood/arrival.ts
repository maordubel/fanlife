/**
 * LIFE · the hood — THE FIRST ARRIVAL at the ground (directors' book, 1.12.2026, every club). Pure.
 *
 * The first time he physically reaches the ground for a night, the film `first-arrival` plays (film.ts): the road, his
 * father's shoulder, the child's look; control comes back only after it. Never in free roam (nobody took him), never on
 * an away night heard at home (he is not there), never twice. The written life's own first time in (`the-way-in`) has its
 * walk with Dad already (`with-dad`), so that chapter marks the arrival without a second film.
 */
import type {PlaceId} from './types'
import type {Mission} from './story/types'
import {trackOfMission} from './story/tracks'

export const ARRIVAL_FLAG = 'story:first-arrival'
/** chapters whose own film is already the walk in */
export const ARRIVAL_COVERED: ReadonlySet<string> = new Set(['the-way-in'])
/** chapters whose walk in with Dad plays AT the gate, so the night is then lived in the stand (owner, 19.12.2026: "connect
 * everything", "the match is the centre": the 1–0 of 24.5.1986 is lived from a child's height, the same gate at sixteen and at
 * thirty-four likewise; the night is no longer skipped over at the turnstile) */
export const WALK_IN_AT_GATE: ReadonlySet<string> = new Set(['the-way-in', 'the-same-step', 'their-first'])
export const walkInFlag = (id: string): string => `story:walk-in:${id}`

/** a mission that takes him to the ground for the night itself (the track says where the moment is lived; the written life ends at the ground) */
export function toTheGround(m: Pick<Mission, 'id' | 'day' | 'place' | 'converge'>): boolean {
  if (m.day !== 'matchday') return false
  const t = trackOfMission(m.id)
  if (t) return t.stations.some(s => `${t.key}-${s.n}` === m.id && s.where === 'stand')
  return m.place === 'ground' || (m.converge.do === 'reach' && m.converge.at === 'ground')
}

/** he has just reached `place`: does the first arrival play now? */
export function arrivalDue(o: {place: PlaceId | null; flags: Readonly<Record<string, unknown>>; open: Pick<Mission, 'id' | 'day' | 'place' | 'converge'> | null; /** his way has slipped (late, seen): he does not walk in on time, so the walk in is not played (Pilot A: the gate he reaches late or shut is its own beat, after his answer to the card) */ slipped?: boolean}): 'film' | 'mark' | 'walk' | null {
  // the chapter's own walk in plays at the gate, once, whatever earlier nights brought him here
  if (o.place === 'ground' && o.open && WALK_IN_AT_GATE.has(o.open.id) && !o.flags[walkInFlag(o.open.id)] && toTheGround(o.open)) return o.slipped ? null : 'walk'
  if (o.place !== 'ground' || o.flags[ARRIVAL_FLAG] || !o.open || !toTheGround(o.open)) return null
  return ARRIVAL_COVERED.has(o.open.id) ? 'mark' : 'film'
}

/** the film a new life opens on before the room: the screenplay's OPEN.01, on the shoulders, for every club (the entry round,
 * 7.12.2026: "for other clubs stage the embrace at a verified home goal or use the final whistle" — the film shows neither a
 * goal nor a result, only the noise) */
export const openingFilm = (_club: string): 'on-the-shoulders' => 'on-the-shoulders'
