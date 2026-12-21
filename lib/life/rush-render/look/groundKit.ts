import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import manifest from '@/public/life/blender/manifest.json'
import {streetKit} from '@/lib/life/hood/era'

/**
 * LIFE · the grounds' Blender kit (owner, 21.12.2026: a realistic upgrade with Blender, inside the phone's budget).
 *
 * The two pilot grounds keep the geometry the district draws from their real outlines and their era (look/district.ts,
 * hood/district/groundEra.ts). What arrives here is what Blender made of them (scripts/life/blender/ground_kit.py):
 * surfaces built as real relief with CC0 materials and baked down, ambient occlusion in the albedo and a normal map,
 * onto the same walls and UVs, and the floodlight head as a model in place of its box. No new triangle on a wall, no new
 * draw anywhere: a surface is a texture swap on a material that is already drawn, the head a geometry swap on the
 * instanced batch that already draws the boxes.
 *
 * Nothing waits for the kit. The district stands with its own look first; each file replaces that look only when it has
 * arrived, and a file that fails to arrive leaves it as it was (never an error on screen). On a phone (`lite`) the
 * 512 px textures and the LOD1 head are the ones fetched.
 */
export type KitTier = 'desk' | 'lite'
export type KitSurfaceFiles = {map: string; normal: string; px: number; bytes: number}
export type KitModelFiles = {model: string; triangles: number; bytes: number}
export type KitSource = {id: string; site: string; url: string; download: string; licence: string; licenceUrl: string}
export type KitAsset =
  | {id: string; kind: 'surface'; metres: number | number[]; what: string; sources: string[]; files: Record<KitTier, KitSurfaceFiles>}
  | {id: string; kind: 'model'; what: string; sources: string[]; files: Record<KitTier, KitModelFiles>}
export type KitManifest = {note: string; tool: string; sources: KitSource[]; assets: KitAsset[]}

export const GROUND_KIT = manifest as KitManifest
export const kitTier = (lite: boolean): KitTier => (lite ? 'lite' : 'desk')

/** the files of a surface for this tier, or null when the kit has no such surface */
export function kitSurfaceFiles(id: string, lite: boolean, kit: KitManifest = GROUND_KIT): KitSurfaceFiles | null {
  const a = kit.assets.find(x => x.id === id && x.kind === 'surface')
  return a && a.kind === 'surface' ? a.files[kitTier(lite)] ?? null : null
}
/** the model file of a kit model for this tier, or null */
export function kitModelFiles(id: string, lite: boolean, kit: KitManifest = GROUND_KIT): KitModelFiles | null {
  const a = kit.assets.find(x => x.id === id && x.kind === 'model')
  return a && a.kind === 'model' ? a.files[kitTier(lite)] ?? null : null
}

type Keep = <T extends {dispose(): void}>(x: T) => T
/** fetch a texture: `ok` once it has its image, `fail` if it never will (tests pass their own) */
export type KitTexLoad = (url: string, ok: (t: THREE.Texture) => void, fail: () => void) => THREE.Texture
let LOADER: THREE.TextureLoader | null = null
/**
 * One fetch per file for the whole session: a district rebuilt (a new year, a new visit) reuses the texture it already
 * has. Each district still disposes what it kept on leaving; three uploads a disposed texture again on its next use.
 */
const CACHE = new Map<string, Promise<THREE.Texture | null>>()
function fetchTex(url: string, keep: Keep, load?: KitTexLoad, loader?: THREE.TextureLoader): Promise<THREE.Texture | null> {
  const get = (): Promise<THREE.Texture | null> => new Promise(res => {
    const l: KitTexLoad = load ?? ((u, ok, no) => (loader ?? (LOADER ??= new THREE.TextureLoader())).load(u, ok, undefined, () => no()))
    keep(l(url, t => res(t), () => res(null)))
  })
  if (load) return get() // a test's own loader is never cached
  let p = CACHE.get(url)
  if (!p) { p = get(); CACHE.set(url, p) }
  return p.then(t => (t ? keep(t) : null))
}
/** forget the session's textures (tests) */
export const kitForget = () => CACHE.clear()

/**
 * Dress a material the district already draws with a kit surface. `repeat` is how many kit tiles one unit of the wall's
 * UV holds (the district's walls run their UVs in their own tile; the kit's tile is chosen to match). Until a file
 * arrives, and forever if it fails, the material keeps what it had. Resolves once both files have arrived or failed.
 */
