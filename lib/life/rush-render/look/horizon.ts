/**
 * LIFE · the look — THE CITY ON THE HORIZON (round 5; owner, 8.12.2026: "a neighbourhood that really recalls the city: in
 * Tel Aviv you see the sea, in Athens the Acropolis, in Piraeus the port, in Mostar the bridge").
 *
 * Round the street, far past its last roofs, the club's real city (`lib/life/hood/city`): a ring of distant rooftops, and
 * over it each landmark as a flat, unlit silhouette standing toward its REAL bearing from the ground (turned so that up the
 * street is the way the family's street really runs, and drawn halfway into the nearest open view of the street: `viewRel`), sized by its real height and distance and lifted a little so that it
 * clears the roofs, as a painted backdrop would. Where the city has a sea, the ring opens on it: the water to the horizon
 * and its light in the sky above. The drawings are the map's own (`city/glyphs.ts`); colours are hazed toward the hour's
 * fog and darkened after dark, when only what is floodlit stays lit. A landmark of the wrong decade is not there (Shalom
 * Tower before 1965, the Old Bridge's two towers alone after November 1993).
 *
 * Cost: TWO draws (one vertex-coloured mesh for the ring, the sea and every silhouette; one additive plane for the sea's
 * light), a few thousand triangles. Nothing here is lit by the scene or casts a shadow. No yellow: the palette is checked by
 * tests/life-hood-city.test.ts and every colour also passes the club's own policy (`banned`).
 */
import * as THREE from 'three'
import type {Level} from '../../rush/level'
import {cityOf} from '@/lib/life/hood/city'
import {horizonOf} from '@/lib/life/hood/city/frame'
import {drawing, type Tone} from '@/lib/life/hood/city/glyphs'
import {lightAt, rainLight} from '@/lib/life/hood/daylight'

/** the silhouettes' own colours, before the haze (none of them yellow) */
export const HORIZON_TONE: Readonly<Record<Tone, string>> = {
  rock: '#b3a58e', hill: '#7f9a6a', far: '#7d8ea3', light: '#e9e2d3', mass: '#8a8f9c', dark: '#3a404e', roof: '#6d7a8c', copper: '#6aa391',
  lit: '#f2d9bd', signal: '#d2493c', water: '#5f93b0', green: '#4f7f4f', brick: '#8f5a48', glass: '#b8d3e2', sand: '#c8b597',
}
const RING = '#8c8f99', RING_DARK = '#6c707c', SEA_TOP = '#9cb8cc', SEA_LOW = '#355e7d'

export type Horizon = {
  /** the hour (minutes): the haze and the dark */ update(clock: number, /** the rain on it, 0 to 1 */ rain?: number): void
  /** the eye's ground position: the ring travels with it, as a sky does, so no street ever reaches it (owner report 19.12.2026: a wall in the middle of the city) */ follow(x: number, z: number): void
  /** the story points at a landmark (lit warm, as if floodlit), or at none */ focus(id: string | null): void
  /** QA: what stands where (street-relative bearing in degrees) */ probe(): {club: string; year: number; items: {id: string; rel: number; R: number; h: number}[]; sea: number | null; triangles: number}
  dispose(): void
}

/** how far out a landmark stands in the world, from its real distance */
export const horizonR = (km: number) => 900 + 420 * (1 - Math.exp(-km / 3))
/** how much of the day's haze lies on a landmark, near and far (the real city stands before it now) */
const AIR = {near: 0.44, more: 0.32}
/** the angle it rises over the horizon: its real angle, lifted so that it clears the street's roofs, never a wall */
export function horizonRise(heightM: number, km: number, glyph: string): number {
  const real = Math.atan(heightM / Math.max(200, km * 1000)), lift = glyph === 'mountain' ? 1.8 : 3.4
  const lo = glyph === 'mountain' ? 0.09 : 0.17, hi = glyph === 'mountain' ? 0.2 : 0.34
  return Math.max(lo, Math.min(hi, real * lift))
}

/**
 * A wooded hill close to the ground is not a cut-out: it stands as a grid of columns under its own drawn outline, the crowns
 * of the pines along its edge, light and dark woods down its side and bare rock towards the top. One flat green sheet of it
 * filled a quarter of the sky over the terrace (24.12.2026). `x`, `y` in the drawing's own units; `k` 0 dark wood, 1 light.
 */
