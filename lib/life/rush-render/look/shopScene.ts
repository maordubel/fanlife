/**
 * LIFE · SHOPPING ON FOOT, on the stage (rule `life-shops-apart`): the goods on the two shops' slots, and the four things
 * his body does with them. In his hands: he has turned round from the rail with the thing on its hanger and the lens
 * stands before him, the shop behind. At the mirror: the lens is the glass. At the counter: over his shoulder, the clerk
 * across it. Walking with it: over his arm. Out of the door: the paper bag in his hand. The stage asks this file for his
 * pose and for the lens, and changes nothing else. Pure of React; no money, no words.
 */
import * as THREE from 'three'
import {shopKeep, type ShopId, type ShopPlan} from '@/lib/life/hood/places/shop'
import type {FloorGood, Placed} from '@/lib/life/hood/shopFloor'
import type {KitWear} from '@/lib/life/hood/kitWear'
import {createShopGoods, paperBag, type GoodsColours, type ShopGoods} from './shopGoods'

export type ShopShot = {
  shop: ShopId; mode: 'hand' | 'mirror' | 'counter' | 'arm'
  good: FloorGood | null
  /** where he took it from: he turns his back to it, so its wall is what stands behind him */ slot: {x: number; z: number; face: number} | null
  /** how far his thumb has turned it (radians) */ spin: number
  /** the season on his back while he looks in the mirror (a try-on: nothing changes hands) */ wear?: KitWear | null
  /** the bag is on the counter */ paid?: boolean
}
type V3 = {x: number; y: number; z: number}
export type HeroAt = {x: number; z: number; face: number; reach: V3 | null; reachL: V3 | null; lookDown: number}
export type ShopScene = {
  goods: Partial<Record<ShopId, ShopGoods>>
  fill(shop: ShopId, list: readonly Placed[]): void
  set(s: ShopShot | null): void
  bag(shop: ShopId | null): void
  shot(): ShopShot | null
  /** each frame: the goods near him are made and shown */ tick(x: number, z: number): void
  /** where he stands and what his hands do, or null when the shop has no say */ hero(hero: THREE.Object3D, child: boolean, dt: number): HeroAt | null
  /** after he is posed: the thing in his hands and the bag follow them */ follow(hero: THREE.Object3D, hand: THREE.Object3D | undefined, child: boolean): void
  /** the lens for the shot; false when the street's own lens stays */ lens(cam: THREE.PerspectiveCamera, hero: THREE.Object3D, child: boolean, dt: number, still: boolean): boolean
  /** where the clerk stands while somebody is at the counter */ clerk(): {shop: ShopId; x: number; z: number; face: number; work: V3} | null
}

