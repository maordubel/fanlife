import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * LIFE · the rooms made in Blender (scripts/life/blender/rooms/, README there): the family's flat in a Tel Aviv or an
 * Athens block and the three ways in to a stand, modelled at real scale and baked. One GLB per room and tier: LOD0 for the
 * desk, LOD1 for the phone (no bevels, fewer slats, a 512 bake). Each mesh in the file is one group and one surface
 * (`base.floor`, `hang.glass`, `ultras.clubp`): one draw each, no texture inside. This lays the CC0 sets (ambientCG,
 * Poly Haven) by surface name, in metres, and multiplies the baked light into every surface through its second UV.
 *
 * The bake is light only and grey (rule 8: no colour baked, so no yellow). It is read as three's `aoMap` on channel 1, so
 * it darkens the ambient light as an occlusion map does, and the patch below lets it shade the lamps' direct light too:
 * the corners, the contact under every piece and the soft light from the windows stay where Blender put them, and the
 * game's hours and lamps still light the room.
 *
 * Nothing waits for this: the room drawn in code stands until the kit arrives, and stays if it fails.
 */
export const ROOM_KIT_ROOT = '/life/blender/rooms/'
export type RoomAsset = 'flat-il' | 'flat-gr' | 'way-old' | 'way-leo' | 'way-new' | 'shop'
/** the CC0 sets by name, and the metres one tile covers (pack.py → manifest.json `sets`) */
const SETS = {'terrazzo-il': 1.6, 'terrazzo-gr': 0.8, tile: 1.05, concrete: 2.0, paint: 2.0, wood: 1.0, brick: 1.3, parquet: 2.4, oak: 1.7} as const
export type SetName = keyof typeof SETS

/** which flat a town lives in: the Israeli cities share one, Athens has its own; the rest keep the flat drawn in code */
export const flatOf = (town: string | null | undefined): RoomAsset | null =>
  town === 'tlv' || town === 'hfa' || town === 'ptk' ? 'flat-il' : town === 'ath' ? 'flat-gr' : null

export const roomFile = (asset: RoomAsset, lite: boolean) => `${ROOM_KIT_ROOT}${asset}-lod${lite ? 1 : 0}.glb`
export const roomLight = (asset: RoomAsset, lite: boolean) => `${ROOM_KIT_ROOT}${asset}-lod${lite ? 1 : 0}-light.webp`
export const setTexture = (set: SetName, kind: 'color' | 'normal' | 'rough', lite: boolean) => `${ROOM_KIT_ROOT}${set}-${kind}-${lite ? 512 : 1024}.webp`

/** the room's paint: what the decade, the town and the club choose (club colours already through the colour policy) */
export type RoomPaint = {clubP: string; clubS: string; formica?: string; top?: string; shutter?: string; floorSet?: SetName
  /** the shop: brick or plaster on its walls, its ceiling tiles' and grid's colour */ wallSet?: SetName; /** painted walls with no picture on them */ wallPlain?: string; ceil?: string; grid?: string
  /** a room with its own lights on (the shop): the bake is also its light, as a light map of this strength (× the surface's colour) */ lit?: number}

type Loaded = {scene: THREE.Group; light: THREE.Texture; groups?: Record<string, THREE.Texture>}
/** rooms whose groups are baked on maps of their own (the shop's shell: floor, walls and ceiling get the pixels) */
const GROUP_LIGHTS: Partial<Record<RoomAsset, readonly string[]>> = {shop: ['shell']}
export const roomGroupLight = (asset: RoomAsset, lite: boolean, group: string) => `${ROOM_KIT_ROOT}${asset}-lod${lite ? 1 : 0}-${group}-light.webp`
let LOADER: GLTFLoader | null = null
const CACHE = new Map<string, Promise<Loaded | null>>()
const TEX = new Map<string, Promise<THREE.Texture | null>>()
type Load = (asset: RoomAsset, lite: boolean) => Promise<Loaded | null>
let LOAD: Load = fetchRoom
/** test seam: a harness hands in its own loader, or null for the real one */
export function setRoomKitLoader(l: Load | null) { CACHE.clear(); LOAD = l ?? fetchRoom }

async function fetchRoom(asset: RoomAsset, lite: boolean): Promise<Loaded | null> {
  if (typeof window === 'undefined') return null
  const names = GROUP_LIGHTS[asset] ?? []
  const [gltf, light, ...more] = await Promise.all([(LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)).loadAsync(roomFile(asset, lite)), tex(roomLight(asset, lite), false, 1), ...names.map(g => tex(roomGroupLight(asset, lite, g), false, 1))])
  if (!light || more.some(t => !t)) return null
  light.channel = 1
  const groups: Record<string, THREE.Texture> = {}
  names.forEach((g, i) => { const t = more[i]!; t.channel = 1; groups[g] = t })
  return {scene: gltf.scene, light, groups}
}

function tex(url: string, colour: boolean, repeat: number): Promise<THREE.Texture | null> {
  let p = TEX.get(url)
  if (!p) {
    p = new THREE.TextureLoader().loadAsync(url).then(t => {
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t
    }).catch(() => null)
    TEX.set(url, p)
  }
  return p
}

