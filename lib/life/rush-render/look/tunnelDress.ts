/**
 * LIFE · what hangs in the tunnel under the stand (owner, 24.12.2026: the ground is the supporter's temple). Eleven metres
 * of bare blocks led to the pitch. One wall carries the club's name in paint, a letter as tall as a boy; the other the
 * framed pictures a father stops at. The pictures are drawn and tell no fact (look/wallArt.ts); no crest.
 * Cost: one sheet and one draw for the pictures and the name, one batch of frames.
 */
import {headFont} from '../../type'
import * as THREE from 'three'
import {wallArt, type WallArt} from './wallArt'

export type Hung = {side: -1 | 1; /** metres in from the gate */ d: number; y: number; w: number; h: number; cell: keyof typeof CELLS}
/** the sheet, 1024 square: x, y, w, h */
export const CELLS = {name: [0, 0, 1024, 150], a: [0, 160, 504, 307], b: [512, 160, 504, 307], c: [0, 475, 504, 307], d: [512, 475, 504, 307]} as const
const ART: readonly (readonly [keyof typeof CELLS, WallArt])[] = [['a', 'line-up'], ['b', 'ground'], ['c', 'pennants'], ['d', 'pitch']]

/** Pure: what hangs where in a tunnel `len` metres long. He walks in with the name on his left. */
export function tunnelHangs(whole: number, /** the first metres are the open gate's (gateHouse.ts) */ from = 0): Hung[] {
  const len = whole - from, w = Math.min(8.6, len - (from ? 0.7 : 2)), out: Hung[] = [{side: -1, d: from + len / 2, y: 2.13, w, h: w * 150 / 1024, cell: 'name'}]
  const n = Math.max(1, Math.min(4, Math.floor((len - 1.2) / 2.3))), gap = len / n
  for (let i = 0; i < n; i++) out.push({side: 1, d: from + gap * (i + 0.5), y: 2.12, w: 1.42, h: 0.865, cell: ART[i]![0]})
  return out
}

export function dressTunnel(o: {scene: THREE.Scene; wallZ: number; z0: number; halfW: number; /** the tunnel stands as a house of its own, its outer faces this far out from its walls: the name is painted there too */ outer?: number; club: string; second: string; paint: string; name: string; /** see tunnelHangs */ from?: number; /** his own ground, painted: it takes the frame of the drawn one when it arrives */ ground?: string; keep: <T extends {dispose(): void}>(x: T) => T; std: (c: string, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial}): void {
  if (typeof document === 'undefined') return
  const hangs = tunnelHangs(o.wallZ - o.z0, o.from), cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); if (!g) return
  for (const [cell, art] of ART) { const t = wallArt(art, o.club, o.second, 11), [x, y, w, h] = CELLS[cell]; g.drawImage(t.image as HTMLCanvasElement, x, y, w, h); t.dispose() }
  { const [, , w, h] = CELLS.name; g.font = headFont(128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.paint; g.fillText(o.name, w / 2, h / 2 + 6, w - 12) }
  const map = o.keep(new THREE.CanvasTexture(cv)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  if (o.ground && typeof Image !== 'undefined') {
    let gone = false; o.keep({dispose: () => { gone = true }})
    const im = new Image(); im.onload = () => { if (gone) return
      const [x, y, w, h] = CELLS.b, k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h); map.needsUpdate = true }
    im.src = o.ground
  }
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], frames: THREE.Matrix4[] = [], q = new THREE.Quaternion()
  for (const s of hangs) {
    const n = -s.side, k = pos.length / 3, off = s.cell === 'name' ? 0.008 : 0.052, x = s.side * o.halfW + n * off, z = o.wallZ - s.d, [cx, cy, cw, ch] = CELLS[s.cell]
    // the reader stands inside facing the wall: his right is further in on the left-hand wall and nearer the gate on the other
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(x, s.y + b * s.h / 2, z - n * a * s.w / 2); nor.push(n, 0, 0); uv.push((cx + (a > 0 ? cw : 0)) / 1024, 1 - (cy + (b > 0 ? 0 : ch)) / 1024) }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    if (s.cell !== 'name') frames.push(new THREE.Matrix4().compose(new THREE.Vector3(s.side * o.halfW + n * 0.024, s.y, z), q, new THREE.Vector3(0.048, s.h + 0.1, s.w + 0.1)))
  }
  if (o.outer) for (const side of [-1, 1] as const) { // the same, read from the pavement: his right is nearer the gate on the left-hand face
    const k = pos.length / 3, x = side * (o.halfW + o.outer + 0.008), z = o.wallZ - 3.1, [cx, cy, cw, ch] = CELLS.name, w = 4.4, h = w * ch / cw
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(x, 2.93 + b * h / 2, z - side * a * w / 2); nor.push(side, 0, 0); uv.push((cx + (a > 0 ? cw : 0)) / 1024, 1 - (cy + (b > 0 ? 0 : ch)) / 1024) }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const geo = o.keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx)
  const m = new THREE.Mesh(geo, o.keep(new THREE.MeshStandardMaterial({map, transparent: true, alphaTest: 0.04, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}))); m.name = 'tunnel-pictures'; m.receiveShadow = true; o.scene.add(m)
  const im = new THREE.InstancedMesh(o.keep(new THREE.BoxGeometry(1, 1, 1)), o.keep(o.std('#3b2a20', {roughness: 0.6})), frames.length); frames.forEach((f, i) => im.setMatrixAt(i, f)); im.name = 'tunnel-frames'; im.computeBoundingSphere(); o.scene.add(im)
}
