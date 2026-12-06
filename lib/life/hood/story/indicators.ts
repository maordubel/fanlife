/**
 * LIFE · the hood — INDICATORS, popups and mission stamps (owner's production order, 6.12.2026, phase 2): what a choice
 * did, said on the glass the moment it lands: "+2 trust with Kobi", "promise recorded", "ownership passed to Amit", a
 * thing into the Box, a mission's stamp. Pure.
 *
 * They are read off the story itself (the state before and after), never written by hand at each call, so nothing that
 * changes a life can forget to say so, and nothing is said that did not change. ONE EVENT = ONE REWARD ID: an id is the
 * cause, the kind, the target and the value it reached; the same id is never shown twice (`fresh`).
 * Words: `hood.ind.*`, `hood.stamp.*` (`lib/life/hood/words.ts`). People are named through the caller's `name`.
 */
import type {StoryState} from './types'

export type IndicatorKind = 'trust' | 'promise' | 'owner' | 'keep' | 'gave' | 'money' | 'rep' | 'witness'
export type Indicator = {id: string; kind: IndicatorKind; key: string; vars: Record<string, string>; tone: 'up' | 'down' | 'note'}
export type StampKind = 'done' | 'missed' | 'carried' | 'let-go'
export type Stamp = {id: string; kind: StampKind; key: string; mission: string}

/** the flags a story writes when a promise is made / kept / broken, and when a thing changes hands */
export const PROMISE_FLAG = /^promise:([a-z0-9-]+)$/
export const OWNER_FLAG = /^owner:([a-z0-9-]+)$/
const WITNESS_FLAG = /^story:witness:([a-z0-9-]+)$/

/** what changed between two moments of a life, as indicators; `cause` is the mission (or the street) it happened in */
export function indicatorsFor(before: Pick<StoryState, 'bonds' | 'keeps' | 'flags' | 'money' | 'rep'>, after: Pick<StoryState, 'bonds' | 'keeps' | 'flags' | 'money' | 'rep'>, cause: string): Indicator[] {
  const out: Indicator[] = []
  for (const who of new Set([...Object.keys(before.bonds), ...Object.keys(after.bonds)])) {
    const d = (after.bonds[who] ?? 0) - (before.bonds[who] ?? 0)
    if (d) out.push({id: `${cause}:trust:${who}:${after.bonds[who] ?? 0}`, kind: 'trust', key: d > 0 ? 'hood.ind.trust.up' : 'hood.ind.trust.down', vars: {n: String(Math.abs(d)), who}, tone: d > 0 ? 'up' : 'down'})
  }
  for (const k of after.keeps) if (!before.keeps.includes(k)) out.push({id: `${cause}:keep:${k}`, kind: 'keep', key: 'hood.ind.keep', vars: {thing: `story.keep.${k}`}, tone: 'up'})
  for (const k of before.keeps) if (!after.keeps.includes(k)) out.push({id: `${cause}:gave:${k}`, kind: 'gave', key: 'hood.ind.gave', vars: {thing: `story.keep.${k}`}, tone: 'note'})
  for (const [f, v] of Object.entries(after.flags)) {
    if (before.flags[f] === v) continue
    const p = PROMISE_FLAG.exec(f), o = OWNER_FLAG.exec(f), w = WITNESS_FLAG.exec(f)
    if (p) out.push({id: `${cause}:promise:${p[1]}:${String(v)}`, kind: 'promise', key: v === 'kept' ? 'hood.ind.promise.kept' : v === 'broken' ? 'hood.ind.promise.broken' : 'hood.ind.promise.made', vars: {what: `story.promise.${p[1]}`}, tone: v === 'broken' ? 'down' : 'note'})
    else if (o && typeof v === 'string') out.push({id: `${cause}:owner:${o[1]}:${v}`, kind: 'owner', key: 'hood.ind.owner', vars: {thing: `story.keep.${o[1]}`, who: v}, tone: 'note'})
    else if (w) out.push({id: `${cause}:witness:${w[1]}`, kind: 'witness', key: `hood.ind.witness.${String(v)}`, vars: {}, tone: 'note'})
  }
  const dm = after.money - before.money
  if (dm) out.push({id: `${cause}:money:${after.money}`, kind: 'money', key: dm > 0 ? 'hood.ind.money.up' : 'hood.ind.money.down', vars: {n: String(Math.abs(dm))}, tone: dm > 0 ? 'up' : 'down'})
  const dr = after.rep - before.rep
  if (dr) out.push({id: `${cause}:rep:${after.rep}`, kind: 'rep', key: dr > 0 ? 'hood.ind.rep.up' : 'hood.ind.rep.down', vars: {n: String(Math.abs(dr))}, tone: dr > 0 ? 'up' : 'down'})
  return out
}

/** one event, one reward id: only the indicators not shown before (and the ledger, grown) */
export function fresh(list: readonly Indicator[], seen: ReadonlySet<string>): {show: Indicator[]; seen: Set<string>} {
  const next = new Set(seen), show: Indicator[] = []
  for (const i of list) if (!next.has(i.id)) { next.add(i.id); show.push(i) }
  return {show, seen: next}
}

/** the stamp a mission ends on: done; missed (MISSED IT, carried on); carried on after a soft miss; a quiet chapter let go */
export function stampFor(mission: string, o: {missed?: 'missed-moment' | 'soft' | null; skipped?: boolean}): Stamp {
  const kind: StampKind = o.skipped ? 'let-go' : o.missed === 'missed-moment' ? 'missed' : o.missed === 'soft' ? 'carried' : 'done'
  return {id: `${mission}:stamp`, kind, key: `hood.stamp.${kind}`, mission}
}

/** at most this many indicators on the glass at once (the rest wait their turn); how long each stays */
export const INDICATOR_MAX = 3, INDICATOR_MS = 2600, STAMP_MS = 1800
