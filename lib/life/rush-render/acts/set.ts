/**
 * LIFE · the acts in the street — THE END (owner, 23.12.2026: every game its own, in full 3D, and the crowd is the
 * meter). The old concrete terrace, its drum and flags and the people on it, built in Blender from the game's own bodies
 * (`scripts/life/blender/games`), drawn for the two acts of the end: the song he leads and the banner that climbs over it.
 *
 * Budget: one mesh for the whole ground, eight instanced bodies (four people, down and up) with their counts packed, one
 * for the flags, one for the drum. No new light. Until the files arrive the low far body stands in (`human/farBody.ts`).
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {farBodyGeometry, farBodyMaterial} from '../human/farBody'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type SetId = 'terrace' | 'court' | 'gate' | 'flare' | 'drum' | 'flag' | 'crowd-80s' | 'crowd-00s' | 'crowd-20s' | 'walk-80s' | 'walk-00s' | 'walk-20s'
  | 'alley' | 'washing' | 'doorway' | 'nook' | 'doors' | 'store' | 'shelf' | 'shutter' | 'street' | 'stall' | 'hotel' | 'tabor' | 'roll' | 'bag' | 'box' | 'signal'
  | 'hall' | 'roller' | 'bucket' | 'press' | 'crank' | 'guillotine' | 'megaphone'
  | 'lot' | 'coach' | 'coach-lid' | `load-${'cooler' | 'drum' | 'poles' | 'scarves' | 'cake' | 'bag' | 'horn'}` | 'front' | 'highway' | 'lights' | 'hump' | 'lorry' | 'halt'
  | 'cab' | 'cab-door' | 'field' | 'yard' | 'jackets' | 'counter' | 'corner' | 'table' | 'touch' | 'wall-end' | 'pen' | 'brush' | `goods-${'scarf' | 'cap' | 'cup' | 'flag' | 'cone' | 'drink' | 'paper'}`
export const setFile = (id: SetId): string => `/life/games/${id}.glb`
const CACHE = new Map<SetId, Promise<THREE.Group | null>>()
/** one download a piece for the visit; one that failed is asked for again, but not before five seconds have gone */
export function loadSet(id: SetId): Promise<THREE.Group | null> {
  let p = CACHE.get(id); if (p) return p
  p = typeof window === 'undefined' ? Promise.resolve(null) : new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(setFile(id)).then(g => { g.scene.updateMatrixWorld(true); return g.scene as THREE.Group }, () => { setTimeout(() => CACHE.delete(id), 5000); return null })
  CACHE.set(id, p); return p
}
/** the end's people wear the years: which of the three files */
export const crowdOf = (year: number | null | undefined): SetId => ((year ?? 1995) < 1995 ? 'crowd-80s' : (year ?? 1995) < 2015 ? 'crowd-00s' : 'crowd-20s')

const v4 = new THREE.Vector4(), v3 = new THREE.Vector3()
/** a mesh of a file as plain numbers in the act's frame (the models face away from us; the act's +v is the group's +z) */
function flat(m: THREE.Mesh, turn: boolean, keys: readonly string[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  for (const k of keys) { const a = m.geometry.getAttribute(k) as THREE.BufferAttribute | undefined, n = m.geometry.getAttribute('position').count, w = k === 'uv' ? 2 : 3, out = new Float32Array(n * w)
    for (let i = 0; i < n; i++) { if (a) v4.fromBufferAttribute(a, i); else v4.set(1, 1, 1, 1); out[i * w] = v4.x; out[i * w + 1] = v4.y; if (w > 2) out[i * w + 2] = v4.z }
    g.setAttribute(k, new THREE.BufferAttribute(out, w)) }
  g.setIndex(m.geometry.index ? Array.from(m.geometry.index.array) : null); g.applyMatrix4(m.matrixWorld); if (turn) g.rotateY(Math.PI)
  return g
}
/** a whole piece as one painted mesh: the light baked into its corners, times the paint its material asks for */
export function painted(root: THREE.Object3D, paint: Readonly<Record<string, string>>, gain: Readonly<Record<string, number>> = {}): THREE.BufferGeometry | null {
  const all: THREE.BufferGeometry[] = [], c = new THREE.Color()
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return
    const g = flat(m, true, ['position', 'normal', 'uv', 'color']), name = (m.material as THREE.Material).name, a = g.getAttribute('color') as THREE.BufferAttribute; c.set(paint[name] ?? '#8a8a8a').multiplyScalar(gain[name] ?? 1)
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b)
    all.push(g) })
  const out = all.length ? mergeGeometries(all, false) : null; all.forEach(g => g.dispose()); return out
}

