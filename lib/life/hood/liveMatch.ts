/**
 * LIFE · the hood — THE LIVE MATCH (the owner, 30.11.2026: "the player must not know the result in advance; he lives it
 * goal by goal"). Pure and deterministic: the night's recorded row becomes a timeline on a compressed clock, and every
 * way of knowing a goal (matchday.ts: seen, heard, radio, tv, work, late) reads the same timeline.
 *
 * Only what the row holds is ever said:
 *  · our goals carry a scorer only when `detail.scorers` lists them all, and a minute only when that scorer has one;
 *  · a goal against NEVER has a scorer or a minute (the archive has none);
 *  · the order of our goals and theirs is recorded nowhere unless one side did not score. So a RUNNING score is
 *    printed only when one side has all the goals (`certain`); otherwise a goal is announced without a tally and the
 *    score first appears at the whistle. Half-time carries a score only when it is known.
 *  · GOLD 12 (binding, 11.12.2026): a goal the row gives no minute is NOT lived on the clock (no invented order or
 *    minute); the night plays on in neutral atmosphere and the whistle reveals the record's score (`order`).
 * The timeline ends exactly on the row's score. Same row, same timeline.
 */
import type {ArchiveRef, MatchFacts} from '@/lib/life/universal/types'

export type LiveKind = 'goal' | 'against' | 'half' | 'end'
export type LiveEv = {
  kind: LiveKind
  /** seconds on the compressed clock */
  t: number
  /** only a recorded minute of one of OUR goals */
  minute: number | null
  /** only a recorded scorer of one of OUR goals */
  scorer: string | null
  /** the score after this event, our side first */
  us: number
  them: number
  /** the running score may be printed with this event */
  sure: boolean
  /** always false: a goal with no recorded minute is never put on the clock (GOLD 12); kept so a save or a caller that
   *  reads it gets a plain answer */
  staged?: false
}
export type Timeline = {events: LiveEv[]; seconds: number; ours: number; theirs: number; /** one side has every goal: the running score is certain */ certain: boolean; us: 'home' | 'away' | null; /** how much of the night's order is on record: every goal minuted (`recorded`), some (`partial`), or the score alone (`result`); no goals is `recorded` */ order: 'recorded' | 'partial' | 'result'}
/** the whole match on the glass, kick-off to the whistle (seconds of play): the one constant of the clock; 45′ is half of it */
/** 4.5 minutes: inside the GOLD bible's approved 4–7 minute compressed match (owner, 13.12.2026); it was 200 s */
export const MATCH_SECONDS = 270
/** a BIG night (a heist chapter's night, story/heist.ts) is lived longer: 9 minutes, inside the bible's 8–12 minute
 *  compression for the big match (COVERAGE: "4–7/8–12 minute match compression") */
export const BIG_MATCH_SECONDS = 540

/** what a row says about the goals, shared with the season's board (MatchLive): both sides' totals and the listed scorers (all of them, or none) */
export function goalPlan(m: MatchFacts | null | undefined): {ours: number; theirs: number; scorers: {name: string; minute: number | null}[]; /** a clock only when every goal has a minute and none was scored against */ clocked: boolean} {
  if (!m) return {ours: 0, theirs: 0, scorers: [], clocked: false}
  const ours = m.us === 'home' ? m.homeGoals : m.awayGoals, theirs = m.us === 'home' ? m.awayGoals : m.homeGoals
  const scorers = m.detail?.scorers ?? []
  return {ours, theirs, scorers, clocked: theirs === 0 && ours > 0 && scorers.length === ours && scorers.every(x => x.minute !== null)}
}

/** the clock position of a recorded minute: 45′ is half-time, 90′ is just before the whistle */
const atMinute = (min: number, S: number): number => { const m = Math.max(0, Math.min(90, min)); return m <= 45 ? S * 0.5 * (m / 45) : S * (0.5 + 0.46 * ((m - 45) / 45)) }

