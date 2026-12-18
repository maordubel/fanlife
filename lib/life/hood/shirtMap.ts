/**
 * LIFE · the hood — THE WHOLE SHIRT ON HIS BODY (look round, 1.12.2026: "the shirt should look like the real shirt, a
 * whole SVG"). Stage A read the stripes and the colours of the season's kit SVG onto a strip that went round him; this
 * lays the drawing itself on his body: the chest shows what the shirt shows (the crest, the maker, the sponsor, the
 * collar, the trim, the pattern), the back is the same shirt without the crest, the maker and the sponsor, and the
 * sleeves are the drawing's own sleeves, shoulder to cuff.
 *
 * The map (one texture per shirt, `SHIRT_W` x `SHIRT_H`, canvas top is v = 1):
 *   - the torso, v 0 (hem) to `TORSO_V` (neck): the front panel u 0.25 to 0.75, the back panel u 0.75 to 1.25 (it wraps);
 *   - the sleeves, v `SLEEVE_V` to 1: the left sleeve u 0 to 0.5, the right 0.5 to 1, shoulder to cuff along u.
 * `shirtUv` gives a body's shirt those coordinates from its bind pose (the bodies carry no second UV set of their own);
 * `paintShirtSvg` lays the drawing into them. Every studio-cut kit SVG draws its shirt in the same place, whatever its
 * viewBox: x 0..340, y 20..320, the torso between x 94 and 246 (kitWear.ts → TORSO).
 * Pure: numbers and strings; the painter takes a 2D context and two drawn images handed in.
 */
export const SHIRT_W = 512, SHIRT_H = 512
export const TORSO_V = 0.78, SLEEVE_V = 0.8
/** where the shirt lies in every kit drawing (svg user units) */
export const SVG_SHIRT = {torso: {x0: 94, x1: 246, y0: 24, y1: 316}, sleeve: {width: 72, left: {a: {x: 100, y: 52}, b: {x: 32, y: 158}}, right: {a: {x: 240, y: 52}, b: {x: 308, y: 158}}}} as const

/**
 * The shirt's coordinates for a body in its bind pose (positions x, y, z of each vertex, the body facing +z). A vertex
 * out past the chest's width high up is a sleeve; everything else is the torso, its front planar (so the crest is not
 * stretched round a cylinder) and its back the same, the two meeting at his sides.
 */
export function shirtUv(pos: ArrayLike<number>, count: number): {uv: Float32Array; part: Uint8Array} {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i < count; i++) { const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = Math.max(1e-6, y1 - y0)
  // the chest's half width: the widest the shirt is below the arms
  let half = 0
  for (let i = 0; i < count; i++) if (pos[i * 3 + 1]! < y0 + h * 0.55) half = Math.max(half, Math.abs(pos[i * 3]! - cx))
  half = Math.max(1e-6, half * 1.04)
  const isSleeve = (x: number, y: number) => Math.abs(x - cx) > half && y > y0 + h * 0.5
  // the torso's top: the neck (the highest point of what is not a sleeve)
  let neck = y0, reach = half
  for (let i = 0; i < count; i++) { const x = pos[i * 3]!, y = pos[i * 3 + 1]!; if (isSleeve(x, y)) reach = Math.max(reach, Math.abs(x - cx)); else neck = Math.max(neck, y) }
  // each sleeve's axis height and depth (its middle), for the angle round the arm
  const mid = [{y: 0, z: 0, n: 0}, {y: 0, z: 0, n: 0}]
  for (let i = 0; i < count; i++) { const x = pos[i * 3]!, y = pos[i * 3 + 1]!; if (!isSleeve(x, y)) continue; const m = mid[x < cx ? 0 : 1]!; m.y += y; m.z += pos[i * 3 + 2]!; m.n++ }
  for (const m of mid) if (m.n) { m.y /= m.n; m.z /= m.n }
  const uv = new Float32Array(count * 2), part = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!
    if (isSleeve(x, y)) {
      const side = x < cx ? 0 : 1, m = mid[side]!, t = Math.min(1, Math.max(0, (Math.abs(x - cx) - half) / Math.max(1e-6, reach - half)))
      const a = Math.atan2(z - m.z, y - m.y) / (Math.PI * 2) + 0.5
      uv[i * 2] = side * 0.5 + t * 0.5; uv[i * 2 + 1] = SLEEVE_V + (1 - SLEEVE_V) * Math.min(1, Math.max(0, a)); part[i] = 1 + side
    } else {
      const k = Math.min(1, Math.max(-1, (x - cx) / half)) * 0.25
      uv[i * 2] = z >= cz ? 0.5 + k : 1 - k
      uv[i * 2 + 1] = Math.min(1, Math.max(0, (y - y0) / Math.max(1e-6, neck - y0))) * TORSO_V
    }
  }
  return {uv, part}
}

