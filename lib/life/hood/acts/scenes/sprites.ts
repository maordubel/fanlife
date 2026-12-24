/**
 * LIFE · the hood — THE CUT-OUTS of the close-up games: the street's own bodies and the small things a hand holds,
 * photographed in Blender (`scripts/life/blender/hands`) on one sheet, with a second sheet that says what on them belongs
 * to a club. A shirt, a scarf or a cap takes its colour here, once, and is kept: a crowd of thirty costs thirty plain
 * `drawImage` calls. Until a sheet is in, a sprite is simply not there; his clock waits for both (`warmSprites`, ActCard).
 */
import ATLAS from './hands-atlas.json'
import GRIPS from './grips-atlas.json'
import type {G} from './paint'

type Frame = readonly [x: number, y: number, w: number, h: number, metres: number, mid: number]
const AT = ATLAS as unknown as Record<string, Frame>
export type SpriteId = keyof typeof ATLAS
export type SpriteOpt = {
  /** height in canvas pixels, or (people) canvas pixels a metre */
  h?: number; m?: number
  /** what belongs to a club takes this colour */
  tint?: string
  flip?: boolean; alpha?: number; rot?: number
  /** `dark`: only its shape, in this colour (a place somebody stood) */
  dark?: string
  /** the cut edge at the waist melts away */
  melt?: boolean
}
const sheets = new Map<string, HTMLImageElement>(), cut = new Map<string, HTMLCanvasElement>()
function sheet(path: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null
  let im = sheets.get(path)
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = path; sheets.set(path, im)
    // one that did not come is asked for again after a breath, never on every frame
    im.onerror = () => { setTimeout(() => sheets.delete(path), 1500) } }
  return im.complete && im.naturalWidth ? im : null
}
/** start the sheets on their way (the card asks while its intro is up); true once the people and the hands can be drawn */
export const warmSprites = (): boolean => { const all = sheet('/life/games/hands.webp'), club = sheet('/life/games/hands-club.webp'), grips = sheet('/life/games/grips.webp'); return !!all && !!club && !!grips }
/** a hand that holds (scripts/life/blender/hands/grips.py), the middle of its palm on (0, 0); `on`: only the fingers that lie over the thing. `q`: canvas pixels for one of the sheet's */
export type GripId = 'grip' | 'grip-boy' | 'pinch' | 'pinch-boy' | 'thumb'
export function gripped(g: G, id: GripId, q: number, on = false): void {
  const im = sheet('/life/games/grips.webp'), [x, y, w, h, mx, my] = (GRIPS as unknown as Record<string, readonly [number, number, number, number, number, number]>)[on ? `${id}-on` : id]!
  if (im) g.drawImage(im, x, y, w, h, -mx * w * q, -my * h * q, w * q, h * q)
}

function cutOut(id: string, o: SpriteOpt): HTMLCanvasElement | null {
  const key = `${id}|${o.dark ?? ''}|${o.tint ?? ''}|${o.melt ? 1 : 0}`, had = cut.get(key)
  if (had) return had
  const all = sheet('/life/games/hands.webp'), club = sheet('/life/games/hands-club.webp'), f = AT[id]
  if (!all || !club || !f || typeof document === 'undefined') return null
  const [x, y, w, h] = f, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = w; c.height = h
  if (!g) return null
  g.drawImage(all, x, y, w, h, 0, 0, w, h)
  if (o.tint) {
    const t = document.createElement('canvas'), k = t.getContext('2d')!
    t.width = w; t.height = h
    k.drawImage(club, x / 2, y / 2, w / 2, h / 2, 0, 0, w, h)
    k.globalCompositeOperation = 'source-in'; k.fillStyle = o.tint; k.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'multiply'; g.drawImage(t, 0, 0)
    g.globalCompositeOperation = 'destination-in'; g.drawImage(all, x, y, w, h, 0, 0, w, h)
  }
  if (o.dark) { g.globalCompositeOperation = 'source-in'; g.fillStyle = o.dark; g.fillRect(0, 0, w, h) }
  if (o.melt) { const l = g.createLinearGradient(0, h * 0.62, 0, h); l.addColorStop(0, 'black'); l.addColorStop(1, 'transparent'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = l; g.fillRect(0, 0, w, h) }
  // a run of colours never seen again does not stay for ever
  if (cut.size > 220) cut.clear()
  cut.set(key, c)
  return c
}
/** a cut-out standing on (x, y): the middle of its foot, or of the edge it is cut at */
export function sprite(g: G, id: SpriteId, x: number, y: number, o: SpriteOpt): boolean {
  const c = cutOut(id, o), f = AT[id]!
  if (!c) return false
  const h = o.h ?? f[4] * (o.m ?? 100), w = h * f[2] / f[3]
  g.save(); g.translate(x, y); if (o.rot) { g.translate(0, -h / 2); g.rotate(o.rot); g.translate(0, h / 2) }
  if (o.flip) g.scale(-1, 1)
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha
  g.drawImage(c, -w * f[5], -h, w, h); g.restore()
  return true
}
/** one of THE WORKER's own props (`public/life/art/prop*.webp`), its middle on (x, y) */
export function prop(g: G, name: string, x: number, y: number, h: number, rot = 0): boolean {
  const im = sheet(`/life/art/${name}.webp`)
  if (!im) return false
  const w = h * im.naturalWidth / im.naturalHeight
  g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore()
  return true
}
