import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {BAY, STOREY, baysOf, coatAge, coatOf, fitsKit, frontPieces, roofPieces, sheetOf, storeysOf, type FrontTown, type FrontWall, type Put} from './cityFronts'
import {SHADOW_LAYER} from './kit'
import {readsPacked} from './diet'
import {packedPicture} from './packed'

/**
 * LIFE · the city kit, drawn (owner, 22.12.2026: "depth in the city and beautiful, inviting, truly three-dimensional building
 * fronts"). Blender's pieces (scripts/life/blender/city) stand on the real walls as cityFronts.ts lays them:
 *
 *  · near (NEAR m): the full piece, its louvres, rails and reveals; · down the street (MID m): the light level;
 *  · past that: the wall is one flat quad whose shader draws each bay's own picture (the same pieces, photographed straight on),
 *    so the whole city behind costs two triangles a wall and one draw, and has a window where a window is.
 *
 * One material for all of it: two plaster maps and the peeling between them in metres on the wall, one atlas of trims, a leaf
 * atlas for what is cut out. Every house has its own colour, paint, wear and place in the plaster. The instance lists are
 * packed again when he has walked a few metres; a wall that faces away from him is not in them.
 */
const DIR = '/life/city/kit/'
export const REACH = {lite: {near: 15, mid: 52, tree: 150}, desk: {near: 24, mid: 90, tree: 240}} as const
type Info = {cells: number; pieces: Record<string, {w: number; h: number; cell: number; tri: [number, number]}>}
type Level = {kit?: THREE.BufferGeometry; leaf?: THREE.BufferGeometry}
type V = {x: number; z: number}
/** a wall as the packer sees it: its pieces, and where its four corners lie in the far mesh */
type Stood = {w: FrontWall; puts: Put[]; /** works its pieces out again, the same ones */ again: () => Put[]; n: number; vert: number; state: -2 | -1 | 0 | 1; box: Float32Array[]; hollow?: Hollow}
/** a house he can walk into: while he is in it its own front is not drawn (the indoor lens stands where the wall is) */
export type Hollow = {x0: number; x1: number; z0: number; z1: number}
export type CityKit = {
  group: THREE.Group
  /** a house: the walls it shows (each edge of its plan), its roof's middle; returns the walls it took */
  house(walls: FrontWall[], roof: {id: number; x: number; z: number; h: number; r: number; ry: number} | null, o?: Partial<Parameters<typeof frontPieces>[1]>, hollow?: Hollow): void
  /** loose pieces: a yard wall, a tree, a planter */
  put(p: Put[]): void
  /** after the last house: the far mesh is made and the pictures fetched */
  finish(): Promise<void>
  update(eye: V): void
  setEvening(lit: number): void
  counts(): {walls: number; pieces: number; near: number; mid: number; draws: number; triangles: number}
}

const TREE = /^tree_/
/** down the street these carry a drawn railing: bars thinner than a pixel are blended, not cut out, or they break into dots that crawl as he walks */
const RAILED = /^(?:t_bal2?|a_balw?|a_ret|r_rail|g_bars|y_gate)$/
/** what stands out of a wall far enough to throw a shadow: x half width, y from, y to, z from, z to */
const THROWS: Record<string, readonly [number, number, number, number, number][]> = {
  t_bal: [[1.55, -0.16, 0, 0, 1.05], [1.5, 0.5, 0.95, 0.96, 1.02]], t_bal2: [[3.1, -0.16, 0, 0, 1.15], [3.05, 0.5, 0.95, 1.06, 1.12]], t_round: [[3.15, -0.16, 0.93, 0.9, 1.25], [3.0, -0.16, 0, 0, 1.2]],
  t_box: [[1.5, -0.16, 1, 0, 1.05]], t_enc: [[1.6, -0.16, 2.42, 0, 1]], a_bal: [[1.7, -0.15, 0, 0, 1.4]], a_balw: [[1.7, -0.15, 0, 0, 1.4]], a_tentG: [[1.6, 1.7, 2.9, 1.38, 1.72]], a_tentR: [[1.6, 2.1, 2.9, 1.38, 1.72]],
  t_open: [[0.0, 0, 0, 0, 0]], s_cafe: [[1.6, 1.9, 2.5, 0.05, 1.25]], s_grocer: [[1.6, 1.9, 2.5, 0.05, 1.25]], s_kafeneio: [[1.6, 1.9, 2.5, 0.05, 1.25]], s_panto: [[1.6, 1.9, 2.5, 0.05, 1.25]],
  g_door: [[1.1, 2.92, 3.04, 0, 0.85]], a_door: [[1.2, 2.9, 3.02, 0, 0.85]], r_corn: [[1.7, 0, 0.2, 0, 0.26]], y_wall: [[1.7, 0, 1.15, -0.11, 0.11]], y_pier: [[0.23, 0, 1.3, -0.23, 0.23]], k_kerb: [[1, 0, 0.1, -0.09, 0.09]], d_sheets: [[1.2, 0, 0.95, 0.14, 0.2]], d_wash: [[1.2, 0.35, 0.95, 0.14, 0.2]],
}

