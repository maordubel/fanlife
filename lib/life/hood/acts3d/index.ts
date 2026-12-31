/**
 * LIFE · the acts in the street — which acts are played in the world (the physical ones), and the one door the host
 * uses for all of them. The hands' acts (a radio dial, coins on a sill, a sticker packet) stay close-ups on the card.
 * The ids, the flags and the determinism are the card versions': the story reads the same keys either way.
 */
import type {ActId} from '../story/script/types'
import {CARRY_DEF} from './carry'
import {CAPO_DEF, CAPO_LEAD} from './capo'
import {STALL_DEF, STALL_SHIFT} from './stall'
import {SWAP_DEF, SWAP_WALL} from './swap'
import {BALL_BACK, TOSS_DEF} from './ballback'
import {PAW_DEF, SHELTER_SHIFT} from './shelter'
import {DADS_HAND, HAND_DEF} from './hand'
import {CAB_DEF, ONE_TAXI} from './cab'
import {HOLD_RESULT, MARK_DEF} from './mark'
import {ON_SHOULDERS, UP_DEF} from './shoulders'
import {DRIVE_DAD, RIDE_DEF} from './drive'
import {BUS_DEF, BUS_LIST} from './bus'
import {CHANT_DEF} from './chant'
import {CLOTH_DEF, CLOTH_ROLL} from './cloth'
import {CONVOY_DEF, CONVOY_RIDE} from './convoy'
import {FRISK_DEF, GATE_FLARE} from './frisk'
import {KICK_DEF} from './kick'
import {RALLY_DEF} from './rally'
import {CAPS_DEF} from './caps'
import {MOVES_DEF} from './moves'
import {MARCH_DEF, MARCH_WALK} from './march'
import {MOSAIC_DEF, MOSAIC_RAISE} from './mosaic'
import {PRESS_DEF, PRESS_NIGHT} from './press'
import {ROPE_DEF} from './rope'
import {ROOF_DEF, ROOF_RUN} from './roof'
import {RUN_DEF} from './run'
import {ALLEY_RUN, RAID_SLIP, SNEAK_DEF, STOREROOM} from './sneak'
import {DERBY_EVE, WAKE_DEF} from './wake'
import {leaned, tense} from './entry'
import {PLUGS} from './plugs'
import {clamp, fxAlive, type Act3dDef, type Act3dState, type Anchor, type ArenaCam, type ArenaFrame, type Kind, type L3} from './types'

export * from './types'

