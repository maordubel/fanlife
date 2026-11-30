/**
 * LIFE · the hood — THE BALL AT THE THRESHOLD (the owner's screenplay, 1:18: "a ball rolls to the threshold … the boy
 * who comes for it is already turning"). Pure.
 *
 * Once, in a new life, when he has come out to his father and the first talk is over: a ball rolls down the pavement
 * and stops at his feet, and somebody up the street shouts for it. Passing it back is his (the children remember: the
 * boy with the ball will hold it out for him sooner). Walking on is his too: the ball stays where it stopped until
 * somebody else comes for it, and nothing is lost.
 */
export const THRESHOLD = {roll: 2.4, back: 1.1, reach: 1.7, from: 11, forget: 14, flag: 'open:ball'} as const
export type Threshold = {phase: 'roll' | 'wait' | 'back' | 'gone'; t0: number; from: {x: number; z: number}; at: {x: number; z: number}}
/** the ball sets off: from up the street (smaller z), to a step in front of where he stands */
export const thresholdStart = (t: number, me: {x: number; z: number}): Threshold => ({phase: 'roll', t0: t, from: {x: me.x - 0.6, z: me.z - THRESHOLD.from}, at: {x: me.x + 0.3, z: me.z - 0.7}})
const ease = (k: number) => 1 - (1 - k) * (1 - k)
export function thresholdStep(b: Threshold, t: number, me: {x: number; z: number}, act: boolean): {b: Threshold; ev: 'stopped' | 'passed' | 'left' | null} {
  const near = Math.hypot(b.at.x - me.x, b.at.z - me.z)
  if (b.phase === 'roll') return t - b.t0 >= THRESHOLD.roll ? {b: {...b, phase: 'wait', t0: t}, ev: 'stopped'} : {b, ev: null}
  if (b.phase === 'wait') { if (act && near < THRESHOLD.reach) return {b: {...b, phase: 'back', t0: t}, ev: 'passed'}; return near > THRESHOLD.forget ? {b: {...b, phase: 'gone'}, ev: 'left'} : {b, ev: null} }
  if (b.phase === 'back') return t - b.t0 >= THRESHOLD.back ? {b: {...b, phase: 'gone'}, ev: null} : {b, ev: null}
  return {b, ev: null}
}
/** he can pass it now: it has stopped and he is by it */
export const thresholdHis = (b: Threshold | null, me: {x: number; z: number}): boolean => !!b && b.phase === 'wait' && Math.hypot(b.at.x - me.x, b.at.z - me.z) < THRESHOLD.reach
/** where the ball is, for the picture; null once it is gone */
export function thresholdBall(b: Threshold, t: number): {x: number; y: number; z: number} | null {
  if (b.phase === 'gone') return null
  if (b.phase === 'wait') return {x: b.at.x, y: 0.17, z: b.at.z}
  const k = Math.min(1, (t - b.t0) / (b.phase === 'roll' ? THRESHOLD.roll : THRESHOLD.back)), a = b.phase === 'roll' ? b.from : b.at, c = b.phase === 'roll' ? b.at : b.from, e = b.phase === 'roll' ? ease(k) : k
  return {x: a.x + (c.x - a.x) * e, y: 0.17 + (b.phase === 'back' ? Math.sin(Math.PI * k) * 0.6 : 0), z: a.z + (c.z - a.z) * e}
}
