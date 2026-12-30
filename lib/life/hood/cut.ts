/**
 * LIFE · the hood — THE CUT (owner, 19.12.2026: "more experience, less walking; films, transitions, entries into scenes").
 * Pure.
 *
 * A long road to the next step is an editor's cut, not a walk: when the objective (or his waypoint) is far off, the HUD
 * offers one tap that dips to black and hands him back a few strides short of it, facing it, so the arrival (its film,
 * its talk, its barrier) still plays as he takes the last steps himself. Never during a clock the story set (a race is
 * the walk), never in a vehicle, never for a person he is only looking for (the giver is not a place to cut to).
 */
/** from how far the cut is offered: 40 units (was 70) under the owner's pace direction of 20.12.2026 ("להוריד משמעותית
 * נסיעות והליכות"); a walk this long is a few seconds of nothing, and the last CUT_SHORT strides are still his */
export const CUT_MIN = 40
/** how far short of the target he lands: the arrival is his own */
export const CUT_SHORT = 7
/** the dip itself: out and back, in milliseconds (the HUD's fade reads it) */
export const CUT_MS = 520

type P = {x: number; z: number}
export type CutTarget = P & {kind: 'waypoint' | 'step' | 'giver'}

/** does the HUD offer the cut now? */
export function cutDue(o: {from: P; to: CutTarget | null; busy: boolean}): boolean {
  if (o.busy || !o.to || o.to.kind === 'giver') return false
  return Math.hypot(o.to.x - o.from.x, o.to.z - o.from.z) >= CUT_MIN
}

/**
 * A CHILD'S LONG ROAD IS NOT WALKED (owner, 29.12.2026: he asked for both, the near street and this). In childhood a road
 * across the town is begun on his own feet and cut by itself once he is on his way: the picture dips and he is before the
 * gate. From thirteen the town opens and the road is his (the tap, the bus, the bicycle).
 */
export const CHILD_CUT = {/** under this age */ to: 13, /** a road at least this long, m */ road: 150, /** walked toward it before the cut, m */ walked: 32} as const
/** `from` where he stood when the step became his; `busy` a film, a ride, a card */
export function childCutDue(o: {age: number; at: P; from: P | null; to: CutTarget | null; busy: boolean}): boolean {
  if (o.busy || o.age >= CHILD_CUT.to || !o.from || o.to?.kind !== 'step') return false
  // (only a walk TOWARD it is his way there: a boy who went off to look at the town the other way was thrown across it to the gate, 30.12.2026)
  const left = Math.hypot(o.to.x - o.at.x, o.to.z - o.at.z)
  return left >= CHILD_CUT.road && Math.hypot(o.at.x - o.from.x, o.at.z - o.from.z) >= CHILD_CUT.walked && Math.hypot(o.to.x - o.from.x, o.to.z - o.from.z) - left >= CHILD_CUT.walked * 0.75
}

/** where the cut hands him back: on the line in from where he stands, CUT_SHORT short of the target (or the nearest open
 * ground a little further out, side to side), facing it. `heading` is the sim's (atan2(dx, dz)). */
export function cutSpot(from: P, to: P, ok: (x: number, z: number) => boolean): (P & {heading: number}) | null {
  const dx = from.x - to.x, dz = from.z - to.z, len = Math.hypot(dx, dz)
  if (len < CUT_SHORT + 1) return null
  const ux = dx / len, uz = dz / len
  for (let d = CUT_SHORT; d <= Math.min(len - 1, CUT_SHORT + 24); d += 1.5)
    for (const side of [0, 1.5, -1.5, 3, -3]) {
      const x = to.x + ux * d - uz * side, z = to.z + uz * d + ux * side
      if (ok(x, z)) return {x, z, heading: Math.atan2(to.x - x, to.z - z)}
    }
  return null
}
