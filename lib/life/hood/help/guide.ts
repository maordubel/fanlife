/**
 * LIFE · the hood — the player guide (GOLD 27): Pause → Help, twelve topics in the bible's order, a search over names and
 * aliases, and one card for every enabled challenge answering "What do I do?", "How do I do it on this device?" and
 * "Can I leave or retry?", with the scoring behind "More about this challenge". Pure: the words are looked up by key.
 */
import {ACTS} from '../story/script/types'

export const TOPICS = ['start', 'controls', 'world', 'missions', 'challenges', 'matchday', 'life', 'collection', 'shops', 'save', 'access', 'trouble'] as const
export type Topic = (typeof TOPICS)[number]
/** how many lines each topic page has (`hood.guide.<topic>.<n>`) */
export const LINES: Record<Topic, number> = {start: 4, controls: 5, world: 4, missions: 4, challenges: 2, matchday: 4, life: 3, collection: 3, shops: 3, save: 4, access: 4, trouble: 9}
export type W = (k: string) => string

/** what a search finds: topics by their title, aliases and lines; challenges by their title and what you do */
export function searchHelp(q: string, w: W): {topics: Topic[]; acts: string[]} {
  const n = q.trim().toLowerCase()
  if (!n) return {topics: [...TOPICS], acts: []}
  const hit = (s: string) => s.toLowerCase().includes(n)
  const topics = TOPICS.filter(t => hit(w(`hood.guide.${t}.title`)) || hit(w(`hood.guide.${t}.aka`)) || Array.from({length: LINES[t]}, (_, i) => w(`hood.guide.${t}.${i + 1}`)).some(hit))
  const acts = ACTS.filter(a => hit(w(`story.act.${a}.title`)) || hit(w(`story.act.${a}.do`)))
  return {topics, acts}
}

/** one challenge's help card: the three questions first, the scoring behind More */
export type ActCard = {id: string; title: string; what: string; how: string; keys: string; leave: string; more: string[]}
export function actCard(id: string, w: W, touch: boolean): ActCard {
  return {id, title: w(`story.act.${id}.title`), what: w(`story.act.${id}.do`), how: w(`story.act.${id}.how`), keys: w(touch ? 'hood.guide.card.touch' : 'hood.guide.card.keys'),
    leave: w('hood.guide.card.leave'), more: [w(`story.act.${id}.scene`), w('hood.guide.card.meter').replace('{meter}', w(`story.act.${id}.meter`)), w('hood.guide.card.practice')]}
}
/** a card may be published only with every line resolved and no raw action token (27 "Fall back to Help, not raw tokens") */
export function cardReady(c: ActCard): boolean {
  return [c.title, c.what, c.how, c.keys, c.leave, ...c.more].every(s => !!s && !/^(story|hood)\./.test(s) && !/\{action:/.test(s) && !/\{[a-z]+\}/.test(s.replace(/\{(mate|kiosk|neighbour|who|dad)\}/g, '')))
}
