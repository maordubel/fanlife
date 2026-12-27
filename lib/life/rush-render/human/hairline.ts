/**
 * LIFE · where hair meets a face (owner, 25.12.2026: "the character's hair must be put right"; `docs/rules/life-hair-grows.md`).
 *
 * A haircut made of one hard shell ends on the forehead like the edge of a helmet, and painting the crop by vertex drew it in
 * patches as large as the head's own triangles. Here the crop is drawn by the PIXEL: every point of the head carries where it is on
 * the face (`faceAt`, in half eye spacings from between the eyes), and the skin's own program lays the hair on it, thinning out over
 * a finger's breadth with single hairs in it, clear of the ear. Nothing is loaded, nothing is added to what is drawn.
 */
import * as THREE from 'three'

export type Crop = {
  /** the hair's own colour */ colour: string
  /** how high the forehead is, half eye spacings over the eyes; how far the temples go back (0 a boy's straight line) */ high: number; temples: number
  /** how thick it stands: 1 no skin through it, .75 shaved to the skin */ thick: number
  /** the day's stubble on his jaw: 0 none, 1 a beard */ stubble: number
  /** a combed or a tousled fringe: how unevenly the line runs, lock by lock; how low the sideburn comes */ locks?: number; side?: number
  /** how close the hair comes round the ear: 0 cut clear of it, 1 touching it */ ear?: number
  /** how much of it there is on the whole head: 1 hair, a third the shadow of a shaved head */ bare?: number
  /** the skin under his stubble takes the hair's own dark, its glow with it: a drawn face, whose picture has none of it */ deep?: boolean
}
/** who wears his hair cropped: Ofir at every age (THE WORKER's plates and the owner's sheet: a buzz cut), and the friend of the plain cast */
export function cropOf(id: string, mature = false): Crop | null {
  const c = {colour: '#100c0a', high: 1.86, temples: .06, thick: .96, stubble: 0}
  if (id === 'look-hta-ofir' || id.startsWith('look-friend')) return c
  if (id === 'look-hta-ofir-teen') return {...c, high: 1.92, temples: .12}
  if (id === 'look-hta-ofir-adult') return mature ? {colour: '#241f1c', high: 2.12, temples: .42, thick: .84, stubble: .62} : {...c, high: 1.98, temples: .26, thick: .92, stubble: .5}
  return null
}
/**
 * Under every other haircut the same hair is painted on the skin, a little lower than the cut: a haircut is cards cut out by their
 * picture, and where a card ends on a bare forehead the cut shows as teeth. Now its teeth fall on hair, and the hair thins out by itself.
 */
const UNDER: Readonly<Record<string, readonly [colour: string, high: number, temples: number]>> = {
  'hta-amit-teen': ['#1c130e', 1.3, .1], 'hta-amit-adult': ['#1c130e', 1.86, .1], 'hta-efi-teen': ['#120d0a', 1.4, .1], 'hta-efi-adult': ['#120d0a', 1.86, .2],
  'hta-yonatan': ['#2c1c12', 1.4, .1], 'hta-keren-teen': ['#1c130e', 1.86, .05], 'hta-keren-adult': ['#1c130e', 1.86, .05], 'hta-rachel': ['#1c120d', 1.7, .1],
}
export function underOf(id: string): Crop | null { const u = UNDER[id.replace(/^look-/, '')]; return u ? {colour: u[0], high: u[1], temples: u[2], thick: 1, stubble: 0, locks: .34, side: -.12} : null }
/** his haircut's shell stays off his head: the crop is the hair */
export const cropped = (id: string): boolean => cropOf(id) !== null

/** a head's own egg, half eye spacings from between the eyes */
export const CROWN = {y: .7, z: 2.45, rx: 2.62, ry: 2.92, rz: 3.2} as const
const LINE = `
  // how high the hair begins, going round the head: 0 the middle of the forehead, 1.57 the ear, 3.14 the nape
  float hairLine(float a, float high, float temples, float side, float close) {
    float l = high - .16 * smoothstep(.1, .62, a) + temples * bump(a, .58, .26);
    l = mix(l, side, smoothstep(.6, 1.16, a));
    l = mix(l, .66 - .5 * close, smoothstep(1.3, 1.62, a));
    return mix(l, -1.75, smoothstep(1.86, 2.34, a));
  }
  float cropHair(vec3 f, float high, float temples, float side, float close) {
    float a = atan(abs(f.x), f.z + ${CROWN.z.toFixed(2)}), l = hairLine(a, high, temples, side, close);
    float lean = (hairLine(a + .05, high, temples, side, close) - hairLine(a - .05, high, temples, side, close)) / .26;
    float ear = smoothstep(2.48, 2.8, abs(f.x)) * (1.0 - smoothstep(.2 - .35 * close, .95 - .6 * close, f.y)) * (1.0 - smoothstep(2.05, 2.2, a));
    return (f.y - l) / sqrt(1.0 + lean * lean) - ear * 1.6;
  }`

/** the same line on the processor: how far inside the hair a point of the head is, negative on bare skin (groom.ts plants by it) */
export function hairOver(x: number, y: number, z: number, high: number, temples: number, side: number, close = 0): number {
  const S = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, a = Math.atan2(Math.abs(x), z + CROWN.z)
  let l = high - .16 * S(a, .1, .62) + temples * Math.exp(-(((a - .58) / .26) ** 2))
  l = mix(l, side, S(a, .6, 1.16)); l = mix(l, .66 - .5 * close, S(a, 1.3, 1.62)); l = mix(l, -1.75, S(a, 1.86, 2.34))
  return y - l - 1.6 * S(Math.abs(x), 2.48, 2.8) * (1 - S(y, .2 - .35 * close, .95 - .6 * close)) * (1 - S(a, 2.05, 2.2))
}