const HILL_COLS = 84, HILL_ROWS = 32
const wooded = (part: {tone: string; pts: readonly (readonly [number, number])[]}, km: number) => part.tone === 'hill' && km < 4
const wood = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
export function hillGrid(pts: readonly (readonly [number, number])[]): {x: number; y: number; k: number; rock: number}[][] {
  const top = [...pts].sort((a, b) => a[0] - b[0]), x0 = top[0]![0], x1 = top[top.length - 1]![0], high = Math.max(...pts.map(p => p[1]))
  const at = (x: number) => { let i = 0; while (i < top.length - 2 && top[i + 1]![0] < x) i++; const a = top[i]!, b = top[i + 1]!, u = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u }
  const soft = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, v = (p: number, q: number) => wood(p * 1.7 + q * 57.3), s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b)
    return (v(i, j) * (1 - s) + v(i + 1, j) * s) * (1 - t) + (v(i, j + 1) * (1 - s) + v(i + 1, j + 1) * s) * t }
  return Array.from({length: HILL_COLS + 1}, (_, c) => {
    const x = x0 + (x1 - x0) * c / HILL_COLS, w = (x1 - x0) / 5, round = (at(Math.max(x0, x - w / 3)) + at(x) * 2 + at(Math.min(x1, x + w / 3))) / 4
    const edge = c === 0 || c === HILL_COLS, h = edge ? 0 : Math.max(0.4, at(x), round) + wood(c * 3.1) * high * 0.035 // never under the drawn outline: the chapel, the cross stand on it
    return Array.from({length: HILL_ROWS + 1}, (_, r) => { const y = h * r / HILL_ROWS
      return {x, y, k: Math.min(1, Math.max(0, (soft(x * 0.32, y * 0.5 + 9) - 0.5) * 1.1 + 0.22 + wood(c * 7.7 + r * 13.1) * 0.62)), rock: Math.max(0, Math.min(1, (y / high - 0.62) * 2.2)) * (soft(x * 0.5 + 40, y * 0.6) > 0.45 ? 1 : 0.25)} })
  })
}

/** the horizon's cost without building it: its draws and triangles (the ring, the sea, every silhouette) */
export function horizonBudget(club: string, year: number): {draws: number; triangles: number} | null {
  const p = cityOf(club); if (!p) return null
  const H = horizonOf(p, year), seaHalf = 62, onSea = (rel: number) => H.sea !== null && Math.abs(((rel - H.sea.view + 540) % 360) - 180) < seaHalf
  let t = 0
  for (let i = 0; i < 180; i++) if (!onSea(-180 + (i + 0.5) * 2)) t += 2
  if (H.sea) t += 40 * 4
  for (const l of H.landmarks) { const d = drawing(l.glyph, l.state); if (d) for (const q of d.parts) t += wooded(q, l.km) ? HILL_COLS * HILL_ROWS * 2 : q.pts.length - 2 }
  return {draws: H.sea ? 2 : 1, triangles: t}
}

