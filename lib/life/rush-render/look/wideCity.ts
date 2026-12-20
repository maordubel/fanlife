/**
 * LIFE · the look — THE FULL CITY past the district's last street (rule life-full-city; owner, 19.12.2026: "a FULL city,
 * even where it can't be played"). The real footprints round the playable district (lib/life/hood/district/wide.ts,
 * Overture Maps: OpenStreetMap + ML footprints) stood up at their heights, so the street no longer ends in an empty plain
 * before the horizon's painted roofs.
 *
 * Lazy: nothing is fetched or built until the street has been open a moment, and the street never waits for it.
 * Cost: TWO draws. One merged, non-indexed, vertex-coloured mesh of extruded footprints (walls and a flat roof), the
 * nearest and tallest first up to a triangle budget (150k high, 60k lite); one flat mesh of the roads and parks round them.
 * Lambert + fog, no shadows. Colours: Tel Aviv's whites and plaster greys, Athens' warmer render; never a yellow (each also
 * passes the club's own policy, `banned`).
 */
import * as THREE from 'three'
import {scanCovers} from './scans'
import type {District} from '@/lib/life/hood/district/build'
import {loadWide, type WideCity} from '@/lib/life/hood/district/wide'

/** how far past the district's bounds the city is stood up, metres */
export const WIDE_REACH = 600
/** triangle budgets for the buildings */
export const WIDE_TRIS = {high: 150_000, lite: 60_000} as const
/** the walls' colours (none of them yellow): Tel Aviv's Bauhaus whites and greys, Athens' warmer polykatoikia render */
export const WIDE_TONES: Readonly<Record<'tlv' | 'ath', readonly string[]>> = {
  tlv: ['#eeebe4', '#e3e0d8', '#d7d4cd', '#cbc8c2', '#dedad2', '#c2c4c4', '#e8e6e1'],
  ath: ['#e9e1d3', '#ddd3c3', '#d3c8b6', '#c9bfae', '#e4dccd', '#cfc6b8', '#bdb6ab'],
}
const ROAD = '#5d616a', PARK = '#6f8f5a', SAND = '#d9ccb0', WATER = '#4f7f9c'

export type WideDress = {/** QA: what was stood up */ probe(): {buildings: number; triangles: number; ground: number} | null; dispose(): void}

type Ctx = {group: THREE.Group; district: District; lite: boolean; banned: (hex: string) => boolean; /** ms after the street opens */ delay?: number}

/** the footprint's turn: +1 counter-clockwise in x/z */
/** a triangle's corners in the order whose face looks up (+y) */
const up = (p: Float32Array, a: number, b: number, c: number): [number, number, number] => {
  const cr = (p[b * 2 + 1]! - p[a * 2 + 1]!) * (p[c * 2]! - p[a * 2]!) - (p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!)
  return cr >= 0 ? [a, b, c] : [a, c, b]
}
const signedArea = (p: Float32Array) => { let a = 0; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) a += p[j * 2]! * p[i * 2 + 1]! - p[i * 2]! * p[j * 2 + 1]!; return a / 2 }

export function dressWideCity(x: Ctx): WideDress {
  let gone = false, built: {meshes: THREE.Mesh[]; buildings: number; triangles: number; ground: number} | null = null
  const timer = setTimeout(() => { void loadWide(x.district.club).then(c => { if (!gone && c) built = standWide(x, c) }) }, x.delay ?? 1500)
  return {
    probe: () => built && {buildings: built.buildings, triangles: built.triangles, ground: built.ground},
    dispose() {
      gone = true; clearTimeout(timer)
      for (const m of built?.meshes ?? []) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose() }
      built = null
    },
  }
}

