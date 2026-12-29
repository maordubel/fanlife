/**
 * LIFE · the hood: THE SMALL MOMENTS OF A MATCHDAY HAPPEN IN A MATCH (28.12.2026; rule life-football-is-the-spine). Pure.
 *
 * The hush before the whistle, the run nobody saw, the last minutes with people leaving: each of them was a walk to an empty
 * rail and a question. Now each has its own piece of a match: the hour it is, twenty-two men on the grass from the moment he
 * comes up the steps, what happens in it (the whistle, a goal, the break), and only then what it asks him, in his place.
 *
 * It is a Saturday nobody wrote down: no opponent, no score, no scorer, and no goal with a minute. The minute on the glass is
 * the clock of the ground and nothing else. A night of the archive is never touched by it (liveMatch.ts).
 */
import {MATCH_SECONDS, type LiveEv, type Timeline} from '../liveMatch'

export type Slice = {
  /** the second of the match clock he reaches his place at; `null`: before the match, the two sides are out warming up */
  from: number | null
  /** seconds of it before he is asked */
  ask: number
  /** seconds of it in all (after the answer it runs on to here) */
  last: number
  /** our end goes up: a goal, this many seconds after he came */
  goal?: number
  /** the match begins in front of him: the film of the whistle is his */
  kick?: true
  /** the whole piece is the break: once the whistle has gone the grass is empty of the game */
  rest?: true
}
const HALF = MATCH_SECONDS / 2, END = MATCH_SECONDS
/** the second of the match clock a minute of the match falls on (the inverse of `minuteAt`) */
export const secondOf = (minute: number): number => (minute <= 45 ? (minute / 45) * HALF : HALF + ((minute - 45) / 45) * (END * 0.96 - HALF))

export const SLICES: Readonly<Record<string, Slice>> = {
  'md05-kickoff': {from: 0, ask: 5, last: 14, kick: true},
  'md08-goal': {from: secondOf(27), goal: 6.5, ask: 13, last: 20},
  'md16-whistle': {from: END - 5, ask: 9, last: 17},
  'md03-warmup': {from: null, ask: 6, last: 13},
  'md04-response': {from: secondOf(12), ask: 6, last: 15},
  'md11-halftime': {from: HALF - 5, ask: 9, last: 17, rest: true},
  'md12-back': {from: HALF + 2, ask: 5, last: 14},
  'md07-flag': {from: secondOf(58), ask: 6, last: 15},
  'md15-last-stretch': {from: secondOf(81), ask: 7, last: 18},
  'md06-run': {from: secondOf(31), ask: 7, last: 16},
  'md09-argument': {from: END + 14, ask: 4, last: 10},
  'md10-other-end': {from: secondOf(40), ask: 6, last: 15},
  'md13-board': {from: secondOf(63), ask: 6, last: 15},
  'md17-photo': {from: END + 14, ask: 4, last: 10},
  'md14-three-rows': {from: secondOf(35), ask: 6, last: 16},
  'ul01-wrong-song': {from: secondOf(35), ask: 7, last: 16},
}
const ev = (kind: LiveEv['kind'], t: number): LiveEv => ({kind, t, minute: null, scorer: null, us: 0, them: 0, sure: false})
/** the match of that Saturday: the break, the whistle, and the goal this moment is about; it says nothing about a result */
export function sliceMatch(s: Slice): Timeline {
  const g = s.goal !== undefined && s.from !== null ? [ev('goal', s.from + s.goal)] : []
  return {events: [...g, ev('half', HALF), ev('end', END)].sort((a, b) => a.t - b.t), seconds: END, ours: 0, theirs: 0, certain: false, us: null, order: 'result', long: 'ninety'}
}
/** he is at the rail this long, and has seen the grass, before anybody says a word in his ear (seconds) */
export const SEES_IT = 1.8
/** how long before his place the game is already on in front of him, and how it waits for one who takes his time on the steps */
export const LEAD = 14
/** the second of the match clock as he comes: `t` seconds since he came through the gate (it never runs past the moment that is his) */
export const comingSec = (s: Slice, t: number): number | null => {
  if (s.from === null) return null
  if (s.kick) return 0
  // (it is never the other side of the break or of the whistle that he sees on his way up)
  const first = Math.max(s.from >= END ? END : s.from > HALF ? HALF : 0, s.from - LEAD), run = LEAD - 5
  return first + ((s.from - first) / LEAD) * (t < run ? Math.max(0, t) : run + 5 * (1 - Math.exp(-(t - run) / 5)))
}
/** the second of the match clock he is at: `t0`/`base` his place and the second he reached it at, `came` when he was through the gate */
export function sliceSec(p: {s: Slice; came: number | null; t0: number | null; base: number; /** the match was here when this moment was said to him: it is never seen earlier than that */ least?: number}, t: number): number | null {
  if (p.s.from === null) return null
  const sec = p.t0 === null ? p.base > 0 ? p.base /* (he has been standing in it: next-up.ts) */ : Math.max(p.least ?? 0, comingSec(p.s, p.came === null ? 0 : t - p.came)!) : p.base + (t - p.t0)
  return p.s.rest ? Math.min(sec, HALF + 1.5) : sec
}
/** the match he stands in as he says yes to its next moment, whatever way he takes it by: it goes on from the second it is at, and a whistle he has heard is not blown again */
export const handedOn = (was: {of: string; s: Slice; came: number | null; t0: number | null; base: number; heard: number; least?: number} | null, id: string, t: number): {came: number | null; base: number; heard: number; least: number} =>
  was?.of !== `${id}/` ? {came: null, base: 0, heard: 0, least: 0} : {came: was.came, base: was.t0 === null ? 0 : sliceSec(was, t) ?? 0, heard: was.heard, least: was.least ?? 0}
