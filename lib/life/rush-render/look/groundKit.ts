import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import manifest from '@/public/life/blender/manifest.json'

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
const texLoad: KitTexLoad = (url, ok, fail) => new THREE.TextureLoader().load(url, ok, undefined, () => fail())

/**
 * Dress a material the district already draws with a kit surface. `repeat` is how many kit tiles one unit of the wall's
 * UV holds (the district's walls run their UVs in their own tile; the kit's tile is chosen to match, so usually 1).
 * Until a file arrives, and forever if it fails, the material keeps what it had.
 */
export function kitSurface(mat: THREE.MeshStandardMaterial, id: string, o: {lite: boolean; keep: Keep; repeat?: number | readonly [number, number]; normalScale?: number; load?: KitTexLoad}): boolean {
  const f = kitSurfaceFiles(id, o.lite)
  if (!f || typeof window === 'undefined' && !o.load) return false
  const load = o.load ?? texLoad, [ku, kv] = typeof o.repeat === 'object' ? o.repeat : [o.repeat ?? 1, o.repeat ?? 1]
  const prep = (t: THREE.Texture, colour: boolean) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ku, kv); t.anisotropy = o.lite ? 2 : 4
    t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace
    return t
  }
  o.keep(load(f.map, t => { mat.map = prep(t, true); mat.userData.groundKit = id; mat.needsUpdate = true }, () => {}))
  o.keep(load(f.normal, t => { mat.normalMap = prep(t, false); mat.normalScale.setScalar(o.normalScale ?? 1); mat.needsUpdate = true }, () => {}))
  return true
}

/**
 * The facade kit's tile is two 4 m bays by two 3.1 m storeys (scripts/life/blender/ground_kit.py, FW x FH). The district's
 * walls run their UVs at 4 m a unit from the ground up, so one UV unit holds half a tile across and 4 / 6.2 of it up: the
 * baked slab bands then sit on the game's storey lines (3.1 m), where its windows are hung.
 */
export const FACADE_TILE = [8, 6.2] as const
export const FACADE_REPEAT = [4 / FACADE_TILE[0], 4 / FACADE_TILE[1]] as const
/** the roof's UV row: 1.86 m up the first storey, plain plaster between the sill course and the units, in every tile */
export const ROOF_V = 0.3 / FACADE_REPEAT[1]
/** the town's wall in the kit: Tel Aviv's International Style block or the Athens polykatoikia, weathered before 2000 */
export const facadeKit = (town: 'tlv' | 'ath', old: boolean): string => `${town}-wall${old ? '-old' : ''}`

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
export async function kitModel(batches: THREE.InstancedMesh[], id: string, o: {lite: boolean; keep: Keep; load?: KitModelLoad}): Promise<boolean> {
  const f = kitModelFiles(id, o.lite)
  if (!f || !batches.length || typeof window === 'undefined' && !o.load) return false
  const geo = await (o.load ?? modelLoad)(f.model).catch(() => null)
  if (!geo || !geo.getAttribute('position')) return false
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
