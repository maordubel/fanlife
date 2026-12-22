import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * LIFE · the street's vehicles and kerb pieces baked in Blender (scripts/life/blender/vehicles: build.py, pack.mjs;
 * public/life/vehicles/manifest.json). Two packs, `vehicles` and `props`, each one meshopt GLB of named pieces (`<kind>_lod0`,
 * `<kind>_lod1`) and one atlas (albedo with the baked occlusion, orm, normal) that every piece of the pack shares, so a
 * street's cars are one draw per kind, each car in its own paint (instanceColor, read through the atlas's paint mask).
 *
 * The district never waits for them: it draws its procedural cars, lamps, kiosks and shelters as before, and a piece that
 * arrives takes their place at the same instance boxes (the colliders were made from those boxes and stay). A pack that
 * fails to load leaves the drawn ones standing: a slow line costs realism, never a card.
 * Phone lite reads the 512 px atlas and the lod1 meshes (about 220 triangles a car).
 */
export const CAR_KINDS = ['compact60', 'saloon80', 'hatch80', 'saloon00', 'hatch00', 'van'] as const
export type CarKind = (typeof CAR_KINDS)[number]
export type BusKind = 'bus60' | 'bus90' | 'trolley'
export type PropKind = 'lamp-old' | 'lamp-new' | 'kiosk-ath' | 'kiosk-tlv' | 'shelter'
export type KitPack = 'vehicles' | 'props' | HdPack
/** the desk's high-detail packs (owner, 22.12.2026: a realistic upgrade): the near cars and the bus at 12-14k triangles
 *  (scripts/life/blender/vehicles/build_hd.py), the facades' windows and balconies with modelled depth
 *  (scripts/life/blender/facade_hd.py). One 2048 atlas each. Only a desk on high in a real district fetches them
 *  (`hdTier`); a phone never does, so its frame and its download are what they were */
export type HdPack = 'vehicles-hd' | 'facade-hd'
export const HD_PX = 2048
export const isHd = (p: KitPack): p is HdPack => p === 'vehicles-hd' || p === 'facade-hd'
/** the high-detail tier: a desk (not lite) in one of the two pilot districts */
export const hdTier = (lite: boolean, club: string | null | undefined) => !lite && (club === 'hapoel-tel-aviv' || club === 'panathinaikos')

/** the cars a street of a year parks, with their shares (the decade's own shapes: the sixties' small rounded saloon,
 *  the boxy seventies and eighties, the rounded nineties and two-thousands; a van among them) */
export function carMix(year: number | null | undefined): [CarKind, number][] {
  const y = year ?? 1995
  // the boxy saloon is a late-seventies shape: before 1975 the street is the sixties' rounded cars (paint varies them),
  // and it comes in alongside them to 1978
  if (y < 1975) return [['compact60', 0.88], ['van', 0.12]]
  if (y < 1978) return [['compact60', 0.45], ['saloon80', 0.45], ['van', 0.10]]
  if (y < 1995) return [['saloon80', 0.52], ['hatch80', 0.38], ['van', 0.10]]
  return [['saloon00', 0.50], ['hatch00', 0.40], ['van', 0.10]]
}
/** the car the moving traffic wears (one InstancedMesh: one kind) */
export const trafficCar = (year: number | null | undefined): CarKind => carMix(year)[0]![0]
/** Athens runs its trolleybuses on the avenues' wires; elsewhere a bus of its decade */
export const busKind = (year: number | null | undefined, town: string): BusKind => town === 'ath' ? 'trolley' : (year ?? 1995) < 1978 ? 'bus60' : 'bus90'
export const lampKind = (year: number | null | undefined): PropKind => (year ?? 1995) < 1990 ? 'lamp-old' : 'lamp-new'
export const lod = (lite: boolean) => (lite ? 'lod1' : 'lod0')
export const atlasPx = (lite: boolean) => (lite ? 512 : 1024)

/** a deterministic pick from a mix by place (the same street parks the same cars every visit) */
export function pickKind<T extends string>(mix: readonly [T, number][], x: number, z: number): T {
  const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
  let a = 0
  for (const [k, w] of mix) { a += w; if (h < a) return k }
  return mix[mix.length - 1]![0]
}

export type KitAtlas = {map: THREE.Texture; orm: THREE.Texture; normal: THREE.Texture}
export type Kit = {pack: KitPack; geometry(name: string): THREE.BufferGeometry | null; atlas: KitAtlas}

const ROOT = '/life/vehicles/'
const rootOf = (p: KitPack) => (p === 'facade-hd' ? '/life/facades/' : p === 'vehicles-hd' ? '/life/vehicles-hd/' : ROOT)
let LOADER: GLTFLoader | null = null
const gltf = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
const CACHE = new Map<string, Promise<Kit | null>>()
type Load = (pack: KitPack, lite: boolean) => Promise<Kit | null>
let LOAD: Load = fetchKit
/** test seam: a harness hands in its own loader (null puts the real one back) */
export function setKitLoader(l: Load | null) { CACHE.clear(); LOAD = l ?? fetchKit }

