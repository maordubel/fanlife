/**
 * LIFE · the open world — THE HALL (Hapoel Tel Aviv only: Ussishkin, catalogue class `hapoel-only`). After THE WORKER's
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
  /** the raked seats: the far side and the two ends (solid) */ stands: (Rect & {id: string; rows: number; face: 'z' | 'x0' | 'x1'})[]
  /** eaves and ridge heights */ eaves: number; ridge: number
  /** what he cannot walk through */ things: (Rect & {id: string; h: number})[]
}

export const HALL = {wide: 30, deep: 26, eaves: 9.5, ridge: 13, door: 3.2, row: 0.8, rise: 0.42, aisle: 0.75, y: 0.16} as const

/** `crossing` is the third side street's centre line, `sideW` its half width; the lot lies east, beyond its far pavement */
export function hallPlan(crossing: number, sideW: number, side: number): HallPlan {
  const x0 = Math.min(side - HALL.wide - 2, 24), x1 = x0 + HALL.wide, frontZ = crossing - sideW - 0.4, z1 = frontZ, z0 = frontZ - HALL.deep
  const lot: Rect = {x0, x1, z0, z1: z1 + 0.4}
  const door = {x: (x0 + x1) / 2, z: frontZ, w: HALL.door}
  const rowsFar = 8, rowsEnd = 5, farD = rowsFar * HALL.row, endD = rowsEnd * HALL.row
  const stands: HallPlan['stands'] = [
    {id: 'far', x0: x0 + 0.3, x1: x1 - 0.3, z0: z0 + 0.3, z1: z0 + 0.3 + farD, rows: rowsFar, face: 'z'},
    {id: 'end-w', x0: x0 + 0.3, x1: x0 + 0.3 + endD, z0: z0 + 0.3 + farD, z1: z1 - 2.6, rows: rowsEnd, face: 'x0'},
    {id: 'end-e', x0: x1 - 0.3 - endD, x1: x1 - 0.3, z0: z0 + 0.3 + farD, z1: z1 - 2.6, rows: rowsEnd, face: 'x1'},
  ]
  const inner: Rect = {x0: x0 + 0.3 + endD + 0.2, x1: x1 - 0.3 - endD - 0.2, z0: z0 + 0.3 + farD + 0.2, z1: z1 - 0.3}
  const court: Rect = {x0: inner.x0 + 1.2, x1: inner.x1 - 1.2, z0: inner.z0 + 1.0, z1: inner.z1 - 1.6}
  // the stands are climbed (owner, 15.12.2026: "depth in the hall too"): an aisle up the middle of each, and the top row
  // of each as a walk along the back of the seats; the seats themselves stay solid
  const aisles: Rect[] = stands.map(s => s.face === 'z' ? {x0: (s.x0 + s.x1) / 2 - HALL.aisle, x1: (s.x0 + s.x1) / 2 + HALL.aisle, z0: s.z0 + 0.2, z1: s.z1 + 0.3} : {x0: s.x0 - 0.3 * (s.face === 'x1' ? 1 : 0) + (s.face === 'x0' ? 0.2 : 0), x1: s.x1 + (s.face === 'x0' ? 0.3 : -0.2), z0: (s.z0 + s.z1) / 2 - HALL.aisle, z1: (s.z0 + s.z1) / 2 + HALL.aisle})
  const tops: Rect[] = stands.map(s => s.face === 'z' ? {x0: s.x0 + 0.3, x1: s.x1 - 0.3, z0: s.z0 + 0.15, z1: s.z0 + 0.15 + HALL.row - 0.1} : s.face === 'x0' ? {x0: s.x0 + 0.15, x1: s.x0 + 0.15 + HALL.row - 0.1, z0: s.z0 + 0.3, z1: s.z1 - 0.3} : {x0: s.x1 - 0.15 - HALL.row + 0.1, x1: s.x1 - 0.15, z0: s.z0 + 0.3, z1: s.z1 - 0.3})
  const floor: Rect[] = [{x0: door.x - door.w / 2 + 0.2, x1: door.x + door.w / 2 - 0.2, z0: frontZ - 0.6, z1: frontZ + 0.8}, inner, ...aisles, ...tops]
  // what stays solid: each stand's seats either side of its aisle, below its top row
  const things = stands.flatMap(s => {
    const id = `stand-${s.id}`, h = s.rows * HALL.rise
    if (s.face === 'z') { const a = (s.x0 + s.x1) / 2, z0s = s.z0 + 0.15 + HALL.row; return [{x0: s.x0, x1: a - HALL.aisle, z0: z0s, z1: s.z1, id, h}, {x0: a + HALL.aisle, x1: s.x1, z0: z0s, z1: s.z1, id, h}] }
    const a = (s.z0 + s.z1) / 2, x0s = s.face === 'x0' ? s.x0 + 0.15 + HALL.row : s.x0, x1s = s.face === 'x0' ? s.x1 : s.x1 - 0.15 - HALL.row
    return [{x0: x0s, x1: x1s, z0: s.z0, z1: a - HALL.aisle, id, h}, {x0: x0s, x1: x1s, z0: a + HALL.aisle, z1: s.z1, id, h}]
  })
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
    const t = s.face === 'z' ? s.z1 - z : s.face === 'x0' ? s.x1 - x : x - s.x0
    const r = Math.max(0, Math.min(s.rows - 1, Math.floor(t / HALL.row)))
    return HALL.y + (r + 1) * HALL.rise
  }
  return null
}
