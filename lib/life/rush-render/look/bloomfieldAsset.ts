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
export type OldPart = 'inside-terrace' | 'inside-seats' | 'outside' | 'matchday' | LeoforosPart | RivalPart
/** Leoforos's own files, on the same sheet of pictures (scripts/life/blender/leoforos/) */
export type LeoforosPart = 'leoforos/inside-terrace' | 'leoforos/inside-seats' | 'leoforos/outside'
/** the two Athens rivals' grounds and the Olympic Stadium the three clubs shared, on the same sheet too (scripts/life/blender/rivals/) */
export type RivalPart = 'goumas/inside-terrace' | 'goumas/inside-seats' | 'karaiskakis/inside-seats' | 'oaka/inside-terrace' | 'oaka/inside-seats' | 'oaka/outside-terrace' | 'oaka/outside-seats'
export const partFile = (part: OldPart) => part.includes('/') ? `/life/${part}.glb` : `${OLD_BLOOMFIELD_ROOT}${part}.glb`
export type OldModel = {/** one mesh a node, by its name */ nodes: Map<string, T.Mesh>; materials: Map<string, T.Material>}
export const trimFile = (kind: 'color' | 'normal' | 'orm', lite: boolean) => `${OLD_BLOOMFIELD_ROOT}trim-${kind}-${lite ? 1024 : 2048}.webp`

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
type Loaded = {gltf: GLTF; tex: Record<string, T.Texture>}
/** the drawn sheet of the day's things (hand-painted cloth, planks, sacks, newspaper) */
/** the full sheet on a phone too: the painted words on the cloths are read from the street, and at half size they blur (90 KB more) */
export const dayFile = () => `${OLD_BLOOMFIELD_ROOT}day-2048.webp`
/** one clock for all the cloth that hangs in the ground: whoever shows it moves it on */
export const breeze = {value: 0}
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
const DAY = new Map<boolean, Promise<Record<string, T.Texture> | null>>()
const daySheet = (lite: boolean) => { let p = DAY.get(lite)
  if (!p) { p = new T.TextureLoader().loadAsync(dayFile()).then(t => { t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = lite ? 4 : 8; return {day: t} }, () => null); DAY.set(lite, p); void p.then(t => { if (!t) DAY.delete(lite) }) }
  return p }
const GLB = new Map<OldPart, Promise<GLTF | null>>()
const model = (part: OldPart) => { let p = GLB.get(part); if (!p) { p = loader().loadAsync(partFile(part)).catch(() => null); GLB.set(part, p); void p.then(g => { if (!g) GLB.delete(part) }) } return p }
let LOAD: OldLoad = async (part, lite) => { if (typeof window === 'undefined') return null; const [gltf, tex] = await Promise.all([model(part), part === 'matchday' ? daySheet(lite) : textures(lite)]); return gltf && tex ? {gltf, tex} : null }
const REAL = LOAD
/** test seam: a harness hands in its own loader, or null for the real one */
export function setOldBloomfieldLoader(l: OldLoad | null) { LOAD = l ?? REAL }

/** a rail's bar is 12 mm: from ten metres it is thinner than a pixel and breaks into crawling dots. Each bar is swelled along its
 *  normal just enough to stay about a pixel wide, never by more than 2.5 cm */
