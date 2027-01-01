/**
 * LIFE · the real city's signs, hung (rule life-real-signs): boards with their thickness, letters standing off the wall on their
 * irons, Abouelafia's green awnings, a blade over the pavement. One picture and one material for all of them, one mesh a sign, asked
 * for when he comes near the first; what hangs follows the story's year. What and where: hood/district/realSigns.ts.
 */
import * as THREE from 'three'
import {cellOf, REAL_SIGNS, signUp, signWall, type RealSign, type SignCell, type SignWall} from '@/lib/life/hood/district/realSigns'
import {STOREY, storeysOf} from './cityFronts'
import type {District} from '@/lib/life/hood/district/build'

type V = {x: number; z: number}
type Keep = <T extends {dispose(): void}>(v: T) => T
const DIR = '/life/city/signs/'
/** from how far the picture is asked for, and from how far a sign is drawn */
export const SIGNS_REACH = {lite: 110, desk: 190} as const

class Sheet {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = []
  /** a sheet with its four corners from below left, turning left; `k` how light */
  quad(p: readonly (readonly [number, number, number])[], cell: SignCell, k = 1, part: readonly [number, number, number, number] = [0, 0, 1, 1]) {
    const c = cellOf(cell), i = this.pos.length / 3, a = p[0]!, b = p[1]!, d = p[3]!, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], m = Math.hypot(...n) || 1, e = 1 // (a dot in from the edge: the neighbour never shows)
    const at = (s: number, t: number) => [(c.x + e + (c.w - 2 * e) * s) / c.size, 1 - (c.y + c.h - e - (c.h - 2 * e) * t) / c.size]
    p.forEach(q => { this.pos.push(...q); this.nor.push(n[0]! / m, n[1]! / m, n[2]! / m); this.col.push(k, k, k) })
    this.uv.push(...at(part[0], part[1]), ...at(part[2], part[1]), ...at(part[2], part[3]), ...at(part[0], part[3])); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cell: SignCell) {
    this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], cell); this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], cell, 0.7)
    this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], cell, 0.85); this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], cell, 0.85)
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], cell)
  }
  done(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(this.idx); return g }
}

/** a sign's shape, in its wall's own metres: x along the wall from its middle to the right, y up, z out to the street. `rise`: how much
 *  the kit stretched the house's storeys (cityFronts.ts), so a board stays over the shop window it was measured on */
export function signShape(s: RealSign, wall: Pick<SignWall, 'L'>, rise = 1): THREE.BufferGeometry {
  const g = new Sheet(); if (s.fascia) g.box(-wall.L / 2 + 0.06, wall.L / 2 - 0.06, 2.5 * rise, 3.07 * rise, 0, 0.15, s.fascia)
  for (const p of s.parts) {
    const c = cellOf(p.cell), h = p.w * c.h / c.w, x = ((p.t ?? 0.5) - 0.5) * wall.L, x0 = x - p.w / 2, x1 = x + p.w / 2, mid = p.y * rise, y0 = mid - h / 2, y1 = mid + h / 2, edge = p.edge ?? 'iron'
    const face = (z: number, k = 1): void => g.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], p.cell, k)
    if (p.kind === 'board') { g.box(x0 - 0.04, x1 + 0.04, y0 - 0.04, y1 + 0.04, 0, 0.2, edge); face(0.21) }
    // letters of iron and glass: their depth is themselves again, darker, behind
    else if (p.kind === 'letters') { const deep = h < 0.8 ? h * 0.06 : Math.min(0.25, h * 0.2); for (const [z, k] of [[0.4, 0.42], [0.6, 0.5], [0.8, 0.58]] as const) face(deep * z, k); face(deep) } // (small letters stand nearer the wall: at a full depth the H of the hotel's read as an M)
    else if (p.kind === 'awning') {
      // the cloth from the wall down over the pavement, its scalloped edge hanging from the rail; seen from under as well
      const out = 1.45, drop = h * 0.62, hang = h * 0.17, cut = 0.17, a = y1 - drop
      const slope = [[x0, a, out], [x1, a, out], [x1, y1, 0.06], [x0, y1, 0.06]] as const, edgeAt = [[x0, a - hang, out + 0.01], [x1, a - hang, out + 0.01], [x1, a, out], [x0, a, out]] as const
      g.quad(slope, p.cell, 1, [0, cut, 1, 1]); g.quad(edgeAt, p.cell, 1, [0, 0, 1, cut]); const back = ([q0, q1, q2, q3]: typeof slope | typeof edgeAt) => [q1!, q0!, q3!, q2!] as const
      g.quad(back(slope), edge, 0.7); g.quad(back(edgeAt), p.cell, 0.7, [1, 0, 0, cut])
      for (const e of [x0, x1]) g.box(e - 0.015, e + 0.015, a - 0.02, a + 0.02, 0.05, out, 'iron')
      g.box(x0, x1, a - 0.02, a + 0.02, out - 0.03, out, 'iron')
    } else {
      // the blade: both its faces to whoever walks along the wall, on two irons
      const z0 = 0.3, z1 = z0 + p.w; g.quad([[x + 0.05, y0, z1], [x + 0.05, y0, z0], [x + 0.05, y1, z0], [x + 0.05, y1, z1]], p.cell); g.quad([[x - 0.05, y0, z0], [x - 0.05, y0, z1], [x - 0.05, y1, z1], [x - 0.05, y1, z0]], p.cell)
      g.quad([[x - 0.02, y0, z1], [x - 0.02, y0, z0], [x - 0.02, y1, z0], [x - 0.02, y1, z1]], p.cell, 0.4); g.quad([[x + 0.02, y0, z0], [x + 0.02, y0, z1], [x + 0.02, y1, z1], [x + 0.02, y1, z0]], p.cell, 0.4)
      for (const y of [mid - h * 0.22, mid + h * 0.22]) g.box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, z0 + 0.12, 'iron')
    }
  }
  return g.done()
}