/** the act knows the glass it is on from its first picture, not from the first touch: a phone on its side opened in an upright phone's lens and jumped under the finger */
export const shaped = <T extends Act3dState>(s: T, aspect: number): T => { if (aspect > 0 && 'aspect' in s) (s as T & {aspect: number}).aspect = aspect; return s }
/** keyed by the act's id as the script opens it (a path's act may be a registry id outside `ActId`, as four-journeys is) */
const DEFS: Readonly<Record<string, Act3dDef>> = {
  'penalty-wall': RALLY_DEF as unknown as Act3dDef, 'tile-flick': CAPS_DEF as unknown as Act3dDef, 'first-touch': MOVES_DEF as unknown as Act3dDef,
  'street-football': KICK_DEF as unknown as Act3dDef,
  'shirt-rescue': CARRY_DEF as unknown as Act3dDef,
  'last-bus': RUN_DEF as unknown as Act3dDef, 'four-journeys': RUN_DEF as unknown as Act3dDef,
  'banner-crew': ROPE_DEF as unknown as Act3dDef,
  'terrace-echo': CHANT_DEF as unknown as Act3dDef,
  [GATE_FLARE]: FRISK_DEF as unknown as Act3dDef,
  [ALLEY_RUN]: SNEAK_DEF as unknown as Act3dDef, [RAID_SLIP]: SNEAK_DEF as unknown as Act3dDef, [STOREROOM]: SNEAK_DEF as unknown as Act3dDef,
  [CONVOY_RIDE]: CONVOY_DEF as unknown as Act3dDef, [MARCH_WALK]: MARCH_DEF as unknown as Act3dDef, [DERBY_EVE]: WAKE_DEF as unknown as Act3dDef,
  [CLOTH_ROLL]: CLOTH_DEF as unknown as Act3dDef, [MOSAIC_RAISE]: MOSAIC_DEF as unknown as Act3dDef, [PRESS_NIGHT]: PRESS_DEF as unknown as Act3dDef, [CAPO_LEAD]: CAPO_DEF as unknown as Act3dDef,
  [STALL_SHIFT]: STALL_DEF as unknown as Act3dDef, [SWAP_WALL]: SWAP_DEF as unknown as Act3dDef, [BALL_BACK]: TOSS_DEF as unknown as Act3dDef, [SHELTER_SHIFT]: PAW_DEF as unknown as Act3dDef,
  [DADS_HAND]: HAND_DEF as unknown as Act3dDef, [ONE_TAXI]: CAB_DEF as unknown as Act3dDef, [HOLD_RESULT]: MARK_DEF as unknown as Act3dDef,
  [ON_SHOULDERS]: UP_DEF as unknown as Act3dDef, [DRIVE_DAD]: RIDE_DEF as unknown as Act3dDef, [BUS_LIST]: BUS_DEF as unknown as Act3dDef,
  [ROOF_RUN]: ROOF_DEF as unknown as Act3dDef,
  // every act written as one file (plug.ts)
  ...Object.fromEntries(PLUGS.map(p => [p.id, p.def])),
}
export const IN_WORLD: readonly ActId[] = Object.keys(DEFS) as ActId[]
/** one act id, two things: the brown envelope under the board is opened as a packet is, but nobody in it is a sticker. Those versions stay the card they were */
const STAYS_A_CARD: Readonly<Record<string, readonly string[]>> = {'packet-open': ['envelope']}
export const isInWorld = (id: string, v?: string): id is ActId => id in DEFS && !(v !== undefined && STAYS_A_CARD[id]?.includes(v))
export const def3d = (id: string): Act3dDef => DEFS[id]!

export function newAct3d(id: ActId, o: {seed: number; level?: number; mode?: string; v?: string; coast?: boolean; again?: boolean; times?: number; best?: number; still?: boolean}): Act3dState {
  return def3d(id).start({...o, act: id, level: clamp(o.level ?? 0, 0, 2)})
}

/** the act's lens, the bodies and the props, for the renderer (`rush-render/acts/arena.ts`) */
/**
 * The act's lens for a glass whose visible part is centred at `center` (0..1 of the glass; the act shell's stub covers
 * the bottom of a phone and the end side of a desktop): the lens turns so what the act frames sits in the middle of
 * what can be seen. The touch is projected through this same lens.
 */
export function lensOf(s: Act3dState, aspect: number, center: {x: number; y: number} = {x: 0.5, y: 0.5}): ArenaCam {
  return framed(def3d(s.act).cam(s, aspect), aspect, center)
}
/** the lens as he plays: it leans in when the moment is tight (entry.ts), and stands still wherever a finger is aiming */
export function lensNow(s: Act3dState, aspect: number, center: {x: number; y: number} = {x: 0.5, y: 0.5}, still = false): ArenaCam {
  const d = def3d(s.act), at = steady(s, still), c = d.cam(at, aspect)
  return framed(still || d.plane(s) ? c : leaned(c, tense(s, d.meter(s)), s.t), aspect, center)
}
/** the same turn for any lens (the act's own, a film's shot) */
export function framed(c: ArenaCam, aspect: number, center: {x: number; y: number} = {x: 0.5, y: 0.5}): ArenaCam {
  const fu = c.look.u - c.at.u, fy = c.look.y - c.at.y, fv = c.look.v - c.at.v, dist = Math.hypot(fu, fy, fv) || 1
  const th = Math.tan((c.fov * Math.PI) / 360), hu = Math.hypot(fu, fv) || 1
  // the glass's right (level) and an up that is near enough for a small turn
  const r = {u: fv / hu, v: -fu / hu}, dx = (center.x - 0.5) * 2 * th * aspect * dist, dy = (center.y - 0.5) * 2 * th * dist
  return {...c, look: {u: c.look.u - r.u * dx, y: c.look.y + dy, v: c.look.v - r.v * dx}}
}

