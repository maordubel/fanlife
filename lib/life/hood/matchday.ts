/**
 * LIFE · the matchday inside the ground, read from the life and the archive. Pure.
 * Tonight's night is the recorded night of the chapter he is living, on a matchday. A goal is shown only on a night the
 * archive records the club scoring (a personal chapter has no score, so it has no goal of ours). The goal comes a while
 * after kick-off: at the barrier he sees it (the film); anywhere else he hears it — the roar from inside is the other
 * way of knowing, and the life keeps which one it was.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'

export const GOAL_AFTER = 22
export const goalFlag = (mission: string) => `stand:goal:${mission}`
export type GoalHow = 'seen' | 'heard'

/** the recorded night of the open chapter, on a matchday (day 6); null on any other day or for a personal chapter */
export function tonightOf(o: {open: string | null | undefined; day: number; nights: Readonly<Record<string, ArchiveRef>>}): {of: string; night: ArchiveRef} | null {
  if (o.day !== 6 || !o.open) return null
  const night = o.nights[o.open]
  return night ? {of: o.open, night} : null
}
/** the goals the archive records for the club that night; 0 when it records none or could not read the score */
export const ourGoals = (n: ArchiveRef | null | undefined): number => { const m = n?.match; return m ? (m.us === 'home' ? m.homeGoals : m.awayGoals) : 0 }
/** a goal is due tonight and has not been lived yet */
export function goalDue(o: {open: string | null | undefined; day: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {of: string; night: ArchiveRef} | null {
  const t = tonightOf(o)
  return t && ourGoals(t.night) > 0 && !o.flags[goalFlag(t.of)] ? t : null
}
