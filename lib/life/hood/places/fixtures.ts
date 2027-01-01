/**
 * LIFE · the open world — THE BIBLE'S PROPS IN THE PLACES THAT WERE ALREADY THERE (GOLD bible §18: home, kiosk, corner,
 * school, pitch, bus stop, hall, ground entrance, concourse, terrace — 89 props). "Each listed object is either
 * interactive with a specific affordance or deliberately ambient; no fake interaction icon": every one of them becomes a
 * spot in its own room, where he can use it. The game's own uses of a place (the radio at home, his desk, the swap wall,
 * the barrier) stay first: a fixture's spot is offered only where nothing richer already is.
 * Pure: numbers only, from the level's own plans.
 */
import {STAND} from './stand'
import {WAY} from './wayIn'
import {ROOMS, shapeOf, type VenueSpot} from './venue'
import type {Rect} from './lens'
import type {CourtPlan} from './court'
import type {HomePlan} from './home'

export type FixtureSpot = VenueSpot & {place: string; /** there to be seen, not used: the wall the stickers are on is not a thing beside them */ ambient?: true}
/** what he can use: never a door (it is walked through), never what is only there to be seen */
export const usable = (s: FixtureSpot): boolean => s.shape !== 'door' && !s.ambient
const AMBIENT: ReadonlySet<string> = new Set(['corner.sticker-wall.01'])

/** spread a room's props round the inside of its rect (back wall, then the sides), a step in from the walls */
export function spread(place: string, room: string, q: Rect, m = 0.6): FixtureSpot[] {
  const r = ROOMS.find(x => x.place === place && x.room === room); if (!r) return []
  const n = r.props.length, back = Math.ceil(n / 2), rest = n - back, cx = (q.x0 + q.x1) / 2
  const pts: {x: number; z: number}[] = []
  for (let i = 0; i < back; i++) pts.push({x: q.x0 + m + ((q.x1 - q.x0 - 2 * m) * (i + 0.5)) / back, z: q.z0 + m})
  for (let i = 0; i < rest; i++) pts.push({x: i % 2 ? q.x1 - m : q.x0 + m, z: q.z0 + m + ((q.z1 - q.z0 - 2 * m) * (Math.floor(i / 2) + 1)) / (Math.ceil(rest / 2) + 1)})
  return r.props.map((p, i) => ({id: p.id, object: p.object, purpose: p.purpose, room: r.room, shape: shapeOf(p.object), x: Math.min(q.x1 - 0.3, Math.max(q.x0 + 0.3, pts[i]?.x ?? cx)), z: Math.min(q.z1 - 0.3, Math.max(q.z0 + 0.3, pts[i]?.z ?? q.z0 + m)), r: 0.9, place, ...(AMBIENT.has(p.id) ? {ambient: true as const} : {})}))
}

/**
 * Where he stands for each thing of the flat: before the very piece it is drawn on (rule life-a-thing-is-where-it-is-drawn).
 * They were strung along the back wall by their place in the list, so the fridge's note opened by the stove and the sofa
 * two metres from the sofa. There is one radio and one wardrobe in this flat: theirs is the place of the game's own use, which
 * answers first, so the same thing never does two things.
 */
export function homeAt(p: Pick<HomePlan, 'rooms' | 'things' | 'spots'>): Record<string, {x: number; z: number}> {
  const T = (id: string): Rect => p.things.find(t => t.id === id)!
  const {living: L, hall: H, room: B, kitchen: K} = p.rooms, mx = (r: Rect) => (r.x0 + r.x1) / 2, mz = (r: Rect) => (r.z0 + r.z1) / 2, dz = mz(H)
  const kt = T('kitchen-table'), fr = T('fridge'), st = T('stove'), tb = T('table'), sf = T('sofa'), tv = T('tv'), bd = T('bed'), dk = T('desk'), cb = T('cupboard')
  return {
    'home.kitchen.01': p.spots.radio, 'home.kitchen.02': {x: kt.x1 + 0.5, z: kt.z0 - 0.15}, 'home.kitchen.03': {x: tb.x0 - 0.45, z: mz(tb) + 0.2}, 'home.kitchen.04': {x: L.x0 + 0.5, z: K.z0 + 0.15},
    'home.kitchen.05': {x: K.x1 - 0.6, z: fr.z0 - 0.75}, 'home.kitchen.06': {x: fr.x0 - 0.5, z: mz(fr) + 0.05}, 'home.kitchen.07': {x: st.x1 + 0.45, z: mz(K) - 0.55}, 'home.kitchen.08': {x: mx(kt) + 0.1, z: kt.z0 - 0.45},
    'home.kitchen.09': {x: kt.x0 - 0.45, z: mz(kt) + 0.1}, 'home.kitchen.10': {x: kt.x0 - 0.5, z: kt.z1 + 0.3},
    'home.child-bedroom.01': p.spots.bed, 'home.child-bedroom.02': {x: dk.x1 + 0.5, z: dk.z1 - 0.05}, 'home.child-bedroom.03': p.spots.cupboard, 'home.child-bedroom.04': {x: bd.x1 - 0.55, z: bd.z1 + 0.4},
    'home.child-bedroom.05': {x: dk.x1 + 0.45, z: dk.z0 + 0.05}, 'home.child-bedroom.06': {x: B.x1 - 0.8, z: B.z0 + 2.25}, 'home.child-bedroom.07': {x: cb.x0 - 0.45, z: cb.z1 + 0.35}, 'home.child-bedroom.08': {x: B.x0 + 0.5, z: bd.z1 + 0.42},
    'home.living-room.01': {x: mx(tv), z: tv.z1 + 0.6}, 'home.living-room.02': {x: sf.x1 + 0.45, z: mz(sf) + 0.3}, 'home.living-room.03': {x: L.x0 + 3.0, z: L.z0 + 0.85}, 'home.living-room.04': {x: H.x0 + 0.5, z: dz + 0.45},
    'home.living-room.05': {x: L.x0 + 3.95, z: L.z0 + 0.6}, 'home.living-room.06': {x: H.x0 + 0.2, z: dz},
    'home.entrance.01': {x: H.x0 + 1.2, z: H.z0 + 0.5}, 'home.entrance.02': {x: H.x1 - 0.6, z: dz + 0.3}, 'home.entrance.03': {x: H.x0 + 1.35, z: H.z1 - 0.5}, 'home.entrance.04': {x: H.x1 - 0.35, z: dz}, 'home.entrance.05': {x: H.x1 - 0.5, z: H.z0 + 0.55},
  }
}

