import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {SHADOW_LAYER} from './kit'
import {readsPacked} from './diet'
import {loadForDevice} from './packed'
import {onceDrawn} from './props'

/**
 * LIFE · the street's detailed things (cars, bicycles, bins, benches), each drawn at the detail its own distance earns.
 *
 * The district's other batches change detail by 192 m cells, so a phone could never stand beside a full car: every car of
 * the cell would have become one. Here every single thing is ranked by its distance to the lens each time the lens moves,
 * the nearest take their full shape while the triangle budget lasts, the rest a lighter one, and what is behind the lens or
 * past its reach is not drawn. One draw for each kind and level that is in the picture.
 *
 * A model is two files under public/life/studio: `<id>.glb` (full shape and its three maps) and `<id>-lod1.glb` (the
 * lighter shapes, same map). One that does not arrive leaves whatever stood there before.
 */
export type Model = {id: string; lods: THREE.BufferGeometry[]; tris: number[]; material: THREE.Material; size: THREE.Vector3; radius: number; /** times the field's own reach it is seen from (a tall thing) */ far?: number}
export type Item = {kind: string; x: number; y?: number; z: number; ry?: number; /** nose down on its springs (radians; a car that brakes) */ dive?: number; s?: number; colour?: THREE.Color; /** set by the owner of a moving thing */ off?: boolean; /** stands only while this is on */ when?: {on: boolean}}
export type FieldOptions = {lite: boolean; /** triangles the field may lay on the lens */ budget: number; /** metres each level reads to (the last one is where the thing leaves) */ reach: readonly number[]; shade?: boolean; contact?: boolean; name: string}
type Keep = <T extends {dispose(): void}>(x: T) => T

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
export type Raw = {lods: THREE.BufferGeometry[]; source: THREE.MeshStandardMaterial | null}
const CACHE = new Map<string, Promise<Raw | null>>()
type Load = (path: string, phone?: boolean) => Promise<Raw | null>
let LOAD: Load = fetchModel
/** test seam: a harness hands in its own loader (null puts the real one back) */
export function setModelLoader(l: Load | null) { CACHE.clear(); LOAD = l ?? fetchModel }

/** a mesh's geometry in plain floats, in metres: the file's quantisation lives in its node's transform */
function plain(m: THREE.Mesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), v = new THREE.Vector4()
  for (const k of ['position', 'normal', 'uv'] as const) {
    const a = m.geometry.getAttribute(k); if (!a) continue
    const out = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a as THREE.BufferAttribute, i); out[i * a.itemSize] = v.x; out[i * a.itemSize + 1] = v.y; if (a.itemSize > 2) out[i * a.itemSize + 2] = v.z }
    g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize))
  }
  g.setIndex(m.geometry.index ? m.geometry.index.clone() : null); m.updateMatrixWorld(true); g.applyMatrix4(m.matrixWorld)
  return g
}
/**
 * The file a device is given. A phone has its own (`<id>-m.glb`: the same shape, its three maps at 512 px, made by
 * scripts/life/studio/phone-pictures.mjs). It used to unpack the desk's 1024 px maps, 12.6 MB a model and thirty models
 * at once, and to keep a second drawing of each that a browser can never give back (owner's report, 23.12.2026: the street
 * was closed two seconds after it opened). By the device, never by the picture chosen on it: a desk keeps its own files.
 */
export const modelFile = (path: string, phone: boolean): string => `/life/studio/${path}${phone ? '-m' : ''}.glb`
async function fetchModel(path: string, phone = false): Promise<Raw | null> {
  if (typeof window === 'undefined') return null
  try {
    const [a, b] = await Promise.all([loadForDevice(loader(), modelFile(path, false), phone), loader().loadAsync(`/life/studio/${path}-lod1.glb`).catch(() => null)])
    const meshes: THREE.Mesh[] = []
    for (const g of [a, b]) { g?.scene.updateMatrixWorld(true); g?.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) }) }
    if (!meshes.length) return null
    const lods = meshes.map(plain).sort((p, q) => count(q) - count(p))
    const source = meshes[0]!.material as THREE.MeshStandardMaterial
    return {lods, source}
  } catch { return null }
}
/** one download a model for the whole visit (the device does not change in it); never rejects */
export function loadModel(path: string, phone = readsPacked()): Promise<Raw | null> {
  let p = CACHE.get(path); if (p) return p
  // a dropped file is asked for once more, and one that never came is forgotten: the next ask fetches again
  p = LOAD(path, phone).catch(() => null).then(r => r || typeof window === 'undefined' ? r : new Promise<void>(d => setTimeout(d, 1500)).then(() => LOAD(path, phone).catch(() => null)))
  const q = p; CACHE.set(path, q); void q.then(r => { if (!r && CACHE.get(path) === q) CACHE.delete(path) }); return q
}
const count = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3

