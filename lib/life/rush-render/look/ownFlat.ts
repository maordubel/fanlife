/**
 * LIFE · TWO RENTED FLATS THAT SOMEBODY LIVES IN (owner, 30.12.2026). The flats he can leave home for were a sofa, a table
 * and a window. These two are homes: the flat across town with its blue wall, its records and its green balcony; the flat by
 * the square with its honey tiles, its bar and its orange sofa. Each stands alike in Tel Aviv and in Athens, and only what
 * its balcony looks out on is the town's own (cityView.ts). The footprints are the plan's (places/venue.ts FITTED).
 *
 * All of it is a handful of meshes in ONE material: painted by the corner, its pictures from one sheet (flatArt.ts) that is
 * there only while he is near. Pieces that hang on a wall leave with that wall when the lens needs to see past it.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {VenuePlan} from '@/lib/life/hood/places/venue'
import {hangView, type BalconyView} from './cityView'
import {CELL, dye, paintSheet, SHEET, type Pic} from './flatArt'
import {roll} from './placeFront'
import {nearPicture, type Picture} from './placeSkin'

type Keep = <T extends {dispose(): void}>(x: T) => T
type On = 'stand' | 'left' | 'back' | 'front' | 'glass' | 'balcony' | 'over'
export type OwnFlat = {walls: {g: THREE.Object3D; axis: 'x' | 'z'; at: number}[]; /** over his head: gone while the lens is above it */ over: THREE.Object3D[]; pic: Picture; view: BalconyView}

/** the hands that build: metres of the room, `u` from its left wall, `v` from the street, `y` from the floor */
function hands(p: VenuePlan, gr: boolean) {
  const r0 = p.rooms[0]!, near = p.dir > 0 ? r0.z0 : r0.z1, X = (u: number) => r0.x0 + u, Z = (v: number) => near + p.dir * v, lists: Record<On, THREE.BufferGeometry[]> = {stand: [], left: [], back: [], front: [], glass: [], balcony: [], over: []}
  const col = new THREE.Color(), plainU = (CELL.white[0] + 8) / SHEET, plainV = 1 - (CELL.white[1] + 8) / SHEET
  let on: On = 'stand'
  const add = (g0: THREE.BufferGeometry, c: string, pic?: Pic) => { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); const n = g.getAttribute('position').count, a = new Float32Array(n * 3), uv = g.getAttribute('uv') as THREE.BufferAttribute; col.set(dye(c, gr))
    for (let k = 0; k < n; k++) { a[k * 3] = col.r; a[k * 3 + 1] = col.g; a[k * 3 + 2] = col.b; if (!pic) uv.setXY(k, plainU, plainV); else { const [x, y, w, h] = CELL[pic]; uv.setXY(k, (x + uv.getX(k) * w) / SHEET, 1 - (y + (1 - uv.getY(k)) * h) / SHEET) } }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); lists[on].push(g) }
  const T = {
    X, Z, lists, to: (w: On) => { on = w }, raw: (g: THREE.BufferGeometry, c: string) => add(g, c),
    box(c: string, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) { add(new THREE.BoxGeometry(u1 - u0, y1 - y0, Math.abs(v1 - v0)).translate(X((u0 + u1) / 2), p.y + (y0 + y1) / 2, Z((v0 + v1) / 2)), c) },
    /** soft: a cushion, a mattress, an arm */
    soft(c: string, u: number, v: number, y: number, w: number, d: number, h: number, r = 0.05, yaw = 0, tilt = 0) { add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2.1, w / 2.1, d / 2.1)).rotateZ(tilt).rotateY(yaw).translate(X(u), p.y + y, Z(v)), c) },
    cyl(c: string, u: number, v: number, y0: number, y1: number, r0: number, r1 = r0, seg = 12, open = false) { add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open).translate(X(u), p.y + (y0 + y1) / 2, Z(v)), c) },
    ball(c: string, u: number, v: number, y: number, r: number, k: readonly [number, number, number] = [1, 1, 1], seg = 10) { add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(...k).translate(X(u), p.y + y, Z(v)), c) },
    /** a turned rod, a leg, a stem: from here to there */
    rod(c: string, a: readonly [number, number, number], b: readonly [number, number, number], r0: number, r1 = r0, seg = 6) { const A = new THREE.Vector3(X(a[0]), p.y + a[2], Z(a[1])), B = new THREE.Vector3(X(b[0]), p.y + b[2], Z(b[1])), d = B.clone().sub(A), L = d.length(); add(new THREE.CylinderGeometry(r1, r0, L, seg).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(A.x, A.y, A.z), c) },
    /** a picture: `face` is the way it looks: into the room from the left wall (+u), from the right (-u), from the back (-v), from the front (+v), or up */
    pic(k: Pic, face: '+u' | '-u' | '-v' | '+v' | 'up', u: number, v: number, y: number, w: number, h: number, tilt = 0) { const g = new THREE.PlaneGeometry(w, h); if (tilt) g.rotateX(-tilt)
      if (face === 'up') g.rotateX(-Math.PI / 2).rotateY(Math.PI / 2); else g.rotateY(face === '+u' ? Math.PI / 2 : face === '-u' ? -Math.PI / 2 : (face === '-v') === (p.dir > 0) ? Math.PI : 0)
      add(g.translate(X(u), p.y + y, Z(v)), '#ffffff', k) },
    /** leaves: small bent blades round a point, both sides painted */
    leaves(greens: readonly string[], u: number, v: number, y: number, R: number, H: number, n: number, size: number, r: () => number, hang = 0.4) { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * R, s = size * (0.7 + r() * 0.7), g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, 1, 0, 0.12, 0.45, 0.5, 0, 0, 0, 0.12, 0.45, 0, 0, 1, -0.5, 0, 0, 0, 0.12, 0.45, 0.5, 0, 0].map((x, k) => x * (k % 3 === 0 ? s * 0.62 : s)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(18).fill(0), 2)); g.computeVertexNormals()
      const nr = g.getAttribute('normal') as THREE.BufferAttribute
      g.rotateX(hang * (0.4 + r())).rotateY(-a + Math.PI / 2 + (r() - 0.5) * 1.3).translate(X(u + Math.cos(a) * q), p.y + y + (r() - 0.35) * H, Z(v) + Math.sin(a) * q); for (let k = 0; k < 9; k++) nr.setXYZ(k, Math.cos(a) * 0.45, 0.85, Math.sin(a) * 0.45); add(g, greens[Math.floor(r() * greens.length)]!) } },
  }
  return T
}
type Hands = ReturnType<typeof hands>
const LEAF = ['#3f6b3a', '#527f48', '#2f5530', '#6d9358'] as const, DRY = ['#b08a62', '#8f6d4b', '#c4a37c'] as const
const legs = (t: Hands, c: string, u0: number, u1: number, v0: number, v1: number, h: number, r = 0.022) => { for (const u of [u0, u1]) for (const v of [v0, v1]) t.cyl(c, u, v, 0, h, r * 0.7, r, 8) }
const pot = (t: Hands, u: number, v: number, y: number, s: number, c = '#b5674a') => { t.cyl(c, u, v, y, y + s * 0.86, s * 0.34, s * 0.5, 14); t.cyl(c, u, v, y + s * 0.84, y + s, s * 0.55, s * 0.55, 14); t.cyl('#3a2c22', u, v, y + s * 0.95, y + s * 1.005, s * 0.47, s * 0.47, 12); t.cyl('#25231f', u, v, y * 0.96, y + 0.012, s * 0.44, s * 0.44, 12); for (let k = 0; k < 3; k++) { const a = k * 2.09 + 0.4; t.rod('#25231f', [u + Math.cos(a) * s * 0.42, v + Math.sin(a) * s * 0.42, y], [u + Math.cos(a) * s * 0.55, v + Math.sin(a) * s * 0.55, 0], 0.009, 0.009, 4) } }
const plank = (t: Hands, c: string, d: string, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, n: number) => { for (let k = 0; k < n; k++) t.box(k % 2 ? c : d, u0 + (u1 - u0) * k / n + 0.003, u0 + (u1 - u0) * (k + 1) / n - 0.003, v0, v1, y0, y1) }
/** a sofa with its back to the left (`s` = 1) or to the right (`s` = -1) */
const sofa = (t: Hands, c: string, dark: string, back: number, s: 1 | -1, v0: number, v1: number) => { const L = v1 - v0, m = (v0 + v1) / 2, u = (d: number) => back + s * d
  t.soft(dark, u(0.42), m, 0.25, 0.8, L - 0.04, 0.24, 0.05); t.soft(c, u(0.12), m, 0.56, 0.22, L - 0.06, 0.56, 0.09, 0, s * 0.1); for (const v of [v0 + 0.1, v1 - 0.1]) { t.soft(c, u(0.42), v, 0.44, 0.8, 0.19, 0.4, 0.09) }
  const n = 2, w = (L - 0.42) / n; for (let k = 0; k < n; k++) { t.soft(c, u(0.5), v0 + 0.21 + w * (k + 0.5), 0.43, 0.62, w - 0.015, 0.16, 0.06); t.soft(c, u(0.26), v0 + 0.21 + w * (k + 0.5), 0.66, 0.17, w - 0.04, 0.4, 0.08, 0, s * 0.22) }
  for (const v of [v0 + 0.12, v1 - 0.12]) for (const d of [0.1, 0.76]) t.cyl('#2a201b', u(d), v, 0, 0.14, 0.022, 0.03, 8) }
