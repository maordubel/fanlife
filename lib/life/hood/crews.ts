/**
 * LIFE · the people who come and go together: the school's children in its yard while there is a school day, and the knot of
 * supporters at the ground's gate only when there is a match (owner, 23.12.2026: "a crowd in the stadium only during a
 * match"; rule life-ground-empty holds for its gate too), and everybody along the barrier inside it. Pure: the host asks who is here, takes the others off the level
 * (a stander is a solid body) and the picture leaves them undrawn.
 */
import type {Stander} from '@/lib/life/rush/level'
import {yardOpen} from './school'

export type Crew = NonNullable<Stander['crew']>
export const crewHere = (crew: Crew | undefined, o: {clock: number; /** groundDay.ts → groundFull */ ground: boolean}): boolean =>
  crew === 'yard' ? yardOpen(o.clock) : crew === 'gate' || crew === 'terrace' ? o.ground : true

/** the level's standers as they are now: `all` is everybody who ever stands there. Null when nothing changed. */
export function crewsNow(standers: readonly Stander[], crews: readonly Stander[], o: {clock: number; ground: boolean}): Stander[] | null {
  const here = new Set(standers), want = crews.filter(s => crewHere(s.crew, o)), wanted = new Set(want)
  if (!want.some(s => !here.has(s)) && !crews.some(s => here.has(s) && !wanted.has(s))) return null
  return [...standers.filter(s => !s.crew), ...want]
}
