import type {Rect} from './lens'

type Placed = {y: number; rooms: Record<string, Rect> | readonly Rect[]; /** where he may walk of it: at home its first piece is the threshold, a slab of the hall's floor laid out before the door */ floor?: readonly Rect[]}
/** every room of the level with the height its floor stands at, and the slab before the front door (he stood in it
 *  to his ankles in the first picture of the game, measured 28.12.2026). The picture's own floors are found by a ray, but a room
 *  that is built after the first step was missed by it, and he stood in it to his ankles (seen 23.12.2026): the plan knows. */
export function roomFloors(h: {home?: Placed | null; yard?: Placed | null; shops?: Readonly<Record<string, Placed | undefined>> | null; venues?: Readonly<Record<string, Placed | undefined>> | null}): (x: number, z: number) => number {
  const list = [h.home, h.yard, ...Object.values(h.shops ?? {}), ...Object.values(h.venues ?? {})].flatMap(p => (p ? [...Object.values(p.rooms), ...(p === h.home ? p.floor ?? [] : [])].map((r: Rect) => ({x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y: p.y})) : []))
  return (x, z) => { for (const r of list) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r.y; return 0 }
}
