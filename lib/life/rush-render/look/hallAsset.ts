import * as T from 'three'
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * LIFE · the hall's shared building, made in Blender (scripts/life/blender/ussishkin/, README there): one GLB for every
 * club, its light baked into colour maps (ambient occlusion, no sun), WebP at 1024 for the desk and 512 for the phone.
 * The building is the same for every club; what a club changes (seats, boards, floor art, flags, the steel's paint) is
 * the skin, laid on by `hallBowl.ts`. Nothing ever waits for this: the hall drawn in code stands until the building
 * arrives, and stays if it fails (a missing file, a decoder error, no WebP): the game is never worse than before.
 */
export const HALL_ASSET_ROOT = '/life/ussishkin/'
/** which bake this is: the manifest's own hash, written by pack.mjs and held by test. The files keep their names and are cached
 *  for a day at the edge and in the browser, so without it a new bake's maps land on the old building (23.12.2026) */
export const HALL_BUILD = 'f614f2ee'
export const HALL_MODEL = `${HALL_ASSET_ROOT}arena.glb?v=${HALL_BUILD}`
export type HallAtlas = 'envelope' | 'roof' | 'stands' | 'steel' | 'fixtures' | 'exterior'
/** the atlases with a colour map, and those that also carry a normal map */
export const HALL_ATLASES: readonly HallAtlas[] = ['envelope', 'roof', 'stands', 'steel', 'fixtures', 'exterior']
export const HALL_NORMALS: readonly HallAtlas[] = ['envelope', 'roof', 'exterior']
/** phone: 512, desk: 1024 (the fixtures' atlas is half of that) */
export const hallTier = (lite: boolean): 512 | 1024 => lite ? 512 : 1024
export const hallTexture = (atlas: HallAtlas, kind: 'color' | 'normal', tier: 512 | 1024) =>
  `${HALL_ASSET_ROOT}${atlas}-${kind}-${atlas === 'fixtures' ? tier / 2 : tier}.webp?v=${HALL_BUILD}`

export type HallAsset = {
  /** the inside, in the bowl's frame (u, y, v), under the bowl group */ interior: T.Object3D
  /** the outside shell, in the same frame, for the street */ exterior: T.Object3D
  /** its materials by atlas name ('steel', 'glass', 'window', 'billboard', ...) for the skin's paint and the hour */
  materials: Map<string, T.MeshBasicMaterial | T.MeshMatcapMaterial | T.MeshStandardMaterial>
  triangles: number
}

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
const CACHE = new Map<number, Promise<HallAsset | null>>()
type Load = (tier: 512 | 1024) => Promise<HallAsset | null>
let LOAD: Load = fetchHall
/** test seam: a harness hands in its own loader, or null for the real one */
export function setHallAssetLoader(l: Load | null) { CACHE.clear(); LOAD = l ?? fetchHall }
/** one load per tier for the whole visit; null when anything fails */
export function loadHallAsset(lite: boolean) {
  const tier = hallTier(lite); let p = CACHE.get(tier)
  if (!p) { p = LOAD(tier).catch(() => null); CACHE.set(tier, p) }
  return p
}

/** a soft, near-white matcap so the normal maps read on the desk without lighting the hall twice (the light is baked) */
function matcap() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, r = g.createRadialGradient(26, 22, 4, 32, 32, 34)
  r.addColorStop(0, '#ffffff'); r.addColorStop(0.55, '#ecebea'); r.addColorStop(1, '#a9a8a7')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}

/** give back the GPU-side things of a load that will not be used (a texture, or a whole glTF scene) */
export function releaseLoaded(x: unknown) {
  if (x instanceof T.Texture) { x.dispose(); return }
  const scene = (x as {scene?: T.Object3D} | null)?.scene
  scene?.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return
    m.geometry.dispose(); for (const mat of ([] as T.Material[]).concat(m.material)) mat.dispose() })
}

async function fetchHall(tier: 512 | 1024): Promise<HallAsset | null> {
  if (typeof window === 'undefined') return null
  const tex = new T.TextureLoader()
  const take = (url: string, colour: boolean) => tex.loadAsync(url).then(t => {
    t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = 4; return t
  })
  // every file settles before anything is used: if one fails, the ones that did load are disposed, not leaked
  const settled = await Promise.allSettled([
    loader().loadAsync(HALL_MODEL),
    ...HALL_ATLASES.map(a => take(hallTexture(a, 'color', tier), true)),
    ...(tier === 1024 ? HALL_NORMALS.map(a => take(hallTexture(a, 'normal', tier), false)) : []),
  ])
  if (settled.some(r => r.status === 'rejected')) {
    for (const r of settled) if (r.status === 'fulfilled') releaseLoaded(r.value)
    return null
  }
  const [gltf, ...maps] = settled.map(r => (r as PromiseFulfilledResult<unknown>).value) as [GLTF, ...T.Texture[]]
  const colour = new Map(HALL_ATLASES.map((a, i) => [a, maps[i]!]))
  const normal = new Map(tier === 1024 ? HALL_NORMALS.map((a, i) => [a, maps[HALL_ATLASES.length + i]!]) : [])
  const cap = tier === 1024 ? matcap() : null
  const materials: HallAsset['materials'] = new Map()
  const paint = (name: string) => {
    let m = materials.get(name); if (m) return m
    const atlas = name as HallAtlas
    if (name === 'exterior') {
      m = new T.MeshStandardMaterial({map: colour.get(atlas)!, normalMap: normal.get(atlas) ?? null, roughness: 0.92, metalness: 0})
    } else if (colour.has(atlas)) {
      const map = colour.get(atlas)!, nm = normal.get(atlas)
      m = cap && nm ? new T.MeshMatcapMaterial({map, matcap: cap, normalMap: nm, fog: false}) : new T.MeshBasicMaterial({map, fog: false})
      m.toneMapped = false
    } else if (name === 'glass') {
      m = new T.MeshBasicMaterial({color: '#c7e4ea', transparent: true, opacity: 0.18, depthWrite: false, fog: false, toneMapped: false})
    } else if (name === 'window') {
      m = new T.MeshBasicMaterial({color: '#f4f6f2', fog: false, toneMapped: false})
    } else {
      m = new T.MeshBasicMaterial({color: '#9aa3ad', fog: false, toneMapped: false})
    }
    m.side = T.DoubleSide; m.name = 'ussk-' + name; materials.set(name, m); return m
  }
  let triangles = 0
  gltf.scene.traverse(o => {
    const mesh = o as T.Mesh; if (!mesh.isMesh) return
    const name = String((mesh.material as T.Material).name || '').replace(/^ussk-/, '')
    ;(mesh.material as T.Material).dispose()
    mesh.material = paint(name); mesh.matrixAutoUpdate = false; mesh.updateMatrix()
    mesh.userData.ussishkin = name
    const g = mesh.geometry; triangles += (g.index ? g.index.count : g.attributes.position!.count) / 3
  })
  const interior = gltf.scene.getObjectByName('interior'), exterior = gltf.scene.getObjectByName('exterior')
  if (!interior || !exterior) return null
  interior.removeFromParent(); exterior.removeFromParent()
  interior.name = 'ussishkin-interior'; exterior.name = 'ussishkin-exterior'
  return {interior, exterior, materials, triangles: Math.round(triangles)}
}
