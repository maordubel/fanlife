/**
 * LIFE · the shirt's cloth, painted (owner, 23.12.2026). One record (`record.ts`) on the jersey's flat pattern: the two
 * panels, the two sleeves and the collar, each in its own metres, so nothing is stretched. Flat ink only: the folds are
 * the cloth's own (it was hung on the body), never drawn here; the seams and the stitched hems are, as they are printed
 * by the machine on every shirt. The canvas and the pictures are handed in; nothing here fetches.
 */
import {ATLAS, type Mark, type Paint, type WornKit} from './record'

type G = CanvasRenderingContext2D
type Pic = HTMLImageElement | ImageBitmap | HTMLCanvasElement
export type Print = {name: string; number: number | null; ink?: string}

const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] as const }
export const lum = (h: string) => { const [r, g, b] = rgb(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 }
const tone = (h: string, k: number) => { const c = rgb(h).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return `rgb(${c[0]},${c[1]},${c[2]})` }

/** draw in a panel's own metres: x across, y up */
function within(g: G, S: number, p: {x: number; y: number; s?: number; half: number; top: number}, flip: boolean, fn: () => void) {
  const s = (p.s ?? 1) * S
  g.save(); g.beginPath(); g.rect((p.x - p.half * (p.s ?? 1)) * S, (p.y - p.top * (p.s ?? 1)) * S, p.half * 2 * s, (p.top + 0.02) * s); g.clip()
  g.translate(p.x * S, p.y * S); g.scale(flip ? -s : s, -s); fn(); g.restore()
}
function shape(g: G, pts: number[], k = 1) { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i]! * k, pts[i + 1]!); g.closePath(); g.fill() }

/** the shoulder's seam on the front and the back panel, from the collar to the sleeve (metres; measured on the pattern) */
const SEAM = {front: [0.09, 0.699, 0.238, 0.641], back: [0.104, 0.677, 0.236, 0.62]} as const
/** where the sleeve is sewn to the front and the back, from the shoulder down to the armpit (x, y) */
const HOLE = [0.246, 0.655, 0.238, 0.635, 0.229, 0.607, 0.217, 0.562, 0.208, 0.517, 0.204, 0.482, 0.206, 0.448, 0.216, 0.412, 0.236, 0.372, 0.262, 0.336] as const

function paints(g: G, list: readonly Paint[], cloth: string, on: 'front' | 'back' | 'arm', fore = 0) {
  const W = 0.36, T = 0.78
  for (const p of list) switch (p[0]) {
    case 'bars': { const [, c, w, gap, x0 = 0, n = 99] = p; g.fillStyle = c; for (let i = -Math.min(n, 60); i <= Math.min(n, 60); i++) { const x = x0 + i * (w + gap); if (Math.abs(x) < W + w) g.fillRect(x - w / 2, -0.03, w, T + 0.06) } break }
    case 'v': g.fillStyle = p[1]; g.fillRect(p[2] - p[3] / 2, -0.03, p[3], T + 0.06); break
    case 'h': g.fillStyle = p[1]; g.fillRect(-W, p[2] - p[3] / 2, 2 * W, p[3]); break
    case 'hoops': { const [, c, h, gap, y0 = h / 2] = p; g.fillStyle = c; for (let y = y0; y < T + h; y += h + gap) g.fillRect(-W, y - h / 2, 2 * W, h); break }
    case 'poly': g.fillStyle = p[1]; shape(g, p[2]); break
    case 'polys': g.fillStyle = p[1]; shape(g, p[2]); shape(g, p[2], -1); break
    case 'diamonds': { const [, c, x, cols, w, h, a, b] = p; g.fillStyle = c; for (let i = 0; i < cols; i++) { const cx = x + (i - (cols - 1) / 2) * w; for (let y = a + h / 2; y <= b; y += h) shape(g, [cx, y - h / 2, cx + w / 2, y, cx, y + h / 2, cx - w / 2, y]) } break }
    case 'fade': { const f = g.createLinearGradient(0, p[3], 0, p[4]); f.addColorStop(0, p[1]); f.addColorStop(1, p[2]); g.fillStyle = f; g.fillRect(-W, -0.03, 2 * W, T + 0.06); break }
    case 'shoulder': {
      const [, c, w, gap, n = 3] = p; g.fillStyle = c
      // a maker's stripes lie a little to the front of the seam, where a man facing you shows them
      const lead = gap ? 0.013 * (on === 'arm' ? fore : on === 'front' ? -1 : 1) : 0, off = Array.from({length: n}, (_, i) => lead + (i - (n - 1) / 2) * (w + gap))
      if (on === 'arm') { for (const o of off) g.fillRect(o - w / 2, -0.03, w, 0.4); break }
      const [x1, y1, x2, y2] = SEAM[on], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L
      for (const o of off) for (const m of [1, -1]) { const at = (t: number, d: number): [number, number] => [(x1 + dx * t + nx * d) * m, y1 + dy * t + ny * d]
        shape(g, [...at(-0.12, o - w / 2), ...at(1.2, o - w / 2), ...at(1.2, o + w / 2), ...at(-0.12, o + w / 2)]) }
      break
    }
    case 'armhole': {
      if (on === 'arm') break
      const [, c, w] = p; g.strokeStyle = c; g.lineWidth = w * 2 + 0.02; g.lineJoin = 'round'
      for (const m of [1, -1]) { g.beginPath(); for (let i = 0; i < HOLE.length; i += 2) g[i ? 'lineTo' : 'moveTo']((HOLE[i]! + 0.01) * m, HOLE[i + 1]!); g.stroke() }
      break
    }
    case 'sides': { const [, c, x, w = 0.3] = p; g.fillStyle = c; for (const m of [1, -1]) shape(g, [x, -0.03, x + w, -0.03, x + w, 0.41, x, 0.41], m); break }
    case 'weave': {
      const [, kind, s, k] = p; g.fillStyle = k < 0 ? `rgba(0,0,0,${-k})` : `rgba(255,255,255,${k})`
      if (kind === 'bars') for (let x = -W; x < W; x += s * 2) g.fillRect(x, -0.03, s, T + 0.06)
      else if (kind === 'hoops') for (let y = 0; y < T; y += s * 2) g.fillRect(-W, y, 2 * W, s)
      else for (let y = 0, r = 0; y < T; y += s, r++) for (let x = -W + (r % 2) * s; x < W; x += s * 2) { if (kind === 'check') g.fillRect(x, y, s, s); else shape(g, [x, y - s / 2, x + s / 2, y, x, y + s / 2, x - s / 2, y]) }
      break
    }
  }
  void cloth
}

