/**
 * LIFE · he said it, so he goes (owner, 27.12.2026: "there is no direct link between pressing a choice and the act itself").
 *
 * The moment a way is chosen he turns and sets off along his own arrow, with no other press: the choice is seen in his body.
 * A touch on the stick, or any press, takes him back at once. Near enough, he walks all the way and the scene opens on
 * arrival; to somewhere far he walks the first stretch, and from there the road (on foot, by bus, by bicycle) is the player's.
 */
import {openGround, type Input} from '../rush/sim'
import type {HoodRun} from './run'
import {walkTo} from './story/play'
import {pathTo, TAP} from './touch'

export const SET_OFF = {/** a breath, while the card of the chapter goes and the arrow finds the way */ breath: 0.5, /** to this far he goes all the way, m */ near: 45, /** after an answer, whoever it is owed to within this is walked up to, m */ hand: 12, /** the first stretch of a longer road, s */ stretch: 7, /** never longer than this, s */ most: 40, /** standing against something this long ends it, s */ stuck: 5} as const
export type SetOff = {at: number; step: number; far: boolean | null; x: number; z: number; moved: number; /** the next corner round what stands in his way, and when it is looked for again */ way: {x: number; z: number} | null; look: number}
export const setOff = (t: number, sim: {x: number; z: number; step: number}): SetOff => ({at: t, step: sim.step, far: null, x: sim.x, z: sim.z, moved: t, way: null, look: -1})

/** one step of it: 'wait' (the breath), 'go', or 'done' (it is the player's again) */
export function setOffStep(s: SetOff, t: number, sim: {x: number; z: number; step: number}, to: {x: number; z: number; r?: number} | null): 'wait' | 'go' | 'done' {
  const on = t - s.at - SET_OFF.breath
  // the first step is often the word he has just said, to whoever stands before him: it is over at once, and he sets off to the next
  if (sim.step !== s.step) { if (s.far !== null) return 'done'; s.step = sim.step; s.at = s.moved = t; return 'wait' }
  if (!to) return on < 1 ? 'wait' : 'done'
  if (on < 0) { s.moved = t; return 'wait' }
  const d = Math.hypot(to.x - sim.x, to.z - sim.z)
  if (s.far === null) s.far = d > SET_OFF.near
  if (Math.hypot(sim.x - s.x, sim.z - s.z) > 0.35) { s.x = sim.x; s.z = sim.z; s.moved = t }
  return d < Math.max(0.6, (to.r ?? 1) * 0.6) || on > (s.far ? SET_OFF.stretch : SET_OFF.most) || t - s.moved > SET_OFF.stuck ? 'done' : 'go'
}

/** his feet on the way: toward the arrow's next corner, round whatever stands before him (looked for again twice a second) */
export function setOffInput(s: SetOff, run: HoodRun, wp: {x: number; z: number}): Input {
  const {sim, level} = run
  if (sim.t > s.look) { s.look = sim.t + 0.5; s.way = Math.hypot(wp.x - sim.x, wp.z - sim.z) < TAP.far ? pathTo((x, z) => openGround(level, x, z), sim, wp, 0.3)?.[0] ?? null : null }
  const on = walkTo(run, s.way ?? wp, 0.15), held = sim.t - s.moved
  // somebody, or a parked car, in front of him: a step to one side, then to the other
  if (held > 0.6) { const side = Math.floor((held - 0.6) / 1.1) % 2 ? -1 : 1; return {...on, x: on.x * 0.35 - on.z * side, z: on.z * 0.35 + on.x * side, act: false, sprint: false} }
  return {...on, act: false, sprint: false}
}