/** a floor in one of the kit's sets, in its real metres, for a room drawn in code: plain paint until the pictures arrive.
 *  The geometry carries its UV in metres. The pictures are the kit's own, shared: never disposed with the room. */
export function layFloor(m: THREE.MeshStandardMaterial, set: SetName, lite: boolean, tint = '#ffffff', rough = 1): THREE.MeshStandardMaterial {
  if (typeof document === 'undefined') return m
  let gone = false; m.addEventListener('dispose', () => { gone = true })
  const rep = 1 / SETS[set]
  void Promise.all([tex(setTexture(set, 'color', false), true, rep), tex(setTexture(set, 'rough', lite), false, rep), lite ? null : tex(setTexture(set, 'normal', false), false, rep)]).then(([map, r, normal]) => {
    if (gone || !map) return
    m.map = map; m.color.set(tint); m.roughness = rough
    if (r) m.roughnessMap = r
    if (normal) { m.normalMap = normal; m.normalScale.set(0.6, 0.6) }
    m.needsUpdate = true })
  return m
}

/** a piece of furniture in photographed oak, stained to `hex`: the colour asked for is what the eye sees, not a wash over it */
const OAK = new THREE.Color('#9b7a5b')
export function stainWood(m: THREE.MeshStandardMaterial, hex: string, lite: boolean): THREE.MeshStandardMaterial {
  const c = new THREE.Color(hex); c.setRGB(Math.min(1, c.r / OAK.r), Math.min(1, c.g / OAK.g), Math.min(1, c.b / OAK.b))
  m.color.set(hex)
  return layFloor(m, 'oak', lite, '#' + c.getHexString(), 0.75)
}
/** a unit box for a piece w × h × d metres, its picture in metres and its grain along each face's long side */
export function grainBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv'), size = [w, h, d]
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i) * w, p.getY(i) * h, p.getZ(i) * d], out = [n.getX(i), n.getY(i), n.getZ(i)].findIndex(v => Math.abs(v) > 0.5)
    const [a, b] = [0, 1, 2].filter(k => k !== out) as [number, number], long = size[a]! > size[b]! ? a : b
    uv.setXY(i, at[long === a ? b : a]! + 0.09, at[long]! + 0.4)
  }
  return g
}

/** the bake shades the lamps' light as well as the ambient (k: how much of it) */
function bakeShade(m: THREE.MeshStandardMaterial, k: number) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
#ifdef USE_AOMAP
  { float bk = texture2D( aoMap, vAoMapUv ).r; float sk = mix( 1.0, bk, ${k.toFixed(2)} );
    reflectedLight.directDiffuse *= sk; reflectedLight.directSpecular *= mix( 1.0, sk, 0.6 ); }
#endif`)
  }
  m.customProgramCacheKey = () => 'room-bake-' + k.toFixed(2)
}

/** what each surface is made of: the CC0 set it wears and its PBR numbers (realistic-style/references/pbr-values.md) */
function surfaceOf(name: string, paint: RoomPaint): {set?: SetName; color: string; rough: number; metal?: number; normal?: number; emissive?: string; glow?: number; glass?: boolean; solid?: boolean} {
  switch (name) {
    case 'floor': return {set: paint.floorSet ?? 'terrazzo-il', color: paint.floorSet === 'terrazzo-gr' ? '#e6d8c8' : '#ffffff', rough: 1, normal: 0.6}
    case 'tile': return {set: 'tile', color: '#ffffff', rough: 1, normal: 0.8}
    case 'wood': return {set: 'wood', color: '#ffffff', rough: 1, normal: 0.7}
    case 'concrete': return {set: 'concrete', color: '#ffffff', rough: 1, normal: 0.9}
    case 'wall': return paint.wallPlain ? {color: paint.wallPlain, rough: 0.85} : paint.wallSet === 'brick' ? {set: 'brick', color: '#ffffff', rough: 1, normal: 0.9} : {set: paint.wallSet ?? 'paint', color: '#e2ded3', rough: 1, normal: 0.5}
    // the shop's sealed concrete: the set's grain at a third of its roughness, so the spots and the window shine in it
    case 'pfloor': return {set: paint.floorSet ?? 'concrete', color: '#d9d6d0', rough: paint.floorSet ? 0.6 : 0.42, normal: 0.4}
    case 'ceil': return {color: paint.ceil ?? '#ecebe6', rough: 0.9}
    case 'grid': return {color: paint.grid ?? '#cfccc4', rough: 0.5}
    case 'photo': return {color: '#8d7c63', rough: 0.35}
    case 'formica': return {color: paint.formica ?? '#9fc4b8', rough: 0.35}
    case 'top': return {color: paint.top ?? '#e7e2d6', rough: 0.3}
    case 'alu': return {color: '#e8eaec', rough: 0.38, metal: 1}
    // galvanised, half metal: with no sky to mirror indoors a full metal reads black
    case 'steel': return {color: '#c3c7ca', rough: 0.35, metal: 0.45}
    // the way in: concrete painted dark to a man's reach, and black iron
    case 'foot': return {set: 'concrete', color: '#7d7a78', rough: 0.8, normal: 0.7}
    case 'iron': return {color: '#38363a', rough: 0.55, metal: 0.3}
    case 'enamel': return {color: '#ebe8e0', rough: 0.3}
    case 'black': return {color: '#18181a', rough: 0.5}
    case 'paint': return {color: '#ece8dc', rough: 0.45}
    case 'marble': return {color: '#e6e2da', rough: 0.22}
    case 'shutter': return {color: paint.shutter ?? '#a8a196', rough: 0.6}
    case 'cork': return {color: '#8c6b4c', rough: 0.92}
    case 'paper': return {color: '#ece6d6', rough: 0.9}
    case 'clubp': return {color: paint.clubP, rough: 0.8}
    case 'clubs': return {color: paint.clubS, rough: 0.8}
    // the daylight behind the slats and the battens' diffusers: lit from behind, as the code's window glass is
    case 'sky': return {color: '#eef3f7', rough: 0.3, emissive: '#dfe9f2', glow: 0.9}
    case 'lamp': return {color: '#f4f6f8', rough: 0.3, emissive: '#eef3ff', glow: 1.4}
    case 'glass': return {color: '#d8e2ea', rough: 0.05, glass: true}
    // the phone's build: every untextured, untinted surface in one draw, its colour in the vertices
    case 'solid': return {color: '#ffffff', rough: 0.5, solid: true}
    default: return {color: '#cccccc', rough: 0.6}
  }
}

