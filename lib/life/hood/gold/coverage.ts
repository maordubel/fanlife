/**
 * LIFE · GOLD coverage (pure): every source id of the owner's GOLD production bible, mapped to the mission that plays it.
 * A source id is played by the mission of the same id, or by a GOLD module chapter whose scene is that id (MD01 → md01-…).
 * Rule: docs/rules/life-gold-bible.md. Test: tests/life-gold-coverage.test.ts.
 */
import BIBLE from './bible-ids.json'
import {MISSIONS} from '../story/director'

export type BibleId = {id: string; kind: 'source' | 'module'}
export const BIBLE_IDS: readonly BibleId[] = (BIBLE as {ids: BibleId[]}).ids

/** the mission that plays a source id, or null when the game has none */
export function missionFor(sourceId: string): string | null {
  for (const m of MISSIONS) if (m.id === sourceId || (m.shared ?? []).includes(sourceId)) return m.id
  return null
}

/** the whole map: played, and what is still missing */
export function coverage(): {played: number; total: number; missing: string[]} {
  const missing = BIBLE_IDS.filter(b => !missionFor(b.id)).map(b => b.id)
  return {played: BIBLE_IDS.length - missing.length, total: BIBLE_IDS.length, missing}
}
