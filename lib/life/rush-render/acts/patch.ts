/**
 * LIFE · the acts in the street — TILL THE GLASS COMES, drawn (`lib/life/hood/acts3d/patch.ts`). The neighbour's window from
 * the street: the wall, the empty frame, the open shutters, and our own kitchen behind it with the lamp on. The pieces are the
 * side of a Leah box (`scripts/life/products/board.mjs`); the papers on the fridge and on the wall are the town's own sheet.
 * What he is working on is light: it comes out through whatever is still open, blade by blade, and goes as he closes it. No
 * lamp is added to the scene: the blades are read from a small mask of what hangs in the hole.
 */
import * as THREE from 'three'
import {BALL_AT, CRATE, FLAT, heldV, HOLE, LIP, WALL, type Cut, type P2, type PatchScene} from '@/lib/life/hood/acts3d/patch'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {ballsFor} from '../look/balls'
import {oneInk} from '../look/oneInk'
import {pin, pinUp} from '../look/housePrint'
import {fitScale, loadProp, type PropId} from '../look/props'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const W = HOLE.u1 - HOLE.u0, H = HOLE.y1 - HOLE.y0, MID = (HOLE.y0 + HOLE.y1) / 2, THICK = 0.006
/** the house: lime over old lime, a green window that was painted twice; the kitchen's own pale walls */
const WALLS = {lime: '#b3a596', low: '#8f8478', frame: '#52706c', slat: '#4a6663', sill: '#a39e94', room: '#b8bdb6', floor: '#8a7a6c', counter: '#b9b8b0', front: '#7f9499', kraft: '#c79a80'} as const
/** what of the mask round the hole is kept (metres), and its size */
const PAD = 0.06, MW = 160, MH = Math.round(MW * (H + PAD * 2) / (W + PAD * 2))
/** the sheet the light is drawn on, in front of the wall */
const SHEET = {w: 2.5, h: 2.3, v: FLAT - 0.034}
const VERT = 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = position.xy; gl_Position = projectionMatrix * viewMatrix * w; }'
/** from every point of the sheet back towards the lamp: how much of the way is open */
const FRAG = `uniform sampler2D uMask; uniform vec2 uLamp, uMid, uPad; uniform vec4 uBox; uniform float uK, uT; uniform vec3 uWarm; varying vec2 vP;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 p = vP, d = (uLamp - p) * 0.86; float s = 0.0, w = 0.0, j = h1(gl_FragCoord.xy);
  for (int i = 0; i < STEPS; i++) { float k = (float(i) + j) / float(STEPS); vec2 q = (p + d * k - uBox.xy) / uBox.zw; float a = 1.0 - 0.72 * k; vec2 in2 = step(vec2(0.0), q) * step(q, vec2(1.0)); s += texture2D(uMask, q).r * in2.x * in2.y * a; w += a; }
  float r = length((p - uMid) * vec2(0.8, 1.0)), ray = s / w, fall = exp(-r * 1.55);
  float dust = 0.93 + 0.07 * sin(p.x * 9.0 + uT * 0.5) * sin(p.y * 7.0 - uT * 0.35);
  // the hole itself is looked through: he is seen in it, and the print on what hangs there is read
  vec2 h = (p - uBox.xy) / uBox.zw, in1 = smoothstep(vec2(0.0), uPad, h) * smoothstep(vec2(0.0), uPad, 1.0 - h); float hole = in1.x * in1.y, open = texture2D(uMask, h).r;
  gl_FragColor = vec4(uWarm * ray * fall * dust * uK * (1.0 - hole * (0.78 + 0.08 * open)), 1.0);
  #include <colorspace_fragment>
}`
const palm = new THREE.Vector3(), way = new THREE.Vector3(), c3 = new THREE.Color()
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }

