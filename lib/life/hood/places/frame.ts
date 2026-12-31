/**
 * LIFE · the open world — ONE CAMERA INDOORS (owner, 7.12.2026 19:51: "make the home screens identical to the rest of the
 * screens, and the camera identical to the rest of the game"). The flat is filmed by the street's own follow camera — the
 * same rig (`chaseRig`: how far back, how high, how far to the side, where it looks, its lens), behind him over his
 * shoulder — with only what a room needs:
 *   · a spring arm (`armInFlat`): the arm shortens smoothly against the flat's walls, so the lens never stands in a wall
 *     or behind one; it lowers under the ceiling (`ceilingY`);
 *   · when he walks into a room, the lens turns softly toward what he is sent to there or can use (`homeFocus`), so the step
 *     is in the picture; the stick holds its frame while it is held (rule life-stick-follows-the-picture);
 *   · the HUD's bands (`HUD_SAFE`) are what the frame is checked against.
 * Pure: numbers only. `tests/life-hood-frame.test.ts` builds the rig in every room spot, faces the thing, and holds him
 * and the thing inside a real three.js frustum, clear of the HUD, with the lens outside every wall.
 */
import type {Rect} from './lens'
import {doorScarfAt, roomAt, type HomePlan} from './home'

export type V3 = {x: number; y: number; z: number}
/** how much of the screen the HUD covers at the top and the bottom (fractions of the height), by layout */
export type Safe = {top: number; bottom: number; side: number}
/**
 * The HUD's bands (measured off the 390 and 1366 shots of round 4): on an upright phone the masthead card (clock,
 * chapter, the job, heart) takes the top quarter, the stick, the ticket and the actions the bottom fifth; on a desk the
 * masthead the top fifth and the ticket and the action bar the bottom fifth.
 */
export const HUD_SAFE: Readonly<{phone: Safe; desk: Safe}> = {phone: {top: 0.26, bottom: 0.2, side: 0.04}, desk: {top: 0.19, bottom: 0.21, side: 0.03}}
export const safeFor = (aspect: number): Safe => aspect < 1 ? HUD_SAFE.phone : HUD_SAFE.desk

/** the street's follow camera (stage.ts reads it from here, indoors and out): behind him, over his right shoulder */
export type Rig = {back: number; high: number; side: number; ahead: number; lookY: number; fov: number}
export function chaseRig(dusk: boolean, child: boolean, speed = 0): Rig {
  return dusk
    // the street's rig (owner, 15.12.2026: "the game should look like GTA"): low and close behind him, a little over his
    // right shoulder, looking a few metres past him; it widens and drops back as he runs. The same rig in every space.
    ? {back: 4.3 + speed * 0.12, high: (child ? 1.85 : 2.2) + speed * 0.02, side: 0.55, ahead: 8, lookY: child ? 0.75 : 1.05, fov: 58 + Math.min(speed, 10) * 1.0}
    : {back: 3.1 + speed * 0.1, high: (child ? 1.55 : 1.85) + speed * 0.02, side: 0.75, ahead: 7, lookY: 1.45, fov: 54 + Math.min(speed, 10) * 1.2}
}
/** the rig in a room (owner, 15.12.2026: "entering a room from the street zooms in and holds closer to his back: a smaller
 *  world inside than the big one outside"): close behind him, at a grown man's eye, looking just past him */
export function roomRig(child: boolean, speed = 0): Rig {
  return {back: 2.25 + speed * 0.05, high: child ? 1.5 : 1.8, side: 0.2, ahead: 4.5, lookY: child ? 0.7 : 1.0, fov: 56 + Math.min(speed, 6) * 0.6}
}
/** between the street's rig and a room's, as he goes through the door (`k` 0 outside .. 1 inside, already eased) */
export function mixRig(a: Rig, b: Rig, k: number): Rig {
  const m = (x: number, y: number) => x + (y - x) * k
  return {back: m(a.back, b.back), high: m(a.high, b.high), side: m(a.side, b.side), ahead: m(a.ahead, b.ahead), lookY: m(a.lookY, b.lookY), fov: m(a.fov, b.fov)}
}
/** where the rig puts the lens and what it looks at, for him at `at` and the lens's yaw (atan2(x, z) of its direction) */
export function rigPose(at: {x: number; z: number}, yaw: number, r: Rig): {x: number; y: number; z: number; lx: number; ly: number; lz: number} {
  const fx = Math.sin(yaw), fz = Math.cos(yaw)
  return {x: at.x - fx * r.back - fz * r.side, y: r.high, z: at.z - fz * r.back + fx * r.side, lx: at.x + fx * r.ahead - fz * r.side * 0.4, ly: r.lookY, lz: at.z + fz * r.ahead + fx * r.side * 0.4}
}

