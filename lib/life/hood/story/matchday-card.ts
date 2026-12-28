/**
 * LIFE · the hood — THE MATCHDAY CARD (workplan 19.12.2026 item 8): where he stood, who was beside him, what he knew and
 * from whom, as data over the one story writer (`finishStory`). Pure.
 *
 * One commit per outcome: the card is written into the life once, at the moment the mission lands (`commitMatchday`),
 * and never again: a Try again restores the life from before the decision (so there is no card to overwrite), and a
 * replay or a reload reads the committed card, never a recomputed one. The aftermath card shows it (one line for where
 * and with whom, one for how he knew); what it cost is the card's chips already, so it is not said twice.
 */
import type {PersonId} from '../types'
import type {Mission, StoryState} from './types'
import {NIGHT_PLACE, wasOf} from './heist'
import {livedAs} from './lived'
import {witnessOf} from './miss'
import {heardFromKey, KNOWING, knowledgeOf, otherHeard, WHISTLE} from './knowing'

/** `left`: he walked out before the end; `away`: he was never at the ground, and the night came to him where he was */
export type MatchdayWhere = 'inside' | 'late' | 'outside' | 'left' | 'away' | 'dad-side' | 'friends-side'
export type MatchdayCard = {where: MatchdayWhere; with: PersonId | null; knew: string | null; /** the minute he walked out on */ minute?: number}
export const mdFlag = (mission: string): string => `md:${mission}`

/** a mission whose night he goes to (a matchday at the ground): only these get a card */
const toGround = (m: Pick<Mission, 'day' | 'place' | 'converge' | 'lived'>): boolean => !!m.lived || m.day === 'matchday' && (m.place === 'ground' || (m.converge.do === 'reach' && m.converge.at === 'ground'))

type Night = Pick<Mission, 'id' | 'day' | 'place' | 'converge' | 'giver' | 'approaches' | 'lived'>
/** who was beside him, when nobody saw it happen: the first person his way talked to, else (at the ground) the one who gave it */
function companyOf(m: Night, approach: string, there: boolean): PersonId | null {
  const t = m.approaches.find(x => x.id === approach)?.steps.find(s => s.do === 'talk')
  return (t && t.do === 'talk' ? t.who : there ? m.giver : null) as PersonId | null
}
/** his way went to the ground at all: a way that stays by a radio, or ends at the kiosk (heist.ts → NIGHT_PLACE), never did */
function went(m: Night, approach: string, flags: Readonly<Record<string, unknown>>): 'in' | 'gate' | 'no' {
  const a = m.approaches.find(x => x.id === approach), v = wasOf(flags, m.id), at = v ? NIGHT_PLACE[v] : 'barrier'
  if (a?.stays || at === 'kiosk') return 'no'
  return at === 'ground' ? 'gate' : 'in'
}

/** the card, read off the life as it stands after the mission (null: not a matchday at the ground) */
export function matchdayCardOf(m: Night, approach: string, flags: Readonly<Record<string, unknown>>): MatchdayCard | null {
  if (!toGround(m)) return null
  // (what he lived is what is written: the match itself says how it ended for him and who stood there, story/lived.ts)
  const w = witnessOf(flags, m.id), way = flags[`track:${m.id}:way`], was = livedAs(flags, m.id), go = went(m, approach, flags)
  const where: MatchdayWhere = w === 'heard-outside' || (go === 'gate' && !was) ? 'outside' : go === 'no' && !was ? 'away' : was?.end === 'left' ? 'left' : w === 'late' ? 'late' : way === 'dads-gate' ? 'dad-side' : way === 'friends-gate' ? 'friends-side' : 'inside'
  const k = knowledgeOf(flags, m.id), how = flags[`stand:goal:${m.id}`]
  const knew = k ? heardFromKey(k) : typeof how === 'string' ? `hood.knew.${how}` : null
  return {where, with: was ? was.by as PersonId | null : companyOf(m, approach, go !== 'no'), knew, ...(where === 'left' && was ? {minute: was.minute} : {})}
}

/** the commit: once per outcome, never overwritten (a flag holding `where|with|knew`) */
export function commitMatchday(state: StoryState, m: Night, approach: string): StoryState {
  if (state.flags[mdFlag(m.id)] !== undefined) return state
  const c = matchdayCardOf(m, approach, state.flags)
  return c ? {...state, flags: {...state.flags, [mdFlag(m.id)]: `${c.where}|${c.with ?? ''}|${c.knew ?? ''}${c.minute === undefined ? '' : '|' + c.minute}`}} : state
}

/** the committed card, read back (null when there is none) */
export function matchdayCard(flags: Readonly<Record<string, unknown>>, mission: string): MatchdayCard | null {
  const v = flags[mdFlag(mission)]
  if (typeof v !== 'string') return null
  const [where, who, knew, minute] = v.split('|') as [MatchdayWhere, string, string, string | undefined]
  return {where, with: (who || null) as PersonId | null, knew: knew || null, ...(minute ? {minute: Number(minute)} : {})}
}

