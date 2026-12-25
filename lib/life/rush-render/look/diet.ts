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
/** the street a device is given: a phone's own (what is behind walls left out, small things far off left out, the sunny road
 *  without its second drawing, the sharp ladder of look/sharp.ts) on High too. High on a phone used to be the desk's street,
 *  three to six times what a phone draws, so it fell to half its sharpness and 8 frames a second (22.12.2026) */
export const lightStreet = (quality: 'high' | 'lite', phone = onPhone()): boolean => phone || quality === 'lite'
/** the longest side by device: a phone's, High or light; smaller after the picture was once too much for it; a desk is never cut */
export const pictureCap = (phone: boolean, spare: boolean): number => !phone ? 0 : spare ? 256 : 512

/** the longest side of one texture. Only a picture marked as relief (the folds, sheen and shade of a person's clothes and
 *  skin: human/kit.ts) takes half of it: a street held 245 pictures of 1.4 MB on the card, most of them those (23.12.2026).
 *  Nothing is guessed from its colour space: the light baked for a room and a wall's stone are data too, and stay whole.
 *  A sheet of posters (`print`) holds forty of them: cut like one picture, each was sixty pixels wide and could not be read; it takes twice */
export const capFor = (t: {userData?: Record<string, unknown>}, cap: number): number => t.userData?.relief ? cap / 2 : t.userData?.print ? cap * 2 : cap

/** a person's clothes, shoes and hair: what is not colour takes half. The skin keeps its own: the player's face is the nearest one */
export function markRelief(m: Pick<THREE.MeshStandardMaterial, 'name' | 'map' | 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'aoMap'>): void {
  if (/skin/i.test(m.name)) return
  for (const t of [m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (t && t !== m.map) t.userData.relief = true
}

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

const isFile = (img: unknown): img is HTMLImageElement => typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement

/** one small canvas, used again for every picture: a phone's browser never gives a canvas' memory back while it is held,
 *  and one kept per picture was a second copy of everything on the card (the crash went on after the first diet) */
let scratch: HTMLCanvasElement | null = null
function draw(img: CanvasImageSource, to: Sized, on: HTMLCanvasElement): boolean {
  on.width = to.width; on.height = to.height
  const g = on.getContext('2d'); if (!g) return false
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  g.clearRect(0, 0, to.width, to.height); g.drawImage(img, 0, 0, to.width, to.height)
  return true
}

/** a packed picture is made lighter by leaving its largest drawings out (the spare rung only: packed, a 512 weighs a third of a megabyte) */
export function dropMips(t: THREE.CompressedTexture, most: number): boolean {
  const all = t.mipmaps ?? []; let k = 0; while (k < all.length - 1 && Math.max(all[k]!.width, all[k]!.height) > most) k++
  if (!k) return false
  t.mipmaps = all.slice(k); t.image = {width: all[k]!.width, height: all[k]!.height} as never; return true
}

/** on the spare rung a packed picture keeps 512 of its colour (and of a face's skin) and 256 of its relief, and what it leaves out is let go as the
 *  file is read: every room's pictures waited whole in memory for a visit that may never come (25.12.2026: 128 MB of them) */
export const packedCap = (t: Pick<THREE.Texture, 'colorSpace'>, of = ''): number => t.colorSpace === 'srgb' || /skin/i.test(of) ? 512 : 256
export function thinPacked(root: THREE.Object3D): void {
  root.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) for (const v of Object.values(m)) if ((v as THREE.CompressedTexture | null)?.isCompressedTexture) dropMips(v as THREE.CompressedTexture, packedCap(v as THREE.Texture, m.name))
  })
}

/**
 * Sends a texture to one renderer's card at a size this device can hold. The file's own picture stays the texture's source
 * (the browser drops its pixels by itself when memory is short); only the smaller drawing is sent. `whole`: pictures already
 * on this card at their own size, never swapped under it. True when it was made smaller.
 */
export function sendCut(t: THREE.Texture, most: number, whole: WeakSet<object>, send: () => void): boolean {
  if ((t as THREE.CompressedTexture).isCompressedTexture) { const cut = most > 0 && most <= 256 && !whole.has(t.source) && dropMips(t as THREE.CompressedTexture, most * 2); send(); return cut }
  const cap = capFor(t, most)
  const src = t.source as {data: unknown}, img = src.data
  if (whole.has(src) || !cap) { send(); return false }
  if (!isFile(img)) { const cut = slim(t, cap); send(); return cut }
  const to = fitTo(img.width, img.height, cap)
  if (!to || !draw(img, to, scratch ??= document.createElement('canvas'))) { send(); return false }
  src.data = scratch
  try { send() } finally { src.data = img }
  return true
}

/** every loaded picture the materials under `root` read, sent cut; `done` remembers what this renderer already has */
export function sendUnder(root: THREE.Object3D, cap: number, done: WeakSet<object>, whole: WeakSet<object>, send: (t: THREE.Texture) => void): void {
  root.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (done.has(m)) continue
      let all = true
      for (const v of Object.values(m)) {
        const t = v as THREE.Texture | null
        if (!t || !t.isTexture || done.has(t)) continue
        if (!t.source.data) { all = false; continue }
        done.add(t); if (isLoaded(t.source.data) || (t as THREE.CompressedTexture).isCompressedTexture) sendCut(t, cap, whole, () => send(t))
      }
      if (all) done.add(m) // one still waiting for its picture is looked at again
    }
  })
}

const seen = new WeakSet<object>()
/** a decoded bitmap is replaced by its smaller drawing (it has no file to fall back on, and would stay decoded for ever) */
export function slim(t: THREE.Texture, cap: number): boolean {
  const src = t.source as {data: unknown}
  if (seen.has(src)) return false
  const img = src.data
  if (!isLoaded(img)) return false
  seen.add(src)
  const to = fitTo(img.width, img.height, cap); if (!to) return false
  const c = document.createElement('canvas')
  if (!draw(img, to, c)) return false
  src.data = c
  return true
}

/** the target's column of light is for finding him from afar: near, it lay over his face like a curtain, and the ring, the
 *  mark and the arrows on the ground say it alone. Whole from 24 m, gone at 9. */
export const beaconNear = (metres: number): number => Math.min(1, Math.max(0, (metres - 9) / 15))