export function createShopScene(o: {scene: THREE.Scene; plans: Record<ShopId, ShopPlan>; lite: boolean; colours: (id: ShopId) => GoodsColours; keep: <T extends {dispose(): void}>(x: T) => T}): ShopScene {
  const goods: Partial<Record<ShopId, ShopGoods>> = {}
  for (const id of ['club', 'fanlife'] as const) goods[id] = o.keep(createShopGoods({scene: o.scene, plan: o.plans[id], lite: o.lite, colours: o.colours(id), keep: o.keep}))
  let shot: ShopShot | null = null, held: THREE.Object3D | null = null, k = 0, spin = 0, bagOf: ShopId | null = null, lift = 0
  const bags: Partial<Record<ShopId, THREE.Group>> = {}, from = new THREE.Vector3(), fromQ = new THREE.Quaternion(), want = new THREE.Vector3(), look = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  let fromF = 56, was = ''
  const spot = (p: ShopPlan) => { const c = p.things.find(t => t.kind === 'counter')!, near = p.dir > 0 ? c.z0 : c.z1, far = p.dir > 0 ? c.z1 : c.z0, till = c.x0 + (c.x1 - c.x0) * 0.62; return {c, near, far, till, top: p.y + 1.06} }
  const glass = (p: ShopPlan) => { const g = p.things.find(t => t.kind === 'mirror')!, x = (g.x0 + g.x1) / 2, z = (g.z0 + g.z1) / 2, wide = g.x1 - g.x0 > g.z1 - g.z0, k = shopKeep(p), mx = (k.x0 + k.x1) / 2, mz = (k.z0 + k.z1) / 2; return {x, z, nx: wide ? 0 : Math.sign(mx - x) || 1, nz: wide ? Math.sign(mz - z) || 1 : 0} }
  const inside = (p: ShopPlan, a: THREE.Vector3, at: THREE.Vector3) => { const r = p.lot, e = 0.45; let t = 1
    for (const [c, lo, hi] of [['x', r.x0 + e, r.x1 - e], ['z', r.z0 + e, r.z1 - e]] as const) { const d = at[c] - a[c]; if (d > 0 && at[c] > hi) t = Math.min(t, (hi - a[c]) / d); if (d < 0 && at[c] < lo) t = Math.min(t, (lo - a[c]) / d) }
    if (t < 1) at.lerpVectors(a, at, Math.max(0.35, t)) }
  const bagFor = (id: ShopId) => { let b = bags[id]; if (!b) { b = bags[id] = paperBag(o.colours(id), o.keep); o.scene.add(b) } return b }
  /** his chest and his shoulders, by his height */
  const chest = (child: boolean) => (child ? 0.98 : 1.36)
  return {
    goods,
    fill(id, list) { goods[id]?.set(list) },
    shot: () => shot,
    bag(id) { bagOf = id; for (const b of Object.values(bags)) b.visible = false },
    set(s) {
      if (!s && shot) goods[shot.shop]?.held(null)
      if (s && shot && s.shop !== shot.shop) goods[shot.shop]?.held(null)
      held = s ? goods[s.shop]?.held(s.mode === 'mirror' && s.wear ? null : s.paid ? null : s.good, s.mode === 'counter' || s.mode === 'arm') ?? null : null
      const sig = s ? s.shop + s.mode + (s.good?.key ?? '') : ''; if (sig !== was) { was = sig; k = 0; lift = 0; if (s?.mode === 'hand') spin = s.spin }
      shot = s
    },
    tick(x, z) { for (const id of ['club', 'fanlife'] as const) { const r = o.plans[id].lot; goods[id]?.near(Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1))) } },
    hero(hero, child, dt) {
      if (!shot) return null
      const p = o.plans[shot.shop], H = hero.position
      lift = Math.min(1, lift + dt * 3.2); spin += (shot.spin - spin) * Math.min(1, dt * 12)
      if (shot.mode === 'arm') return null
      if (shot.mode === 'counter') { const c = spot(p), z = c.near - p.dir * 0.42, face = p.dir > 0 ? 0 : Math.PI; return {x: c.till, z, face, reach: {x: c.till - p.dir * 0.16, y: c.top + 0.02, z: c.near + p.dir * 0.1}, reachL: {x: c.till + p.dir * 0.2, y: c.top + 0.02, z: c.near + p.dir * 0.08}, lookDown: 0.12} }
      if (shot.mode === 'mirror') { const g = glass(p), d = 1.75, x = g.x + g.nx * d, z = g.z + g.nz * d, face = Math.atan2(-g.nx, -g.nz)
        const hold = shot.good && !shot.wear; return {x, z, face, reach: hold ? this.grip(x, z, face, child, 0.24) : null, reachL: null, lookDown: 0.05} }
      const s = shot.slot, face = s ? Math.atan2(H.x - s.x, H.z - s.z) : hero.rotation.y
      return {x: H.x, z: H.z, face, reach: this.grip(H.x, H.z, face, child, 0.4), reachL: null, lookDown: 0.22}
    },
    grip(x: number, z: number, face: number, child: boolean, out: number): V3 { const y = o.plans[shot!.shop].y + chest(child) + 0.16, low = shot?.good && !['shirt', 'tee', 'hoodie', 'jacket', 'tote', 'scarf'].includes(shot.good.form)
      return {x: x + Math.sin(face) * out - Math.cos(face) * (low ? 0.08 : 0.02), y: low ? y - 0.3 : y + 0.04, z: z + Math.cos(face) * out + Math.sin(face) * (low ? 0.08 : 0.02)} },
    follow(hero, hand, child) {
      const f = hero.rotation.y, H = hero.position, sx = Math.sin(f), cz = Math.cos(f)
      if (held && shot) { const p = o.plans[shot.shop], e = 1 - Math.pow(1 - lift, 3)
        if (shot.mode === 'counter') { const c = spot(p); held.position.set(c.till + p.dir * 0.02, c.top, (c.near + c.far) / 2); held.rotation.set(0, p.dir > 0 ? Math.PI : 0, 0) }
        else if (shot.mode === 'arm') { held.position.set(H.x + sx * 0.24 + cz * 0.2, H.y + (child ? 0.78 : 1.06), H.z + cz * 0.24 - sx * 0.2); held.rotation.set(0.08, f, 0); held.scale.setScalar(child ? 0.7 : 0.85) }
        else { const g = this.grip(H.x, H.z, f, child, shot.mode === 'mirror' ? 0.24 : 0.4), s = shot.slot, y0 = shot.mode === 'hand' && s ? 1 - e : 0, rest = ['frame', 'poster'].includes(shot.good?.form ?? '')
          held.position.set(g.x + (s ? (s.x - g.x) * y0 : 0), g.y + (rest ? 0.18 : 0), g.z + (s ? (s.z - g.z) * y0 : 0)); held.rotation.set(0, f + spin, 0); held.scale.setScalar(child ? 0.82 : 1) } }
      if (shot?.mode === 'counter' && shot.paid) { const p = o.plans[shot.shop], c = spot(p), b = bagFor(shot.shop); b.visible = true; b.position.set(c.till, c.top + 0.42, (c.near + c.far) / 2); b.rotation.set(0, 0.2, 0) }
      else if (bagOf) { const b = bagFor(bagOf); b.visible = !!hand; if (hand) { hand.getWorldPosition(v); b.position.set(v.x + sx * 0.03, v.y - 0.03, v.z + cz * 0.03); b.rotation.set(0, f + Math.PI / 2, 0) } }
    },
    lens(cam, hero, child, dt, still) {
      if (!shot || shot.mode === 'arm') return false
      const p = o.plans[shot.shop], H = hero.position, f = hero.rotation.y, ch = p.y + chest(child), tall = cam.aspect < 0.8
      if (k === 0) { from.copy(cam.position); fromQ.copy(cam.quaternion); fromF = cam.fov }
      k = still ? 1 : Math.min(1, k + dt * 2.2)
      let fov = tall ? 50 : 40
      if (shot.mode === 'counter') { const c = spot(p); want.set(c.till - p.dir * 0.95, p.y + (child ? 1.55 : 1.78), c.near - p.dir * (tall ? 2.0 : 2.3)); look.set(c.till + p.dir * 0.12, p.y + 1.2, c.far); fov = tall ? 52 : 42 }
      else if (shot.mode === 'mirror') { const g = glass(p); want.set(g.x + g.nx * 0.08, ch + 0.1, g.z + g.nz * 0.08); const t = (shot.spin % (Math.PI * 2)); void t; look.set(H.x, ch - 0.14, H.z); fov = tall ? 62 : 48 }
      else { const s = shot.slot, face = s ? Math.atan2(H.x - s.x, H.z - s.z) : f, d = tall ? 1.95 : 2.1, a = face + 0.3; want.set(H.x + Math.sin(a) * d, ch + 0.16, H.z + Math.cos(a) * d); look.set(H.x + Math.sin(face) * 0.25, ch - 0.1, H.z + Math.cos(face) * 0.25); v.set(H.x, ch, H.z); inside(p, v, want) }
      const e = k * k * (3 - 2 * k)
      m.lookAt(want, look, up); q.setFromRotationMatrix(m)
      cam.position.lerpVectors(from, want, e); cam.quaternion.slerpQuaternions(fromQ, q, e); cam.fov = fromF + (fov - fromF) * e
      return true
    },
    clerk() { if (shot?.mode !== 'counter') return null; const p = o.plans[shot.shop], c = spot(p); return {shop: shot.shop, x: c.till, z: c.far + p.dir * 0.42, face: p.dir > 0 ? Math.PI : 0, work: {x: c.till, y: c.top + 0.06, z: c.far - p.dir * 0.12}} },
  } as ShopScene & {grip(x: number, z: number, face: number, child: boolean, out: number): V3}
}
