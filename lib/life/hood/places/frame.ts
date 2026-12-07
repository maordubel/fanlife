/**
 * LIFE · the open world — THE INTERIOR LENS (owner, 7.12.2026: "the camera at home still films from a very unclear and
 * very uncomfortable angle"). The lens #744 kept was a fixed offset held inside the flat: near the street wall it was
 * clamped and the point it looked at was dragged with it, so in the hall and along the window side he slid to the bottom
 * edge of the picture, and everywhere it looked down at 55 degrees onto the tops of heads.
 *
 * This is a composed frame, solved for every spot he stands on:
 *   · one way up the screen (the yaw never changes, so the stick means the same thing in every room);
 *   · a readable three-quarter view: 38 degrees down when it can, steeper only where the flat leaves no room behind him;
 *   · HE stands on the lower third, and THE THING HE CAN USE (the step's target, Dad, the bed, the drawer, the TV, the door)
 *     is in the picture with him, both clear of the HUD's bands (`HUD_SAFE`);
 *   · the lens stays inside the flat's footprint (`keep`), over the cut walls and under no ceiling, so it never films the
 *     inside of a wall; the stage eases toward the solved frame, so a doorway is a glide and never a cut.
 * Pure: numbers only (the camera's basis is written out, not borrowed from three.js). `tests/life-hood-frame.test.ts`
 * builds a real frustum from every frame and holds both of them inside it, in every room, on a phone and on a desk.
 */
import type {Rect} from './lens'
import {doorScarfAt, roomAt, type HomePlan} from './home'

export type V3 = {x: number; y: number; z: number}
/** how much of the screen the HUD covers at the top and the bottom (fractions of the height), by layout */
export type Safe = {top: number; bottom: number; side: number}
/**
 * The HUD's bands (lib/life/hood/hud.ts lays the HUD; measured off the 390 and 1366 shots of round 4): on an upright
 * phone the masthead card (clock, chapter, the job, heart) takes the top quarter, the stick, the ticket and the actions
 * the bottom fifth; on a desk the masthead the top fifth and the ticket and the action bar the bottom fifth.
 */
export const HUD_SAFE: Readonly<{phone: Safe; desk: Safe}> = {phone: {top: 0.26, bottom: 0.2, side: 0.04}, desk: {top: 0.19, bottom: 0.21, side: 0.03}}
export const safeFor = (aspect: number): Safe => aspect < 1 ? HUD_SAFE.phone : HUD_SAFE.desk

export type FrameIn = {
  /** where he stands, and how tall he is (a boy 1.2, a man 1.75) */ hero: {x: number; z: number}; tall: number
  floorY: number
  /** what he can use from here: its middle and how high its top is (null: nothing, the room is the subject) */ target: (V3 & {h?: number}) | null
  aspect: number
  /** where the lens may stand */ keep: Rect
  /** the room's box: every ray of the picture must come down through the ceiling's height inside it (so nothing above
   *  the ceiling outside it, the street's upper floors and the neighbours' walls, is ever in the picture) */ box?: Rect & {top: number}
  /** the one way the lens looks across the floor: atan2(x, z) of its direction */ yaw: number
  /** vertical field of view, degrees */ fov: number
  safe?: Safe
}
export type Frame = {x: number; y: number; z: number; lx: number; ly: number; lz: number; fov: number; pitch: number; d: number; /** every point it was asked to hold is in the picture */ ok: boolean}

/** the three-quarter view it wants, and the steeper ones it may use where there is no room behind him (degrees) */
export const PITCHES = [38, 44, 50, 56, 62] as const
const STEEPEST = 62
/** how far back it wants to be: about a room across the picture; it comes in no closer, and goes no further than DMAX */
export const DPREF = {phone: 6.6, desk: 5.6} as const
export const DMAX = 11

const rad = (d: number) => d * Math.PI / 180

