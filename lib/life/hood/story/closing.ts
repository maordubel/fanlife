/**
 * LIFE · the hood — THE GAME AT THE END OF AN ERRAND (owner, 27.12.2026: "in direct connection to the script, with the right
 * people"). A way plays its own game on the road (`way-acts.ts`); this is the one that belongs to the last word of a chapter,
 * whatever way he took to it. It is played when he stands in front of the person with everything he was sent for, and that
 * person says their last line when it is over, never before: the line is about what the two of them have just done.
 *
 * The life keeps `close:<mission>` (`owed` from the moment it is asked for, `said` once it is behind him), so a page that is
 * closed in the middle of it opens on it again, and it is played once.
 */
import {WIND_ID} from '../acts3d/wind'
import type {ActId} from './script/types'
import type {StoryState} from './types'

export type Closing = {mission: string; /** the chapter's last line */ line: string; act: ActId}
export const CLOSING: readonly Closing[] = [
  // the batteries are in and the scarf is home: Dad holds one end of it, and he turns
  {mission: 'first-noise', line: 'story.s.first-noise.dad', act: WIND_ID as ActId},
]
export const closeFlag = (mission: string): string => `close:${mission}`
type S = Pick<StoryState, 'flags'>
/** the game this line waits for: it has not been played in this life */
export function closingBefore(line: string, plan: string | null | undefined, s: S): Closing | null {
  const c = CLOSING.find(x => x.line === line); if (!c || c.mission !== (plan ?? '').split('/')[0]) return null
  return s.flags[closeFlag(c.mission)] === 'said' ? null : c
}
/** a chapter whose end is waiting for its game (or for the line after it) */
export function closingOwed(plan: string | null | undefined, s: S): Closing | null {
  const m = (plan ?? '').split('/')[0], c = CLOSING.find(x => x.mission === m); return c && s.flags[closeFlag(c.mission)] === 'owed' ? c : null
}
