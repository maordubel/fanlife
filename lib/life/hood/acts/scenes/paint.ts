/**
 * LIFE · the hood — THE CLOSE-UP BRUSHES: what every hands scene paints with (round 4). Real light on real things,
 * drawn in code: a lamp pool on a table, wood with grain, metal with a highlight, paper with a soft shadow, a coin that
 * catches the light, a vignette. Deterministic (a seed, no dice), so a scene draws the same every frame. Sizes take
 * `u`, the scene's unit (its width / 640), so a scene drawn on a bigger canvas is the same picture.
 */
import {LOOK} from './look'

export type G = CanvasRenderingContext2D

/* THE PICTURE HAS NO EDGES: a scene is drawn in its own W × H, and on a phone there is more screen above and below it. A
   rectangle (a wall, a floor, a room, a photograph) that reaches the picture's edge is carried on to the edge of the
   screen, so nobody ever sees where the picture stops. `spread` is called before a scene is drawn, `unspread` after. */
const out = {on: false, x: 0, y: 0, W: 0, H: 0, l: 0, t: 0, r: 0, b: 0}
type Box = [number, number, number, number]
function carried(g: G, x: number, y: number, w: number, h: number): Box {
  if (!out.on || x > 1 || x + w < out.W - 1) return [x, y, w, h]
  const m = g.getTransform(); if (Math.abs(m.a - 1) > 0.001 || Math.abs(m.b) > 0.001 || Math.abs(m.e - out.x) > 40 || Math.abs(m.f - out.y) > 40) return [x, y, w, h]
  const t = y <= 1 ? Math.min(y, out.t) : y, b = y + h >= out.H - 1 ? Math.max(y + h, out.b) : y + h
  return [Math.min(x, out.l), t, Math.max(x + w, out.r) - Math.min(x, out.l), b - t]
}
export function spread(g: G, W: number, H: number, x: number, y: number, cw: number, ch: number): void {
  Object.assign(out, {on: true, W, H, x, y, l: -x - 40, t: -y - 40, r: cw - x + 40, b: ch - y + 40}); g.translate(x, y)
  const plain = CanvasRenderingContext2D.prototype.fillRect
  g.fillRect = function (this: G, a: number, b: number, c: number, d: number) { plain.apply(this, carried(this, a, b, c, d)) }
}
export function unspread(g: G): void { out.on = false; delete (g as {fillRect?: unknown}).fillRect; g.setTransform(1, 0, 0, 1, 0, 0) }

