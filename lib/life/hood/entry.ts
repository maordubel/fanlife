/**
 * LIFE · the hood — THE ENTRY (owner, 7.12.2026: "there is no proper entry into the scene, no feeling of belonging to the
 * game, the character, the story"). Pure: keys, numbers and lists; the host and two small cards draw it.
 *
 * A new life is entered in four beats, each one shown, not told:
 *   1. THE HOOK — the opening film (`birthFilm.ts`, rule life-opening-film): he is born, the scarf on the pram, the walk under
 *      his club's ground, the stand; cut to the owner's music, always skippable.
 *   2. WHO YOU ARE — one card: his name as Dad says it, his age, the town (and the year, only when the Fitter knows the
 *      life's birth year), the club's crest, then one line that hands him to the morning (his parents are met, not listed:
 *      owner, 20.12.2026, "a smaller line of explanation").
 *      His room says the rest in the world (`room.ts`): his name on the door, the family photograph, the club's things.
 *   3. THE FIRST GOAL — control comes back in his room with Dad calling him by name, and one hint at a time, each one
 *      gone the moment he has done it (`firstHint`): walk, go out to Dad, talk. Never a wall of text.
 *   4. THE FIRST FRIEND, STREET AND GROUND follow from the director's own order (`story/order.ts`): the radio with Dad,
 *      the wall with the friend, the first match on the radio, and the ground at eight.
 *
 * Also here: the CHAPTER CARD of every time jump (age, year only from the Fitter, place, and one line of what changed),
 * the BRIDGE BEAT that tells him why a chapter has opened (a line from Dad, a note, a phone call, the paper on the
 * table), the PREVIOUSLY card of a life that is continued, and THE LIFE SO FAR page of the notebook.
 */
import {LEAD_WORDS} from './story/lead-words'
import type {Mission, StoryState} from './story/types'
import {stubKept} from './cupboard'
import {wasOf} from './story/heist'
import {witnessFlag} from './story/miss'
import {isCore} from './story/order'

type Line = {key: string; vars?: Record<string, string>}

/* ───────────── 2 · who you are ───────────── */

export type WhoCard = {kicker: Line; name: string; lines: Line[]; go: string}
/** the card between the hook and the morning: who he is, in the people and the place, never a form */
export function whoCard(o: {name: string; age: number; town: string | null; year: number | null}): WhoCard {
  const place: Line = o.town ? (o.year !== null ? {key: 'story.entry.who.when', vars: {age: String(o.age), year: String(o.year), town: o.town}} : {key: 'story.entry.who.where', vars: {age: String(o.age), town: o.town}}) : {key: 'story.entry.who.age', vars: {age: String(o.age)}}
  return {kicker: {key: 'story.entry.who.kicker'}, name: o.name, lines: [place, {key: 'story.entry.who.line'}], go: 'story.entry.who.go'}
}

/* ───────────── 3 · the first goal, taught by doing ───────────── */

/** where the first minutes stand: what he has already done since control came back */
export type FirstSteps = {moved: number; inFlat: boolean; /** metres to the person the glass points at */ toGiver: number | null; talked: boolean; touch: boolean; /** seconds of control */ t: number}
export const FIRST = {/** metres walked before "walk" is learnt */ walk: 1.2, /** Dad's voice through the wall, after this many seconds of control */ call: 0.6, /** the first picture after the opening is left clean this long before he calls */ clear: 2.8, /** within this of the giver, the hint is the talk button */ near: 4.5, /** a hint shown for this long without the thing done is shown again, never a second one beside it */ max: 90} as const
export type FirstHint = 'walk' | 'out' | 'go' | 'talk'

/** the one hint on the glass now, or null when the first goal is reached (he has talked to whoever has it) */
export function firstHint(s: FirstSteps): {hint: FirstHint; key: string} | null {
  if (s.talked || s.t > FIRST.max * 4) return null
  if (s.moved < FIRST.walk) return {hint: 'walk', key: s.touch ? 'story.entry.hint.walk.touch' : 'story.entry.hint.walk.keys'}
  if (s.toGiver !== null && s.toGiver <= FIRST.near) return {hint: 'talk', key: s.touch ? 'story.entry.hint.talk.touch' : 'story.entry.hint.talk.keys'}
  if (s.inFlat) return {hint: 'out', key: 'story.entry.hint.out'}
  return {hint: 'go', key: 'story.entry.hint.go'}
}

/** the one line for somebody who comes back: how long it may stay, seconds (it never waits for a press and never lies over what is said) */
export const COACH = {stay: 7} as const
export const coachDone = (s: {moved: number; t: number}): boolean => s.moved >= FIRST.walk || s.t >= COACH.stay

