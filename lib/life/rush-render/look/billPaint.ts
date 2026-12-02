/**
 * LIFE · the look — THE TOWN'S PAPER, PAINTED (lib/life/hood/bills.ts decides what each sheet is; look/boards.ts hangs them).
 *
 * Pure canvas, no picture file, no triangle: a cinema, a concert, a circus, a market day, a lottery coupon, a shop's sale, a civic
 * notice and a flat to rent, as blocks, rules, rings and marks. The writing on them is `scriptMarks`: abstract strokes that read
 * as Greek, Hebrew, Arabic, Cyrillic or Latin from across the road and are never a word (no real letter is drawn on purpose:
 * only bars, loops, dots and squares in each script's rhythm). Paper and ink are the decade's (`PAPER`): newsprint and two flat
 * inks in the 1980s, photocopy black on bright stock in the 1990s, glossy gradients in the 2000s, clean sheets after. Layers
 * torn and pasted over each other, rain wrinkles, grain. Every colour comes from the decade's table (no yellow) or is a
 * neutral black/white tint; a colour the club's page bans is swapped for a grey before it is used.
 */
import {PAPER, type Era, type PaperKind, type Script} from '@/lib/life/hood/bills'

type G = CanvasRenderingContext2D
export const mulberry = (a: number) => () => { a |= 0; a = a + 1_831_565_813 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

/** one line of marks in a script's own rhythm, `h` tall, from x for `w` (right to left for Hebrew and Arabic) */
export function scriptMarks(g: G, x: number, y: number, w: number, h: number, ink: string, rnd: () => number, script: Script) {
  g.save(); g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = Math.max(1, h * 0.12)
  const rtl = script === 'hebrew' || script === 'arabic', dir = rtl ? -1 : 1
  let cx = rtl ? x + w : x
  while (rtl ? cx > x + h * 0.4 : cx < x + w - h * 0.4) {
    const gw = h * (0.45 + rnd() * 0.35), gx = rtl ? cx - gw : cx
    if (script === 'hebrew') { // square glyph blocks, one height, no ascenders: a bar, a right leg, sometimes a short left one
      g.fillRect(gx, y + h * 0.3, gw, h * 0.1); g.fillRect(gx + gw * 0.72, y + h * 0.3, gw * 0.24, h * 0.42)
      if (rnd() < 0.55) g.fillRect(gx + gw * 0.04, y + h * 0.4, gw * 0.22, h * 0.18)
    } else if (script === 'arabic') { // a connected baseline, loops below, tall strokes and dots
      g.fillRect(gx - h * 0.1, y + h * 0.58, gw + h * 0.2, h * 0.1)
      const t = rnd(); if (t < 0.3) { g.beginPath(); g.arc(gx + gw * 0.5, y + h * 0.62, gw * 0.3, 0, Math.PI); g.stroke() } else if (t < 0.5) g.fillRect(gx + gw * 0.45, y + h * 0.12, h * 0.08, h * 0.5)
      if (rnd() < 0.5) { g.beginPath(); g.arc(gx + gw * 0.5, y + h * (rnd() < 0.5 ? 0.38 : 0.84), h * 0.05, 0, Math.PI * 2); g.fill() }
    } else if (script === 'greek') { // round bowls and slanted stems with a curl
      if (rnd() < 0.55) { g.beginPath(); g.ellipse(gx + gw / 2, y + h * 0.55, gw * 0.42, h * 0.2, (rnd() - 0.5) * 0.5, 0, Math.PI * 2); g.stroke() }
      else { g.beginPath(); g.moveTo(gx + gw * 0.2, y + h * 0.78); g.quadraticCurveTo(gx + gw * 0.4, y + h * 0.15, gx + gw * 0.85, y + h * 0.5); g.stroke() }
      if (rnd() < 0.2) g.fillRect(gx + gw * 0.45, y + h * 0.15, h * 0.07, h * 0.6)
    } else if (script === 'cyrillic') { // blockier: squared bowls, doubled stems, a hook
      if (rnd() < 0.5) g.strokeRect(gx + gw * 0.1, y + h * 0.3, gw * 0.8, h * 0.42); else { g.fillRect(gx, y + h * 0.28, gw * 0.2, h * 0.46); g.fillRect(gx + gw * 0.7, y + h * 0.28, gw * 0.2, h * 0.46); g.fillRect(gx, y + h * 0.46, gw * 0.9, h * 0.1) }
      if (rnd() < 0.18) g.fillRect(gx + gw * 0.3, y + h * 0.72, gw * 0.5, h * 0.1)
    } else { // latin and the rest: the street's own rhythm of stems and ovals
      if (rnd() < 0.5) g.fillRect(gx, y + h * 0.32, gw * 0.28, h * 0.38); else { g.beginPath(); g.ellipse(gx + gw * 0.3, y + h * 0.5, gw * 0.3, h * 0.17, 0, 0, Math.PI * 2); g.fill() }
      g.fillRect(gx, y + h * (0.3 + rnd() * 0.4), gw * 0.8, h * 0.06)
    }
    cx += dir * (gw + h * 0.1 + (rnd() < 0.16 ? h * 0.4 : 0))
  }
  g.restore()
}

/** a torn sheet: a ragged polygon with its own shade at the edge */
function sheet(g: G, x0: number, y0: number, x1: number, y1: number, fill: string | CanvasGradient, rnd: () => number, rag: number) {
  g.beginPath()
  const edge = (ax: number, ay: number, bx: number, by: number) => { const n = Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / 14)); for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(ax + (bx - ax) * t + (rnd() - 0.5) * rag * (i < n ? 1 : 0.3), ay + (by - ay) * t + (rnd() - 0.5) * rag * (i < n ? 1 : 0.3)) } }
  g.moveTo(x0, y0); edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1); edge(x0, y1, x0, y0); g.closePath()
  g.fillStyle = fill; g.fill(); g.strokeStyle = 'rgba(40,36,32,.35)'; g.lineWidth = 1.2; g.stroke()
}

