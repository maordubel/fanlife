/**
 * LIFE · the acts in the street — which acts are played in the world (the physical ones), and the one door the host
 * uses for all of them. The hands' acts (a radio dial, coins on a sill, a sticker packet) stay close-ups on the card.
 * The ids, the flags and the determinism are the card versions': the story reads the same keys either way.
 */
import type {ActId} from '../story/script/types'
import {CARRY_DEF} from './carry'
import {CHANT_DEF} from './chant'
import {KICK_DEF} from './kick'
import {ROPE_DEF} from './rope'
import {RUN_DEF} from './run'
import {clamp, fxAlive, type Act3dDef, type Act3dState, type Anchor, type ArenaCam, type ArenaFrame, type Kind, type L3} from './types'

export * from './types'

/** keyed by the act's id as the script opens it (a path's act may be a registry id outside `ActId`, as four-journeys is) */
const DEFS: Readonly<Record<string, Act3dDef>> = {
  'penalty-wall': KICK_DEF as unknown as Act3dDef, 'tile-flick': KICK_DEF as unknown as Act3dDef, 'first-touch': KICK_DEF as unknown as Act3dDef,
  'street-football': KICK_DEF as unknown as Act3dDef,
  'shirt-rescue': CARRY_DEF as unknown as Act3dDef,
  'last-bus': RUN_DEF as unknown as Act3dDef, 'four-journeys': RUN_DEF as unknown as Act3dDef,
  'banner-crew': ROPE_DEF as unknown as Act3dDef,
  'terrace-echo': CHANT_DEF as unknown as Act3dDef,
}
export const IN_WORLD: readonly ActId[] = Object.keys(DEFS) as ActId[]
export const isInWorld = (id: string): id is ActId => id in DEFS
export const def3d = (id: string): Act3dDef => DEFS[id]!

export function newAct3d(id: ActId, o: {seed: number; level?: number; mode?: string; v?: string}): Act3dState {
  return def3d(id).start({act: id, seed: o.seed, level: clamp(o.level ?? 0, 0, 2), mode: o.mode, v: o.v})
}

/** the act's lens, the bodies and the props, for the renderer (`rush-render/acts/arena.ts`) */
/**
 * The act's lens for a glass whose visible part is centred at `center` (0..1 of the glass; the act shell's stub covers
 * the bottom of a phone and the end side of a desktop): the lens turns so what the act frames sits in the middle of
 * what can be seen. The touch is projected through this same lens.
 */
export function lensOf(s: Act3dState, aspect: number, center: {x: number; y: number} = {x: 0.5, y: 0.5}): ArenaCam {
  const c = def3d(s.act).cam(s, aspect)
  const fu = c.look.u - c.at.u, fy = c.look.y - c.at.y, fv = c.look.v - c.at.v, dist = Math.hypot(fu, fy, fv) || 1
  const th = Math.tan((c.fov * Math.PI) / 360), hu = Math.hypot(fu, fv) || 1
  // the glass's right (level) and an up that is near enough for a small turn
  const r = {u: fv / hu, v: -fu / hu}, dx = (center.x - 0.5) * 2 * th * aspect * dist, dy = (center.y - 0.5) * 2 * th * dist
  return {...c, look: {u: c.look.u - r.u * dx, y: c.look.y + dy, v: c.look.v - r.v * dx}}
}

export function frameOf(s: Act3dState, anchor: Anchor, o: {aspect: number; still: boolean; entry: {k: number; from: L3} | null; shake: {u: number; y: number}; center?: {x: number; y: number}}): ArenaFrame {
  const d = def3d(s.act), cam = lensOf(s, o.aspect, o.center), hero = d.hero(s)
  // the entry: he walks from where he stood to his mark while the camera glides to the framing (nothing loads)
  const e = o.entry, k = e ? e.k * e.k * (3 - 2 * e.k) : 1
  const heroNow = e && k < 1 ? {...hero, at: {u: e.from.u + (hero.at.u - e.from.u) * k, y: hero.at.y, v: e.from.v + (hero.at.v - e.from.v) * k}, face: Math.atan2(-(hero.at.u - e.from.u), hero.at.v - e.from.v || 1e-3), pose: {speed: e.k < 1 ? 1.6 : 0}} : hero
  const shaken: ArenaCam = {...cam, at: {u: cam.at.u + o.shake.u, y: cam.at.y + o.shake.y, v: cam.at.v}, rate: e && e.k < 1 ? 2.6 : cam.rate}
  return {act: s.act, anchor, cam: shaken, hero: heroNow, cast: d.cast(s), scene: d.scene(s), fx: fxAlive(s), t: s.t, still: o.still}
}

