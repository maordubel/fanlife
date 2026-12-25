/**
 * LIFE · A SIGN, HUNG: the board over the door with its thickness, its brackets and its lamps, and the round blade that
 * stands out over the pavement, so a place is known from down the street and not only from in front of it. What is
 * painted on them is `signArt.ts`. One picture and one mesh a place: the board's face and both faces of the blade share it.
 */
import * as THREE from 'three'
import {FANLIFE_LOGO} from '@/lib/brand/logos'
import {emblemAt, paintSeal, paintSign, SHINES, SIGN, type SignInk} from './signArt'

export type SignSpot = {
  id: string; name: string; ink: SignInk; night: boolean
  /** the middle of the board, on the wall's outer face; `dir` is the way in (the street is the other way) */ x: number; y: number; z: number; dir: number
  /** how wide the board may be */ wide: number; /** where the blade stands on the wall, or none */ blade?: number | null
  keep: <T extends {dispose(): void}>(x: T) => T
  /** a painted box of the place's own pack: its middle, its size, its foot and its top */ box: (hex: string, x: number, z: number, w: number, d: number, y0: number, y1: number) => void
}
/** a place's board over its door (a shop's is wider: its front is) */
export const SIGN_WIDE = 4.3
const marks = new Map<string, Promise<HTMLImageElement | null>>()
const mark = (src: string) => { let m = marks.get(src); if (!m) { m = new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { marks.delete(src); done(null) }; i.src = src }); marks.set(src, m) } return m }

/** the sign's picture; our roundel is stamped on it the moment it has loaded */
export function signPicture(id: string, name: string, ink: SignInk): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = SIGN.w; c.height = SIGN.h
  const g = c.getContext('2d')!; paintSign(g, id, name, ink)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  if (typeof Image !== 'undefined') void mark(id === 'fanlife_store' ? FANLIFE_LOGO[512] : FANLIFE_LOGO.mono).then(i => { if (!i) return
    if (id === 'fanlife_store') { const e = emblemAt(name); g.drawImage(i, e.x - SIGN.emblem, e.y - SIGN.emblem, SIGN.emblem * 2, SIGN.emblem * 2) } else paintSeal(g, name, i)
    t.needsUpdate = true })
  return t
}
/** the round blade cut out of the same picture: the emblem on both of its faces */
function bladeFaces(name: string, r: number, thick: number): THREE.BufferGeometry[] {
  const e = emblemAt(name), k = SIGN.emblem - 1
  return [1, -1].map(side => { const g = new THREE.CircleGeometry(r, 28), uv = g.getAttribute('uv') as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (e.x + (uv.getX(i) * 2 - 1) * k) / SIGN.w, 1 - (e.y - (uv.getY(i) * 2 - 1) * k) / SIGN.h)
    return g.rotateY(side * Math.PI / 2).translate(side * thick, 0, 0) })
}
const join = (list: THREE.BufferGeometry[]) => { const out = new THREE.BufferGeometry(), flat = list.map(g => g.toNonIndexed())
  for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) out.setAttribute(name, new THREE.Float32BufferAttribute(flat.flatMap(g => [...g.getAttribute(name)!.array]), n))
  for (const g of [...list, ...flat]) g.dispose(); return out }

export function hangSign(s: SignSpot): THREE.Mesh {
  const w = s.wide, k = w / SIGN.w, h = SIGN.h * k, out = -s.dir, face = s.z + out * 0.13, iron = '#2b2f37'
  const parts: THREE.BufferGeometry[] = [new THREE.PlaneGeometry(w, h).rotateY(out > 0 ? 0 : Math.PI).translate(s.x, s.y, face)]
  // the board stands off the wall on its own thickness; two brackets, and a lamp on an arm over each third of it
  const bw = SIGN.board.w * k, bh = SIGN.board.h * k, by = s.y + h / 2 - (SIGN.board.y + SIGN.board.h / 2) * k
  s.box(iron, s.x, s.z + out * 0.075, bw - (s.id === 'fanlife_store' ? bh : 0.24), 0.09, by - bh / 2 + 0.04, by + bh / 2 - 0.04)
  if (!SHINES.has(s.id)) for (const u of [-0.24, 0.24]) { const x = s.x + u * bw, top = by + bh / 2; s.box(iron, x, s.z + out * 0.2, 0.03, 0.4, top + 0.2, top + 0.23); s.box(iron, x, s.z + out * 0.4, 0.2, 0.12, top + 0.12, top + 0.2); s.box('#ffe9dc', x, s.z + out * 0.4, 0.15, 0.08, top + 0.1, top + 0.12) }
  if (s.blade != null) { const r = 0.4, y = s.y - 0.05, z = s.z + out * (r + 0.22); parts.push(...bladeFaces(s.name, r, 0.035).map(g => g.translate(s.blade!, y, z)))
    s.box(iron, s.blade, s.z + out * (r + 0.12), 0.035, r * 2 + 0.24, y + r + 0.05, y + r + 0.09); for (const q of [-0.2, 0.2]) s.box(iron, s.blade, z + q, 0.02, 0.02, y + r * 0.8, y + r + 0.06) }
  const m = new THREE.Mesh(s.keep(join(parts)), s.keep(new THREE.MeshBasicMaterial({map: s.keep(signPicture(s.id, s.name, s.ink)), transparent: true, alphaTest: 0.08, toneMapped: false, color: s.night && !SHINES.has(s.id) ? '#d8cfca' : '#ffffff'})))
  m.name = `sign:${s.id}`; return m
}
