/**
 * LIFE · the look — THE BOATS OF A HARBOUR, ours (31.12.2026; where they lie: hood/district/moor.ts). Built from nothing:
 * a hull is lofted from its ribs, and what stands on her is boxes and tubes; all the colour is in the corners, so a kind of
 * boat is one geometry and one draw. The coastal ferry of the 1970s to today, white over blue, her ramp down on the quay;
 * the wooden caique with her high bow; the sailing boat with her sail tied along the boom. Bow along +z, water at y 0.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {BOAT, type Boat} from '@/lib/life/hood/district/moor'

const C = new THREE.Color()
function paint(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position!.count, c = new Float32Array(n * 3); C.set(hex)
  for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b }
  q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.deleteAttribute('uv'); return q
}
const box = (hex: string, w: number, h: number, l: number, x: number, y: number, z: number) => paint(new THREE.BoxGeometry(w, h, l).translate(x, y, z), hex)
const tube = (hex: string, r: number, h: number, x: number, y: number, z: number, n = 6, top = r) => paint(new THREE.CylinderGeometry(top, r, h, n).translate(x, y, z), hex)
/** a tube from one point to another */
const rope = (hex: string, r: number, a: [number, number, number], b: [number, number, number]) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, D.length(), 3)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize())); const m = A.addScaledVector(D, 0.5); return paint(g.translate(m.x, m.y, m.z), hex) }

type Rib = {z: number; /** half her beam at the rail and at the water */ top: number; low: number; /** the rail's height */ y: number}
/** ribs from stern to bow; `bands`: a colour and how high up the side it reaches (0 the water, 1 the rail) */
function hull(ribs: readonly Rib[], bands: readonly [string, number][], deck: string, sunk: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], tri = (hex: string, p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); out.push(paint(g, hex)) }
  const at = (r: Rib, s: number, k: number): [number, number, number] => [s * (r.low + (r.top - r.low) * Math.max(0, k)), k < 0 ? -sunk : r.y * k, r.z]
  let from = -1
  for (const [hex, to] of bands) { const p: number[] = []
    for (let i = 0; i + 1 < ribs.length; i++) for (const s of [-1, 1]) { const a = at(ribs[i]!, s, from), b = at(ribs[i + 1]!, s, from), c = at(ribs[i + 1]!, s, to), e = at(ribs[i]!, s, to)
      if (s > 0) p.push(...a, ...c, ...b, ...a, ...e, ...c); else p.push(...a, ...b, ...c, ...a, ...c, ...e) }
    const r = ribs[0]!, a = at(r, -1, from), b = at(r, 1, from), c = at(r, 1, to), e = at(r, -1, to); p.push(...a, ...c, ...b, ...a, ...e, ...c)
    tri(hex, p); from = to }
  const p: number[] = [], low = 0.94 // the deck lies a hand under the rail
  for (let i = 0; i + 1 < ribs.length; i++) { const a = at(ribs[i]!, -1, low), b = at(ribs[i]!, 1, low), c = at(ribs[i + 1]!, 1, low), e = at(ribs[i + 1]!, -1, low); p.push(...a, ...c, ...b, ...a, ...e, ...c) }
  tri(deck, p); return out
}
const WHITE = '#e9e7e0', BLUE = '#27507f', DARK = '#1d262e', STEEL = '#8d949a'

