/**
 * LIFE · the hood — THE RESULT IS LIVED (the owner, 30.11.2026: "I still know the match result in advance. That is
 * wrong. The player must feel a matchday: not know the result, live it"). Pure.
 *
 * `knows` says how much of a night's record the player may be shown, and `view` is the ONLY way a screen of the hood reads
 * a night's score or title: the row's `title` is a scoreline ("A 2-1 B"), so it is part of the result.
 *   none   — nothing about the night but the day it falls on
 *   sides  — the date and the two sides, never a score, never a title, never "a goal is coming"
 *   live   — it is tonight and he is in it: still only the sides here; the score is what the live match (liveMatch.ts) has
 *            told him so far, and nothing else
 *   result — he has lived the night (the chapter is done): everything the row records
 * Rule: docs/rules/life-the-result-is-lived.md.
 */
import {sidesShown} from '@/lib/life/hood/i18n/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {slateDate, slateOf, type WatchSlate} from '@/lib/life/watch'

export type Know = 'none' | 'sides' | 'live' | 'result'

export function knows(o: {mission: string | null | undefined; day: number; done: readonly string[]; /** the chapter he has open */ open?: string | null}): Know {
  if (!o.mission) return 'none'
  if (o.done.includes(o.mission)) return 'result'
  return o.day === 6 && o.open === o.mission ? 'live' : 'sides'
}

export type NightView = {
  /** "24 May 1986", or the bare year */
  date: string
  /** "A v B" from the row's match facts, or from a title that is plainly a scoreline; null when neither names two sides */
  sides: string | null
  /** the scoreline as recorded: ONLY once he has lived the night */
  result: string | null
  /** the row's own title: ONLY once he has lived the night */
  title: string | null
  /** one line for a kicker or a stub: date · sides before, date · result after */
  kicker: string
  /** the archive slate, with result and title stripped until the night is lived */
  slate: WatchSlate | null
}

const TITLE_SIDES = /^(.+?)\s+\d+\s*[-–]\s*\d+\s+(.+)$/

export function view(night: ArchiveRef, know: Know): NightView {
  const m = night.match, date = night.on ? slateDate(night.on) : String(night.year)
  const sides = know === 'none' ? null : m ? sidesShown(m.home, m.away) : ((x) => x ? sidesShown(x[1]!, x[2]!) : null)(TITLE_SIDES.exec(night.title ?? ''))
  const full = know === 'result', raw = slateOf(night)
  const result = full ? raw?.result ?? null : null, title = full ? raw?.title ?? null : null
  return {date, sides, result, title,
    kicker: [date, full ? result ?? title : sides].filter(Boolean).join(' · '),
    slate: raw ? {...raw, result, title: full ? raw.title : null} : null}
}