/** paint one town sheet into the rectangle (0,0,w,h) of the context (the caller translates and clips) */
export function paintTown(g: G, w: number, h: number, o: {kind: PaperKind; seed: number; era: Era; script: Script; banned: (hex: string) => boolean}) {
  const r = mulberry(o.seed), P = PAPER[o.era], ok = (hex: string) => o.banned(hex) ? '#8a8f99' : hex
  const pick = (a: readonly string[]) => ok(a[Math.floor(r() * a.length)]!)
  const s = w / 256, glossy = P.gloss.length > 0 && (o.era === '00s' || r() < 0.5)
  g.clearRect(0, 0, w, h)
  // the layers underneath, each a different stock a little out of true
  const stocks = P.stocks, top = pick(stocks)
  for (let k = P.layers - 1; k > 0; k--) { const dx = (r() - 0.5) * 24 * s, dy = (r() - 0.5) * 30 * s; sheet(g, 4 * s + dx, 4 * s + dy, w - 4 * s + dx * 0.3, h - 4 * s + dy * 0.3, pick(stocks), r, 7 * s) }
  const bx = 8 * s + r() * 5 * s, by = 8 * s + r() * 5 * s, bw = w - bx * 2, bh = h - by * 2 - r() * 14 * s
  let fill: string | CanvasGradient = top, ink = pick(P.inks.slice(0, 1)), acc = pick(P.inks.slice(1).length ? P.inks.slice(1) : P.inks)
  if (glossy) { const [a, b] = P.gloss[Math.floor(r() * P.gloss.length)]!, gr = g.createLinearGradient(0, by, bw * 0.4, by + bh); gr.addColorStop(0, ok(a)); gr.addColorStop(1, ok(b)); fill = gr; ink = ok(P.inks[0]!.startsWith('#f') ? P.inks[0]! : '#f4f1ea'); acc = pick(P.inks.slice(2).length ? P.inks.slice(2) : P.inks) }
  sheet(g, bx, by, bx + bw, by + bh, fill, r, 6 * s)
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip()
  const lines = (x: number, y: number, ww: number, n: number, lh: number, col: string, gap = lh * 1.5) => { for (let i = 0; i < n; i++) scriptMarks(g, x, y + i * gap, ww * (i === n - 1 ? 0.55 : 0.92 - r() * 0.2), lh, col, r, o.script) }
  const disc = (cx: number, cy: number, R: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill() }
  const cx = bx + bw / 2, K = o.kind
  if (K === 'cinema') {
    g.fillStyle = ink; g.fillRect(bx + bw * 0.08, by + bh * 0.08, bw * 0.84, bh * 0.56); disc(cx, by + bh * 0.36, bw * 0.3, acc)
    g.fillStyle = top; for (const dx of [-0.16, 0.14]) { const px = cx + bw * dx, py = by + bh * 0.4; g.beginPath(); g.arc(px, py - bw * 0.1, bw * 0.07, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(px, py + bw * 0.14, bw * 0.12, bw * 0.17, 0, Math.PI, 0); g.fill() }
    scriptMarks(g, bx + bw * 0.1, by + bh * 0.7, bw * 0.8, bh * 0.1, ink === '#f4f1ea' ? ink : ink, r, o.script); lines(bx + bw * 0.14, by + bh * 0.85, bw * 0.72, 2, bh * 0.035, acc)
  } else if (K === 'concert') {
    g.fillStyle = acc; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(bx + i * bw * 0.3, by); g.lineTo(bx + i * bw * 0.3 + bw * 0.12, by); g.lineTo(bx + i * bw * 0.3 - bw * 0.4, by + bh); g.lineTo(bx + i * bw * 0.3 - bw * 0.52, by + bh); g.closePath(); g.fill() }
    const R = bw * 0.34, dy = by + bh * 0.36, pitch = P.dot * s; g.fillStyle = ink
    for (let yy = -R; yy <= R; yy += pitch) for (let xx = -R; xx <= R; xx += pitch) { const d = Math.hypot(xx, yy); if (d < R) { g.beginPath(); g.arc(cx + xx, dy + yy, (pitch * 0.5) * (1 - d / R * 0.8), 0, Math.PI * 2); g.fill() } }
    for (let i = 0; i < 3; i++) scriptMarks(g, bx + bw * 0.1, by + bh * (0.68 + i * 0.09), bw * (0.8 - i * 0.14), bh * 0.065, i === 0 ? acc : ink, r, o.script)
  } else if (K === 'circus') {
    const oy = by + bh * 0.4, n = 14; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; g.fillStyle = i % 2 ? acc : ink; g.beginPath(); g.moveTo(cx, oy); g.lineTo(cx + Math.cos(a0) * bw, oy + Math.sin(a0) * bw); g.lineTo(cx + Math.cos(a1) * bw, oy + Math.sin(a1) * bw); g.closePath(); g.fill() }
    g.fillStyle = top; g.beginPath(); g.moveTo(cx - bw * 0.3, oy + bh * 0.18); g.lineTo(cx, oy - bh * 0.18); g.lineTo(cx + bw * 0.3, oy + bh * 0.18); g.closePath(); g.fill(); g.fillStyle = ink; g.fillRect(cx - bw * 0.3, oy + bh * 0.18, bw * 0.6, bh * 0.05); g.fillRect(cx - 1.5 * s, oy - bh * 0.3, 3 * s, bh * 0.14)
    sheet(g, bx + bw * 0.06, by + bh * 0.72, bx + bw * 0.94, by + bh * 0.94, top, r, 3 * s); scriptMarks(g, bx + bw * 0.1, by + bh * 0.76, bw * 0.8, bh * 0.1, ink, r, o.script)
  } else if (K === 'market') {
    const cols = [...P.inks, ...P.stocks].map(ok); const n = 7
    for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) disc(bx + bw * (0.12 + i * 0.15 + (j % 2) * 0.07), by + bh * (0.3 + j * 0.095), bw * (0.04 + r() * 0.03), cols[Math.floor(r() * cols.length)]!)
    g.fillStyle = ink; g.fillRect(bx, by, bw, bh * 0.2); scriptMarks(g, bx + bw * 0.08, by + bh * 0.05, bw * 0.84, bh * 0.1, top, r, o.script)
  } else if (K === 'lottery') {
    g.fillStyle = ink; g.fillRect(bx, by, bw, bh * 0.16); scriptMarks(g, bx + bw * 0.08, by + bh * 0.035, bw * 0.84, bh * 0.09, top, r, o.script)
    const cw = bw * 0.84 / 5, ch = bh * 0.6 / 6; g.strokeStyle = ink; g.lineWidth = Math.max(1, s)
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const x = bx + bw * 0.08 + i * cw, y = by + bh * 0.2 + j * ch; g.strokeRect(x, y, cw * 0.85, ch * 0.8); if (r() < 0.4) { g.beginPath(); g.moveTo(x + cw * 0.2, y + ch * 0.4); g.lineTo(x + cw * 0.4, y + ch * 0.62); g.lineTo(x + cw * 0.7, y + ch * 0.15); g.stroke() } }
    g.save(); g.translate(cx + bw * 0.12, by + bh * 0.88); g.rotate(-0.25); g.strokeStyle = acc; g.lineWidth = 3 * s; g.beginPath(); g.arc(0, 0, bw * 0.17, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, bw * 0.12, 0, Math.PI * 2); g.stroke(); scriptMarks(g, -bw * 0.1, -bh * 0.02, bw * 0.2, bh * 0.04, acc, r, o.script); g.restore()
  } else if (K === 'sale') {
    g.fillStyle = acc; g.beginPath(); g.moveTo(bx, by + bh * 0.28); g.lineTo(bx + bw, by + bh * 0.1); g.lineTo(bx + bw, by + bh * 0.4); g.lineTo(bx, by + bh * 0.58); g.closePath(); g.fill()
    disc(bx + bw * 0.68, by + bh * 0.62, bw * 0.26, ink); scriptMarks(g, bx + bw * 0.5, by + bh * 0.58, bw * 0.36, bh * 0.08, top, r, o.script); scriptMarks(g, bx + bw * 0.1, by + bh * 0.2, bw * 0.8, bh * 0.14, top, r, o.script)
    lines(bx + bw * 0.1, by + bh * 0.8, bw * 0.8, 2, bh * 0.045, ink)
  } else if (K === 'notice') {
    g.fillStyle = '#f4f1ea'; g.fillRect(bx + bw * 0.06, by + bh * 0.05, bw * 0.88, bh * 0.9); g.strokeStyle = ink; g.lineWidth = Math.max(1, 1.5 * s); g.strokeRect(bx + bw * 0.06, by + bh * 0.05, bw * 0.88, bh * 0.9)
    g.beginPath(); g.arc(cx, by + bh * 0.18, bw * 0.1, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, by + bh * 0.18, bw * 0.065, 0, Math.PI * 2); g.stroke()
    scriptMarks(g, bx + bw * 0.14, by + bh * 0.33, bw * 0.72, bh * 0.07, ink, r, o.script); lines(bx + bw * 0.14, by + bh * 0.44, bw * 0.72, 7, bh * 0.032, ink, bh * 0.062)
    g.strokeStyle = acc; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(bx + bw * 0.5, by + bh * 0.89); g.bezierCurveTo(bx + bw * 0.6, by + bh * 0.82, bx + bw * 0.7, by + bh * 0.95, bx + bw * 0.84, by + bh * 0.86); g.stroke()
  } else { // rent: a header, a few lines and the tear-off tabs along the foot
    g.fillStyle = ink; g.fillRect(bx, by, bw, bh * 0.22); scriptMarks(g, bx + bw * 0.08, by + bh * 0.05, bw * 0.84, bh * 0.12, top, r, o.script)
    lines(bx + bw * 0.1, by + bh * 0.3, bw * 0.8, 6, bh * 0.04, ink, bh * 0.075)
    const tw = bw / 8; for (let i = 0; i < 8; i++) if (r() < 0.75) { g.fillStyle = top; g.fillRect(bx + i * tw + 1, by + bh * 0.76, tw - 2, bh * 0.22); g.strokeStyle = ink; g.lineWidth = Math.max(1, s); g.strokeRect(bx + i * tw + 1, by + bh * 0.76, tw - 2, bh * 0.22) }
  }
  g.restore()
  // wear: grain, rain wrinkles, a damp stain, the paste's sheen
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip()
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.1)'; g.fillRect(bx + r() * bw, by + r() * bh, 1 + r() * 2, 1 + r() * 2) }
  g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.18)'; g.beginPath(); const x = bx + r() * bw, y = by + r() * bh; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 70 * s, y + (r() - 0.5) * 90 * s); g.stroke() }
  const st = g.createRadialGradient(bx + r() * bw, by + bh * (0.5 + r() * 0.5), 2, bx + bw * 0.5, by + bh * 0.8, bw * 0.5); st.addColorStop(0, 'rgba(70,64,58,.16)'); st.addColorStop(1, 'rgba(70,64,58,0)'); g.fillStyle = st; g.fillRect(bx, by, bw, bh)
  g.restore()
}

