/**
 * LIFE · how large a picture may be on a phone's graphics card (owner, 22.12.2026: the game crashes on every opening).
 * A phone draws the street into about 600 by 1000 pixels and still carried every wall, face and shirt at the size a desk
 * needs, hundreds of them at once: each 1024 square is 5.6 MB with its smaller copies, whatever its file weighs. That is
 * the memory a phone runs out of, not the number of pixels on the screen.
 * A picture larger than its rung allows is drawn smaller once, just before it is sent to the card. Only loaded pictures:
 * a canvas the game goes on painting, a data table and a picture already in place are left as they are.
 */
import type * as THREE from 'three'

/** a finger, not a mouse: a phone or a tablet */
export const onPhone = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
/** the longest side by device: a phone's, High or light; smaller after the picture was once too much for it; a desk is never cut */
export const pictureCap = (phone: boolean, spare: boolean): number => !phone ? 0 : spare ? 256 : 512

type Sized = {width: number; height: number}
/** the size a picture is drawn at so that its longer side is no more than `cap`, or null when it already fits */
export function fitTo(w: number, h: number, cap: number): Sized | null {
  const long = Math.max(w, h)
  if (!(long > cap) || !(Math.min(w, h) > 0)) return null
  const k = cap / long
  return {width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k))}
}

/** a loaded picture (a file's), never one the game paints or computes */
const isLoaded = (img: unknown): img is CanvasImageSource & Sized =>
  (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) || (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap)

/** every picture the materials under `root` read, slimmed; `done` remembers the materials already looked at */
export function slimUnder(root: THREE.Object3D, cap: number, done: WeakSet<object>): void {
  root.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (done.has(m)) continue
      let all = true
      for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) { if ((v as THREE.Texture).source.data) slim(v as THREE.Texture, cap); else all = false }
      if (all) done.add(m) // one still waiting for its picture is looked at again
    }
  })
}

const seen = new WeakSet<object>()
/** already on the card at its own size: never swapped under it (a later upload would write a small picture into a large place) */
export const keepWhole = (t: THREE.Texture): void => { if (t.source.data) seen.add(t.source) }
/** the texture's picture made to fit; textures that share a picture share the smaller one. True when it was made smaller */
export function slim(t: THREE.Texture, cap: number): boolean {
  const src = t.source as {data: unknown}
  if (seen.has(src)) return false
  const img = src.data
  if (!isLoaded(img)) return false
  seen.add(src)
  const to = fitTo(img.width, img.height, cap); if (!to) return false
  const c = document.createElement('canvas'); c.width = to.width; c.height = to.height
  const g = c.getContext('2d'); if (!g) return false
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, to.width, to.height)
  src.data = c
  return true
}
