/**
 * LIFE · THE SAME GAME IS NOT PLAYED TWICE RUNNING (owner, 24.12.2026: "no doubled games, no old game dragged in where it
 * has nothing to do"). The written order keeps a game out of its neighbours (`way-acts-spread.ts`), but a life is not lived
 * in the written order: he picks who to go to, small jobs stand for years, and on eight walked lives the same game came
 * back within two games up to twenty-four times. So the last word is said when the game opens: a way whose game was one of
 * the last few plays another game of its own pool, one that is true at the same place. What a line or a chapter names by
 * itself is never moved: there the game IS the sentence. Pure.
 */
import {actFits, placeOfAct, placeSet} from '../acts/stage'
import {isInWorld, def3d} from '../acts3d'
import type {ActId} from './script/types'
import type {Mission} from './types'
import {ARC_GAMES, SPREAD_POOL, STORY_MINIS, wayAct, wayActBase} from './way-acts'

/** how many games back a game may not come from */
export const FRESH = 4
/** where the last games are kept in a life (`state.flags`), newest last */
export const RECENT = 'acts:recent'
/** two acts told by one engine are one game to the hand that plays them (the run to the bus and the run home) */
const DEF_IX = new Map<unknown, string>()
export const gameOf = (act: string): string => { if (!isInWorld(act)) return act; const d = def3d(act); if (!DEF_IX.has(d)) DEF_IX.set(d, act); return DEF_IX.get(d)! }

export const recentOf = (flags: Readonly<Record<string, unknown>>): string[] => { const v = flags[RECENT]; return typeof v === 'string' && v ? v.split(' ') : [] }
export const withRecent = (flags: Readonly<Record<string, unknown>>, act: string): string => [...recentOf(flags), act].slice(-FRESH).join(' ')

/** the ways whose own label or line says the game he chose ("Ring him", "A radio under the pillow"): the same game twice is the
 *  smaller fault, a phone that turns into coins is the bigger one. `*` stands for every mission with that ending. */
export const NAMED: ReadonlySet<string> = new Set([
  'street-taxi/call-home', 'r-way-s3/the-phone', 'sunday-call/ring', 'pao-call-me/wait-call',
  'ul07-dads-car/sit', 'ul07-dads-car/quiet', 'monday-colours/open', 'monday-colours/under', 'their-saturday/radio-in-one-ear', 'their-saturday/go-to-theirs', 'the-window/own-up', 'six-short/car', 'papers/round', '*-thing/radio', 'grounded/under-the-pillow', 'radio-check/listen', 'night-four-ways/the-radio', 'local-hta/radio',
  '*-thing/flag', 'ul02-marker/banner',
  'the-road/the-fare', 'the-coach/the-tin', 'bio-away/the-fare', 'm10-rival-bus/cab', 'travel-last-rider/the-fund', 'r-way-s1/the-fund', 'r-comm-s1/the-tin',
  'missing-square/packets', 'too-dear/sell-the-album', 'dads-hero/read-both', 'street-the-name/the-margin', 'musician-paid-set/the-credit', 'curator-hanger/the-donor-note',
  'school-run/walk', 'the-older-lot/walk-them', 'r-dist-s1/a-short-walk', 'r-reg-s3/walk-with-him',
  'badge-after-shift/the-cup', 'm07-chalk/yard', 'their-saturday/swap-with-dad', 'f12-face/ask', 'draw-the-window/the-holder', 'f18-diary/move', 'the-calendar/ask-first', 'away-the-list/both-riders', 'street-two-homes/ask-them', 'md04-response/scarf', 'gang-gate/hold-the-place',
])
export const isNamed = (mission: string, way: string): boolean => NAMED.has(`${mission}/${way}`) || (mission.endsWith('-thing') && NAMED.has(`*-thing/${way}`))

/** the game this way opens now, given the last ones he played */
export function freshAct(act: ActId, m: Mission | null | undefined, approachId: string | undefined, recent: readonly string[]): ActId {
  const old = new Set(recent.slice(-FRESH).map(gameOf))
  if (!m || !approachId || isNamed(m.id, approachId) || !old.has(gameOf(act))) return act
  const w = wayAct(m, approachId); if (!w || w.act !== act || w.v) return act
  const mini = STORY_MINIS[m.id], base = wayActBase(m, approachId); if (!base || (base.pool.length < 2 && !mini)) return act
  const set = placeSet(placeOfAct(m, approachId, w.at))
  const wide = mini ? mini.or : (m.kind === 'standing' || m.kind === 'side') ? (SPREAD_POOL[set ?? 'home'] ?? []) : []
  const pool = [...new Set([...base.pool, ...wide])].filter(x => x !== act && !ARC_GAMES.has(x) && actFits(x, set) && !old.has(gameOf(x)))
  return pool[0] ?? act
}
