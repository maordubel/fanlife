/**
 * LIFE · the rooms — surfaces drawn by us (owner, 17.12.2026: "as real as the engine allows, light on a phone").
 *
 * Every map here is painted in code from a seed: no file is downloaded and nothing is copied, so nothing needs a licence
 * row (`content/manual/asset-provenance.json` lists files in `public/life`; these are not files). Each surface is a base
 * colour map plus, off the phone's lite path, a roughness map and a normal map derived from the same height field, so
 * varnish catches the lamp along the grain and the grout sits below the tile. 256 px, repeating, made once per kind
 * and shared by every room that asks (`surfaceMaps`). Pass the maps into a MeshStandardMaterial; tint with its colour.
 */
import * as THREE from 'three'

export type SurfaceKind =
  | 'wood' | 'veneer' | 'formica' | 'weave' | 'velour' | 'tile-square' | 'tile-brick' | 'zellige' | 'linoleum'
  | 'oil-paint' | 'chalkboard' | 'denim' | 'parquet'
export type SurfaceMaps = {map: THREE.Texture; roughnessMap?: THREE.Texture; normalMap?: THREE.Texture}

const SIZE = 256
const CACHE = new Map<string, SurfaceMaps>()

/** a small deterministic noise: value noise on a lattice, smooth-stepped, wrapped so the tile repeats */
function noise(seed: number) {
  const P = 32, grid = new Float32Array(P * P)
  let s = seed >>> 0 || 1; for (let i = 0; i < grid.length; i++) { s = (s * 16807) % 2147483647; grid[i] = s / 2147483647 }
  const at = (x: number, y: number) => grid[(((y % P) + P) % P) * P + (((x % P) + P) % P)]!
  return (u: number, v: number) => { // u, v in lattice cells
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1)
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
  }
}