/** how long this moment of his has lasted: from the second it is written for, so nothing is asked before it has happened */
export const sliceAge = (p: {s: Slice; t0: number; base: number}, t: number): number => (p.s.from === null ? t - p.t0 : p.base + (t - p.t0) - p.s.from)
/** what the grass shows at second `sec`: the game, or null when there is none on it (the warm-up, the break) */
export const onGrass = (s: Slice, sec: number | null): number | null => (sec === null || (s.rest && sec > HALF + 1.4) ? null : sec)

/** the hour of the street these moments happen at: the match begins with the gold hour, the break is a quarter of an hour */
export const KICK_OFF = 16 * 60 + 50
export const sliceHour = (s: Slice): number => {
  if (s.from === null) return KICK_OFF - 25
  const m = s.from >= END ? 97 : s.from <= HALF ? (s.from / HALF) * 45 : 45 + ((s.from - HALF) / (END * 0.96 - HALF)) * 45
  return Math.round(KICK_OFF + Math.min(m, 97) + (s.from > HALF ? 15 : 0))
}
/** the hour of the street at a second of the match: the clock on the wall and the minute on the glass are one match, not two (28.12.2026: the last minutes were played at eight past seven) */
const hourAt = (sec: number): number => sliceHour({from: sec, ask: 0, last: 0})
/** what the street's clock shows in here: `was` before this picture, `ticks` where it would have run to by itself. It never runs back, and waits for the match */
export function matchHour(s: Slice, sec: number | null, was: number, ticks: number): number {
  if (s.from === null) return Math.max(was, Math.min(ticks, KICK_OFF - 3))
  if (sec === null || sec >= END) return ticks
  return Math.max(was, Math.min(ticks, hourAt(sec) + 1))
}
/** while his hands are busy (a game of this moment) the match goes on as far as the second it asks him at, however long he plays, so the next moment of it is still ahead; and the whistle that is not part of this moment waits for him: nobody comes out of the last minutes after the end */
export function busySec(s: Slice, sec: number): number {
  if (s.from === null) return sec
  sec = Math.min(sec, s.from + s.ask)
  for (const w of [HALF, END]) if (s.from < w && s.from + s.last < w) return Math.min(sec, Math.max(s.from, w - 12))
  return sec
}
