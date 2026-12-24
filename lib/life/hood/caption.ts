/**
 * LIFE · the hood — THE CAPTION (the screenplay's R-STORY: "to edit an exact caption from a partial account and a match
 * report"; the report §5: knowing, not running). Pure.
 *
 * The morning after, he cuts the night out of the paper (home.ts). Then the cutting wants a line under it, in his hand.
 * He has a partial account — what somebody at home says our side scored, which is the row's own number — and he has to
 * remember the rest: three lines, one of them the night as the archive records it, the other two a goal out on the
 * other side. Getting it wrong costs nothing: he checks it against the cutting, crosses it out and writes again.
 * Getting it right the first time is a teller's pride. Every number on the card comes from the one recorded row.
 */
import {scoreShown} from '@/lib/life/hood/i18n/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {clipFlag} from './home'

export const CAPTION_AGE = 9
export const captionFlag = (mission: string) => `caption:${mission}`
export type Caption = {of: string; night: ArchiveRef; /** what our side scored, as the row has it */ ours: number; lines: string[]; right: number}

const line = (m: NonNullable<ArchiveRef['match']>, theirs: number) => m.us === 'home' ? scoreShown(m.home, m.homeGoals, theirs, m.away) : scoreShown(m.home, theirs, m.awayGoals, m.away)
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/** the caption that waits on the table: the newest night he has cut out and not yet written under */
export function captionFor(o: {age: number; done: readonly string[]; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): Caption | null {
  if (o.age < CAPTION_AGE) return null
  for (let i = o.done.length - 1; i >= 0; i--) { const id = o.done[i]!, n = o.nights[id], m = n?.match
    if (!n || !m || !o.flags[clipFlag(id)] || o.flags[captionFlag(id)]) continue
    const ours = m.us === 'home' ? m.homeGoals : m.awayGoals, theirs = m.us === 'home' ? m.awayGoals : m.homeGoals
    // the two wrong lines are a goal out on the other side (never below nil, never the same line twice)
    const wrong = theirs === 0 ? [1, 2] : [theirs - 1, theirs + 1], all = [theirs, ...wrong], h = hash(n.factId), order = [0, 1, 2].sort((a, b) => ((h >> (a * 5)) & 31) - ((h >> (b * 5)) & 31) || a - b)
    return {of: id, night: n, ours, lines: order.map(k => line(m, all[k]!)), right: order.indexOf(0)} }
  return null
}