/* ─────────── where an act is played ─────────── */

/** the street as the anchor needs it (`HOOD` + the crossings of this hood) */
export type StreetShape = {half: number; walk: number; gateZ: number; top: number; crossings: readonly number[]; sideW: number; /** what stands in the street (the bus, the kiosk): the act and its lens keep clear of them */ blocks?: readonly {x0: number; x1: number; z0: number; z1: number}[]}
/** metres an act needs: the wall acts look at the houses across from a spot in the road; the runs need the length of the pavement */
const NEED: Record<Kind, number> = {kick: 12, carry: 22, run: 84, rope: 6, chant: 9, spray: 4}

/**
 * Where the act's local frame goes. The wall acts (kick, rope, chant) stand in the road facing the nearer row of houses,
 * so the chalk wall is the house front; the carry and the run go up the pavement of his side, `+u` toward the road. A
 * spot off the main street (a room, the school, the stand) plays the act on the main street nearest it. Never on a
 * crossing (the traffic).
 */
export function anchorFor(kind: Kind, at: {x: number; z: number}, st: StreetShape): Anchor {
  const side = at.x < 0 ? -1 : 1, z0 = clamp(at.z, st.gateZ + 30, st.top - 4), lo = st.gateZ + 25
  if (kind === 'carry' || kind === 'run') {
    // +u (the lanes, the bus) must point at the road: the left pavement runs up the street, the right one down it;
    // when his side has no room that way, the act is played on the other pavement
    const need = NEED[kind], room = (sd: number) => (sd < 0 ? z0 - need > lo : z0 + need < st.top)
    const sd = room(side) ? side : -side
    let z = sd < 0 ? clamp(z0, lo + need, st.top) : clamp(z0, lo, st.top - need)
    // the carry keeps off the crossings (a stack of crates and the traffic): it starts past the crossing in its way
    if (kind === 'carry') for (let k = 0; k < 3; k++) for (const c of st.crossings) { const a = sd < 0 ? z - need : z, b = sd < 0 ? z : z + need; if (c + st.sideW > a && c - st.sideW < b) z = sd < 0 ? c - st.sideW - 1 : c + st.sideW + 1 }
    return {x: sd * (st.half + (st.walk - st.half) / 2), z, yaw: sd < 0 ? Math.PI : 0}
  }
  // facing the houses on his side: the act's wall (its own brick face) stands just off their fronts, never at a crossing
  const dist = kind === 'kick' ? 7.5 : kind === 'rope' ? 3.6 : kind === 'spray' ? SPRAY3.wallV : 8
  const x = side * (st.walk - 0.6) - side * dist
  // the act and its lens stand in the road between his wall and 9 m back from it: never at a crossing, never with the
  // parked bus or the kiosk inside that (playtest r5: the first kick at the pitch was filmed from inside the bus).
  // The nearest such stretch of his street, toward the town first.
  const lo2 = Math.min(side * st.walk, x - side * 9), hi2 = Math.max(side * st.walk, x - side * 9), M = 3.5
  const ok = (z: number) => st.crossings.every(c => Math.abs(z - c) >= st.sideW + 6) && !(st.blocks ?? []).some(q => q.x1 > lo2 && q.x0 < hi2 && q.z1 > z - M && q.z0 < z + M)
  let z = z0
  for (let d = 0; d <= 80; d += 0.5) { const c = [z0 + d, z0 - d].find(v => v <= st.top - 4 && v >= lo && ok(v)); if (c !== undefined) { z = c; break } }
  return {x, z, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2}
}

/**
 * The real district (owner's screenshot 18.12.2026: "the mini-games don't work" — the yard opened on an empty dark
 * picture): the straight street's numbers above put the act hundreds of metres from him, in the void. In a district the
 * act is staged where he stands, turned to the way with the most open ground in front (the street he is on, first).
 * `open` is the sim's own ground test (a footprint, a trunk or the void is never open).
 */
export function anchorInCity(kind: Kind, at: {x: number; z: number}, open: (x: number, z: number) => boolean, streetYaw: number | null): Anchor {
  const need = Math.min(NEED[kind], 24), dirs: number[] = []
  const base = streetYaw ?? 0
  for (let k = 0; k < 16; k++) dirs.push(base + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 8)
  let best = {yaw: base, score: -1}
  for (const yaw of dirs) {
    let score = 0
    for (let v = 1; v <= need; v += 1) for (const u of [-2, 0, 2]) { const x = at.x + Math.sin(yaw) * v - Math.cos(yaw) * u, z = at.z + Math.cos(yaw) * v + Math.sin(yaw) * u; if (open(x, z)) score++ }
    if (score > best.score) best = {yaw, score}
  }
  return {x: at.x, z: at.z, yaw: best.yaw}
}