/** the first goal of a new life: the first offer's giver, in the first scene (the director's own order puts the morning first) */
export const firstGoal = (offers: readonly {mission: Pick<Mission, 'id' | 'giver' | 'place'>}[]): {mission: string; giver: string; place: string} | null => {
  const o = offers[0]; return o ? {mission: o.mission.id, giver: o.mission.giver, place: o.mission.place} : null
}

/* ───────────── the chapter card and the bridge beat ───────────── */

/** how a chapter reaches him before anybody offers it: a voice, a note, the phone in the hall, the paper on the table */
export type BridgeHow = 'dad' | 'mum' | 'mate' | 'note' | 'phone' | 'paper' | 'street' | 'radio' | 'home' | 'mobile'
export const BRIDGES: Readonly<Record<string, BridgeHow>> = {
  'one-ticket': 'dad', 'the-street-empties': 'home', 'open-radio': 'radio', 'open-wall': 'street', 'first-noise': 'dad', 'f01-drawer': 'dad', 'six-short': 'street', 'f02-colour': 'mum', 'the-way-in': 'note',
  'monday-colours': 'mate', 'the-window': 'street', 'f03-window': 'street', 'f04-round': 'dad', 'missing-square': 'mate', 'f05-after': 'mate', 'f06-envelope': 'street',
  'her-seat': 'phone', 'f07-holder': 'mate', 'lead-the-way': 'dad', 'the-banner': 'mate', 'no-ticket': 'paper', 'the-box': 'dad', 'the-wall': 'street', 'know-in-time': 'phone',
  'first-away': 'note', 'dads-hero': 'street', 'f08-table': 'street', 'too-dear': 'paper', 'the-end': 'mate', 'the-road': 'street', 'the-room': 'note', 'the-same-step': 'dad',
  'f09-place': 'dad', 'stand-through-it': 'dad', 'f10-way': 'street', 'the-only-bus': 'note', 'the-steps': 'phone', 'f11-last': 'street', 'own-seat': 'paper', 'f12-face': 'street',
  // the grown years: every chapter to the end
  'away-abroad': 'note', 'f13-wage': 'street', 'the-drift': 'street', 'just-there': 'street', 'sunday-table': 'dad', 'the-coach': 'street', 'the-far-job': 'note', 'the-vote': 'note',
  'their-banner': 'mate', 'f14-evening': 'mate', 'the-promise': 'home', 'f15-trusted': 'street', 'the-calendar': 'note', 'f16-bigger': 'paper', 'the-new-gate': 'paper',
  'f17-almost': 'street', 'the-news': 'home', 'f18-diary': 'mum', 'arms-up': 'street', 'f19-shelf': 'home', 'the-armchair': 'dad', 'their-first': 'home', 'f20-picture': 'mate',
  'dads-last-away': 'dad', 'f21-place': 'street', 'their-saturday': 'home', 'f22-left': 'street', 'the-empty-seat': 'dad', 'f23-not-kept': 'mate', 'dads-cupboard': 'dad',
  'the-bucket': 'radio', 'f24-elsewhere': 'home', 'nobody-went-home': 'street', 'f25-ordinary': 'street', 'no-reserved-place': 'mate', 'f26-one-evening': 'street', 'handed-on': 'home',
  'f27-favour': 'mobile', 'the-key': 'street', 'f28-their-first': 'street', 'f29-open-page': 'mate', 'who-holds-the-tickets': 'street', 'f30-tickets': 'home', 'the-way-home': 'street',
  'f31-chosen': 'mate', 'f32-road': 'street', 'last-knock': 'dad', 'last-away': 'street',
}
export const bridgeKey = (mission: string): string | null => (BRIDGES[mission] ? `story.entry.bridge.${mission}` : null)
/** the line that leads into a scene as its hour arrives (dayTurn.ts): its bridge, or its own line of the air (lead-words.ts). A week's small job and a talk at breakfast have none: the narrator speaks for the morning */
export const leadKey = (mission: string): string | null => bridgeKey(mission) ?? (LEAD_WORDS[`story.lead.${mission}`] ? `story.lead.${mission}` : null)

export type ChapterCard = {kicker: Line; stamp: Line; title: string | null; changed: Line | null}
/** every time jump gets one: the age, the year only when the Fitter knows the life's birth year, the town, and what changed */
/** the ages at which a recorded night does not fall in the year his age says (the Fitter may take a night a year or two
 *  either side; the night never moves). At those ages the screen prints the night's own year on the night, and no year at
 *  all beside it: a year is printed only when it is sure, and no two plates of a life ever contradict each other */
