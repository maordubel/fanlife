/**
 * LIFE · the far body: a person past the middle distance as one low shape in his shirt's colour (under two hundred
 * triangles, rounded: seen 23.12.2026 as a stack of boxes with a flat hat), instanced, so a street of far people is one draw and a few thousand triangles (rule life-day-and-weight §5,
 * skill life-street-weight: "a far thing drawn as a near thing"). The street's crowd (look/crowd.ts), the troupe's people
 * past FAR_BODY (human.ts) and the stage's plain people past it all wear this one shape.
 * Vertex colours carry the trousers, the skin and the hair; `aTint` marks the top, which takes the instance's colour.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {HAIR, PANTS, SKIN_TONES} from '../palette'

/** past this many metres from the lens a person who is not skinned wears the far body: a phone's alone (a desk draws
 *  every person as he was drawn before, review of #898) */
export const FAR_BODY = {lite: 25} as const
/** the far body's own height, metres (an instance scale of height / FAR_BODY_H stands him at his height) */
export const FAR_BODY_H = 1.74

/** what a part is: its colour is picked per person for the last four */
const TOP = 0, PANT = 1, SKIN = 2, HAIRS = 3, SHOE = 4
/** where a leg and an arm swing from, metres up */
const HIP = 0.86, SHOULDER = 1.38

/** a rounded tube through rings [y, half width, half depth, x, z], `n` sides, closed at neither end */
function tube(rings: readonly (readonly [number, number, number, number?, number?])[], n: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = []
  for (const [y, w, d, x = 0, z = 0] of rings) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; pos.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d) }
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, b, b + n, a, b + n, a + n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}

/** the shape, merged once: shoes, trousers, a shirt with shoulders and sleeves, hands, a neck, a head and its hair. He faces +z */
export function farBodyGeometry(): THREE.BufferGeometry {
  const part = (g: THREE.BufferGeometry, col: string, kind: number, swing = 0, pivot = 0) => {
    if (g.index === null) throw new Error('indexed parts only')
    const n = g.attributes.position!.count, c = new THREE.Color(col), cs = new Float32Array(n * 3), ts = new Float32Array(n), ks = new Float32Array(n), ws = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) { cs.set([c.r, c.g, c.b], i * 3); ts[i] = kind === TOP ? 1 : 0; ks[i] = kind; ws.set([swing, pivot], i * 2) }
    g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.setAttribute('aTint', new THREE.BufferAttribute(ts, 1)); g.setAttribute('aPart', new THREE.BufferAttribute(ks, 1)); g.setAttribute('aSwing', new THREE.BufferAttribute(ws, 2)); g.deleteAttribute('uv'); return g
  }
  const parts: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    parts.push(part(tube([[0.05, 0.065, 0.07, s * 0.1], [0.46, 0.07, 0.078, s * 0.095], [0.9, 0.095, 0.115, s * 0.085]], 4), PANTS[1]!, PANT, s, HIP))
    parts.push(part(new THREE.BoxGeometry(0.095, 0.09, 0.25).translate(s * 0.1, 0.045, 0.045), '#2a2624', SHOE, s, HIP))
    // an arm hangs a little away from him and bends at the elbow
    parts.push(part(tube([[1.42, 0.062, 0.068, s * 0.185], [1.12, 0.047, 0.05, s * 0.245, 0], [0.88, 0.038, 0.042, s * 0.26, 0.05]], 4), '#ffffff', TOP, -s, SHOULDER))
    parts.push(part(tube([[0.9, 0.034, 0.04, s * 0.26, 0.05], [0.74, 0.02, 0.036, s * 0.262, 0.075]], 4), SKIN_TONES[2]!, SKIN, -s, SHOULDER))
  }
  parts.push(part(tube([[0.84, 0.17, 0.115], [1.08, 0.155, 0.105], [1.32, 0.2, 0.12], [1.44, 0.17, 0.095], [1.49, 0.065, 0.065]], 6), '#ffffff', TOP))
  parts.push(part(tube([[1.46, 0.052, 0.055], [1.56, 0.05, 0.055, 0, 0.01]], 4), SKIN_TONES[2]!, SKIN))
  parts.push(part(new THREE.SphereGeometry(0.1, 5, 3).scale(0.9, 1.2, 1).translate(0, 1.61, 0.012), SKIN_TONES[2]!, SKIN))
  // the hair: a cap over the crown, lower at the back than over the brow
  parts.push(part(new THREE.SphereGeometry(0.112, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.5).scale(0.92, 1.12, 1).translate(0, 1.617, -0.004), HAIR[1]!, HAIRS))
  const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return g
}

