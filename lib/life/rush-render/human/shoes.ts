/**
 * LIFE · a pair of shoes with a make of its own (owner, 25.12.2026: a full wardrobe for the hero, shoes that recall the pairs
 * everybody had). The body's own shoe is the last; a cut is drawn on it by where a point lies along the foot, over the ground
 * and across it: the sole, the toe, the heel, the laces and a mark on the side. The mark is ours, two slanting bars: nobody
 * else's stripe, wave, star or letter is drawn (rule life-closet). One program for every cut.
 */
import * as THREE from 'three'
import {SHOE_CUTS, type ShoeCut} from '../../wardrobe/types'

/** when a pair is drawn: after the shadow under it (renderOrder 1) */
export const AFTER = 2
const v = new THREE.Vector3()
/** how much body a make has over the plain last, and how far its sole stands out of it, in metres */
const FULL: Record<ShoeCut, readonly [number, number]> = {skate: [0.005, 0.004], chunky: [0.013, 0.008], high: [0.009, 0.004], runner: [0.004, 0.006], boot: [0.011, 0.007], court: [0.005, 0.003], ankle: [-0.0035, 0.001]}
/** the pair with its own measurements on it, filled out to its make. x along the foot (0 heel … 1 toe), y over the ground, z across (−1 … 1, + outside), w metres along */
export function shoeOf(m: THREE.SkinnedMesh, k: number, space: THREE.Matrix4, cut: ShoeCut): THREE.BufferGeometry {
  const src = m.geometry, n = src.getAttribute('position').count, at = new Float32Array(n * 4), P: THREE.Vector3[] = [], box = [new THREE.Box3(), new THREE.Box3()] as const
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); const p = v.applyMatrix4(space).clone(); P.push(p); if (p.y < 0.075 * k) box[p.x >= 0 ? 0 : 1].expandByPoint(p) }
  for (let i = 0; i < n; i++) { const p = P[i]!, s = p.x >= 0 ? 0 : 1, b = box[s], w = Math.max(1e-4, b.max.x - b.min.x), l = Math.max(1e-4, b.max.z - b.min.z), across = ((p.x - b.min.x) / w * 2 - 1) * (s ? -1 : 1)
    at.set([(p.z - b.min.z) / l, (p.y - Math.min(b.min.y, 0.01 * k)) / k, across, (p.z - b.min.z) / k], i * 4) }
  const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(src.attributes)) g.setAttribute(name, a)
  // filled out in the shape he was built in: along the skin, never into the ground and never at the opening, where the leg goes in
  const at0 = src.getAttribute('position'), N = src.getAttribute('normal'), far = P.findIndex(p => p.distanceTo(P[0]!) > 0.04 * k)
  if (N && far > 0) {
    const a = v.fromBufferAttribute(at0, 0).clone(), unit = a.distanceTo(v.fromBufferAttribute(at0, far)) / P[0]!.distanceTo(P[far]!), [body, sole] = FULL[cut], out = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const y = at[i * 4 + 1]!, open = 1 - THREE.MathUtils.smoothstep(y, 0.07, 0.1), d = (body * THREE.MathUtils.smoothstep(y, 0.004, 0.02) + sole * (1 - THREE.MathUtils.smoothstep(y, 0.024, 0.04)) * (y > 0.003 ? 1 : 0.6)) * open * k * unit
      out.set([at0.getX(i) + N.getX(i) * d, at0.getY(i) + N.getY(i) * d, at0.getZ(i) + N.getZ(i) * d], i * 3) }
    g.setAttribute('position', new THREE.BufferAttribute(out, 3))
  }
  g.setAttribute('aShoe', new THREE.BufferAttribute(at, 4)); g.morphAttributes = src.morphAttributes; g.morphTargetsRelative = src.morphTargetsRelative; if (src.index) g.setIndex(src.index)
  return g
}
const HEAD = `
varying vec4 vShoe; uniform vec3 shA, shB, shC; uniform float shK;
float shLine(float d, float h) { float w = max(fwidth(d), .0006); return 1. - smoothstep(h * .5 - w * .5, h * .5 + w, abs(d)); }
float shStep(float e, float x) { float w = max(fwidth(x), .0006); return smoothstep(e - w, e + w, x); }
vec3 shoe(vec4 c, float cut) {
  float u = c.x, y = c.y, a = abs(c.z), out1 = step(0., c.z); vec3 o = shA, sole = vec3(.86, .84, .8); float seam = 0., h = .024;
  float side = shStep(.5, a), lace = (1. - shStep(.42, a)) * step(.42, u) * step(u, .74) * shStep(.045, y);
  // the mark: two bars leaning forward, on both sides of the foot
  float m = u - .47 - (y - .05) * 3.4, bars = side * shStep(.034, y) * (1. - shStep(.078, y)) * max(shLine(m, .05), shLine(m - .095, .05));
  if (cut < .5) { h = .026; o = mix(shA, shA * 1.25 + .03, shStep(.74, u)); o = mix(o, shB, bars); seam = shLine(u - .74, .012) + shLine(u - .2, .01) * step(y, .07); }                                     // court of a skate park: low, flat, a foxing line
  else if (cut < 1.5) { h = .04 + .006 * sin(u * 26.); sole = mix(vec3(.9), shC, .25); float q = shStep(0., sin(u * 9. + y * 55.)); o = mix(shA, shB, q * .8); o = mix(o, shC, max(1. - shStep(.13, u), bars)); seam = shLine(sin(u * 9. + y * 55.), .3) * .5; }  // chunky
  else if (cut < 2.5) { h = .028; o = mix(shC, shA, max(shStep(.76, u), 0.)); o = mix(o, shC, shStep(.8, u)); float panel = max(1. - shStep(.24, u), shStep(.79, u) * (1. - shStep(.045, y + (1. - u) * .05))); o = mix(o, shA, panel); o = mix(o, shA, shStep(.082, y)); o = mix(o, shB, bars); seam = shLine(u - .24, .01) + shLine(y - .082, .002); } // a high basketball pair
  else if (cut < 3.5) { h = mix(.038, .022, smoothstep(.1, .8, u)); float foot = max(1. - shStep(.2 + y * .8, u), shStep(.83 - y * .9, u)); o = mix(shA, shB, foot); o = mix(o, shC, bars); sole = mix(shC, vec3(.55, .36, .22), 1. - shStep(h * .45, y)); seam = shLine(u - .2 - y * .8, .012) + shLine(u - .83 + y * .9, .012); }                       // a runner of the seventies
  else if (cut < 4.5) { h = .034; sole = vec3(.27, .17, .11) * (.8 + .4 * step(.5, fract(u * 16.)) * (1. - shStep(.014, y))); o = mix(shA, shB, shStep(.1, y)); seam = (shLine(u - .72 + y * .5, .008) + shLine(u - .7 + y * .5, .006) + shLine(y - .098, .002)) * .7; }                                                                     // a yellowless work boot
  else if (cut > 5.5) { h = mix(.036, .012, smoothstep(.26, .34, u)); sole = vec3(.075, .05, .035) * (.9 + .25 * step(.5, fract(y * 210.)) * (1. - shStep(.32, u))); o = shA * (.86 + .3 * smoothstep(.02, .09, y)); o *= 1. - .22 * smoothstep(.8, 1., u); seam = shLine(u - .4 - (y - .05) * .8, .006) * .5 + shLine(u - .52 - (y - .05) * .8, .006) * .5; lace = 0.; }  // an ankle boot: smooth leather, a stacked heel, the gusset at the side
  else { h = .023; o = mix(shA, shB, max((1. - shStep(.13, u)) * shStep(.045, y), bars)); sole = mix(sole, vec3(.6, .4, .25), shC.r < .7 ? 1. : 0.); seam = shLine(u - .76, .008) * .6; }                      // a tennis pair, the one every terrace had
  o = mix(o, cut > 3.5 && cut < 4.5 ? vec3(.34, .22, .14) : mix(vec3(.93), shC, .3), lace * step(.45, fract(u * 19.)) * .9);
  float s = 1. - shStep(h, y); o = mix(o, sole, s); seam = max(seam * (1. - s), shLine(y - h, .0022) + shLine(y - h * .55, .0012) * .5);
  return mix(o, o * .45, clamp(seam, 0., 1.) * .75);
}
`
/** the cut goes on the shoe's material: the asset's own shading stays under it */
export function shoe(m: THREE.MeshStandardMaterial, cut: ShoeCut, a: THREE.Color, b: THREE.Color, c: THREE.Color): void {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), u = {shA: {value: a}, shB: {value: b}, shC: {value: c}, shK: {value: SHOE_CUTS.indexOf(cut)}}
  // the soft shadow lies a finger over the ground (human.ts) and is drawn after everything solid: a pair is drawn after it (AFTER), so the foot stands on it and not in it
  m.transparent = true
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r); Object.assign(sh.uniforms, u)
    sh.vertexShader = 'attribute vec4 aShoe; varying vec4 vShoe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vShoe = aShoe;')
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float l = dot(diffuseColor.rgb, vec3(.3333)); diffuseColor.rgb = shoe(vShoe, shK) * clamp(.9 + l * .2, .9, 1.06); }')
  }
  m.customProgramCacheKey = () => key + '-life-shoe-3'
}