const stout = (m: T.MeshStandardMaterial) => {
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 barAt = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  barAt = instanceMatrix * barAt;
  #endif
  transformed += objectNormal * clamp(length((modelViewMatrix * barAt).xyz) * 0.0009 - 0.005, 0.0, 0.025);`) }
  m.customProgramCacheKey = () => 'old-bloomfield-bars'; return m
}
/** a node's name as it was exported. The loader takes the dot out of `east.trim` (three.js sanitizes names) and keeps the
 *  original in userData; without it no zone is recognised and every year and both ends are drawn at once */
export const nodeName = (x: T.Object3D | null | undefined): string => (typeof x?.userData.name === 'string' && x.userData.name) || x?.name || ''
/** a part, with materials of its own that the caller owns (geometry and textures are shared by the whole visit); null when anything fails */
export async function loadOldBloomfield(part: OldPart, o: {lite: boolean; night: boolean; keep: <X extends {dispose(): void}>(x: X) => X}): Promise<OldModel | null> {
  const got = await LOAD(part, o.lite).catch(() => null)
  if (!got) return null
  const {tex} = got, nodes: OldModel['nodes'] = new Map(), materials: OldModel['materials'] = new Map()
  const make = (name: string, bars = false): T.Material => {
    if (name === 'lamp') return new T.MeshBasicMaterial({color: new T.Color(o.night ? '#fff1e4' : '#c9cdd2').multiplyScalar(o.night ? 3.2 : 1), toneMapped: !o.night, fog: false})
    if (name === 'bulb') return new T.MeshBasicMaterial({color: new T.Color(o.night ? '#ffe3cc' : '#d9d4cc').multiplyScalar(o.night ? 2.6 : 1), toneMapped: !o.night})
    if (name === 'day' || name === 'cloth') {
      const m = new T.MeshStandardMaterial({map: tex.day, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.88}); if (name === 'day') return m
      // hung cloth breathes: a slow wave that grows from the tied edge is not known per corner, so the whole sheet moves a little
      m.onBeforeCompile = sh => { sh.uniforms.uBreeze = breeze; sh.vertexShader = 'uniform float uBreeze;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += objectNormal * (sin(uBreeze * 2.1 + position.x * 1.7 + position.z * 1.3) * 0.045 + sin(uBreeze * 3.7 + position.y * 2.3 + position.x) * 0.02);')
        // the painted words keep a hard edge however near he stands: the sheet is two paints, so a texel's share of white is cut
        // at one screen pixel instead of being spread over a whole texel; far away the cut is as wide as the texel and changes nothing
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float k = clamp((diffuseColor.g - .02) / .56, 0., 1.), e = clamp(fwidth(k) * .75, .03, .5), h = smoothstep(.5 - e, .5 + e, k); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.38, .012, .012), vec3(.74, .70, .60), h), .8 * smoothstep(.5, .1, e)); }') }
      m.customProgramCacheKey = () => 'old-bloomfield-cloth'; return m }
    if (name === 'leaf') { // both sides of a leaf take the crown's own normal: flipped, half the bunches of one crown went dark
      const m = new T.MeshStandardMaterial({map: tex.cutout, vertexColors: true, alphaTest: 0.36, side: T.DoubleSide, roughness: 0.9})
      m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')) }
      m.customProgramCacheKey = () => 'old-bloomfield-leaf'; return m }
    if (name === 'cut') return new T.MeshStandardMaterial({map: tex.cutout, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.9})
    if (name === 'mesh') return new T.MeshStandardMaterial({map: tex.mesh, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.7})
    const base = new T.MeshStandardMaterial({map: tex.color, normalMap: tex.normal, vertexColors: true, ...(tex.orm ? {roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1} : {roughness: 0.86, metalness: 0})})
    return bars ? stout(base) : base
  }
  got.gltf.scene.updateMatrixWorld(true)
  got.gltf.scene.traverse(x => { const m = x as T.Mesh; if (!m.isMesh) return
    const own = nodeName(m), name = own.includes('.') ? own : nodeName(m.parent) || own, kind = (Array.isArray(m.material) ? m.material[0]! : m.material).name || 'trim'
    // the doors and the rails take the story year's paint: a material of their own
    const key = /^out-(doors|rails)/.exec(name)?.[1] ?? /-(cloth|bulb)\./.exec(name)?.[1] ?? (/^trees\.cut/.test(name) ? 'leaf' : kind)
    let mat = materials.get(key); if (!mat) { mat = o.keep(make(key === 'cloth' || key === 'bulb' || key === 'leaf' ? key : kind, key === 'rails')); mat.name = `old-bloomfield-${key}`; materials.set(key, mat) }
    const mesh = new T.Mesh(m.geometry, mat); mesh.name = name; mesh.applyMatrix4(m.matrixWorld); if (kind === 'mesh') mesh.renderOrder = 2; nodes.set(name, mesh) })
  return {nodes, materials}
}
