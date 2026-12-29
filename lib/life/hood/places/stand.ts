/**
 * LIFE · the open world — the stand. The street does not end at the gate any more: the gate is a way in. Through the wall,
 * along the tunnel under the stand, and out onto the walkway at the top of the terrace, with the whole ground below:
 * the rows going down in front of him full of backs, the pitch, the far stand. It is the same level and the same picture
 * as the street (no cut, no second scene): he walks in and he walks out.
 *
 * The way in climbs (places/wayIn.ts): the walkway is a flight of stairs above the street. The terrace goes DOWN from it to a pitch sunk below the street, so a boy sees
 * what a boy sees: the backs of the row in front, and the pitch only between them.
 * Pure: numbers only. The level (`hood/level.ts`) lays its floor from this; the picture (`rush-render/look/stand.ts`) builds it.
 */
import {LIFT, wayY} from './wayIn'

export type Rect = {x0: number; x1: number; z0: number; z1: number}
export type StandPlan = {
  /** the outer wall the gate is cut through (its street face) */ wallZ: number
  /** the opening in the wall and the tunnel behind it */ gate: {w: number; h: number}
  tunnel: Rect
  /** the walkway at the top of the terrace: where he may stand, a flight of stairs above the street */ walkway: Rect
  /** the walkway's height over the street */ floor: number
  /** the crush barrier along the walkway's front edge */ railZ: number
  /** the rows below the walkway: `rows` steps of `depth` going down `riser` each, toward the pitch (−z) */
  terrace: {x0: number; x1: number; z0: number; rows: number; depth: number; riser: number}
  pitch: {x0: number; x1: number; z0: number; z1: number; y: number}
  /** the stand across the pitch: rows going UP and away */
  far: {x0: number; x1: number; z0: number; rows: number; depth: number; riser: number; y: number}
}

export const STAND = {tunnel: 11, walkway: 9, halfWalk: 15, rows: 18, depth: 1, riser: 0.26, gap: 3, pitchW: 68, pitchL: 104, farRows: 22} as const

/** `gateZ` is where the street's floor ends (the hood level's gate line) */
export function standPlan(gateZ: number): StandPlan {
  const wallZ = gateZ - 4, t0 = wallZ - STAND.tunnel, w0 = t0 - STAND.walkway
  const drop = STAND.rows * STAND.riser, py = LIFT - (drop + 0.7)
  const pz1 = w0 - STAND.rows * STAND.depth - STAND.gap, pz0 = pz1 - STAND.pitchW
  return {
    wallZ, gate: {w: 6, h: 5.4},
    tunnel: {x0: -2.6, x1: 2.6, z0: t0, z1: gateZ + 1},
    walkway: {x0: -STAND.halfWalk, x1: STAND.halfWalk, z0: w0, z1: t0},
    floor: LIFT,
    railZ: w0 - 0.15,
    terrace: {x0: -STAND.halfWalk - 8, x1: STAND.halfWalk + 8, z0: w0, rows: STAND.rows, depth: STAND.depth, riser: STAND.riser},
    pitch: {x0: -STAND.pitchL / 2, x1: STAND.pitchL / 2, z0: pz0, z1: pz1, y: py},
    far: {x0: -STAND.pitchL / 2 - 4, x1: STAND.pitchL / 2 + 4, z0: pz0 - STAND.gap, rows: STAND.farRows, depth: 1, riser: 0.42, y: py + 0.7},
  }
}

/** the two gangways down the terrace (owner, 15.12.2026: "a real feeling of going down among the fans"): gaps in the
 *  barrier at the ends of the walkway's middle, steps straight down to the front wall; nobody stands in them */
export const GANGWAY = {x: 9, half: 0.8} as const
export const gangways = (p: StandPlan): Rect[] => [-1, 1].map(sd => ({x0: sd * GANGWAY.x - GANGWAY.half, x1: sd * GANGWAY.x + GANGWAY.half, z0: p.terrace.z0 - p.terrace.rows * p.terrace.depth + 0.3, z1: p.walkway.z0 + 0.6}))
/** the rows themselves, below the first: once through a gangway he may step along any row among the people (they make way) */
export const rowsFloor = (p: StandPlan): Rect => ({x0: p.terrace.x0 + 0.6, x1: p.terrace.x1 - 0.6, z0: p.terrace.z0 - p.terrace.rows * p.terrace.depth + 0.3, z1: p.terrace.z0 - p.terrace.depth})
/** the floor he may walk on inside the ground: the tunnel, the walkway, the gangways and the rows (the level adds them to its areas) */
export const standFloor = (p: StandPlan): Rect[] => [p.tunnel, {...p.walkway, z0: p.walkway.z0 + 0.55}, ...gangways(p), rowsFloor(p)] // the walkway: a body's half-width short of the barrier
/** on the terrace itself, below the walkway: the rows and the gangways */
export const onTerrace = (p: StandPlan, x: number, z: number) => z < p.walkway.z0 && z > p.terrace.z0 - p.terrace.rows * p.terrace.depth && x > p.terrace.x0 && x < p.terrace.x1
/** at the barrier: where kick-off is watched from */
export const atBarrier = (p: StandPlan, x: number, z: number) => z < p.walkway.z0 + 1.6 && z > p.walkway.z0 && x >= p.walkway.x0 && x <= p.walkway.x1
/** the middle of the pitch: what a picture taken inside the ground looks toward */
export const pitchCentre = (p: StandPlan) => ({x: (p.pitch.x0 + p.pitch.x1) / 2, z: (p.pitch.z0 + p.pitch.z1) / 2})
export const inStand = (p: StandPlan, x: number, z: number) => standFloor(p).some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)
/** he is through the gate: on the stand's own floor and past the line of its wall (in the real city whole streets lie past
 *  that line, so the line alone tore his ticket beside the ticket office: seen in a photograph, 24.12.2026) */
