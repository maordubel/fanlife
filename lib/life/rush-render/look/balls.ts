/**
 * LIFE · the balls (owner, 28.12.2026, with two photographs: "balls that look identical to these, mixed in, turning up in variety").
 * Three of them, drawn once from where each point of the round stands, so nothing stretches at the poles:
 *   classic  twelve dark fives and twenty pale sixes
 *   star     the glossy match ball of the summer of 1994: twenty dark three-armed shapes full of stars, edged in fine lines, that leave twelve white rounds
 *   school   the rubber ball of every yard: twenty dark triangles that meet tip to tip, a five pressed into each white field, and its size in a ring
 * What is printed on them is ours: a maker's name is not ours to draw (docs/rules/025.md, life-closet).
 */
import * as THREE from 'three'
import {normalFromHeight} from '../surfaces'

type Keep = <T extends {dispose(): void}>(x: T) => T
type V3 = readonly [number, number, number]
export const BALLS = ['classic', 'star', 'school'] as const
export type BallKind = (typeof BALLS)[number]
/** the star ball is the summer of 1994's: nobody kicks it before */
export const STAR_FROM = 1994
export const ballsOf = (year: number | null, place: 'street' | 'pitch'): readonly BallKind[] => {
  const star = (year ?? 0) >= STAR_FROM
  return place === 'pitch' ? (star ? ['star', 'classic'] : ['classic']) : star ? ['school', 'star', 'classic'] : ['school', 'classic']
}
/** the ball of a place: the same one every time he comes by, another one next door; `turn` moves it on (another go, another ball) */
export function ballOf(year: number | null, place: 'street' | 'pitch', key: string, turn = 0): BallKind {
  let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  const all = ballsOf(year, place); return all[(h + turn) % all.length]!
}

const INK: Readonly<Record<BallKind, {pale: string; dark: string; rough: number; relief: number}>> = {
  classic: {pale: '#f2efe8', dark: '#1e2430', rough: 0.5, relief: 2}, star: {pale: '#f4f4f2', dark: '#111215', rough: 0.3, relief: 1.4}, school: {pale: '#ebe6dc', dark: '#17181d', rough: 0.72, relief: 1.8}}
const PHI = (1 + Math.sqrt(5)) / 2, unit = (n: readonly number[]): V3 => { const l = Math.hypot(n[0]!, n[1]!, n[2]!); return [n[0]! / l, n[1]! / l, n[2]! / l] }
const FIVES: V3[] = [], THREES: V3[] = []
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  FIVES.push(...[[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]].map(unit)); THREES.push(...[[a / PHI, 0, b * PHI], [0, b * PHI, a / PHI], [b * PHI, a / PHI, 0], [a, b, 1], [a, b, -1]].map(unit))
}
/** every face has one straight across from it: half of them, and a sign, are all of them */
const half = (all: readonly V3[]) => { const one = all.filter(n => n[0] > 1e-6 || (Math.abs(n[0]) < 1e-6 && (n[1] > 1e-6 || (Math.abs(n[1]) < 1e-6 && n[2] > 0)))); return {x: Float64Array.from(one, n => n[0]), y: Float64Array.from(one, n => n[1]), z: Float64Array.from(one, n => n[2]), at: Int8Array.from(one.flatMap(n => [n, [-n[0], -n[1], -n[2]] as V3].map(m => all.findIndex(o => Math.hypot(o[0] - m[0], o[1] - m[1], o[2] - m[2]) < 1e-6)))), n: one.length} }
const HALF5 = half(FIVES), HALF3 = half(THREES)
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** a face's own right and up, seen from outside */
const flatOf = (n: V3, to: V3) => { const k = dot(n, to), up = unit([to[0] - n[0] * k, to[1] - n[1] * k, to[2] - n[2] * k]); return {n, up, right: cross(up, n)} }
const ON_FIVE = FIVES.map(n => flatOf(n, Math.abs(n[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0])), ON_THREE = THREES.map(n => flatOf(n, [...FIVES].sort((a, b) => dot(b, n) - dot(a, n))[0]!))

/* print: strokes on a face, in the face's own flat measures */
type Stroke = readonly [number, number, number, number]
const LETTERS: Readonly<Record<string, {w: number; s: readonly Stroke[]}>> = {
  L: {w: 0.5, s: [[0, 1, 0, 0], [0, 0, 0.5, 0]]}, I: {w: 0, s: [[0, 0, 0, 1]]}, F: {w: 0.5, s: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.52, 0.42, 0.52]]}, E: {w: 0.5, s: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.52, 0.42, 0.52], [0, 0, 0.5, 0]]},
  A: {w: 0.64, s: [[0, 0, 0.32, 1], [0.32, 1, 0.64, 0], [0.12, 0.34, 0.52, 0.34]]}, N: {w: 0.56, s: [[0, 0, 0, 1], [0, 1, 0.56, 0], [0.56, 0, 0.56, 1]]}, ' ': {w: 0.2, s: []},
  5: {w: 0.52, s: [[0.5, 1, 0.06, 1], [0.06, 1, 0.02, 0.56], [0.02, 0.56, 0.27, 0.64], [0.27, 0.64, 0.48, 0.52], [0.48, 0.52, 0.52, 0.31], [0.52, 0.31, 0.43, 0.09], [0.43, 0.09, 0.22, 0], [0.22, 0, 0, 0.1]]}}
