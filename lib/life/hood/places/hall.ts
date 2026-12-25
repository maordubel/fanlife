/**
 * LIFE · the open world — THE HALL (shared Ussishkin geometry, club-local graphics). After THE WORKER's
 * `ussExt` / `ussExtDusk` (a long, worn concrete-and-plaster hall under a green gabled roof with a clerestory) and
 * `ussHall` / `ussMain` / `ussHigh` (inside: a parquet court, red seats raked up three sides, red steel trusses under
 * the roof, a band of painted panels along the court's edge).
 *
 * The way in (owner, 17.12.2026, as the hall was): the street door is under the billboard and opens into the corridor
 * UNDER THE STAND BEHIND THE BASKET (E2). D 0:19 and A 00:14-00:17 put that door in the half of the front nearest the deep
 * bank, so from it: straight ahead, under the seats, to the court; right as he comes out, the deep bank's (S1) stair, the
 * toilets by it; left along the corridor, past the kiosk that sells burgers and beer, to the pale bank (S2). E1, the far
 * end, is the solid wall with no stand. The four-sided board hangs over the centre circle.
 *
 * The bowl is authored in its own frame (`bowl`: u along the court's length from E2 (−) to E1 (+), v across it from S2
 * (−) to S1 (+), the centre circle at 0,0) and turned a quarter so E2 faces the street; everything the street and the
 * sim read (`lot`, `floor`, `things`, `stands`, `court`, `door`, `seat`) is in world coordinates, rectangles only, with
 * the city contract's key names (x0 x1 z0 z1, x z). The bowl's own numbers use u/v keys, relative to the centre, so
 * the city's move never touches them.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/hallBowl.ts` builds it.
 */
import type {Rect} from './lens'

export type StandFace = 'z' | 'near' | 'x0'
/** a bank in the bowl's frame: `z` (S2) rises toward its back (−v), `near` (S1) toward its back (+v), `x0` toward E2's back (−u).
 *  `tread`/`rise` are its own (the banks do not share a pitch); `aisles` are the stair centres across it (u for the long
 *  banks; for E2, v of the ways in under its seats), the first one the one nearest its middle */
export type BowlStand = {id: string; u0: number; u1: number; v0: number; v1: number; rows: number; face: StandFace
  tread: number; rise: number; aisles: number[]; tunnel?: number
  /** the platform the first riser stands on (E2's rows start above head height, over the ways in) */ base?: number
  /** how far each end moves along the bank for every metre back: the ends are not square to the court */ slant?: readonly [number, number]
  /** the hall's oblique corner takes the bank's +u end: at depth t it ends at u − k·t where that is shorter */ cut?: {u: number; k: number}
  /** where each row begins (E2: the oblique wall behind takes its back rows one by one) */ from?: readonly number[]
  /** a stair among the seats that nobody walks in the game (E2) */ stairs?: readonly number[]}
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
 * THE ENVELOPE (docs/life/ussishkin/dimensions.md has the reference behind every number; estimates on a 28 x 15 m court,
 * solved from ten frames of A and D together, none measured on site). The hall is NOT a rectangle: the wall behind the E1
 * basket and the pale bank's back are joined by a long oblique wall (A 03:33-03:37 inside, A 00:07-00:10 from the river),
 * and E2's wall turns in toward the pale bank. The red portal frames span the hall's LENGTH, so the ridge crosses the court
 * near the halfway line and the long flank is the one that shows the gable's bend (A 00:17, D 0:19, D 0:28).
 */
