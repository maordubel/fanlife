/**
 * LIFE · the hood — the player guide (GOLD 27): Pause → Help, twelve topics in the bible's order, a search over names and
 * aliases, and one card for every enabled challenge answering "What do I do?", "How do I do it on this device?" and
 * "Can I leave or retry?", with the scoring behind "More about this challenge". Pure: the words are looked up by key.
 * A card says what the game itself says: a game played in the street brings the goal of its own intro (`story.act3d.do.*`),
 * and the way to do it is the pause card's (`.touch` and `.detail`).
 */
import {def3d, IN_WORLD, isInWorld} from '../acts3d'
import {ACTS3D_WORDS} from '../acts3d/words'
import {ACTS} from '../story/script/types'

export const TOPICS = ['start', 'controls', 'world', 'missions', 'challenges', 'matchday', 'life', 'collection', 'shops', 'save', 'access', 'trouble'] as const
export type Topic = (typeof TOPICS)[number]
/** how many lines each topic page has (`hood.guide.<topic>.<n>`) */
export const LINES: Record<Topic, number> = {start: 4, controls: 5, world: 4, missions: 4, challenges: 2, matchday: 4, life: 3, collection: 3, shops: 3, save: 4, access: 4, trouble: 9}
export type W = (k: string) => string
/** every challenge the guide has a card for: the script's own and the ones that live only in the street (the two bus runs are one game) */
export const HELP_ACTS: readonly string[] = [...new Set<string>([...ACTS, ...IN_WORLD])].filter(id => id !== 'four-journeys')
const titleKey = (id: string): string => (isInWorld(id) && def3d(id).kind === 'run' ? 'story.act3d.title.run' : `story.act.${id}.title`)
const goalKey = (id: string): string => (`story.act3d.do.${id}` in ACTS3D_WORDS ? `story.act3d.do.${id}` : `story.act.${id}.do`)
const RAW = /^(story|hood)\./

/** what a search finds: topics by their title, aliases and lines; challenges by their title and what you do */
export function searchHelp(q: string, w: W): {topics: Topic[]; acts: string[]} {
  const n = q.trim().toLowerCase()
  if (!n) return {topics: [...TOPICS], acts: []}
  const hit = (s: string) => s.toLowerCase().includes(n)
  const topics = TOPICS.filter(t => hit(w(`hood.guide.${t}.title`)) || hit(w(`hood.guide.${t}.aka`)) || Array.from({length: LINES[t]}, (_, i) => w(`hood.guide.${t}.${i + 1}`)).some(hit))
  const acts = HELP_ACTS.filter(a => hit(w(titleKey(a))) || hit(w(goalKey(a))))
  return {topics, acts}
}

/** one challenge's help card: the three questions first, the scoring behind More */
export type ActCard = {id: string; title: string; what: string; how: string; keys: string; leave: string; more: string[]}
export function actCard(id: string, w: W, touch: boolean): ActCard {
  const meter = w(`story.act.${id}.meter`)
  return {id, title: w(titleKey(id)), what: w(goalKey(id)), how: [w(`story.act.${id}.touch`), w(`story.act.${id}.detail`)].join(' '), keys: w(touch ? 'hood.guide.card.touch' : 'hood.guide.card.keys'),
    leave: w('hood.guide.card.leave'), more: [w(`story.act.${id}.scene`), RAW.test(meter) ? meter : w('hood.guide.card.meter').replace('{meter}', meter), w('hood.guide.card.practice')].filter(l => !RAW.test(l))}
}
/** a card may be published only with every line resolved and no raw action token (27 "Fall back to Help, not raw tokens") */
export function cardReady(c: ActCard): boolean {
  return [c.title, c.what, c.how, c.keys, c.leave, ...c.more].every(s => !!s && !/(^|\s)(story|hood)\.\w/.test(s) && !/\{action:/.test(s) && !/\{[a-z]+\}/.test(s.replace(/\{(mate|kiosk|neighbour|who|dad)\}/g, '')))
}