/** the crowd's own cloth: his top takes his shirt's colour and his scarf the club's second; a part of the end that sings is lit */
export function crowdMaterial(keep: Keep, map: THREE.Texture | null, light: {value: THREE.Vector3}, scarf: {value: THREE.Color}, walks = false): THREE.MeshStandardMaterial {
  const m = keep(new THREE.MeshStandardMaterial({map, roughness: 0.85}))
  m.onBeforeCompile = sh => { sh.uniforms.uPart = light; sh.uniforms.uScarf = scarf
    sh.vertexShader = 'attribute vec3 aMask;\nuniform vec3 uPart;\nuniform vec3 uScarf;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
        vColor = mix(vec3(1.0), instanceColor.xyz, aMask.r) * mix(vec3(1.0), uScarf, aMask.b);
        #endif
        #ifdef USE_INSTANCING
        float px = instanceMatrix[3].x;
        vColor *= px > ${END.aisle.toFixed(1)} ? uPart.x : px < -${END.aisle.toFixed(1)} ? uPart.z : uPart.y;
        #endif`)
    // a person on his way: `aGo` (0 … 1, one step of each foot) between the four moments of it
    if (walks) sh.vertexShader = 'attribute vec3 aStep1;\nattribute vec3 aStep2;\nattribute vec3 aStep3;\nattribute float aGo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `float go = fract(aGo) * 4.0; vec3 transformed = go < 1.0 ? mix(position, aStep1, go) : go < 2.0 ? mix(aStep1, aStep2, go - 1.0) : go < 3.0 ? mix(aStep2, aStep3, go - 2.0) : mix(aStep3, position, go - 3.0);`) }
  m.customProgramCacheKey = () => (walks ? 'life-end-walk' : 'life-end-crowd'); return m
}
/** the people of a file: who (0 … 3) in which pose, and the picture each wears */
export function peopleOf(root: THREE.Object3D): {who: number; pose: string; geo: THREE.BufferGeometry; map: THREE.Texture | null}[] {
  const out: {who: number; pose: string; geo: THREE.BufferGeometry; map: THREE.Texture | null}[] = []
  root.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return
    const hit = /(\d)-(stand|up|w\d|ride)/.exec(m.name) ?? /(\d)-(stand|up|w\d|ride)/.exec(m.parent?.name ?? ''); if (!hit) return
    const x = flat(m, true, ['position', 'normal', 'uv', 'color']); x.setAttribute('aMask', x.getAttribute('color')); x.deleteAttribute('color')
    // a step: the other three moments, as places of their own (the shader goes from one to the next)
    const steps = m.geometry.morphAttributes.position as THREE.BufferAttribute[] | undefined
    if (steps?.length === 3) { const at = x.getAttribute('position'), lin = new THREE.Matrix3().setFromMatrix4(m.matrixWorld), d = new THREE.Vector3()
      steps.forEach((a, k) => { const o = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { d.fromBufferAttribute(a, i); if (!m.geometry.morphTargetsRelative) d.sub(v3.fromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute, i)); d.applyMatrix3(lin); o[i * 3] = at.getX(i) - d.x; o[i * 3 + 1] = at.getY(i) + d.y; o[i * 3 + 2] = at.getZ(i) - d.z } x.setAttribute(`aStep${k + 1}`, new THREE.BufferAttribute(o, 3)) }) }
    out.push({who: Number(hit[1]), pose: hit[2]!, geo: x, map: (m.material as THREE.MeshStandardMaterial).map ?? null}) })
  return out
}

/** the ground's numbers (`build.py`: W, V0, WALL, STEPS, RUN, RISE, AISLE) */
export const END = {w: 17, v0: 4.4, wall: 1, steps: 14, run: 0.8, rise: 0.4, aisle: 1.9} as const
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
type Fan = {x: number; y: number; z: number; part: 0 | 1 | 2; who: number; th: number; ph: number; k: number; col: THREE.Color}
/** who stands where: a place a shoulder wide on every step, the aisles clear; a phone sees the middle of it */
export function seats(lite: boolean, shirts: readonly string[]): Fan[] {
  const out: Fan[] = [], half = lite ? 6.4 : END.w - 0.6, rows = lite ? 12 : END.steps
  for (let r = 0; r < rows; r++) for (let x = -half; x < half; x += 0.66) {
    const i = out.length + r * 97 + Math.round((x + 20) * 13), a = Math.abs(x)
    if (Math.abs(a - END.aisle) < 0.5 || wob(i) < (a > 9 ? 0.45 : r < 5 ? 0.06 : 0.16)) continue
    // the front row is the lads; the group's x is the act's −u
    const who = r === 0 ? Math.floor(wob(i + 5) * 3) : Math.floor(wob(i + 5) * 4)
    out.push({x: x + (wob(i + 1) - 0.5) * 0.2, y: END.wall + r * END.rise, z: END.v0 + 0.2 + r * END.run + 0.34 + wob(i + 2) * 0.16, part: x > END.aisle ? 0 : x < -END.aisle ? 2 : 1, who, th: 0.08 + 0.5 * wob(i + 3), ph: wob(i + 4) * 6.28, k: 0.95 + 0.1 * wob(i + 6), col: new THREE.Color(shirts[Math.floor(wob(i + 7) * shirts.length)]!)})
  }
  return out
}

