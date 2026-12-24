/**
 * LIFE · the hood — WHAT A NIGHT CAME TO. A cup final that ends level is won or lost all the same, and a draw can carry a
 * title: the score alone says neither. The record does: the row's own `decided`, or its own words ("won 4-2 on penalties").
 * Everybody who asks how a night ended for the club asks here (the whistle, the walk home, the street next day, Dad's radio).
 */
import type {ArchiveRef, MatchFacts} from '../universal/types'

type Night = {match?: Partial<Pick<MatchFacts, 'result' | 'note' | 'decided' | 'us' | 'home' | 'away'>> | null; hint?: string; title?: string} | null | undefined
// (a sentence with another subject, "Sarajevo won 4-1 on penalties", is somebody else's shoot-out)
const SHOOT_OUT = /(?:(\S+)\s+)?\b(won|lost) (?:\d+[-–]\d+ )?on penalties\b/i, NAME = /^\p{Lu}.*[^,;:.)]$/u

/** won or lost on something the score does not show; null when the score says it all */
export function decidedOf(n: Night): 'won' | 'lost' | null {
  if (!n?.match || n.match.result !== 'drew') return null
  if (n.match.decided) return n.match.decided
  const said = SHOOT_OUT.exec(`${n.match.note ?? ''} · ${n.hint ?? ''} · ${n.title ?? ''}`)
  // the word before it: a name that is not ours is another side's night
  const ours = n.match.us ? (n.match.us === 'home' ? n.match.home : n.match.away) ?? '' : ''
  return said && !(said[1] && NAME.test(said[1]) && !ours.includes(said[1])) ? (said[2]!.toLowerCase() as 'won' | 'lost') : null
}
/** how the night ended for the club */
export const endedAs = (n: Night | ArchiveRef): MatchFacts['result'] | null => decidedOf(n) ?? n?.match?.result ?? null
