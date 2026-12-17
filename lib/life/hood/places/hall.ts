/**
 * LIFE · the open world — THE HALL (shared Ussishkin geometry, club-local graphics). After THE WORKER's
 * `ussExt` / `ussExtDusk` (a long, worn concrete-and-plaster hall under a green gabled roof with a clerestory, steel
 * doors in its long side, trees on the pavement) and `ussHall` / `ussMain` / `ussHigh` (inside: a parquet court, red
 * seats raked up three sides, red steel trusses under the roof, a band of painted panels along the court's edge).
 * A lot on the far side of the third side street, open through its doors: he walks in off the pavement, no screen.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/places.ts` builds it.
 */
import type {Rect} from './lens'

export type HallPlan = {
  /** the hall's whole footprint (no side-street row is built inside it) */ lot: Rect
  /** the front wall's line (on the side street) and the doors in it */ frontZ: number; door: {x: number; z: number; w: number}
  /** where he may walk: the doorway and the hall's floor in front of the stands */ floor: Rect[]
  /** the court's lines */ court: Rect
  /** the raked seats: both sidelines (door splits the near bank) and one baseline (solid) */ stands: (Rect & {id: string; rows: number; face: 'z' | 'near' | 'x0'})[]
  /** eaves and ridge heights */ eaves: number; ridge: number
  /** what he cannot walk through */ things: (Rect & {id: string; h: number})[]
}

export const HALL = {wide: 36, deep: 28.4, eaves: 9.5, ridge: 13, door: 3.2, row: 0.68, rise: 0.53, aisle: 0.75, y: 0.16} as const

// Estimated rake from the archive panorama. Preserve the existing court clearance.
export function treadDepth(face: HallPlan['stands'][number]['face']) {
  return face === 'z' ? 7 * HALL.row / 9 : HALL.row
}

/** S1, S2 and the shallow baseline have different pitches. Shared by walking, seat and camera placement. */
export function hallRise(face: HallPlan['stands'][number]['face']) {
  return face === 'x0' ? .31 : face === 'near' ? .45 : HALL.rise
}

/** `crossing` is the third side street's centre line, `sideW` its half width; the lot lies east, beyond its far pavement */
export function hallPlan(crossing: number, sideW: number, side: number): HallPlan {
  const x0 = Math.min(side - HALL.wide - 2, 24), x1 = x0 + HALL.wide, frontZ = crossing - sideW - 0.4, z1 = frontZ, z0 = frontZ - HALL.deep
  const lot: Rect = {x0, x1, z0, z1: z1 + 0.4}
  const door = {x: (x0 + x1) / 2, z: frontZ, w: HALL.door}
  // Court in metres, centred one metre east of the roof centre to allow for the end stand.
  const cx = door.x + 1, cz = (z0 + z1) / 2
  const court = {x0: cx - 14, x1: cx + 14, z0: cz - 7.5, z1: cz + 7.5}
  const a = x0 + 0.3, b = x1 - 0.3, far = z0 + 0.3 + 7 * HALL.row, near = z1 - 0.3 - 7 * HALL.row
  const west = a + 5 * HALL.row
  const stands: HallPlan['stands'] = [
    {id: 'far', x0: a, x1: b, z0: z0 + 0.3, z1: far, rows: 9, face: 'z'},
    {id: 'end-w', x0: a, x1: west, z0: far, z1: near, rows: 5, face: 'x0'},
    {id: 'near-w', x0: a, x1: door.x - door.w / 2, z0: near, z1: z1 - 0.3, rows: 7, face: 'near'},
    {id: 'near-e', x0: door.x + door.w / 2, x1: b, z0: near, z1: z1 - 0.3, rows: 7, face: 'near'},
  ]
  const floor: Rect[] = [
    {x0: door.x - door.w / 2 + 0.2, x1: door.x + door.w / 2 - 0.2, z0: near - 0.4, z1: frontZ + 0.8},
    {x0: west, x1: b, z0: far, z1: near},
  ]
  const things: HallPlan['things'] = []
  for (const stand of stands) {
    const {x0: l, x1: r, z0: f, z1: n, face, rows, id} = stand
    const u = face === 'x0' ? (f + n) / 2 : (l + r) / 2
    const seat = (rect: Rect) => things.push({...rect, id: 'stand-' + id, h: rows * hallRise(face)})
    if (face === 'x0') {
      floor.push({x0: l, x1: r + 0.3, z0: u - HALL.aisle, z1: u + HALL.aisle},
        {x0: l, x1: l + HALL.row, z0: f, z1: n})
      seat({x0: l + HALL.row, x1: r, z0: f, z1: u - HALL.aisle})
      seat({x0: l + HALL.row, x1: r, z0: u + HALL.aisle, z1: n})
    } else {
      const tread = treadDepth(face)
      const back = face === 'z' ? f : n - tread
      floor.push({x0: u - HALL.aisle, x1: u + HALL.aisle, z0: f - 0.3, z1: n + 0.3},
        {x0: l, x1: r, z0: back, z1: back + tread})
      const extent = {z0: face === 'z' ? f + tread : f, z1: face === 'z' ? n : n - tread}
      seat({...extent, x0: l, x1: u - HALL.aisle})
      seat({...extent, x0: u + HALL.aisle, x1: r})
    }
  }
  // Wall-hung baskets and solid substitute benches, keeping the main aisle clear.
  for (const side of [-1, 1]) {
    const bench = door.x + side * 5.25
    things.push({id: 'bench-' + side, x0: bench - 3, x1: bench + 3, z0: cz - 8.95, z1: cz - 8.29, h: .95})
  }
  return {lot, frontZ, door, floor, court, stands, eaves: HALL.eaves, ridge: HALL.ridge, things}
}

/** inside the hall's walls */
export const inHall = (h: HallPlan, x: number, z: number): boolean => x >= h.lot.x0 && x <= h.lot.x1 && z >= h.lot.z0 && z < h.frontZ
/** the lens stays under the roof and inside the walls while he is in the hall */
export function hallLens(h: HallPlan, x: number, z: number): {x: number; z: number} {
  return {x: Math.max(h.lot.x0 + 1, Math.min(h.lot.x1 - 1, x)), z: Math.max(h.lot.z0 + 1, Math.min(h.frontZ - 0.8, z))}
}

/** the height of the floor under a point on a stand (a row's step), or null off the stands */
export function hallHeight(p: HallPlan, x: number, z: number): number | null {
  for (const s of p.stands) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue
    const t = s.face === 'z' ? s.z1 - z : s.face === 'x0' ? s.x1 - x : z - s.z0
    const r = Math.max(0, Math.min(s.rows - 1, Math.floor(t / treadDepth(s.face))))
    return HALL.y + (r + 1) * hallRise(s.face)
  }
  return null
}
