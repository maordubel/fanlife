import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * LIFE · the FAN LIFE store as one baked Blender set (scripts/life/blender/rooms/shop_set.py → shop_export.py → pack;
 * rule life-visual-target §4, target pictures 04 and 05). The whole room is a handful of meshes, one draw each:
 *
 *   shell     floor, walls, ceiling slab, pillars and window frames
 *   fixtures  tables, shelves, rails, counter, frames, stickers, the white wall and its words, the duct and the spots
 *   goods     the dressing: shirts, folded piles, caps, scarves, flags, the curtain, the window busts
 *   glass     the side windows (not baked: drawn see-through)
 *   mirror    the tall mirror (not baked: a polished surface)
 *
 * Each baked group carries four maps on its one UV (1024 on the desk, 512 on the phone): the colour alone, the light
 * Cycles put there (grey: rule 8, no colour baked; the sun's patches, the spots' pools, every contact shadow; 0.5 is the
 * room's median light), the relief and the roughness. The light is three's light map, so the stage's one interior lamp
 * and the hour still play on top. The shopfront is not in the file: the street's own front (look/shop.ts) stands there
 * and comes down with the cut while he is inside.
 *
 * Built in the set's frame (x across from the window wall, y in from the front, z up; glTF turns y into −z). Nothing
 * waits on it: the shop drawn in code stands until it comes, and stays if it never does.
 */
export const SHOP_SET_ROOT = '/life/blender/rooms/'
export const SHOP_SET_GROUPS = ['shell', 'fixtures', 'goods'] as const
export const SHOP_SET_MAPS = ['albedo', 'light', 'normal', 'rough'] as const
export const setFile = (tag: string, lite: boolean) => `${SHOP_SET_ROOT}${tag}-lod${lite ? 1 : 0}.glb`
export const setMap = (tag: string, group: string, map: string, lite: boolean) => `${SHOP_SET_ROOT}${tag}-${group}-${map}-${lite ? 512 : 1024}.webp`
export const shopSetFile = (lite: boolean) => setFile('shop-fanlife', lite)
export const shopSetMap = (group: string, map: string, lite: boolean) => setMap('shop-fanlife', group, map, lite)
/** the family's flat as one set (scripts/life/blender/rooms/home_set.py): the same four maps on each baked group */
export const HOME_SET_GROUPS = ['shell', 'furniture', 'dressing'] as const

export type ShopSet = {group: THREE.Group; dispose(): void; tris: number}

let LOADER: GLTFLoader | null = null
const tl = new THREE.TextureLoader()
const tex = (url: string, srgb: boolean) => new Promise<THREE.Texture | null>(res => tl.load(url, t => {
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.channel = 0; res(t)
}, undefined, () => res(null)))

/** `lit`: how bright the baked light reads (1: the median surface shows its own colour at ~0.8) */
export const loadShopSet = (lite: boolean, lit = 1) => loadBakedSet('shop-fanlife', SHOP_SET_GROUPS, lite, lit)
export const loadHomeSet = (lite: boolean, lit = 1) => loadBakedSet('home-flat', HOME_SET_GROUPS, lite, lit)

/** a baked Blender set by its file tag and its baked groups (anything else in the file is glass or a mirror) */
export async function loadBakedSet(tag: string, groups: readonly string[], lite: boolean, lit = 1): Promise<ShopSet | null> {
  if (typeof window === 'undefined') return null
  const maps = groups.flatMap(g => SHOP_SET_MAPS.map(m => [g, m] as const))
  const [gltf, ...got] = await Promise.all([
    (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)).loadAsync(setFile(tag, lite)).catch(() => null),
    ...maps.map(([g, m]) => tex(setMap(tag, g, m, lite), m === 'albedo')),
  ])
  if (!gltf || got.some(t => !t)) { for (const t of got) t?.dispose(); return null }
  const byGroup: Record<string, Record<string, THREE.Texture>> = {}
  maps.forEach(([g, m], i) => { (byGroup[g] ??= {})[m] = got[i]! })
  const owned: {dispose(): void}[] = [...(got as THREE.Texture[])]
  const group = new THREE.Group()
  let tris = 0
  const parts: THREE.Mesh[] = []
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh) })
  for (const src of parts) {
    const name = (Array.isArray(src.material) ? src.material[0]! : src.material).name.replace(`${tag}.`, '')
    if (name === 'front') continue
    const geo = src.geometry
    owned.push(geo)
    tris += (geo.index ? geo.index.count : geo.attributes.position!.count) / 3
    let m: THREE.Material
    const t = byGroup[name]
    if (t) m = new THREE.MeshStandardMaterial({map: t.albedo, lightMap: t.light, lightMapIntensity: 2 * Math.PI * 0.8 * lit,
      normalMap: t.normal, normalScale: new THREE.Vector2(lite ? 0.6 : 1, lite ? 0.6 : 1), roughnessMap: t.rough, roughness: 1, metalness: 0})
    else if (name === 'mirror') m = new THREE.MeshStandardMaterial({color: '#c9ced2', roughness: 0.04, metalness: 1})
    else m = new THREE.MeshStandardMaterial({color: '#cfe0ea', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false})
    m.name = `${tag}.${name}`
    owned.push(m)
    const mesh = new THREE.Mesh(geo, m)
    src.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    mesh.name = m.name
    mesh.receiveShadow = !t
    mesh.renderOrder = name === 'glass' ? 2 : 0
    group.add(mesh)
  }
  return {group, tris, dispose: () => { group.removeFromParent(); for (const c of [...group.children]) c.removeFromParent(); for (const o of owned) o.dispose() }}
}
