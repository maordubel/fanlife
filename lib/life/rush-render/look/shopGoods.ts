/**
 * LIFE · THE GOODS IN THE SHOPS, drawn (rule `life-shops-apart`; the room, its fixtures and light are `look/shop.ts`'s).
 *
 * Whatever `lib/life/hood/shopFloor.ts` puts on the plan's slots stands here as a thing: a shirt or a hoodie is cloth on a
 * wooden hanger with a front, a back and folds; a folded one is a pile; a print hangs in a frame; a mug, a cap, a pillow
 * has a body. One atlas and one mesh per shop (one draw call, one shadow), made only when he comes near the shop, so the
 * street pays nothing for it. The piece in his hands is a second mesh with its own larger picture.
 *
 * A product photographed on white is cut out here, once: the ground is flooded from the picture's edges, so white cloth
 * keeps its body. A picture that cannot be read leaves its slot out (`shown` says which ones stand): no empty frame.
 */
import * as THREE from 'three'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {ShopPlan} from '@/lib/life/hood/places/shop'
import type {Placed, FloorForm, FloorGood} from '@/lib/life/hood/shopFloor'

export type GoodsColours = {p: string; s: string; wood: string; /** a real product's tag, never the in-game tag's */ real: string; tag: string; ink: string}
export type ShopGoods = {
  /** what stands on the slots now (loaded when he is near) */ set(list: readonly Placed[]): void
  /** the slots standing empty: in his hands, or over his arm */ empty(ids: readonly string[]): void
  /** each frame, with how far he is from the shop */ near(d: number): void
  /** the slots whose goods are really on show */ shown(): ReadonlySet<string>
  /** the piece in his hands: a group whose origin is the hook (a garment) or the base (anything else); null puts it down */ held(g: FloorGood | null, folded?: boolean): THREE.Object3D | null
  dispose(): void
}
type Cell = {u0: number; v0: number; u1: number; v1: number; /** width over height of what is in it */ ar: number; tone: THREE.Color}

const GARMENT: ReadonlySet<FloorForm> = new Set(['shirt', 'tee', 'hoodie', 'jacket'])
const NEAR = 42, FAR = 60

/* ───────────── pictures ───────────── */
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; const t = window.setTimeout(() => no(new Error('late')), 15000)
  im.onload = () => { window.clearTimeout(t); ok(im) }; im.onerror = () => { window.clearTimeout(t); no(new Error('picture')) }; im.src = src })