export type MatchdayLine = {key: string; who: PersonId | null; vars?: Readonly<Record<string, string>>; /** lines of one group are one sentence on the card (one line where three were written) */ group?: string}
/**
 * The card's lines on the aftermath card: where (at which gate, where the club's gates are recorded) and with whom; how he
 * knew and, on a night decided in two places, what reached him from the other ground (knowing.ts, after the whistle and
 * through his own source); then the goals the night's source names. The score itself is the night's archive card.
 */
export function matchdayLines(flags: Readonly<Record<string, unknown>>, mission: string, gate: string | null = null): MatchdayLine[] {
  const c = matchdayCard(flags, mission)
  if (!c) return []
  const g = gate && c.where !== 'away' && c.where !== 'left' ? gate : null
  const out: MatchdayLine[] = [{key: `story.md.${c.where}${g ? '.g' : ''}${c.with ? '' : '.alone'}`, who: c.with, ...(g ? {vars: {gate: g}} : c.where === 'left' ? {vars: {min: String(c.minute ?? '')}} : {})}]
  const kn = KNOWING[mission], k = knowledgeOf(flags, mission)
  if (kn?.stakes) out.push({key: kn.stakes.key, who: null, vars: kn.stakes.vars, group: 'know'})
  if (c.knew) out.push({key: c.knew, who: null, group: 'know'})
  // well after the whistle: everything his source carried has reached him (and nothing it did not carry)
  if (k) for (const o of otherHeard(mission, WHISTLE + 30, k.source, k.passed === 'checked')) out.push({key: o.key, who: null, vars: o.vars, group: 'know'})
  for (const f of kn?.ours ?? []) out.push({key: f.key, who: null, vars: f.vars, group: 'ours'})
  return out
}

/** the card's lines as text: the lines of one group are one sentence, in order */
export function mdText(lines: readonly MatchdayLine[], say: (l: MatchdayLine) => string): string[] {
  const out: string[] = [], at = new Map<string, number>()
  for (const l of lines) { const t = say(l); if (!l.group) { out.push(t); continue } const i = at.get(l.group); if (i === undefined) { at.set(l.group, out.length); out.push(t) } else out[i] += ` ${t}` }
  return out
}

export const MATCHDAY_WORDS: Readonly<Record<string, string>> = {
  'story.md.inside': 'Inside · with {who}', 'story.md.inside.alone': 'Inside',
  'story.md.left': 'Inside until {min}′, then out · with {who}', 'story.md.left.alone': 'Inside until {min}′, then out',
  'story.md.away': 'Not at the ground · with {who}', 'story.md.away.alone': 'Not at the ground',
  'story.md.late': 'Up the stairs, late · with {who}', 'story.md.late.alone': 'Up the stairs, late',
  'story.md.outside': 'Outside the wall · with {who}', 'story.md.outside.alone': 'Outside the wall',
  'story.md.dad-side': 'His stand · beside {who}', 'story.md.dad-side.alone': 'His stand',
  'story.md.friends-side': 'Behind the goal · with {who}', 'story.md.friends-side.alone': 'Behind the goal',
  'story.md.inside.g': 'Inside, through Gate {gate} · with {who}', 'story.md.inside.g.alone': 'Inside, through Gate {gate}',
  'story.md.late.g': 'Gate {gate}, up the stairs, late · with {who}', 'story.md.late.g.alone': 'Gate {gate}, up the stairs, late',
  'story.md.outside.g': 'Outside Gate {gate}, against the wall · with {who}', 'story.md.outside.g.alone': 'Outside Gate {gate}, against the wall',
  'story.md.dad-side.g': 'Gate {gate} · his stand · beside {who}', 'story.md.dad-side.g.alone': 'Gate {gate} · his stand',
  'story.md.friends-side.g': 'Gate {gate} · behind the goal · with {who}', 'story.md.friends-side.g.alone': 'Gate {gate} · behind the goal',
  'story.know.stakes.level': 'Level on {pts} points and goal difference with {them}; the tiebreak was theirs.',
  'story.know.ours.first-header': '{name} heads the first in on {minute}′.', 'story.know.ours.seven-later': 'Seven minutes later, {name}.',
  'story.know.ours.sixth-stoppage': '{name} makes it six in stoppage time.',
  'story.know.other.scored': '{team} scored {n} away at {ground}.',
  'story.know.other.final': 'From the other ground: {home} {h}–{a} {away}.',
  'story.know.other.unknown': '{home} v {away}: nobody near you had the final score.',
  'story.know.from.dads-radio': 'Heard from Dad’s radio, in your own ear.',
  'story.know.from.other-radio': 'Heard from another radio, two rows down.',
  'story.know.from.spectator': 'Heard from a man on the terrace, who heard it from someone.',
  'story.know.from.spectator.passed': 'Heard from a man on the terrace. You passed it on before anyone checked.',
  'story.know.from.the-stand': 'Heard from the stand itself.',
  'story.know.from.tv': 'Seen on a television.',
}
