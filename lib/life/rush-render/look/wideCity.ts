/**
 * LIFE · the look — THE FULL CITY past the district's last street (rule life-full-city; owner, 19.12.2026: "a FULL city,
 * even where it can't be played"). The real footprints round the playable district (lib/life/hood/district/wide.ts,
 * Overture Maps: OpenStreetMap + ML footprints) stood up at their heights, so the street no longer ends in an empty plain
 * before the horizon's painted roofs.
 *
 * Lazy and soft: fetched as the street is built, decoded and stood up a few milliseconds at a time in the browser's idle time
 * (rush-render/slices.ts), its programs built while it is still hidden, then faded in (owner's report, Panathinaikos
 * 21.12.2026: the whole city used to be built in one long task 1.5 s after opening, and to appear between two frames).
 * Neither the boot card nor the street waits for it.
 * Cost: a few draws. Merged, non-indexed, vertex-coloured meshes of extruded footprints (walls and a flat roof), on a phone
 * one per WIDE_TILE square so the squares out of the lens's frustum are not drawn (a desk: one mesh), the nearest and tallest first up to a triangle
 * budget (150k high, 40k lite: the farthest of the phone's 60k were inside the haze); one flat mesh of the roads and parks round them.
 * Lambert + fog, no shadows. Colours: Tel Aviv's whites and plaster greys, Athens' warmer render; never a yellow (each also
 * passes the club's own policy, `banned`).
 */
import {athensCity} from '@/lib/life/hood/district/pilot'
import * as THREE from 'three'
import {scanCovers} from './scans'
import {runSliced, drain, type IdleSchedule} from '../slices'
import type {District} from '@/lib/life/hood/district/build'
import {groundWall} from '@/lib/life/hood/district/groundPlot'
import {inPoly} from '@/lib/life/hood/district/build'
import {loadWide, type WideCity} from '@/lib/life/hood/district/wide'

/** how far past the district's bounds the city is stood up, metres */
export const WIDE_REACH = 600
/** the side of a square of the full city's buildings drawn as one mesh (culled by the lens's frustum), metres */
export const WIDE_TILE = 450
/** triangle budgets for the buildings (a phone's is the nearest and tallest 20k: past them the haze has the skyline, and the
 *  whole frame is held under 600k, docs/rules/life-day-and-weight.md 22.12.2026) */
export const WIDE_TRIS = {high: 150_000, lite: 20_000} as const
/** the walls' colours (none of them yellow): Tel Aviv's Bauhaus whites and greys, Athens' warmer polykatoikia render */
export const WIDE_TONES: Readonly<Record<'tlv' | 'ath', readonly string[]>> = {
  tlv: ['#eeebe4', '#e3e0d8', '#d7d4cd', '#cbc8c2', '#dedad2', '#c2c4c4', '#e8e6e1'],
  ath: ['#e9e1d3', '#ddd3c3', '#d3c8b6', '#c9bfae', '#e4dccd', '#cfc6b8', '#bdb6ab'],
}
const ROAD = '#5d616a', PARK = '#6f8f5a', SAND = '#d9ccb0', WATER = '#4f7f9c'

/**
 * The fronts of the far blocks (24.12.2026: past the last street they stood as bare grey boxes): floors, windows, blinds and
 * balconies drawn on each wall by its own metres, in the shader, so a front costs no triangle and no picture. Every edge is
 * as soft as a pixel is wide, and a front too far to hold a window goes back to one even tone: nothing flickers.
 */