/** the picture on its own square, its ground cut away when it has one, and the box its body fills */
function cutOut(im: CanvasImageSource, n: number): {c: HTMLCanvasElement; box: [number, number, number, number]; tone: THREE.Color} {
  const c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d', {willReadFrequently: true})!; g.drawImage(im, 0, 0, n, n)
  const img = g.getImageData(0, 0, n, n), d = img.data, at = (x: number, y: number) => (y * n + x) * 4
  let clear = false; for (let i = 3; i < d.length; i += 4 * 7) if (d[i]! < 40) { clear = true; break }
  if (!clear) {
    const bg = [0, 1, 2].map(k => { const v: number[] = []; for (let i = 0; i < n; i += 4) v.push(d[at(i, 0) + k]!, d[at(0, i) + k]!, d[at(n - 1, i) + k]!); v.sort((a, b) => a - b); return v[v.length >> 1]! })
    const ground = new Uint8Array(n * n), q = new Int32Array(n * n); let h = 0, t = 0
    const push = (x: number, y: number) => { const i = y * n + x, o = i * 4; if (ground[i]) return; if (Math.max(Math.abs(d[o]! - bg[0]!), Math.abs(d[o + 1]! - bg[1]!), Math.abs(d[o + 2]! - bg[2]!)) > 3) return; ground[i] = 1; q[t++] = i }
    for (let i = 0; i < n; i++) { push(i, 0); push(i, n - 1); push(0, i); push(n - 1, i) }
    while (h < t) { const i = q[h++]!, x = i % n, y = (i - x) / n; if (x > 0) push(x - 1, y); if (x < n - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < n - 1) push(x, y + 1) }
    // a leak through a pale seam is closed (grow the body, then shrink it back), a speck of ground's shadow is dropped
    const r = Math.max(2, Math.round(n / 64)), morph = (src: Uint8Array, k: number, grow: boolean) => { const pass = (s: Uint8Array, dx: number, dy: number) => { const o = new Uint8Array(n * n)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = grow ? 0 : 1; for (let j = -k; j <= k; j++) { const xx = x + dx * j, yy = y + dy * j, s1 = xx < 0 || yy < 0 || xx >= n || yy >= n ? 0 : s[yy * n + xx]!; if (grow ? s1 : !s1) { v = grow ? 1 : 0; break } } o[y * n + x] = v } return o }
      return pass(pass(src, 1, 0), 0, 1) }
    let body: Uint8Array = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) body[i] = ground[i] ? 0 : 1
    body = morph(morph(body, r, true), r, false); body = morph(morph(body, 1, false), 1, true)
    for (let i = 0; i < n * n; i++) d[i * 4 + 3] = body[i] ? 255 : 0
    g.putImageData(img, 0, 0)
  }
  let x0 = n, y0 = n, x1 = 0, y1 = 0, R = 0, G = 0, B = 0, k = 0
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = at(x, y); if (d[o + 3]! < 128) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
    if ((x + y) % 5 === 0) { R += d[o]!; G += d[o + 1]!; B += d[o + 2]!; k++ } }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = n; y1 = n }
  return {c, box: [x0, y0, x1 + 1, y1 + 1], tone: new THREE.Color().setRGB(R / Math.max(1, k) / 255, G / Math.max(1, k) / 255, B / Math.max(1, k) / 255, THREE.SRGBColorSpace)}
}
/** a woven scarf in two colours, with its fringe: the store's own, no crest on it */
function scarfPicture(p: string, s: string, n: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!
  g.fillStyle = p; g.fillRect(0, 0, n, n); g.fillStyle = s
  for (const y of [0.05, 0.11, 0.72, 0.78, 0.86]) g.fillRect(0, y * n, n, n * 0.035)
  g.globalAlpha = 0.16; g.fillStyle = 'black'; for (let y = 0; y < n; y += 3) g.fillRect(0, y, n, 1); g.globalAlpha = 1
  g.clearRect(0, 0.95 * n, n, n); g.fillStyle = s; for (let x = 0; x < n; x += n / 12) g.fillRect(x, 0.95 * n, n / 20, n * 0.05)
  return c
}

/* ───────────── geometry ───────────── */
class Cloth {
  pos: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = []
  constructor(private white: [number, number]) {}
  v(x: number, y: number, z: number, u: number, w: number, c: THREE.Color): number { this.pos.push(x, y, z); this.uv.push(u, w); this.col.push(c.r, c.g, c.b); return this.pos.length / 3 - 1 }
  /** a surface from a rule: (s, t) in 0..1 to a point and a place in the picture */
  sheet(nx: number, ny: number, f: (s: number, t: number) => [number, number, number], uv: (s: number, t: number) => [number, number], c: THREE.Color, flip = false): void {
    const b = this.pos.length / 3
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = f(i / nx, j / ny), q = uv(i / nx, j / ny); this.v(p[0], p[1], p[2], q[0], q[1], c) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, e = a + 1, r = a + nx + 1, d = r + 1; if (flip) this.idx.push(a, r, e, e, r, d); else this.idx.push(a, e, r, e, d, r) }
  }
  plain(nx: number, ny: number, f: (s: number, t: number) => [number, number, number], c: THREE.Color, flip = false) { this.sheet(nx, ny, f, () => this.white, c, flip) }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: THREE.Color): void {
    const L = (a: number, b: number, k: number) => a + (b - a) * k
    this.plain(1, 1, (s, t) => [L(x0, x1, s), L(y0, y1, t), z1], c); this.plain(1, 1, (s, t) => [L(x1, x0, s), L(y0, y1, t), z0], c)
    this.plain(1, 1, (s, t) => [x1, L(y0, y1, t), L(z1, z0, s)], c); this.plain(1, 1, (s, t) => [x0, L(y0, y1, t), L(z0, z1, s)], c)
    this.plain(1, 1, (s, t) => [L(x0, x1, s), y1, L(z1, z0, t)], c); this.plain(1, 1, (s, t) => [L(x0, x1, s), y0, L(z0, z1, t)], c)
  }
  /** everything added since `from` (a vertex index), turned to `yaw` and set down at (x, y, z) */
  place(from: number, x: number, y: number, z: number, yaw: number): void { const c = Math.cos(yaw), s = Math.sin(yaw)
    for (let i = from * 3; i < this.pos.length; i += 3) { const a = this.pos[i]!, b = this.pos[i + 2]!; this.pos[i] = x + a * c + b * s; this.pos[i + 1] = this.pos[i + 1]! + y; this.pos[i + 2] = z - a * s + b * c } }
  get n() { return this.pos.length / 3 }
  build(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g }
}
const WHITE = new THREE.Color(1, 1, 1)