export type FixtureInput = {
  home?: Pick<HomePlan, 'rooms' | 'things' | 'spots'>
  kiosk: {x: number; z: number}; corner: {x: number; z: number}
  yard?: {yard: Rect; rooms: {class: Rect}}; court?: Pick<CourtPlan, 'centre' | 'lines' | 'benches' | 'tap'>
  bus: {x: number; z: number}; hall?: {court: Rect}
  gateZ: number; stand?: {tunnel: Rect; walkway: Rect}
}
const box = (x: number, z: number, w: number, d: number): Rect => ({x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2})

export function fixtures(o: FixtureInput): FixtureSpot[] {
  const out: FixtureSpot[] = []
  if (o.home) { const at = homeAt(o.home); out.push(...[...spread('home', 'Kitchen', o.home.rooms.kitchen), ...spread('home', 'Child bedroom', o.home.rooms.room), ...spread('home', 'Living room', o.home.rooms.living), ...spread('home', 'Entrance', o.home.rooms.hall, 0.35)].map(s => ({...s, ...(at[s.id] ?? {})}))) }
  out.push(...spread('kiosk', 'Counter', box(o.kiosk.x + 2.6, o.kiosk.z, 3.2, 4.2)))
  out.push(...spread('corner', 'Sticker wall', box(o.corner.x - 1.2, o.corner.z, 3.6, 4.4)))
  if (o.yard) out.push(...spread('school', 'Classroom', o.yard.rooms.class), ...spread('school', 'Yard', o.yard.yard))
  // the court's things are where they are drawn (look/court.ts): the ball in the circle, the goal, the bench, the tap (they were spots on bare asphalt)
  if (o.court) { const c = o.court, mid = (b: Rect) => ({x: (b.x0 + b.x1) / 2, z: b.z0 - 0.35}), at: Record<string, {x: number; z: number}> = {
    ball: {x: c.centre.x, z: c.lines.z0 + 1.2}, goals: {x: c.lines.x0 + 0.7, z: c.centre.z}, cones: {x: c.lines.x1 - 1.6, z: c.lines.z1 - 1.2}, 'bib rack': mid(c.benches[1]!), bench: mid(c.benches[0]!), 'water bottle': {x: c.tap.x, z: c.tap.z + 0.5}}
    out.push(...spread('pitch', 'Court', c.lines, 1.0).map(s => ({...s, ...(at[s.object] ?? {})}))) }
  out.push(...spread('bus', 'Stop', box(o.bus.x, o.bus.z, 3.2, 5)))
  if (o.hall) out.push(...spread('hall', 'Community hall', o.hall.court, 1.0))
  out.push(...spread('ground', 'Entrance', box(0, o.gateZ + 4, 9, 4)))
  if (o.stand) out.push(...spread('concourse', 'Tunnel and concourse', {...o.stand.tunnel, z0: o.stand.tunnel.z0 + STAND.tunnel - WAY.t0 + 0.4} /* before the turnstile: nothing to stop for on the stairs */, 0.5), ...spread('terrace', 'Stand', o.stand.walkway, 0.8))
  return out
}

/** the fixture within reach where he stands */
export function fixtureUse(list: readonly FixtureSpot[], x: number, z: number): FixtureSpot | null {
  let best: FixtureSpot | null = null, bd = Infinity
  for (const s of list) { if (!usable(s)) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < s.r && d < bd) { best = s; bd = d } }
  return best
}