/**
 * For a body drawn triangle by triangle (no shared corners): a triangle across the back's middle has corners near u 1 and
 * near u 0; its small ones move up by one (the texture repeats), so it draws the back's middle and not the whole map.
 */
export function mendWrap(uv: Float32Array, part: Uint8Array, count: number): void {
  for (let t = 0; t + 2 < count; t += 3) {
    if (part[t] || part[t + 1] || part[t + 2]) continue
    const a = uv[t * 2]!, b = uv[(t + 1) * 2]!, c = uv[(t + 2) * 2]!
    if (Math.max(a, b, c) - Math.min(a, b, c) <= 0.5) continue
    for (const k of [t, t + 1, t + 2]) if (uv[k * 2]! < 0.5) uv[k * 2] = uv[k * 2]! + 1
  }
}

/** the drawing's viewBox (every kit file has one; the studio's 340 x 300 when it cannot be read) */
export function viewBoxOf(svg: string): {x: number; y: number; w: number; h: number} {
  const m = /<svg\b[^>]*\sviewBox="\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)\s*"/.exec(svg)
  const v = m ? m.slice(1).map(Number) : []
  return v.length === 4 && v.every(Number.isFinite) && v[2]! > 0 && v[3]! > 0 ? {x: v[0]!, y: v[1]!, w: v[2]!, h: v[3]!} : {x: 0, y: 20, w: 340, h: 300}
}
/** the layers the back of a shirt does not carry */
export const FRONT_ONLY = ['club-crest', 'manufacturer', 'sponsor'] as const
/**
 * The drawing ready to be drawn large: a size of its own (`scale` pixels to a unit, so the crest and the sponsor are
 * sharp), and for the back, the crest, the maker and the sponsor taken off.
 */
