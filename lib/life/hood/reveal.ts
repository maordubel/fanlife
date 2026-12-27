/**
 * LIFE · the hood — WHAT THE WORLD SHOWS, AND WHEN IT COMES IN (owner, 8.12.2026: "the story and the experience must be
 * perfectly synchronised. If there is a mission to wear a scarf, you must not see the scarf before it. Keep the moments
 * of revelation as part of the experience."). Pure.
 *
 * ONE source of truth for every thing the story gives at a moment. For each thing: what brings it in (the keep a
 * chapter's aftermath lands, the first sticker off the pavement), and from then on how the world shows it (on him, in
 * his room, in the bag, in the cupboard, the album chip). Everything that shows a thing asks `has` / `worldShows`;
 * nothing reads `keeps` for itself to decide whether a thing is on screen. A thing given away is gone from every
 * surface the same frame (the scarf over the steps at eighteen), and comes back with the chapter that returns it.
 *
 * And the moment itself: a sound and the stamp, once per thing in a life. It had a small film (a push-in on his hands, once
 * round him); the owner took every such film out on 27.12.2026: the game does not stop for a thing he is given.
 */
import type {StoryEvent, StoryState} from './story/types'

export type RevealId = 'scarf' | 'shirt' | 'stub' | 'album' | 'poster' | 'drawer' | 'window-shirt' | 'key'
/** where a thing can be seen once it is his */
export type Surface = 'wear' | 'room' | 'bag' | 'cupboard' | 'hud'
export type Reveal = {
  id: RevealId
  /** the keeps that bring it in (any one of them); the album also comes in with its first sticker */
  keeps: readonly string[]
  /** the chapter that gives it first, for the record and the tests (null: the street gives it, not a chapter) */
  mission: string | null
  surfaces: readonly Surface[]
}

export const REVEALS: readonly Reveal[] = [
  {id: 'scarf', keeps: ['scarf'], mission: 'first-noise', surfaces: ['wear', 'room', 'bag', 'cupboard']},
  {id: 'shirt', keeps: ['shirt'], mission: 'six-short', surfaces: ['wear', 'room', 'bag', 'cupboard']},
  {id: 'stub', keeps: ['ticket'], mission: 'the-way-in', surfaces: ['room', 'bag', 'cupboard']},
  {id: 'album', keeps: ['album'], mission: null, surfaces: ['hud', 'bag']},
  {id: 'drawer', keeps: ['drawer-memory', 'drawer-drawing'], mission: 'f01-drawer', surfaces: ['bag', 'cupboard']},
  {id: 'window-shirt', keeps: ['window-shirt'], mission: 'f03-window', surfaces: ['bag', 'cupboard']},
  {id: 'poster', keeps: ['poster', 'the-poster', 'poster-card', 'smeared-poster'], mission: 'dads-hero', surfaces: ['room', 'bag', 'cupboard']},
  {id: 'key', keeps: ['the-key'], mission: 'the-key', surfaces: ['bag', 'cupboard']},
]
const BY_ID = new Map(REVEALS.map(r => [r.id, r]))
export const revealById = (id: RevealId): Reveal => BY_ID.get(id)!
/** which reveal a keep belongs to (null: a keep of its own, shown only on the shelf it lands on) */
export const revealOfKeep = (keep: string): Reveal | null => REVEALS.find(r => r.keeps.includes(keep)) ?? null

/** the flag that says a thing's moment has been staged once in this life (a thing that comes back is not revealed twice) */
export const revealFlag = (id: RevealId) => `reveal:${id}`

type Life = Pick<StoryState, 'keeps' | 'done' | 'age'>
/**
 * The album is in his hands from the first sticker he picks up off the pavement; it is the album of "the missing square"
 * at ten, and it is gone the day he sells it (too-dear drops it) until a later chapter gives it back.
 */
export function albumHeld(s: Pick<StoryState, 'keeps' | 'done'>, cards: number): boolean {
  if (s.keeps.includes('album')) return true
  if (s.done.includes('missing-square')) return false
  return cards > 0
}

/** is it his now? */
export function has(s: Pick<StoryState, 'keeps' | 'done'>, id: RevealId, o: {cards?: number} = {}): boolean {
  if (id === 'album') return albumHeld(s, o.cards ?? 0)
  return revealById(id).keeps.some(k => s.keeps.includes(k))
}

/** the posters on his walls: none before the first one a chapter gives him; after it, one more every four years, never more than five */
export function postersOf(s: Life): number {
  const own = s.keeps.filter(k => revealById('poster').keeps.includes(k)).length
  if (!own) return 0
  return Math.min(5, own + Math.floor(Math.max(0, s.age - 14) / 4))
}

/** what the world shows of the things the story gives, in one object (the stage, the room, the bag, the HUD read this) */
export type WorldShows = {
  hero: {scarf: boolean; shirt: boolean}
  /** the scarf is his (on him or on the bedpost) */
  scarf: boolean
  shirt: boolean
  stub: boolean
  album: boolean
  posters: number
}
export function worldShows(s: Life, o: {/** he has chosen to wear the scarf (the bag's toggle) */ wearing: boolean; cards: number}): WorldShows {
  const scarf = has(s, 'scarf'), shirt = has(s, 'shirt')
  return {hero: {scarf: scarf && o.wearing, shirt}, scarf, shirt, stub: has(s, 'stub'), album: has(s, 'album', {cards: o.cards}), posters: postersOf(s)}
}

/** the things a resolution brought in for the first time in this life (by its `kept` events), in the order they came */
export function revealsIn(events: readonly StoryEvent[], flags: Readonly<Record<string, unknown>>): Reveal[] {
  const out: Reveal[] = []
  for (const e of events) {
    if (e.k !== 'kept') continue
    // the first ticket, heard from outside: whole in his pocket, so there is no stub to stage
    if (e.id === 'ticket' && flags['story:witness:the-way-in'] === 'heard-outside') continue
    const r = revealOfKeep(e.id)
    if (r && r.id !== 'album' && !flags[revealFlag(r.id)] && !out.includes(r)) out.push(r)
  }
  return out
}

/** the stamp of each thing: words in `reveal-words.ts` */
export const revealStamp = (id: RevealId) => `hood.reveal.${id}.stamp`
export const revealStampSub = (id: RevealId) => `hood.reveal.${id}.sub`
export const revealWords = (id: RevealId): string[] => [revealStamp(id), revealStampSub(id)]
