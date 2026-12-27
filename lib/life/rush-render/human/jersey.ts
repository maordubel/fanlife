/**
 * LIFE · THE JERSEY (owner, 23.12.2026): a real football shirt on the player's body, not a picture on whatever top his look
 * came in. The cloth was cut, hung on five bodies and left to fall with his arms down (`scripts/kits/jersey/`, a cloth
 * simulation), so its folds are in the shape; three necks; a flat pattern in metres that `lib/kit/worn/paint.ts` paints.
 *
 * One file is one body, one neck, one tier. It is fitted to whoever wears it by the bones: every point goes with its own
 * bones from the body it was hung on to his, so any look on LIFE's skeleton wears any shirt. A look that came in a jacket
 * or a long sleeve gets its bare arms with it. The jersey takes the place of his top; his trousers, head and hair stay.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type {Neck} from '../../../kit/worn/record'

/** the bodies the cloth was hung on, and how tall each stands (metres) */
export const FITTED = [['6', 1.033], ['8', 1.178], ['12', 1.424], ['teen', 1.506], ['man', 1.776]] as const
export type Fit = typeof FITTED[number][0]
export const fitFor = (height: number): Fit => FITTED.reduce((a, b) => Math.abs(b[1] - height) < Math.abs(a[1] - height) ? b : a)[0]
export const JERSEY_BASE = '/life/assets/jersey/'
export const jerseyFile = (fit: Fit, neck: Neck, lite: boolean) => `${fit}-${neck}${lite ? '-lite' : ''}.glb`

type Piece = {name: string; geo: THREE.BufferGeometry; bones: string[]; inverses: THREE.Matrix4[]; /** the bones where the cloth was hung */ rest: THREE.Matrix4[]}
/** what each mesh of the file is */
const PIECE: Record<string, string> = {Jersey: 'kit_shirt', Collar: 'kit_collar', Chest: 'kit_skin'}
export type Jersey = {pieces: Piece[]; /** the head's height in the body it was hung on */ head: number}
const FILES = new Map<string, Promise<Jersey>>()
let LOADER: GLTFLoader | null = null
function load(file: string): Promise<Jersey> {
  let p = FILES.get(file)
  if (!p) {
    p = (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)).loadAsync(JERSEY_BASE + file).then(g => {
      const pieces: Piece[] = []; g.scene.updateMatrixWorld(true)
      g.scene.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh) pieces.push({name: PIECE[m.name.replace(/[^A-Za-z].*$/, '')] ?? 'kit_arms', geo: m.geometry, bones: m.skeleton.bones.map(b => b.name), inverses: m.skeleton.boneInverses.map(x => x.clone()), rest: m.skeleton.bones.map(b => b.matrixWorld.clone())}) })
      const head = g.scene.getObjectByName('head')?.getWorldPosition(new THREE.Vector3()).y ?? 1.63
      if (!pieces.length) throw new Error('jersey')
      return {pieces, head}
    })
    FILES.set(file, p); p.catch(() => FILES.delete(file))
  }
  return p
}
export const loadJersey = (fit: Fit, neck: Neck, lite: boolean) => load(jerseyFile(fit, neck, lite))
export const loadArms = (fit: Fit) => load(`${fit}-arms.glb`)

/**
 * A piece of the shirt fitted to a body: each point is read in its own bones where the cloth was hung and set down in the
 * same bones here, larger or smaller by how tall he is. `bones` and `inverses` are his skeleton in its bind pose.
 */
export function fitPiece(p: Piece, bones: readonly string[], rest: readonly THREE.Matrix4[], scale: number): THREE.BufferGeometry {
  const at = new Map(bones.map((b, i) => [b, i])), S = new THREE.Matrix4().makeScale(scale, scale, scale)
  const to = p.bones.map(b => at.get(b) ?? at.get('spine_03') ?? 0), M = p.inverses.map((inv, i) => rest[to[i]!]!.clone().multiply(S).multiply(inv))
  const N = M.map(m => new THREE.Matrix3().setFromMatrix4(m))
  const P = p.geo.getAttribute('position'), Q = p.geo.getAttribute('normal'), J = p.geo.getAttribute('skinIndex'), W = p.geo.getAttribute('skinWeight'), n = P.count
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4)
  const v = new THREE.Vector3(), o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i); if (Q) o.fromBufferAttribute(Q, i); a.set(0, 0, 0); b.set(0, 0, 0); let sum = 0
    for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w <= 0) continue; const j = J.getComponent(i, k); sum += w
      const e = M[j]!.elements, m = N[j]!.elements
      a.x += w * (e[0]! * v.x + e[4]! * v.y + e[8]! * v.z + e[12]!); a.y += w * (e[1]! * v.x + e[5]! * v.y + e[9]! * v.z + e[13]!); a.z += w * (e[2]! * v.x + e[6]! * v.y + e[10]! * v.z + e[14]!)
      const L = Math.hypot(m[0]!, m[1]!, m[2]!) || 1
      b.x += w * (m[0]! * o.x + m[3]! * o.y + m[6]! * o.z) / L; b.y += w * (m[1]! * o.x + m[4]! * o.y + m[7]! * o.z) / L; b.z += w * (m[2]! * o.x + m[5]! * o.y + m[8]! * o.z) / L
      si[i * 4 + k] = to[j]!; sw[i * 4 + k] = w }
    if (sum > 0) { a.divideScalar(sum); for (let k = 0; k < 4; k++) sw[i * 4 + k]! /= sum }
    a.toArray(pos, i * 3); b.normalize().toArray(nor, i * 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
  // the picture's own coordinates, as they were packed (a packed UV carries its scale in its material's transform)
  const uv = p.geo.getAttribute('uv'); if (uv) g.setAttribute('uv', uv.clone())
  if (p.geo.index) g.setIndex(p.geo.index.clone())
  return g
}