export const riseOf = (h: number): number => h / (storeysOf(h) * STOREY)

export type RealSigns = {update(eye: V): void; setEvening(lit: number): void}
export function createRealSigns(x: {parent: THREE.Group; d: District; /** the story's year now */ year: () => number; lite: boolean; keep: Keep; send?: (t: THREE.Texture[]) => Promise<void>}): RealSigns | null {
  const list = REAL_SIGNS.flatMap(s => { const w = signWall(x.d, s); return w ? [{s, w, at: {x: (w.l.x + w.r.x) / 2, z: (w.l.z + w.r.z) / 2}}] : [] }); if (!list.length) return null
  const reach = x.lite ? SIGNS_REACH.lite : SIGNS_REACH.desk, up: {s: RealSign; at: V; m: THREE.Mesh}[] = []; let asked = false, tries = 0, gone = false, lit = 0, mat: THREE.MeshStandardMaterial | null = null
  x.keep({dispose() { gone = true }}); const glow = () => { if (mat) mat.emissiveIntensity = 0.62 * lit }
  async function load() {
    const t = await new THREE.TextureLoader().loadAsync(`${DIR}signs${x.lite ? '-m' : ''}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = x.lite ? 4 : 8
    if (gone) { t.dispose(); return } x.keep(t); await x.send?.([t]); if (gone) return
    mat = x.keep(new THREE.MeshStandardMaterial({map: t, alphaTest: 0.5, vertexColors: true, roughness: 0.7, metalness: 0, emissive: '#fff1dd', emissiveMap: t})); glow()
    // the glow keeps the light and dark of the shape: letters' backs and a board's edges do not shine like its face
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor;') }; mat.customProgramCacheKey = () => 'real-signs'
    for (const {s, w, at} of list) { const m = new THREE.Mesh(x.keep(signShape(s, w, riseOf(x.d.buildings.find(b => b.id === s.building)!.h))), mat); m.name = `real-sign:${s.id}`; m.position.set(at.x, 0, at.z); m.rotation.y = Math.atan2(w.nx, w.nz); m.castShadow = !x.lite; m.receiveShadow = true; m.visible = false; x.parent.add(m); up.push({s, at, m}) }
  }
  return {
    update(eye) {
      if (!asked && list.some(q => Math.hypot(eye.x - q.at.x, eye.z - q.at.z) < reach)) { asked = true; void load().catch(() => { if (gone || ++tries > 3) return; setTimeout(() => { asked = false }, 4000 * tries) }) } // (asked again three times, later each time)
      const y = x.year(); for (const q of up) q.m.visible = signUp(q.s, y) && Math.hypot(eye.x - q.at.x, eye.z - q.at.z) < reach
    },
    setEvening(l) { lit = Math.max(0, Math.min(1, l)); glow() },
  }
}