/** the lens's basis for a yaw and a pitch (three.js conventions: the camera looks down its −z, `r` is screen right) */
export function basis(yaw: number, pitch: number): {f: V3; r: V3; u: V3} {
  const cp = Math.cos(rad(pitch)), sp = Math.sin(rad(pitch))
  const f = {x: Math.sin(yaw) * cp, y: -sp, z: Math.cos(yaw) * cp}
  // r = f × worldUp, normalised; u = r × f
  const rl = Math.hypot(f.z, f.x) || 1, r = {x: -f.z / rl, y: 0, z: f.x / rl}
  const u = {x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x}
  return {f, r, u}
}

/** where a world point lands on the screen of a lens at `c` looking along basis `b` (x, y in −1..1, z = depth) */
export function ndc(p: V3, c: V3, b: {f: V3; r: V3; u: V3}, fov: number, aspect: number): {x: number; y: number; z: number} {
  const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z
  const z = dx * b.f.x + dy * b.f.y + dz * b.f.z, tv = Math.tan(rad(fov) / 2), th = tv * aspect
  return {x: (dx * b.r.x + dy * b.r.y + dz * b.r.z) / (z * th), y: (dx * b.u.x + dy * b.u.y + dz * b.u.z) / (z * tv), z}
}

/** the points a frame must hold: his feet and his head, and the thing's foot and top */
export function framePoints(i: FrameIn): V3[] {
  const pts: V3[] = [{x: i.hero.x, y: i.floorY, z: i.hero.z}, {x: i.hero.x, y: i.floorY + i.tall, z: i.hero.z}]
  if (i.target) pts.push({x: i.target.x, y: i.floorY, z: i.target.z}, {x: i.target.x, y: i.floorY + (i.target.h ?? Math.max(0.5, i.target.y - i.floorY)), z: i.target.z})
  return pts
}

/** is every point inside the picture, clear of the HUD's bands (with a hand's margin) */
export function holds(pts: V3[], c: V3, b: {f: V3; r: V3; u: V3}, fov: number, aspect: number, safe: Safe, m = 0.04): boolean {
  const yLo = -1 + 2 * safe.bottom + m, yHi = 1 - 2 * safe.top - m, xLim = 1 - 2 * safe.side - m
  for (const p of pts) { const q = ndc(p, c, b, fov, aspect); if (q.z < 0.5 || q.y < yLo || q.y > yHi || Math.abs(q.x) > xLim) return false }
  return true
}

/** every ray through the picture's edge (corners and mid-edges, and the middle) meets the height `box.top` inside `box`, and
 *  the lens is above it: the picture shows the inside of the box and nothing over its walls */
export function boxed(c: V3, b: {f: V3; r: V3; u: V3}, fov: number, aspect: number, box: Rect & {top: number}, m = 0.25): boolean {
  if (c.y <= box.top) return false
  const tv = Math.tan(rad(fov) / 2), th = tv * aspect
  for (const [sx, sy] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1], [0, 0]] as const) {
    const dx = b.f.x + b.r.x * sx * th + b.u.x * sy * tv, dy = b.f.y + b.r.y * sx * th + b.u.y * sy * tv, dz = b.f.z + b.r.z * sx * th + b.u.z * sy * tv
    if (dy >= -1e-6) return false
    const t = (box.top - c.y) / dy, x = c.x + dx * t, z = c.z + dz * t
    if (x < box.x0 - m || x > box.x1 + m || z < box.z0 - m || z > box.z1 + m) return false
  }
  return true
}

const inKeep = (k: Rect, x: number, z: number) => x >= k.x0 - 1e-6 && x <= k.x1 + 1e-6 && z >= k.z0 - 1e-6 && z <= k.z1 + 1e-6

/** how far the lens may turn from the place's own way up the screen to compose a spot (degrees): a glide, never a flip */
export const YAW_SWING = [0, -12, 12, -24, 24, -34, 34, -45, 45] as const

