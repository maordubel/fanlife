/**
 * LIFE · the open world — THE TWO SHOPS (GOLD bible §17 club_store / fanlife_store, §18 their five rooms and 28 props
 * each, §21 two stores one engine; references GOLD_REF_03 club store, GOLD_REF_04/05 FAN LIFE store). He walks in off the
 * pavement with his own body: no screen opens in place of the shop. The bible's rooms are laid out as one interior:
 *
 *   street ── entrance & window (door, two window stands, sign, bench) ── the shirt and accessory floor (shirt wall,
 *   centre table, scarf rail, cap shelf, mirror, price tags) ── the back: heritage corner │ checkout counter │ fitting room
 *
 * Every prop of the bible is a SPOT he can use (its bible id is kept), and every solid prop is a block he walks round.
 * The FAN LIFE store is there from the first day to the last (owner, 13.12.2026); the club shop is the club's own.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/shop.ts` builds it.
 */
import {READY} from '@/lib/life/hood/ready'
import {followLens, type FollowLens, type Offset, type Rect} from './lens'
import {SET, SET_AT, SET_RAILS, SET_SLOTS, SET_STOCK, SET_THINGS, setFrame, type SetSlot, type SetStock} from './shopSet'

export type ShopId = 'club' | 'fanlife'
export type ShopRoom = 'entrance' | 'floor' | 'heritage' | 'counter' | 'fitting'
export type ShopUse =
  | 'window' | 'door' | 'display' | 'sign' | 'bench'
  | 'rack' | 'hanger' | 'table' | 'scarves' | 'caps' | 'mirror' | 'price' | 'case'
  | 'fit-mirror' | 'hook' | 'fit-bench' | 'curtain' | 'return'
  | 'register' | 'bag' | 'terminal' | 'receipt' | 'tray'
  | 'frame' | 'tickets' | 'model' | 'album' | 'label'
export type ShopSpot = {id: string; use: ShopUse; room: ShopRoom; x: number; z: number; r: number}
export type ShopThing = Rect & {id: string; kind: 'rack' | 'table' | 'rail' | 'shelf' | 'case' | 'counter' | 'stand' | 'bench' | 'booth' | 'plinth' | 'mirror'; h: number}
export type ShopPlan = {
  id: ShopId
  /** the whole footprint: no side-street row is built inside it */ lot: Rect
  /** the front wall on the side street, the way in and the two windows either side of it */ frontZ: number; door: {x: number; z: number; w: number}
  /** +1: the shop runs away from the street toward +z; −1 toward −z */ dir: 1 | -1
  rooms: Record<ShopRoom, Rect>
  /** where he may walk */ floor: Rect[]
  things: ShopThing[]
  spots: ShopSpot[]
  /** the shirt wall's hooks, in order along the wall (the renderer hangs a shirt on each) */ hooks: {x: number; z: number; face: number}[]
  /** the two window stands and the display stand by the door */ stands: {x: number; z: number; face: number}[]
  /** where the clerk works: at the new-arrivals table near the entrance, folding stock, on its far side so the way in stays clear (GOLD §21) */ clerk: {x: number; z: number; face: number; work: {x: number; z: number; y: number}}
  /** the older fan of the heritage corner (GOLD §18, §19 "touches fabric, recognizes verified item"): at the ticket case, a hand on the glass */ elder: {x: number; z: number; face: number; work: {x: number; z: number; y: number}}
  ceiling: number
  y: number
  /** the FAN LIFE store: the Blender set stands here (look/shopSet.ts), turned to run in from the front */ set?: {x: number; turn: number}
  /** where he can walk and the lens may go: the set's own walls, inside the lot */ inner?: Rect
  /** where the shop's customers browse (the characters stand there; clear of the lanes' middles) */ browse?: {x: number; z: number; face: number}[]
  /** the full rails, piles and shelves behind the slots, and the rails' bars (the same goods again: shopSet.ts) */ stock?: {places: (Omit<SetStock, 'y'> & {y: number; world: {x: number; z: number}})[]; bars: {x: number; y: number; z0: number; z1: number}[]}
  /** the goods' places, world metres (hood/shopSlots.ts reads them; at most 44) */ slots?: (Omit<SetSlot, 'stand'> & {stand: {x: number; z: number}})[]
}