/** one piece of the box as a thing: its print to the street, bare board to the kitchen, a pale torn edge between */
function pieceOf(c: Cut): THREE.BufferGeometry {
  const pts = c.poly.map(p => new THREE.Vector2(-p.u, p.y)); const tri = THREE.ShapeUtils.triangulateShape(pts, []), pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = []
  const U = (p: P2) => (p.u + c.home.u - HOLE.u0 + LIP) / (W + LIP * 2), V = (p: P2) => (p.y + c.home.y - HOLE.y0 + LIP) / (H + LIP * 2)
  const add = (p: P2, z: number, n: readonly [number, number, number], k: number, u = U(p), v = V(p)) => { pos.push(-p.u, p.y, z); nor.push(...n); uv.push(u, v); col.push(k, k, k) }
  // (a bare piece of the print is board: the back and the edges are read from there)
  const bare: readonly [number, number] = [0.42, 0.19]
  for (const t of tri) { const [a, b, d] = t.map(i => c.poly[i]!) as [P2, P2, P2], up = (b.u - a.u) * (d.y - a.y) - (b.y - a.y) * (d.u - a.u) > 0, f = up ? [a, b, d] : [a, d, b]
    // seen from −v, with u to the right: this way round
    for (const p of [f[0]!, f[2]!, f[1]!].reverse()) add(p, -THICK / 2, [0, 0, -1], 1)
    for (const p of [f[0]!, f[2]!, f[1]!]) add(p, THICK / 2, [0, 0, 1], 0.8, bare[0] + p.u * 0.06, bare[1]) }
  c.poly.forEach((p, i) => { const q = c.poly[(i + 1) % c.poly.length]!, l = Math.hypot(q.u - p.u, q.y - p.y) || 1, n: [number, number, number] = [(q.y - p.y) / l, (q.u - p.u) / l, 0]
    for (const [x, z] of [[p, -1], [q, -1], [q, 1], [p, -1], [q, 1], [p, 1]] as const) add(x, z * THICK / 2, n, 1.45, bare[0], bare[1]) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g
}

export function drawPatch(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, glows, pools, shades, gBox} = bench
  const G = group('acts3d-patch'), house = new THREE.Group(), room = new THREE.Group(); house.name = 'the-house'; room.name = 'the-kitchen'; G.add(house, room)
  const say = (paint: string, as: Finish, hour: keyof typeof GAIN) => '#' + toned(c3, as, paint, GAIN[hour][as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'evening') => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as, hour), as)

  /* ─── the house, from outside ─── */
  film.ground('slabs', house, {hour: 'evening'})
  const D = 0.2, wallV = WALL + D / 2, far = 4.2
  mk(built(box(far, 3.4, D, HOLE.u0 - 0.05 - far / 2, 1.7, wallV, WALLS.lime, 'plaster'), box(far, 3.4, D, HOLE.u1 + 0.05 + far / 2, 1.7, wallV, WALLS.lime, 'plaster'), box(W + 0.1, HOLE.y0 - 0.05, D, 0, (HOLE.y0 - 0.05) / 2, wallV, WALLS.lime, 'plaster'), box(W + 0.1, 3.4 - HOLE.y1 - 0.05, D, 0, (3.4 + HOLE.y1 + 0.05) / 2, wallV, WALLS.lime, 'plaster'),
    box(far * 2 + W, 0.84, 0.03, 0, 0.42, WALL - 0.012, WALLS.low, 'plaster'), box(far * 2 + W, 0.05, 0.05, 0, 0.86, WALL - 0.015, WALLS.low, 'concrete')), film.stone, 'wall', house)
  // the empty frame, the sill, and two shutters that have been open since the war
  const bar = (u: number, y: number, w: number, h: number) => box(w, h, 0.13, u, y, WALL + 0.045, WALLS.frame, 'wood'), slats = (s: number) => { const u = s * (HOLE.u1 + 0.3), w = 0.38; return [box(0.045, H + 0.12, 0.035, u - s * (w / 2 - 0.02), MID, WALL - 0.035, WALLS.slat, 'wood'), box(0.045, H + 0.12, 0.035, u + s * (w / 2 - 0.02), MID, WALL - 0.035, WALLS.slat, 'wood'), box(w, 0.045, 0.035, u, HOLE.y1 + 0.04, WALL - 0.035, WALLS.slat, 'wood'), box(w, 0.045, 0.035, u, HOLE.y0 - 0.04, WALL - 0.035, WALLS.slat, 'wood'),
    ...Array.from({length: 13}, (_, i) => part(new THREE.BoxGeometry(w - 0.08, 0.034, 0.01).rotateX(0.55).translate(-u, HOLE.y0 + 0.02 + i * (H - 0.02) / 12, WALL - 0.03), say(WALLS.slat, 'wood', 'evening'), 'wood'))] }
  const F = 0.05
  mk(built(bar(0, HOLE.y1 + F / 2, W + F * 2, F), bar(0, HOLE.y0 - F / 2, W + F * 2, F), bar(HOLE.u0 - F / 2, MID, F, H), bar(HOLE.u1 + F / 2, MID, F, H), box(W + 0.24, 0.045, 0.16, 0, HOLE.y0 - F - 0.03, WALL - 0.03, WALLS.sill, 'concrete'), ...slats(-1), ...slats(1)), film.paint, 'window', house)
  // the street behind him, for the one time it is looked at from the kitchen: a house like this one, two windows on
  mk(built(box(12, 5.6, 0.3, 0, 2.8, -6.6, '#7c7369', 'plaster'), box(12, 0.7, 0.34, 0, 0.35, -6.6, '#665e57', 'plaster'), box(12, 0.14, 1.5, 0, 0.0, -5.7, TOWN.pave, 'pave'), ...[-3.4, -1.1, 1.2, 3.5].flatMap(u => [1.55, 3.9].map(y => box(0.96, 1.06, 0.06, u, y, -6.42, WALLS.slat, 'wood')))), film.stone, 'over-the-road', house)
  const mLamp = o.basic({color: '#ffdcc2', transparent: false}); mLamp.userData.dayFixed = true
  const lit = mk(keep(new THREE.PlaneGeometry(0.8, 0.9)), mLamp, 'their-lamp', house), lit2 = mk(lit.geometry, mLamp, 'their-lamp', house); lit.position.set(1.1, 1.55, -6.38); lit2.position.set(-3.5, 3.9, -6.38)

  /* ─── the kitchen ─── */
  const B = 2.72
  mk(built(box(3.4, 0.05, B - WALL, 0, -0.02, (B + WALL) / 2 + D / 2, WALLS.floor, 'wood', 'room'), box(0.08, 2.7, B - WALL, -1.7, 1.35, (B + WALL) / 2 + D / 2, WALLS.room, 'plaster', 'room'), box(0.08, 2.7, B - WALL, 1.7, 1.35, (B + WALL) / 2 + D / 2, WALLS.room, 'plaster', 'room'), box(3.4, 2.7, 0.06, 0, 1.35, B + 0.05, WALLS.room, 'plaster', 'room'), box(3.4, 0.05, B - WALL, 0, 2.7, (B + WALL) / 2 + D / 2, WALLS.room, 'plaster', 'room')), film.stone, 'kitchen', room)
  mk(built(box(1.35, 0.045, 0.6, -0.72, 0.93, 2.2, WALLS.counter, 'concrete', 'room'), box(1.3, 0.88, 0.54, -0.72, 0.46, 2.23, WALLS.front, 'wood', 'room'), ...[-1.14, -0.72, -0.3].flatMap(u => [box(0.38, 0.68, 0.02, u, 0.48, 1.955, WALLS.front, 'door', 'room'), box(0.02, 0.1, 0.03, u + 0.13, 0.66, 1.94, '#c8ccd2', 'steel', 'room')])), film.paint, 'counter', room)
  // our own kitchen (public/life/art/kitchen.webp), far enough to be soft: the shelf, the cupboard, the fridge
  const mPlate = keep(new THREE.MeshBasicMaterial({color: '#ffffff'})); mPlate.userData.dayFixed = true; mPlate.visible = false
  const plate = mk(keep(new THREE.PlaneGeometry(2.3, 1.95)), mPlate, 'kitchen-wall', room); plate.rotation.y = Math.PI; plate.position.set(0, 1.47, B)
  const ball = ballsFor(keep, lite).mesh('school'); room.add(ball); ball.position.set(-BALL_AT.u, BALL_AT.y, BALL_AT.v); ball.rotation.set(0.5, 0.9, 0.2)
  const halo = glows(3, room, 'lamp-glow')
  // what is held to the fridge, and the month on the wall: the town's own hand (rule life-town-paper)
  room.add(pinUp([pin('n-soup', 'z-', -0.46, 1.42, B - 0.02, 0.15, 0.06), pin('n-list', 'z-', -0.7, 1.36, B - 0.02, 0.25, -0.03), pin('n-week', 'z-', -0.55, 1.13, B - 0.02, 0.17, 0.02), pin('n-month', 'z-', 0.02, 1.6, B - 0.02, 0.36, -0.02)], o.paper(), 'patch-notes', keep))
  house.add(pinUp([pin('p-sea', 'z-', -1.5, 1.52, WALL - 0.006, 0.5, 0.02), pin('p-street', 'z-', 1.42, 1.5, WALL - 0.006, 0.72, -0.03), pin('p-band', 'z-', 1.98, 1.46, WALL - 0.006, 0.72, 0.02)], o.paper(), 'patch-bills', keep))

  /* ─── the box, cut up ─── */
  const mBoard = keep(new THREE.MeshStandardMaterial({color: WALLS.kraft, vertexColors: true, roughness: 0.93, side: THREE.DoubleSide})); mBoard.name = 'leah-board'
  let cutsFor: readonly Cut[] | null = null; const pieces: THREE.Mesh[] = []
  function cutUp(cuts: readonly Cut[]): void {
    if (cutsFor === cuts) return; cutsFor = cuts
    cuts.forEach((c, i) => { const g = keep(pieceOf(c)), had = pieces[i]; if (had) { had.geometry.dispose(); had.geometry = g } else { const m = mk(g, mBoard, 'piece', G); m.castShadow = m.receiveShadow = true; pieces.push(m) } })
  }
  const tapes = inst(built(part(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), '#e9e6de', 'cloth')), film.paint, 24, 'tape', G); tapes.castShadow = false
  const roll = mk(built(part(new THREE.CylinderGeometry(0.043, 0.043, 0.036, 26, 1, true), '#e3e0d8', 'cloth'), part(new THREE.RingGeometry(0.026, 0.043, 26).rotateX(-Math.PI / 2).translate(0, 0.018, 0), '#d3cfc6', 'paper'), part(new THREE.RingGeometry(0.026, 0.043, 26).rotateX(Math.PI / 2).translate(0, -0.018, 0), '#d3cfc6', 'paper'), part(new THREE.CylinderGeometry(0.026, 0.026, 0.037, 20, 1, true).scale(-1, 1, 1), '#a98468', 'cloth')), film.paint, 'roll', G)
  const sock = mk(built(...[0, 1, 2, 3, 4].map(i => part(new THREE.SphereGeometry(0.042, 12, 9).scale(1.05 - 0.1 * Math.abs(i - 2), 0.72, 0.8).translate((i - 2) * 0.034, 0.012 * wob(i + 3), 0), i % 2 ? '#c9c6bd' : '#4d5f6d', 'cloth'))), film.paint, 'sock', G)

  /* ─── the light ─── */
  const cv = typeof document === 'undefined' ? null : document.createElement('canvas'), pen = cv?.getContext('2d') ?? null; if (cv) { cv.width = MW; cv.height = MH }
  const mask = keep(cv ? new THREE.CanvasTexture(cv) : new THREE.Texture()); mask.colorSpace = THREE.NoColorSpace; mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.generateMipmaps = false
  const U = {uMask: {value: mask}, uLamp: {value: new THREE.Vector2()}, uMid: {value: new THREE.Vector2(0, MID)}, uBox: {value: new THREE.Vector4(HOLE.u0 - PAD, HOLE.y0 - PAD, W + PAD * 2, H + PAD * 2)}, uPad: {value: new THREE.Vector2(PAD / (W + PAD * 2), PAD / (H + PAD * 2))}, uK: {value: 1}, uT: {value: 0}, uWarm: {value: new THREE.Color('#ffc9a6')}}
  const mRays = keep(new THREE.ShaderMaterial({uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: {STEPS: lite ? 16 : 26}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide})); mRays.userData.dayFixed = true
  // (its own x is the act's u, so it is turned to be read from the street)
  const rays = mk(keep(new THREE.PlaneGeometry(SHEET.w, SHEET.h).translate(0, MID - 0.05, 0)), mRays, 'rays', G); rays.position.z = SHEET.v; rays.scale.x = -1; rays.renderOrder = 5
  const spill = pools(2, G, 'spill'), feet = shades(6, G, 'feet')
  let maskKey = ''
  const px = (u: number) => ((u - HOLE.u0 + PAD) / (W + PAD * 2)) * MW, py = (y: number) => (1 - (y - HOLE.y0 + PAD) / (H + PAD * 2)) * MH
  function shadow(s: PatchScene): void {
    if (!pen) return; const all = [...s.up.map(p => ({id: p.id, ...whereUp(s, p.id)})), ...(s.hand >= 0 ? [{id: s.hand, at: s.at, r: 0}] : [])], key = all.map(p => `${p.id}:${p.at.u.toFixed(3)}:${p.at.y.toFixed(3)}:${p.r.toFixed(3)}`).join('|') + s.way; if (key === maskKey) return; maskKey = key
    pen.fillStyle = '#000'; pen.fillRect(0, 0, MW, MH); pen.fillStyle = '#fff'; pen.fillRect(px(HOLE.u0), py(HOLE.y1), (W / (W + PAD * 2)) * MW, (H / (H + PAD * 2)) * MH); pen.fillStyle = '#000'
    for (const p of all) { const c = Math.cos(p.r), n = Math.sin(p.r); pen.beginPath(); s.cuts[p.id]!.poly.forEach((q, i) => { const x = px(p.at.u + q.u * c - q.y * n), y = py(p.at.y + q.u * n + q.y * c); if (i) pen.lineTo(x, y); else pen.moveTo(x, y) }); pen.closePath(); pen.fill() }
    mask.needsUpdate = true
  }
  /** where a piece on the window is now: the last one is still on its way to the board */
  function whereUp(s: PatchScene, id: number): {at: P2; r: number} {
    const p = s.up.find(x => x.id === id)!, k = s.fix !== null && s.hung === id ? smooth(s.fix / 0.16) : 1; return {at: {u: s.from.u + (p.at.u - s.from.u) * k, y: s.from.y + (p.at.y - s.from.y) * k}, r: p.r * k}
  }

  /* ─── what is asked for ─── */
  let asked: Promise<unknown> | null = null
  const picture = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
  const print = (img: TexImageSource | HTMLCanvasElement) => { const t = keep(new THREE.Texture(img as HTMLImageElement)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lite ? 4 : 8; t.needsUpdate = true; return t }
  const ask = () => { if (typeof window === 'undefined' || asked) return
    const ink = o.banned('#a81f28') ? o.strong : null
    // each thing as high as it is, and once
    const stand = (into: THREE.Object3D, id: PropId, h: number, all: readonly (readonly [number, number, number, number])[]) => loadProp(id).then(x => { if (!x || into.userData[id]) return true; into.userData[id] = true
      for (const [u, y, v, turn] of all) { const g = x.clone(true); g.scale.set(...fitScale(x.userData.size as THREE.Vector3, {h})); g.position.set(-u, y, v); g.rotation.y = turn; g.traverse(m => { if ((m as THREE.Mesh).isMesh) { m.castShadow = into === house; m.receiveShadow = true
        const mt = (m as THREE.Mesh).material as THREE.MeshStandardMaterial; if (ink && id.startsWith('product:') && mt.map) { const own = (into.userData[`${id} ink`] ??= keep(Object.assign(mt.clone(), {map: oneInk(mt.map, ink, keep)}))) as THREE.Material; (m as THREE.Mesh).material = own } } }); into.add(g) } return true })
    const first = (m: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, src: string, done: (i: HTMLImageElement) => void) => m.map ? Promise.resolve(true) : picture(src).then(i => { if (i && !m.map) done(i); return !!i })
    asked = Promise.all([first(mBoard, `/life/products/leah-board${lite ? '-m' : ''}.webp`, i => { mBoard.map = oneInk(print(i), ink, keep); mBoard.color.setScalar(1.6); mBoard.needsUpdate = true }),
      first(mPlate, '/life/games/next-door-kitchen.webp', i => { mPlate.map = print(i); mPlate.visible = true; mPlate.needsUpdate = true }), stand(house, 'product:leah-crate', 0.205, [[CRATE.u + 0.1, 0, CRATE.v, 0.05], [CRATE.u + 0.115, 0.205, CRATE.v, -0.07]]),
      stand(room, 'dustpan', 0.11, [[-0.76, 0.955, 2.1, 2.4]]), stand(room, 'kettle', 0.22, [[-1.2, 0.955, 2.3, 0.6]]), stand(room, 'hanging-lamp', 0.8, [[0.22, 1.86, 1.75, 0]]), stand(house, 'planter', 0.42, [[-1.05, 0, 0.26, 0]])]).then(x => { if (x.includes(false)) setTimeout(() => { asked = null }, 5000) }, () => { asked = null }) }

  const lamp: L3 = {u: 0.14, y: 1.86, v: 1.7}
  function draw(f: ArenaFrame): void {
    const s = f.scene as PatchScene; if (s.k !== 'patch') return
    cutUp(s.cuts); clear(halo, tapes, spill, feet)
    const T = f.still ? 0 : f.t, inFilm = f.filmT !== null && f.filmT !== undefined, end = s.way, knock = end === 'sealed' && !f.still ? [0.75, 1.0].reduce((k, a) => { const d = s.pt - a; return k + (d > 0 && d < 0.2 ? Math.sin(d * 95) * (1 - d / 0.2) : 0) }, 0) : 0
    /* the pieces */
    pieces.forEach((m, i) => {
      if (i >= s.cuts.length) { m.visible = false; return } m.visible = true; const at = s.up.some(p => p.id === i) ? whereUp(s, i) : null
      if (at) { const n = s.up.findIndex(p => p.id === i), k = s.fix !== null && s.hung === i ? smooth(s.fix / 0.16) : 1; m.position.set(-at.at.u, at.at.y, FLAT - 0.004 - n * 0.0015 - 0.05 * (1 - k) - 0.006 * Math.abs(knock)); m.rotation.set(0, 0, -at.r) }
      else if (i === s.hand) { m.position.set(-s.at.u, s.at.y, heldV(s.at.y)); m.rotation.set(0.05, 0, 0) }
      else { const n = s.bag.indexOf(i), c = s.cuts[i]!; m.position.set(-(CRATE.u + (n % 2 ? 0.05 : -0.05) * Math.min(1, n)), 0.425 + c.hh, WALL - 0.075 - 0.02 * (s.bag.length - n)); m.rotation.set(0.12, 0, (n % 2 ? -1 : 1) * 0.05 * Math.min(1, n)) }
    })
    /* the tape: a bit on every piece, over the edge it is nearest to; what is left hangs from the shutter */
    const strip = (u: number, y: number, l: number, r: number, v: number, w = 0.036) => more(tapes, {u, y, v}, [l, w, 1], 0, -r)
    s.up.forEach((p, i) => { const a = whereUp(s, p.id).at, c = s.cuts[p.id]!, k = s.fix !== null && s.hung === p.id ? smooth((s.fix - 0.12) / 0.16) : 1; if (k < 0.05) return
      const side = [[HOLE.u1 + 0.012, a.y, 0, Math.abs(HOLE.u1 - a.u - c.hw)], [HOLE.u0 - 0.012, a.y, 0, Math.abs(a.u - c.hw - HOLE.u0)], [a.u, HOLE.y1 + 0.012, Math.PI / 2, Math.abs(HOLE.y1 - a.y - c.hh)], [a.u, HOLE.y0 - 0.012, Math.PI / 2, Math.abs(a.y - c.hh - HOLE.y0)]].sort((x, y) => x[3]! - y[3]!)[0]!
      strip(side[0]!, side[1]!, 0.13 * k, side[2]! + (wob(p.id + 5) - 0.5) * 0.3, FLAT - 0.018 - i * 0.0015) })
    for (let i = 0; i < s.tape; i++) more(tapes, {u: HOLE.u1 + 0.075, y: HOLE.y1 - 0.05 - i * 0.068, v: WALL - 0.062}, [0.1, 0.034, 1], 0, 0.1 * (wob(i + 2) - 0.5) - 0.06, undefined)
    const from = s.side * 0.49, to = s.side * (0.49 - 0.98 * s.run); if (s.run > 0.01) strip((from + to) / 2, 1.5, Math.abs(from - to), 0, FLAT - 0.034, 0.044)
    roll.visible = s.phase !== 'end' || !end; if (roll.visible) { roll.rotation.set(s.phase === 'pull' ? 0 : 0, 0, 0); roll.position.set(s.phase === 'pull' ? -to : -(HOLE.u1 - 0.02), s.phase === 'pull' ? 1.5 : HOLE.y0 - 0.0395, s.phase === 'pull' ? FLAT - 0.055 : WALL - 0.062) }
    sock.visible = end === 'draught' && s.pt > 1.1; if (sock.visible) { sock.position.set(-s.mid.u, s.mid.y, FLAT - 0.015); sock.rotation.z = 0.5 }
    /* the light: what is open, and how much of it */
    shadow(s); const c = f.cam.at, k = (SHEET.v - c.v) / (lamp.v - c.v || 1); U.uLamp.value.set(c.u + (lamp.u - c.u) * k, c.y + (lamp.y - c.y) * k); U.uT.value = T; U.uMid.value.set(s.mid.u * (1 - s.glow), MID); U.uK.value = (c.v < WALL ? 1 : 0) * (0.85 + 0.75 * (1 - s.glow))
    rays.visible = c.v < SHEET.v && s.glow > 0.004
    more(halo, lamp, 1.1, 0, 0, '#ffd2b0', 0.55); more(halo, {...lamp, v: 1.6}, 0.34, 0, 0, '#ffe9da', 0.8)
    if (s.glow > 0.01) { more(spill, {u: s.mid.u, y: 0.012, v: -0.55}, [1.7, 1, 1.9], 0, 0, '#ffc7a3', 0.42 * s.glow); more(spill, {u: s.mid.u, y: 0.013, v: -1.4}, [2.6, 1, 2.6], 0, 0, '#ffc7a3', 0.2 * s.glow) }
    for (const a of [f.hero, ...f.cast.filter(x => x.who !== 'neighbour')]) more(feet, {u: a.at.u, y: 0.008, v: a.at.v}, [0.62, 1, 0.5]); more(feet, {u: CRATE.u, y: 0.009, v: CRATE.v}, [0.7, 1, 0.55])
    // the street is as dark as he makes it
    sent(halo, tapes, spill, feet)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as PatchScene; if (s.k !== 'patch' || s.phase !== 'pull' || s.run >= 1) return
      // the roll goes where his hand really is
      const u = s.side * (0.49 - 0.98 * s.run), left = u < f.hero.at.u; if (grip('hero', left ? 'l' : 'r', palm, way)) { G.updateWorldMatrix(true, false); G.worldToLocal(palm); if (Math.hypot(palm.x + u, palm.y - 1.5) < 0.2) roll.position.set(palm.x, palm.y, Math.min(palm.z, FLAT - 0.05)) }
    }}
}
