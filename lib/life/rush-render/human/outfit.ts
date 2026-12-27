/**
 * LIFE · an OUTFIT sewn on a body (lib/life/wardrobe/types.ts): the pieces that are things and not cloth of the top. They
 * are cut to whoever wears them: his trunk, his arms, his legs and his head are measured in his bind pose, and every strap,
 * apron and scarf is laid on that measure, then bound to his own bones. All the pieces of one person are ONE mesh with its
 * colours on its points, so a drummer with his harness, sticks and wrapped wrists costs the street one draw.
 *
 * `measure` reads the body, `sewPieces` cuts the pieces, `sleeve` and `leg` cover a bare arm or bare a covered leg.
 */
import * as THREE from 'three'
import type {Outfit, PieceId} from '../../wardrobe/types'
import {armAt, type Frame} from './coat'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const PI = Math.PI, BINS = 24, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

/** a radial measure: at each height, how far the cloth stands from the middle in every direction */
export class Hull {
  readonly rows: Float32Array[]; readonly y0: number; readonly dy: number
  constructor(pts: readonly THREE.Vector3[], readonly cx: number, readonly cz: (y: number) => number, y0: number, y1: number, n: number) {
    this.y0 = y0; this.dy = (y1 - y0) / n; this.rows = Array.from({length: n + 1}, () => new Float32Array(BINS))
    for (const p of pts) { const r = Math.round((p.y - y0) / this.dy); if (r < 0 || r > n) continue; const dx = p.x - cx, dz = p.z - cz(p.y), b = ((Math.round(Math.atan2(dx, dz) / (Math.PI * 2) * BINS) % BINS) + BINS) % BINS, R = this.rows[r]!; R[b] = Math.max(R[b]!, Math.hypot(dx, dz)) }
    for (const R of this.rows) { const f = [...R]; if (!f.some(Boolean)) continue; for (let i = 0; i < BINS; i++) if (!f[i]) { let a = 1; while (!f[(i + a) % BINS]) a++; let b = 1; while (!f[(i - b + BINS * 2) % BINS]) b++; R[i] = (f[(i + a) % BINS]! * b + f[(i - b + BINS * 2) % BINS]! * a) / (a + b) } }
    let last: Float32Array | null = null
    for (const R of this.rows) if (R.some(Boolean)) last = R; else if (last) R.set(last)
    last = null; for (const R of [...this.rows].reverse()) if (R.some(Boolean)) last = R; else if (last) R.set(last)
    // cloth spans the hollows: each direction takes a share of its neighbours
    for (const R of this.rows) { const f = [...R]; for (let i = 0; i < BINS; i++) R[i] = Math.max(f[i]! * 0.9, (f[i]! * 2 + f[(i + 1) % BINS]! + f[(i + BINS - 1) % BINS]!) / 4) }
  }
  r(y: number, th: number): number {
    const q = clamp((y - this.y0) / this.dy, 0, this.rows.length - 1.001), i = Math.floor(q), f = q - i, a = ((th / (Math.PI * 2) * BINS) % BINS + BINS) % BINS, j = Math.floor(a), g = a - j
    const at = (R: Float32Array) => R[j % BINS]! * (1 - g) + R[(j + 1) % BINS]! * g
    return at(this.rows[i]!) * (1 - f) + at(this.rows[i + 1]!) * f
  }
  /** the point on the cloth at a height and a direction (0 the front, + his left), `off` metres proud of it */
  at(y: number, th: number, off = 0, out = V(0, 0, 0)): THREE.Vector3 { const r = this.r(y, th) + off; return out.set(this.cx + Math.sin(th) * r, y, this.cz(y) + Math.cos(th) * r) }
}
export type Limb = {side: 1 | -1; a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; r: (t: number) => number; /** the same by the direction round the limb (0 the front, as `tube` turns) */ rd: (t: number, a: number) => number}
export type Body = {k: number; frame: Frame; trunk: Hull; head: Hull; /** the head without its hair */ face: Hull; crown: number; y: Record<'waist' | 'hip' | 'chest' | 'neck' | 'knee' | 'brow' | 'chin', number>; arms: Limb[]; legs: Limb[]; bones: string[]; rest: THREE.Matrix4[]; /** the points of what is on his trunk, and (for a shirt of its own) what each hangs on: a strap is pulled taut round them */ cloth: {pts: THREE.Vector3[]; bind: Bind[] | null}; /** how long his own sleeve is, 0 … 1 of the arm */ sleeve: number; skinUv: THREE.Vector2 | null; /** the body has whole legs of its own (a girl's, a grandmother's) */ bareLegs: boolean; /** his own trousers end at the knee: every cut on him is short */ short: boolean}

/** read a body in its bind pose. `bones`/`rest`: his skeleton in the body's own space */
export function measure(model: THREE.Object3D, k: number, bones: string[], rest: THREE.Matrix4[]): Body | null {
  const inv = model.matrixWorld.clone().invert(), at = (b: string) => { const i = bones.indexOf(b); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(rest[i]!) }
  const need = ['pelvis', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'].map(at); if (need.some(x => !x)) return null
  const [pel, chest, neck, head, uL, uR, lL, lR, hL, hR, tL, cL, fL, tR, cR, fR] = need as THREE.Vector3[]
  const flesh: THREE.Vector3[] = [], trunk: THREE.Vector3[] = [], hair: THREE.Vector3[] = [], face: THREE.Vector3[] = [], arm: THREE.Vector3[][] = [[], []], sleeve: number[] = [], leg: THREE.Vector3[][] = [[], []]
  const armAx = [hL!.clone().sub(uL!), hR!.clone().sub(uR!)].map(d => ({len: d.length(), ax: d.normalize()}))
  let skinUv: THREE.Vector2 | null = null, thigh = 0, shin = 0, legLow = Infinity, best = 9, topLow = Infinity, topHigh = -Infinity
  model.traverse(n => { const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return
    const nm = (m.material as THREE.Material).name, isTop = /^tint_(top|trim|inner)$/.test(nm), isLeg = /_clothes2?(_0)?$/.test(nm), isBody = m.name === 'Body', isFace = m.name === 'Head', isHair = m.name === 'Hair_hat' || m.name === 'Hair' && !model.getObjectByName('Hair_hat')
    if (!isTop && !isLeg && !isBody && !isFace && !isHair) return
    const sp = inv.clone().multiply(m.matrixWorld), P = m.geometry.getAttribute('position'), J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'), U = m.geometry.getAttribute('uv'), armB = m.skeleton.bones.map(b => /^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(b.name))
    const T = (m.material as THREE.MeshStandardMaterial).map
    for (let i = 0; i < P.count; i++) { const p = V(0, 0, 0); m.getVertexPosition(i, p); p.applyMatrix4(sp)
      if (isFace) { face.push(p); continue } if (isHair) { hair.push(p); continue }
      let w = 0; for (let q = 0; q < 4; q++) if (armB[J.getComponent(i, q)]) w += W.getComponent(i, q)
      if (w > 0.6) { const s = p.x >= 0 ? 0 : 1, o = s ? uR! : uL!, t = p.clone().sub(o).dot(armAx[s]!.ax) / armAx[s]!.len
        if (isTop) { sleeve.push(t); arm[s]!.push(p) } else if (isBody) { arm[s]!.push(p); const d = Math.abs(t - 0.75); if (s === 0 && U && d < best && T) { best = d; skinUv = new THREE.Vector2(U.getX(i), U.getY(i)) } } continue }
      if (isBody) { if (p.y > 0.45 * k && p.y < 0.75 * k) thigh++; if (p.y > 0.2 * k && p.y < 0.4 * k) shin++; if (p.y > 0.4 * k && p.y < pel!.y && w < 0.1) flesh.push(p); continue }
      if (isLeg) legLow = Math.min(legLow, p.y)
      if (isTop && w < 0.2) { topLow = Math.min(topLow, p.y); topHigh = Math.max(topHigh, p.y) }
      if (isTop || isLeg) { if (w < 0.35) trunk.push(p); if (isLeg && p.y < tL!.y - 0.1 * k) leg[p.x >= 0 ? 0 : 1]!.push(p) } } })
  if (trunk.length < 50 || !Number.isFinite(topLow)) return null
  const czP = pel!.z, czC = chest!.z, cz = (y: number) => czP + (czC - czP) * ss(pel!.y, chest!.y, y) + 0.01 * k
  if (thigh > 40) trunk.push(...flesh)
  const T = new Hull(trunk, 0, cz, 0.02 * k, neck!.y + 0.06 * k, 64)
  const crown = Math.max(...face.map(p => p.y)), hz = () => head!.z + 0.015 * k, heads = face.filter(p => p.y > head!.y - 0.09 * k)
  const H = new Hull([...heads, ...hair.filter(p => p.y > head!.y + 0.02 * k)], 0, hz, head!.y - 0.1 * k, crown + 0.05 * k, 26), Fc = new Hull(heads, 0, hz, head!.y - 0.1 * k, crown + 0.01, 26)
  const limb = (side: 1 | -1, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, pts: THREE.Vector3[], floor: number): Limb => {
    const N = 20, D = 12, RD = Array.from({length: D}, () => new Float32Array(N + 1)), R = new Float32Array(N + 1), L1 = b.distanceTo(a), L = L1 + c.distanceTo(b), d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(), q = V(0, 0, 0)
    for (const p of pts) { q.copy(p).sub(b); const low = q.dot(d2) > 0, o = low ? b : a, d = low ? d2 : d1; q.copy(p).sub(o); const s = q.dot(d), t = ((low ? L1 : 0) + s) / L; if (t < 0 || t > 1.02) continue; const i = Math.min(N, Math.round(t * N)); q.addScaledVector(d, -s); const rad = q.length(); R[i] = Math.max(R[i]!, rad)
      const ax = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), by = ax.clone().cross(d), b0 = ((Math.round(Math.atan2(q.dot(by), q.dot(ax)) / (PI * 2) * D) % D) + D) % D; RD[b0]![i] = Math.max(RD[b0]![i]!, rad) }
    let last = 0; for (let i = 0; i <= N; i++) if (R[i]) last = R[i]!; else R[i] = last
    last = 0; for (let i = N; i >= 0; i--) if (R[i]) last = R[i]!; else R[i] = last || floor
    // a direction nobody measured takes its neighbours', then the limb's; and each takes a share of what is above and below it
    for (let i = 0; i <= N; i++) { const f = RD.map(x => x[i]!); for (let j = 0; j < D; j++) if (!f[j]) RD[j]![i] = Math.max(f[(j + 1) % D]!, f[(j + D - 1) % D]!) || R[i]! }
    const rd = (t: number, an: number) => { const x = clamp(t, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), q2 = ((an / (PI * 2) * D) % D + D) % D, j = Math.floor(q2), g = q2 - j, at = (j2: number) => { const L2 = RD[j2 % D]!; return L2[i]! + (L2[i + 1]! - L2[i]!) * (x - i) }; return at(j) * (1 - g) + at(j + 1) * g }
    // the highest point of a ring jumps from ring to ring: a sleeve does not
    for (const x of RD) for (let n = 0; n < 2; n++) { const f = [...x]; for (let i = 1; i < N; i++) x[i] = (f[i - 1]! + 2 * f[i]! + f[i + 1]!) / 4 }
    return {side, a, b, c, rd, r: t => { const x = clamp(t, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)); return R[i]! + (R[i + 1]! - R[i]!) * (x - i) }}
  }
  const arms = [limb(1, uL!, lL!, hL!, arm[0]!, 0.03 * k), limb(-1, uR!, lR!, hR!, arm[1]!, 0.03 * k)], legs = [limb(1, tL!, cL!, fL!, leg[0]!, 0.05 * k), limb(-1, tR!, cR!, fR!, leg[1]!, 0.05 * k)]
  sleeve.sort((x, y) => x - y)
  return {k, bones, rest, bareLegs: thigh > 40 && shin > 20, short: legLow > 0.3 * k, trunk: T, cloth: {pts: trunk, bind: null}, head: H, face: Fc, crown, arms, legs, skinUv, sleeve: sleeve.length ? sleeve[Math.floor(sleeve.length * 0.98)]! : 0,
    frame: {k, hem: topLow, neck: Math.min(topHigh, neck!.y + 0.02 * k), cz: cz(chest!.y), lean: {y: chest!.y, by: Math.max(0, (neck!.z - chest!.z) / Math.max(0.05, neck!.y - chest!.y))}, arms: armAx.map((a, i) => ({p: i ? uR! : uL!, ax: a.ax, len: a.len, elbow: i ? lR! : lL!, hand: i ? hR! : hL!}))},
    y: {hip: pel!.y - 0.02 * k, waist: pel!.y + 0.1 * k, chest: chest!.y, neck: neck!.y, knee: cL!.y, brow: head!.y + (crown - head!.y) * 0.52, chin: head!.y - 0.045 * k}}
}

