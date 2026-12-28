/**
 * LIFE · the FAN LIFE store as the one Blender set it is (scripts/life/blender/rooms/shop_set.py; rule life-visual-target §4,
 * target pictures 04 and 05): a narrow, warm shop 6.6 m across and 11 m deep, brick on the right and at the back, plaster
 * pillars and two tall windows on the left, the counter closing the far end under the white FAN LIFE STORE wall.
 *
 * Its own frame, as the set is built: `x` across from the window wall (0) to the brick (W), `y` in from the shopfront,
 * `z` up. It stands in the shop's lot with its door on the plan's door (`U0`: where x = 0 falls along the front). Pure:
 * numbers only. `places/shop.ts` lays the plan from it; the goods module fills its SLOTS (written by the set itself:
 * `shop_set.py` → `<out>-slots.json`, copied here when the set changes).
 */
import type {Rect} from './lens'

export const SET = {W: 6.6, L: 11, H: 3.3, door: [2.4, 4.2] as const, U0: 1.95} as const

export type SetThing = {id: string; kind: 'rack' | 'table' | 'rail' | 'shelf' | 'case' | 'counter' | 'stand' | 'bench' | 'booth' | 'plinth' | 'mirror'; x0: number; x1: number; y0: number; y1: number; h: number}
/** what he walks round (the set's fixtures, with the goods' depth on the rails) */
export const SET_THINGS: readonly SetThing[] = [
  {id: 'stand-l', kind: 'stand', x0: 0.95, x1: 1.45, y0: 0.12, y1: 0.6, h: 1.75}, {id: 'stand-r', kind: 'stand', x0: 5.15, x1: 5.65, y0: 0.12, y1: 0.6, h: 1.75},
  {id: 'fanzines', kind: 'stand', x0: 0.32, x1: 0.92, y0: 2.0, y1: 3.2, h: 1.7},
  {id: 'table', kind: 'table', x0: 1.15, x1: 2.35, y0: 2.0, y1: 5.4, h: 0.9},
  // the tall glass on the last pillar before the heritage wall (`shop_set.py`): the look in the mirror stands before it
  {id: 'mirror', kind: 'mirror', x0: 0.1, x1: 0.17, y0: 8.0, y1: 8.6, h: 2},
  {id: 'piles-l', kind: 'shelf', x0: 0.2, x1: 0.62, y0: 5.2, y1: 7.9, h: 2.4},
  {id: 'case', kind: 'table', x0: 3.4, x1: 4.15, y0: 6.0, y1: 7.1, h: 0.74},
  {id: 'rack', kind: 'rack', x0: 5.6, x1: 6.6, y0: 1.2, y1: 4.9, h: 1.8}, {id: 'rack-b', kind: 'rack', x0: 5.9, x1: 6.6, y0: 5.5, y1: 9.1, h: 1.8},
  {id: 'counter', kind: 'counter', x0: 1.85, x1: 4.95, y0: 9.29, y1: 9.97, h: 1.05},
  {id: 'ticket-case', kind: 'shelf', x0: 0.3, x1: 1.8, y0: 10.55, y1: 11, h: 2.6},
  {id: 'booth-w', kind: 'booth', x0: 5.3, x1: 5.36, y0: 9.6, y1: 11, h: 2.4},
]
/** the bible's prop uses, where each is in the set (`places/shop.ts` keeps every id) */
export const SET_AT: Record<string, readonly [number, number]> = {
  window: [1.2, 1.15], door: [3.3, 0.5], display: [5.4, 1.15], sign: [3.3, 0.9], bench: [1.02, 3.5],
  rack: [5.0, 2.6], hanger: [5.2, 6.8], table: [2.9, 3.6], scarves: [4.9, 7.8], caps: [5.0, 1.7], mirror: [0.95, 8.2], price: [2.9, 4.8], case: [3.8, 7.6],
  'fit-mirror': [5.95, 10.6], hook: [6.3, 10.0], 'fit-bench': [5.9, 10.35], curtain: [5.9, 9.15], return: [5.0, 9.1],
  register: [4.2, 8.85], bag: [3.1, 8.85], terminal: [4.6, 8.85], receipt: [3.6, 8.85], tray: [2.4, 8.85],
  frame: [0.6, 9.72], tickets: [0.65, 10.2], model: [1.55, 8.75], album: [1.45, 10.2], label: [1.5, 9.35],
}