export function unsureAges(born: number | null | undefined, nights: Readonly<Record<string, {year: number} | undefined>>, byId: (id: string) => Pick<Mission, 'kind' | 'age'> | null | undefined): ReadonlySet<number> {
  const out = new Set<number>()
  if (typeof born === 'number') for (const [id, n] of Object.entries(nights)) { const m = byId(id); if (m?.kind === 'main' && n && n.year !== born + m.age) out.add(m.age) }
  return out
}
/** what a chapter's plate says of time: his age and the year when they agree; the night's own year alone when they do not */
export function plateTime(age: number, born: number | null | undefined, night: number | null | undefined, unsure: ReadonlySet<number> = new Set()): {age: number | null; year: number | null} {
  if (typeof born !== 'number') return {age, year: null}
  if (typeof night === 'number') return {age: night === born + age ? age : null, year: night}
  return {age, year: unsure.has(age) ? null : born + age}
}
export function chapterCard(o: {to: number; from: number | null; year: number | null; town: string | null; next: string | null; /** false: the night's year stands alone (`plateTime`) */ aged?: boolean}): ChapterCard {
  const v: Record<string, string> = {age: String(o.to)}
  if (o.year !== null) v.year = String(o.year)
  if (o.town) v.town = o.town
  const stamp = {key: o.aged === false && o.year !== null ? (o.town ? 'story.entry.stamp.night' : 'story.entry.stamp.night.bare') : o.year !== null && o.town ? 'story.entry.stamp.full' : o.year !== null ? 'story.entry.stamp.year' : o.town ? 'story.entry.stamp.town' : 'story.entry.stamp.age', vars: v}
  const b = o.next ? bridgeKey(o.next) : null
  const yrs = o.from === null ? 0 : o.to - o.from
  // (a var that is itself a key is said in words by the host)
  const kicker = o.from === null ? {key: 'story.begin'} : yrs === 1 ? {key: 'story.later.1'} : {key: 'story.later.n', vars: {k: `story.num.${Math.min(6, yrs)}`}}
  return {kicker, stamp, title: o.next ? `story.m.${o.next}.title` : null, changed: b ? {key: b} : null}
}

/** the chapters that newly opened between two states (the bridge beat is shown once for each, when it opens without a card) */
export function newlyOpen(before: readonly string[], after: readonly string[]): string[] {
  const was = new Set(before); return after.filter(id => !was.has(id) && !!BRIDGES[id])
}

/* ───────────── a life continued: previously ───────────── */

export type Previously = {kicker: Line; lines: Line[]; age: number}
/** the last three chapters he lived (main and shared), as titles with the age he lived them at, newest last */
export function previously(state: Pick<StoryState, 'done' | 'age'>, byId: (id: string) => Pick<Mission, 'id' | 'kind' | 'age'> | null): Previously | null {
  const lived = state.done.map(byId).filter((m): m is Pick<Mission, 'id' | 'kind' | 'age'> => !!m && (m.kind === 'main' || isCore(m.id)))
  if (!lived.length) return null
  return {kicker: {key: 'story.entry.prev.kicker'}, age: state.age, lines: lived.slice(-3).map(m => ({key: 'story.entry.prev.line', vars: {title: `story.m.${m.id}.title`, age: String(m.age)}}))}
}

/* ───────────── the notebook: your life so far ───────────── */

export type Stub = {id: string; title: string; age: number; stage: string; /** the way he took (a word key), when he took one */ how: string | null; matchday: boolean; /** he went through the turnstile that day: a stub was torn */ stub: boolean; core: boolean}
/** every chapter he has lived, in the order he lived it: a stub each, stamped with the age and the way */
export function lifeSoFar(state: Pick<StoryState, 'done' | 'flags'>, byId: (id: string) => Pick<Mission, 'id' | 'kind' | 'age' | 'stage' | 'day' | 'place' | 'converge' | 'approaches'> | null): Stub[] {
  return state.done.map(byId).filter((m): m is Pick<Mission, 'id' | 'kind' | 'age' | 'stage' | 'day' | 'place' | 'converge' | 'approaches'> => !!m && (m.kind === 'main' || isCore(m.id))).map(m => {
    const a = state.flags[`story:how:${m.id}`]
    return {id: m.id, title: `story.m.${m.id}.title`, age: m.age, stage: m.stage, how: typeof a === 'string' && a !== 'skip' ? `story.m.${m.id}.a.${a}` : null, matchday: m.day === 'matchday', stub: stubKept(m, state.flags) && [null, 'inside'].includes(wasOf(state.flags, m.id)) && state.flags[witnessFlag(m.id)] !== 'heard-outside', core: isCore(m.id)}
  })
}