type Bind = [string, number][]
/** the points of every piece of one person, with their colours and their bones */
class Cutter {
  pos: number[] = []; nor: number[] = []; col: number[] = []; idx: number[] = []; si: number[] = []; sw: number[] = []; private c = new THREE.Color()
  constructor(readonly B: Body, readonly tone: (hex: string) => THREE.Color, readonly lite: boolean) {}
  private bind(w: Bind) { const l = w.filter(([, x]) => x > 0.001).slice(0, 4), s = l.reduce((a, [, x]) => a + x, 0) || 1; for (let i = 0; i < 4; i++) { const e = l[i]; this.si.push(e ? Math.max(0, this.B.bones.indexOf(e[0])) : 0); this.sw.push(e ? e[1] / s : 0) } }
  /** on the trunk: the bone of its height, and a skirt goes with the thighs */
  trunk = (p: THREE.Vector3): Bind => { const B = this.B, h = (b: string) => { const i = B.bones.indexOf(b); return i < 0 ? 0 : B.rest[i]!.elements[13]! }, y = p.y
    const hs = ['pelvis', 'spine_01', 'spine_02', 'spine_03'], ys = hs.map(h)
    if (y <= ys[0]!) { const d = ss(0.02 * B.k, 0.4 * B.k, ys[0]! - y), l = ss(-0.09 * B.k, 0.09 * B.k, p.x); return [['pelvis', 1 - d], ['thigh_l', d * l], ['thigh_r', d * (1 - l)]] }
    for (let i = 0; i < 3; i++) if (y < ys[i + 1]!) { const f = (y - ys[i]!) / (ys[i + 1]! - ys[i]!); return [[hs[i]!, 1 - f], [hs[i + 1]!, f]] }
    return [['spine_03', 1]] }
  only = (b: string) => (): Bind => [[b, 1]]
  /** on the shirt itself: what the nearest cloth hangs on, so it goes where the cloth goes when he bends */
  hung = (p: THREE.Vector3): Bind => { const {pts, bind} = this.B.cloth; if (!bind) return this.trunk(p); let at = 0, best = Infinity; for (let i = 0; i < pts.length; i++) { const e = pts[i]!.distanceToSquared(p); if (e < best) { best = e; at = i } } return bind[at]! }
  /** one panel over both thighs (an apron): it lifts with the knee that goes forward and never closes between the legs */
  panel = (p: THREE.Vector3): Bind => { const B = this.B, y0 = B.y.hip; if (p.y > y0) return this.trunk(p); const d = ss(0, 0.22 * B.k, y0 - p.y) * (0.45 + 0.5 * ss(0.02 * B.k, 0.13 * B.k, Math.abs(p.x))), l = ss(-0.1 * B.k, 0.1 * B.k, p.x); return [['pelvis', 1 - d], ['thigh_l', d * l], ['thigh_r', d * (1 - l)]] }
  /** a sheet laid by a function of (u, v), both sides of it, `thick` metres deep when it is a thing */
  sheet(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3, hex: string | ((u: number, v: number) => string), bind: (p: THREE.Vector3) => Bind = this.trunk) {
    if (this.lite) { nu = Math.max(2, Math.ceil(nu * 0.6)); nv = Math.max(1, Math.ceil(nv * 0.6)) }
    const o = this.pos.length / 3, P: THREE.Vector3[] = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv).clone(); P.push(p); this.pos.push(p.x, p.y, p.z); this.c.copy(this.tone(typeof hex === 'string' ? hex : hex((i + .001) / nu, (j + .001) / nv))); this.col.push(this.c.r, this.c.g, this.c.b); this.bind(bind(p)) }
    const N = P.map(() => V(0, 0, 0)), a = V(0, 0, 0), b = V(0, 0, 0), at = (i: number, j: number) => P[j * (nu + 1) + i]!, i0 = this.idx.length
    // which way is out: a ring from the middle of itself, a flat piece from the middle of him (the light's own shadow asks it)
    const cu = at(0, 0).distanceTo(at(nu, 0)) < 1e-4 && at(0, nv).distanceTo(at(nu, nv)) < 1e-4 && nu > 4, cv = nv > 3 && at(0, 0).distanceTo(at(0, nv)) < 1e-4, m = V(0, 0, 0)
    const mid = (i: number, j: number) => { m.set(0, 0, 0); if (cv) { for (let q = 0; q < nv; q++) m.add(at(i, q)); return m.divideScalar(nv) } if (cu) { for (let q = 0; q < nu; q++) m.add(at(q, j)); return m.divideScalar(nu) } const p = at(i, j); return m.set(0, p.y, this.B.trunk.cz(p.y)) }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, r = q + 1, s = q + nu + 1, t = s + 1; for (const [x, y, z] of [[q, s, r], [r, s, t]] as const) { this.idx.push(o + x, o + y, o + z); a.copy(P[y]!).sub(P[x]!); b.copy(P[z]!).sub(P[x]!); a.cross(b); N[x]!.add(a); N[y]!.add(a); N[z]!.add(a) } }
    let way = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) way += N[j * (nu + 1) + i]!.dot(a.copy(at(i, j)).sub(mid(i, j)))
    if (way < 0) { for (const n of N) n.negate(); for (let i = i0; i < this.idx.length; i += 3) { const x = this.idx[i]!; this.idx[i] = this.idx[i + 1]!; this.idx[i + 1] = x } }
    // a closed ring meets itself: its first and last columns share a normal
    if (P[0]!.distanceTo(P[nu]!) < 1e-4) for (let j = 0; j <= nv; j++) { const x = N[j * (nu + 1)]!, y = N[j * (nu + 1) + nu]!; x.add(y); y.copy(x) }
    for (const n of N) { n.normalize(); this.nor.push(n.x, n.y, n.z) }
  }
  /** a solid thing, placed and given to one bone */
  solid(g: THREE.BufferGeometry, m: THREE.Matrix4, hex: string, bind: Bind) {
    const o = this.pos.length / 3, G = g.index ? g : g, P = G.getAttribute('position'), Q = G.getAttribute('normal'), p = V(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(m); this.c.copy(this.tone(hex))
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); this.pos.push(p.x, p.y, p.z); p.fromBufferAttribute(Q, i).applyMatrix3(nm).normalize(); this.nor.push(p.x, p.y, p.z); this.col.push(this.c.r, this.c.g, this.c.b); this.bind(bind) }
    if (G.index) for (let i = 0; i < G.index.count; i++) this.idx.push(o + G.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(o + i)
    g.dispose()
  }
  /** a strap or a cord through points, flat on the body: `w` wide, its face away from the middle of him */
  strap(pts: THREE.Vector3[], w: number, hex: string, bind = this.trunk, closed = false) {
    const c = new THREE.CatmullRomCurve3(pts, closed), n = Math.max(6, Math.round(pts.length * 2)), up = V(0, 0, 0), t = V(0, 0, 0), s = V(0, 0, 0)
    this.sheet(n, 1, (u, v) => { const p = c.getPoint(u); c.getTangent(u, t); up.set(p.x - this.B.trunk.cx, 0.15 * this.B.k * Math.sign(p.y - this.B.y.chest) * (p.y > this.B.y.neck - 0.08 * this.B.k ? 1 : 0), p.z - this.B.trunk.cz(p.y)).normalize(); s.crossVectors(t, up).normalize(); return p.addScaledVector(s, (v - 0.5) * w) }, hex, bind)
  }
  cord(pts: THREE.Vector3[], r: number, hex: string, bind = this.trunk, closed = false) {
    const c = new THREE.CatmullRomCurve3(pts, closed), n = Math.max(8, pts.length * 3), F = c.computeFrenetFrames(n, closed)
    this.sheet(n, 5, (u, v) => { const i = Math.round(u * n), a = v * Math.PI * 2; return c.getPoint(u).addScaledVector(F.normals[i]!, Math.cos(a) * r).addScaledVector(F.binormals[i]!, Math.sin(a) * r) }, hex, bind)
  }
  mesh(): THREE.BufferGeometry | null {
    if (!this.idx.length) return null
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.idx); return g
  }
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d, 1, 1, 1), M = (p: THREE.Vector3, e?: THREE.Euler | THREE.Quaternion, s?: THREE.Vector3) => new THREE.Matrix4().compose(p, e instanceof THREE.Quaternion ? e : new THREE.Quaternion().setFromEuler(e ?? new THREE.Euler()), s ?? V(1, 1, 1))
/** a soft bag: a box with its edges let go */
const soft = (w: number, h: number, d: number, e = 0.42) => { const g = new THREE.SphereGeometry(0.5, 14, 10), P = g.getAttribute('position'), sq = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v) * 2, e) / 2; for (let i = 0; i < P.count; i++) P.setXYZ(i, sq(P.getX(i), e) * w, sq(P.getY(i), e) * h, sq(P.getZ(i), 0.6) * d); g.computeVertexNormals(); return g }
const shade = (hex: string, f: number) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(hex.slice(i, i + 2), 16) * f), 0, 255).toString(16).padStart(2, '0')).join('')

