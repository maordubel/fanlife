/**
 * LIFE · THE PICTURE HE IS PROUD OF (owner, 27.12.2026: "tools so the players market us themselves, out of pride"). Himself,
 * as he is dressed now, on the way to the light in his club's colour, with the place he has reached in the stand over his
 * head. Three shapes (`displayShare.ts → SIZE`). Painted here in the browser; nothing leaves the phone unless he sends it.
 */
import {bodyFont, headFont} from '../type'
import {SIZE, type Shape} from './displayShare'
import {walkEra, walkSrc} from './walk'

export type PrideWords = {/** the place in the stand, the headline */ rank: string; /** who, how old, which year */ who: string; points: string; place: string; ask: string; club: string; link: string}
export type PrideInk = {p: string; on: string; paper: string; ink: string; rtl: boolean}

const picture = async (src: string | null): Promise<HTMLImageElement | null> => { if (!src) return null; const i = new Image(); i.src = src; await i.decode().catch(() => null); return i.naturalWidth ? i : null }
/** the largest size that keeps the headline in `most` lines of the column */
function set(g: CanvasRenderingContext2D, text: string, from: number, width: number, most: number): {size: number; lines: string[]} {
  for (let s = from; ; s -= 4) { g.font = headFont(s); const lines: string[] = []; let cur = '', fits = true
    for (const word of text.split(/\s+/)) { const t = cur ? `${cur} ${word}` : word; if (cur && g.measureText(t).width > width) { lines.push(cur); cur = word } else cur = t; if (g.measureText(cur).width > width) fits = false }
    lines.push(cur); if (fits && lines.length <= most || s < 36) return {size: s, lines} }
}
/** where the street lies in each shape (its width, and the point of it that is the middle of the floodlights), where he stands and where the words are */
const PLAN: Readonly<Record<Shape, {bg: 'p' | 'l'; wide: number; x: number; y: number; him: {x: number; foot: number; h: number}; col: {x: number; w: number} | null}>> = {
  story: {bg: 'p', wide: 1.34, x: -0.17, y: -300, him: {x: .5, foot: 1660, h: 1050}, col: null},
  square: {bg: 'p', wide: 1.12, x: -0.06, y: -560, him: {x: .74, foot: 1064, h: 1000}, col: {x: 64, w: 520}},
  link: {bg: 'l', wide: 1.1, x: -0.05, y: -40, him: {x: .8, foot: 640, h: 620}, col: {x: 56, w: 660}},
}

