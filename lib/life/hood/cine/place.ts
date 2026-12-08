/**
 * LIFE · CINE — the places a film is shot in, as numbers (pure; the picture is `rush-render/cine/ground.ts`).
 *
 * One world per film, laid out so a single continuous journey fits it: the street of the walk (toward −x) ends at the
 * ground's outer wall, the gate and its turnstiles; behind them the concourse, the steps climbing a tunnel under the
 * terrace, and its mouth opening onto the home end, with the pitch below. He always stands in the +x end: the away
 * end and a final's end are the same position in another ground (`GroundSpec`), so every shot reads the same numbers.
 */
export type V3 = readonly [number, number, number]

export const PITCH = {L: 105, W: 68} as const
/** the end he stands in (+x): its rows, from the front step at the pitch side up and back */
export const END = {x0: 57, depth: 0.8, riser: 0.4, base: 0.5, rows: 30, half: 40} as const
/** the tunnel up into the end: a slot in the terrace from the concourse to the mouth (row 12) */
export const MOUTH_ROW = 12
export const SLOT = {half: 1.7, x0: END.x0 + MOUTH_ROW * END.depth, x1: 80, head: 2.5} as const
export const CONCOURSE = {x0: 80, x1: 86} as const
export const WALL = {x: 86, h: 16, gate: 2.5, gateH: 4.2} as const
/** the street of the walk, from the gate out to the home at its end */
export const STREET = {x0: 86, x1: 190, half: 7, houses: 9} as const
export const HOME_DOOR: V3 = [180, 0, -8.6]
/** the side stands and the far end */
export const SIDE = {z0: 38, rows: 24, depth: 0.8, riser: 0.45} as const
export const FAR = {x0: -57, rows: 30, depth: 0.8, riser: 0.4} as const
/** the floodlights: four pylons at the corners, or a ring under the roofs of a modern ground */
export const PYLONS: readonly V3[] = [[64, 42, 46], [64, 42, -46], [-64, 42, 46], [-64, 42, -46]]
export const GOAL = {w: 7.32, h: 2.44, d: 2.0} as const

/** the floor of his end at x (a step's tread), the pitch below it */
export function endFloor(x: number): number {
  if (x < END.x0) return 0
  const i = Math.min(END.rows - 1, Math.floor((x - END.x0) / END.depth))
  return END.base + i * END.riser
}
/** the height of the tunnel's floor at x: from the concourse (0) up to the mouth's tread */
export function slotFloor(x: number): number {
  const top = END.base + MOUTH_ROW * END.riser
  if (x <= SLOT.x0) return top
  if (x >= SLOT.x1) return 0
  // steps of 0.2 m
  const k = (SLOT.x1 - x) / (SLOT.x1 - SLOT.x0), y = k * top
  return Math.floor(y / 0.2) * 0.2
}
/** the same floor without its steps (the line a lens follows up a stair, so it never hops a tread) */
export function floorEven(x: number, z: number): number {
  if (x >= SLOT.x0 && x <= SLOT.x1 && Math.abs(z) <= SLOT.half) return (SLOT.x1 - x) / (SLOT.x1 - SLOT.x0) * (END.base + MOUTH_ROW * END.riser)
  if (x >= END.x0 && x < CONCOURSE.x0) return END.base + Math.max(0, (x - END.x0) / END.depth - 0.5) * END.riser
  return floorAt(x, z)
}
/** the ground under a point of the world (street, gate, concourse, tunnel, terrace or pitch) */
export function floorAt(x: number, z: number): number {
  if (x >= SLOT.x0 && x <= SLOT.x1 && Math.abs(z) <= SLOT.half) return slotFloor(x)
  if (x >= CONCOURSE.x0) return 0
  return endFloor(x)
}

/** a place a shot names, where it is */
export const SPOT = {
  /** where he and Dad stand once inside: beside the mouth, a row above it */
  stand: [END.x0 + 13.5 * END.depth, 0, 3.0] as V3,
  /** the mouth of the tunnel, where the pitch is first seen */
  mouth: [SLOT.x0 + 0.4, 0, 0] as V3,
  /** the turnstile he goes through */
  gate: [WALL.x - 0.6, 0, 0.9] as V3,
  /** the vendor's stall with the scarves hanging */
  vendor: [116, 0, -5.4] as V3,
  /** the centre spot and the goal in front of his end */
  centre: [0, 0, 0] as V3,
  goal: [PITCH.L / 2, 1.1, 0] as V3,
  farGoal: [-PITCH.L / 2, 1.1, 0] as V3,
  home: HOME_DOOR,
} as const
export type SpotId = keyof typeof SPOT

/** the kind of ground a film is in: his club's home, somebody else's (the away end), or a final's neutral bowl */
export type GroundKind = 'home' | 'away' | 'final'
export type GroundSpec = {kind: GroundKind; /** a roof over the side stands */ roof: boolean; /** pylons, or lights along the roofs */ lights: 'pylons' | 'roof'; /** the side stands are seated */ seats: boolean; /** a fence in front of his end (the away end) */ cage: boolean; /** how much of his end is full: the away end is a pen, a final's end is all ours */ penHalf: number; /** the far end is theirs (a final, a derby, an away night) */ farTheirs: boolean}

/** the ground of a night, from the kind and the year: a ground before the nineties stands on pylons and terraces */
export function groundSpec(kind: GroundKind, year: number | null): GroundSpec {
  const y = year ?? 1990, modern = y >= 1998
  if (kind === 'away') return {kind, roof: true, lights: modern ? 'roof' : 'pylons', seats: modern, cage: y < 2010, penHalf: 13, farTheirs: false}
  if (kind === 'final') return {kind, roof: true, lights: 'roof', seats: true, cage: false, penHalf: END.half, farTheirs: true}
  return {kind, roof: modern, lights: modern ? 'roof' : 'pylons', seats: modern, cage: false, penHalf: END.half, farTheirs: false}
}
