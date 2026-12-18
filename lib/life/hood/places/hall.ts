/**
 * LIFE · the open world — THE HALL (shared Ussishkin geometry, club-local graphics). After THE WORKER's
 * `ussExt` / `ussExtDusk` (a long, worn concrete-and-plaster hall under a green gabled roof with a clerestory) and
 * `ussHall` / `ussMain` / `ussHigh` (inside: a parquet court, red seats raked up three sides, red steel trusses under
 * the roof, a band of painted panels along the court's edge).
 *
 * The way in (owner, 17.12.2026, as the hall was): the street door is in the GABLE end, under the billboard (A 00:14-
 * 00:17), and it opens into the corridor UNDER THE STAND BEHIND THE BASKET (E2). From the corridor: straight ahead,
 * through the stand's aisle, down to the court; to the left, to the deep bank (S1), with the kiosk that sells burgers
 * and beer by its way in; to the right, to the supporter's bank (S2, the seat the owner filmed from), with the toilets
 * by its way in. E1, the far end, is the solid wall with no stand. The square clock hangs over the centre circle.
 *
 * The bowl is authored in its own frame (`bowl`: u along the court's length from E2 (−) to E1 (+), v across it from S1
 * (−) to S2 (+), the centre circle at 0,0) and turned a quarter so E2 faces the street; everything the street and the
 * sim read (`lot`, `floor`, `things`, `stands`, `court`, `door`, `seat`) is in world coordinates, rectangles only, with
 * the city contract's key names (x0 x1 z0 z1, x z). The bowl's own numbers use u/v keys, relative to the centre, so
 * the city's move never touches them.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/hallBowl.ts` builds it.
 */
import type {Rect} from './lens'

export type StandFace = 'z' | 'near' | 'x0'
/** a bank in the bowl's frame: `z` rises toward S1's back (−v), `near` toward S2's back (+v), `x0` toward E2's back (−u) */
export type BowlStand = {id: string; u0: number; u1: number; v0: number; v1: number; rows: number; face: StandFace}
export type HallPlan = {
  /** the hall's whole footprint (no side-street row is built inside it) */ lot: Rect
  /** the front wall's line (on the side street) and the doors in it */ frontZ: number; door: {x: number; z: number; w: number}
  /** where he may walk: the doorway, the corridor under E2, the stands' aisles and top rows, the floor round the court */ floor: Rect[]
  /** the court's lines */ court: Rect
  /** the raked seats in world rectangles (for the street and the tests) */ stands: (Rect & {id: string; rows: number; face: StandFace})[]
  /** eaves and ridge heights */ eaves: number; ridge: number
  /** what he cannot walk through */ things: (Rect & {id: string; h: number})[]
  /** the supporter's place on S2's top row: stand still there and the view is B 00:00 */ seat: {x: number; z: number}
  /** the bowl in its own frame: the turn from it to the world, and its stands, kiosk and toilets */
  bowl: {turn: number; stands: BowlStand[]; kiosk: {u0: number; u1: number; v0: number; v1: number}; toilets: {u0: number; u1: number; v0: number; v1: number}; corridor: {u0: number; u1: number; v0: number; v1: number}}
}

export const HALL = {wide: 36, deep: 28.4, eaves: 9.5, ridge: 13, door: 1.9, row: 0.68, rise: 0.53, aisle: 0.75, y: 0.16} as const
/** the bowl's frame: E2's wall at u −19, E1's at +17; the long walls at v ±14.2 */
const U0 = -19, U1 = 17, V = HALL.deep / 2

// Estimated rake from the archive panorama. Preserve the existing court clearance.
export function treadDepth(face: StandFace) {
  return face === 'z' ? 7 * HALL.row / 9 : HALL.row
}

/** S1, S2 and the shallow baseline have different pitches. Shared by walking, seat and camera placement. */
export function hallRise(face: StandFace) {
  return face === 'x0' ? .31 : face === 'near' ? .45 : HALL.rise
}

/** the bowl's frame → the world, and back: a quarter turn so E2 (−u) faces the street (+z) and S2 (+v) is to the right */
const toWorld = (c: {x: number; z: number}, u: number, v: number) => ({x: c.x + v, z: c.z - u})
const toBowl = (c: {x: number; z: number}, x: number, z: number) => ({u: c.z - z, v: x - c.x})
const rect = (c: {x: number; z: number}, u0: number, u1: number, v0: number, v1: number): Rect => {
  const a = toWorld(c, u0, v0), b = toWorld(c, u1, v1)
  return {x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z)}
}
/** the centre circle in the world (the court's middle) */
export const hallCentre = (h: Pick<HallPlan, 'court'>) => ({x: (h.court.x0 + h.court.x1) / 2, z: (h.court.z0 + h.court.z1) / 2})