/** a local point in the world (the renderer and the host use the same turn: +v along the yaw, +u to the glass's right) */
export const toWorld = (a: Anchor, p: {u: number; v: number}): {x: number; z: number} => ({x: a.x + Math.sin(a.yaw) * p.v - Math.cos(a.yaw) * p.u, z: a.z + Math.cos(a.yaw) * p.v + Math.sin(a.yaw) * p.u})
/** a world point in the act's frame */
export const toLocal = (a: Anchor, p: {x: number; z: number}): {u: number; v: number} => { const dx = p.x - a.x, dz = p.z - a.z; return {u: -Math.cos(a.yaw) * dx + Math.sin(a.yaw) * dz, v: Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz} }

/* ─────────── the wall (spray.ts) in the street ─────────── */

/** the piece on the wall: in front of him, at his reach; the lens over his shoulder, close enough to read the paint */
export const SPRAY3 = {wallV: 1.9, piece: {u: 0, y: 1.45, w: 2.4, h: 1.5}} as const
export const sprayPlane = {n: {u: 0, y: 0, v: 1}, d: SPRAY3.wallV - 0.02} as const
export function sprayLens(aspect: number, center: {x: number; y: number} = {x: 0.5, y: 0.5}): ArenaCam {
  const tall = aspect < 1, c: ArenaCam = {at: {u: tall ? 0.55 : 0.9, y: tall ? 1.75 : 1.65, v: tall ? -2.5 : -1.7}, look: {u: 0, y: SPRAY3.piece.y, v: SPRAY3.wallV}, fov: tall ? 62 : 50, rate: 5}
  const fu = c.look.u - c.at.u, fy = c.look.y - c.at.y, fv = c.look.v - c.at.v, dist = Math.hypot(fu, fy, fv), th = Math.tan((c.fov * Math.PI) / 360), hu = Math.hypot(fu, fv) || 1
  const r = {u: fv / hu, v: -fu / hu}, dx = (center.x - 0.5) * 2 * th * aspect * dist, dy = (center.y - 0.5) * 2 * th * dist
  return {...c, look: {u: c.look.u - r.u * dx, y: c.look.y + dy, v: c.look.v - r.v * dx}}
}
/** a point on the wall → the spray game's cell (0..W, 0..H across the piece), or null off the piece */
export function sprayCell(p: L3 | null, cols: number, rows: number): {x: number; y: number} | null {
  if (!p) return null
  const {u, y, w, h} = SPRAY3.piece, x = ((p.u - (u - w / 2)) / w) * cols, yy = ((y + h / 2 - p.y) / h) * rows
  return x < -2 || x > cols + 2 || yy < -2 || yy > rows + 2 ? null : {x: clamp(x, 0, cols - 0.01), y: clamp(yy, 0, rows - 0.01)}
}
/** the wall's frame: the piece on the bricks, him at it with the can up where his finger sprays */
export function sprayFrame(o: {anchor: Anchor; aspect: number; center?: {x: number; y: number}; canvas: HTMLCanvasElement | null; aim: L3 | null; hiss: boolean; t: number; still: boolean; entry: {k: number; from: L3} | null}): ArenaFrame {
  const cam = sprayLens(o.aspect, o.center), hand = o.aim ? {u: o.aim.u * 0.55, y: clamp(o.aim.y, 0.9, 2.1), v: SPRAY3.wallV - 0.75} : {u: 0.25, y: 1.25, v: 0.45}
  const e = o.entry, k = e ? e.k * e.k * (3 - 2 * e.k) : 1, walking = !!e && k < 1
  const at = walking ? {u: e.from.u * (1 - k), y: 0, v: e.from.v * (1 - k)} : {u: 0, y: 0, v: 0}
  return {act: 'spray' as ActId, anchor: o.anchor, cam, hero: {at, face: walking ? Math.atan2(e.from.u, -e.from.v || 1e-3) : 0, pose: walking ? {speed: 1.6} : {speed: 0, reachR: hand, gesture: null, effort: o.hiss ? 0.5 : 0.2, mood: 'neutral'}}, cast: [],
    scene: {k: 'spray', wall: {v: SPRAY3.wallV, w: 6, h: 3.4}, piece: {...SPRAY3.piece}, canvas: o.canvas, aim: o.aim, hiss: o.hiss}, fx: [], t: o.t, still: o.still}
}
