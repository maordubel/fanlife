/**
 * LIFE · the acts in the street — EYE LEVEL, drawn (`lib/life/hood/acts3d/level.ts`). One place seen from two heights:
 * from above shirts, a flag and the gate; from below legs, shoes and the light that lies on the concrete between them.
 *
 *   father  the forecourt of the gate late in the afternoon: everybody stands and waits, in the club's colours
 *           (`late`: the same place after the last whistle, under its two lamps, with no sun to throw a shade)
 *   third   the car park of somebody else's ground at night: everybody walks, in nobody's colours, under two lamps
 *
 * Reused: the Blender gate, street, car park, flag and folded paper; the walkers of the period; the cast's bodies.
 * Made here: the shoes. A far body has a foot of ten triangles and here a shoe is the whole story, so near him every foot
 * is dressed: where the walkers' own feet are is read once from their four moments, and a shoe goes with each.
 * Budget: one painted mesh a place, four instanced bodies drawn only before the lens, counts packed, no new light. Paint, ground and cues are the film stock's (`film.ts`).
 */
import * as THREE from 'three'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {folkAt, type LevelFolk, type LevelScene} from '@/lib/life/hood/acts3d/level'
import type {ArenaFrame} from '@/lib/life/hood/acts3d/types'
import {GAIN} from './film'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const smooth = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6, LOOK.denim, LOOK.fabricShade] as const
const SHOES = {father: [LOOK.inkDark, LOOK.paper, LOOK.steelDark, LOOK.leather, LOOK.silver, LOOK.denim], third: [LOOK.leather, LOOK.woodDark, LOOK.wood, LOOK.inkDark, LOOK.woodGrain, LOOK.leather]} as const
/** his shoes, nobody's colour on any terrace: violet, white soles */
const HIS = {upper: '#7a64c8', sole: '#f3f0ea', lace: '#e9e3f7'}
/** a child's body made of a grown one: how tall, and how much too big his shoes are */
const TWIN = 0.74
/** the child's own feet as he stands, for the frame before their bones are found: aside, ahead, how high the ankle is over the ball */
const STAND = {out: 0.08, ahead: 0.055, rise: 0.043}
type Shod = {im: THREE.InstancedMesh; i: number; side: 1 | -1; at: {u: number; v: number}; size: number; walks: boolean}
type Bones = Record<string, THREE.Object3D>

/** where the two feet of a walker are at his four moments: aside, up, ahead, and how the foot is tipped */
type Feet = {at: Float32Array; /** the moment both of them are nearest the ground: how a man who waits stands */ rest: number}
function feetOf(g: THREE.BufferGeometry): Feet | null {
  const steps = ['position', 'aStep1', 'aStep2', 'aStep3'].map(k => g.getAttribute(k) as THREE.BufferAttribute | undefined); if (steps.some(a => !a)) return null
  const p = steps[0]!, at = new Float32Array(32)
  for (let f = 0; f < 2; f++) {
    const mine: number[] = []; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.13 && (p.getX(i) > 0) === (f === 0)) mine.push(i)
    if (mine.length < 6) return null
    // (the walkers face −z: the toe is the least of it)
    mine.sort((a, b) => p.getZ(a) - p.getZ(b)); const n = Math.max(2, Math.floor(mine.length / 4)), toe = mine.slice(0, n), heel = mine.slice(-n)
    steps.forEach((a, k) => { const mean = (ids: number[], c: 'getX' | 'getY' | 'getZ') => ids.reduce((s, i) => s + a![c](i), 0) / ids.length, low = Math.min(...mine.map(i => a!.getY(i))), dy = mean(toe, 'getY') - mean(heel, 'getY'), dz = mean(heel, 'getZ') - mean(toe, 'getZ'); at.set([mean(mine, 'getX'), Math.max(0, low), (mean(toe, 'getZ') + mean(heel, 'getZ')) / 2, Math.atan2(dy, Math.max(0.05, dz))], (f * 4 + k) * 4) })
  }
  let rest = 0, best = 9; for (let i = 0; i < 40; i++) { const t = i / 40, v = Math.abs(foot(at, 0, t, 1)) + Math.abs(foot(at, 1, t, 1)) + 0.5 * Math.abs(foot(at, 0, t, 2) - foot(at, 1, t, 2)); if (v < best) { best = v; rest = t } }
  return {at, rest}
}
/** one number of one foot, between two of the four moments (the walkers' own shader does the same) */
function foot(a: Float32Array, f: number, go: number, c: number): number { const x = (go - Math.floor(go)) * 4, k = Math.floor(x) % 4, i = f * 16 + c; return a[i + k * 4]! + (a[i + ((k + 1) % 4) * 4]! - a[i + k * 4]!) * (x - Math.floor(x)) }

