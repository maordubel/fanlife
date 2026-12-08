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

/** a mission that takes him to the ground for the night itself (the track says where the moment is lived; the written life ends at the ground) */
export function toTheGround(m: Pick<Mission, 'id' | 'day' | 'place' | 'converge'>): boolean {
  if (m.day !== 'matchday') return false
  const t = trackOfMission(m.id)
  if (t) return t.stations.some(s => `${t.key}-${s.n}` === m.id && s.where === 'stand')
  return m.place === 'ground' || (m.converge.do === 'reach' && m.converge.at === 'ground')
}

/** he has just reached `place`: does the first arrival play now? */
export function arrivalDue(o: {place: PlaceId | null; flags: Readonly<Record<string, unknown>>; open: Pick<Mission, 'id' | 'day' | 'place' | 'converge'> | null}): 'film' | 'mark' | null {
  if (o.place !== 'ground' || o.flags[ARRIVAL_FLAG] || !o.open || !toTheGround(o.open)) return null
  return ARRIVAL_COVERED.has(o.open.id) ? 'mark' : 'film'
}

/** the film a new life opens on before the room: the screenplay's OPEN.01, on the shoulders, for every club (the entry round,
 * 7.12.2026: "for other clubs stage the embrace at a verified home goal or use the final whistle" — the film shows neither a
 * goal nor a result, only the noise) */
export const openingFilm = (_club: string): 'on-the-shoulders' => 'on-the-shoulders'
