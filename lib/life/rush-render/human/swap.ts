/**
 * LIFE · when a dressed look may take a person's place (owner's report, Panathinaikos 21.12.2026: "the entry flickers").
 * A LOOK (the face, hair and clothes of a decade, ~1.4 MB) arrives after the street is open. It used to replace the plain
 * body between two frames wherever he stood, in the middle of the picture. Now it waits for a moment nobody sees: while
 * the boot card is still up, at a cut, while he is out of the frame or far down the street. A cap keeps nobody plain for
 * ever. Pure.
 */

/** beyond this many metres from the lens a body's change of clothes is a few pixels */
export const SWAP_FAR_M = 16
/** the longest a look waits for an unseen moment, seconds (then it is put on where he stands) */
export const SWAP_HOLD_S = 12

export type SwapMoment = {
  /** the picture is still behind the boot card */
  unseen: boolean
  /** the lens cut this frame (a film's cut, a jump of the hero) */
  cut: boolean
  /** his body is inside the camera's frustum (and drawn) */
  inView: boolean
  /** metres from the lens */
  dist: number
  /** he was made this moment: nobody has seen him in his plain body yet */
  fresh?: boolean
  /** seconds the look has waited */
  heldFor: number
}

/** may the waiting look be put on now? */
export function swapNow(m: SwapMoment): boolean {
  return m.unseen || m.cut || !!m.fresh || !m.inView || m.dist > SWAP_FAR_M || m.heldFor >= SWAP_HOLD_S
}
