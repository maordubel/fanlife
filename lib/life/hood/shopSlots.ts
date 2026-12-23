/**
 * LIFE · the shops: WHERE GOODS STAND. Pure: numbers only, no goods, no money, no renderer.
 *
 * A shop's plan (`places/shop.ts`) owns its walls, fixtures and light; what hangs on them is not its business. The two
 * meet here: the plan names display SLOTS (a hook, a folded pile, a cap's place on a shelf, a nail in the wall) and the
 * shopping side (`shopGoods.ts` → `rush-render/look/shopGoods.ts`) fills them. A plan that lists its own `slots` is
 * taken as it is; a plan without them gets `slotsFromPlan`, read off the fixtures it already has.
 *
 * World metres, the street's own frame. `face` is a yaw: the side of the goods that is shown looks along (sin, cos).
 * Where (x, y, z) is, by kind:
 *   hang   the rail or hook the hanger hangs from: the garment falls below it, face-on (its front along `face`)
 *   dress  the middle of a torso's shoulders on a stand or in the window
 *   fold   the middle of the surface a folded garment lies on (its lower edge toward `face`)
 *   shelf  the middle of the surface a small thing stands on (a mug, a puzzle, a pillow)
 *   cap    the same, for a cap or a hat (its peak toward `face`)
 *   scarf  the rail a scarf hangs over
 *   frame  the MIDDLE of a picture on the wall
 */
import type {ShopId, ShopPlan} from './places/shop'

export type SlotKind = 'hang' | 'dress' | 'fold' | 'shelf' | 'cap' | 'scarf' | 'frame'
export type ShopSlot = {
  /** unique in its shop, kebab-case: `wall-1`, `table-3`; goods keep their slot while the id lives */ id: string
  kind: SlotKind
  x: number; y: number; z: number; face: number
  /** the room there is for the goods, in metres (width, height): goods are scaled to fit, never past it */ w: number; h: number
  /** where he stands to reach it (inside the walkable floor, clear of the blocks) */ stand: {x: number; z: number}
  /** seen from the door or in the light of a spot: the best goods go here first */ lead?: boolean
  /** goods behind these: how many more of the same stand on the slot (a deep pile, a full hook); drawn, never counted as stock */ deep?: number
}
/** what this module needs of a plan. `slots`, when the plan has them, win over anything read off the fixtures. */
export type SlotPlan = Pick<ShopPlan, 'id' | 'things' | 'hooks' | 'stands' | 'y' | 'dir' | 'frontZ' | 'lot'> & {slots?: readonly ShopSlot[]}

/** the most one shop may ask the goods renderer for: past it the fill stops (one atlas, rule life-visual-target §8) */
export const SLOTS_MAX = 44

export const slotsOf = (p: SlotPlan): readonly ShopSlot[] => (p.slots?.length ? p.slots.slice(0, SLOTS_MAX) : slotsFromPlan(p))

/** the slots of the plan as it stood on 22.12.2026: hooks on the left wall, three stands, the table, the cap shelf, the scarf rail, the back wall */
export function slotsFromPlan(p: SlotPlan): ShopSlot[] {
  const out: ShopSlot[] = [], y = p.y, thing = (id: string) => p.things.find(t => t.id === id) ?? null
  const add = (s: ShopSlot) => { out.push(s) }
  p.stands.forEach((s, i) => add({id: `stand-${i + 1}`, kind: 'dress', x: s.x, y: y + 1.62, z: s.z, face: s.face, w: 0.72, h: 0.8, lead: true,
    // a window's stand is dressed for the street and reached from inside the glass; the one by the door from its front
    stand: Math.abs(s.z - p.frontZ) < 1.5 ? {x: s.x, z: s.z + p.dir * 0.95} : {x: s.x + Math.sin(s.face) * 0.95, z: s.z + Math.cos(s.face) * 0.95}}))
  p.hooks.forEach((h, i) => add({id: `wall-${i + 1}`, kind: 'hang', x: h.x - 0.26, y: y + 1.97, z: h.z, face: h.face, w: 0.64, h: 0.86, lead: i % 2 === 0, deep: 2, stand: {x: h.x + 0.6, z: h.z}}))
  const table = thing('table')
  if (table) for (let i = 0; i < 6; i++) { const near = i < 3, z = table.z0 + (table.z1 - table.z0) * (near ? 0.28 : 0.72), x = table.x0 + (table.x1 - table.x0) * (0.2 + (i % 3) * 0.3)
    add({id: `table-${i + 1}`, kind: 'fold', x, y: y + 0.85, z, face: near ? Math.PI : 0, w: 0.44, h: 0.42, lead: near, deep: 3, stand: {x, z: near ? table.z0 - 0.5 : table.z1 + 0.5}}) }
  const caps = thing('caps')
  if (caps) for (const [r, hy] of [1.03, 1.43].entries()) for (let i = 0; i < 4; i++) { const z = caps.z0 + 0.35 + i * (caps.z1 - caps.z0 - 0.7) / 3
    add({id: `shelf-${r * 4 + i + 1}`, kind: r ? 'shelf' : 'cap', x: (caps.x0 + caps.x1) / 2, y: y + hy, z, face: -Math.PI / 2, w: 0.32, h: 0.34, lead: i < 2, stand: {x: caps.x0 - 0.5, z}}) }
  const rail = thing('scarves')
  if (rail) for (let i = 0; i < 3; i++) { const z = rail.z0 + 0.6 + i * (rail.z1 - rail.z0 - 1.2) / 2; add({id: `scarf-${i + 1}`, kind: 'scarf', x: rail.x0 - 0.02, y: y + 1.82, z, face: -Math.PI / 2, w: 0.2, h: 1.2, lead: i === 0, deep: 2, stand: {x: rail.x0 - 0.55, z}}) }
  const back = p.frontZ + p.dir * (p.lot.z1 - p.lot.z0)
  for (let i = 0; i < 4; i++) add({id: `nail-${i + 1}`, kind: 'frame', x: p.lot.x0 + 0.22, y: y + 1.75, z: back - p.dir * (3.9 - i * 0.72), face: Math.PI / 2, w: 0.6, h: 0.76, lead: i === 0, stand: {x: p.lot.x0 + 1.1, z: back - p.dir * (3.9 - i * 0.72)}})
  return out
}

export type SlotAt = {shop: ShopId; slot: ShopSlot}
/** how far his hand goes from where a slot asks him to stand, and how far round he may be turned from it */
export const REACH = 1.25, TURN = 1.15
/**
 * The slot he is facing: the nearest one within reach that is in front of him, by where he stands and which way he looks.
 * `prev` holds a little (a quarter of a metre, a few degrees), so the tag does not jump between two neighbours.
 */
export function slotFacing(slots: readonly ShopSlot[], at: {x: number; z: number; heading: number}, prev: string | null = null): ShopSlot | null {
  let best: ShopSlot | null = null, bs = Infinity
  for (const s of slots) {
    const kept = s.id === prev, d = Math.hypot(s.x - at.x, s.z - at.z), near = Math.min(d, Math.hypot(s.stand.x - at.x, s.stand.z - at.z))
    if (near > REACH + (kept ? 0.25 : 0)) continue
    const r = Math.atan2(s.x - at.x, s.z - at.z) - at.heading, off = Math.abs(Math.atan2(Math.sin(r), Math.cos(r)))
    if (off > TURN + (kept ? 0.2 : 0)) continue
    const score = d + off * 0.9 - (kept ? 0.3 : 0)
    if (score < bs) { bs = score; best = s }
  }
  return best
}