/** a cropped head shows its own skull, and the bodies' skulls are flat on top (a haircut always hid them): the crown is rounded out to
 *  a head's own egg with the crop's thickness on it. `p` = a point of the head in half eye spacings; the way it moves, and how far its normal turns to the egg's */
export function crownOf(p: THREE.Vector3, high: number, out: THREE.Vector3, turn: THREE.Vector3): number {
  const y = p.y - CROWN.y, z = p.z + CROWN.z, k = Math.sqrt((p.x / CROWN.rx) ** 2 + (y / CROWN.ry) ** 2 + (z / CROWN.rz) ** 2)
  out.set(0, 0, 0); turn.set(p.x / CROWN.rx ** 2, Math.max(-.02, y / CROWN.ry ** 2), z / CROWN.rz ** 2).normalize()
  const S = THREE.MathUtils.smoothstep, back = S(-p.z, 1.6, 3.2), on = S(p.y, THREE.MathUtils.lerp(high - .25, .7, back), THREE.MathUtils.lerp(high + .75, 2, back))
  if (on <= 0 || k < .3) return 0
  const far = Math.max(0, 1 / k - 1) * on
  out.set(p.x * far, y * far, z * far)
  return on
}

/** lays the crop over a head's skin (after `shadeSkin`): the geometry must carry `faceAt` */
export function paintCrop(m: THREE.MeshStandardMaterial, c: Crop): void {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(), colour = new THREE.Color(c.colour), cut = new THREE.Vector4(c.high, c.temples, c.thick, c.stubble)
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r)
    sh.uniforms.uCrop = {value: colour}; sh.uniforms.uCut = {value: cut}; sh.uniforms.uDeep = {value: c.deep ? 1 : 0}; sh.uniforms.uFringe = {value: new THREE.Vector4(c.locks ?? 0, c.side ?? .2, c.ear ?? 0, c.bare ?? 1)}
    sh.vertexShader = 'attribute vec3 faceAt;\nvarying vec3 vFace;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFace = faceAt;')
    sh.fragmentShader = `uniform vec3 uCrop; uniform vec4 uCut; uniform vec4 uFringe; uniform float uDeep; varying vec3 vFace;
  float bump(float v, float at, float wide) { float d = (v - at) / wide; return exp(-d * d); }
  float hairHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  ${LINE}
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float cropFar = cropHair(vFace, uCut.x, uCut.y, uFringe.y, uFringe.z);
  // the locks of a fringe: each ends a little higher or lower than the next, coming to a soft point
  { float w = atan(vFace.x, vFace.z + 2.45) * 9.0 + vFace.y * .35, i = floor(w), t = w - i; float a0 = hairHash(vec2(i, 3.0)), a1 = hairHash(vec2(i + 1.0, 3.0));
    cropFar += uFringe.x * (mix(a0, a1, smoothstep(.55, 1.0, t)) - .5) - uFringe.x * .5 * abs(t - .5); }
  // single hairs: cells a hair wide round the head and a stubble's length down it, gone before they are smaller than a pixel
  float cropWay = atan(vFace.x, vFace.z + 2.45) * 104.0 + vFace.y * 1.3; vec2 cropAt = vec2(cropWay, vFace.y * 3.4 + hairHash(vec2(floor(cropWay), 7.0)) * 5.0);
  float cropNear = 1.0 - smoothstep(.35, 1.1, max(fwidth(cropAt.x), fwidth(cropAt.y)));
  float cropGrain = mix(.5, hairHash(floor(cropAt)), cropNear);
  float crop = smoothstep(-.17, .2, cropFar + (cropGrain - .5) * .26);
  crop *= mix(uCut.z, 1.0, smoothstep(.3, 1.6, cropFar)) * (.93 + .07 * cropGrain) * uFringe.w;
  diffuseColor.rgb = mix(diffuseColor.rgb, uCrop * (.6 + .5 * cropGrain), crop);
  // the jaw's stubble: from the sideburn along the jaw, round the mouth and over the lip; never on the lips
  float jawU = abs(vFace.x), jawLine = -1.72 + .95 * smoothstep(.5, 2.0, jawU) + 1.5 * smoothstep(1.9, 2.5, jawU);
  float jaw = max(smoothstep(-.3, .45, jawLine - vFace.y), bump(vFace.y, -1.62, .2) * smoothstep(1.35, .8, jawU));
  jaw *= smoothstep(-2.5, -1.7, vFace.z) * smoothstep(-5.2, -4.2, vFace.y) * (1.0 - bump(vFace.y, -2.03, .3) * smoothstep(1.15, .7, jawU));
  jaw *= uCut.w * (.55 + .45 * hairHash(floor(vFace.xy * 34.0)) * cropNear + .225 * (1.0 - cropNear));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.36, .37, .41), jaw * (1.0 - crop));
  diffuseColor.rgb = mix(diffuseColor.rgb, uCrop * 1.4, .6 * uDeep * jaw * (1.0 - crop));`)
      .replace('float lifeClose = ', 'float lifeClose = (1.0 - crop) * ') // the folds of the skin are not read off the hair (it came out in stripes)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= (1.0 - crop) * (1.0 - .8 * uDeep * jaw);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(roughnessFactor, .95, crop);')
      // short hair swallows the sky: a polished scalp stood grey between the curls
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.specularColor *= 1.0 - .85 * crop; material.specularF90 *= 1.0 - .85 * crop;')
  }
  m.customProgramCacheKey = () => key + '-crop'
  m.needsUpdate = true
}

