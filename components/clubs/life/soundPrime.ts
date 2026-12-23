import type {MusicTrack} from '@/lib/life/hood/music'
import {LifeSound} from './sound'

/**
 * LIFE · the sound of the opening. A browser gives sound only to a tap, and the last tap before the opening film is
 * "start a new life" on the entry screen. The sound is opened there, inside that tap, and waits here for the game.
 */
/** the opening film's own track (film.ts says the same: tests/life-first-run.test.ts) */
export const OPENING_TRACK: MusicTrack = 'against-the-concrete-wall'
let waiting: LifeSound | null = null
export function primeSound() {
  try { waiting?.close(); waiting = new LifeSound(); waiting.prime(OPENING_TRACK) } catch { waiting = null }
}
/** the game takes it once */
export function takeSound(): LifeSound | null { const s = waiting; waiting = null; return s }
