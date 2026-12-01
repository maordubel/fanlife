/**
 * LIFE · the street — depth on the walls the pictures do not cover (look round, 1.12.2026: the reference frames' plaster
 * has windows set back in it, sills, shutters standing proud, balconies with iron rails and pots, air-conditioners, and no
 * two houses the same tint). The flanks of the side-street rows that face the main street, and the gable ends at the
 * crossings, were flat boxes; here each wall face gets, all instanced (six draws for the whole street):
 *   - its plaster in its own tint, darker at its foot and under its eaves (ambient occlusion baked into the vertices),
 *   - a grid of windows from the first floor up: a dark recess, a stone sill, two shutters in the house's colour,
 *   - on some windows a balcony slab with an iron rail, a pot, or an air-conditioner box.
 * A wall is `{x, z, ux, uz, W, H}`: its left foot, the direction along it, its width and height; its face looks along
 * (uz, -ux) rotated to the street (`out`). Pure numbers in, meshes out; nothing reads the level here.
 */
import * as THREE from 'three'
import {streetKit} from '@/lib/life/hood/era'

export type Wall = {x: number; z: number; ux: number; uz: number; W: number; H: number; /** the face's outward normal */ nx: number; nz: number; tint: string}
export type FlankCtx = {walls: Wall[]; rnd: () => number; banned: (hex: string) => boolean; keep: <T extends {dispose(): void}>(x: T) => T; /** the street's year: air-conditioners are rare before the 90s and absent before 1975 (lib/life/hood/era.ts) */ year?: number | null}

/** shutters in the colours a Mediterranean street paints them (the club's rival colours never come from here: these are
 *  the town's, and a banned one is skipped) */
const SHUTTERS = ['#3f6b4f', '#2f5a6e', '#5b4636', '#7a3b2e', '#4d6f80', '#c9a227', '#6e7d4a'] as const
const STOREY = 3.2, BAY = 3.0, PLASTER_TILE = 4, PLASTER = '/life/town/tex/scn/plaster'

/** where the windows of a wall go: storeys from the first floor up, bays along it, a margin at each end */
export function windowGrid(W: number, H: number): {u: number; v: number}[] {
  const out: {u: number; v: number}[] = [], bays = Math.max(1, Math.floor((W - 1.2) / BAY)), first = 1.0
  const pad = (W - bays * BAY) / 2
  for (let v = first; v + 1.6 < H - 0.6; v += v === first ? 3.3 : STOREY) for (let b = 0; b < bays; b++) out.push({u: pad + BAY * (b + 0.5), v})
  return out
}

/** the shade a point of a wall gets: its foot and the top of the wall darker (soot, rain, the eave's shadow) */
export const aoAt = (y: number, H: number) => Math.max(0.62, Math.min(1, 0.62 + 0.38 * Math.min(1, y / 1.6))) * (y > H - 0.8 ? 0.86 : 1)