async function fetchKit(pack: KitPack, lite: boolean): Promise<Kit | null> {
  if (typeof window === 'undefined') return null
  try {
    const hd = isHd(pack), px = hd ? HD_PX : atlasPx(lite), tl = new THREE.TextureLoader(), root = rootOf(pack)
    const tex = (map: string, srgb: boolean) => tl.loadAsync(`${root}${pack}-${map}-${px}.webp`).then(t => {
      t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = hd ? 8 : 4; return t })
    const [g, map, orm, normal] = await Promise.all([gltf().loadAsync(`${root}${pack}.glb`), tex('albedo', true), tex('orm', false), tex('normal', false)])
    const byName = new Map<string, THREE.BufferGeometry>()
    g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) byName.set(m.name, m.geometry) })
    return {pack, geometry: n => byName.get(n) ?? null, atlas: {map, orm, normal}}
  } catch { return null }
}
/** one load per pack and tier for the whole visit; never rejects */
export function loadKit(pack: KitPack, lite: boolean): Promise<Kit | null> {
  // a phone never fetches a high-detail pack, whoever asks
  if (lite && isHd(pack)) return Promise.resolve(null)
  const k = pack + (lite ? ':lite' : '')
  let p = CACHE.get(k)
  if (!p) { p = LOAD(pack, lite).catch(() => null); CACHE.set(k, p) }
  return p
}

/**
 * The pack's material: albedo × (paint where the orm's red says paint: the instance's colour) × (the second paint where
 * the albedo's alpha says so: `trim`, a bus's stripe), roughness and metalness from the orm, the baked normal; `glow` lights
 * the glass the orm marks as lit from inside (a bus's windows at night).
 */
/** `band`: a livery band in the piece's own metres (y0..y1 above the road) painted in the trim colour over the body's
 *  paint: the bus's stripe, as wide as the drawn bus's (0.35 m), where the bake's stripe was a hairline */
export function kitMaterial(atlas: KitAtlas, o: {trim?: string; glow?: THREE.ColorRepresentation; glowK?: number; band?: {y0: number; y1: number}; /** the high tier: the sky's reflections at full strength on paint and glass */ hd?: boolean} = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({map: atlas.map, roughnessMap: atlas.orm, metalnessMap: atlas.orm, normalMap: atlas.normal, roughness: 1, metalness: 1, envMapIntensity: o.hd ? 1 : 0.6})
  const trim = {value: new THREE.Color(o.trim ?? '#ffffff')}, glow = {value: new THREE.Color(o.glow ?? '#000000').multiplyScalar(o.glowK ?? 0)}
  m.userData.kitTrim = trim; m.userData.kitGlow = glow
  const band = o.band ? {value: new THREE.Vector2(o.band.y0, o.band.y1)} : null
  m.onBeforeCompile = sh => {
    sh.uniforms.uKitTrim = trim; sh.uniforms.uKitGlow = glow
    if (band) {
      sh.uniforms.uKitBand = band
      sh.vertexShader = 'varying float vKitY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKitY = position.y;')
      sh.fragmentShader = '#define KIT_BAND\nuniform vec2 uKitBand;\nvarying float vKitY;\n' + sh.fragmentShader
    }
    sh.fragmentShader = 'uniform vec3 uKitTrim;\nuniform vec3 uKitGlow;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n float kitSecond = 1.0, kitShade = 1.0;\n #ifdef USE_MAP\n kitSecond = 1.0 - sampledDiffuseColor.a;\n kitShade = clamp( sampledDiffuseColor.g / 0.16, 0.15, 1.0 );\n kitShade *= kitShade;\n #endif\n diffuseColor.a = opacity;')
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 vec4 kitOrm = texture2D( roughnessMap, vRoughnessMapUv );
 float kitPaint = smoothstep( 0.7, 0.95, kitOrm.r );
 // lit glass is R 0.5 AND glossy: a mip's blend of paint (1) and trim (0) also reads 0.5, but never with glass's roughness
 float kitLit = smoothstep( 0.36, 0.44, kitOrm.r ) * ( 1.0 - smoothstep( 0.56, 0.64, kitOrm.r ) ) * ( 1.0 - smoothstep( 0.12, 0.2, kitOrm.g ) );
 vec3 kitAlb = diffuseColor.rgb;
 #if defined( USE_COLOR )
 diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, kitPaint );
 #endif
 diffuseColor.rgb *= mix( vec3( 1.0 ), uKitTrim, kitSecond );
 #ifdef KIT_BAND
 float kitBand = kitPaint * step( uKitBand.x, vKitY ) * step( vKitY, uKitBand.y );
 diffuseColor.rgb = mix( diffuseColor.rgb, kitAlb * uKitTrim, kitBand );
 #endif`)
      // the lit window follows the occlusion baked into its glass (frames, pillars, the seats' backs), squared: a lit
      // interior seen through glass, not a flat sheet of light
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uKitGlow * kitLit * kitShade;')
  }
  m.customProgramCacheKey = () => band ? 'life-kit-band' : 'life-kit'
  return m
}

