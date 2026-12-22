import * as THREE from 'three'
import {busKind, carIntoBox, carMix, instanceKit, intoBox, kitMaterial, lampKind, loadKit, lod, pickKind, SHADOW_LAYER, type CarKind, type KitFate} from './kit'

/**
 * The district's hooks for the Blender pieces (kit.ts): each takes the procedural meshes it replaces and the boxes they
 * were drawn at, and swaps them when the pack arrives. Nothing here moves a box, a collider or a placement.
 */
type Keep = <T extends {dispose(): void}>(x: T) => T
type Put = {x: number; y: number; z: number; ry?: number; sx?: number; sy?: number; sz?: number}
export type KitCtx = {lite: boolean; year?: number | null; keep: Keep}

/** look/district.ts FAR_LAYER: off the lens, where cityDetail keeps a far shape until its cell comes near */
const FAR_LAYER = 1 << 1
const gone = (list: readonly THREE.Object3D[]) => { for (const o of list) o.removeFromParent() }
/** the district was taken down before the pack arrived (district.ts dispose stamps `userData.gone` on its group): nothing
 *  is built into it, nothing is handed to its keep() */
export const dead = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.gone) return true; return false }
/** the fate the replaced meshes had in the district's distance cut (whole, mid or small; district.ts cityDetail), so the
 *  piece leaves the lens exactly as they would have and the thing's other parts (a kiosk's window, a car's contact
 *  shadow) keep one fate with it. With nothing to inherit: a small thing by its radius, as props.ts tags its pieces */
function fateOf(replaces: readonly THREE.Object3D[], g: THREE.BufferGeometry, mid = false): KitFate {
  const from = replaces.find(r => typeof r.userData.whole === 'number' || r.userData.mid || typeof r.userData.detail === 'number')
  const f: KitFate = {}
  if (typeof from?.userData.whole === 'number') f.whole = from.userData.whole as number
  if (mid || from?.userData.mid) f.mid = true
  else if (typeof from?.userData.detail === 'number') f.detail = from.userData.detail as number
  else if (!from) { if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere?.radius ?? 9; if (r <= 2.6) f.detail = Math.max(0.4, r); else f.mid = true }
  return f
}

/** A phone draws the near pieces in their full shape (a parked car 460 triangles within 72 m, then its coarse 200; the
 *  bus 1,024, a kiosk 40, a shelter 94), and only the atlas is halved: the coarse car at the kerb read as a melted box,
 *  so the change was not seen (owner, 21.12.2026). The lamps and the moving traffic (stage.ts) keep their coarse shape.
 *  The phone's route views stay inside its budget (city bench, BENCH_LITE=1 BENCH_BUDGET=1). */

/** the parked cars: one InstancedMesh per kind of car (two or three on a street) in place of a batch per paint, the
 *  glasshouses, the wheels and the hubs. `paint` is each car's colour and `lens` the tail lamps' (the atlas's second
 *  paint), both already through the club's bans. */
export function kitParked(G: THREE.Group, x: KitCtx, old: boolean, cars: readonly {p: Put; paint: string}[], replaces: readonly THREE.Object3D[], lens = '#7b6662'): Promise<boolean> {
  if (!cars.length) return Promise.resolve(false)
  return loadKit('vehicles', x.lite).then(kit => {
    if (!kit || dead(G)) return false
    const mix = carMix(x.year), by = new Map<CarKind, {p: Put; paint: string}[]>()
    for (const c of cars) { const k = pickKind(mix, c.p.x, c.p.z); const l = by.get(k); if (l) l.push(c); else by.set(k, [c]) }
    const geos = new Map<CarKind, THREE.BufferGeometry>()
    for (const k of by.keys()) { const g = kit.geometry(`${k}_lod0`); if (!g) return false; geos.set(k, x.keep(carIntoBox(g, old))) }
    const mat = x.keep(kitMaterial(kit.atlas, {trim: lens}))
    // the sun's shadow on a desk, as the drawn cars cast it (batch(..., !lite)): only the two pilot streets have a contact
    // mask, and a car with neither floats in daylight. It is the coarse car's (lod1, 200 triangles) on the shadow camera's
    // own layer: the near car is not drawn a second time into the map. A phone draws no sun shadow from the cars, as before
    const fate = fateOf(replaces, geos.values().next().value!, true)
    for (const [k, list] of by) {
      // down the street the coarse car (lod1, 200 triangles) takes over by cell (cityDetail: past 160 m on a desk, 72 on a
      // phone) and leaves with the trim past MID, as the drawn cars did
      const coarse = kit.geometry(`${k}_lod1`), far = coarse ? x.keep(carIntoBox(coarse, old)) : undefined
      const ims = instanceKit(G, geos.get(k)!, mat, list.map(c => c.p), {name: 'district-parked', colours: list.map(c => new THREE.Color(c.paint)), keep: x.keep, fate, far})
      if (far && !x.lite) for (const im of ims) G.add(shadowOf(im, far, x))
    }
    gone(replaces)
    return true
  })
}

/** a caster of `im`'s instances in a coarser shape, seen only by the sun's shadow camera (SHADOW_LAYER): no fate, the
 *  shadow camera's own box (a few tens of metres round the player) is its distance */
function shadowOf(im: THREE.InstancedMesh, g: THREE.BufferGeometry, x: KitCtx): THREE.InstancedMesh {
  const sh = new THREE.InstancedMesh(g, im.material, im.count); x.keep(sh as unknown as {dispose(): void})
  sh.instanceMatrix = im.instanceMatrix; sh.computeBoundingSphere()
  sh.castShadow = true; sh.receiveShadow = false; sh.layers.set(SHADOW_LAYER); sh.name = 'district-parked-shadow'
  return sh
}