/**
 * The frame. Every candidate (pitch × turn × distance × where he stands on the screen) is scored: the gentlest pitch,
 * the turn nearest the one it already has (so walking about a room is a glide), the distance nearest a room across, and
 * him on the lower third. The cheapest candidate that holds everything from inside `keep` wins; if none does, the cheapest
 * that holds him.
 */
export function solveFrame(i: FrameIn & {/** the yaw the lens has now (hysteresis) */ prevYaw?: number | null}): Frame & {yaw: number} {
  const safe = i.safe ?? safeFor(i.aspect), phone = i.aspect < 1
  const chest: V3 = {x: i.hero.x, y: i.floorY + i.tall * 0.62, z: i.hero.z}
  const pts = framePoints(i), heroPts = pts.slice(0, 2)
  const dPref = phone ? DPREF.phone : DPREF.desk
  const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const prev = i.prevYaw ?? i.yaw
  let best: (Frame & {yaw: number}) | null = null, bestCost = Infinity, hold: (Frame & {yaw: number}) | null = null, holdCost = Infinity
  // a wider lens is allowed where the room is too small to hold both from inside it (a small cost)
  for (const [fov, fovCost] of [[i.fov, 0], [i.fov + 8, 0.35]] as const) { const tv = Math.tan(rad(fov) / 2), th = tv * i.aspect
  for (const sw of YAW_SWING) {
    const yaw = i.yaw + rad(sw), yawCost = Math.abs(sw) * 0.012 + Math.abs(wrapA(yaw - prev)) * 180 / Math.PI * 0.03
    for (const pitch of PITCHES) {
      const b = basis(yaw, pitch), pitchCost = (pitch - PITCHES[0]) * 0.05
      // where he goes across the screen: away from the thing, so the two of them share it
      const side = i.target ? (i.target.x - i.hero.x) * b.r.x + (i.target.z - i.hero.z) * b.r.z : 0, xPref = Math.abs(side) < 0.3 ? 0 : side > 0 ? -0.2 : 0.2
      for (let d = 2.6; d <= DMAX + 1e-9; d += 0.4) {
        const dCost = Math.abs(d - dPref) * (d < dPref ? 0.5 : 0.18)
        for (const yh of [-0.34, -0.24, -0.44, -0.12]) for (const xh of [0, -0.2, 0.2, -0.38, 0.38]) {
          const cost = fovCost + yawCost + pitchCost + dCost + Math.abs(yh + 0.34) * 1.2 + Math.abs(xh - xPref) * 0.8
          if (cost >= bestCost && cost >= holdCost) continue
          const sx = -xh * d * th, sy = -yh * d * tv
          const c = {x: chest.x - b.f.x * d + b.r.x * sx + b.u.x * sy, y: chest.y - b.f.y * d + b.r.y * sx + b.u.y * sy, z: chest.z - b.f.z * d + b.r.z * sx + b.u.z * sy}
          if (!inKeep(i.keep, c.x, c.z) || (i.box && !boxed(c, b, fov, i.aspect, i.box))) continue
          const f = {x: c.x, y: c.y, z: c.z, lx: c.x + b.f.x * d, ly: c.y + b.f.y * d, lz: c.z + b.f.z * d, fov, pitch, d, ok: true, yaw}
          if (cost < bestCost && holds(pts, c, b, fov, i.aspect, safe)) { best = f; bestCost = cost }
          else if (cost < holdCost && holds(heroPts, c, b, fov, i.aspect, safe)) { hold = {...f, ok: false}; holdCost = cost }
        }
      }
    }
  }
  }
  if (best) return best
  if (hold) return hold
  // the last word: straight over him from the keep's nearest point, looking at him
  const b = basis(i.yaw, STEEPEST), cx = Math.min(i.keep.x1, Math.max(i.keep.x0, chest.x - b.f.x * 4)), cz = Math.min(i.keep.z1, Math.max(i.keep.z0, chest.z - b.f.z * 4))
  return {x: cx, y: chest.y + 4.5, z: cz, lx: chest.x, ly: chest.y, lz: chest.z, fov: i.fov, pitch: STEEPEST, d: 4, ok: false, yaw: i.yaw}
}

