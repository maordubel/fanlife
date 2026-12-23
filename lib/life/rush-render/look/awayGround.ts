/**
 * LIFE · THE THREE AWAY GROUNDS, the picture (docs/rules/life-three-away-grounds.md). The grounds are modelled and lit in
 * Blender (scripts/life/blender/grounds/); this lays them where the club's own terrace stands, fills them with people on
 * the places `hood/away/slots.ts` gives, and hangs what only a night knows: our colours on our end, theirs on the rest.
 * Only tonight's ground is ever fetched. If a file fails, nothing here appears and the old stand stays.
 */
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type {AwayGround} from '@/lib/life/hood/away/ground'
import {GROUND_LIGHT, endSlots, farStretches, railCloths, type Slot} from '@/lib/life/hood/away/slots'
import {AWAY_PLAN, type Strip} from '@/lib/life/hood/away/way'
import type {StandPlan} from '@/lib/life/hood/places/stand'
import SPOTS from '@/lib/life/hood/away/spots.json'
import {PROPS, instanceProp, type PropId} from './props'
import {rowBody, standCrowd, type StandCrowd} from './standCrowd'
import {HAIR, SKIN_TONES} from '../palette'

export const GROUNDS_ROOT = '/life/grounds/'
/** each bake's own scale (build.py: MOOD['scale']), undone here */
const LIGHT: Readonly<Record<AwayGround, number>> = {quarter: 1.6, bowl: 1.5, europe: 1.7}
const SKY: Readonly<Record<AwayGround, readonly [string, string, string]>> = {quarter: ['#5f7fb4', '#c3a9b4', '#f0b48c'], bowl: ['#070d22', '#14244e', '#3b4f86'], europe: ['#03050c', '#0a1124', '#1b2540']}
/** where the light comes out of: heads of the masts, the strip under the roof (a haze hangs round each) */
const LAMPS: Readonly<Record<AwayGround, readonly (readonly [number, number, number, number])[]>> = {
  quarter: [[-52, 20, -24, 15], [52, 20, -30, 15], [-52, 20, -124, 15], [52, 20, -124, 15]],
  bowl: [[-66, 47.5, -8, 46], [66, 47.5, -8, 46], [-92, 47.5, -196, 52], [92, 47.5, -196, 52]],
  europe: [[-10, 16.2, -137, 34], [-34, 16.2, -137, 34], [14, 16.2, -137, 34], [-48, 16.2, -110, 34], [-48, 16.2, -78, 34], [-48, 16.2, -48, 34], [28, 16.2, -110, 34], [28, 16.2, -78, 34], [28, 16.2, -48, 34]],
}
const WAY_LAMPS: Readonly<Record<AwayGround, readonly (readonly [number, number, number, number])[]>> = {quarter: [[-9, 22.5, -8, 9], [9.5, 22.5, -9, 9]], bowl: [[-30, 53, -26, 40], [30, 53, -26, 40]], europe: [[0, 16, -1, 36]]}
const HAZE: Readonly<Record<AwayGround, number>> = {quarter: 0.3, bowl: 0.55, europe: 0.3}

/* ───────────── the files ───────────── */
export type GroundFiles = {scene: T.Object3D; tex: Map<string, T.Texture>; light: Map<string, T.Texture>; /** the matchday pieces of this ground: a van, a cart, a tree's sheet */ bits: Map<string, T.Mesh | T.Texture>}
const SOLID = ['concrete', 'concrete-old', 'plaster', 'corrugated', 'asphalt', 'paving', 'grass', 'metal', 'roof', 'shutter'] as const
/** the build's list of where the game's own pieces stand: [x, floor, z, turn, width, height, depth] */
type Spots = Partial<Record<'near' | 'far' | 'way', Record<string, number[][]>>>
const spotsOf = (g: AwayGround) => (SPOTS as unknown as Record<string, Spots>)[g] ?? {}
/** the matchday pieces a ground stands ('@' in the build's list) */
export const bitsOf = (g: AwayGround): string[] => [...new Set(Object.values(spotsOf(g)).flatMap(z => Object.keys(z ?? {})).filter(k => k[0] === '@').map(k => k.slice(1)))]
const bitUrl = (id: string, lite: boolean) => `${GROUNDS_ROOT}bits/${id}${id.startsWith('tree') ? `-${lite ? 256 : 512}.webp` : '.glb'}`
export const groundFiles = (g: AwayGround, lite: boolean) => ({glb: `${GROUNDS_ROOT}${g}/ground${lite ? '-lite' : ''}.glb`, light: (['near', 'far', 'way'] as const).map(z => [z, `${GROUNDS_ROOT}${g}/${z}-light-${lite ? 1024 : 2048}.webp`] as const),
  tex: (names: readonly string[]) => names.flatMap(n => { const px = n === 'mesh' ? 256 : n === 'wear' || lite ? 512 : 1024; return [[n, `${GROUNDS_ROOT}tex/${n}-${px}.webp`] as const, ...(FLAT.includes(n) ? [] : [[`${n}-n`, `${GROUNDS_ROOT}tex/${n}-n-${px}.webp`] as const])] })})
