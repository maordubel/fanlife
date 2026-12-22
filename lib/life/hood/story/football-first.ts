/**
 * LIFE · the hood — FOOTBALL FIRST (owner, 22.12.2026: "ובכללי תמיד להקפיד לחבר הכל למשחקים גדולים ולאווירת כדורגל";
 * rule life-football-first). Every mission, errand and scene is tied to a match, a ground, a club object or a matchday.
 *
 * `footballLink` says how a mission is tied (the first that holds), or null when nothing ties it: its own day is a
 * matchday; it is the week of a big night (a prep or its Monday); it stands on an archive night (a Fitter template);
 * it is lived at the ground or the court; it collects or keeps a thing of the club (a scarf, a ticket, a shirt, a flag,
 * a sticker, the paper's page, the radio); or its own words are the match's (a goal, a final, the stand, the team).
 * Pure. `tests/life-football-first.test.ts` holds the missions with none to a named list that may only shrink.
 */
import type {Mission} from './types'
import {STORY_WORDS} from './words'

export type FootballLink = 'matchday' | 'archive-night' | 'big-night-week' | 'ground' | 'club-object' | 'match-words'

/** things of the club and the match a step can collect (rush/level.ts PickupKind) */
const CLUB_ITEMS: ReadonlySet<string> = new Set(['sticker', 'scarf', 'ticket', 'paint', 'cloth', 'roll', 'paper', 'battery', 'phonecard'])
/** what a kept thing is, read from its id: the club's things and the match's */
const CLUB_KEEP = /scarf|shirt|ticket|stub|flag|banner|sticker|programme|badge|crest|card|seat|ball|boot|pennant|match|final|derby|goal|terrace|stand|tifo|drum|chant|radio|paper|cutting|clipping|fixture|kit|album/
/** the match's own words (English, the source language of every line) */
const MATCH_WORDS = /\b(match|matchday|kick-off|kickoff|final|derby|goal|goals|keeper|stand|stands|terrace|ground|stadium|pitch|whistle|half-time|full time|full-time|season|league|cup|fixture|away|home game|team|squad|club|scarf|shirt|kit|ticket|turnstile|gate|crowd|chant|song|flag|banner|tifo|ultras|supporters?|fans?|players?|captain|coach|referee|penalty|corner|offside|ball|score|scored|result|title|champions?|trophy|radio|commentary|programme|sticker|album)\b/i

const wordsOf = (m: Pick<Mission, 'id' | 'approaches'>): string => {
  const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.aftermath`, ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`)]
  const says = m.approaches.flatMap(a => a.steps.flatMap(s => (s.do === 'talk' && s.say ? [s.say] : [])))
  return [...keys, ...says].map(k => STORY_WORDS[k] ?? '').join(' ')
}

/** how the mission is tied to football (the first that holds), or null */
export function footballLink(m: Mission): FootballLink | null {
  if (m.day === 'matchday') return 'matchday'
  if (m.prep) return 'big-night-week'
  if (m.template) return 'archive-night'
  const steps = [...m.approaches.flatMap(a => a.steps), m.converge]
  if (m.place === 'ground' || m.place === 'pitch' || steps.some(s => s.do === 'reach' && (s.at === 'ground' || s.at === 'pitch'))) return 'ground'
  const keeps = [...(m.aftermath ?? []), ...m.approaches.flatMap(a => a.effects)].flatMap(e => ('keep' in e ? [e.keep] : []))
  if (steps.some(s => s.do === 'collect' && CLUB_ITEMS.has(s.item)) || keeps.some(k => CLUB_KEEP.test(k))) return 'club-object'
  if (MATCH_WORDS.test(wordsOf(m))) return 'match-words'
  return null
}