/** with less motion the roof's lens neither flickers with the lightning nor widens with the run (the picture and what is laid over it use the same one) */
export const steady = (s: Act3dState, still: boolean): Act3dState => (still && s.kind === 'roof' ? {...s, strikes: [], speed: 0} as Act3dState : s)
/** the games where he hides whose he is: a hidden scarf over an open shirt hides nothing (`<act>/<variant>`) */
const UNKNOWN: ReadonlySet<string> = new Set(['straight-face/bus', 'through-crowd/against'])
export const goesUnknown = (s: Act3dState): boolean => UNKNOWN.has(`${s.act}/${(s as {v?: string}).v ?? ''}`)

export function frameOf(s: Act3dState, anchor: Anchor, o: {aspect: number; still: boolean; entry: {k: number; from: L3} | null; shake: {u: number; y: number}; center?: {x: number; y: number}; /** the film's lens while one is on (film.ts), and the place's sound */ film?: ArenaCam | null; /** seconds into the entry film, while it is on */ filmT?: number; air?: ArenaFrame['air']; hold?: ArenaFrame['hold']}): ArenaFrame {
  const d = def3d(s.act), cam = lensNow(s, o.aspect, o.center, o.still), inFilm = !!o.film && o.filmT !== undefined, hero = d.hero(s, inFilm)
  // the entry: he walks from where he stood to his mark while the camera glides to the framing (nothing loads)
  // (a place of its own is cut to, not walked to: there he is already at his mark, or on his saddle)
  // (nor does he walk in beside a stack that is already in his arms)
  const e = setOf(d.kind) || d.kind === 'carry' ? null : o.entry, k = e ? e.k * e.k * (3 - 2 * e.k) : 1
  const heroNow = e && k < 1 ? {...hero, at: {u: e.from.u + (hero.at.u - e.from.u) * k, y: hero.at.y, v: e.from.v + (hero.at.v - e.from.v) * k}, face: Math.atan2(-(hero.at.u - e.from.u), hero.at.v - e.from.v || 1e-3), pose: {speed: e.k < 1 ? 1.6 : 0}} : hero
  const shaken: ArenaCam = {...cam, at: {u: cam.at.u + o.shake.u, y: cam.at.y + o.shake.y, v: cam.at.v}, rate: e && e.k < 1 ? 2.6 : cam.rate}, lens = o.film ? framed(o.film, o.aspect, o.center) : shaken
  return {act: s.act, anchor, cam: lens, air: o.air ?? null, hero: heroNow, ...(goesUnknown(s) ? {plain: true} : {}), cast: d.cast(s, inFilm), scene: d.scene(s), fx: fxAlive(s), t: s.t, ...(o.film && o.filmT !== undefined ? {filmT: o.filmT} : {}), ...(s.done && (o.film || o.still) && o.filmT === undefined ? {last: true as const} : {}), still: o.still, ...(o.hold ? {hold: o.hold} : {}), ...(d.clock ? {clock: d.clock(s)} : {})}
}

/* ─────────── where an act is played ─────────── */

/**
 * The acts of the end are played at the end: a terrace of its own (built in Blender, `rush-render/acts/set.ts`), out
 * past the city where nothing else stands. The picture is cut there and back, as a film cuts.
 */
/** the ultras' own sets (`rush-render/acts/ultras.ts`) stand in the same empty place: an alley, a storeroom, a road, a hotel */
const OWN_SET: ReadonlySet<Kind> = new Set<Kind>(['sneak', 'convoy', 'march', 'wake', 'cloth', 'mosaic', 'press', 'capo', 'stall', 'swap', 'toss', 'paw', 'hand', 'cab', 'mark', 'up', 'ride', 'bus', 'rally', 'caps', 'moves', 'roof', ...PLUGS.map(p => p.kind)])
export const TERRACE_AT: Anchor = {x: 900, z: 0, yaw: 0}
/** the card names the mission's place only where the act is played there: a kitchen, a road or an alley of its own is told by the film's own line */
export const placeSaid = (kind: Kind): boolean => !OWN_SET.has(kind)
export const setOf = (kind: Kind): Anchor | null => (kind === 'chant' || kind === 'rope' || kind === 'frisk' || OWN_SET.has(kind) ? TERRACE_AT : null)