/** a stitched line: a thin shadow, and the thread beside it */
function stitch(g: G, S: number, cloth: string, line: () => void) {
  const dark = lum(cloth) < 0.18
  g.lineWidth = 0.0016; g.strokeStyle = dark ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.2)'; line()
  g.save(); g.translate(0, 0.0016); g.lineWidth = 0.0009; g.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.2)'; line(); g.restore()
  void S
}

/** a white mask in one ink */
function inked(pic: Pic, w: number, h: number, ink: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  const g = c.getContext('2d'); if (!g) return null
  g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = ink; g.fillRect(0, 0, c.width, c.height); return c
}
function mark(g: G, S: number, m: Mark, pic: Pic) {
  const back = m.on === 'back', p = m.on === 'left' ? ATLAS.left : m.on === 'right' ? ATLAS.right : back ? ATLAS.back : ATLAS.front, s = (back ? ATLAS.back.s : 1) * S
  const w = m.w * s, h = m.w * m.r * s, x = p.x * S + (back ? -m.x : m.x) * s - w / 2, y = p.y * S - m.y * s - h / 2
  const src = m.ink ? inked(pic, w, h, m.ink) : pic
  if (src) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, w, h) }
}

/** a picture over a whole panel, clipped to its own field */
function printed(g: G, S: number, k: WornKit, on: Mark['on'], pics: ReadonlyMap<string, Pic>) {
  const p = on === 'left' ? ATLAS.left : on === 'right' ? ATLAS.right : on === 'back' ? ATLAS.back : ATLAS.front, s = (on === 'back' ? ATLAS.back.s : 1) * S
  for (const m of k.marks) { const pic = pics.get(m.f); if (m.k !== 'print' || m.on !== on || !pic) continue
    g.save(); g.beginPath(); g.rect(p.x * S - p.half * s, p.y * S - p.top * s, p.half * 2 * s, (p.top + 0.03) * s); g.clip(); mark(g, S, m, pic); g.restore() }
}

