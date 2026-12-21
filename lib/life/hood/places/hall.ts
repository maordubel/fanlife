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
/** a bank in the bowl's frame: `z` (S2) rises toward its back (−v), `near` (S1) toward its back (+v), `x0` toward E2's back (−u).
 *  `tread`/`rise` are its own (the banks do not share a pitch); `aisles` are the stair centres across it (u for the long
 *  banks, v for E2), the first one always its middle; `landing` is a flat cross-aisle after that many rows (S2). */
export type BowlStand = {id: string; u0: number; u1: number; v0: number; v1: number; rows: number; face: StandFace
  tread: number; rise: number; aisles: number[]; landing?: {after: number; depth: number; rise: number}; tunnel?: number}
export type HallPlan = {
  /** the hall's whole footprint (no side-street row is built inside it) */ lot: Rect
  /** the front wall's line (on the side street) and the doors in it */ frontZ: number; door: {x: number; z: number; w: number}
  /** where he may walk: the doorway, the corridor behind E2, the stands' aisles and top rows, the floor round the court */ floor: Rect[]
  /** the court's lines */ court: Rect
  /** the raked seats in world rectangles (for the street and the tests) */ stands: (Rect & {id: string; rows: number; face: StandFace})[]
  /** the outer (pale) wall's top and the ridge */ eaves: number; ridge: number
  /** what he cannot walk through */ things: (Rect & {id: string; h: number})[]
  /** the supporter's place on S1 (video B 00:00): stand still there and the view is B's opening frame */ seat: {x: number; z: number}
  /** the bowl in its own frame: the turn from it to the world, and its stands, kiosk and toilets */
  bowl: {turn: number; stands: BowlStand[]; kiosk: {u0: number; u1: number; v0: number; v1: number}; toilets: {u0: number; u1: number; v0: number; v1: number}; corridor: {u0: number; u1: number; v0: number; v1: number}}
}

/**
 * THE ENVELOPE (docs/life/ussishkin/dimensions.md has the reference behind every number; all are estimates, none measured).
 * Section across the hall (A 00:15-00:17 outside, A 00:45 and 03:27-03:57 inside): a pale rendered outer wall round the
 * space under the two deep banks, a green sloped skirt above it, then the green ribbed upper wall standing on the banks'
 * back row with the clerestory strip under the roof, and a low-pitched roof on red steel portal frames.
 * The bowl's frame: u along the court from E2 (−) to E1 (+), v across it from S2 (−, left as you come in) to S1 (+, right), the centre circle at 0,0.
 */
export const HALL_SHELL = {
  /** the gable on the street (E2's outer wall), the interior E2 end wall behind its top row, E1's wall */
  gable: -23.5, endE2: -20.5, endE1: 16.8,
  /** the pale outer long walls and the upper (green) walls standing on the banks' backs */
  outerV: 20, upperV: 17.6,
  /** heights: pale wall, the skirt's top (= the upper wall's foot), the upper wall's top, the clerestory strip, the ridge */
  pale: 5.0, skirt: 6.6, upper: 8.4, clerestory: [6.7, 7.6] as const, ridge: 10.2,
  /** the E1 / E2 interior end walls: white below this height, green above (A 03:33-03:41) */
  white: 5.1,
  /** the portal frames along the hall (red steel, A 03:27-03:57): their u positions */
  frames: [-20.5, -15.17, -9.84, -4.51, 0.81, 6.14, 11.47, 16.8],
  /** the corridor behind E2 (owner, 17.12.2026) and its ceiling */
  corridorTop: 2.6,
} as const

export const HALL = {wide: HALL_SHELL.endE1 - HALL_SHELL.gable, deep: 2 * HALL_SHELL.outerV, eaves: HALL_SHELL.pale, ridge: HALL_SHELL.ridge, door: 1.9, row: 0.6, rise: 0.42, aisle: 0.55, y: 0.16} as const
const U0 = HALL_SHELL.gable, U1 = HALL_SHELL.endE1, V = HALL_SHELL.outerV, UV = HALL_SHELL.upperV

/**
 * THE BANKS (traced from A 03:27-03:57, cross-checked with A 01:35, B 00:00 and C): S1 deep and unbroken (red/blue shells,
 * 14 visible treads), S2 in two flights with a cross-aisle (pale/dark shells, 5 + 8 treads), E2 a few low rows behind the
 * basket; E1 a solid wall with no seats. Not mirrored: S2 stops short of E1 (A 03:33), S1 runs into the E1 corner.
 * Handedness (docs/life/ussishkin/evidence.md §handedness): A's panorama pans right E2 → S2 → E1 → S1, A 01:35 looks from
 * S2's screen at S1 with E2 on the right, and B looks from S1 across at S2's pale seats with E2's basket on the left. So,
 * coming in from E2's corridor, S2 (pale, the kiosk's side) is on the LEFT (−v) and S1 (deep, the owner's seat, the
 * toilets' side) on the RIGHT (+v): the owner's left/right (17.12.2026) kept, the deep bank's label corrected to the film.
 */