/** every piece of an outfit, cut to this body; null when there is nothing to sew */
/** a bucket hat of printed cloth: a flat crown, a sloping wall and a short brim turned down, on his head and hair. The picture goes twice round it, its middle at the front */
export function bucketHat(B: Body): THREE.BufferGeometry {
  const k = B.k, y0 = B.y.brow + 0.014 * k, y1 = B.crown + 0.02 * k, nu = 40, head = Math.max(0, B.bones.indexOf('head')), pos: number[] = [], uv: number[] = [], idx: number[] = [], p = V(0, 0, 0), cz = B.head.cz(0)
  // from the brim's edge in, up the wall, over the top: how high, how far out, how much of the head's own outline is left, where in the picture
  const rows: [number, number, number, number][] = [[-0.046, 0.05, 1, 0.3], [-0.03, 0.037, 1, 0.36], [-0.011, 0.021, 1, 0.43], [0, 0.012, 1, 0.47], [0.25, 0.012, 0.99, 0.55], [0.5, 0.01, 0.97, 0.64], [0.75, 0.007, 0.94, 0.73], [0.93, 0.004, 0.9, 0.8], [1, 0, 0.82, 0.84], [1.02, 0, 0.45, 0.92], [1.025, 0, 0, 0.99]]
  // the wall is as wide as the widest of the head and hair under it, so nothing comes through it
  const wide = Array.from({length: nu + 1}, (_, i) => { const th = (i / nu * 2 - 1) * PI; let r = 0; for (let q = 0; q <= 6; q++) r = Math.max(r, B.head.r(y0 + (B.crown - y0) * q / 6, th)); return r })
  for (const [h, out, keep, v] of rows) for (let i = 0; i <= nu; i++) { const th = (i / nu * 2 - 1) * PI, r = (wide[i]! * (h > 0 ? 1 - 0.07 * Math.min(1, h) : 1) + out * k) * keep, y = h <= 0 ? y0 + h * k * (1 - 0.3 * Math.max(0, Math.cos(th))) : y0 + (y1 - y0) * h
    p.set(Math.sin(th) * r, y, cz + Math.cos(th) * r); pos.push(p.x, p.y, p.z); uv.push(0.5 + th / PI, v) }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  const n = pos.length / 3, g = new THREE.BufferGeometry(), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = head; sw[i * 4] = 1 }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g
}

/** a strap pulled taut: the loop round him in the slanting plane from the shoulder `top` to the hip `end`, touching what stands out furthest across its width `w`, `off` metres proud of it */
export function taut(B: Body, top: THREE.Vector3, end: THREE.Vector3, w: number, off: number): THREE.Vector3[] {
  const d = V(top.x - end.x, top.y - end.y, 0).normalize(), n = V(-d.y, d.x, 0), q: [number, number][] = [], low = -Math.hypot(top.x - end.x, top.y - end.y)
  for (const p of B.cloth.pts) { const x = p.x - top.x, y = p.y - top.y; if (Math.abs(x * n.x + y * n.y) > w * 0.6 + 0.004 * B.k) continue; const u = x * d.x + y * d.y; if (u > low - 0.01 * B.k) q.push([u, p.z]) }
  q.push([low, end.z]); q.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!), half = (l: [number, number][]) => { const h: [number, number][] = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  const hull = [...half(q), ...half([...q].reverse())], N = hull.length, len = hull.map((a, i) => Math.hypot(hull[(i + 1) % N]![0] - a[0], hull[(i + 1) % N]![1] - a[1])), all = len.reduce((a, b) => a + b, 0), out: [number, number][] = [], M = 40
  // walked in even steps, then stood off him along its own outside (the hull runs against the clock)
  for (let i = 0, k = 0, at = 0; i < M; i++) { const s = all * i / M; while (k < N - 1 && at + len[k]! < s) at += len[k++]!; const a = hull[k]!, b = hull[(k + 1) % N]!, f = (s - at) / (len[k]! || 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]) }
  return out.map((p, i) => { const a = out[(i + M - 1) % M]!, b = out[(i + 1) % M]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = p[0] + (b[1] - a[1]) / l * off, z = p[1] - (b[0] - a[0]) / l * off; return V(top.x + d.x * u, top.y + d.y * u, z) })
}

/** the same man measured in the shirt he really has on: its own cloth from hem to collar, himself everywhere else. A strap sewn
 *  over the clothes he was built in stood a hand's breadth off the shirt that took their place (27.12.2026). `worn` is as he was built. */
export function inShirt(B: Body, worn: THREE.BufferGeometry, bones: readonly string[]): Body {
  const P = worn.getAttribute('position'), I = worn.getAttribute('skinIndex'), W = worn.getAttribute('skinWeight'), pts: THREE.Vector3[] = [], bind: Bind[] = []; let lo = Infinity, hi = -Infinity
  for (let i = 0; i < P.count; i++) { let arm = 0; for (let q = 0; q < 4; q++) if (/^(upperarm|lowerarm|hand)/.test(bones[I.getComponent(i, q)] ?? '')) arm += W.getComponent(i, q)
    if (arm > 0.35) continue; const p = V(0, 0, 0).fromBufferAttribute(P, i); pts.push(p); bind.push([0, 1, 2, 3].map(q => [bones[I.getComponent(i, q)] ?? 'spine_03', W.getComponent(i, q)] as [string, number])); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y) }
  if (pts.length < 50) return B
  const was = B.trunk, n = was.rows.length - 1, T = new Hull(pts, was.cx, was.cz, was.y0, was.y0 + was.dy * n, n)
  T.rows.forEach((R, i) => { const y = was.y0 + was.dy * i; if (y < lo || y > hi) R.set(was.rows[i]!) })
  // under his hem he is himself
  for (let y = lo - 0.01 * B.k; y > B.y.hip - 0.1 * B.k; y -= 0.012 * B.k) for (let j = 0; j < 48; j++) { const p = was.at(y, j / 48 * PI * 2); pts.push(p); bind.push([['pelvis', 1]]) }
  return {...B, trunk: T, cloth: {pts, bind}}
}