export type SetSlot = {id: string; kind: 'hang' | 'dress' | 'fold' | 'shelf' | 'cap' | 'scarf' | 'frame'; x: number; y: number; z: number; face: number; w: number; h: number; stand: {x: number; y: number}; lead?: true; deep?: number}
/** the set's empty places for the goods he can take (36; the goods module draws into them, at most 44) */
export const SET_SLOTS: readonly SetSlot[] = [
  {id: 'wall-1', kind: 'hang', x: 6.51, y: 1.5, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.15, y: 1.5}, lead: true, deep: 2},
  {id: 'wall-2', kind: 'hang', x: 6.51, y: 2.28, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.15, y: 2.28}, lead: true, deep: 2},
  {id: 'wall-3', kind: 'hang', x: 6.51, y: 3.06, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.15, y: 3.06}, lead: true, deep: 2},
  {id: 'wall-4', kind: 'hang', x: 6.51, y: 3.84, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.15, y: 3.84}, deep: 2},
  {id: 'wall-5', kind: 'hang', x: 6.51, y: 4.62, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.15, y: 4.62}, deep: 2},
  {id: 'wall-6', kind: 'hang', x: 6.51, y: 5.4, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.6, y: 5.4}, deep: 2},
  {id: 'wall-7', kind: 'hang', x: 6.51, y: 6.18, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.6, y: 6.18}, deep: 2},
  {id: 'wall-8', kind: 'hang', x: 6.51, y: 6.96, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.6, y: 6.96}, deep: 2},
  {id: 'wall-9', kind: 'hang', x: 6.51, y: 7.74, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.6, y: 7.74}, deep: 2},
  {id: 'wall-10', kind: 'hang', x: 6.51, y: 8.52, z: 2.43, face: -1.5708, w: 0.64, h: 0.86, stand: {x: 5.6, y: 8.52}, deep: 2},
  {id: 'cap-wall-1', kind: 'cap', x: 6.44, y: 1.45, z: 2.58, face: -1.5708, w: 0.3, h: 0.3, stand: {x: 5.15, y: 1.45}, lead: true},
  {id: 'cap-wall-2', kind: 'cap', x: 6.44, y: 1.93, z: 2.58, face: -1.5708, w: 0.3, h: 0.3, stand: {x: 5.15, y: 1.93}, lead: true},
  {id: 'cap-wall-3', kind: 'cap', x: 6.44, y: 2.41, z: 2.58, face: -1.5708, w: 0.3, h: 0.3, stand: {x: 5.15, y: 2.41}},
  {id: 'cap-wall-4', kind: 'cap', x: 6.44, y: 2.89, z: 2.58, face: -1.5708, w: 0.3, h: 0.3, stand: {x: 5.15, y: 2.89}},
  {id: 'scarf-1', kind: 'scarf', x: 5.65, y: 1.0, z: 3.05, face: -1.5708, w: 0.2, h: 1.1, stand: {x: 4.95, y: 1.0}, lead: true},
  {id: 'scarf-2', kind: 'scarf', x: 5.65, y: 1.36, z: 3.05, face: -1.5708, w: 0.2, h: 1.1, stand: {x: 4.95, y: 1.36}},
  {id: 'scarf-3', kind: 'scarf', x: 5.65, y: 1.72, z: 3.05, face: -1.5708, w: 0.2, h: 1.1, stand: {x: 4.95, y: 1.72}},
  {id: 'counter-1', kind: 'shelf', x: 2.75, y: 9.62, z: 1.05, face: 3.1416, w: 0.4, h: 0.3, stand: {x: 2.75, y: 8.75}, lead: true},
  {id: 'back-1', kind: 'shelf', x: 0.87, y: 10.76, z: 1.43, face: 3.1416, w: 0.32, h: 0.4, stand: {x: 0.87, y: 10.0}},
  {id: 'back-2', kind: 'shelf', x: 1.24, y: 10.76, z: 1.43, face: 3.1416, w: 0.32, h: 0.4, stand: {x: 1.24, y: 10.0}},
  {id: 'table-1', kind: 'fold', x: 2.1, y: 2.28, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 2.28}, lead: true, deep: 3},
  {id: 'table-2', kind: 'cap', x: 2.1, y: 2.73, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 2.73}, lead: true},
  {id: 'table-3', kind: 'fold', x: 2.1, y: 3.18, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 3.18}, deep: 3},
  {id: 'table-4', kind: 'cap', x: 2.1, y: 3.63, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 3.63}},
  {id: 'table-5', kind: 'fold', x: 2.1, y: 4.08, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 4.08}, deep: 3},
  {id: 'table-6', kind: 'cap', x: 2.1, y: 4.53, z: 0.91, face: 1.5708, w: 0.42, h: 0.4, stand: {x: 2.9, y: 4.53}},
  {id: 'shelf-1', kind: 'fold', x: 0.43, y: 5.88, z: 1.08, face: 1.5708, w: 0.36, h: 0.4, stand: {x: 1.22, y: 5.88}, deep: 4},
  {id: 'shelf-2', kind: 'fold', x: 0.43, y: 6.74, z: 1.08, face: 1.5708, w: 0.36, h: 0.4, stand: {x: 1.22, y: 6.74}, deep: 4},
  {id: 'shelf-3', kind: 'fold', x: 0.43, y: 5.88, z: 1.53, face: 1.5708, w: 0.36, h: 0.4, stand: {x: 1.22, y: 5.88}, deep: 4},
  {id: 'shelf-4', kind: 'fold', x: 0.43, y: 6.74, z: 1.53, face: 1.5708, w: 0.36, h: 0.4, stand: {x: 1.22, y: 6.74}, deep: 4},
  {id: 'nail-1', kind: 'frame', x: 0.15, y: 8.9, z: 2.2, face: 1.5708, w: 0.55, h: 0.72, stand: {x: 1.13, y: 8.9}, lead: true},
  {id: 'nail-2', kind: 'frame', x: 0.15, y: 9.5, z: 2.2, face: 1.5708, w: 0.55, h: 0.72, stand: {x: 1.13, y: 9.5}},
  {id: 'nail-3', kind: 'frame', x: 0.15, y: 10.1, z: 2.2, face: 1.5708, w: 0.55, h: 0.72, stand: {x: 1.13, y: 10.1}},
  {id: 'nail-4', kind: 'frame', x: 0.15, y: 8.9, z: 1.45, face: 1.5708, w: 0.55, h: 0.65, stand: {x: 1.13, y: 8.9}},
  {id: 'oak-1', kind: 'fold', x: 3.945, y: 6.3, z: 0.74, face: 3.1416, w: 0.34, h: 0.3, stand: {x: 3.775, y: 5.4}, lead: true, deep: 3},
  {id: 'oak-2', kind: 'cap', x: 3.605, y: 6.8, z: 0.74, face: 0.0, w: 0.3, h: 0.25, stand: {x: 3.775, y: 7.7}, lead: true},
]