// The first paint stays synchronous. The next frame picks up the local asset once decoded.
const plates = new Map<string, HTMLImageElement>()
export function texture(g: G, path: string, x: number, y: number, w: number, h: number, amount = 1, blend: GlobalCompositeOperation = 'source-over'): boolean {
  if (typeof Image === 'undefined') return false
  let image = plates.get(path)
  if (!image) {
    image = new Image()
    image.decoding = 'async'
    image.src = path
    plates.set(path, image)
  }
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false
  ;[x, y, w, h] = carried(g, x, y, w, h)
  const factor = Math.min(image.naturalWidth / w, image.naturalHeight / h)
  g.save()
  g.globalAlpha *= amount
  g.globalCompositeOperation = blend
  g.drawImage(image, (image.naturalWidth - w * factor) / 2, (image.naturalHeight - h * factor) / 2, w * factor, h * factor, x, y, w, h)
  g.restore()
  return true
}
/** a photograph with its top and its foot faded out, and the same one as a blur to lay behind it: made once each */
const photos = new Map<number, {sharp: HTMLCanvasElement; soft: HTMLCanvasElement}>()
function photo(src: HTMLImageElement, slot: number, w: number, h: number): {sharp: HTMLCanvasElement; soft: HTMLCanvasElement} | null {
  const had = photos.get(slot); if (had) return had
  if (typeof document === 'undefined') return null
  const make = (cw: number, ch: number): [HTMLCanvasElement, G | null] => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return [c, c.getContext('2d')] }
  const [sharp, a] = make(Math.round(w) - 4, Math.round(h) - 4), [tiny, b] = make(14, 18), [soft, c] = make(56, 72); if (!a || !b || !c) return null
  const from = [(slot % 2) * w + 2, (slot >> 1) * h + 2, w - 4, h - 4] as const
  a.drawImage(src, ...from, 0, 0, sharp.width, sharp.height); a.globalCompositeOperation = 'destination-in'; a.fillStyle = lin(a, 0, 0, 0, sharp.height, [[0, alpha(LOOK.night, 0)], [0.13, LOOK.night], [0.9, LOOK.night], [1, alpha(LOOK.night, 0)]]); a.fillRect(0, 0, sharp.width, sharp.height)
  b.drawImage(src, ...from, 0, 0, 14, 18); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(tiny, 0, 0, 56, 72)
  const made = {sharp, soft}; photos.set(slot, made); return made
}
/** Use a single local sheet, with two pixels of bleed inside each frame. */
export function surface(g: G, slot: number, W: number, H: number): boolean {
  const path = '/life/art/matchday.webp'
  if (typeof Image === 'undefined') return false
  let src = plates.get(path)
  if (!src) {
    src = new Image()
    src.decoding = 'async'
    src.src = path
    plates.set(path, src)
  }
  if (!src.complete || !src.naturalWidth) return false
  const w = src.naturalWidth / 2, h = src.naturalHeight / 2
  const [x0, y0, W1, H1] = carried(g, 0, 0, W, H), k = Math.min((w - 4) / W1, (h - 4) / H1)
  // a phone has more screen above and below than the photograph: the thing stays where its painted dial, its needle and its aerial are drawn, and the room goes
  // on around it out of focus (carried to the edges it grew half as big again, and the aerial stood on the speaker's cloth, 26.12.2026)
  if (slot < 2 && W1 <= H1 * 1.15 && (H1 > H * 1.02 || W1 > W * 1.02)) {
    const near = photo(src, slot, w, h); if (near) {
      g.fillStyle = LOOK.night; g.fillRect(0, 0, W, H); g.save(); g.imageSmoothingEnabled = true; g.globalAlpha *= 0.62; g.drawImage(near.soft, x0, y0, W1, H1); g.restore()
      g.drawImage(near.sharp, 0, 0, W, H); return true
    }
  }
  // a photographed thing (the radio, the telephone) on a wide screen keeps the size its painted dial was made for: a lit close-up with the dark room either side
  if (slot < 2 && W1 > H1 * 1.15) {
    const pw = H1 * W / H, px = W / 2 - pw / 2, edge = pw * 0.16
    g.fillStyle = LOOK.night; g.fillRect(0, 0, W, H); g.drawImage(src, (slot % 2) * w + 2, (slot >> 1) * h + 2, w - 4, h - 4, px, y0, pw, H1)
    for (const [from, to] of [[px - 1, px + edge], [px + pw + 1, px + pw - edge]] as const) { g.fillStyle = lin(g, from, 0, to, 0, [[0, LOOK.night], [1, alpha(LOOK.night, 0)]]); CanvasRenderingContext2D.prototype.fillRect.call(g, Math.min(from, to), y0, edge + 1, H1) }
    return true
  }
  g.drawImage(src, (slot % 2) * w + (w - W1 * k) / 2, (slot >> 1) * h + (h - H1 * k) / 2, W1 * k, H1 * k, x0, y0, W1, H1)
  return true
}

export const TAU = Math.PI * 2
/** a colour with an alpha (hex in, rgba out) */
export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', ''), f = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const n = parseInt(f, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`
}
/** a blend of two hex colours (k 0 → a, 1 → b), as hex */
export function mix(a: string, b: string, k: number): string {
  const p = (h: string) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  const x = p(a), y = p(b), c = x.map((v, i) => Math.round(v + (y[i]! - v) * k))
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
}
export const hash = (n: number): number => { const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h) }

