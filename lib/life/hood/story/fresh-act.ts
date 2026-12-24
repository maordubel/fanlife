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
import {ARC_GAMES, SPREAD_POOL, wayAct, wayActBase} from './way-acts'

/** how many games back a game may not come from */
export const FRESH = 4
/** where the last games are kept in a life (`state.flags`), newest last */
export const RECENT = 'acts:recent'
/** two acts told by one engine are one game to the hand that plays them (the run to the bus and the run home) */
const DEF_IX = new Map<unknown, string>()
export const gameOf = (act: string): string => { if (!isInWorld(act)) return act; const d = def3d(act); if (!DEF_IX.has(d)) DEF_IX.set(d, act); return DEF_IX.get(d)! }

export const recentOf = (flags: Readonly<Record<string, unknown>>): string[] => { const v = flags[RECENT]; return typeof v === 'string' && v ? v.split(' ') : [] }
export const withRecent = (flags: Readonly<Record<string, unknown>>, act: string): string => [...recentOf(flags), act].slice(-FRESH).join(' ')

/** the game this way opens now, given the last ones he played */
export function freshAct(act: ActId, m: Mission | null | undefined, approachId: string | undefined, recent: readonly string[]): ActId {
  const old = new Set(recent.slice(-FRESH).map(gameOf))
  if (!m || !approachId || !old.has(gameOf(act))) return act
  const w = wayAct(m, approachId); if (!w || w.act !== act || w.v) return act
  const base = wayActBase(m, approachId); if (!base || (base.pool.length < 2 && m.kind !== 'standing')) return act
  const set = placeSet(placeOfAct(m, approachId, w.at))
  const wide = m.kind === 'standing' || m.kind === 'side' ? (SPREAD_POOL[set ?? 'home'] ?? []) : []
  const pool = [...new Set([...base.pool, ...wide])].filter(x => x !== act && !ARC_GAMES.has(x) && actFits(x, set) && !old.has(gameOf(x)))
  // (a small job that comes back every month walks through its pool instead of sitting on its first)
  return pool[0] ?? act
}
