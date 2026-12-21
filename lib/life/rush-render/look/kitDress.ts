import * as THREE from 'three'
import {busKind, carIntoBox, carMix, instanceKit, intoBox, kitMaterial, lampKind, loadKit, lod, pickKind, type CarKind} from './kit'

/**
 * The district's hooks for the Blender pieces (kit.ts): each takes the procedural meshes it replaces and the boxes they
 * were drawn at, and swaps them when the pack arrives. Nothing here moves a box, a collider or a placement.
 */
type Keep = <T extends {dispose(): void}>(x: T) => T
type Put = {x: number; y: number; z: number; ry?: number; sx?: number; sy?: number; sz?: number}
export type KitCtx = {lite: boolean; year?: number | null; keep: Keep}

const gone = (list: readonly THREE.Object3D[]) => { for (const o of list) o.removeFromParent() }

/** the parked cars: one InstancedMesh per kind of car (two or three on a street) in place of a batch per paint, the
 *  glasshouses, the wheels and the hubs. `paint` is each car's colour and `lens` the tail lamps' (the atlas's second
 *  paint), both already through the club's bans. */
export function kitParked(G: THREE.Group, x: KitCtx, old: boolean, cars: readonly {p: Put; paint: string}[], replaces: readonly THREE.Object3D[], lens = '#7b6662'): Promise<boolean> {
  if (!cars.length) return Promise.resolve(false)
  return loadKit('vehicles', x.lite).then(kit => {
    if (!kit) return false
    const mix = carMix(x.year), by = new Map<CarKind, {p: Put; paint: string}[]>()
    for (const c of cars) { const k = pickKind(mix, c.p.x, c.p.z); const l = by.get(k); if (l) l.push(c); else by.set(k, [c]) }
    const geos = new Map<CarKind, THREE.BufferGeometry>()
    for (const k of by.keys()) { const g = kit.geometry(`${k}_${lod(x.lite)}`); if (!g) return false; geos.set(k, x.keep(carIntoBox(g, old))) }
    const mat = x.keep(kitMaterial(kit.atlas, {trim: lens}))
    // no sun shadow from the parked cars: the batch's soft contact mask and the baked occlusion ground them, and a 460-
    // triangle car drawn again into the shadow map would cost more than the 118-triangle shell it replaces did there
    for (const [k, list] of by) instanceKit(G, geos.get(k)!, mat, list.map(c => c.p), {name: 'district-parked', colours: list.map(c => new THREE.Color(c.paint)), shadow: false, keep: x.keep})
    gone(replaces)
    return true
  })
}

/** the street lamps' poles: the decade's lamp (a cast-iron lantern post before 1990, a galvanised post-top after) in the
 *  same InstancedMesh, so the heads, the halos and the night stay as they are */
export function kitLamps(poles: THREE.InstancedMesh, x: KitCtx): Promise<boolean> {
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`${lampKind(x.year)}_${lod(x.lite)}`)
    if (!kit || !g) return false
    poles.geometry = x.keep(g.clone().translate(0, -3.25, 0)); poles.material = x.keep(kitMaterial(kit.atlas)); poles.computeBoundingSphere()
    return true
  })
}

/** the kiosks' bodies and roofs (Athens' periptero, Tel Aviv's kiosk); their windows, magazines, fridges and awnings stay */
export function kitKiosks(G: THREE.Group, x: KitCtx, town: string, bodies: readonly Put[], colour: string, replaces: readonly THREE.Object3D[]): Promise<boolean> {
  if (!bodies.length || (town !== 'ath' && town !== 'tlv')) return Promise.resolve(false)
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`kiosk-${town}_${lod(x.lite)}`)
    if (!kit || !g) return false
    const W = town === 'ath' ? 1.9 : 2.4, D = town === 'ath' ? 1.6 : 2
    const geo = x.keep(intoBox(g, {x: 0, y: 1.2, z: 0}, {x: W, y: 2.4, z: D}))
    instanceKit(G, geo, x.keep(kitMaterial(kit.atlas)), bodies, {name: 'district-kiosk', colours: bodies.map(() => new THREE.Color(colour)), shadow: !x.lite, keep: x.keep})
    gone(replaces)
    return true
  })
}

/** the bus shelters' frames (roof, posts, bench, the stop's pole and sign); the glass back stays the district's own.
 *  `frames`: each shelter's centre on the ground and its turn, the glass back toward local +x */
export function kitShelters(G: THREE.Group, x: KitCtx, frames: readonly {x: number; z: number; ry: number}[], replaces: readonly THREE.Object3D[]): Promise<boolean> {
  if (!frames.length) return Promise.resolve(false)
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`shelter_${lod(x.lite)}`)
    if (!kit || !g) return false
    instanceKit(G, g, x.keep(kitMaterial(kit.atlas)), frames.map(f => ({x: f.x, y: 0, z: f.z, ry: f.ry})), {name: 'district-bus-shelter', shadow: !x.lite, keep: x.keep})
    gone(replaces)
    return true
  })
}

/** the bus on its line: its decade's body (Athens' trolleybus), cream with the town's stripe, windows lit at night */
export function kitBus(bus: THREE.Group, x: KitCtx & {town: string; body: string; stripe: string; night: boolean}): Promise<boolean> {
  return loadKit('vehicles', x.lite).then(kit => {
    const g = kit?.geometry(`${busKind(x.year, x.town)}_${lod(x.lite)}`)
    if (!kit || !g) return false
    const old = [...bus.children]
    const im = instanceKit(bus, g, x.keep(kitMaterial(kit.atlas, {trim: x.stripe, glow: '#ffc8a8', glowK: x.night ? 0.4 : 0})), [{x: 0, y: 0, z: 0}], {name: 'district-bus', colours: [new THREE.Color(x.body)], shadow: !x.lite, keep: x.keep})
    for (const m of im) m.frustumCulled = false
    gone(old)
    return true
  })
}