/** where a world point lands on the screen of a lens at `c` looking at `l` (x, y in −1..1, z = depth) */
export function ndcAt(p: V3, c: V3, l: V3, fov: number, aspect: number): {x: number; y: number; z: number} {
  let fx = l.x - c.x, fy = l.y - c.y, fz = l.z - c.z; const n = Math.hypot(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n
  const rl = Math.hypot(fz, fx) || 1, rx = -fz / rl, rz = fx / rl, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy
  const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, z = dx * fx + dy * fy + dz * fz, tv = Math.tan(fov * Math.PI / 360), th = tv * aspect
  return {x: (dx * rx + dz * rz) / (z * th), y: (dx * ux + dy * uy + dz * uz) / (z * tv), z}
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

/* ───────────── the flat's walls and the spring arm ───────────── */

/** the flat's walls as thin rects, with the doorways left open (the front door, his room's door, the hall's way in) */
export function flatWalls(p: HomePlan): Rect[] {
  const R = p.rooms, T = 0.14, X1 = R.living.x0, xh = R.living.x1, z0 = R.room.z0, z1 = R.kitchen.z1, d = p.door.z
  const walls: Rect[] = [
    {x0: X1 - T, x1: X1, z0: z0 - T, z1: z1 + T}, {x0: X1, x1: p.wallX, z0: z0 - T, z1: z0}, {x0: X1, x1: p.wallX, z0: z1, z1: z1 + T},
    // the street wall either side of the front door, the hall's side walls, the rooms' wall onto the hall (open where the hall comes in)
    {x0: p.wallX - T, x1: p.wallX, z0: z0, z1: d - 0.6}, {x0: p.wallX - T, x1: p.wallX, z0: d + 0.6, z1: z1},
    {x0: xh, x1: p.wallX, z0: R.hall.z0 - T, z1: R.hall.z0}, {x0: xh, x1: p.wallX, z0: R.hall.z1, z1: R.hall.z1 + T},
    {x0: xh, x1: xh + T, z0: z0, z1: R.hall.z0}, {x0: xh, x1: xh + T, z0: R.hall.z1, z1: z1},
  ]
  for (const t of p.things) if (t.id.startsWith('wall')) walls.push({x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1})
  return walls
}
/** the height the lens may not rise above indoors: a hand under the ceiling */
export const ceilingY = (p: HomePlan) => p.y + p.ceiling - 0.25
/** how close the arm may come in (his chest to the lens) */
export const ARM_MIN = 0.9
/**
 * The spring arm: from his chest out toward where the rig wants the lens, it stops a hand short of the first wall it meets
 * (doorways are open: through a door the lens follows him), never under ARM_MIN, and never above the ceiling.
 * Returns the share of the arm kept (1: the whole arm) and the point.
 */
export function armInFlat(p: HomePlan, chest: V3, want: V3, walls = flatWalls(p), pad = 0.22): V3 & {k: number} {
  const dx = want.x - chest.x, dz = want.z - chest.z, len = Math.hypot(dx, dz) || 1e-6
  // (a hand's padding off every wall, except right at his chest: he may stand against one)
  let free = 0
  for (let s = 0.05; s <= len + 1e-9; s += 0.05) { const x = chest.x + dx * s / len, z = chest.z + dz * s / len, pd = s < 0.4 ? 0 : pad
    if (walls.some(w => x > w.x0 - pd && x < w.x1 + pd && z > w.z0 - pd && z < w.z1 + pd)) break
    free = s }
  const k = Math.min(1, free >= len - 1e-9 ? 1 : Math.max(Math.min(ARM_MIN, free), free - 0.05) / len)
  return {x: chest.x + dx * k, y: Math.min(ceilingY(p), chest.y + (want.y - chest.y) * Math.max(k, 0.6)), z: chest.z + dz * k, k}
}
/** is a point inside one of the flat's walls */
export const inWall = (p: HomePlan, x: number, z: number, walls = flatWalls(p)) => walls.some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1)
/** the yaw that faces him toward the thing (the soft turn when he walks into a room aims here) */
export const yawToward = (from: {x: number; z: number}, to: {x: number; z: number}) => Math.atan2(to.x - from.x, to.z - from.z)
/**
 * When the arm comes in, the lens keeps him where the street's rig puts him on the screen (lower left of the middle): it
 * aims as far off him, up and across, as the whole arm would have. Returns the point to look at.
 */
export function keepAim(c: V3, chest: V3, fullC: V3, fullL: V3): V3 {
  const yawOf = (a: V3, b: V3) => Math.atan2(b.x - a.x, b.z - a.z), pitchOf = (a: V3, b: V3) => Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z))
  const dyaw = yawOf(fullC, fullL) - yawOf(fullC, chest), dp = pitchOf(fullC, fullL) - pitchOf(fullC, chest)
  const yaw = yawOf(c, chest) + dyaw, pitch = pitchOf(c, chest) + dp
  return {x: c.x + Math.sin(yaw) * Math.cos(pitch) * 10, y: c.y + Math.sin(pitch) * 10, z: c.z + Math.cos(yaw) * Math.cos(pitch) * 10}
}

