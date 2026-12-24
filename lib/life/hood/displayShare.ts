/**
 * LIFE · THE PICTURES HE SENDS (owner, 23.12.2026: "at the end it makes branded pictures he can download, share, put in a
 * story"). His own cloth over his own end, in three shapes. The end is a plate rendered from the game's set with a blank
 * cloth on it (`scripts/life/blender/games/plates.py`); his design is laid on the blank row by row, the way the steps
 * tilt it, and the plate's own light goes back over it. Painted here in the browser: nothing is sent anywhere.
 */
import {bodyFont, headFont} from '../type'
export type Shape = 'story' | 'square' | 'link'
export const SHAPES: readonly Shape[] = ['story', 'square', 'link']
export const SIZE: Readonly<Record<Shape, {w: number; h: number}>> = {story: {w: 1080, h: 1920}, square: {w: 1080, h: 1080}, link: {w: 1200, h: 630}}
/** where the blank cloth lies on each plate (0..1 of it; the renderer prints them): the far edge, then the near one */
type Cloth4 = {top: readonly [number, number, number]; foot: readonly [number, number, number]}
const PLATE: Readonly<Record<'tall' | 'wide', {src: string; w: number; h: number; cloth: Cloth4}>> = {
  tall: {src: '/life/cloth/end-tall.webp', w: 1080, h: 1920, cloth: {top: [0.1595, 0.8405, 0.2401], foot: [0.0829, 0.9171, 0.6311]}},
  wide: {src: '/life/cloth/end-wide.webp', w: 1200, h: 630, cloth: {top: [0.1, 0.5129, 0.0516], foot: [-0.0131, 0.5166, 0.8581]}},
}
/** how much of the tall plate is above the square's top edge */
const CUT = 268
export type ShareWords = {said: string; ask: string; club: string; link: string}
export type ShareInk = {p: string; on: string; paper: string; ink: string; head: string; body: string; rtl: boolean}

/** the row of the drawing that lies `y` of the way down the picture (a sheet tilted away: its far edge is the narrow one) */
export const rowAt = (y: number, far: number, near: number): number => (y / far) / ((1 - y) / near + y / far)

const picture = async (src: string): Promise<HTMLImageElement | null> => { const i = new Image(); i.src = src; await i.decode().catch(() => null); return i.naturalWidth ? i : null }
function fit(g: CanvasRenderingContext2D, text: string, face: string, from: number, width: number): number { let s = from; do { g.font = headFont(s, face); s -= 2 } while (g.measureText(text).width > width && s > 24); return s + 2 }

