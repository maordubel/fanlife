/**
 * LIFE · the hood — the night under a chapter. The Fitter decides, never this file.
 *
 * A chapter stands on a real archive night only when the Fitter's row for its template is READY: then the row is
 * handed on exactly as approved (title, day, sources) and the chapter may print its date and its score. In every
 * other state the chapter is personal — the same mission, no date, no score. When the supporter's birth year is
 * known, a night also has to fall in the years the chapter is lived (its age, a year either side); a great night
 * from another decade is not moved into a childhood.
 */
import {readMatch} from '@/lib/life/universal/match'
import {readArchive, type ClubArchiveView} from '@/lib/life/rush/archive'
import {fitTemplate, type Fit} from '@/lib/life/rush/fit'
import {templateById} from '@/lib/life/rush/templates'
import type {ArchiveRef, MatchFacts} from '@/lib/life/universal/types'
import {CHILDHOOD} from './childhood'
import {LIFE_MISSIONS} from './stages'
/** every chapter of the whole life, six to forty-eight, in the order it is lived */
const LIFE_CHAPTERS: readonly Mission[] = LIFE_MISSIONS.filter(m => m.kind === 'main')
import type {Mission} from './types'

/** the Fitter's rows: the club's whole list (found by template), or one row per chapter (`chapterFits`, by mission id) */
export type ChapterFits = readonly Fit[] | Readonly<Record<string, Fit>>
/** a night belongs to a chapter when it falls at the chapter's age, a year either side */
export const YEARS_EITHER_SIDE = 1
/** a night the pack chose may lie a year further: the story bends to what really happened to the club, never the other way */
export const CHOSEN_YEARS = 2

/** the pack's own choice of night for a chapter: mission id → the ISO day (or fact id) the archive records it under (`life/timeline.json` → `chapterNights`) */
export type ChosenNights = Readonly<Record<string, string>>

export type ChapterNight = {dated: true; anchor: ArchiveRef; template: string} | {dated: false; anchor: null; template: string | null; why: 'no-template' | 'not-ready' | 'other-years' | 'quiet'}

export function nightFor(m: Mission, fits: ChapterFits, birthYear: number | null = null, within: number = YEARS_EITHER_SIDE): ChapterNight {
  if (!m.template) return {dated: false, anchor: null, template: null, why: 'no-template'}
  // a quiet chapter (the empty seat) is never dated: no score, no stub, no paper
  if (m.quiet) return {dated: false, anchor: null, template: m.template, why: 'quiet'}
  const fit = Array.isArray(fits) ? (fits as readonly Fit[]).find(f => f.template === m.template) : (fits as Readonly<Record<string, Fit>>)[m.id]
  if (!fit || fit.state !== 'READY' || !fit.anchor) return {dated: false, anchor: null, template: m.template, why: 'not-ready'}
  if (birthYear !== null && Math.abs(fit.anchor.year - birthYear - m.age) > within) return {dated: false, anchor: null, template: m.template, why: 'other-years'}
  return {dated: true, anchor: fit.anchor, template: m.template}
}

/** nights already stood on by other scenes of the same life, by mission id (the track's stations, THE WORKER's scenes) */
export type Reserved = Readonly<Record<string, ArchiveRef>>
/** the age a reserved scene is lived at (undefined: not known, so it binds no order) */
export type AgeOf = (id: string) => number | undefined
/** one club plays one match a day: a reserved night is its day (and its fact id, for a row with no day) */
const reservedDays = (r: Reserved): Set<string> => new Set(Object.values(r).flatMap(n => [n.factId, ...(n.precision === 'day' && n.on ? [`day:${n.on}`] : [])]))
const isReserved = (a: ArchiveRef, held: ReadonlySet<string>): boolean => held.has(a.factId) || (a.precision === 'day' && !!a.on && held.has(`day:${a.on}`))

/** the club's rows as the story reads them: a scoreline row that carries no match of its own carries its reading and,
 *  where the club's record of that day names every goal (`view.recorded`), who scored and when. Rows that already carry a
 *  match, and rows that are not a scoreline, are left as recorded. Memoised per view. */
