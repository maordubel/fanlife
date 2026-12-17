/**
 * LIFE · the street — THE REAL DISTRICT, drawn (round 1 of docs/fanlife/life-city-district.md). The real streets as
 * road over pavement, the real buildings as their footprints raised to their storeys, the real parks and pitches, with
 * the street's own materials (the stage's asphalt and slabs, its plaster, its facade grain and its windows): the look
 * is the engine's, only the layout is the city's. Lamps along every pavement. Buildings on a room's lot give way.
 */
import * as THREE from 'three'
import type {District, DBuilding} from '@/lib/life/hood/district/build'
import type {Rect} from '@/lib/life/rush/level'

type V = {x: number; z: number}
export type DistrictCtx = {
  scene: THREE.Scene; district: District; lots: readonly Rect[]; night: boolean; lite: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  roadMat: THREE.MeshStandardMaterial; paveMat: THREE.MeshStandardMaterial; facadeTex: THREE.Texture
  plaster: readonly string[]; rnd: () => number; banned: (hex: string) => boolean
}

/** a ribbon along a polyline, `w` wide, laid flat at height `y`; uv in metres of world (so overlapping ribbons agree) */
function ribbon(p: V[], w: number, y: number, pos: number[], uv: number[], idx: number[]) {
  if (p.length < 2) return
  const base = pos.length / 3
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1
    const nx = -dz / L * w / 2, nz = dx / L * w / 2, q = p[i]!
    pos.push(q.x + nx, y, q.z + nz, q.x - nx, y, q.z - nz)
    uv.push((q.x + nx) / 8, (q.z + nz) / 8, (q.x - nx) / 8, (q.z - nz) / 8)
  }
  for (let i = 0; i + 1 < p.length; i++) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  // a round pad at every end and bend, so a turn or a T leaves no notch
  for (const q of p) {
    const c = pos.length / 3, n = 10
    pos.push(q.x, y, q.z); uv.push(q.x / 8, q.z / 8)
    for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; pos.push(q.x + Math.cos(t) * w / 2, y, q.z + Math.sin(t) * w / 2); uv.push((q.x + Math.cos(t) * w / 2) / 8, (q.z + Math.sin(t) * w / 2) / 8) }
    for (let k = 0; k < n; k++) idx.push(c, c + 2 + k, c + 1 + k)
  }
}

const geo = (pos: number[], uv: number[], idx: number[], col?: number[]) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals(); return g
}

const areaOf = (p: V[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j]!.x + p[i]!.x) * (p[j]!.z - p[i]!.z); return a / 2 }
const open = (p: V[]) => (p.length > 3 && p[0]!.x === p[p.length - 1]!.x && p[0]!.z === p[p.length - 1]!.z ? p.slice(0, -1) : p)

export type DistrictDress = {group: THREE.Group; lamps: V[]; dispose(): void}