/** cloth hanging or worn: `top` is the height of the shoulders, the picture's own outline its cut */
function garment(m: Cloth, k: Cell, w: number, h: number, top: number, deep: number, fine: number, shade: THREE.Color): void {
  const swell = (s: number) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(s * 2 - 1), 2.4)))
  const fold = (s: number, t: number) => (Math.sin(s * 21 + 1.3) * 0.5 + Math.sin(s * 11 + t * 3) * 0.5) * 0.012 * (1 - t) * swell(s)
  // the sleeves fall back from the shoulders, the hem stands a little open
  m.sheet(fine, fine, (s, t) => [(s - 0.5) * w * (1 - 0.03 * t), top - h * (1 - t), swell(s) * deep * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.15))) + fold(s, t)], (s, t) => [k.u0 + (k.u1 - k.u0) * s, k.v0 + (k.v1 - k.v0) * t], shade)
  const back = shade.clone().multiplyScalar(0.82)
  m.sheet(Math.max(4, fine >> 1), Math.max(4, fine >> 1), (s, t) => [(s - 0.5) * w * (1 - 0.03 * t), top - h * (1 - t), -swell(s) * deep * 0.55], (s, t) => { const u = k.u0 + (k.u1 - k.u0) * (0.5 + (0.5 - s) * 0.98)
    // the back carries no crest or print: its middle is the hem's own cloth, its outline the front's
    return [u, k.v0 + (k.v1 - k.v0) * t] }, back, true)
}
function hanger(m: Cloth, w: number, wood: THREE.Color, steel: THREE.Color): void {
  for (const sd of [-1, 1]) m.plain(1, 4, (s, t) => { const a = t * Math.PI * 2, r = 0.011; return [sd * s * w * 0.4, -0.1 - s * 0.055 + Math.cos(a) * r, Math.sin(a) * r] }, wood, sd < 0)
  m.plain(4, 8, (s, t) => { const b = t * Math.PI * 1.5 - 0.35, a = s * Math.PI * 2, R = 0.03, r = 0.0035; return t === 0 ? [Math.cos(a) * r, -0.1, Math.sin(a) * r] : [(R + r * Math.cos(a)) * Math.sin(b), -0.03 - (R + r * Math.cos(a)) * -Math.cos(b) , Math.sin(a) * r] }, steel)
}
/** a thing with a body, from its picture: its outline cut, its middle swelling toward whoever looks */
function puffed(m: Cloth, k: Cell, w: number, h: number, deep: number, fine: number): void {
  const body = (s: number, t: number) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(s * 2 - 1), 3))) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 6)), 0.5)
  m.sheet(fine, fine, (s, t) => [(s - 0.5) * w, h * t, body(s, t) * deep], (s, t) => [k.u0 + (k.u1 - k.u0) * s, k.v0 + (k.v1 - k.v0) * t], WHITE)
  m.sheet(4, 4, (s, t) => [(s - 0.5) * w, h * t, -body(s, t) * deep * 0.7], (s, t) => [k.u0 + (k.u1 - k.u0) * s, k.v0 + (k.v1 - k.v0) * t], new THREE.Color(0.8, 0.8, 0.8), true)
}
/** a pile of folded cloth: each one a rounded slab, the top one showing its chest */
function pile(m: Cloth, k: Cell, w: number, d: number, n: number, seed: number): void {
  const H = 0.036, r = 0.017
  for (let i = 0; i < n; i++) { const y0 = i * H, off = Math.sin(seed * 7 + i * 2.3) * 0.008, sh = k.tone.clone().multiplyScalar(0.86 + 0.1 * ((i + seed) % 3)), ww = w * (1 - (i % 2) * 0.02)
    // each fold shows a strip of its own cloth, from under the chest
    const lit = new THREE.Color().setScalar(0.88 + 0.06 * ((i + seed) % 3)), v0 = k.v0 + (k.v1 - k.v0) * (0.1 + 0.05 * (i % 4))
    m.sheet(1, 10, (s, t) => { const a = -Math.PI / 2 + t * Math.PI * 2; const cz = Math.cos(a) >= 0 ? d / 2 - r : -d / 2 + r; return [(s - 0.5) * ww + off, y0 + r + Math.sin(a) * r, cz + Math.cos(a) * r] }, (s, t) => [k.u0 + (k.u1 - k.u0) * (0.3 + 0.4 * s), v0 + (k.v1 - k.v0) * 0.08 * Math.abs(t * 2 - 1)], lit)
    for (const sd of [-1, 1]) m.plain(1, 1, (s, t) => [sd * ww / 2 + off, y0 + 0.002 + t * (2 * r - 0.004), (s - 0.5) * (d - 0.01) * -sd], sh.clone().multiplyScalar(0.85)) }
  const y = n * H + 0.003, u = (s: number) => k.u0 + (k.u1 - k.u0) * (0.27 + 0.46 * s), v = (t: number) => k.v0 + (k.v1 - k.v0) * (0.42 + 0.56 * t)
  m.sheet(6, 6, (s, t) => [(s - 0.5) * w * 0.98, y + 0.008 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t), (0.5 - t) * d * 0.96], (s, t) => [u(s), v(t)], WHITE)
}
function framed(m: Cloth, k: Cell, w: number, h: number, edge: THREE.Color, mount: THREE.Color, inset: number): void {
  const b = 0.022; m.box(-w / 2, w / 2, -h / 2, -h / 2 + b, 0, 0.028, edge); m.box(-w / 2, w / 2, h / 2 - b, h / 2, 0, 0.028, edge); m.box(-w / 2, -w / 2 + b, -h / 2 + b, h / 2 - b, 0, 0.028, edge); m.box(w / 2 - b, w / 2, -h / 2 + b, h / 2 - b, 0, 0.028, edge)
  m.plain(1, 1, (s, t) => [(s - 0.5) * (w - b), (t - 0.5) * (h - b), 0.008], mount)
  const W = (w - 2 * b) * inset, H = (h - 2 * b) * inset, pw = Math.min(W, H * k.ar), ph = pw / k.ar
  m.sheet(1, 1, (s, t) => [(s - 0.5) * pw, (t - 0.5) * ph, 0.012], (s, t) => [k.u0 + (k.u1 - k.u0) * s, k.v0 + (k.v1 - k.v0) * t], WHITE)
}
function cap(m: Cloth, crown: THREE.Color, peak: THREE.Color): void {
  m.plain(12, 6, (s, t) => { const a = s * Math.PI * 2, b = t * Math.PI / 2; return [Math.cos(a) * Math.cos(b) * 0.092, Math.sin(b) * 0.115, -Math.sin(a) * Math.cos(b) * 0.108] }, crown)
  m.plain(8, 2, (s, t) => { const a = Math.PI * (0.1 + 0.8 * s), r = 0.09 + t * 0.085; return [Math.cos(a) * (0.09 + t * 0.005), 0.012 - t * 0.02 * Math.sin(a) , Math.sin(a) * r + t * 0.012] }, peak, true)
  m.box(-0.008, 0.008, 0.113, 0.121, -0.008, 0.008, peak)
}
/** a printed bucket hat: the crown, its flat top and the brim, each from its own part of the photograph */
function bucket(m: Cloth, k: Cell): void {
  const at = (s: number, v: number): [number, number] => { const a = Math.abs(((s * 2 + 0.5) % 1) * 2 - 1); return [k.u0 + (k.u1 - k.u0) * (0.24 + 0.52 * a), k.v0 + (k.v1 - k.v0) * v] }
  const ring = (r0: number, y0: number, v0: number, r1: number, y1: number, v1: number, c: THREE.Color) => m.sheet(20, 2, (s, t) => { const a = s * Math.PI * 2, r = r0 + (r1 - r0) * t; return [Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r * 1.08] }, (s, t) => at(s, v0 + (v1 - v0) * t), c)
  ring(0.15, 0.004, 0.06, 0.098, 0.045, 0.34, WHITE); ring(0.098, 0.045, 0.4, 0.084, 0.125, 0.93, WHITE); ring(0.084, 0.125, 0.93, 0, 0.128, 0.7, new THREE.Color(0.94, 0.94, 0.94))
}
function scarf(m: Cloth, k: Cell, w: number, h: number): void {
  for (const sd of [1, -1]) m.sheet(4, 10, (s, t) => [(s - 0.5) * w, -h * (1 - t) * (sd > 0 ? 1 : 0.88), sd * (0.018 + 0.012 * Math.sin(t * 3)) + Math.sin(s * 9 + t * 4) * 0.006], (s, t) => [k.u0 + (k.u1 - k.u0) * s, k.v0 + (k.v1 - k.v0) * t], sd > 0 ? WHITE : new THREE.Color(0.8, 0.8, 0.8), sd < 0)
  m.sheet(2, 4, (s, t) => [(s - 0.5) * w, Math.sin(t * Math.PI) * 0.014, 0.018 - t * 0.036], (s) => [k.u0 + (k.u1 - k.u0) * s, k.v1 - 0.0005], WHITE)
}

