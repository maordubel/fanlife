/**
 * LIFE · two things of an Athens block of flats the kit's bays do not have: the retiré, a top storey standing back from the street
 * behind its plants, and the flats half under the pavement, whose windows sit in the
 * plinth while the homes over them start a flight of steps up. A building has them only where its file
 * says so (`DBuilding.ret`, `.semi`).
 */
import * as THREE from 'three'
import {RAISED} from '@/lib/life/hood/district/build'
import {baysOf, type Composed, type FrontWall} from './cityFronts'

type V = {x: number; z: number}
type Keep = <T extends {dispose(): void}>(x: T) => T
/** the part of a footprint that stands at least `back` metres behind a street wall; the other walls come in a hand, inside their parapet */
export function standBack(p: readonly V[], face: {a: V; nx: number; nz: number}, back: number): V[] | null {
  const deep = (q: V) => (face.a.x - q.x) * face.nx + (face.a.z - q.z) * face.nz - back, out: V[] = []
  p.forEach((a, i) => { const e = p[(i + 1) % p.length]!, da = deep(a), de = deep(e); if (da >= 0) out.push({...a}); if (da >= 0 !== de >= 0) { const t = da / (da - de); out.push({x: a.x + (e.x - a.x) * t, z: a.z + (e.z - a.z) * t}) } })
  if (out.length < 3) return null
  let s = 0; out.forEach((a, i) => { const e = out[(i + 1) % out.length]!; s += a.x * e.z - e.x * a.z }); const side = s > 0 ? 1 : -1, n = out.length, off = 0.24
  // each corner moves in by both of its walls
  return out.map((q, i) => { const a = out[(i + n - 1) % n]!, e = out[(i + 1) % n]!, u = (f: V, t: V) => { const L = Math.hypot(t.x - f.x, t.z - f.z) || 1; return {x: -(t.z - f.z) / L * side, z: (t.x - f.x) / L * side} }, k = u(a, q), m = u(q, e), c = 1 + k.x * m.x + k.z * m.z; return c < 0.3 ? {x: q.x + k.x * off, z: q.z + k.z * off} : {x: q.x + (k.x + m.x) / c * off, z: q.z + (k.z + m.z) / c * off} })
}
/** how far over the pavement the first homes stand where others are half under it, metres */
export {RAISED} from '@/lib/life/hood/district/build'
/** its street wall over the base: balconies one over the other, the bare wall of the stair at the right end, the door's column */
export const raisedFront = (L: number): Composed => { const n = baysOf(L); return {plan: 'P'.repeat(n - 1) + 'N', ground: [...Array.from({length: n - 1}, () => 't_shut'), 't_blank'], wall: '#e8d8ae', paint: '#51423a', wear: 0.2} }
/** the base itself, every one of them in one draw: a rough plinth with the low windows in it, the pale coat over it, and at the right end the steps,
 *  a double door of iron and glass between ribs of marble, its canopy and the stair's window */
