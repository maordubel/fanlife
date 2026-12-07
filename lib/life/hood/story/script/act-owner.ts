/**
 * LIFE · the hood — WHOSE FLAGS AN ACT WRITES. An act's result flags (`script:F01:thing`, `act:four-journeys:route` …)
 * belong to one scene: the first mission of a life that plays that act and writes that key (by age, chapters before the
 * cards that replay them). When a card, a path or a later chapter replays the act, its flags are written under that
 * mission instead (`script:<mission>:act:<key>`), so a replay never overwrites the earlier scene's memory (remember.ts
 * and the lines that read the owner's keys stay true). The grade (`act:<mission>`) and the tier are the mission's own.
 * Pure and computed once: each mission's acts are played once by their tap way, with the mission's variant, to see
 * which keys they write.
 */
import {actDone, actEffects, actResult, actStep, actTap, newAct, type ActResult} from '../../acts/acts'
import type {Effect} from '../types'
import {SCRIPT_MISSIONS, actAfterSay} from './index'
import {actVariant} from './cards'
import type {ActId} from './types'

let owners: Map<string, string> | null = null

/** the acts each mission's steps open, in the order the life meets the missions (by age, then as listed) */
export function missionActs(): {mission: string; age: number; act: ActId}[] {
  const out: {mission: string; age: number; act: ActId}[] = []
  for (const m of SCRIPT_MISSIONS) {
    const seen = new Set<ActId>()
    for (const a of m.approaches) for (const st of a.steps) if (st.do === 'talk') { const act = actAfterSay(st.say); if (act && !seen.has(act)) { seen.add(act); out.push({mission: m.id, age: m.age ?? 0, act}) } }
  }
  return out.map((x, i) => ({x, i})).sort((a, b) => a.x.age - b.x.age || a.i - b.i).map(({x}) => x)
}

/** the keys an act writes when this mission plays it (its tap way to the end, with the mission's variant) */
const keysOf = (mission: string, act: ActId): string[] => {
  const s = newAct(act, {seed: 1, v: actVariant(mission, act)})
  for (let i = 0; i < 1400 && !actDone(s); i++) { if (i % 10 === 0) actTap(s, {x: 0.5, y: 0.2}); actStep(s, 0.05) }
  return Object.keys(actResult(s).flags)
}

/** flag key → the mission that owns it (the first of a life to write it) */
export function actFlagOwners(): ReadonlyMap<string, string> {
  if (owners) return owners
  owners = new Map()
  for (const {mission, act} of missionActs()) for (const k of keysOf(mission, act)) if (!owners.has(k)) owners.set(k, mission)
  return owners
}

/** the key an act's flag is written under when this mission plays it */
export const actFlagFor = (mission: string, key: string): string => {
  const owner = actFlagOwners().get(key)
  return !owner || owner === mission ? key : `script:${mission}:act:${key.replace(/^script:/, '')}`
}

/** what an act's result changes in the life when `mission` opened it: the owner's keys for the owner, the mission's own for a replay */
export function missionActEffects(mission: string, r: ActResult): Effect[] {
  return actEffects(mission, r).map(e => ('flag' in e && e.flag in r.flags ? {...e, flag: actFlagFor(mission, e.flag)} : e)) as Effect[]
}
