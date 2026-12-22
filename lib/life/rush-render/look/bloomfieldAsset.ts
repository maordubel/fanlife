import * as T from 'three'
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {releaseLoaded} from './hallAsset'

/**
 * LIFE · old Bloomfield's model, made in Blender (scripts/life/blender/bloomfield/, README there): three GLBs (the bowl
 * before the seats, the bowl with them, the ground from the street) on one trim sheet, 2048 px for the desk and 1024 for
 * the phone, with the light that never reaches a corner baked in the vertex colours. A GLB's nodes are `<zone>.<material>`.
 * Nothing waits for it: the ground drawn in code stands until a part has arrived, and stays if it never does.
 */
export const OLD_BLOOMFIELD_ROOT = '/life/bloomfield/'
export type OldPart = 'inside-terrace' | 'inside-seats' | 'outside'
export type OldModel = {/** one mesh a node, by its name */ nodes: Map<string, T.Mesh>; materials: Map<string, T.Material>}
export const trimFile = (kind: 'color' | 'normal' | 'orm', lite: boolean) => `${OLD_BLOOMFIELD_ROOT}trim-${kind}-${lite ? 1024 : 2048}.webp`

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
type Loaded = {gltf: GLTF; tex: Record<string, T.Texture>}
export type OldLoad = (part: OldPart, lite: boolean) => Promise<Loaded | null>
const settle = async <X,>(ps: Promise<X>[]): Promise<X[] | null> => {
  const s = await Promise.allSettled(ps)
  if (s.some(r => r.status === 'rejected')) { for (const r of s) if (r.status === 'fulfilled') releaseLoaded(r.value); return null }
  return s.map(r => (r as PromiseFulfilledResult<X>).value)
}
const TEX = new Map<boolean, Promise<Record<string, T.Texture> | null>>()
const textures = (lite: boolean) => { let p = TEX.get(lite)
  if (!p) { const l = new T.TextureLoader(), names = ['color', 'normal', ...(lite ? [] : ['orm']), 'cutout', 'mesh']
    p = settle(names.map(n => l.loadAsync(n === 'cutout' || n === 'mesh' ? `${OLD_BLOOMFIELD_ROOT}${n}.webp` : trimFile(n as 'color', lite)).then(t => {
      t.flipY = false; t.colorSpace = n === 'normal' || n === 'orm' ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = n === 'mesh' ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = lite ? 4 : 8; return t }))).then(ts => ts && Object.fromEntries(ts.map((t, i) => [names[i]!, t])))
    TEX.set(lite, p); void p.then(t => { if (!t) TEX.delete(lite) }) }
  return p }
const GLB = new Map<OldPart, Promise<GLTF | null>>()
const model = (part: OldPart) => { let p = GLB.get(part); if (!p) { p = loader().loadAsync(`${OLD_BLOOMFIELD_ROOT}${part}.glb`).catch(() => null); GLB.set(part, p); void p.then(g => { if (!g) GLB.delete(part) }) } return p }
let LOAD: OldLoad = async (part, lite) => { if (typeof window === 'undefined') return null; const [gltf, tex] = await Promise.all([model(part), textures(lite)]); return gltf && tex ? {gltf, tex} : null }
const REAL = LOAD
/** test seam: a harness hands in its own loader, or null for the real one */
export function setOldBloomfieldLoader(l: OldLoad | null) { LOAD = l ?? REAL }

/** a part, with materials of its own that the caller owns (geometry and textures are shared by the whole visit); null when anything fails */
export async function loadOldBloomfield(part: OldPart, o: {lite: boolean; night: boolean; keep: <X extends {dispose(): void}>(x: X) => X}): Promise<OldModel | null> {
  const got = await LOAD(part, o.lite).catch(() => null)
  if (!got) return null
  const {tex} = got, nodes: OldModel['nodes'] = new Map(), materials: OldModel['materials'] = new Map()
  const make = (name: string): T.Material => {
    if (name === 'lamp') return new T.MeshBasicMaterial({color: new T.Color(o.night ? '#f4f7ff' : '#c9cdd2').multiplyScalar(o.night ? 3.2 : 1), toneMapped: !o.night, fog: false})
    if (name === 'cut') return new T.MeshStandardMaterial({map: tex.cutout, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.9})
    if (name === 'mesh') return new T.MeshStandardMaterial({map: tex.mesh, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.7})
    return new T.MeshStandardMaterial({map: tex.color, normalMap: tex.normal, vertexColors: true, ...(tex.orm ? {roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1} : {roughness: 0.86, metalness: 0})})
  }
  got.gltf.scene.updateMatrixWorld(true)
  got.gltf.scene.traverse(x => { const m = x as T.Mesh; if (!m.isMesh) return
    const name = m.name || m.parent?.name || '', kind = (Array.isArray(m.material) ? m.material[0]! : m.material).name || 'trim'
    // the doors and the rails take the story year's paint: a material of their own
    const key = /^out-(doors|rails)/.exec(name)?.[1] ?? kind
    let mat = materials.get(key); if (!mat) { mat = o.keep(make(kind)); mat.name = `old-bloomfield-${key}`; materials.set(key, mat) }
    const mesh = new T.Mesh(m.geometry, mat); mesh.name = name; mesh.applyMatrix4(m.matrixWorld); if (kind === 'mesh') mesh.renderOrder = 2; nodes.set(name, mesh) })
  return {nodes, materials}
}