/** the bible's footprints (§18): entrance 5×4, floor 9×7, fitting 3×3, counter 5×3, heritage 5×4 — one interior 13 × 15 m */
export const SHOP = {wide: 13, deep: 15, entrance: 4, floor: 7, back: 4, ceiling: 3.4, y: 0.16, door: 1.8} as const
/** the bible's 28 prop ids per store, by the use each one has */
const PROPS: readonly [string, ShopUse, ShopRoom][] = [
  ['entrance-and-window.01', 'window', 'entrance'], ['entrance-and-window.02', 'door', 'entrance'], ['entrance-and-window.03', 'display', 'entrance'], ['entrance-and-window.04', 'sign', 'entrance'], ['entrance-and-window.05', 'bench', 'entrance'],
  ['shirt-and-accessory-floor.01', 'rack', 'floor'], ['shirt-and-accessory-floor.02', 'hanger', 'floor'], ['shirt-and-accessory-floor.03', 'table', 'floor'], ['shirt-and-accessory-floor.04', 'scarves', 'floor'],
  ['shirt-and-accessory-floor.05', 'caps', 'floor'], ['shirt-and-accessory-floor.06', 'mirror', 'floor'], ['shirt-and-accessory-floor.07', 'price', 'floor'], ['shirt-and-accessory-floor.08', 'case', 'floor'],
  ['fitting-room.01', 'fit-mirror', 'fitting'], ['fitting-room.02', 'hook', 'fitting'], ['fitting-room.03', 'fit-bench', 'fitting'], ['fitting-room.04', 'curtain', 'fitting'], ['fitting-room.05', 'return', 'fitting'],
  ['checkout-counter.01', 'register', 'counter'], ['checkout-counter.02', 'bag', 'counter'], ['checkout-counter.03', 'terminal', 'counter'], ['checkout-counter.04', 'receipt', 'counter'], ['checkout-counter.05', 'tray', 'counter'],
  ['heritage-corner.01', 'frame', 'heritage'], ['heritage-corner.02', 'tickets', 'heritage'], ['heritage-corner.03', 'model', 'heritage'], ['heritage-corner.04', 'album', 'heritage'], ['heritage-corner.05', 'label', 'heritage'],
]
export const SHOP_PROP_IDS = (id: ShopId): string[] => PROPS.map(([p]) => `${id === 'club' ? 'club_store' : 'fanlife_store'}.${p}`)

/**
 * `x0` is the near edge of the lot along the side street (the frontage runs x0 … x0 + 13), `frontZ` the line of its
 * front wall on the pavement, `dir` which way it runs from the street.
 */