/** a stretch of a way he can walk, in the world */
export type Way = {ax: number; az: number; bx: number; bz: number}
/** what an act needs open in the district: metres in front, half the lane, the lens's room behind him, and how far off it may be staged */
const LANE: Record<Kind, {need: number; half: number; back: number; reach: number}> = {
  kick: {need: 11, half: 2.6, back: 4.5, reach: 60}, carry: {need: 22, half: 2, back: 4.5, reach: 60}, run: {need: 82, half: 2.4, back: 4.5, reach: 160},
  rope: {need: 6, half: 2, back: 4, reach: 40}, chant: {need: 9, half: 2, back: 4, reach: 40}, spray: {need: 4, half: 1.6, back: 2.5, reach: 40}, frisk: {need: 9, half: 2, back: 4, reach: 40},
  sneak: {need: 9, half: 2, back: 4, reach: 40}, convoy: {need: 9, half: 2, back: 4, reach: 40}, march: {need: 9, half: 2, back: 4, reach: 40}, wake: {need: 9, half: 2, back: 4, reach: 40},
  cloth: {need: 9, half: 2, back: 4, reach: 40}, mosaic: {need: 9, half: 2, back: 4, reach: 40}, press: {need: 9, half: 2, back: 4, reach: 40}, capo: {need: 9, half: 2, back: 4, reach: 40},
  stall: {need: 9, half: 2, back: 4, reach: 40}, swap: {need: 9, half: 2, back: 4, reach: 40}, toss: {need: 9, half: 2, back: 4, reach: 40}, paw: {need: 9, half: 2, back: 4, reach: 40},
  hand: {need: 9, half: 2, back: 4, reach: 40}, cab: {need: 9, half: 2, back: 4, reach: 40}, mark: {need: 9, half: 2, back: 4, reach: 40},
  throng: {need: 9, half: 2, back: 4, reach: 40}, hush: {need: 9, half: 2, back: 4, reach: 40}, level: {need: 9, half: 2, back: 4, reach: 40}, turn: {need: 9, half: 2, back: 4, reach: 40}, panes: {need: 9, half: 2, back: 4, reach: 40}, face: {need: 9, half: 2, back: 4, reach: 40}, flight: {need: 9, half: 2, back: 4, reach: 40}, square: {need: 9, half: 2, back: 4, reach: 40}, aerial: {need: 9, half: 2, back: 4, reach: 40}, wind: {need: 9, half: 2, back: 4, reach: 40}, lift: {need: 9, half: 2, back: 4, reach: 40}, papers: {need: 9, half: 2, back: 4, reach: 40}, fogged: {need: 9, half: 2, back: 4, reach: 40}, colours: {need: 9, half: 2, back: 4, reach: 40}, ear: {need: 9, half: 2, back: 4, reach: 40}, patch: {need: 9, half: 2, back: 4, reach: 40}, stack: {need: 9, half: 2, back: 4, reach: 40}, wash: {need: 9, half: 2, back: 4, reach: 40}, tin: {need: 9, half: 2, back: 4, reach: 40}, packet: {need: 9, half: 2, back: 4, reach: 40}, drawer: {need: 9, half: 2, back: 4, reach: 40}, free: {need: 9, half: 2, back: 4, reach: 40}, post: {need: 9, half: 2, back: 4, reach: 40}, ring: {need: 9, half: 2, back: 4, reach: 40}, lines: {need: 9, half: 2, back: 4, reach: 40},
  up: {need: 9, half: 2, back: 4, reach: 40}, ride: {need: 9, half: 2, back: 4, reach: 40}, bus: {need: 9, half: 2, back: 4, reach: 40}, rally: {need: 9, half: 2, back: 4, reach: 40}, caps: {need: 9, half: 2, back: 4, reach: 40}, moves: {need: 9, half: 2, back: 4, reach: 40}, roof: {need: 9, half: 2, back: 4, reach: 40},
}
/** the street as the anchor needs it (`HOOD` + the crossings of this hood) */
export type StreetShape = {half: number; walk: number; gateZ: number; top: number; crossings: readonly number[]; sideW: number; /** what stands in the street (the bus, the kiosk): the act and its lens keep clear of them */ blocks?: readonly {x0: number; x1: number; z0: number; z1: number}[]}
/** metres an act needs: the wall acts look at the houses across from a spot in the road; the runs need the length of the pavement */
const NEED: Record<Kind, number> = {kick: 12, carry: 22, run: 84, rope: 6, chant: 9, spray: 4, frisk: 9, sneak: 9, convoy: 9, march: 9, wake: 9, cloth: 9, mosaic: 9, press: 9, capo: 9, stall: 9, swap: 9, toss: 9, paw: 9, hand: 9, cab: 9, mark: 9, up: 9, ride: 9, bus: 9, rally: 9, caps: 9, moves: 9, roof: 9, throng: 9, hush: 9, level: 9, turn: 9, panes: 9, face: 9, flight: 9, square: 9, aerial: 9, wind: 9, lift: 9, papers: 9, fogged: 9, colours: 9, ear: 9, patch: 9, stack: 9, wash: 9, tin: 9, packet: 9, drawer: 9, free: 9, post: 9, ring: 9, lines: 9}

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

