/**
 * LIFE · the hood — THE WAY THROUGH THE FLAT. Between the counter, the kitchen table and the sofa there is one way for a
 * body, and no straight line knows it: his mother set off from her counter, came to the corner of the kitchen table and
 * stood there, three metres from the boy she had something to tell (30.12.2026). The floor is read as a small map of
 * steps from where one is going, and whoever walks goes down it. Pure; the map is kept until the place he goes to moves.
 */
import {homeWays, type HomePlan, roomAt} from '../places/home'
import {wayTo} from '../steer'

type P = {x: number; z: number}
const CELL = 0.2, AHEAD = 3
type Floor = {key: string; w: number; h: number; far: Float32Array}
const kept = new WeakMap<HomePlan, Floor[]>()

const bounds = (p: HomePlan) => { const r = Object.values(p.rooms); return {x0: Math.min(...r.map(q => q.x0)), z0: Math.min(...r.map(q => q.z0)), x1: Math.max(...r.map(q => q.x1)), z1: Math.max(...r.map(q => q.z1))} }
const doorway = (flat: HomePlan, at: P, to: P): P => wayTo({walk: Infinity, crossings: [], sideW: 0, rooms: homeWays(flat)}, at, to)

function floor(flat: HomePlan, open: (x: number, z: number) => boolean, to: P): Floor {
  const b = bounds(flat), w = Math.ceil((b.x1 - b.x0) / CELL), h = Math.ceil((b.z1 - b.z0) / CELL), i0 = Math.floor((to.x - b.x0) / CELL), j0 = Math.floor((to.z - b.z0) / CELL), key = `${i0}|${j0}`
  const all = kept.get(flat) ?? [], had = all.find(f => f.key === key); if (had) return had
  const free = new Uint8Array(w * h), far = new Float32Array(w * h).fill(Infinity)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = b.x0 + (i + 0.5) * CELL, z = b.z0 + (j + 0.5) * CELL; free[j * w + i] = roomAt(flat, x, z) !== null && open(x, z) ? 1 : 0 }
  let edge: number[] = [Math.max(0, Math.min(h - 1, j0)) * w + Math.max(0, Math.min(w - 1, i0))]; far[edge[0]!] = 0
  while (edge.length) { const next: number[] = []
    for (const c of edge) { const i = c % w, j = (c - i) / w
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const x = i + di, y = j + dj; if ((!di && !dj) || x < 0 || y < 0 || x >= w || y >= h) continue
        const n = y * w + x, d = far[c]! + (di && dj ? Math.SQRT2 : 1); if (!free[n] || d >= far[n]! - 1e-4) continue
        if (di && dj && (!free[j * w + x] || !free[y * w + i])) continue // (never over the corner of a thing)
        far[n] = d; next.push(n) } }
    edge = next }
  const made = {key, w, h, far}; kept.set(flat, [made, ...all].slice(0, 4)); return made
}

/** the next point to walk to on the way from `at` to `to`, when one of them is in the flat; null when no way leads there */
export function flatStep(flat: HomePlan, open: (x: number, z: number) => boolean, at: P, to: P): P | null {
  if (!roomAt(flat, at.x, at.z)) return doorway(flat, at, to)
  const inside = !!roomAt(flat, to.x, to.z), goal = inside ? to : {x: flat.wallX - 0.7, z: flat.door.z}
  if (!inside && at.x > flat.wallX - 1.5 && Math.abs(at.z - flat.door.z) < 0.6) return doorway(flat, at, to)
  const b = bounds(flat), f = floor(flat, open, goal); let i = Math.floor((at.x - b.x0) / CELL), j = Math.floor((at.z - b.z0) / CELL), seen = false
  for (let k = 0; k < AHEAD + 1; k++) { let best = i >= 0 && j >= 0 && i < f.w && j < f.h ? f.far[j * f.w + i]! : Infinity, bi = i, bj = j
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue; const d = f.far[y * f.w + x]!; if (d < best) { best = d; bi = x; bj = y } }
    if (best < Infinity) seen = true
    if (bi === i && bj === j) break
    // (as far ahead as the line to it is open: the way is walked in lines, not in steps of a board)
    const x = b.x0 + (bi + 0.5) * CELL, z = b.z0 + (bj + 0.5) * CELL; if (k > 0 && ![0.25, 0.5, 0.75].every(q => open(at.x + (x - at.x) * q, at.z + (z - at.z) * q))) break
    i = bi; j = bj }
  if (!seen) return null
  const p = {x: b.x0 + (i + 0.5) * CELL, z: b.z0 + (j + 0.5) * CELL}; return Math.hypot(goal.x - at.x, goal.z - at.z) < CELL * 2 || (p.x === at.x && p.z === at.z) ? goal : p
}
