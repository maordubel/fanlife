/**
 * LIFE · the street — THE ALBUM's sticker face on a canvas, for the envelope on the pavement (look round, 1.12.2026:
 * "the cards collected must be identical to the cards in our sticker album system"). The same face `StickerFace`
 * (components/album/Sticker.tsx + sticker.css) prints: the pressed picture when the press made one, otherwise the same
 * drawn frame laid out the same way — the club's colour, the window with the drawn figure in the measured shirt of his
 * years (the head is ink and plaster, no likeness), the FAN LIFE roundel, the ivory plate with his name, the code and the
 * wing on the foot. A canvas is painted at once with the frame and again when the pictures arrive.
 */
import type {CardThing, StickerWing} from '@/lib/life/hood/things'

/** the magazine's inks the sticker is printed in (app/magazine.css: --mag-ink, --mag-paper, --mag-muted) */
const INK = '#1d1a17', PAPER = '#f3ecdc', MUTED = '#6f675c', SKIN = '#ecd3bd'
export const FACE_W = 160, FACE_H = 224

const imgs = new Map<string, Promise<HTMLImageElement | null>>()
function load(src: string): Promise<HTMLImageElement | null> {
  let p = imgs.get(src)
  if (!p) { p = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src }); imgs.set(src, p) }
  return p
}
const round = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }

/** where each part of the drawn frame sits (CSS: inset 3%, padding 4cqi, gap 3.5cqi; plate and foot at their own height) */
export function faceLayout(W = FACE_W, H = FACE_H) {
  const cq = W / 100, ix = W * 0.03 + W * 0.03, iy = H * 0.03 + H * 0.03, pad = 4 * cq, gap = 3.5 * cq
  const draw = {x: W * 0.06, y: H * 0.06, w: W * 0.88, h: H * 0.88}
  const foot = {h: 9 * cq}, plate = {h: 24 * cq}
  const inner = {x: draw.x + pad, y: draw.y + pad, w: draw.w - pad * 2, h: draw.h - pad * 2}
  const footY = inner.y + inner.h - foot.h, plateY = footY - gap - plate.h
  return {cq, ix, iy, draw, win: {x: inner.x, y: inner.y, w: inner.w, h: plateY - gap - inner.y}, plate: {x: inner.x, y: plateY, w: inner.w, h: plate.h}, foot: {x: inner.x, y: footY, w: inner.w, h: foot.h}}
}