export async function paintPride(shape: Shape, him: string | null, age: number, t: PrideWords, k: PrideInk, mark: string): Promise<HTMLCanvasElement | null> {
  const {w, h} = SIZE[shape], pl = PLAN[shape], src = walkSrc(walkEra(age), pl.bg), c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'), [street, cloth, man, seal, game] = await Promise.all([picture(src.pic), picture(src.club), picture(him), picture(mark), picture('/brand/life/life-logo-light-600.webp')]); if (!g || !street) return null
  g.imageSmoothingQuality = 'high'
  // the street, its cloth in his club's colour
  const W = w * pl.wide, H = W * street.naturalHeight / street.naturalWidth, X = w * pl.x; g.fillStyle = k.ink; g.fillRect(0, 0, w, h); g.drawImage(street, X, pl.y, W, H)
  if (cloth) { const m = document.createElement('canvas'); m.width = cloth.naturalWidth; m.height = cloth.naturalHeight; const q = m.getContext('2d'); if (q) { q.drawImage(cloth, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = k.p; q.fillRect(0, 0, m.width, m.height); g.globalCompositeOperation = 'multiply'; g.drawImage(m, X, pl.y, W, H); g.globalCompositeOperation = 'source-over' } }
  const shade = (x0: number, y0: number, x1: number, y1: number, strong: number) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, k.ink); q.addColorStop(1, 'transparent'); g.globalAlpha = strong; g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalAlpha = 1 }
  const rtl = k.rtl, flip = rtl && pl.col !== null
  // he stands in its light: a warm edge behind him, his own shadow under him
  const hx = w * (flip ? 1 - pl.him.x : pl.him.x), hh = pl.him.h, hw = man ? hh * man.naturalWidth / man.naturalHeight : 0
  if (pl.col) shade(flip ? w : 0, 0, flip ? w * .25 : w * .75, 0, .92)
  if (man) {
    const q = g.createRadialGradient(hx, pl.him.foot - 14, 0, hx, pl.him.foot - 14, hw * .42); q.addColorStop(0, k.ink); q.addColorStop(1, 'transparent'); g.save(); g.translate(0, (pl.him.foot - 14) * .86); g.scale(1, .14); g.globalAlpha = .9; g.fillStyle = q; g.fillRect(hx - hw, pl.him.foot - 14 - hw, hw * 2, hw * 2); g.restore(); g.globalAlpha = 1
    g.save(); g.shadowColor = k.paper; g.shadowBlur = 34; g.globalAlpha = .5; g.drawImage(man, hx - hw / 2, pl.him.foot - hh, hw, hh); g.restore(); g.drawImage(man, hx - hw / 2, pl.him.foot - hh, hw, hh)
  }
  g.direction = rtl ? 'rtl' : 'ltr'; g.textBaseline = 'alphabetic'
  const say = (text: string, x: number, y: number, size: number, ink = k.paper) => { g.font = headFont(size); g.fillStyle = ink; g.fillText(text, x, y) }
  /** the club's cloth with a word on it, slanted as a banner is held; `x` is its middle, or the side the reader starts from */
  const ribbon = (text: string, x: number, y: number, from: number, width: number, mid: boolean) => { const {size} = set(g, text, from, width - from, 1); g.font = headFont(size); const wide = g.measureText(text).width + size * .9, cx = mid ? x : rtl ? x - wide / 2 : x + wide / 2, al = g.textAlign
    g.save(); g.translate(cx, y); g.transform(1, 0, -.14, 1, 0, 0); g.fillStyle = k.p; g.fillRect(-wide / 2, -size, wide, size * 1.38); g.restore(); g.textAlign = 'center'; g.fillStyle = k.on; g.fillText(text, cx, y); g.textAlign = al }
  const logo = (x: number, y: number, size: number) => { if (game) g.drawImage(game, x, y, size, size * game.naturalHeight / game.naturalWidth) }
  if (!pl.col) {
    shade(0, 0, 0, 760, .95); shade(0, h, 0, h - 700, .98); shade(0, h, 0, h - 420, .9)
    g.textAlign = 'center'; const mid = w / 2, head = set(g, t.rank, 168, w - 130, 1).size >= 104 ? set(g, t.rank, 168, w - 130, 1) : set(g, t.rank, 124, w - 130, 2); logo(mid - 105, 96, 210)
    g.font = bodyFont(40); g.fillStyle = k.paper; g.fillText(t.who, mid, 300)
    head.lines.forEach((l, i) => say(l, mid, 318 + head.size * (.94 + i * .98), head.size))
    ribbon(t.points, mid, 1500, 92, w - 160, true); say(t.place, mid, 1604, set(g, t.place, 54, w - 160, 1).size)
    say(t.ask, mid, 1712, set(g, t.ask, 76, w - 160, 1).size)
    if (seal) g.drawImage(seal, mid - 44, 1742, 88, 88); g.direction = 'ltr'; g.font = bodyFont(32); g.fillText(t.link, mid, 1876)
    return c
  }
  const sq = shape === 'square', x = flip ? w - pl.col.x : pl.col.x, cw = pl.col.w, head = set(g, t.rank, sq ? 108 : 92, cw, sq ? 3 : 2); g.textAlign = rtl ? 'right' : 'left'
  const lw = sq ? 190 : 128; logo(flip ? x - lw : x, sq ? 60 : 38, lw)
  let y = sq ? 268 : 166; g.font = bodyFont(sq ? 36 : 28); g.fillStyle = k.paper; g.fillText(t.who, x, y); y += sq ? 16 : 10
  for (const [i, l] of head.lines.entries()) say(l, x, y + head.size * (.94 + i * .98), head.size)
  y += head.size * (head.lines.length * .98 + .2) + (sq ? 74 : 52); ribbon(t.points, x, y, sq ? 66 : 46, cw, false); y += sq ? 88 : 60; say(t.place, x, y, set(g, t.place, sq ? 44 : 34, cw, 1).size)
  const fy = h - (sq ? 64 : 40), s = sq ? 84 : 62; if (sq) say(t.ask, x, fy - 118, set(g, t.ask, 60, cw, 1).size); else say(t.ask, x, fy - 82, set(g, t.ask, 42, cw, 1).size)
  if (seal) g.drawImage(seal, flip ? x - s : x, fy - s * .8, s, s)
  g.direction = 'ltr'; g.font = bodyFont(sq ? 28 : 24); g.fillStyle = k.paper; g.fillText(t.link, flip ? x - s - 18 : x + s + 18, fy)
  return c
}