export function sewPieces(B: Body, o: Outfit, tone: (hex: string) => THREE.Color, lite: boolean, /** the top is the jersey's own garment: it stands further off him than his clothes do */ loose = false, /** the broad man's own long top is a coat with lapels and pockets: what is worn over it was cut in half by them */ coat = false): THREE.BufferGeometry | null {
  const C = new Cutter(B, tone, lite), {k, y, trunk: T} = B
  const palm = (side: 1 | -1) => { const l = B.arms[side === 1 ? 0 : 1]!, d = l.c.clone().sub(l.b).normalize(); return {side, bone: side === 1 ? 'hand_l' : 'hand_r', at: l.c.clone().addScaledVector(d, 0.085 * k), d, /** a frame whose −y runs down the hand: a thing hanging from it hangs when the arm does */ q: new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)} }
  /** a thing hanging from the left hand, `low` metres under the palm */
  const hang = (g: THREE.BufferGeometry, hex: string, low: number, e = new THREE.Euler(), dx = 0, dz = 0) => { const h = palm(1); C.solid(g, M(h.at.clone(), h.q).multiply(M(V(dx, -low, dz), e)), hex, [[h.bone, 1]]) }
  const over = (o.top.cut === 'bomber' || o.top.cut === 'denim' || o.top.cut === 'blazer' || o.top.cut === 'windbreaker' ? 0.012 : loose ? 0.02 : 0.006) * k + (coat ? 0.026 * k : 0)
  /** a strap from one shoulder to the other hip, round him: `side` the shoulder it hangs from */
  const across = (side: 1 | -1, w: number, hex: string, low = y.hip + 0.02 * k, off = 0.008 * k) => {
    const end = T.at(low, side * (0.62 - 2.15), off + over), top = V(side * 0.092 * k, y.neck + 0.02 * k, 0), loop = taut(B, top, end, w, over + 0.003 * k)
    const d = V(top.x - end.x, top.y - end.y, 0).normalize(), n = V(-d.y, d.x, 0), c = new THREE.CatmullRomCurve3(loop, true, 'centripetal')
    C.sheet(48, 1, (u, v) => c.getPointAt(u % 1).addScaledVector(n, (v - 0.5) * w), hex, C.hung); return end
  }
  const ring = (y0: number, y1: number, off: number, hex: string | ((u: number, v: number) => string), nu = 28, nv = 1) => C.sheet(nu, nv, (u, v) => T.at(y0 + (y1 - y0) * v, u * PI * 2, off + 0.004 * k * Math.sin(v * PI)), hex)
  const wrist = (t0: number, t1: number, off: number, hex: string | ((u: number, v: number) => string), both: boolean) => { for (const l of B.arms) { if (!both && l.side === 1) continue; const d = l.c.clone().sub(l.b), len = d.length(); d.normalize(); const a = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), b = d.clone().cross(a); C.sheet(12, 2, (u, v) => { const t = t0 + (t1 - t0) * v, r = Math.min(/* the wrist itself, never the sleeve it was measured in: a band as wide as a jacket's cuff hung round a boy's bare wrist (25.12.2026) */ 0.026 * k, l.r(0.5 + t / 2)) + off + (v > 0 && v < 1 ? 0.002 * k : 0); return l.b.clone().addScaledVector(d, len * t).addScaledVector(a, Math.cos(u * PI * 2) * r).addScaledVector(b, Math.sin(u * PI * 2) * r) }, hex, C.only(l.side === 1 ? 'lowerarm_l' : 'lowerarm_r')) } }
  const headBand = (y0: number, y1: number, off: number, hex: string | ((u: number, v: number) => string), nv = 2) => C.sheet(26, nv, (u, v) => B.head.at(y0 + (y1 - y0) * v, u * PI * 2, off), hex, C.only('head'))
  const headC = V(0, y.brow, B.head.cz(0)), knit = (a: string, b: string, n = 7) => (_u: number, v: number) => Math.floor(v * n) % 2 ? b : a

  const cut: Record<PieceId, (a: string, b: string) => void> = {
    // a flat cap: low, wider than the head, its front pulled down over a short peak
    'flat-cap': a => { const y0 = y.brow + 0.016 * k, top = B.crown + 0.03 * k, hd = C.only('head'), tweed = (u: number, v: number) => (Math.floor(u * 26) + Math.floor(v * 10)) % 3 ? a : shade(a, 0.86)
      C.sheet(26, 10, (u, v) => { const th = u * PI * 2, p = B.head.at(y0 + (B.crown - 0.06 * k - y0) * 0.35, th, (0.008 + 0.02 * Math.sin(Math.min(1, v * 2.2) * PI / 2)) * k), s = Math.pow(Math.max(0, Math.cos(v * PI / 2)), 0.42), front = Math.max(0, Math.cos(th)); p.x *= s; p.z = headC.z + (p.z - headC.z) * s + 0.018 * k * front * s; p.y = y0 + (top - y0) * Math.pow(Math.sin(v * PI / 2), 0.8) - 0.012 * k * front * s * ss(0.2, 0.6, v); return p }, tweed, hd)
      C.sheet(26, 1, (u, v) => B.head.at(y0 + 0.01 * k * v, u * PI * 2, 0.011 * k), shade(a, 0.75), hd)
      for (const under of [0, 1]) C.sheet(12, 4, (u, v) => { const p = B.head.at(y0 + 0.008 * k, (u - .5) * 1.9, 0.008 * k), out = v * 0.055 * k * Math.pow(Math.cos((u - .5) * PI), 0.45); p.z += out; p.y += -out * 0.3 - 0.012 * k * Math.pow(Math.abs(u - .5) * 2, 2) * v - under * 0.004 * k; return p }, under ? shade(a, 0.55) : shade(a, 0.9), hd) },
    beanie: (a, b) => {
      const y0 = y.brow + 0.012 * k, top = B.crown + 0.045 * k
      C.sheet(26, 9, (u, v) => { const yy = y0 + (top - y0) * Math.sin(v * PI / 2), p = B.head.at(y0 + (Math.min(yy, B.crown - 0.06 * k) - y0) * 0.5, u * PI * 2, 0.007 * k), s = Math.pow(Math.max(0, Math.cos(v * PI / 2)), 0.72); p.x *= s; p.z = headC.z + (p.z - headC.z) * s; p.y = yy; return p }, a, C.only('head'))
      C.sheet(26, 3, (u, v) => B.head.at(y0 - 0.012 * k + 0.05 * k * v, u * PI * 2, (0.011 + 0.006 * Math.sin(v * PI)) * k), shade(a, 0.86), C.only('head'))
      const f = B.head.at(y0 + 0.014 * k, 0, 0.018 * k); C.solid(new THREE.CylinderGeometry(0.016 * k, 0.016 * k, 0.004 * k, 16), M(f, new THREE.Euler(PI / 2 - 0.1, 0, 0)), b, [['head', 1]]); C.solid(new THREE.CylinderGeometry(0.009 * k, 0.009 * k, 0.005 * k, 14), M(f.clone().setZ(f.z + 0.001), new THREE.Euler(PI / 2 - 0.1, 0, 0)), shade(a, 0.7), [['head', 1]])
    },
    cap: (a, b) => cap(a, b, 1), 'cap-back': (a, b) => cap(a, b, -1),
    headband: (a, b) => { headBand(y.brow + 0.006 * k, y.brow + 0.034 * k, 0.006 * k, (_u, v) => v > .3 && v < .6 ? b : a, 3); const p = B.head.at(y.brow + 0.018 * k, PI, 0.012 * k); C.solid(soft(0.028 * k, 0.022 * k, 0.018 * k), M(p), a, [['head', 1]]); for (const s of [-1, 1]) C.sheet(2, 4, (u, v) => V(p.x + s * (0.008 + 0.018 * v) * k + (u - .5) * 0.018 * k, p.y - 0.085 * k * v, p.z - 0.012 * k * Math.sin(v * 2.4)), a, C.only('head')) },
    ribbon: a => { const p = B.head.at(y.brow + 0.05 * k, PI, 0.012 * k); headBand(y.brow + 0.052 * k, y.brow + 0.068 * k, 0.005 * k, a, 1); C.solid(soft(0.02 * k, 0.022 * k, 0.018 * k), M(p), shade(a, 0.85), [['head', 1]]); for (const s of [-1, 1]) { C.solid(soft(0.052 * k, 0.034 * k, 0.014 * k), M(V(p.x + s * 0.032 * k, p.y + 0.004 * k, p.z), new THREE.Euler(0, 0, s * 0.35)), a, [['head', 1]]); C.sheet(2, 4, (u, v) => V(p.x + s * (0.006 + 0.022 * v) * k + (u - .5) * 0.02 * k, p.y - 0.09 * k * v, p.z - 0.008 * k), a, C.only('head')) } },
    mask: (a, b) => { const nose = y.chin + (y.brow - y.chin) * 0.5; C.sheet(26, 7, (u, v) => { const th = (u - .5) * PI * 2, yy = nose - (0.012 + 0.018 * Math.pow(Math.abs(u - .5) * 2, 2)) * k * 1 + (y.chin - 0.04 * k - nose) * v; const p = B.face.at(Math.max(yy, y.chin - 0.01 * k), th, (0.009 + 0.008 * v) * k); p.y = yy; return p }, (_u, v) => v > .28 && v < .42 ? b : a, C.only('head')); collar(a, b, 0.5) },
    scarf: () => { /* the street's own knitted scarf (human.ts) */ },
    /* one strip of knit: from behind his neck, round its side, and down in front from the fullest point of the chest, as the shirt under it hangs. The edge that was up at the neck is the inner one on the chest */
    'scarf-loose': (a, b) => {
      const top = y.neck - 0.05 * k, proud = over + (loose ? 0.012 * k : 0), n = 9, L = lite ? 3 : 4, rows = n * L - 1, cut = [[0.03, 0.5, 0.97], [0.02, 0.34, 0.66, 0.98]][L - 3]!
      const fall = (yy: number, x: number, off: number) => { const at = (q: number) => T.at(q, Math.atan2(x, T.r(q, 0) * 0.98), off); const p = at(Math.min(yy, top)); for (let q = yy + 0.03 * k; q < top; q += 0.03 * k) p.z = Math.max(p.z, at(q).z - (q - yy) * 0.06); return p }
      const neckward: (p: THREE.Vector3) => Bind = p => { const f = 0.4 * ss(y.neck - 0.05 * k, y.neck + 0.01 * k, p.y); return f > 0 ? [['spine_03', 1 - f], ['neck_01', f]] : C.trunk(p) }
      for (const s of [-1, 1] as const) {
        const y1 = y.waist - (s > 0 ? 0 : 0.05) * k, fold = (u: number) => Math.sin(u * PI)
        const round = (u: number, t: number) => { const th = s * (PI + 0.05 - (PI - 0.45) * t), f = Math.max(0, Math.cos(th)), r = (1 - 0.1 * Math.max(0, -Math.cos(th))) * (0.083 + 0.02 * (u - 0.35) + 0.013 * fold(u)) * k + over * (coat ? 1.4 : 0.6); return V(Math.sin(th) * r * 1.06, y.neck + (0.036 + (coat ? 0.018 : 0) - (coat ? 0.05 : 0.066) * u - 0.03 * f) * k, T.cz(y.neck) + Math.cos(th) * r * 1.04) }
        const down = (u: number, t: number) => { const yy = top + 0.02 * k + (y1 - top - 0.02 * k) * t, x = s * (0.05 + 0.03 * t) * k + s * (u - 0.5) * 0.078 * k, p = fall(yy, x, (0.006 + 0.011 * fold(u)) * k + proud); p.y = yy; if (yy > top) p.z -= (yy - top) * 0.5; return p }
        C.sheet(6, lite ? 43 : rows, (u, v) => { const j = Math.round(v * rows), t = (Math.floor(j / L) + cut[j % L]!) / n, m = ss(0.24, 0.42, t); return m <= 0 ? round(u, t / 0.36) : m >= 1 ? down(u, (t - 0.32) / 0.68) : round(u, Math.min(1, t / 0.36)).lerp(down(u, Math.max(0, (t - 0.32) / 0.68)), m) }, (_u, v) => Math.floor(Math.round(v * rows - 0.01) / L) % 2 ? b : a, neckward)
        for (let i = 0; i < 8; i++) C.sheet(1, 1, (u, v) => { const x = s * 0.08 * k + (i - 3.5) * 0.0096 * k + (u - .5) * 0.006 * k, p = fall(y1, x, 0.012 * k + proud); p.y -= (0.03 + 0.006 * (i % 3)) * k * v; return p }, a)
      }
    },
    neckerchief: (a, b) => { collar(a, b, 0.35); C.sheet(6, 5, (u, v) => { const x = (u - .5) * 0.12 * (1 - v) * k, yy = y.neck - (0.035 + 0.1 * v) * k; return T.at(yy, Math.atan2(x, T.r(yy, 0)), 0.013 * k + over) }, (_u, v) => v > .7 ? b : a) },
    'sling-bag': (a, b) => { const h = across(-1, 0.03 * k, shade(b, 0.8)); const p = h.clone().add(V(h.x * 0.16, -0.075 * k, -0.05 * k)); C.solid(soft(0.075 * k, 0.17 * k, 0.24 * k), M(p, new THREE.Euler(0, 0.08, -0.05)), a, [['pelvis', 0.85], ['thigh_l', 0.15]]); C.solid(soft(0.022 * k, 0.105 * k, 0.235 * k), M(p.clone().add(V(0.034 * k, 0.034 * k, 0)), new THREE.Euler(0, 0.08, -0.05)), b, [['pelvis', 0.85], ['thigh_l', 0.15]]); C.solid(box(0.008 * k, 0.022 * k, 0.03 * k), M(p.clone().add(V(0.047 * k, -0.018 * k, 0))), '#b9b2a2', [['pelvis', 0.85], ['thigh_l', 0.15]]) },
    'chest-pouch': (a, b) => { across(-1, 0.026 * k, shade(a, 0.8)); const p = T.at(y.chest + 0.0 * k, 0.2, 0.034 * k + over); C.solid(soft(0.2 * k, 0.1 * k, 0.055 * k), M(p, new THREE.Euler(0.05, 0.2, -0.5)), a, [['spine_03', 0.7], ['spine_02', 0.3]]); C.solid(box(0.13 * k, 0.005 * k, 0.004 * k), M(p.clone().add(V(0.01 * k, 0.012 * k, 0.029 * k)), new THREE.Euler(0.05, 0.2, -0.5)), b, [['spine_03', 0.7], ['spine_02', 0.3]]) },
    'belt-pouch': (a, b) => { ring(y.hip + 0.05 * k, y.hip + 0.078 * k, 0.01 * k, shade(a, 0.8)); const p = T.at(y.hip + 0.045 * k, 0.2, 0.034 * k); C.solid(soft(0.19 * k, 0.105 * k, 0.06 * k), M(p, new THREE.Euler(0, 0.2, 0)), a, [['pelvis', 1]]); C.solid(box(0.14 * k, 0.005 * k, 0.004 * k), M(p.clone().add(V(0.004 * k, 0.02 * k, 0.03 * k)), new THREE.Euler(0, 0.2, 0)), b, [['pelvis', 1]]) },
    'tool-belt': (a, b) => { const y = {hip: Math.min(B.y.hip, B.frame.hem - 0.045 * k)}; ring(y.hip + 0.045 * k, y.hip + 0.088 * k, 0.018 * k, a); C.solid(box(0.045 * k, 0.045 * k, 0.008 * k), M(T.at(y.hip + 0.065 * k, 0, 0.016 * k)), '#b9b2a2', [['pelvis', 1]])
      for (const [th, w] of [[1.25, 0.1], [-1.3, 0.085]] as const) C.solid(soft(w * k, 0.12 * k, 0.05 * k), M(T.at(y.hip + 0.005 * k, th, 0.03 * k), new THREE.Euler(0, th, 0)), shade(a, 0.88), [['pelvis', 0.8], [th > 0 ? 'thigh_l' : 'thigh_r', 0.2]])
      const t = T.at(y.hip + 0.0 * k, -0.75, 0.034 * k); C.solid(new THREE.TorusGeometry(0.034 * k, 0.014 * k, 8, 18), M(t, new THREE.Euler(0, -0.75, 0)), '#d8d2c2', [['pelvis', 1]])  // a roll of tape
      for (let i = 0; i < 4; i++) { const g = T.at(y.hip + 0.0 * k, 0.62 + i * 0.075, 0.022 * k); C.solid(soft(0.018 * k, 0.1 * k, 0.018 * k), M(g, new THREE.Euler(0.1, 0.6, 0.06 * (i - 1.5))), b, [['pelvis', 0.7], ['thigh_l', 0.3]]) } },
    'waist-jacket': (a, b) => { const y0 = y.hip + 0.085 * k, len = 0.27 * k; C.sheet(30, 12, (u, v) => { const th = PI + (u - .5) * PI * 1.32, yy = y0 - len * v; const p = T.at(Math.max(yy, y.hip - 0.05 * k), th, (0.017 + 0.04 * v + 0.006 * Math.sin(u * 22) * v) * k); p.y = yy + 0.006 * k * Math.cos(u * 14) * v; return p }, (_u, v) => v > .9 ? b : a)
      ring(y0 - 0.03 * k, y0 + 0.018 * k, 0.017 * k, a, 28, 3)
      // tied over the hip, never in front: the two sleeves lie flat down the side of the thigh, folded cloth and not two rolls
      const KN = 1.02, kn = T.at(y0 - 0.008 * k, KN, 0.026 * k); C.solid(soft(0.05 * k, 0.042 * k, 0.032 * k), M(kn, new THREE.Euler(0, KN, 0)), shade(a, 0.9), [['pelvis', 1]])
      for (const s of [-1, 1]) C.sheet(6, 9, (u, v) => { const an = u * PI * 2, th = KN + s * (0.06 + 0.1 * v), w = (0.026 + 0.01 * v) * k, yy = y0 - (0.02 + (s > 0 ? 0.19 : 0.15) * v) * k; const p = T.at(Math.max(yy, y.hip - 0.05 * k), th, (0.03 + 0.006 * s + 0.026 * v) * k); p.y = yy
        return p.add(V(Math.cos(th), 0, -Math.sin(th)).multiplyScalar(Math.cos(an) * w)).add(V(Math.sin(th), 0, Math.cos(th)).multiplyScalar(Math.sin(an) * 0.009 * k)) }, (_u, v) => v > .86 ? b : a) },
    apron: (a, b) => apron(a, b, true), 'half-apron': (a, b) => apron(a, b, false),
    drum: (a, b) => { const c = T.at(y.waist + 0.0 * k, 0, 0), w: Bind = [['spine_01', 0.6], ['spine_02', 0.4]], r = 0.165 * k, h = 0.2 * k, e = new THREE.Euler(0.28, 0, 0), p = V(0, y.waist - 0.02 * k, c.z + r + 0.035 * k), q = M(p, e)
      const cyl = (rr: number, hh: number, yy: number, hex: string, open = false) => C.solid(new THREE.CylinderGeometry(rr, rr, hh, lite ? 16 : 28, 1, open), q.clone().multiply(M(V(0, yy, 0))), hex, w)
      cyl(r, h, 0, a, true); cyl(r * 0.985, 0.006 * k, h / 2, '#ece6d8'); cyl(r * 0.985, 0.006 * k, -h / 2, '#ece6d8'); for (const s of [-1, 1]) cyl(r * 1.045, 0.026 * k, s * (h / 2 - 0.008 * k), b)
      for (let i = 0; i < 8; i++) { const t = i / 8 * PI * 2; C.solid(new THREE.CylinderGeometry(0.0045 * k, 0.0045 * k, h * 0.92, 6), q.clone().multiply(M(V(Math.sin(t) * r * 1.03, 0, Math.cos(t) * r * 1.03))), '#c8ccd2', w) }
      for (const s of [-1, 1] as const) { const f = [T.at(y.waist + 0.02 * k, s * 0.42, 0.012 * k), T.at(y.chest, s * 0.4, 0.012 * k), T.at(y.neck - 0.09 * k, s * 0.5, 0.012 * k), V(s * 0.082 * k, y.neck + 0.012 * k, T.cz(y.neck)), T.at(y.neck - 0.09 * k, PI - s * 0.5, 0.012 * k), T.at(y.chest - 0.02 * k, PI - s * 0.12, 0.012 * k), T.at(y.waist + 0.04 * k, PI + s * 0.55, 0.012 * k), T.at(y.waist, s * 1.5 + 0 , 0.012 * k)]; C.strap(f, 0.042 * k, b) }
      ring(y.waist - 0.03 * k, y.waist + 0.015 * k, 0.012 * k, b)
      for (const s of [1, -1] as const) { const h2 = palm(s), g = new THREE.CylinderGeometry(0.0065 * k, 0.008 * k, 0.36 * k, 7); C.solid(g, M(h2.at, h2.q).multiply(M(V(0, -0.05 * k, 0.1 * k), new THREE.Euler(PI / 2 - 0.35, 0, 0))), '#b48a5c', [[h2.bone, 1]]); C.solid(new THREE.SphereGeometry(0.02 * k, 10, 8), M(h2.at, h2.q).multiply(M(V(0, 0.012 * k, 0.268 * k))), '#e4dccb', [[h2.bone, 1]]) } },
    megaphone: (a, b) => { const q = new THREE.Euler(PI / 2 - 0.25, 0, 0); hang(new THREE.CylinderGeometry(0.03 * k, 0.095 * k, 0.24 * k, 20, 1, true), a, 0.075 * k, q, 0, 0.05 * k); hang(new THREE.CylinderGeometry(0.0951 * k, 0.1 * k, 0.018 * k, 20, 1, true), b, 0.105 * k, q, 0, 0.165 * k); hang(new THREE.CylinderGeometry(0.032 * k, 0.036 * k, 0.075 * k, 14), b, 0.04 * k, q, 0, -0.09 * k); hang(soft(0.026 * k, 0.09 * k, 0.034 * k), '#2a2b30', 0.02 * k, new THREE.Euler(), 0, 0) },
    lanyard: (a, b) => { const p = T.at(y.chest - 0.045 * k, 0, 0.014 * k + over); neckCord(p, 0.006 * k, a, true); C.solid(box(0.062 * k, 0.085 * k, 0.004 * k), M(p.clone().add(V(0, -0.045 * k, 0.004 * k)), new THREE.Euler(-0.04, 0, 0)), b, [['spine_03', 0.5], ['spine_02', 0.5]]); C.solid(box(0.05 * k, 0.018 * k, 0.005 * k), M(p.clone().add(V(0, -0.02 * k, 0.005 * k)), new THREE.Euler(-0.04, 0, 0)), a, [['spine_03', 0.5], ['spine_02', 0.5]]) },
    whistle: (a, b) => { const p = T.at(y.chest + 0.02 * k, 0, 0.014 * k + over); neckCord(p, 0.003 * k, b); C.solid(soft(0.022 * k, 0.024 * k, 0.04 * k), M(p.clone().add(V(0, -0.012 * k, 0.004 * k)), new THREE.Euler(0, 0.7, 0)), a, [['spine_03', 1]]) },
    // the stand collar of a zipped top, open a finger at the throat
    collar: (a, b) => { const cz = T.cz(y.neck); C.sheet(36, 9, (u, v) => { const th = (.006 + u * .988) * PI * 2, w = 0.09 - 0.013 * v, fr = Math.cos(th); return V(Math.sin(th) * w * k, y.neck + (-0.034 + 0.066 * v - 0.012 * Math.max(0, fr) + 0.012 * Math.max(0, -fr)) * k, cz + 0.02 * k + fr * (w + 0.002) * k) }, (u, v) => v > .88 ? b : a, C.only('spine_03')) },
    chain: a => { neckCord(T.at(y.neck - 0.105 * k, 0, 0.007 * k + over), 0.0032 * k, a) },
    camera: (a, b) => { const p = T.at(y.waist + 0.09 * k, 0, 0.04 * k + over), w: Bind = [['spine_02', 0.7], ['spine_01', 0.3]]; neckCord(p.clone().add(V(0, 0.03 * k, -0.02 * k)), 0.007 * k, '#2f2a27', true); C.solid(soft(0.135 * k, 0.085 * k, 0.055 * k), M(p), a, w); C.solid(new THREE.CylinderGeometry(0.034 * k, 0.036 * k, 0.06 * k, 18), M(p.clone().add(V(0, -0.004 * k, 0.05 * k)), new THREE.Euler(PI / 2, 0, 0)), '#1b1c1f', w); C.solid(new THREE.CylinderGeometry(0.028 * k, 0.028 * k, 0.004 * k, 18), M(p.clone().add(V(0, -0.004 * k, 0.081 * k)), new THREE.Euler(PI / 2, 0, 0)), '#54637a', w); C.solid(box(0.1 * k, 0.012 * k, 0.05 * k), M(p.clone().add(V(0, 0.042 * k, 0))), b, w) },
    headphones: (a, b) => { const w: Bind = [['neck_01', 0.4], ['spine_03', 0.6]], yy = y.neck + 0.012 * k
      // the band lies on his collar behind and comes round the neck; it was a hoop of one size, held out behind him by nothing
      const c = B.bones.indexOf('neck_01'), cz = c < 0 ? T.cz(yy) : new THREE.Vector3().setFromMatrixPosition(B.rest[c]!).z + 0.012 * k; const arc = Array.from({length: 13}, (_, i) => { const t = -PI * 0.62 + PI * 1.24 * i / 12; return V(Math.sin(t) * 0.086 * k, yy - 0.004 * k * Math.cos(t), cz - Math.cos(t) * 0.078 * k) }); C.cord(arc, 0.009 * k, a, () => w); for (const e of [arc[0]!, arc[12]!]) { C.solid(new THREE.CylinderGeometry(0.036 * k, 0.036 * k, 0.026 * k, 18), M(e.clone().add(V(0, -0.012 * k, 0.018 * k)), new THREE.Euler(PI / 2 - 0.5, 0, Math.sign(e.x) * 0.3)), a, w); C.solid(new THREE.CylinderGeometry(0.024 * k, 0.024 * k, 0.029 * k, 16), M(e.clone().add(V(0, -0.012 * k, 0.018 * k)), new THREE.Euler(PI / 2 - 0.5, 0, Math.sign(e.x) * 0.3)), b, w) } },
    // a sweatshirt's hood, lying down: a roll round the back of the neck and the sack of it between the shoulders, and its two strings
    hood: (a, b) => { const cz = T.cz(y.neck), w: Bind = [['spine_03', 0.75], ['neck_01', 0.25]], roll = Array.from({length: 15}, (_, i) => { const t = -PI * 0.86 + PI * 1.72 * i / 14, f = 1 - Math.cos(t); return V(Math.sin(t) * 0.086 * k, y.neck + (0.012 - 0.03 * f) * k, cz - Math.cos(t) * 0.076 * k + 0.006 * k) })
      C.cord(roll, 0.021 * k, a, () => w); C.solid(soft(0.21 * k, 0.17 * k, 0.075 * k, 0.6), M(T.at(y.neck - 0.062 * k, PI, 0.016 * k + over), new THREE.Euler(0.22, 0, 0)), a, w); C.solid(soft(0.13 * k, 0.05 * k, 0.05 * k, 0.7), M(T.at(y.neck - 0.005 * k, PI, 0.022 * k + over), new THREE.Euler(0.5, 0, 0)), shade(a, 0.62), w)
      for (const s of [-1, 1]) C.cord([0, 1, 2, 3].map(i => T.at(y.neck - (0.05 + 0.034 * i) * k, s * (0.2 - i * 0.008), 0.006 * k + over)), 0.0032 * k, b, () => [['spine_03', 1]]) },
    keys: a => { const p = T.at(y.hip + 0.03 * k, -1.15, 0.016 * k), w: Bind = [['pelvis', 0.8], ['thigh_r', 0.2]]; C.solid(new THREE.TorusGeometry(0.017 * k, 0.0026 * k, 6, 16), M(p, new THREE.Euler(0, -1.15, 0)), a, w); for (let i = 0; i < 4; i++) { C.solid(box(0.009 * k, 0.05 * k, 0.003 * k), M(p.clone().add(V(-0.002 * k, -0.04 * k, (i - 1.5) * 0.009 * k)), new THREE.Euler(0.14 * (i - 1.5), -1.15, 0)), i % 2 ? shade(a, 0.75) : a, w) } },
    wristband: (a, b) => wrist(0.8, 0.94, 0.005 * k, (_u, v) => v > .4 && v < .6 ? b : a, false),
    wraps: a => { wrist(0.72, 0.98, 0.004 * k, a, true) },
    // (held against the ribs: shared with the arm it slid out through his elbow the moment the arm swung)
    // rolled, in his back pocket: both his hands are free, and it reads as a paper from behind (under the arm it was a stub at his elbow)
    // its lower third inside the pocket, the pocket drawn on the trousers under the hem (over the jersey alone it was a tube stuck to his back, 25.12.2026)
    // folded flat in a pocket that lies on him: of the jacket when the jacket is that long, else of the trousers (rolled, with a pocket five centimetres deep, it was a box on a strap hung over his seat, 26.12.2026)
    newspaper: a => { const coat = B.frame.hem < y.hip - 0.02 * k, th = PI + (coat ? 1.05 : 0.62), cloth = coat ? o.top.a : o.bottom.a, w: Bind = [['pelvis', 1]], q = M(T.at(coat ? B.frame.hem + 0.1 * k : Math.min(B.frame.hem, y.hip + 0.02 * k) - 0.05 * k, th, 0.008 * k + (coat ? over * 0.5 : 0)), new THREE.Euler(0.1, th, -0.05, 'YXZ'))
      const lay = (W: number, H: number, D: number, dy: number, dz: number, c: string) => C.solid(box(W * k, H * k, D * k), q.clone().multiply(M(V(0, dy * k, dz * k))), c, w)
      lay(0.096, 0.17, 0.01, 0.05, 0.004, a); lay(0.096, 0.004, 0.0112, 0.133, 0.004, shade(a, 0.8)); lay(0.078, 0.013, 0.001, 0.117, 0.0095, '#3f3c36'); for (const dy of [0.102, 0.093, 0.084, 0.075]) lay(0.076, 0.0028, 0.001, dy, 0.0095, '#8b867b')
      lay(0.122, 0.112, 0.007, 0, 0.0095, shade(cloth, 0.94)); lay(0.122, 0.005, 0.0082, 0.05, 0.0096, shade(cloth, 0.72)) },
    radio: (a, b) => { const t = -PI / 2; hang(soft(0.045 * k, 0.09 * k, 0.15 * k), a, 0.05 * k); hang(box(0.003 * k, 0.055 * k, 0.07 * k), b, 0.05 * k, undefined, 0.024 * k, 0.025 * k); hang(new THREE.CylinderGeometry(0.014 * k, 0.014 * k, 0.006 * k, 14), '#d8d2c4', 0.045 * k, new THREE.Euler(0, 0, t), 0.025 * k, -0.04 * k); hang(new THREE.CylinderGeometry(0.0016 * k, 0.0016 * k, 0.17 * k, 5), '#c8ccd2', -0.06 * k, new THREE.Euler(0.35, 0, 0), 0, -0.06 * k) },
    tote: (a, b) => { hang(soft(0.055 * k, 0.3 * k, 0.28 * k, 0.22), a, 0.33 * k); for (const s of [-1, 1]) { const h = palm(1), q = M(h.at, h.q); C.cord([V(s * 0.016 * k, -0.2 * k, -0.075 * k), V(s * 0.01 * k, -0.07 * k, -0.04 * k), V(0, 0.0, 0), V(s * 0.01 * k, -0.07 * k, 0.04 * k), V(s * 0.016 * k, -0.2 * k, 0.075 * k)].map(p => p.applyMatrix4(q)), 0.006 * k, shade(a, 0.85), C.only(h.bone)) } hang(new THREE.CylinderGeometry(0.052 * k, 0.052 * k, 0.004 * k, 20), b, 0.34 * k, new THREE.Euler(0, 0, PI / 2), 0.0285 * k) },
    'travel-bag': (a, b) => { hang(new THREE.CapsuleGeometry(0.105 * k, 0.24 * k, 6, 16), a, 0.27 * k, new THREE.Euler(PI / 2, 0, 0)); for (const z of [-0.07, 0.07]) hang(new THREE.TorusGeometry(0.107 * k, 0.009 * k, 6, 20), b, 0.27 * k, undefined, 0, z * k); const h = palm(1), q = M(h.at, h.q); C.cord([V(0, -0.17 * k, -0.07 * k), V(0, -0.05 * k, -0.045 * k), V(0, 0, 0), V(0, -0.05 * k, 0.045 * k), V(0, -0.17 * k, 0.07 * k)].map(p => p.applyMatrix4(q)), 0.009 * k, b, C.only(h.bone)) },
    cushion: (a, b) => { hang(soft(0.06 * k, 0.27 * k, 0.3 * k), a, 0.2 * k); hang(box(0.004 * k, 0.02 * k, 0.27 * k), b, 0.16 * k, undefined, 0.029 * k); hang(box(0.004 * k, 0.02 * k, 0.27 * k), b, 0.24 * k, undefined, 0.029 * k); hang(new THREE.TorusGeometry(0.036 * k, 0.007 * k, 6, 14), shade(a, 0.75), 0.03 * k, new THREE.Euler(0, PI / 2, 0)) },
    programmes: (a, b) => { for (let i = 0; i < 4; i++) hang(box(0.007 * k, 0.21 * k, 0.15 * k), i % 2 ? shade(a, 0.9) : a, (0.085 + i * 0.002) * k, new THREE.Euler(0.05 * (i - 1.5), 0, 0), (i - 1.5) * 0.0075 * k); hang(box(0.002 * k, 0.05 * k, 0.12 * k), b, 0.035 * k, new THREE.Euler(0.075, 0, 0), 0.0165 * k); hang(new THREE.CylinderGeometry(0.03 * k, 0.03 * k, 0.002 * k, 18), b, 0.11 * k, new THREE.Euler(0, 0, PI / 2), 0.0165 * k) },
    folders: (a, b) => { hang(box(0.022 * k, 0.24 * k, 0.31 * k), a, 0.08 * k); hang(box(0.014 * k, 0.225 * k, 0.296 * k), b, 0.068 * k, undefined, 0.004 * k); hang(box(0.004 * k, 0.245 * k, 0.312 * k), shade(a, 0.86), 0.08 * k, undefined, 0.012 * k) },
    books: (a, b) => { hang(box(0.032 * k, 0.21 * k, 0.15 * k), a, 0.075 * k, new THREE.Euler(0.03, 0, 0), -0.014 * k); hang(box(0.026 * k, 0.19 * k, 0.135 * k), b, 0.07 * k, new THREE.Euler(-0.05, 0, 0), 0.017 * k); hang(box(0.022 * k, 0.186 * k, 0.139 * k), '#e6dfd0', 0.071 * k, new THREE.Euler(-0.05, 0, 0), 0.017 * k) },
    tray: (a, b) => { hang(box(0.035 * k, 0.27 * k, 0.4 * k), a, 0.13 * k); hang(box(0.036 * k, 0.21 * k, 0.34 * k), shade(a, 0.68), 0.13 * k, undefined, 0.004 * k); hang(box(0.038 * k, 0.03 * k, 0.4 * k), b, 0.012 * k) },
    roller: (a, b) => { hang(new THREE.CylinderGeometry(0.012 * k, 0.012 * k, 0.12 * k, 10), '#3a3c44', -0.02 * k); hang(new THREE.CylinderGeometry(0.0045 * k, 0.0045 * k, 0.2 * k, 6), a, 0.13 * k); hang(new THREE.CylinderGeometry(0.0045 * k, 0.0045 * k, 0.1 * k, 6), a, 0.23 * k, new THREE.Euler(PI / 2, 0, 0), 0, 0.045 * k); hang(new THREE.CylinderGeometry(0.03 * k, 0.03 * k, 0.21 * k, 16), b, 0.28 * k, new THREE.Euler(PI / 2, 0, 0), 0, 0) },
  }
  function cap(a: string, b: string, dir: 1 | -1) {
    const y0 = y.brow + 0.012 * k, top = B.crown + 0.034 * k, hd = C.only('head')
    C.sheet(26, 9, (u, v) => { const yy = y0 + (top - y0) * Math.sin(v * PI / 2), p = B.head.at(y0 + (Math.min(yy, B.crown - 0.06 * k) - y0) * 0.4, u * PI * 2, 0.008 * k), s = Math.pow(Math.max(0, Math.cos(v * PI / 2)), 0.66); p.x *= s; p.z = headC.z + (p.z - headC.z) * s; p.y = yy; return p }, a, hd)
    C.sheet(26, 1, (u, v) => B.head.at(y0 + 0.012 * k * v, u * PI * 2, 0.011 * k), shade(a, 0.8), hd)
    // the peak: a tongue that bends down at its sides
    for (const under of [0, 1]) C.sheet(12, 5, (u, v) => { const th = (u - .5) * 1.75, p = B.head.at(y0 + 0.004 * k, th + (dir < 0 ? PI : 0), 0.006 * k), out = v * 0.09 * k * Math.pow(Math.cos((u - .5) * PI), 0.45); p.z += dir * out; p.y += -out * 0.16 - 0.016 * k * Math.pow(Math.abs(u - .5) * 2, 2) * v - under * 0.004 * k; return p }, under ? shade(a, 0.6) : a, hd)
    C.solid(new THREE.SphereGeometry(0.007 * k, 8, 6), M(V(0, top, headC.z)), shade(a, 0.8), [['head', 1]])
    const f = B.head.at(y0 + 0.042 * k, 0, 0.012 * k); if (dir > 0) C.solid(new THREE.CylinderGeometry(0.017 * k, 0.017 * k, 0.005 * k, 16), M(f, new THREE.Euler(PI / 2 - 0.35, 0, 0)), b, [['head', 1]]); else C.sheet(8, 1, (u, v) => { const q = B.head.at(y0 + (0.012 + 0.03 * Math.sin(u * PI)) * k - v * 0.007 * k, (u - .5) * 0.8, 0.013 * k); return q }, b, hd)
  }
  /** a leather jacket hangs open: two fronts standing off the shirt, the lapels folded back on them, and the collar round the neck. Painted on
   *  the shirt it was a tight jumper with stripes (owner on Melanie, 27.12.2026) */
  function openJacket(a: string) {
    const hem = y.waist - 0.02 * k, top = y.neck - 0.03 * k, cz = T.cz(y.neck), lit = '#' + new THREE.Color(a).multiplyScalar(1.9).getHexString(), zip = '#8d8a84'
    /** the opening's edge: narrow at the waist, wide over the chest, up beside the neck */
    const edge = (v: number) => 0.52 - 0.1 * Math.sin(v * PI) + 0.12 * (1 - v)
    const front = (s: 1 | -1, v: number, th: number, off: number) => { const yy = hem + (top - hem) * v, up = ss(0.72, 1, v), p = T.at(yy, s * th, off * k); return up > 0 ? p.lerp(V(s * (0.07 + 0.075 * (th - edge(v))) * k, y.neck + (0.014 - 0.03 * (th - edge(v))) * k, cz + (0.045 - 0.05 * (th - edge(v))) * k), up * up) : p }
    for (const s of [1, -1] as const) {
      C.sheet(7, 16, (u, v) => front(s, v, edge(v) + 0.95 * u, 0.026 - 0.018 * u * u), (_u, v) => v < .07 ? lit : a)
      C.sheet(1, 16, (u, v) => front(s, v * .52, edge(v * .52) - 0.012 + 0.03 * u, 0.0275), zip)
      // the lapel: its fold is the edge itself, its point over the breast
      C.sheet(5, 12, (u, v) => { const h = 0.5 + 0.47 * v, w = 0.62 * ss(0, .72, v) * (1 - 0.45 * ss(.74, 1, v)); return front(s, h, edge(h) - 0.012 + w * u, 0.033 + 0.012 * Math.sin(u * PI) - 0.004 * u) }, (u) => u > .82 ? a : lit)
    }
    // the shirt under it has a rim of its own round the neck
    C.sheet(20, 3, (u, v) => { const th = (u - .5) * 3.4, yy = y.neck - (0.06 - 0.034 * v + 0.012 * Math.max(0, Math.cos(th))) * k; return T.at(yy, th, (0.007 - 0.002 * v) * k) }, o.top.b, C.only('spine_03'))
    C.sheet(22, 5, (u, v) => { const th = PI + (u - .5) * 2 * (PI - 0.62), fr = Math.cos(th), r = (0.082 + 0.026 * v * Math.max(0.35, 1 + fr)) * k; return V(Math.sin(th) * r, y.neck + (0.022 + 0.034 * Math.max(0, -fr) - 0.052 * v * v + 0.014 * Math.sin(v * PI)) * k, cz + 0.012 * k + fr * r * .86) }, (u, v) => v > .84 ? a : lit, C.only('spine_03'))
  }
  /** the turn of a scarf round the neck: a rolled collar, open at the front by `open` */
  function collar(a: string, b: string, open: number) {
    const cz = T.cz(y.neck) - 0.002 * k, w = (): Bind => [['spine_03', 0.6], ['neck_01', 0.4]]
    C.sheet(20, 7, (u, v) => { const th = open * 0.6 + u * (PI * 2 - open * 1.2), an = v * PI * 2, r = (0.078 + 0.016 * Math.cos(an)) * k + over * 0.6, f = Math.cos(th); return V(Math.sin(th) * r * 1.04, y.neck + (0.012 - 0.03 * Math.max(0, f)) * k + Math.sin(an) * 0.027 * k, cz + f * r * 1.02) }, u => Math.floor(u * 11) % 2 ? b : a, w)
  }
  function neckCord(p: THREE.Vector3, r: number, hex: string, flat = false) {
    const n = B.bones.indexOf('neck_01'), nape = n < 0 ? T.cz(y.neck) : new THREE.Vector3().setFromMatrixPosition(B.rest[n]!).z
    const cz = T.cz(y.neck), mid = (s: number) => T.at((p.y + y.neck) / 2 - 0.01 * k, s * 0.24, 0.01 * k + over), top = (s: number) => V(s * 0.07 * k, y.neck + 0.008 * k, cz + 0.012 * k), pts = [p, mid(1), top(1), V(0, y.neck + 0.012 * k, /* on the nape, not behind it */ Math.max(cz - 0.07 * k, nape - 0.062 * k)), top(-1), mid(-1), p]
    // over the shoulder it lies on the cloth: between its points it went through the seam and was gone
    const line = new THREE.CatmullRomCurve3(pts).getPoints(26); for (const q of line) if (q.y > y.neck - 0.07 * k) { let h = q.y; for (const e of B.cloth.pts) if (Math.hypot(e.x - q.x, e.z - q.z) < 0.012 * k && e.y - q.y < 0.035 * k) h = Math.max(h, e.y + r + 0.003 * k); q.y = h }
    if (flat) C.strap(line, r * 2.2, hex, C.hung); else C.cord(line, r, hex, C.hung)
  }
  function apron(a: string, b: string, full: boolean) {
    const y0 = full ? y.chest + 0.06 * k : y.waist + 0.0 * k, y1 = y.knee - 0.02 * k, yw = y.waist
    C.sheet(18, 26, (u, v) => { const yy = y0 + (y1 - y0) * v, half = yy > yw ? 0.42 + (1.28 - 0.42) * ss(y0, yw, yy) : 1.28, th = (u - .5) * 2 * half; const p = T.at(Math.max(yy, y.hip - 0.02 * k), th, (0.016 + 0.024 * ss(yw, y.hip, yy)) * k + 0.003 * k * Math.sin(u * 19) * ss(yw, y1, yy)); p.y = yy; return p }, (u, v) => u < .02 || u > .97 || v > .975 ? b : a, C.panel)
    ring(yw - 0.012 * k, yw + 0.012 * k, 0.016 * k, b)
    // the pocket, and the loop round his neck
    C.sheet(8, 4, (u, v) => { const yy = y.hip + 0.0 * k - 0.13 * k * v; const p = T.at(Math.max(yy, y.hip - 0.02 * k), (u - .5) * 0.95, 0.03 * k + 0.006 * k * Math.sin(u * PI)); p.y = yy; return p }, (_u, v) => v < .1 ? b : shade(a, 0.9), C.panel)
    if (full) for (const s of [-1, 1]) C.strap([T.at(y0, s * 0.4, 0.014 * k), T.at(y.neck - 0.05 * k, s * 0.42, 0.012 * k), V(s * 0.078 * k, y.neck + 0.012 * k, T.cz(y.neck)), V(s * 0.03 * k, y.neck + 0.01 * k, T.cz(y.neck) - 0.075 * k)], 0.02 * k, b)
    const kn = T.at(yw, PI, 0.022 * k); C.solid(soft(0.03 * k, 0.026 * k, 0.02 * k), M(kn), b, [['spine_01', 1]]); for (const s of [-1, 1]) C.sheet(1, 5, (u, v) => { const q = T.at(yw - 0.15 * k * v, PI + s * (0.06 + 0.1 * v), 0.02 * k); q.x += (u - .5) * 0.018 * k; return q }, b)
  }
  if (o.top.cut === 'biker' && !loose) openJacket(o.top.a)
  for (const p of o.pieces) cut[p.id](p.a, p.b)
  return C.mesh()
}