export const HALL_SHELL = {
  /** E2's street front, E2's inside wall behind its top row, E1's inside wall */
  gable: -24.1, endE2: -21.1, endE1: 17.35,
  /** outer walls: beyond S1 a lean-to (D 0:19), behind S2 the river wall; the inside walls on both banks' backs */
  outerV: 23.6, outerV2: 21.9, upperV: 21.3,
  /** E2's wall turns in toward S2: the inside corners and the outside ones (u,v), from S1's side to S2's */
  e2In: [[-21.1, 21.3], [-21.1, 6], [-18.7, -10], [-13.6, -21.3]], e2Out: [[-24.1, 23.6], [-24.1, 6.6], [-18.6, -21.9]],
  /** the oblique wall between E1 and S2, inside */
  cut: {u0: 17.35, v0: -6.6, u1: 2.15, v1: -21.3},
  /** heights: the roof's underside on the end walls and at the ridge, which crosses the court at `ridgeU` */
  upper: 9.7, ridge: 10.6, ridgeU: -3,
  /** the bright strip under the roof: E1's small panes (also what the floor mirrors), then each wall's own */
  clerestory: [7.75, 8.5], strip: {e1: [7.75, 8.5], s1: [8.6, 9.5], s2: [8.0, 8.8], e2: [8.75, 9.35]},
  /** white wall below these heights, green ribs above: E1 and the oblique wall; E2 (A 03:33-03:41, 03:55) */
  white: 4.55, whiteE2: 5.7,
  /** the red portal frames' planes (v), their E2 and E1 columns (u) */
  frames: [{v: -16.8, u0: -14.4, u1: 6.8}, {v: -6.6, u0: -16.1, u1: 17.1}, {v: 0, u0: -16.1, u1: 17.1}, {v: 9.3, u0: -16.1, u1: 17.1}],
  /** outside: the lean-to's wall, its fascia's top, where its roof meets the wall, the eaves, the ridge (D 0:19) */
  lean: {wall: 4.9, fascia: 6.0, top: 8.35, eaves: 10.6, ridge: 11.5},
  /** the corridor behind E2 (owner, 17.12.2026) and its ceiling */
  corridorTop: 2.6,
} as const

export const HALL = {wide: HALL_SHELL.endE1 - HALL_SHELL.gable, deep: HALL_SHELL.outerV + HALL_SHELL.outerV2, eaves: HALL_SHELL.lean.wall, ridge: HALL_SHELL.lean.ridge, door: 1.9, doorV: 10.2, row: 0.729, rise: 0.455, aisle: 0.6, y: 0.16} as const
/**
 * THE LOBBY (owner, 25.12.2026, from the hall itself: "close this empty space into an inside room that sits under the
 * stand, put the hamburger kiosk there, and one more way in and out of the hall"). The dark corner between E2's end and
 * S2's raked side, closed by a wall to the court with a wide doorway in it, under a low ceiling; the corridor behind E2 is
 * carried on past the way in to S2 and opens into it, so the hall has a second road from the street to the court. The
 * counter stands across its far end. Its sides are the building's own: the turned wall behind E2, and S2's red flank.
 */
export const HALL_LOBBY = {
  /** the wall to the court, and the wall that shuts E2's open end off */ front: -10.5, side: -16.5, stub: -12.95,
  /** the back, by the river wall; the ceiling, the top of the front wall over it */ back: -21.1, top: 2.75, roof: 3,
  /** the doorway to the court */ door: {u0: -15.75, u1: -13.95, h: 2.15},
  /** where the corridor now ends, and its way through the turned wall */ corridor: -15.5, link: {v0: -14.95, v1: -13.35},
  /** the counter's front and back */ counter: [-18, -18.62],
  /** how far S2's red flank stands out of its seats, and its slant */ flank: 0.86, slant: 0.185, lip: -10.3, seats: -12.33,
} as const
/** the lobby's side under S2, at v */
export const lobbyEast = (v: number) => HALL_LOBBY.seats - HALL_LOBBY.flank + HALL_LOBBY.slant * (HALL_LOBBY.lip - v)
const U0 = HALL_SHELL.gable, U1 = HALL_SHELL.endE1, V = HALL_SHELL.outerV2, V1 = HALL_SHELL.outerV

