/**
 * LIFE · the hood: THE MATCH STAYS WITH HIM (owner, 27.12.2026: "the football moments must be given more weight in the
 * script: the whole experience of the match, the arrival, the stand, the result, what the result does, the talk with
 * friends about the match … it is the most important thing"; rule life-football-is-the-spine).
 *
 * Three things, all pure:
 *  · who stands at his shoulder while he lives a night in the stand (`companyFor`), and what they ask him at half-time;
 *  · what he answered (`MIND`) comes back at the whistle, by how it ended;
 *  · the night he has LIVED is kept (`noteMatch`), and the next days begin with it: whoever he meets says one thing about it
 *    before anything else, once a person a night, and never the same line twice in a life. A word given then (the same step,
 *    the same scarf) is read back to him at the next kick-off.
 * Nothing here knows a club, a player, a score or a minute: only how it ended, and only after it has.
 */
import type {TalkChoice, TalkScript} from '../talk'
import type {PersonId} from '../types'
import {ECHO, HALF} from './match-data'

export type MatchOutcome = 'won' | 'lost' | 'drew'
/** `there`: lived in the stand to the whistle; `away`: heard, told or read; `left`: he walked out before the end */
export type MatchHow = 'there' | 'away' | 'left'
export type Vow = 'scarf' | 'step' | 'sing'
export type EchoWho = PersonId | 'mum'
export type EchoRow = {id: string; who: EchoWho; oc: MatchOutcome | 'any'; from: number; to: number; /** `with`: he was in the stand with the one who says it */ how: 'any' | 'there' | 'away' | 'with'; /** the answer that is a promise */ vow?: {a?: Vow; b?: Vow}}
export type HalfRow = {id: string; who: PersonId; from: number; to: number}
type Flags = Readonly<Record<string, string | number | boolean>>
type Out = Record<string, string | number | boolean>

export const MATCH_LAST = 'match:last', MATCH_MIND = 'match:mind', MATCH_VOW = 'match:vow', MATCH_CLOSINGS = 'match:closings', /** the matches he has seen out to the whistle after the last thing they asked of him */ MATCH_RESTS = 'match:rests'
const said = (id: string) => `match:said:${id}`, told = (who: string) => `match:told:${who}`
/** people speak of a match until the next one: a week and a day */
export const ECHO_DAYS = 8

export type LastMatch = {mission: string; oc: MatchOutcome; how: MatchHow; by: string; day: number}
export function lastMatch(flags: Flags): LastMatch | null {
  const v = flags[MATCH_LAST]; if (typeof v !== 'string') return null
  const [mission, oc, how, by, day] = v.split('|')
  return mission && (oc === 'won' || oc === 'lost' || oc === 'drew') && (how === 'there' || how === 'away' || how === 'left') && Number.isFinite(Number(day)) ? {mission, oc, how, by: by ?? '', day: Number(day)} : null
}
/** a night he has lived, or been told: from now on it is what people talk about */
export const noteMatch = (flags: Flags, m: LastMatch): Out => ({...flags, [MATCH_LAST]: [m.mission, m.oc, m.how, m.by, m.day].join('|')})

const pick = <T,>(rows: readonly T[], seed: string): T | null => { if (!rows.length) return null; let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return rows[h % rows.length]! }

/** what this person says about the last match, if it is still theirs to say (null: nothing, or already said) */
export function matchEcho(flags: Flags, o: {who: EchoWho; age: number; day: number}): EchoRow | null {
  const m = lastMatch(flags); if (!m) return null
  const ago = o.day - m.day
  if (ago < 1 || ago > ECHO_DAYS || flags[told(o.who)] === `${m.mission}@${m.day}`) return null
  const fits = (r: EchoRow) => r.who === o.who && (r.oc === 'any' || r.oc === m.oc) && o.age >= r.from && o.age <= r.to && !flags[said(r.id)]
    && (r.how === 'any' || (r.how === 'with' ? m.how === 'there' && m.by === o.who : r.how === m.how))
  const rows = ECHO.filter(fits), close = rows.filter(r => r.how !== 'any')
  // (a line that knows how he was there comes before one that would fit anybody)
  return pick(close.length ? close : rows, `${m.mission}:${o.who}`)
}
/** it has been said: not again to him this night, and not this line in this life */
export function echoSaid(flags: Flags, r: EchoRow): Out {
  const m = lastMatch(flags)
  return {...flags, [said(r.id)]: true, ...(m ? {[told(r.who)]: `${m.mission}@${m.day}`} : {})}
}
const echoKey = (r: EchoRow, q: string) => `story.match.echo.${r.id}.${q}`
export type EchoEffect = `hood:match:${string}`
/** the talk opens with the match, and goes on to whatever the person had to say (`script`), or ends (null) */
export function withEcho(script: TalkScript | null, r: EchoRow, as: PersonId = r.who === 'mum' ? 'dad' : r.who): TalkScript {
  const sp = r.who === 'mum' ? {speaker: 'mum'} : {}, on = script?.start ?? null
  const choices: TalkChoice[] = (['a', 'b'] as const).map(x => ({key: echoKey(r, x), to: `match-${x}`, effect: `hood:match:${r.id}:${x}` as EchoEffect}))
  return {...(script ?? {who: as, ...(r.who === 'mum' ? {narration: true} : {})}), start: 'match', nodes: {...script?.nodes,
    match: {id: 'match', who: as, ...sp, line: echoKey(r, 'say'), choices},
    'match-a': {id: 'match-a', who: as, ...sp, line: echoKey(r, 'ra'), next: on}, 'match-b': {id: 'match-b', who: as, ...sp, line: echoKey(r, 'rb'), next: on}}}
}
/** what his answer leaves behind: they are closer for having talked about it, and a promise is kept in mind */
export function echoAnswer(effect: string | undefined): {who: EchoWho; vow: Vow | null} | null {
  const [, , id, x] = effect?.startsWith('hood:match:') ? effect.split(':') : []
  const r = id && id !== 'half' ? ECHO.find(e => e.id === id) : null
  return r ? {who: r.who, vow: r.vow?.[x as 'a' | 'b'] ?? null} : null
}
/** the promise he made after the last one, read back at the next kick-off (a scarf only when he has it on) */
export function vowLine(flags: Flags, o: {scarf: boolean}): string | null {
  const v = flags[MATCH_VOW]
  return v === 'step' || v === 'sing' || (v === 'scarf' && o.scarf) ? `story.match.vow.${v}` : null
}