const DETAILED = new WeakMap<ClubArchiveView, ClubArchiveView>()
function detailed(view: ClubArchiveView): ClubArchiveView {
  if (!view.recorded) return view
  const hit = DETAILED.get(view)
  if (hit) return hit
  const names = [...new Set([view.name, ...view.ownNames].filter(Boolean))]
  const out = {...view, anchors: view.anchors.map(a => {
    const rec = a.match || a.precision !== 'day' || !a.on ? undefined : view.recorded![a.on]
    const m = rec ? readMatch(a.title, names) : null
    if (!m) return a
    const w = withScorers(m, rec)
    return w.detail ? {...a, match: w} : a
  })}
  DETAILED.set(view, out)
  return out
}

/**
 * The Fitter asked chapter by chapter: each chapter's template is fitted to the club's rows of the years that
 * chapter is lived, so a childhood stands on the nights of that childhood, and no two chapters on the same night.
 * With no birth year on record the life has no calendar: every chapter stays personal (rules 137, 139).
 */
export function chapterFits(club: ClubArchiveView, birthYear: number | null, missions: readonly Mission[] = CHILDHOOD, chosen: ChosenNights = {}, reserved: Reserved = {}, ageOf: AgeOf = () => undefined, stations: Reserved = reserved): Record<string, Fit> {
  const out: Record<string, Fit> = {}, base = detailed(club)
  if (birthYear === null) return out
  // a night another scene of the same life already stands on (a track station's, THE WORKER's) is never offered to a
  // chapter: the Fitter takes the next-best night of the chapter's years instead (rule life-one-night-one-scene)
  const held = reservedDays(reserved), lived = reservedDays(stations)
  const view = held.size ? {...base, anchors: base.anchors.filter(a => !isReserved(a, held))} : base
  const taken = new Set<string>()
  // the nights the club's pack chose are bound first, so no other chapter takes one of them; a choice the archive
  // does not hold, that falls outside the chapter's years or that the chapter's template cannot stand on is not a choice.
  // A choice yields to a station that lives the same night (`stations`), never to a scene that only talks of it.
  for (const m of missions) {
    const day = chosen[m.id], t = m.template && !m.quiet ? templateById(m.template) : null
    if (!day || !t) continue
    const row = base.anchors.find(a => !isReserved(a, lived) && (a.on === day || a.factId === day) && Math.abs(a.year - birthYear - m.age) <= CHOSEN_YEARS && !taken.has(a.factId))
    if (!row) continue
    const fit = fitTemplate(readArchive({...view, anchors: [row]}), t, taken)
    if (fit.state !== 'READY' || !fit.anchor) continue
    taken.add(row.factId)
    out[m.id] = fit
  }
  // the rest in the order they are lived (the owner, 20.12.2026: the chronological order must be exact): a chapter's night
  // falls after every night of a younger chapter and before the night chosen for an older one, or the chapter stays personal
  const when = (a: ArchiveRef): string => a.on ?? `${a.year}-07-01`
  const byAge = missions.map((m, i) => ({m, i})).sort((x, y) => x.m.age - y.m.age || x.i - y.i).map(x => x.m)
  for (const m of byAge) {
    if (out[m.id]) continue
    const t = m.template && !m.quiet ? templateById(m.template) : null
    if (!t) continue
    const at = birthYear + m.age
    // the reserved nights of a known age keep the order too (a station lived younger is an earlier night)
    const kept = Object.entries(reserved).flatMap(([id, n]) => { const age = ageOf(id); return age === undefined ? [] : [{age, on: when(n)}] })
    const lo = [...missions.filter(o => o.age < m.age && out[o.id]?.anchor).map(o => when(out[o.id]!.anchor!)), ...kept.filter(k => k.age < m.age).map(k => k.on)].sort().at(-1) ?? ''
    const hi = [...missions.filter(o => o.age > m.age && out[o.id]?.anchor).map(o => when(out[o.id]!.anchor!)), ...kept.filter(k => k.age > m.age).map(k => k.on)].sort()[0] ?? '9999'
    // a night another chapter already stands on is not offered again: the Fitter only prefers a fresh one, the story requires it
    const fit = fitTemplate(readArchive({...view, anchors: view.anchors.filter(a => Math.abs(a.year - at) <= YEARS_EITHER_SIDE && !taken.has(a.factId) && when(a) > lo && when(a) < hi)}), t, taken)
    if (fit.anchor) taken.add(fit.anchor.factId)
    out[m.id] = fit
  }
  return out
}