export function drawLevel(o: PictureKit): ActPicture {
  const {lite, accent, chalk} = o, {group, mk, inst, more, clear, sent, piece, part, built, shades, cues, close, film, gBox, gPlane, gFlat, TOWN, crowd, dress, pick} = o.bench
  const G = group('acts3d-level'), day = new THREE.Group(), night = new THREE.Group(), sunlit = new THREE.Group(), dark = new THREE.Group(); G.add(day, night, sunlit, dark)
  film.ground('asphalt', sunlit, {hour: 'evening'}); film.ground('asphalt', dark, {hour: 'night'})

  /* ─── the two places ─── */
  const gate = mk(gBox, o.stone, 'gate', day), street = inst(gBox, o.stone, 2, 'street', day), flags = inst(gBox, film.cloth, 6, 'flags', day, true)
  gate.position.set(0, 0, 5.4); gate.receiveShadow = street.receiveShadow = true
  const lot = mk(gBox, o.stone, 'lot', night), theirs = mk(gBox, o.stone, 'their-gate', night), bench = mk(gBox, o.paint, 'bench', night)
  theirs.position.set(0, -0.03, -6.2); theirs.rotation.y = Math.PI; lot.receiveShadow = theirs.receiveShadow = true
  { const slat = (y: number, z: number, d: number, pitch = 0) => part(new THREE.BoxGeometry(1.7, 0.035, d).rotateX(pitch).translate(0, y, z), TOWN.wood), leg = (x: number) => part(new THREE.BoxGeometry(0.06, 0.42, 0.42).translate(x, 0.21, 0), TOWN.steel)
    bench.geometry = built(slat(0.43, 0.12, 0.13), slat(0.43, -0.03, 0.13), slat(0.43, -0.18, 0.13), slat(0.66, -0.29, 0.13, 1.35), slat(0.82, -0.32, 0.13, 1.35), leg(-0.7), leg(0.7)) }

  /* ─── the people, their feet and their shoes ─── */
  const folk = crowd(G, lite ? 56 : 92, {step: true, up: true}), under = shades(lite ? 150 : 230, G, 'feet'), long = shades(lite ? 34 : 60, day, 'long-shade'), feet: (Feet | null)[] = [null, null, null, null]
  const half = (r: number, sx: number, sy: number, sz: number, z: number, c: string) => part(new THREE.SphereGeometry(r, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(sx, sy, sz).translate(0, 0.022, z), c)
  const sole = (c: string) => { const s = new THREE.Shape(); s.moveTo(-0.034, -0.14); s.quadraticCurveTo(0, -0.16, 0.034, -0.14); s.quadraticCurveTo(0.03, -0.03, 0.049, 0.06); s.quadraticCurveTo(0.048, 0.155, 0, 0.158); s.quadraticCurveTo(-0.048, 0.155, -0.049, 0.06); s.quadraticCurveTo(-0.03, -0.03, -0.034, -0.14); return part(new THREE.ExtrudeGeometry(s, {depth: 0.024, bevelEnabled: false, curveSegments: 3}).rotateX(-Math.PI / 2), c) }
  /** a shoe, its toe to −z as the walkers' are: heel, toe, the tongue and the neck a trouser goes into */
  const shoe = (upper: string, below: string, lace: string) => built(sole(below), half(0.05, 0.94, 1.15, 1.5, -0.075, upper), half(0.05, 0.82, 1.7, 1.35, 0.068, upper), part(new THREE.CylinderGeometry(0.036, 0.046, 0.075, 9, 1).translate(0, 0.085, 0.062), upper), ...[0, 1, 2].map(i => part(new THREE.BoxGeometry(0.05, 0.007, 0.012).rotateX(0.5).translate(0, 0.088 - 0.012 * i, -0.012 - 0.026 * i), lace)))
  // (the crowd's take their colour from the place: a light upper, a dark sole of the same)
  const shoes = inst(shoe('#ffffff', '#5a5a5a', '#c9c9c9'), o.paint, lite ? 76 : 136, 'shoes', G, true), gHis = shoe(HIS.upper, HIS.sole, HIS.lace), his = inst(gHis, o.paint, 6, 'his-shoes', G), held = mk(gHis, o.paint, 'his-shoe', G)
  const sock = inst(built(half(0.05, 1.02, 1.25, 1.75, -0.05, LOOK.paper), half(0.05, 0.95, 1.9, 1.45, 0.062, LOOK.paper)), o.paint, 1, 'sock', G)
  const papers = inst(gBox, o.paint, 1, 'paper', night), sheet = mk(gBox, o.paint, 'folded-paper', G); held.visible = sheet.visible = bench.visible = false

  /* ─── the light on the ground, and what answers him ─── */
  const light = film.guide({map: o.soft}), patches = inst(gFlat, light, lite ? 26 : 38, 'light', G, true), voice = cues(1, G, 'voice', {flat: true, real: true}), rings = cues(3, G, 'here', {flat: true}), way = cues(4, G, 'way', {flat: true, map: o.arrow}), looks = inst(gPlane, film.guide({map: o.soft}), 4, 'eye-line', G, true)

  let list: readonly LevelFolk[] | null = null, was = new Float32Array(0), lastT = 0
  const here = {u: 0, v: 0}, palm = new THREE.Vector3(), axis = new THREE.Vector3(), ball = new THREE.Vector3(), ankle = new THREE.Vector3(), where = new THREE.Vector3(), grow = new THREE.Vector3(), lean = new THREE.Euler(), spin = new THREE.Quaternion(), turn = new THREE.Matrix4()
  /** a shoe on each foot of a walker, at this moment of his step */
  const shod = (into: THREE.InstancedMesh, who: number, u: number, v: number, yaw: number, size: number, go: number, big: number, tint?: string, y = 0) => {
    const f = feet[who]; if (!f) return; const c = Math.cos(yaw), n = Math.sin(yaw)
    for (let i = 0; i < 2; i++) { const x = foot(f.at, i, go, 0) * size, z = foot(f.at, i, go, 2) * size; more(into, {u: u - (x * c + z * n), y: y + foot(f.at, i, go, 1) * size, v: v - x * n + z * c}, size * big, yaw - (i ? -1 : 1) * 0.09, 0, tint, 1, foot(f.at, i, go, 3) * 0.8) }
  }
  /** the whole scene this stands in: the street's sun is there, and the bodies of the cast */
  const top = () => { let x: THREE.Object3D = G; while (x.parent) x = x.parent; return x }
  /** he is dressed and the stage has let him in front of the lens (stage.ts → warmNew holds a new coat off its layer): never a pair of shoes with nobody in them */
  const stands = (im: THREE.Object3D) => !!im.userData.in && im.layers.isEnabled(0)
  /** the low sun as the street has it, so the light and the long shades between the legs lie the way his own shadow does */
  const sun = {yaw: 0.62, reach: 2, asked: false}
  function findSun() {
    sun.asked = true
    top().traverseVisible(o => { const l = o as THREE.DirectionalLight; if (!l.isDirectionalLight || !l.castShadow || l.intensity <= 0) return
      G.worldToLocal(l.target.getWorldPosition(ball)); G.worldToLocal(l.getWorldPosition(ankle)); ball.sub(ankle); const flat = Math.hypot(ball.x, ball.z); if (ball.y < -0.01 && flat > 0.01) { sun.yaw = Math.atan2(ball.x, ball.z); sun.reach = Math.min(3, Math.max(0.9, 1.7 * flat / -ball.y)) } })
  }
  /** a shoe for one foot of the child (1 his left, −1 his right): put where he stands, and in `hold` on the foot itself */
  const worn: Shod[] = []
  const dressed = (im: THREE.InstancedMesh, a: ArenaFrame['cast'][number], side: 1 | -1, size: number) => { const {out, ahead} = STAND, c = Math.cos(a.face), n = Math.sin(a.face), i = more(im, {u: a.at.u - c * out * side - n * ahead, y: 0.004, v: a.at.v - n * out * side + c * ahead}, size, a.face + Math.PI); if (i >= 0) worn.push({im, i, side, at: a.at, size, walks: !!a.pose.speed}) }
  /** the bones of his feet: looked for once in the whole scene, and again when the body is another one */
  let legs: Bones | null = null, sought = -9
  const near = (b: THREE.Object3D, at: Shod['at']) => { G.worldToLocal(b.getWorldPosition(ball)); return Math.hypot(ball.x + at.u, ball.z - at.v) < 0.55 && ball.y < 0.6 && ball.y > -0.3 }
  function legsOf(w: Shod, t: number): Bones | null {
    if (legs?.ball_l && near(legs.ball_l, w.at)) return legs
    if (Math.abs(t - sought) < 0.25) return null
    sought = t; legs = null; const all: Bones[] = []
    top().traverseVisible(o => { if (o.name !== 'pelvis') return; const b: Bones = {}; o.traverse(x => { if (/^(foot|ball)_[lr]$/.test(x.name)) b[x.name] = x }); if (b.ball_l && b.ball_r && b.foot_l && b.foot_r && near(b.ball_l, w.at)) all.push(b) })
    return legs = all[0] ?? null
  }
  /** each shoe on the foot it belongs to: the ball of the foot in the toe, tipped as the foot is */
  function put(w: Shod, t: number) {
    const b = legsOf(w, t); if (!b) { if (w.walks) { w.im.setMatrixAt(w.i, turn.makeScale(0, 0, 0)); w.im.instanceMatrix.needsUpdate = true } return }
    const s = w.side > 0 ? 'l' : 'r'; G.worldToLocal(b['ball_' + s]!.getWorldPosition(ball)); G.worldToLocal(b['foot_' + s]!.getWorldPosition(ankle))
    const dx = ball.x - ankle.x, dz = ball.z - ankle.z, long = Math.hypot(dx, dz) || 0.01, tip = Math.atan2(ankle.y - ball.y - STAND.rise, Math.max(0.03, long)), back = 0.068 * w.size
    where.set(ball.x - dx / long * back, Math.max(0.004, ball.y - 0.008 + Math.sin(Math.max(0, tip)) * back), ball.z - dz / long * back)
    w.im.setMatrixAt(w.i, turn.compose(where, spin.setFromEuler(lean.set(-tip, Math.atan2(-dx, -dz), 0, 'YXZ')), grow.setScalar(w.size))); w.im.instanceMatrix.needsUpdate = true
  }

  function draw(f: ArenaFrame) {
    if (f.scene.k !== 'level') return
    const s: LevelScene = f.scene, father = s.v === 'father', low = smooth(s.h), over = s.phase === 'end' || s.phase === 'come', film = f.t < 0.02, dt = f.t - lastT, still = f.still
    const lit = father && !s.late; day.visible = father; night.visible = !father; sunlit.visible = lit; dark.visible = !lit; lastT = f.t; worn.length = 0; if (lit && (dt < 0 || !sun.asked)) findSun()
    clear(street, flags, long, ...folk.step, ...folk.up, under, shoes, his, sock, papers, patches, voice, rings, way, looks)
    if (father) { for (let i = 0; i < 2; i++) more(street, {u: 0, y: -0.02, v: -17.1 - 8.5 * i}); for (let i = 0; i < 6; i++) more(flags, {u: [-4.6, -2.1, 0.7, 3.1, 5.2, -5.6][i]!, y: 0.95, v: [8.6, 9.8, 8.9, 9.9, 7.2, 5.4][i]!}, 1.18, 0.25 + (still ? 0 : 0.45 * Math.sin(f.t * 1.3 + i * 1.7)), still ? 0 : 0.12 * Math.sin(f.t * 1.7 + i), i % 3 === 1 ? o.cB : o.cA, 1) }

    /* who stands, and who walks: they step aside with their own weight, never in a jump */
    if (list !== s.folk) { list = s.folk; was = new Float32Array(s.folk.length * 2).fill(NaN) }
    const snap = film || dt < 0 || dt > 0.4, q = 1 - Math.exp(-Math.max(0, dt) * 7), eye = f.cam.at, lu = f.cam.look.u - eye.u, lv = f.cam.look.v - eye.v, L = Math.hypot(lu, lv) || 1, sung = s.out === 'sung'
    for (let i = 0; i < s.folk.length; i++) { if (lite && i % 3 === 2) continue
      const p = s.folk[i]!, w = p.who; if (!stands(folk.step[w]!)) continue
      folkAt(s, p, f.t, here); const a = was[i * 2]!, b = was[i * 2 + 1]!, near = Math.abs(here.v - b) < 3 && !snap
      const u = was[i * 2] = near ? a + (here.u - a) * q : here.u, v = was[i * 2 + 1] = near && !p.sp ? b + (here.v - b) * q : here.v
      const du = u - eye.u, dv = v - eye.v, d = Math.hypot(du, dv); if (d > 0.9 && (du * lu + dv * lv) / (d * L) < 0.6) continue
      // the ones beside a man on his knees look round; when he is found, they all do
      const hu = s.at.u - u, hv = s.at.v - v, r = Math.hypot(hu, hv), see = p.sp ? 0 : over ? smooth((5 - r) / 2) * 0.9 : Math.max(smooth(s.h * 2 - 1) * smooth((2.6 - r) / 0.9) * 0.45, s.voice < 2 ? Math.sin(Math.PI * s.voice / 2) * smooth((3.4 - r) / 1.2) * 0.8 : 0)
      const face = p.turn + wrap(Math.atan2(-hu, hv) - p.turn) * see, up = sung && folk.up[w]!.userData.in && wob(i * 3) < 0.25 + s.k0 * 0.7, hop = up && !still ? Math.abs(Math.sin(f.t * 7.5 + i)) * 0.09 : 0
      const im = (up ? folk.up : folk.step)[w]!, yaw = face + Math.PI, rest = feet[w]?.rest ?? 0, go = p.sp ? f.t * Math.abs(p.sp) / 1.45 + wob(i) : rest + (still ? 0 : 0.012 * Math.sin(f.t * 0.7 + i)), tint = father ? pick(p.tint) : COATS[p.tint % COATS.length]!
      const n = more(im, {u, y: hop, v}, p.size, yaw, p.sp || still ? 0 : 0.016 * Math.sin(f.t * 0.9 + i * 2), tint, 1 - 0.42 * low)
      if (n < 0) continue
      if (!up) folk.go[w]?.setX(n, go)
      more(under, {u, y: 0.018 + (i % 5) * 0.0006, v}, 0.92)
      if (lit && d < 9) more(long, {u: u - Math.sin(sun.yaw) * sun.reach * 0.5, y: 0.0165, v: v + Math.cos(sun.yaw) * sun.reach * 0.5}, [0.62, 1, sun.reach * 1.35], sun.yaw)
      if (!up && d < 7.5) shod(shoes, w, u, v, yaw, p.size, go, 1.06, SHOES[s.v][p.tint % 6]) }
    for (const a of [f.hero, ...f.cast]) more(under, {...a.at, y: 0.023}, a.pose.sit ? 1.3 : 0.9)

    /* the three places that matter */
    const m0 = s.marks[0]!, m1 = s.marks[1]!, passed = s.leg > 0 || s.phase === 'walk'
    if (father) {
      const one = folk.step[1]!, him = Math.atan2(-(s.at.u - m0.at.u), s.at.v - m0.at.v), face = passed || s.leg > 0 ? him : m0.yaw + 0.5, yaw = face + Math.PI, go = feet[1]?.rest ?? 0
      if (stands(one) && !over) { const n = more(one, {u: m0.at.u, y: 0, v: m0.at.v}, TWIN, yaw, 0, LOOK.fabric); if (n >= 0) folk.go[1]?.setX(n, go); more(under, {...m0.at, y: 0.024, v: m0.at.v}, 0.7); shod(his, 1, m0.at.u, m0.at.v, yaw, TWIN, go, 1.12) }
      if (s.shoe === 'lost' && s.leg < 2 && !over) { const p = {u: m1.at.u, y: 0.012, v: m1.at.v}; more(under, {...p, y: 0.026}, 0.42); more(his, {...p, y: 0.045}, 0.86, m1.yaw + 1.9, 1.25) }
      // his own two feet: one shoe, one sock; both before he ran, and both again at the end
      const kid = f.cast.find(c => c.who === 'kid'); if (kid) { const both = s.phase === 'let' || (s.shoe === 'on' && s.k0 > 1.1), k = 0.86; dressed(his, kid, 1, k); dressed(both ? his : sock, kid, -1, k) }
    } else {
      // three old men and one paper: they stand, and everybody goes round them
      for (let i = 0; i < 3; i++) { const w = (i * 2) % 4, im = folk.step[w]!; if (!stands(im)) break; const a = i * 2.1 + m0.yaw + 0.4, u = m0.at.u - Math.sin(a) * 0.56, v = m0.at.v + Math.cos(a) * 0.56, yaw = a + Math.PI + Math.PI, go = feet[w]?.rest ?? 0, n = more(im, {u, y: 0, v}, 0.95 + 0.02 * i, yaw, 0, [LOOK.coat4, LOOK.coat2, LOOK.coat6][i]); if (n >= 0) folk.go[w]?.setX(n, go); more(under, {u, y: 0.022, v}, 0.95); shod(shoes, w, u, v, yaw, 0.96, go, 1.1, LOOK.leather) }
      if (papers.userData.in) more(papers, {u: m0.at.u, y: 1.12, v: m0.at.v}, 2.3, m0.yaw + 0.8, 0.1, undefined, 1, 1.1)
      bench.visible = s.out === 'bench'; if (bench.visible) { const a = f.cast.find(c => c.who === 'dad'), b = f.cast.find(c => c.who === 'neighbour'); if (a && b) { bench.position.set(-(a.at.u + b.at.u) / 2, 0, (a.at.v + b.at.v) / 2); bench.rotation.y = a.face; more(under, {u: (a.at.u + b.at.u) / 2, y: 0.021, v: (a.at.v + b.at.v) / 2}, [2.3, 1, 1.3], a.face) } }
    }

    /* the light lies on the ground between them: seen from down there */
    light.opacity = lit ? 0.2 + 0.5 * low : 0.3 + 0.4 * low
    const warm = lit ? '#ffe0c6' : '#e8e4ee'
    if (lit) for (let i = 0; i < (lite ? 20 : 34); i++) more(patches, {u: -5.4 + 10.8 * wob(i * 5 + 1), y: 0.012, v: -4 + 11.5 * wob(i * 7 + 2)}, [0.38 + 0.4 * wob(i), 1, 2.6 + 2 * wob(i + 4)], sun.yaw, 0, warm)
    else { for (const x of [-8.6, 8.6]) more(patches, {u: x, y: 0.012, v: 4.1}, 9, 0, 0, warm); more(patches, {u: 0, y: 0.013, v: -8}, [13, 1, 7], 0, 0, warm); for (let i = 0; i < 9; i++) more(patches, {u: -5 + 10 * wob(i * 5 + 1), y: 0.014, v: -6 + 12 * wob(i * 7 + 2)}, [1 + wob(i), 1, 1.6 + wob(i + 4)], 0.3, 0, warm) }
    const at = s.marks[Math.min(s.leg, 2)]!; if (!over) more(patches, {...at.at, y: 0.016}, lit ? [1.3, 1, 2.5] : 2.6, lit ? sun.yaw : 0, 0, warm)

    /* what answers him: his breath closing in, his voice going out over the ground, and the way when he is lost himself */
    if (s.phase === 'look') {
      if (s.breath > 0) close(rings, more(rings, {...s.at, y: 0.035}, 1.9, 0, 0, s.breath > 0.7 ? accent : chalk), 1 - s.breath)
      if (s.open > 0.35) more(rings, {...at.at, y: 0.035}, 1.15, 0, 0, accent, smooth(s.open * 1.6 - 0.5))
      if (s.hint > 0.05) for (let i = 0; i < 3; i++) { const d = 0.95 + 0.42 * i; more(way, {u: s.at.u - Math.sin(at.yaw) * d, y: 0.036, v: s.at.v + Math.cos(at.yaw) * d}, 0.34, at.yaw + Math.PI, 0, accent, Math.min(1, Math.max(0, s.hint * 2.4 - 0.25 * i))) }
    }
    if (s.voice < 0.9) { const k = s.voice / 0.9; more(voice, {...s.at, y: 0.035}, 1.2 + 6.5 * smooth(k), 0, 0, chalk, 1 - k) }

    // two looks, each at its own height, until they are one line
    if (s.phase === 'meet') { const kidY = father ? 1.13 : 1.6, mine = 1.66 - 0.5 * s.h, a = s.yaw, gap = father ? 0.8 : 0.95, meet = smooth(s.level), line = (d: number, y: number, w: number, c: string) => more(looks, {u: s.at.u - Math.sin(a) * d, y, v: s.at.v + Math.cos(a) * d}, [w, 0.03 + 0.03 * meet, 1], a - Math.PI / 2, 0, c)
      const c = meet > 0.2 ? accent : chalk; line(gap * 0.52 - 0.02, mine, 0.2 + 0.12 * meet, c); line(gap * 0.52 + 0.12, kidY, 0.2 + 0.12 * meet, c) }
    for (const g of folk.go) if (g) g.needsUpdate = true
    sent(street, flags, long, ...folk.step, ...folk.up, under, shoes, his, sock, papers, patches, voice, rings, way, looks)
  }

  /* what lies in a hand, and what is on his feet */
  function hold(f: ArenaFrame, grip: Parameters<NonNullable<ActPicture['hold']>>[1]) {
    if (f.scene.k !== 'level') return
    for (const w of worn) put(w, f.t)
    const s: LevelScene = f.scene, lay = (m: THREE.Mesh, who: string, side: 'l' | 'r', size: number, off: number) => { m.visible = grip(who, side, palm, axis); if (!m.visible) return; G.updateWorldMatrix(true, false); m.scale.setScalar(size); m.position.copy(G.worldToLocal(palm)); m.position.y += off }
    held.visible = false; if (s.v === 'father' && s.shoe === 'hand' && s.out !== 'sung') { lay(held, 'hero', 'r', 0.86, -0.02); held.rotation.set(0.35, s.yaw + 2.4, 0.2) }
    const dad = f.cast.find(c => c.who === 'dad'), up = !!dad?.pose.reachR && dad.pose.reachR.y > 1.7
    sheet.visible = false; if (sheet.userData.in && dad && !dad.pose.sit && (s.v === 'father' || s.phase === 'let' || up)) { lay(sheet, 'dad', s.v === 'father' ? 'l' : 'r', 2, up ? 0.1 : 0); sheet.rotation.set(up ? 1.45 : 0.7, dad.face, up && !f.still ? 0.3 * Math.sin(f.t * 5) : 0.1, 'YXZ') }
  }

  let asked: Promise<unknown> | null = null
  const paper = {...TOWN, club: LOOK.paperDark}
  function need() {
    if (asked || typeof window === 'undefined') return
    asked = Promise.all([piece('gate', gate, TOWN, GAIN.evening), piece('street', street, TOWN, GAIN.evening), piece('flag', flags, {...TOWN, cloth: '#ffffff'}), piece('lot', lot, TOWN, GAIN.night), piece('gate', theirs, {...TOWN, club: LOOK.fabricShade}, GAIN.night), piece('goods-paper', papers, paper), piece('goods-paper', sheet, paper),
      dress(folk).then(() => { folk.step.forEach((im, w) => { if (im.userData.in) feet[w] = feetOf(im.geometry) }) })]).then(all => { if (all.some(x => x === false) || !folk.step.every(im => im.userData.in)) asked = null })
  }
  return {group: G, need, come: async () => { need(); await asked }, draw, hold}
}