/* ───────────── the shader ───────────── */
const COMMON = /* glsl */`
uniform sampler2D kWallA, kWallAn, kWallB, kWallBn, kTrim, kTrimN, kAo; uniform float kLit, kReady;
/** the plaster at p (metres on this house's own sheet): colour, relief (xy) and roughness; wear is how much has gone, up is height over the pavement */
void kPlaster(vec2 p, vec2 dx, vec2 dy, vec3 wall, float wear, float up, out vec3 col, out vec2 nrm, out float rgh) {
  vec2 q = p * .25; vec2 qx = dx * .25, qy = dy * .25;
  vec3 a = textureGrad(kWallA, q, qx, qy).rgb, an = textureGrad(kWallAn, q, qx, qy).rgb, b = textureGrad(kWallB, q, qx, qy).rgb, bn = textureGrad(kWallBn, q, qx, qy).rgb;
  float macro = textureGrad(kWallBn, p / 23. + vec2(.37, .61), dx / 23., dy / 23.).b, run = textureGrad(kWallBn, p * vec2(1. / 3.1, 1. / 47.), dx * vec2(1. / 3.1, 1. / 47.), dy * vec2(1. / 3.1, 1. / 47.)).b;
  float h = bn.b * .45 + macro * .9, th = 1.3 - wear * .66 - .12 * (1. - smoothstep(0., 1.1, up)), w = max(.012, fwidth(h) * .6), m = smoothstep(th - w, th + w, h);
  a = mix(vec3(.554, .521, .453), a, mix(.2, .7, smoothstep(.1, .55, wear)));   // fresh paint covers what the old coat shows
  vec3 ca = a * wall * 1.42; ca = mix(ca, vec3(.30, .25, .19), smoothstep(th - .05, th, h) * mix(.08, .28, smoothstep(.2, .55, wear))); ca = mix(ca, vec3(.24, .21, .17), smoothstep(.52, .78, run) * mix(.03, .24, smoothstep(.05, .5, wear)));
  vec3 cb = b * mix(vec3(1.), wall, .45);
  col = mix(mix(ca, cb, m), vec3(.17, .145, .12), (1. - smoothstep(0., .9, up)) * mix(.16, .42, smoothstep(.05, .5, wear)));
  nrm = mix((an.xy * 2. - 1.) * mix(.22, .8, smoothstep(.1, .6, wear)), (bn.xy * 2. - 1.) * 1.25, m); rgh = mix(an.b, .92, m);
}
/** a relief without tangents: the frame is read from how the surface and its picture run across the screen */
vec3 kBend(vec3 pos, vec3 n, vec2 uv, vec2 r) {
  vec3 q0 = dFdx(pos), q1 = dFdy(pos); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, n), q0p = cross(n, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float d = max(dot(T, T), dot(B, B)), k = d == 0. ? 0. : inversesqrt(d); return normalize(T * k * r.x + B * k * r.y + n);
}`
const SHADE = (m: string) => `#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= ${m}; reflectedLight.indirectSpecular *= ${m} * ${m}; reflectedLight.directDiffuse *= .45 + .55 * ${m};`

