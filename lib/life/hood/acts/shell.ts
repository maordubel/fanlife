/**
 * LIFE · the hood — THE ACT SHELL, the pure half (round 4, owner 7.12.2026: "the mini-games are really unclear, not
 * beautiful, not understandable, not challenging"). One frame for every act, so a fifteen-year-old knows what to do
 * before the clock starts:
 *   INTRO    a full-bleed title card: the act's name big, one goal line (six words at most), and the real playfield
 *            playing itself under a ghost hand for two seconds, on a loop (`demos.ts`). No paragraph of instructions.
 *   COUNT    3 · 2 · 1 · GO, each beat a sound and a buzz.
 *   PLAY     the HUD outside the playfield: a timer ring, a counter or a progress bar, the streak when there is one.
 *   RESULT   one to three stars stamped down, a verdict (clean / scrappy / missed), the one number that mattered, Retry or
 *            Continue, and a human line for the flag the act writes (how the story changes).
 * Everything here is data and arithmetic (no DOM); the component is `components/clubs/life/hood/acts/ActShell.tsx`.
 */
import type {ActResult, ActState} from './acts'
import {actLeft, actMeter} from './acts'
import type {Tier} from './juice'
import {variantOf} from './registry'
import {HANDS_WORDS} from '../story/script/words-hands'
import {VARIANT_WORDS} from './variant-words'

export type ShellPhase = 'intro' | 'count' | 'play' | 'result'
/** one beat of the countdown, in seconds (three numbers and GO) */
export const COUNT = {beatS: 0.72, beats: ['3', '2', '1', 'go'] as const} as const
/** how long the intro's demo loop runs before it starts again (the gesture plus a held beat to see what it did) */
export const DEMO = {loopS: 2.6, seed: 424242} as const

/** which beat of the countdown is showing `t` seconds in (null once GO is over) */
export const countBeat = (t: number): (typeof COUNT.beats)[number] | null => COUNT.beats[Math.floor(Math.max(0, t) / COUNT.beatS)] ?? null
export const countOver = (t: number): boolean => t >= COUNT.beats.length * COUNT.beatS

/** a flat game's stars, from its grade: clean three, scrappy two, missed one (never zero: he played it); a 3D game counts its own (`starsWon`) */
export const starsOf = (t: Tier): 1 | 2 | 3 => (t === 'clean' ? 3 : t === 'scrappy' ? 2 : 1)
/** the stars of a game that counts them itself (acts3d): as many as he won, and one for having played it */
export const starsWon = (n: number | null | undefined): 1 | 2 | 3 => Math.max(1, Math.min(3, Math.round(n ?? 0))) as 1 | 2 | 3

/** the HUD of the moment: the clock's share left (null: it runs on a rhythm), the goal's progress, a counter when it has one */
export type ShellHud = {clock: number | null; secs: number | null; progress: number; count: {n: number; of: number} | null
  /** what is left where there is no clock: balls (acts3d/kick.ts) */
  left?: number | null
  /** the row of balls (acts3d/kick.ts): in, out, still to come */
  marks?: ('in' | 'out' | 'left')[]
  /** him and whoever he plays against (acts3d/rally.ts, caps.ts) */
  versus?: [number, number]
  /** the road to the bus (acts3d/run.ts): how far he is, and the friend, 0..1 */
  road?: {me: number; mate: number | null; bus: boolean}}
export function hudOf(s: ActState): ShellHud {
  const left = actLeft(s), total = left === null ? null : left + s.t
  return {clock: left === null || !total ? null : Math.max(0, Math.min(1, left / total)), secs: left === null ? null : Math.max(0, Math.ceil(left)), progress: Math.max(0, Math.min(1, actMeter(s))), count: countOf(s)}
}

