/**
 * Who wears the skinned body and who the stand-in (pure, tested): a person near the line used to flip between the two
 * every frame as he or the camera moved a step. Now he takes the skinned body inside ENTER metres and gives it back only
 * past EXIT, and once he has changed he keeps what he has for HOLD seconds. Losing his place in the budget (`slot`: he is
 * no longer among the nearest `max`) or leaving the picture still hands it back at once: the budget is never overrun.
 * A phone's lines sit inside the far body's distance (farBody.ts FAR_BODY, 25 m; they were 32/37 m, 22.12.2026).
 */
export const SKIN_TIER = {lite: {enter: 23, exit: 27}, full: {enter: 57, exit: 63}, hold: 0.5} as const

export function skinnedNext(o: {was: boolean; slot: boolean; dist: number; lite: boolean; now: number; since: number}): boolean {
  if (!o.slot || o.dist >= 1e8) return false
  const t = o.lite ? SKIN_TIER.lite : SKIN_TIER.full
  const want = o.was ? o.dist < t.exit : o.dist < t.enter
  if (want === o.was) return o.was
  // the spoken-to and the player (dist below zero) change at once; everyone else waits out the hold
  if (o.dist >= 0 && o.now - o.since < SKIN_TIER.hold) return o.was
  return want
}