type Uniforms = Record<string, {value: unknown}>
function kitShader(m: THREE.MeshStandardMaterial, u: Uniforms) {
  m.customProgramCacheKey = () => 'life-city-kit'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 _kit; attribute vec4 iWall; attribute vec4 iPaint; attribute vec2 iUv;
      varying vec2 kUv; varying vec4 kK; varying vec4 kW; varying vec4 kP; varying vec3 kL; flat varying float kKind; flat varying float kCell;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      kKind = _kit.x; kCell = _kit.w; kK = _kit / vec4(1., 255., 255., 1.); kW = iWall; kP = iPaint;
      kUv = (_kit.x < .5 || _kit.x > 3.5) ? uv + iUv : uv; kL = vec3(position.xy, (instanceMatrix * vec4(position, 1.)).y);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}
      varying vec2 kUv; varying vec4 kK; varying vec4 kW; varying vec4 kP; varying vec3 kL; flat varying float kKind; flat varying float kCell; vec2 kR; float kRg, kAoV; vec3 kGlow;`)
      .replace('#include <map_fragment>', `
      vec2 kdx = dFdx(kUv), kdy = dFdy(kUv); kGlow = vec3(0.); kAoV = kK.z;
      if (kKind < .5 || kKind > 3.5) {
        vec3 c; kPlaster(kUv, kdx, kdy, kW.rgb, kW.a, kL.z, c, kR, kRg); diffuseColor.rgb = c;
        if (kKind < .5) { // the shade this piece throws on its own wall; _kit.y says whether it is two bays wide and whether it is turned round
          bool turned = kK.y < .7, wide = (kK.y > .7 && kK.y < .9) || kK.y < .5; float fx = (turned ? -kL.x : kL.x) / ${BAY} + (wide ? 1. : .5), id = kCell + (wide ? step(1., fx) : 0.); if (wide) fx -= step(1., fx);
          kAoV = textureGrad(kAo, (vec2(mod(id, 8.), floor(id / 8.)) + clamp(vec2(fx, kL.y / ${STOREY}), .01, .99)) / 8., kdx / ${(BAY * 8).toFixed(1)}, kdy / ${(STOREY * 8).toFixed(1)}).r; }
      } else {
        vec4 t = textureGrad(kTrim, kUv, kdx, kdy); vec3 n = textureGrad(kTrimN, kUv, kdx, kdy).rgb; float pm = clamp((1. - t.a) * 2., 0., 1.) * kK.y;
        diffuseColor.rgb = t.rgb * mix(vec3(1.), kP.rgb * 1.55, pm); kR = n.xy * 2. - 1.; kRg = n.b;
        // a lamp is on behind the glass, not in the frame: the bars stand dark against the room (they shone round a black pane)
        float kPane = 1. - smoothstep(.16, .4, kRg), kHome = 1. - step(1.5, kP.a); vec3 kRoom = mix(t.rgb, mix(t.rgb * .1, max(t.rgb * vec3(.8, .7, .66), vec3(.37, .3, .3) * mix(.34, 1., smoothstep(.7, 2.3, kL.y)) * (.8 + .2 * sin(kL.x * 2.1 + kP.a * 40.)) * (fract(kP.a * 17.3) > .45 ? 1. - (.14 - .14 * sin(kL.x * 46. + sin(kL.y * 3.) * .5)) * (1. - smoothstep(.5, 1.6, fwidth(kL.x * 46.))) : 1.)), kPane), kHome * kLit);
        if (kKind > 1.5) kGlow = kRoom * mix(vec3(1.), vec3(1.2, .98, .74), step(1.5, kP.a)) * (mix(.22, .8, step(1.5, kP.a)) + step(1. - .62 * kLit, kP.a) * kLit * 1.5) * mix(vec3(1.), vec3(1.25, .92, .6), kLit);
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRg, .06, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = kBend(-vViewPosition, normal, kUv, kR);')
      // by day a pane gives back the street: the sky in its upper half, the houses across the way below (it was a black hole)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += kGlow * kReady;
      if (kKind > 1.5 && kKind < 3.5) { vec3 kV = normalize(vViewPosition), kN = normalize(normal); float kUpR = dot(reflect(-kV, kN), (viewMatrix * vec4(0., 1., 0., 0.)).xyz) + sin(kL.x * 2.3 + kL.z * 1.1) * .05;
        totalEmissiveRadiance += mix(vec3(.24, .225, .2), vec3(.46, .56, .66), smoothstep(-.06, .3, kUpR)) * (.17 + .83 * pow(1. - clamp(dot(kN, kV), 0., 1.), 5.)) * (1. - smoothstep(.16, .4, kRg)) * (1. - kLit) * kReady; }`)
      .replace('#include <aomap_fragment>', SHADE('kAoV'))
  }
}

function farShader(m: THREE.MeshStandardMaterial, u: Uniforms) {
  m.customProgramCacheKey = () => 'life-city-far-2'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aWall; attribute vec4 aPaint; attribute vec4 aGrid; attribute vec2 aUv; attribute float aHide;
      varying vec4 kW; varying vec4 kP; varying vec4 kG; varying vec2 kUv; varying float kUp; flat varying float kCol;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n kW = aWall; kP = aPaint; kG = aGrid; kCol = aGrid.z; kUv = aUv; kUp = position.y; if (aHide > .5) transformed = vec3(0., -50., 0.);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}
      uniform sampler2D kFar, kMask, kPlan; varying vec4 kW; varying vec4 kP; varying vec4 kG; varying vec2 kUv; varying float kUp; flat varying float kCol; vec2 kR; float kRg, kAoV; vec3 kGlow;`)
      .replace('#include <map_fragment>', `
      vec2 kdx = dFdx(kUv), kdy = dFdy(kUv); kGlow = vec3(0.); kAoV = 1.; vec3 c; kPlaster(kUv, kdx, kdy, kW.rgb, kW.a, kUp, c, kR, kRg);
      {
        float col = kCol + floor(kG.x), row = floor(kG.y), kept = row > kG.w - .5 ? 15. : row < 14.5 ? row : 3. + mod(row - 3., 12.); ivec2 at = ivec2(int(mod(col, 1024.)), int(floor(col / 1024.)) * 16 + int(kept)); // planRow()
        float id = floor(texelFetch(kPlan, at, 0).r * 255. + .5); vec2 f = fract(kG.xy), gx = dFdx(kG.xy) / 8., gy = dFdy(kG.xy) / 8.; if (id > 127.5) { id -= 128.; f.x = 1. - f.x; }
        vec2 auv = (vec2(mod(id, 8.), floor(id / 8.)) + clamp(f, .012, .988)) / 8.; vec3 mk = textureGrad(kMask, auv, gx, gy).rgb;
        if (kReady > .5) { if ((id > 38.5 && id < 43.5 || id > 62.5) && mk.r + mk.g + mk.b < .06) discard; // the sky over a parapet or a rail, never a dark window
          vec3 t = textureGrad(kFar, auv, gx, gy).rgb; float wl = smoothstep(.35, .65, mk.r); c = mix(t * mix(vec3(1.), kP.rgb * 1.55, mk.g), c, wl); kAoV = mix(1., mk.b, .9); kR *= wl; kRg = mix(.6, kRg, wl);
          float win = (1. - wl) * (1. - mk.g); float lit = step(1. - .4 * kLit, fract(sin(dot(vec2(col, row), vec2(12.9898, 78.233))) * 43758.5453)); kGlow = t * win * lit * kLit * vec3(1.9, 1.4, .9); }
      }
      diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRg, .1, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = kBend(-vViewPosition, normal, kUv, kR);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += kGlow;')
      .replace('#include <aomap_fragment>', SHADE('kAoV'))
  }
}

/** a branch between the lens and him opens like a curtain: nothing of it within 1.8 m is drawn, all of it from 3 m on (24.12.2026: the creeper opposite the main gate hid the gate and him) */
const NEAR_LEAF = 'if (smoothstep(1.8, 3., length(vViewPosition)) <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;\n'
export function leafShader(m: THREE.MeshStandardMaterial, rail = false) {
  m.customProgramCacheKey = () => (rail ? 'life-city-rail-3' : 'life-city-leaf-3')
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kit; varying float kAoV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nkAoV = _kit.z / 255.;')
    // a leaf is lit as the crown it belongs to, whichever side of its card is seen, and lets a little of the sun through
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float kAoV;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(normalize(vNormal) * .72 + (viewMatrix * vec4(0., 1., 0., 0.)).xyz * .5); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <alphatest_fragment>', NEAR_LEAF + (rail ? 'diffuseColor.a = min(1., diffuseColor.a * 1.5);\n' : '{ vec3 ng = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(.06, .34, abs(dot(ng, normalize(vViewPosition)))); }\ndiffuseColor.a *= 1. + min(.7, max(0., .5 * log2(max(dot(dFdx(vMapUv * 1024.), dFdx(vMapUv * 1024.)), dot(dFdy(vMapUv * 1024.), dFdy(vMapUv * 1024.)))))) * .35;\n') + '#include <alphatest_fragment>\ndiffuseColor.rgb *= mix(vec3(.4, .46, .34), vec3(.8, .84, .74), kAoV);')
      // no shine on a leaf: at the rim of a crown the sheen of a smooth ball turned whole branches white
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.); material.specularF90 = 0.;')
      .replace('#include <aomap_fragment>', SHADE('mix(.5, 1., kAoV)'))
  }
}

/* ───────────── the pieces, fetched once a visit ───────────── */
type Pack = {info: Info; level(name: string, l: 0 | 1, flip: boolean): Level; tex: Record<string, THREE.Texture>; leaf: THREE.Texture}
const PACKS = new Map<boolean, Promise<Pack | null>>()
export type PackLoader = (lite: boolean) => Promise<Pack | null>
let LOAD: PackLoader = fetchPack
/** the unit tests hand their own pack in; null puts the real one back */
export function setCityPack(l: PackLoader | null) { PACKS.clear(); LOAD = l ?? fetchPack }
/** one download for the visit; one that failed is forgotten, so the next ask fetches again */
const loadPack = (lite: boolean) => { let p = PACKS.get(lite); if (!p) { p = LOAD(lite).catch(() => null); const q = p; PACKS.set(lite, q); void q.then(r => { if (!r && PACKS.get(lite) === q) PACKS.delete(lite) }) } return p }

/** the road picture's part with no patch and no crack in it (tiles.py `ground`: clear whichever way up the file is read), and where the patches show */
export const ROAD_FREE = {x: .24, y: .68, w: .28, h: .63}
const ROAD_PLAIN = `vec2 roadPlain(vec2 p) { vec2 q = p / vec2(${ROAD_FREE.w}, ${ROAD_FREE.h}); return vec2(${ROAD_FREE.x}, ${ROAD_FREE.y}) + abs(fract(q * .5) * 2. - 1.) * vec2(${ROAD_FREE.w}, ${ROAD_FREE.h}); }
// (the picture laid backwards has its bumps the other way round)
vec2 roadTurn(vec2 p) { vec2 q = fract(p / vec2(${ROAD_FREE.w}, ${ROAD_FREE.h}) * .5); return vec2(q.x < .5 ? -1. : 1., q.y < .5 ? -1. : 1.); }
float roadMended(vec2 p) { return smoothstep(.38, .46, sin(p.x * 1.9 + 2. * sin(p.y * .7)) * sin(p.y * 2.3 + 2. * sin(p.x * .9))); }
`
/** the road's bumps go with its picture: the plain part (turned where it is laid backwards), the patch's own under a patch */
export const roadBumps = (chunk: string): string => chunk.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', 'mix((texture2D(normalMap, roadPlain(vNormalMapUv)).xyz * 2. - 1.) * vec3(roadTurn(vNormalMapUv), 1.), texture2D(normalMap, vNormalMapUv).xyz * 2. - 1., roadMended(vNormalMapUv))')
/** a picture for the ground from the same set: `pave` (4 m) or `road` (8 m) */
export function cityGround(m: THREE.MeshStandardMaterial, name: 'pave' | 'road', o: {lite: boolean; /** metres one step of the mesh's uv covers */ unit: number; /** or how often the picture repeats over the whole piece */ times?: [number, number]; tint?: string; keep: <T extends {dispose(): void}>(v: T) => T}) {
  const metres = name === 'pave' ? 4 : 8, tl = new THREE.TextureLoader()
  const t = (k: string, srgb: boolean) => { const x = o.keep(tl.load(`${DIR}${name}-${k}-${o.lite ? 'm' : 'd'}.webp`)); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.repeat.set(...(o.times ?? [o.unit / metres, o.unit / metres])); return x }
  /* the baked tiles are wet-dark: the street's are pale concrete (its tint comes with its picture, never before it) */
  const to = new THREE.Color(o.tint ?? '#ffffff'), was = m.color.clone(); if (name === 'road') to.multiplyScalar(o.lite ? 1.4 : 1.55); else { to.r *= 2.35; to.g *= 2.45; to.b *= 2.65 }
  // the hour of the day (look/daylight.ts) paints the ground over its first colour, and may have done so before the picture
  // came: the new colour is left where it reads it, and what it has painted until now is turned by the same measure
  const pale = () => { m.color.r *= to.r / Math.max(1e-4, was.r); m.color.g *= to.g / Math.max(1e-4, was.g); m.color.b *= to.b / Math.max(1e-4, was.b); m.userData.groundCol = to }
  if (readsPacked()) {
    // a phone's are packed for its card (look/packed.ts): they join the ground when they are there, and it is plain until then
    const put = (k: 'map' | 'normalMap', n: string, srgb: boolean) => void packedPicture(`${DIR}${name}-${n}.ktx2`).then(x => { o.keep(x); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.repeat.set(...(o.times ?? [o.unit / metres, o.unit / metres])); m[k] = x; if (srgb) pale(); m.needsUpdate = true }, () => { if (typeof document === 'undefined') return; m[k] = t(n, srgb); if (srgb) pale(); m.needsUpdate = true })
    put('map', 'col', true); put('normalMap', 'nr', false)
  } else { m.map = t('col', true); m.normalMap = t('nr', false); m.color.copy(to) }
  m.normalScale.setScalar(0.8); m.roughnessMap = null; m.userData.cityGround = true
  // the same four metres never look the same twice: a slow stain over the paving, read from the picture's own small sizes.
  // A road is worn grey with a mended patch here and there: its picture carries three patches in every eight metres, so most
  // of it is read from the part with none (that part laid back and forth, its clouds evened out), and the patches show on about a fifth of it
  m.onBeforeCompile = s => { s.fragmentShader = (name === 'road' ? s.fragmentShader.replace('#include <common>', '#include <common>\n' + ROAD_PLAIN)
    .replace('#include <normal_fragment_maps>', roadBumps(THREE.ShaderChunk.normal_fragment_maps)) : s.fragmentShader).replace('#include <map_fragment>', `#include <map_fragment>
    #ifdef USE_MAP
    ${name === 'road' ? '{ vec2 q = roadPlain(vMapUv); vec3 worn = texture2D(map, q).rgb * mix(1., textureLod(map, q, 12.).g / max(texture2D(map, q, 5.).g, .01), .8); diffuseColor.rgb = diffuse * mix(worn, sampledDiffuseColor.rgb, roadMended(vMapUv)); }' : ''}
    { float a = texture2D(map, vMapUv * .093 + .31, 4.).g, b = texture2D(map, vMapUv * .031 + .17, 5.).g, k = (a + b) * ${name === 'pave' ? '2.35' : '9.5'}; diffuseColor.rgb *= clamp(k * k, ${name === 'pave' ? '.62, 1.4' : '.8, 1.2'}); }
    #endif`) }
  m.customProgramCacheKey = () => 'life-city-ground-3-' + name; m.needsUpdate = true
}