/** how near a street must be to be taken before the open ground he stands on, metres */
const NEAR_WAY = 24
/**
 * The real district (owner's screenshot 18.12.2026: "the mini-games don't work" — the yard opened on an empty dark
 * picture): the straight street's numbers above put the act hundreds of metres from him, in the void. In a district the
 * act is staged where he stands when the ground there is open far enough, and otherwise at the nearest mark, on the
 * streets round him first, where it is (the playtest's shots, 23.12.2026: the yard's goal behind a house front, the run
 * through the houses).
 * `open` is the sim's own ground test (a footprint, a trunk or the void is never open).
 */
export function anchorInCity(kind: Kind, at: {x: number; z: number}, open: (x: number, z: number) => boolean, streetYaw: number | null, ways: readonly Way[] = []): Anchor {
  const {need, half, back, reach} = LANE[kind], lane = [-3, -2, -1, 0, 1, 2, 3].map(k => (half * k) / 3)
  const free = (x: number, z: number, yaw: number, v: number) => { const s = Math.sin(yaw), c = Math.cos(yaw); for (const u of lane) if (!open(x + s * v - c * u, z + c * v + s * u)) return false; return true }
  // the metres open in front of a mark, up to the act's need; a wall inside the lens's own room behind him takes them all
  const clear = (x: number, z: number, yaw: number) => { for (let v = -back; v < 0.1; v += 0.5) if (!free(x, z, yaw, v)) return 0; let v = 0; while (v < need && free(x, z, yaw, v + 1)) v++; return v }
  const turns = (base: number) => Array.from({length: 16}, (_, k) => base + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI) / 8)
  const marks: {x: number; z: number; d: number; yaws: number[]}[] = [{x: at.x, z: at.z, d: 0, yaws: turns(streetYaw ?? 0)}]
  for (let r = 3; r <= Math.min(reach, 24); r += 3) for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; marks.push({x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r, d: r, yaws: turns(streetYaw ?? 0)}) }
  for (const w of ways) { const L = Math.hypot(w.bx - w.ax, w.bz - w.az), yaw = Math.atan2(w.bx - w.ax, w.bz - w.az), n = Math.max(1, Math.ceil(L / 6))
    for (let k = 0; k <= n; k++) { const x = w.ax + ((w.bx - w.ax) * k) / n, z = w.az + ((w.bz - w.az) * k) / n, d = Math.hypot(x - at.x, z - at.z); if (d <= reach) marks.push({x, z, d, yaws: [yaw, yaw + Math.PI]}) } }
  marks.sort((a, b) => a.d - b.d)
  // the nearest mark with the whole way open; failing one, the longest way there is, a near one before a far one
  let best = {x: at.x, z: at.z, yaw: streetYaw ?? 0, score: -Infinity}
  // a run is run along a street: a mark on a way before any open square (it went through a building site's pillars, 23.12.2026)
  // but only a way near him: open ground at his feet comes before a street round the block (41 m from the Athens court, 25.12.2026)
  if (kind === 'run' || kind === 'carry') { const rank = (m: {d: number; yaws: number[]}) => (m.yaws.length > 2 ? 1 : m.d <= NEAR_WAY ? 0 : 2); marks.sort((a, b) => rank(a) - rank(b) || a.d - b.d) }
  for (const m of marks) for (const yaw of m.yaws) {
    const n = clear(m.x, m.z, yaw); if (n >= need) return {x: m.x, z: m.z, yaw}
    const score = n - m.d * 0.15; if (score > best.score) best = {x: m.x, z: m.z, yaw, score}
  }
  return {x: best.x, z: best.z, yaw: best.yaw}
}

