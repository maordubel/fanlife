import type {Rect} from './lens'
import {COURT_FLOOR} from './court'

type Placed = {y: number; rooms: Record<string, Rect> | readonly Rect[]; /** the rooms again, and the ground in the doorway itself, which is no room */ floor?: readonly Rect[]}
/** every room of the level with the height its floor stands at. The picture's own floors are found by a ray, but a room
 *  that is built after the first step was missed by it, and he stood in it to his ankles (seen 23.12.2026): the plan knows.
 *  In the doorway too: on the mat, between the hall and the pavement, he stood in the step (seen 28.12.2026). Only at home: a shop's way in reaches out over the bare pavement,
 *  with no step drawn there, and he would stand in the air.
 *  The court too: it is one painted picture laid over the street, no floor the ray knows, and everybody on it stood without shoes (seen 30.12.2026). */
export function roomFloors(h: {home?: Placed | null; yard?: Placed | null; shops?: Readonly<Record<string, Placed | undefined>> | null; venues?: Readonly<Record<string, Placed | undefined>> | null; court?: {lot: Rect} | null}): (x: number, z: number) => number {
  const list = [h.home, h.yard, ...Object.values(h.shops ?? {}), ...Object.values(h.venues ?? {})].flatMap(p => (p ? [...Object.values(p.rooms), ...(p === h.home ? p.floor ?? [] : [])].map((r: Rect) => ({x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y: p.y})) : []))
  if (h.court) list.push({...h.court.lot, y: COURT_FLOOR})
  return (x, z) => { for (const r of list) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r.y; return 0 }
}