/** paint the whole shirt; `pics` holds the marks that have arrived (a mark without its picture is not painted yet) */
export function paintWorn(g: G, size: number, k: WornKit, pics: ReadonlyMap<string, Pic>, print?: Print | null): void {
  const S = size / ATLAS.size, front = k.front ?? [], back = k.back ?? front.filter(p => p[0] !== 'poly' && p[0] !== 'v')
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = k.base; g.fillRect(0, 0, size, size)
  // the sleeves' cloth first, right across their row; the front and the back over their own fields
  g.fillStyle = k.sleeve; g.fillRect(0, 0.78 * S, size, size)
  within(g, S, ATLAS.front, false, () => { paints(g, front, k.base, 'front') })
  printed(g, S, k, undefined, pics)
  within(g, S, ATLAS.front, false, () => { stitch(g, S, k.base, () => { g.beginPath(); g.moveTo(-0.4, 0.021); g.lineTo(0.4, 0.021); g.stroke() }) })
  within(g, S, ATLAS.back, true, () => { if (k.behind) { g.fillStyle = k.behind; g.fillRect(-0.4, -0.05, 0.8, 0.9) } paints(g, back, k.base, 'back') })
  printed(g, S, k, 'back', pics)
  within(g, S, ATLAS.back, true, () => { stitch(g, S, k.behind ?? k.base, () => { g.beginPath(); g.moveTo(-0.4, 0.021); g.lineTo(0.4, 0.021); g.stroke() }) })
  const arms = [...(k.arms ?? []), ...front.filter(p => p[0] === 'shoulder' || p[0] === 'weave')]
  for (const side of [ATLAS.left, ATLAS.right]) { within(g, S, side, false, () => paints(g, arms, k.sleeve, 'arm', side === ATLAS.left ? 1 : -1)); printed(g, S, k, side === ATLAS.left ? 'left' : 'right', pics); within(g, S, side, false, () => {
    let y = 0; for (const [c, h] of k.cuff ?? []) { g.fillStyle = c; g.fillRect(-0.3, y - (y ? 0 : 0.03), 0.6, h + (y ? 0 : 0.03)); y += h }
    if (!k.cuff?.length && !k.marks.some(m => m.k === 'print')) stitch(g, S, k.sleeve, () => { g.beginPath(); g.moveTo(-0.3, 0.018); g.lineTo(0.3, 0.018); g.stroke() })
  }) }
  // the collar: v 0 is the free edge of a polo's leaf (the seam of a rib), 1 the inside against the neck
  const c = ATLAS.collar, cx = (c.x - 0.02) * S, cw = (c.w + 0.05) * S, cy = c.y * S, ch = c.h * S
  g.fillStyle = k.collar; g.fillRect(cx, cy - 0.012 * S, cw, ch + 0.024 * S)
  for (const m of k.marks) { const pic = pics.get(m.f); if (m.k === 'print' && m.on === 'collar' && pic) g.drawImage(pic, cx, cy - 0.012 * S, cw, ch + 0.024 * S) }
  const inside = k.inner ?? k.collar
  if (k.neck === 'polo') { g.fillStyle = inside; g.fillRect(cx, cy + ch * 0.86, cw, ch * 0.26); (k.edge ?? []).forEach((e, i) => { g.fillStyle = e; g.fillRect(cx, cy + ch * (0.03 + i * 0.055) - (i ? 0 : 0.02 * S), cw, ch * 0.057 + (i ? 0 : 0.02 * S)) }) }
  else {
    // a knitted rib: its colour, its lines, and the ribs themselves
    (k.edge ?? []).forEach((e, i) => { g.fillStyle = e; g.fillRect(cx, cy + ch * (0.62 - i * 0.24), cw, ch * 0.16) })
    g.fillStyle = lum(k.collar) < 0.2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.085)'; for (let x = 0; x < c.w; x += 0.0024) g.fillRect((c.x + x) * S, cy - 0.01 * S, 0.0011 * S, ch * 0.88)
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(cx, cy + ch * 0.88, cw, ch * 0.2)
  }
  for (const m of k.marks) { const pic = pics.get(m.f); if (pic && m.k !== 'print') mark(g, S, m, pic) }
  if (print) backPrint(g, S, print, k.behind ?? k.base)
}
/** a name and a number on his back (a shirt he had printed): the ink is the one the cloth can carry */
export const printInk = (cloth: string) => lum(cloth) > 0.55 ? '#16181d' : '#ffffff'
function backPrint(g: G, S: number, p: Print, cloth: string) {
  const b = ATLAS.back, s = S * b.s, cx = b.x * S; g.save(); g.fillStyle = p.ink ?? printInk(cloth); g.textAlign = 'center'; g.textBaseline = 'middle'
  const n = p.name.toUpperCase().slice(0, 14); let f = 0.062 * s; const font = (z: number) => `800 ${z}px Archivo, Heebo, "Arial Narrow", Arial, sans-serif`
  g.font = font(f); const w = g.measureText(n).width, most = 0.3 * s; if (w > most) { f *= most / w; g.font = font(f) }
  g.fillText(n, cx, b.y * S - 0.555 * s); if (p.number !== null) { g.font = font(0.25 * s); g.fillText(String(p.number), cx, b.y * S - 0.4 * s) } g.restore()
}
/** the pictures a shirt asks for */
export const picsOf = (k: WornKit): string[] => [...new Set(k.marks.map(m => m.f))]