async function fetchPack(lite: boolean): Promise<Pack | null> {
  if (typeof window === 'undefined') return null
  const tl = new THREE.TextureLoader(), T = lite ? 'm' : 'd'
// a phone reads the walls and the leaves packed for its card, at the desk's own sharpness (scripts/life/studio/phone-pictures.mjs)
  const phone = readsPacked()
  const tex = (n: string, srgb: boolean, repeat: boolean) => (phone && /-[md]$/.test(n) ? packedPicture(`${DIR}${n.replace(/-[md]$/, '')}.ktx2`).catch(() => tl.loadAsync(`${DIR}${n}.webp`)) : tl.loadAsync(`${DIR}${n}.webp`)).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = lite ? 4 : 8; return t })
  const names = [['kWallA', `wall-a-col-${T}`, true, true], ['kWallAn', `wall-a-nr-${T}`, false, true], ['kWallB', `wall-b-col-${T}`, true, true], ['kWallBn', `wall-b-nr-${T}`, false, true], ['kTrim', `trim-col-${T}`, true, false], ['kTrimN', `trim-nr-${T}`, false, false], ['kAo', 'kit-ao', false, false], ['kFar', 'far-col', true, false], ['kMask', 'far-mask', false, false], ['leaf', `leaf-col-${T}`, true, false]] as const
  const [g, info, ...ts] = await Promise.all([new GLTFLoader().loadAsync(`${DIR}kit.glb`), fetch(`${DIR}kit.json`).then(r => r.json() as Promise<Info>), ...names.map(n => tex(n[1], n[2], n[3]))])
  const geo = new Map<string, THREE.BufferGeometry>()
  g.scene.updateMatrixWorld(true)
  g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) geo.set((m.userData.name as string | undefined) ?? m.name, unpack(m)) })
  const all = Object.fromEntries(names.map((n, i) => [n[0], ts[i]!])) as Record<string, THREE.Texture>, flips = new Map<string, THREE.BufferGeometry | undefined>()
  const get = (key: string, flip: boolean) => { const a = geo.get(key) ?? geo.get(key.replaceAll('.', '')); if (!flip || !a) return a; let b = flips.get(key); if (!b) { b = mirrored(a); flips.set(key, b) } return b }
  const {leaf, ...rest} = all
  return {info, level: (n, l, flip) => ({kit: get(`${n}.${l}.kit`, flip), leaf: get(`${n}.${l}.leaf`, flip)}), tex: rest, leaf: leaf!}
}
/** the file's short numbers as metres */
function unpack(m: THREE.Mesh): THREE.BufferGeometry {
  const g = m.geometry, a = g.getAttribute('position'), pos = new Float32Array(a.count * 3), k = m.matrixWorld.elements[0]!
  for (let i = 0; i < a.count; i++) { pos[i * 3] = a.getX(i) * k; pos[i * 3 + 1] = a.getY(i) * k; pos[i * 3 + 2] = a.getZ(i) * k }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', g.getAttribute('normal')); out.setAttribute('uv', g.getAttribute('uv')); out.setAttribute('_kit', g.getAttribute('_kit') ?? g.getAttribute('_KIT')); out.setIndex(g.index); return out
}
/** the same piece turned left for right (a round balcony that ends on the other side), its faces still facing out */
export function mirrored(a: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = a.clone(), p = g.getAttribute('position') as THREE.BufferAttribute, n0 = a.getAttribute('normal'), n = new Float32Array(n0.count * 3)
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n[i * 3] = -n0.getX(i); n[i * 3 + 1] = n0.getY(i); n[i * 3 + 2] = n0.getZ(i) }
  // (a wall's shade is read from its own picture: 100 less says it is turned)
  const k = g.getAttribute('_kit') as THREE.BufferAttribute | undefined; if (k) for (let i = 0; i < k.count; i++) if (k.getX(i) === 0) k.setY(i, k.getY(i) - 100)
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t) }
  return g
}

