import * as T from 'three'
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
    const t = o.keep(new T.Texture(inked(img, o.ink))); t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.lite ? 4 : 8; t.needsUpdate = true; m.map = t
    if (o.glow) { m.emissive.set('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = o.glow }
    m.needsUpdate = true; o.shown() }
  img.src = outdoorSheet(o.lite); return m
}
/** hang them: one mesh, invisible until its sheet is there */
export function hangOutdoor(hung: readonly Hung[], o: {name: string; lite: boolean; ink: string | null; keep: Keep; alive: () => boolean; glow?: number; off?: number}): T.Mesh {
  const mesh = new T.Mesh(o.keep(outdoorQuads(hung, o.off)), outdoorPaper({...o, shown: () => { mesh.visible = true }}))
  mesh.name = o.name; mesh.visible = false; mesh.receiveShadow = !o.lite; return mesh
}
