import * as T from 'three'
import {still} from './painted'
import {OUTDOOR_CELLS, OUTDOOR_SHEET, outdoorSheet, type OutdoorAd} from '../../outdoorAds'
import {inked} from './hallAdPrint'

/**
 * LIFE · our products on boards out of doors: every poster of a place in one mesh, one sheet, one draw. The boards behind
 * them belong to the place (a model, a shelter, a pillar) and stand blank until the sheet arrives, or for good if it never
 * does. In a town whose club is not Hapoel the sheet is printed in that club's one ink (hallAdPrint.ts → inked).
 */
type P3 = readonly [number, number, number]
/** corners as they are read: bottom left, bottom right, top right, top left */
export type Hung = {ad: OutdoorAd; p: readonly [P3, P3, P3, P3]}

export function outdoorQuads(hung: readonly (Hung | Strip)[], off = 0.03): T.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], index: number[] = [], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3()
  for (const h of hung) {
    const [x, y, w, d] = OUTDOOR_CELLS[h.ad], i = pos.length / 3, [c0, c1] = 'u' in h ? h.u : [0, 1], u0 = (x + 2 + (w - 4) * c0) / OUTDOOR_SHEET.w, u1 = (x + 2 + (w - 4) * c1) / OUTDOOR_SHEET.w, v0 = 1 - (y + d - 2) / OUTDOOR_SHEET.h, v1 = 1 - (y + 2) / OUTDOOR_SHEET.h
    a.set(...h.p[1]).sub(n.set(...h.p[0])); b.set(...h.p[3]).sub(n); n.crossVectors(a, b).normalize()
    for (const q of h.p) { pos.push(q[0] + n.x * off, q[1] + n.y * off, q[2] + n.z * off); nor.push(n.x, n.y, n.z) }
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1); index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g
}
/** an upright poster: its foot's middle, the way it faces (0 looks to +z), its size */
export function upright(ad: OutdoorAd, x: number, y: number, z: number, face: number, w: number, h: number): Hung {
  const rx = Math.cos(face) * w / 2, rz = -Math.sin(face) * w / 2
  return {ad, p: [[x - rx, y, z - rz], [x + rx, y, z + rz], [x + rx, y + h, z + rz], [x - rx, y + h, z - rz]]}
}

/** a poster pasted round a pillar: four flat strips of it. `w` across the curve, `r` the pillar's radius */
export type Strip = Hung & {u: readonly [number, number]}
export function bent(ad: OutdoorAd, x: number, y: number, z: number, face: number, r: number, w: number, h: number, n = 4): Strip[] {
  const a = w / r, at = (k: number, up: number): P3 => { const t = face - a / 2 + a * k / n; return [x + Math.sin(t) * r, y + up, z + Math.cos(t) * r] }
  return Array.from({length: n}, (_, k): Strip => ({ad, u: [k / n, (k + 1) / n], p: [at(k, 0), at(k + 1, 0), at(k + 1, h), at(k, h)]}))
}