export function timeline(night: ArchiveRef | null | undefined, o: {seconds?: number} = {}): Timeline {
  const S = o.seconds ?? MATCH_SECONDS, m = night?.match
  if (!night || !m) return {events: [], seconds: S, ours: 0, theirs: 0, certain: false, us: null, order: 'result'}
  const {ours, theirs, scorers} = goalPlan(m), certain = ours === 0 || theirs === 0
  type Raw = {kind: 'goal' | 'against'; t: number | null; minute: number | null; scorer: string | null; rank: number}
  const names = scorers.length === ours ? (scorers.every(x => x.minute !== null) ? [...scorers].sort((a, b) => a.minute! - b.minute!) : scorers) : []
  const raws: Raw[] = []
  for (let i = 0; i < ours; i++) { const g = names[i], minute = g?.minute ?? null
    raws.push({kind: 'goal', t: minute === null ? null : atMinute(minute, S), minute, scorer: g?.name ?? null, rank: 0}) }
  for (let i = 0; i < theirs; i++) raws.push({kind: 'against', t: null, minute: null, scorer: null, rank: 0})
  // the goals with no recorded minute take evenly spaced places; which side takes which is decided by the row's id, so it
  // is the same every time (and, when one side has every goal, there is nothing to decide)
  // GOLD 12 (binding, 11.12.2026): "Unknown historical minutes are never interpolated … with result-only evidence, use
  // neutral match atmosphere and reveal the final result." A goal the archive gives no minute is not lived on the clock
  // at all: the crowd plays on, and the whistle tells the score the record holds.
  for (let i = raws.length - 1; i >= 0; i--) if (raws[i]!.t === null) raws.splice(i, 1)
  raws.push({kind: 'goal', t: S * 0.5, minute: null, scorer: null, rank: 1}, {kind: 'goal', t: S, minute: null, scorer: null, rank: 2})
  raws.sort((a, b) => a.t! - b.t! || a.rank - b.rank)
  const allMinuted = theirs === 0 && names.length === ours && names.every(x => x.minute !== null)
  let us = 0, them = 0
  const events: LiveEv[] = raws.map(r => {
    if (r.rank === 1) return {kind: 'half' as const, t: r.t!, minute: null, scorer: null, us, them, sure: theirs === 0 && (ours === 0 || allMinuted), staged: false as const}
    if (r.rank === 2) return {kind: 'end' as const, t: S, minute: null, scorer: null, us: ours, them: theirs, sure: true, staged: false as const}
    if (r.kind === 'goal') us++; else them++
    return {kind: r.kind, t: r.t!, minute: r.minute, scorer: r.scorer, us, them, sure: certain && allMinuted, staged: false as const}
  })
  const lived = events.filter(e => e.kind === 'goal' || e.kind === 'against').length
  return {events, seconds: S, ours, theirs, certain, us: m.us, order: lived === ours + theirs ? 'recorded' : lived === 0 ? 'result' : 'partial'}
}

/** the events that have happened by clock second `t` (inclusive) */
export const at = (tl: Timeline, t: number): LiveEv[] => tl.events.filter(e => e.t <= t)
/** the events from index `sent` on that are due by `t` */
export const due = (tl: Timeline, sent: number, t: number): LiveEv[] => { const out: LiveEv[] = []; for (let i = sent; i < tl.events.length && tl.events[i]!.t <= t; i++) out.push(tl.events[i]!); return out }

export type Way = 'seen' | 'heard' | 'radio' | 'tv' | 'work' | 'late'
/** the cue of an event: the roar only for ours */
export const liveCue = (e: LiveEv): string => (e.kind === 'goal' ? 'roar' : 'click')
export const ordKey = (n: number): string => { const r = n % 100; return `hood.md.ord.${r >= 11 && r <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}` }

/** `[ … {x} … ]` drops when any placeholder inside is empty; the first letter is capitalised */
export function fill(tpl: string, v: Record<string, string | null | undefined>): string {
  const sub = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
  const out = tpl.replace(/\[([^\]]*)\]/g, (_, inner: string) => ([...inner.matchAll(/\{(\w+)\}/g)].every(x => v[x[1]!]) ? sub(inner) : '')).replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
  const s = out.replace(/\s+/g, ' ').replace(/\s+([.!,])/g, '$1').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** the line a way of knowing says for an event: words come from the caller (words.ts), nothing is built here but the numbers */