/** a wall given by its corners (u,v), read at v */
function wallAt(line: readonly (readonly [number, number])[], v: number) {
  for (let i = 1; i < line.length; i++) { const [ua, va] = line[i - 1]!, [ub, vb] = line[i]!
    if (v >= vb || i === line.length - 1) return ua + (ub - ua) * Math.max(0, Math.min(1, (va - v) / (va - vb))) }
  return line[0]![0]
}
/** E2's wall at v: inside (behind the seats) and outside (the street front) */
export const e2Inside = (v: number) => wallAt(HALL_SHELL.e2In, v)
export const e2Outside = (v: number) => wallAt(HALL_SHELL.e2Out, v)
/** E1's side at v: the solid wall, or the oblique one that meets it at the pale bank's corner */
export function e1Inside(v: number) { const c = HALL_SHELL.cut; return v >= c.v0 ? HALL_SHELL.endE1 : c.u0 + (c.u1 - c.u0) * (c.v0 - v) / (c.v0 - c.v1) }

/**
 * THE BANKS (every row and aisle solved from A 01:37, A 03:27-03:57 and D 0:28 with one set of cameras; the rows' fit is
 * under a pixel). S1: 14 rows in three blocks and a narrow one by E1, red/grey shells. S2: 14 even rows with nothing
 * standing among them (owner, 25.12.2026; A 03:28, 03:31 and 03:35 solved together, 0.8 px), pale shells, its E1 end cut by the oblique wall. E2: up to five red rows on a platform above the ways in, fewer
 * toward the pale bank. E1: a solid wall, no seats.
 * Handedness (rule life-ussishkin-handedness): coming in from E2, S2 (pale) is on the LEFT (−v), S1 (deep) on the RIGHT (+v).
 */
export const HALL_STANDS: readonly BowlStand[] = [
  {id: 'far', u0: -12.33, u1: 10.8, v0: -20.828, v1: -10.3, rows: 14, face: 'z', tread: 0.752, rise: 0.456, base: -0.15, aisles: [-4.65, 4.7], slant: [0.185, 0], cut: {u: 11.56, k: 1.1}},
  // the rows start on a platform: `tunnel` is the half width of the ways in under them, at the court's floor (owner, 17.12.2026)
  {id: 'end-w', u0: -20.4, u1: -16.65, v0: -12.9, v1: 13.4, rows: 5, face: 'x0', tread: 0.75, rise: 0.45, base: 1.5, aisles: [HALL.doorV, -8.6], tunnel: 0.7, from: [-12.5, -11, -8.5, 0, 5.6], stairs: [9.3]},
  {id: 'near', u0: -15.3, u1: 13.7, v0: 10.86, v1: 21.066, rows: 14, face: 'near', tread: HALL.row, rise: HALL.rise, base: 0.205, aisles: [2.8, -5.85, 11.75, -14.65], slant: [0, 0.258]},
]
const standOf = (face: StandFace) => HALL_STANDS.find(s => s.face === face)!
/** each bank's own tread depth (kept by face for the renderer's older call sites) */
export function treadDepth(face: StandFace) { return standOf(face).tread }
/** S1, S2 and the shallow baseline have different pitches. Shared by walking, seat and camera placement. */
export function hallRise(face: StandFace) { return standOf(face).rise }