const FRONT_FN = `
varying vec4 vWide; flat varying vec3 vWall; uniform float uWideLit;
float wBox(float v, float a, float b, float e){ return smoothstep(a - e, a + e, v) * (1. - smoothstep(b - e, b + e, v)); }
float wHash(vec2 p){ p = fract(p * vec2(.1031, .1973)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`
const FRONT = `
{ float wL = vWide.y, wLit = 0.;
  if (wL > 2.2) {
    float seed = vWall.x, floors = vWall.y, bays = vWall.z;
    float bu = vWide.x / wL * bays, fv = vWide.w / vWide.z * floors, eu = fwidth(bu) * .7 + .001, ev = fwidth(fv) * .7 + .001, b = floor(bu), f = floor(fv), u = fract(bu), v = fract(fv);
    float far = smoothstep(.22, .6, max(eu, ev)), h = wHash(vec2(b + seed, f + 3.)), col = wHash(vec2(b * 1.7 + seed, 9.)), shop = 1. - step(.5, f);
    float blind = step(.62, h) * (1. - shop), balcony = step(.5, col) * (1. - shop) * step(1.5, floors);
    float win = mix(wBox(u, .27, .73, eu) * wBox(v, .32, .8, ev), wBox(u, .16, .84, eu) * wBox(v, .1, .8, ev), max(balcony, shop));
    float rail = balcony * wBox(u, .06, .94, eu) * wBox(v, .04, .33, ev), slab = max(wBox(v, -.5, .05, ev), balcony * wBox(u, .04, .96, eu) * wBox(v, -.5, .09, ev));
    float inside = step(0., fv) * step(fv, floors);
    vec3 wall = diffuseColor.rgb, glass = vec3(.115, .135, .165), c = wall;
    c = mix(c, wall * .72, slab * .6);
    c = mix(c, mix(glass, wall * vec3(.62, .6, .57), blind), win);
    c = mix(c, wall * 1.06, rail * .72);
    diffuseColor.rgb = mix(wall, mix(c, wall * .8, far), inside);
    float lamp = wHash(vec2(b * 3.1 + seed, f + 29.)); // no two rooms are lit alike: some by a lamp in the corner, the curtain's middle darker
    wLit = win * (1. - blind) * (1. - rail) * step(.58, wHash(vec2(b + seed * 2., f + 17.))) * (1. - far * .6) * inside * uWideLit * (.16 + .34 * lamp) * mix(1., .55, wBox(u, .47, .53, eu)) * mix(.75, 1.1, v);
    wLit = mix(wLit, .022 * (1. - shop) * inside * uWideLit, smoothstep(.45, .9, max(eu, ev))); // a window smaller than a pixel is one even glow: it never twinkles
  }
  wideGlow = wLit * vec3(1., .62, .44); }`
/** the hour's lamps in the far windows, one number for every tile */
const LIT = {value: 0}
function frontMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({vertexColors: true})
  m.onBeforeCompile = sh => {
    sh.uniforms.uWideLit = LIT
    sh.vertexShader = 'attribute vec3 wide; varying vec4 vWide; flat varying vec3 vWall;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWide = vec4(wide, position.y);\n // one number a wall, never one a pixel: a count rounded per pixel would flicker\n vWall = vec3(floor(wide.y * 13. + wide.z * 7.), max(1., floor(wide.z / 3.1 + .5)), max(1., floor(wide.y / 3.3 + .5)));')
    sh.fragmentShader = FRONT_FN + '\nvec3 wideGlow;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRONT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += wideGlow;')
  }
  m.customProgramCacheKey = () => 'wide-fronts'
  return m
}

const UNMEASURED = 12
/** a building's height: the map gives 12 m to every one nobody measured, and a shed of that height is a tower on a lawn
 *  (29.12.2026): what is no bigger than a room is one storey */
export const wideHeight = (h: number, area: number) => h === UNMEASURED && Math.abs(area) < 25 ? 3 : Math.max(3, h)

export type WideDress = {/** the hour: how much of the lamps is on, 0 … 1 */ setEvening(lit: number): void; /** QA: what was stood up */ probe(): {buildings: number; triangles: number; ground: number} | null; dispose(): void}

type Ctx = {group: THREE.Group; district: District; lite: boolean; banned: (hex: string) => boolean; /** ms after the street opens before the work starts (default: at once, in idle time) */ delay?: number
  /** builds the meshes' programs while they are hidden (the stage's compile); without it they are shown as soon as they are stood up */
  prepare?: (obj: THREE.Object3D) => Promise<void>
  /** the idle-time scheduler (tests pass their own) */
  schedule?: IdleSchedule
  /** stand the meshes up off the camera's layer (dressWideCity shows them when their programs are built) */
  hidden?: boolean}

/** how long the full city takes to come in out of the haze, ms */
export const WIDE_FADE_MS = 900

/** the footprint's turn: +1 counter-clockwise in x/z */
/** a triangle's corners in the order whose face looks up (+y) */
const up = (p: Float32Array, a: number, b: number, c: number): [number, number, number] => {
  const cr = (p[b * 2 + 1]! - p[a * 2 + 1]!) * (p[c * 2]! - p[a * 2]!) - (p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!)
  return cr >= 0 ? [a, b, c] : [a, c, b]
}
const signedArea = (p: Float32Array) => { let a = 0; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) a += p[j * 2]! * p[i * 2 + 1]! - p[i * 2]! * p[j * 2 + 1]!; return a / 2 }

