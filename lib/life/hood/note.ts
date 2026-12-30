/**
 * LIFE · the hood — THE NOTE (the owner's screenplay, "Dad's note": the first leg in old pencil on the back of tonight;
 * "Turn it over"). Pure.
 *
 * A two-legged tie is lived over two nights, and a child sees only tonight's score. The note is how he learns the sum.
 * After a chapter whose night is the second leg of a tie the archive records both legs of, he holds the note: tonight
 * on the front, the first night on the back. Turning it over is his; then one gesture, not an answer box:
 *   - WRITE: he writes the two nights together and rings the goals scored away. He has understood it himself (Dad).
 *   - FOLD: he folds it away and his mate explains on the way home (his mate).
 * The sum is arithmetic on two recorded rows. Who went through is NOT said: the rule that decided it is not in the row.
 */
import {clubShown, scoreShown} from '@/lib/life/hood/i18n/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'

export const noteFlag = (mission: string) => `note:${mission}`
export type NoteHow = 'written' | 'folded'
export type Note = {
  /** tonight, as the row has it */ front: {date: string | null; line: string}
  /** the first night, in pencil */ back: {date: string | null; line: string}
  /** the two nights together, one side then the other */ sum: {a: string; an: number; b: string; bn: number}
  /** goals scored away from home over the two nights, by side */ away: {a: number; b: number}
}

/** the note for a chapter, or null when the night is no second leg (or the rows do not name the same two sides) */
export function noteOf(night: ArchiveRef | null | undefined, leg: ArchiveRef | null | undefined): Note | null {
  const m2 = night?.match, m1 = leg?.match
  if (!night || !leg || !m2 || !m1 || m1.home !== m2.away || m1.away !== m2.home) return null
  const line = (m: NonNullable<ArchiveRef['match']>) => scoreShown(m.home, m.homeGoals, m.awayGoals, m.away)
  // side a is tonight's home side: its goals tonight at home, and in the first night away
  return {front: {date: night.on ?? null, line: line(m2)}, back: {date: leg.on ?? null, line: line(m1)},
    sum: {a: clubShown(m2.home), an: m2.homeGoals + m1.awayGoals, b: clubShown(m2.away), bn: m2.awayGoals + m1.homeGoals}, away: {a: m1.awayGoals, b: m2.awayGoals}}
}
export const noteHow = (flags: Readonly<Record<string, unknown>>, mission: string): NoteHow | null => { const v = flags[noteFlag(mission)]; return v === 'written' || v === 'folded' ? v : null }
