/**
 * LIFE · the open world — THE ALLEY, built (the hybrid trial: `docs/life/hybrid-trial.md`, plan `hood/places/alley.ts`).
 *
 * Two halves in one light:
 *  - FAR AND MID GROUND: the owner's picture (cleaned, its upper storey and parapet built from its own rows; the sky keyed
 *    out so the street's own sky stands behind it) thrown from one projector matched to the picture's camera onto the two
 *    house fronts (with their doorways cut in as real recesses, the stair and the steps as proxies the picture lands on)
 *    and onto a card that closes the alley 45 m in. ONE draw. Unlit: the picture carries its own light; the day grades
 *    it with the other painted backdrops (look/daylight.ts finds it by its `uFog` / `uGrade` uniforms).
 *  - NEAR GROUND: real 3D in the picture's materials. The paving everywhere he walks (rectified from the picture's
 *    nearest paving, mirrored so it has no seam), the courtyard's side walls and the alley's two walls (a storey of the
 *    right-hand house, cut square-on), the alley's balconies, railings and washing, the goal and its ball, the crates,
 *    the potted olive, a washing line across the courtyard. Ambient occlusion is baked into vertex colours (the feet of
 *    the walls, under every object), the picture's sun (high, from behind the viewer's left) is the key light's side.
 *
 * Textures arrive after the street is up (ImageBitmapLoader: decoded off the main thread); until then the near ground is
 * its plain colours and the projected half is not drawn. Nothing here allocates per frame.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {ALLEY, ALLEY_CAM, ALLEY_END, ALLEY_PLATE, DOOR_RECESS, NEAR, plateH, type AlleyPlan} from '@/lib/life/hood/places/alley'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type AlleyCtx = {scene: THREE.Scene; plan: AlleyPlan; lite: boolean; keep: Keep; /** the floor material registry (wet, day) the street's grounds go through */ ground: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial}
export type AlleyDress = {/** QA probe */ probe(): {ready: boolean; plate: boolean; calls: number; texMB: number}; dispose(): void}

