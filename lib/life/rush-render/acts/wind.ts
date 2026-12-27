/**
 * LIFE · the acts in the street — LONGER THAN YOU, drawn (`lib/life/hood/acts3d/wind.ts`). The hall of the flat with its door
 * open on a matchday: tiles, the coat pegs, the little table with the radio, and in the doorway the light, and the street all
 * going one way. Between the boy and his father hangs the scarf, and it is the scoreboard too: the more of it is round him,
 * the less of it hangs. It is one cloth of one length from the first frame to the last, laid anew every frame from the body as
 * it really stands: from the end on his chest, round his shoulders under the chin, and down in a belly to his father's fists.
 */
import * as THREE from 'three'
import type {ArenaFrame} from '@/lib/life/hood/acts3d/types'
import {BOY, REST, TABLE, type WindScene} from '@/lib/life/hood/acts3d/wind'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), x3 = new THREE.Vector3(), c3 = new THREE.Color()
const HALL = {low: '#6f8f86', high: '#d9c3a6', tileA: '#b8a58d', tileB: '#7d6a5a', top: '#c4ab90', door: '#3f6a60'} as const
/** the cloth: its whole length and breadth, metres; how much of it lies on his chest; how it is cut into points and bars */
const LONG = 2.72, WIDE = 0.105, TAIL = 0.3, THICK = 0.011, N = 170, DS = LONG / N, BAR = 6, FRINGE = 5

