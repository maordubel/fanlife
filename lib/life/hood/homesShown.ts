/**
 * LIFE · A HOME IS SHOWN WHEN THE STORY COMES TO IT (owner, 24.12.2026: "there are rooms that must be revealed only at the
 * right moment, and their signs with them, for example the flat of our character's adult life"). Pure.
 *
 * The street's places are of two kinds. A café, a ticket office, a station, a workshop, a shop: anybody's, open from the
 * first day (rule life-gold-open-world). And the homes he may one day live in: until his story reaches them each is
 * somebody else's front door. It has no sign, no name on the map, no line in his notebook, and it does not open.
 *
 * The three flats come in together, the moment he goes out to look for one ("move-out": he walks to each and picks), and
 * from then on he knows them. The family home comes in the grown years, to a man who has left his parents'.
 */
import {INK_FROM, INK_ROOM} from './ink'
import type {VenueId} from './places/venue'
import {MOVE_FROM, MOVE_OUT, OWN_HOME} from './story/grownup'

export type HomeId = Extract<VenueId, 'flat_cheap' | 'flat_average' | 'flat_luxury' | 'adult_home'>
export const HOMES: readonly HomeId[] = ['flat_cheap', 'flat_average', 'flat_luxury', 'adult_home']
/** the grown years open (story/stages.ts: `adult`) */
export const FAMILY_FROM = 31
type Life = {age: number; flags: Readonly<Record<string, unknown>>; /** the mission he is on now, or none */ mission: string | null}

export function homeShown(id: HomeId, s: Life): boolean {
  if (id === 'adult_home') return !!s.flags[OWN_HOME] && s.age >= FAMILY_FROM
  return !!s.flags[OWN_HOME] || (s.age >= MOVE_FROM && s.mission === MOVE_OUT)
}
/** every front door that may be shut to him: the homes, and the tattoo artist's, who takes nobody under sixteen (hood/ink.ts) */
export const SHUTTABLE: readonly VenueId[] = [...HOMES, INK_ROOM]
/** the front doors that are not his story's yet */
export const homesShut = (s: Life): ReadonlySet<string> => new Set<string>([...HOMES.filter(id => !homeShown(id, s)), ...(s.age < INK_FROM ? [INK_ROOM] : [])])

/** he walks up to a shut home as to a wall: where he is held along its whole front, or null when he is not at it (in the
 *  city a front is drawn and not solid, so holding the doorway alone let him in beside it: review, 24.12.2026) */
export const DOOR_HOLD = 0.55
type Front = {door: {x: number; w: number}; lot: {x0: number; x1: number}; frontZ: number; dir: number}
/** he is at the door itself, and not along the wall beside it */
export const atDoor = (p: Pick<Front, 'door'>, x: number): boolean => Math.abs(x - p.door.x) < p.door.w / 2 + 0.3
export function heldAt(p: Front, x: number, z: number): number | null {
  const deep = (z - p.frontZ) * p.dir
  return x > p.lot.x0 - 0.05 && x < p.lot.x1 + 0.05 && deep > -DOOR_HOLD && deep < (atDoor(p, x) ? 1.6 : 0.5) ? p.frontZ - p.dir * DOOR_HOLD : null
}
