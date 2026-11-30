/**
 * LIFE · the hood — THE STREET'S BRAIN (pure). The owner, 30.11.2026: "the feeling of GTA, SIMS, independence and pride".
 *
 * The street reacts to who he is and to what just happened, with sense: what he wears (the shirt, which year, the lucky
 * one, the scarf), the last result he LIVED (never one he has not: `moodFlag` writes it only through `spoiler.ts`), the
 * part of the day, matchday or not, his name on the street and what he has done, and who is looking (a passer-by, a
 * rival, a child, somebody he knows and how well). The answer is small: a look, a nod, a turned body, a lifted hand, a
 * song joined, eyes kept down after a loss, a short line, or nothing.
 *
 * Rare enough to stay special: a budget a minute for bodies, a smaller one for words, never the same person twice in a
 * row, at most one line at a time, and most reactions are bodies. Seeded and deterministic: the same seed, person and
 * eight seconds of the street give the same answer; there is no `Math.random` in the street.
 * A line after a result speaks of the mood only: no club, no score, no scorer, no real person (words.ts → hood.brain.*).
 */
import type {AmbKind} from '@/lib/life/hood/ambient'
import type {DayPart} from '@/lib/life/hood/daylight'
import {knows} from '@/lib/life/hood/spoiler'
import type {Flags, Outcome} from '@/lib/life/hood/wardrobe'

export type Body = 'none' | /** the head and the eyes follow him */ 'look' | 'nod' | /** the whole body turns to him */ 'turn' | /** a hand lifted */ 'wave' | /** the scarf goes up: the song is joined */ 'sing' | /** a rival who has seen the shirt */ 'glare' | /** after a loss: eyes kept down */ 'away'
export type WhoKind = 'passer' | 'rival' | 'kid' | AmbKind
export type StreetWho = {id: string; kind: WhoKind; /** how well he knows him (the story's bond), 0 for a stranger */ bond: number}
export type StreetWear = {shirt: boolean; year: number | null; lucky: boolean; scarf: boolean}
export type StreetCtx = {
  wear: StreetWear
  /** the last night he LIVED, while the street still feels it (`lastLived`); null before, and null again two days on */
  last: Outcome | null
  part: DayPart; matchday: boolean; rep: number
  /** what he has done that the street saw: his best of three at the wall */
  deeds: {three: number}
  seed: number
}
export type Reaction = {body: Body; /** a words key (hood.brain.*), or null: most reactions say nothing */ line: string | null; /** the kiosk the morning after a loss: the shutter half down */ shutter: boolean}
export type BrainMem = {/** when the last bodies reacted (seconds), inside the minute */ bodies: number[]; /** when the last lines were said */ lines: number[]; /** who reacted last: never twice in a row */ last: string | null}

/** bodies and lines a minute, the quiet between two lines, the days a result stays in the street, the street's own beat */
export const BUDGET = {bodies: 5, lines: 1, lineGap: 24, window: 60, moodDays: 2, beat: 8} as const
export const MOOD_FLAG = 'street:mood'
export const NOTHING: Reaction = Object.freeze({body: 'none', line: null, shutter: false})
export const newBrain = (): BrainMem => ({bodies: [], lines: [], last: null})

/** a number in [0, 1) from the seed, a name and a beat (FNV-1a, then one avalanche: stable everywhere, no clock, no random) */
export function chance(seed: number, id: string, slot: number, salt = 0): number {
  let h = (2166136261 ^ (seed | 0)) >>> 0
  const s = `${id}|${slot}|${salt}`
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 }
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

/**
 * The result joins the street's mood ONLY when the night has been lived (spoiler.ts → `knows` is 'result'): before that
 * the flags come back untouched, so nothing in the street can give a result away.
 */
export function moodFlag(flags: Flags, o: {mission: string | null | undefined; done: readonly string[]; day: number; week: number; open?: string | null; outcome: Outcome | null}): Flags {
  if (!o.outcome || knows({mission: o.mission, day: o.day, done: o.done, open: o.open}) !== 'result') return flags
  return {...flags, [MOOD_FLAG]: `${o.outcome}:${o.week * 7 + o.day}`}
}
/** the mood the street still carries: the lived result, for `BUDGET.moodDays` days after it */
export function lastLived(flags: Flags, now: {day: number; week: number}): Outcome | null {
  const v = flags[MOOD_FLAG]
  if (typeof v !== 'string') return null
  const [oc, at] = v.split(':'), ago = now.week * 7 + now.day - Number(at)
  return (oc === 'won' || oc === 'drew' || oc === 'lost') && ago >= 0 && ago <= BUDGET.moodDays ? oc : null
}

const DAYLIGHT: readonly DayPart[] = ['morning', 'midday', 'afternoon']
const EARLY: readonly DayPart[] = ['dawn', 'morning']
const LATE: readonly DayPart[] = ['sunset', 'dusk', 'evening']
const SINGERS: readonly WhoKind[] = ['pair', 'trio', 'hug', 'shoulders']
const SILENT: readonly WhoKind[] = ['passer', 'rival', 'cat']
const colours = (w: StreetWear) => w.shirt || w.scarf

/** how likely this one is to notice him at all (before the budget) */
export function noticeChance(ctx: StreetCtx, who: StreetWho): number {
  if (who.kind === 'cat') return 0
  if (who.kind === 'rival') return colours(ctx.wear) ? 0.7 : 0
  let p = 0.2 + (ctx.wear.shirt ? 0.18 : 0) + (ctx.wear.scarf ? 0.08 : 0) + (ctx.matchday ? 0.1 : 0) + Math.max(0, Math.min(6, ctx.rep)) * 0.03 + Math.max(0, Math.min(5, who.bond)) * 0.06
  // the days after a night he lived the street has it on its mind, whichever way it went
  if (ctx.last) p += 0.2
  if (ctx.last === 'won' && colours(ctx.wear)) p += 0.12
  if (who.kind === 'kid' && ctx.wear.shirt) p += 0.15
  if (ctx.part === 'night') p *= 0.5
  return Math.min(0.9, p)
}