export function dressWideCity(x: Ctx): WideDress & {/** resolves once the city stands (shown or fading in), or there is none; never rejects */ ready: Promise<void>} {
  let gone = false, built: {meshes: THREE.Mesh[]; buildings: number; triangles: number; ground: number} | null = null, stand: {cancel(): void} | null = null, raf = 0
  let open!: () => void
  const ready = new Promise<void>(r => { open = r })
  const sliced = <T,>(steps: Iterator<void, T>) => runSliced(steps, {schedule: x.schedule})
  const start = () => {
    // the decode is shared with the map (wide.ts's cache), so it is never cancelled: it finishes in idle time even if he leaves
    void loadWide(x.district.club, steps => sliced(steps).done).then(c => {
      if (gone || !c) { open(); return }
      const run = sliced(standWideSteps({...x, hidden: true}, c)); stand = run
      return run.done.then(async b => {
        stand = null
        if (gone) { drop(b.meshes); return }
        built = b
        await (x.prepare ? fadeReady(b.meshes, x.prepare) : Promise.resolve())
        if (gone) return
        fadeIn(b.meshes)
      })
    }).catch(() => undefined).finally(() => open())
  }
  const timer = x.delay ? setTimeout(start, x.delay) : null
  if (!x.delay) start()
  /** both programs, the fading (transparent) one and the standing (opaque) one, built before the first frame shows it */
  const fadeReady = async (meshes: THREE.Mesh[], prepare: (o: THREE.Object3D) => Promise<void>) => {
    const root = new THREE.Group(); root.children = meshes // a view for the compiler, never parented
    try {
      await prepare(root)
      for (const m of meshes) { const mt = m.material as THREE.Material; mt.transparent = true; mt.needsUpdate = true }
      await prepare(root)
    } catch { /* drawn on first use instead */ } finally { root.children = [] }
  }
  const fadeIn = (meshes: THREE.Mesh[]) => {
    const mats = meshes.map(m => m.material as THREE.Material)
    for (const mt of mats) { mt.transparent = true; mt.opacity = 0; mt.depthWrite = true; mt.needsUpdate = true }
    for (const m of meshes) m.layers.enable(0)
    const t0 = performance.now(), raf_ = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 16) as unknown as number
    const step = () => {
      if (gone) return
      const k = Math.min(1, (performance.now() - t0) / WIDE_FADE_MS)
      for (const mt of mats) mt.opacity = k * k * (3 - 2 * k)
      if (k < 1) { raf = raf_(step); return }
      // standing: opaque again (no sorting, the program built above), as cheap as it ever was
      for (const mt of mats) { mt.opacity = 1; mt.transparent = false; mt.needsUpdate = true }
    }
    raf = raf_(step)
  }
  const drop = (meshes: THREE.Mesh[]) => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose() } }
  return {
    ready,
    setEvening: lit => { LIT.value = Math.max(0, Math.min(1, lit)) },
    probe: () => built && {buildings: built.buildings, triangles: built.triangles, ground: built.ground},
    dispose() {
      gone = true; if (timer) clearTimeout(timer); stand?.cancel(); stand = null
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
      drop(built?.meshes ?? [])
      built = null; open()
    },
  }
}

/** stand the city up now (exported for the budget test; the street goes through `dressWideCity`) */
export function standWide(x: Ctx, c: WideCity) { return drain(standWideSteps(x, c)) }