/* ───────────── the flat ───────────── */


/** the things in the flat a picture should hold with him: what he can use and what he is sent to */
export type HomeAim = {id: string; x: number; z: number; h: number}
export function homeAims(p: HomePlan): HomeAim[] {
  const th = (id: string) => p.things.find(t => t.id === id)
  const mid = (id: string, h?: number): HomeAim[] => { const t = th(id); return t ? [{id, x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2, h: h ?? t.h}] : [] }
  const sc = doorScarfAt(p)
  return [
    ...mid('bed'), {id: 'drawer', x: p.spots.cupboard.x, z: (th('cupboard')?.z0 ?? p.spots.cupboard.z - 0.5) + 0.25, h: 2.0}, ...mid('tv', 1.15), ...mid('table'), ...mid('sideboard', 1.2),
    ...mid('desk'),
    {id: 'door', x: sc.x, z: sc.z, h: 2.0},
  ]
}
/** a bounded room id for any point of the flat (the threshold counts as the hall) */
const roomOf = (p: HomePlan, x: number, z: number) => roomAt(p, x, z) ?? (x > p.wallX - 0.5 ? 'hall' : null)

/**
 * What the picture holds with him, in this order: the step he is sent to (when it is in the flat), the one who is talking
 * to him or waiting for him in the same room (Dad), then the nearest thing he can use within three metres in his room,
 * then nothing (the room itself is the subject).
 */
export function homeFocus(p: HomePlan, hero: {x: number; z: number}, step: {x: number; z: number} | null, people: {x: number; z: number; h?: number}[] = []): (V3 & {h: number}) | null {
  const room = roomOf(p, hero.x, hero.z)
  if (step && roomOf(p, step.x, step.z) && Math.hypot(step.x - hero.x, step.z - hero.z) < 7) return {x: step.x, y: p.y, z: step.z, h: 1.2}
  for (const q of people) if (room && roomOf(p, q.x, q.z) === room && Math.hypot(q.x - hero.x, q.z - hero.z) < 6) return {x: q.x, y: p.y, z: q.z, h: q.h ?? 1.8}
  let best: HomeAim | null = null, bd = 3.2
  for (const a of homeAims(p)) { const d = Math.hypot(a.x - hero.x, a.z - hero.z); if (d < bd && (roomOf(p, a.x, a.z) === room || a.id === 'door' || d < 1.6)) { bd = d; best = a } }
  return best ? {x: best.x, y: p.y, z: best.z, h: best.h} : null
}

/** the flat's one way up the screen: from over the street side and the kitchen end, toward his room and the back wall */
export const HOME_YAW = -135 * Math.PI / 180
/** where the lens may stand: the flat's footprint, a hand in from its outer walls (it films from over the cut walls) */
export const homeFrameKeep = (p: HomePlan): Rect => ({x0: p.rooms.living.x0 + 0.3, x1: p.wallX - 0.15, z0: p.rooms.room.z0 + 0.3, z1: p.rooms.kitchen.z1 - 0.2})
/** the flat's box: its outer walls and its ceiling's height */
export const homeBox = (p: HomePlan): Rect & {top: number} => ({x0: p.rooms.living.x0, x1: p.wallX, z0: p.rooms.room.z0, z1: p.rooms.kitchen.z1, top: p.y + p.ceiling})
/** the interior lens of the flat for where he stands */
export function homeFrame(p: HomePlan, hero: {x: number; z: number}, tall: number, aspect: number, target: (V3 & {h?: number}) | null, prevYaw: number | null = null, fov = 50): Frame & {yaw: number} {
  return solveFrame({hero, tall, floorY: p.y, target, aspect, keep: homeFrameKeep(p), yaw: HOME_YAW, fov: aspect < 1 ? fov + 8 : fov, prevYaw})
}