/**
 * The stock behind the slots: the full rails, the piles on the boards, the heads on the shelves, the two forms in the
 * window. It is the shop's own goods again (what is on the slots, drawn by the goods module), never a shape of its own: the
 * set was baked with nameless shirts and stacks there, and `BAKED_STOCK` says which of its boxes are taken out.
 */
export type SetStock = {kind: 'rail' | 'pile' | 'head' | 'dress'; x: number; y: number; z: number; face: number; n: number}
const along = (a: number, b: number, step: number) => Array.from({length: Math.floor((b - a) / step) + 1}, (_, k) => a + k * step), QUARTER = Math.PI / 2, LANE = -Math.PI + 0.87
export const SET_RAILS: readonly {x: number; z: number; y0: number; y1: number}[] = [{x: SET.W - 0.36, z: 1.78, y0: 1.2, y1: 5.2}, {x: SET.W - 0.36, z: 1.78, y0: 5.6, y1: 9}, {x: SET.W - 0.66, z: 1.06, y0: 1.3, y1: 4.8}]
export const SET_STOCK: readonly SetStock[] = [
  {kind: 'dress', x: 1.2, y: 0.35, z: 1.59, face: Math.PI, n: 1}, {kind: 'dress', x: 5.4, y: 0.35, z: 1.59, face: Math.PI, n: 1},
  ...SET_RAILS.flatMap(r => along(r.y0 + 0.08, r.y1 - 0.06, 0.16).map((y): SetStock => ({kind: 'rail', x: r.x, y, z: r.z, face: LANE, n: 1}))),
  ...[0, 1, 2, 3].flatMap(k => [1.45, 2.05].map((x, j): SetStock => ({kind: 'pile', x, y: 2.4 + k * 0.82, z: 0.46, face: QUARTER, n: 5 + (k + j) % 3}))),
  ...[0.18, 0.63, 1.08, 1.53, 1.98].flatMap((z, b) => [0, 1, 2, 3, 4, 5].filter(i => !((b === 2 || b === 3) && (i === 1 || i === 3))).map((i): SetStock => ({kind: 'pile', x: 0.43, y: 5.45 + i * 0.43, z, face: QUARTER, n: 4 + (i * 2 + b) % 5}))),
  ...[0.33, 0.88, 1.43, 1.98].flatMap((z, b) => [0, 1, 2, 3].filter(i => !(b === 2 && (i === 1 || i === 2))).map((i): SetStock => ({kind: 'pile', x: 0.5 + i * 0.37, y: 10.76, z, face: Math.PI, n: 3 + (i + b) % 4}))),
  {kind: 'pile', x: 3.605, y: 6.3, z: 0.74, face: Math.PI, n: 5}, {kind: 'pile', x: 3.945, y: 6.8, z: 0.74, face: 0, n: 4}, {kind: 'pile', x: 3.775, y: 6.55, z: 0.21, face: QUARTER, n: 6},
  ...[0, 1, 2, 3, 4, 5, 6].flatMap(k => [1.42, 1.75, ...(k === 6 ? [2.1] : [])].map((x): SetStock => ({kind: 'head', x, y: 2.28 + k * 0.45, z: 0.91, face: QUARTER, n: 1}))),
  ...along(0, 11, 1).map((k): SetStock => ({kind: 'head', x: 6.44, y: 3.37 + k * 0.48, z: 2.58, face: -QUARTER, n: 1})),
  ...[0, 1, 2, 3, 4, 5].map((i): SetStock => ({kind: 'head', x: 0.41, y: 5.45 + i * 0.43, z: 2.38, face: QUARTER, n: 1})),
  ...[0, 1, 2, 3].map((i): SetStock => ({kind: 'head', x: 0.5 + i * 0.37, y: 10.75, z: 2.53, face: Math.PI, n: 1})),
]
/** where the bake's own shirts, stacks and caps stand in its `goods` mesh: [x0, x1, y0, y1, z0, z1] in the set (its scarves, flags and curtain stay) */
export const BAKED_STOCK: readonly (readonly [number, number, number, number, number, number])[] = [
  [5.4, 6.6, 0.9, 9.3, 0.1, 1.86], [6.1, 6.6, 1, 9.5, 2.56, 2.95], [1.05, 2.45, 1.9, 5.5, 0.44, 1.3], [0.1, 0.75, 5.1, 8, 0.15, 2.8], [0.3, 1.85, 10.45, 11, 0.3, 2.9], [3.3, 4.25, 5.9, 7.2, 0.745, 1.2], [3.35, 4.2, 6.2, 6.9, 0.215, 0.69], [0.8, 1.6, 0.05, 0.7, 1, 1.605], [5, 5.8, 0.05, 0.7, 1, 1.605],
]

/**
 * The set's frame into the street's. The set is turned, never mirrored, so its words read the right way: a shop that runs
 * toward +z from its front is the set turned half round (its window wall on the lot's high-x side); one that runs toward
 * −z is the set as built.
 */
export function setFrame(x0: number, frontZ: number, dir: 1 | -1) {
  const X = (x: number) => (dir > 0 ? x0 + SET.U0 + SET.W - x : x0 + SET.U0 + x), Z = (y: number) => frontZ + dir * y
  const rect = (a: number, b: number, c: number, d: number): Rect => ({x0: Math.min(X(a), X(b)), x1: Math.max(X(a), X(b)), z0: Math.min(Z(c), Z(d)), z1: Math.max(Z(c), Z(d))})
  /** a yaw in the set (sin, cos along x, y) as the street's (sin, cos along x, z) */
  const yaw = (f: number) => (dir > 0 ? -f : Math.PI - f)
  /** where the set's file stands and how it is turned (glTF's frame is the set's x, z up, −y) */
  const place = {x: dir > 0 ? x0 + SET.U0 + SET.W : x0 + SET.U0, turn: dir > 0 ? Math.PI : 0}
  return {X, Z, rect, yaw, place}
}