/** the wall with the glass door in it: its white faces, its frame, the leaves pushed open */
function glassWall(t: Hands, p: VenuePlan, U: number, o: {frame: string; head: number; t: number}) {
  const D = p.rooms[0]!.z1 - p.rooms[0]!.z0, b = p.balcony!, v = (z: number) => (p.dir > 0 ? z - p.rooms[0]!.z0 : p.rooms[0]!.z1 - z), a = Math.min(v(b.open.z0), v(b.open.z1)), c = Math.max(v(b.open.z0), v(b.open.z1)), H = p.ceiling
  t.to('glass'); const w = '#f0ede6'; t.box(w, U - 0.07, U + 0.07, 0, a, 0, H); t.box(w, U - 0.07, U + 0.07, c, D, 0, H); t.box(w, U - 0.07, U + 0.07, a, c, o.head, H)
  for (const q of [a, c]) t.box(o.frame, U - 0.1, U + 0.1, q - o.t / 2, q + o.t / 2, 0, o.head); t.box(o.frame, U - 0.1, U + 0.1, a - o.t / 2, c + o.t / 2, o.head - o.t / 2, o.head + o.t / 2); t.box(o.frame, U - 0.1, U + 0.1, a, c, 0, 0.018)
  return {a, c, D, H} }
/** a room's cornice: two steps of plaster under the ceiling */
const cornice = (t: Hands, U: number, D: number, H: number) => { for (const [k, h] of [[0.1, 0.05], [0.06, 0.11], [0.03, 0.15]] as const) { t.to('left'); t.box('#f6f3ec', 0, k, 0, D, H - h, H - h + 0.055); t.to('back'); t.box('#f6f3ec', 0, U, D - k, D, H - h, H - h + 0.055); t.to('glass'); t.box('#f6f3ec', U - 0.07 - k, U - 0.07, 0, D, H - h, H - h + 0.055) } }

