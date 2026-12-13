/**
 * LIFE · the hood — U11 People & work (GOLD 20_SCREENS): what the life has OBSERVED, never a judgement written for it.
 * People: everyone he has a bond with, closest first (the trust the story gave, as it stands). Work: the standing jobs
 * of his stage, how often he has done each, and who gives it. Promises: every promise the story recorded, open first,
 * then kept, then broken. Pure: read off the state; words are keys.
 */
import {PROMISE_FLAG} from './story/indicators'
import {standingFor} from './story/stages'
import type {StoryState} from './story/types'

export type PersonRow = {who: string; trust: number}
export type WorkRow = {id: string; giver: string; place: string; times: number; titleKey: string}
export type PromiseRow = {id: string; state: 'made' | 'kept' | 'broken'; key: string}
export type PeopleWork = {people: PersonRow[]; work: WorkRow[]; promises: PromiseRow[]}

const ORDER = {made: 0, kept: 1, broken: 2} as const

export function peopleWorkOf(s: Pick<StoryState, 'age' | 'bonds' | 'flags' | 'times'>): PeopleWork {
  const people = Object.entries(s.bonds).filter(([, n]) => n !== 0).map(([who, trust]) => ({who, trust})).sort((a, b) => b.trust - a.trust || a.who.localeCompare(b.who))
  const work = standingFor(s.age).map(m => ({id: m.id, giver: m.giver, place: m.place, times: s.times[m.id] ?? 0, titleKey: `story.m.${m.id}.title`}))
  const promises: PromiseRow[] = []
  for (const [f, v] of Object.entries(s.flags)) {
    const p = PROMISE_FLAG.exec(f)
    if (p) promises.push({id: p[1]!, state: v === 'kept' ? 'kept' : v === 'broken' ? 'broken' : 'made', key: `story.promise.${p[1]}`})
  }
  promises.sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.id.localeCompare(b.id))
  return {people, work, promises}
}