const fit = (k: Cell, w: number, h: number) => { const W = Math.min(w, h * k.ar); return {w: W, h: W / k.ar} }
/** real sizes in metres for the small things, so a mug is a mug beside a pillow */
const TALL: Partial<Record<FloorForm, number>> = {mug: 0.11, cap: 0.15, sticker: 0.12, case: 0.16, book: 0.21, puzzle: 0.2, pillow: 0.3, tote: 0.7, towel: 0.7, other: 0.24}

/** one good, about its own anchor: a garment and a tote hang below it, a picture is centred on it, the rest stand on it */
function model(m: Cloth, good: FloorGood, k: Cell, c: GoodsColours, room: {kind: string; w: number; h: number; deep: number}, fine: number, seed: number): void {
  const wood = new THREE.Color(c.wood), steel = new THREE.Color(0.62, 0.63, 0.66), ink = new THREE.Color(c.ink), f = good.form
  if (room.kind === 'fold') { pile(m, k, Math.min(0.42, room.w), 0.32, room.deep + 1, seed); return }
  if (f === 'scarf') { scarf(m, k, 0.17, room.h); return }
  if (f === 'cap' && !good.src) { cap(m, new THREE.Color(c.p), new THREE.Color(c.s)); return }
  if (f === 'cap' && /\/bucket\./.test(good.src!)) { bucket(m, k); return }
  if (room.kind === 'frame') { const own = f === 'frame'
    if (own) { const s = fit(k, room.w, room.h), b = m.n; m.sheet(1, 1, (u, v) => [(u - 0.5) * s.w, (v - 0.5) * s.h, 0.026], (u, v) => [k.u0 + (k.u1 - k.u0) * u, k.v0 + (k.v1 - k.v0) * v], WHITE); m.box(-s.w / 2 + 0.004, s.w / 2 - 0.004, -s.h / 2 + 0.004, s.h / 2 - 0.004, 0, 0.024, ink); void b }
    else framed(m, k, f === 'poster' ? Math.min(room.w, room.h * k.ar + 0.02) : room.w, room.h, ink, f === 'poster' ? WHITE : new THREE.Color(c.tag), f === 'poster' ? 1 : 0.84)
    return }
  if (GARMENT.has(f)) { const s = fit(k, room.w, room.h)
    if (room.kind === 'dress') garment(m, k, s.w, s.h, 0.02, 0.15, fine, WHITE)
    else { hanger(m, s.w, wood, steel); garment(m, k, s.w, s.h, -0.075, 0.06, fine, WHITE); const b = m.n; m.box(-0.028, 0.028, -0.09, 0, 0, 0.002, new THREE.Color(good.real ? c.real : c.tag)); m.place(b, s.w * 0.2, -0.2, 0.075, 0.12) }
    return }
  if (f === 'tote') { const s = fit(k, room.w * 0.7, room.h); garment(m, k, s.w, s.h, 0, 0.035, fine, WHITE); return }
  const s = fit(k, room.w, Math.min(room.h, TALL[f] ?? 0.24)); puffed(m, k, s.w, s.h, f === 'mug' ? s.w * 0.4 : f === 'cap' ? s.w * 0.42 : f === 'pillow' ? 0.07 : 0.012, Math.max(6, fine))
}

