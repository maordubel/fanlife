/**
 * LIFE · which dressed body the player opens in. The street dresses him in it, and the loading asks for it before the street is
 * built: asked for with everything else it came last, and every opening on the owner's laptop waited the whole eight seconds
 * the card allows and then let go without it (reports of 31.12.2026: built 38.0 s, settled 46.0; 19.5 and 27.6; 18.2 and 26.3).
 */
import {lookFor} from '../../hood/looks'
import {DECADES, decadeOf} from '../era'
import type {LookRow} from './kit'

/** from twenty-five he is the man of his own sheet in every year: the year chooses what he wears, never his face (rule life-drive-sheets-bind) */
export const GROWN_FACE = 25
/** `year`: the year the street is in when he is eleven */
export function heroRow(rows: readonly LookRow[], o: {club: string; year: number | null; age: number}): LookRow | null {
  const grown = o.age >= GROWN_FACE ? rows.find(r => r.id === 'hta-pogi-adult') : undefined
  if (grown) return grown
  // a look of a LATER decade than the street's never dresses anybody (owner, 1.12.2026)
  const d = o.year === null ? null : decadeOf(o.year + (o.age - 11)), due = (r: LookRow) => !d || DECADES.indexOf(r.decade as never) <= DECADES.indexOf(d)
  const row = lookFor(rows.filter(r => due(r) && (o.age < 19 || r.age >= 18)), {role: 'hero', club: o.club, decade: d, age: o.age})
  return row && due(row) ? row : null
}
