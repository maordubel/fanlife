import * as T from 'three'
import {photoSrc, type PhotoId} from '../../photographs'
import {PAPER_CELLS, PAPER_INK, PAPER_SHEET, paperSheet, paperTown, type PaperId} from '../../paperwork'
import {inked} from './hallAdPrint'

/**
 * LIFE · the paper of a neighbourhood on its walls (`lib/life/paperwork.ts`): what is pinned, taped or laid in one place is one
 * mesh, and every place of a street shares one material and one sheet. Nothing is seen until the sheet has come; a place
 * whose sheet never comes looks as it did.
 */
type P3 = readonly [number, number, number]
/** `up`: the paper's own upward way (a wall's is +y; a table's lies flat), `right`: along its foot as it is read */
export type Pinned = {id: PaperId; at: P3; right: P3; up: P3; h: number; /** crooked, in radians */ r?: number}
type Keep = <X extends {dispose(): void}>(x: X) => X

const WAYS = {'x+': [0, 0, -1], 'x-': [0, 0, 1], 'z+': [1, 0, 0], 'z-': [-1, 0, 0]} as const
export type Looks = keyof typeof WAYS
/** on an upright wall that looks to `way`: its middle and its height */
export const pin = (id: PaperId, way: Looks, x: number, y: number, z: number, h: number, r = 0): Pinned => ({id, at: [x, y, z], right: WAYS[way], up: [0, 1, 0], h, r})
/** laid on a table; read from the side `way` looks to */
export const lay = (id: PaperId, way: Looks, x: number, y: number, z: number, h: number, r = 0): Pinned => ({id, at: [x, y, z], right: WAYS[way], up: way === 'x+' ? [-1, 0, 0] : way === 'x-' ? [1, 0, 0] : way === 'z+' ? [0, 0, -1] : [0, 0, 1], h, r})
export const paperWidth = (id: PaperId, h: number): number => h * PAPER_CELLS[id][2] / PAPER_CELLS[id][3]

export function paperQuads(list: readonly Pinned[]): T.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [], R = new T.Vector3(), U = new T.Vector3(), N = new T.Vector3(), r = new T.Vector3(), u = new T.Vector3()
  for (const p of list) {
    const [x, y, w, h] = PAPER_CELLS[p.id], i = pos.length / 3, a = p.h / 2, b = a * w / h, c = Math.cos(p.r ?? 0), s = Math.sin(p.r ?? 0)
    R.set(...p.right).normalize(); U.set(...p.up).normalize(); N.crossVectors(R, U)
    r.copy(R).multiplyScalar(c).addScaledVector(U, s); u.copy(U).multiplyScalar(c).addScaledVector(R, -s)
    for (const [q, t] of [[-b, -a], [b, -a], [b, a], [-b, a]] as const) { pos.push(p.at[0] + r.x * q + u.x * t, p.at[1] + r.y * q + u.y * t, p.at[2] + r.z * q + u.z * t); nor.push(N.x, N.y, N.z) }
    const u0 = (x + 2) / PAPER_SHEET.w, u1 = (x + w - 2) / PAPER_SHEET.w, v0 = 1 - (y + h - 2) / PAPER_SHEET.h, v1 = 1 - (y + 2) / PAPER_SHEET.h
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g
}

const PAPERS = new WeakMap<Keep, T.MeshStandardMaterial>()
/** a street's paper: one for everything that shares `keep`. `own`: the one ink of a club whose streets the town's loudest would insult */
export function housePaper(o: {town: string | null | undefined; lite: boolean; banned: (hex: string) => boolean; own: string; keep: Keep}): T.MeshStandardMaterial {
  const had = PAPERS.get(o.keep); if (had) return had
  let gone = false; const m = o.keep(new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.86})); m.name = 'house-paper'; m.visible = false
  PAPERS.set(o.keep, m)
  o.keep({dispose: () => { gone = true; PAPERS.delete(o.keep) }})
  if (typeof Image === 'undefined') return m
  const img = new Image()
  img.onload = () => { if (gone) return
    const t = o.keep(new T.Texture(inked(img, o.banned(PAPER_INK[paperTown(o.town)]) ? o.own : null))); t.userData.print = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.lite ? 4 : 8; t.needsUpdate = true; m.map = t; m.visible = true; m.needsUpdate = true }
  img.src = paperSheet(paperTown(o.town), o.lite); return m
}
/** everything pinned in one place: one mesh */
export function pinUp(list: readonly Pinned[], paper: T.Material, name: string, keep: Keep): T.Mesh {
  const mesh = new T.Mesh(keep(paperQuads(list)), paper); mesh.name = name; mesh.receiveShadow = true; return mesh
}
const FOLD = 0.54
/** the paper in somebody's hands: folded across its photograph: the band, the headline and the faces of the town's own front page (a board of grey lines until the sheet has come) */
export function frontPage(m: T.MeshStandardMaterial, o: {town: string | null | undefined; lite: boolean; banned: (hex: string) => boolean; own: string; keep: Keep}): void {
  if (typeof Image === 'undefined') return
  let gone = false; o.keep({dispose: () => { gone = true }})
  const img = new Image(), k = o.lite ? 0.5 : 1, [x, y, w, h] = PAPER_CELLS['d-front'].map(v => v * k) as [number, number, number, number]
  img.onload = () => { if (gone) return
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * FOLD); const g = c.getContext('2d'); if (!g) return
    g.drawImage(inked(img, o.banned(PAPER_INK[paperTown(o.town)]) ? o.own : null), x, y, w, c.height, 0, 0, w, c.height)
    const t = o.keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.lite ? 4 : 8; m.map = t; m.color.set('#ffffff'); m.needsUpdate = true }
  img.src = paperSheet(paperTown(o.town), o.lite)
}
/** a photograph in somebody's hands (photographs.ts): the card is blank paper until the print has come. A scene that is about another one gets it */
export function snapshots(keep: Keep): (m: T.MeshStandardMaterial, id: PhotoId) => void {
  const made = new Map<PhotoId, T.Texture | null>(), wants = new Map<T.MeshStandardMaterial, PhotoId>(); let gone = false; keep({dispose: () => { gone = true }})
  const lay = (id: PhotoId) => { const t = made.get(id); if (t) for (const [m, w] of wants) if (w === id && m.map !== t) { m.map = t; m.color.set('#ffffff'); m.needsUpdate = true } }
  return (m, id) => { if (wants.get(m) === id) return; wants.set(m, id); if (made.has(id)) return lay(id); if (typeof Image === 'undefined') return
    made.set(id, null); const img = new Image(); img.onload = () => { if (gone) return; const t = keep(new T.Texture(img)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; made.set(id, t); lay(id) }; img.src = photoSrc(id) }
}