export const HALL_STANDS: readonly BowlStand[] = [
  {id: 'far', u0: HALL_SHELL.endE2, u1: 11.0, v0: -UV, v1: -8.9, rows: 13, face: 'z', tread: (UV - 8.9 - 0.9) / 13, rise: 0.26, aisles: [-4.75, -13.6, 3.6], landing: {after: 5, depth: 0.9, rise: 0.4}},
  // E2's middle is the way in at floor level from the corridor (owner, 17.12.2026): `tunnel` is its half width
  {id: 'end-w', u0: HALL_SHELL.endE2, u1: -16.0, v0: -8.9, v1: 9.1, rows: 6, face: 'x0', tread: 0.75, rise: 0.36, aisles: [0], tunnel: 0.95},
  {id: 'near', u0: HALL_SHELL.endE2, u1: U1 - 0.2, v0: 9.1, v1: UV, rows: 14, face: 'near', tread: (UV - 9.1) / 14, rise: HALL.rise, aisles: [-1.85, -12.2, 8.2]},
]
const standOf = (face: StandFace) => HALL_STANDS.find(s => s.face === face)!
/** each bank's own tread depth (kept by face for the renderer's older call sites) */
export function treadDepth(face: StandFace) { return standOf(face).tread }
/** S1, S2 and the shallow baseline have different pitches. Shared by walking, seat and camera placement. */
export function hallRise(face: StandFace) { return standOf(face).rise }

/** a stand's distance from its lip (court side) toward its back, for a point of the bowl's frame */
export function fromLip(s: BowlStand, u: number, v: number) { return s.face === 'z' ? s.v1 - v : s.face === 'x0' ? s.u1 - u : v - s.v0 }
/** the step height (above the hall's floor) at a distance `t` from a stand's lip: the rows, the cross-aisle's flat landing */
export function stepAt(s: BowlStand, t: number) {
  const L = s.landing
  if (L && t >= L.after * s.tread) {
    if (t < L.after * s.tread + L.depth) return L.after * s.rise
    const r = Math.min(s.rows - 1, Math.floor((t - L.depth) / s.tread))
    return L.after * s.rise + (r + 1 - L.after) * L.rise
  }
  return (Math.max(0, Math.min(s.rows - 1, Math.floor(t / s.tread))) + 1) * s.rise
}
/** the height of row r's tread (its seat's floor), counting S2's steeper upper flight */
export function rowHeight(s: BowlStand, r: number) { const L = s.landing; return L && r >= L.after ? L.after * s.rise + (r + 1 - L.after) * L.rise : (r + 1) * s.rise }
/** a bank's top row height */
export const standTop = (s: BowlStand) => rowHeight(s, s.rows - 1)
/** the far edge of row r (its depth from the lip), counting the landing */
export function rowDepth(s: BowlStand, r: number) { return (r + 1) * s.tread + (s.landing && r >= s.landing.after ? s.landing.depth : 0) }
/** the supporter's seat (B 00:00, solved from its landmarks by fit_seat.py: docs/life/ussishkin/camera.md): S1, the
 *  deep bank, on the E1 side of the halfway line. The eye is 1.2 m above its tread (an ergonomic estimate, not measured). */
export const SEAT = {stand: 'near', row: 2, u: 4.0, eye: 1.2} as const
/** B 00:00's lens from that seat (fit_seat.py): yaw from −u toward −v, pitch (down is negative), vertical FOV at 16:9 */
export const SEAT_VIEW = {yaw: 0.7747, pitch: -0.0951, vfov: 43.8, aspect: 16 / 9, medianErrorPctWidth: 1.71} as const

/**
 * THE FIXTURES that belong to the building, not to a club (each with its reference in docs/life/ussishkin/evidence.md).
 * Positions in the bowl's frame, metres; heights above the hall's floor.
 */
