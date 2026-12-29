/**
 * LIFE · where a person's feet are (owner's open item: "floating people — everyone must stand on the ground").
 *
 * The stage reads the ground under each stander or walker (a ray onto the road, the pavement slab, the crossing, the
 * rows of a stand) and puts his feet there. It used to ease towards that height from wherever he was, both ways: a man
 * stepping off a 16 cm kerb walked on air for the quarter of a second the ease took, and a man whose ground was read
 * lower than his last reading hung above it. Now he may be eased UP onto a kerb (a moment ankle-deep reads as a step),
 * but never stays above the ground: at most a few millimetres of air, ever. Pure.
 */

/** the most air a person may have under his feet (metres): the shadow's own lift */
export const MAX_AIR = 0.015
/** how fast the feet follow a step up (per second) */
export const STEP_RATE = 12

/** the height his root stands at this frame: `y` where he was, `ground` the ground under him now. `snap`: put him there
 *  at once (a cut, the first frame); `hop`: he is off the floor on purpose this frame (a goal in the stand) */
export function standY(y: number, ground: number, dt: number, snap = false, hop = false): number {
  if (snap || !Number.isFinite(y)) return ground
  const eased = y + (ground - y) * Math.min(1, Math.max(0, dt) * STEP_RATE)
  // off the floor on purpose: the jump is laid on each frame and eased back down, as before
  return hop ? eased : Math.min(eased, ground + MAX_AIR)
}

/** he was put somewhere else (a film's end, a cut across the town): nobody walks or runs this far between two looks at the ground
 *  under him. He stands there at once, and never rises to it through a terrace */
export const JUMPED = 1.5
export const putElsewhere = (was: {x: number; z: number} | undefined, x: number, z: number): boolean => !!was && Math.hypot(was.x - x, was.z - z) > JUMPED

/** the ground under a point from what a downward ray hit (null: nothing): a hit below the road is the road, and a
 *  surface a few centimetres up (a slab) gets the shadow's own lift so the soles are on it, not in it */
export function groundFromHit(hitY: number | null): number {
  const y = hitY === null || !Number.isFinite(hitY) ? 0 : Math.max(0, hitY)
  return y > 0.05 ? y + 0.01 : y
}