/** the night's own reading, with who scored for the club and when where the club's record of that day names every goal of
 *  the same score and side (`recordedDetails`, lib/clubs/life/rush.ts); otherwise the reading as it is */
export function withScorers(m: MatchFacts, rec: MatchFacts | undefined): MatchFacts {
  if (!rec?.detail?.scorers.length || rec.homeGoals !== m.homeGoals || rec.awayGoals !== m.awayGoals || rec.us !== m.us) return m
  return rec.detail.scorers.length === (m.us === 'home' ? m.homeGoals : m.awayGoals) ? {...m, detail: rec.detail} : m
}

/**
 * The nights a life stands on, ready for the hood: mission id → the archive row, exactly as approved, for every chapter
 * the Fitter dated. A chapter that is not here is personal (no date, no score). Serialisable: the page hands it to the game.
 * `reserved`: the nights other scenes of the same life already stand on; the Fitter gives no chapter one of them. A night
 * the pack chose yields only to `stations` (scenes that live that night), not to a scene that talks of it (THE WORKER's).
 */
export function storyNights(view: ClubArchiveView, birthYear: number | null, missions: readonly Mission[] = LIFE_CHAPTERS, chosen: ChosenNights = {}, reserved: Reserved = {}, ageOf: AgeOf = () => undefined, stations: Reserved = reserved): Record<string, ArchiveRef> {
  const fits = chapterFits(view, birthYear, missions, chosen, reserved, ageOf, stations)
  const out: Record<string, ArchiveRef> = {}
  const names = [...new Set([view.name, ...view.ownNames].filter(Boolean))]
  for (const m of missions) {
    const c = chosen[m.id], f = fits[m.id]?.anchor
    const n = nightFor(m, fits, birthYear, c && f && (f.on === c || f.factId === c) ? CHOSEN_YEARS : YEARS_EITHER_SIDE)
    // the night's own scoreline, read from its title as recorded (universal/match.ts): the hood's films, the goal, the
    // morning paper and the cupboard's stubs all stand on `match`, and a row handed over without it told them nothing
    if (n.dated) out[m.id] = n.anchor.match || n.anchor.precision !== 'day' ? n.anchor : (r => r ? {...n.anchor, match: withScorers(r, view.recorded?.[n.anchor.on ?? ''])} : n.anchor)(readMatch(n.anchor.title, names))
  }
  return out
}

/**
 * THE FIRST LEG under a chapter's night (the owner's screenplay: the two-match note). When the night a chapter stands on
 * is a scoreline, and the club's archive records another scoreline between the same two sides in the weeks before it,
 * with the grounds changed over, that earlier row is the first leg. Both are rows as approved; nothing is inferred
 * about who went through. Mission id → the first leg (with its `match` read).
 */
export const LEG_DAYS = 35
/** the two rows are one tie: the archive files them under the same competition, or says of each that it is a leg (a league
 * derby a fortnight before a cup night between the same two sides is two matches, not a tie) */
const sameTie = (a: ArchiveRef, b: ArchiveRef): boolean => { const x = (a.hint ?? '').trim().toLowerCase(), y = (b.hint ?? '').trim().toLowerCase(); return (!!x && x === y) || (/\bleg\b/.test(x) && /\bleg\b/.test(y)) }
export function storyLegs(view: ClubArchiveView, nights: Readonly<Record<string, ArchiveRef>>): Record<string, ArchiveRef> {
  const names = [...new Set([view.name, ...view.ownNames].filter(Boolean))], out: Record<string, ArchiveRef> = {}
  const day = (n: ArchiveRef) => (n.on ? Date.parse(n.on) : NaN)
  const rows = view.anchors.filter(a => a.precision === 'day' && a.on).map(a => ({a, m: a.match ?? readMatch(a.title, names)})).filter(r => r.m)
  for (const [id, n] of Object.entries(nights)) { const m = n.match, t = day(n); if (!m || !Number.isFinite(t)) continue
    const first = rows.filter(r => { const dt = (t - day(r.a)) / 86400000; return dt > 0 && dt <= LEG_DAYS && r.m!.home === m.away && r.m!.away === m.home && sameTie(r.a, n) }).sort((x, y) => day(y.a) - day(x.a))[0]
    if (first) out[id] = {...first.a, match: first.m!} }
  return out
}
