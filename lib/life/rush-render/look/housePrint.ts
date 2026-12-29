import * as T from 'three'
import {PAPER_CELLS, PAPER_SHEET, paperSheet, paperTown, type PaperId} from '../../paperwork'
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

export type HousePaper = {mat: T.Material; /** told once it can be drawn (at once, if it already can) */ shown(f: () => void): void}
const PAPERS = new WeakMap<Keep, HousePaper>()
/** a street's paper: one for everything that shares `keep`. `ink`: the one ink of a club whose colours our red would insult */
export function housePaper(o: {town: string | null | undefined; lite: boolean; ink: string | null; keep: Keep}): HousePaper {
  const had = PAPERS.get(o.keep); if (had) return had
  let ready = false, gone = false; const wait: (() => void)[] = [], m = o.keep(new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.86})); m.name = 'house-paper'
  const paper: HousePaper = {mat: m, shown: f => { if (ready) f(); else wait.push(f) }}; PAPERS.set(o.keep, paper)
  o.keep({dispose: () => { gone = true; wait.length = 0; PAPERS.delete(o.keep) }})
  if (typeof Image === 'undefined') return paper
  const img = new Image()
  img.onload = () => { if (gone) return
    const t = o.keep(new T.Texture(inked(img, o.ink))); t.userData.print = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.lite ? 4 : 8; t.needsUpdate = true; m.map = t; m.needsUpdate = true
    ready = true; for (const f of wait.splice(0)) f() }
  img.src = paperSheet(paperTown(o.town), o.lite); return paper
}
/** everything pinned in one place: one mesh, unseen until its sheet is there */
export function pinUp(list: readonly Pinned[], paper: HousePaper, name: string, keep: Keep): T.Mesh {
  const mesh = new T.Mesh(keep(paperQuads(list)), paper.mat); mesh.name = name; mesh.visible = false; mesh.receiveShadow = true
  paper.shown(() => { mesh.visible = true }); return mesh
}
