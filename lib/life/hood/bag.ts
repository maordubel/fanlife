/**
 * LIFE · the hood — the kit bag as a model (pure): what he carries now, read from the run, plus the fixed starter slots.
 * The UI prints it; nothing here changes the run.
 */
import type {HoodRun} from './run'

/** the starter slots and the M1 job's things; a story item or a kept thing has its own id (`keep:<id>`, `carry:<kind>`) */
export type BagId = 'scarf' | 'ticket' | 'pass' | 'bag' | 'batteries' | 'dads-scarf' | `keep:${string}` | `carry:${string}`
export type BagState = 'owned' | 'carried' | 'locked' | 'empty'
export type BagItem = {id: BagId; nameKey: string; descKey: string; state: BagState; count: number; wearable: boolean; worn: boolean; /** a painted picture of it, where one exists */ art?: string | null; /** a line of its own under the name (the season of a shirt) */ note?: string}
export type Carry = {batteries: number; dadsScarf: boolean}

/** what he is carrying for the job right now; once the job is done it has been handed over */
export function carryOf(run: Pick<HoodRun, 'job' | 'sim' | 'level'>): Carry {
  if (run.job !== 'active') return {batteries: 0, dadsScarf: false}
  const j = run.level.hood!.jobs[0]!
  const got = run.level.pickups.reduce((n, p, i) => n + (p.kind === 'battery' && run.sim.got[i] ? 1 : 0), 0)
  return {batteries: got, dadsScarf: run.sim.step >= j.from + 2}
}

const slot = (id: BagId, state: BagState, o: Partial<BagItem> = {}): BagItem => ({id, nameKey: `hood.bag.${id === 'dads-scarf' ? 'dads' : id}`, descKey: `hood.bag.${id === 'dads-scarf' ? 'dads' : id}.d`, state, count: 1, wearable: false, worn: false, ...o})

/**
 * The starter slots first (the scarf once it is his, a ticket slot that is empty until the first stub, a pass that is
 * locked, a bag), then what he carries. With a story, the scarf is in the bag only from the chapter that gives it
 * (reveal.ts): never before its moment, and not after he gave it away. (Without a story: the old M1 job, scarf owned.)
 */
export function bagOf(carry: Carry, wearing: boolean, story?: {keeps: readonly string[]; carried: readonly {kind: string; n: number}[]}): BagItem[] {
  const ticket = story?.keeps.includes('ticket'), scarf = story ? story.keeps.includes('scarf') : true
  const out: BagItem[] = [...(scarf ? [slot('scarf', 'owned', {wearable: true, worn: wearing})] : []), slot('ticket', ticket ? 'owned' : 'empty'), slot('pass', 'locked'), slot('bag', 'owned')]
  if (carry.batteries > 0) out.push(slot('batteries', 'carried', {count: carry.batteries}))
  if (carry.dadsScarf) out.push(slot('dads-scarf', 'carried'))
  // the story: what the open mission has him carry, then what went in the Box, oldest first
  for (const c of story?.carried ?? []) out.push({id: `carry:${c.kind}`, nameKey: `story.item.${c.kind}`, descKey: 'story.bag.carry.d', state: 'carried', count: c.n, wearable: false, worn: false})
  // (the scarf is its own slot above, worn or not: it is not listed twice)
  for (const k of story?.keeps ?? []) if (k !== 'scarf') out.push({id: `keep:${k}`, nameKey: `story.keep.${k}`, descKey: 'story.bag.keep.d', state: 'owned', count: 1, wearable: false, worn: false})
  return out
}