function paintDrawn(g: CanvasRenderingContext2D, c: CardThing, w: StickerWing, kit: HTMLImageElement | null, logo: HTMLImageElement | null) {
  const L = faceLayout(), cq = L.cq
  g.fillStyle = PAPER; round(g, 0, 0, FACE_W, FACE_H, 7); g.fill()
  g.fillStyle = w.primary; round(g, L.draw.x, L.draw.y, L.draw.w, L.draw.h, 3); g.fill()
  // the window: the club's colour, a faint dot screen, the figure, a soft light from above
  const v = L.win
  g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip()
  g.fillStyle = w.primary; g.fillRect(v.x, v.y, v.w, v.h)
  const lit = g.createRadialGradient(v.x + v.w / 2, v.y + v.h * 0.36, 1, v.x + v.w / 2, v.y + v.h * 0.36, v.w * 0.75); lit.addColorStop(0, 'rgba(255,246,224,.4)'); lit.addColorStop(0.55, 'rgba(255,246,224,.06)'); lit.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = lit; g.fillRect(v.x, v.y, v.w, v.h)
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = v.y + 2; y < v.y + v.h; y += 5) for (let x = v.x + 2; x < v.x + v.w; x += 5) g.fillRect(x, y, 1, 1)
  // the figure (components/album/Sticker.tsx → Figure: a 208×206 box, sliced to the window, at its foot)
  const s = Math.max(v.w / 208, v.h / 206), ox = v.x + (v.w - 208 * s) / 2, oy = v.y + v.h - 206 * s
  g.save(); g.translate(ox, oy); g.scale(s, s)
  g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowOffsetX = 5; g.shadowOffsetY = 4
  g.lineWidth = 2.6; g.lineJoin = 'round'; g.strokeStyle = INK
  g.fillStyle = SKIN; g.fillRect(92, 106, 24, 30); g.strokeRect(92, 106, 24, 30)
  g.beginPath(); g.ellipse(104, 85, 26, 33, 0, 0, Math.PI * 2); g.fill(); g.stroke()
  g.fillStyle = INK; g.beginPath(); g.moveTo(77, 78); g.bezierCurveTo(75, 42, 133, 42, 131, 78); g.bezierCurveTo(124, 60, 84, 60, 77, 78); g.closePath(); g.fill()
  if (kit) g.drawImage(kit, -4, 106.6, 216.3, 191.9)
  else { g.fillStyle = PAPER; g.beginPath(); g.moveTo(-4, 210); g.bezierCurveTo(0, 152, 30, 138, 80, 132); g.lineTo(128, 132); g.bezierCurveTo(178, 138, 208, 152, 212, 210); g.closePath(); g.fill(); g.stroke() }
  g.restore()
  const gr = g.createLinearGradient(0, v.y, 0, v.y + v.h); gr.addColorStop(0.62, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.26)'); g.fillStyle = gr; g.fillRect(v.x, v.y, v.w, v.h)
  // the FAN LIFE roundel in the window's corner
  const lr = 8 * cq, lx = v.x + v.w - 5 * cq - lr, ly = v.y + 5 * cq + lr
  g.fillStyle = PAPER; g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke()
  if (logo) g.drawImage(logo, lx - lr * 0.86, ly - lr * 0.86, lr * 1.72, lr * 1.72)
  g.restore()
  g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(v.x + 1, v.y + 1, v.w - 2, v.h - 2)
  // the ivory plate: the first names small, the surname large
  const P = L.plate, parts = c.name.split(' '), first = parts.length > 1 ? parts.slice(0, -1).join(' ') : '', last = (parts.at(-1) ?? c.name).toUpperCase()
  g.fillStyle = PAPER; g.fillRect(P.x, P.y, P.w, P.h); g.strokeRect(P.x + 1, P.y + 1, P.w - 2, P.h - 2)
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  if (first) { g.fillStyle = MUTED; g.font = `600 ${5 * cq}px 'Oswald','Karantina',Impact,sans-serif`; g.fillText(first.toUpperCase(), P.x + P.w / 2, P.y + 8.5 * cq, P.w - 6 * cq) }
  g.fillStyle = INK; const big = Math.min(15 * cq, (112 * cq) / Math.max(6, last.length))
  g.font = `400 ${big}px 'Life Latin Head','Weekly Greek Caps','Life Hebrew Head',Impact,sans-serif`; g.fillText(last, P.x + P.w / 2, P.y + P.h - 3 * cq, P.w - 8 * cq)
  // the foot: the code on ink, the wing and the era
  const F = L.foot
  if (c.code) { g.font = `400 ${6.2 * cq}px 'Life Latin Head','Weekly Greek Caps','Life Hebrew Head',Impact,sans-serif`; const tw = g.measureText(c.code).width + 5 * cq; g.fillStyle = INK; g.fillRect(F.x, F.y + 0.5 * cq, tw, F.h - cq); g.fillStyle = PAPER; g.textAlign = 'left'; g.fillText(c.code, F.x + 2.5 * cq, F.y + F.h - 2.2 * cq) }
  g.fillStyle = w.on; g.textAlign = 'right'; g.font = `700 ${4.4 * cq}px 'Oswald',Impact,sans-serif`
  g.fillText(`${w.name}${c.era ? ` · ${c.era}` : ''}`.toUpperCase(), F.x + F.w, F.y + F.h - 2.4 * cq, F.w * 0.62)
}

/** a canvas with the sticker's face; `onChange` runs when the pictures have arrived and it has been painted again */
export function stickerFace(c: CardThing, w: StickerWing, onChange: () => void): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = FACE_W; cv.height = FACE_H
  const g = cv.getContext('2d')
  if (!g) return cv
  paintDrawn(g, c, w, null, null)
  if (c.src) void load(c.src).then(img => { if (!img) return; g.clearRect(0, 0, FACE_W, FACE_H); g.save(); round(g, 0, 0, FACE_W, FACE_H, 7); g.clip(); g.drawImage(img, 0, 0, FACE_W, FACE_H); g.restore(); onChange() })
  else void Promise.all([c.kit ? load(c.kit) : Promise.resolve(null), load('/brand/fanlife/logo-192.png')]).then(([kit, logo]) => { paintDrawn(g, c, w, kit, logo); onChange() })
  return cv
}
