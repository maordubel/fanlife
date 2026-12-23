import * as THREE from 'three'
import {instanceKit, intoBox, kitMaterial, lampKind, loadKit, type KitFate} from './kit'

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

/** A phone draws a kiosk (40 triangles) and a shelter (94) in their full shape with the halved atlas, and since 23.12.2026
 *  the lamps too. */

/** the street lamps' poles: the decade's lamp (a cast-iron lantern post before 1990, a galvanised post-top after) in the
 *  same InstancedMesh, so the heads, the halos and the night stay as they are */
/** the old lamp's shaft was baked standing 18 cm over its foot: its lowest ring is let down into the foot */
export function footed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.clone(), a = g.getAttribute('position'), p = new Float32Array(a.count * 3)
  for (let i = 0; i < a.count; i++) { const y = a.getY(i); p[i * 3] = a.getX(i); p[i * 3 + 1] = y > 0.76 && y < 0.84 ? 0.58 : y; p[i * 3 + 2] = a.getZ(i) }
  out.setAttribute('position', new THREE.BufferAttribute(p, 3)); return out
}

export function kitLamps(poles: THREE.InstancedMesh, x: KitCtx): Promise<boolean> {
  return loadKit('props', x.lite).then(kit => {
    const g = kit?.geometry(`${lampKind(x.year)}_lod0`) // (a phone too: the light level lost half of the foot, 23.12.2026)
    if (!kit || !g || dead(poles)) return false
    const mat = x.keep(kitMaterial(kit.atlas)), near = x.keep(footed(g).translate(0, -3.25, 0)), parent = poles.parent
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