/** the same, as steps for the idle-time runner: it yields between small batches of footprints and ground pieces */
export function* standWideSteps(x: Ctx, c: WideCity): Generator<void, {meshes: THREE.Mesh[]; buildings: number; triangles: number; ground: number}, void> {
  const B = x.district.bounds, R = WIDE_REACH
  const off = (px: number, pz: number) => Math.max(B.x0 - px, px - B.x1, B.z0 - pz, pz - B.z1, 0)
  const tones = (athensCity(x.district.club) ? WIDE_TONES.ath : WIDE_TONES.tlv).filter(h => !x.banned(h))
  const palette = (tones.length ? tones : ['#d8d0c2']).map(h => new THREE.Color(h))

  // the nearest and the tallest first: a tower a little further out matters more than a shed by the kerb
  const pick: {i: number; score: number; n: number}[] = [], covers = scanCovers(x.district.club), wall = groundWall(x.district)
  for (let i = 0; i < c.buildings.length; i++) {
    if (i % 2000 === 1999) yield
    const b = c.buildings[i]!
    const n = b.p.length / 2; if (n < 3) continue
    let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.p[k * 2]!; cz += b.p[k * 2 + 1]! }
    const d = off(cx / n, cz / n); if (d > R) continue
    if (covers.some(k => Math.hypot(cx / n - k.x, cz / n - k.z) < k.r)) continue // a real scan stands there (look/scans.ts)
    // the club's own ground is built whole in the street: the far city's grey block of it would stand in front of its piers
    if (wall && (inPoly(wall, {x: cx / n, z: cz / n}) || Array.from({length: n}, (_, k) => ({x: b.p[k * 2]!, z: b.p[k * 2 + 1]!})).some(q => inPoly(wall, q)))) continue
    // a shed inside the district, where he walks: the street has its own, and this would be a blank grey box on a lawn
    if (d === 0 && b.h === UNMEASURED && Math.abs(signedArea(b.p)) < 25) continue
    pick.push({i, score: d / (1 + b.h / 18), n})
  }
  yield
  pick.sort((a, b) => a.score - b.score)
  yield
  const budget = x.lite ? WIDE_TRIS.lite : WIDE_TRIS.high
  // the buildings in WIDE_TILE squares, one mesh each: the lens's frustum drops the squares behind it and beside it (one
  // mesh for the whole ring was drawn whole from anywhere in the street, 60k triangles on a phone wherever he looked)
  const tiles = new Map<string, {pos: number[]; col: number[]; nor: number[]; wide: number[]}>()
  let tris = 0, count = 0, seen = 0
  const tmp = new THREE.Color()
  for (const {i, n} of pick) {
    if (++seen % 150 === 0) yield
    const b = c.buildings[i]!
    if (tris + 3 * n > budget) continue
    const p = b.p, area = signedArea(p), h = wideHeight(b.h, area), ccw = area > 0
    const base = palette[(i * 2654435761 >>> 0) % palette.length]!
    let tx = 0, tz = 0; for (let k = 0; k < n; k++) { tx += p[k * 2]!; tz += p[k * 2 + 1]! }
    // (a phone's alone: a desk keeps the one mesh it had)
    const tk = x.lite ? Math.floor(tx / n / WIDE_TILE) + ':' + Math.floor(tz / n / WIDE_TILE) : 'all'
    let tile = tiles.get(tk); if (!tile) { tile = {pos: [], col: [], nor: [], wide: []}; tiles.set(tk, tile) }
    const {pos, col, nor, wide} = tile
    // walls: one quad per edge, a little darker at the foot (the street's shade)
    for (let k = 0; k < n; k++) {
      const a = ccw ? k : (k + 1) % n, e = ccw ? (k + 1) % n : k
      const ax = p[a * 2]!, az = p[a * 2 + 1]!, ex = p[e * 2]!, ez = p[e * 2 + 1]!
      pos.push(ax, -0.3, az, ax, h, az, ex, -0.3, ez, ex, -0.3, ez, ax, h, az, ex, h, ez) // (down to the earth past the yard)
      tmp.copy(base).multiplyScalar(0.74); const [r0, g0, b0] = [tmp.r, tmp.g, tmp.b]
      tmp.copy(base).multiplyScalar(0.95); const [r1, g1, b1] = [tmp.r, tmp.g, tmp.b]
      col.push(r0, g0, b0, r1, g1, b1, r0, g0, b0, r0, g0, b0, r1, g1, b1, r1, g1, b1)
      // the wall's own flat normal (what computeVertexNormals gave this non-indexed quad, without its long pass at the end)
      const L = Math.hypot(ez - az, ex - ax) || 1, nx = (ez - az) / L, nz = -(ex - ax) / L
      for (let v = 0; v < 6; v++) nor.push(nx, 0, nz)
      // the wall's own metres: how far along it, its length, its height (FRONT draws its floors and windows by them)
      wide.push(0, L, h, 0, L, h, L, L, h, L, L, h, 0, L, h, L, L, h)
    }
    // the flat roof
    const v2 = Array.from({length: n}, (_, k) => new THREE.Vector2(p[k * 2]!, p[k * 2 + 1]!))
    const tri = THREE.ShapeUtils.triangulateShape(v2, [])
    tmp.copy(base).multiplyScalar(0.9)
    for (const t of tri) {
      for (const k of up(p, t[0]!, t[1]!, t[2]!)) { pos.push(p[k * 2]!, h, p[k * 2 + 1]!); col.push(tmp.r, tmp.g, tmp.b); nor.push(0, 1, 0); wide.push(0, 0, 0) }
    }
    tris += 2 * n + tri.length; count++
  }
  yield
  const meshes: THREE.Mesh[] = []
  for (const {pos, col, nor, wide} of tiles.values()) {
    if (!pos.length) continue
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('wide', new THREE.Float32BufferAttribute(wide, 3))
    if (x.lite) g.computeBoundingSphere()
    const m = new THREE.Mesh(g, frontMaterial())
    // on a phone, far past the street, never in its wet road's mirror (rush-render/look/detail.ts noMirrorList; the stage holds it back)
    m.name = 'wide-city'; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; if (x.lite) m.userData.noMirror = true; meshes.push(m)
  }
  yield

  // the ground round them: the parks, the sand, the small water, then the roads over them (flat, a hair above the earth),
  // never inside the district (its own streets and green are there: a 10 m mask of what it covers, grown one cell)
  const M = new Set<number>(), cell = (px: number, pz: number) => (Math.floor(px / 10) + 4096) * 8192 + Math.floor(pz / 10) + 4096
  for (const s of x.district.streets) for (let i = 0; i + 1 < s.p.length; i++) {
    const a = s.p[i]!, b = s.p[i + 1]!, k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4))
    for (let t = 0; t <= k; t++) M.add(cell(a.x + (b.x - a.x) * t / k, a.z + (b.z - a.z) * t / k))
  }
  for (const b of x.district.buildings) for (const q of b.p) M.add(cell(q.x, q.z))
  yield
  const inD = (px: number, pz: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (M.has(cell(px + i * 10, pz + j * 10))) return true; return false }
  const gp: number[] = [], gc: number[] = []
  // the earth itself out to the reach, under the district's own yard (which stops 200 m past its bounds)
  { const e = new THREE.Color(athensCity(x.district.club) ? '#aaa395' : '#b3aca0'), X0 = B.x0 - R - 100, X1 = B.x1 + R + 100, Z0 = B.z0 - R - 100, Z1 = B.z1 + R + 100, y = -0.3
    gp.push(X0, y, Z0, X0, y, Z1, X1, y, Z0, X1, y, Z0, X0, y, Z1, X1, y, Z1); for (let k = 0; k < 6; k++) gc.push(e.r, e.g, e.b) }
  function* flat(list: readonly Float32Array[], hex: string, y: number, sinks = false) {
    const k = new THREE.Color(x.banned(hex) ? '#8a8a84' : hex)
    let seen = 0
    for (const p of list) {
      if (++seen % 300 === 0) yield
      const n = p.length / 2; if (n < 3) continue
      let near = false; for (let i = 0; i < n && !near; i++) near = off(p[i * 2]!, p[i * 2 + 1]!) <= R
      if (!near) continue
      // the open sea lies a little lower, under the district's own sea (−0.05) where the two meet
      const yy = Math.abs(signedArea(p)) > 250_000 ? -0.15 : y
      { let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2]!; cz += p[i * 2 + 1]! } if (inD(cx / n, cz / n)) continue }
      const tri = THREE.ShapeUtils.triangulateShape(Array.from({length: n}, (_, i) => new THREE.Vector2(p[i * 2]!, p[i * 2 + 1]!)), [])
      // a green that runs on under the district's streets lies below its paving: only what is past the yard is seen (the
      // hill's polygon showed as a bare green floor along Leoforos's own walls)
      const under = sinks && tri.some(t => { const [a, b, c2] = t as [number, number, number], ax = p[a * 2]!, az = p[a * 2 + 1]!, ux = p[b * 2]! - ax, uz = p[b * 2 + 1]! - az, vx = p[c2 * 2]! - ax, vz = p[c2 * 2 + 1]! - az, n = Math.min(60, Math.ceil(Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz)) / 12))
        for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) if (inD(ax + (ux * i + vx * j) / n, az + (uz * i + vz * j) / n)) return true
        return false })
      for (const t of tri) for (const i of up(p, t[0]!, t[1]!, t[2]!)) { gp.push(p[i * 2]!, under ? Math.min(yy, -0.14) : yy, p[i * 2 + 1]!); gc.push(k.r, k.g, k.b) }
    }
  }
  yield* flat(c.green, PARK, 0.02, true); yield* flat(c.sand, SAND, 0.02); yield* flat(c.water, WATER, 0.025)
  const rk = new THREE.Color(ROAD)
  let roadsSeen = 0
  for (const r of c.roads) {
    if (++roadsSeen % 800 === 0) yield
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
    if (x.lite) { m.userData.noMirror = true; m.geometry.computeBoundingSphere() }
    m.name = 'wide-ground'; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; meshes.push(m)
    ground = gp.length / 9
  }
  // both at once, at the very end: a half-built city is never in the scene; hidden ones wait off the camera's layer
  for (const m of meshes) { m.updateMatrix(); if (x.hidden) m.layers.disable(0); x.group.add(m) }
  return {meshes, buildings: count, triangles: tris, ground}
}
