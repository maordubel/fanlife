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
 * act's own small palette; the club's colours come from its skin, minus every banned colour.
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {ArenaActor, ArenaFrame, ArenaPose, CarryScene, ChantScene, KickScene, L3, RopeScene, RunScene, SprayScene} from '@/lib/life/hood/acts3d/types'
import {toWorld} from '@/lib/life/hood/acts3d'
import type {Pose} from '../figure'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type Arena = {
  /** one frame of the act (null: no act; the props go) */
  update(f: ArenaFrame | null, dt: number, warmed: boolean): void
  /** the camera's place and aim in the world, for this frame */
  cam(f: ArenaFrame): {pos: THREE.Vector3; look: THREE.Vector3; fov: number; rate: number}
  /** the bodies in the world: where, which way, and the pose for `figure.pose` */
  actors(f: ArenaFrame): {hero: WorldActor; cast: (WorldActor & {who: string})[]}
  dispose(): void
}
export type WorldActor = {x: number; z: number; y: number; face: number; pose: Pose}

/* the act's own small palette (paint, chalk, wood, the city's bus): never a club colour, never yellow */
const INK = {brickA: '#7d4436', brickB: '#6a3a30', brickC: '#8a5444', mortar: '#4a3f3a', chalk: '#f4f1ea', glow: '#ffffff', wood: '#8a6a48', woodDark: '#5c4632', bin: '#3d4a45', bench: '#5b4636', pram: '#2f3a52', bus: '#5d6f86', busDark: '#1d2530', wheel: '#151515', pole: '#9aa0a6', water: '#26313d', kerb: '#9c9a94', jacketA: '#26303f', jacketB: '#5a2a2a', ball: '#f2efe8', ballInk: '#1e2430', rope: '#d8cfbd', dust: '#8b7d6b', glass: '#16202b', tail: '#8e2f2a', lamp: '#e9ecef', busRoof: '#72839a', plate: '#d9dde1', lid: '#2b3532', pramCloth: '#465575'} as const

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, keep: Keep, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
/** a seeded wobble for hand-drawn chalk (the same stroke every time) */
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) - 0.5 }
/** a local point in the props' group (the group carries the anchor's turn: x is −u) */
const at = (o: THREE.Object3D, p: L3, dy = 0) => o.position.set(-p.u, p.y + dy, p.v)