/** the ground an act and its lens need to themselves, in its own metres (a parked car stood between him and the goal) */
const STAGE: Record<Kind, {u: number; v0: number; v1: number}> = {kick: {u: 4.6, v0: -6, v1: 11.5}, carry: {u: 3.2, v0: -7, v1: 25}, run: {u: 5.4, v0: -7, v1: 80}, rope: {u: 4, v0: -6, v1: 7}, chant: {u: 4, v0: -6, v1: 10}, spray: {u: 3, v0: -5, v1: 4}, frisk: {u: 4, v0: -6, v1: 10}, sneak: {u: 4, v0: -6, v1: 10}, convoy: {u: 4, v0: -6, v1: 10}, march: {u: 4, v0: -6, v1: 10}, wake: {u: 4, v0: -6, v1: 10}, cloth: {u: 4, v0: -5, v1: 10}, mosaic: {u: 4, v0: -8, v1: 10}, press: {u: 4, v0: -5, v1: 10}, capo: {u: 4, v0: -5, v1: 10}, stall: {u: 6, v0: -5, v1: 10}, swap: {u: 4, v0: -5, v1: 10}, toss: {u: 4, v0: -5, v1: 12}, paw: {u: 4, v0: -5, v1: 10}, hand: {u: 4, v0: -5, v1: 12}, cab: {u: 4, v0: -5, v1: 10}, mark: {u: 5, v0: -11, v1: 14}, up: {u: 5, v0: -5, v1: 24}, ride: {u: 6, v0: -6, v1: 60}, bus: {u: 8, v0: -6, v1: 10}, rally: {u: 8, v0: -6, v1: 10}, caps: {u: 8, v0: -6, v1: 10}, moves: {u: 8, v0: -6, v1: 10}, roof: {u: 6, v0: -6, v1: 54}, throng: {u: 4, v0: -6, v1: 10}, hush: {u: 4, v0: -6, v1: 10}, level: {u: 4, v0: -6, v1: 10}, turn: {u: 4, v0: -6, v1: 10}, panes: {u: 4, v0: -6, v1: 10}, face: {u: 4, v0: -6, v1: 10}, flight: {u: 4, v0: -6, v1: 10}, square: {u: 4, v0: -6, v1: 10}, aerial: {u: 4, v0: -6, v1: 10}, wind: {u: 4, v0: -6, v1: 10}, lift: {u: 4, v0: -6, v1: 10}, papers: {u: 4, v0: -6, v1: 10}, fogged: {u: 4, v0: -6, v1: 10}, colours: {u: 4, v0: -6, v1: 10}, ear: {u: 7, v0: -5, v1: 13}, patch: {u: 4, v0: -6, v1: 8}, stack: {u: 4, v0: -6, v1: 8}, wash: {u: 4, v0: -6, v1: 8}, tin: {u: 4, v0: -6, v1: 8}, packet: {u: 4, v0: -6, v1: 8}, drawer: {u: 4, v0: -6, v1: 8}, free: {u: 4, v0: -6, v1: 8}, post: {u: 4, v0: -6, v1: 8}, ring: {u: 4, v0: -6, v1: 8}, lines: {u: 4, v0: -6, v1: 8}}
export const onStage = (kind: Kind, p: {u: number; v: number}): boolean => { const g = STAGE[kind]; return Math.abs(p.u) < g.u && p.v > g.v0 && p.v < g.v1 }