function ferry(): THREE.BufferGeometry {
  const {l, b} = BOAT.ferry, h = b / 2, z = (t: number) => (t - 0.5) * l
  const ribs: Rib[] = [[0, 0.94, 0.86, 6.4], [0.12, 1, 0.97, 6.3], [0.5, 1, 1, 6.3], [0.7, 1, 0.94, 6.6], [0.82, 0.9, 0.7, 7.2], [0.92, 0.62, 0.34, 7.9], [0.975, 0.3, 0.1, 8.4], [1, 0.05, 0.02, 8.7]].map(([t, a, c, y]) => ({z: z(t!) + (t === 1 ? 1.5 : 0), top: h * a!, low: h * c!, y: y!}))
  const g = [...hull(ribs, [['#7c2f28', 0.05], [BLUE, 0.52], [WHITE, 1]], '#6d7f77', 1.2)]
  // three decks, each a little shorter, their windows one dark line a side, a rail along each
  for (const [k, z0, z1, w, y] of [[0, -40, 25, 15.4, 6.3], [1, -36, 21, 14.4, 9.1], [2, -14, 17, 12.4, 11.9]] as const) { const L = z1 - z0, m = (z0 + z1) / 2
    g.push(box(WHITE, w, 2.7, L, 0, y + 1.35, m), box(DARK, w + 0.12, 0.85, L - 5, 0, y + 1.6, m), box('#d8d5cc', w + 0.9, 0.14, L + 1.4, 0, y + 2.76, m))
    for (let i = 0; i < L / 4.4 - 1; i++) g.push(box(WHITE, w + 0.2, 0.95, 0.75, 0, y + 1.6, z0 + 3.4 + i * 4.4))
    if (k < 2) for (const s of [-1, 1]) g.push(box('#f2f1ec', 0.06, 0.1, L, s * (w / 2 + 0.35), y + 3.75, m), box('#f2f1ec', 0.05, 0.07, L, s * (w / 2 + 0.35), y + 3.3, m)) }
  // the bridge and its wings, the funnel with its bands, the mast, the boats and rafts
  g.push(box(WHITE, 15.8, 2.5, 5.4, 0, 15.9, 13.4), box(DARK, 15.9, 1, 5.5, 0, 16.3, 13.4), box(WHITE, 12.6, 0.3, 6.4, 0, 17.3, 13.4))
  g.push(box(BLUE, 4.6, 5.4, 6, 0, 17.2, -9), box(WHITE, 4.66, 1.1, 6.06, 0, 17.8, -9), box(DARK, 4.7, 0.7, 6.1, 0, 20.1, -9), tube(DARK, 0.4, 1.5, -0.9, 20.9, -9.6), tube(DARK, 0.4, 1.5, 0.9, 20.9, -9.6))
  g.push(tube(WHITE, 0.24, 8, 0, 21, 11.5, 5, 0.1), box(WHITE, 3.4, 0.16, 0.2, 0, 22.4, 11.5), tube('#c9c6bf', 0.14, 6, 0, 10.8, 38, 5, 0.08))
  for (const s of [-1, 1]) for (const q of [-28, -19]) g.push(box('#b9542a', 1.9, 1.3, 6.4, s * 7.9, 13.3, q), box(WHITE, 1.7, 0.4, 5.6, s * 7.9, 14.1, q), box(STEEL, 0.2, 2.6, 0.2, s * 7.1, 13.6, q - 2.4), box(STEEL, 0.2, 2.6, 0.2, s * 7.1, 13.6, q + 2.4))
  // her stern: the garage open, the ramp down on the stone
  const back = -l / 2
  g.push(box(DARK, 10.6, 4.4, 0.3, 0, 2.7, back - 0.05), box(STEEL, 0.5, 4.8, 0.5, -5.5, 2.8, back - 0.1), box(STEEL, 0.5, 4.8, 0.5, 5.5, 2.8, back - 0.1), box(STEEL, 11.5, 0.5, 0.5, 0, 5.2, back - 0.1))
  g.push(paint(new THREE.BoxGeometry(9.6, 0.24, 5).rotateX(-0.06).translate(0, 0.42, back - 2.4), '#6b7178'))
  return mergeGeometries(g)!
}
function caique(): THREE.BufferGeometry {
  const {l, b} = BOAT.caique, h = b / 2, wood = '#8a5f3c', trim = '#2f6a96'
  const ribs: Rib[] = [[-0.5, 0.16, 0.06, 1.12], [-0.4, 0.66, 0.42, 0.92], [-0.2, 0.94, 0.74, 0.74], [0.05, 1, 0.8, 0.7], [0.26, 0.86, 0.56, 0.86], [0.4, 0.5, 0.22, 1.16], [0.5, 0.05, 0.02, 1.6]].map(([t, a, c, y]) => ({z: t! * l, top: h * a!, low: h * c!, y: y!}))
  const g = [...hull(ribs, [['#7c2f28', 0.12], ['#ffffff', 0.74], [trim, 1]], wood, 0.35)]
  g.push(box(wood, 0.14, 0.9, 0.16, 0, 1.75, l / 2 - 0.02), box(wood, 0.1, 0.5, 0.12, 0, 1.25, -l / 2 + 0.04))
  g.push(box('#ffffff', 1.3, 1.25, 1.5, 0, 1.2, -1.5), box(DARK, 1.34, 0.42, 1.1, 0, 1.45, -1.5), box(DARK, 0.9, 0.42, 1.54, 0, 1.45, -1.5), box(trim, 1.55, 0.1, 1.8, 0, 1.87, -1.5))
  g.push(tube(wood, 0.055, 2.5, 0, 1.9, 0.5, 5, 0.035), rope('#4c4a45', 0.012, [0, 3.1, 0.5], [0, 1.7, l / 2 - 0.1]), rope('#4c4a45', 0.012, [0, 3.1, 0.5], [0, 1.9, -1.5]))
  // the net in its heap, floats on it, a fish box, a tyre on her side
  g.push(paint(new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.5, 0.9).translate(0.1, 0.86, 1.5), '#9a5a3a'), box('#5f7f93', 0.6, 0.22, 0.4, -0.6, 0.8, 0.2))
  for (const [x, z] of [[0.4, 1.2], [-0.2, 1.8], [0.3, 1.7]] as const) g.push(paint(new THREE.IcosahedronGeometry(0.1, 0).translate(x, 1.14, z), '#e2ded2'))
  for (const s of [-1, 1]) g.push(paint(new THREE.TorusGeometry(0.2, 0.07, 5, 9).rotateY(Math.PI / 2).translate(s * (h + 0.02), 0.4, -0.3), DARK))
  return mergeGeometries(g)!
}
function sail(): THREE.BufferGeometry {
  const {l, b} = BOAT.sail, h = b / 2
  const ribs: Rib[] = [[-0.5, 0.72, 0.5, 1.02], [-0.25, 0.94, 0.74, 0.98], [0, 1, 0.8, 1], [0.2, 0.84, 0.56, 1.06], [0.38, 0.44, 0.22, 1.16], [0.5, 0.04, 0.02, 1.28]].map(([t, a, c, y]) => ({z: t! * l, top: h * a!, low: h * c!, y: y!}))
  const g = [...hull(ribs, [['#38424c', 0.1], ['#f4f3ee', 0.72], ['#2b3f5e', 0.84], ['#f4f3ee', 1]], '#b08d62', 0.3)]
  g.push(box('#f4f3ee', 1.7, 0.5, 3.6, 0, 1.2, 0.4), box(DARK, 1.74, 0.2, 2.5, 0, 1.26, 0.4), box('#b08d62', 1.9, 0.12, 1.8, 0, 1.02, -3.2))
  g.push(tube('#d5d7d8', 0.075, 12, 0, 7.2, 1.2, 6, 0.05), box('#d5d7d8', 1.7, 0.05, 0.07, 0, 8.6, 1.2), paint(new THREE.CylinderGeometry(0.17, 0.13, 4, 6).rotateX(Math.PI / 2).translate(0, 2.3, -0.95), '#2f567f'))
  for (const [x, y, z] of [[0, 1.3, l / 2 - 0.1], [0, 1.1, -l / 2 + 0.1], [h * 0.95, 1.05, 1], [-h * 0.95, 1.05, 1]] as const) g.push(rope('#9aa0a4', 0.014, [0, 13.1, 1.2], [x, y, z]))
  for (const s of [-1, 1]) for (const q of [-2.4, 0.2, 2.6]) g.push(tube('#c9ced2', 0.02, 0.55, s * h * 0.86, 1.3, q, 3), paint(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 6).translate(s * (h + 0.05), 0.6, q + 0.8), '#e9ecee'))
  return mergeGeometries(g)!
}
const MADE: Readonly<Record<Boat, () => THREE.BufferGeometry>> = {ferry, caique, sail}
export const boatShape = (kind: Boat): THREE.BufferGeometry => MADE[kind]()
/** the paint a small boat was given: over the white of her side */
export const BOAT_PAINT: Readonly<Record<Boat, readonly string[]>> = {ferry: ['#ffffff'], caique: ['#ffffff', '#cfe0e8', '#d3e2d4', '#ffffff', '#ead9cf'], sail: ['#ffffff', '#f3efe6', '#dfe6ec']}