export function shirtSvg(svg: string, side: 'front' | 'back', scale = 4): string {
  const vb = viewBoxOf(svg)
  let out = svg.replace(/<svg\b([^>]*)>/, (_, a: string) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${Math.round(vb.w * scale)}" height="${Math.round(vb.h * scale)}">`)
  if (side === 'back') for (const l of FRONT_ONLY) out = out.split(`data-layer="${l}"`).join(`data-layer="${l}" display="none"`)
  return out
}

/** a point of the drawing (svg units) on the map, in canvas pixels: where the front panel puts it */
export function frontAt(x: number, y: number, W = SHIRT_W, H = SHIRT_H): {x: number; y: number} {
  const T = SVG_SHIRT.torso
  return {x: W * 0.25 + ((x - T.x0) / (T.x1 - T.x0)) * W * 0.5, y: H * (1 - TORSO_V) + ((y - T.y0) / (T.y1 - T.y0)) * H * TORSO_V}
}

export type ShirtCtx = {
  fillStyle: string | CanvasGradient | CanvasPattern
  fillRect(x: number, y: number, w: number, h: number): void
  save(): void; restore(): void; beginPath(): void; rect(x: number, y: number, w: number, h: number): void; clip(): void
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void
  drawImage(img: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void
  drawImage(img: CanvasImageSource, dx: number, dy: number): void
}

/**
 * Lay the drawing on the map. `front` and `back` are the two drawings made by `shirtSvg` at `scale`, `vb` their viewBox.
 * The ground is the shirt's main colour (what shows through the neck and past the drawing's edge), then the front panel,
 * the back panel (twice: it wraps), and each sleeve turned along its own axis.
 */
export function paintShirtSvg(g: ShirtCtx, front: CanvasImageSource, back: CanvasImageSource, vb: {x: number; y: number; w: number; h: number}, scale: number, ground: string, sleeveGround: string, W = SHIRT_W, H = SHIRT_H): void {
  const T = SVG_SHIRT.torso, px = (x: number) => (x - vb.x) * scale, py = (y: number) => (y - vb.y) * scale
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = ground; g.fillRect(0, H * (1 - TORSO_V) - 2, W, H * TORSO_V + 2)
  g.fillStyle = sleeveGround; g.fillRect(0, 0, W, H * (1 - TORSO_V))
  const sx = px(T.x0), sy = py(T.y0), sw = (T.x1 - T.x0) * scale, sh = (T.y1 - T.y0) * scale, dy = H * (1 - TORSO_V), dh = H * TORSO_V
  g.drawImage(front, sx, sy, sw, sh, W * 0.25, dy, W * 0.5, dh)
  g.drawImage(back, sx, sy, sw, sh, W * 0.75, dy, W * 0.5, dh)
  g.drawImage(back, sx, sy, sw, sh, -W * 0.25, dy, W * 0.5, dh)
  // a sleeve: the drawing turned so its axis (shoulder a to cuff b) runs along the band, its width across it
  const band = H * (1 - SLEEVE_V), S = SVG_SHIRT.sleeve
  for (const [k, s] of [[0, S.left], [1, S.right]] as const) {
    const dx0 = s.b.x - s.a.x, dy0 = s.b.y - s.a.y, L = Math.hypot(dx0, dy0), d = {x: dx0 / L, y: dy0 / L}, n = {x: -d.y, y: d.x}
    const kx = (W * 0.5) / L, ky = band / S.width, ox = vb.x - s.a.x, oy = vb.y - s.a.y
    g.save(); g.beginPath(); g.rect(k * W * 0.5, 0, W * 0.5, band); g.clip()
    g.setTransform(kx * d.x / scale, ky * n.x / scale, kx * d.y / scale, ky * n.y / scale, k * W * 0.5 + kx * (d.x * ox + d.y * oy), band / 2 + ky * (n.x * ox + n.y * oy))
    g.drawImage(front, 0, 0)
    g.restore()
  }
  g.setTransform(1, 0, 0, 1, 0, 0)
}

/** before the drawing has arrived: the same map in the colours `colourAt` reads (stage A), so nothing waits on a file */
export function paintShirtPlain(g: {fillStyle: string | CanvasGradient | CanvasPattern; fillRect(x: number, y: number, w: number, h: number): void}, colour: (u: number, v: number) => string, sleeve: string, W = SHIRT_W, H = SHIRT_H): void {
  const cell = 4, top = H * (1 - TORSO_V)
  g.fillStyle = sleeve; g.fillRect(0, 0, W, top)
  for (let y = top; y < H; y += cell) for (let x = 0; x < W; x += cell) { g.fillStyle = colour((x + cell / 2) / W, 1 - (y - top + cell / 2) / (H - top)); g.fillRect(x, y, cell, cell) }
}

/**
 * U26 on his body: the name across the shoulders and the number under it, on the back panel (u 1.0 is the middle of his
 * back, where the map wraps, so the print is laid twice and each half is kept by the canvas edge). Ink is white or
 * near-black, whichever reads on the shirt's ground: a print is never a club colour of its own. Pure (the context is
 * handed in).
 */
export type BackPrint = {name: string; number: number | null}
export const printInk = (ground: string): string => {
  const n = parseInt(ground.replace('#', '').padEnd(6, '0').slice(0, 6), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return L > 0.55 ? '#141414' : '#fafafa'
}
export function paintBackPrint(g: {save(): void; restore(): void; fillStyle: unknown; font: string; textAlign: CanvasTextAlign; textBaseline: CanvasTextBaseline; fillText(t: string, x: number, y: number, maxWidth?: number): void; setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void}, p: BackPrint, ground: string, W = SHIRT_W, H = SHIRT_H): void {
  if (!p.name && p.number === null) return
  const top = H * (1 - TORSO_V), torso = H * TORSO_V, ink = printInk(ground)
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
  for (const cx of [0, W]) {
    if (p.name) { g.font = `700 ${Math.round(torso * 0.085)}px Oswald, Impact, 'Arial Narrow', sans-serif`; g.fillText(p.name, cx, top + torso * 0.16, W * 0.4) }
    if (p.number !== null) { g.font = `700 ${Math.round(torso * 0.36)}px Oswald, Impact, 'Arial Narrow', sans-serif`; g.fillText(String(p.number), cx, top + torso * 0.46, W * 0.4) }
  }
  g.restore()
}