export const HALL_FIXTURES = {
  /** rim centres: E2's basket hangs on a red frame from the roof steel (C 06:30, 12:30), E1's stands off the end wall on a red post and arms (A 03:37-03:41) */
  rims: [{u: -12.425, mount: 'roof'}, {u: 12.425, mount: 'wall'}] as const,
  rimY: 3.05, board: {w: 1.8, h: 1.05, bottom: 2.9},
  /** the courtside lines: S1's low boards, E2's boards, S2's transparent divided screen (C 10:00, 13:00, 14:00, 20:30) */
  boardsS1: {v: 9.0, u0: -20.2, u1: 16.4, h: 1.0},
  boardsE2: {u: -15.9, v0: -8.8, v1: 9.0, h: 0.95},
  screenS2: {v: -8.86, u0: -20.2, u1: 10.9, h: 1.05, panel: 1.6},
  /** the suspended lamps under the roof (A 02:00, C 20:30): rows along u, columns across v */
  lamps: {u: [-17.8, -12.4, -7.0, -1.6, 3.8, 9.2, 14.2], v: [-10.5, -3.5, 3.5, 10.5], drop: 1.8},
  /** the four-sided clock over the centre circle (owner, 17.12.2026; just above B's frame from the seat), the red-digit board hung
   *  over S2's front toward E2 where B 00:00 shows it (centre at about pixel 1468,115 of 1920x1080, 245 px wide: solved
   *  back through SEAT_VIEW at a 3.6 m board, docs/life/ussishkin/camera.md), the E1 wall board (A 03:39) */
  clock: {u: 0, v: 0, y: 6.4, w: 3.98, h: 1.69},
  boardB: {u: -5.2, v: -8.9, y: 6.8, w: 3.6, h: 1.6},
  boardE1: {u: 16.62, v: -4.6, y: 6.1, w: 3.9, h: 1.6},
} as const

/** the bowl's frame → the world, and back: a quarter turn so E2 (−u) faces the street (+z); +v (S1) is world +x */
const toWorld = (c: {x: number; z: number}, u: number, v: number) => ({x: c.x + v, z: c.z - u})
const toBowl = (c: {x: number; z: number}, x: number, z: number) => ({u: c.z - z, v: x - c.x})
const rect = (c: {x: number; z: number}, u0: number, u1: number, v0: number, v1: number): Rect => {
  const a = toWorld(c, u0, v0), b = toWorld(c, u1, v1)
  return {x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z)}
}
/** the centre circle in the world (the court's middle) */
export const hallCentre = (h: Pick<HallPlan, 'court'>) => ({x: (h.court.x0 + h.court.x1) / 2, z: (h.court.z0 + h.court.z1) / 2})
/** the supporter's seat in the bowl's frame: on its tread, mid-row */
export function seatBowl() {
  const s = HALL_STANDS.find(b => b.id === SEAT.stand)!, d = rowDepth(s, SEAT.row) - s.tread / 2
  return {u: SEAT.u, v: s.v0 + d, y: rowHeight(s, SEAT.row)}
}

