/**
 * LIFE · the look — THE STREET'S EDGE (owner, 30.11.2026: at the far end of the main street the road ended in a void with a
 * night-city backdrop when he walked back past his own door).
 *
 * The road and pavements stop at `bounds.z1 + 30` (stage.ts `zStart`); the first buildings begin at `z1 + 16`. Here the street
 * closes honestly: two corner blocks on the last stretch of each pavement and one long building across the end of the road, its
 * face to the street with lit windows and a shuttered tram-shed doorway in the middle, so the street "bends out of sight" behind
 * it. He cannot walk into it (the walkable areas end at `bounds.z1`, thirty metres short); this only shuts the view. Four boxes
 * and two painted planes: six draws, under a hundred triangles. Colours from the town's plaster greys and the lit amber of its
 * windows; no yellow, no word, no sign.
 */
import {still} from './painted'
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {Level} from '../../rush/level'
import type {TownRow} from './townTable'

export type Edge = {dispose(): void}

export function dressEdge(o: {scene: THREE.Scene; level: Level; night: boolean; keep: <T extends {dispose(): void}>(x: T) => T; banned?: (hex: string) => boolean; /** the town's one big silhouette (townTable.ts), at both ends of the street */ landmark?: TownRow['landmark']}): Edge {
  const {scene, level, keep} = o, ok = (h: string, f = '#8a8f99') => o.banned?.(h) ? f : h
  const g = new THREE.Group(); g.name = 'street-edge'; scene.add(g)
  const zEnd = level.bounds.z1 + 30, zFirst = level.bounds.z1 + 16, walk = level.walk, depth = 12
  // the corner blocks, the wide building across the end of the road and the town's landmark at both ends: ONE merged mesh
  // (it was three boxes, three draws; the landmark costs none)
  const parts: THREE.BufferGeometry[] = []
  const paint = (g0: THREE.BufferGeometry, c: string) => { const gg = g0.index ? g0.toNonIndexed() : g0, n = gg.attributes.position!.count, col = new Float32Array(n * 3), cc = new THREE.Color(ok(c)); for (let i = 0; i < n; i++) col.set([cc.r, cc.g, cc.b], i * 3); gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); for (const k of Object.keys(gg.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') gg.deleteAttribute(k); parts.push(gg) }
  const add = (w: number, h: number, d: number, x: number, z: number, c = '#cfc8bb', y0 = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y0 + h / 2, z), c)
  for (const s of [-1, 1]) add(14, 13, zEnd - zFirst, s * (walk + 7), (zEnd + zFirst) / 2)
  const W = 130, H = 17, zc = zEnd + depth / 2; add(W, H, depth, 0, zc)
  const cyl = (r1: number, r2: number, h: number, x: number, y0: number, z: number, c: string, seg = 10) => paint(new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y0 + h / 2, z), c)
  const minaret = (x: number, z: number) => { cyl(1.7, 2.0, 34, x, 0, z, '#d8d0c2'); cyl(2.7, 2.4, 0.9, x, 30, z, '#cfc8bb'); cyl(1.3, 1.4, 7, x, 34, z, '#d8d0c2'); paint(new THREE.ConeGeometry(1.6, 7, 10).translate(x, 44.5, z), '#5f646c') }
  const bell = (x: number, z: number) => { add(6.5, 34, 6.5, x, z, '#b8ab98'); for (const dx of [-1.6, 1.6]) for (const sd of [-1, 1]) add(1.4, 4, 0.4, x + dx, z + sd * 3.3, '#2b2e36', 27); paint(new THREE.ConeGeometry(5.2, 9, 4).rotateY(Math.PI / 4).translate(x, 38.5, z), '#6a5a4e') }
  const spire = (x: number, z: number) => { add(7, 30, 7, x, z, '#4a4440'); add(2.4, 2.4, 0.3, x, z - 3.6, '#c9c4ba', 22); paint(new THREE.ConeGeometry(5.2, 26, 4).rotateY(Math.PI / 4).translate(x, 43, z), '#3e3a38') }
  const crane = (x: number, z: number) => { for (const dx of [-5, 5]) for (const dz of [-4, 4]) add(0.9, 26, 0.9, x + dx, z + dz, '#3a3e46'); add(12, 1.4, 10, x, z, '#454a54', 26); add(1.6, 1.4, 54, x, z + 8, '#3e434c', 30); add(3, 3, 4, x, z - 1, '#50555e', 27.5); add(0.4, 12, 0.4, x, z - 4, '#3a3e46', 30) }
  const dome = (x: number, z: number) => { cyl(11, 11, 8, x, 0, z, '#d8d0c2', 14); paint(new THREE.SphereGeometry(11, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 8, z), '#6e7480') }
  const mark = (x: number, z: number) => { switch (o.landmark) {
    case 'minaret': minaret(x, z); break
    case 'mosque': dome(x, z); minaret(x + 15, z - 4); break
    case 'minaretBell': minaret(x, z); bell(x + 22, z + 10); break
    case 'bell': bell(x, z); break
    case 'spire': spire(x, z); break
    case 'crane': crane(x, z); break
    default: break } }
  if (o.landmark) { mark(24, zEnd + 46); mark(-58, level.goal.z - 70) }
  const merged = keep(mergeGeometries(parts)!); parts.forEach(p => p.dispose())
  const blocks = new THREE.Mesh(merged, keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.95}))); blocks.receiveShadow = true; blocks.frustumCulled = false; blocks.name = 'street-edge-blocks'; g.add(blocks)
  // its face: rows of windows (a few lit) and a shuttered doorway in the middle (a tram shed), painted once
  // (2048 × 256 over 130 × 17 m: about as many pixels to a metre across as up. At 1024 the face was stretched twice as wide
  // as it was tall, and its foot band and windows smeared into a blurred blue strip at the corner)
  const cw = 2048, ch = 256, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch
  const c = cv.getContext('2d')!; let a = level.seed | 0; const r = () => { a = a + 1_831_565_813 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  c.fillStyle = ok('#cfc8bb'); c.fillRect(0, 0, cw, ch)
  for (let y = 0; y < 4; y++) for (let x = 0; x < 30; x++) { const lit = r() < (o.night ? 0.4 : 0.1); c.fillStyle = lit ? '#ffb27a' : '#3a4150'; c.fillRect(48 + x * 66, 20 + y * 46, 36, 28) }
  c.fillStyle = '#2b2e36'; c.fillRect(cw / 2 - 180, ch - 150, 360, 150); c.fillStyle = '#4a4e58'; for (let y = ch - 150; y < ch; y += 7) c.fillRect(cw / 2 - 180, y, 360, 3)
  c.fillStyle = '#23262d'; c.fillRect(0, ch - 18, cw, 18)
  const tex = still(keep(new THREE.CanvasTexture(cv))); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const face = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, H)), keep(new THREE.MeshStandardMaterial({map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25})))
  face.rotation.y = Math.PI; face.position.set(0, H / 2, zEnd - 0.03); g.add(face)
  return {dispose() { scene.remove(g); tex.dispose() }}
}