export type End = {
  group: THREE.Group
  /** the concrete's own grain: one material for every built ground */
  stone: THREE.Material
  /** fetch it (the act's poster is up while it comes) */
  need(): void
  /** the crowd of the year is in (or could not be had) */
  come: () => Promise<unknown>
  update(o: {lift: readonly number[]; roar: number; wait: number | null; dim: boolean; drum: number; showDrum: boolean; t: number; still: boolean; /** the cloth over them: how far up the end it reaches, metres */ under?: number; /** places kept free (he stands there), in the group's own metres */ clear?: readonly {x: number; z: number}[]}): void
}
export function createEnd(o: {keep: Keep; lite: boolean; a: string; b: string; ink: {chalk: string; dark: string}; year: () => number | null}): End {
  const {keep, lite} = o, group = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3()
  /* the concrete's own grain over the baked corners: one small picture for the whole ground */
  const n = 128, px = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) { const big = Math.sin((i % n) * 0.35) * Math.cos(Math.floor(i / n) * 0.27), g = 206 + wob(i) * 34 + big * 9 - (wob(i + 9) > 0.985 ? 60 : 0); px.set([g, g, g, 255], i * 4) }
  const grain = keep(new THREE.DataTexture(px, n, n)); grain.colorSpace = THREE.SRGBColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.anisotropy = 4; grain.needsUpdate = true
  const stone = keep(new THREE.MeshStandardMaterial({vertexColors: true, map: grain, roughness: 0.92}))
  // the steps, plain, until the built ones arrive
  const plain: THREE.BufferGeometry[] = []
  for (let r = 0; r < END.steps; r++) { const h = END.wall + r * END.rise, g = new THREE.BoxGeometry(END.w * 2, h, END.run); g.translate(0, h / 2, END.v0 + 0.2 + (r + 0.5) * END.run); const c = new Float32Array(g.attributes.position!.count * 3).fill(0.3 + 0.02 * (r % 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); plain.push(g) }
  const ground = new THREE.Mesh(keep(mergeGeometries(plain)!), stone); plain.forEach(g => g.dispose()); ground.name = 'acts3d-terrace'; group.add(ground)

  const fans = seats(lite, [o.a, o.a, o.a, o.b, o.ink.chalk, o.ink.dark, '#4a4640', '#34405a'])
  const low = keep(farBodyGeometry()), lowMat = keep(farBodyMaterial())
  const light = {value: new THREE.Vector3(1, 1, 1)}, scarf = {value: new THREE.Color(o.b)}
  const body = (map: THREE.Texture | null) => crowdMaterial(keep, map, light, scarf)
  const cap = [0, 1, 2, 3].map(w => Math.max(1, fans.filter(f => f.who === w).length))
  const mesh = (w: number, up: boolean) => { const im = new THREE.InstancedMesh(low, lowMat, cap[w]!); im.name = `acts3d-end-${w}${up ? '-up' : ''}`; im.count = 0; im.frustumCulled = false; im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap[w]! * 3), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(im); return im }
  const down = [0, 1, 2, 3].map(w => mesh(w, false)), up = [0, 1, 2, 3].map(w => mesh(w, true))

  const cloth = keep(new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.9}))
  const flags = new THREE.InstancedMesh(low, cloth, 12); flags.name = 'acts3d-flags'; flags.count = 0; flags.frustumCulled = false; flags.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(36), 3); group.add(flags)
  const poles = fans.filter(f => f.y > END.wall + 1.5 && Math.abs(f.x) < (lite ? 6 : 15)).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / (lite ? 7 : 12))) === 2).slice(0, 12)
  const drum = new THREE.Mesh(low, stone); drum.name = 'acts3d-drum'; drum.visible = false; drum.position.set(-1.35, 0, 1.75); group.add(drum)

  let asked = '', coming: Promise<unknown> = Promise.resolve()
  function need() {
    const era = crowdOf(o.year()); if (asked === era) return; asked = era
    void loadSet('terrace').then(g => { const x = g && painted(g, {concrete: '#a8a49b', club: o.a, steel: '#7b8288', grass: '#4a6b3d', track: '#6d6b69', lamp: '#ffffff', line: '#d9d6ce'}, {lamp: 3, track: 2.1, grass: 2.6}); if (x) ground.geometry = keep(x); else asked = '' })
    void loadSet('drum').then(g => { const x = g && painted(g, {club: o.a, skin: '#ece7da', wood: '#5c4632', steel: '#9aa0a6'}); if (x) { drum.geometry = keep(x); drum.userData.in = true } })
    void loadSet('flag').then(g => { const x = g && painted(g, {cloth: '#ffffff', wood: '#4a3a2c'}); if (x) { flags.geometry = keep(x); flags.userData.in = true } })
    coming = loadSet(era).then(g => { if (!g || asked !== era) { if (!g) asked = ''; return }
      const mats = new Map<string, THREE.MeshStandardMaterial>()
      for (const x of peopleOf(g)) { const im = (x.pose === 'up' ? up : down)[x.who]; if (!im) continue
        let mt = mats.get(String(x.who)); if (!mt) mats.set(String(x.who), mt = body(x.map)); im.geometry = keep(x.geo); (im as THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>).material = mt } })
  }
  const lift = [0, 0, 0]
  return {
    group, stone, need, come: () => coming,
    update(f) {
      const at = [0, 0, 0, 0], ut = [0, 0, 0, 0]
      for (let i = 0; i < 3; i++) { lift[i] = f.lift[i] ?? 0; const wait = f.wait === i && !f.still ? 0.35 + 0.35 * Math.sin(f.t * 7) : f.wait === i ? 0.5 : 0; light.value.setComponent(i, (f.dim ? 0.62 : 0.86) + 0.75 * Math.min(1, lift[i]! * 1.3) + wait + 0.12 * f.roar) }
      for (const a of fans) {
        // the ones the cloth is over hold it up from underneath: nobody sees them
        if (f.under && a.z < END.v0 + f.under - 0.5 && Math.abs(a.x) < 4.5) continue
        if (f.clear?.some(c => Math.abs(a.x - c.x) < 0.55 && Math.abs(a.z - c.z) < 0.6 || Math.abs(a.x - c.x) < 0.9 && a.z < c.z && a.z > c.z - 5)) continue
        const L = lift[a.part]!, loud = Math.sin(f.t * 1.7 + a.ph * 3) > 1.25 - 0.75 * f.roar, on = L > a.th || (loud && !f.dim)
        const hop = f.still ? 0 : on ? Math.abs(Math.sin(f.t * 8 + a.ph * 0.35)) * 0.17 * Math.min(1, L + 0.35) : 0, sway = f.still ? 0 : Math.sin(f.t * 1.6 + a.ph) * 0.03 * (1 + f.roar)
        const im = (on ? up : down)[a.who]!, n = on ? ut[a.who]!++ : at[a.who]!++
        im.setMatrixAt(n, m4.compose(p.set(a.x, a.y + hop, a.z), q.setFromEuler(e.set(0, (a.ph - 3.14) * 0.09, sway)), s.set(a.k, a.k, a.k))); im.setColorAt(n, a.col)
      }
      for (const [set, n] of [[down, at], [up, ut]] as const) set.forEach((im, w) => { im.count = n[w]!; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true })
      let n = 0
      if (flags.userData.in) for (const a of poles) { if (f.under && a.z < END.v0 + f.under) continue
        flags.setMatrixAt(n, m4.compose(p.set(a.x + 0.3, a.y + 1, a.z), q.setFromEuler(e.set(-0.12, f.still ? 0 : Math.sin(f.t * 1.4 + a.ph) * 0.5, f.still ? 0.1 : Math.sin(f.t * (1.6 + f.roar) + a.ph) * (0.18 + 0.22 * f.roar))), s.set(1, 1, 1))); flags.setColorAt(n, n % 2 ? tone.set(o.b) : tone.set(o.a)); n++ }
      flags.count = n; flags.instanceMatrix.needsUpdate = true; if (flags.instanceColor) flags.instanceColor.needsUpdate = true
      drum.visible = f.showDrum && !!drum.userData.in; const k = f.still ? 0 : f.drum * 0.03; drum.scale.set(1 + k, 1 + k, 1 - k * 2)
    },
  }
}
const tone = new THREE.Color()
