/**
 * LIFE · the club treatments' nights (`lib/life/hood/story/script/clubs.ts`, the catalog's `LOCAL.*`). The club layer
 * names the archive row a treatment stands on, by the day the club's own archive records it under; the Fitter decides.
 * A treatment is dated only when that very row is in the archive, falls in the years the scene is lived, and its template
 * stands on it (READY): then the row is handed on as recorded. Anything else is a personal chapter with no date and no
 * score. The Fitter's own pick of some other night is never used for a treatment: the scene is about one night.
 *
 * The treatments with no row here stand on no match, or on a night the archive does not hold (see `LOCAL_UNDATED`).
 */
import type {ClubArchiveView} from '@/lib/life/rush/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {storyNights} from '@/lib/life/hood/story/night'
import {LOCAL_MISSIONS, localNightAge, localOf} from '@/lib/life/hood/story/script/clubs'

/** mission id → the day the club's archive records the scene's night under (`club-packs/<club>/…`) */
export const LOCAL_CHOSEN: Readonly<Record<string, string>> = {
  'local-hta': '1998-05-02',
  'local-hpt': '1985-01-25',
  'local-pao': '1996-04-17',
  'local-aek': '1999-04-07',
  'local-oly': '2009-05-02',
  'local-par': '1989-09-27',
}

/** why a treatment has no night of its own (the report lists these; nothing is filled in) */
export const LOCAL_UNDATED: Readonly<Record<string, string>> = {
  'local-cel': 'the archive holds no row for the ownership news of the catalog\'s day (only matches either side of it)',
  'local-stp': 'the catalog gives a period, not a day',
  'local-zri': 'the catalog gives no year',
  // owner, 7.12.2026: Dinamo Zagreb and Union Berlin not now; their scenes stay dormant (no pack, no track)
  'local-din': 'the scheduled match did not take place, and the club has no pack in this repository',
  'local-uni': 'a period of ground work, and the club has no pack in this repository',
}

/**
 * The nights a club's treatments stand on, by mission id, for the hood: only the row the club layer chose, through the
 * Fitter, never on a night the life's chapters already stand on (`taken`).
 */
export function localNights(view: ClubArchiveView, birthYear: number | null, taken: Readonly<Record<string, ArchiveRef>> = {}): Record<string, ArchiveRef> {
  // the Fitter's years are his real age on the night (a companion's scene is younger than the life's first age)
  const mine = LOCAL_MISSIONS.filter(m => localOf(m.id)?.club === view.clubId && LOCAL_CHOSEN[m.id]).map(m => ({...m, age: localNightAge(localOf(m.id)!)}))
  if (!mine.length) return {}
  // one club plays one match a day: a night is taken by its fact id or by its day
  const used = new Set(Object.values(taken).flatMap(n => [n.factId, ...(n.precision === 'day' && n.on ? [`day:${n.on}`] : [])]))
  const nights = storyNights(view, birthYear, mine, LOCAL_CHOSEN)
  return Object.fromEntries(Object.entries(nights).filter(([id, n]) => (n.on === LOCAL_CHOSEN[id] || n.factId === LOCAL_CHOSEN[id]) && !used.has(n.factId) && !(n.precision === 'day' && n.on && used.has(`day:${n.on}`))))
}