type Field = {h: Float32Array; rgb: Uint8ClampedArray; rough: Float32Array}
/** paint a surface: height (0..1), colour and roughness per texel */
function paint(kind: SurfaceKind): Field {
  const N = SIZE, h = new Float32Array(N * N), rgb = new Uint8ClampedArray(N * N * 4), rough = new Float32Array(N * N)
  const n1 = noise(kind.length * 7919 + 13), n2 = noise(kind.length * 104729 + 7)
  const set = (i: number, r: number, g: number, b: number, ht: number, ro: number) => { rgb[i * 4] = r; rgb[i * 4 + 1] = g; rgb[i * 4 + 2] = b; rgb[i * 4 + 3] = 255; h[i] = ht; rough[i] = ro }
  // a lattice coordinate that wraps at the tile's edge: `k` cells across the tile
  const L = (p: number, k: number) => p / N * k
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x
    switch (kind) {
      case 'wood': case 'veneer': { // long grain along x, rings bending with a slow warp; veneer is finer and flatter
        const warp = n1(L(x, 2), L(y, 8)) * (kind === 'wood' ? 1.6 : 0.9)
        const ring = Math.sin((L(y, kind === 'wood' ? 34 : 52) + warp) * Math.PI * 2) * 0.5 + 0.5
        const fibre = n2(L(x, 96), L(y, 160)) * 0.4
        const t = Math.pow(ring, 3) * (kind === 'wood' ? 0.38 : 0.26) + fibre * 0.6 + n1(L(x, 3), L(y, 2)) * 0.12
        set(i, 255 - t * 110, 252 - t * 112, 248 - t * 116, 0.5 + (ring - 0.5) * 0.35 - fibre * 0.4, 0.42 + t * 0.3); break }
      case 'parquet': { // herringbone-ish blocks: strips 32 px across, each with its own grain and tone
        const bx = Math.floor(x / 64), by = Math.floor(y / 16), alt = (bx + by) % 2
        const u = alt ? y : x, v = alt ? x : y, tone = n1(bx * 3.1, by * 1.7) * 0.25
        const ring = Math.sin((L(v, 40) + n1(L(u, 6), L(v, 12)) * 3) * Math.PI * 2) * 0.5 + 0.5
        const seam = (x % 64 === 0 || y % 16 === 0) ? 1 : 0
        const t = ring * 0.4 + tone
        set(i, 250 - t * 100 - seam * 110, 246 - t * 100 - seam * 110, 240 - t * 100 - seam * 110, seam ? 0.1 : 0.55 + ring * 0.1, seam ? 0.9 : 0.36 + t * 0.2); break }
      case 'formica': { // the laminate of the kitchen worktop: a fine fleck over a flat ground, near-satin
        const f = n2(L(x, 96), L(y, 96)), sp = f > 0.82 ? 1 : f < 0.12 ? -1 : 0
        set(i, 228 + sp * 20, 224 + sp * 20, 214 + sp * 22, 0.5, 0.34 + Math.abs(sp) * 0.1); break }
      case 'weave': case 'velour': { // the sofa's cloth: a plain weave; velour is soft with a pile that shades
        const wx = Math.sin(L(x, 64) * Math.PI * 2), wy = Math.sin(L(y, 64) * Math.PI * 2)
        const pile = n1(L(x, 12), L(y, 12)) * (kind === 'velour' ? 0.5 : 0.15)
        const t = (wx * wy) * (kind === 'velour' ? 0.08 : 0.25) + pile
        set(i, 196 + t * 60, 196 + t * 60, 196 + t * 60, 0.5 + t * 0.6, kind === 'velour' ? 0.98 : 0.95); break }
      case 'denim': { // a right-hand twill: the diagonal of the warp, white weft showing through
        const d = Math.sin(L(x + y, 96) * Math.PI * 2) * 0.5 + 0.5, slub = n2(L(x, 8), L(y, 64)) * 0.25
        set(i, 190 + d * 50 + slub * 15, 190 + d * 50 + slub * 15, 190 + d * 50 + slub * 15, 0.5 + d * 0.3, 0.9); break }
      case 'tile-square': case 'tile-brick': { // the kitchen's 15 cm white square, or the brick-laid tile of the 2000s
        const cw = kind === 'tile-square' ? 64 : 128, ch = 64, row = Math.floor(y / ch), ox = kind === 'tile-brick' && row % 2 ? cw / 2 : 0
        const gx = (x + ox) % cw, gy = y % ch, grout = gx < 3 || gy < 3
        const glaze = n1(L(x, 6), L(y, 6)) * 10
        if (grout) set(i, 168, 164, 154, 0.15, 0.92)
        else { const edge = Math.min(gx - 3, cw - gx, gy - 3, ch - gy); const bevel = Math.min(1, edge / 4)
          set(i, 236 + glaze, 234 + glaze, 226 + glaze, 0.55 + bevel * 0.4, 0.12 + (1 - bevel) * 0.2) } break }
      case 'zellige': { // hand-cut glazed tile: each cell its own tone and a wavering glaze
        const cell = 32, cx = Math.floor(x / cell), cy = Math.floor(y / cell), gx = x % cell, gy = y % cell, grout = gx < 2 || gy < 2
        const tone = n1(cx * 2.3, cy * 2.9), wave = n2(L(x, 24), L(y, 24)) * 0.4
        if (grout) set(i, 210, 204, 190, 0.1, 0.9)
        else set(i, 220 + tone * 30, 220 + tone * 30, 220 + tone * 30, 0.6 + wave * 0.4, 0.08 + wave * 0.15); break }
      case 'linoleum': { // the school's and the club office's floor: a mottle in two greys, worn paler where feet go
        const m = n1(L(x, 10), L(y, 10)) * 0.6 + n2(L(x, 40), L(y, 40)) * 0.4
        set(i, 170 + m * 50, 168 + m * 50, 160 + m * 46, 0.5, 0.5 + m * 0.25); break }
      case 'oil-paint': { // the dado: oil paint, glossy, brushed in long horizontal strokes with the odd run
        const stroke = n1(L(x, 2), L(y, 48)) * 0.5 + n2(L(x, 80), L(y, 6)) * 0.1
        set(i, 220 + stroke * 30, 220 + stroke * 30, 220 + stroke * 30, 0.5 + stroke * 0.15, 0.22 + stroke * 0.25); break }
      case 'chalkboard': { // a green-black board with the ghost of wiped chalk in broad sweeps
        const ghost = Math.max(0, n1(L(x, 3), L(y, 5)) - 0.45) * 1.6 + n2(L(x, 128), L(y, 128)) * 0.08
        set(i, 46 + ghost * 70, 62 + ghost * 70, 54 + ghost * 64, 0.5, 0.86); break }
    }
  }
  return {h, rgb, rough}
}

function canvasOf(data: Uint8ClampedArray): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE
  cv.getContext('2d')!.putImageData(new ImageData(data as unknown as Uint8ClampedArray<ArrayBuffer>, SIZE, SIZE), 0, 0); return cv
}
function texOf(data: Uint8ClampedArray, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvasOf(data)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t
}

/**
 * The room's reflections (addendum §6: environment maps by default, no planar mirror): a small painted panorama of a lit
 * room — a warm lamp overhead, a window's band of daylight, the darker floor — that three turns into its pre-filtered
 * map once (an equirectangular `envMap` on a standard material is PMREM-filtered by the renderer). Varnish, tile, enamel
 * and chrome then catch a highlight that belongs to a room, not to the street's sky. Shared by every interior surface.
 */
