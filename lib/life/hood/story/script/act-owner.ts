/**
 * LIFE · the hood — WHOSE FLAGS AN ACT WRITES. An act's result flags (`script:F01:thing`, `act:four-journeys:route` …)
 * belong to one scene: the chapter that plays that scene, when it writes the key; otherwise the first mission of a life
 * to write it (by age, chapters before the cards that replay them). When a card, a path or a later chapter replays the act, its flags are written under that
 * mission instead (`script:<mission>:act:<key>`), so a replay never overwrites the earlier scene's memory (remember.ts
 * and the lines that read the owner's keys stay true). The grade (`act:<mission>`) and the tier are the mission's own.
 * Pure and computed once: each mission's acts are played once by their tap way, with the mission's variant, to see
 * which keys they write.
 */
import {actDone, actEffects, actResult, actStep, actTap, newAct, type ActResult} from '../../acts/acts'
import type {Effect} from '../types'
import {SCRIPT_MISSIONS, actAfterSay} from './index'
import {CARDS, actVariant} from './cards'
import type {ActId} from './types'
import {plugAct} from '../../acts3d/plugs'

let owners: Map<string, string> | null = null
/** the cards replay a chapter's scenes; a chapter that writes a key itself owns it before any card */
const CARD_IDS = new Set(CARDS.map(c => c.id))

/** the acts each mission's steps open, in the order the life meets the missions (by age, then as listed) */
export function missionActs(): {mission: string; age: number; act: ActId}[] {
  const out: {mission: string; age: number; act: ActId}[] = []
  for (const m of SCRIPT_MISSIONS) {
    const seen = new Set<ActId>()
    for (const st of [...m.approaches.flatMap(a => a.steps), ...[m.converge].flat()]) if (st?.do === 'talk') { const act = actAfterSay(st.say); if (act && !seen.has(act)) { seen.add(act); out.push({mission: m.id, age: m.age ?? 0, act}) } }
  }
  return out.map((x, i) => ({x, i})).sort((a, b) => a.x.age - b.x.age || a.i - b.i).map(({x}) => x)
}

/** the keys an act writes when this mission plays it (its tap way to the end, with the mission's variant) */
const keysOf = (mission: string, act: ActId): string[] => {
  // (a game of one file has no flat twin: it is played in the street, by its own tap way)
  const plug = plugAct(act)
  if (plug) { const d = plug.def, s = d.start({act: act as never, seed: 1, level: 1}); for (let i = 0; i < 2800 && !s.done; i++) { if (i % 10 === 0) d.tap(s); d.step(s, 0.05) } return Object.keys(d.result(s).flags) }
  const s = newAct(act, {seed: 1, v: actVariant(mission, act)})
  for (let i = 0; i < 1400 && !actDone(s); i++) { if (i % 10 === 0) actTap(s, {x: 0.5, y: 0.2}); actStep(s, 0.05) }
  return Object.keys(actResult(s).flags)
}

/** flag key → the mission that owns it (the first of a life to write it) */
export function actFlagOwners(): ReadonlyMap<string, string> {
  if (owners) return owners
  owners = new Map()
  // the scene's own chapter first (a key `script:F09:*` belongs to the chapter that plays F09, if it writes it)
  const scenes = new Map(SCRIPT_MISSIONS.map(m => [m.id, new Set((m.shared ?? []).map(sc => sc.split(/[-.]/)[0]!))]))
  const writes = missionActs().flatMap(({mission, act}) => keysOf(mission, act).map(k => ({mission, k})))
  for (const {mission, k} of writes) { const code = /^script:([^:]+):/.exec(k)?.[1]; if (code && scenes.get(mission)?.has(code) && !CARD_IDS.has(mission) && !owners.has(k)) owners.set(k, mission) }
  // then the card whose own scene it is: its turn reads the key, so an earlier replay of the game never takes it (24.12.2026)
  const cards = new Map(CARDS.map(c => [c.id as string, new Set(c.scenes.map(sc => sc.split(/[-.]/)[0]!))]))
  for (const {mission, k} of writes) { const code = /^script:([^:]+):/.exec(k)?.[1]; if (code && cards.get(mission)?.has(code) && !owners.has(k)) owners.set(k, mission) }
  // then the first of a life to write it
  for (const {mission, k} of writes) if (!owners.has(k)) owners.set(k, mission)
  return owners
}

/** the key an act's flag is written under when this mission plays it */
export const actFlagFor = (mission: string, key: string): string => {
  const owner = actFlagOwners().get(key)
  return !owner || owner === mission ? key : `script:${mission}:act:${key.replace(/^(script|act):/, '')}`
}

/** a prize belongs to the mission that promised it: the same game played for something else gives none */
const PRIZE_OF: Readonly<Record<string, string>> = {'tournament-shirt': 'arc-f-tournament'}
/** what an act's result changes in the life when `mission` opened it: the owner's keys for the owner, the mission's own for a replay */
export function missionActEffects(mission: string, r: ActResult): Effect[] {
  return actEffects(mission, r).filter(e => !('keep' in e) || (PRIZE_OF[e.keep] ?? mission) === mission).map(e => ('flag' in e && e.flag in r.flags ? {...e, flag: actFlagFor(mission, e.flag)} : e)) as Effect[]
}

/**
 * The flags as `mission` remembers them: where a replay wrote its own copy of an act's key, the mission's memory lines
 * read that copy (the card that replays the banner remembers its own banner, not the first one).
 */
export function flagsAsLived(mission: string, flags: Readonly<Record<string, string | number | boolean>>): Record<string, string | number | boolean> {
  const pre = `script:${mission}:act:`, out = {...flags}, own = actFlagOwners()
  for (const [k, v] of Object.entries(flags)) if (k.startsWith(pre)) { const rest = k.slice(pre.length), key = own.has(`script:${rest}`) ? `script:${rest}` : `act:${rest}`; out[key] = v }
  return out
}