export async function paintShare(shape: Shape, cloth: HTMLCanvasElement, t: ShareWords, k: ShareInk, mark: string): Promise<HTMLCanvasElement | null> {
  const {w, h} = SIZE[shape], pl = PLATE[shape === 'link' ? 'wide' : 'tall'], c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'), [plate, seal] = await Promise.all([picture(pl.src), picture(mark)]); if (!g || !plate) return null
  const dy = shape === 'square' ? -CUT : 0; g.imageSmoothingQuality = 'high'
  g.drawImage(plate, 0, dy, pl.w, pl.h)
  // the end wears his colours
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.75; g.fillStyle = k.p; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const [l0, r0, y0] = pl.cloth.top, [l1, r1, y1] = pl.cloth.foot, top = y0 * pl.h + dy, tall = (y1 - y0) * pl.h, far = r0 - l0, near = r1 - l1
  for (let y = 0; y < tall; y++) { const u = y / tall, v = rowAt(u, far, near), v2 = rowAt(Math.min(1, (y + 1) / tall), far, near), a = (l0 + (l1 - l0) * u) * pl.w, b = (r0 + (r1 - r0) * u) * pl.w
    g.drawImage(cloth, 0, Math.min(cloth.height - 1, v * cloth.height), cloth.width, Math.max(1, (v2 - v) * cloth.height), a, Math.floor(top + y), b - a, 1.6) }
  g.save(); g.beginPath(); g.moveTo(l0 * pl.w, top); g.lineTo(r0 * pl.w, top); g.lineTo(r1 * pl.w, top + tall); g.lineTo(l1 * pl.w, top + tall); g.closePath(); g.clip()
  // the light that is on the end is on the cloth, and six hundred hands under it make it a sheet and not a board
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55; g.drawImage(plate, 0, dy, pl.w, pl.h)
  const mid = ((l0 + r0 + l1 + r1) / 4) * pl.w, wide = near * pl.w, box = {x: l1 * pl.w, y: top, w: wide, h: tall}
  for (const [pitch, tilt, k0] of [[0.115, 0.32, 0.5], [0.071, -0.2, 0.34], [0.23, 0.12, 0.42]] as const) { const n = Math.ceil(1.6 / pitch)
    for (let i = 0; i < n; i++) { const x = mid - wide * 0.8 + (i + 0.35 * Math.sin(i * 2.4)) * pitch * wide, z = pitch * wide * (0.8 + 0.25 * Math.cos(i * 1.7)), q = g.createLinearGradient(x, 0, x + z, -tilt * z); q.addColorStop(0, 'transparent'); q.addColorStop(0.34, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(0,0,0,1)'); q.addColorStop(1, 'transparent'); g.globalAlpha = k0 * (0.6 + 0.4 * Math.sin(i * 5.1 + pitch * 40)); g.fillStyle = q
      g.save(); g.transform(1, 0, tilt, 1, -tilt * (top + tall / 2), 0); g.fillRect(x, box.y - 40, z, box.h + 80); g.restore() } }
  g.globalAlpha = 1; g.restore()

  /* the words: what he says, who he is, the dare and the way back */
  g.direction = k.rtl ? 'rtl' : 'ltr'; g.textBaseline = 'alphabetic'
  const shade = (y: number, z: number, up: boolean, strong = 0.92) => { const q = g.createLinearGradient(0, up ? z : y, 0, up ? y : z); q.addColorStop(0, k.ink); q.addColorStop(1, 'transparent'); g.globalAlpha = strong; g.fillStyle = q; g.fillRect(0, y, w, z - y); g.globalAlpha = 1 }
  const ribbon = (x: number, y: number, text: string, size: number) => { g.font = headFont(size, k.head); const wide = g.measureText(text).width + size * 0.9; g.save(); g.translate(x, y); g.transform(1, 0, -0.16, 1, 0, 0); g.fillStyle = k.p; g.fillRect(-wide / 2, -size * 0.98, wide, size * 1.34); g.restore(); g.fillStyle = k.on; g.textAlign = 'center'; g.fillText(text, x, y) }
  const foot = (x: number, y: number, s: number) => { if (seal) g.drawImage(seal, x - s / 2, y - s, s, s) }
  if (shape === 'link') {
    const x0 = 652, wide = w - x0 - 40, mid = x0 + wide / 2, q = g.createLinearGradient(x0 - 120, 0, x0 + 80, 0); q.addColorStop(0, 'transparent'); q.addColorStop(1, k.ink); g.globalAlpha = 0.86; g.fillStyle = q; g.fillRect(x0 - 120, 0, w - x0 + 120, h); g.globalAlpha = 1
    foot(mid, 172, 132); g.textAlign = 'center'; g.fillStyle = k.paper; fit(g, t.said, k.head, 76, wide); g.fillText(t.said, mid, 276); ribbon(mid, 366, t.club, Math.min(56, fit(g, t.club, k.head, 56, wide - 60)))
    g.fillStyle = k.paper; fit(g, t.ask, k.head, 48, wide); g.fillText(t.ask, mid, 474); g.direction = 'ltr'; g.font = bodyFont(26); g.fillText(t.link, mid, 548)
    return c
  }
  const story = shape === 'story', at = story ? {said: 330, size: 104, shade: 440, club: 1330, clubS: 72, ask: 1500, askS: 78, seal: 1700, sealS: 150, link: 1762, linkS: 34} : {said: 128, size: 88, shade: 200, club: 988, clubS: 54, ask: 0, askS: 0, seal: 1064, sealS: 104, link: 1080, linkS: 27}
  shade(0, at.shade, false); shade(story ? 1220 : 880, h, true, 0.96)
  g.textAlign = 'center'; g.fillStyle = k.paper; fit(g, t.said, k.head, at.size, w - 120); g.fillText(t.said, w / 2, at.said)
  ribbon(w / 2, at.club, t.club, fit(g, t.club, k.head, at.clubS, w - 260))
  g.fillStyle = k.paper; g.textAlign = 'center'
  if (story) { fit(g, t.ask, k.head, at.askS, w - 140); g.fillText(t.ask, w / 2, at.ask); foot(w / 2, at.seal, at.sealS); g.direction = 'ltr'; g.font = bodyFont(at.linkS); g.fillText(t.link, w / 2, at.link + 20) }
  else { foot(96, at.seal, at.sealS); g.direction = 'ltr'; g.font = bodyFont(at.linkS); g.fillText(t.link, w / 2, at.link - 20) }
  return c
}
