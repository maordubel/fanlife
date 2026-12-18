/**
 * LIFE · the hood — the thumb stick on a phone (owner, 18.12.2026: "upgrade the control of the player, the move buttons on
 * the phone; the phone experience is critical"). Pure.
 *
 * - a dead zone, so a resting thumb never drifts him;
 * - a soft curve, so a small push is a walk and a full push is all the way;
 * - a following base: past the rim the base slides after the thumb, so he never runs out of stick and never has to lift.
 */
export const STICK = {/** px from the base's centre to full push */ radius: 60, /** of the radius, ignored */ dead: 0.14, /** response exponent past the dead zone (1 = linear) */ curve: 1.35} as const

export type StickState = {ox: number; oy: number; x: number; y: number}

/** the thumb at (px, py): the new base (it follows past the rim) and the push, each axis -1..1 */
export function stickAt(s: Pick<StickState, 'ox' | 'oy'>, px: number, py: number, r: number = STICK.radius): StickState {
  let ox = s.ox, oy = s.oy, dx = px - ox, dy = py - oy
  const d = Math.hypot(dx, dy)
  if (d > r) { const over = d - r; ox += (dx / d) * over; oy += (dy / d) * over; dx = px - ox; dy = py - oy }
  const m = Math.min(1, Math.hypot(dx, dy) / r)
  if (m <= STICK.dead) return {ox, oy, x: 0, y: 0}
  const k = Math.pow((m - STICK.dead) / (1 - STICK.dead), STICK.curve) / m
  return {ox, oy, x: (dx / r) * k, y: (dy / r) * k}
}