/** the counter the HUD shows for the acts that have a natural one (coins on the sill, digits dialled, stickers sorted …) */
export function countOf(s: ActState): {n: number; of: number} | null {
  const x = s as unknown as Record<string, unknown>, own = variantOf(s)
  if (own) return own.count?.(s as never) ?? null
  switch (s.act) {
    case 'coin-count': { const c = x.coins as {onSill: boolean; washer?: boolean}[]; return {n: c.filter(k => k.onSill).length, of: c.filter(k => !k.washer).length} }
    case 'packet-open': { const k = x.stickers as {sorted: unknown}[]; return x.open ? {n: k.filter(v => v.sorted).length, of: k.length} : null }
    case 'phone-call': return {n: (x.dialed as number[]).length, of: (x.number as number[]).length}
    case 'kit-detective': { const k = x.items as {pile: unknown}[]; return {n: k.filter(v => v.pile !== null).length, of: k.length} }
    case 'pocket-check': { const k = x.items as {in: boolean}[]; return {n: k.filter(v => v.in).length, of: 5} }
    case 'three-yeses': { const k = x.jobs as {to: unknown}[]; return {n: k.filter(v => v.to !== null).length, of: k.length} }
    case 'ticket-desk': { const k = x.cards as unknown[]; return {n: Math.min(x.at as number, k.length), of: k.length} }
    case 'fanzine-deadline': { const l = x.lines as boolean[]; return {n: l.length - l.filter(Boolean).length, of: l.length - (x.fit as number)} }
    case 'sticker-triangle': { const c = x.cards as {took: unknown}[]; return x.phase === 'paste' ? null : {n: c.filter(v => v.took !== null).length, of: c.length} }
    case 'print-room': return {n: x.strokes as number, of: 4}
    case 'drawer-pull': return null
    default: return null
  }
}

/**
 * The one number that mattered, as a words key and its values (`story.act.<id>.stat` with {n}/{of}); null when the act
 * has none of its own (the shell then shows the progress it reached).
 */
export function statOf(s: ActState): {key: string; vars: Record<string, string>} | null {
  const x = s as unknown as Record<string, unknown>, k = `story.act.${s.act}.stat`
  const v = (n: number, of?: number) => ({key: k, vars: {n: String(n), ...(of === undefined ? {} : {of: String(of)})}})
  const own = variantOf(s); if (own) return {key: k, vars: own.stat(s as never)}
  switch (s.act) {
    case 'radio-dial': return v(Math.round((x.best as number) * 100))
    case 'drawer-pull': return v(x.pulls as number)
    case 'coin-count': { const c = x.coins as {onSill: boolean; v: number}[]; return v(c.filter(q => q.onSill).reduce((a, q) => a + q.v, 0), x.price as number) }
    case 'packet-open': return v((x.stickers as {double: boolean}[]).filter(q => !q.double).length)
    case 'phone-call': return v(Math.round(x.t as number))
    case 'programme-hunt': return v(Math.round(x.t as number))
    case 'spot-the-shirt': return v(x.picks as number)
    case 'kit-detective': return v(x.wrong as number)
    case 'pocket-check': return v((x.items as {in: boolean}[]).filter(q => q.in).length, 5)
    case 'three-yeses': return v((x.jobs as {to: unknown}[]).filter(q => q.to !== null).length, 3)
    case 'one-exposure': return v((x.people as number[]).filter(p => Math.abs(p - (x.cx as number)) <= (x.w as number) / 2).length, (x.people as number[]).length)
    case 'ticket-desk': return v(x.wrong as number)
    case 'print-room': { const ink = x.ink as number[]; return v(Math.round(ink.reduce((a, q) => a + q, 0) / ink.length * 100)) }
    case 'fanzine-deadline': return v((x.lines as boolean[]).filter(Boolean).length, x.fit as number)
    case 'sticker-triangle': return v(x.caught as number)
    default: return null
  }
}

/**
 * How the act changes the story, as one human line: the act's first flag (the one the scene reads), its value as a
 * words key `story.act.<id>.story.<value>` when the act has one written, else the tier's own line.
 */
export function storyLineOf(act: string, r: ActResult): string {
  const first = Object.entries(r.flags)[0]
  if (first) {
    const v = first[1], val = typeof v === 'boolean' ? (v ? 'yes' : 'no') : typeof v === 'number' ? (v > 0 ? 'some' : 'none') : v
    // a variant names itself in its flag (`act:<id>:<v>`): its own ending first
    const told = first[0].startsWith(`act:${act}:`) ? [`story.act.${act}.${first[0].split(':')[2]}.story.${val}`] : []
    for (const key of [...told, `story.act.${act}.story.${val}`]) if (key in HANDS_WORDS || key in VARIANT_WORDS) return key
  }
  return `story.act.story.${r.tier ?? (r.grade === 'clean' ? 'clean' : 'scrappy')}`
}

/** the intro's goal line (six words at most), the act's own when written, else its existing goal */
export const introGoalKey = (act: string): string => (`story.act.${act}.do` in HANDS_WORDS ? `story.act.${act}.do` : `story.act.${act}.goal`)