export function drawWind(o: PictureKit): ActPicture {
  const {bench, keep} = o, {film, group, mk, built, more, clear, sent, glows, shades, cues} = bench, root = group('acts3d-wind')
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.room[as] ?? 1).getHexString()
  const shape = (g: THREE.BufferGeometry, x: number, y: number, z: number, paint: string, as: Finish) => film.part(g.translate(x, y, z), say(paint, as), as)
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, paint: string, as: Finish) => shape(new THREE.BoxGeometry(w, h, d), x, y, z, paint, as)
  const rod = (r: number, h: number, x: number, y: number, z: number, paint: string, as: Finish, r2 = r, n = 14) => shape(new THREE.CylinderGeometry(r2, r, h, n), x, y, z, paint, as)
  const day = (g: THREE.BufferGeometry, paint: string, as: Finish) => film.part(g, '#' + toned(c3, as, paint, GAIN.day[as] ?? 1).getHexString(), as)
  const lit = (g: THREE.BufferGeometry, color: string, name: string) => { const m = o.basic({color, transparent: false}); m.depthWrite = true; const x = mk(keep(g), m, name, root); x.castShadow = false; return x }

  /* ─── the hall ─── */
  const W = 1.55, D = {x: 0.02, w: 1.02, h: 2.12, z: -1.7}, L = D.x - D.w / 2, R = D.x + D.w / 2, H = 2.9
  const side = (x: number) => [box(0.1, 1.12, 6, x, 0.56, 1.3, HALL.low, 'plaster'), box(0.1, H - 1.12, 6, x, 1.12 + (H - 1.12) / 2, 1.3, HALL.high, 'plaster'), box(0.12, 0.035, 6, x, 1.13, 1.3, TOWN.wood, 'wood')]
  const back = (x0: number, x1: number, y0: number, y1: number, c: string) => box(x1 - x0, y1 - y0, 0.14, (x0 + x1) / 2, (y0 + y1) / 2, D.z, c, 'plaster')
  const tiles = Array.from({length: 11 * 17}, (_, i) => { const x = i % 11, z = Math.floor(i / 11); return box(0.276, 0.02, 0.276, -1.4 + x * 0.28, -0.012 + 0.0015 * wob(i), -1.52 + z * 0.28, (x + z) % 2 ? HALL.tileA : HALL.tileB, 'pave') })
  mk(built(box(2 * W, 0.08, 6, 0, -0.062, 1.3, TOWN.dark, 'pave'), ...tiles), film.stone, 'floor', root)
  mk(built(...side(-W), ...side(W), back(-W, L, 0, 1.12, HALL.low), back(-W, L, 1.12, H, HALL.high), back(R, W, 0, 1.12, HALL.low), back(R, W, 1.12, H, HALL.high), back(L, R, D.h, H, HALL.high), box(2 * W, 0.08, 6, 0, H, 1.3, HALL.top, 'plaster')), film.stone, 'walls', root)
  // the door frame, and the leaf of it swung in against the wall: two panels, a letter slot, a brass handle
  const leaf = [box(0.05, D.h - 0.03, D.w - 0.05, R + 0.04, D.h / 2, D.z + 0.6, HALL.door, 'plaster'), ...[0.56, 1.5].map(y => box(0.014, 0.62, 0.62, R + 0.01, y, D.z + 0.6, '#35594f', 'plaster')), box(0.02, 0.05, 0.24, R + 0.005, 1.03, D.z + 0.6, TOWN.steel, 'steel'), rod(0.016, 0.11, R - 0.01, 1.06, D.z + 1.02, '#a58a5e', 'steel')]
  mk(built(box(0.09, D.h + 0.05, 0.2, L - 0.02, D.h / 2, D.z, TOWN.paper, 'plaster'), box(0.09, D.h + 0.05, 0.2, R + 0.02, D.h / 2, D.z, TOWN.paper, 'plaster'), box(D.w + 0.12, 0.09, 0.2, D.x, D.h + 0.02, D.z, TOWN.paper, 'plaster'), box(D.w, 0.03, 0.26, D.x, 0.005, D.z, TOWN.pave, 'concrete'), ...leaf,
    box(0.82, 0.012, 0.46, D.x, 0.008, D.z + 0.45, '#5d4a3a', 'cloth'),
    // the pegs: his father's coat, a cap over it, a bag for the bread
    box(0.8, 0.09, 0.025, -1.07, 1.62, D.z + 0.09, TOWN.wood, 'wood'), ...[-1.35, -1.07, -0.8].map(x => rod(0.011, 0.07, x, 1.6, D.z + 0.13, '#a58a5e', 'steel')),
    ...((x: number) => [shape(new THREE.CylinderGeometry(0.075, 0.185, 0.74, 22, 4).scale(1, 1, 0.4), x, 1.2, D.z + 0.15, '#54504c', 'cloth'), shape(new THREE.SphereGeometry(0.12, 18, 10).scale(1.05, 0.5, 0.5), x, 1.55, D.z + 0.15, '#54504c', 'cloth'), ...[-1, 1].map(k => shape(new THREE.CapsuleGeometry(0.042, 0.52, 5, 12).rotateZ(k * 0.13), x + k * 0.15, 1.24, D.z + 0.17, '#4b4744', 'cloth')), box(0.016, 0.7, 0.012, x, 1.18, D.z + 0.232, '#3c3936', 'cloth')])(-0.86),
    shape(new THREE.CapsuleGeometry(0.1, 0.22, 5, 12).scale(1, 1, 0.35), -1.33, 1.3, D.z + 0.15, '#8a6f58', 'cloth'),
    // the shoe rack that is a crate, two pairs in it
    box(0.62, 0.24, 0.3, -1.12, 0.13, D.z + 0.28, TOWN.wood, 'wood'), ...[-1.3, -1.16, -1.02, -0.92].map((x, i) => shape(new THREE.CapsuleGeometry(0.036, 0.13, 4, 10).rotateX(Math.PI / 2), x, 0.29, D.z + 0.3, i < 2 ? '#3b2f28' : '#d8d3c6', 'dark'))), film.paint, 'door', root)
  // the little table and the set on it, its dial lit
  const T = TABLE, tx = -T.u
  mk(built(box(0.44, 0.03, 0.34, tx, T.y, T.v, TOWN.wood, 'wood'), ...[[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.13], [0.18, 0.13]].map(([x, z]) => box(0.03, T.y, 0.03, tx + x!, T.y / 2, T.v + z!, TOWN.wood, 'wood')),
    box(0.32, 0.19, 0.11, tx, T.y + 0.11, T.v, '#6b4229', 'door'), box(0.17, 0.12, 0.008, tx - 0.055, T.y + 0.095, T.v + 0.06, '#2c2723', 'cloth'), ...[0.07, 0.12].map((x, i) => shape(new THREE.CylinderGeometry(0.02 - 0.006 * i, 0.02 - 0.006 * i, 0.02, 18).rotateX(Math.PI / 2), tx + x, T.y + 0.07, T.v + 0.065, '#b8ad98', 'steel')), rod(0.003, 0.42, tx + 0.13, T.y + 0.4, T.v - 0.03, TOWN.steel, 'steel')), film.paint, 'table', root)
  const dial = lit(new THREE.PlaneGeometry(0.27, 0.026).translate(tx, T.y + 0.182, T.v + 0.0575), '#e7b98c', 'dial')

  /* ─── the street in the doorway: the pavement, the houses over the road in the low sun, washing, a flag from a window ─── */
  const far: THREE.BufferGeometry[] = [day(new THREE.BoxGeometry(12, 0.06, 2.6).translate(0, -0.05, -3.1), TOWN.pave, 'pave'), day(new THREE.BoxGeometry(12, 0.04, 6).translate(0, -0.1, -7.3), TOWN.track, 'pave')]
  for (let i = 0; i < 5; i++) { const x = -4.4 + i * 2.2, h = 3.4 + 1.3 * wob(i + 3), c = ['#c9a583', '#d8c2a0', '#b98a70', '#cdb594', '#c39a7c'][i]!
    far.push(day(new THREE.BoxGeometry(2.16, h, 0.6).translate(x, h / 2, -10.3), c, 'plaster')); for (const [wx, wy] of [[-0.5, 1.9], [0.5, 1.9], [-0.5, 3.1], [0.5, 3.1]] as const) if (wy < h - 0.5) far.push(day(new THREE.BoxGeometry(0.5, 0.75, 0.05).translate(x + wx, wy, -9.98), TOWN.pane, 'pane'), day(new THREE.BoxGeometry(0.62, 0.05, 0.12).translate(x + wx, wy - 0.42, -9.95), TOWN.paper, 'concrete'))
    far.push(day(new THREE.BoxGeometry(0.8, 1.5, 0.05).translate(x, 0.75, -9.98), i % 2 ? TOWN.door : TOWN.wood, 'door')) }
  far.push(day(new THREE.BoxGeometry(0.62, 0.9, 0.02).translate(0.02, 2.35, -9.85), o.cA, 'cloth'), day(new THREE.BoxGeometry(0.2, 0.9, 0.024).translate(0.02, 2.35, -9.85), o.cB, 'cloth'))
  mk(built(...far), film.paint, 'street', root)
  const sky = lit((() => { const g = new THREE.PlaneGeometry(16, 9, 1, 4), n = g.getAttribute('position'), col: number[] = []; for (let i = 0; i < n.count; i++) { c3.set('#e2b48f').lerp(new THREE.Color('#9fb4c4'), Math.min(1, Math.max(0, (n.getY(i) + 1) / 4))); col.push(c3.r, c3.g, c3.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g.translate(0, 4, -11.5) })(), '#ffffff', 'sky')
  ;(sky.material as THREE.MeshBasicMaterial).vertexColors = true
  const beam = glows(5, root, 'door-light'), under = shades(6, root, 'feet'), /* which way he turns, chalked on the tiles round his feet till he has found it */ turnG = keep(new THREE.BufferGeometry()), turnM = o.basic({color: o.chalk, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0}), sound = cues(3, root, 'sound')

  // (a ring open behind him, and a head on the end of it that points to his father)
  { const v: number[] = [], ix: number[] = [], r0 = 0.27, r1 = 0.31, a0 = -2.3, a1 = 0.85, n = 40; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, k = Math.min(1, i / 14); for (const r of [r1 - (r1 - r0) * k, r1]) v.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3) }
    const b = v.length / 3; for (const [r, a] of [[0.215, a1], [0.365, a1], [0.29, a1 + 0.36]] as const) v.push(Math.sin(a) * r, 0, Math.cos(a) * r); ix.push(b, b + 1, b + 2); turnG.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); turnG.setIndex(ix); turnG.computeVertexNormals() }
  const turnA = mk(turnG, turnM, 'turn', root); turnA.position.set(-BOY.u, 0.012, BOY.v); turnA.castShadow = false; turnA.visible = false

  /* ─── the scarf: four corners at every point, one bar after another in the club's two colours, a fringe at both ends ─── */
  const V = (N + 1) * 8, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), uv = new Float32Array(V * 2), idx: number[] = []
  // its bars are knitted, so they end on a line: one picture of the whole length of it. The lamp of the hall hangs close to him,
  // and what is laid under it is painted under it, or a club's red goes orange
  const TW = 16, TH = 2048, knit = new Uint8Array(TW * TH * 4), bars = [o.cA, o.cB].map(c => { const q = new THREE.Color(c), top = Math.max(q.r, q.g, q.b), low = Math.min(q.r, q.g, q.b), white = low / Math.max(top, 1e-3) > 0.6; return white ? new THREE.Color(0.36, 0.385, 0.42) : new THREE.Color(...[q.r, q.g, q.b].map((v, i) => (v > top * 0.5 ? v * 0.4 : i === 2 ? top * 0.07 : v * 0.03)) as [number, number, number]) })
  for (let y = 0; y < TH; y++) { const c = bars[Math.floor((y / TH) * (N / BAR)) % 2]!, row = 0.9 + 0.1 * Math.abs(Math.sin((y / TH) * N * 2.1)); for (let x = 0; x < TW; x++) { const q = (y * TW + x) * 4, rib = row * (0.84 + 0.16 * Math.abs(Math.sin(((x + 0.5) / TW) * Math.PI * 5))); c3.copy(c).multiplyScalar(rib).convertLinearToSRGB(); knit[q] = c3.r * 255; knit[q + 1] = c3.g * 255; knit[q + 2] = c3.b * 255; knit[q + 3] = 255 } }
  const wove = keep(new THREE.DataTexture(knit, TW, TH, THREE.RGBAFormat)); wove.colorSpace = THREE.SRGBColorSpace; wove.magFilter = THREE.LinearFilter; wove.minFilter = THREE.LinearMipmapLinearFilter; wove.generateMipmaps = true; wove.anisotropy = 4; wove.needsUpdate = true
  for (let i = 0; i <= N; i++) for (let k = 0; k < 8; k++) { uv[(i * 8 + k) * 2] = k === 1 || k === 3 || k > 5 ? 1 : 0; uv[(i * 8 + k) * 2 + 1] = i / N }
  for (let i = 0; i < N; i++) { const a = i * 8, b = a + 8
    idx.push(a, b, a + 1, b, b + 1, a + 1, /* the back */ a + 2, a + 3, b + 2, b + 2, a + 3, b + 3, /* the edges */ a + 4, a + 5, b + 4, b + 4, a + 5, b + 5, a + 6, b + 6, a + 7, b + 6, b + 7, a + 7) }
  const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx)
  const wool = keep(new THREE.MeshStandardMaterial({map: wove, roughness: 0.96, metalness: 0, side: THREE.DoubleSide})), scarf = mk(geo, wool, 'scarf', root); scarf.frustumCulled = false; scarf.castShadow = true
  // the fringe: a comb of threads at each end, laid where the end lies
  const comb = keep(new THREE.BufferGeometry()), CP = new Float32Array(2 * FRINGE * 4 * 3), CN = new Float32Array(CP.length).fill(0), ci: number[] = []; for (let k = 0; k < 2 * FRINGE; k++) { const q = k * 4; ci.push(...(k < FRINGE ? [q, q + 1, q + 2, q + 2, q + 1, q + 3] : [q, q + 2, q + 1, q + 2, q + 3, q + 1])) }
  for (let i = 2; i < CN.length; i += 3) CN[i] = 1
  comb.setAttribute('position', new THREE.BufferAttribute(CP, 3).setUsage(THREE.DynamicDrawUsage)); comb.setAttribute('normal', new THREE.BufferAttribute(CN, 3)); comb.setIndex(ci)
  const threads = mk(comb, keep(new THREE.MeshStandardMaterial({color: bars[1]!, roughness: 1, side: THREE.DoubleSide})), 'fringe', root); threads.frustumCulled = false

  const P = Array.from({length: N + 1}, () => new THREE.Vector3()), F = Array.from({length: N + 1}, () => new THREE.Vector3())
  const neck = new THREE.Vector3(), fist = new THREE.Vector3(), exitP = new THREE.Vector3(), end = new THREE.Vector3(), mid = new THREE.Vector3(), t3 = new THREE.Vector3(), n3 = new THREE.Vector3(), w3 = new THREE.Vector3(), seen = new THREE.Vector3()
  /** how long a hanging cloth is between two points, for how deep it hangs */
  const hung = (d: number, sag: number): number => { let L = 0; for (let i = 1; i <= 16; i++) { const k0 = (i - 1) / 16, k1 = i / 16; L += Math.hypot(d / 16, 4 * sag * (k1 * (1 - k1) - k0 * (1 - k0))) } return L }
  /** how far his chest and his shoulders stand out from the middle of him, at an angle off his front */
  const bodyAt = (off: number): number => 0.088 + 0.088 * Math.abs(Math.sin(off))
  /** `face`: the way his body really looks this frame (x and z of it), so the cloth is on him and not on where he should be */
  const lay = (s: WindScene, at: THREE.Vector3, face: {x: number; z: number}, hand: THREE.Vector3): void => {
    // angles run as his own turn does: from the lens (+z) toward +x… (u is −x, so his yaw toward −u is toward +x)
    const psi = Math.atan2(face.x, face.z), y0 = at.y, lie = -0.42, tuck = s.tuck, rad = (turn: number) => 0.086 + 0.013 * turn
    // the end his father holds, seen from the boy: the side it leaves him at
    end.copy(hand); const dx = end.x - at.x, dz = end.z - at.z, d = Math.max(0.16, Math.hypot(dx, dz)), to = Math.atan2(dx, dz)
    // it was thrown over his shoulders before he took a step: from his chest, behind his neck, and off at his father's side; every turn
    // lays one more (his body is drawn a little behind the rules or before them: the whole laps are the rules', the rest is his own)
    let rest = psi + lie - to; rest = Math.atan2(Math.sin(rest), Math.cos(rest))
    const want = s.yaw + REST + lie - to0(to) + Math.PI * 2, arc = Math.max(0.5, rest + Math.round((want - rest) / (Math.PI * 2)) * Math.PI * 2)
    const beta = Math.acos(Math.min(0.98, rad(2) / d)) * (1 - tuck), front = Math.max(0.4, arc - beta), first = psi + lie
    const spot = (i: number, ang: number, r: number, y: number, up: number) => { P[i]!.set(at.x + Math.sin(ang) * r, y, at.z + Math.cos(ang) * r); F[i]!.set(Math.sin(ang), up, Math.cos(ang)).normalize() }
    // 1 · the end on his chest: straight down his shirt, and over his shoulder in one round corner (a cloth has no other way to turn)
    const CORNER = 0.11, SWING = 0.95, nTail = Math.round(TAIL / DS); let i = 0
    for (; i <= nTail; i++) { const down = (1 - i / nTail) * TAIL; P[i]!.set(at.x + Math.sin(first) * 0.128 + Math.sin(psi) * 0.012, y0 - CORNER - down, at.z + Math.cos(first) * 0.128 + Math.cos(psi) * 0.012); F[i]!.set(Math.sin(psi) + Math.sin(first), 0.16, Math.cos(psi) + Math.cos(first)).normalize() }
    // 2 · round him: each lap a cloth's thickness outside the last and a little lower, its lower edge out on his shoulders
    const nLap = Math.min(N - nTail - 12, Math.round((front * (0.026 + (rad(0) + rad(front / 6.28)) / 2)) / DS + 0.05 / DS))
    for (let j = 1; j <= nLap; j++, i++) { const go = (front * j) / nLap, a = first - go, turn = go / (Math.PI * 2), c = Math.max(0, 1 - go / SWING), on = 1 - Math.min(1, go / SWING)
      spot(i, a, rad(turn) + 0.03 * Math.abs(Math.sin(a - psi)) + (0.128 - rad(0)) * on * on, y0 - 0.006 - 0.015 * turn + 0.006 * Math.sin(a * 5 + turn * 3) - 0.02 * Math.cos(a - psi) + 0.016 * Math.abs(Math.sin(a - psi)) - (CORNER - 0.02) * c * c, 0.44 - 0.26 * c) }
    // 3 · off him over the shoulder, and what is left of it: a belly between him and the fists, as deep as there is cloth
    const from = i - 1, nEnd = N - from, a1 = first - front, rs = Math.max(bodyAt(to - psi) + 0.03, rad(front / 6.28) + 0.02); exitP.set(at.x + Math.sin(to) * rs, y0 - 0.06, at.z + Math.cos(to) * rs).lerp(t3.copy(P[from]!).add(w3.set(Math.sin(a1) * 0.03, 0.004, Math.cos(a1) * 0.03)), tuck)
    mid.copy(end).sub(exitP); const over = P[from]!.distanceTo(exitP), nOver = Math.max(1, Math.round((over * 1.02) / DS)), flat = mid.length(), spare = Math.max(DS * 6, (nEnd - nOver) * DS)
    const past = Math.min(0.2, spare * 0.25) * (1 - tuck) + Math.max(0.05, spare - flat * 1.04) * tuck, run = Math.max(0.02, spare - past); let lo = 0, hi = 1.6; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (hung(flat, m) < run) lo = m; else hi = m }
    const sag = Math.min(lo, Math.max(0.05, Math.min(exitP.y, end.y) - 0.05)), nRun = Math.max(4, Math.round((nEnd - nOver) * (run / spare)))
    // its good side is turned to the room all the way down and up again
    seen.set(0.12 * (1 - tuck) + Math.sin(psi) * tuck, 0.3 - 0.14 * tuck, 0.95 * (1 - tuck) + Math.cos(psi) * tuck).normalize()
    for (let j = 1; j <= nEnd && i <= N; j++, i++) { const v = P[i]!, f = F[i]!
      if (j <= nOver) { const k = j / nOver; v.lerpVectors(P[from]!, exitP, k); v.y += 0.014 * Math.sin(Math.PI * k) * (1 - tuck); f.set(Math.sin(a1), 0.4 + 0.5 * Math.sin(Math.PI * k), Math.cos(a1)).lerp(seen, 0.5 * k).normalize(); continue }
      const q = j - nOver
      if (q <= nRun) { const k = q / nRun, bell = 4 * k * (1 - k); v.copy(exitP).addScaledVector(mid, k); v.y -= sag * bell * (1 - tuck); v.x += Math.sin(psi) * 0.02 * bell * tuck; v.z += Math.cos(psi) * 0.02 * bell * tuck; f.set(Math.sin(a1), 0.4, Math.cos(a1)).lerp(seen, Math.min(1, 0.5 + k * 3)).normalize() }
      else { const g = (q - nRun) * DS; v.copy(end); v.y -= g; v.x += 0.012 * Math.sin(g * 9) * (1 - tuck); v.z += 0.028 * (1 - tuck); f.copy(seen) } }
    // no corner in a cloth is sharp: the places where one piece meets the next are eased
    for (let e = 0; e < 5; e++) for (const [c, w] of [[nTail, 9], [from, 8], [Math.min(N - 2, from + nOver), 9], [Math.min(N - 2, from + nOver + nRun), 4]] as const) for (let k = Math.max(1, c - w); k <= Math.min(N - 1, c + w); k++) { P[k]!.lerp(t3.addVectors(P[k - 1]!, P[k + 1]!).multiplyScalar(0.5), 0.5); F[k]!.lerp(t3.addVectors(F[k - 1]!, F[k + 1]!).multiplyScalar(0.5), 0.6).normalize() }
    // laid: the points are joined, each with a face, a breadth and a thickness of its own (the breadth follows from where it goes and where it looks, so it never twists)
    for (let k = 0; k <= N; k++) { const p = P[k]!, a = P[Math.max(0, k - 1)]!, b = P[Math.min(N, k + 1)]!; t3.subVectors(b, a); if (t3.lengthSq() < 1e-10) t3.set(0, 1, 0); t3.normalize(); n3.copy(F[k]!).addScaledVector(t3, -F[k]!.dot(t3)); if (n3.lengthSq() < 1e-6) n3.copy(F[k]!); n3.normalize(); w3.crossVectors(t3, n3).normalize()
      const q = k * 8, h = WIDE / 2, th = THICK / 2; const put = (m: number, sw: number, sn: number, nx: THREE.Vector3, nsg: number) => { const z = (q + m) * 3; pos[z] = p.x + w3.x * h * sw + n3.x * th * sn; pos[z + 1] = p.y + w3.y * h * sw + n3.y * th * sn; pos[z + 2] = p.z + w3.z * h * sw + n3.z * th * sn; nor[z] = nx.x * nsg; nor[z + 1] = nx.y * nsg; nor[z + 2] = nx.z * nsg }
      put(0, -1, 1, n3, 1); put(1, 1, 1, n3, 1); put(2, -1, -1, n3, -1); put(3, 1, -1, n3, -1); put(4, -1, 1, w3, -1); put(5, -1, -1, w3, -1); put(6, 1, 1, w3, 1); put(7, 1, -1, w3, 1)
      if (k === 0 || k === N) for (let f = 0; f < FRINGE; f++) { const c = -1 + (2 * (f + 0.5)) / FRINGE, z = ((k ? FRINGE : 0) + f) * 12, dr = k ? 1 : -1; for (let m = 0; m < 4; m++) { const sw = c + (m % 2 ? 0.13 : -0.13), dn = m > 1 ? 0.045 + 0.012 * wob(f + k) : 0; CP[z + m * 3] = p.x + w3.x * h * sw + t3.x * dr * dn * 0.4; CP[z + m * 3 + 1] = p.y + w3.y * h * sw - dn; CP[z + m * 3 + 2] = p.z + w3.z * h * sw + t3.z * dr * dn * 0.4 } } }
    geo.attributes.position!.needsUpdate = true; geo.attributes.normal!.needsUpdate = true; comb.attributes.position!.needsUpdate = true
  }
  /** the way from the boy to the fists, as the rules' own angles count it (never jumping a lap as they move) */
  const to0 = (to: number): number => (to < -1 ? to + Math.PI * 2 : to)
  // (out of his hand it drops toward the boy, and is caught again lower down)
  const hand3 = (s: WindScene, v: THREE.Vector3) => v.set(-s.hand.u - 0.1 * (1 - s.held), s.hand.y - 0.36 * (1 - s.held), s.hand.v + 0.04 * (1 - s.held))
  return {
    group: root,
    draw(f: ArenaFrame) {
      const s = f.scene; if (s.k !== 'wind') return
      const t = f.still ? 0 : f.t; clear(beam, under, sound)
      // the low sun comes in at the door and lies along the tiles; it warms as the hour comes
      more(beam, {u: -D.x, y: 1.1, v: D.z + 0.12}, [1.5, 2.5, 1], 0, 0, '#ffc79c', 0.13 + 0.07 * s.came); more(beam, {u: -D.x, y: 0.7, v: -0.6}, [2.2, 1.7, 1], 0, 0, '#f0a878', 0.12); more(beam, {u: T.u, y: T.y + 0.18, v: T.v + 0.09}, [0.62, 0.36, 1], 0, 0, '#f0b98a', 0.34); sent(beam)
      ;(dial.material as THREE.MeshBasicMaterial).color.set('#f0c294').multiplyScalar(0.8 + 0.25 * s.came)
      // the noise of the ground, out of the set: more of it the nearer the hour
      const n = s.came > 0.5 ? 3 : s.came > 0.25 ? 2 : 1; for (let i = 0; i < n; i++) { const k = f.still ? (i + 1) / 4 : (t * 0.6 + i / n) % 1; more(sound, {u: T.u, y: T.y + 0.12, v: T.v + 0.1}, 0.1 + 0.26 * k, 0, 0, o.chalk, 0.55 * Math.sin(Math.PI * k)) } sent(sound)
      turnM.opacity = 0.85 * s.hint; turnA.visible = s.hint > 0.01; turnA.rotation.y = f.still ? 0 : 0.22 * Math.sin(t * 2.6)
      for (const a of [f.hero, ...f.cast]) more(under, {u: a.at.u, y: 0.006, v: a.at.v}, 0.6); sent(under)
      lay(s, neck.set(-BOY.u, 0.9, BOY.v), {x: Math.sin(REST + s.yaw), z: Math.cos(REST + s.yaw)}, hand3(s, fist))
    },
    // on him as he really stands, and in the fist that really holds it
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene; if (s.k !== 'wind') return
      if (!grip('hero', 'n', a3, x3)) return
      x3.add(a3); root.worldToLocal(a3); root.worldToLocal(x3); x3.sub(a3); neck.copy(a3)
      hand3(s, fist); if (s.held > 0.5 && s.tuck < 0.5 && grip('dad', 'r', b3, t3)) { root.worldToLocal(b3); fist.lerp(b3, s.held) }
      lay(s, neck, {x: x3.x, z: x3.z}, fist)
    },
  }
}