/** a stand's distance from its lip (court side) toward its back, for a point of the bowl's frame */
export function fromLip(s: BowlStand, u: number, v: number) { return s.face === 'z' ? s.v1 - v : s.face === 'x0' ? s.u1 - u : v - s.v0 }
/** the bank's two ends at depth t from its lip (its ends slant; the oblique wall cuts S2's) */
export function bankSpan(s: BowlStand, t: number): [number, number] {
  const a = s.face === 'x0' ? s.v0 : s.u0, b = s.face === 'x0' ? s.v1 : s.u1
  return [a + (s.slant?.[0] ?? 0) * t, Math.min(b + (s.slant?.[1] ?? 0) * t, s.cut ? s.cut.u - s.cut.k * t : Infinity)]
}
/** the step height (above the hall's floor) at a distance `t` from a stand's lip */
export function stepAt(s: BowlStand, t: number) {
  return (s.base ?? 0) + (Math.max(0, Math.min(s.rows - 1, Math.floor(t / s.tread))) + 1) * s.rise
}
/** the height of row r's tread (its seat's floor) */
export function rowHeight(s: BowlStand, r: number) { return (s.base ?? 0) + (r + 1) * s.rise }
/** how many rows of a long bank a stair at `m` climbs before the bank's slanted end takes it */
export function aisleRows(s: BowlStand, m: number) {
  let n = 0
  while (n < s.rows && m + HALL.aisle <= bankSpan(s, rowDepth(s, n))[1] + 0.01 && m - HALL.aisle >= bankSpan(s, rowDepth(s, n))[0] - 0.06) n++
  return n
}
/** a bank's top row height */
export const standTop = (s: BowlStand) => rowHeight(s, s.rows - 1)
/** the far edge of row r (its depth from the lip) */
export function rowDepth(s: BowlStand, r: number) { return (r + 1) * s.tread }
/** the supporter's seat (B 00:00, solved from its landmarks by fit_seat.py: docs/life/ussishkin/camera.md): S1, the
 *  deep bank, on the E1 side of the halfway line. The eye is 1.2 m above its tread (an ergonomic estimate, not measured). */
export const SEAT = {stand: 'near', row: 3, u: 3.59, eye: 1.2} as const
/** B 00:00's lens from that seat (fit_seat.py): yaw from −u toward −v, pitch (down is negative), vertical FOV at 16:9. The
 *  hand-held frame also leans 3 degrees; the game keeps its horizon level */
export const SEAT_VIEW = {yaw: 0.89, pitch: -0.117, vfov: 40.9, aspect: 16 / 9, medianErrorPctWidth: 0.95} as const

/**
 * S1's lettering, seat by seat as it stood (A 01:37, D 0:28, D 0:30): three blocks from E1 to E2, rows 4 to 10 from the
 * front, `b` a blue shell. From the court it reads the club's name, right to left. The letters belong to Hapoel's skin; for
 * every other club the bank is the plain two-colour checkerboard under them.
 */
export const S1_LETTERS: readonly (Readonly<Record<number, string>>)[] = [
  {4: '.b...b.bbb.....bb', 5: 'bb..b....bb.....b', 6: '.b.bb.....b.....b', 7: '.bbb.b....b.....b', 8: '..b..b....b.....b', 9: '.b......bbbbbbbbb', 10: '.........bb......'},
  {4: '..bbb....bbbbbb.', 5: '.....b.....b..b.', 6: '......b....b..b.', 7: '.......b...b..b.', 8: '.......b...b..b.', 9: '..bbbbbb...b..b.', 10: '..b.............'},
  {4: 'b.bbbbbb.b....b.', 5: 'b......b.b....b.', 6: 'b......b.b....b.', 7: 'b..b...b.b....b.', 8: 'b..b...b......b.', 9: 'b.bbbbbb.bbbbbb.'},
]

/** the notice in the corridor that points into the hall (D 0:21), word by word as it hung; a direction, no club's words */
export const HALL_ARROW: readonly string[] = ['כניסה', 'לאולם', 'הכדורסל']

/** what S1's low boards said, over and over, right to left (A 03:45-03:51): the club's own words, Hapoel's skin only */
export const S1_WORDS: readonly string[] = ['הפועל ת"א', 'אדום לכל החיים']

/**
 * THE FIXTURES that belong to the building, not to a club (each with its reference in docs/life/ussishkin/evidence.md).
 * Positions in the bowl's frame, metres; heights above the hall's floor.
 */
