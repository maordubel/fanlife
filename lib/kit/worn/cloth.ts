/**
 * LIFE · the shirt's picture (owner, 23.12.2026): `paint.ts` on a canvas, handed to the jersey as a texture. The cloth and
 * its pattern are there at once; the crest, the maker and the sponsor are printed as each arrives (nothing waits on a
 * file). One texture per shirt, for as long as the owner of the cache lives.
 */
import * as THREE from 'three'
import {paintWorn, picsOf, type Print} from './paint'
import type {WornKit} from './record'

const PICS = new Map<string, Promise<HTMLImageElement | null>>()
/** a mark's picture, asked for once in the page's life */
export function markPic(src: string): Promise<HTMLImageElement | null> {
  let p = PICS.get(src)
  if (!p) { p = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => { PICS.delete(src); res(null) }; i.src = src }); PICS.set(src, p) }
  return p
}
export type Cloths = {of(k: WornKit, print?: Print | null): THREE.CanvasTexture | null; /** every mark of every shirt asked for so far is on it */ ready(): Promise<void>; /** let one shirt's picture go */ forget(k: WornKit): void; dispose(): void}
/** `size`: the picture's side (a desk 3072: a crest about 220 pixels across; a phone 1536) */
export function createCloths(o: {lite: boolean; size?: number}): Cloths {
  const all = new Map<string, THREE.CanvasTexture>(), wait = new Set<Promise<void>>(), size = o.size ?? (o.lite ? 1536 : 3072); let gone = false
  return {
    of(k, print) {
      const key = `${k.id}|${print ? `${print.name}|${print.number}` : ''}`, had = all.get(key); if (had) return had
      const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); if (!g) return null
      const pics = new Map<string, HTMLImageElement>(); paintWorn(g, size, k, pics, print)
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = o.lite ? 4 : 12; all.set(key, t)
      const p = Promise.all(picsOf(k).map(f => markPic(f).then(i => { if (i) pics.set(f, i) }))).then(() => { if (gone || !pics.size) return; paintWorn(g, size, k, pics, print); t.needsUpdate = true })
      wait.add(p); void p.finally(() => wait.delete(p)); return t
    },
    ready: () => Promise.allSettled([...wait]).then(() => undefined),
    forget(k) { for (const [key, t] of all) if (key.startsWith(k.id + '|')) { t.dispose(); const c = t.image as HTMLCanvasElement; c.width = c.height = 1; all.delete(key) } },
    dispose() { gone = true; for (const t of all.values()) { t.dispose(); const c = t.image as HTMLCanvasElement; c.width = c.height = 1 } all.clear() },
  }
}