export function dressDistrict(x: DistrictCtx): DistrictDress {
  const {district: d, keep} = x
  const G = new THREE.Group(); G.name = 'district'; x.scene.add(G)
  const C = (h: string) => new THREE.Color(x.banned(h) ? '#d8d0c2' : h)

  /* the ground: pavement under everything walkable, the roads over it */
  {
    const pp: number[] = [], pu: number[] = [], pi: number[] = [], rp: number[] = [], ru: number[] = [], ri: number[] = []
    for (const s of d.streets) {
      ribbon(s.p, s.road + s.walk * 2, 0.02, pp, pu, pi)
      if (s.road > 0) ribbon(s.p, s.road, 0.03, rp, ru, ri)
    }
    const pave = new THREE.Mesh(keep(geo(pp, pu, pi)), x.paveMat); pave.receiveShadow = true; pave.name = 'district-pavement'; G.add(pave)
    const road = new THREE.Mesh(keep(geo(rp, ru, ri)), x.roadMat); road.receiveShadow = true; road.name = 'district-road'; G.add(road)
    // the yard between streets: worn earth and paving, under the blocks
    const b = d.bounds, yard = new THREE.Mesh(keep(new THREE.PlaneGeometry(b.x1 - b.x0 + 400, b.z1 - b.z0 + 400).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({color: '#6d675e', roughness: 1})))
    yard.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); yard.receiveShadow = true; G.add(yard)
  }

  /* the sea past the shore: the mapped coastline pushed out to the horizon, seaward (its right) */
  for (const c of d.coast ?? []) {
    if (c.length < 2) continue
    let nx = 0, nz = 0; for (let i = 1; i < c.length; i++) { nx += -(c[i]!.z - c[i - 1]!.z); nz += c[i]!.x - c[i - 1]!.x }
    const L = Math.hypot(nx, nz) || 1, ox = nx / L * 3000, oz = nz / L * 3000
    const ring = [...c, ...[...c].reverse().map(q => ({x: q.x + ox, z: q.z + oz}))]
    const tri = THREE.ShapeUtils.triangulateShape(ring.map(q => new THREE.Vector2(q.x, q.z)), []), pos: number[] = [], idx: number[] = []
    for (const q of ring) pos.push(q.x, -0.05, q.z)
    for (const t of tri) idx.push(t[0]!, t[2]!, t[1]!)
    const sea = new THREE.Mesh(keep(geo(pos, ring.flatMap(q => [q.x / 40, q.z / 40]), idx)), keep(new THREE.MeshStandardMaterial({color: '#2f5f7a', roughness: 0.18, metalness: 0.35, polygonOffset: true, polygonOffsetFactor: -3})))
    sea.name = 'district-sea'; sea.receiveShadow = true; G.add(sea)
  }

  /* green: parks, playgrounds and pitches (the ground's own pitch is the bowl's, drawn by the stand) */
  {
    const byKind: Record<string, {pos: number[]; idx: number[]}> = {}
    for (const g of d.green) {
      const p = open(g.p); if (p.length < 3) continue
      if (x.lots.some(l => p.every(q => q.x > l.x0 - 6 && q.x < l.x1 + 6 && q.z > l.z0 - 6 && q.z < l.z1 + 6))) continue
      const k = g.kind === 'pitch' ? 'pitch' : g.kind === 'playground' ? 'playground' : g.kind === 'beach' ? 'beach' : 'park', a = (byKind[k] ??= {pos: [], idx: []})
      const tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q.x, q.z)), [])
      const base = a.pos.length / 3, y = k === 'pitch' ? 0.035 : 0.025
      for (const q of p) a.pos.push(q.x, y, q.z)
      for (const t of tri) a.idx.push(base + t[0]!, base + t[2]!, base + t[1]!)
    }
    const col: Record<string, string> = {park: '#5d6f47', pitch: '#4c6e3e', playground: '#8a7a64', beach: '#d9c9a0'}
    for (const [k, a] of Object.entries(byKind)) {
      const m = new THREE.Mesh(keep(geo(a.pos, a.pos.map((v, i) => (i % 3 === 0 ? v : v) / 6).filter((_, i) => i % 3 !== 1), a.idx)), keep(new THREE.MeshStandardMaterial({color: x.banned(col[k]!) ? '#6a6b60' : col[k], roughness: 1, polygonOffset: true, polygonOffsetFactor: -1})))
      m.receiveShadow = true; m.name = 'district-' + k; G.add(m)
    }
  }

  /* the buildings: each footprint raised to its storeys, its plaster, a darker plinth, its windows on the street side */
  const wins: {x: number; y: number; z: number; ry: number; lit: boolean; warm: boolean}[] = []
  {
    const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []
    const nearStreet = (q: V) => d.streets.some(s => s.p.some((a, i) => { const b = s.p[i + 1]; if (!b) return false; const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2)); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) < s.road / 2 + s.walk + 9 }))
    const draw = (b: DBuilding) => {
      let p = open(b.p); if (p.length < 3) return
      if (areaOf(p) < 0) p = [...p].reverse()
      const c = x.lots.some(l => p.some(q => q.x > l.x0 - 1 && q.x < l.x1 + 1 && q.z > l.z0 - 1 && q.z < l.z1 + 1)); if (c) return
      const tint = C(x.plaster[Math.floor(x.rnd() * x.plaster.length)]!), plinth = tint.clone().multiplyScalar(0.62), h = Math.max(3.4, b.h + (x.rnd() - 0.5) * 1.2)
      const civic = b.kind === 'civic' ? 0.92 : 1
      // walls: each edge as a plinth band and the wall above it
      let run = 0
      for (let i = 0; i < p.length; i++) {
        const a = p[i]!, e = p[(i + 1) % p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z); if (L < 0.05) continue
        for (const [y0, y1, cc] of [[0, Math.min(3, h), plinth], [Math.min(3, h), h, tint]] as const) {
          if (y1 <= y0) continue
          const k = pos.length / 3
          pos.push(a.x, y0, a.z, e.x, y0, e.z, e.x, y1, e.z, a.x, y1, a.z)
          uv.push(run / 4, y0 / 4, (run + L) / 4, y0 / 4, (run + L) / 4, y1 / 4, run / 4, y1 / 4)
          for (let v = 0; v < 4; v++) col.push(cc.r * civic, cc.g * civic, cc.b * civic)
          idx.push(k, k + 2, k + 1, k, k + 3, k + 2)
        }
        // windows on a wall that faces a street, one row a storey
        const mid = {x: (a.x + e.x) / 2, z: (a.z + e.z) / 2}, nx = (e.z - a.z) / L, nz = -(e.x - a.x) / L
        if (L > 3.2 && wins.length < (x.lite ? 9000 : 16000) && nearStreet({x: mid.x + nx * 3, z: mid.z + nz * 3})) {
          const ry = Math.atan2(nx, nz), n = Math.floor((L - 1) / 2.7)
          for (let fl = 1; fl * 3.1 + 1.2 < h; fl++) for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n, px = a.x + (e.x - a.x) * t + nx * 0.05, pz = a.z + (e.z - a.z) * t + nz * 0.05
            wins.push({x: px, y: fl * 3.1 + 0.6, z: pz, ry, lit: x.rnd() < (x.night ? 0.42 : 0.08), warm: x.rnd() < 0.7})
          }
        }
        run += L
      }
      // the roof
      const tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q.x, q.z)), [])
      const k = pos.length / 3, roof = tint.clone().multiplyScalar(0.78)
      for (const q of p) { pos.push(q.x, h, q.z); uv.push(q.x / 4, q.z / 4); col.push(roof.r, roof.g, roof.b) }
      for (const t of tri) idx.push(k + t[0]!, k + t[1]!, k + t[2]!)
    }
    for (const b of d.buildings) draw(b)
    const m = new THREE.Mesh(keep(geo(pos, uv, idx, col)), keep(new THREE.MeshStandardMaterial({map: x.facadeTex, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide})))
    m.castShadow = !x.lite; m.receiveShadow = true; m.name = 'district-buildings'; m.userData.dayWall = true; G.add(m)
  }
  {
    const g = keep(new THREE.PlaneGeometry(1.15, 1.55)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3()
    const mk = (mat: THREE.Material, list: typeof wins) => { const im = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)); list.forEach((w, i) => { q.setFromAxisAngle(up, w.ry); im.setMatrixAt(i, m4.compose(at.set(w.x, w.y, w.z), q, one)) }); im.count = list.length; im.frustumCulled = false; G.add(im); return im }
    mk(keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffb27a').multiplyScalar(x.night ? 1.6 : 0.9), toneMapped: false})), wins.filter(w => w.lit && w.warm))
    mk(keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#9ec2ff').multiplyScalar(x.night ? 1.3 : 0.8), toneMapped: false})), wins.filter(w => w.lit && !w.warm))
    mk(keep(new THREE.MeshStandardMaterial({color: x.night ? '#2a2f3c' : '#5d6b7d', roughness: 0.2, metalness: 0.5})), wins.filter(w => !w.lit))
  }

  /* lamps along the pavements, every 26 m, on the kerb side */
  const lamps: V[] = []
  for (const s of d.streets) {
    if (s.road <= 0) continue
    let carry = 0
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / (L || 1), nz = (b.x - a.x) / (L || 1)
      for (let t = 26 - carry; t < L; t += 26) { const sd = lamps.length % 2 ? 1 : -1, off = s.road / 2 + 0.6; lamps.push({x: a.x + (b.x - a.x) * t / L + nx * off * sd, z: a.z + (b.z - a.z) * t / L + nz * off * sd}) }
      carry = (carry + L) % 26
    }
  }
  {
    const poles = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8)), keep(new THREE.MeshStandardMaterial({color: '#22252c', roughness: 0.6})), Math.max(1, lamps.length))
    const heads = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.22, 10, 8)), keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9b8').multiplyScalar(x.night ? 3.2 : 1), toneMapped: false})), Math.max(1, lamps.length))
    const m4 = new THREE.Matrix4()
    lamps.forEach((l, i) => { poles.setMatrixAt(i, m4.makeTranslation(l.x, 3.25, l.z)); heads.setMatrixAt(i, m4.makeTranslation(l.x, 6.55, l.z)) })
    poles.count = heads.count = lamps.length; poles.frustumCulled = heads.frustumCulled = false; G.add(poles, heads)
  }

  return {group: G, lamps, dispose() { x.scene.remove(G) }}
}
