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
import {witnessOf} from './miss'
import {heardFromKey, knowledgeOf} from './knowing'

export type MatchdayWhere = 'inside' | 'late' | 'outside' | 'dad-side' | 'friends-side'
export type MatchdayCard = {where: MatchdayWhere; with: PersonId | null; knew: string | null}
export const mdFlag = (mission: string): string => `md:${mission}`

/** a mission whose night he goes to (a matchday at the ground): only these get a card */
const toGround = (m: Pick<Mission, 'day' | 'place' | 'converge'>): boolean => m.day === 'matchday' && (m.place === 'ground' || (m.converge.do === 'reach' && m.converge.at === 'ground'))

/** who was beside him: the first person his way talked to (the way's company), else the one who gave it */
function companyOf(m: Pick<Mission, 'giver' | 'approaches'>, approach: string): PersonId | null {
  const a = m.approaches.find(x => x.id === approach)
  const t = a?.steps.find(s => s.do === 'talk')
  return (t && t.do === 'talk' ? t.who : m.giver) as PersonId | null
}

/** the card, read off the life as it stands after the mission (null: not a matchday at the ground) */
export function matchdayCardOf(m: Pick<Mission, 'id' | 'day' | 'place' | 'converge' | 'giver' | 'approaches'>, approach: string, flags: Readonly<Record<string, unknown>>): MatchdayCard | null {
  if (!toGround(m)) return null
  const w = witnessOf(flags, m.id), way = flags[`track:${m.id}:way`]
  const where: MatchdayWhere = w === 'late' ? 'late' : w === 'heard-outside' ? 'outside' : way === 'dads-gate' ? 'dad-side' : way === 'friends-gate' ? 'friends-side' : 'inside'
  const k = knowledgeOf(flags, m.id), how = flags[`stand:goal:${m.id}`]
  const knew = k ? heardFromKey(k) : typeof how === 'string' ? `hood.knew.${how}` : null
  return {where, with: companyOf(m, approach), knew}
}

/** the commit: once per outcome, never overwritten (a flag holding `where|with|knew`) */
export function commitMatchday(state: StoryState, m: Pick<Mission, 'id' | 'day' | 'place' | 'converge' | 'giver' | 'approaches'>, approach: string): StoryState {
  if (state.flags[mdFlag(m.id)] !== undefined) return state
  const c = matchdayCardOf(m, approach, state.flags)
  return c ? {...state, flags: {...state.flags, [mdFlag(m.id)]: `${c.where}|${c.with ?? ''}|${c.knew ?? ''}`}} : state
}

/** the committed card, read back (null when there is none) */
export function matchdayCard(flags: Readonly<Record<string, unknown>>, mission: string): MatchdayCard | null {
  const v = flags[mdFlag(mission)]
  if (typeof v !== 'string') return null
  const [where, who, knew] = v.split('|') as [MatchdayWhere, string, string]
  return {where, with: (who || null) as PersonId | null, knew: knew || null}
}

/** the card's lines on the aftermath card: where and with whom, then how he knew (keys, and the person to name) */
export function matchdayLines(flags: Readonly<Record<string, unknown>>, mission: string): {key: string; who: PersonId | null}[] {
  const c = matchdayCard(flags, mission)
  if (!c) return []
  return [{key: `story.md.${c.where}${c.with ? '' : '.alone'}`, who: c.with}, ...(c.knew ? [{key: c.knew, who: null}] : [])]
}

export const MATCHDAY_WORDS: Readonly<Record<string, string>> = {
  'story.md.inside': 'Inside · with {who}', 'story.md.inside.alone': 'Inside',
  'story.md.late': 'Up the stairs, late · with {who}', 'story.md.late.alone': 'Up the stairs, late',
  'story.md.outside': 'Outside the wall · with {who}', 'story.md.outside.alone': 'Outside the wall',
  'story.md.dad-side': 'His stand · beside {who}', 'story.md.dad-side.alone': 'His stand',
  'story.md.friends-side': 'Behind the goal · with {who}', 'story.md.friends-side.alone': 'Behind the goal',
  'story.know.from.dads-radio': 'Heard from Dad’s radio, in your own ear.',
  'story.know.from.other-radio': 'Heard from another radio, two rows down.',
  'story.know.from.spectator': 'Heard from a man on the terrace, who heard it from someone.',
  'story.know.from.spectator.passed': 'Heard from a man on the terrace. You passed it on before anyone checked.',
  'story.know.from.the-stand': 'Heard from the stand itself.',
  'story.know.from.tv': 'Seen on a television.',
}