/** a tube along a limb with its measurements on it, bound to its two bones: long sleeves over a short one, bare legs under shorts */
function tube(l: Limb, t0: number, t1: number, r: (t: number, a: number) => number, bones: string[], names: [string, string], nu: number, nv: number, coat: (p: THREE.Vector3, t: number) => [number, number, number, number], bend: number): THREE.BufferGeometry {
  const L1 = l.b.distanceTo(l.a), L = L1 + l.c.distanceTo(l.b), d1 = l.b.clone().sub(l.a).normalize(), d2 = l.c.clone().sub(l.b).normalize(), kn = L1 / L, pos: number[] = [], co: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], d = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), i0 = Math.max(0, bones.indexOf(names[0])), i1 = Math.max(0, bones.indexOf(names[1]))
  for (let j = 0; j <= nv; j++) { const t = t0 + (t1 - t0) * j / nv, low = t > kn, c = (low ? l.b : l.a).clone().addScaledVector(low ? d2 : d1, (low ? t - kn : t) * L), f = ss(kn - bend, kn + bend, t); d.copy(d1).lerp(d2, f).normalize(); a.set(0, 0, 1).addScaledVector(d, -d.z).normalize(); b.copy(a).cross(d)
    for (let i = 0; i <= nu; i++) { const an = i / nu * PI * 2, q = r(t, an), p = c.clone().addScaledVector(a, Math.cos(an) * q).addScaledVector(b, Math.sin(an) * q); pos.push(p.x, p.y, p.z); co.push(...coat(p, t)); si.push(i0, i1, 0, 0); sw.push(1 - f, f, 0, 0) } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCoat', new THREE.Float32BufferAttribute(co, 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals()
  const N = g.getAttribute('normal'); for (let j = 0; j <= nv; j++) { const x = j * (nu + 1), y = x + nu; const n = V(N.getX(x) + N.getX(y), N.getY(x) + N.getY(y), N.getZ(x) + N.getZ(y)).normalize(); N.setXYZ(x, n.x, n.y, n.z); N.setXYZ(y, n.x, n.y, n.z) }
  return g
}
/** how wide a short sleeve may be under a long one: from his own shoulder down to his forearm and a little cloth; its flared hem made a balloon over the elbow */
const slim = (B: Body, l: Limb, t: number) => { const end = B.sleeve, top = l.r(0.2), low = Math.min(top, l.r(Math.min(0.9, end + 0.12)) + 0.014 * B.k); return t < 0.2 ? Infinity : top + (low - top) * clamp((t - 0.2) / (end - 0.2), 0, 1) }
/** the wide short sleeve of a body, drawn in for the long one that goes over it (`longSleeve` measures the same) */
export function snug(g: THREE.BufferGeometry, B: Body, space: THREE.Matrix4): THREE.BufferGeometry {
  const P = g.getAttribute('position').clone() as THREE.BufferAttribute, back = space.clone().invert(), p = V(0, 0, 0), o = V(0, 0, 0), d = V(0, 0, 0)
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i).applyMatrix4(space); const l = B.arms[p.x >= 0 ? 0 : 1]!, L1 = l.b.distanceTo(l.a), L = L1 + l.c.distanceTo(l.b)
    d.copy(l.c).sub(l.b).normalize(); const low = o.copy(p).sub(l.b).dot(d) > 0; if (!low) d.copy(l.b).sub(l.a).normalize()
    const from = low ? l.b : l.a, s = o.copy(p).sub(from).dot(d), t = ((low ? L1 : 0) + s) / L; const wide = o.addScaledVector(d, -s).length(), may = slim(B, l, t); if (wide <= may || wide > l.r(t) * 1.4 + 0.02 * B.k) continue
    p.sub(o).addScaledVector(o, may / wide).applyMatrix4(back); P.setXYZ(i, p.x, p.y, p.z)
  }
  g.setAttribute('position', P); return g
}
/** the rest of a long sleeve on an arm whose own top stops at the elbow: over his own sleeve, to the wrist, with a cuff */
export function longSleeve(B: Body, side: 0 | 1, lite: boolean): THREE.BufferGeometry {
  const l = B.arms[side]!, k = B.k, f = B.frame
  // over his own sleeve as far as it goes, then easing down to a cuff: the arm under it is thinner than the sleeve was
  const end = B.sleeve, own = (t: number, a: number) => Math.min(l.rd(t, a), slim(B, l, t)), hemR = (a: number) => Math.min(Math.max(l.rd(end - 0.06, a), l.rd(end, a), l.rd(end + 0.03, a)), slim(B, l, end))
  return tube(l, 0.1, 0.985, (t, a) => { const arm = l.r(Math.max(t, Math.min(0.9, end + 0.12))) + 0.009 * k, up = own(t, a) + (hemR(a) - own(t, a)) * ss(end - 0.22, end - 0.04, t) + 0.006 * k, r = t < end + 0.02 ? up : Math.max(arm, hemR(a) + 0.006 * k + (arm - hemR(a) - 0.006 * k) * ss(end + 0.02, Math.min(0.94, end + 0.42), t)); return r + (0.0016 * Math.sin(t * 58 + a * 2) * ss(end, end + 0.1, t) - 0.004 * ss(0.92, 0.96, t) - 0.007 * ss(0.17, 0.1, t)) * k }, B.bones, side ? ['upperarm_r', 'lowerarm_r'] : ['upperarm_l', 'lowerarm_l'], lite ? 10 : 18, lite ? 14 : 34, (p, t) => { const q = armAt(f.arms[side]!, p); return [q.out / k, (p.y - f.hem) / k, q.z / k, Math.max(t, 0.17)] }, 0.09)
}
/** his own leg from over the knee to the shoe: a calf where a calf is */
export function bareLeg(B: Body, side: 0 | 1, lite: boolean, from: number, /** a sock takes over from here */ to = 1.02): THREE.BufferGeometry {
  const l = B.legs[side]!, k = B.k, uv = B.skinUv, heel = (t: number, a: number) => 0.0035 * ss(0.86, 0.93, t) * (1 - Math.cos(a)) * k, th = B.arms[side]!.r(0.2) / k
  const w = clamp(th / 0.052, 0.8, 1.2)
  const prof = (t: number, a: number) => { const knee = Math.exp(-Math.pow((t - 0.5) / 0.05, 2)), calf = Math.exp(-Math.pow((t - 0.66) / 0.12, 2)), front = Math.cos(a), base = t < 0.5 ? 0.056 + (0.5 - t) * 0.06 : 0.05 - (t - 0.5) * 0.036; return (base + 0.003 * knee * (1 + front) + 0.011 * calf * (0.6 - 0.75 * front)) * w * k }, under = (t: number, a: number) => Math.min(prof(t, a), l.rd(t, a) - 0.004 * k - 0.012 * k * ss(0.5, 0.44, t)) + heel(t, a)
  const g = tube(l, from, to, under, B.bones, side ? ['thigh_r', 'calf_r'] : ['thigh_l', 'calf_l'], lite ? 10 : 18, lite ? 12 : 26, p => [p.x / k, p.y / k, p.z / k, 0], 0.08)
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({length: g.getAttribute('position').count}, () => [uv.x, uv.y]).flat(), 2))
  return g
}
/** a sock rolled at the ankle */
export function sock(B: Body, side: 0 | 1, lite: boolean): THREE.BufferGeometry {
  const l = B.legs[side]!, k = B.k, w = clamp(B.arms[side]!.r(0.2) / k / 0.052, 0.8, 1.2); return tube(l, 0.84, 1.03, t => (0.0425 - (t - 0.84) * 0.03 + 0.001 * Math.sin(t * 160) + (t < 0.87 ? 0.0025 : 0)) * w * k, B.bones, side ? ['thigh_r', 'calf_r'] : ['thigh_l', 'calf_l'], lite ? 8 : 14, 5, p => [p.x / k, p.y / k, p.z / k, 0], 0.08)
}
/** the collar of a high pair, over the sock */
export function ankle(B: Body, side: 0 | 1, lite: boolean, /** an ankle boot fills its own opening under the trouser leg (without it the pair read as clogs) */ boot = false): THREE.BufferGeometry {
  const l = B.legs[side]!, k = B.k, w = clamp(B.arms[side]!.r(0.2) / k / 0.052, 0.8, 1.2); return tube(l, boot ? 0.945 : 0.87, boot ? 1.06 : 1.09, boot ? (t, a) => (0.03 + (0.013 + 0.014 * Math.max(0, Math.cos(a))) * ss(0.955, 1.03, t)) * w * k : t => (t < 0.89 ? 0.047 : t < 1 ? 0.045 : 0.045 - (t - 1) * 0.1) * w * k, B.bones, side ? ['thigh_r', 'calf_r'] : ['thigh_l', 'calf_l'], lite ? 8 : 14, 5, p => [p.x / k, p.y / k, p.z / k, 0], 0.08)
}
/** a skirt from the waist to under the knee, bound to the hips and carried by both thighs */
export function skirt(B: Body, lite: boolean, long = 0.0, stout = false): THREE.BufferGeometry {
  const C = new Cutter(B, h => new THREE.Color(h), lite), {k, y, trunk: T} = B, y0 = y.waist + (stout ? 0.045 : -0.01) * k, y1 = y.knee - (0.05 + long) * k
  C.sheet(36, 18, (u, v) => { const th = u * PI * 2, yy = y0 + (y1 - y0) * v, hy = Math.max(yy, y.hip - 0.05 * k), off = (0.005 + 0.007 * ss(0, 0.2, v)) * k, hip = T.at(hy, th, off + (yy < hy && yy > y.knee ? clamp(T.r(yy, th) - T.r(hy, th), 0, 0.012 * k) : 0) /* (what stands far out of the thigh is a hand that hung there, not the thigh) */).lerp(T.at(yy, th, off), 1 - ss(0, 0.26, v)) /* (at her waist it is her waist, not her hips) */, f = ss(0.2, 1, v); hip.x *= 1 + 0.06 * f; if (stout) { const w = 0.8 + 0.2 * ss(0, 0.3, v); hip.x *= w; hip.z = T.cz(yy) + (hip.z - T.cz(yy)) * w } hip.z = T.cz(yy) + (hip.z - T.cz(yy)) * (1 + 0.16 * f) + 0.005 * k * Math.sin(th * 9) * f; hip.y = yy; return hip }, '#ffffff')
  const g = C.mesh()!, P = g.getAttribute('position'), at = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) at.set([P.getX(i) / k, P.getY(i) / k, (P.getZ(i) - T.cz(0)) / k, 0], i * 4)
  g.setAttribute('aCoat', new THREE.BufferAttribute(at, 4)); g.deleteAttribute('color'); return g
}