/**
 * THE LENS STAYS IN THE FLAT (owner, 31.12.2026: "I can see through walls, I am inside the home and I see outside"). Two ways a
 * wall was opened, both closed here: the lens stood in it or past it (his head at a wall, a step ahead of his body; the arm
 * easing in after a turn), or the near plane reached it (0.45 m, and more where furniture is cut).
 */
/** a point of the flat moved off its walls by `pad`: the lens of his own eyes. Doorways stay open; outside the flat it is left alone */
export function offWalls(p: HomePlan, at: {x: number; z: number}, him: {x: number; z: number}, pad = 0.16, walls = flatWalls(p)): {x: number; z: number} {
  const R = Object.values(p.rooms), x0 = Math.min(...R.map(r => r.x0)), z0 = Math.min(...R.map(r => r.z0)), z1 = Math.max(...R.map(r => r.z1))
  if (him.x > p.wallX) return {x: at.x, z: at.z}
  let x = Math.max(x0 + pad, at.x), z = Math.min(z1 - pad, Math.max(z0 + pad, at.z))
  for (const w of walls) { // out through the face he stands on
    if (!(x > w.x0 - pad && x < w.x1 + pad && z > w.z0 - pad && z < w.z1 + pad)) continue
    const alongX = w.x1 - w.x0 > w.z1 - w.z0
    if (alongX) z = him.z >= (w.z0 + w.z1) / 2 ? w.z1 + pad : w.z0 - pad; else x = him.x >= (w.x0 + w.x1) / 2 ? w.x1 + pad : w.x0 - pad
  }
  return {x, z}
}
/** how far the near plane may stand without opening a wall: the nearest wall the picture meets, measured along the view, across its whole width */
export function nearInFlat(p: HomePlan, c: {x: number; z: number}, dir: {x: number; z: number}, halfWidth: number, want: number, walls = flatWalls(p)): number {
  const yaw = Math.atan2(dir.x, dir.z); let near = want
  for (let i = -4; i <= 4; i++) { const off = (halfWidth * i) / 4, a = yaw + off, dx = Math.sin(a), dz = Math.cos(a), k = Math.cos(off)
    for (const w of walls) {
      const tx0 = (w.x0 - c.x) / dx, tx1 = (w.x1 - c.x) / dx, tz0 = (w.z0 - c.z) / dz, tz1 = (w.z1 - c.z) / dz
      const tin = Math.max(Math.min(tx0, tx1), Math.min(tz0, tz1)), tout = Math.min(Math.max(tx0, tx1), Math.max(tz0, tz1))
      if (tin > 0 && tin <= tout) near = Math.min(near, tin * k * 0.85) } }
  return Math.max(0.05, near)
}