/** a piece's geometry carried into an instance box's own frame: the box's centre `c` and size `s` (metres) become the
 *  unit box, so the district's own instance matrices (made for a unit box) stand it where the box stood */
export function intoBox(g: THREE.BufferGeometry, c: {x: number; y: number; z: number}, s: {x: number; y: number; z: number}, turn = 0): THREE.BufferGeometry {
  const out = g.clone()
  if (turn) out.rotateY(turn)
  return out.translate(-c.x, -c.y, -c.z).scale(1 / s.x, 1 / s.y, 1 / s.z)
}

type Put = {x: number; y: number; z: number; ry?: number; sx?: number; sy?: number; sz?: number}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** the layer a piece's shadow caster lives on: drawn by the sun's shadow camera (stage.ts enables it there), never by the
 *  lens, so a near piece can cast the shadow of its coarse shape (kitDress.ts kitParked) */
export const SHADOW_LAYER = 3
export type KitFate = {whole?: number; mid?: boolean; detail?: number}
/** instances a piece over a list of boxes, cut by area as the district's own batches are (look/district.ts batch): a small
 *  thing (`fate.detail`) in 96 m cells, what reads at every distance (`fate.mid`, or no fate) in 192 m cells. The fate is
 *  stamped on each mesh so the district's distance cut (cityDetail) takes it as it took the meshes it replaces */
export function instanceKit(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, puts: readonly Put[], o: {name: string; colours?: readonly THREE.Color[]; shadow?: boolean; keep?: <T extends {dispose(): void}>(x: T) => T; fate?: KitFate; far?: THREE.BufferGeometry; /** the far shape's own material (a high-detail piece's far twin reads the 1024 atlas) */ farMat?: THREE.Material; /** cells this wide (a high-detail piece: 32 m, so only the near ones wear it) */ span?: number; /** the far shape takes over at NEAR (district.ts cityDetail `lodNear`), not at LOD */ near?: boolean; /** this mesh leaves the lens past this many metres (cityDetail `reach`) */ reach?: number}): THREE.InstancedMesh[] {
  const made: THREE.InstancedMesh[] = [], cells = new Map<string, number[]>(), f = o.fate ?? {}
  const span = o.span ?? (typeof f.detail === 'number' && !f.mid ? 96 : 192)
  puts.forEach((p, i) => { const k = Math.floor(p.x / span) + ':' + Math.floor(p.z / span); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]) })
  for (const idx of cells.values()) {
    const im = new THREE.InstancedMesh(g, m, idx.length); o.keep?.(im as unknown as {dispose(): void})
    idx.forEach((pi, i) => { const p = puts[pi]!; im.setMatrixAt(i, M4.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.ry ?? 0), S.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)))
      if (o.colours) im.setColorAt(i, o.colours[pi]!) })
    im.computeBoundingSphere(); im.castShadow = !!o.shadow; im.receiveShadow = true; im.frustumCulled = true; im.name = o.name
    if (typeof f.whole === 'number') im.userData.whole = f.whole
    if (f.mid) im.userData.mid = true; else if (typeof f.detail === 'number') im.userData.detail = f.detail
    if (o.near) im.userData.lodNear = true
    if (typeof o.reach === 'number') im.userData.reach = o.reach
    if (o.far) {
      // the same instances in a coarse shape, off the lens (district.ts FAR_LAYER) until cityDetail changes the cell over
      const lo = new THREE.InstancedMesh(o.far, o.farMat ?? m, idx.length); o.keep?.(lo as unknown as {dispose(): void})
      lo.instanceMatrix = im.instanceMatrix; if (im.instanceColor) lo.instanceColor = im.instanceColor
      lo.computeBoundingSphere(); lo.castShadow = im.castShadow; lo.receiveShadow = true; lo.name = o.name; lo.layers.mask = 1 << 1
      im.userData.lod = lo; parent.add(lo)
    }
    parent.add(im); made.push(im)
  }
  return made
}

/** the box a car's instance fills in the district (look/district.ts dressKerbs: centre 0.62 m up, 1.72 m wide, 0.62 m
 *  scale, its era's length): a car built standing on the road in metres goes into that frame */
export const CAR_BOX = {y: 0.62, w: 1.72, h: 0.62}
export const carLength = (old: boolean) => (old ? 4.1 : 4.4)
export function carIntoBox(g: THREE.BufferGeometry, old: boolean, turn = 0) {
  return intoBox(g, {x: 0, y: CAR_BOX.y, z: 0}, {x: CAR_BOX.w, y: CAR_BOX.h, z: carLength(old)}, turn)
}