export type RoomKit = {
  /** the room in its own frame, every part a child named `<group>.<surface>`; place it and add it */
  group: THREE.Group
  /** the parts by group (`base`, `hang`, `ultras`) */
  parts: Record<string, THREE.Mesh[]>
  triangles: number
  dispose(): void
}

/** one parse per room and tier for the visit; each room built from it has its own materials (its own paint) */
export function loadRoomKit(asset: RoomAsset, lite: boolean, paint: RoomPaint): Promise<RoomKit | null> {
  const key = asset + (lite ? ':1' : ':0')
  let p = CACHE.get(key)
  if (!p) { p = LOAD(asset, lite).catch(() => null); CACHE.set(key, p) }
  return p.then(async l => l ? build(l, lite, paint) : null)
}

async function build(l: Loaded, lite: boolean, paint: RoomPaint): Promise<RoomKit> {
  const group = new THREE.Group(); group.name = 'room-kit'
  const parts: Record<string, THREE.Mesh[]> = {}, owned: {dispose(): void}[] = []
  let triangles = 0
  const meshes: THREE.Mesh[] = []
  l.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
  for (const src of meshes) {
    const name = String((src.material as THREE.Material).name || src.name), [grp = 'base', surf = name] = name.split('.')
    const s = surfaceOf(surf, paint)
    const m = new THREE.MeshStandardMaterial({name, color: s.color, roughness: s.rough, metalness: s.metal ?? 0})
    if (s.set) {
      const rep = 1 / SETS[s.set]
      const [map, rough, normal] = await Promise.all([tex(setTexture(s.set, 'color', false), true, rep) /* the colour at full size on a phone too: at 512 a floor underfoot is a blur */, tex(setTexture(s.set, 'rough', lite), false, rep), lite ? Promise.resolve(null) : tex(setTexture(s.set, 'normal', false), false, rep)])
      if (map) m.map = map
      if (rough) m.roughnessMap = rough
      if (normal && s.normal) { m.normalMap = normal; m.normalScale.set(s.normal, s.normal) }
    }
    if (s.solid) m.vertexColors = true
    if (s.emissive) { m.emissive.set(s.emissive); m.emissiveIntensity = s.glow ?? 1 }
    if (s.glass) { m.transparent = true; m.opacity = 0.22; m.depthWrite = false }
    else if (!s.emissive) {
      const light = l.groups?.[grp] ?? l.light
      m.aoMap = light; m.aoMapIntensity = 1; bakeShade(m, lite ? 0.75 : 0.85)
      // three adds a light map as irradiance (÷π by the diffuse BRDF): π × lit gives the bake × the surface's colour × lit
      if (paint.lit) { m.lightMap = light; m.lightMapIntensity = Math.PI * paint.lit }
    }
    owned.push(m)
    const mesh = new THREE.Mesh(src.geometry, m)
    mesh.name = name
    // the file's whole transform (gltfpack keeps a quantised mesh's dequantising scale on the node or its parent)
    src.updateWorldMatrix(true, false); src.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    mesh.receiveShadow = !lite; mesh.castShadow = false
    mesh.userData.roomKit = grp
    ;(parts[grp] ??= []).push(mesh); group.add(mesh)
    const idx = src.geometry.index, pos = src.geometry.getAttribute('position')
    triangles += (idx ? idx.count : pos.count) / 3
  }
  return {group, parts, triangles, dispose: () => { group.removeFromParent(); for (const ms of Object.values(parts)) for (const m of ms) m.removeFromParent(); for (const o of owned) o.dispose() }}
}