export function modelOf(id: string, raw: Raw, material: THREE.Material): Model {
  const g = raw.lods[0]!; g.computeBoundingBox(); const size = g.boundingBox!.getSize(new THREE.Vector3())
  return {id, lods: raw.lods, tris: raw.lods.map(count), material, size, radius: size.length() / 2}
}

export type Field = {
  group: THREE.Group
  add(m: Model): void
  has(kind: string): boolean
  /** things that stand; the returned call takes them away */
  put(items: readonly Item[]): () => void
  /** things that move: the owner fills this list before `update` */
  readonly moving: Item[]
  /** an act is staged here: nothing of this field stands where this says true (null: everything stands) */
  clear(gone: ((x: number, z: number) => boolean) | null): void
  update(cam: THREE.Camera, force?: boolean): void
  /** he whom the lens follows: a thing between the two of them, right under the lens, is not drawn (a paper rack filled half the picture as he ran past the kiosk, 30.12.2026) */
  him: {x: number; z: number} | null
  /** said once, when a thing of this kind is really on the picture (its material ready, not only its file arrived) */
  whenDrawn(kind: string, then: () => void): void
  /** what is on the lens now: item, level, distance (the plates and the lamps follow it) */
  readonly seen: readonly {item: Item; level: number; d: number}[]
  readonly tris: number
}

/** does it stand between the lens and him, nearer to the lens than he is, and across the line to him */
export function underLens(eye: {x: number; z: number}, him: {x: number; z: number}, it: {x: number; z: number}, r: number): boolean {
  const vx = him.x - eye.x, vz = him.z - eye.z, l = Math.hypot(vx, vz); if (l < 0.6) return false
  const ux = vx / l, uz = vz / l, ox = it.x - eye.x, oz = it.z - eye.z, on = ox * ux + oz * uz
  return on > -r && on < l - r - 0.35 && Math.abs(ox * uz - oz * ux) < r + 0.12
}