/** `crossing` is the third side street's centre line, `sideW` its half width; the lot lies east, beyond its far pavement */
export function hallPlan(crossing: number, sideW: number, side: number): HallPlan {
  const frontZ = crossing - sideW - 0.4
  // the gable is 40 wide on the street and the hall runs 40 back from it
  const x0 = Math.min(side - HALL.deep - 2, 24), c = {x: x0 + V, z: frontZ + U0}
  const R = (u0: number, u1: number, v0: number, v1: number) => rect(c, u0, u1, v0, v1)
  // the corridor behind E2, from the gable door across to both long banks
  const corridor = {u0: U0 + 0.3, u1: HALL_SHELL.endE2 - 0.15, v0: -UV + 0.3, v1: UV - 0.3}
  const stands = HALL_STANDS.map(s => ({...s, aisles: [...s.aisles]}))
  const far = stands[0]!, end = stands[1]!, near = stands[2]!
  // the kiosk by S2's way in (on the left coming in), the toilets by S1's (on the right): owner, 17.12.2026
  const kiosk = {u0: U0 + 0.3, u1: U0 + 0.95, v0: -15.4, v1: -13.6}
  const toilets = {u0: U0 + 0.3, u1: U0 + 1.15, v0: 13.4, v1: 15.5}
  const floor: Rect[] = [
    // the street door in the gable and the corridor behind E2, to both long banks' top rows
    R(U0 - 0.8, corridor.u1, -HALL.door / 2 + 0.15, HALL.door / 2 - 0.15),
    R(corridor.u0, corridor.u1 + 0.02, corridor.v0, corridor.v1),
    // the floor round the court, and the E1/S2 corner where S2 stops short (A 03:33-03:37)
    R(end.u1, U1 - 0.3, far.v1, near.v0),
    R(far.u1, U1 - 0.3, -UV + 0.3, far.v1),
  ]
  const things: HallPlan['things'] = []
  const gap = HALL.aisle
  for (const s of stands) {
    const {u0, u1, v0, v1, face, id} = s, h = standTop(s)
    const seat = (q: Rect) => things.push({...q, id: 'stand-' + id, h})
    if (face === 'x0') { // E2: one aisle through its middle from the corridor's opening down to the court; its top row along the corridor wall
      const m = s.aisles[0]!, w = s.tunnel ?? gap
      floor.push(R(corridor.u1 - 0.1, u1 + 0.3, m - w, m + w))
      seat(R(u0, u1, v0, m - w)); seat(R(u0, u1, m + w, v1))
      // the corridor's wall behind E2, open at the way in
      things.push({...R(corridor.u1, u0, v0, m - w), id: 'corridor-wall', h: 2.5}, {...R(corridor.u1, u0, m + w, v1), id: 'corridor-wall', h: 2.5})
    } else {
      const top = face === 'z' ? v0 : v1 - s.tread
      for (const m of s.aisles) floor.push(R(m - gap, m + gap, v0 - 0.3, v1 + 0.3))
      floor.push(R(corridor.u0, u1, top, top + s.tread))
      if (s.landing) { const lv = v0 + s.landing.after * s.tread; floor.push(R(u0, u1, lv, lv + s.landing.depth)) }
      const ext = face === 'z' ? {v0: v0 + s.tread, v1} : {v0, v1: v1 - s.tread}
      const cuts = [...s.aisles].sort((a, b) => a - b)
      const bands: [number, number][] = s.landing
        ? [[ext.v0, v0 + s.landing.after * s.tread], [v0 + s.landing.after * s.tread + s.landing.depth, ext.v1]]
        : [[ext.v0, ext.v1]]
      // the supporter's row (B 00:00) is walkable from its nearest aisle to his seat: he sits where the owner sat
      const open: {v0: number; v1: number; u0: number; u1: number}[] = []
      if (id === SEAT.stand) {
        const rv0 = s.v0 + rowDepth(s, SEAT.row) - s.tread, rv1 = rv0 + s.tread
        const aisle = cuts.reduce((b, m) => Math.abs(m - SEAT.u) < Math.abs(b - SEAT.u) ? m : b)
        const ou0 = Math.min(SEAT.u - 0.45, aisle), ou1 = Math.max(SEAT.u + 0.45, aisle)
        open.push({v0: rv0, v1: rv1, u0: ou0, u1: ou1}); floor.push(R(ou0, ou1, rv0, rv1))
      }
      const block = (a: number, b: number, b0: number, b1: number) => {
        const o = open.find(q => q.v1 > b0 && q.v0 < b1 && q.u1 > a && q.u0 < b)
        if (!o) { if (b > a) seat(R(a, b, b0, b1)); return }
        // split round the opening: the rows before it, after it, and its own row either side of it
        if (o.v0 > b0) block(a, b, b0, o.v0)
        if (o.v1 < b1) block(a, b, o.v1, b1)
        if (o.u0 > a) seat(R(a, o.u0, Math.max(b0, o.v0), Math.min(b1, o.v1)))
        if (o.u1 < b) seat(R(o.u1, b, Math.max(b0, o.v0), Math.min(b1, o.v1)))
      }
      for (const [b0, b1] of bands) {
        let a = u0
        for (const m of cuts) { block(a, m - gap, b0, b1); a = m + gap }
        block(a, u1, b0, b1)
      }
    }
  }
  things.push({...R(kiosk.u0, kiosk.u1, kiosk.v0, kiosk.v1), id: 'kiosk', h: 2.3}, {...R(toilets.u0, toilets.u1, toilets.v0, toilets.v1), id: 'toilets', h: 2.6})
  // the team benches in front of S2's screen (C 05:30; B 00:00 shows the bench side across from S1)
  for (const sd of [-1, 1]) { const u = -0.6 + sd * 5.6; things.push({...R(u - 2.9, u + 2.9, -8.75, -8.1), id: 'bench-' + sd, h: .95}) }
  const lot = {...R(U0, U1, -V, V)}; lot.z1 += 0.4
  const d = toWorld(c, U0, 0), sb = seatBowl(), seat = toWorld(c, sb.u, sb.v)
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

/** the height of the floor under a point on a stand (a row's step, S2's landing), or null off the stands */
export function hallHeight(p: HallPlan, x: number, z: number): number | null {
  const {u, v} = toBowl(hallCentre(p), x, z)
  for (const s of p.bowl.stands) {
    if (u < s.u0 || u > s.u1 || v < s.v0 || v > s.v1) continue
    if (s.tunnel && Math.abs(v - s.aisles[0]!) < s.tunnel) return null
    return HALL.y + stepAt(s, fromLip(s, u, v))
  }
  return null
}
/** a point of the bowl's frame in the world (the renderer's camera and the street's labels) */
export const bowlToWorld = (h: Pick<HallPlan, 'court'>, u: number, v: number) => toWorld(hallCentre(h), u, v)