export const HALL_FIXTURES = {
  /** rim centres: E2's basket on white arms off the frame's own column (A 03:55, A 01:37), E1's off the wall on a padded post and red arms (A 03:41) */
  rims: [{u: -12.425, mount: 'column'}, {u: 12.425, mount: 'wall'}] as const,
  rimY: 3.05, board: {w: 1.8, h: 1.05, bottom: 2.9},
  /** the courtside lines: S1's low boards, E2's four tall boards, S2's low red wall with the glass above it (A 01:37, A 03:29-03:33) */
  boardsS1: {v: 9.1, u0: -14.6, u1: 13.3, h: 1.0},
  boardsE2: {u: -16.0, v0: -7.2, v1: 8.66, h: 1.47, panels: 4},
  /** the one screen that shields the players' bench from the pale bank (owner, 25.12.2026; A 01:37, A 03:28-03:35): a red
   *  wall, upright perspex in narrow panes, and over it a tier that leans out toward the court, taller in the middle.
   *  The two stairs stay open in the game (the left one's was shut); `end` is the solid red wall past the right one */
  screenS2: {v: -10.22, u0: -12.2, u1: 10, wall: 0.69, mid: 1.34, top: 1.89, lean: 0.42, pane: 0.53, upper: 1.2, high: {u0: -2.7, u1: 3.5, top: 2.27}, end: {u0: 5.3, u1: 6.9, h: 1.35}},
  /** in front of S2 on the floor (A 03:31): the scorers' long red desk, the lower table at its side and the red box beyond it;
   *  the short bench of red bucket seats on its blue printed base (it stood half across the stair: moved clear of it), and
   *  the two teams' on either hand, of the same make */
  desk: {u0: 0.47, u1: 2.66, v0: -9.4, v1: -8.8, h: 0.82}, side: {u0: -0.61, u1: 0.46, h: 0.65}, redBox: {u0: 3.3, u1: 3.9, h: 0.97},
  benches: [{u: -7.55, half: 2.15}, {u: 7.65, half: 2.15}, {u: -2.95, half: 0.95}], benchV: -9.12,
  /** the bell lamps on rods between the frames (D 0:28, A 02:00): rows along u, columns across v, their mouths' height */
  lamps: {u: [-12.6, -8.7, -4.9, -1, 2.9, 6.8, 10.9], v: [-11.7, -3.3, 4.65, 14.5], y: 8.9},
  /** the four-sided board over the centre circle (owner, 17.12.2026; C 12:30 shows two faces). Lowered for a match (B 00:00,
   *  C 12:30), wound up under the roof when the hall is empty (A 01:37, D 0:28) */
  scoreboard: {u: -0.9, v: 0, w: 2.05, h: 1.4, match: 5.2, idle: 7.65},
  /** E1's own board, high on the green wall beside the basket (A 03:41) */
  boardE1: {u: 17.2, v: 4.95, y: 6.3, w: 2.7, h: 1.47},
  /** the strings of little shirts, each a sagging cord between two points (u, y, v): along S1's front; across E2's end from
   *  column to column; under the pale bank's frame (A 01:37, A 03:28-03:31, B 00:00, triangulated) */
  pennants: [
    {a: [-16, 7.35, 9.3], b: [17, 7.35, 9.3], sag: 0.9}, {a: [-15.9, 7.3, -6.7], b: [-14.5, 7.7, -16.6], sag: 0.15},
    {a: [-14.2, 9.6, -18.4], b: [6.5, 9.4, -16.9], sag: 1.5},
  ],
  /** on a match day S1's string hung lower and slantwise, from E2's column by S1 to E1's middle one (B 00:00) */
  pennantMatch: {a: [-16, 6.5, 9.3], b: [17, 5.7, 0.2], sag: 2.45},
  /** the two long white cloths under the middle frame (D 0:28); lowered with the board for a match (B 00:00) */
  cloths: [{u0: 4.05, u1: 5.1}, {u0: -6.3, u1: -5.4}], clothY: {top: 9.4, bottom: 7, match: -1.7},
  /** E2's long board of old banners at the top of its white wall (A 03:55, B 00:00) */
  boardWall: {y0: 4.7, y1: 5.6},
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
  // the front is 45 wide on the street and the hall runs 41 back from it
  const x0 = Math.min(side - HALL.deep - 2, 24), c = {x: x0 + V, z: frontZ + U0}
  const R = (u0: number, u1: number, v0: number, v1: number) => rect(c, u0, u1, v0, v1)
  const stands = HALL_STANDS.map(s => ({...s, aisles: [...s.aisles]}))
  const far = stands[0]!, end = stands[1]!, near = stands[2]!, dv = HALL.doorV, tun = end.tunnel!
  // the corridor behind E2, from the door across to the pale bank's way in; it follows the wall as it turns
  const corridor = {u0: U0 + 0.35, u1: HALL_SHELL.endE2 - 0.15, v0: HALL_LOBBY.corridor + 0.3, v1: 17}
  // the kiosk across the lobby's far end (owner, 25.12.2026), the toilets' two doors in the corridor's inner wall on S1's side
  const LB = HALL_LOBBY
  const kiosk = {u0: e2Inside(LB.counter[0]) + 0.1, u1: lobbyEast(LB.counter[0]) - 0.02, v0: LB.counter[1], v1: LB.counter[0]}
  const toilets = {u0: HALL_SHELL.endE2 - 0.15, u1: HALL_SHELL.endE2, v0: 12.35, v1: 15.35}
  const floor: Rect[] = [
    // the street door in the front and the way straight through under the seats
    R(U0 - 0.8, U0 + 0.6, dv - HALL.door / 2 + 0.15, dv + HALL.door / 2 - 0.15),
    R(corridor.u0, corridor.u1, 6, corridor.v1),
    // the floor round the court up to E2's boards, stepped along the oblique wall at the E1/S2 corner (A 03:33-03:37)
    R(-15.9, U1 - 0.3, -6.4, 8.95), R(-15.9, e1Inside(-8) - 0.3, -8, -6.4), R(-15.9, e1Inside(-9.4) - 0.3, -9.4, -8),
    // the corner between E2 and S1 where the way in comes out; S1's own walk behind its boards; the players' corner by E1
    R(-16.7, -14.7, 8.9, near.v0), R(-15.2, 13.7, 9.25, near.v0 + 0.05), R(13.4, U1 - 0.3, 8.9, near.v0),
  ]
  for (let v = 6, d = 1.8; v > corridor.v0; v -= d) { d = v > -8.5 ? 1.8 : 0.7; const b = Math.max(corridor.v0, v - d); floor.push(R(e2Outside(b) + 0.35, e2Inside(v) - 0.15, b, v + 0.02)) }
  // the lobby: its doorway to the court, its floor stepped along the turned wall, the way through that wall to the corridor
  floor.push(R(LB.door.u0 + 0.25, LB.door.u1 - 0.25, LB.front - 0.4, -9.2), R(LB.side + 0.3, lobbyEast(LB.front) - 0.25, LB.stub, LB.front - 0.3), R(e2Inside(LB.link.v0) - 0.9, e2Inside(LB.link.v0) + 0.8, LB.link.v0 + 0.25, LB.link.v1 - 0.25))
  for (let v = LB.stub + 0.02; v > LB.counter[0] + 0.3; v -= 1) { const b = Math.max(LB.counter[0] + 0.25, v - 1); floor.push(R(e2Inside(b) + 0.3, lobbyEast(v) - 0.25, b, v)) }
  const things: HallPlan['things'] = []
  const gap = HALL.aisle
  for (const s of stands) {
    const {u0, u1, v0, v1, face, id} = s, h = standTop(s)
    const seat = (q: Rect) => things.push({...q, id: 'stand-' + id, h})
    if (face === 'x0') { // E2: the ways in run under its seats, from the corridor to the court
      const ways = [...s.aisles].sort((a, b) => a - b)
      const back = (v: number) => Math.max(u0, e2Inside(v)) // the wall turns in: the seats never reach over the corridor
      let a = v0
      for (const m of ways) { floor.push(R(e2Inside(m) - 0.4, m === dv ? u1 + 0.1 : -15.6, m - tun, m + tun)); seat(R(back(a), u1, a, m - tun)); a = m + tun }
      seat(R(back(a), u1, a, v1))
    } else {
      const lip = face === 'z' ? v1 : v0, at = (t: number) => face === 'z' ? lip - t : lip + t
      const band = (t0: number, t1: number, a: number, b: number) => R(a, b, Math.min(at(t0), at(t1)), Math.max(at(t0), at(t1)))
      for (const m of s.aisles) { const n = aisleRows(s, m); floor.push(band(face === 'z' ? -0.95 : -0.55, rowDepth(s, n - 1), m - gap, m + gap)) }
      // the seats, row by row, so the solid follows the slanted ends; open along the stairs and the supporter's own row
      const cuts = [...s.aisles].sort((a, b) => a - b)
      for (let r = 0; r < s.rows; r++) {
        const t1 = rowDepth(s, r), t0 = t1 - s.tread, [a0, b0] = bankSpan(s, (t0 + t1) / 2), open: [number, number][] = cuts.filter(m => r < aisleRows(s, m)).map(m => [m - gap, m + gap])
        if (id === SEAT.stand && r === SEAT.row) { // he sits where the owner sat (B 00:00): his row is walkable from its nearest stair
          const m = cuts.reduce((b, q) => Math.abs(q - SEAT.u) < Math.abs(b - SEAT.u) ? q : b), way: [number, number] = [Math.min(m, SEAT.u - 0.45), Math.max(m, SEAT.u + 0.45)]
          floor.push(band(t0, t1, way[0], way[1])); open.push(way); open.sort((p, q) => p[0] - q[0]) }
        let a = a0
        for (const [p, q] of open) { if (p > a + 0.05) seat(band(t0, t1, a, p)); a = Math.max(a, q) }
        if (b0 > a + 0.05) seat(band(t0, t1, a, b0))
      }
    }
  }
  things.push({...R(kiosk.u0, kiosk.u1, kiosk.v0, kiosk.v1), id: 'kiosk', h: 2.3}, {...R(toilets.u0, toilets.u1, toilets.v0, toilets.v1), id: 'toilets', h: 2.6})
  // the red column beside the way in (A 03:55): he passes between it and S1's end, never through it
  { const f = HALL_SHELL.frames[3]; things.push({...R(f.u0 - 0.2, f.u0 + 0.2, f.v - 0.15, f.v + 0.15), id: 'column', h: 9}) }
  { const f = HALL_SHELL.frames[0]; things.push({...R(f.u0 - 0.2, f.u0 + 0.2, f.v - 0.15, f.v + 0.15), id: 'lobby-column', h: 9}) }
  // the scorers' desk and the team benches in front of S2 (A 03:31, C 05:30; B 00:00 shows the bench side across from S1)
  const F = HALL_FIXTURES
  things.push({...R(F.side.u0, F.desk.u1, F.desk.v0, F.desk.v1), id: 'desk', h: F.desk.h}, {...R(F.redBox.u0, F.redBox.u1, F.desk.v0, F.desk.v1), id: 'desk-box', h: F.redBox.h})
  F.benches.forEach((b, i) => things.push({...R(b.u - b.half, b.u + b.half, F.benchV - 0.3, F.benchV + 0.3), id: 'bench-' + (i === 2 ? 'short' : i ? 1 : -1), h: .95}))
  const lot = {...R(U0, U1, -V, V1)}; lot.z1 += 0.4
  const d = toWorld(c, U0, dv), sb = seatBowl(), seat = toWorld(c, sb.u, sb.v)
  return {
    lot, frontZ, door: {x: d.x, z: frontZ, w: HALL.door}, floor, court: R(-14, 14, -7.5, 7.5),
    stands: stands.map(s => ({...R(s.u0, s.u1, s.v0, s.v1), id: s.id, rows: s.rows, face: s.face})),
    eaves: HALL.eaves, ridge: HALL.ridge, things, seat,
    bowl: {turn: Math.PI / 2, stands, kiosk, toilets, corridor},
  }
}

