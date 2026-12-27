/**
 * LIFE · every person's own face, off the owner's sheets (owner, 25.12.2026: "do everything needed for an identical, human, exact look";
 * `docs/rules/life-drive-sheets-bind.md`). `scripts/life/faces/fit.py` reads a sheet and the head that stands for it with the same
 * landmarks; here the head is moved onto the sheet's proportions once, and the sheet's own face is laid on it by the pixel.
 */
import * as THREE from 'three'
import {pictureOf} from './pictures'
import DATA from './faces.json'

type Row = {tone: number[]; base: number[]; p: number[]; w: number[]}
const rows = DATA as unknown as Readonly<Record<string, Row>>
/** the cut-out's own frame, half eye spacings from between the eyes (fit.py BOX) */
const BOX = [-3.4, 3.4, -4.8, 2.6] as const

/** whose face, and which of his ages: `era` 0 young, 1 grey at the temples, 2 old (human.ts period). null: he keeps the body's own */
export function faceOf(id: string, era: number): string | null {
  const name = id.replace(/^look-hta-/, '').replace(/^cast:/, 'cast-') // a person of the cast book stands on a shared body, in a face of his own
  if (!rows[name]) return null
  for (let e = era; e > 0; e--) if (rows[`${name}-${e}`]) return `${name}-${e}`
  return name
}

/** where a point of the head goes on his sheet (thin plate, solved in fit.py) */
export function onSheet(face: string, x: number, y: number, out: THREE.Vector2): THREE.Vector2 {
  const {p, w} = rows[face]!, n = p.length / 2; let X = 0, Y = 0
  for (let i = 0; i < n; i++) { const dx = x - p[2 * i]!, dy = y - p[2 * i + 1]!, r2 = dx * dx + dy * dy; if (r2 < 1e-9) continue; const k = r2 * Math.log(r2) * .5; X += k * w[2 * i]!; Y += k * w[2 * i + 1]! }
  const o = 2 * n
  return out.set(x + X + w[o]! + w[o + 2]! * x + w[o + 4]! * y, y + Y + w[o + 1]! + w[o + 3]! * x + w[o + 5]! * y)
}
/** how much of the move a point takes: all of it on the face, none behind the ears or down the neck */
export function onFace(x: number, y: number, z: number): number {
  const r = Math.hypot(x / 2.8, (y + 1.05) / 3.5), S = THREE.MathUtils.smoothstep
  return (1 - S(r, .95, 1.42)) * S(z, -3.2, -1.3)
}

const pictures = new Map<string, THREE.Texture>()
function picture(face: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  let t = pictures.get(face)
  if (!t) { t = pictureOf(`/life/assets/faces/${face}.webp`, p => { p.colorSpace = THREE.SRGBColorSpace; p.anisotropy = 4; p.premultiplyAlpha = false }); pictures.set(face, t) }
  return t
}
/** the skin of the whole body in his sheet's tone */
export function toneSkin(m: THREE.MeshStandardMaterial, face: string): void {
  const {tone, base} = rows[face]!, k = new THREE.Color().setRGB(tone[0]! / base[0]! * .9, tone[1]! / base[1]! * .9, tone[2]! / base[2]! * .9)
  m.color.multiply(k); m.emissive.multiply(k)
}
/** the same for someone who stands without a sheet's face: his skin's own colour (castWear.ts `skin`) over the body's */
export function tintSkin(m: THREE.MeshStandardMaterial, hex: string): void {
  const tone = new THREE.Color(hex), [r, g, b] = rows['cast-freddy']!.base, k = new THREE.Color().setRGB(tone.r / r!, tone.g / g!, tone.b / b!)
  m.color.multiply(k); m.emissive.multiply(k)
}
/** his hands and his neckline are cut from another picture of skin than his head: they keep its light and take his face's own colour */
export function evenSkin(m: THREE.MeshStandardMaterial, face: string): void {
  const t = rows[face]!.tone, tone = new THREE.Vector3(t[0], t[1], t[2]).divideScalar(t[0]! * .2126 + t[1]! * .7152 + t[2]! * .0722), was = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uTone = {value: tone}
    sh.fragmentShader = 'uniform vec3 uTone;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uTone * dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), .75);') }
  m.customProgramCacheKey = () => key + '-even'
}
/** lays his face on the head's skin; call it after paintCrop, so the hair lies over the face. The geometry must carry `faceTo` */
export function paintFace(m: THREE.MeshStandardMaterial, face: string): void {
  const map = picture(face); if (!map) return
  const t = rows[face]!.tone, tone = new THREE.Vector3(t[0], t[1], t[2]).divideScalar(t[0]! * .2126 + t[1]! * .7152 + t[2]! * .0722)
  const was = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r)
    sh.uniforms.uSheet = {value: map}; sh.uniforms.uTone = {value: tone}
    sh.vertexShader = 'attribute vec3 faceTo;\nvarying vec3 vSheet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSheet = faceTo;')
    sh.fragmentShader = 'uniform sampler2D uSheet; uniform vec3 uTone; varying vec3 vSheet; float gSheet = 0.0;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 at = (vSheet.xy - vec2(${BOX[0].toFixed(1)}, ${BOX[2].toFixed(1)})) / vec2(${(BOX[1] - BOX[0]).toFixed(1)}, ${(BOX[3] - BOX[2]).toFixed(1)});
    vec4 own = texture2D(uSheet, clamp(at, 0.0, 1.0));
    // round his picture the drawn skin keeps its light and takes his colour: no line where the one ends and the other begins
    diffuseColor.rgb = mix(diffuseColor.rgb, uTone * dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), .75);
    gSheet = own.a * smoothstep(-2.6, -1.7, vSheet.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, own.rgb * .9, gSheet); }`)
  }
  m.customProgramCacheKey = () => key + '-sheet'
  const had = m.userData.pictures as (() => THREE.Texture[]) | undefined; m.userData.pictures = () => [...(typeof had === 'function' ? had() : []), map] // the street sends it to the card before he is seen
  m.needsUpdate = true
}
