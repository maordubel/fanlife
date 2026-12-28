/**
 * LIFE · the acts in the street — THE ARENA: the props of the physical acts, drawn in the street where the act is
 * played (`lib/life/hood/acts3d`). A brick wall with chalk squares and a real ball (its shadow, its trail, the chalk
 * that puffs off the wall), the crates in his arms, the bins and the bus up the road, the banner on its rope, the beat
 * marks rolling along the ground to his feet. Built once with the stage and warmed with it (nothing compiles when an act
 * opens), moved by the act's frame, hidden when there is none.
 *
 * Phone budget: one kind visible at a time, ten draw calls at most, a few hundred triangles. Instanced where there are
 * many (squares, crates, bins, marks), counts packed (`im.count`), never hidden with a zero matrix. No new light (a
 * light is a program key for every material in the street): the lit things are self-lit. No colour literal outside the
 * act's own small palette; the club's colours come from its skin, minus every banned colour. What everything is made of,
 * its contact with the ground and the marks that guide him come from the one film stock (film.ts).
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {ArenaActor, ArenaFrame, ArenaPose, CarryScene, ChantScene, KickScene, L3, RopeScene, FriskScene, RunScene, SprayScene} from '@/lib/life/hood/acts3d/types'
import {toWorld} from '@/lib/life/hood/acts3d'
import {changes} from '@/lib/life/hood/acts3d/handed'
import type {Pose} from '../figure'
import {busOf} from '../look/fleetCars'
import {loadModel, studioMaterial, type Raw} from '../look/field'
import {GATE_V} from '@/lib/life/hood/acts3d/frisk'
import {normalFromHeight} from '../surfaces'
import {createFilm, GAIN, part, TOWN, type Finish} from './film'
import {createEnd, END, loadSet, painted} from './set'
import {createUltras, isUltra, type Grip} from './ultras'
import {atTheEnd, createMatchday, isMatchday} from './matchday'
import {createHands, FAR_END, isHands} from './hands'
import {createClose, isClose} from './close'
import {createLast, isLast} from './last'
import {createYard, isYard} from './yard'
import {createRoof, isRoof, ROOF_DECK} from './roof'
import {createPlugs, isPlug} from './plugs'
import {displayArt} from '@/lib/life/hood/displayArt'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type Arena = {
  /** one frame of the act (null: no act; the props go) */
  update(f: ArenaFrame | null, dt: number, warmed: boolean): void
  /** the camera's place and aim in the world, for this frame */
  /** how high the act's own floor stands in the world */
  up(f: ArenaFrame): number
  cam(f: ArenaFrame): {pos: THREE.Vector3; look: THREE.Vector3; fov: number; rate: number}
  /** the bodies in the world: where, which way, and the pose for `figure.pose` */
  actors(f: ArenaFrame): {hero: WorldActor; cast: (WorldActor & {who: string})[]}
  /** the act's own ground under his feet (the yard's slab), or null: the street's */
  floor(f: ArenaFrame): number | null
  /** after the bodies are posed: the flare, the ropes and the drum's stick go into the hands that hold them (`grip` reads a palm) */
  hold(f: ArenaFrame, grip: Grip): void
  /** the act is being asked of him (story/call.ts): its set and its crowd are fetched while he answers; resolves with what is then to be warmed */
  soon(k: ArenaFrame['scene']['k']): Promise<THREE.Object3D | null>
  dispose(): void
}
export type WorldActor = {x: number; z: number; y: number; face: number; pose: Pose; /** rolled over his feet, radians (a dive) */ roll: number}

/* the act's own small palette (paint, chalk, wood, the city's bus): never a club colour, never yellow */
const INK = {chalk: '#f4f1ea', glow: '#ffffff', wood: '#8a6a48', woodDark: '#5c4632', bin: '#3d4a45', bench: '#5b4636', pram: '#2f3a52', bus: '#5d6f86', busDark: '#1d2530', warn: '#e07f3d', wheel: '#151515', pole: '#9aa0a6', water: '#26313d', kerb: '#9c9a94', jacketA: '#26303f', jacketB: '#5a2a2a', ball: '#f2efe8', ballInk: '#1e2430', rope: '#d8cfbd', dust: '#8b7d6b', glass: '#16202b', tail: '#8e2f2a', lamp: '#e9ecef', busRoof: '#72839a', plate: '#d9dde1', lid: '#2b3532', pramCloth: '#465575'} as const
/** what this file's own paints stand for */
const MADE: Readonly<Record<string, Finish>> = {[INK.wood]: 'wood', [INK.bench]: 'wood', [INK.pole]: 'steel', [INK.glass]: 'pane', [INK.kerb]: 'concrete', [INK.pramCloth]: 'cloth', [INK.pram]: 'cloth', [INK.wheel]: 'dark', [INK.lid]: 'dark', [INK.bus]: 'club', [INK.busRoof]: 'club'}
/** the ball: twelve dark fives and twenty pale sixes, laid on the round by where each face is, so nothing stretches at the poles; its seams are its relief */
function ballSkin(w: number): {rgb: Uint8ClampedArray; slope: Uint8Array | Uint8ClampedArray} {
  const h = w / 2, G = (1 + Math.sqrt(5)) / 2, ico: number[][] = [], dod: number[][] = [], rgb = new Uint8ClampedArray(w * h * 4), high = new Uint8ClampedArray(w * h * 4), ink = new THREE.Color(INK.ballInk), pale = new THREE.Color(INK.ball), c = new THREE.Color()
  for (const a of [-1, 1]) for (const b of [-1, 1]) { ico.push([0, a, b * G], [a, b * G, 0], [b * G, 0, a]); dod.push([a / G, 0, b * G], [0, b * G, a / G], [b * G, a / G, 0], [a, b, 1], [a, b, -1]) }
  // (each face as far from the middle as a real one's: the sixes a little nearer)
  const faces = [...ico.map(n => ({n, far: 2.3274, five: true})), ...dod.map(n => ({n, far: 2.2673, five: false}))].map(f => ({...f, n: f.n.map(x => x / Math.hypot(...f.n) / f.far)}))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const th = (y + 0.5) / h * Math.PI, ph = (x + 0.5) / w * Math.PI * 2, p0 = -Math.cos(ph) * Math.sin(th), p1 = Math.cos(th), p2 = Math.sin(ph) * Math.sin(th); let one = 0, two = 0, five = false
    for (const f of faces) { const d = f.n[0]! * p0 + f.n[1]! * p1 + f.n[2]! * p2; if (d > one) { two = one; one = d; five = f.five } else if (d > two) two = d }
    const seam = Math.min(1, (one - two) / 0.012), j = (y * w + x) * 4; c.copy(five ? ink : pale).multiplyScalar(0.55 + 0.45 * seam).convertLinearToSRGB(); rgb.set([c.r * 255, c.g * 255, c.b * 255, 255], j); high.fill(90 + 120 * Math.sqrt(seam), j, j + 3) }
  return {rgb, slope: normalFromHeight(high, w, h, 2)}
}

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, keep: Keep, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
/** a seeded wobble for hand-drawn chalk (the same stroke every time) */
const UP = new THREE.Vector3(0, 1, 0), palmA = new THREE.Vector3(), palmB = new THREE.Vector3(), axisA = new THREE.Vector3(), axisB = new THREE.Vector3()
/** a rope from the cloth to his hands: four lengths that sag, one between his fists, two that hang */
const ROPE_SEG = 9
/** the bricks he paints on */
const WALL_GREY = '#878a90'
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) - 0.5 }
/** a local point in the props' group (the group carries the anchor's turn: x is −u) */
const at = (o: THREE.Object3D, p: L3, dy = 0) => o.position.set(-p.u, p.y + dy, p.v)