/** inside the hall's walls */
export const inHall = (h: HallPlan, x: number, z: number): boolean => x >= h.lot.x0 && x <= h.lot.x1 && z >= h.lot.z0 && z < h.frontZ
/** behind the end bank's lip: the street door, the corridor and the ways in, all under a low ceiling */
export const inHallWay = (h: HallPlan, x: number, z: number): boolean => inHall(h, x, z) && toBowl(hallCentre(h), x, z).u < h.bowl.stands.find(s => s.face === 'x0')!.u1 || inLobby(h, x, z)
/** in the lobby under the stand, or in the doorway to it */
export const inLobby = (h: HallPlan, x: number, z: number): boolean => { const {u, v} = toBowl(hallCentre(h), x, z); return v < HALL_LOBBY.front + 0.6 && u > e2Inside(v) && u < Math.min(lobbyEast(v), HALL_LOBBY.door.u1 + (v > HALL_LOBBY.front ? 0 : 9)) }
/** the lens stays under the roof and inside the walls while he is in the hall */
export function hallLens(h: HallPlan, x: number, z: number): {x: number; z: number} {
  return {x: Math.max(h.lot.x0 + 1, Math.min(h.lot.x1 - 1, x)), z: Math.max(h.lot.z0 + 1, Math.min(h.frontZ - 0.8, z))}
}