export function rr(g: G, x: number, y: number, w: number, h: number, r: number, fresh = true): void {
  const k = Math.max(0, Math.min(r, w / 2, h / 2))
  if (fresh) g.beginPath()
  g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k); g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath()
}
/** a soft shadow under the next fill (clear it with `noShadow`) */
export function shade(g: G, blur: number, dy: number, a = 0.5, dx = 0): void { g.shadowColor = alpha(LOOK.shadow, a); g.shadowBlur = blur; g.shadowOffsetY = dy; g.shadowOffsetX = dx }
export function noShadow(g: G): void { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0 }
export function lin(g: G, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr }
export function rad(g: G, x: number, y: number, r0: number, r1: number, stops: [number, string][], x1 = x, y1 = y): CanvasGradient { const gr = g.createRadialGradient(x, y, r0, x1, y1, r1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr }
export function disc(g: G, x: number, y: number, r: number, fill: string | CanvasGradient): void { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fill() }

/** the room behind a close-up: dark, with the lamp's pool where the hands work */
export function room(g: G, W: number, H: number, o: {base?: string; lit?: string; lamp?: {x: number; y: number}; r?: number} = {}): void {
  g.fillStyle = o.base ?? LOOK.room; g.fillRect(0, 0, W, H)
  const l = o.lamp ?? {x: 0.5, y: 0.35}
  g.fillStyle = rad(g, W * l.x, H * l.y, 0, Math.max(W, H) * (o.r ?? 0.75), [[0, alpha(o.lit ?? LOOK.roomLit, 1)], [1, alpha(o.lit ?? LOOK.roomLit, 0)]]); g.fillRect(0, 0, W, H)
}
/** a wooden surface with grain running across, lit from the lamp */
export function wood(g: G, x: number, y: number, w: number, h: number, o: {base?: string; dark?: string; light?: string; seed?: number; vertical?: boolean; r?: number} = {}): void {
  const base = o.base ?? LOOK.wood, dark = o.dark ?? LOOK.woodDark, light = o.light ?? LOOK.woodLight, seed = o.seed ?? 1
  if (!o.r) [x, y, w, h] = carried(g, x, y, w, h)
  g.save(); rr(g, x, y, w, h, o.r ?? 0); g.clip()
  g.fillStyle = o.vertical ? lin(g, x, y, x + w, y, [[0, dark], [0.5, base], [1, dark]]) : lin(g, x, y, x, y + h, [[0, light], [0.45, base], [1, dark]]); g.fillRect(x, y, w, h)
  g.lineWidth = 1.2
  const n = 26
  for (let i = 0; i < n; i++) {
    const k = hash(seed * 31 + i), y0 = (o.vertical ? x : y) + (i / n) * (o.vertical ? w : h) + k * 6, amp = 2 + k * 5
    g.strokeStyle = alpha(i % 3 ? LOOK.woodGrain : light, 0.18 + 0.2 * k); g.beginPath()
    for (let s = 0; s <= 24; s++) {
      const t = s / 24, along = (o.vertical ? y : x) + t * (o.vertical ? h : w), off = Math.sin(t * 7 + k * 9) * amp + Math.sin(t * 23 + k * 3) * amp * 0.3
      if (o.vertical) g[s ? 'lineTo' : 'moveTo'](y0 + off, along); else g[s ? 'lineTo' : 'moveTo'](along, y0 + off)
    }
    g.stroke()
  }
  // long boards from side to side, a dark joint and its lit edge: the plate that lay here was a wall of bricks and burnt orange (25.12.2026)
  { const len = o.vertical ? w : h, many = Math.max(1, Math.min(6, Math.round(len / 150)))
    for (let i = 1; i < many; i++) { const at = (o.vertical ? x : y) + len * i / many; for (const [d, c, a] of [[0, LOOK.shadow, 0.5], [3, light, 0.2]] as const) { g.fillStyle = alpha(c, a); if (o.vertical) g.fillRect(at + d, y, 3, h); else g.fillRect(x, at + d, w, 3) } }
    for (let i = 0; i < many; i++) { const k = hash(seed * 11 + i), at = (o.vertical ? x : y) + len * i / many; g.fillStyle = alpha(k > 0.5 ? light : dark, 0.12 * Math.abs(k - 0.5) * 2); if (o.vertical) g.fillRect(at, y, len / many, h); else g.fillRect(x, at, w, len / many) } }
  // a knot or two
  for (let i = 0; i < 2; i++) { const kx = x + w * hash(seed + i * 7), ky = y + h * hash(seed * 3 + i); g.strokeStyle = alpha(dark, 0.35); for (let r = 3; r < 16; r += 4) { g.beginPath(); g.ellipse(kx, ky, r * 2.2, r, 0, 0, TAU); g.stroke() } }
  g.restore()
}
/** a table top seen from above, the lamp's pool on it, darker at the edges */
export function tabletop(g: G, W: number, H: number, o: {base?: string; lit?: string; lamp?: {x: number; y: number}; seed?: number; cloth?: boolean; /** the scarf that lies on the photographed cloth takes this club's colour (it is red, and red is a rival's at half the clubs) */ scarf?: string} = {}): void {
  if (surface(g, o.cloth ? 3 : 2, W, H)) {
    if (o.cloth && o.scarf) for (const p of [[0, -0.6, 0.56, -0.6, 0.56, 0, 0, 0.27], [0, 0.5, 0.44, 0.96, 0.44, 1.6, 0, 1.6]] as const) {
      g.save(); g.beginPath(); g.moveTo(-W * 0.3 + p[0], H * p[1]); g.lineTo(W * p[2], H * p[3]); g.lineTo(W * p[4], H * p[5]); g.lineTo(-W * 0.3, H * p[7]); g.closePath()
      g.globalCompositeOperation = 'hue'; g.fillStyle = o.scarf; g.fill(); g.restore()
    }
    return
  }
  if (o.cloth) {
    g.fillStyle = o.base ?? LOOK.cloth; g.fillRect(0, 0, W, H)
    g.strokeStyle = alpha(LOOK.white, 0.035); g.lineWidth = 1
    texture(g, '/life/town/tex/fabric/denim.webp', 0, 0, W, H, 0.65, 'soft-light')
    for (let i = -H; i < W; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke() }
  } else wood(g, 0, 0, W, H, {base: o.base ?? LOOK.table, light: o.lit ?? LOOK.tableLit, seed: o.seed ?? 3})
  const l = o.lamp ?? {x: 0.45, y: 0.35}
  g.fillStyle = rad(g, W * l.x, H * l.y, 0, Math.max(W, H) * 0.7, [[0, alpha(LOOK.glowSoft, 0.22)], [0.5, alpha(LOOK.glow, 0.06)], [1, alpha(LOOK.shadow, 0.55)]]); g.fillRect(0, 0, W, H)
}
/** the dark round the edge of the picture (where the eye does not need to go) */
export function vignette(g: G, W: number, H: number, a = 0.55): void {
  g.fillStyle = rad(g, W / 2, H * 0.45, Math.min(W, H) * 0.35, Math.max(W, H) * 0.78, [[0, alpha(LOOK.shadow, 0)], [1, alpha(LOOK.shadow, a)]]); g.fillRect(0, 0, W, H)
}
/** the paper grain of the whole picture. It lies still: redrawn anew each frame it reads as flicker on a phone */
export function grain(g: G, W: number, H: number, a = 0.06, n = 260): void {
  for (let i = 0; i < n; i++) { const k = hash(39 + i), x = hash(i * 7 + 3) * W, y = k * H; g.fillStyle = alpha(k > 0.5 ? LOOK.white : LOOK.shadow, a); g.fillRect(x, y, 1.6, 1.6) }
}
/** a sheet of paper lying on something: a soft shadow, a faint fibre, a lighter top edge */
export function paper(g: G, cx: number, cy: number, w: number, h: number, o: {rot?: number; color?: string; lift?: number; r?: number} = {}): void {
  g.save(); g.translate(cx, cy); g.rotate(o.rot ?? 0)
  const lift = o.lift ?? 0
  shade(g, 10 + lift * 30, 4 + lift * 16, 0.45 + lift * 0.15)
  rr(g, -w / 2, -h / 2, w, h, o.r ?? 3); g.fillStyle = o.color ?? LOOK.paper; g.fill(); noShadow(g)
  g.fillStyle = lin(g, 0, -h / 2, 0, h / 2, [[0, alpha(LOOK.white, 0.25)], [1, alpha(LOOK.paperDark, 0.18)]]); g.fill()
  g.restore()
}
/** a coin lying flat: its rim, its face, the lamp's glint (`kind`: copper, silver or a washer with its hole) */
export function coin(g: G, x: number, y: number, r: number, kind: 'copper' | 'silver' | 'washer', o: {lift?: number; tilt?: number; seed?: number} = {}): void {
  const lift = o.lift ?? 0, base = kind === 'copper' ? LOOK.copper : kind === 'silver' ? LOOK.silver : LOOK.washer, hi = kind === 'copper' ? LOOK.copperHi : kind === 'silver' ? LOOK.silverHi : LOOK.chrome
  g.save(); g.translate(x, y); g.scale(1, 1 - (o.tilt ?? 0) * 0.5)
  shade(g, 6 + lift * 22, 3 + lift * 14, 0.6)
  disc(g, 0, 0, r, mix(base, LOOK.shadow, 0.35)); noShadow(g)
  disc(g, 0, -r * 0.04, r * 0.94, rad(g, -r * 0.35, -r * 0.4, r * 0.05, r * 1.1, [[0, hi], [0.45, base], [1, mix(base, LOOK.shadow, 0.4)]]))
  if (kind === 'washer') { disc(g, 0, 0, r * 0.38, mix(LOOK.shadow, base, 0.2)); g.strokeStyle = alpha(LOOK.white, 0.25); g.lineWidth = r * 0.06; g.beginPath(); g.arc(0, 0, r * 0.4, Math.PI * 1.1, Math.PI * 1.7); g.stroke() }
  else {
    g.strokeStyle = alpha(mix(base, LOOK.shadow, 0.5), 0.7); g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.arc(0, -r * 0.04, r * 0.78, 0, TAU); g.stroke()
    // the figure on the face: a profile, a sprig, a number, each a raised shape (no letters)
    g.fillStyle = alpha(mix(base, LOOK.shadow, 0.3), 0.55)
    const s = o.seed ?? 0
    if (s % 2 === 0) { g.beginPath(); g.ellipse(r * 0.05, -r * 0.06, r * 0.32, r * 0.42, 0.2, 0, TAU); g.fill() }
    else { for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(-r * 0.3 + k * r * 0.15, -r * 0.05 - Math.abs(k - 2) * r * 0.08, r * 0.07, r * 0.2, -0.6 + k * 0.3, 0, TAU); g.fill() } }
    g.fillStyle = alpha(LOOK.white, 0.55); g.beginPath(); g.ellipse(-r * 0.38, -r * 0.45, r * 0.22, r * 0.08, -0.7, 0, TAU); g.fill()
  }
  g.restore()
}
/** a ring of light that grows from a point (a target, a "here") */
export function beacon(g: G, x: number, y: number, r: number, now: number, color: string, still = false): void {
  const k = still ? 0.5 : (now * 1.2) % 1
  g.strokeStyle = alpha(color, 0.9 * (1 - k)); g.lineWidth = 3 + 3 * (1 - k); g.beginPath(); g.arc(x, y, r * (0.7 + 0.6 * k), 0, TAU); g.stroke()
}
/** a stamp-style check or cross over a thing, landing (k 0..1) */
export function verdictMark(g: G, x: number, y: number, r: number, ok: boolean, color: string, k = 1): void {
  g.save(); g.translate(x, y); g.scale(1 + (1 - k) * 0.8, 1 + (1 - k) * 0.8); g.globalAlpha *= Math.min(1, k * 1.5)
  g.strokeStyle = color; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath()
  if (ok) { g.moveTo(-r * 0.5, 0); g.lineTo(-r * 0.12, r * 0.4); g.lineTo(r * 0.55, -r * 0.45) } else { g.moveTo(-r * 0.45, -r * 0.45); g.lineTo(r * 0.45, r * 0.45); g.moveTo(r * 0.45, -r * 0.45); g.lineTo(-r * 0.45, r * 0.45) }
  g.stroke(); g.restore()
}
/** a speaker's hiss drawn as snow: white noise that thins with `clear` (0 snow … 1 none) */
export function snow(g: G, x: number, y: number, w: number, h: number, frame: number, density: number): void {
  const n = Math.floor(900 * density)
  for (let i = 0; i < n; i++) { const a = hash(frame * 17 + i * 3), b = hash(frame * 5 + i * 11); g.fillStyle = alpha(LOOK.white, 0.15 + 0.5 * hash(i + frame)); g.fillRect(x + a * w, y + b * h, 2, 2) }
}