/** a picture of the club's own, pasted on a sheet of paper a little crooked, with paste at the corners */
export function pasteClub(g: G, w: number, h: number, img: CanvasImageSource & {naturalWidth?: number; naturalHeight?: number; width: number; height: number}, k: number) {
  const r = mulberry(k * 7919 + 3), s = w / 256, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height
  g.clearRect(0, 0, w, h)
  sheet(g, 5 * s, 5 * s, w - 5 * s, h - 5 * s, '#e9e2d3', r, 5 * s)
  const pad = 22 * s, bw = w - pad * 2, bh = h - pad * 2, f = Math.min(bw / iw, bh / ih), dw = iw * f, dh = ih * f
  g.save(); g.translate(w / 2, h / 2); g.rotate(((k * 37) % 7 - 3) * 0.012)
  g.fillStyle = '#f6f1e6'; g.fillRect(-dw / 2 - 8 * s, -dh / 2 - 8 * s, dw + 16 * s, dh + 16 * s); g.drawImage(img, -dw / 2, -dh / 2, dw, dh)
  g.fillStyle = '#cfc6b2'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { g.beginPath(); g.arc(sx * (dw / 2 + 2 * s), sy * (dh / 2 + 2 * s), 7 * s, 0, Math.PI * 2); g.fill() }
  g.restore()
}