export const throughGate = (p: StandPlan, x: number, z: number) => z < p.wallZ && inStand(p, x, z)
/** somebody who jumps when the terrace does: a man between the wall and the pitch, the width of the terrace, and nobody in the street behind */
export const underRoar = (p: StandPlan, x: number, z: number) => z < p.wallZ && z > p.pitch.z1 && x >= p.terrace.x0 && x <= p.terrace.x1
/** the height of a terrace row's tread (row 0 is the first below the walkway) and of a far row */
export const rowY = (p: StandPlan, row: number) => p.floor - (row + 1) * p.terrace.riser
export const rowZ = (p: StandPlan, row: number) => p.terrace.z0 - (row + 0.5) * p.terrace.depth
export const farY = (p: StandPlan, row: number) => p.far.y + row * p.far.riser
export const farZ = (p: StandPlan, row: number) => p.far.z0 - (row + 0.5) * p.far.depth

/**
 * Who stands on the walkway with him: along the barrier, backs to the tunnel, a way left clear from the tunnel's mouth to
 * the barrier so he always reaches the view. `r` is the level's own stream: the same seed, the same neighbours.
 */
export function walkwayCrowd(p: StandPlan, r: () => number, n = 10): {x: number; z: number; face: number}[] {
  const out: {x: number; z: number; face: number}[] = []
  for (let i = 0; i < n * 4 && out.length < n; i++) {
    const x = p.walkway.x0 + 1 + r() * (p.walkway.x1 - p.walkway.x0 - 2), z = p.walkway.z0 + 0.7 + r() * 1.6
    if (Math.abs(x) < 2.2) continue // the way from the tunnel to the barrier
    if (out.some(o => Math.hypot(o.x - x, o.z - z) < 0.75)) continue
    out.push({x, z, face: Math.PI + (r() - 0.5) * 0.5})
  }
  return out
}

/** the two rows right under the barrier, in front of where he stands, are real people (the picture gives them bodies); the rest of the ground is drawn as a crowd */
export const FRONT = {rows: 2, half: 6} as const
export function frontRows(p: StandPlan, r: () => number): {x: number; z: number; face: number}[] {
  const out: {x: number; z: number; face: number}[] = []
  for (let row = 0; row < FRONT.rows; row++) for (let x = -FRONT.half + 0.4 + (row % 2) * 0.35; x < FRONT.half; x += 0.72) { if (r() < 0.14) continue; out.push({x: x + (r() - 0.5) * 0.12, z: rowZ(p, row), face: Math.PI + (r() - 0.5) * 0.3}) }
  return out
}
/** the height under a point inside the ground: the stairs up, the walkway, the rows going down, the grass; null outside it */
export function standHeight(p: StandPlan, x: number, z: number): number | null {
  if (z <= p.pitch.z1 && z >= p.pitch.z0 && x >= p.pitch.x0 && x <= p.pitch.x1) return p.pitch.y // (a crowd that comes over the fence stands on it: young-turns.ts)
  if (z > p.terrace.z0) return z >= p.wallZ ? null : z > p.tunnel.z0 ? (Math.abs(x) <= p.gate.w / 2 ? wayY(p.wallZ - z) : null) : x >= p.terrace.x0 && x <= p.terrace.x1 ? p.floor : null
  if ( z < p.terrace.z0 - p.terrace.rows * p.terrace.depth || x < p.terrace.x0 || x > p.terrace.x1) return null
  return rowY(p, Math.min(p.terrace.rows - 1, Math.floor((p.terrace.z0 - z) / p.terrace.depth)))
}
/** in the tunnel under the stand: the concourse (U15) */
export const inTunnel = (p: StandPlan, x: number, z: number) => x >= p.tunnel.x0 && x <= p.tunnel.x1 && z >= p.tunnel.z0 && z <= p.tunnel.z1 && z < p.wallZ
/** on the walkway at the top of the terrace: where the crowd is below him (U14) */
export const onWalkway = (p: StandPlan, x: number, z: number) => x >= p.walkway.x0 && x <= p.walkway.x1 && z >= p.walkway.z0 && z <= p.walkway.z1
/** where Enter stand walks him to: the middle of the walkway, a step off the barrier */
export const walkwaySpot = (p: StandPlan) => ({x: 0, z: p.walkway.z0 + 2.4})