export function dressFlanks(c: FlankCtx): THREE.Object3D[] {
  const {walls, rnd, keep} = c
  if (!walls.length) return []
  const out: THREE.Object3D[] = []
  /* the plaster: one mesh, each wall a column of quads (3 rows so the foot and the eave can be shaded in the vertices) */
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uvs: number[] = [], idx: number[] = [], tc = new THREE.Color()
  for (const w of walls) {
    tc.set(w.tint)
    const rows = [0, 1.6, w.H - 0.8, w.H].filter((y, i, a) => i === 0 || y > a[i - 1]!)
    const n0 = pos.length / 3
    for (const y of rows) for (const s of [0, 1]) {
      pos.push(w.x + w.ux * w.W * s + w.nx * 0.03, y, w.z + w.uz * w.W * s + w.nz * 0.03); nor.push(w.nx, 0, w.nz); uvs.push((w.W * s) / PLASTER_TILE, y / PLASTER_TILE)
      const k = aoAt(y, w.H); col.push(tc.r * k, tc.g * k, tc.b * k)
    }
    for (let r = 0; r + 1 < rows.length; r++) { const a = n0 + r * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2) }
  }
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx)
  const plasterM = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.94, side: THREE.DoubleSide}))
  const plaster = new THREE.Mesh(g, plasterM); plaster.receiveShadow = true; out.push(plaster)
  // the plaster's grain (Scenario PATINA plaster, a near-white detail layer under each house's own tint): relief and roughness
  if (typeof document !== 'undefined') { const L = new THREE.TextureLoader(), tex = (k: string, srgb: boolean) => L.loadAsync(`${PLASTER}/${k}-512.webp`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return keep(t) })
    void Promise.all([tex('basecolor', true), tex('normal', false), tex('roughness', false)]).then(([m, n, r]) => { plasterM.map = m; plasterM.normalMap = n; plasterM.normalScale.set(0.45, 0.45); plasterM.roughnessMap = r; plasterM.roughness = 1; plasterM.needsUpdate = true }, () => { /* the tint alone */ }) }

  /* the pieces, instanced: recess, sill, shutter, balcony slab, rail, pot, air-conditioner */
  type Put = {m: THREE.Matrix4; c?: THREE.Color}
  const lists: Record<'recess' | 'sill' | 'shutter' | 'slab' | 'rail' | 'pot' | 'ac', Put[]> = {recess: [], sill: [], shutter: [], slab: [], rail: [], pot: [], ac: []}
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3()
  const allowed = SHUTTERS.filter(h => !c.banned(h)), kit = streetKit(c.year), acF = kit.ac ? kit.acRate / 0.42 : 0
  for (const w of walls) {
    q.setFromAxisAngle(up, Math.atan2(w.nx, w.nz))
    const at = (u: number, y: number, d: number) => p3.set(w.x + w.ux * u + w.nx * d, y, w.z + w.uz * u + w.nz * d)
    const put = (k: keyof typeof lists, u: number, y: number, d: number, sx: number, sy: number, sz: number, colour?: string) => lists[k].push({m: new THREE.Matrix4().compose(at(u, y, d).clone(), q, s3.set(sx, sy, sz).clone()), c: colour ? new THREE.Color(colour) : undefined})
    const shut = allowed.length ? allowed[Math.floor(rnd() * allowed.length)]! : '#5b4636'
    for (const {u, v} of windowGrid(w.W, w.H)) {
      put('recess', u, v + 0.75, 0.0, 1.0, 1.5, 0.12)
      put('sill', u, v - 0.04, 0.09, 1.25, 0.08, 0.22)
      if (rnd() < 0.8) { const open = rnd() < 0.5; for (const sd of [-1, 1]) put('shutter', u + sd * (open ? 0.82 : 0.26), v + 0.75, open ? 0.08 : 0.1, open ? 0.5 : 0.5, 1.5, 0.05, shut) }
      const r = rnd()
      if (r < 0.22 && v > 5) { put('slab', u, v - 0.08, 0.55, 1.8, 0.12, 1.0); put('rail', u, v + 0.45, 1.02, 1.8, 0.9, 0.04); put('rail', u - 0.88, v + 0.45, 0.55, 0.04, 0.9, 1.0); put('rail', u + 0.88, v + 0.45, 0.55, 0.04, 0.9, 1.0)
        if (rnd() < 0.7) put('pot', u + (rnd() - 0.5) * 1.1, v + 0.1, 0.75, 0.3, 0.28, 0.3) }
      else if (r < 0.22 + 0.14 * acF) put('ac', u + 0.95, v + 0.25, 0.25, 0.7, 0.5, 0.35)
      else if (r < 0.5) put('pot', u, v + 0.08, 0.16, 0.34, 0.24, 0.2)
    }
  }
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const mats: Record<keyof typeof lists, THREE.Material> = {
    recess: keep(new THREE.MeshStandardMaterial({color: '#262a30', roughness: 0.5, metalness: 0.2})),
    sill: keep(new THREE.MeshStandardMaterial({color: '#d9d2c3', roughness: 0.9})),
    shutter: keep(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.75})),
    slab: keep(new THREE.MeshStandardMaterial({color: '#cfc7b8', roughness: 0.9})),
    rail: keep(new THREE.MeshStandardMaterial({color: '#23262c', roughness: 0.5, metalness: 0.5, transparent: true, opacity: 0.85})),
    pot: keep(new THREE.MeshStandardMaterial({color: '#9a5b3c', roughness: 0.85})),
    ac: keep(new THREE.MeshStandardMaterial({color: '#d8dadb', roughness: 0.6})),
  }
  for (const k of Object.keys(lists) as (keyof typeof lists)[]) {
    const l = lists[k]; if (!l.length) continue
    const im = new THREE.InstancedMesh(box, mats[k], l.length)
    l.forEach((p, i) => { im.setMatrixAt(i, p.m); if (p.c) im.setColorAt(i, p.c) })
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere(); im.receiveShadow = true; im.userData.noMirror = true; im.name = `flank-${k}`; if (k === 'ac' && kit.ac) im.userData.era = kit.ac; out.push(im)
  }
  return out
}
