/**
 * LIFE · CINE — what a film may show of the night (pure). Rule: a date and a score reach the picture only through the
 * Fitter's archive night (READY: `storyNights` holds a row only then), and a goal of ours on screen is the archive's.
 *
 *  · a night READY with goals for the side the film is about: the goal, and at the end the row as recorded (date, title);
 *  · READY without such a goal: no goal is invented; the climax is the final whistle (or a chance that goes wide), and the
 *    row as recorded at the end;
 *  · not READY: the film shows a goal with no scoreline and no date (the brief, 8.12.2026);
 *  · a night in the future (the last away day): no goal, no score, no ground's name, no competition.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'

/** which goal the film is about: ours, theirs (the night a dream dies), or none (a future night) */
export type Want = 'ours' | 'against' | 'none'
/** the match's last movement: our goal, theirs, a chance missed, the whistle, or only play */
export type Climax = 'goal' | 'against' | 'miss' | 'whistle' | 'play'
export type CineNight = {climax: Climax; /** the row as the archive records it; null: nothing of the night is printed */ card: {on: string | null; year: number; title: string} | null; /** the running score at the goal, ours first, when the archive certainly has it */ score: {us: number; them: number} | null; /** the season's year, for the kits (never printed) */ year: number | null}

export function cineNight(want: Want, night: ArchiveRef | null | undefined): CineNight {
  if (want === 'none') return {climax: 'play', card: null, score: null, year: null}
  const m = night?.match
  if (!night || !m) return {climax: want === 'ours' ? 'goal' : 'against', card: null, score: null, year: night?.year ?? null}
  const us = m.us === 'home' ? m.homeGoals : m.awayGoals, them = m.us === 'home' ? m.awayGoals : m.homeGoals
  const card = {on: night.on, year: night.year, title: night.title}
  if (want === 'ours') return us > 0 ? {climax: 'goal', card, score: {us, them}, year: night.year} : {climax: 'whistle', card, score: {us, them}, year: night.year}
  return them > 0 ? {climax: 'against', card, score: {us, them}, year: night.year} : {climax: 'miss', card, score: {us, them}, year: night.year}
}

/** the card's date in English (product copy is English): "3 October 1992", or the year alone when the archive knows only it */
export function cineDate(on: string | null, year: number): string {
  const m = on ? /^(\d{4})-(\d{2})-(\d{2})/.exec(on) : null
  if (!m) return String(year)
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`
}
/** the row's title as recorded, only when it is written in a Latin script (a row recorded in Hebrew, Greek or Cyrillic has no English form: it is not printed) */
export const cardTitle = (title: string): string | null => (/[Ͱ-ϿЀ-ӿ֐-׿؀-ۿ]/.test(title) ? null : title)
