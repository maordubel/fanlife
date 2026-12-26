import * as T from 'three'
import {AD_CELLS, AD_SHEET, adSheet, FLOOR_AD, FLOOR_ADS, HUNG_ADS, type HungAd} from '../../hood/places/hallAds'
import {ONCE} from './diet'

/**
 * LIFE · Ussishkin — the posters on their boards: one sheet, one mesh, one draw. Until the sheet arrives, or if it never
 * does, every board hangs blank and pale, as the hall was before. Hapoel hangs them in their own inks; every other club
 * prints them in one ink, its own, so no rival's colour ever hangs in its hall.
 */
export function adQuads(ads: readonly HungAd[] = HUNG_ADS) {
  const g = new T.BufferGeometry(), pos: number[] = [], uv: number[] = [], index: number[] = []
  for (const q of ads) {
    const [x, y, w, h] = AD_CELLS[q.ad], i = pos.length / 3
    const u0 = (x + 1) / AD_SHEET.w, u1 = (x + w - 1) / AD_SHEET.w, v0 = 1 - (y + h - 1) / AD_SHEET.h, v1 = 1 - (y + 1) / AD_SHEET.h
    pos.push(q.a[0], q.y0, q.a[1], q.b[0], q.y0, q.b[1], q.b[0], q.y1, q.b[1], q.a[0], q.y1, q.a[1])
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1); index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index)
  return g
}

const INKED = new Map<string, WeakRef<HTMLCanvasElement>>()
/** the sheet as this club hangs it: as printed, or in its one ink on the same paper */
export function inked(img: HTMLImageElement, ink: string | null): HTMLImageElement | HTMLCanvasElement {
  if (!ink) return img
  // (one sheet for every board of the town: six places inked the same one, 63 MB on the card; 26.12.2026)
  const key = img.src + ' ' + ink, had = img.src ? INKED.get(key)?.deref() : undefined; if (had) return had
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const x = c.getContext('2d'); if (!x) return img
  x.drawImage(img, 0, 0)
  x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height)
  x.globalCompositeOperation = 'lighten'; x.fillStyle = ink; x.fillRect(0, 0, c.width, c.height)
  ONCE.add(c); if (img.src) INKED.set(key, new WeakRef(c))
  return c
}

/** fetch the sheet, hang it on the boards, print the court's four squares. `alive` says whether the hall still stands */
export function hangAds(o: {material: T.MeshBasicMaterial; floor: HTMLCanvasElement; floorMap: T.Texture; ink: string | null; lite: boolean; keep: <A extends {dispose(): void}>(r: A) => A; alive: () => boolean}) {
  if (typeof Image === 'undefined') return
  const img = new Image()
  img.onload = () => {
    if (!o.alive()) return
    const sheet = inked(img, o.ink), map = o.keep(new T.Texture(sheet)), k = img.width / AD_SHEET.w
    map.userData.print = true; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true
    o.material.map = map; o.material.needsUpdate = true
    const c = o.floor.getContext('2d'); if (!c) return
    c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .8
    for (const f of FLOOR_ADS) { const [x, y, w, h] = AD_CELLS[f.ad]; c.drawImage(sheet, x * k, y * k, w * k, h * k, f.u - FLOOR_AD.w / 2, f.v - FLOOR_AD.h / 2, FLOOR_AD.w, FLOOR_AD.h) }
    c.restore(); o.floorMap.needsUpdate = true
  }
  img.src = adSheet(o.lite)
}
