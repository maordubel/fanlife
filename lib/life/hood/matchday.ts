/**
 * LIFE · the matchday inside the ground, read from the life and the archive. Pure.
 * Tonight's night is the recorded night of the chapter he is living, on a matchday. The night is LIVED, never announced
 * (liveMatch.ts, spoiler.ts): every goal the archive records, ours and theirs, is an event on the live clock, and a way of
 * knowing (the barrier, the roar from outside, the radio, the kiosk's set, the counter, a mate) is only where he stood
 * when it happened. A personal chapter has no score, so it has no events. The life keeps how he knew the first one.
 */
import {scoreShown, sidesShown} from '@/lib/life/hood/i18n/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {SECONDS_PER_MINUTE} from '@/lib/life/hood/daylight'

export const goalFlag = (mission: string) => `stand:goal:${mission}`
export type GoalHow = 'seen' | 'heard' | /** at home, by the radio */ 'radio' | /** he was not there: a friend told him afterwards */ 'told' | /** he came in after it: the man beside him at the barrier told him */ 'late' | /** on the kiosk's little set, standing in the street */ 'tv' | /** on shift behind the counter: a customer came in with it */ 'work'

/** the recorded night of the open chapter, on a matchday (day 6); null on any other day or for a personal chapter */
export function tonightOf(o: {open: string | null | undefined; day: number; nights: Readonly<Record<string, ArchiveRef>>}): {of: string; night: ArchiveRef} | null {
  if (o.day !== 6 || !o.open) return null
  const night = o.nights[o.open]
  return night ? {of: o.open, night} : null
}
/** the goals the archive records for the club that night; 0 when it records none or could not read the score */
export const ourGoals = (n: ArchiveRef | null | undefined): number => { const m = n?.match; return m ? (m.us === 'home' ? m.homeGoals : m.awayGoals) : 0 }
/** all the goals the archive records that night, both sides; 0 when it records none or could not read the score */
export const goalsOf = (n: ArchiveRef | null | undefined): number => { const m = n?.match; return m ? m.homeGoals + m.awayGoals : 0 }
/** the night has goals to live tonight (either side's) and he has not lived any yet */
export function goalDue(o: {open: string | null | undefined; day: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {of: string; night: ArchiveRef} | null {
  const t = tonightOf(o)
  return t && goalsOf(t.night) > 0 && !o.flags[goalFlag(t.of)] ? t : null
}

/**
 * The radio at home, on a matchday evening (from the gold hour the walk to the ground begins in: no kick-off hour is
 * claimed). It carries tonight's recorded night: `goal` when the night has goals he has not lived yet (a goal on the radio is only said once the live clock has reached it) — the radio is then HOW he knew, and the life keeps that — `on` when the match is on with nothing new to
 * tell, `off` on any other day or hour, or on a personal night with no row.
 */
export const RADIO_FROM = 16 * 60 + 50
export function radioTonight(o: {open: string | null | undefined; day: number; clock: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {kind: 'goal' | 'on'; of: string; night: ArchiveRef} | {kind: 'off'} {
  const t = tonightOf(o), m = ((o.clock % 1440) + 1440) % 1440
  if (!t || m < RADIO_FROM) return {kind: 'off'}
  return {kind: goalDue(o) ? 'goal' : 'on', ...t}
}
/** the two sides as the row names them, home first; null when the row is not a scoreline */
export const fixtureOf = (n: ArchiveRef | null | undefined): string | null => n?.match ? sidesShown(n.match.home, n.match.away) : null

/**
 * FROM A FRIEND (the screenplay's six ways of knowing). A night he lived a chapter of, on which the archive records the
 * club scoring, and whose goal he neither saw, nor heard from outside, nor caught on the radio: the next time he stands
 * beside his mate, the mate tells him: the newest night only, once, and the life keeps that he was told. `result` is the row's own scoreline, home side first.
 */
export function toldBy(o: {done: readonly string[]; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {of: string; night: ArchiveRef; result: string} | null {
  // only the newest night he lived: an old night is not news, and a mate does not recite a season
  for (let i = o.done.length - 1; i >= 0; i--) { const id = o.done[i]!, n = o.nights[id], m = n?.match
    if (!n) continue
    return m && goalsOf(n) > 0 && !o.flags[goalFlag(id)] ? {of: id, night: n, result: scoreShown(m.home, m.homeGoals, m.awayGoals, m.away)} : null }
  return null
}
export const TOLD_R = 3

/**
 * LATE and THE KIOSK'S SET (two more of the six ways). No kick-off hour is claimed; the evening is counted from the gold
 * hour the walk to the ground begins in (`RADIO_FROM`).
 *  · LATE: he first reaches the barrier `LATE_AFTER` minutes or more into the evening on a night with a goal of ours he
 *    has not lived: it has already gone in. No goal film; the man beside him tells him.
 *  · TV: he stands by the kiosk through the evening (`TV_DWELL` seconds without walking off) on such a night, before he
 *    has been to the barrier: the goal comes on the little set on the counter.
 */
export const LATE_AFTER = 75, TV_DWELL = 4, TV_R = 3.2
const evening = (clock: number) => (((clock % 1440) + 1440) % 1440) - RADIO_FROM
/** seconds of the live match the evening clock has reached (negative before the evening): the clock the radio, the set and the counter read */
export const eveningSeconds = (clock: number): number => evening(clock) * SECONDS_PER_MINUTE
export const isLate = (o: {open: string | null | undefined; day: number; clock: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {of: string; night: ArchiveRef} | null => evening(o.clock) >= LATE_AFTER ? goalDue(o) : null
export const tvTonight = (o: {open: string | null | undefined; day: number; clock: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>; /** he has been to the barrier tonight */ kicked: boolean}): {of: string; night: ArchiveRef} | null => !o.kicked && evening(o.clock) >= 0 ? tonightOf(o) : null
/** how he knew, for the card after the chapter; null when he never did or the night had no goal of ours */
export const knewHow = (flags: Readonly<Record<string, unknown>>, mission: string): GoalHow | null => { const v = flags[goalFlag(mission)]; return v === 'seen' || v === 'heard' || v === 'radio' || v === 'told' || v === 'late' || v === 'tv' || v === 'work' ? v : null }

/**
 * AT WORK (the sixth way; the screenplay: "who worked during the match gets the face of whoever comes in with the
 * news … the customer does not say who scored before he has somebody to hear it from"). The shifts of the life are the
 * standing jobs at the kiosk. On a matchday evening, with such a shift open and a goal of ours on tonight's night he has
 * not lived, standing at the counter: a customer comes in with it. He chose the shift over the match, and that is how
 * he knew.
 */
export const WORK_SHIFTS: readonly string[] = ['kiosk-shift', 'the-week', 'the-shop']
/** the open plan (`mission/approach`) is a shift */
export const onShift = (plan: string | null | undefined): boolean => !!plan && WORK_SHIFTS.includes(plan.split('/')[0]!)
export const workTonight = (o: {plan: string | null | undefined; open: string | null | undefined; day: number; clock: number; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): {of: string; night: ArchiveRef} | null => onShift(o.plan) && evening(o.clock) >= 0 ? tonightOf(o) : null

/**
 * A SAVE LOADED MID-MATCH. A matchday chapter that ends at the barrier is held open while the match is lived (liveMatch.ts →
 * chapterEnd), and the match itself is not saved. So a chapter whose job was done (the step is past the last one) or that
 * stood at its last step comes back AT its last step, the barrier: the job completes again as he stands there and the match
 * starts afresh from kick-off (or, if he walks off, the chapter finishes with nothing lived). It can never come back held.
 */
// a save written in an older step layout (story/pace.ts → mapStep) comes back on the same step of the way as it is now
export const loadStep = (saved: number, from: number, steps: number, map: (k: number) => number = k => k): number => Math.min(Math.max(saved >= from ? from + map(saved - from) : saved, from), from + steps - 1)