const lettered = (text: string, h: number, x: number, y: number, slant = 0): Stroke[] => {
  const gap = 0.36; let w = -gap; for (const c of text) w += LETTERS[c]!.w + gap
  let at = -w / 2; const out: Stroke[] = []
  for (const c of text) { const l = LETTERS[c]!; for (const [a, b, p, q] of l.s) out.push([x + (at + a + (b - 0.5) * slant) * h, y + (b - 0.5) * h, x + (at + p + (q - 0.5) * slant) * h, y + (q - 0.5) * h]); at += l.w + gap }
  return out
}
const off = (s: readonly Stroke[], x: number, y: number) => { let m = 9; for (const [a, b, c, d] of s) { const vx = c - a, vy = d - b, k = Math.min(1, Math.max(0, ((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(x - a - vx * k, y - b - vy * k)) } return m }
const LIFE = lettered('LIFE', 0.15, 0, 0.03, 0.28), FAN = lettered('FAN LIFE', 0.125, 0, 0), SIZE = lettered('5', 0.13, 0, 0)
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
/** the sky in one dark shape: small stars all over it, and two that have rays */
const SKY = Array.from({length: 30}, (_, i) => { const arm = (i % 3) * Math.PI * 2 / 3 + Math.PI / 3, r = 0.3 * wob(i + 3), a = arm + (wob(i + 71) - 0.5) * 1.5; return {x: Math.sin(a) * r, y: Math.cos(a) * r, r: 0.003 + 0.0055 * wob(i + 29) ** 3} })
/** how far a white round reaches from its middle, radians */
const ROUND = 0.462
const SMEAR: readonly {x: number; y: number; a: number; l: number}[] = [{x: -0.012, y: 0.028, a: 0.75, l: 0.06}, {x: 0.055, y: -0.03, a: 0.5, l: 0.05}]

/** the ball's colours and its relief, a long picture round it, first row its foot */
export function ballPixels(kind: BallKind, w: number): {rgb: Uint8Array<ArrayBuffer>; slope: Uint8Array<ArrayBuffer>} {
  const h = w / 2, n = w * h, rgb = new Uint8Array(n * 4), high = new Uint8ClampedArray(n * 4), px = Math.PI * 2 / w, {pale, dark, relief} = INK[kind]
  const a = new THREE.Color(pale), b = new THREE.Color(dark), lut = new Uint8Array(1025); for (let i = 0; i <= 1024; i++) { const v = i / 1024; lut[i] = Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) }
  /** how much of a pixel is inside an edge that is `d` away */
  const edge = (d: number) => Math.min(1, Math.max(0, 0.5 + d / px)), line = (d: number, half: number) => edge(half - Math.abs(d))
  const COS = Float64Array.from({length: w}, (_, x) => Math.cos((x + 0.5) * px)), SIN = Float64Array.from({length: w}, (_, x) => Math.sin((x + 0.5) * px))
  for (let y = 0; y < h; y++) { const th = (1 - (y + 0.5) / h) * Math.PI, st = Math.sin(th), py = Math.cos(th)
    for (let x = 0; x < w; x++) { const p0 = -COS[x]! * st, p2 = SIN[x]! * st; let q3: V3 | null = null; const at = () => q3 ??= [p0, py, p2]
      let f = 0, f1 = -2, f2 = -2, t = 0, t1 = -2, t2 = -2
      for (let i = 0; i < HALF5.n; i++) { const s = HALF5.x[i]! * p0 + HALF5.y[i]! * py + HALF5.z[i]! * p2, d = s < 0 ? -s : s; if (d > f1) { f2 = f1; f1 = d; f = i * 2 + (s < 0 ? 1 : 0) } else if (d > f2) f2 = d }
      for (let i = 0; i < HALF3.n; i++) { const s = HALF3.x[i]! * p0 + HALF3.y[i]! * py + HALF3.z[i]! * p2, d = s < 0 ? -s : s; if (d > t1) { t2 = t1; t1 = d; t = i * 2 + (s < 0 ? 1 : 0) } else if (d > t2) t2 = d }
      f = HALF5.at[f]!; t = HALF3.at[t]!
      // the thirty-two panels every one of them is sewn (or pressed) from: a five's plane is a little further out than a six's
      const five = f1 / 2.3274 * 2.2673, one = Math.max(five, t1), two = five > t1 ? Math.max(t1, f2 / 2.3274 * 2.2673) : Math.max(five, t2), seam = Math.min(1, (one - two) / (kind === 'classic' ? 0.027 : 0.02))
      let ink = 0, shade = 1, up = Math.sqrt(seam)
      if (kind === 'classic') { ink = edge((five - t1) * 1.4); shade = 0.55 + 0.45 * seam }
      else if (kind === 'star') {
        const r = Math.acos(Math.min(1, f1)), F = ON_FIVE[f]!, T = ON_THREE[t]!, from = r - ROUND
        // outside the twelve rounds it is dark; each of the twenty shapes stands alone, its three arms cut short of the seam to the next; two white lines run inside its edges to the ends of the arms
        const seamward = (t1 - t2) / 0.7136
        ink = Math.min(edge(from), edge(seamward - 0.036)); if (from > -px && from < 0.2) { const r2 = Math.acos(Math.min(1, f2)) - ROUND; ink = Math.min(ink, 1 - line(from - 0.017, 0.0052), 1 - line(from - 0.041, 0.0052), 1 - line(r2 - 0.017, 0.0052), 1 - line(r2 - 0.041, 0.0052)) }
        if (from > 0.052 && seamward > 0.06) { const X = dot(T.right, at()) / t1, Y = dot(T.up, at()) / t1; let glow = 0
          for (const s of SKY) glow = Math.max(glow, edge(s.r - Math.hypot(X - s.x, Y - s.y)))
          // the sun with its rays and its ring; the thin moon; two smears of far stars
          { const dx = X, dy = Y + 0.125, q = Math.hypot(dx, dy), ray = Math.abs(((Math.atan2(dy, dx) / Math.PI * 6) % 1 + 1) % 1 - 0.5) * 2; glow = Math.max(glow, edge(0.012 - q), line(q - 0.025, 0.0036), q > 0.028 && q < 0.028 + 0.02 * ray ? 0.9 * ray : 0) }
          { const q = Math.hypot(X - 0.115, Y - 0.066), k = Math.hypot(X - 0.124, Y - 0.072); glow = Math.max(glow, Math.min(edge(0.019 - q), edge(k - 0.0165))) }
          for (const s of SMEAR) { const c = Math.cos(s.a), z = Math.sin(s.a), u = (X - s.x) * c + (Y - s.y) * z, v = -(X - s.x) * z + (Y - s.y) * c, k = 1 - (u / s.l) ** 2 - (v / 0.02) ** 2; if (k > 0) { const g = wob(Math.floor((u + 1) * 260) * 7.13 + Math.floor((v + 1) * 260) * 3.7); if (g > 1 - 0.42 * k) glow = Math.max(glow, 0.55 + 0.45 * g) } }
          ink *= 1 - glow }
        // what is printed in the white: our own two words, and the bow under one of them
        if (f1 > 0.9 && f % 3 < 2) { const X = dot(F.right, at()) / f1, Y = dot(F.up, at()) / f1, d = f % 3 === 0 ? off(LIFE, X, Y) : 9
          if (f % 3 === 0) { const q = Math.hypot(X + 0.02, Y - 0.19), k = Math.hypot(X + 0.065, Y - 0.235); ink = Math.max(ink, line(d - 0.017, 0.0046), X > -0.26 ? Math.min(edge(0.32 - q), edge(k - 0.345), edge(0 - Y)) : 0) }
          else if (f % 3 === 1) ink = Math.max(ink, edge(0.016 - off(FAN, X, Y))) }
        shade = 1 - 0.2 * (1 - seam) * (1 - ink)
      } else {
        const tri = t1 / 0.9342, fld = f1 / 0.8507; ink = edge((tri - fld) * 1.15); if (ink > 0.5) up = 1
        const F = ON_FIVE[f]!; if (f % 6 === 2 && f1 > 0.95) { const X = dot(F.right, at()) / f1, Y = dot(F.up, at()) / f1, q = Math.hypot(X, Y), k = Math.atan2(Y, X)
          ink = Math.max(ink, edge(0.0165 - off(SIZE, X, Y)), line(q - 0.205, 0.0045), q > 0.142 && q < 0.176 && wob(Math.floor((k + 4) * 26)) > 0.34 && Math.abs(Math.sin(k)) > 0.12 ? 0.9 : 0, line(q - 0.118, 0.003)) }
        shade = ink > 0.5 ? 1 : 0.72 + 0.28 * seam; up = up * 0.86 + 0.14 * wob(x * 1.37 + y * 71.3)
      }
      const j = (y * w + x) * 4, c = (u: number, v: number) => lut[Math.round(Math.min(1, (u + (v - u) * ink) * shade) * 1024)]!
      rgb[j] = c(a.r, b.r); rgb[j + 1] = c(a.g, b.g); rgb[j + 2] = c(a.b, b.b); rgb[j + 3] = 255
      const z = ((h - 1 - y) * w + x) * 4; high[z] = high[z + 1] = high[z + 2] = 90 + 120 * up } }
  // (the relief is read from the top, as every other one here is, and then turned over with the picture)
  const down = normalFromHeight(high, w, h, relief), slope = new Uint8Array(n * 4); for (let y = 0; y < h; y++) slope.set(down.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4)
  return {rgb, slope}
}

/** how wide a ball's picture is: baked, and while it is on its way */
export const BALL_W = 1024, SMALL = 128
type BallSkin = {map: THREE.Texture; normalMap: THREE.Texture}
export type Balls = {
  /** this material is that ball from now on (both have the same two pictures, so nothing compiles) */
  dress(m: THREE.MeshStandardMaterial, kind: BallKind): void
  material(kind: BallKind): THREE.MeshStandardMaterial
  /** a ball of its true size, 22 cm across */
  mesh(kind: BallKind): THREE.Mesh
  geometry: THREE.BufferGeometry
}
const made = new WeakMap<object, Balls>()
/** the balls of one stage: everybody who asks with the same `keep` gets the same pictures */
export function ballsFor(keep: Keep, lite: boolean): Balls {
  const old = made.get(keep); if (old) return old
  const skins = new Map<BallKind, BallSkin>(), mats = new Map<BallKind, THREE.MeshStandardMaterial>(); let gone = false; keep({dispose() { gone = true }})
  /** a small one at once, worked out here; the baked one takes its place when it is in (the same picture, `scripts/life/balls/bake.ts`) */
  const tex = (px: Uint8Array<ArrayBuffer>, colour: boolean) => {
    const t: THREE.Texture = keep(new THREE.DataTexture(px, SMALL, SMALL / 2, THREE.RGBAFormat)); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = lite ? 2 : 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true
    return t }
  const bring = (kind: BallKind, s: BallSkin) => { if (typeof Image === 'undefined') return
    for (const [k, name] of [['map', kind], ['normalMap', `${kind}-relief`]] as const) new THREE.TextureLoader().load(`/life/balls/${name}.webp`, t => {
      if (gone) return t.dispose()
      const old = s[k]; t.wrapS = THREE.RepeatWrapping; t.anisotropy = old.anisotropy; t.colorSpace = old.colorSpace; s[k] = keep(t); for (const w of wearing.get(kind) ?? []) if (w[k] === old) w[k] = t }) }
  const wearing = new Map<BallKind, Set<THREE.MeshStandardMaterial>>()
  const all: Balls = {
    geometry: keep(new THREE.SphereGeometry(0.11, 24, 16)),
    dress(m, kind) {
      let s = skins.get(kind); if (!s) { const p = ballPixels(kind, SMALL); s = {map: tex(p.rgb, true), normalMap: tex(p.slope, false)}; skins.set(kind, s); bring(kind, s) }
      for (const w of wearing.values()) w.delete(m); if (!wearing.has(kind)) wearing.set(kind, new Set()); wearing.get(kind)!.add(m)
      m.map = s.map; m.normalMap = s.normalMap; m.roughness = INK[kind].rough; m.name = `ball-${kind}`
    },
    material(kind) { let m = mats.get(kind); if (!m) { m = keep(new THREE.MeshStandardMaterial({normalScale: new THREE.Vector2(0.7, 0.7)})); all.dress(m, kind); mats.set(kind, m) } return m },
    mesh(kind) { const m = new THREE.Mesh(all.geometry, all.material(kind)); m.name = `ball-${kind}`; m.castShadow = true; return m },
  }
  made.set(keep, all); return all
}
