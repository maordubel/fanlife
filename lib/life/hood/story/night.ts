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

export type ChapterNight = {dated: true; anchor: ArchiveRef; template: string} | {dated: false; anchor: null; template: string | null; why: 'no-template' | 'not-ready' | 'other-years'}

export function nightFor(m: Mission, fits: ChapterFits, birthYear: number | null = null, within: number = YEARS_EITHER_SIDE): ChapterNight {
  if (!m.template) return {dated: false, anchor: null, template: null, why: 'no-template'}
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
    const day = chosen[m.id], t = m.template ? templateById(m.template) : null
    if (!day || !t) continue
    const row = view.anchors.find(a => (a.on === day || a.factId === day) && Math.abs(a.year - birthYear - m.age) <= CHOSEN_YEARS && !taken.has(a.factId))
    if (!row) continue
    const fit = fitTemplate(readArchive({...view, anchors: [row]}), t, taken)
    if (fit.state !== 'READY' || !fit.anchor) continue
    taken.add(row.factId)
    out[m.id] = fit
  }
  for (const m of missions) {
    if (out[m.id]) continue
    const t = m.template ? templateById(m.template) : null
    if (!t) continue
    const at = birthYear + m.age
    // a night another chapter already stands on is not offered again: the Fitter only prefers a fresh one, the story requires it
    const fit = fitTemplate(readArchive({...view, anchors: view.anchors.filter(a => Math.abs(a.year - at) <= YEARS_EITHER_SIDE && !taken.has(a.factId))}), t, taken)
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