export function raisedBases(walls: readonly FrontWall[], keep: Keep, shadow: boolean): THREE.Mesh {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], box = new THREE.BoxGeometry(1, 1, 1), P = box.getAttribute('position'), N = box.getAttribute('normal')
  const C = (h: string) => new THREE.Color(h), rough = C('#bdb5a8'), groove = C('#8f887d'), pale = C('#d8d0ca'), wood = C('#5b4334'), slat = C('#6f5341'), dark = C('#17191b'), marble = C('#c9c8c2'), vein = C('#a9aaa6'), iron = C('#6a6c69'), glass = C('#262b2d'), white = C('#dcdad4'), frame = C('#cfcabd'), brass = C('#8f7c55')
  for (const w of walls) {
    const ry = Math.atan2(w.nx, w.nz), tx = Math.cos(ry), tz = -Math.sin(ry), from = (w.e.x - w.a.x) * tx + (w.e.z - w.a.z) * tz >= 0 ? w.a : w.e, n = baysOf(w.L), bay = w.L / n
    /** a box by its left, right, foot, head, back and front (out of the wall) */
    const add = (u0: number, u1: number, y0: number, y1: number, o0: number, o1: number, c: THREE.Color) => {
      const k = pos.length / 3
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i) > 0 ? u1 : u0, y = P.getY(i) > 0 ? y1 : y0, o = P.getZ(i) > 0 ? o1 : o0, a = N.getX(i), b = N.getZ(i), shade = 0.8 + 0.2 * Math.min(1, y / 0.7)   // the pavement's dirt, up to the knee
        pos.push(from.x + tx * u + w.nx * o, y, from.z + tz * u + w.nz * o); nor.push(tx * a + w.nx * b, N.getY(i), tz * a + w.nz * b); col.push(c.r * shade, c.g * shade, c.b * shade)
      }
      for (let i = 0; i < box.index!.count; i++) idx.push(k + box.index!.getX(i))
    }
    const at = (n - 0.5) * bay, l = at - 0.95, r = at + 0.95
    for (const [u0, u1] of [[0, l - 0.36], [r + 0.36, w.L]] as const) if (u1 > u0) {
      add(u0, u1, 0, RAISED - 0.12, -0.2, 0.05, rough); add(u0, u1, 1.1, 1.13, 0, 0.052, groove); add(u0, u1, 1.4, 1.43, 0, 0.052, groove)
      add(u0, u1, RAISED - 0.12, RAISED + 0.78, -0.2, 0.035, pale)
    }
    // the low windows: louvred leaves of brown wood, or a shutter let down
    for (let b = 0; b < n - 1; b++) {
      const u = (b + 0.5) * bay, h = 0.85
      add(u - h - 0.06, u + h + 0.06, 0.2, 1.04, 0, 0.06, frame); add(u - h, u + h, 0.26, 0.98, 0, 0.064, dark); add(u - h - 0.1, u + h + 0.1, 0.15, 0.21, 0, 0.12, marble)
      for (let i = 0; i < 4; i++) { const a = u - h + 0.02 + i * h / 2, e = a + h / 2 - 0.04; add(a, a + 0.05, 0.27, 0.97, 0, 0.085, wood); add(e - 0.05, e, 0.27, 0.97, 0, 0.085, wood); for (let q = 0; q < 9; q++) add(a + 0.05, e - 0.05, 0.3 + q * 0.074, 0.345 + q * 0.074, 0, 0.076, slat) }
    }
    // the way in
    const sill = 0.72, head = 3.12
    for (let i = 0; i < 4; i++) add(l + 0.1 - (3 - i) * 0.05, r - 0.1 + (3 - i) * 0.05, 0, sill * (i + 1) / 4, 0, 0.14 + (3 - i) * 0.27, i % 2 ? marble : vein)
    add(l - 0.36, r + 0.36, 0, head + 0.25, -0.2, 0.012, vein)
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) { const u = (s ? r : l - 0.34) + i * 0.088; add(u, u + 0.07, 0.02, head, 0, 0.13 + (i % 2) * 0.03, marble) }
    add(l, r, sill, head, 0, 0.03, iron)
    for (const s of [0, 1]) { const a = s ? at + 0.03 : l + 0.05, e = s ? r - 0.05 : at - 0.03
      add(a + 0.07, e - 0.07, sill + 1.0, head - 0.08, 0, 0.036, glass); add(a + 0.07, e - 0.07, sill + 0.12, sill + 0.9, 0, 0.042, iron); add(a, a + 0.05, sill, head, 0, 0.06, iron); add(e - 0.05, e, sill, head, 0, 0.06, iron); add(a, e, sill + 0.92, sill + 0.98, 0, 0.06, iron) }
    add(at + 0.06, at + 0.1, sill + 0.86, sill + 0.9, 0.05, 0.1, brass); add(l + 0.3, l + 0.6, sill + 0.78, sill + 0.81, 0.04, 0.046, dark)
    add(r + 0.1, r + 0.22, sill + 1.1, sill + 1.5, 0.12, 0.175, dark)
    add(l - 0.46, r + 0.46, head + 0.02, head + 0.15, 0, 0.8, white); add(l - 0.47, r + 0.47, head + 0.13, head + 0.17, 0, 0.82, frame); add(at - 0.11, at + 0.11, head - 0.05, head + 0.02, 0.3, 0.52, frame)
    add(l - 0.02, r + 0.02, head + 0.24, head + 1.02, 0, 0.05, frame); add(l + 0.05, r - 0.05, head + 0.31, head + 0.95, 0, 0.056, glass)
  }
  box.dispose(); const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.78}))); m.name = 'raised-bases'; m.receiveShadow = true; m.castShadow = shadow; return m
}