/** the line's name along her side and hers on the stern, on the line's own blue: our house, our cat */
export function ferryName(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.clearRect(0, 0, w, h); g.fillStyle = '#f4f2ea'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `700 ${h * 0.44}px Arial, sans-serif`; g.fillText('DUBEL LINES', w / 2, h * 0.27, w * 0.94)
  g.font = `700 ${h * 0.24}px Arial, sans-serif`; g.fillText('ΤΟΥΛ · ΠΕΙΡΑΙΕΥΣ', w / 2, h * 0.77, w * 0.6)
}
/** her two sides' names and the stern's: `ferryName` in its upper half, and in its lower */
export function ferryNames(): THREE.BufferGeometry {
  const {l, b} = BOAT.ferry, side = (s: number) => new THREE.PlaneGeometry(30, 2.6).rotateY(s * Math.PI / 2).translate(s * (b / 2 + 0.06), 2.05, -4), stern = new THREE.PlaneGeometry(9, 1.1).rotateY(Math.PI).translate(0, 5.95, -l / 2 - 0.12)
  const cut = (g: THREE.BufferGeometry, v0: number, v1: number) => { const u = g.attributes.uv!; for (let i = 0; i < u.count; i++) u.setY(i, v0 + u.getY(i) * (v1 - v0)); return g }
  return mergeGeometries([cut(side(1), 0.5, 1), cut(side(-1), 0.5, 1), cut(stern, 0, 0.46)])!
}