/** the body without what its clothes hide: its own shins under shorts (`bareLeg` made the leg whole), and the arm as far as the
 *  sleeve covers it (`arm`, 0 … 1), so no elbow comes through the cloth when he moves */
export function trimBody(m: THREE.SkinnedMesh, B: Body, space: THREE.Matrix4, o: {shins: boolean; arm: number; /** under a skirt: the leg over this height is not drawn */ over: number; /** nor her belly under a high waistband */ belly?: boolean}): THREE.BufferGeometry {
  const g = m.geometry, bones = m.skeleton.bones, leg = bones.map(b => /^(thigh|calf|foot|ball)_/.test(b.name)), arm = bones.map(b => /^(clavicle|upperarm|lowerarm|hand)_/.test(b.name)), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), n = g.getAttribute('position').count, gone = new Uint8Array(n), p = V(0, 0, 0)
  for (let i = 0; i < n; i++) { let wl = 0, wa = 0; for (let q = 0; q < 4; q++) { const w = W.getComponent(i, q), j = J.getComponent(i, q); if (leg[j]) wl += w; if (arm[j]) wa += w }
    if (o.shins && (wl > 0.5 || wa < 0.1 && (m.getVertexPosition(i, p), p.applyMatrix4(space).y < B.y.knee))) gone[i] = 1
    else if (wl > 0.5 && o.over < Infinity && (m.getVertexPosition(i, p), p.applyMatrix4(space).y > o.over)) gone[i] = 1
    else if ((o.over < B.y.knee * 0.8 || o.belly) && wa < 0.1 && (m.getVertexPosition(i, p), p.applyMatrix4(space).y > o.over && p.y < (o.belly ? B.frame.hem + 0.05 * B.k : B.y.hip + 0.06 * B.k))) gone[i] = 1 // the hips, under long trousers
    else if (o.arm > 0 && wa > 0.35) { m.getVertexPosition(i, p); p.applyMatrix4(space); const a = B.frame.arms[p.x >= 0 ? 0 : 1]!; if (p.sub(a.p).dot(a.ax) / a.len < o.arm) gone[i] = 1 } }
  const I = g.index, c = I ? I.count : n, keep: number[] = []
  for (let i = 0; i < c; i += 3) { const x = I ? I.getX(i) : i, y = I ? I.getX(i + 1) : i + 1, z = I ? I.getX(i + 2) : i + 2; if (!(gone[x] && gone[y] && gone[z])) keep.push(x, y, z) }
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.morphAttributes = g.morphAttributes; out.morphTargetsRelative = g.morphTargetsRelative; out.setIndex(keep); return out
}
/** the head's own skin runs down over his shoulders: what lies outside the ring of a collar is under his clothes, and came through them beside it */
export function trimNeck(m: THREE.SkinnedMesh, B: Body, space: THREE.Matrix4): THREE.BufferGeometry {
  const g = m.geometry, I = g.index, n = g.getAttribute('position').count, off = new Uint8Array(n), p = V(0, 0, 0), keep: number[] = [], z = B.trunk.cz(B.y.neck)
  // (over the collar bones the ring is wider than under the cloth: a broad man's collar stands off his neck, and one saw into the shirt through the gap. 27.12.2026)
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, p); p.applyMatrix4(space); const wide = p.y > B.y.neck - 0.07 * B.k ? 1.3 : 1; if (p.y < B.y.neck + 0.03 * B.k && Math.hypot(p.x, (p.z - z) * 0.8) > 0.078 * wide * B.k && (p.z < z + 0.02 * B.k || Math.abs(p.x) > 0.07 * wide * B.k)) off[i] = 1 }
  for (let i = 0; i < (I ? I.count : n); i += 3) { const [x, y, w] = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q) as [number, number, number]; if (!(off[x] || off[y] || off[w])) keep.push(x, y, w) }
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.morphAttributes = g.morphAttributes; out.morphTargetsRelative = g.morphTargetsRelative; out.setIndex(keep); return out
}
/** a pair without what it has over the ankle (`top`): the sock is there under shorts, and a trouser leg is not pierced */
export function lowShoes(m: THREE.SkinnedMesh, B: Body, space: THREE.Matrix4, top: number): THREE.BufferGeometry {
  const g = m.geometry, I = g.index, n = g.getAttribute('position').count, high = new Uint8Array(n), p = V(0, 0, 0), keep: number[] = []
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, p); if (p.applyMatrix4(space).y > top * B.k) high[i] = 1 }
  for (let i = 0; i < (I ? I.count : n); i += 3) { const [x, y, z] = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q) as [number, number, number]; if (!(high[x] || high[y] || high[z])) keep.push(x, y, z) }
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.setIndex(keep); return out
}
/** a body whose own top ends above the waistband (the heavy woman's) */
export const cropped = (B: Body) => B.frame.hem - B.y.hip > 0.09 * B.k
/** the rest of such a top, down into the waistband: her own waist a few millimetres out, so it bends exactly as she does */
export function tuckedHem(m: THREE.SkinnedMesh, B: Body, space: THREE.Matrix4, coated: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = m.geometry, I = g.index, P = g.getAttribute('position'), N = g.getAttribute('normal'), n = P.count, on = new Uint8Array(n), pos = new Float32Array(n * 3), p = V(0, 0, 0), d = V(0, 0, 0), keep: number[] = [], out1 = 0.004 * B.k / space.getMaxScaleOnAxis()
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).addScaledVector(d.fromBufferAttribute(N, i), out1); pos.set([p.x, p.y, p.z], i * 3); m.getVertexPosition(i, p); p.applyMatrix4(space); if (p.y > B.y.hip + 0.04 * B.k && p.y < B.frame.hem + 0.05 * B.k && Math.abs(p.x) < 0.24 * B.k) on[i] = 1 }
  for (let i = 0; i < (I ? I.count : n); i += 3) { const [x, y, z] = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q) as [number, number, number]; if (on[x] && on[y] && on[z]) keep.push(x, y, z) }
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(coated.attributes)) out.setAttribute(name, a); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setIndex(keep); return out
}
