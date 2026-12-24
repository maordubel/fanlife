/**
 * LIFE · THE GREAT NIGHTS, the server side (owner, 17.12.2026: the worship of the team, its players and the great moments
 * of each club's history, with the real matches attached from the archive).
 *
 * Reads the club's approved archive exactly as the Fitter does (`rushView` → `readArchive`: rows approved at confidence 2
 * or more, each with its sources) and keeps the nights a supporter would build a life around: a title decided, a final
 * won, a European night won, a derby won, a win by five or more. A row counts only when it is dated to the day, carries a
 * source, and its own words say the club won (a readable scoreline, the club's approved match record of that day, or a
 * title row whose subject is the club). Nothing is inferred: a row that does not say it is not taken.
 *
 * The scorers travel only when the club's approved match record of that day lists every one of the club's goals and its
 * score is the row's score (`lifeMatches`); otherwise the line-up, when the record holds all eleven; otherwise no names.
 *
 * Compact on purpose (rule: hand the browser the small answer a screen needs): one night a year, the greatest, over the
 * years a life with this birth year can live (from six to seventy, never after this year), one source per row.
 *
 * One match, one scene (rule life-one-night-one-scene): `lived` is every night the life's scenes already stand on
 * (`lifeNights(...).all`); a great night is never one of them (same day, or same fact), and that year's next-best is taken.
 */
import 'server-only'
import type {ClubData} from '@/lib/clubs/contract'
import {lifeMatches} from '@/lib/clubs/life/pack'
import {rushView} from '@/lib/clubs/life/rush'
import {readArchive} from '@/lib/life/rush/archive'
import {readMatch} from '@/lib/life/universal/match'
import type {ArchiveRef, MatchFacts} from '@/lib/life/universal/types'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {GREAT_FIRST_AGE, GREAT_LAST_AGE, type GreatKind, type GreatRow} from '@/lib/life/hood/story/drama/great'

/** the hero's birth year as the LIFE page reads it: the club's track, else the directors' book */
export function lifeBorn(id: string): number | null {
  const b = trackBorn(id) ?? (LIFE_TIMELINE as Record<string, {birthYear?: number} | undefined>)[id]?.birthYear
  return typeof b === 'number' ? b : null
}

const RANK: Record<GreatKind, number> = {title: 50, final: 40, europe: 30, derby: 20, rout: 10}
/** a friendly, a testimonial or an exhibition is not a great night, whatever the score */
const NOT_GREAT = /friendl|testimonial|benefit|exhibition|tour match|φιλικ|ידידות/i
/** the club is the subject of a title row's own sentence ("Celtic win the 56th league title …") */
const wonBy = (title: string, names: readonly string[]) => names.filter(n => n.length >= 3).some(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(beat|beats|defeated|won|win|wins|clinch|clinched|seal|sealed|secure|secured|reclaim|reclaimed)\\b`, 'i').test(title.trim()))

const LEGS_WITHIN = 8 * 86400000
/** the other leg, a week away against the same club, as the same archive has it: did the two together go against us, and was
 *  it known that night? (a first leg won is a night won: nobody at the kiosk knows next week's) */
export function lostTie(m: MatchFacts, on: string, names: readonly string[], rows: readonly {ref: ArchiveRef}[]): 'then' | 'later' | null {
  const them = (x: MatchFacts) => (x.us === 'home' ? x.away : x.home), diff = (x: MatchFacts) => (x.us === 'home' ? 1 : -1) * (x.homeGoals - x.awayGoals)
  const leg = rows.find(({ref}) => { if (!ref.on || ref.precision !== 'day' || ref.on === on || Math.abs(Date.parse(ref.on) - Date.parse(on)) > LEGS_WITHIN) return false
    const o = ref.match ?? readMatch(ref.title, names); return !!o && them(o) === them(m) && o.us !== m.us && diff(o) + diff(m) < 0 })
  return leg ? (leg.ref.on! < on ? 'then' : 'later') : null
}

export function greatRows(data: ClubData, born: number | null, now: number = new Date().getFullYear(), lived: Readonly<Record<string, ArchiveRef>> = {}): GreatRow[] {
  if (born === null) return []
  const held = new Set(Object.values(lived).flatMap(n => [n.factId, ...(n.precision === 'day' && n.on ? [`day:${n.on}`] : [])]))
  const view = rushView(data), read = readArchive(view), facts = lifeMatches(data)
  const names = [...new Set([view.name, ...view.ownNames].filter(Boolean))]
  const best = new Map<number, {rank: number; row: GreatRow}>()
  for (const {ref, kinds} of read.rows) {
    if (ref.precision !== 'day' || !ref.on || !ref.sources.length) continue
    if (held.has(ref.factId) || held.has(`day:${ref.on}`)) continue
    if (ref.year < born + GREAT_FIRST_AGE || ref.year > born + GREAT_LAST_AGE || ref.year > now) continue
    if (NOT_GREAT.test(`${ref.title} ${ref.hint}`)) continue
    const fact = facts[ref.on]
    const read1 = ref.match ?? readMatch(ref.title, names)
    // the club's own match record of that day, when the row has no readable scoreline of its own (a sentence with a score)
    const m: MatchFacts | null = read1 ?? fact ?? null
    const won = m ? m.result === 'won' : wonBy(ref.title, names)
    if (!won) continue
    const kind: GreatKind | null = kinds.has('title') ? 'title' : kinds.has('final') ? 'final' : kinds.has('europe') ? 'europe' : kinds.has('derby') ? 'derby'
      : m && Math.abs(m.homeGoals - m.awayGoals) >= 5 ? 'rout' : null
    if (!kind) continue
    // the names of the night: the record's own, and only when it is the same match (same sides' score, same side)
    const same = !!m && !!fact && fact.homeGoals === m.homeGoals && fact.awayGoals === m.awayGoals && fact.us === m.us
    const det = same ? fact!.detail : m?.detail
    const scorers = det?.scorers.length ? det.scorers.map(s => ({name: s.name, minute: s.minute})) : []
    const lineup = !scorers.length && det?.lineup.length === 11 ? det.lineup : []
    const match: MatchFacts | undefined = m ? {home: m.home, away: m.away, homeGoals: m.homeGoals, awayGoals: m.awayGoals, us: m.us, result: m.result, note: m.note ?? null,
      ...(scorers.length || lineup.length ? {detail: {scorers, lineup, bench: []}} : {})} : undefined
    const night: ArchiveRef = {factId: ref.factId, title: ref.title, on: ref.on, year: ref.year, precision: 'day', hint: ref.hint, locale: ref.locale, sources: ref.sources.slice(0, 1), ...(match ? {match} : {}), ...(match && ref.venue ? {venue: ref.venue} : {})}
    // a tie lost over the two legs is still a night won, and never before a better one; it is told as one ("Won it. Still out.")
    // only when this was the leg that settled it
    const lost = kind === 'europe' && m ? lostTie(m, ref.on, names, read.rows) : null, out = lost === 'then'
    const rank = RANK[kind] + (scorers.length ? 3 : lineup.length ? 1 : 0) - (lost ? 25 : 0)
    const was = best.get(ref.year)
    if (!was || rank > was.rank || (rank === was.rank && ref.on > (was.row.night.on ?? ''))) best.set(ref.year, {rank, row: {kind, night, ...(out ? {out: true as const} : {})}})
  }
  return [...best.values()].map(b => b.row).sort((a, b) => (a.night.on ?? '').localeCompare(b.night.on ?? ''))
}