/** the vertex shader's colour: the vertex colour, its top (`aTint`) multiplied by the instance's colour */
export const TINT_VERTEX = `vColor = vec3(1.0);
    #ifdef USE_COLOR
    vColor *= color;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vColor.xyz = mix(vColor.xyz, vColor.xyz * instanceColor.xyz, aTint);
    #endif`

/** no two far people in the same trousers, skin and hair: picked by the person's own number. Skin comes in three tones, the rest in four */
const pick = (list: readonly string[], n: number) => Array.from({length: 4}, (_, i) => { const c = new THREE.Color(list[Math.min(list.length - 1, i % n)]!); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})` })
const choose = (v: string[], at: string) => `(${at} < .25 ? ${v[0]} : ${at} < .5 ? ${v[1]} : ${at} < .75 ? ${v[2]} : ${v[3]})`

/** a plain lit material for the far body (the crowd keeps its own, which also relights). `aStep` = phase of his step, its
 *  reach, his own number: his legs and arms swing with the ground he covers, and stop when he stops */
export function farBodyMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82})
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float aTint, aPart; attribute vec2 aSwing; attribute vec3 aStep;\n' + sh.vertexShader
      .replace('#include <color_vertex>', `${TINT_VERTEX}
    { float n = aStep.z, n2 = fract(n * 7.31), n3 = fract(n * 13.7);
      if (aPart > .5 && aPart < 1.5) vColor.rgb = ${choose(pick(PANTS, 4), 'n')};
      else if (aPart > 1.5 && aPart < 2.5) vColor.rgb = ${choose(pick(SKIN_TONES, 3), 'n2')};
      else if (aPart > 2.5 && aPart < 3.5) vColor.rgb = ${choose(pick(HAIR, 4), 'n3')}; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
    { float w = aSwing.x * aStep.y * sin(aStep.x); transformed.z += max(0., aSwing.y - position.y) * w; transformed.y += abs(w) * .06; }`)
  }
  m.customProgramCacheKey = () => 'life-far-body-2'
  return m
}

/** radians of step a metre (a man's two steps are about 1.45 m), and how far his feet go: metres a metre of leg */
const STRIDE = Math.PI * 2 / 1.45, REACH = 0.42

/**
 * A pool of far bodies drawn in one call: `begin()` each frame, `put()` everyone past the distance, `end()`. The slots
 * are packed (`count` = who is drawn; never an instance scaled to nothing), and a slot is re-coloured only when somebody
 * else moves into it or his top's colour (the Color passed) changes.
 */
export function farBodies(cap: number, geo: THREE.BufferGeometry = farBodyGeometry(), mat: THREE.Material = farBodyMaterial()) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, cap))
  im.name = 'people-far'; im.count = 0; im.frustumCulled = false; im.castShadow = false
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  im.setColorAt(0, new THREE.Color('#ffffff'))
  const owner: unknown[] = new Array(Math.max(1, cap)).fill(null), tone: (THREE.Color | null)[] = new Array(Math.max(1, cap)).fill(null), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const step = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3), 3); step.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute('aStep', step)
  /** how each of them walks: where he was, how far into his stride, how wide it is now, his number */
  const gait = new Map<unknown, {x: number; z: number; ph: number; w: number; id: number}>()
  let n = 0, dirty = false
  return {
    mesh: im,
    begin() { n = 0; dirty = false },
    /** false when the pool is full (the caller draws him its own way) */
    put(who: unknown, x: number, y: number, z: number, yaw: number, height: number, top: THREE.Color): boolean {
      if (n >= cap) return false
      const k = height / FAR_BODY_H
      im.setMatrixAt(n, m4.compose(p3.set(x, y, z), q.setFromAxisAngle(up, yaw), s3.set(k, k, k)))
      if (owner[n] !== who || tone[n] !== top) { owner[n] = who; tone[n] = top; im.setColorAt(n, top); dirty = true }
      let g = gait.get(who)
      if (!g) { g = {x, z, ph: gait.size * 2.4, w: 0, id: (gait.size * 0.618034 + 0.13) % 1}; gait.set(who, g) }
      const d = Math.hypot(x - g.x, z - g.z), went = d > 0.001 && d < 0.5; g.x = x; g.z = z
      if (went) g.ph = (g.ph + d * STRIDE) % (Math.PI * 2)
      g.w += ((went ? REACH : 0) - g.w) * 0.12
      step.setXYZ(n, g.ph, g.w, g.id)
      n++
      return true
    },
    end() { im.count = n; im.instanceMatrix.needsUpdate = true; step.needsUpdate = true; if (dirty && im.instanceColor) im.instanceColor.needsUpdate = true },
    get count() { return n },
    dispose() { im.removeFromParent(); im.dispose() },
  }
}
