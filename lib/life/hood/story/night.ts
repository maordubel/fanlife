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
import type {ArchiveRef} from '@/lib/life/universal/types'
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

/**
 * The Fitter asked chapter by chapter: each chapter's template is fitted to the club's rows of the years that
 * chapter is lived, so a childhood stands on the nights of that childhood, and no two chapters on the same night.
 * With no birth year on record the life has no calendar: every chapter stays personal (rules 137, 139).
 */
export function chapterFits(view: ClubArchiveView, birthYear: number | null, missions: readonly Mission[] = CHILDHOOD, chosen: ChosenNights = {}): Record<string, Fit> {
  const out: Record<string, Fit> = {}
  if (birthYear === null) return out
  const taken = new Set<string>()
  // the nights the club's pack chose are bound first, so no other chapter takes one of them; a choice the archive
  // does not hold, that falls outside the chapter's years or that the chapter's template cannot stand on is not a choice
  for (const m of missions) {
    const day = chosen[m.id], t = m.template && !m.quiet ? templateById(m.template) : null
    if (!day || !t) continue
    const row = view.anchors.find(a => (a.on === day || a.factId === day) && Math.abs(a.year - birthYear - m.age) <= CHOSEN_YEARS && !taken.has(a.factId))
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
    const lo = missions.filter(o => o.age < m.age && out[o.id]?.anchor).map(o => when(out[o.id]!.anchor!)).sort().at(-1) ?? ''
    const hi = missions.filter(o => o.age > m.age && out[o.id]?.anchor).map(o => when(out[o.id]!.anchor!)).sort()[0] ?? '9999'
    // a night another chapter already stands on is not offered again: the Fitter only prefers a fresh one, the story requires it
    const fit = fitTemplate(readArchive({...view, anchors: view.anchors.filter(a => Math.abs(a.year - at) <= YEARS_EITHER_SIDE && !taken.has(a.factId) && when(a) > lo && when(a) < hi)}), t, taken)
    if (fit.anchor) taken.add(fit.anchor.factId)
    out[m.id] = fit
  }
  return out
}

/**
 * The nights a life stands on, ready for the hood: mission id → the archive row, exactly as approved, for every chapter
 * the Fitter dated. A chapter that is not here is personal (no date, no score). Serialisable: the page hands it to the game.
 */
export function storyNights(view: ClubArchiveView, birthYear: number | null, missions: readonly Mission[] = LIFE_CHAPTERS, chosen: ChosenNights = {}): Record<string, ArchiveRef> {
  const fits = chapterFits(view, birthYear, missions, chosen)
  const out: Record<string, ArchiveRef> = {}
  const names = [...new Set([view.name, ...view.ownNames].filter(Boolean))]
  for (const m of missions) {
    const c = chosen[m.id], f = fits[m.id]?.anchor
    const n = nightFor(m, fits, birthYear, c && f && (f.on === c || f.factId === c) ? CHOSEN_YEARS : YEARS_EITHER_SIDE)
    // the night's own scoreline, read from its title as recorded (universal/match.ts): the hood's films, the goal, the
    // morning paper and the cupboard's stubs all stand on `match`, and a row handed over without it told them nothing
    if (n.dated) out[m.id] = n.anchor.match || n.anchor.precision !== 'day' ? n.anchor : (r => r ? {...n.anchor, match: r} : n.anchor)(readMatch(n.anchor.title, names))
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