/**
 * The head's own skin runs down over his shoulders. What of it lies outside the ring of the collar is under the shirt, and came
 * out beside his neck as soon as he put both arms up. `space` is from the head's own space to the body's as it was built, `neck` where his neck starts.
 */
export function underCollar(head: THREE.BufferGeometry, neck: THREE.Vector3, scale: number, space: THREE.Matrix4): THREE.BufferGeometry {
  const P = head.getAttribute('position'), I = head.index, off = new Uint8Array(P.count), v = new THREE.Vector3(), keep: number[] = []
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(space).sub(neck); if (v.y < 0.03 * scale && Math.hypot(v.x, v.z * 0.8) > 0.078 * scale && (v.z < 0.02 * scale || Math.abs(v.x) > 0.07 * scale)) off[i] = 1 }
  for (let i = 0; i < (I ? I.count : P.count); i += 3) { const [a, b, c] = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q) as [number, number, number]; if (!(off[a] && off[b] && off[c])) keep.push(a, b, c) }
  const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(head.attributes)) g.setAttribute(n, a); g.morphAttributes = head.morphAttributes; g.morphTargetsRelative = head.morphTargetsRelative; g.setIndex(keep); return g
}

/**
 * What of his own skin the shirt hides: his arms from the shoulder to a little above the cuff are left out, so a bent
 * elbow or a stride never pushes them through the cloth. `sleeve` is the fitted shirt, `skin` the arms (or his body).
 */
export function underSleeve(skin: THREE.BufferGeometry, names: readonly string[], rest: readonly THREE.Matrix4[], sleeve: THREE.BufferGeometry, scale: number, /** from the skin's own space to the body's */ space?: THREE.Matrix4, /** the piece is arms and nothing else: its cut end over the shoulder goes too, or it comes through the yoke by the collar */ armsOnly = false): THREE.BufferGeometry {
  const sides = (['l', 'r'] as const).map(d => { const a = names.indexOf('upperarm_' + d), b = names.indexOf('lowerarm_' + d); if (a < 0 || b < 0) return null
    const p = new THREE.Vector3().setFromMatrixPosition(rest[a]!), q = new THREE.Vector3().setFromMatrixPosition(rest[b]!), ax = q.clone().sub(p), L = ax.length(); return {p, ax: ax.divideScalar(L), L, end: 0} }).filter(<T,>(x: T | null): x is T => !!x)
  if (!sides.length || !skin.index) return skin
  const v = new THREE.Vector3(), P = sleeve.getAttribute('position'), Q = skin.getAttribute('position')
  // the cuff's shortest reach along the arm: the sleeve's lowest ring, read on the points that hang round the arm's far half
  for (const s of sides) { const far: number[] = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(s.p); const t = v.dot(s.ax); if (t > s.L * 0.3 && v.addScaledVector(s.ax, -t).length() < 0.14 * scale) far.push(t) } far.sort((a, b) => a - b); s.end = far.length ? far[Math.floor(far.length * 0.9)]! - s.L * 0.1 : 0 }
  const hid = new Uint8Array(Q.count)
  for (let i = 0; i < Q.count; i++) for (const s of sides) { v.fromBufferAttribute(Q, i); if (space) v.applyMatrix4(space); v.sub(s.p); const t = v.dot(s.ax); if (t > (armsOnly ? -0.3 : -0.06) * scale && t < s.end && v.addScaledVector(s.ax, -t).length() < (armsOnly ? 0.25 : 0.1) * scale) hid[i] = 1
    // and his shoulder blades: with both arms up they came out through the back of the shirt
    v.fromBufferAttribute(Q, i); if (space) v.applyMatrix4(space); if (v.z < s.p.z && v.y < s.p.y + 0.03 * scale && v.y > s.p.y - 0.35 * scale && v.x * Math.sign(s.p.x) > 0 && Math.abs(v.x) < Math.abs(s.p.x) + 0.02 * scale) hid[i] = 1 }
  const I = skin.index, keep: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (!(hid[a] && hid[b] && hid[c])) keep.push(a, b, c) }
  const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(skin.attributes)) g.setAttribute(n, a); g.morphAttributes = skin.morphAttributes; g.morphTargetsRelative = skin.morphTargetsRelative; g.setIndex(keep); return g
}

/** does his look's top cover the forearm (a jacket, a long sleeve)? then his own arms were never made under it */
export function longSleeved(tops: readonly THREE.SkinnedMesh[]): boolean {
  let n = 0
  for (const m of tops) { const J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'); if (!J || !W) continue
    const fore = m.skeleton.bones.map(b => /^lowerarm_/.test(b.name)); for (let i = 0; i < J.count; i++) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.5 && fore[J.getComponent(i, k)]) n++ }
  return n > 20
}
/** what of a body the jersey takes the place of */
export const COVERED = /^tint_(top|trim|inner)$/
