/**
 * LIFE · the hood — DAD'S HAND (rule life-dads-hand): the last stretch to the gate, played inside the walk with Dad
 * (`pace.ts`), in the street itself. No screen opens and nothing is loaded: the same walk, the same lens, the same crowd.
 * Pure.
 *
 * The crowd comes on in waves. It is heard and seen before it pushes. A small hand tires while it holds and rests while it
 * lets go, so he rests in the calm and holds through the push. A push that finds the hand open, or a hand too tired to
 * hold, parts them: the crowd carries Dad a few steps on, his arm goes up over the heads, and the boy walks to it. The
 * hand is found again and the walk goes on. There is no clock, no fail and no way to be stuck.
 */
export const PRESS = {
  /** metres from the gate where the crowd closes in, and the waves it comes in */ from: 60, waves: 3, /** how far to his side Dad walks, hand in hand */ beside: 0.72,
  /** one wave: the calm, the swell that warns, the push */ calm: 2.8, swell: 1.2, push: 1.7,
  /** grip a second: spent holding, spent holding through a push, won back at rest */ hold: 0.16, strain: 0.3, rest: 0.75,
  /** how long a push may find the hand open */ slack: 0.4,
  /** how far on the crowd carries Dad, and how fast */ carried: 5.5, sweep: 3.4,
  /** his own walk in the crowd, as a share of it */ walk: 0.55,
} as const
export type PressPhase = 'calm' | 'swell' | 'push' | 'gone'
export type Press = {
  /** seconds into the wave, and which wave (0 …) */ t: number; wave: number
  grip: number; held: boolean
  /** seconds this push has found the hand open */ open: number
  /** they are apart; metres Dad has still to be carried, and which way */ gone: boolean; sweep: number; dx: number; dz: number
  slips: number
  /** the last wave has passed: the way is clear */ over: boolean
  /** how close the crowd stands, 0 … 1, eased (the picture and the sound read it) */ k: number
}
export type PressEvent = {k: 'crowd' | 'swell' | 'push' | 'slip' | 'clear'}
const WAVE = PRESS.calm + PRESS.swell + PRESS.push

export const pressStart = (): Press => ({t: 0, wave: 0, grip: 1, held: false, open: 0, gone: false, sweep: 0, dx: 0, dz: 0, slips: 0, over: false, k: 0})
export const pressPhase = (p: Press): PressPhase => p.gone ? 'gone' : p.t < PRESS.calm ? 'calm' : p.t < PRESS.calm + PRESS.swell ? 'swell' : 'push'
/** how close the crowd wants to stand now */
const want = (p: Press): number => p.over ? 0 : ({calm: 0.45, swell: 0.75, push: 1, gone: 0.8} as const)[pressPhase(p)]

/** one step. `held`: his thumb is down. `dir`: the way he is walking (where the crowd would carry Dad). `together`: Dad is beside him again. */
export function pressStep(p0: Press, dt: number, o: {held: boolean; dir: {x: number; z: number}; together: boolean}): {p: Press; ev: PressEvent[]} {
  const ev: PressEvent[] = [], p: Press = {...p0}
  p.k += (want(p) - p.k) * Math.min(1, dt * 2.2)
  if (p.over) { p.held = false; return {p, ev} }
  // apart: the waves wait for them, and the hand rests
  if (p.gone) {
    p.held = false; p.sweep = Math.max(0, p.sweep - PRESS.sweep * dt); p.grip = Math.min(1, p.grip + PRESS.rest * dt)
    if (p.sweep === 0 && o.together) { p.gone = false; p.t = 0; p.open = 0; p.grip = 1; p.wave++; if (p.wave >= PRESS.waves) { p.over = true; ev.push({k: 'clear'}) } }
    return {p, ev}
  }
  const before = pressPhase(p0), first = p0.t === 0 && p0.wave === 0
  p.t += dt
  if (first) ev.push({k: 'crowd'})
  const now = pressPhase(p)
  if (now !== before && (now === 'swell' || now === 'push')) ev.push({k: now})
  // a hand with nothing left in it opens by itself, and closes again only once the thumb has come up
  p.held = o.held && p.grip > 0
  p.grip = p.held ? Math.max(0, p.grip - (now === 'push' ? PRESS.strain : PRESS.hold) * dt) : o.held ? 0 : Math.min(1, p.grip + PRESS.rest * dt)
  p.open = now === 'push' && !p.held ? p.open + dt : 0
  if (p.open > PRESS.slack) {
    const d = Math.hypot(o.dir.x, o.dir.z) || 1
    return {p: {...p, gone: true, held: false, open: 0, sweep: PRESS.carried, dx: o.dir.x / d, dz: o.dir.z / d, slips: p.slips + 1}, ev: [...ev, {k: 'slip'}]}
  }
  if (p.t >= WAVE) { p.t = 0; p.open = 0; p.wave++; if (p.wave >= PRESS.waves) { p.over = true; p.held = false; ev.push({k: 'clear'}) } }
  return {p, ev}
}
/** his walk is a small boy's in a crowd: slower the closer it stands */
export const pressWalk = (p: Press | null | undefined): number => p ? 1 - (1 - PRESS.walk) * Math.min(1, p.k * 1.4) : 1
/** the TEST's thumb: rests in the calm, holds from the swell to the end of the push */
export const pressBot = (p: Press): boolean => !p.gone && !p.over && p.t > PRESS.calm + PRESS.swell * 0.4