type Keep = <X extends {dispose(): void}>(x: X) => X
/** the sheet as a material of the place's own; `shown` is called once it can be drawn. `glow` lights it from behind at night */
export function outdoorPaper(o: {lite: boolean; ink: string | null; keep: Keep; alive: () => boolean; glow?: number; shown: () => void}): T.MeshStandardMaterial {
  const m = o.keep(new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.82})); m.name = 'outdoor-ads'
  if (typeof Image === 'undefined') return m
  const img = new Image()
  img.onload = () => { if (!o.alive()) return
    const t = o.keep(new T.Texture(inked(img, o.ink))); t.userData.print = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.lite ? 4 : 8; t.needsUpdate = true; m.map = t
    if (o.glow) { m.emissive.set('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = o.glow }
    m.needsUpdate = true; o.shown() }
  img.src = outdoorSheet(o.lite); return m
}
/**
 * Boards that turn (owner, 25.12.2026, before the hall's low boards: "here too I want advertisements that change, from our own
 * system"): each board folds shut across its middle and opens on the next of our posters, one after another along the row.
 * What the board itself has painted on it shows through where a turn has none (`null`). One small picture, one mesh, one draw.
 */
export const TURN_S = 8
const FOLD_S = 0.34, ALONG_S = 0.22
/** which poster (or none) board `i` shows in turn `n`: neighbours differ, and each board goes through them all */
export const turning = (list: readonly (OutdoorAd | null)[], i: number, n: number): OutdoorAd | null => list[(((i * 3 + n) % list.length) + list.length) % list.length]!
/** a board's half-opening (0 shut, 1 open) and its turn, at `t` seconds */
export function foldAt(t: number, i: number): {n: number; open: number} {
  const at = t + TURN_S / 2 - i * ALONG_S, n = Math.floor(at / TURN_S), into = at - n * TURN_S, left = TURN_S - into
  return {n, open: into < FOLD_S ? Math.sin(into / FOLD_S * Math.PI / 2) : left < FOLD_S ? Math.sin(left / FOLD_S * Math.PI / 2) : 1}
}
export function hangTurning(o: {name: string; boards: readonly Hung['p'][]; list: readonly (OutdoorAd | null)[]; lite: boolean; ink: string | null; tint?: T.ColorRepresentation; keep: Keep; alive: () => boolean; off?: number}): {mesh: T.Mesh; at(t: number): void} {
  const ads = [...new Set(o.list.filter((a): a is OutdoorAd => !!a))], cw = o.lite ? 384 : 512, ch = Math.round(cw / 5), rows = Math.ceil(ads.length / 2), W = cw * 2, H = ch * rows
  const g = o.keep(outdoorQuads(o.boards.map(p => ({ad: ads[0]!, p})), o.off)), flat = Float32Array.from(g.getAttribute('position').array), pos = g.getAttribute('position') as T.BufferAttribute, uv = g.getAttribute('uv') as T.BufferAttribute
  const paper = o.keep(new T.MeshBasicMaterial({color: o.tint ?? '#ffffff', fog: false, toneMapped: false})); paper.name = 'turning-ads'
  const mesh = new T.Mesh(g, paper); mesh.name = o.name; mesh.visible = false
  if (typeof Image !== 'undefined') { const img = new Image()
    img.onload = () => { if (!o.alive()) return
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (!x) return
      const sheet = inked(img, o.ink), k = img.width / OUTDOOR_SHEET.w; x.imageSmoothingQuality = 'high'
      ads.forEach((a, i) => { const [cx, cy, w, h] = OUTDOOR_CELLS[a]; x.drawImage(sheet, (cx + 2) * k, (cy + 2) * k, (w - 4) * k, (h - 4) * k, (i % 2) * cw, Math.floor(i / 2) * ch, cw, ch) })
      const t = still(o.keep(new T.CanvasTexture(c))); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; paper.map = t; paper.needsUpdate = true; mesh.visible = true }
    img.src = outdoorSheet(o.lite) }
  const was: string[] = []
  return {mesh, at(t) { let moved = false
    o.boards.forEach((_, i) => { const {n, open} = foldAt(t, i), ad = turning(o.list, i, n), now = ad ? open : 0, key = n + ':' + now.toFixed(3)
      if (was[i] === key) return
      was[i] = key; moved = true; const q = i * 4
      for (let e = 0; e < 2; e++) { const y0 = flat[(q + e) * 3 + 1]!, y1 = flat[(q + 3 - e) * 3 + 1]!, m = (y0 + y1) / 2; pos.setY(q + e, m + (y0 - m) * now); pos.setY(q + 3 - e, m + (y1 - m) * now) }
      if (ad) { const k = ads.indexOf(ad), u = (k % 2) / 2, v = 1 - Math.floor(k / 2) / rows, e = 1 / W, f = 1 / H; uv.setXY(q, u + e, v - 1 / rows + f); uv.setXY(q + 1, u + .5 - e, v - 1 / rows + f); uv.setXY(q + 2, u + .5 - e, v - f); uv.setXY(q + 3, u + e, v - f) } })
    if (moved) pos.needsUpdate = uv.needsUpdate = true }}
}
/** hang them: one mesh, invisible until its sheet is there */
export function hangOutdoor(hung: readonly Hung[], o: {name: string; lite: boolean; ink: string | null; keep: Keep; alive: () => boolean; glow?: number; off?: number}): T.Mesh {
  const mesh = new T.Mesh(o.keep(outdoorQuads(hung, o.off)), outdoorPaper({...o, shown: () => { mesh.visible = true }}))
  mesh.name = o.name; mesh.visible = false; mesh.receiveShadow = !o.lite; return mesh
}