/** stand the city up now (exported for the budget test; the street goes through `dressWideCity`) */
export function standWide(x: Ctx, c: WideCity) {
  const B = x.district.bounds, R = WIDE_REACH
  const off = (px: number, pz: number) => Math.max(B.x0 - px, px - B.x1, B.z0 - pz, pz - B.z1, 0)
  const tones = (x.district.club === 'panathinaikos' ? WIDE_TONES.ath : WIDE_TONES.tlv).filter(h => !x.banned(h))
  const palette = (tones.length ? tones : ['#d8d0c2']).map(h => new THREE.Color(h))

  // the nearest and the tallest first: a tower a little further out matters more than a shed by the kerb
  const pick: {i: number; score: number; n: number}[] = [], covers = scanCovers(x.district.club)
  c.buildings.forEach((b, i) => {
    const n = b.p.length / 2; if (n < 3) return
    let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.p[k * 2]!; cz += b.p[k * 2 + 1]! }
    const d = off(cx / n, cz / n); if (d > R) return
    if (covers.some(k => Math.hypot(cx / n - k.x, cz / n - k.z) < k.r)) return // a real scan stands there (look/scans.ts)
    pick.push({i, score: d / (1 + b.h / 18), n})
  })
  pick.sort((a, b) => a.score - b.score)
  const budget = x.lite ? WIDE_TRIS.lite : WIDE_TRIS.high
  const pos: number[] = [], col: number[] = []
  let tris = 0, count = 0
  const tmp = new THREE.Color()
  for (const {i, n} of pick) {
    const b = c.buildings[i]!
    if (tris + 3 * n > budget) continue
    const p = b.p, h = Math.max(3, b.h), ccw = signedArea(p) > 0
    const base = palette[(i * 2654435761 >>> 0) % palette.length]!
    // walls: one quad per edge, a little darker at the foot (the street's shade)
    for (let k = 0; k < n; k++) {
      const a = ccw ? k : (k + 1) % n, e = ccw ? (k + 1) % n : k
      const ax = p[a * 2]!, az = p[a * 2 + 1]!, ex = p[e * 2]!, ez = p[e * 2 + 1]!
      pos.push(ax, -0.3, az, ax, h, az, ex, -0.3, ez, ex, -0.3, ez, ax, h, az, ex, h, ez) // (down to the earth past the yard)
      tmp.copy(base).multiplyScalar(0.74); const [r0, g0, b0] = [tmp.r, tmp.g, tmp.b]
      tmp.copy(base).multiplyScalar(0.95); const [r1, g1, b1] = [tmp.r, tmp.g, tmp.b]
      col.push(r0, g0, b0, r1, g1, b1, r0, g0, b0, r0, g0, b0, r1, g1, b1, r1, g1, b1)
    }
    // the flat roof
    const v2 = Array.from({length: n}, (_, k) => new THREE.Vector2(p[k * 2]!, p[k * 2 + 1]!))
    const tri = THREE.ShapeUtils.triangulateShape(v2, [])
    tmp.copy(base).multiplyScalar(0.9)
    for (const t of tri) {
      for (const k of up(p, t[0]!, t[1]!, t[2]!)) { pos.push(p[k * 2]!, h, p[k * 2 + 1]!); col.push(tmp.r, tmp.g, tmp.b) }
    }
    tris += 2 * n + tri.length; count++
  }
  const meshes: THREE.Mesh[] = []
  if (pos.length) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors: true}))
    m.name = 'wide-city'; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; x.group.add(m); meshes.push(m)
  }

  // the ground round them: the parks, the sand, the small water, then the roads over them (flat, a hair above the earth),
  // never inside the district (its own streets and green are there: a 10 m mask of what it covers, grown one cell)
  const M = new Set<number>(), cell = (px: number, pz: number) => (Math.floor(px / 10) + 4096) * 8192 + Math.floor(pz / 10) + 4096
  for (const s of x.district.streets) for (let i = 0; i + 1 < s.p.length; i++) {
    const a = s.p[i]!, b = s.p[i + 1]!, k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4))
    for (let t = 0; t <= k; t++) M.add(cell(a.x + (b.x - a.x) * t / k, a.z + (b.z - a.z) * t / k))
  }
  for (const b of x.district.buildings) for (const q of b.p) M.add(cell(q.x, q.z))
  const inD = (px: number, pz: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (M.has(cell(px + i * 10, pz + j * 10))) return true; return false }
  const gp: number[] = [], gc: number[] = []
  // the earth itself out to the reach, under the district's own yard (which stops 200 m past its bounds)
  { const e = new THREE.Color(x.district.club === 'panathinaikos' ? '#aaa395' : '#b3aca0'), X0 = B.x0 - R - 100, X1 = B.x1 + R + 100, Z0 = B.z0 - R - 100, Z1 = B.z1 + R + 100, y = -0.3
    gp.push(X0, y, Z0, X0, y, Z1, X1, y, Z0, X1, y, Z0, X0, y, Z1, X1, y, Z1); for (let k = 0; k < 6; k++) gc.push(e.r, e.g, e.b) }
  const flat = (list: readonly Float32Array[], hex: string, y: number) => {
    const k = new THREE.Color(x.banned(hex) ? '#8a8a84' : hex)
    for (const p of list) {
      const n = p.length / 2; if (n < 3) continue
      let near = false; for (let i = 0; i < n && !near; i++) near = off(p[i * 2]!, p[i * 2 + 1]!) <= R
      if (!near) continue
      // the open sea lies a little lower, under the district's own sea (−0.05) where the two meet
      const yy = Math.abs(signedArea(p)) > 250_000 ? -0.15 : y
      { let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2]!; cz += p[i * 2 + 1]! } if (inD(cx / n, cz / n)) continue }
      const tri = THREE.ShapeUtils.triangulateShape(Array.from({length: n}, (_, i) => new THREE.Vector2(p[i * 2]!, p[i * 2 + 1]!)), [])
      for (const t of tri) for (const i of up(p, t[0]!, t[1]!, t[2]!)) { gp.push(p[i * 2]!, yy, p[i * 2 + 1]!); gc.push(k.r, k.g, k.b) }
    }
  }
  flat(c.green, PARK, 0.02); flat(c.sand, SAND, 0.02); flat(c.water, WATER, 0.025)
  const rk = new THREE.Color(ROAD)
  for (const r of c.roads) {
    const p = r.p, w = r.width / 2
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i]!, az = p[i + 1]!, bx = p[i + 2]!, bz = p[i + 3]!
      if (off(ax, az) > R && off(bx, bz) > R) continue
      if (inD(ax, az) || inD(bx, bz)) continue
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue
      const nx = -(bz - az) / L * w, nz = (bx - ax) / L * w
      // up-facing quad
      gp.push(ax + nx, 0.03, az + nz, bx + nx, 0.03, bz + nz, ax - nx, 0.03, az - nz, ax - nx, 0.03, az - nz, bx + nx, 0.03, bz + nz, bx - nx, 0.03, bz - nz)
      for (let k = 0; k < 6; k++) gc.push(rk.r, rk.g, rk.b)
    }
  }
  let ground = 0
  if (gp.length) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(gp.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3))
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, side: THREE.DoubleSide}))
    m.name = 'wide-ground'; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; x.group.add(m); meshes.push(m)
    ground = gp.length / 9
  }
  return {meshes, buildings: count, triangles: tris, ground}
}
