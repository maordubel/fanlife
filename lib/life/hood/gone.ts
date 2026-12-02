/**
 * LIFE · the hood — who is not in the street any more (Dad after the empty seat, owner's screenplay 4.5). Pure but for
 * the level it marks: the person and his standing body are neither talked to (`run.ts → personNear`) nor solid
 * (`rush/sim.ts`); the stage stops drawing him (`stage.setGone`). Marking again with nobody brings them back.
 */
import type {Level} from '@/lib/life/rush/level'

export function setGone(level: Level, ids: readonly string[]): void {
  for (const p of level.hood?.people ?? []) {
    const gone = ids.includes(p.id)
    p.gone = gone
    // the person's own body among the standers (laid at his spot by hood/level.ts)
    for (const s of level.standers) if (s.hidden && s.x === p.x && s.z === p.z) s.gone = gone
  }
}