export async function kitSurface(mat: THREE.MeshStandardMaterial, id: string, o: {lite: boolean; keep: Keep; repeat?: number | readonly [number, number]; normalScale?: number; load?: KitTexLoad; loader?: THREE.TextureLoader}): Promise<boolean> {
  const f = kitSurfaceFiles(id, o.lite)
  if (!f || typeof window === 'undefined' && !o.load) return false
  const [ku, kv] = typeof o.repeat === 'object' ? o.repeat : [o.repeat ?? 1, o.repeat ?? 1]
  // a texture shared by two materials (the session cache) may want two repeats: each material gets its own view of it
  const prep = (t0: THREE.Texture, colour: boolean) => {
    const same = t0.repeat.x === ku && t0.repeat.y === kv && t0.userData.kitPrepared
    const t = same || !t0.userData.kitPrepared ? t0 : o.keep(t0.clone())
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ku, kv); t.anisotropy = o.lite ? 2 : 4
    t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.userData.kitPrepared = true; t.needsUpdate = true
    return t
  }
  const [map, normal] = await Promise.all([fetchTex(f.map, o.keep, o.load, o.loader), fetchTex(f.normal, o.keep, o.load, o.loader)])
  if (map) { mat.map = prep(map, true); mat.userData.groundKit = id }
  if (normal) { mat.normalMap = prep(normal, false); mat.normalScale.setScalar(o.normalScale ?? 1) }
  if (map || normal) mat.needsUpdate = true
  return !!map
}

/**
 * The facade kit's tile is four 4 m bays by two 3.1 m storeys (scripts/life/blender/ground_kit.py, FW x FH). The
 * district's walls run their UVs at 4 m a unit from the ground up, so one UV unit holds a quarter of the tile across and
 * 4 / 6.2 of it up: the baked slab bands sit on the game's storey lines (3.1 m), where its windows are hung.
 */
export const FACADE_TILE = [16, 6.2] as const
export const FACADE_REPEAT = [4 / FACADE_TILE[0], 4 / FACADE_TILE[1]] as const
/**
 * The roof's UV: one texel of the plain patch every facade tile keeps (ground_kit.py ROOF_X, ROOF_Z = 15.2 m, 4.52 m),
 * so a roof is its block's plaster, flat, and never a slice of the wall's pipes, columns or streaks.
 */
export const ROOF_UV = [15.2 / FACADE_TILE[0] / FACADE_REPEAT[0], 4.52 / FACADE_TILE[1] / FACADE_REPEAT[1]] as const
/** the town's wall in the kit: Tel Aviv's International Style block or the Athens polykatoikia, weathered before 2000 */
export const facadeKit = (town: 'tlv' | 'ath', old: boolean): string => `${town}-wall${old ? '-old' : ''}`

/** a small integer hash (the building's id, a window's place): the same street always looks the same */
export function kitHash(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return (h ^ (h >>> 15)) >>> 0
}
/**
 * Where a building starts in the facade tile, in wall UV units: one of the tile's four bays across (a whole 4 m, one UV
 * unit) and one of its two storeys up (3.1 m). Eight starts, chosen by the building's id: no two neighbours need share the
 * same pipe in the same place, at no cost (the offset is in the UVs the wall already has; no attribute, no draw).
 */
export function facadeOffset(id: number): readonly [number, number] {
  const h = kitHash(id)
  return [h & 3, ((h >>> 2) & 1) * 3.1 / 4]
}

/**
 * The split units hung beside the game's own windows (never on a blank wall; never on the ground floor), chosen by the
 * window's place, a unit just to the side of the pane and a little below its middle. One box, one draw for the whole
 * street; its front is the baked unit (`ac-unit`), a plain light box until that arrives.
 *
 * How many follows the street's years (lib/life/hood/era.ts, `ac-split` from 1995): none before 1995, about one window in
 * twenty to 1999, one in eight to 2004, one in five after.
 */
export function splitRate(year: number | null | undefined): number {
  const k = streetKit(year)
  return k.ac !== 'ac-split' ? 0 : k.year < 2000 ? 0.05 : Math.min(0.2, k.acRate * 0.47)
}
export type FacadeWindow = {x: number; y: number; z: number; ry: number}
export const UNIT_SIZE = [0.8, 0.55, 0.28] as const
/**
 * The district's box units on the town's walls, as many as the street's years had (era.ts: none before the window box,
 * rare in the 80s), picked by place so the stream that laid them is untouched; `piece` says whether the real piece may
 * replace the nearest boxes: it is a split condenser, so only in the split's years (`ac-split`, 1995 on).
 */