/** the far picture's cell for a piece: an awning hangs over the bay it was put on, so the two have cells of their own
 *  (AWNED on: door and awning in one picture, scripts/life/city/far-awnings.py). It used to take the bay's place, and the
 *  bay under it was a hole through the house (seen 23.12.2026) */
export const AWNED = 48
export function farCell(m: string, cell: number, under: number, pieces: Record<string, {cell: number}>): number {
  const g = m === 'a_tentG'; if (!g && m !== 'a_tentR') return cell
  return AWNED + (under === pieces.a_balw?.cell ? 2 : 0) + (g ? 0 : 1)
}

/** the far picture's plan keeps sixteen rows a bay: the storeys 0-14, and the roof's edge on the last. A house taller than
 *  that repeats its storeys 3-14; it used to repeat the roof's edge, and every tower was a black slab (seen 23.12.2026).
 *  The far shader says the same in its own words. */
export const planRow = (row: number, storeys: number): number => (row >= storeys ? 15 : row <= 14 ? row : 3 + ((row - 3) % 12))

/* ───────────── a growing list of one piece ───────────── */
class Run {
  n = 0; mesh: THREE.InstancedMesh; private cap: number
  constructor(private parent: THREE.Object3D, private g: THREE.BufferGeometry, private mat: THREE.Material, private rich: boolean, private name: string) { this.cap = 8; this.mesh = this.make(8) }
  private make(cap: number) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(this.g.attributes)) g.setAttribute(k, a); g.setIndex(this.g.index)
    if (this.rich) for (const [k, s] of [['iWall', 4], ['iPaint', 4], ['iUv', 2]] as const) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a) }
    const m = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = this.name; m.count = 0; m.visible = false; this.parent.add(m); return m
  }
  add(m: Float32Array, wall: Float32Array, paint: Float32Array, u: number, v: number) {
    if (this.n === this.cap) { const was = this.mesh; this.cap *= 2; this.mesh = this.make(this.cap); (this.mesh.instanceMatrix.array as Float32Array).set(was.instanceMatrix.array as Float32Array); if (this.rich) for (const k of ['iWall', 'iPaint', 'iUv']) (this.mesh.geometry.getAttribute(k).array as Float32Array).set(was.geometry.getAttribute(k).array as Float32Array); this.parent.remove(was); was.dispose(); was.geometry.dispose() }
    const i = this.n++; (this.mesh.instanceMatrix.array as Float32Array).set(m, i * 16)
    if (this.rich) { const g = this.mesh.geometry; (g.getAttribute('iWall').array as Float32Array).set(wall, i * 4); (g.getAttribute('iPaint').array as Float32Array).set(paint, i * 4); const uv = g.getAttribute('iUv').array as Float32Array; uv[i * 2] = u; uv[i * 2 + 1] = v }
  }
  close() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; if (this.rich) for (const k of ['iWall', 'iPaint', 'iUv']) m.geometry.getAttribute(k).needsUpdate = true }
}