/** half-time beside him: the one at his shoulder says something, and he answers from the stomach */
export function halfRow(flags: Flags, o: {who: PersonId; age: number; mission: string}): HalfRow | null {
  return pick(HALF.filter(r => r.who === o.who && o.age >= r.from && o.age <= r.to && !flags[said(`half-${r.id}`)]), o.mission)
}
export const halfSaid = (flags: Flags, r: HalfRow): Out => ({...flags, [said(`half-${r.id}`)]: true})
export function halfTalk(r: HalfRow): TalkScript {
  const k = (q: string) => `story.match.half.${r.id}.${q}`, node = (id: string, line: string) => ({id, who: r.who, line, next: null})
  return {who: r.who, start: 'half', nodes: {half: {id: 'half', who: r.who, line: k('say'), choices: [{key: k('a'), to: 'half-a', effect: 'hood:match:half:believe'}, {key: k('b'), to: 'half-b', effect: 'hood:match:half:fear'}]},
    'half-a': node('half-a', k('ra')), 'half-b': node('half-b', k('rb'))}}
}
export type Mind = 'believe' | 'fear'
/** what he said at half-time of THIS night (the flag names the night, so an old answer never comes back) */
export const mindOf = (flags: Flags, mission: string): Mind | null => (flags[MATCH_MIND] === `${mission}|believe` ? 'believe' : flags[MATCH_MIND] === `${mission}|fear` ? 'fear' : null)
export const mindAnswer = (effect: string | undefined): Mind | null => (effect === 'hood:match:half:believe' ? 'believe' : effect === 'hood:match:half:fear' ? 'fear' : null)

/**
 * WHO IS AT HIS SHOULDER in the stand. A child came with his father. Later it is the one his way went with (`by`), and
 * when that is somebody who stays at his counter, the friend. After the-empty-seat Dad listens at home: his place is left empty and the friend
 * stands on the other side of it.
 */
export function companyFor(o: {by: PersonId | null; age: number; dadHome: boolean}): PersonId {
  if (o.age < 13 && !o.dadHome) return 'dad'
  if (o.by === 'neighbour' || (o.by === 'dad' && !o.dadHome)) return o.by
  return 'mate'
}
/**
 * The nights whose own words say who is with him, or that somebody is not: Dad on the late shift is not at his son's shoulder, and
 * the hole in the fence is not shared with him. By night; where it is not one person all the way, by his answer or by his way.
 */
export const BESIDE: Readonly<Record<string, PersonId | Readonly<Record<string, PersonId>>>> = {
  'pao-dads-seat': {'his-card': 'mate', early: 'mate', 'his-row': 'neighbour', 'with-mates': 'mate'},
  'her-seat': 'neighbour', 'first-away': 'mate', 'no-ticket': {fence: 'mate'}, 'hta-how-many': {board: 'mate', radio: 'mate'},
  'the-same-step': 'dad', 'the-new-gate': 'dad', 'their-first': 'dad',
}
/** who stands with him on THIS night: what the night says first, then `companyFor` */
export function besideOnNight(o: {mission: string; way?: string | null; choice?: string | null; by: PersonId | null; age: number; dadHome: boolean}): PersonId {
  const n = BESIDE[o.mission], p = typeof n === 'string' ? n : n?.[o.choice ?? ''] ?? n?.[o.way ?? '']
  return p && !(p === 'dad' && o.dadHome) ? p : companyFor(o)
}

/** the last minutes are filmed when it is still open: level, or one goal in it, as far as he has seen */
export const CLOSING_FROM = 0.86
export const closingDue = (o: {sec: number; seconds: number; us: number; them: number; next: number | null}): boolean =>
  o.sec >= o.seconds * CLOSING_FROM && o.sec < o.seconds * 0.95 && Math.abs(o.us - o.them) <= 1 && (o.next === null || o.next - o.sec > 5)