/** surfaces with no relief map of their own */
const FLAT = ['mesh', 'metal', 'wear']
type Load = (g: AwayGround, lite: boolean) => Promise<GroundFiles | null>
const CACHE = new Map<string, Promise<GroundFiles | null>>()
let LOAD: Load = fetchGround
/** test seam: a harness hands in its own loader, or null for the real one */
export function setAwayGroundLoader(l: Load | null) { CACHE.clear(); LOAD = l ?? fetchGround }
export function loadAwayGround(g: AwayGround, lite: boolean) {
  const k = `${g}/${lite}`; let p = CACHE.get(k)
  if (!p) { p = LOAD(g, lite).catch(() => null).then(r => { if (!r) CACHE.delete(k); return r }); CACHE.set(k, p) }   // a failure is tried again another night
  return p
}
async function fetchGround(g: AwayGround, lite: boolean): Promise<GroundFiles | null> {
  if (typeof window === 'undefined') return null
  const f = groundFiles(g, lite), tl = new T.TextureLoader(), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), gltf = await gl.loadAsync(f.glb)
  const used = new Set<string>(); gltf.scene.traverse(o => { const m = zoneOf(o)?.mat; if (m && ((SOLID as readonly string[]).includes(m) || m === 'mesh')) used.add(m); if (m === 'plaster' || g === 'europe') used.add('wear') })
  const take = async (url: string, tile: boolean) => { const t = await tl.loadAsync(url); t.colorSpace = /-n-\d|\/wear-/.test(url) ? T.NoColorSpace : T.SRGBColorSpace; t.flipY = false; t.anisotropy = lite ? 4 : 8; if (tile) t.wrapS = t.wrapT = T.RepeatWrapping; else { t.channel = 1; t.generateMipmaps = true } return t }
  const got = await Promise.allSettled([...f.tex([...used]).map(async ([n, u]) => ['tex', n, await take(u, true)] as const), ...f.light.map(async ([n, u]) => ['light', n, await take(u, false)] as const)])
  const ok = got.flatMap(r => r.status === 'fulfilled' ? [r.value] : [])
  if (ok.length < got.length) { ok.forEach(r => r[2].dispose()); gltf.scene.traverse(o => (o as T.Mesh).geometry?.dispose()); return null }
  // a piece that does not arrive costs its place on the road and nothing else
  const bits = new Map<string, T.Mesh | T.Texture>()
  await Promise.allSettled(bitsOf(g).map(async id => { const url = bitUrl(id, lite); if (id.startsWith('tree')) { const t = await tl.loadAsync(url); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; bits.set(id, t); return }
    const s = (await gl.loadAsync(url)).scene; s.updateMatrixWorld(true); s.traverse(o => { const m = o as T.Mesh; if (m.isMesh && !bits.has(id)) { for (const n of ['position', 'normal']) { const a = m.geometry.getAttribute(n); if (!a) continue; const f32 = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f32.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); m.geometry.setAttribute(n, new T.BufferAttribute(f32, 3)) }   // (packed as small integers: the matrix needs real numbers)
      m.geometry.applyMatrix4(m.matrixWorld); bits.set(id, m) } }) }))
  return {scene: gltf.scene, bits, tex: new Map(ok.filter(r => r[0] === 'tex').map(r => [r[1], r[2]])), light: new Map(ok.filter(r => r[0] === 'light').map(r => [r[1], r[2]]))}
}
/** a node is named zone.material by the build; the packer may hang the mesh under it */
function zoneOf(o: T.Object3D): {zone: string; mat: string} | null {
  if (!(o as T.Mesh).isMesh) return null
  for (let p: T.Object3D | null = o; p; p = p.parent) { const m = /^(near|far|way)[._]?([a-z-]+)/.exec(p.name); if (m) return {zone: m[1]!, mat: m[2]!} }
  return null
}

/* ───────────── surfaces ───────────── */
/** how much a surface gives back of the light at a low angle: worn asphalt and a kerb shine under lamps, plaster does not */
const SHEEN: Readonly<Record<string, number>> = {asphalt: 0.34, paving: 0.22, concrete: 0.14, 'concrete-old': 0.1, corrugated: 0.3, shutter: 0.16, plaster: 0.04, grass: 0, roof: 0.08}
/** the relief of a surface turned to the ground's own light, the paint that has let go of a wall, and the shine; the big light stays the baked one */
function surface(m: T.MeshBasicMaterial, u: Uni, relief: T.Texture, wear: T.Texture | null, peel: number, sheen: number, /** it rained: the mask of the puddles */ rain: T.Texture | null = null) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, {uKey: u.uKey, uTint: u.uTint, uRelief: {value: relief}, uSheen: {value: sheen}, ...(wear ? {uWear: {value: wear}, uPeel: {value: peel}} : {}), ...(rain ? {uWear: {value: rain}} : {})})
    sh.vertexShader = 'varying vec3 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = (modelMatrix * vec4(position, 1.0)).xyz;')
    sh.fragmentShader = `varying vec3 vAt;\nuniform sampler2D uRelief;\nuniform vec3 uKey;\nuniform vec3 uTint;\nuniform float uSheen;\n${wear ? 'uniform sampler2D uWear;\nuniform float uPeel;\n' : rain ? 'uniform sampler2D uWear;\n' : ''}` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 px = dFdx(vAt), py = dFdy(vAt); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 eye = cameraPosition - vAt; float off = length(eye); eye /= off;
        vec3 N = normalize(cross(px, py)); if (dot(N, eye) < 0.0) N = -N;
        float det = ux.x * uy.y - uy.x * ux.y, sg = det < 0.0 ? -1.0 : 1.0; vec3 tg = normalize((px * uy.y - py * ux.y) * sg + 1e-7), bt = normalize((py * ux.x - px * uy.x) * sg + 1e-7);
        vec2 bump = (texture2D(uRelief, vMapUv).xy * 2.0 - 1.0) * exp(-off * 0.03);
        ${wear ? `float hh = texture2D(uWear, vMapUv * 0.31).r * 0.7 + texture2D(uWear, vMapUv * 0.083 + 0.37).r * 0.6, at = 0.93 - uPeel * 0.05 - 0.13 * smoothstep(1.6, 0.0, vAt.y) + 0.14 * smoothstep(18.0, 60.0, off);
        float off1 = smoothstep(at, at + 0.012, hh), lip = smoothstep(at - 0.018, at, hh) - off1; bump *= 1.0 + off1 * 0.8;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))) * vec3(0.86, 0.80, 0.73), off1 * 0.8 * uPeel) * (1.0 + lip * 0.22 * uPeel) * (0.93 + 0.14 * texture2D(uWear, vMapUv * 0.17).r);` : ''}
        ${rain ? 'float pool = smoothstep(0.56, 0.66, texture2D(uWear, vAt.xz * 0.11).r); bump *= 1.0 - pool; diffuseColor.rgb *= 0.74 - 0.3 * pool;' : ''}
        vec3 nn = normalize(N + (tg * bump.x + bt * bump.y) * 1.15), key = normalize(uKey + N * 0.45);
        diffuseColor.rgb *= clamp(1.0 + 1.3 * (dot(nn, key) - dot(N, key)), 0.45, 1.6);
        float shine = uSheen * (pow(1.0 - max(dot(nn, eye), 0.0), 4.0) * 0.55 + pow(max(dot(nn, normalize(key + eye)), 0.0), 28.0) * 0.6);${rain ? ' shine *= 1.0 + 1.6 * pool;' : ''}`)
      .replace('#include <opaque_fragment>', `outgoingLight += uTint * shine * (0.25 + dot(reflectedLight.indirectDiffuse, vec3(0.5)));\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => 'life-away-surface' + (wear ? '-wall' : rain ? '-rain' : '')
}

