/**
 * LIFE · the hood — WHO IS ON THE GRASS (story/his-match.ts). While he is in the morning he plays, the friend, the coach and the
 * man with the bag are at the pitch, not at their corners across town. Nobody is seen to jump: each is taken there while he is
 * looking at something else (far from both places, or under a card), and goes home the same way. Pure.
 */
import {carryTo, type Carrier} from '../companion'
import {ON_THE_GRASS} from '../story/his-match'
import {walkableNear} from '../story/job'
import type {HoodRun} from '../run'
import {bodyOf} from './comes'

type There = {who: string; actor: Carrier; was: {x: number; z: number}[]; at: {x: number; z: number}}
export type OnGrass = {run: HoodRun; there: There[]}
/** nearer than this he would see somebody come out of the air, or go into it */
const SEES = 14
const far = (run: HoodRun, p: {x: number; z: number}): boolean => Math.hypot(p.x - run.sim.x, p.z - run.sim.z) > SEES

/** where one of them stands at the pitch of this town */
export function grassSpot(run: Pick<HoodRun, 'level'>, who: string): {x: number; z: number} | null {
  const o = ON_THE_GRASS[who], p = run.level.hood?.places.find(q => q.id === 'pitch'); return o && p ? walkableNear(run.level, p.x + o.x, p.z + o.z) : null
}
const back = (t: There): void => t.actor.bodies.forEach((b, i) => { b.x = t.was[i]!.x; b.z = t.was[i]!.z })

/** one look at it. `on`: he is in his morning; `hidden`: a card has the glass; `busy`: whoever is walking over to him now is nobody's to move */
export function onGrass(c: OnGrass | null, run: HoodRun, on: boolean, hidden: boolean, busy: string | null): OnGrass | null {
  if (c && c.run !== run) { c.there.forEach(back); c = null }
  if (!on && !c) return null
  const g = c ?? {run, there: []}
  if (on) for (const who of Object.keys(ON_THE_GRASS)) { if (who === busy || g.there.some(t => t.who === who)) continue
    const actor = bodyOf(run.level, who), at = grassSpot(run, who); if (!actor || !at) continue
    if (!hidden && !(far(run, actor.home) && far(run, at))) continue
    g.there.push({who, actor, was: actor.bodies.map(b => ({x: b.x, z: b.z})), at}); carryTo(actor, at.x, at.z) }
  else g.there = g.there.filter(t => { if (t.who === busy || !(hidden || (far(run, t.at) && far(run, t.was[0]!)))) return true; back(t); return false })
  return on || g.there.length ? g : null
}
/** the street is laid again: everybody is where they live */
export const offGrass = (c: OnGrass | null): null => { c?.there.forEach(back); return null }