export function createField(o: FieldOptions, keep: Keep): Field {
  const group = new THREE.Group(); group.name = o.name; group.matrixAutoUpdate = false; group.userData.noMirror = true
  const models = new Map<string, Model>(), still: Item[][] = [], moving: Item[] = [], seen: {item: Item; level: number; d: number}[] = []
  const pools = new Map<string, THREE.InstancedMesh>(), waits = new Map<string, () => void>()
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), DIVE = new THREE.Quaternion(), WHITE = new THREE.Color('#ffffff')
  const fr = new THREE.Frustum(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), was = new THREE.Matrix4()
  group.userData.standing = () => still.flat()
  let him: {x: number; z: number} | null = null, dirty = true, tris = 0, cleared: ((x: number, z: number) => boolean) | null = null
  /** the instances of one kind at one level, grown when more are needed */
  function pool(key: string, g: THREE.BufferGeometry, m: THREE.Material, n: number, tint: boolean): THREE.InstancedMesh {
    const had = pools.get(key); if (had && had.instanceMatrix.count >= n) return had
    const im = new THREE.InstancedMesh(g, m, Math.max(4, Math.ceil(n * 1.5))); keep(im as unknown as {dispose(): void})
    if (tint) im.setColorAt(0, WHITE)
    im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; im.name = `${o.name}:${key}`; im.count = 0
    if (had) { group.remove(had) }
    pools.set(key, im); group.add(im)
    const kind = key.slice(0, key.lastIndexOf(':')), told = waits.get(kind); if (told && !key.endsWith(':shade')) onceDrawn([im], () => { if (waits.delete(kind)) told() })
    return im
  }
  const at = (it: Item) => { Q.setFromAxisAngle(UP, it.ry ?? 0); if (it.dive) Q.multiply(DIVE.setFromAxisAngle(SIDE, it.dive)); return M.compose(P.set(it.x, it.y ?? 0, it.z), Q, S.setScalar(it.s ?? 1)) }
  const blob = o.contact ? contactMaterial(keep) : null, flat = o.contact ? keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)) : null

  function update(cam: THREE.Camera, force = false) {
    cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, w = was.elements
    if (!force && !dirty && !moving.length) {
      let turned = 0; for (let i = 0; i < 11; i++) turned = Math.max(turned, Math.abs(e[i]! - w[i]!))
      if (turned < 0.01 && Math.hypot(e[12]! - w[12]!, e[13]! - w[13]!, e[14]! - w[14]!) < 0.15) return
    }
    was.copy(cam.matrixWorld); dirty = false
    fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); eye.setFromMatrixPosition(cam.matrixWorld)
    seen.length = 0; const shade: Item[] = [], far = o.reach[o.reach.length - 1]!
    for (const list of [...still, moving]) for (const it of list) {
      const m = models.get(it.kind); if (!m || it.off || it.when?.on === false || cleared?.(it.x, it.z)) continue
      const d = Math.hypot(it.x - eye.x, it.z - eye.z), r = m.radius * (it.s ?? 1)
      if (d > far * (m.far ?? 1) + r) continue
      if (him) { const w = Math.hypot(m.size.x, m.size.z) / 2 * (it.s ?? 1); if (d < 2 + w && underLens(eye, him, it, w)) continue }
      if (o.shade && d < 34) shade.push(it)
      ball.center.set(it.x, (it.y ?? 0) + m.size.y / 2, it.z); ball.radius = r
      if (d > r + 1 && !fr.intersectsSphere(ball)) continue
      seen.push({item: it, level: 0, d: Math.max(0, d - r)})
    }
    seen.sort((a, b) => a.d - b.d); tris = 0
    // what everything costs at its lightest is set aside first, so a crowded street never drops a car
    let floor = 0; for (const s of seen) { const t = models.get(s.item.kind)!.tris; floor += t[t.length - 1]! }
    const need = new Map<string, number>()
    for (const s of seen) {
      const m = models.get(s.item.kind)!, last = m.lods.length - 1; let l = 0
      while (l < last && (s.d > o.reach[Math.min(l, o.reach.length - 1)]! || tris + m.tris[l]! + floor - m.tris[last]! > o.budget)) l++
      floor -= m.tris[last]!; tris += m.tris[l]!; s.level = l
      const k = `${m.id}:${l}`; need.set(k, (need.get(k) ?? 0) + 1)
    }
    for (const im of pools.values()) im.count = 0
    for (const s of seen) {
      const m = models.get(s.item.kind)!, k = `${m.id}:${s.level}`, im = pool(k, m.lods[s.level]!, m.material, need.get(k)!, true)
      im.setMatrixAt(im.count, at(s.item)); im.setColorAt(im.count, s.item.colour ?? WHITE); im.count++
    }
    if (blob && flat) { const near = seen.filter(s => s.d < (o.lite ? 46 : 80)); if (near.length) { const im = pool('contact', flat, blob, near.length, false); im.renderOrder = 1
      for (const s of near) { const m = models.get(s.item.kind)!, k = s.item.s ?? 1; im.setMatrixAt(im.count++, M.compose(P.set(s.item.x, (s.item.y ?? 0) + 0.052, s.item.z), Q.setFromAxisAngle(UP, s.item.ry ?? 0), S.set(m.size.x * k * 1.22 + 0.1, 1, m.size.z * k * 1.1 + 0.1))) } } }
    // the sun's shadow comes from the lightest shape, on the shadow camera's own layer: a near car is not drawn into the map again
    if (o.shade) { const n = new Map<string, number>(); for (const it of shade) n.set(it.kind, (n.get(it.kind) ?? 0) + 1)
      for (const it of shade) { const m = models.get(it.kind)!, im = pool(m.id + ':shade', m.lods[Math.min(m.lods.length - 1, 1)]!, m.material, n.get(it.kind)!, false); im.castShadow = true; im.receiveShadow = false; im.layers.set(SHADOW_LAYER); im.setMatrixAt(im.count++, at(it)) } }
    for (const im of pools.values()) { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }
  }
  return {
    get him() { return him }, set him(p) { him = p },
    clear: gone => { cleared = gone; dirty = true },
    whenDrawn(kind, then) { const had = waits.get(kind); waits.set(kind, had ? () => { had(); then() } : then) },
    group, moving, seen, get tris() { return tris },
    add(m) { models.set(m.id, m); dirty = true }, has: k => models.has(k),
    put(items) { const l = [...items]; still.push(l); dirty = true; return () => { const i = still.indexOf(l); if (i >= 0) still.splice(i, 1); dirty = true } },
    update,
  }
}