/* ───────────── people ───────────── */
const C = (h: string) => new T.Color(h)
const seeded = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 9; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
type Uni = {uT: {value: number}; uRoar: {value: number}; uKey: {value: T.Vector3}; uTint: {value: T.Color}; uAmb: {value: T.Color}}

/** our end, a body a place: the engine's own far body in our tops, arms up when the end goes up */
function bodies(slots: readonly Slot[], tops: readonly string[], u: Uni, seed: number): T.InstancedMesh {
  const g = rowBody(), m = new T.MeshBasicMaterial({toneMapped: false, fog: false, side: T.DoubleSide})
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u)
    sh.vertexShader = 'attribute float aPart;\nattribute float aArm;\nattribute vec4 aWho;\nuniform float uT;\nuniform float uRoar;\nuniform vec3 uKey;\nuniform vec3 uTint;\nuniform vec3 uAmb;\n' + sh.vertexShader
      .replace('#include <color_vertex>', `vec3 base = aPart > 2.5 ? vec3(aWho.z) * vec3(1.0, 0.72, 0.52) : aPart > 1.5 ? mix(vec3(0.29, 0.17, 0.11), vec3(0.82, 0.56, 0.42), aWho.y) : aPart > 0.5 ? instanceColor.xyz : mix(vec3(0.05, 0.06, 0.09), vec3(0.09, 0.14, 0.26), aWho.w);
        vec3 wn = normalize(mat3(instanceMatrix) * normal);
        vColor = base * (uAmb * (0.62 + 0.38 * wn.y) + uTint * max(0.0, dot(wn, uKey)) * 1.05) * (0.55 + 0.45 * smoothstep(0.0, 1.35, position.y));`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
        float up = smoothstep(0.35, 0.95, uRoar + aWho.x * 0.55 - 0.2) + step(0.965, aWho.x);
        if (aArm != 0.0) { float a = up * (2.45 + 0.3 * sin(uT * 7.0 + aWho.x * 40.0)), c = cos(a), s = sin(a); vec2 q = vec2((transformed.x - aArm * 0.24) * aArm, transformed.y - 1.36); transformed.x = aArm * (0.24 + q.x * c - q.y * s); transformed.y = 1.36 + q.x * s + q.y * c; }
        transformed.x += sin(uT * 1.6 + aWho.x * 9.0) * 0.022 * position.y;
        transformed.y += abs(sin(uT * (3.1 + aWho.x) + aWho.x * 20.0)) * (0.012 + 0.11 * uRoar * step(0.3, aWho.x));`) }
  m.customProgramCacheKey = () => 'life-away-body'
  const im = new T.InstancedMesh(g, m, slots.length), who = new Float32Array(slots.length * 4), r = seeded(seed), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s3 = new T.Vector3(), cols = tops.map(C)
  slots.forEach((s, i) => { const h = 0.93 + r() * 0.13, w = 0.94 + r() * 0.16; im.setMatrixAt(i, m4.compose(p.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), s3.set(w, h, w))); im.setColorAt(i, cols[Math.floor(r() * cols.length)]!); who.set([r(), r(), 0.012 + r() * r() * r() * 0.16, r()], i * 4) })
  g.setAttribute('aWho', new T.InstancedBufferAttribute(who, 4)); im.frustumCulled = false; im.name = 'away-ours'; im.userData = {role: 'crowd', dayFixed: true}
  return im
}

/** a few metres of one row, drawn: people shoulder to shoulder in one side's colours, four rows of variants in one sheet */
function rowSheet(p: string, s: string, seated: boolean, seed: number): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const W = 1024, H = 512, N = 4, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = seeded(seed), h = H / N
  const pick = (...a: string[]) => a[Math.floor(r() * a.length)]!, dark = ['#22252c', '#2c2f38', '#3a3436', '#1b1d22', '#454b57', '#5b5550'], pale = ['#c9cbd0', '#8d95a3', '#a9a19c']
  for (let v = 0; v < N; v++) { const y1 = (v + 1) * h, n = 9
    for (let i = 0; i < n; i++) { if (r() < 0.05) continue
      const x = (i + 0.5 + (r() - 0.5) * 0.25) * W / n, k = (seated ? 0.86 : 1) * (0.92 + r() * 0.14), top = r() < 0.62 ? pick(p, p, p, s) : pick(...dark, ...pale), head = y1 - h * 0.8 * k, w = W / n * 0.4
      g.fillStyle = pick(...dark); g.fillRect(x - w * 0.62, y1 - h * 0.34, w * 1.24, h * 0.34)
      const gr = g.createLinearGradient(0, head, 0, y1); gr.addColorStop(0, top); gr.addColorStop(1, '#101116'); g.fillStyle = top; g.beginPath(); g.moveTo(x - w * 0.5, y1 - h * 0.3); g.quadraticCurveTo(x - w * 1.05, head + h * 0.2, x - w * 0.45, head + h * 0.12); g.lineTo(x + w * 0.45, head + h * 0.12); g.quadraticCurveTo(x + w * 1.05, head + h * 0.2, x + w * 0.5, y1 - h * 0.3); g.fill()
      g.globalAlpha = 0.45; g.fillStyle = gr; g.fill(); g.globalAlpha = 1
      const skin = SKIN_TONES[Math.floor(r() * SKIN_TONES.length)]!; g.fillStyle = skin
      if (r() < 0.16) { g.strokeStyle = top; g.lineWidth = w * 0.3; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * w * 0.6, head + h * 0.17); g.lineTo(x + sd * w * 0.95, Math.max(v * h + 6, head - h * 0.12)); g.stroke() } }
      g.beginPath(); g.ellipse(x, head + h * 0.02, w * 0.3, h * 0.105, 0, 0, 7); g.fill(); g.fillStyle = HAIR[Math.floor(r() * HAIR.length)]!; g.beginPath(); g.ellipse(x, head - h * 0.03, w * 0.32, h * 0.075, 0, Math.PI, 0); g.fill()
      if (r() < 0.4) { g.fillStyle = p; g.fillRect(x - w * 0.4, head + h * 0.1, w * 0.8, h * 0.05); g.fillStyle = s; g.fillRect(x - w * 0.12, head + h * 0.1, w * 0.24, h * 0.05) } } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t
}
function rows(st: ReturnType<typeof farStretches>, sheet: T.Texture | null, u: Uni, shade: (s: ReturnType<typeof farStretches>[number]) => number, seed: number): T.InstancedMesh {
  const H = 1.62, g = new T.PlaneGeometry(1, H); g.translate(0, H / 2, 0)
  const m = new T.MeshBasicMaterial({map: sheet, alphaTest: 0.45, side: T.DoubleSide, toneMapped: false, fog: false})
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec2 aRow;\nuniform float uT;\nuniform float uRoar;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2(aRow.y > 0.5 ? 1.0 - uv.x : uv.x, (uv.y + floor(aRow.x * 3.999)) * 0.25);')
    .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); transformed.y += abs(sin(uT * 2.6 + aRow.x * 50.0)) * (0.02 + 0.2 * uRoar);') }
  m.customProgramCacheKey = () => 'life-away-rows'
  const im = new T.InstancedMesh(g, m, st.length), at = new Float32Array(st.length * 2), r = seeded(seed), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s3 = new T.Vector3(), c = new T.Color()
  st.forEach((s, i) => { im.setMatrixAt(i, m4.compose(p.set(s.x, s.y - 0.05, s.z), q.setFromAxisAngle(up, s.yaw), s3.set(s.width * 1.04, s.seated ? 0.8 : 1, 1))); const k = shade(s) * (0.92 + r() * 0.16); im.setColorAt(i, c.setRGB(k, k, k * 1.03)); at.set([r(), r()], i * 2) })
  g.setAttribute('aRow', new T.InstancedBufferAttribute(at, 2)); im.frustumCulled = false; im.userData = {role: 'crowd', dayFixed: true}
  return im
}

/** a cloth: bands of two colours with the folds and the wear painted in, and never a word on it */
function clothSheet(p: string, s: string, kinds: number, seed: number): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H * kinds; const g = c.getContext('2d')!, r = seeded(seed)
  for (let k = 0; k < kinds; k++) { const y = k * H; g.fillStyle = p; g.fillRect(0, y, W, H); g.fillStyle = s
    if (k % 3 === 0) { g.fillRect(0, y + H * 0.36, W, H * 0.28) } else if (k % 3 === 1) { for (let i = 0; i < 4; i++) g.fillRect(W * (i * 0.25 + 0.125), y, W * 0.125, H) } else { g.beginPath(); g.moveTo(0, y + H); g.lineTo(W * 0.34, y); g.lineTo(W * 0.5, y); g.lineTo(W * 0.16, y + H); g.fill(); g.beginPath(); g.moveTo(W * 0.5, y + H); g.lineTo(W * 0.84, y); g.lineTo(W, y); g.lineTo(W * 0.66, y + H); g.fill() }
    for (let i = 0; i < 26; i++) { const x = r() * W, w = 6 + r() * 26, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, r() < 0.55 ? 'rgba(0,0,0,.26)' : 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, H) }
    const sh = g.createLinearGradient(0, y, 0, y + H); sh.addColorStop(0, 'rgba(0,0,0,.3)'); sh.addColorStop(0.12, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.24)'); g.fillStyle = sh; g.fillRect(0, y, W, H) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t
}
/** hung on a rail: a sagging sheet with a soft bottom edge, all in one mesh */
function cloths(at: readonly {x0: number; x1: number; y: number; z: number; yaw?: number; h?: number}[], sheet: T.Texture | null, kinds: number, dim: number): T.Mesh {
  const P: number[] = [], U: number[] = [], I: number[] = [], n = 14, k3 = 3
  at.forEach((a, k) => { const h = a.h ?? 1.05, b = P.length / 3, v0 = (k % kinds) / kinds, w = a.x1 - a.x0, cx = (a.x0 + a.x1) / 2, cs = Math.cos(a.yaw ?? 0), sn = Math.sin(a.yaw ?? 0)
    for (let j = 0; j <= k3; j++) for (let i = 0; i <= n; i++) { const t = i / n, d = j / k3, x = (t - 0.5) * w, y = a.y - d * h - Math.abs(Math.sin(t * Math.PI * 4)) * 0.05 * (1 - d) - Math.sin(t * 9 + k) * 0.03 * d, zz = -0.05 - Math.sin(t * 17 + k * 2) * 0.05 * d
      P.push(cx + x * cs + zz * sn, y, a.z - x * sn + zz * cs); U.push(t, v0 + (1 - d) / kinds) }
    for (let j = 0; j < k3; j++) for (let i = 0; i < n; i++) { const q = b + j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2) } })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I)
  const m = new T.Mesh(g, new T.MeshBasicMaterial({map: sheet, side: T.DoubleSide, toneMapped: false, fog: false, color: C('#ffffff').multiplyScalar(dim)})); m.userData.dayFixed = true; return m
}
/** flags on poles over the heads: two-colour cloth that waves in the shader */
function flags(at: readonly {x: number; y: number; z: number; size: number}[], p: string, s: string, u: Uni, dim: number): T.Mesh {
  const P: number[] = [], K: number[] = [], A: number[] = [], I: number[] = [], a = C(p).multiplyScalar(dim), b = C(s).multiplyScalar(dim), pole = C('#8a8f98').multiplyScalar(dim), n = 9
  at.forEach((f, k) => { const w = 1.5 * f.size, h = 1.05 * f.size, top = 1.9 + 1.5 * f.size
    for (let j = 0; j < 4; j++) { const q = P.length / 3, y0 = top - h * j / 4, y1 = top - h * (j + 1) / 4, c = (k % 2 ? j < 2 : j % 2 === 0) ? a : b
      for (let i = 0; i <= n; i++) for (const y of [y0, y1]) { P.push(f.x + w * i / n, f.y + y, f.z); K.push(c.r, c.g, c.b); A.push(i / n, k * 1.7) }
      for (let i = 0; i < n; i++) I.push(q + i * 2, q + i * 2 + 1, q + i * 2 + 2, q + i * 2 + 2, q + i * 2 + 1, q + i * 2 + 3) }
    for (const [dx, dz] of [[0.025, 0], [0, 0.025]] as const) { const q = P.length / 3; for (const [sx, y] of [[-1, 1.2], [1, 1.2], [1, top], [-1, top]] as const) { P.push(f.x + sx * dx, f.y + y, f.z + sx * dz); K.push(pole.r, pole.g, pole.b); A.push(0, 0) } I.push(q, q + 1, q + 2, q, q + 2, q + 3) } })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('aWave', new T.Float32BufferAttribute(A, 2)); g.setIndex(I)
  const m = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, toneMapped: false, fog: false})
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec2 aWave;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); float wv = sin(uT * 3.4 + aWave.y - aWave.x * 5.5); transformed.z += wv * 0.32 * aWave.x; transformed.y += cos(uT * 2.3 + aWave.y) * 0.14 * aWave.x; transformed.x -= aWave.x * aWave.x * (0.22 + 0.12 * sin(uT * 1.7 + aWave.y));').replace('#include <color_vertex>', '#include <color_vertex>\n vColor *= 0.86 + 0.24 * sin(uT * 3.4 + aWave.y - aWave.x * 5.5 + 1.2) * step(0.01, aWave.x);') }
  m.customProgramCacheKey = () => 'life-away-flag'
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.dayFixed = true; return mesh
}
/* ───────────── the matchday pieces ───────────── */
/** a van, a cart, a scooter: its own colours in the ground's own light */
function standing(b: T.Mesh, at: readonly number[][], u: Uni, dim: number): T.InstancedMesh {
  const src = b.material as T.MeshStandardMaterial, m = new T.MeshBasicMaterial({map: src.map, toneMapped: false, fog: false, side: T.DoubleSide, color: new T.Color(dim, dim, dim)})
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, {uKey: u.uKey, uTint: u.uTint, uAmb: u.uAmb}); sh.vertexShader = 'varying vec3 vN;\nvarying vec3 vEyeN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vEyeN = cameraPosition - (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;')
    sh.fragmentShader = 'varying vec3 vN;\nvarying vec3 vEyeN;\nuniform vec3 uKey;\nuniform vec3 uTint;\nuniform vec3 uAmb;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `vec3 nn = normalize(vN), ey = normalize(vEyeN); if (dot(nn, ey) < 0.0) nn = -nn;
      outgoingLight = outgoingLight * (uAmb * (0.95 + 0.4 * nn.y) + uTint * max(0.0, dot(nn, uKey)) * 1.0) + uTint * pow(max(0.0, dot(nn, normalize(uKey + ey))), 40.0) * 0.22 + uAmb * pow(1.0 - max(0.0, dot(nn, ey)), 4.0) * 0.16;\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => 'life-away-piece'
  const im = new T.InstancedMesh(b.geometry.clone(), m, at.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(1, 1, 1)
  if (!im.geometry.attributes.normal) im.geometry.computeVertexNormals()
  at.forEach((a, i) => im.setMatrixAt(i, m4.compose(p.set(a[0]!, a[1]!, a[2]!), q.setFromAxisAngle(up, a[3]!), s))); im.computeBoundingSphere(); im.name = 'away-piece'; im.userData.dayFixed = true; return im
}
/** a tree seen from three sides on three crossed cards; the leaves move a little */
function trees(sheet: T.Texture, at: readonly number[][], u: Uni, dim: number): T.InstancedMesh {
  const P: number[] = [], U: number[] = [], I: number[] = []
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) / 2, s = -Math.sin(a) / 2, b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) { P.push(x * c, y, x * s); U.push((k + (x + 1) / 2) / 3, y) } I.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I)
  const m = new T.MeshBasicMaterial({map: sheet, alphaTest: 0.4, side: T.DoubleSide, toneMapped: false, fog: false, color: C('#ffffff').multiplyScalar(dim * 1.15)})
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, {uT: u.uT, uTint: u.uTint}); sh.vertexShader = 'uniform float uT;\nvarying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); vUp = position.y; transformed.x += sin(uT * 1.1 + instanceMatrix[3].x) * 0.012 * position.y * position.y;')
    sh.fragmentShader = 'varying float vUp;\nuniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(vec3(0.55, 0.6, 0.8), uTint * 1.15, smoothstep(0.1, 0.95, vUp));\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'life-away-tree'
  const im = new T.InstancedMesh(g, m, at.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3()
  at.forEach((a, i) => im.setMatrixAt(i, m4.compose(p.set(a[0]!, a[1]! - 0.05, a[2]!), q.setFromAxisAngle(up, a[3]!), s.setScalar(a[4]!)))); im.computeBoundingSphere(); im.name = 'away-tree'; im.userData.dayFixed = true; return im
}
/** a fine rain in the lamps' light, abroad only */
function drizzle(u: Uni, col: T.Color, c: readonly [number, number, number]): T.LineSegments {
  const n = 420, P = new Float32Array(n * 6), E = new Float32Array(n * 2), r = seeded(77)
  for (let i = 0; i < n; i++) { const x = c[0] + (r() - 0.5) * 34, y = r() * 11, z = c[2] + (r() - 0.5) * 56; P.set([x, y, z, x, y, z], i * 6); E.set([0, 1], i * 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aEnd', new T.BufferAttribute(E, 1))
  const m = new T.LineBasicMaterial({color: col, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false})
  m.onBeforeCompile = sh => { sh.uniforms.uT = u.uT; sh.vertexShader = 'attribute float aEnd;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); float fall = mod(position.y - uT * 6.5 + position.x * 3.7, 11.0) - 3.0; transformed.y = fall + aEnd * 0.2; transformed.x += fall * 0.1 + aEnd * 0.02;') }
  m.customProgramCacheKey = () => 'life-away-rain'
  const l = new T.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 6; l.userData.dayFixed = true; return l
}
function hazeSheet(): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [k, a] of [[0, 1], [0.08, 0.62], [0.2, 0.3], [0.45, 0.1], [0.75, 0.025], [1, 0]] as const) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

