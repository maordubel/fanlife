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

/** how far from his father a new life hands him the stick: near enough to see him, far enough that walking there is the first thing he learns */
export const STEP_GAP = 6.5

/**
 * Where a new life gets the stick (owner, 18.12.2026: "a hook, not standing oddly at an odd angle in a room; something
 * that helps a first-time player connect, understand and want to play"): out on the street, his father in front of him a
 * short walk away and in the picture, the camera behind his shoulder with room for it. A ring round the father is
 * searched: walkable, outside the flat, open behind him (where the lens stands), the street running on behind his
 * father, nearest his own door.
 */
export function stepSpot(o: {door: {x: number; z: number}; giver: {x: number; z: number}; ok: (x: number, z: number) => boolean; inside?: (x: number, z: number) => boolean}): {x: number; z: number; heading: number} {
  const free = (x: number, z: number) => o.ok(x, z) && !(o.inside?.(x, z))
  let best: {x: number; z: number; score: number} | null = null
  for (const r of [STEP_GAP, STEP_GAP - 1, STEP_GAP + 1, 5, 8]) for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), x = o.giver.x + ux * r, z = o.giver.z + uz * r
    if (!free(x, z)) continue
    // the walk to him is open, and so is the ground behind him where the camera stands
    let line = 0; for (const t of [0.25, 0.5, 0.75]) if (free(o.giver.x + ux * r * t, o.giver.z + uz * r * t)) line++
    let back = 0; for (const b of [1.5, 3, 4.5]) if (free(x + ux * b, z + uz * b)) back++
    // and past his father the picture runs on down the street, not into a wall a step behind him
    let past = 0; for (const p of [3, 7, 12, 18]) { if (!free(o.giver.x - ux * p, o.giver.z - uz * p)) break; past++ }
    const score = line * 3 + back * 2 + past * 1.2 - Math.hypot(x - o.door.x, z - o.door.z) * 0.05 - Math.abs(r - STEP_GAP) * 0.5
    if (!best || score > best.score) best = {x, z, score}
  }
  const at = best ?? {x: o.giver.x, z: o.giver.z + STEP_GAP}
  return {x: at.x, z: at.z, heading: Math.atan2(o.giver.x - at.x, o.giver.z - at.z)}
}

/** which way he looks when he comes out of his door: the way he is given while it is open before him, else the most open one nearest to it (a boy stood a whole minute with his nose to a meter box, 29.12.2026) */
export const LOOK = {far: 14, step: 0.7} as const
export function openLook(at: {x: number; z: number}, yaw: number, ok: (x: number, z: number) => boolean): number {
  const run = (a: number): number => { let d = 0; while (d < LOOK.far && ok(at.x + Math.sin(a) * (d + LOOK.step), at.z + Math.cos(a) * (d + LOOK.step))) d += LOOK.step; return d }
  if (run(yaw) >= LOOK.far * 0.7) return yaw
  let best = yaw, most = -Infinity
  for (let k = 0; k < 24; k++) { const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12, n = Math.min(run(yaw + off), LOOK.far) - Math.abs(off) * 0.8; if (n > most) { most = n; best = yaw + off } }
  return best
}
/** `fly`: where the lens comes down from (film.ts → landing): metres behind him and to the side, the whole way through clear air */
export type OpenSpot = {x: number; z: number; heading: number; fly: {back: number; side: number}}
/**
 * THE FIRST PICTURE HE PLAYS IN (owner, 29.12.2026: "beautiful, impressive and open, not on the door"). Chosen by eye on frames of
 * the real street, one a club: a few steps from home, the street running away in front of him; his father comes out to him.
 * A club with no place of its own yet, or a place something now stands on, starts in front of his father (`stepSpot`).
 */
export const OPEN_SPOTS: Readonly<Record<string, OpenSpot>> = {
  'hapoel-tel-aviv': {x: 41.3, z: -14.7, heading: 2.84, fly: {back: 36, side: -5}}, // Shalom Aleichem, open to its far end, the palms, the evening low on the asphalt
  panathinaikos: {x: 6.5, z: -28.3, heading: 0.52, fly: {back: 34, side: 2}}, // the edge of the square: the backgammon players, the periptero, the blocks over the trees
}
export const openSpot = (club: string, ok: (x: number, z: number) => boolean): OpenSpot | null => { const s = OPEN_SPOTS[club]; return s && ok(s.x, s.z) ? s : null }