/** the plan's own stock where the goods now stand is taken out before it is packed (its shelves and rails stay) */
export function clearStock(p: ShopPlan, boxes: {m: THREE.Matrix4; c: THREE.Color}[], shirts: unknown[]): void {
  shirts.length = 0
  const at = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), inside = (r: Rect | undefined, m = 0.02) => !!r && at.x > r.x0 - m && at.x < r.x1 + m && at.z > r.z0 - m && at.z < r.z1 + m, th = (id: string) => p.things.find(t => t.id === id)
  for (let i = boxes.length - 1; i >= 0; i--) { boxes[i]!.m.decompose(at, q, sc); const y = at.y - p.y
    if ((inside(th('table')) && y > 0.852) || (inside(th('scarves')) && y > 0.7 && y < 1.6 && sc.y < 1.25) || (inside(th('caps')) && y > 1.03 && sc.z < 0.3)) boxes.splice(i, 1) }
}

export function createShopGoods(o: {scene: THREE.Scene; plan: ShopPlan; lite: boolean; colours: GoodsColours; keep: <T extends {dispose(): void}>(x: T) => T}): ShopGoods {
  const {scene, plan, lite, colours: C} = o, SIZE = lite ? 1024 : 2048, N = 6, CELL = SIZE / N
  let list: readonly Placed[] = [], out: readonly string[] = [], stock: THREE.Mesh | null = null, asked = '', gone = false, wanted = false, gen = 0, shown: ReadonlySet<string> = new Set()
  let cells = new Map<string, Cell>(), hand: {key: string; root: THREE.Group; free: () => void} | null = null
  const sheet = (px: number) => { const c = document.createElement('canvas'); c.width = c.height = px; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lite ? 4 : 8; return {c, g: c.getContext('2d')!, t} }
  const cloth = (t: THREE.Texture) => new THREE.MeshStandardMaterial({map: t, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.86})
  let atlas: ReturnType<typeof sheet> | null = null, mat: THREE.MeshStandardMaterial | null = null
  const white: [number, number] = [0.5 / N, 1 - 0.5 / N]
  const srcOf = (g: FloorGood) => g.src ?? `drawn:${g.form}`
  const put = (g: CanvasRenderingContext2D, pic: CanvasImageSource, x: number, y: number, n: number, size: number): Cell => { const pad = 2, k = cutOut(pic, Math.round(n - pad * 2)), [x0, y0, x1, y1] = k.box
    // a colour bleed under the cut edge, so no pale line shows round the cloth
    g.drawImage(k.c, x + pad, y + pad); const e = 0.6
    return {u0: (x + pad + x0 + e) / size, u1: (x + pad + x1 - e) / size, v0: 1 - (y + pad + y1 - e) / size, v1: 1 - (y + pad + y0 + e) / size, ar: (x1 - x0) / (y1 - y0), tone: k.tone} }

  /** the full rails, the piles and the shelves: what is for sale on the slots, again, so nothing in the shop is a nameless shirt */
  function restock(m: Cloth): void {
    const can = [...new Map(list.map(p => [srcOf(p.good), p.good])).values()].filter(g => cells.has(srcOf(g))), all = can.filter(g => GARMENT.has(g.form)), heads = can.filter(g => g.form === 'cap'), season = [...all.filter(g => g.form === 'shirt'), ...all]
    // a pale tee and a coloured one by turns, so a rail is never one long white row
    const pale = all.filter(g => { const t = cells.get(srcOf(g))!.tone; return Math.min(t.r, t.g, t.b) > 0.45 }), deep = all.filter(g => !pale.includes(g)), cloths = pale.length && deep.length ? Array.from({length: Math.max(pale.length, deep.length)}, (_, i) => [deep[i % deep.length]!, pale[i % pale.length]!]).flat() : all
    const steel = new THREE.Color(0.62, 0.63, 0.66); for (const b of plan.stock!.bars) m.box(b.x - 0.011, b.x + 0.011, b.y - 0.011, b.y + 0.011, b.z0, b.z1, steel)
    const nth = {rail: 0, pile: 0, head: 0, dress: 0}
    for (const s of plan.stock!.places) { const i = nth[s.kind]++, of = s.kind === 'head' ? heads : s.kind === 'dress' ? season : cloths; if (!of.length) continue
      // on a rail three of a kind hang together; a pile is one design
      const g = of[(s.kind === 'rail' ? Math.floor(i / 3) : s.kind === 'pile' ? i * 3 + (i >> 3) : i) % of.length]!, k = cells.get(srcOf(g))!, b = m.n
      if (s.kind === 'pile') pile(m, k, 0.32, 0.27, s.n, i)
      else if (s.kind === 'rail') { const f = fit(k, 0.6, 0.76); garment(m, k, f.w, f.h, -0.04, 0.05, lite ? 4 : 6, WHITE); m.box(-0.004, 0.004, -0.06, 0.012, -0.004, 0.004, steel) }
      else if (s.kind === 'dress') { const f = fit(k, 0.74, 0.8); garment(m, k, f.w, f.h, 0.05, 0.17, lite ? 8 : 12, WHITE) }
      else model(m, g, k, C, {kind: 'cap', w: 0.3, h: 0.3, deep: 0}, 6, i)
      m.place(b, s.world.x, s.y, s.world.z, s.face + (s.kind === 'dress' ? 0 : Math.sin(i * 7.3) * 0.05)) }
  }
  function rebuild(): void {
    if (!mat || gone) return
    const m = new Cloth(white), fine = lite ? 8 : 12, on = new Set<string>()
    list.forEach((p, i) => { const k = cells.get(srcOf(p.good)); if (!k) return; on.add(p.slot.id); if (out.includes(p.slot.id)) return
      const s = p.slot, room = {kind: s.kind, w: s.w, h: s.h, deep: s.deep ?? 0}, from = m.n; model(m, p.good, k, C, room, fine, i); m.place(from, s.x, s.y, s.z, s.face)
      // the second and third of the same behind it on the hook, turned a little
      if (s.kind === 'hang') { const b = m.n; model(m, p.good, k, C, room, 4, i); m.place(b, s.x - Math.sin(s.face) * 0.11, s.y, s.z - Math.cos(s.face) * 0.11, s.face + 0.05) }
      // the low rail under the wall is the same goods again, stock behind the display (looked at, never a claim of how many)
      if (s.kind === 'hang' && !plan.stock) { const b = m.n; model(m, p.good, k, C, {...room, h: 0.66, w: 0.56}, 5, i); m.place(b, s.x, plan.y + 0.99, s.z, s.face) } })
    if (plan.stock) restock(m)
    shown = on
    if (stock) { scene.remove(stock); stock.geometry.dispose(); stock = null }
    if (!m.n) return
    stock = new THREE.Mesh(m.build(), mat); stock.name = `shop-goods-${plan.id}`; stock.castShadow = !lite; stock.receiveShadow = true; scene.add(stock)
  }
  async function fetchAll(): Promise<void> {
    const my = ++gen, srcs = [...new Map(list.map(p => [srcOf(p.good), p.good])).entries()].slice(0, N * N - 1)
    const got = await Promise.all(srcs.map(async ([k, g]) => { try { return {k, im: g.src ? await load(g.src) : g.form === 'scarf' ? scarfPicture(C.p, C.s, 256) : null, form: g.form} } catch { return k.startsWith('drawn:') || g.key.startsWith('real:') ? null : {k, im: null, form: g.form} /* no picture came: plain club cloth, never an empty table (a real product is left out instead) */ } }))
    if (gone || my !== gen) return
    if (!atlas) { atlas = sheet(SIZE); mat = cloth(atlas.t) }
    atlas.g.clearRect(0, 0, SIZE, SIZE); atlas.g.fillStyle = 'white'; atlas.g.fillRect(0, 0, CELL, CELL); cells = new Map()
    let i = 1
    for (const r of got) { if (!r) continue
      if (!r.im) { cells.set(r.k, {u0: white[0], u1: white[0], v0: white[1], v1: white[1], ar: 1, tone: new THREE.Color(C.p)}); continue }
      try { cells.set(r.k, put(atlas.g, r.im, (i % N) * CELL, Math.floor(i / N) * CELL, CELL, SIZE)); i++ } catch { /* a picture the browser may not read: its slot is left out */ }
      if (i % 6 === 0) { await new Promise(res => setTimeout(res, 0)); if (gone || my !== gen) return } }
    atlas.t.needsUpdate = true; rebuild()
  }
  return {
    set(l) { const sig = l.map(p => p.slot.id + p.good.key).join('|'); if (sig === asked) return; asked = sig; list = l; if (wanted) void fetchAll() },
    empty(ids) { if (ids.join() === out.join()) return; out = [...ids]; rebuild() },
    near(d) { if (!wanted && d < NEAR && list.length) { wanted = true; void fetchAll() } if (stock) stock.visible = d < FAR },
    shown: () => shown,
    held(g, folded = false) {
      const key = g ? g.key + (folded ? ':f' : '') : ''
      if (hand && hand.key === key) return hand.root
      if (hand) { scene.remove(hand.root); hand.free(); hand = null }
      if (!g) return null
      const root = new THREE.Group(); root.name = 'shop-held'
      const px = lite ? 512 : 1024, s = sheet(px), hm = cloth(s.t), free: (() => void)[] = [() => { s.t.dispose(); hm.dispose() }], me = {key, root, free: () => { for (const f of free) f() }}
      hand = me; scene.add(root)
      const garb = GARMENT.has(g.form), room = {kind: folded ? 'fold' : garb || g.form === 'tote' || g.form === 'scarf' ? 'hang' : g.form === 'frame' || g.form === 'poster' ? 'frame' : 'shelf', w: folded ? 0.4 : 0.66, h: g.form === 'scarf' ? 0.75 : garb ? 0.8 : 0.62, deep: 0}
      // its picture is read again, larger, and it is in his hands when it has come (the atlas's own copy until then)
      void (async () => { let k: Cell | null = null; const wh: [number, number] = [0.006, 0.006]
        try { const im = g.src ? await load(g.src.replace(/([?&]s=)400$/, '$1800')) : g.form === 'scarf' ? scarfPicture(C.p, C.s, 512) : null
          if (gone || hand !== me) return
          k = im ? put(s.g, im, 0, 0, px - 8, px) : {u0: 0, u1: 0, v0: 0, v1: 0, ar: 1, tone: new THREE.Color(C.p)}
          s.g.fillStyle = 'white'; s.g.fillRect(0, px - 8, 16, 8); s.t.needsUpdate = true
        } catch { return }
        const m = new Cloth(wh); model(m, g, k, C, room, lite ? 14 : 20, 1)
        const mesh = new THREE.Mesh(m.build(), hm); mesh.castShadow = true; free.push(() => mesh.geometry.dispose()); root.add(mesh) })()
      return root
    },
    dispose() { gone = true; if (stock) { scene.remove(stock); stock.geometry.dispose() } if (hand) { scene.remove(hand.root); hand.free() } atlas?.t.dispose(); mat?.dispose() },
  }
}