function bodyOf(ctx: StreetCtx, who: StreetWho, h: number): Body {
  if (who.kind === 'rival') return 'glare'
  if (ctx.last === 'lost') return h < 0.55 ? 'away' : 'nod'
  if (ctx.matchday && LATE.includes(ctx.part) && colours(ctx.wear) && SINGERS.includes(who.kind)) return 'sing'
  if (ctx.last === 'won') return colours(ctx.wear) ? 'wave' : 'nod'
  if (who.kind === 'kid') return ctx.wear.shirt ? 'turn' : 'look'
  if (who.bond >= 3) return 'wave'
  if (ctx.wear.shirt) return h < 0.5 ? 'nod' : 'turn'
  return ctx.rep >= 3 && h < 0.4 ? 'nod' : 'look'
}

const pick = (keys: readonly string[], h: number) => keys[Math.min(keys.length - 1, Math.floor(h * keys.length))]!
const LINES = {
  won: ['hood.brain.won.1', 'hood.brain.won.2', 'hood.brain.won.3'], drew: ['hood.brain.drew.1', 'hood.brain.drew.2'], lost: ['hood.brain.lost.1', 'hood.brain.lost.2', 'hood.brain.lost.3'],
  shirt: ['hood.brain.shirt.1', 'hood.brain.shirt.2'], scarf: ['hood.brain.scarf.1'], rep: ['hood.brain.rep.1', 'hood.brain.rep.2'],
} as const
function lineOf(ctx: StreetCtx, who: StreetWho, body: Body, h: number): string | null {
  const kids = who.kind === 'kids' || who.kind === 'kid'
  if (ctx.last === 'lost' && who.kind === 'kiosk' && shutterHalf(ctx)) return 'hood.brain.lost.shutter'
  if (ctx.last) return kids && ctx.last === 'lost' ? null : pick(LINES[ctx.last], h)
  if (body === 'sing') return 'hood.brain.sing'
  if (kids) return ctx.wear.shirt ? 'hood.brain.shirt.kid' : ctx.deeds.three >= 3 ? 'hood.brain.three' : null
  if (ctx.wear.lucky && ctx.matchday) return 'hood.brain.lucky'
  if (ctx.wear.shirt) return pick(LINES.shirt, h)
  if (ctx.wear.scarf) return pick(LINES.scarf, h)
  if (ctx.part === 'night') return 'hood.brain.night'
  if (EARLY.includes(ctx.part) && who.bond >= 1) return 'hood.brain.morning'
  if (ctx.rep >= 4) return pick(LINES.rep, h)
  return null
}

/** the kiosk the morning after a loss he lived: the shutter half down (a fact of the mood, never of the score) */
export const shutterHalf = (ctx: StreetCtx): boolean => ctx.last === 'lost' && !ctx.matchday && EARLY.includes(ctx.part)
/** the children of the street are out while there is light */
export const kidsOut = (ctx: StreetCtx): boolean => DAYLIGHT.includes(ctx.part) || ctx.part === 'sunset' || ctx.part === 'afternoon'

/**
 * Somebody has come within noticing distance at `t` seconds of the street: what does he do? `mem` is the street's short
 * memory (the budget and who went last); it is written only when somebody does react.
 */
export function ask(mem: BrainMem, ctx: StreetCtx, who: StreetWho, t: number, o: {/** a line may be said now (nothing else is on the glass) */ words?: boolean} = {}): Reaction {
  if (mem.last === who.id) return NOTHING
  const slot = Math.floor(t / BUDGET.beat)
  if (chance(ctx.seed, who.id, slot) >= noticeChance(ctx, who)) return NOTHING
  while (mem.bodies.length && t - mem.bodies[0]! >= BUDGET.window) mem.bodies.shift()
  while (mem.lines.length && t - mem.lines[0]! >= BUDGET.window) mem.lines.shift()
  if (mem.bodies.length >= BUDGET.bodies) return NOTHING
  const body = bodyOf(ctx, who, chance(ctx.seed, who.id, slot, 1))
  const lastLine = mem.lines[mem.lines.length - 1]
  const may = o.words !== false && !SILENT.includes(who.kind) && mem.lines.length < BUDGET.lines && (lastLine === undefined || t - lastLine >= BUDGET.lineGap)
  // words are the exception: a third of those who may speak do (somebody he knows well, a little more)
  const line = may && chance(ctx.seed, who.id, slot, 2) < 0.34 + Math.min(3, who.bond) * 0.08 ? lineOf(ctx, who, body, chance(ctx.seed, who.id, slot, 3)) : null
  mem.bodies.push(t); if (line) mem.lines.push(t); mem.last = who.id
  return {body, line, shutter: who.kind === 'kiosk' && shutterHalf(ctx)}
}

/** a street with no brain to ask (a mission's own stage): does this one turn his head? Seeded, half of them */
export const glance = (seed: number, idx: number, t: number): boolean => chance(seed, `p${idx}`, Math.floor(t / BUDGET.beat)) < 0.5

/** every words key the brain may say (for the test that none is missing) */
export const BRAIN_KEYS: readonly string[] = [...LINES.won, ...LINES.drew, ...LINES.lost, ...LINES.shirt, ...LINES.scarf, ...LINES.rep, 'hood.brain.lost.shutter', 'hood.brain.sing', 'hood.brain.shirt.kid', 'hood.brain.three', 'hood.brain.lucky', 'hood.brain.night', 'hood.brain.morning']
