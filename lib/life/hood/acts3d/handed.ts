/**
 * LIFE · the acts in the street — WHICH HAND (owner, 25.12.2026, of the father at the radio: "his arms are badly twisted").
 *
 * An act says where the two hands are in the picture, and whoever writes it thinks of the picture: the right of the glass.
 * Somebody who faces the lens has his right hand on its left, so both arms went across his own chest and over his head. Here
 * the body decides: two hands are never crossed, and one hand never goes across the chest for what the other is nearer to.
 * The renderer asks it for every body in every act (`rush-render/acts/arena.ts`), with what is held going along.
 */
import type {ArenaActor, L3} from './types'

/** how far to his own right a point is, metres (face 0 looks along +v, and his right is then +u) */
export const toHisRight = (a: Pick<ArenaActor, 'at' | 'face'>, p: L3): number => (p.u - a.at.u) * Math.cos(a.face) + (p.v - a.at.v) * Math.sin(a.face)
/** past the middle of the chest by this much, a lone hand is the wrong one; two hands may touch, and no more */
const PAST = 0.1, TOUCH = 0.05
/** do his hands change places? `was`: they already have (a point that sways over the middle does not pass him from hand to hand) */
export function changes(a: Pick<ArenaActor, 'at' | 'face' | 'pose'>, was = false): boolean {
  const {reachR: r, reachL: l} = a.pose, slack = was ? -0.08 : 0
  // a finger that draws a line is the finger that began it
  if (a.pose.tip) return false
  if (r && l) return toHisRight(a, r) - toHisRight(a, l) < -TOUCH - slack
  if (r) return toHisRight(a, r) < -PAST - slack
  return l ? toHisRight(a, l) > PAST + slack : false
}