/** where he turns out of the way in onto the court the lens would swing in behind the deep bank's red end: how far it may go
 *  that way (world x), or null when he is anywhere else. It lets go by degrees toward the mouth, where the lens held there would stand on top of him */
export function hallCornerLens(h: HallPlan, x: number, z: number): number | null {
  const c = hallCentre(h), {u, v} = toBowl(c, x, z), end = h.bowl.stands.find(s => s.face === 'x0')!, deep = h.bowl.stands.find(s => s.face === 'near')!
  return inHall(h, x, z) && u > end.u1 - 1 && u < deep.u0 + 1.6 && v > 5 && v < deep.v0 ? c.x + deep.v0 - 0.3 + 4 * Math.max(0, v - 8.6) : null
}

/** the height of the floor under a point on a stand (a row's step), or null off the stands */
export function hallHeight(p: HallPlan, x: number, z: number): number | null {
  const {u, v} = toBowl(hallCentre(p), x, z)
  for (const s of p.bowl.stands) {
    const t = fromLip(s, u, v), a = s.face === 'x0' ? v : u, [a0, a1] = bankSpan(s, Math.max(0, t))
    if (t < 0 || t > rowDepth(s, s.rows - 1) || a < a0 || a > a1) continue
    // the wall behind E2 turns in under its seats: past it he is in the corridor (owner, 25.12.2026: there he was stood on
    // the row over his head, inside the wall), and a row that stops short of here has no step to stand on
    if (s.face === 'x0' && (u < e2Inside(v) || (s.from && a < s.from[Math.min(s.rows - 1, Math.floor(t / s.tread))]!))) continue
    if (s.tunnel && s.aisles.some(m => Math.abs(v - m) < s.tunnel!)) return null
    return HALL.y + stepAt(s, t)
  }
  return null
}
/** a point of the bowl's frame in the world (the renderer's camera and the street's labels) */
export const bowlToWorld = (h: Pick<HallPlan, 'court'>, u: number, v: number) => toWorld(hallCentre(h), u, v)