/** `crossing` is the third side street's centre line, `sideW` its half width; the lot lies east, beyond its far pavement */
export function hallPlan(crossing: number, sideW: number, side: number): HallPlan {
  const frontZ = crossing - sideW - 0.4
  // the gable is 28.4 wide on the street and the hall runs 36 back from it
  const x0 = Math.min(side - HALL.deep - 2, 24), c = {x: x0 + V, z: frontZ + U0}
  const R = (u0: number, u1: number, v0: number, v1: number) => rect(c, u0, u1, v0, v1)
  const row = HALL.row, t1 = treadDepth('z'), t2 = treadDepth('near')
  // the corridor behind E2 (its wall at u −16.85), the three banks
  const corridor = {u0: U0 + 0.3, u1: -17.0, v0: -V + 0.3, v1: V - 0.3}
  const back = -16.85, endRows = 3, west = back + endRows * row
  const far = -V + 0.3 + 7 * row, near = V - 0.3 - 7 * row
  const stands: BowlStand[] = [
    {id: 'far', u0: back, u1: U1 - 0.3, v0: -V + 0.3, v1: far, rows: 9, face: 'z'},
    {id: 'end-w', u0: back, u1: west, v0: far, v1: near, rows: endRows, face: 'x0'},
    {id: 'near', u0: back, u1: U1 - 0.3, v0: near, v1: V - 0.3, rows: 7, face: 'near'},
  ]
  const kiosk = {u0: U0 + 0.3, u1: U0 + 0.95, v0: -12.6, v1: -10.8}
  const toilets = {u0: U0 + 0.3, u1: U0 + 1.15, v0: 10.6, v1: 12.7}
  const floor: Rect[] = [
    // the street door in the gable and the corridor under E2, to both long banks' top rows
    R(U0 - 0.8, corridor.u1, -HALL.door / 2 + 0.15, HALL.door / 2 - 0.15),
    R(corridor.u0, corridor.u1 + 0.02, corridor.v0, corridor.v1),
    // the floor round the court
    R(west, U1 - 0.3, far, near),
  ]
  const things: HallPlan['things'] = []
  for (const s of stands) {
    const {u0, u1, v0, v1, face, rows, id} = s, h = rows * hallRise(face)
    const seat = (q: Rect) => things.push({...q, id: 'stand-' + id, h})
    if (face === 'x0') { // E2: one aisle through its middle from the corridor's opening down to the court; its top row along the corridor wall
      const m = (v0 + v1) / 2
      floor.push(R(u0 - 0.2, u1 + 0.3, m - HALL.aisle, m + HALL.aisle), R(u0, u0 + row, v0, v1))
      seat(R(u0 + row, u1, v0, m - HALL.aisle)); seat(R(u0 + row, u1, m + HALL.aisle, v1))
      // the corridor's wall, open at the aisle
      things.push({...R(corridor.u1, u0, v0, m - HALL.aisle), id: 'corridor-wall', h: 2.5}, {...R(corridor.u1, u0, m + HALL.aisle, v1), id: 'corridor-wall', h: 2.5})
    } else {
      const tread = face === 'z' ? t1 : t2, m = (u0 + u1) / 2
      const top = face === 'z' ? v0 : v1 - tread
      floor.push(R(m - HALL.aisle, m + HALL.aisle, v0 - 0.3, v1 + 0.3), R(corridor.u0, u1, top, top + tread))
      const ext = face === 'z' ? {v0: v0 + tread, v1} : {v0, v1: v1 - tread}
      seat(R(u0, m - HALL.aisle, ext.v0, ext.v1)); seat(R(m + HALL.aisle, u1, ext.v0, ext.v1))
    }
  }
  things.push({...R(kiosk.u0, kiosk.u1, kiosk.v0, kiosk.v1), id: 'kiosk', h: 2.3}, {...R(toilets.u0, toilets.u1, toilets.v0, toilets.v1), id: 'toilets', h: 2.6})
  // Wall-hung baskets and solid substitute benches by S1's front, keeping the aisles clear.
  for (const sd of [-1, 1]) { const u = 1 + sd * 5.25; things.push({...R(u - 3, u + 3, -8.95, -8.29), id: 'bench-' + sd, h: .95}) }
  const lot = {...R(U0, U1, -V, V)}; lot.z1 += 0.4
  const d = toWorld(c, U0, 0), seat = toWorld(c, 1.5, V - 0.3 - t2 / 2)
  return {
    lot, frontZ, door: {x: d.x, z: frontZ, w: HALL.door}, floor, court: R(-14, 14, -7.5, 7.5),
    stands: stands.map(s => ({...R(s.u0, s.u1, s.v0, s.v1), id: s.id, rows: s.rows, face: s.face})),
    eaves: HALL.eaves, ridge: HALL.ridge, things, seat,
    bowl: {turn: Math.PI / 2, stands, kiosk, toilets, corridor},
  }
}

/** inside the hall's walls */
export const inHall = (h: HallPlan, x: number, z: number): boolean => x >= h.lot.x0 && x <= h.lot.x1 && z >= h.lot.z0 && z < h.frontZ
/** the lens stays under the roof and inside the walls while he is in the hall */
export function hallLens(h: HallPlan, x: number, z: number): {x: number; z: number} {
  return {x: Math.max(h.lot.x0 + 1, Math.min(h.lot.x1 - 1, x)), z: Math.max(h.lot.z0 + 1, Math.min(h.frontZ - 0.8, z))}
}

/** the height of the floor under a point on a stand (a row's step), or null off the stands */
export function hallHeight(p: HallPlan, x: number, z: number): number | null {
  const {u, v} = toBowl(hallCentre(p), x, z)
  for (const s of p.bowl.stands) {
    if (u < s.u0 || u > s.u1 || v < s.v0 || v > s.v1) continue
    const t = s.face === 'z' ? s.v1 - v : s.face === 'x0' ? s.u1 - u : v - s.v0
    const r = Math.max(0, Math.min(s.rows - 1, Math.floor(t / treadDepth(s.face))))
    return HALL.y + (r + 1) * hallRise(s.face)
  }
  return null
}
/** a point of the bowl's frame in the world (the renderer's camera and the street's labels) */
export const bowlToWorld = (h: Pick<HallPlan, 'court'>, u: number, v: number) => toWorld(hallCentre(h), u, v)
