/**
 * What the home holds today, read from the life (the flat itself is `places/home.ts`). Pure.
 * The morning after a night the archive dates, the paper is on the living-room table with that night's report in it:
 * he walks to the table and cuts it out, and it is kept (the stub in the cupboard carries the clipping's edge).
 * A boy does it (eight to fourteen); the newest lived night first; a night is cut out once.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'

export const clipFlag = (mission: string) => `home:clip:${mission}`
export const CLIP_PAY = 2
export type MorningAfter = {of: string; night: ArchiveRef}

export function morningAfter(o: {age: number; /** chapters lived, oldest first */ done: readonly string[]; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): MorningAfter | null {
  if (o.age < 8 || o.age > 14) return null
  for (let i = o.done.length - 1; i >= 0; i--) { const id = o.done[i]!, n = o.nights[id]; if (n && n.precision === 'day' && !o.flags[clipFlag(id)]) return {of: id, night: n} }
  return null
}