export function createArena(o: {scene: THREE.Scene; keep: Keep; skin: {p: string; s: string; t: string}; banned: (hex: string) => boolean; ground: (x: number, z: number) => number; lite: boolean; year: () => number | null}): Arena {
  const {scene, keep} = o
  const club = [o.skin.p, o.skin.s, o.skin.t].filter(c => !o.banned(c))
  const cA = club[0] ?? INK.chalk, cB = club.find(c => c !== cA) ?? INK.busDark
  // what is lit (the square to hit, his marks, the open alley): the brightest of the club's colours that may be printed
  const lum = (h: string) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b }
  const accent = [...club].sort((a, b) => lum(b) - lum(a)).find(c => lum(c) > 0.12 && lum(c) < 0.9) ?? INK.glow

  /* ─── textures (drawn once) ─── */
  /** light and shade that end nowhere: a lamp's halo falls fast, what it lays on the ground is broad, a contact is dark in its middle */
  const fall = (to: string, k: (r: number) => number) => canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 16; i++) r.addColorStop(i / 16, `rgba(${to},${k(i / 16).toFixed(3)})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }, keep)
  const soft = fall('255,255,255', r => (1 - r) ** 2.4), pool = fall('255,255,255', r => (1 - r * r) ** 2), blob = fall('0,0,0', r => 0.62 * (1 - r * r) ** 1.6)
  const skinOf = (px: Uint8Array | Uint8ClampedArray, w: number, colour: boolean) => { const c = document.createElement('canvas'); c.width = w; c.height = px.length / 4 / w; const g = c.getContext('2d')!, im = g.createImageData(c.width, c.height); im.data.set(px); g.putImageData(im, 0, 0); const t = keep(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t }
  const BALL_W = o.lite ? 256 : 512, skin = ballSkin(BALL_W), ballTex = skinOf(skin.rgb, BALL_W, true), ballSeams = skinOf(skin.slope, BALL_W, false)
  const crateTex = canvas(128, 128, g => { g.fillStyle = INK.wood; g.fillRect(0, 0, 128, 128); g.fillStyle = INK.woodDark; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32 + 28, 128, 4); g.fillRect(0, 0, 8, 128); g.fillRect(120, 0, 8, 128); g.fillStyle = cA; g.fillRect(40, 40, 48, 20)
    g.lineWidth = 2; g.strokeStyle = INK.chalk
    for (const x of [57, 70]) {
      g.beginPath(); g.moveTo(x, 56); g.lineTo(x, 44); g.moveTo(x - 4, 49); g.lineTo(x, 44); g.lineTo(x + 4, 49); g.stroke()
    }
    for (let k = 0; k < 100; k++) {
      g.globalAlpha = 0.14; g.fillStyle = k % 2 ? INK.woodDark : INK.chalk
      g.fillRect(64 + wob(k) * 126, 64 + wob(37 + k) * 126, 3 + Math.abs(wob(k)) * 20, 1)
    }
    g.globalAlpha = 1
    for (const x of [4, 124]) for (let y = 16; y < 128; y += 32) {
      g.fillStyle = INK.pole; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill()
    }
  }, keep)
  const arrowTex = canvas(128, 128, g => { g.strokeStyle = INK.chalk; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 116); g.lineTo(64, 20); g.moveTo(28, 56); g.lineTo(64, 18); g.lineTo(100, 56); g.stroke() }, keep)
  /** the family's ring as a picture: a mesh asked of the bench with it becomes a cue (film.ts) */
  const ringTex = canvas(128, 128, g => { g.strokeStyle = INK.chalk; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 51, 0, Math.PI * 2); g.stroke() }, keep)
  const busTex = canvas(512, 128, g => {
    g.fillStyle = INK.bus; g.fillRect(0, 0, 512, 128); g.fillStyle = INK.busDark
    for (let k = 0; k < 8; k++) g.fillRect(24 + k * 60, 18, 48, 44)
    for (let k = 0; k < 8; k++) {
      const x = 24 + k * 60
      g.fillStyle = INK.pole; g.globalAlpha = 0.36
      g.beginPath(); g.moveTo(x + 2, 20); g.lineTo(x + 31, 20); g.lineTo(x + 12, 60); g.lineTo(x + 2, 60); g.fill()
      g.globalAlpha = 1; g.fillStyle = INK.bus; g.fillRect(x, 32, 48, 2)
      if (k === 3 || k === 6) { g.fillStyle = INK.busDark; g.fillRect(x, 62, 2, 64); g.fillRect(x + 46, 62, 2, 64) }
    }
    g.fillStyle = INK.wheel
    for (let i = 0; i < 13; i++) g.fillRect(20 + i * 5, 95, 3, 19)
    g.fillStyle = INK.chalk; g.globalAlpha = 0.85; g.fillRect(0, 78, 512, 8); g.globalAlpha = 1
  }, keep)
  const wetTex = canvas(128, 128, g => { g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'lighter'
    for (const [x, y, a, b, k] of [[62, 60, 44, 50, 1], [48, 34, 26, 24, 0.8], [84, 44, 26, 30, 0.8], [44, 88, 30, 26, 0.8], [82, 92, 28, 24, 0.9], [66, 112, 14, 12, 0.6]] as const) { g.save(); g.translate(x, y); g.scale(a, b); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(255,255,255,${k})`); r.addColorStop(0.62, `rgba(255,255,255,${k * 0.8})`); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore() } }, keep)
  // the end's own banner, no letters: the club's rays out of the ground, and the arms of the whole end up in front of them
  const bannerTex = canvas(768, 832, g => {
    const W = 768, H = 832, cx = W / 2, cy = H * 0.6
    g.fillStyle = cB; g.fillRect(0, 0, W, H); g.fillStyle = cA
    for (let k = 0; k < 18; k += 2) { const a = Math.PI + (k / 17) * Math.PI, d = Math.PI / 17; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 1400, cy + Math.sin(a) * 1400); g.lineTo(cx + Math.cos(a + d) * 1400, cy + Math.sin(a + d) * 1400); g.closePath(); g.fill() }
    g.fillStyle = INK.chalk; g.beginPath(); g.arc(cx, cy, 150, Math.PI, 0); g.fill(); g.fillStyle = cA; g.beginPath(); g.arc(cx, cy, 118, Math.PI, 0); g.fill()
    g.fillStyle = cA; g.fillRect(0, cy, W, H - cy)
    // under the sun the club's own bands
    g.fillStyle = INK.chalk; g.fillRect(0, cy, W, 14); for (const y of [0.42, 0.62]) g.fillRect(0, cy + (H - cy) * y, W, 26)
    g.fillStyle = cA; g.fillRect(0, H - 60, W, 60); g.fillStyle = INK.chalk; g.fillRect(0, H - 68, W, 10); g.fillRect(0, H - 22, W, 6)
    // sewn from strips, and folded all week in a storeroom
    for (let x = 0; x < W; x += 64) { g.globalAlpha = 0.12; g.fillStyle = INK.wheel; g.fillRect(x, 0, 2, H) }
    for (let y = 0; y < H; y += 104) { g.globalAlpha = 0.09; g.fillStyle = INK.glow; g.fillRect(0, y, W, 3) }
    g.globalAlpha = 1
  }, keep)

  /* ─── materials (the street's own kinds: their programs are already built) ─── */
  const std = (p: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({roughness: 0.85, metalness: 0, ...p}))
  const basic = (p: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}))
  const film = createFilm({keep, lite: o.lite, chalk: INK.chalk}), mPaint = film.paint
  const mBall = std({map: ballTex, normalMap: ballSeams, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.5}), mCrate = std({map: crateTex}), mBus = std({map: busTex, roughness: 0.5}), mDark = std({color: INK.wheel})
  // (standing water is a skin over the road: the sky lies in it, its edge is nowhere)
  const mWater = std({color: INK.water, alphaMap: wetTex, transparent: true, depthWrite: false, roughness: 0.08, opacity: 0.86})
  const mBlob = basic({map: blob}), mArrow = film.guide({map: arrowTex, color: accent, opacity: 0.9}), mDoor = film.guide({color: accent, opacity: 0.55}), mBanner = std({map: bannerTex, side: THREE.DoubleSide, roughness: 0.9})
  const mFx = keep(new THREE.PointsMaterial({map: soft, size: 0.16, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending}))

  /* ─── geometry ─── */
  const gBox = keep(new THREE.BoxGeometry(1, 1, 1)), gPlane = keep(new THREE.PlaneGeometry(1, 1)), gBall = keep(new THREE.SphereGeometry(0.11, 24, 16)), gWheel = keep(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14))
  const gFlat = keep(new THREE.PlaneGeometry(1, 1)); gFlat.rotateX(-Math.PI / 2)
  const BW = 9.6, BL = 10.4, BX = 18, BY = 20, gBanner = keep(new THREE.PlaneGeometry(1, 1, BX, BY))

  /* what stands in the road, each one merged into a single painted piece (one draw call however many parts it has) */
  type Part = {g: THREE.BufferGeometry; c: string; at?: [number, number, number]; rot?: [number, number, number]}
  const built = (parts: Part[]): THREE.BufferGeometry => film.built(...parts.map(({g, c, at: p = [0, 0, 0], rot = [0, 0, 0]}) => part(g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(p[0], p[1], p[2]), c, MADE[c])))
  const bx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), cy = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n)
  const gBin = built([{g: cy(0.29, 0.24, 0.82), c: INK.bin, at: [0, 0.43, 0]}, ...[0.2, 0.42, 0.64].map(y => ({g: cy(0.3, 0.3, 0.03), c: INK.lid, at: [0, y, 0] as [number, number, number]})),
    {g: cy(0.32, 0.32, 0.07), c: INK.lid, at: [0, 0.87, 0]}, {g: new THREE.SphereGeometry(0.29, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1), c: INK.bin, at: [0, 0.9, 0]}, {g: bx(0.16, 0.04, 0.05), c: INK.pole, at: [0, 1.01, 0]}])
  const gBench = built([...[-0.15, 0, 0.15].map(z => ({g: bx(1.24, 0.04, 0.12), c: INK.wood, at: [0, 0.46, z] as [number, number, number]})), ...[0.62, 0.78].map(y => ({g: bx(1.24, 0.11, 0.035), c: INK.bench, at: [0, y, 0.24] as [number, number, number]})),
    ...[-0.5, 0.5].flatMap(x => [{g: bx(0.06, 0.46, 0.4), c: INK.wheel, at: [x, 0.23, 0] as [number, number, number]}, {g: bx(0.06, 0.42, 0.05), c: INK.wheel, at: [x, 0.64, 0.27] as [number, number, number]}])])
  const gPram = built([{g: new RoundedBoxGeometry(0.5, 0.32, 0.78, 2, 0.12), c: INK.pram, at: [0, 0.58, 0]}, {g: new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI, 0, Math.PI).scale(0.86, 1, 1), c: INK.pramCloth, at: [0, 0.72, 0.12]},
    {g: bx(0.44, 0.05, 0.36), c: INK.chalk, at: [0, 0.75, -0.16]}, {g: bx(0.5, 0.035, 0.035), c: INK.pole, at: [0, 0.98, -0.56]}, ...[-0.23, 0.23].map(x => ({g: bx(0.03, 0.03, 0.5), c: INK.pole, at: [x, 0.84, -0.4] as [number, number, number], rot: [0.62, 0, 0] as [number, number, number]})),
    ...[-0.24, 0.24].flatMap(x => [-0.3, 0.3].map(z => ({g: cy(0.15, 0.15, 0.04, 12), c: INK.wheel, at: [x, 0.15, z] as [number, number, number], rot: [0, 0, Math.PI / 2] as [number, number, number]}))), {g: bx(0.05, 0.3, 0.62), c: INK.pole, at: [0, 0.32, 0]}])
  // the bus: rounded shoulders, a roof, the back window he is chasing with its lights and its bumper, the arches, the mirrors
  const BUS_L = 10, gBus = keep(new RoundedBoxGeometry(2.5, 2.9, BUS_L, 3, 0.24))
  const gTrim = built([{g: new RoundedBoxGeometry(2.3, 0.2, BUS_L - 0.5, 2, 0.08), c: INK.busRoof, at: [0, 1.46, 0]}, {g: bx(1.2, 0.18, 2.2), c: INK.bus, at: [0, 1.6, 1.4]},
    {g: bx(1.9, 0.92, 0.05), c: INK.glass, at: [0, 0.62, -BUS_L / 2 - 0.01]}, {g: bx(2.46, 1.5, 0.04), c: INK.bus, at: [0, -0.55, -BUS_L / 2 - 0.005]}, {g: bx(0.9, 0.24, 0.05), c: INK.glass, at: [0, 1.24, -BUS_L / 2 - 0.01]},
    ...[-1.04, 1.04].flatMap(x => [{g: bx(0.2, 0.42, 0.06), c: INK.tail, at: [x, -0.5, -BUS_L / 2 - 0.03] as [number, number, number]}, {g: bx(0.2, 0.14, 0.06), c: INK.lamp, at: [x, -0.82, -BUS_L / 2 - 0.03] as [number, number, number]},
      {g: bx(0.34, 0.2, 0.06), c: INK.lamp, at: [x * 0.86, -0.75, BUS_L / 2 + 0.01] as [number, number, number]}, {g: bx(0.14, 0.4, 0.1), c: INK.wheel, at: [x * 1.32, 0.55, BUS_L / 2 + 0.12] as [number, number, number]}]),
    ...[-1, 1].map(k => ({g: bx(2.52, 0.22, 0.16), c: INK.busDark, at: [0, -1.2, k * (BUS_L / 2 + 0.03)] as [number, number, number]})), {g: bx(0.62, 0.16, 0.04), c: INK.plate, at: [0, -0.86, -BUS_L / 2 - 0.04]},
    {g: bx(2.2, 1.25, 0.05), c: INK.glass, at: [0, 0.42, BUS_L / 2 + 0.01]}, {g: bx(1.5, 0.28, 0.05), c: INK.busDark, at: [0, 1.22, BUS_L / 2 + 0.01]},
    ...[-1.235, 1.235].flatMap(x => [3, -3].map(z => ({g: cy(0.62, 0.62, 0.06, 18), c: INK.wheel, at: [x, -1.38, z] as [number, number, number], rot: [0, 0, Math.PI / 2] as [number, number, number]})))])
  const gStop = built([{g: cy(0.05, 0.05, 2.6, 8), c: INK.pole, at: [0, 1.3, 0]}, {g: bx(0.08, 0.5, 0.7), c: INK.bus, at: [0, 2.5, 0]}, {g: bx(0.09, 0.1, 0.5), c: INK.chalk, at: [0, 2.6, 0]}, {g: bx(0.06, 0.6, 0.42), c: INK.plate, at: [0, 1.5, 0]}, {g: cy(0.2, 0.24, 0.08, 12), c: INK.kerb, at: [0, 0.04, 0]}])

  const root = new THREE.Group(); root.name = 'acts3d'; scene.add(root)
  /** what throws a shadow: things, never a mark, a glow or a crowd */
  const solid: ReadonlySet<THREE.Material> = new Set<THREE.Material>([mPaint, mCrate, mBall, mBus, mDark, mBanner])
  const mk = (g: THREE.BufferGeometry, m: THREE.Material, name: string, parent: THREE.Object3D) => { const x = new THREE.Mesh(g, m); x.name = name; x.castShadow = solid.has(m); x.receiveShadow = solid.has(m) || m === film.stone; parent.add(x); return x }
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, name: string, parent: THREE.Object3D, colours = false) => { const x = new THREE.InstancedMesh(g, m, n); x.name = name; x.frustumCulled = false; x.count = 0; if (colours) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); x.castShadow = x.receiveShadow = solid.has(m); parent.add(x); return x }

  // the shared pieces: a brick wall (the goal's and the rope's), the burst of chalk / sparks / dust
  const wall = mk(gBox, film.stone, 'acts3d-wall', root), WALLS = new Map<string, THREE.BufferGeometry>(); wall.castShadow = true; let foot: THREE.Mesh | null = null, walled = ''
  const FXN = 220, fxPos = new Float32Array(FXN * 3), fxCol = new Float32Array(FXN * 3), gFx = keep(new THREE.BufferGeometry())
  gFx.setAttribute('position', new THREE.BufferAttribute(fxPos, 3)); gFx.setAttribute('color', new THREE.BufferAttribute(fxCol, 3))
  const fx = new THREE.Points(gFx, mFx); fx.frustumCulled = false; fx.name = 'acts3d-fx'; root.add(fx)

  // the kick: the ball, its shadow, its trail (points), the two bins, the aim
  const kick = new THREE.Group(); root.add(kick)
  const ball = mk(gBall, mBall, 'acts3d-ball', kick), shadow = mk(gFlat, mBlob, 'acts3d-shadow', kick)
  const posts = inst(gBin, mPaint, 2, 'acts3d-posts', kick)
  // the carry: the stack, the dropped ones, the kerbs, the wet patch, the stall and its chalk line
  const carry = new THREE.Group(); root.add(carry)
  const sleeve = mk(built([{g: cy(0.05, 0.066, 0.26, 10).scale(1, 1, 0.42), c: cA, at: [0, -0.13, 0]}, {g: cy(0.067, 0.067, 0.035, 10).scale(1, 1, 0.42), c: cB, at: [0, -0.27, 0]}]), mPaint, 'acts3d-sleeve', carry)
  const crates = inst(gBox, mCrate, 6, 'acts3d-crates', carry), fallen = inst(gBox, mCrate, 6, 'acts3d-fallen', carry)
  const bumps = inst(film.built(part(new RoundedBoxGeometry(7, 0.07, 0.3, 2, 0.03), INK.kerb, 'concrete')), mPaint, 3, 'acts3d-bumps', carry), puddle = mk(gFlat, mWater, 'acts3d-wet', carry), stall = mk(gBox, mCrate, 'acts3d-stall', carry), line = mk(gFlat, basic({color: INK.chalk, opacity: 0.8}), 'acts3d-line', carry)
  // the run: the bins, the alleys' arrows, the bus, its door, the stop
  const runG = new THREE.Group(); root.add(runG)
  const things = {bin: inst(gBin, mPaint, 16, 'acts3d-bins', runG), bench: inst(gBench, mPaint, 16, 'acts3d-benches', runG), pram: inst(gPram, mPaint, 16, 'acts3d-prams', runG)}, arrows = inst(gFlat, mArrow, 20, 'acts3d-arrows', runG)
  const bus = mk(gBus, mBus, 'acts3d-bus', runG), trim = mk(gTrim, mPaint, 'acts3d-bus-trim', runG), wheels = inst(gWheel, mDark, 4, 'acts3d-wheels', runG), door = mk(gPlane, mDoor, 'acts3d-door', runG)
  const stop = mk(gStop, mPaint, 'acts3d-stop', runG)
  // the rope: the banner, the rope, the bracket
  const ropeG = new THREE.Group(); root.add(ropeG)
  const banner = mk(gBanner, mBanner, 'acts3d-banner', ropeG)
  const ropes = film.rope(ROPE_SEG * 3, INK.rope, ropeG)
  const chantG = new THREE.Group(); root.add(chantG)
  // the drum's stick, in the drummer's fist
  const beater = new THREE.Mesh(keep(mergeGeometries([new THREE.CylinderGeometry(0.011, 0.013, 0.34, 7), new THREE.SphereGeometry(0.036, 8, 6).translate(0, 0.18, 0)])!), mCrate); beater.name = 'acts3d-beater'; beater.visible = false; chantG.add(beater)
  // the end itself (set.ts): the terrace, its people, the drum and the flags, for the song and for the banner
  const end = createEnd({keep, lite: o.lite, film, blob, a: cA, b: cB, ink: {chalk: INK.chalk, dark: INK.busDark}, year: o.year}); root.add(end.group)
  // the wall: the spray game's own canvas laid on the bricks (its texture follows the paint), and the can's mist
  const sprayG = new THREE.Group(); root.add(sprayG)
  const mPiece = basic({color: INK.glow, opacity: 1}), piece = mk(gPlane, mPiece, 'acts3d-piece', sprayG)
  // the can in his fist: a tin body, a band and a cap of the colour in it, and the paint in the air between it and the wall
  const mTin = std({color: INK.chalk, roughness: 0.32, metalness: 0.5}), mInk = std({color: INK.chalk, roughness: 0.55}), mMist = basic({map: soft, color: INK.chalk, opacity: 0.3}), canG = new THREE.Group(), mist = Array.from({length: 6}, () => mk(gPlane, mMist, 'acts3d-mist', sprayG)), nozzle = new THREE.Vector3()
  canG.name = 'acts3d-can'; sprayG.add(canG); mk(keep(new THREE.CylinderGeometry(0.032, 0.032, 0.155, 18)), mTin, 'acts3d-tin', canG); mk(keep(new THREE.CylinderGeometry(0.0326, 0.0326, 0.06, 18)), mInk, 'acts3d-band', canG).position.y = -0.02; mk(keep(new THREE.CylinderGeometry(0.015, 0.031, 0.02, 18)), mTin, 'acts3d-neck', canG).position.y = 0.087; mk(keep(new THREE.CylinderGeometry(0.01, 0.01, 0.022, 10)), mInk, 'acts3d-nozzle', canG).position.y = 0.107
  let pieceTex: THREE.CanvasTexture | null = null, pieceOf: HTMLCanvasElement | null = null, pieceTick = 0
  // THE GATE: the way in (one built piece), the flare in his hand, the van it can end in; and the light of a lit one
  const friskG = new THREE.Group(); root.add(friskG)
  const way = mk(gBox, mPaint, 'acts3d-gate', friskG), stick = mk(gBox, mPaint, 'acts3d-flare', friskG), van = mk(gBox, mPaint, 'acts3d-van', friskG); way.visible = van.visible = false; way.position.z = GATE_V; stick.scale.set(0.035, 0.24, 0.035)
  // the smoke is the club's own colour, the strongest one it may print
  const strong = [...club].sort((a, b) => { const s = (h: string) => new THREE.Color(h).getHSL({h: 0, s: 0, l: 0}); const x = s(a), y = s(b); return y.s * Math.min(y.l, 1 - y.l) - x.s * Math.min(x.l, 1 - x.l) })[0] ?? accent, bright = '#' + new THREE.Color(strong).lerp(new THREE.Color(INK.glow), 0.25).getHexString()
  const mBurn = basic({map: soft, color: bright, opacity: 0, blending: THREE.AdditiveBlending}), mCore = basic({map: soft, color: INK.glow, opacity: 0, blending: THREE.AdditiveBlending}), mSmoke = basic({map: soft, color: bright, opacity: 0.22})
  const burn = mk(gPlane, mBurn, 'acts3d-burn', friskG), core = mk(gPlane, mCore, 'acts3d-core', friskG), smoke = Array.from({length: 7}, () => mk(gPlane, mSmoke, 'acts3d-smoke', friskG))
  for (const x of [burn, core, ...smoke]) { x.rotation.y = Math.PI; x.visible = false }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color()
  const place = (im: THREE.InstancedMesh, i: number, p: L3, s: [number, number, number], rot: [number, number, number] = [0, 0, 0], c?: string) => {
    m4.compose(ps.set(-p.u, p.y, p.v), q.setFromEuler(e.set(rot[0], rot[1], rot[2])), sc.set(s[0], s[1], s[2])); im.setMatrixAt(i, m4)
    if (c && im.instanceColor) im.setColorAt(i, col.set(c))
  }
  const done = (im: THREE.InstancedMesh, n: number) => { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }

  /* ─── the street's own models (docs/life/models.md): the plain shapes above stand in until they arrive ─── */
  const near = (raw: Raw) => raw.lods[o.lite ? Math.min(1, raw.lods.length - 1) : 0]!, wear = (raw: Raw, second?: string) => keep(studioMaterial(raw.source, {second}))
  /** what has to be read at dusk (a post, a thing in his way) gives back a little of its own colour */
  const lift1 = (m: THREE.Material): THREE.Material => { const x = m as THREE.MeshStandardMaterial; if (x.isMeshStandardMaterial) { x.emissive.set(INK.glow); x.emissiveMap = x.map; x.emissiveIntensity = x.map ? 0.07 : 0; x.needsUpdate = true } return m }
  const put1 = (path: string, then: (g: THREE.BufferGeometry, m: THREE.Material, raw: Raw) => void, second?: string) => loadModel(path).then(raw => { if (raw?.source) then(near(raw), wear(raw, second), raw) })
  // the ultras' four (ultras.ts): the alleys, the convoy, the walk, the hotel
  const ultras = createUltras({keep, root, lite: o.lite, year: o.year, cA, cB, accent, strong, bright, chalk: INK.chalk, film, basic, soft, pool, blob, ring: ringTex, model: (path, then, second) => put1(path, (g, m, raw) => then(g, lift1(m), raw), second)})
  const {bench} = ultras
  // the marks and the lamps of the acts made here, on the same bench: where the ball is to go, the lamp over a wall at night, the dark under what stands
  const aim = bench.cues(1, kick, 'aim'), lampK = bench.pools(1, kick, 'lamplight'), washK = bench.glows(1, kick, 'wall-light', pool)
  const underC = bench.shades(14, carry, 'under'), underR = bench.shades(52, runG, 'under'), underF = bench.shades(12, friskG, 'under')
  // the matchday's four (matchday.ts): the cloth he paints, the mosaic, the press, the one who leads
  const matchday = createMatchday({keep, lite: o.lite, bench, end, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, paint: mPaint, stone: film.stone, basic, soft, blob, ring: ringTex, fallback: bannerTex.image as HTMLCanvasElement})
  // hands and people (hands.ts): the stall, the swap, the ball back, the shelter
  const handsOf = createHands({keep, lite: o.lite, bench, end, ball, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, warn: INK.warn, paint: mPaint, stone: film.stone, basic, blob, ring: ringTex})
  // close to somebody (close.ts): a father's hand, one cab, one striker
  const closeTo = createClose({keep, lite: o.lite, bench, ball, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, warn: INK.warn, paint: mPaint, stone: film.stone, basic, blob, ring: ringTex, arrow: arrowTex})
  // his turn to carry (last.ts): the shoulders, the seat beside him, the bus
  const lastOf = createLast({keep, lite: o.lite, bench, end, farEnd: FAR_END, ball, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, warn: INK.warn, paint: mPaint, stone: film.stone, basic, blob, ring: ringTex})
  // the yard's three (yard.ts): one touch, bottle caps, the give and go
  const yardOf = createYard({keep, lite: o.lite, bench, ball, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, paint: mPaint, stone: film.stone, basic, blob, ring: ringTex, soft})
  // the night on the roof (roof.ts)
  const storm = createRoof({lite: o.lite, bench, cA, accent, chalk: INK.chalk, basic, blob})
  // the acts written as one file each (plugs.ts)
  const plugs = createPlugs({keep, lite: o.lite, bench, end, ball, cA, cB, accent, chalk: INK.chalk, dark: INK.busDark, warn: INK.warn, paint: mPaint, stone: film.stone, basic, blob, ring: ringTex, arrow: arrowTex, soft})
  // (their empty places stand in the scene from the start: a picture made later is made into its place, in the picture)
  root.add(...Object.values(plugs.groups))
  const groups = {...plugs.groups, kick, carry, run: runG, rope: ropeG, chant: chantG, spray: sprayG, frisk: friskG, ...ultras.groups, ...matchday.groups, ...handsOf.groups, ...closeTo.groups, ...lastOf.groups, ...yardOf.groups, ...storm.groups} as const
  // the cloth on the ropes is the one he made, once he has made one
  let hung = 0, hisTex: THREE.CanvasTexture | null = null
  const hang = () => { if (hung === displayArt.v) return; hung = displayArt.v; hisTex?.dispose(); hisTex = null; const c = displayArt.worn ?? displayArt.clean; if (c) { hisTex = new THREE.CanvasTexture(c); hisTex.colorSpace = THREE.SRGBColorSpace; hisTex.anisotropy = 4 } mBanner.map = hisTex ?? bannerTex }
  const asked = new Set<string>()
  let realBus = false, realStop = false, realStall = false, slab: THREE.Mesh | null = null
  const FLOOR = 0.19
  function need(k: ArenaFrame['scene']['k']) {
    film.wake(); if (isRoof(k)) return
    if (isPlug(k)) { plugs.need(k); return }
    if (k === 'rope' || k === 'chant' || k === 'frisk') end.need()
    if (isUltra(k)) { ultras.need(k); return }
    if (isMatchday(k)) { matchday.need(k); return }
    if (isHands(k)) { handsOf.need(k); return }
    if (isClose(k)) { closeTo.need(k); return }
    if (isYard(k)) { yardOf.need(k); return }
    if (isLast(k)) { if (k !== 'bus') end.need(); lastOf.need(k); return }
    if (asked.has(k) || typeof window === 'undefined') return
    asked.add(k)
    if (k === 'kick') {
      put1('street/bin-old', (g, m) => { posts.geometry = g; posts.material = lift1(m) })
      void loadSet('court').then(g => { const x = g && painted(g, {...TOWN, track: '#908c87', line: INK.chalk}, GAIN.evening); if (!x) return; slab = mk(keep(x), film.stone, 'acts3d-slab', kick); slab.position.y = -0.18; court.visible = false })
    }
    if (k === 'run') {
      put1('street/bin-old', (g, m) => { things.bin.geometry = g; things.bin.material = lift1(m) }); /* a scooter left across the lane: four park benches stood in the middle of a road (26.12.2026) */ put1('street/scooter', (g, m) => { things.bench.geometry = keep(g.clone().rotateY(Math.PI / 2 - 0.25)); things.bench.material = lift1(m) }); put1('street/crates-fruit', (g, m) => { things.pram.geometry = g; things.pram.material = lift1(m) })
      put1('street/bus-stop-old', (g, m) => { stop.geometry = g; stop.material = m; realStop = true })
      const b = busOf(o.year()); if (b) put1('vehicles/' + b.id, (g, m) => { bus.geometry = g; bus.material = m; realBus = true; trim.visible = false }, INK.chalk)
    }
    if (k === 'frisk') {
      void loadSet('gate').then(g => { const x = g && painted(g, {...TOWN, club: cA, track: '#a9a49c', line: INK.chalk, dark: '#6c7079', lamp: INK.glow}, GAIN.night); if (x) { way.geometry = keep(x); way.visible = true } })
      void loadSet('flare').then(g => { const x = g && painted(g, {...TOWN, cloth: strong, club: strong, label: INK.chalk}, GAIN.evening); if (x) { stick.geometry = keep(x); stick.scale.setScalar(1.25) } })
      put1('vehicles/vw-bus', (g, m) => { van.geometry = g; van.material = m; van.visible = true }, INK.chalk)
    }
    if (k === 'carry') {
      // (our own stall, the one of the market games: the bought one's melons were crumpled paper, and its trunk with buckles took the place of the shirts' crate in the middle of the walk, 25.12.2026)
      void loadSet('stall').then(g => { const x = g && painted(g, TOWN, GAIN.evening); if (x) { stall.geometry = keep(x); stall.material = mPaint; realStall = true } })
    }
  }

  let lastAct = '', lastFallen = 0, fallenAt: {u: number; v: number; r: number}[] = [], groundY = 0, parked = true
  /** how far under (or over) the act's own floor the street is at a spot of the run: asked once for each thing that stands there */
  let under: (u: number, v: number) => number = () => 0; const lowAt = new Map<string, number>()
  const footOf = (u: number, v: number) => { const k = `${u.toFixed(1)}:${v.toFixed(1)}`; let y = lowAt.get(k); if (y === undefined) lowAt.set(k, y = under(u, v) - groundY); return y }

  /* ─── the kinds ─── */
  const net = film.net(14, 8), gNet = net.geometry, netRest = Float32Array.from(gNet.attributes.position!.array as ArrayLike<number>); let netStill = true; kick.add(net)
  net.rotation.y = Math.PI
  const lines = canvas(768, 768, g => {
    g.strokeStyle = INK.chalk; g.lineWidth = 5
    g.strokeRect(58, 60, 652, 795); g.strokeRect(195, 60, 378, 172)
    g.beginPath(); g.arc(384, 232, 96, 0, Math.PI); g.stroke()
    g.beginPath(); g.arc(384, 750, 145, Math.PI, 2 * Math.PI); g.stroke()
    for (let i = 0; i < 4300; i++) g.clearRect((0.5 + wob(i)) * 768, (0.5 + wob(i+21)) * 768, 5, 3)
  }, keep)
  const court = mk(gFlat, basic({map: lines, opacity: 0.62}), 'acts3d-court', kick)
  court.position.set(0, 0.006, 3.8); court.rotation.y = Math.PI; court.scale.set(10, 1, 10)

  const drawWall = (w: {v: number; w: number; h: number} | null, paint?: string) => {
    wall.visible = !!w; if (foot) foot.visible = !!w; if (!w) return
    const of = `${w.w}x${w.h}${paint ?? ''}`
    if (walled !== of) { walled = of; let g = WALLS.get(of); if (!g) WALLS.set(of, g = film.wall(w.w, w.h, paint)); wall.geometry = g; if (foot) { root.remove(foot); foot.geometry.dispose() } foot = film.contact([{x0: -w.w / 2, x1: w.w / 2, z0: -0.04, z1: 0.36}], 0.012, root, {reach: 0.34, k: 0.6}) }
    wall.position.set(0, 0, w.v); foot?.position.set(0, 0, w.v)
  }
  function drawKick(s: KickScene, f: ArenaFrame) {
    drawWall(s.wall)
    net.visible = !!s.posts
    if (s.posts) { net.scale.set(Math.abs(s.posts[1]!.u - s.posts[0]!.u), 1.75, 1); net.position.set(0, 0.88, s.posts[0]!.v + 0.89) }
    // the net gives where the ball hits it and swings back
    if (s.bulge || !netStill) { const p = gNet.attributes.position as THREE.BufferAttribute, arr = p.array as Float32Array, w = net.scale.x || 1
      for (let i = 0; i < arr.length; i += 3) { const du = netRest[i]! * w - (s.bulge?.u ?? 0), dy = netRest[i + 1]! * 1.75 + 0.88 - (s.bulge?.y ?? 0); arr[i + 2] = s.bulge && !f.still ? -0.75 * s.bulge.k * Math.exp(-(du * du + dy * dy) * 1.6) : 0 }
      p.needsUpdate = true; netStill = !s.bulge }
    // the ball: rolling as it goes, its shadow under it (smaller and fainter as it rises)
    at(ball, s.ball); ball.scale.setScalar(1.18); ball.rotation.set(s.roll, s.spin * f.t * 6, 0)
    shadow.position.set(-s.ball.u, 0.012, s.ball.v); const h = Math.max(0, s.ball.y - 0.11); shadow.scale.setScalar(0.42 + h * 0.25); (mBlob as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.85 - h * 0.25)
    // two bins for posts
    s.posts?.forEach((p, i) => place(posts, i, {...p, y: 0}, [1, 1, 1], [0, i, 0])); done(posts, s.posts ? 2 : 0)
    bench.clear(aim, lampK, washK); if (s.aim) bench.more(aim, {u: s.aim.u, y: s.aim.y, v: s.aim.v - 0.05}, 0.55, Math.PI, 0, accent, 1)
    // after dark the wall he plays at has its lamp: on the bricks and on the ground the ball runs over
    const deep = s.wall?.v ?? s.posts?.[0]!.v ?? 6; bench.more(lampK, {u: 0, y: 0.014, v: deep * 0.55}, [8, 1, deep * 1.5], 0, 0, TOWN.lamp, 0.06); if (s.wall) bench.more(washK, {u: 0, y: s.wall.h * 0.55, v: s.wall.v - 0.03}, [s.wall.w * 1.1, s.wall.h * 1.5, 1], 0, 0, TOWN.lamp, 0.035); bench.sent(aim, lampK, washK)
  }
  /** the stack stands on his own two hands, wherever they are at his age (it hung in the air over a boy of nine, 25.12.2026),
   *  and leans, each crate a little more than the one under it */
  const BOX3: [number, number, number] = [0.42, 0.225, 0.32]; let armful: L3 | null = null
  function stacked(s: CarryScene, base: L3) {
    let a = 0, r = 0
    for (let i = 0; i < s.crates; i++) { a = s.tilt * (1 + 0.12 * i); r = 0.12 + i * 0.227; place(crates, i, {u: base.u + Math.sin(a) * r, y: base.y + Math.cos(a) * r, v: base.v}, BOX3, [0, 0, a]) }
    // a sleeve in the club's colour got out from under the top lid: it hangs straight whatever the stack does, and says which way is down
    sleeve.visible = s.crates > 0; sleeve.position.set(-(base.u + Math.sin(a) * r + 0.16), base.y + Math.cos(a) * r + 0.09, base.v - 0.17); sleeve.rotation.set(0.1, 0, s.tilt * 0.35 + s.wind * 0.25)
  }
  function drawCarry(s: CarryScene) {
    drawWall(null)
    stacked(s, armful ?? {u: s.hands.u, y: s.hands.y - 0.2, v: s.hands.v}); done(crates, s.crates)
    if (s.dropped > lastFallen) { for (let k = lastFallen; k < s.dropped; k++) fallenAt.push({u: Math.sign(s.tilt || 1) * (0.8 + 0.2 * k), v: s.hands.v + 0.3, r: 0.6 + k}); lastFallen = s.dropped }
    fallenAt.forEach((c, i) => place(fallen, i, {u: c.u, y: 0.17, v: c.v}, BOX3, [0.3, c.r, 1.2]))
    done(fallen, fallenAt.length)
    bench.clear(underC); for (const c of fallenAt) bench.more(underC, {u: c.u, y: 0.014, v: c.v}, [0.72, 1, 0.66], c.r); for (const k of s.kerbs) bench.more(underC, {u: 0, y: 0.013, v: k}, [7.6, 1, 0.62]); bench.more(underC, {u: 0.9, y: 0.014, v: s.finish + 1.6}, [3, 1, 2.2]); bench.sent(underC)
    s.kerbs.forEach((k, i) => place(bumps, i, {u: 0, y: 0.015, v: k}, [1, 1, 1])); done(bumps, s.kerbs.length)
    const w = s.puddles[0]; puddle.visible = !!w; if (w) { puddle.position.set(0.1, 0.01, w.v + w.len / 2); puddle.scale.set(2.3, 1, w.len * 1.2) }
    if (realStall) { stall.scale.setScalar(1); stall.position.set(0.9, 0, s.finish + 3.1); stall.rotation.y = Math.PI / 2 } else { stall.scale.set(1.5, 0.85, 0.8); stall.position.set(-1.1, 0.42, s.finish + 0.9) }
    line.position.set(0, 0.015, s.finish); line.scale.set(2.6, 1, 0.22)
  }
  function drawRun(s: RunScene, f: ArenaFrame) {
    drawWall(null)
    const n = {bin: 0, bench: 0, pram: 0}; bench.clear(underR); if (s.bus) bench.more(underR, {u: s.bus.u, y: 0.012, v: s.bus.v - 5}, [3.3, 1, 11.4])
    for (const o of s.obstacles) { if (n[o.kind] >= 16) continue; const foot = footOf(o.at.u, o.at.v); bench.more(underR, {u: o.at.u, y: foot + 0.015, v: o.at.v}, o.kind === 'bin' ? 0.85 : o.kind === 'bench' ? [1.6, 1, 0.8] : [0.9, 1, 1.2]); place(things[o.kind], n[o.kind]++, {u: o.at.u, y: foot + (o.hit ? 0.28 : 0), v: o.at.v}, [1, 1, 1], o.hit ? [0, 0.6, 1.4] : [0, wob(o.at.v) * 0.5, 0]) }
    bench.sent(underR); done(things.bin, n.bin); done(things.bench, n.bench); done(things.pram, n.pram)
    // the alleys: chalk arrows up the quick line, glowing while it is open
    let a = 0
    for (const al of s.alleys) for (let v = al.v0 + 1; v < al.v1 && a < 20; v += 1.6) place(arrows, a++, {u: al.u, y: 0.02, v}, [0.9, 1, 0.9], [0, Math.PI, 0])
    done(arrows, a); (mArrow as THREE.MeshBasicMaterial).opacity = 0.55 + 0.35 * Math.abs(Math.sin(f.t * 4))
    // the bus: its front at `v`, its doors glowing while they are open; the stop's pole and sign
    // it leans on its springs as it pulls away
    // no bus: a race to a chalk line across the road, or nothing at all
    bus.visible = trim.visible = stop.visible = !!s.bus
    if (!s.bus) { done(wheels, 0); door.visible = false; if (s.finish !== null) { /* the line they start from, and the one they race to */ for (const v of [0.3, s.finish]) place(arrows, a++, {u: 0, y: 0.021, v}, [5.4, 1, 0.22], [0, 0, 0]); done(arrows, a) } return }
    const L = BUS_L, away = s.bus.v - s.stop
    bus.position.set(-s.bus.u, 1.95 + (f.still || !s.bus.leaving ? 0 : 0.015 * Math.sin(f.t * 22)), s.bus.v - L / 2); bus.rotation.x = f.still || away <= 0 ? 0 : -0.02 * Math.exp(-away * 0.25)
    trim.position.copy(bus.position); trim.rotation.copy(bus.rotation); if (realBus) { bus.position.y -= 1.95; bus.position.z -= 0.65 }
    for (let i = 0; i < 4; i++) place(wheels, i, {u: s.bus.u + (i % 2 ? 1.2 : -1.2), y: 0.5, v: s.bus.v - (i < 2 ? 2 : 8)}, [1, 1, 1], [0, 0, Math.PI / 2])
    done(wheels, realBus ? 0 : 4)
    door.visible = s.bus.doors; door.position.set(-(s.bus.u - 1.27), 1.55, s.bus.v - L * 0.35); if (realBus) door.visible = false; door.rotation.set(0, Math.PI / 2, 0); door.scale.set(1.2, 2, 1); (mDoor as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * Math.abs(Math.sin(f.t * 5))
    stop.position.set(-(s.bus.u - (realStop ? 6.6 : 1.8)), 0, s.stop - (realStop ? 3 : 1.5)); stop.rotation.y = realStop ? -Math.PI / 2 : 0
  }
  const slope = Math.hypot(END.run, END.rise), dz = END.run / slope, dy = END.rise / slope
  const tops = [0, 1, 2].map(() => new THREE.Vector3()), from = new THREE.Vector3(), to = new THREE.Vector3(); let roped = 0
  /** one man's rope: down from the cloth to his upper fist (it sags a little when nobody pulls), through the lower one, and its end hanging */
  function strand(i: number, up: THREE.Vector3, low: THREE.Vector3, sag: number) {
    const n = i * ROPE_SEG, top = tops[i]!; from.copy(top)
    for (let j = 1; j <= 4; j++) { const k = j / 4; to.lerpVectors(top, up, k); to.y -= sag * 4 * k * (1 - k); ropes.lay(n + j - 1, from, to); from.copy(to) }
    ropes.lay(n + 4, up, low); from.copy(low)
    // the loose end is a rope: it falls, swings a little, and what is too long lies on the ground (two straight sticks hung from a fist, 26.12.2026)
    for (const [j, x, y, z] of [[5, 0.02, 0.36, -0.03], [6, -0.015, 0.74, 0.0], [7, 0.03, low.y - 0.02, -0.05], [8, 0.2, low.y - 0.018, -0.2]] as const) { to.set(low.x + x, Math.max(0.02, low.y - y), low.z + z); ropes.lay(n + j, from, to); from.copy(to) }
  }
  function drawRope(s: RopeScene, f: ArenaFrame) {
    drawWall(null)
    // the cloth climbs the end over their heads: its top edge goes first, a side that is pulled off the call lags behind
    const pos = gBanner.attributes.position as THREE.BufferAttribute, uv = gBanner.attributes.uv as THREE.BufferAttribute, h = 0.1 + 0.9 * s.banner.h
    for (let j = 0, i = 0; j <= BY; j++) for (let k = 0; k <= BX; k++, i++) {
      const x = k / BX - 0.5, up = 1 - j / BY, reach = Math.max(0.05, h - s.banner.tilt * x * 0.42 * Math.min(1, h * 2)), d = up * reach * BL
      const wave = f.still ? 0 : (Math.sin(x * 9 + s.banner.ripple * 2.6 + d * 0.8) * 0.11 + Math.sin(d * 1.7 - s.banner.ripple * 3.4) * 0.09) * Math.min(1, d)
      // the first metre comes over the front wall, then it lies on the hands of the end
      const y = 1.25 + Math.min(1, d) * 1.75 + d * dy + wave - 0.25 * Math.sin((x + 0.5) * Math.PI) * 0.6
      pos.setXYZ(i, -x * BW, y, END.v0 - 0.12 + Math.min(1, d) * 0.1 + d * dz); uv.setXY(i, x + 0.5, 1 - reach * (1 - up))
    }
    pos.needsUpdate = uv.needsUpdate = true; if (!o.lite || ++pieceTick % 2 === 0) gBanner.computeVertexNormals()
    end.update({lift: s.banner.h >= 1 ? [1, 1, 1] : [0.25 * s.pull, 0.25 * s.pull, 0.25 * s.pull], roar: 0.2 + 0.7 * s.banner.h, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still, under: h * BL * dz})
    // the ropes: from each pair of hands over the front wall to the cloth's top edge (one that got away is in his other hand)
    const hands = [f.hero, ...f.cast].map(a => ({r: a.pose.reachR ?? f.hero.pose.reachL ?? {u: a.at.u, y: 1.6, v: 0.4}, u: a.at.u}))
    hands.slice(0, 3).forEach((q, i) => { const u = q.u * 3.1, d = Math.max(0.05, h - s.banner.tilt * (u / BW) * 0.42 * Math.min(1, h * 2)) * BL; tops[i]!.set(-u, 2.75 + d * dy, END.v0 + d * dz); strand(i, palmA.set(-q.r.u, q.r.y, q.r.v), palmA, 0.16 * (1 - s.pull)) }); roped = Math.min(3, hands.length); ropes.done(roped * ROPE_SEG)
  }
  function drawFrisk(s: FriskScene, f: ArenaFrame) {
    const inside = s.set === 'end', fl = s.flare, lit = fl?.lit ?? 0
    end.group.visible = inside; way.position.y = inside ? -200 : 0
    if (inside) end.update({lift: [s.roar, s.roar, s.roar], roar: s.roar, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still, clear: [{x: -f.hero.at.u, z: f.hero.at.v}, ...f.cast.map(c => ({x: -c.at.u, z: c.at.v}))]})
    van.position.set(-s.van.u, inside ? -200 : 0, s.van.v + GATE_V); van.rotation.y = Math.PI / 2
    bench.clear(underF); if (!inside) { bench.more(underF, {u: s.van.u, y: 0.014, v: s.van.v + GATE_V}, [5.4, 1, 2.6]); for (const a of [f.hero, ...f.cast]) bench.more(underF, {u: a.at.u, y: 0.015, v: a.at.v}, 0.8) } bench.sent(underF)
    stick.visible = !!fl; if (fl) { stick.position.set(-fl.at.u, fl.at.y, fl.at.v); stick.rotation.set(fl.big ? 0.15 : 0.5, 0, fl.big ? 0 : 0.25) }
    burn.visible = core.visible = lit > 0.02; for (const x of smoke) x.visible = lit > 0.02
    if (!fl || lit <= 0.02) return
    // it breathes, it never strobes
    const k = f.still ? 1 : 1 + 0.07 * Math.sin(f.t * 5.3) + 0.04 * Math.sin(f.t * 8.9), y = fl.at.y + 0.24
    burn.position.set(-fl.at.u, y, fl.at.v - 0.05); burn.scale.setScalar(2.3 * lit * k); mBurn.opacity = 0.8 * lit; core.position.set(-fl.at.u, y, fl.at.v - 0.07); core.scale.setScalar(0.7 * lit * k); mCore.opacity = lit
    smoke.forEach((m, i) => { const a = f.still ? (i + 0.5) / 7 : (f.t * 0.16 + i / 7) % 1; m.position.set(-fl.at.u + Math.sin(i * 2.1 + a * 2) * 0.5 * a + a * 0.9, y + 0.15 + a * 2.6, fl.at.v + 0.12 + 0.05 * i); m.scale.setScalar((0.7 + 2.9 * a) * lit * Math.sin(Math.PI * Math.min(1, a * 1.15 + 0.08))) }); mSmoke.opacity = 0.8 * lit
  }
  function drawChant(s: ChantScene, f: ArenaFrame) {
    drawWall(null)
    end.update({lift: s.lift, roar: s.roar, wait: s.wait, dim: s.call, drum: s.drum, showDrum: !s.row, t: f.t, still: f.still, ...(s.row ? {clear: [{x: -f.hero.at.u, z: f.hero.at.v}, ...f.cast.map(c => ({x: -c.at.u, z: c.at.v}))]} : {})})
  }
  function drawSpray(s: SprayScene) {
    // grey bricks: a club's red and its white are both read on them (on red ones the red was lost, and the street's lamps made them orange, 26.12.2026)
    drawWall(s.wall, WALL_GREY)
    if (s.canvas !== pieceOf) { pieceTex?.dispose(); pieceOf = s.canvas; pieceTex = s.canvas ? new THREE.CanvasTexture(s.canvas) : null; if (pieceTex) pieceTex.colorSpace = THREE.SRGBColorSpace; mPiece.map = pieceTex; mPiece.needsUpdate = true }
    // the paint is uploaded every other picture (a phone's budget), every picture while the can hisses
    if (pieceTex && (s.hiss || ++pieceTick % 2 === 0)) pieceTex.needsUpdate = true
    piece.visible = !!pieceTex
    piece.position.set(-s.piece.u, s.piece.y, s.wall.v - 0.01); piece.rotation.set(0, Math.PI, 0); piece.scale.set(s.piece.w, s.piece.h, 1)
  }
  /** the bursts: each a seeded spray of points from where it happened, falling and fading (additive, so they glow at dusk) */
  function drawFx(f: ArenaFrame) {
    let n = 0
    for (const b of f.fx) {
      const age = f.t - b.t0, fade = Math.max(0, 1 - age / 1.1)
      const c = b.k === 'spark' ? accent : b.k === 'dust' ? INK.dust : b.k === 'confetti' ? null : INK.chalk
      for (let i = 0; i < b.n && n < FXN; i++, n++) {
        const a1 = wob(i * 7 + b.t0 * 13) * Math.PI * 2, a2 = wob(i * 3 + 1 + b.t0 * 5) + 0.5, sp = b.k === 'confetti' ? 2.6 : b.k === 'chalk' ? 1.4 : 1.8
        const vu = Math.cos(a1) * sp * a2, vy = (b.k === 'dust' ? 0.6 : 1.6) * (0.4 + a2), vv = (b.k === 'chalk' ? -0.9 : Math.sin(a1)) * sp * (0.3 + a2 * 0.7)
        const fall = b.k === 'confetti' ? 1.5 : 4.9
        fxPos[n * 3] = -(b.at.u + vu * age); fxPos[n * 3 + 1] = Math.max(0.02, b.at.y + vy * age - fall * age * age); fxPos[n * 3 + 2] = b.at.v + vv * age
        col.set(c ?? (i % 3 === 0 ? cA : i % 3 === 1 ? cB : INK.chalk)).multiplyScalar(fade)
        fxCol[n * 3] = col.r; fxCol[n * 3 + 1] = col.g; fxCol[n * 3 + 2] = col.b
      }
    }
    // the way the finger is drawing: bright dots along the line the ball will fly, the last ones the biggest
    if (f.scene.k === 'kick') for (const [i, p] of (f.scene.path ?? []).entries()) { if (n >= FXN) break; col.set(i % 2 ? accent : INK.chalk).multiplyScalar(0.55 + 0.45 * (i / 24)); for (let r = 0; r < 2 && n < FXN; r++) { fxPos[n * 3] = -p.u; fxPos[n * 3 + 1] = p.y + 0.03 * r; fxPos[n * 3 + 2] = p.v; fxCol[n * 3] = col.r; fxCol[n * 3 + 1] = col.g; fxCol[n * 3 + 2] = col.b; n++ } }
    // the trail of a ball in flight: the same points, fainter
    if (f.scene.k === 'kick' && !f.still) f.scene.trail.forEach((p, i, all) => { const was = all[i - 1] ?? p, k = ((i + 1) / all.length) ** 1.4; for (let r = 0; r < 4 && n < FXN; r++, n++) { const q = r / 4; fxPos[n * 3] = -(was.u + (p.u - was.u) * q); fxPos[n * 3 + 1] = was.y + (p.y - was.y) * q; fxPos[n * 3 + 2] = was.v + (p.v - was.v) * q; fxCol[n * 3] = fxCol[n * 3 + 1] = fxCol[n * 3 + 2] = k } })
    gFx.setDrawRange(0, n); (gFx.attributes.position as THREE.BufferAttribute).needsUpdate = true; (gFx.attributes.color as THREE.BufferAttribute).needsUpdate = true
  }

  /* ─── the frame ─── */
  /** the ultras' places are laid over whatever the far ground is there (the sea, the wet road) */
  const DECK = 1.4
  const deckOf = (k: string) => (isRoof(k) ? ROOF_DECK : DECK)
  const inRoom = (k: string) => isUltra(k) || isMatchday(k) || isHands(k) || isClose(k) || isLast(k) || isYard(k) || isRoof(k) || isPlug(k)
  /** played on the neighbourhood court itself (courtGame.ts), on its painted face (look/court.ts), in the town and not on a set */
  const onCourt = (f: ArenaFrame) => f.scene.k === 'moves' && !!f.scene.court, COURT_FACE = 0.064
  /** how high the act's own ground is: the yard's slab, the pavement of a run, or the road */
  const lift = (f: ArenaFrame) => (onCourt(f) ? Math.max(groundY, COURT_FACE) : f.scene.k === 'carry' || f.scene.k === 'run' ? groundY : f.scene.k === 'kick' && slab ? FLOOR : inRoom(f.scene.k) ? deckOf(f.scene.k) : 0)
  /** whose hands have changed places in this act (handed.ts): what is held goes along */
  const other = new Set<string>(), OTHER = {l: 'r', r: 'l', wl: 'wr', wr: 'wl', kl: 'kr', kr: 'kl', h: 'h', n: 'n'} as const
  const worldPose = (p: ArenaPose, f: ArenaFrame, turned: boolean): Pose => {
    const reach = (r: L3 | null | undefined) => { if (!r) return null; const w = toWorld(f.anchor, r); return {x: w.x, y: lift(f) + r.y, z: w.z} }
    return {palm: true, speed: p.speed ?? 0, gesture: p.gesture ?? null, celebrate: !!p.celebrate, carry: !!p.carry, effort: p.effort ?? 0, joy: p.joy ?? 0.5, lean: p.lean ?? 0, lookDown: p.lookDown ?? 0, crouch: p.crouch ?? 0, knees: !!p.knees, panting: !!p.panting, scarfUp: !!p.scarfUp, mood: p.mood ?? 'warm', sit: !!p.sit, seated: !!p.sit, ...(p.grip ? {grip: p.grip} : {}), ...(p.flat ? {flat: turned && p.flat !== true && p.flat !== 'under' ? (p.flat === 'r' ? 'l' as const : 'r' as const) : p.flat} : {}), ...(p.joins ? {joins: turned ? {...p.joins, hand: p.joins.hand === 'r' ? 'l' as const : 'r' as const} : p.joins} : {}), reach: reach(turned ? p.reachL : p.reachR), reachL: reach(turned ? p.reachR : p.reachL), gaze: true, ...(f.last ? {awake: true} : {})}
  }
  const worldActor = (a: ArenaActor, f: ArenaFrame, who = 'hero'): WorldActor => { const w = toWorld(f.anchor, a.at), turned = changes(a, other.has(who)); if (turned) other.add(who); else other.delete(who); return {x: w.x, z: w.z, y: a.at.y + (onCourt(f) ? lift(f) : inRoom(f.scene.k) ? deckOf(f.scene.k) : 0), face: f.anchor.yaw + a.face, pose: worldPose(a.pose, f, turned), roll: (a.pose.dive ?? 0) * 1.12 * (Math.cos(a.face) < 0 ? -1 : 1)} }

  return {
    soon(k) { need(k); return k === 'rope' || k === 'chant' || k === 'frisk' ? end.come().then(() => end.group) : isUltra(k) ? ultras.come(k).then(() => ultras.groups[k]) : isMatchday(k) ? matchday.come(k).then(() => matchday.groups[k]) : isHands(k) ? handsOf.come(k).then(() => handsOf.groups[k]) : isClose(k) ? closeTo.come(k).then(() => closeTo.groups[k]) : isLast(k) ? lastOf.come(k).then(() => lastOf.groups[k]) : isPlug(k) ? plugs.come(k).then(() => plugs.groups[k]) : isYard(k) ? yardOf.come(k).then(() => yardOf.groups[k]) : isRoof(k) ? Promise.resolve(storm.groups.roof) : Promise.resolve(null) },
    update(f, _dt, warmed) {
      if (!f) {
        // before the stage is warmed the props stay in the scene (so their programs are built with the street's), parked out of sight
        if (!warmed) { root.visible = true; root.position.set(0, -500, 0); for (const g of Object.values(groups)) g.visible = true; parked = true; return }
        root.visible = false; lastAct = ''; return
      }
      if (parked || f.act + f.anchor.x + f.anchor.z !== lastAct) {
        parked = false; lastAct = f.act + f.anchor.x + f.anchor.z; lastFallen = 0; fallenAt = []
        // a road's height is the road's, not that of the kerb he set out from: a scooter and the bins hung a hand's width over the asphalt (26.12.2026)
        const c = Math.cos(f.anchor.yaw), n = Math.sin(f.anchor.yaw); under = (u, v) => o.ground(f.anchor.x - u * c + v * n, f.anchor.z + u * n + v * c); lowAt.clear()
        groundY = f.scene.k === 'run' ? [6, 14, 24, 36, 50].map(v => under(0, v)).sort((a, b) => a - b)[2]! : o.ground(f.anchor.x, f.anchor.z)
        root.position.set(f.anchor.x, 0, f.anchor.z); root.rotation.set(0, f.anchor.yaw, 0)
      }
      root.visible = true; need(f.scene.k); root.position.y = lift(f)
      for (const [k, g] of Object.entries(groups)) g.visible = k === f.scene.k
      const far = isPlug(f.scene.k) ? plugs.of(f.scene.k).terrace?.(f) ?? null : null
      end.group.visible = far !== null || f.scene.k === 'chant' || f.scene.k === 'rope' || atTheEnd(f.scene.k) || (f.scene.k === 'toss' && f.scene.v === 'pitch') || f.scene.k === 'up'; end.group.position.set(0, 0, far ?? (f.scene.k === 'toss' ? FAR_END : 0))
      switch (f.scene.k) {
        case 'kick': drawKick(f.scene, f); break
        case 'carry': drawCarry(f.scene); break
        case 'run': drawRun(f.scene, f); break
        case 'rope': hang(); drawRope(f.scene, f); break
        case 'chant': drawChant(f.scene, f); break
        case 'spray': drawSpray(f.scene); break
        case 'frisk': drawFrisk(f.scene, f); break
        default: drawWall(isYard(f.scene.k) && !onCourt(f) ? yardOf.plain(f.scene.k) : null); if (isMatchday(f.scene.k)) matchday.draw(f); else if (isHands(f.scene.k)) handsOf.draw(f); else if (isClose(f.scene.k)) closeTo.draw(f); else if (isLast(f.scene.k)) lastOf.draw(f); else if (isYard(f.scene.k)) yardOf.draw(f); else if (isRoof(f.scene.k)) storm.draw(f); else if (isPlug(f.scene.k)) plugs.draw(f); else ultras.draw(f)
      }
      film.tick(f.t, f.still); drawFx(f); if (f.last) film.over()
    },
    up: f => lift(f),
    cam(f) {
      const p = toWorld(f.anchor, f.cam.at), l = toWorld(f.anchor, f.cam.look), y0 = lift(f)
      const push = !f.still && f.scene.k === "kick" && !f.scene.aim ? Math.min(1, f.scene.trail.length / 10) * Math.max(0, Math.min(1, f.scene.ball.v / 6)) : 0
      return {pos: new THREE.Vector3(p.x, y0 + f.cam.at.y, p.z), look: new THREE.Vector3(l.x, y0 + f.cam.look.y, l.z), fov: f.cam.fov - 3.5 * push, rate: f.cam.rate}
    },
    // the step he stands on in the end is his own floor
    floor: f => (onCourt(f) ? f.hero.at.y + lift(f) : isRoof(f.scene.k) ? ROOF_DECK : f.scene.k === 'frisk' ? (f.scene.set === 'end' ? f.hero.at.y : 0) : f.scene.k === 'cab' || f.scene.k === 'ride' || f.scene.k === 'bus' ? DECK : inRoom(f.scene.k) ? f.hero.at.y + DECK : f.scene.k === 'chant' && f.scene.row ? f.hero.at.y : f.scene.k === 'kick' && slab ? FLOOR : null),
    hold(f, take) {
      const grip: typeof take = (who, side, at, axis) => take(who, side === 'h' || !other.has(who) ? side : OTHER[side], at, axis)
      if (isUltra(f.scene.k)) { ultras.hold(f, grip); return }
      if (isPlug(f.scene.k)) { plugs.of(f.scene.k).hold?.(f, grip); return }
      if (isMatchday(f.scene.k)) { matchday.hold(f, grip); return }
      if (isHands(f.scene.k)) { handsOf.hold(f, grip); return }
      if (isClose(f.scene.k) || isLast(f.scene.k) || isYard(f.scene.k) || isRoof(f.scene.k)) return
      const s = f.scene, L = (g: THREE.Object3D, p: THREE.Vector3) => g.worldToLocal(p)
      if (s.k === 'frisk' && s.flare) {
        if (!grip(s.flare.by, 'r', palmA, axisA)) return
        friskG.updateWorldMatrix(true, false)
        if (axisA.y < 0) axisA.negate()
        // held low, the lit end up and clear of the fist
        axisB.copy(palmA).add(axisA); L(friskG, palmA); L(friskG, axisB).sub(palmA).normalize(); if (s.flare.lit > 0.02) axisB.lerp(UP, 0.55).normalize()
        stick.quaternion.setFromUnitVectors(UP, axisB); stick.position.copy(palmA).addScaledVector(axisB, 0.075)
        if (s.flare.lit > 0.02) { /* the fire is on the end of it, not beside it (25.12.2026) */ stick.geometry.boundingBox ?? stick.geometry.computeBoundingBox(); palmA.addScaledVector(axisB, 0.085 + stick.geometry.boundingBox!.max.y * stick.scale.y); burn.position.copy(palmA); burn.position.z -= 0.05; core.position.copy(palmA); core.position.z -= 0.07 }
      } else if (s.k === 'rope') {
        // each rope comes down from the cloth through both of his fists, and its end hangs from the lower one
        ropeG.updateWorldMatrix(true, false)
        ;['hero', ...f.cast.map(c => c.who)].slice(0, 3).forEach((who, i) => {
          // two ropes in two hands: his own through his right, the boy's through his left (one rope ran across him from fist to fist, a pipe with two corners, 26.12.2026)
          if (s.two && i < 2) { if (!grip('hero', i ? 'l' : 'r', palmA, axisA)) return; L(ropeG, palmA); strand(i, palmA, palmB.copy(palmA).setY(palmA.y - 0.09), 0.1); return }
          if (!grip(who, 'l', palmA, axisA) || !grip(who, 'r', palmB, axisB)) return
          L(ropeG, palmA); L(ropeG, palmB); const up = palmA.y >= palmB.y ? palmA : palmB; strand(i, up, up === palmA ? palmB : palmA, 0.16 * (1 - s.pull))
        })
        ropes.done(roped * ROPE_SEG)
      } else if (s.k === 'carry') {
        if (!grip('hero', 'l', palmA, axisA) || !grip('hero', 'r', palmB, axisB)) return
        carry.updateWorldMatrix(true, false); L(carry, palmA); L(carry, palmB); armful = {u: -(palmA.x + palmB.x) / 2, y: (palmA.y + palmB.y) / 2 + 0.005, v: (palmA.z + palmB.z) / 2 + 0.13}; stacked(s, armful); crates.instanceMatrix.needsUpdate = true
      } else if (s.k === 'spray') {
        canG.visible = grip('hero', 'r', palmA, axisA); for (const m of mist) m.visible = canG.visible && s.hiss && !!s.aim; if (!canG.visible) return
        sprayG.updateWorldMatrix(true, false); L(sprayG, palmA); mInk.color.set(s.ink); mMist.color.set(s.ink)
        canG.position.set(palmA.x, palmA.y + 0.03, palmA.z + 0.015); canG.rotation.set(0.12, 0, s.hiss ? 0 : 0.1); nozzle.set(palmA.x, palmA.y + 0.14, palmA.z + 0.05)
        if (s.hiss && s.aim) mist.forEach((m, i) => { const a = f.still ? (i + 0.5) / 6 : (f.t * 3.4 + i / 6) % 1; axisB.set(-s.aim!.u, s.aim!.y, s.aim!.v - 0.03); m.position.lerpVectors(nozzle, axisB, a); m.rotation.set(0, Math.PI, 0); m.scale.setScalar(0.05 + 0.3 * a) })
      } else if (s.k === 'chant') {
        beater.visible = grip('mate', 'r', palmA, axisA); if (!beater.visible) return
        chantG.updateWorldMatrix(true, false); if (axisA.y < 0) axisA.negate()
        // toward the skin of the drum, in front of him
        axisB.copy(palmA).add(axisA); L(chantG, palmA); L(chantG, axisB).sub(palmA); axisB.z += 0.8; axisB.normalize()
        beater.quaternion.setFromUnitVectors(UP, axisB); beater.position.copy(palmA).addScaledVector(axisB, 0.11)
      }
    },
    dispose: () => { pieceTex?.dispose(); hisTex?.dispose() },
    actors(f) { return {hero: worldActor(f.hero, f), cast: f.cast.map(c => ({...worldActor(c, f, c.who), who: c.who}))} },
  }
}