export function shopPlan(id: ShopId, x0: number, frontZ: number, dir: 1 | -1): ShopPlan {
  const {wide: W, deep: D, entrance: E, floor: F} = SHOP
  // the bible's rooms in the shop's own frame (u along the front, v in from the street), then into the street's frame
  const R = (u0: number, u1: number, v0: number, v1: number): Rect => { const za = frontZ + dir * v0, zb = frontZ + dir * v1; return {x0: x0 + u0, x1: x0 + u1, z0: Math.min(za, zb), z1: Math.max(za, zb)} }
  const P = (u: number, v: number) => ({x: x0 + u, z: frontZ + dir * v})
  const inward = dir > 0 ? 0 : Math.PI, outward = dir > 0 ? Math.PI : 0
  const rooms: Record<ShopRoom, Rect> = {
    entrance: R(0.2, W - 0.2, 0.2, E), floor: R(0.2, W - 0.2, E, E + F),
    heritage: R(0.2, 5, E + F, D - 0.2), counter: R(5, 10, E + F, D - 0.2), fitting: R(10, W - 0.2, E + F, D - 0.2),
  }
  const T = (tid: string, kind: ShopThing['kind'], u0: number, u1: number, v0: number, v1: number, h: number): ShopThing => ({...R(u0, u1, v0, v1), id: tid, kind, h})
  // Keep the approach clear on the scarf side. Move the worker and pickup with the island.
  const island = id === 'fanlife' ? 4.85 : 5.25
  const things: ShopThing[] = [
    // the window: two stands behind the glass either side of the door, a bench inside the glass on the right
    T('stand-l', 'stand', 1.2, 2.4, 0.35, 1.1, 1.7), T('stand-r', 'stand', 10.6, 11.8, 0.35, 1.1, 1.7), T('bench', 'bench', 9.2, 11.6, 2.6, 3.1, 0.45),
    // the display stand by the door: one shirt on its own
    T('display', 'stand', 3.6, 4.4, 2.2, 3.0, 1.6),
    // the floor: the shirt wall along the left, the centre table, the scarf rail, the cap shelf on the right wall, the mirror
    T('rack', 'rack', 0.2, 0.75, E + 0.4, E + F - 0.4, 2.2), T('table', 'table', island - 1.4, island + 1.4, E + 2.2, E + 3.6, 0.85), T('scarves', 'rail', 8.6, 9.0, E + 1.0, E + 4.6, 1.8),
    T('caps', 'shelf', W - 0.65, W - 0.2, E + 0.6, E + 3.6, 1.9), T('mirror', 'mirror', W - 0.35, W - 0.2, E + 4.4, E + 5.8, 1.9), T('case', 'case', 2.2, 3.6, E + 4.6, E + 6.2, 1.1),
    // the back: the heritage corner's case and model, the counter, the fitting room's booth (open toward the floor)
    T('ticket-case', 'case', 0.6, 3.2, D - 1.0, D - 0.3, 1.05), T('model', 'plinth', 3.4, 4.6, E + F + 1.2, E + F + 2.4, 0.9),
    T('counter', 'counter', 5.6, 9.4, E + F + 1.3, E + F + 2.1, 1.05),
    T('fit-seat', 'bench', 12, 12.6, 11.8, 13, .47),
    T('booth-w', 'booth', 10.0, 10.15, E + F + 0.6, D - 0.2, 2.2), T('booth-back', 'booth', 10.0, W - 0.2, D - 0.35, D - 0.2, 2.2),
    // the walls' own fittings (rule life-visual-target §4; the room's Blender kit, scripts/life/blender/rooms/shop.py): the
    // shelves of folded shirts either side of the way in, the ball shelf between the mirror and the booth
    // (only when that kit is drawn: he must never stop against a shelf nobody sees)
    ...(READY.shop ? [T('piles-l', 'shelf', 0.16, 0.56, 1.3, 3.9, 2.2), T('piles-r', 'shelf', W - 0.56, W - 0.16, 1.3, 4.2, 2.2), T('balls', 'shelf', W - 0.5, W - 0.16, 9.95, 11.45, 2.2)] : []),
  ]
  const at: Record<ShopUse, [number, number]> = {
    window: [1.8, 1.6], door: [5.6, 0.5], display: [4.0, 3.5], sign: [7.4, 1.0], bench: [10.4, 2.2],
    rack: [1.4, E + 2.0], hanger: [1.4, E + 4.6], table: [island, E + 1.6], scarves: [8.1, E + 2.8], caps: [W - 1.2, E + 2.0], mirror: [W - 1.0, E + 5.1], price: [1.4, E + 3.3], case: [2.9, E + 4.0],
    'fit-mirror': [11.5, D - 0.8], hook: [11.95, E + F + 2.45], 'fit-bench': [11.5, E + F + 1.4], curtain: [10.7, E + F + 0.3], return: [12.4, E + F - 0.4],
    register: [7.5, E + F + 0.8], bag: [6.3, E + F + 0.8], terminal: [8.7, E + F + 0.8], receipt: [7.0, E + F + 0.5], tray: [9.4, E + F + 0.5],
    frame: [1.2, D - 1.6], tickets: [1.9, D - 1.6], model: [4.0, E + F + 0.7], album: [3.0, D - 1.6], label: [2.4, E + F + 1.0],
  }
  const radius = (u: ShopUse) => u === 'door' || u === 'sign' || u === 'window' ? 1.4 : u === 'rack' || u === 'hanger' || u === 'price' ? 1.1 : 0.9
  const spots: ShopSpot[] = PROPS.map(([pid, use, room]) => { const [u, v] = at[use]; return {id: `${id === 'club' ? 'club_store' : 'fanlife_store'}.${pid}`, use, room, ...P(u, v), r: radius(use)} })
  // the shirt wall: two rows of hooks along the left wall, the shirts facing into the shop
  const hooks: ShopPlan['hooks'] = []
  for (let k = 0; k < 8; k++) hooks.push({...P(0.8, E + 0.7 + k * 0.72), face: Math.PI / 2})
  const stands = [{...P(1.8, 0.7), face: outward}, {...P(11.2, 0.7), face: outward}, {...P(4.0, 2.6), face: inward}]
  const lot = R(0, W, 0, D)
  const floor: Rect[] = [R(SHOP.wide / 2 - 1.25 - SHOP.door / 2, SHOP.wide / 2 - 1.25 + SHOP.door / 2, -0.8, 0.4), R(0.2, W - 0.2, 0.2, D - 0.2)]
  const plan: ShopPlan = {id, lot, frontZ, door: {...P(5.25, 0), w: SHOP.door}, dir, rooms, floor, things, spots, hooks, stands, clerk: {...P(island, E + 4.05), face: outward, work: {...P(island, E + 3.25), y: SHOP.y + 0.9}}, elder: (() => { const at = P(3.9, D - 0.95), work = P(3.05, D - 0.65); return {...at, face: Math.atan2(work.x - at.x, work.z - at.z), work: {...work, y: SHOP.y + 1.05}} })(), ceiling: SHOP.ceiling, y: SHOP.y}
  return READY.shop && id === 'fanlife' ? onSet(plan, x0, frontZ, dir) : plan
}

