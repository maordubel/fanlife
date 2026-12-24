/**
 * LIFE · the city — THE WORKSHOPS' ROOFS: a low pitched roof of corrugated sheet or red tiles over a shed or a garage, its
 * eaves past the wall, its gable ends closed (the streets round Bloomfield, docs/life/bloomfield-reference.md). One draw.
 */
import * as THREE from 'three'

type V = {x: number; z: number}
type Keep = <T extends {dispose(): void}>(v: T) => T

/** the ribs of a sheet and the courses of tiles, one small picture: the left half sheet, the right half tiles */
function ribs(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64
  const g = c.getContext('2d')!; g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 64)
  for (let y = 0; y < 64; y += 8) { const a = g.createLinearGradient(0, y, 0, y + 8); a.addColorStop(0, '#8f8f8f'); a.addColorStop(0.4, '#ffffff'); a.addColorStop(1, '#a6a6a6'); g.fillStyle = a; g.fillRect(0, y, 128, 8) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

/** the box a footprint lies in, turned to its longest wall: its middle, its long way and its two half sizes */
export function longBox(p: readonly V[]): {c: V; ux: number; uz: number; a: number; b: number} {
  let best = 0, ux = 1, uz = 0
  p.forEach((q, i) => { const e = p[(i + 1) % p.length]!, L = Math.hypot(e.x - q.x, e.z - q.z); if (L > best) { best = L; ux = (e.x - q.x) / L; uz = (e.z - q.z) / L } })
  const s = p.map(q => q.x * ux + q.z * uz), t = p.map(q => -q.x * uz + q.z * ux), s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), cs = (s0 + s1) / 2, ct = (t0 + t1) / 2
  const box = {c: {x: cs * ux - ct * uz, z: cs * uz + ct * ux}, ux, uz, a: (s1 - s0) / 2, b: (t1 - t0) / 2}
  return box.a >= box.b ? box : {c: box.c, ux: -uz, uz: ux, a: box.b, b: box.a}
}

export function shedRoofs(list: readonly {p: V[]; h: number; id: number; tile: boolean}[], keep: Keep, lite: boolean): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], C = new THREE.Color()
  const SHEET = ['#a7aaa6', '#8f918c', '#b9b8b0', '#9a938a'], TILE = ['#a5563c', '#b2664a']
  for (const s of list) {
    const area = Math.abs(s.p.reduce((n, q, i) => { const e = s.p[(i + 1) % s.p.length]!; return n + q.x * e.z - e.x * q.z }, 0)) / 2, o = longBox(s.p)
    if (area < o.a * o.b * 4 * 0.86) continue // (a footprint that is no box keeps its flat roof)
    // a wide hall is roofed in bays, a narrow shed in one
    const bays = Math.max(1, Math.round(o.b * 2 / 9)), w = o.b * 2 / bays, up = Math.min(1.5, w * 0.24), over = 0.3, vx = -o.uz, vz = o.ux
    C.set(s.tile ? TILE[s.id % 2]! : SHEET[s.id % 4]!)
    const at = (u: number, v: number, y: number) => { pos.push(o.c.x + o.ux * u + vx * v, s.h + y, o.c.z + o.uz * u + vz * v); col.push(C.r, C.g, C.b) }
    for (let i = 0; i < bays; i++) {
      const v0 = -o.b + w * i, v1 = v0 + w, m = (v0 + v1) / 2, l = i ? 0 : over, r = i === bays - 1 ? over : 0, drop = (n: number) => 0.06 - n * up / (w / 2)
      const face = (pts: [number, number, number][], uvs: [number, number][], tris: number[]) => { const k = pos.length / 3; pts.forEach(q => at(...q)); uvs.forEach(q => uv.push(...q)); idx.push(...tris.map(t => k + t)) }
      const n = o.a * 2 / 1.6, a = o.a + over
      // the sheet's ribs run from the ridge to the eaves, the tiles' courses along the ridge
      const U = (across: number, along: number): [number, number] => s.tile ? [along, across * w / 2 / 1.6] : [across, along * n]
      face([[-a, v0 - l, drop(l)], [a, v0 - l, drop(l)], [a, m, up], [-a, m, up]], [U(0, 0), U(0, 1), U(1, 1), U(1, 0)], [0, 2, 1, 0, 3, 2])
      face([[-a, m, up], [a, m, up], [a, v1 + r, drop(r)], [-a, v1 + r, drop(r)]], [U(1, 0), U(1, 1), U(0, 1), U(0, 0)], [0, 2, 1, 0, 3, 2])
      for (const e of [-1, 1]) face([[e * (o.a + 0.02), v0, 0], [e * (o.a + 0.02), v1, 0], [e * (o.a + 0.02), m, up - 0.04]], [[0, 0], [0.4, 0], [0.2, 0.05]], [0, 1, 2])
    }
  }
  const g = keep(new THREE.BufferGeometry())
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
  const m = new THREE.Mesh(g, keep(new THREE.MeshStandardMaterial({map: keep(ribs()), vertexColors: true, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide})))
  m.name = 'district-shed-roofs'; m.castShadow = !lite; m.receiveShadow = true; m.userData.dayWall = true
  return m
}