/* ───────────── the set ───────────── */
export type AwayNow = {ground: AwayGround; rival: {p: string; s: string}; /** 'soon': fetch and build it, nothing shown */ phase: 'soon' | 'road' | 'in'}
export type AwaySet = {
  /** tonight's ground is built and may be cut to */ ready(g: AwayGround): boolean
  /** before the picture is drawn: what is not of this ground leaves it; `after` gives it back */ before(cam: T.PerspectiveCamera, keep: (o: T.Object3D) => boolean): void; after(): void
  /** the lens stays inside the road's fronts and the end's walls */ keepLens(cam: T.PerspectiveCamera, hero: {x: number; z: number}): void
  update(n: AwayNow | null, t: number, roar: number, hero: {x: number; z: number}): void
  /** showing now */ on(): AwayNow | null
  /** where the match's twenty-two play on this ground (null: at home) */ field: T.Group
  dispose(): void
}
export function awaySet(o: {scene: T.Scene; plan: StandPlan; strip: Strip | null; skin: {p: string; s: string; t: string}; allowed: (hex: string) => boolean; lite: boolean; seed: number; /** where the street's own people stand on the end: nobody of ours on the same step */ stood?: readonly {x: number; z: number}[]; onBuilt?: () => void}): AwaySet {
  const P = o.plan, root = new T.Group(), end = new T.Group(), road = new T.Group(), field = new T.Group(); root.name = 'away-ground'; root.visible = false; o.scene.add(root); root.add(end, road, field)
  end.position.set(0, 0, P.terrace.z0); if (o.strip) road.position.set(o.strip.x, 0, o.strip.z)
  const u: Uni = {uT: {value: 0}, uRoar: {value: 0}, uKey: {value: new T.Vector3(0, 1, 0)}, uTint: {value: new T.Color(1, 1, 1)}, uAmb: {value: new T.Color(0.5, 0.5, 0.55)}}
  let built: string | null = null, asked: string | null = null, now: AwayNow | null = null, gone = false, sky: T.Mesh | null = null, hidden: T.Object3D[] = [], near = 0.05, lens: T.PerspectiveCamera | null = null, trash: (() => void)[] = []
  let led: T.MeshBasicMaterial | null = null, folk: T.InstancedMesh | null = null, crowd: StandCrowd | null = null, walkers: {im: T.InstancedMesh; slots: Slot[]; near: StandCrowd; taken: readonly number[]} | null = null, taken: readonly number[] = [], places: Slot[] = [], stepped: number[] = []
  const safe = (h: string, alt: string) => o.allowed(h) ? h : alt
  const ours = {p: safe(o.skin.p, '#8a8f99'), s: safe(o.skin.s, '#e8e6e0')}
  const key = (n: AwayNow) => `${n.ground}/${n.rival.p}/${n.rival.s}`
  const clear = () => { trash.forEach(f => f()); trash = []; end.clear(); road.clear(); sky?.removeFromParent(); sky = null; led = null; folk = null; walkers = null; crowd = null; taken = []; stepped = []; built = null }
  const own = <X extends T.Object3D>(x: X): X => { x.traverse(q => { const m = q as T.Mesh; if (m.geometry) trash.push(() => m.geometry.dispose()); if (m.material) for (const mm of ([] as T.Material[]).concat(m.material)) trash.push(() => mm.dispose()) }); return x }

  function build(n: AwayNow, f: GroundFiles) {
    clear(); const g = n.ground, theirs = {p: safe(n.rival.p, '#5f6672'), s: safe(n.rival.s, '#d9dbe0')}, dim = g === 'quarter' ? 0.92 : g === 'bowl' ? 0.8 : 0.95, L = GROUND_LIGHT[g]
    u.uKey.value.set(L.key[0], L.key[1], L.key[2]); u.uTint.value.set(L.tint).multiplyScalar(g === 'bowl' ? 0.75 : 0.85); u.uAmb.value.set(g === 'quarter' ? '#a7a3ba' : g === 'bowl' ? '#7d8bb8' : '#a3acc0')
    const mats = new Map<string, T.MeshBasicMaterial>(), lamp = L.tint
    const sheet = clothSheet(ours.p, ours.s, 3, 21), sheet2 = clothSheet(theirs.p, theirs.s, 3, 22); for (const s of [sheet, sheet2]) if (s) trash.push(() => s.dispose())
    const mat = (zone: string, name: string) => { const k = `${zone}.${name}`; let m = mats.get(k); if (m) return m
      const base = {vertexColors: true, toneMapped: false, fog: false, side: T.DoubleSide}
      if (name === 'lamp') m = new T.MeshBasicMaterial({...base, color: C(lamp).multiplyScalar(1.6)})
      else if (name === 'glow' || name === 'glass') m = new T.MeshBasicMaterial(base)
      else if (name === 'band') { m = new T.MeshBasicMaterial({...base, vertexColors: false, color: C(theirs.p)}); led = m }
      else if (name === 'ours' || name === 'theirs') m = new T.MeshBasicMaterial({...base, map: name === 'ours' ? sheet : sheet2, color: C(L.tint).multiplyScalar(dim * 0.9)})
      else if (name === 'pane') m = new T.MeshBasicMaterial({...base, transparent: true, opacity: 0.16, depthWrite: false})
      else if (name === 'mesh') m = new T.MeshBasicMaterial({...base, map: f.tex.get('mesh') ?? null, transparent: true, depthWrite: false, opacity: 0.85})
      else m = new T.MeshBasicMaterial({...base, map: f.tex.get(name) ?? null, lightMap: f.light.get(zone) ?? null, lightMapIntensity: LIGHT[g] * Math.PI, side: T.FrontSide})
      const relief = f.tex.get(name + '-n'); if (relief) surface(m as T.MeshBasicMaterial, u, relief, name === 'plaster' ? f.tex.get('wear') ?? null : null, g === 'quarter' ? 1 : 0.35, (SHEEN[name] ?? 0.06) * (g === 'europe' && zone === 'way' ? 2.4 : 1), g === 'europe' && zone === 'way' && (name === 'asphalt' || name === 'paving') ? f.tex.get('wear') ?? null : null)
      mats.set(k, m); trash.push(() => m!.dispose()); return m }
    f.scene.traverse(q => { const z = zoneOf(q); if (!z) return; const src = q as T.Mesh, m = new T.Mesh(src.geometry, mat(z.zone, z.mat)); src.updateWorldMatrix(true, false); m.applyMatrix4(src.matrixWorld)
      m.name = `away-${z.zone}-${z.mat}`; m.userData = {dayFixed: true, noMirror: true}; if (z.mat === 'mesh' || z.mat === 'pane') m.renderOrder = 3; (z.zone === 'way' ? road : end).add(m) })
    // the pieces of the place that are the game's own: air-conditioners on their walls, gas bottles, pots, chairs by a door
    for (const [zone, to] of [['way', road], ['near', end], ['far', end]] as const) { const bits = new T.Group(); to.add(bits); for (const [id, at] of Object.entries(spotsOf(g)[zone] ?? {})) { if (!(PROPS as readonly string[]).includes(id)) continue
      const some = o.lite && at.length > 14 ? at.filter((_, i) => i % Math.ceil(at.length / 14) === 0) : at
      instanceProp(bits, id as PropId, some.map(([x, y, z, ry, sx, sy, sz]) => ({x: x!, y: y! + sy! / 2, z: z!, ry: ry!, sx: sx!, sy: sy!, sz: sz!})), {name: 'away-prop-' + id, cell: 400}, d => { trash.push(() => d.dispose()); return d }) } }
    for (const [zone, to] of [['way', road], ['near', end], ['far', end]] as const) { const list = spotsOf(g)[zone] ?? {}
      for (const [id, at] of Object.entries(list)) { if (id[0] !== '@') continue
        const b = f.bits.get(id.slice(1)); if (!b) continue
        const im = b instanceof T.Mesh ? standing(b, at, u, dim) : trees(b, at, u, dim * (g === 'quarter' ? 1 : 0.5)); trash.push(() => { im.geometry.dispose(); (im.material as T.Material).dispose(); im.dispose() }); to.add(im) }
      const fl = (['ours', 'theirs'] as const).flatMap(s => { const at = list['!' + s]; return at ? [own(flags(at.map(a => ({x: a[0]!, y: a[1]! - 1.2, z: a[2]!, size: a[4]!})), s === 'ours' ? ours.p : theirs.p, s === 'ours' ? ours.s : theirs.s, u, dim))] : [] }); if (fl.length) to.add(...fl)
      // who else is there: ours and theirs on the road, the line of stewards, the neighbours on their roofs
      const who = (['ours', 'theirs', 'guard'] as const).flatMap(s => (list['~' + s] ?? []).map(a => ({s, at: {x: a[0]!, y: a[1]!, z: a[2]!, yaw: a[3]!, row: 0, d: 0} as Slot}))); if (!who.length) continue
      const plain = ['#24262d', '#3a4152', '#a8acb4', '#6a6f78'], topsFor = {ours: [ours.p, ours.p, ours.s, ...plain], theirs: [theirs.p, theirs.p, theirs.s, ...plain], guard: ['#1d2636', '#222c40', '#1a2231']} as const
      const slots = who.map(w => w.at), im = own(bodies(slots, plain, u, o.seed + 9)), c = new T.Color(), r = seeded(o.seed + 17); who.forEach((w, i) => { const t = topsFor[w.s]; im.setColorAt(i, c.set(t[Math.floor(r() * t.length)]!)) }); im.name = 'away-folk-' + zone; to.add(im)
      if (zone === 'way') { const near = standCrowd({slots, light: L, dim: dim * 0.95, hero: {x: 0, z: 0}, lite: o.lite, tops: plain, topsOf: i => topsFor[who[i]!.s], most: o.lite ? 16 : 40}); road.add(near.group); trash.push(near.dispose); walkers = {im, slots, near, taken: []} } }
    if (g === 'europe') for (const to of [road, end]) to.add(own(drizzle(u, C(lamp), to === road ? [0, 0, 26] : [0, 0, -14])))
    // our end, a person a place; the way from the tunnel to the barrier and the first rows' middle belong to the engine's own people
    places = endSlots(g, {seed: o.seed}).flatMap(s => s.slots).filter(s => s.row > 1 || Math.abs(s.x) > 6.4 || !(o.stood ?? []).some(p => Math.hypot(p.x - s.x, p.z - P.terrace.z0 - s.z) < 0.5))
    const tops = [ours.p, ours.p, ours.p, ours.p, ours.p, ours.s, ours.s, '#24262d', '#3a4152', '#a8acb4'].filter(o.allowed)
    folk = own(bodies(places, tops, u, o.seed + 3)); end.add(folk)
    crowd = standCrowd({slots: places, light: L, dim: g === 'bowl' ? 0.92 : 1.05, hero: {x: 0, z: 0}, lite: o.lite, tops}); end.add(crowd.group); trash.push(crowd.dispose)
    const far = farStretches(g, {lite: o.lite, seed: o.seed})
    for (const side of ['theirs', 'ours'] as const) { const st = far.filter(s => s.side === side); if (!st.length) continue
      const c = side === 'ours' ? ours : theirs, sheet = rowSheet(c.p, c.s, g === 'europe', side === 'ours' ? 5 : 8); if (sheet) trash.push(() => sheet.dispose())
      const im = own(rows(st, sheet, u, s => g === 'quarter' ? 0.8 - s.up * 0.12 : g === 'bowl' ? 0.62 - s.up * 0.12 : (s.tier ? 0.86 : 0.8) - s.up * 0.2, o.seed + (side === 'ours' ? 1 : 2))); im.name = `away-far-${side}`; end.add(im) }
    // cloths on our front rail and on theirs
    end.add(own(cloths(railCloths(), sheet, 3, dim)))
    const hung = g === 'quarter' ? [-24, -14, -4, 6, 16].map(x => ({x0: x, x1: x + 8, y: -3.4, z: -129.7, h: 1.2})) : g === 'bowl' ? [-34, -20, -6, 8, 22].map(x => ({x0: x, x1: x + 11, y: -4.0, z: -195.6, h: 1.6})) : [-36, -24, -12, 0, 12].map(x => ({x0: x, x1: x + 10, y: -13.2, z: -139.7, h: 1.4}))
    end.add(own(cloths(hung, sheet2, 3, dim)))
    // flags: ours over our heads, theirs over the far end
    const r = seeded(o.seed + 41), fl = places.filter(s => s.role === 'flag').map(s => ({x: s.x, y: s.y, z: s.z, size: 1 + r() * 0.5}))
    end.add(own(flags(fl, ours.p, ours.s, u, dim)))
    const farEnd = far.filter(s => s.side === 'theirs' && s.z < (g === 'quarter' ? -129 : g === 'bowl' ? -190 : -138) && Math.abs(s.x) < 34); if (farEnd.length) end.add(own(flags(Array.from({length: 14}, () => farEnd[Math.floor(r() * farEnd.length)]!).map(s => ({x: s.x, y: s.y, z: s.z, size: 1.3 + r() * 1.1})), theirs.p, theirs.s, u, dim)))
    // the haze round every lamp: the air is what shows a night game
    const hz = hazeSheet(); if (hz) trash.push(() => hz.dispose())
    const haze = (at: readonly (readonly [number, number, number, number])[], to: T.Group) => { for (const [x, y, z, k] of at) { const m = new T.SpriteMaterial({map: hz, color: C(lamp).multiplyScalar(HAZE[g]), blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false}); trash.push(() => m.dispose()); const s = new T.Sprite(m); s.position.set(x, y, z); s.scale.set(k, k, 1); s.renderOrder = 6; s.userData.dayFixed = true; to.add(s) } }
    haze(LAMPS[g], end); haze(WAY_LAMPS[g], road)
    // the sky over it, its own: the ground is lit for one hour of the day
    const sg = new T.SphereGeometry(420, 24, 12), pos = sg.attributes.position!, cs = new Float32Array(pos.count * 3), [zen, mid, low] = SKY[g].map(C) as [T.Color, T.Color, T.Color], c = new T.Color()
    for (let i = 0; i < pos.count; i++) { const h = Math.max(0, pos.getY(i) / 420); if (h < 0.28) c.lerpColors(low, mid, h / 0.28); else c.lerpColors(mid, zen, Math.min(1, (h - 0.28) / 0.5)); cs.set([c.r, c.g, c.b], i * 3) }
    sg.setAttribute('color', new T.BufferAttribute(cs, 3)); sky = own(new T.Mesh(sg, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, toneMapped: false, fog: false, depthWrite: false}))); sky.renderOrder = -20; sky.frustumCulled = false; sky.userData.dayFixed = true; root.add(sky)
    const F = AWAY_PLAN[g].field, cz = (P.pitch.z0 + P.pitch.z1) / 2, gl = P.pitch.x1 - P.pitch.x0; field.rotation.y = Math.PI / 2; field.position.set(-cz + F[0]!, F[1]!, P.pitch.z1 - gl / 2 + F[2]!)
    built = key(n); o.onBuilt?.()
  }

  const m4 = new T.Matrix4()
  /** a real body stands there: the cheap one leaves the place, and comes back when he has moved on */
  function yieldTo(next: readonly number[]) {
    if (!folk) return
    const put = (i: number, y: number) => { folk!.getMatrixAt(i, m4); m4.elements[13] = y; folk!.setMatrixAt(i, m4) }
    for (const i of taken) put(i, places[i]!.y); for (const i of next) put(i, -500)
    taken = next; folk.instanceMatrix.needsUpdate = true
  }
  /** people make way for him on the rows: the two or three at his shoulder step aside, and back when he has passed */
  function makeWay(h: {x: number; z: number}) {
    if (!folk) return
    const hx = h.x, hz = h.z - P.terrace.z0; if (hz > 0.5 && !stepped.length) return
    const next: number[] = []; for (let i = 0; i < places.length; i++) if (Math.abs(places[i]!.x - hx) < 0.95 && Math.abs(places[i]!.z - hz) < 0.85) next.push(i)
    if (next.length === 0 && stepped.length === 0) return
    for (const i of stepped) if (!next.includes(i)) { folk.getMatrixAt(i, m4); m4.elements[12] = places[i]!.x; folk.setMatrixAt(i, m4) }
    for (const i of next) { const s = places[i]!, d = s.x - hx; folk.getMatrixAt(i, m4); m4.elements[12] = hx + (d < 0 ? -0.95 : 0.95) + d * 0.2; folk.setMatrixAt(i, m4) }
    stepped = next; folk.instanceMatrix.needsUpdate = true
  }
  return {
    field,
    ready: g => !!built && built.startsWith(g + '/'),
    on: () => now && root.visible ? now : null,
    update(n, t, roar, hero) {
      now = n
      if (!n) { root.visible = false; return }
      const k = key(n)
      if (built !== k && asked !== k) { asked = k; void loadAwayGround(n.ground, o.lite).then(f => { if (gone || asked !== k) return; if (f) build(n, f); else asked = null }) }
      root.visible = built === k && n.phase !== 'soon'; if (!root.visible) return
      end.visible = field.visible = n.phase === 'in'; road.visible = n.phase === 'road'
      u.uT.value = t; u.uRoar.value += (Math.min(1, roar) - u.uRoar.value) * 0.12
      if (led) { const q = 0.62 + 0.38 * Math.sin(t * 0.9); led.color.set(n.rival.p).lerp(C(n.rival.s), q > 0.9 ? (q - 0.9) * 8 : 0).multiplyScalar(1.15) }
      if (n.phase === 'road' && walkers && o.strip && walkers.near.update(t, 0, {x: hero.x - o.strip.x, z: hero.z - o.strip.z})) { const w = walkers, put = (i: number, y: number) => { w.im.getMatrixAt(i, m4); m4.elements[13] = y; w.im.setMatrixAt(i, m4) }
        for (const i of w.taken) put(i, w.slots[i]!.y); w.taken = w.near.taken(); for (const i of w.taken) put(i, -500); w.im.instanceMatrix.needsUpdate = true }
      if (n.phase === 'in') { makeWay(hero); if (crowd?.update(t, u.uRoar.value, {x: hero.x, z: hero.z - P.terrace.z0})) yieldTo(crowd.taken()) }
    },
    keepLens(cam, hero) { if (!root.visible || !now) return; const p = cam.position
      if (now.phase === 'road' && o.strip) { const h = (now.ground === 'quarter' ? 3.6 : now.ground === 'bowl' ? 16 : 10.5) - 0.35; p.x = Math.max(o.strip.x - h, Math.min(o.strip.x + h, p.x)); return }
      const z = P.terrace.z0; p.x = Math.max(-22.6, Math.min(22.6, p.x))
      if (hero.z <= z + 9 && p.z > z + 8.6 && Math.abs(p.x) > 2.3) p.z = z + 8.6
      if (p.z > z + 9) { p.x = Math.max(-2.4, Math.min(2.4, p.x)); p.y = Math.min(p.y, 2.75) } },
    before(cam, keep) { hidden = []; if (!root.visible) return; sky?.position.copy(cam.position); near = cam.near; cam.near = 0.16; cam.updateProjectionMatrix(); lens = cam
      for (const c of o.scene.children) if (c !== root && c.visible && !(c as T.Light).isLight && !(c as T.Camera).isCamera && !keep(c)) { c.visible = false; hidden.push(c) } },
    after() { for (const c of hidden) c.visible = true; hidden = []; if (lens) { lens.near = near; lens.updateProjectionMatrix(); lens = null } },
    dispose() { gone = true; clear(); root.removeFromParent() },
  }
}