export function eraAirCon<T extends {x: number}>(list: readonly T[], year: number | null | undefined): {here: T[]; piece: boolean} {
  const k = streetKit(year), f = k.ac ? k.acRate / 0.42 : 0
  return {here: list.filter((p, i) => kitHash(i * 7919 + Math.round(p.x * 10)) % 1000 < f * 1000), piece: k.ac === 'ac-split'}
}
export function unitPlaces(wins: readonly FacadeWindow[], lite: boolean, rate = 0.2): {x: number; y: number; z: number; ry: number}[] {
  const cap = lite ? 300 : 900, out: {x: number; y: number; z: number; ry: number}[] = [], cut = Math.round(rate * 1000)
  if (cut <= 0) return out
  for (const w of wins) {
    if (out.length >= cap) break
    if (w.y < 2.5) continue
    const h = kitHash(Math.round(w.x * 10) * 73856093 ^ Math.round(w.z * 10) * 19349663 ^ Math.round(w.y * 10) * 83492791)
    if (h % 1000 >= cut) continue
    const side = h & 32 ? 1 : -1, ax = Math.cos(w.ry) * side, az = -Math.sin(w.ry) * side, nx = Math.sin(w.ry), nz = Math.cos(w.ry)
    out.push({x: w.x + ax * 0.98 + nx * (UNIT_SIZE[2] / 2 + 0.03), y: w.y - 0.42, z: w.z + az * 0.98 + nz * (UNIT_SIZE[2] / 2 + 0.03), ry: w.ry})
  }
  return out
}
export function facadeUnits(wins: readonly FacadeWindow[], o: {lite: boolean; keep: Keep; rate?: number; load?: KitTexLoad; loader?: THREE.TextureLoader}): THREE.InstancedMesh | null {
  const at = unitPlaces(wins, o.lite, o.rate)
  if (!at.length) return null
  const g = o.keep(new THREE.BoxGeometry(...UNIT_SIZE))
  // the front (+z, the box's fifth face) wears the whole baked front; every other face one plain texel of its casing
  const uv = g.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) if (i < 16 || i >= 20) uv.setXY(i, 0.97, 0.5)
  uv.needsUpdate = true
  const m = o.keep(new THREE.MeshStandardMaterial({color: '#e4e4e0', roughness: 0.55}))
  const im = o.keep(new THREE.InstancedMesh(g, m, at.length)), q = new THREE.Object3D()
  at.forEach((p, i) => { q.position.set(p.x, p.y, p.z); q.rotation.set(0, p.ry, 0); q.updateMatrix(); im.setMatrixAt(i, q.matrix) })
  im.count = at.length; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere()
  im.name = 'district-facade-units'; im.castShadow = false; im.receiveShadow = true
  void kitSurface(m, 'ac-unit', {lite: o.lite, keep: o.keep, load: o.load, loader: o.loader})
  return im
}

/** fetch a model's first mesh geometry (tests pass their own) */
export type KitModelLoad = (url: string) => Promise<THREE.BufferGeometry | null>
let GLTF: GLTFLoader | null = null
const modelLoad: KitModelLoad = async url => {
  const g = await (GLTF ??= new GLTFLoader()).loadAsync(url).catch(() => null)
  let geo: THREE.BufferGeometry | null = null
  g?.scene.traverse(o => { const m = o as THREE.Mesh; if (!geo && m.isMesh) geo = m.geometry })
  return geo
}

/**
 * Put a kit model in place of the unit boxes an instanced batch draws (each instance keeps its own place, turn and size).
 * The model's lamp/frame split is in vertex colour, so the batch's own material, coloured per vertex, keeps it at one
 * draw. A model that fails to arrive leaves the boxes.
 */
export async function kitModel(batches: THREE.InstancedMesh[], id: string, o: {lite: boolean; keep: Keep; load?: KitModelLoad; alive?: () => boolean}): Promise<boolean> {
  const f = kitModelFiles(id, o.lite)
  if (!f || !batches.length || typeof window === 'undefined' && !o.load) return false
  const geo = await (o.load ?? modelLoad)(f.model).catch(() => null)
  if (!geo || !geo.getAttribute('position')) return false
  // the district may have been left while the file was on its way: then the geometry is freed here, never kept
  if (o.alive && !o.alive()) { geo.dispose(); return false }
  o.keep(geo)
  const coloured = !!geo.getAttribute('color')
  for (const im of batches) {
    im.geometry = geo
    const m = im.material as THREE.Material & {vertexColors?: boolean}
    if (coloured && !m.vertexColors) { m.vertexColors = true; m.needsUpdate = true }
    im.computeBoundingSphere()
  }
  return true
}