/**
 * The FAN LIFE store laid out as its Blender set (places/shopSet.ts, scripts/life/blender/rooms/shop_set.py): a narrow
 * shop 6.6 × 11 m inside the lot, its door on the plan's door. Every bible prop keeps its id and use, moved to where the
 * set has it; the fixtures he walks round, the hooks, stands, clerk and elder, and the goods' slots come from the set.
 */
function onSet(p: ShopPlan, x0: number, frontZ: number, dir: 1 | -1): ShopPlan {
  const f = setFrame(x0, frontZ, dir), y = SHOP.y
  const P = (sx: number, sy: number) => ({x: f.X(sx), z: f.Z(sy)})
  const inner = f.rect(0.14, SET.W - 0.05, 0.1, SET.L - 0.05)
  const things: ShopThing[] = SET_THINGS.map(t => ({...f.rect(t.x0, t.x1, t.y0, t.y1), id: t.id, kind: t.kind, h: t.h}))
  const spots: ShopSpot[] = p.spots.map(s => { const at = SET_AT[s.use]; return at ? {...s, ...P(at[0], at[1])} : s })
  const rooms: Record<ShopRoom, Rect> = {
    entrance: f.rect(0.14, SET.W - 0.05, 0.1, 1.9), floor: f.rect(0.14, SET.W - 0.05, 1.9, 8.2), heritage: f.rect(0.14, 1.85, 8.2, SET.L - 0.05),
    counter: f.rect(1.85, 5.3, 8.2, SET.L - 0.05), fitting: f.rect(5.3, SET.W - 0.05, 8.2, SET.L - 0.05),
  }
  const slots = SET_SLOTS.map(s => ({...s, ...P(s.x, s.y), y: y + s.z, face: f.yaw(s.face), stand: P(s.stand.x, s.stand.y)}))
  const stock: NonNullable<ShopPlan['stock']> = {places: SET_STOCK.map(s => ({...s, y: y + s.z, world: P(s.x, s.y), face: f.yaw(s.face)})), bars: SET_RAILS.map(r => { const a = P(r.x, r.y0), b = P(r.x, r.y1); return {x: a.x, y: y + r.z, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z)} })}
  const hooks = SET_SLOTS.filter(s => s.kind === 'hang').map(s => ({...P(s.x, s.y), face: f.yaw(s.face)}))
  const out = f.yaw(Math.PI), inw = f.yaw(0)
  const stands = [{...P(1.2, 0.35), face: out}, {...P(SET.W - 1.2, 0.35), face: out}, {...P(3.78, 6.55), face: inw}]
  // the clerk folds stock at the table by the way in (GOLD §21), on its window side, clear of the lane
  const work = P(1.4, 4.3), at = P(0.82, 4.3), eAt = P(1.0, 9.2), eWork = P(0.2, 9.2)
  const door = P((SET.door[0] + SET.door[1]) / 2, 0)
  const browse = [{...P(4.75, 2.3), face: f.yaw(Math.PI / 2)}, {...P(2.8, 4.7), face: f.yaw(-Math.PI / 2)}, {...P(3.78, 7.6), face: f.yaw(Math.PI)}]
  return {...p, inner, rooms, things, spots, hooks, stands, slots, stock, browse, set: f.place, door: {...door, w: SET.door[1] - SET.door[0]},
    floor: [f.rect(SET.door[0], SET.door[1], -0.8, 0.4), inner],
    clerk: {...at, face: f.yaw(Math.PI / 2), work: {...work, y: y + 0.9}},
    elder: {...eAt, face: Math.atan2(eWork.x - eAt.x, eWork.z - eAt.z), work: {...eWork, y: y + 1.6}},
    ceiling: SET.H}
}

