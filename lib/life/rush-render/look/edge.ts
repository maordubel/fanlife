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
import * as THREE from 'three'
import type {Level} from '../../rush/level'

export type Edge = {dispose(): void}

export function dressEdge(o: {scene: THREE.Scene; level: Level; night: boolean; keep: <T extends {dispose(): void}>(x: T) => T; banned?: (hex: string) => boolean}): Edge {
  const {scene, level, keep} = o, ok = (h: string, f = '#8a8f99') => o.banned?.(h) ? f : h
  const g = new THREE.Group(); g.name = 'street-edge'; scene.add(g)
  const zEnd = level.bounds.z1 + 30, zFirst = level.bounds.z1 + 16, walk = level.walk, depth = 12
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), wall = keep(new THREE.MeshStandardMaterial({color: ok('#cfc8bb'), roughness: 0.95}))
  const add = (w: number, h: number, d: number, x: number, z: number) => { const m = new THREE.Mesh(box, wall); m.scale.set(w, h, d); m.position.set(x, h / 2, z); m.receiveShadow = true; g.add(m) }
  // the corner blocks on the last stretch of each pavement, then the one wide building across the end of the road
  for (const s of [-1, 1]) add(14, 13, zEnd - zFirst, s * (walk + 7), (zEnd + zFirst) / 2)
  const W = 130, H = 17, zc = zEnd + depth / 2; add(W, H, depth, 0, zc)
  // its face: rows of windows (a few lit) and a shuttered doorway in the middle (a tram shed), painted once
  // (2048 × 256 over 130 × 17 m: about as many pixels to a metre across as up. At 1024 the face was stretched twice as wide
  // as it was tall, and its foot band and windows smeared into a blurred blue strip at the corner)
  const cw = 2048, ch = 256, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch
  const c = cv.getContext('2d')!; let a = level.seed | 0; const r = () => { a = a + 1_831_565_813 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  c.fillStyle = ok('#cfc8bb'); c.fillRect(0, 0, cw, ch)
  for (let y = 0; y < 4; y++) for (let x = 0; x < 30; x++) { const lit = r() < (o.night ? 0.4 : 0.1); c.fillStyle = lit ? '#ffb27a' : '#3a4150'; c.fillRect(48 + x * 66, 20 + y * 46, 36, 28) }
  c.fillStyle = '#2b2e36'; c.fillRect(cw / 2 - 180, ch - 150, 360, 150); c.fillStyle = '#4a4e58'; for (let y = ch - 150; y < ch; y += 7) c.fillRect(cw / 2 - 180, y, 360, 3)
  c.fillStyle = '#23262d'; c.fillRect(0, ch - 18, cw, 18)
  const tex = keep(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const face = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, H)), keep(new THREE.MeshStandardMaterial({map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25})))
  face.rotation.y = Math.PI; face.position.set(0, H / 2, zEnd - 0.03); g.add(face)
  return {dispose() { scene.remove(g); tex.dispose() }}
}
