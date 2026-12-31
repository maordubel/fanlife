/**
 * LIFE · the seam between two pictures. A film ends, and the talk after it opens a frame or two later; a talk opens, and
 * whoever speaks is put in his place a frame later. What was drawn in between was nobody's picture: the lens inside a
 * wall, a room without the man who had just stood in it (30.12.2026). The glass keeps its last picture for that moment.
 * It is never long: three frames, or a sixth of a second. Pure.
 */
export const SEAM = {frames: 3, s: 0.16, most: 24} as const
export type SeamNow = {film: boolean; talk: boolean; /** whoever speaks stands in his place */ face: boolean; dt: number}
export function newSeam(): {keep: (n: SeamNow) => boolean} {
  let last: 'film' | 'talk' | 'play' = 'play', frames = 0, s = 0
  return {keep: n => {
    const now = n.film ? 'film' : n.talk ? 'talk' : 'play', between = (now === 'play' && last === 'film') || (now === 'talk' && last !== 'talk' && !n.face)
    if (between && frames < SEAM.most && (frames < SEAM.frames || s < SEAM.s)) { frames++; s += Math.max(0, n.dt); return true }
    last = now; frames = 0; s = 0; return false
  }}
}