/** the shop's paper bag, with its two cords and the shop's own colour on it (no words, no crest) */
export function paperBag(c: GoodsColours, keep: <T extends {dispose(): void}>(x: T) => T): THREE.Group {
  const g = new THREE.Group(), paper = new THREE.Color(c.tag), band = new THREE.Color(c.p), m = new Cloth([0, 0])
  const wall = (x0: number, z0: number, x1: number, z1: number) => { const f = (s: number, t: number): [number, number, number] => { const k = 1 + 0.06 * t; return [(x0 + (x1 - x0) * s) * k, -0.42 + 0.34 * t, (z0 + (z1 - z0) * s) * k] }; m.plain(4, 1, (s, t) => f(s, t * 0.3), paper); m.plain(4, 1, (s, t) => f(s, 0.3 + t * 0.3), band); m.plain(4, 1, (s, t) => f(s, 0.6 + t * 0.4), paper) }
  wall(-0.13, 0.055, 0.13, 0.055); wall(0.13, 0.055, 0.13, -0.055); wall(0.13, -0.055, -0.13, -0.055); wall(-0.13, -0.055, -0.13, 0.055)
  for (const z of [0.058, -0.058]) m.plain(10, 3, (s, t) => { const a = Math.PI * s, b = t * Math.PI * 2, r = 0.004; return [Math.cos(a) * 0.06 + Math.cos(b) * r, -0.08 + Math.sin(a) * 0.09, z * (1 - 0.9 * Math.sin(a)) + Math.sin(b) * r] }, new THREE.Color(c.wood))
  const mesh = new THREE.Mesh(keep(m.build()), keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9, side: THREE.DoubleSide}))); mesh.castShadow = true; g.add(mesh); return g
}