let ENV: THREE.Texture | null = null
export function roomEnv(): THREE.Texture | null {
  if (ENV || typeof document === 'undefined') return ENV
  try { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d')!
    const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#f4ead8'); v.addColorStop(0.45, '#b8ae9e'); v.addColorStop(0.55, '#7c7266'); v.addColorStop(1, '#3e3832'); g.fillStyle = v; g.fillRect(0, 0, 256, 128)
    const lamp = g.createRadialGradient(128, 8, 2, 128, 8, 40); lamp.addColorStop(0, '#fff6e2'); lamp.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = lamp; g.fillRect(60, 0, 136, 50)
    g.fillStyle = '#e8f0f6'; g.fillRect(20, 44, 46, 26); g.fillStyle = '#dfe8ee'; g.fillRect(150, 46, 30, 22)
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; ENV = t } catch { ENV = null }
  return ENV
}

/** the maps of a surface (made once, shared). `lite`: the colour map alone (the phone's path skips the normal pass). */
export function surfaceMaps(kind: SurfaceKind, lite = false): SurfaceMaps | null {
  if (typeof document === 'undefined') return null
  const key = kind + (lite ? ':lite' : ''); const hit = CACHE.get(key); if (hit) return hit
  try {
    const f = paint(kind), N = SIZE
    const out: SurfaceMaps = {map: texOf(f.rgb, true)}
    if (!lite) {
      const r = new Uint8ClampedArray(N * N * 4), nm = new Uint8ClampedArray(N * N * 4), k = 2.2
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x, ro = Math.round(Math.min(1, Math.max(0.05, f.rough[i]!)) * 255)
        r[i * 4] = r[i * 4 + 1] = r[i * 4 + 2] = ro; r[i * 4 + 3] = 255
        const hl = f.h[y * N + ((x + N - 1) % N)]!, hr = f.h[y * N + ((x + 1) % N)]!, hu = f.h[((y + N - 1) % N) * N + x]!, hd = f.h[((y + 1) % N) * N + x]!
        const nx = (hl - hr) * k, ny = (hu - hd) * k, inv = 1 / Math.hypot(nx, ny, 1)
        nm[i * 4] = (nx * inv * 0.5 + 0.5) * 255; nm[i * 4 + 1] = (ny * inv * 0.5 + 0.5) * 255; nm[i * 4 + 2] = (inv * 0.5 + 0.5) * 255; nm[i * 4 + 3] = 255
      }
      out.roughnessMap = texOf(r, false); out.normalMap = texOf(nm, false)
    }
    CACHE.set(key, out); return out
  } catch { return null }
}

/**
 * A material of a surface, tinted: the colour multiplies the painted map (the maps are near-white so a tint reads true).
 * `repeat` is tiles per unit of the box's UV (a unit box: per face); `scale` the normal's strength.
 */
export function surfaceMaterial(std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial,
  kind: SurfaceKind, tint: THREE.ColorRepresentation, o: {lite?: boolean; repeat?: [number, number]; roughness?: number; scale?: number; metalness?: number} = {}): THREE.MeshStandardMaterial {
  const maps = surfaceMaps(kind, o.lite)
  const m = std(tint, {roughness: o.roughness ?? 1, metalness: o.metalness ?? 0})
  if (!maps) { if (o.roughness === undefined) m.roughness = 0.7; return m }
  const rep = o.repeat ?? [1, 1]
  // clone so a repeat is the material's own and the shared image is uploaded once
  const own = (t: THREE.Texture | undefined) => { if (!t) return null; const c = t.clone(); c.repeat.set(rep[0], rep[1]); c.needsUpdate = true; return c }
  m.map = own(maps.map); m.roughnessMap = own(maps.roughnessMap)
  m.addEventListener('dispose', () => { m.map?.dispose(); m.roughnessMap?.dispose(); m.normalMap?.dispose() })
  const env = roomEnv(); if (env) { m.envMap = env; m.envMapIntensity = kind === 'formica' || kind.startsWith('tile') || kind === 'zellige' || kind === 'oil-paint' ? 0.55 : 0.35 }
  if (maps.normalMap) { m.normalMap = own(maps.normalMap); m.normalScale.set(o.scale ?? 0.6, o.scale ?? 0.6) }
  // the maps carry the roughness; without them (lite) the material keeps a sensible flat value
  if (!maps.roughnessMap && o.roughness === undefined) m.roughness = kind === 'formica' || kind.startsWith('tile') || kind === 'zellige' ? 0.3 : kind === 'oil-paint' ? 0.4 : 0.75
  m.needsUpdate = true
  return m
}

/** the surface a piece of the family's furniture is made of */
export const FURNITURE: Readonly<Record<string, SurfaceKind>> = {
  table: 'wood', 'kitchen-table': 'formica', sideboard: 'veneer', desk: 'veneer', cupboard: 'veneer', tv: 'veneer', bed: 'wood',
}