export function liveLine(e: LiveEv, o: {way: Way; club: string; rival: string; word: (key: string) => string; has: (key: string) => boolean; /** the night's final score for the whistle line, our side first */ result?: 'won' | 'lost' | 'drew'; /** a level night settled on penalties (decided.ts) */ decided?: 'won' | 'lost' | null; /** the night a draw wins the title (title-night.ts): its whistle is the loudest of the life, never the flat one of a draw */ enough?: boolean}): string {
  const {word} = o, ord = e.minute === null ? null : `${e.minute}${word(ordKey(e.minute))}`
  const tally = !e.sure ? null : e.us > e.them ? word('hood.md.tally.lead') : e.us < e.them ? word('hood.md.tally.behind') : word('hood.md.tally.level')
  const v = {scorer: e.scorer, minute: ord, club: o.club, opponent: o.rival, us: String(e.us), them: String(e.them), tally: tally ? fill(tally, {us: String(e.us), them: String(e.them), club: o.club, opponent: o.rival}) : null}
  if (e.kind === 'half') return fill(word('hood.md.half'), v)
  if (e.kind === 'end') return fill(word(o.enough && o.result === 'drew' ? 'hood.md.end.title' : o.decided ? `hood.md.end.pens.${o.decided}` : `hood.md.end.${o.result ?? 'drew'}`), v)
  if (e.kind === 'against') return fill(word(`hood.md.${o.way}.them`), v)
  const base = `hood.md.${o.way}.us`, key = e.scorer && e.minute !== null && e.sure && o.has(`${base}.full`) ? `${base}.full` : e.scorer ? `${base}.part` : `${base}.anon`
  return fill(word(key), v)
}

/** the minute on the clock of the glass at second `t` of the match: 0 to 90, the minute only, never a score */
export function minuteAt(t: number, seconds: number = MATCH_SECONDS): number {
  const k = Math.max(0, t) / seconds
  return Math.min(90, Math.floor(k <= 0.5 ? k / 0.5 * 45 : 45 + (k - 0.5) / 0.46 * 45))
}

/** a match takes this much of the day: two halves and the break */
export const MATCH_OF_DAY = 107
/** the street's clock while a match is on goes at the match's own pace, so the hour on the glass and the minute beside it tell the same story */
export const matchClock = (was: number, real: number, seconds: number = MATCH_SECONDS): number => was + Math.max(0, real) * MATCH_OF_DAY / seconds

/** how long outside the ground (seconds of play) counts as having left it */
export const LEAVE_AFTER = 1.5
export type ChapterEnd = 'full-time' | 'left'
/**
 * WHEN THE MATCHDAY CHAPTER MAY FINISH. Reaching the barrier is kick-off, not the end: the chapter finishes at full time
 * (every event of the night lived), or when he walks out of the ground (`outFor` seconds outside it) with only what he has
 * lived; null while the match goes on.
 */
export function chapterEnd(o: {sec: number; seconds: number; sent: number; total: number; outFor: number}): ChapterEnd | null {
  if (o.sent >= o.total && o.sec >= o.seconds) return 'full-time'
  return o.outFor >= LEAVE_AFTER ? 'left' : null
}
/**
 * WHAT LEAVING EARLY LEAVES UNKNOWN. The goals still to come when he walked out are only heard from the street (a roar
 * or a groan, never a name, a minute or a tally); half-time and the whistle he did not live are not said at all.
 */
export const afterLeaving = (tl: Timeline, sent: number): LiveEv[] => tl.events.slice(sent).filter(e => e.kind === 'goal' || e.kind === 'against')
/** on the radio (a way that stays away from the ground: no-ticket's kiosk crate) every event is heard, to the whistle */
export const onTheRadio = (tl: Timeline, sent: number): LiveEv[] => tl.events.slice(sent)

/**
 * What a reload must not lose of tonight's match (audit 14.12, P0): how many events he has already lived, when he
 * reached the barrier (sim time) and whether the film showed the goal. Kept in the story's flags under the evening's key,
 * so a reload neither replays a goal nor gives him one he did not live. Garbled or absent: a fresh evening.
 */
export const liveFlag = (key: string): string => `live:${key}`
export const liveKeep = (L: {sent: number; t0: number | null; filmed: boolean}): string => `${L.sent}|${L.t0 === null ? '' : Math.round(L.t0 * 10) / 10}|${L.filmed ? 1 : 0}`
export function liveKept(v: unknown): {sent: number; t0: number | null; filmed: boolean} {
  if (typeof v !== 'string') return {sent: 0, t0: null, filmed: false}
  const [a, b, c] = v.split('|'), sent = Number(a), t0 = b ? Number(b) : NaN
  return {sent: Number.isInteger(sent) && sent >= 0 && sent < 100 ? sent : 0, t0: Number.isFinite(t0) && t0 >= 0 ? t0 : null, filmed: c === '1'}
}