const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
const rgb = (h: string) => { C.set(h); return [C.r, C.g, C.b] as const }
/** a loose thing keeps its shape; a piece of the wall is stretched with its bay */
const DEEP = /^(?:d_|tree_|k_|r_(?:solar|tank|aerial|wash|hut)|y_)/
function matrixOf(p: Put): Float32Array { M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.ry), S.set(p.sx, p.sy, DEEP.test(p.m) ? p.sx : 1)); return new Float32Array(M.elements) }

/** what hangs off a wall down to the pavement never hides somebody he is sent to meet */
export const clearOf = (list: Put[], folk?: readonly {x: number; z: number}[]): Put[] => !folk?.length ? list : list.filter(p => !(p.m === 'd_boug' || p.m === 'd_climb') || !folk.some(f => Math.hypot(f.x - p.x, f.z - p.z) < 3.2))
export function createCityKit(x: {parent: THREE.Object3D; lite: boolean; town: FrontTown; year: number; night: boolean; shadow: boolean; /** where people he meets stand (`clearOf`) */ folk?: readonly {x: number; z: number}[]; keep: <T extends {dispose(): void}>(v: T) => T; /** puts pictures on the card at this device's size, before a wall reads them */ send?: (ts: THREE.Texture[]) => Promise<void>}): CityKit {
  const G = new THREE.Group(); G.name = 'city-kit'; x.parent.add(G)
  const R = x.lite ? REACH.lite : REACH.desk, stood: Stood[] = [], loose: {p: Put; m: Float32Array}[] = [], white = (() => { const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); t.needsUpdate = true; return x.keep(t) })()
  const u: Uniforms = {kLit: {value: x.night ? 1 : 0}, kReady: {value: 0}}; for (const k of ['kWallA', 'kWallAn', 'kWallB', 'kWallBn', 'kTrim', 'kTrimN', 'kAo', 'kFar', 'kMask', 'kPlan']) u[k] = {value: white}
  const kitMat = x.keep(new THREE.MeshStandardMaterial({roughness: 1, metalness: 0})), farMat = x.keep(new THREE.MeshStandardMaterial({roughness: 1, metalness: 0}))
  kitShader(kitMat, u); farShader(farMat, u)
  // these live in the shader's own uniforms: whoever cuts, frees or restores the street's pictures asks for them here
  const pictures = () => [...new Set(Object.values(u).map(v => v.value).filter((v): v is THREE.Texture => !!(v as THREE.Texture | null)?.isTexture))]; kitMat.userData.pictures = farMat.userData.pictures = pictures
  // the far wall: position, normal, colours, the bays' grid
  const far = {pos: [] as number[], nor: [] as number[], wall: [] as number[], paint: [] as number[], grid: [] as number[], uv: [] as number[], idx: [] as number[]}; let columns = 0
  const plan: {start: number; puts: Put[]; fl: number}[] = []
  const coats: {x: number; z: number; wall: string}[] = []
  let farMesh: THREE.Mesh | null = null, hide: THREE.BufferAttribute | null = null, pack: Pack | null = null, leafMat: THREE.MeshStandardMaterial | null = null, railMat: THREE.MeshStandardMaterial | null = null, at: V | null = null, gone = false
  let farTris = 0; const NONE: never[] = []
  const runs = new Map<string, Run>(), tally = {near: 0, mid: 0}
  let boxes: THREE.InstancedMesh | null = null, within: Hollow | null = null
  const wallQuad = (w: FrontWall, puts: Put[]) => {
    const n = baysOf(w.L), fl = storeysOf(w.h), one = puts[0]!, sheet = sheetOf(puts.find(p => p.cell) ?? one), [r, g, b] = rgb(one.wall), [pr, pg, pb] = rgb(one.paint), top = 0.8 * w.h / (fl * STOREY), v = far.pos.length / 3, start = columns
    const ry = Math.atan2(w.nx, w.nz), tx = Math.cos(ry), tz = -Math.sin(ry), fwd = (w.e.x - w.a.x) * tx + (w.e.z - w.a.z) * tz >= 0, A = fwd ? w.a : w.e, E = fwd ? w.e : w.a
    columns += n
    for (const [q, gx] of [[A, 0], [E, n], [E, n], [A, 0]] as const) { const hi = far.pos.length / 3 - v > 1; far.pos.push(q.x, (w.y0 ?? 0) + (hi ? w.h + top : 0), q.z); far.nor.push(w.nx, 0, w.nz); far.wall.push(r, g, b, one.wear); far.paint.push(pr, pg, pb, one.lit); far.grid.push(gx, hi ? fl + 0.8 / STOREY : 0, start, fl); far.uv.push(sheet.u + gx * BAY, sheet.v + (hi ? fl * STOREY + 0.8 : 0)) }
    far.idx.push(v, v + 1, v + 2, v, v + 2, v + 3); plan.push({start, puts, fl}); return v
  }
  const api: CityKit = {
    group: G,
    house(walls, roof, o, hollow) {
      const took: FrontWall[] = []; let first: Put | undefined
      // its own coat of paint, unlike the houses round it, and its own years since the painters
      const lead = walls.find(fitsKit), c = lead && {x: walls.reduce((s, w) => s + w.a.x, 0) / walls.length, z: walls.reduce((s, w) => s + w.a.z, 0) / walls.length}
      const coat = lead && c ? {wall: coatOf(lead.id, x.town, coats.filter(q => Math.hypot(q.x - c.x, q.z - c.z) < 38).map(q => q.wall)), wear: coatAge(lead.id)} : {}
      if (c && coat.wall) coats.push({...c, wall: coat.wall})
      for (const w of walls) {
        if (!fitsKit(w)) continue
        const how = {town: x.town, year: x.year, ...coat, ...o, ...(first ? {wall: first.wall, paint: first.paint, wear: first.wear} : {})}, again = () => clearOf(frontPieces(w, how), x.folk), puts = again(); if (!puts.length) continue
        first ??= puts[0]; took.push(w); stood.push({w, puts, again, n: puts.length, vert: wallQuad(w, puts), state: -1, box: [], hollow})
      }
      if (roof) for (const p of roofPieces(roof, x.town, x.year)) loose.push({p, m: matrixOf(p)})
    },
    put(list) { for (const p of list) loose.push({p, m: matrixOf(p)}) },
    async finish() {
      if (far.idx.length) {
        const g = x.keep(new THREE.BufferGeometry()), f = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
        f('position', far.pos, 3); f('normal', far.nor, 3); f('aWall', far.wall, 4); f('aPaint', far.paint, 4); f('aGrid', far.grid, 4); f('aUv', far.uv, 2)
        hide = new THREE.BufferAttribute(new Uint8Array(far.pos.length / 3), 1); hide.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aHide', hide); g.setIndex(far.idx); g.computeBoundingSphere()
        farMesh = new THREE.Mesh(g, farMat); farMesh.name = 'district-buildings'; farMesh.receiveShadow = true; farMesh.userData.cityFar = true; G.add(farMesh); farTris = far.idx.length / 3; for (const l of Object.values(far)) l.length = 0
      }
      let got = await loadPack(x.lite)
      // a street without its windows is asked for again, twice: a phone's line drops a file now and then
      if (typeof window !== 'undefined') for (const ms of [1500, 5000]) { if (got || gone) break; await new Promise(r => setTimeout(r, ms)); got = await loadPack(x.lite) }
      if (!got || gone) return
      if (x.send) { await x.send([...Object.values(got.tex), got.leaf]); if (gone) return }
      pack = got
      const rows = Math.ceil(columns / 1024) * 16, data = new Uint8Array(1024 * Math.max(16, rows)).fill(255 - 128)
      for (const {start, puts, fl} of plan) for (const p of puts) if (p.cell) {
        const [b, f] = p.cell, c = pack.info.pieces[p.m], row = planRow(f, fl); if (!c || c.cell < 0 || (f < fl && f > 14)) continue
        const wide = c.w > 5; for (let h = 0; h < (wide ? 2 : 1); h++) { const col = start + b + h, at = (Math.floor(col / 1024) * 16 + row) * 1024 + col % 1024, id = farCell(p.m, c.cell + (p.flip && wide ? 1 - h : h), data[at]!, pack.info.pieces); data[at] = id + (p.flip ? 128 : 0) }
      }
      // two hundred thousand pieces were held for the whole town, for the few walls whose windows he can make out (30.12.2026): the far
      // picture has them now, and a wall works out its own again when he comes near it
      plan.length = 0; for (const s of stood) if (s.state < 0) { s.puts = NONE; s.box = NONE }
      const pt = x.keep(new THREE.DataTexture(data, 1024, data.length / 1024, THREE.RedFormat)); pt.minFilter = pt.magFilter = THREE.NearestFilter; pt.unpackAlignment = 1; pt.needsUpdate = true
      for (const [k, t] of Object.entries(pack.tex)) if (u[k]) u[k]!.value = t
      u.kPlan!.value = pt; u.kReady!.value = 1
      leafMat = x.keep(new THREE.MeshStandardMaterial({map: pack.leaf, roughness: 0.75, metalness: 0, alphaTest: 0.42, side: THREE.DoubleSide})); leafShader(leafMat)
      railMat = x.keep(new THREE.MeshStandardMaterial({map: pack.leaf, roughness: 0.75, metalness: 0, transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide})); leafShader(railMat, true)
      if (at) { const e = at; at = null; api.update(e) }
    },
    setEvening(lit) { u.kLit!.value = Math.max(0, Math.min(1, lit)) },
    update(eye) {
      const home = stood.find(s => s.hollow && eye.x > s.hollow.x0 && eye.x < s.hollow.x1 && eye.z > s.hollow.z0 && eye.z < s.hollow.z1)?.hollow ?? null
      if (at && home === within && Math.hypot(at.x - eye.x, at.z - eye.z) < 2.5) return
      within = home
      at = {x: eye.x, z: eye.z}; if (!pack || !leafMat) return
      for (const r of runs.values()) r.n = 0
      tally.near = tally.mid = 0
      const wall = new Float32Array(4), paint = new Float32Array(4), casts: number[] = []
      const lay = (p: Put, m: Float32Array, l: 0 | 1) => {
        const key = p.m + l + (p.flip ? '~' : ''), g = pack!.level(p.m, l, !!p.flip)
        for (const part of ['kit', 'leaf'] as const) { const geo = g[part]; if (!geo) continue
          let r = runs.get(key + part); if (!r) { r = new Run(G, geo, part === 'kit' ? kitMat : l === 1 && RAILED.test(p.m) ? railMat! : leafMat!, part === 'kit', `city-${key}-${part}`); runs.set(key + part, r) }
          if (part === 'kit') { const [a, b, c] = rgb(p.wall), [d, e, f] = rgb(p.paint); wall[0] = a; wall[1] = b; wall[2] = c; wall[3] = p.wear; paint[0] = d; paint[1] = e; paint[2] = f; paint[3] = p.lit }
          r.add(m, wall, paint, p.u, p.v) }
        if (l === 0) tally.near++; else tally.mid++
      }
      const cast = (p: Put) => { if (x.shadow) for (const [hw, y0, y1, z0, z1] of THROWS[p.m] ?? []) if (hw) casts.push(p.x, p.y, p.z, p.ry, hw * p.sx, y0 * p.sy, y1 * p.sy, z0, z1) }
      let flip = false
      for (const s of stood) {
        const {a, e, nx, nz, L} = s.w, t = Math.max(0, Math.min(1, ((eye.x - a.x) * (e.x - a.x) + (eye.z - a.z) * (e.z - a.z)) / (L * L))), d = Math.hypot(a.x + (e.x - a.x) * t - eye.x, a.z + (e.z - a.z) * t - eye.z)
        const front = (eye.x - a.x) * nx + (eye.z - a.z) * nz > -4, state = s.hollow && s.hollow === within ? -2 : !front || d > R.mid ? -1 : d < R.near ? 0 : 1
        if (state !== s.state && hide) { s.state = state; const v = state === -1 ? 0 : 1; for (let i = 0; i < 4; i++) hide.setX(s.vert + i, v); flip = true }
        if (state < 0) { if (s.box.length) { s.puts = NONE; s.box = NONE } continue }
        if (!s.box.length) { if (!s.puts.length) s.puts = s.again(); s.box = s.puts.map(matrixOf) }
        s.puts.forEach((p, i) => {
          // the storeys over the second are light even beside him: they are ten metres from his eye
          const l = state === 0 && Math.hypot(p.x - eye.x, p.z - eye.z, Math.max(0, p.y - 1.6)) < R.near ? 0 : 1; if (l === 1 && (p.m === 'd_cable' || d > R.mid * 0.6 && p.m.startsWith('d_'))) return // (a wire thinner than a pixel is a row of flickering dashes: only beside him)
          lay(p, s.box[i]!, l); if (d < 30) cast(p)
        })
      }
      for (const {p, m} of loose) { if (p.when && !p.when()) continue; const d = Math.hypot(p.x - eye.x, p.z - eye.z), tree = TREE.test(p.m), small = /^[dyk]_/.test(p.m); if (d > (tree ? R.tree : !small ? R.tree * 0.75 : p.m[0] === 'k' ? R.mid * 0.8 : R.mid)) continue; lay(p, m, d < R.near && p.y < 6 ? 0 : 1); if (d < 24) cast(p) }
      for (const r of runs.values()) r.close()
      if (flip && hide) hide.needsUpdate = true
      if (x.shadow) {
        const n = casts.length / 9; if (!boxes || boxes.instanceMatrix.count < n) { if (boxes) { G.remove(boxes); boxes.dispose() } boxes = new THREE.InstancedMesh(x.keep(new THREE.BoxGeometry(1, 1, 1)), kitCaster(x.keep), Math.max(64, n * 2)); boxes.name = 'city-shade'; boxes.castShadow = true; boxes.frustumCulled = false; boxes.layers.set(SHADOW_LAYER); G.add(boxes) }
        for (let i = 0; i < n; i++) { const [px, py, pz, ry, hw, y0, y1, z0, z1] = casts.slice(i * 9, i * 9 + 9) as [number, number, number, number, number, number, number, number, number], zz = (z0 + z1) / 2; M.compose(P.set(px + Math.sin(ry) * zz, py + (y0 + y1) / 2, pz + Math.cos(ry) * zz), Q.setFromAxisAngle(UP, ry), S.set(hw * 2, Math.max(0.05, y1 - y0), Math.max(0.05, z1 - z0))); boxes.setMatrixAt(i, M) }
        boxes.count = n; boxes.instanceMatrix.needsUpdate = true
      }
    },
    counts() { let draws = farMesh ? 1 : 0, triangles = farTris; for (const r of runs.values()) if (r.n) { draws++; triangles += r.n * (r.mesh.geometry.index!.count / 3) } return {walls: stood.length, pieces: stood.reduce((n, s) => n + s.n, loose.length), near: tally.near, mid: tally.mid, draws, triangles} },
  }
  x.keep({dispose() { gone = true; for (const r of runs.values()) r.mesh.dispose(); boxes?.dispose() }})
  return api
}
const kitCaster = (keep: <T extends {dispose(): void}>(v: T) => T) => keep(new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}))