export function dressHorizon(o: {scene: THREE.Scene; level: Level; clubId: string; year: number | null; keep: <T extends {dispose(): void}>(x: T) => T; banned?: (hex: string) => boolean; /** a quarter of the city away from his street (hood/quarter): the ring of roofs alone, open where the water is. What stands on its horizon is the quarter's own (district.ts skyline) */ ring?: {open: (x: number, z: number) => boolean}}): Horizon | null {
  const p = cityOf(o.clubId); if (!p) return null
  const year = o.year ?? 2026, H = o.ring ? {...horizonOf(p, year), landmarks: [], sea: null} : horizonOf(p, year), ok = (h: string, f = '#8a8f99') => o.banned?.(h) ? f : h
  const centre = {x: 0, z: (o.level.bounds.z0 + o.level.bounds.z1) / 2}
  const pos: number[] = [], base: number[] = [], haze: number[] = [], lit: number[] = [], owner: number[] = []
  const ids: string[] = [], items: {id: string; rel: number; R: number; h: number}[] = []
  const col = new THREE.Color(), HILL_LIGHT = new THREE.Color('#7c9468'), HILL_ROCK = new THREE.Color(HORIZON_TONE.rock)
  const tri = (a: number[], b: number[], c: number[], colour: string, hz: number, glow: number, who: number, colour2 = colour, colour3 = colour) => {
    for (const [v, own] of [[a, colour], [b, colour2], [c, colour3]] as const) { pos.push(v[0]!, v[1]!, v[2]!); col.set(ok(own)); base.push(col.r, col.g, col.b); haze.push(hz); lit.push(glow); owner.push(who) }
  }
  const dirOf = (rel: number) => { const r = rel * Math.PI / 180; return {x: Math.sin(r), z: -Math.cos(r)} }
  // the sea's arc: where the ring of roofs opens
  const seaRel = H.sea ? H.sea.view : null, seaHalf = 62
  const onSea = (rel: number) => seaRel !== null && Math.abs(((rel - seaRel + 540) % 360) - 180) < seaHalf
  // the ring of distant roofs, all the way round (a jagged top, two greys), open on the sea
  const RR = 900, N = 180, UP = RR / 400 // behind the real city's own buildings, at the size it had at 400 m
  let a0 = 0x9e3779b9 ^ p.club.length; const rnd = () => { a0 = (a0 + 0x6d2b79f5) >>> 0; let t = a0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  for (let i = 0; i < N; i++) {
    const r0 = -180 + i * 360 / N, r1 = r0 + 360 / N, mid = (r0 + r1) / 2
    if (onSea(mid)) continue
    if (o.ring && [500, 700, RR].some(R => { const q = dirOf(mid); return o.ring!.open(centre.x + q.x * R, centre.z + q.z * R) })) continue
    const d0 = dirOf(r0), d1 = dirOf(r1), h = (10 + rnd() * 16 + (rnd() < 0.12 ? 14 : 0)) * UP
    const A = [centre.x + d0.x * RR, -8, centre.z + d0.z * RR], B = [centre.x + d1.x * RR, -8, centre.z + d1.z * RR], C = [B[0]!, h, B[2]!], D = [A[0]!, h, A[2]!]
    const c = i % 3 ? RING : RING_DARK
    tri(A, B, C, c, 0.62, 0, -1); tri(A, C, D, c, 0.62, 0, -1)
  }
  // the sea: from its horizon (just under the eye) down, darker below, its light on the sky over it
  let glowMesh: THREE.Mesh | null = null
  if (seaRel !== null) {
    const RS = 470, n = 40
    for (let i = 0; i < n; i++) {
      const r0 = seaRel - seaHalf + i * 2 * seaHalf / n, r1 = r0 + 2 * seaHalf / n, d0 = dirOf(r0), d1 = dirOf(r1)
      const top = 1.2, low = -24
      const A = [centre.x + d0.x * RS, low, centre.z + d0.z * RS], B = [centre.x + d1.x * RS, low, centre.z + d1.z * RS], C = [B[0]!, top, B[2]!], D = [A[0]!, top, A[2]!]
      tri(A, B, C, SEA_LOW, 0.3, 0, -2); tri(A, C, D, SEA_LOW, 0.3, 0, -2)
      // the bright line where the sea meets the sky
      const E = [B[0]!, top + 1.4, B[2]!], F = [A[0]!, top + 1.4, A[2]!]
      tri(D, C, E, SEA_TOP, 0.15, 0, -3); tri(D, E, F, SEA_TOP, 0.15, 0, -3)
    }
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const g = cv.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128)
    const tex = o.keep(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace
    const sd = dirOf(seaRel), w = 2 * RS * Math.sin(seaHalf * Math.PI / 180)
    glowMesh = new THREE.Mesh(o.keep(new THREE.PlaneGeometry(w, 90)), o.keep(new THREE.MeshBasicMaterial({map: tex, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false})))
    glowMesh.position.set(centre.x + sd.x * (RS + 10), 45, centre.z + sd.z * (RS + 10)); glowMesh.lookAt(centre.x, 45, centre.z); glowMesh.name = 'city-sea-light'; glowMesh.renderOrder = -1
  }
  // the landmarks, each a flat drawing turned to the street, at its real bearing
  H.landmarks.forEach((l, k) => {
    const d = drawing(l.glyph, l.state); if (!d) return
    const R = horizonR(l.km), rise = horizonRise(l.height, l.km, l.glyph), hz = AIR.near + AIR.more * (1 - Math.exp(-l.km / 6))
    const sc = R * Math.tan(rise) / d.h, dir = dirOf(l.view), t = {x: -dir.z, z: dir.x}, cx = centre.x + dir.x * R, cz = centre.z + dir.z * R
    ids.push(l.id); items.push({id: l.id, rel: l.view, R, h: d.h * sc})
    for (const part of d.parts) {
      if (wooded(part, l.km)) {
        const g = hillGrid(part.pts), P = (q: {x: number; y: number}) => [cx + t.x * q.x * sc, q.y * sc - 2, cz + t.z * q.x * sc]
        const tone = (a: {k: number; rock: number}) => '#' + col.set('#2b4530').lerp(HILL_LIGHT, a.k).lerp(HILL_ROCK, a.rock * 0.55).getHexString()
        for (let c = 0; c < g.length - 1; c++) for (let r = 0; r < g[c]!.length - 1; r++) { const A = g[c]![r]!, B = g[c + 1]![r]!, C = g[c + 1]![r + 1]!, D = g[c]![r + 1]!, [ta, tb, tc, td] = [tone(A), tone(B), tone(C), tone(D)] as const
          tri(P(A), P(B), P(C), ta, hz * 0.46, 0, k, tb, tc); tri(P(A), P(C), P(D), ta, hz * 0.46, 0, k, tc, td) }
        continue
      }
      const pts = part.pts.map(([x, y]) => new THREE.Vector2(x, y)), tris = THREE.ShapeUtils.triangulateShape(pts, [])
      const at = (i: number) => { const q = part.pts[i]!; return [cx + t.x * q[0] * sc, q[1] * sc - 2, cz + t.z * q[0] * sc] }
      const glow = part.tone === 'lit' ? (l.lit ? 1 : 0.4) : part.tone === 'signal' ? 0.8 : part.tone === 'glass' && l.lit ? 0.6 : 0
      for (const [i, j, m] of tris) tri(at(i!), at(j!), at(m!), HORIZON_TONE[part.tone], hz, glow, k)
    }
  })
  const geo = o.keep(new THREE.BufferGeometry())
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const colours = new Float32Array(base.length); geo.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  const mat = o.keep(new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false}))
  // painted here by the hour; left to daylight.ts it was taken for a pane with the power off and stood as black blocks behind the ground (23.12.2026)
  mat.userData.dayFixed = true
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'city-horizon'; mesh.frustumCulled = false; mesh.renderOrder = -1
  mesh.userData.dayFixed = true
  const group = new THREE.Group(); group.name = 'city-horizon'; group.add(mesh); if (glowMesh) group.add(glowMesh); o.scene.add(group)
  let focused = -1, lastClock = -1e9, wet = 0
  const fogC = new THREE.Color(), tmp = new THREE.Color(), warm = new THREE.Color('#f6d2b0'), night = new THREE.Color('#1a2133')
  const paint = (clock: number) => {
    const L = rainLight(lightAt(clock), wet), dark = Math.min(1, Math.max(0, L.lit)), dim = 1 - 0.72 * dark
    fogC.set(L.fog)
    for (let v = 0; v < base.length / 3; v++) {
      tmp.setRGB(base[v * 3]!, base[v * 3 + 1]!, base[v * 3 + 2]!).lerp(fogC, haze[v]!).multiplyScalar(dim).lerp(night, dark * 0.25)
      const g = owner[v] === focused && focused >= 0 ? 0.55 : lit[v]! * dark
      if (g > 0) tmp.lerp(warm, Math.min(1, g))
      colours[v * 3] = tmp.r; colours[v * 3 + 1] = tmp.g; colours[v * 3 + 2] = tmp.b
    }
    geo.attributes.color!.needsUpdate = true
    if (glowMesh) { const m = glowMesh.material as THREE.MeshBasicMaterial; m.color.set(L.sky[1]).multiplyScalar(0.5 + 0.4 * (1 - dark)); m.opacity = 0.55 + 0.3 * (1 - dark) }
  }
  return {
    update(clock: number, rain = 0) { const r = Math.round(rain * 5) / 5; if (Math.abs(clock - lastClock) < 4 && r === wet) return; lastClock = clock; wet = r; paint(clock) },
    follow(x: number, z: number) { group.position.set(x - centre.x, 0, z - centre.z) },
    focus(id: string | null) { const k = id ? ids.indexOf(id) : -1; if (k === focused) return; focused = k; if (lastClock > -1e9) paint(lastClock) },
    probe: () => ({club: p.club, year, items, sea: seaRel, triangles: pos.length / 9}),
    dispose() { o.scene.remove(group) },
  }
}