/** the street lamps' poles: the decade's lamp (a cast-iron lantern post before 1990, a galvanised post-top after) in the
 *  same InstancedMesh, so the heads, the halos and the night stay as they are */
export function kitLamps(poles: THREE.InstancedMesh, x: KitCtx): Promise<boolean> {
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`${lampKind(x.year)}_${lod(x.lite)}`)
    if (!kit || !g || dead(poles)) return false
    const mat = x.keep(kitMaterial(kit.atlas)), near = x.keep(g.clone().translate(0, -3.25, 0)), parent = poles.parent
    if (!parent) { poles.geometry = near; poles.material = mat; poles.computeBoundingSphere(); return true }
    // the near lamps are the Blender lamp (lod0 on a desk, lod1 on a phone); down the street they stay the drawn pole they
    // were (32 / 24 triangles, its own material), in cells that change over as the trees do (look/district.ts
    // cityDetail, `userData.lod`: 160 m on a desk, 90 on a phone): never cut, as the single pole mesh never was, one
    // draw per cell on the lens at a time
    // a phone's cells are twice as wide: its draws are the scarcer, and its near lamp (lod1) is only 18 triangles over the pole
    const cells = new Map<string, number[]>(), m = new THREE.Matrix4(), span = x.lite ? 384 : 192
    for (let i = 0; i < poles.count; i++) { poles.getMatrixAt(i, m); const k = Math.floor(m.elements[12]! / span) + ':' + Math.floor(m.elements[14]! / span); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]) }
    for (const idx of cells.values()) {
      const pair = ([[near, mat], [poles.geometry, poles.material]] as const).map(([geo, mt]) => { const im = new THREE.InstancedMesh(geo, mt, idx.length); x.keep(im as unknown as {dispose(): void})
        idx.forEach((pi, i) => { poles.getMatrixAt(pi, m); im.setMatrixAt(i, m) }); im.computeBoundingSphere(); im.receiveShadow = true; im.name = 'district-lamp'; return im })
      pair[1]!.layers.mask = FAR_LAYER; pair[0]!.userData.lod = pair[1]
      parent.add(...pair)
    }
    poles.removeFromParent()
    return true
  })
}

/** the kiosks' bodies and roofs (Athens' periptero, Tel Aviv's kiosk); their windows, magazines, fridges and awnings stay */
export function kitKiosks(G: THREE.Group, x: KitCtx, town: string, bodies: readonly Put[], colour: string, replaces: readonly THREE.Object3D[]): Promise<boolean> {
  if (!bodies.length || (town !== 'ath' && town !== 'tlv')) return Promise.resolve(false)
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`kiosk-${town}_lod0`)
    if (!kit || !g || dead(G)) return false
    const W = town === 'ath' ? 1.9 : 2.4, D = town === 'ath' ? 1.6 : 2
    const geo = x.keep(intoBox(g, {x: 0, y: 1.2, z: 0}, {x: W, y: 2.4, z: D}))
    instanceKit(G, geo, x.keep(kitMaterial(kit.atlas)), bodies, {name: 'district-kiosk', colours: bodies.map(() => new THREE.Color(colour)), shadow: !x.lite, keep: x.keep, fate: fateOf(replaces, g)})
    gone(replaces)
    return true
  })
}

/** the bus shelters' frames (roof, posts, bench, the stop's pole and sign); the glass back stays the district's own.
 *  `frames`: each shelter's centre on the ground and its turn, the glass back toward local +x */
export function kitShelters(G: THREE.Group, x: KitCtx, frames: readonly {x: number; z: number; ry: number}[], replaces: readonly THREE.Object3D[]): Promise<boolean> {
  if (!frames.length) return Promise.resolve(false)
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`shelter_lod0`)
    if (!kit || !g || dead(G)) return false
    instanceKit(G, g, x.keep(kitMaterial(kit.atlas)), frames.map(f => ({x: f.x, y: 0, z: f.z, ry: f.ry})), {name: 'district-bus-shelter', shadow: !x.lite, keep: x.keep, fate: fateOf(replaces, g)})
    gone(replaces)
    return true
  })
}

/** the bus on its line: its decade's body (Athens' trolleybus), cream with the town's stripe, windows lit at night */
export function kitBus(bus: THREE.Group, x: KitCtx & {town: string; body: string; stripe: string; night: boolean}): Promise<boolean> {
  return loadKit('vehicles', x.lite).then(kit => {
    const kind = busKind(x.year, x.town), g = kit?.geometry(`${kind}_lod0`)
    if (!kit || !g || dead(bus)) return false
    const old = [...bus.children]
    // the windows at night: the sixties bus's tungsten bulbs warm, the later bus's and the trolleybus's tubes a cool white,
    // held low and shaded by the glass's own baked occlusion (kitMaterial) so they read as a lit interior, not a sheet
    const glow = kind === 'bus60' ? '#ffc89a' : '#dfe9e4'
    // one instance in the bus's own frame: culled by its own sphere as it runs the line, and it leaves with the trim (mid)
    instanceKit(bus, g, x.keep(kitMaterial(kit.atlas, {trim: x.stripe, glow, glowK: x.night ? 0.3 : 0, band: {y0: 0.88, y1: 1.22}})), [{x: 0, y: 0, z: 0}], {name: 'district-bus', colours: [new THREE.Color(x.body)], shadow: !x.lite, keep: x.keep, fate: {mid: true}})
    gone(old)
    return true
  })
}
