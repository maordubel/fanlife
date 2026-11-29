/**
 * LIFE · the hood — THE OPENING (the owner's screenplay, the first ten minutes: "a room, from a low point of view …
 * who listens finds the radio without an arrow"). Pure.
 *
 * A new life does not begin on the pavement with Dad already talking. It begins in his own room, with the stick in his
 * hand at once. The flat is on the way out: the radio in the living room is on (a matchday evening carries the night,
 * matchday.ts), the table, the hall, the door. Dad is where he always is, on his step, and his offer is made when the
 * boy comes out to him — face to face, not through two walls. A life that is continued, or one the QA stand opens at a
 * later chapter, starts where it was.
 */
import {HOME, roomAt, type HomePlan} from './places/home'

/** how near his father he has to come, outside, for the offer to be made */
export const CALL_R = 4.5

/** where he wakes: on his feet beside the bed, turned to the doorway of his room */
export function wakeSpot(p: HomePlan): {x: number; z: number; heading: number} {
  const at = p.spots.bed, xh = p.wallX - HOME.hall, door = {x: xh - 1.7, z: p.door.z - 3}
  return {x: at.x, z: at.z, heading: Math.atan2(door.x - at.x, door.z - at.z)}
}

/** the offer that waits for him is made now: he is out of the flat and beside the one who has it */
export function offerNow(o: {home: HomePlan | null | undefined; hero: {x: number; z: number}; giver: {x: number; z: number} | null | undefined}): boolean {
  if (!o.giver) return true
  if (o.home && roomAt(o.home, o.hero.x, o.hero.z)) return false
  return Math.hypot(o.giver.x - o.hero.x, o.giver.z - o.hero.z) <= CALL_R
}