/** the flat across town: a blue wall, red-brown parquet, records, an old green armchair, the balcony full of pots */
function acrossTown(t: Hands, p: VenuePlan) {
  const U = 5.25, {a, c, D, H} = glassWall(t, p, U, {frame: '#c9cccc', head: 2.42, t: 0.07}), r = roll(12), wood = '#4a2a20', deep = '#35201a', mid = '#6a3d2c'
  // the sliding leaves, their glass, the pale green curtain gathered at the far side
  for (const [q, u] of [[a + 0.03, U + 0.045], [c - 0.62, U - 0.045]] as const) { for (const x of [q, q + 0.54]) t.box('#b7bbbb', u - 0.02, u + 0.02, x, x + 0.055, 0.02, 2.38); for (const y of [0.02, 2.31]) t.box('#b7bbbb', u - 0.02, u + 0.02, q, q + 0.6, y, y + 0.07) }
  for (let k = 0; k < 9; k++) t.cyl(k % 2 ? '#b9c9bb' : '#a5b8a9', U - 0.15 + (k % 2) * 0.03, c + 0.04 + k * 0.045, 0.03, 2.62, 0.03, 0.026, 7); t.rod('#8b8f8e', [U - 0.14, a - 0.3, 2.64], [U - 0.14, c + 0.5, 2.64], 0.014)
  t.pic('cat', '-u', U - 0.078, 0.72, 1.72, 0.62, 0.9); t.pic('red', '-u', U - 0.078, 1.52, 1.66, 0.62, 0.9)
  cornice(t, U, D, H)
  // the blue wall
  t.to('left'); t.box('#2a7f9c', 0, 0.014, 0, D, 0.13, H - 0.12); t.box('#46352c', 0, 0.022, 0, D, 0, 0.13)
  t.pic('cork', '+u', 0.05, 2.2, 1.66, 1.06, 0.8); t.box('#9c7449', 0.014, 0.045, 1.65, 2.75, 1.24, 2.08); t.pic('face', '+u', 0.05, 3.06, 1.66, 0.46, 0.62); t.pic('scraps', '+u', 0.04, 3.68, 1.78, 0.34, 0.34); t.pic('coast', '+u', 0.04, 4.22, 1.74, 0.34, 0.25)
  t.pic('sleeve5', '+u', 0.03, 1.2, 1.42, 0.31, 0.31); t.pic('sleeve2', '+u', 0.03, 0.72, 1.9, 0.31, 0.31)
  // the roll-top bureau: turned legs, small drawers, the tambour rolled back
  t.to('stand'); const B0 = 3.5, B1 = 4.4, bm = (B0 + B1) / 2; for (const v of [B0 + 0.06, B1 - 0.06]) for (const u of [0.07, 0.56]) { t.cyl(deep, u, v, 0, 0.5, 0.018, 0.034, 9); t.ball(deep, u, v, 0.48, 0.042, [1, 1, 1], 8) }
  t.box(wood, 0.03, 0.6, B0, B1, 0.52, 0.7); t.box(mid, 0.02, 0.64, B0 - 0.02, B1 + 0.02, 0.7, 0.735); for (let k = 0; k < 3; k++) { const v = B0 + 0.15 + k * 0.3; t.box(mid, 0.6, 0.612, v - 0.13, v + 0.13, 0.545, 0.675); t.ball('#a98a5e', 0.622, v, 0.61, 0.014, [1, 1, 1], 6) }
  for (const v of [B0, B1 - 0.03]) t.box(wood, 0.03, 0.5, v, v + 0.03, 0.735, 1.06); t.box(deep, 0.02, 0.06, B0, B1, 0.735, 1.14); t.box(wood, 0.02, 0.36, B0 - 0.02, B1 + 0.02, 1.1, 1.14); for (let k = 0; k < 6; k++) { const q = k / 5 * 1.35; t.box(k % 2 ? mid : wood, 0.3 + Math.sin(q) * 0.13 - 0.02, 0.3 + Math.sin(q) * 0.13 + 0.02, B0 + 0.03, B1 - 0.03, 1.08 - (1 - Math.cos(q)) * 0.16 - 0.03, 1.08 - (1 - Math.cos(q)) * 0.16 + 0.012) }
  for (let k = 0; k < 4; k++) t.box(mid, 0.06, 0.2, B0 + 0.05 + k * 0.205, B0 + 0.235 + k * 0.205, 0.76, 0.86); t.box('#efe8d8', 0.3, 0.5, bm - 0.2, bm + 0.08, 0.736, 0.742); t.box('#f6f1e4', 0.33, 0.51, bm - 0.04, bm + 0.2, 0.742, 0.746); t.rod('#2b3a4a', [0.4, bm + 0.1, 0.752], [0.47, bm - 0.02, 0.752], 0.006)
  t.pic('sleeve3', '+u', 0.2, bm + 0.05, 1.32, 0.31, 0.34, 0.16); t.cyl('#7d2a26', 0.2, B0 + 0.12, 1.14, 1.2, 0.055, 0.05, 10); t.cyl('#e2683f', 0.2, B0 + 0.12, 1.2, 1.38, 0.05, 0.05, 10); t.cyl('#33201b', 0.2, B0 + 0.12, 1.38, 1.44, 0.054, 0.02, 10); t.cyl('#26313a', 0.2, B1 - 0.1, 1.14, 1.3, 0.028, 0.02, 8)
  // the white shelves in the corner: records, the tape machine, the deck, their blue back
  t.to('back'); t.box('#2a7f9c', 0, 1.15, D - 0.02, D - 0.008, 0.4, 2.3); t.to('stand')
  for (const y of [0.62, 0.9, 1.34, 1.78, 2.16]) t.box('#f3f0e9', 0, 1.15, D - 0.3, D - 0.01, y, y + 0.03)
  t.box('#f3f0e9', 1.12, 1.16, D - 0.3, D - 0.01, 0.4, 2.2); t.pic('spines', '-v', 0.55, D - 0.25, 1.95, 0.98, 0.28); t.box('#3a3634', 0.08, 1.02, D - 0.24, D - 0.03, 1.81, 2.08)
  t.box('#8f9290', 0.18, 0.62, D - 0.25, D - 0.05, 1.37, 1.7); t.pic('reels', '-v', 0.4, D - 0.255, 1.535, 0.42, 0.32); for (let k = 0; k < 4; k++) t.cyl(['#c4533a', '#e9e3d6', '#3f8a94', '#33383d'][k]!, 0.76 + k * 0.09, D - 0.16, 1.37, 1.5 + (k % 2) * 0.05, 0.03, 0.026, 8)
  t.box('#26272a', 0.12, 0.62, D - 0.29, D - 0.02, 0.93, 1.03); t.pic('deck', 'up', 0.37, D - 0.155, 1.034, 0.25, 0.46); t.box('#d9dcdc', 0.12, 0.62, D - 0.05, D - 0.035, 1.03, 1.3); for (let k = 0; k < 5; k++) t.box(['#8a4a38', '#2f4d5e', '#d8c8ac', '#55584f', '#a34a3a'][k]!, 0.72 + k * 0.05, 0.765 + k * 0.05, D - 0.22, D - 0.04, 0.93, 1.13 + (k % 3) * 0.03); t.pic('spines', '-v', 0.55, D - 0.26, 0.76, 0.98, 0.2)
  // over the way through to the kitchen: a frosted leaf slid back, its white casing; the dog, the sketch, two prints
  t.to('back'); for (const u of [2.64, 4.3]) t.box('#f1eee7', u, u + 0.09, D - 0.05, D + 0.01, 0, 2.2); t.box('#f1eee7', 2.6, 4.43, D - 0.06, D + 0.01, 2.16, 2.27); t.box('#ece8df', 4.32, 4.86, D - 0.045, D - 0.012, 0.02, 2.12); t.box('#c6d0cf', 4.43, 4.75, D - 0.05, D - 0.046, 0.5, 1.98)
  t.pic('dog', '-v', 1.78, D - 0.025, 1.78, 0.42, 0.56); t.pic('sketch', '-v', 1.78, D - 0.025, 1.14, 0.42, 0.54); t.pic('record', '-v', 0.95, D - 0.025, 2.62, 0.34, 0.46); t.pic('bottle', '-v', 0.45, D - 0.025, 2.62, 0.34, 0.46); t.box('#d9d6cf', 2.36, 2.44, D - 0.02, D - 0.008, 1.2, 1.28); t.box('#46352c', 1.15, 2.6, D - 0.022, D - 0.004, 0, 0.13)
  // the armchair: olive velvet, a carved frame, rolled arms; it looks down the room
  t.to('stand'); { const V = '#6d7046', S = '#565a38', F = '#8a5a3c', u = 1.72, v = 4.36; t.soft(V, u, v - 0.03, 0.36, 0.58, 0.58, 0.2, 0.07); t.soft(S, u, v - 0.05, 0.47, 0.54, 0.56, 0.12, 0.06); t.soft(V, u, v + 0.3, 0.74, 0.58, 0.13, 0.62, 0.06)
    t.box(F, u - 0.34, u + 0.34, v - 0.35, v + 0.37, 0.24, 0.3); for (const s of [-1, 1]) { t.soft(V, u + s * 0.34, v - 0.02, 0.52, 0.13, 0.58, 0.24, 0.06); t.rod(F, [u + s * 0.34, v - 0.33, 0.63], [u + s * 0.34, v + 0.3, 0.68], 0.05, 0.045, 10); t.ball(F, u + s * 0.34, v - 0.34, 0.62, 0.062, [1, 1, 0.5], 10); t.rod(F, [u + s * 0.335, v + 0.33, 0.3], [u + s * 0.31, v + 0.37, 1.1], 0.026, 0.02, 8); t.cyl(F, u + s * 0.32, v - 0.32, 0, 0.6, 0.016, 0.032, 9); t.cyl(F, u + s * 0.32, v + 0.34, 0, 0.26, 0.018, 0.03, 8) }
    t.rod(F, [u - 0.33, v + 0.37, 1.09], [u + 0.33, v + 0.37, 1.09], 0.032, 0.032, 8); t.ball(F, u, v + 0.37, 1.13, 0.06, [1.9, 0.8, 0.5], 10); t.rod(F, [u - 0.3, v - 0.33, 0.27], [u + 0.3, v - 0.33, 0.27], 0.028, 0.028, 8) }
  // the small painted table beside it
  t.box('#2b2624', 0.94, 1.16, 4.52, 4.74, 0, 0.3); t.box('#c9683f', 0.98, 1.12, 4.515, 4.52, 0.07, 0.24); t.box('#c9683f', 1.16, 1.165, 4.56, 4.7, 0.07, 0.24); t.box('#8a5b3a', 0.84, 1.26, 4.42, 4.84, 0.3, 0.35); t.pic('table', 'up', 1.05, 4.63, 0.353, 0.4, 0.4); t.ball('#9fb79c', 1.1, 4.3, 0.045, 0.045)
  // the easel, the lily in its white pot, the desk fan behind them
  { const u = 0.36, v = 3.1, E = '#b98457'; t.rod(E, [u + 0.02, v, 0.02], [u - 0.1, v, 1.5], 0.017, 0.017, 5); for (const s of [-1, 1]) t.rod(E, [u + 0.2, v + s * 0.24, 0.02], [u - 0.06, v + s * 0.03, 1.1], 0.015, 0.015, 5); t.box(E, u - 0.02, u + 0.08, v - 0.2, v + 0.2, 0.62, 0.65); t.cyl('#efeee9', u, v, 0.02, 0.28, 0.1, 0.14, 14)
    for (let k = 0; k < 16; k++) { const q = k * 2.4, R = 0.1 + r() * 0.16; t.rod('#4b7540', [u, v, 0.28], [u + Math.cos(q) * R, v + Math.sin(q) * R, 0.48 + r() * 0.24], 0.006, 0.004, 4) } t.leaves(['#34633a', '#2b5532', '#477a48'], u, v, 0.58, 0.27, 0.4, 44, 0.24, r, 0.75); for (const [x, y, z] of [[0.05, 0.08, 0.98], [-0.08, -0.1, 0.9]] as const) t.ball('#f1efe4', u + x, v + y, z, 0.05, [0.35, 1.4, 1]) 
    t.cyl('#4b5054', 0.16, 3.4, 0, 0.6, 0.02, 0.02, 6); t.cyl('#7c8285', 0.16, 3.4, 0.0, 0.03, 0.1, 0.08, 12) }
  // the cabinet of records under the board: some of them turned to be seen
  t.box(wood, 0.02, 0.46, 1.74, 2.68, 0, 0.09); t.box(wood, 0.02, 0.46, 1.74, 1.79, 0.09, 0.84); t.box(wood, 0.02, 0.46, 2.63, 2.68, 0.09, 0.84); t.box(mid, 0.0, 0.5, 1.7, 2.72, 0.84, 0.88); t.box(deep, 0.02, 0.05, 1.74, 2.68, 0.09, 0.84); t.box(mid, 0.05, 0.45, 1.79, 2.63, 0.09, 0.3); t.box(wood, 0.05, 0.44, 1.79, 2.63, 0.3, 0.33); t.ball('#b3473c', 0.465, 2.21, 0.2, 0.02, [1, 1, 1], 6)
  t.box('#3a3634', 0.06, 0.36, 1.82, 2.6, 0.33, 0.62); t.pic('spines', '+u', 0.365, 2.21, 0.475, 0.78, 0.28); t.pic('sleeve4', '+u', 0.4, 2.2, 0.5, 0.31, 0.31, 0.12); for (const [v, k] of [[1.98, 'sleeve3'], [2.42, 'sleeve1']] as const) { t.box('#e4ddcf', 0.08, 0.27, v - 0.16, v + 0.16, 0.88, 1.18); t.pic(k, '+u', 0.275, v, 1.035, 0.31, 0.31) } t.cyl('#a5714f', 0.2, 2.2, 0.88, 1.02, 0.03, 0.022, 8); t.ball('#d9c4a0', 0.2, 2.2, 1.05, 0.03)
  // the low chest: the boombox, a lamp of white glass, loudspeakers, the tall ficus in the corner
  t.box(deep, 0.02, 0.44, 0.82, 1.54, 0.03, 0.3); t.box(mid, 0, 0.46, 0.8, 1.56, 0.3, 0.33); for (const v of [1.0, 1.36]) { t.box(mid, 0.44, 0.45, v - 0.15, v + 0.15, 0.07, 0.27); t.ball('#a98a5e', 0.46, v, 0.17, 0.014, [1, 1, 1], 6) }
  t.box('#4c5056', 0.14, 0.36, 0.9, 1.46, 0.33, 0.65); t.pic('boombox', '+u', 0.363, 1.18, 0.49, 0.56, 0.32); t.rod('#8d9297', [0.25, 0.94, 0.7], [0.25, 1.42, 0.7], 0.012); for (const v of [0.94, 1.42]) t.rod('#8d9297', [0.25, v, 0.64], [0.25, v, 0.7], 0.012)
  t.box('#b58354', 0.05, 0.36, 0.5, 0.78, 0, 0.62); t.pic('cone', '+u', 0.363, 0.64, 0.4, 0.24, 0.24); t.pic('cone', '+u', 0.363, 0.64, 0.16, 0.12, 0.12); t.box('#2a2b2d', 0.08, 0.32, 0.53, 0.75, 0.62, 0.84); t.pic('cone', '+u', 0.323, 0.64, 0.73, 0.16, 0.16)
  t.cyl('#a5714f', 0.2, 0.86, 0.33, 0.42, 0.05, 0.03, 10); t.ball('#fff3e2', 0.2, 0.86, 0.5, 0.1, [1, 0.8, 1], 12); t.cyl('#fff3e2', 0.2, 0.86, 0.56, 0.68, 0.045, 0.036, 10)
  { t.cyl('#7a4a36', 0.24, 0.27, 0, 0.3, 0.13, 0.17, 12); for (const [x, y] of [[0.02, 0.03], [-0.03, 0.02], [0.05, -0.04]] as const) t.rod('#8d7a63', [0.24, 0.27, 0.28], [0.24 + x * 4, 0.3 + y * 4, 1.6], 0.012, 0.006, 5); t.leaves(['#7f9a68', '#a9bb8d', '#5f8052', '#c3cda9'], 0.34, 0.42, 1.5, 0.34, 0.95, 190, 0.085, r, 1.1) }
  // the bar behind the curtain, by the street's window
  t.box(deep, 1.5, 2.3, 0.1, 0.48, 0, 0.92); t.box(mid, 1.46, 2.34, 0.08, 0.52, 0.92, 0.96); for (const u of [1.72, 2.08]) t.box(mid, u - 0.17, u + 0.17, 0.48, 0.49, 0.1, 0.84)
  // a sofa under the two posters, and the small screen
  sofa(t, '#7b5a48', '#5d4336', U - 0.12, -1, 0.3, 2.1); t.soft('#2a7f9c', U - 0.42, 0.62, 0.68, 0.14, 0.42, 0.4, 0.07, 0, -0.3); t.soft('#c98f6c', U - 0.42, 1.78, 0.68, 0.14, 0.42, 0.4, 0.07, 0, -0.3)
  t.box(mid, 4.56, 5.1, 4.8, 5.12, 0.3, 0.34); legs(t, deep, 4.6, 5.06, 4.84, 5.08, 0.3); t.box('#1b1c1e', 4.58, 5.08, 4.96, 5.0, 0.4, 0.72); t.pic('tv', '-v', 4.83, 4.955, 0.56, 0.5, 0.31); t.box('#1b1c1e', 4.75, 4.91, 4.9, 5.04, 0.34, 0.4)
  // ---- the balcony ----
  t.to('balcony'); const R0 = 6.6; t.box('#d8d0c0', U + 0.07, 7, 0, D, 0.004, 0.02); for (let k = 0; k < 260; k++) { const u = U + 0.12 + r() * (R0 - U - 0.1), v = r() * D, s = 0.008 + r() * 0.014; t.box(['#a99f8d', '#8f8778', '#e9e4d8', '#b98f78'][k % 4]!, u, u + s, v, v + s * 1.4, 0.02, 0.0205) } t.box('#e6e0d2', R0 - 0.02, 6.98, 0, D, 0.0, 0.12)
  for (const [on, v] of [['front', 0.03], ['back', D - 0.03]] as const) { t.to(on); t.box('#e9e4d8', U + 0.07, 6.98, v - 0.03, v + 0.03, 0, H) } t.to('balcony') // (its two ends: each leaves when the lens is past it)
  t.box('#e9e2d2', R0 + 0.02, R0 + 0.12, 0.03, D - 0.03, 0.98, 1.04); t.rod('#dcd8ce', [R0 + 0.07, 0.03, 0.18], [R0 + 0.07, D - 0.03, 0.18], 0.012, 0.012, 5); for (let v = 0.16; v < D - 0.1; v += 0.22) { for (const s of [-1, 1]) t.rod('#f0ede6', [R0 + 0.07, v + s * 0.02, 0.18], [R0 + 0.07, v + s * 0.075, 0.98], 0.008, 0.008, 4) }
  // terracotta on iron legs: the red-leaved rubber plant in its painted pot, dry grasses, green ones between
  { const at = 6.4; pot(t, at, 0.36, 0.2, 0.36); t.leaves(DRY, at, 0.36, 0.95, 0.26, 0.75, 90, 0.16, r, 0.2); pot(t, at, 0.84, 0.18, 0.34, '#a95b40'); t.leaves(LEAF, at, 0.84, 0.72, 0.2, 0.34, 50, 0.13, r); pot(t, at, 1.28, 0.2, 0.32); t.leaves(['#8fa08c', '#6f8a78', '#a9b8a2'], at, 1.28, 0.62, 0.19, 0.2, 46, 0.1, r)
    pot(t, at, 4.4, 0.2, 0.38, '#e4d9c6'); for (let k = 0; k < 14; k++) { const q = k / 14 * 6.28; t.ball(k % 2 ? '#9c3b36' : '#7a2c2c', at + Math.cos(q) * 0.175, 4.4 + Math.sin(q) * 0.175, 0.42, 0.028, [1, 1.3, 1], 6) } t.rod('#6e5644', [at, 4.4, 0.55], [at, 4.42, 1.65], 0.013, 0.008, 5); t.leaves(['#7d2a2c', '#a5333a', '#5d3a34', '#8f4b3f'], at, 4.42, 1.3, 0.15, 0.7, 22, 0.26, r, 1.2)
    pot(t, at, 4.88, 0.18, 0.34); t.rod('#7f6a50', [at, 4.88, 0.5], [at + 0.03, 4.86, 1.5], 0.01, 0.005, 5); t.leaves(DRY, at, 4.86, 1.25, 0.26, 0.7, 90, 0.05, r, 0.8); t.leaves(LEAF, at, 4.9, 0.66, 0.2, 0.2, 40, 0.12, r)
    // troughs on the rail
    for (const [v, w] of [[2.05, 0.6], [3.9, 0.56]] as const) { t.box('#34383a', R0 - 0.14, R0 + 0.02, v - w / 2, v + w / 2, 0.78, 0.95); for (let k = 0; k < 3; k++) t.leaves(LEAF, R0 - 0.06, v - w / 3 + k * w / 3, 1.05, 0.13, 0.26, 26, 0.1, r) }
    // the hose and the red can
    for (let k = 0; k < 3; k++) { const y = 0.04 + k * 0.022, n = 12; for (let q = 0; q < n; q++) { const s = 0.17 - k * 0.012, A = q / n * 6.28, C = (q + 1) / n * 6.28; t.rod('#4c9a4f', [5.62 + Math.cos(A) * s, 4.72 + Math.sin(A) * s, y], [5.62 + Math.cos(C) * s, 4.72 + Math.sin(C) * s, y], 0.011, 0.011, 4) } }
    t.cyl('#b8322f', 5.64, 4.7, 0.09, 0.27, 0.085, 0.075, 12); t.rod('#b8322f', [5.7, 4.72, 0.13], [5.88, 4.78, 0.33], 0.02, 0.012, 6); t.rod('#b8322f', [5.56, 4.68, 0.14], [5.55, 4.67, 0.34], 0.01); t.rod('#b8322f', [5.55, 4.67, 0.34], [5.68, 4.71, 0.32], 0.01)
    // the round table with its tray and two cups
    t.cyl('#9a673f', 5.72, 0.5, 0.56, 0.59, 0.3, 0.3, 20); t.cyl('#2a2a2a', 5.72, 0.5, 0.02, 0.56, 0.018, 0.018, 6); t.cyl('#2a2a2a', 5.72, 0.5, 0, 0.025, 0.17, 0.15, 12); t.cyl('#a52f31', 5.7, 0.48, 0.59, 0.61, 0.15, 0.16, 16); t.cyl('#3b3f42', 5.66, 0.44, 0.61, 0.7, 0.03, 0.036, 10); t.cyl('#efe9dc', 5.76, 0.53, 0.61, 0.67, 0.03, 0.036, 10) }
  // the awning: a slope of cloth, its scalloped edge
  t.to('over'); { const n = 14; for (let k = 0; k < n; k++) { const v0 = 0.06 + (D - 0.12) * k / n, v1 = 0.06 + (D - 0.12) * (k + 1) / n; const g = new THREE.BufferGeometry(), X = t.X, Z = t.Z, y0 = p.y + 2.95, y1 = p.y + 2.42, q = (a2: number, y: number, b2: number) => [X(a2), y, Z(b2)]
      g.setAttribute('position', new THREE.Float32BufferAttribute([...q(U + 0.08, y0, v0), ...q(6.92, y1, v0), ...q(6.92, y1, v1), ...q(U + 0.08, y0, v0), ...q(6.92, y1, v1), ...q(U + 0.08, y0, v1), ...q(6.92, y1, v0), ...q(6.92, y1 - 0.13, v0), ...q(6.92, y1 - 0.13, v1), ...q(6.92, y1, v0), ...q(6.92, y1 - 0.13, v1), ...q(6.92, y1, v1), ...q(6.92, y1 - 0.13, v0), ...q(6.92, y1 - 0.2, (v0 + v1) / 2), ...q(6.92, y1 - 0.13, v1)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(30).fill(0), 2)); g.computeVertexNormals(); const m = g.getAttribute('normal') as THREE.BufferAttribute; for (let i = 0; i < 15; i++) m.setXYZ(i, -0.3, -0.95, 0); t.raw(g, k % 5 === 4 ? '#cbb795' : '#d8c5a4') } t.rod('#e9e6de', [6.92, 0.06, 2.42], [6.92, D - 0.06, 2.42], 0.02, 0.02, 6) }
}
/** the flat by the square: honey tiles, peeling cream frames, an orange sofa, a bar in the kitchen's corner, music on white shelves */
function byTheSquare(t: Hands, p: VenuePlan) {
  const U = 4.05, cream = '#e3d9b8', {a, c, D, H} = glassWall(t, p, U, {frame: cream, head: 2.3, t: 0.1}), r = roll(31), pine = '#c48a55', pine2 = '#b57b48'
  // the double door, both leaves folded back onto the balcony's wall; thin curtains; three records over it
  for (const [v, s] of [[a - 0.02, -1], [c + 0.02, 1]] as const) { const q = v + s * 0.3, lo = Math.min(v, v + s * 0.6), hi = Math.max(v, v + s * 0.6); if (lo < 0) continue; t.box(cream, U + 0.09, U + 0.13, lo, hi, 0.03, 0.75); for (const x of [lo, hi - 0.08]) t.box(cream, U + 0.09, U + 0.13, x, x + 0.08, 0.75, 2.24); t.box(cream, U + 0.09, U + 0.13, lo, hi, 2.16, 2.24); t.box(cream, U + 0.09, U + 0.13, lo, hi, 1.45, 1.51); t.box('#c9d4d2', U + 0.105, U + 0.112, lo + 0.08, hi - 0.08, 0.75, 2.16); void q }
  for (const v of [a - 0.12, c + 0.12]) for (let k = 0; k < 6; k++) t.cyl(k % 2 ? '#f3f0e6' : '#e5e1d3', U - 0.13 + (k % 2) * 0.025, v - 0.11 + k * 0.045, 0.05, 2.42, 0.026, 0.022, 7); t.rod('#8d8a80', [U - 0.12, 0.05, 2.44], [U - 0.12, c + 0.4, 2.44], 0.011)
  for (let k = 0; k < 3; k++) t.pic('disc', '-u', U - 0.078, a + 0.18 + k * 0.42, 2.72, 0.3, 0.3)
  // the air conditioner over the screen
  t.soft('#e7e2d3', U - 0.17, 3.62, 2.62, 0.2, 0.86, 0.28, 0.05); t.box('#a9a595', U - 0.275, U - 0.268, 3.24, 4.0, 2.5, 2.53); t.pic('disc', '-u', U - 0.078, 2.9, 2.24, 0.3, 0.3)
  // white shelves of punched iron: sleeves turned out, the tape machine on top, the deck below (against the glass wall, and as tall as he
  // is: with the screen beside them they leave with that wall, or he stands behind them out on the balcony)
  t.to('glass'); const S0 = 2.0, S1 = 3.0, sm = (S0 + S1) / 2; for (const v of [S0, S1]) for (const u of [U - 0.36, U - 0.1]) t.box('#eceae4', u - 0.014, u + 0.014, v - 0.014, v + 0.014, 0, 1.78); for (const y of [0.12, 0.5, 0.9, 1.3, 1.74]) t.box('#f1efe9', U - 0.38, U - 0.08, S0 - 0.02, S1 + 0.02, y, y + 0.028)
  for (const [y, ks] of [[0.15, ['cork', 'sleeve5']], [0.93, ['sleeve3', 'sleeve0', 'sleeve4']], [1.33, ['sleeve1', 'sleeve2', 'sleeve5']]] as const) ks.forEach((k, i) => t.pic(k as Pic, '-u', U - 0.33, S0 + (i + 0.5) / ks.length * (S1 - S0), y + 0.16, 0.31, 0.31, 0.1)); t.pic('deck', 'up', U - 0.23, S0 + 0.3, 0.61, 0.28, 0.42); t.box('#cfd0cc', U - 0.37, U - 0.09, S0 + 0.08, S0 + 0.52, 0.53, 0.605); t.box('#1f2022', U - 0.33, U - 0.12, S0 + 0.62, S0 + 0.82, 0.53, 0.82); t.pic('cone', '-u', U - 0.335, S0 + 0.72, 0.68, 0.16, 0.16)
  t.box('#8f9290', U - 0.32, U - 0.1, sm - 0.2, sm + 0.2, 1.77, 2.17); t.pic('reels', '-u', U - 0.325, sm, 1.97, 0.4, 0.4); for (const v of [S0 + 0.12, S1 - 0.12]) { t.box('#232425', U - 0.3, U - 0.1, v - 0.11, v + 0.11, 1.77, 2.17); t.pic('cone', '-u', U - 0.305, v, 1.9, 0.18, 0.18); t.pic('cone', '-u', U - 0.305, v, 2.08, 0.1, 0.1) }
  // the screen on its stand, the receivers under it, the tall loudspeaker with a cloth on it
  t.box('#5f8f86', U - 0.44, U - 0.08, 3.14, 4.0, 0.55, 0.58); for (const v of [3.18, 3.96]) for (const u of [U - 0.4, U - 0.12]) t.cyl('#a8455a', u, v, 0, 0.55, 0.018, 0.018, 8); t.box('#3a2c26', U - 0.42, U - 0.1, 3.24, 3.9, 0.04, 0.08); t.box('#9a9e9f', U - 0.4, U - 0.12, 3.32, 3.82, 0.1, 0.34); t.pic('hifi', '-u', U - 0.405, 3.57, 0.22, 0.5, 0.22)
  t.box('#151618', U - 0.27, U - 0.22, 3.1, 4.04, 0.66, 1.2); t.pic('tv', '-u', U - 0.275, 3.57, 0.93, 0.94, 0.54); t.box('#151618', U - 0.34, U - 0.16, 3.42, 3.72, 0.58, 0.66)
  // the kitchen: white fronts, a wooden top, the washing machine at the end of it, shelves over
  t.box('#eeece5', 0.02, 0.56, 0.12, 1.42, 0.08, 0.86); t.box('#4a4038', 0.02, 0.5, 0.12, 1.42, 0, 0.08); plank(t, pine, pine2, 0, 0.6, 0.1, 1.44, 0.86, 0.9, 4); for (const v of [0.12, 0.5]) { t.box('#f7f5ef', 0.56, 0.572, v + 0.01, v + 0.37, 0.1, 0.84); t.box('#8f8d86', 0.572, 0.582, v + 0.3, v + 0.32, 0.62, 0.76) } t.pic('drum', '+u', 0.575, 1.14, 0.47, 0.52, 0.74)
  t.box('#b9bdbd', 0.1, 0.46, 0.34, 0.8, 0.9, 0.908); t.box('#7f8586', 0.14, 0.42, 0.38, 0.76, 0.905, 0.912); t.rod('#a5aaaa', [0.09, 0.57, 0.9], [0.09, 0.57, 1.12], 0.012); t.rod('#a5aaaa', [0.09, 0.57, 1.12], [0.24, 0.57, 1.1], 0.01); t.box('#2b2c2e', 0.08, 0.42, 0.98, 1.4, 0.9, 1.14); t.box('#4a5054', 0.42, 0.424, 1.0, 1.28, 0.92, 1.12)
  t.to('left'); for (const y of [1.5, 1.86]) t.box('#f1eee6', 0, 0.24, 0.16, 1.5, y, y + 0.03); for (let k = 0; k < 13; k++) { const v = 0.24 + k * 0.095, y = k % 2 ? 1.53 : 1.89, h = 0.14 + r() * 0.14; t.cyl(['#6b3a22', '#3f6b4a', '#c9d6d8', '#a5333a', '#e9e2d2', '#33404a'][k % 6]!, 0.12, v, y, y + h, 0.032, 0.03, 8); if (k % 3 === 0) t.cyl('#d9d3c4', 0.12, v, y + h, y + h + 0.05, 0.014, 0.012, 6) }
  // the bar: a round end into the room, two black chairs
  t.to('stand'); { const v = 1.84, y = 0.98; t.box('#d8a27c', 0, 0.92, v - 0.26, v + 0.26, y, y + 0.035); t.cyl('#d8a27c', 0.92, v, y, y + 0.035, 0.26, 0.26, 22); t.box('#c08860', 0, 0.92, v - 0.262, v + 0.262, y - 0.012, y); t.cyl('#a9adad', 0.95, v, 0, y, 0.028, 0.028, 10); t.cyl('#a9adad', 0.95, v, 0, 0.02, 0.15, 0.13, 14); t.cyl('#dfe7e4', 0.3, v + 0.05, y + 0.035, y + 0.16, 0.05, 0.1, 12); for (let k = 0; k < 5; k++) t.ball(['#a5333a', '#c9683f', '#5c8a4a'][k % 3]!, 0.3 + Math.cos(k * 1.3) * 0.05, v + 0.05 + Math.sin(k * 1.3) * 0.05, y + 0.16, 0.036); t.cyl('#efe8da', 0.76, v - 0.06, y + 0.035, y + 0.12, 0.034, 0.04, 10)
    for (const u of [0.47, 1.01]) { const q = 2.46; for (const x of [-1, 1]) for (const z of [-1, 1]) t.rod('#8a5a38', [u + x * 0.19, q + z * 0.18, 0], [u + x * 0.13, q + z * 0.13, 0.66], 0.015, 0.018, 6); t.soft('#26211f', u, q, 0.7, 0.36, 0.36, 0.08, 0.035); t.soft('#26211f', u, q + 0.17, 0.92, 0.36, 0.06, 0.36, 0.028); t.rod('#8a5a38', [u - 0.14, q - 0.15, 0.3], [u + 0.14, q - 0.15, 0.3], 0.011) } }
  // the orange sofa with its pale blue sheet; pine boards on black iron before it
  sofa(t, '#bf4f2c', '#97391f', 0.02, 1, 2.76, 4.56); t.soft('#a93f45', 0.34, 3.06, 0.7, 0.14, 0.4, 0.38, 0.07, 0, 0.3)
  { const u0 = 1.16, u1 = 1.8, v0 = 3.02, v1 = 3.92; for (let k = 0; k < 6; k++) t.box(k % 2 ? pine : pine2, u0, u1, v0 + 0.15 * k + 0.002, v0 + 0.15 * (k + 1) - 0.002, 0.4, 0.435); t.box('#1f2021', u0 - 0.004, u1 + 0.004, 3.43, 3.475, 0.4, 0.439); for (const v of [v0 + 0.02, v1 - 0.02]) { t.box('#1f2021', u0 + 0.01, u1 - 0.01, v - 0.015, v + 0.015, 0.37, 0.4); t.box('#1f2021', u0 + 0.01, u1 - 0.01, v - 0.015, v + 0.015, 0.02, 0.05); for (const u of [u0 + 0.025, u1 - 0.025]) t.box('#1f2021', u - 0.015, u + 0.015, v - 0.015, v + 0.015, 0, 0.4) }
    t.cyl('#c9d2d0', 1.62, 3.76, 0.435, 0.46, 0.07, 0.08, 14); t.cyl('#a5806a', 1.36, 3.2, 0.435, 0.47, 0.05, 0.05, 12); t.cyl('#8b8f8c', 1.5, 3.26, 0.435, 0.465, 0.045, 0.045, 12); t.box('#232427', 1.3, 1.35, 3.56, 3.76, 0.435, 0.455); t.box('#efe8da', 1.56, 1.66, 3.3, 3.4, 0.435, 0.44) }
  // on the walls: a long mirror in dark wood with small lights and a red scarf; the calendar; a print
  t.to('back'); t.box('#3a2a22', 1.12, 1.62, D - 0.05, D - 0.01, 0.55, 2.15); t.box('#aebcc0', 1.18, 1.56, D - 0.055, D - 0.05, 0.62, 2.08); t.box('#cbd6d8', 1.2, 1.3, D - 0.057, D - 0.055, 0.64, 2.06); for (let k = 0; k < 22; k++) { const q = k / 22, s = q * 4; const [u, y] = s < 1 ? [1.12 + s * 0.5, 2.17] : s < 2 ? [1.64, 2.17 - (s - 1) * 1.6] : s < 3 ? [1.62 - (s - 2) * 0.5, 0.55] : [1.1, 0.57 + (s - 3) * 1.6]; t.ball('#ffe2c4', u, D - 0.06, y, 0.014, [1, 1, 1], 6) }
  t.soft('#a5262c', 1.66, D - 0.05, 1.72, 0.09, 0.05, 0.8, 0.02); t.pic('calendar', '-v', 3.8, D - 0.02, 1.6, 0.34, 0.42); t.pic('bottle', '-v', 0.55, D - 0.02, 1.75, 0.42, 0.56); for (const u of [1.84, 3.5]) t.box(cream, u, u + 0.09, D - 0.05, D + 0.01, 0, 2.2); t.box(cream, 1.8, 3.63, D - 0.06, D + 0.01, 2.16, 2.27)
  t.to('left'); t.pic('coast', '+u', 0.03, 4.1, 1.72, 0.46, 0.33); t.pic('sketch', '+u', 0.03, 3.3, 1.72, 0.36, 0.48)
  // a lamp on a pole by the sofa's end; a bare bulb
  t.to('over'); t.rod('#4a4640', [2.0, 2.3, H], [2.0, 2.3, 2.55], 0.006); t.cyl('#d9d5ca', 2.0, 2.3, 2.5, 2.57, 0.022, 0.026, 8); t.ball('#fff1df', 2.0, 2.3, 2.45, 0.05)
  // ---- the balcony ----
  t.to('balcony'); const R0 = 5.04; t.box('#b9aa93', U + 0.07, 5.4, 0, D, 0.004, 0.02); for (let u = U + 0.27; u < R0; u += 0.2) t.box('#8d7f6b', u, u + 0.006, 0, D, 0.02, 0.0204); for (let v = 0.2; v < D; v += 0.2) t.box('#8d7f6b', U + 0.07, R0, v, v + 0.006, 0.02, 0.0204)
  for (const [on, v] of [['front', 0.03], ['back', D - 0.03]] as const) { t.to(on); t.box('#e6e0d2', U + 0.07, 5.38, v - 0.03, v + 0.03, 0, H) } t.to('balcony') // (its two ends: each leaves when the lens is past it)
  // a low plastered wall, and over it the iron rail, painted rust-red more than once
  t.box('#dfd8c8', R0 + 0.02, R0 + 0.16, 0.03, D - 0.03, 0, 0.62); t.box('#cfc7b5', R0, R0 + 0.18, 0.03, D - 0.03, 0.62, 0.66); for (let v = 0.3; v < D; v += 0.62) t.rod('#9a4f3d', [R0 + 0.09, v, 0.66], [R0 + 0.09, v, 1.0], 0.016, 0.016, 6); t.rod('#a85945', [R0 + 0.09, 0.05, 1.01], [R0 + 0.09, D - 0.05, 1.01], 0.034, 0.034, 10); t.rod('#9a4f3d', [R0 + 0.09, 0.05, 0.83], [R0 + 0.09, D - 0.05, 0.83], 0.012, 0.012, 5)
  t.cyl('#bfd0cf', 4.66, 3.9, 0.68, 0.692, 0.27, 0.27, 22); t.cyl('#33373a', 4.66, 3.9, 0.66, 0.68, 0.275, 0.275, 22, true); for (let k = 0; k < 3; k++) { const q = k * 2.09; t.rod('#33373a', [4.66 + Math.cos(q) * 0.22, 3.9 + Math.sin(q) * 0.22, 0], [4.66 + Math.cos(q) * 0.2, 3.9 + Math.sin(q) * 0.2, 0.67], 0.01, 0.01, 5) } t.cyl('#8b5a3a', 4.6, 3.84, 0.692, 0.72, 0.05, 0.055, 12)
  pot(t, 4.86, 0.28, 0.02, 0.32); t.leaves(LEAF, 4.86, 0.28, 0.62, 0.2, 0.4, 60, 0.13, r); pot(t, 4.86, 3.1, 0.02, 0.3); t.leaves(LEAF, 4.86, 3.1, 0.52, 0.2, 0.3, 50, 0.11, r, 0.9)
}

export function dressOwnFlat(o: {scene: THREE.Object3D; plan: VenuePlan; gr: boolean; lite: boolean; night: boolean; club: string; second: string; keep: Keep; std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial}): OwnFlat | null {
  const p = o.plan, b = p.balcony; if (!b) return null
  const t = hands(p, o.gr); if (p.id === 'flat_luxury') acrossTown(t, p); else byTheSquare(t, p)
  const mat = o.keep(o.std('#ffffff', {roughness: 0.72, vertexColors: true, side: THREE.DoubleSide})), r0 = p.rooms[0]!, far = p.dir > 0 ? r0.z1 : r0.z0, walls: OwnFlat['walls'] = [], over: THREE.Object3D[] = []
  for (const k of Object.keys(t.lists) as On[]) { const list = t.lists[k]; if (!list.length) continue; const m = new THREE.Mesh(o.keep(mergeGeometries(list)!), mat); for (const g of list) g.dispose(); m.name = `flat:${k}`; m.receiveShadow = true; m.castShadow = !o.lite && k === 'stand'; o.scene.add(m)
    if (k === 'left') walls.push({g: m, axis: 'x', at: r0.x0}); else if (k === 'back') walls.push({g: m, axis: 'z', at: far}); else if (k === 'front') walls.push({g: m, axis: 'z', at: p.dir > 0 ? r0.z0 : r0.z1}); else if (k === 'glass') walls.push({g: m, axis: 'x', at: b.x0}); else if (k === 'over') over.push(m) }
  const px = o.lite ? 640 : 1024, pic = nearPicture({tone: '#ffffff', mat, px: [px, px], m: [1, 1], range: [14, 30], keep: o.keep, paint: g => { g.setTransform(px / SHEET, 0, 0, px / SHEET, 0, 0); paintSheet(g, o.club, o.second, o.gr) }})
  const view = hangView({scene: o.scene, gr: o.gr, lite: o.lite, dark: o.night, at: r0.x1 - 0.015, z0: r0.z0, z1: r0.z1, y0: p.y, y1: p.y + p.ceiling + 1.4, floor: p.y, keep: o.keep})
  return {walls, over, pic, view}
}