/** the soft dark under a thing that stands on the ground */
function contactMaterial(keep: Keep): THREE.Material {
  const n = 64, px = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.pow(((x - 31.5) / 31.5) ** 4 + ((y - 31.5) / 31.5) ** 4, 0.25), i = (y * n + x) * 4
    px[i] = 26; px[i + 1] = 23; px[i + 2] = 21; px[i + 3] = 255 * (1 - THREE.MathUtils.smoothstep(r, 0.42, 1))
  }
  const t = keep(new THREE.DataTexture(px, n, n)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true
  return keep(new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}))
}

/**
 * The material every studio thing is drawn with: albedo x (the thing's own paint, by the share the orm's red says) x (the
 * second paint where the albedo's alpha is open: a car's tail lenses, a bus's band), roughness and metal from the orm, relief.
 */
export function studioMaterial(src: THREE.MeshStandardMaterial | null, o: {second?: string; env?: number} = {}): THREE.MeshStandardMaterial {
  const map = src?.map ?? null, orm = src?.roughnessMap ?? null, normal = src?.normalMap ?? null
  for (const t of [map, orm, normal]) if (t) t.anisotropy = 8
  const m = new THREE.MeshStandardMaterial({map, roughnessMap: orm, metalnessMap: orm, normalMap: normal, roughness: 1, metalness: orm ? 1 : 0, envMapIntensity: o.env ?? 1})
  const second = {value: new THREE.Color(o.second ?? '#ffffff')}; m.userData.second = second
  if (!map || !orm) return m
  m.onBeforeCompile = sh => {
    sh.uniforms.uSecond = second
    sh.fragmentShader = 'uniform vec3 uSecond;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n float studioSecond = 1.0 - sampledDiffuseColor.a;\n diffuseColor.a = opacity;')
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 #ifdef USE_COLOR
 diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, texelRoughness.r );
 #endif
 diffuseColor.rgb *= mix( vec3( 1.0 ), uSecond, studioSecond );`)
      // glass (smooth, no paint, no metal in the orm) shows the sky of the hour above and the street's grey below: it was a black hole
      .replace('#include <opaque_fragment>', `#if NUM_HEMI_LIGHTS > 0
 float pane = ( 1.0 - smoothstep( 0.1, 0.2, texelRoughness.g ) ) * ( 1.0 - smoothstep( 0.1, 0.3, texelRoughness.r ) ) * ( 1.0 - smoothstep( 0.1, 0.3, texelMetalness.b ) );
 if ( pane > 0.0 ) {
  vec3 eye = normalize( vViewPosition ), ray = inverseTransformDirection( reflect( - eye, normal ), viewMatrix );
  vec3 skyOf = hemisphereLights[ 0 ].skyColor, low = hemisphereLights[ 0 ].groundColor;
  float edge = pow( 1.0 - saturate( dot( normal, eye ) ), 3.0 );
  outgoingLight += pane * mix( low * 0.35, skyOf * 0.6, smoothstep( -0.15, 0.6, ray.y ) ) * ( 0.32 + 0.68 * edge );
 }
#endif
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'life-studio-v2'
  return m
}