const inside = (q: Rect, x: number, z: number) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1
/** inside the shop's walls (the doorway out on the pavement is the street's) */
export const inShop = (p: ShopPlan, x: number, z: number): boolean => inside(p.lot, x, z) && (p.dir > 0 ? z > p.frontZ : z < p.frontZ)
export const shopRoomAt = (p: ShopPlan, x: number, z: number): ShopRoom | null => (inShop(p, x, z) ? (Object.keys(p.rooms) as ShopRoom[]).find(r => inside(p.rooms[r], x, z)) ?? null : null)
/** what he can use where he stands: the nearest spot in reach (people are the talk's, never the shop's) */
export function shopUse(p: ShopPlan, x: number, z: number): ShopSpot | null {
  if (!inShop(p, x, z) && Math.hypot(p.door.x - x, p.door.z - z) > 2.2) return null
  let best: ShopSpot | null = null, bd = Infinity
  for (const s of p.spots) { const d = Math.hypot(s.x - x, s.z - z); if (d < s.r && d < bd) { best = s; bd = d } }
  return best
}

/** the one lens inside a shop (rule life-one-lens-at-home): from the street's side, high over the cut front, following him */
export const SHOP_LENS: Offset = {dx: 0.5, dy: 2.9, dz: 4.8, look: 1.25, fov: 62}
export const shopKeep = (p: ShopPlan): Rect => { const r = p.inner ?? p.lot; return {x0: r.x0 + 0.5, x1: r.x1 - 0.5, z0: r.z0 + 0.5, z1: r.z1 - 0.5} }
export function shopLens(p: ShopPlan, at: {x: number; z: number}, far = 1): FollowLens {
  const o = p.dir > 0 ? {...SHOP_LENS, dz: -SHOP_LENS.dz} : SHOP_LENS
  return followLens(shopKeep(p), p.y, at, o, far)
}

/** where the two shops stand on the hood's side streets: the club shop on the street nearest the ground, east; FAN LIFE's
 *  across the corridor, west (bible §17: club_store (14, 37), fanlife_store (−15, 28), the match corridor) */
export function shopSites(crossings: readonly number[], sideW: number, walk: number): Record<ShopId, {x0: number; frontZ: number; dir: 1 | -1}> {
  const c = crossings[crossings.length - 1]!
  return {club: {x0: walk + 11, frontZ: c + sideW + 0.4, dir: 1}, fanlife: {x0: -(walk + 11) - SHOP.wide, frontZ: c + sideW + 0.4, dir: 1}}
}