export function createArena(o: {scene: THREE.Scene; keep: Keep; skin: {p: string; s: string; t: string}; banned: (hex: string) => boolean; ground: (x: number, z: number) => number}): Arena {
  const {scene, keep} = o
  const club = [o.skin.p, o.skin.s, o.skin.t].filter(c => !o.banned(c))
  const cA = club[0] ?? INK.chalk, cB = club.find(c => c !== cA) ?? INK.busDark
  // what is lit (the square to hit, his marks, the open alley): the brightest of the club's colours that may be printed
  const lum = (h: string) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b }
  const accent = [...club].sort((a, b) => lum(b) - lum(a)).find(c => lum(c) > 0.12 && lum(c) < 0.9) ?? INK.glow

  /* ─── textures (drawn once) ─── */
  const brick = canvas(256, 128, g => {
    g.fillStyle = INK.mortar; g.fillRect(0, 0, 256, 128)
    for (let r = 0; r < 8; r++) for (let k = -1; k < 9; k++) { const i = r * 11 + k; g.fillStyle = [INK.brickA, INK.brickB, INK.brickC][(i * 7 + 3) % 3]!; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 11, 30, 4) }
    // Pitted faces and a chipped lit edge, baked once, no extra material.
    for (let k = 0; k < 2200; k++) {
      g.globalAlpha = 0.06 + Math.abs(wob(k + 17)) * 0.29
      g.fillStyle = k % 3 ? INK.mortar : INK.chalk
      g.fillRect(128 + wob(k) * 256, 64 + wob(k + 71) * 128, k % 6 ? 1 : 3, 1)
    }
    // old chalk and a scuff of balls (the wall has been played on for years)
    g.globalAlpha = 0.18; g.fillStyle = INK.chalk; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(128 + wob(i) * 220, 70 + wob(i + 50) * 90, 3 + Math.abs(wob(i + 9)) * 6, 0, Math.PI * 2); g.fill() }
  }, keep, true)
  const chalkSq = canvas(128, 128, g => {
    g.strokeStyle = INK.chalk; g.lineCap = 'round'
    for (let pass = 0; pass < 3; pass++) {
      g.globalAlpha = pass ? 0.45 : 0.95; g.lineWidth = pass ? 3 : 7; g.beginPath()
      const c = [[12, 12], [116, 12], [116, 116], [12, 116], [12, 12]] as const
      c.forEach(([x, y], i) => { const px = x + wob(i * 3 + pass) * 6, py = y + wob(i * 5 + pass * 7) * 6; if (i) g.lineTo(px, py); else g.moveTo(px, py) })
      g.stroke()
    }
  }, keep)
  const soft = canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }, keep)
  const blob = canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,0.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }, keep)
  const ballTex = canvas(256, 128, g => {
    g.fillStyle = INK.ball; g.fillRect(0, 0, 256, 128); g.fillStyle = INK.ballInk
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = k * 43 + (r % 2) * 21, y = 20 + r * 44; g.beginPath(); for (let a = 0; a < 5; a++) { const an = (a / 5) * Math.PI * 2; g[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * 11, y + Math.sin(an) * 11) } g.closePath(); g.fill() }
  }, keep)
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
  const ringTex = canvas(128, 128, g => { g.strokeStyle = INK.chalk; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 0.35; g.lineWidth = 26; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke() }, keep)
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
  const bannerTex = canvas(512, 128, g => {
    // the club's colours in halves and a chevron, no letters (a banner is the end's, not a word of ours)
    g.fillStyle = cA; g.fillRect(0, 0, 512, 128); g.fillStyle = cB; g.fillRect(0, 64, 512, 64)
    g.fillStyle = INK.chalk; g.beginPath(); g.moveTo(196, 14); g.lineTo(256, 64); g.lineTo(316, 14); g.lineTo(296, 14); g.lineTo(256, 46); g.lineTo(216, 14); g.closePath(); g.fill()
    g.beginPath(); g.moveTo(196, 114); g.lineTo(256, 64); g.lineTo(316, 114); g.lineTo(296, 114); g.lineTo(256, 82); g.lineTo(216, 114); g.closePath(); g.fill()
    for (let x = 0; x < 512; x++) {
      g.globalAlpha = 0.14 * Math.abs(Math.sin(x * 0.105))
      g.fillStyle = Math.cos(x * 0.097) < 0 ? INK.wheel : INK.glow
      g.fillRect(x, 0, 1, 128)
    }
    g.globalAlpha = 1
    g.fillStyle = INK.chalk; g.fillRect(0, 0, 512, 6); g.fillRect(0, 122, 512, 6)
  }, keep)

  /* ─── materials (the street's own kinds: their programs are already built) ─── */
  const std = (p: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({roughness: 0.85, metalness: 0, ...p}))
  const basic = (p: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}))
  const mBrick = std({map: brick}), mBall = std({map: ballTex, roughness: 0.55}), mCrate = std({map: crateTex}), mKerb = std({color: INK.kerb}), mBus = std({map: busTex, roughness: 0.5}), mDark = std({color: INK.wheel}), mPole = std({color: INK.pole, metalness: 0.4, roughness: 0.5}), mWater = std({color: INK.water, roughness: 0.08, metalness: 0.6})
  const mJacket = std({color: INK.jacketA})
  const mChalk = basic({map: chalkSq, color: INK.chalk}), mAim = basic({map: ringTex, color: INK.chalk}), mFill = basic({color: accent, opacity: 0.5, blending: THREE.AdditiveBlending}), mBlob = basic({map: blob}), mArrow = basic({map: arrowTex, color: accent, opacity: 0.9}), mRing = basic({map: ringTex, color: INK.chalk})
  const mDoor = basic({color: accent, opacity: 0.55, blending: THREE.AdditiveBlending}), mBanner = std({map: bannerTex, side: THREE.DoubleSide, roughness: 0.9}), mRope = keep(new THREE.LineBasicMaterial({color: INK.rope}))
  const mFx = keep(new THREE.PointsMaterial({map: soft, size: 0.16, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending}))

  /* ─── geometry ─── */
  const gBox = keep(new THREE.BoxGeometry(1, 1, 1)), gPlane = keep(new THREE.PlaneGeometry(1, 1)), gBall = keep(new THREE.SphereGeometry(0.11, 18, 12)), gWheel = keep(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14))
  const gFlat = keep(new THREE.PlaneGeometry(1, 1)); gFlat.rotateX(-Math.PI / 2)
  const gBanner = keep(new THREE.PlaneGeometry(6, 1.4, 16, 1))
  const bannerRest = Float32Array.from(gBanner.attributes.position!.array as ArrayLike<number>)

  /* what stands in the road, each one merged into a single painted piece (one draw call however many parts it has) */
  type Part = {g: THREE.BufferGeometry; c: string; at?: [number, number, number]; rot?: [number, number, number]}
  const built = (parts: Part[]): THREE.BufferGeometry => {
    const all = parts.map(({g, c, at: p = [0, 0, 0], rot = [0, 0, 0]}) => {
      const x = g.index ? g.toNonIndexed() : g.clone(); g.dispose()
      x.rotateX(rot[0]); x.rotateY(rot[1]); x.rotateZ(rot[2]); x.translate(p[0], p[1], p[2])
      const k = new THREE.Color(c), n = x.attributes.position!.count, a = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b }
      x.setAttribute('color', new THREE.BufferAttribute(a, 3)); return x
    })
    const m = keep(mergeGeometries(all)!); all.forEach(x => x.dispose()); return m
  }
  const bx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), cy = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n)
  const mPaint = std({vertexColors: true, roughness: 0.7})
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
  const mk = (g: THREE.BufferGeometry, m: THREE.Material, name: string, parent: THREE.Object3D) => { const x = new THREE.Mesh(g, m); x.name = name; parent.add(x); return x }
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, name: string, parent: THREE.Object3D, colours = false) => { const x = new THREE.InstancedMesh(g, m, n); x.name = name; x.frustumCulled = false; x.count = 0; if (colours) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); parent.add(x); return x }

  // the shared pieces: a brick wall (the wall acts and the rope's), the chalk, the burst of chalk / sparks / dust
  const wall = mk(gBox, mBrick, 'acts3d-wall', root)
  const outline = inst(gPlane, mChalk, 16, 'acts3d-chalk', root), fill = inst(gPlane, mFill, 16, 'acts3d-lit', root)
  const FXN = 220, fxPos = new Float32Array(FXN * 3), fxCol = new Float32Array(FXN * 3), gFx = keep(new THREE.BufferGeometry())
  gFx.setAttribute('position', new THREE.BufferAttribute(fxPos, 3)); gFx.setAttribute('color', new THREE.BufferAttribute(fxCol, 3))
  const fx = new THREE.Points(gFx, mFx); fx.frustumCulled = false; fx.name = 'acts3d-fx'; root.add(fx)

  // the kick: the ball, its shadow, its trail (points), the jackets, the kerb, the aim
  const kick = new THREE.Group(); root.add(kick)
  const ball = mk(gBall, mBall, 'acts3d-ball', kick), shadow = mk(gFlat, mBlob, 'acts3d-shadow', kick)
  const jackets = inst(gBox, mJacket, 2, 'acts3d-jackets', kick), posts = inst(gBin, mPaint, 2, 'acts3d-posts', kick), kerb = mk(gBox, mKerb, 'acts3d-kerb', kick)
  const aim = mk(gPlane, mAim, 'acts3d-aim', kick)
  // the carry: the stack, the dropped ones, the kerbs, the wet patch, the stall and its chalk line
  const carry = new THREE.Group(); root.add(carry)
  const crates = inst(gBox, mCrate, 6, 'acts3d-crates', carry), fallen = inst(gBox, mCrate, 6, 'acts3d-fallen', carry)
  const bumps = inst(gBox, mKerb, 3, 'acts3d-bumps', carry), puddle = mk(gFlat, mWater, 'acts3d-wet', carry), stall = mk(gBox, mCrate, 'acts3d-stall', carry), line = mk(gFlat, mChalk, 'acts3d-line', carry)
  // the run: the bins, the alleys' arrows, the bus, its door, the stop
  const runG = new THREE.Group(); root.add(runG)
  const things = {bin: inst(gBin, mPaint, 16, 'acts3d-bins', runG), bench: inst(gBench, mPaint, 16, 'acts3d-benches', runG), pram: inst(gPram, mPaint, 16, 'acts3d-prams', runG)}, arrows = inst(gFlat, mArrow, 20, 'acts3d-arrows', runG)
  const bus = mk(gBus, mBus, 'acts3d-bus', runG), trim = mk(gTrim, mPaint, 'acts3d-bus-trim', runG), wheels = inst(gWheel, mDark, 4, 'acts3d-wheels', runG), door = mk(gPlane, mDoor, 'acts3d-door', runG)
  const stop = mk(gStop, mPaint, 'acts3d-stop', runG)
  // the rope: the banner, the rope, the bracket
  const ropeG = new THREE.Group(); root.add(ropeG)
  const banner = mk(gBanner, mBanner, 'acts3d-banner', ropeG), bracket = mk(gBox, mPole, 'acts3d-bracket', ropeG)
  const ropePos = new Float32Array(10 * 3), gRope = keep(new THREE.BufferGeometry()); gRope.setAttribute('position', new THREE.BufferAttribute(ropePos, 3))
  const ropes = new THREE.LineSegments(gRope, mRope); ropes.frustumCulled = false; ropeG.add(ropes)
  // the chant: the marks rolling in, his ring, the lane they roll along
  const chantG = new THREE.Group(); root.add(chantG)
  // A single batched terrace behind the live front row. Never touches their rhythm lane.
  const standTex = canvas(1024, 320, g => {
    g.fillStyle = INK.busDark; g.fillRect(0, 0, 1024, 320)
    for (let r = 0; r < 8; r++) for (let i = 0; i < 41; i++) {
      const j = r * 41 + i, x = i * 26 + wob(j) * 10, y = r * 33 + 45 + wob(j + 20) * 12
      g.fillStyle = [cA, INK.jacketA, cB, cA, INK.busDark][j % 5]!
      g.beginPath(); g.ellipse(x, y + 13, 14, 21, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = j % 3 ? INK.wood : INK.woodDark
      g.beginPath(); g.arc(x, y - 10, 8, 0, Math.PI * 2); g.fill()
      g.fillStyle = INK.wheel; g.fillRect(x - 8, y - 18, 16, 6)
      if (j % 5 === 1) {
        g.strokeStyle = INK.wood; g.lineWidth = 4
        g.beginPath(); g.moveTo(x - 11, y + 6); g.lineTo(x - 18, y - 24)
        g.moveTo(x + 11, y + 6); g.lineTo(x + 18, y - 24); g.stroke()
        g.fillStyle = cA; g.fillRect(x - 22, y - 29, 44, 8)
        g.fillStyle = cB; for (const dx of [-17, -12, 10, 15]) g.fillRect(x + dx, y - 29, 3, 8)
      }
    }
    g.fillStyle = INK.busDark; g.fillRect(0, 282, 1024, 38)
    g.fillStyle = cA; g.fillRect(0, 285, 1024, 18)
    g.fillStyle = cB; g.fillRect(0, 303, 1024, 6)
  }, keep)
  const stand = mk(gPlane, basic({map: standTex}), 'acts3d-end', chantG)
  stand.rotation.y = Math.PI; stand.scale.set(28, 7.6, 1); stand.position.set(0, 3.79, 9.5)
  // Reuse the game's terrace art. Print it in club inks once when the image arrives.
  // Leave the procedural rows in place on first paint or when the asset is unavailable.
  const crowdImage = typeof Image === 'undefined' ? null : new Image()
  if (crowdImage) {
    crowdImage.onload = () => {
      const g = (standTex.image as HTMLCanvasElement).getContext('2d')
      if (!g) return
      g.save()
      g.fillStyle = INK.busDark; g.fillRect(0, 0, 1024, 282)
      g.filter = 'grayscale(1) contrast(1.16)'
      for (let k = 0; k < 2; k++) {
        const h = crowdImage.naturalHeight
        g.drawImage(crowdImage, 0, h * 0.225, crowdImage.naturalWidth, h * 0.4, k ? -85 : 0, k * 131 - 22, 1112, 184)
      }
      g.filter = 'none'
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = cA; g.fillRect(0, 0, 1024, 285)
      g.globalCompositeOperation = 'source-over'
      // The scarves hang from the rail, behind the cast and the timing rings.
      for (let x = 0; x < 1024; x += 125) {
        g.fillStyle = cA; g.fillRect(x, 266, 117, 41)
        g.fillStyle = cB; g.fillRect(x, 276, 117, 7)
        for (let k = 0; k < 8; k++) g.fillRect(x + 4 + k * 15, 290, 6, 9)
      }
      g.restore(); standTex.needsUpdate = true
    }
    crowdImage.src = '/life/art/standCrowd.webp'
  }
  const marks = inst(gFlat, mRing, 10, 'acts3d-marks', chantG, true), ring = mk(gFlat, mRing, 'acts3d-ring', chantG), lane = mk(gFlat, mBlob, 'acts3d-lane', chantG)
  // the wall: the spray game's own canvas laid on the bricks (its texture follows the paint), and the can's mist
  const sprayG = new THREE.Group(); root.add(sprayG)
  const mPiece = basic({color: INK.glow, opacity: 1}), piece = mk(gPlane, mPiece, 'acts3d-piece', sprayG)
  let pieceTex: THREE.CanvasTexture | null = null, pieceOf: HTMLCanvasElement | null = null, pieceTick = 0
  const groups = {kick, carry, run: runG, rope: ropeG, chant: chantG, spray: sprayG} as const

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color()
  const place = (im: THREE.InstancedMesh, i: number, p: L3, s: [number, number, number], rot: [number, number, number] = [0, 0, 0], c?: string) => {
    m4.compose(ps.set(-p.u, p.y, p.v), q.setFromEuler(e.set(rot[0], rot[1], rot[2])), sc.set(s[0], s[1], s[2])); im.setMatrixAt(i, m4)
    if (c && im.instanceColor) im.setColorAt(i, col.set(c))
  }
  const done = (im: THREE.InstancedMesh, n: number) => { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }

  let lastAct = '', lastFallen = 0, fallenAt: {u: number; v: number; r: number}[] = [], groundY = 0, parked = true

  /* ─── the kinds ─── */
  const coping = mk(gBox, mKerb, 'acts3d-coping', root)
  const meshTex = canvas(640, 384, g => {
    g.strokeStyle = INK.chalk; g.lineWidth = 2.8
    for (let x = -384; x < 1050; x += 41) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 384, 384)
      g.moveTo(x, 0); g.lineTo(x - 384, 384); g.stroke()
    }
    g.lineWidth = 24; g.strokeRect(0, 0, 640, 395)
  }, keep)
  const net = mk(gPlane, basic({map: meshTex, opacity: 0.84}), 'acts3d-net', kick)
  net.rotation.y = Math.PI
  const lines = canvas(768, 768, g => {
    g.strokeStyle = INK.chalk; g.lineWidth = 5
    g.strokeRect(58, 60, 652, 795); g.strokeRect(195, 60, 378, 172)
    g.beginPath(); g.arc(384, 232, 96, 0, Math.PI); g.stroke()
    g.beginPath(); g.arc(384, 750, 145, Math.PI, 2 * Math.PI); g.stroke()
    for (let i = 0; i < 4300; i++) g.clearRect((0.5 + wob(i)) * 768, (0.5 + wob(i+21)) * 768, 5, 3)
  }, keep)
  const court = mk(gFlat, basic({map: lines, opacity: 0.36}), 'acts3d-court', kick)
  court.position.set(0, 0.006, 3.8); court.rotation.y = Math.PI; court.scale.set(10, 1, 10)

  const drawWall = (w: {v: number; w: number; h: number} | null) => {
    coping.visible = !!w
    if (w) { coping.scale.set(w.w + 0.15, 0.11, 0.45); coping.position.set(0, w.h, w.v + 0.16) }
    wall.visible = !!w
    if (!w) return
    wall.scale.set(w.w, w.h, 0.32); wall.position.set(0, w.h / 2, w.v + 0.16)
    brick.repeat.set(w.w / 2.2, w.h / 1.1)
  }
  function drawKick(s: KickScene, f: ArenaFrame) {
    drawWall(s.wall)
    net.visible = !!s.posts
    if (s.posts) { net.scale.set(Math.abs(s.posts[1]!.u - s.posts[0]!.u), 1.75, 1); net.position.set(0, 0.88, s.posts[0]!.v + 0.89) }
    // the chalk: an outline for every square; the lit ones glow and the one just hit flashes up and out
    let n = 0, lit = 0
    for (const t of s.targets) {
      const size = t.half * 2, rot: [number, number, number] = t.flat ? [-Math.PI / 2, 0, 0] : [0, Math.PI, 0], p = t.flat ? {...t.at, y: 0.015} : {...t.at, v: t.at.v - 0.005}
      place(outline, n++, p, [size, size, 1], rot)
      if (t.lit || t.pop > 0) { const k = t.lit ? 1 + 0.06 * Math.sin(f.t * 8) : 1 + t.pop * 0.6; place(fill, lit++, t.flat ? {...p, y: 0.02} : {...p, v: p.v - 0.01}, [size * k, size * k, 1], rot) }
    }
    done(outline, n); done(fill, lit); (mFill as THREE.MeshBasicMaterial).opacity = 0.52 + (f.still ? 0 : 0.18 * Math.sin(f.t * 6))
    // the ball: rolling as it goes, its shadow under it (smaller and fainter as it rises)
    at(ball, s.ball); ball.rotation.set(s.roll, s.spin * f.t * 6, 0)
    shadow.position.set(-s.ball.u, 0.012, s.ball.v); const h = Math.max(0, s.ball.y - 0.11); shadow.scale.setScalar(0.42 + h * 0.25); (mBlob as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.85 - h * 0.25)
    // the jackets for posts, the kerb, the aim ring where his finger points
    // the jackets for posts; two bins in the street
    if (s.posts && s.bins) s.posts.forEach((p, i) => place(posts, i, {...p, y: 0}, [1, 1, 1], [0, i, 0])); done(posts, s.posts && s.bins ? 2 : 0)
    if (s.posts && !s.bins) { s.posts.forEach((p, i) => place(jackets, i, {...p, y: 0.06}, [0.55, 0.12, 0.42], [0, i ? 0.4 : -0.3, 0])); done(jackets, 2) } else done(jackets, 0)
    kerb.visible = s.kerb !== null; if (s.kerb !== null) { kerb.scale.set(9, 0.24, 0.4); kerb.position.set(0, 0.12, s.kerb + 0.2) }
    aim.visible = !!s.aim
    if (s.aim) { const flat = s.variant === 'kerb', pw = s.power ?? 0.5, good = pw >= 0.4 && pw <= 0.82; aim.position.set(-s.aim.u, flat ? 0.03 : s.aim.y, flat ? s.aim.v : s.aim.v - 0.05); aim.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : Math.PI, 0); aim.scale.setScalar(0.55 + (good ? 0 : 0.35)); mAim.color.set(good ? accent : INK.chalk) }
  }
  function drawCarry(s: CarryScene) {
    drawWall(null)
    // the stack in his hands, leaning (each crate a little more than the one under it)
    for (let i = 0; i < s.crates; i++) {
      const a = s.tilt * (1 + 0.12 * i), r = 0.17 + i * 0.32
      place(crates, i, {u: s.hands.u + Math.sin(a) * r, y: s.hands.y + Math.cos(a) * r, v: s.hands.v}, [0.52, 0.3, 0.4], [0, 0, a])
    }
    done(crates, s.crates)
    if (s.dropped > lastFallen) { for (let k = lastFallen; k < s.dropped; k++) fallenAt.push({u: Math.sign(s.tilt || 1) * (0.8 + 0.2 * k), v: s.hands.v + 0.3, r: 0.6 + k}); lastFallen = s.dropped }
    fallenAt.forEach((c, i) => place(fallen, i, {u: c.u, y: 0.2, v: c.v}, [0.52, 0.3, 0.4], [0.3, c.r, 1.2]))
    done(fallen, fallenAt.length)
    s.kerbs.forEach((k, i) => place(bumps, i, {u: 0, y: 0.03, v: k}, [2.2, 0.06, 0.22])); done(bumps, s.kerbs.length)
    const w = s.puddles[0]; puddle.visible = !!w; if (w) { puddle.position.set(0.1, 0.01, w.v + w.len / 2); puddle.scale.set(1.8, 1, w.len) }
    stall.scale.set(1.5, 0.85, 0.8); stall.position.set(-1.1, 0.42, s.finish + 0.9)
    line.position.set(0, 0.015, s.finish); line.scale.set(2.6, 1, 0.22)
  }
  function drawRun(s: RunScene, f: ArenaFrame) {
    drawWall(null)
    const n = {bin: 0, bench: 0, pram: 0}
    for (const o of s.obstacles) { if (n[o.kind] >= 16) continue; place(things[o.kind], n[o.kind]++, {u: o.at.u, y: o.hit ? 0.28 : 0, v: o.at.v}, [1, 1, 1], o.hit ? [0, 0.6, 1.4] : [0, wob(o.at.v) * 0.5, 0]) }
    done(things.bin, n.bin); done(things.bench, n.bench); done(things.pram, n.pram)
    // the alleys: chalk arrows up the quick line, glowing while it is open
    let a = 0
    for (const al of s.alleys) for (let v = al.v0 + 1; v < al.v1 && a < 20; v += 1.6) place(arrows, a++, {u: al.u, y: 0.02, v}, [0.9, 1, 0.9], [0, Math.PI, 0])
    done(arrows, a); (mArrow as THREE.MeshBasicMaterial).opacity = 0.55 + 0.35 * Math.abs(Math.sin(f.t * 4))
    // the bus: its front at `v`, its doors glowing while they are open; the stop's pole and sign
    // it leans on its springs as it pulls away
    const L = BUS_L, away = s.bus.v - s.stop
    bus.position.set(-s.bus.u, 1.95 + (f.still || !s.bus.leaving ? 0 : 0.015 * Math.sin(f.t * 22)), s.bus.v - L / 2); bus.rotation.x = f.still || away <= 0 ? 0 : -0.02 * Math.exp(-away * 0.25)
    trim.position.copy(bus.position); trim.rotation.copy(bus.rotation)
    for (let i = 0; i < 4; i++) place(wheels, i, {u: s.bus.u + (i % 2 ? 1.2 : -1.2), y: 0.5, v: s.bus.v - (i < 2 ? 2 : 8)}, [1, 1, 1], [0, 0, Math.PI / 2])
    done(wheels, 4)
    door.visible = s.bus.doors; door.position.set(-(s.bus.u - 1.27), 1.55, s.bus.v - L * 0.35); door.rotation.set(0, Math.PI / 2, 0); door.scale.set(1.2, 2, 1); (mDoor as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * Math.abs(Math.sin(f.t * 5))
    stop.position.set(-(s.bus.u - 1.8), 0, s.stop - 1.5)
  }
  function drawRope(s: RopeScene, f: ArenaFrame) {
    drawWall(s.wall)
    const bottom = 0.9, top = 4.6, y = bottom + s.banner.h * (top - bottom), v = s.wall.v - 0.12
    banner.position.set(0, y, v); banner.rotation.set(0, Math.PI, s.banner.tilt * 0.5)
    // the cloth moves: a ripple along it, more in the wind (none under reduced motion)
    const pos = gBanner.attributes.position as THREE.BufferAttribute, arr = pos.array as Float32Array
    for (let i = 0; i < arr.length; i += 3) arr[i + 2] = f.still ? 0 : Math.sin(bannerRest[i]! * 1.6 + s.banner.ripple * 3) * 0.06 * (1 - s.banner.h * 0.4)
    pos.needsUpdate = true
    bracket.scale.set(6.4, 0.12, 0.25); bracket.position.set(0, top + 1.05, v)
    // the rope: from each pair of hands up to the bracket, and down from it to the banner's top corners
    const top3 = (u: number) => [-u, top + 1, v]
    const hands = [f.hero, ...f.cast].map(a => a.pose.reachR ?? {u: a.at.u, y: 1.6, v: 0.4})
    let k = 0
    const seg = (a: number[], b: number[]) => { ropePos.set(a, k); ropePos.set(b, k + 3); k += 6 }
    hands.slice(0, 3).forEach(h => seg([-h.u, h.y, h.v], top3(h.u * 0.3)))
    const c = Math.cos(s.banner.tilt * 0.5), sn = Math.sin(s.banner.tilt * 0.5)
    seg(top3(-2.8), [-(-2.9 * c), y + 0.7 + 2.9 * sn, v]); seg(top3(2.8), [-(2.9 * c), y + 0.7 - 2.9 * sn, v])
    gRope.setDrawRange(0, k / 3); (gRope.attributes.position as THREE.BufferAttribute).needsUpdate = true
  }
  function drawChant(s: ChantScene, f: ArenaFrame) {
    drawWall(null)
    let n = 0
    for (const m of s.markers) { if (n >= 10) break; const big = m.hit === 'in' ? 1.25 : 0.7; place(marks, n++, {...m.at, y: 0.025}, [big, 1, big], [0, 0, 0], m.mine ? (m.hit === 'out' ? INK.dust : accent) : INK.chalk) }
    done(marks, n)
    const light = 0.68 + 0.28 * s.roar + (f.still ? 0 : 0.07 * Math.cos(f.t * 6))
    ;(stand.material as THREE.MeshBasicMaterial).color.setScalar(light)
    const near = s.markers.some(m => m.mine && !m.hit && Math.abs(m.at.v - s.ring.v) < 0.35)
    ring.position.set(-s.ring.u, 0.03, s.ring.v); ring.scale.setScalar(near ? 1.35 : 1.1 + (f.still ? 0 : 0.05 * Math.sin(f.t * 6)))
    lane.position.set(0, 0.012, (s.ring.v + 5.2) / 2); lane.scale.set(1.2, 1, 5.4)
  }
  function drawSpray(s: SprayScene) {
    drawWall(s.wall)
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
    if (f.scene.k === 'kick') f.scene.trail.forEach((p, i, all) => { if (n >= FXN) return; const k = f.still ? 0 : ((i + 1) / all.length) ** 2 * 0.85; fxPos[n * 3] = -p.u; fxPos[n * 3 + 1] = p.y; fxPos[n * 3 + 2] = p.v; fxCol[n * 3] = fxCol[n * 3 + 1] = fxCol[n * 3 + 2] = k; n++ })
    gFx.setDrawRange(0, n); (gFx.attributes.position as THREE.BufferAttribute).needsUpdate = true; (gFx.attributes.color as THREE.BufferAttribute).needsUpdate = true
  }

  /* ─── the frame ─── */
  const worldPose = (p: ArenaPose, f: ArenaFrame): Pose => {
    const reach = (r: L3 | null | undefined) => { if (!r) return null; const w = toWorld(f.anchor, r); return {x: w.x, y: groundY + r.y, z: w.z} }
    return {speed: p.speed ?? 0, gesture: p.gesture ?? null, celebrate: !!p.celebrate, carry: !!p.carry, effort: p.effort ?? 0, joy: p.joy ?? 0.5, lean: p.lean ?? 0, lookDown: p.lookDown ?? 0, crouch: p.crouch ?? 0, knees: !!p.knees, panting: !!p.panting, scarfUp: !!p.scarfUp, mood: p.mood ?? 'warm', reach: reach(p.reachR), reachL: reach(p.reachL), gaze: true}
  }
  const worldActor = (a: ArenaActor, f: ArenaFrame): WorldActor => { const w = toWorld(f.anchor, a.at); return {x: w.x, z: w.z, y: a.at.y, face: f.anchor.yaw + a.face, pose: worldPose(a.pose, f)} }

  return {
    update(f, _dt, warmed) {
      if (!f) {
        // before the stage is warmed the props stay in the scene (so their programs are built with the street's), parked out of sight
        if (!warmed) { root.visible = true; root.position.set(0, -500, 0); for (const g of Object.values(groups)) g.visible = true; parked = true; return }
        root.visible = false; lastAct = ''; return
      }
      if (parked || f.act + f.anchor.x + f.anchor.z !== lastAct) {
        parked = false; lastAct = f.act + f.anchor.x + f.anchor.z; lastFallen = 0; fallenAt = []
        groundY = o.ground(f.anchor.x, f.anchor.z)
        root.position.set(f.anchor.x, f.scene.k === 'carry' || f.scene.k === 'run' ? groundY : 0, f.anchor.z); root.rotation.set(0, f.anchor.yaw, 0)
      }
      root.visible = true
      for (const [k, g] of Object.entries(groups)) g.visible = k === f.scene.k
      outline.visible = fill.visible = f.scene.k === 'kick'
      switch (f.scene.k) {
        case 'kick': drawKick(f.scene, f); break
        case 'carry': drawCarry(f.scene); break
        case 'run': drawRun(f.scene, f); break
        case 'rope': drawRope(f.scene, f); break
        case 'chant': drawChant(f.scene, f); break
        case 'spray': drawSpray(f.scene); break
      }
      drawFx(f)
    },
    cam(f) {
      const p = toWorld(f.anchor, f.cam.at), l = toWorld(f.anchor, f.cam.look), y0 = f.scene.k === 'carry' || f.scene.k === 'run' ? groundY : 0
      const push = !f.still && f.scene.k === "kick" && !f.scene.aim ? Math.min(1, f.scene.trail.length / 10) * Math.max(0, Math.min(1, f.scene.ball.v / 6)) : 0
      return {pos: new THREE.Vector3(p.x, y0 + f.cam.at.y, p.z), look: new THREE.Vector3(l.x, y0 + f.cam.look.y, l.z), fov: f.cam.fov - 3.5 * push, rate: f.cam.rate}
    },
    dispose: () => { if (crowdImage) crowdImage.onload = null; pieceTex?.dispose() },
    actors(f) { return {hero: worldActor(f.hero, f), cast: f.cast.map(c => ({...worldActor(c, f), who: c.who}))} },
  }
}