/** value noise on a hashed lattice (no pattern repeats over a courtyard) */
const hash = (i: number, j: number) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h) }
function vnoise(x: number, y: number): number { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
/** the paving under the street's sun, matched to the picture's paving (measured: the court's frame was L .39 against the picture's .32) */
const FLOOR_TONE = '#a39a8e'
/** a narrow alley's plaster lights itself: the sun off the opposite wall and the paving (the picture's shaded walls are never black) */
const BOUNCE = '#a29482'

export function dressAlley(c: AlleyCtx): AlleyDress {
  const {plan, keep} = c
  const root = new THREE.Group(); root.name = 'alley'; c.scene.add(root)
  // the alley frame → world: forward (a) is −x, right (s) is −z
  const W = (s: number, y: number, a: number) => new THREE.Vector3(plan.x0 - a, y, plan.z0 - s)
  /** a quad from four alley-frame corners (counter-clockwise seen from its front), uv given per corner */
  const quad = (p: [number, number, number][], uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]], ao: number[] = [1, 1, 1, 1]) => {
    const g = new THREE.BufferGeometry(), v = p.map(([s, y, a]) => W(s, y, a))
    g.setAttribute('position', new THREE.Float32BufferAttribute([v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!].flatMap(q => [q.x, q.y, q.z]), 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([uv[0]!, uv[1]!, uv[2]!, uv[0]!, uv[2]!, uv[3]!].flat(), 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute([ao[0]!, ao[1]!, ao[2]!, ao[0]!, ao[2]!, ao[3]!].flatMap(k => [k, k, k]), 3))
    g.computeVertexNormals(); return g
  }
  /** a wall in the plane s = const facing ±s, or a = const facing −a, tiled in metres */
  const tileUV = (u0: number, u1: number, v0: number, v1: number, su: number, sv: number): [number, number][] => [[u0 / su, v0 / sv], [u1 / su, v0 / sv], [u1 / su, v1 / sv], [u0 / su, v1 / sv]]

  /* ───────── the projected half ───────── */
  const k = ALLEY_PLATE.w / ALLEY_CAM.srcW
  const projU = {
    uMap: {value: null as THREE.Texture | null}, uEye: {value: W(0, ALLEY_CAM.eye, 0)},
    uCam: {value: new THREE.Vector4(ALLEY_CAM.f * k, ALLEY_CAM.cx * k, (ALLEY_CAM.cy + ALLEY_CAM.ext) * k, 0)}, uSize: {value: new THREE.Vector2(ALLEY_PLATE.w, plateH())},
    // the painted backdrops' convention (look/daylight.ts): the haze's colour and a grade the hour multiplies
    uFog: {value: new THREE.Color('#c9d2dc')}, uGrade: {value: new THREE.Vector3(0.97, 0.97, 0.97)}, uHaze: {value: 0.0035},
  }
  const projM = keep(new THREE.ShaderMaterial({
    uniforms: projU, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    // the alley frame: a = −(x − eye.x), s = −(z − eye.z); the picture's pixel (x right, y down), its top row first.
    // The street's grade and tone curve flatten a photograph: a gentle S gives it back its contrast (measured .144 against .184)
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uEye, uFog, uGrade; uniform vec4 uCam; uniform vec2 uSize; uniform float uHaze; varying vec3 vW;
      void main(){ vec3 d = vW - uEye; float a = -d.x, s = -d.z; if (a < .05) discard;
        vec2 px = vec2(uCam.y + uCam.x * s / a, uCam.z - uCam.x * d.y / a);
        vec4 t = texture2D(uMap, clamp(vec2(px.x / uSize.x, 1. - px.y / uSize.y), vec2(.0005), vec2(.9995)));
        if (t.a < .5) discard;
        vec3 c = t.rgb * uGrade; c = max(.18 * pow(c / .18, vec3(1.12)), 0.); float h = 1. - exp(-uHaze * max(a - 10., 0.)); gl_FragColor = vec4(mix(c, uFog, h * .5), 1.); }`,
  }))
  const proj: THREE.BufferGeometry[] = []
  const {front: F, mouth: [m0, m1], height: H} = ALLEY, CH = ALLEY.courtHalf
  // the left front, its doorway cut out: left of the door, right of it, over it
  const dl = NEAR.doorL, dr = NEAR.doorR
  const front = (s0: number, s1: number, y0: number, y1: number) => proj.push(quad([[s1, y0, F], [s0, y0, F], [s0, y1, F], [s1, y1, F]]))
  front(-CH, dl.s0, 0, H); front(dl.s1, m0, 0, H); front(dl.s0, dl.s1, dl.top, H); front(dl.s0, dl.s1, 0, dl.sill)
  front(m1, dr.s0, 0, H); front(dr.s1, CH, 0, H); front(dr.s0, dr.s1, dr.top, H)
  // the card that closes the alley, its sky keyed out
  proj.push(quad([[m1, 0, ALLEY_END], [m0, 0, ALLEY_END], [m0, 40, ALLEY_END], [m1, 40, ALLEY_END]]))
  const projMesh = new THREE.Mesh(keep(mergeGeometries(proj.map(g => { g.deleteAttribute('color'); g.deleteAttribute('uv'); return g }))!), projM)
  projMesh.name = 'alley-plate'; projMesh.visible = false; projMesh.frustumCulled = true; root.add(projMesh)

  /* ───────── the near ground ───────── */
  // the paving: the courtyard and the alley's floor, 2 m to the tile, mirrored; occlusion at the feet of every wall and thing
  const blobs: {s: number; a: number; r: number; k: number}[] = [
    {s: (NEAR.goal.s0 + NEAR.goal.s1) / 2, a: 9.1, r: 1.5, k: 0.25}, {s: -7.15, a: 9.1, r: 0.7, k: 0.35}, {s: -8.1, a: 9.1, r: 0.9, k: 0.4},
    {s: -1.7, a: 9.95, r: 0.9, k: 0.4}, {s: 7.6, a: 9.15, r: 1.1, k: 0.35}, {s: NEAR.ball.s, a: NEAR.ball.a, r: 0.25, k: 0.4},
  ]
  const aoAt = (s: number, a: number) => {
    let o = 1
    const wall = (d: number, r = 0.9, kk = 0.38) => { if (d < r) o *= 1 - kk * (1 - d / r) ** 1.6 }
    if (a < ALLEY.jog) wall(ALLEY.street - Math.abs(s)); else if (a < F) { wall(F - a); wall(CH - Math.abs(s)); if (Math.abs(s) > ALLEY.street) wall(a - ALLEY.jog) } else { wall(s - m0, 0.7); wall(m1 - s, 0.7) }
    // the trees' shade the picture lays over its paving: soft leaf-shaped dapple over the courtyard, none in the alley
    if (a < F) { const n = vnoise(s / 0.9, a / 0.9) * 0.62 + vnoise(s / 0.33 + 17, a / 0.33 + 5) * 0.38, cover = vnoise(s / 4 + 40, a / 4 + 9)
      o *= 1 - 0.3 * Math.min(1, Math.max(0, (cover - 0.45) * 2.5)) * Math.min(1, Math.max(0, (n - 0.42) * 4)) }
    for (const b of blobs) { const d = Math.hypot(s - b.s, a - b.a); if (d < b.r) o *= 1 - b.k * (1 - d / b.r) ** 1.4 }
    return o
  }
  const plane = (s0: number, s1: number, a0: number, a1: number, ns: number, na: number) => {
    const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []
    for (let j = 0; j <= na; j++) for (let i = 0; i <= ns; i++) { const s = s0 + (s1 - s0) * i / ns, a = a0 + (a1 - a0) * j / na, p = W(s, 0.025, a); pos.push(p.x, p.y, p.z); uv.push(s / 2, a / 2); const o = aoAt(s, a); col.push(o, o, o) }
    for (let j = 0; j < na; j++) for (let i = 0; i < ns; i++) { const q = j * (ns + 1) + i; idx.push(q, q + ns + 1, q + 1, q + 1, q + ns + 1, q + ns + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
    // (laid in the alley frame, whose turn to world space mirrors it: every near surface is two-sided)
    return g.toNonIndexed()
  }
  // the near ground's stone: the right door's three steps out into the courtyard, and the stair rising in each doorway
  const stone: THREE.BufferGeometry[] = []
  const block = (s0: number, s1: number, y0: number, y1: number, a0: number, a1: number, k = 0.9) => { const t = (u0: number, u1: number, v0: number, v1: number) => tileUV(u0, u1, v0, v1, 2, 2), kk = [k, k, k, k]
    stone.push(quad([[s1, y1, a0], [s0, y1, a0], [s0, y1, a1], [s1, y1, a1]], t(s0, s1, a0, a1), kk), quad([[s1, y0, a0], [s0, y0, a0], [s0, y1, a0], [s1, y1, a0]], t(s0, s1, y0, y1), kk.map(v => v * 0.82)),
      quad([[s0, y0, a0], [s0, y0, a1], [s0, y1, a1], [s0, y1, a0]], t(a0, a1, y0, y1), kk.map(v => v * 0.75)), quad([[s1, y0, a1], [s1, y0, a0], [s1, y1, a0], [s1, y1, a1]], t(a0, a1, y0, y1), kk.map(v => v * 0.75))) }
  { const st = NEAR.stepsR; for (let i = 0; i < 3; i++) block(st.s0, st.s1, 0, st.h * (i + 1) / 3, st.a0 + (st.a1 - st.a0) * i / 3, F) }
  for (const d of [NEAR.doorL, NEAR.doorR]) for (let i = 0; i < 6; i++) block(d.s0 + 0.02, d.s1 - 0.02, 0, d.sill + 0.17 * (i + 1), F + 0.1 + i * 0.27, F + DOOR_RECESS, 0.42 - i * 0.04)
  const floorM = keep(c.ground(new THREE.MeshStandardMaterial({color: '#bdb1a0', vertexColors: true, roughness: 0.92, side: THREE.DoubleSide})))
  const floor = new THREE.Mesh(keep(mergeGeometries([plane(-ALLEY.street, ALLEY.street, ALLEY.neck, ALLEY.jog, 56, 40), plane(-CH, CH, ALLEY.jog, F, 70, 32), plane(m0, m1, F, ALLEY_END, 4, 40), ...stone])!), floorM)
  floor.name = 'alley-floor'; floor.receiveShadow = true; root.add(floor)

  // the walls: the courtyard's two sides and the alley's two, a storey of house front to the tile (3.8 m × 3.3 m)
  const TW = 3.8, TH = 3.3, foot = (): number[] => [0.68, 0.68, 1, 1]
  const walls: THREE.BufferGeometry[] = []
  const wallS = (s: number, a0: number, a1: number, h: number, faceRight: boolean) => {
    // faceRight: the wall's face looks toward +s
    const p: [number, number, number][] = faceRight ? [[s, 0, a1], [s, 0, a0], [s, h, a0], [s, h, a1]] : [[s, 0, a0], [s, 0, a1], [s, h, a1], [s, h, a0]]
    const u0 = faceRight ? -a1 : a0, u1 = faceRight ? -a0 : a1
    for (let y = 0; y < h; y += TH) { const y1 = Math.min(h, y + TH), pp = p.map(([ss, yy, aa]) => [ss, yy === 0 ? y : y1, aa] as [number, number, number])
      walls.push(quad(pp, tileUV(u0 + s * 1.7, u1 + s * 1.7, 0, y1 - y, TW, TH), y === 0 ? foot() : [1, 1, 1, 1])) }
  }
  // the neck (the side street's own width, its rows' fronts) and the jog where the courtyard widens; then the courtyard's sides
  const SW = ALLEY.street, J = ALLEY.jog
  wallS(-SW, ALLEY.neck, J, H, true); wallS(SW, ALLEY.neck, J, H, false); wallS(-CH, J, F, H, true); wallS(CH, J, F, H, false)
  for (const sd of [-1, 1]) { const s0 = sd * SW, s1 = sd * CH
    for (let y = 0; y < H; y += TH) { const y1 = Math.min(H, y + TH); walls.push(quad([[s0, y, J], [s1, y, J], [s1, y1, J], [s0, y1, J]], tileUV(0, CH - SW, 0, y1 - y, TW, TH), y === 0 ? foot() : [1, 1, 1, 1])) } }
  wallS(m0, F, 45, H + 2.1, true); wallS(m1, F, 45, H + 2.1, false)
  // the doorways cut into the fronts: jambs, head and back wall in the plaster, in the dark of a stairwell
  for (const d of [NEAR.doorL, NEAR.doorR]) { const b = F + DOOR_RECESS, dk = [0.4, 0.4, 0.3, 0.3], t = (u: number, v: number) => tileUV(0, u, 0, v, TW, TH)
    walls.push(quad([[d.s0, 0, F], [d.s0, 0, b], [d.s0, d.top, b], [d.s0, d.top, F]], t(DOOR_RECESS, d.top), dk), quad([[d.s1, 0, b], [d.s1, 0, F], [d.s1, d.top, F], [d.s1, d.top, b]], t(DOOR_RECESS, d.top), dk))
    walls.push(quad([[d.s1, d.top, F], [d.s0, d.top, F], [d.s0, d.top, b], [d.s1, d.top, b]], t(d.s1 - d.s0, DOOR_RECESS), [0.3, 0.3, 0.2, 0.2]), quad([[d.s1, 0, b], [d.s0, 0, b], [d.s0, d.top + 1, b], [d.s1, d.top + 1, b]], t(d.s1 - d.s0, d.top), [0.2, 0.2, 0.16, 0.16])) }
  const wallM = keep(new THREE.MeshStandardMaterial({color: '#cfc4b3', vertexColors: true, roughness: 0.95, side: THREE.DoubleSide}))
  const wallMesh = new THREE.Mesh(keep(mergeGeometries(walls)!), wallM); wallMesh.name = 'alley-walls'; wallMesh.receiveShadow = true; wallMesh.castShadow = false; root.add(wallMesh)

  // the things, one mesh of plain colours (the goal's frame, the ball, the pots, the slabs and pipes of the alley's balconies)
  const solids: THREE.BufferGeometry[] = []
  const colour = (g: THREE.BufferGeometry, hex: string, ao = 1) => { const n = g.index ? g.toNonIndexed() : g, cc = new THREE.Color(hex).multiplyScalar(ao), arr = new Float32Array(n.attributes.position!.count * 3); for (let i = 0; i < arr.length; i += 3) arr.set([cc.r, cc.g, cc.b], i); n.setAttribute('color', new THREE.BufferAttribute(arr, 3)); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position!.count * 2), 2)); return n }
  const at = (g: THREE.BufferGeometry, s: number, y: number, a: number, yaw = 0) => { const p = W(s, y, a); return g.rotateY(yaw).translate(p.x, p.y, p.z) }
  /** a box by its corners in the alley frame */
  const boxL = (s0: number, s1: number, y0: number, y1: number, a0: number, a1: number) => { const p = W(Math.min(s0, s1), y0, Math.min(a0, a1)), q = W(Math.max(s0, s1), y1, Math.max(a0, a1)); return new THREE.BoxGeometry(Math.abs(q.x - p.x), y1 - y0, Math.abs(q.z - p.z)).translate((p.x + q.x) / 2, (y0 + y1) / 2, (p.z + q.z) / 2) }
  /** a rod from one alley-frame point to another */
  const rod = (p: [number, number, number], q: [number, number, number], r: number) => { const A = W(...p), B = W(...q), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = A.add(B).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z) }
  const rust = '#5e3a2e', terracotta = '#9a5a3e', slab = '#a89c8a', pipe = '#4a4440'
  // the goal: two posts, the bar, the back frame
  { const g = NEAR.goal, h = g.h, r = 0.035
    for (const s of [g.s0, g.s1]) solids.push(colour(rod([s, 0, g.a0], [s, h, g.a0], r), rust), colour(rod([s, h, g.a0], [s, h * 0.3, g.a1], r), rust), colour(rod([s, h * 0.3, g.a1], [s, 0.03, g.a1], r), rust), colour(rod([s, 0.03, g.a0], [s, 0.03, g.a1], r), rust))
    solids.push(colour(rod([g.s0, h, g.a0], [g.s1, h, g.a0], r), rust), colour(rod([g.s0, h * 0.3, g.a1], [g.s1, h * 0.3, g.a1], r), rust), colour(rod([g.s0, 0.03, g.a1], [g.s1, 0.03, g.a1], r), rust)) }
  solids.push(colour(at(new THREE.IcosahedronGeometry(NEAR.ball.r, 1), NEAR.ball.s, NEAR.ball.r + 0.02, NEAR.ball.a), '#d9d3c6'))
  // the olive's pot and an old barrel beside it
  solids.push(colour(at(new THREE.CylinderGeometry(0.34, 0.26, 0.62, 12).translate(0, 0.31, 0), -7.95, 0, 9.1), terracotta), colour(at(new THREE.CylinderGeometry(0.035, 0.05, 1.1, 5).translate(0, 1.0, 0), -7.95, 0, 9.1), '#5a4636'))
  solids.push(colour(at(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 12).translate(0, 0.31, 0), -8.5, 0, 9.3), '#6b6258', 0.85))
  solids.push(colour(boxL(-1.44, -1.06, 0, 0.38, 9.8, 10.2), '#3d5068'))
  // the alley: balcony slabs on both walls, an air conditioner, pipes down the walls, a door in each wall
  const balconies: [number, number, number, number][] = [[-1, 12.2, 15.8, 3.05], [-1, 24, 27.5, 3.05], [-1, 18, 21.6, 6.25], [1, 14.5, 18.4, 3.05], [1, 27, 31, 6.25], [1, 33, 36.5, 3.05]]
  for (const [side, a0, a1, y] of balconies) { const s = side < 0 ? m0 : m1; solids.push(colour(boxL(s, s - side * 0.85, y - 0.08, y + 0.08, a0, a1), slab, 0.9)) }
  solids.push(colour(boxL(m0, m0 + 0.42, 2.35, 2.85, 10.8, 11.6), '#b9b4aa'))
  for (const [s, a] of [[m0 + 0.06, 10.4], [m1 - 0.06, 12.3], [m0 + 0.06, 22.6], [m1 - 0.06, 29.4]] as const) solids.push(colour(boxL(s - 0.035, s + 0.035, 0, H, a - 0.035, a + 0.035), pipe))
  for (const [s, a] of [[m0 + 0.02, 13.6], [m1 - 0.02, 20.8], [m0 + 0.02, 30.2]] as const) solids.push(colour(boxL(s - 0.02, s + 0.02, 0, 2.15, a - 0.5, a + 0.5), '#2a2624'))
  // the washing lines across the alley and across the courtyard (a wire is a thin dark box)
  const lines: [number, number, number, number, number][] = [[m0, m1, 15, 15.4, 4.7], [m0, m1, 22.8, 22.6, 5.3], [m0, m1, 32.5, 33, 4.5], [-CH, CH, 6.6, 6.9, 3.7]]
  for (const [s0, s1, a0, a1, y] of lines) solids.push(colour(rod([s0, y, a0], [s1, y, a1], 0.008), '#2f2c2a'))
  const solidM = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85}))
  const solidMesh = new THREE.Mesh(keep(mergeGeometries(solids)!), solidM); solidMesh.name = 'alley-things'; solidMesh.castShadow = true; solidMesh.receiveShadow = true; root.add(solidMesh)

  // what wears the picture's own cloth, wood and leaves: one atlas (alley-props), one draw
  const P = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0 / 1024, 1 - y1 / 512], [x1 / 1024, 1 - y1 / 512], [x1 / 1024, 1 - y0 / 512], [x0 / 1024, 1 - y0 / 512]]
  const atlas: THREE.BufferGeometry[] = []
  const boxAtlas = (s0: number, s1: number, a0: number, a1: number, y0: number, y1: number, uv: [number, number][]) => {
    atlas.push(quad([[s1, y0, a0], [s0, y0, a0], [s0, y1, a0], [s1, y1, a0]], uv), quad([[s0, y0, a1], [s1, y0, a1], [s1, y1, a1], [s0, y1, a1]], uv), quad([[s0, y0, a0], [s0, y0, a1], [s0, y1, a1], [s0, y1, a0]], uv), quad([[s1, y0, a1], [s1, y0, a0], [s1, y1, a0], [s1, y1, a1]], uv), quad([[s1, y1, a0], [s0, y1, a0], [s0, y1, a1], [s1, y1, a1]], uv)) }
  const crate = P(0, 0, 256, 256)
  boxAtlas(NEAR.crates.s0, NEAR.crates.s1, NEAR.crates.a0, NEAR.crates.a1, 0, NEAR.crates.h, crate)
  boxAtlas(NEAR.mouthCrates.s0, NEAR.mouthCrates.s0 + 0.7, NEAR.mouthCrates.a0, NEAR.mouthCrates.a1, 0, 0.39, crate)
  boxAtlas(NEAR.mouthCrates.s0 + 0.04, NEAR.mouthCrates.s0 + 0.66, NEAR.mouthCrates.a0 + 0.03, NEAR.mouthCrates.a1 - 0.03, 0.39, NEAR.mouthCrates.h, crate)
  // the cloths on the lines (each a cut from the picture's own washing), hanging; the railings on the balconies
  const cloth = (s: number, a: number, y: number, w: number, h: number, yaw: number, slot: number) => { const x = 256 + (slot % 4) * 128, yy = Math.floor(slot / 4) * 128
    const g = new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0).rotateY(yaw), p = W(s, y, a); g.translate(p.x, p.y, p.z); const uv = P(x + 4, yy + 4, x + 124, yy + 124), a2 = g.attributes.uv!
    a2.setXY(0, uv[3]![0], uv[3]![1]); a2.setXY(1, uv[2]![0], uv[2]![1]); a2.setXY(2, uv[0]![0], uv[0]![1]); a2.setXY(3, uv[1]![0], uv[1]![1])
    const n = g.toNonIndexed(); n.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position!.count * 3).fill(1), 3)); atlas.push(n) }
  for (const [s0, s1, a0, a1, y] of lines) { const n = Math.max(3, Math.round(Math.abs(s1 - s0) / 1.4)), yaw = Math.atan2(s1 - s0, -(a1 - a0))
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if ((i * 7 + Math.round(a0)) % 5 === 4) continue; cloth(s0 + (s1 - s0) * t, a0 + (a1 - a0) * t, y, 0.55 + ((i * 3) % 4) * 0.08, 0.6 + ((i * 5) % 3) * 0.12, yaw, (i + Math.round(a0)) % 8) } }
  for (const [side, a0, a1, y] of balconies) { const s = (side < 0 ? m0 : m1) - side * 0.85
    atlas.push(quad(side < 0 ? [[s, y, a0], [s, y, a1], [s, y + 1.0, a1], [s, y + 1.0, a0]] : [[s, y, a1], [s, y, a0], [s, y + 1.0, a0], [s, y + 1.0, a1]], P(768, 0, 1024, 256).map(([u, v], i) => [u + (i === 1 || i === 2 ? (a1 - a0 - 1) * 0.25 / 4 : 0), v] as [number, number]))) }
  // the olive's crown and the alley's potted plants: clumps of the picture's own leaves
  const leaves = (s: number, y: number, a: number, r: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const t = seed * 13.1 + i * 2.39, g = new THREE.IcosahedronGeometry(r * (0.6 + 0.4 * ((i * 7) % 5) / 4), 0), p = W(s + Math.cos(t) * r * 0.7, y + (i % 3) * r * 0.45, a + Math.sin(t) * r * 0.6); g.translate(p.x, p.y, p.z)
    const nn = g.toNonIndexed(), uv = nn.attributes.uv!; for (let q = 0; q < uv.count; q++) uv.setXY(q, 0.02 + 0.46 * ((q * 0.37 + i * 0.13) % 1), 0.02 + 0.44 * ((q * 0.61 + i * 0.29) % 1)); nn.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(nn.attributes.position!.count * 3).fill(0.92), 3)); atlas.push(nn) } }
  leaves(-7.95, 1.5, 9.05, 0.55, 7, 1)
  for (const [s, a, seed] of [[m0 + 0.35, 17.5, 2], [m1 - 0.35, 25.2, 3], [m0 + 0.35, 34, 4], [m1 - 0.3, 39, 5]] as const) leaves(s, 0.75, a, 0.38, 4, seed)
  const atlasM = keep(new THREE.MeshStandardMaterial({color: '#e8e2d8', vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false}))
  const atlasMesh = new THREE.Mesh(keep(mergeGeometries(atlas)!), atlasM); atlasMesh.name = 'alley-cloth'; atlasMesh.castShadow = true; atlasMesh.receiveShadow = true; root.add(atlasMesh)
  // the alley's pots, under their leaves
  { const pots = [[m0 + 0.35, 17.5], [m1 - 0.35, 25.2], [m0 + 0.35, 34], [m1 - 0.3, 39]] as const; const g = mergeGeometries(pots.map(([s, a]) => colour(at(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 10).translate(0, 0.25, 0), s, 0, a), terracotta)))!; solidMesh.geometry.dispose(); solidMesh.geometry = keep(mergeGeometries([...solids, g])!) }

  // the goal's net: a fine dark mesh on the back and the top, its own small texture
  const netTex = keep((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d')!; x.strokeStyle = '#2a2724'; x.lineWidth = 2
    for (let i = 0; i <= 128; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 3, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i + 2); x.stroke() }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t })())
  { const g = NEAR.goal, h = g.h
    const back = quad([[g.s1, 0, g.a1], [g.s0, 0, g.a1], [g.s0, h * 0.3, g.a1], [g.s1, h * 0.3, g.a1]], tileUV(0, g.s1 - g.s0, 0, h * 0.3, 0.18, 0.18))
    const slope = quad([[g.s1, h, g.a0], [g.s0, h, g.a0], [g.s0, h * 0.3, g.a1], [g.s1, h * 0.3, g.a1]], tileUV(0, g.s1 - g.s0, 0, 1.0, 0.18, 0.18))
    const sides = [g.s0, g.s1].map(s => quad([[s, 0, g.a0], [s, 0, g.a1], [s, h * 0.3, g.a1], [s, h, g.a0]], tileUV(0, g.a1 - g.a0, 0, h, 0.18, 0.18)))
    const net = new THREE.Mesh(keep(mergeGeometries([back, slope, ...sides])!), keep(new THREE.MeshStandardMaterial({map: netTex, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, roughness: 0.9, color: '#bdb5aa'})))
    net.name = 'alley-net'; net.castShadow = true; root.add(net) }

  /* ───────── the pictures, off the main thread ───────── */
  const loaded: THREE.Texture[] = []
  let ready = 0, gone = false
  const load = (src: string, onTex: (t: THREE.Texture) => void) => {
    const l = new THREE.ImageBitmapLoader(); l.setOptions({imageOrientation: 'flipY', premultiplyAlpha: 'none'})
    l.load(src, bmp => { if (gone) { (bmp as ImageBitmap).close?.(); return } const t = new THREE.Texture(bmp as unknown as HTMLImageElement); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = c.lite ? 2 : 4; t.needsUpdate = true; loaded.push(keep(t)); onTex(t); ready++ }, undefined, () => { ready++ })
  }
  load(ALLEY_PLATE.src, t => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; projU.uMap.value = t; projMesh.visible = true })
  load(ALLEY_PLATE.floor, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; floorM.map = t; floorM.color.set(FLOOR_TONE); floorM.needsUpdate = true })
  load(ALLEY_PLATE.wall, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; wallM.map = t; wallM.color.set('#f2ebe0'); wallM.emissiveMap = t; wallM.emissive.set(BOUNCE); wallM.needsUpdate = true })
  load(ALLEY_PLATE.props, t => { atlasM.map = t; atlasM.color.set('#ffffff'); atlasM.needsUpdate = true })

  const texMB = () => loaded.reduce((t, x) => { const im = x.image as {width?: number; height?: number} | null; return t + (im?.width ?? 0) * (im?.height ?? 0) * 4 * 1.333 / 1048576 }, 0) + 128 * 128 * 4 * 1.333 / 1048576
  return {
    probe: () => ({ready: ready >= 4, plate: projMesh.visible, calls: root.children.length, texMB: Math.round(texMB() * 10) / 10}),
    dispose: () => { gone = true; c.scene.remove(root) },
  }
}