/** a local point in the world (the renderer and the host use the same turn: +v along the yaw, +u to the glass's right) */
/** where a game leaves him in the city: where he stopped, for one played in the street; for one with a set of its own, out past the city, nowhere (null: he is back where he stood when it was asked) */
export const endsAt = (kind: Kind, a: Anchor, at: {u: number; v: number}): {x: number; z: number} | null => (setOf(kind) ? null : toWorld(a, at))
export const toWorld = (a: Anchor, p: {u: number; v: number}): {x: number; z: number} => ({x: a.x + Math.sin(a.yaw) * p.v - Math.cos(a.yaw) * p.u, z: a.z + Math.cos(a.yaw) * p.v + Math.sin(a.yaw) * p.u})
/** a world point in the act's frame */
export const toLocal = (a: Anchor, p: {x: number; z: number}): {u: number; v: number} => { const dx = p.x - a.x, dz = p.z - a.z; return {u: -Math.cos(a.yaw) * dx + Math.sin(a.yaw) * dz, v: Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz} }

/* ─────────── the wall (spray.ts) in the street ─────────── */

/** the piece on the wall: in front of him, at his reach; the lens over his shoulder, close enough to read the paint */
export const SPRAY3 = {wallV: 1.9, /** how near he stands to it, and how far to the side of his own paint (his head hid a third of the piece) */ near: 0.92, side: 0.44, walk: 1.3, piece: {u: 0, y: 1.45, w: 2.4, h: 1.5}} as const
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
/** the other way: a cell of the piece → where it is on the wall */
export const sprayPoint = (c: {x: number; y: number}, cols: number, rows: number): L3 => { const {u, y, w, h} = SPRAY3.piece; return {u: u - w / 2 + (c.x / cols) * w, y: y + h / 2 - (c.y / rows) * h, v: sprayPlane.d} }
/** the wall's frame: the piece on the bricks, him at it with the can up where his finger sprays */
export function sprayFrame(o: {anchor: Anchor; aspect: number; center?: {x: number; y: number}; canvas: HTMLCanvasElement | null; aim: L3 | null; hiss: boolean; ink: string; /** where he stands along the wall, how fast he goes along it, how hard the can is shaken (0..1) */ stand: number; speed: number; rattle: number; t: number; still: boolean; entry: {k: number; from: L3} | null}): ArenaFrame {
  const cam = sprayLens(o.aspect, o.center), u0 = o.stand, hand = o.aim ? {u: u0 + 0.2 + clamp((o.aim.u - u0 - 0.2) * 0.8, -0.3, 0.4), y: clamp(o.aim.y - 0.04, 0.9, 1.95), v: SPRAY3.wallV - 0.52} : {u: u0 + 0.27, y: 1.16 + (o.still ? 0 : 0.09 * o.rattle * Math.sin(o.t * 34)), v: SPRAY3.near + 0.32}
  const e = o.entry, k = e ? e.k * e.k * (3 - 2 * e.k) : 1, walking = !!e && k < 1
  const at = walking ? {u: e.from.u * (1 - k) + u0 * k, y: 0, v: e.from.v * (1 - k) + SPRAY3.near * k} : {u: u0, y: 0, v: SPRAY3.near}
  return {act: 'spray' as ActId, anchor: o.anchor, cam, hero: {at, face: walking ? Math.atan2(e.from.u, -e.from.v || 1e-3) : 0, pose: walking ? {speed: 1.6} : {speed: o.speed, reachR: hand, grip: 0.85, gesture: null, effort: o.hiss ? 0.5 : 0.2, mood: 'neutral'}}, cast: [],
    scene: {k: 'spray', wall: {v: SPRAY3.wallV, w: 6, h: 3.4}, piece: {...SPRAY3.piece}, canvas: o.canvas, aim: o.aim, hiss: o.hiss, ink: o.ink}, fx: [], t: o.t, still: o.still}
}
