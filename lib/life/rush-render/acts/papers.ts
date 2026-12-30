/**
 * LIFE · the acts in the street — BEFORE THE STREET WAKES, drawn (`lib/life/hood/acts3d/papers.ts`). The lane of the alleys at
 * first light, laid under them by the metre; a delivery cycle (the town's own bicycle in front, a wooden box on two wheels
 * behind) with a boy among the papers; and one light that is not the day's: the lamp's, whose edge crosses the road and climbs
 * both walls. The mats, the cloths on the rails and that edge are the brightest things here; everything else waits for the sun.
 */
import {still} from '../look/painted'
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import type {Grip} from './ultras'
import {BOX, END, RIDE, type Fly, type PapersScene} from '@/lib/life/hood/acts3d/papers'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {wheels, BIKE} from '../wheels'
import {GAIN, TOWN, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
/** the lamp: the white of a peach, never yellow */
const LAMP = '#ffe0d0', MORNING = '#ffd2bd'
/** the front of his own house: three windows across, two floors of them, in the order they open */
const PANES: readonly (readonly [number, number])[] = [[0, 3.75], [-1.95, 3.75], [1.95, 3.75], [0, 6.05], [1.95, 6.05], [-1.95, 6.05]]
const POTS: readonly (readonly [number, number])[] = [[-2.25, 3.75], [1.62, 3.75], [-0.33, 6.05], [2.28, 6.05]]
/** who reads in them, and in what */
const SKINS = ['#c99a78', '#a9764f', '#e0b592', '#8d5f43', '#d3a583', '#b98663'] as const, COATS = [LOOK.coat1, LOOK.coat5, LOOK.coat2, LOOK.coat3, LOOK.fabric, LOOK.coat4] as const
const DOOR = {w: 0.6, h: 2.2} as const

export function drawPapers(o: PictureKit): ActPicture {
  const {lite} = o, {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, shades, film} = o.bench, G = group('acts3d-papers')
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, as)
  const rod = (r: number, h: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.CylinderGeometry(r, r, h, 10).translate(x, y, z), c, as)
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = still(o.keep(new THREE.CanvasTexture(c))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
  const lay = (w: number, h: number, map: THREE.Texture, colour: string, name: string, flat = true) => { const g = new THREE.PlaneGeometry(w, h); if (flat) g.rotateX(Math.PI / 2) /* the top of the picture is the far edge */; return mk(o.keep(g), o.basic({map, color: colour, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}), name, G) }

  /* ─── the lane ─── */
  const none = new THREE.BufferGeometry(), nobody = {...TOWN, club: TOWN.awning, cloth: TOWN.awning}
  const lane = inst(none, o.stone, 8, 'papers-lane', G), ways = inst(none, o.paint, 14, 'papers-doorway', G), land = film.ground('asphalt', G, {hour: 'evening'}); land.mesh.position.y = -0.17
  const dark = shades(70, G, 'papers-under'), bulbs = glows(24, G, 'papers-lamps'), spots = pools(30, G, 'papers-lamplight'), flares = glows(16, G, 'papers-flare')
  const doors = inst(o.bench.gPlane, o.basic({color: '#ffffff', side: THREE.DoubleSide}), 14, 'papers-open-door', G, true)
  /* a step with its mat; a balcony with a cloth over its end; a basket on a rope; a tin bin and its lid */
  const steps = inst(built(box(0.78, RIDE.step, 1.34, 0, RIDE.step / 2, 0, LOOK.concreteHi, 'concrete'), box(0.8, 0.03, 1.36, 0, RIDE.step - 0.01, 0, TOWN.line, 'concrete')), o.stone, 14, 'papers-step', G)
  const mats = inst(built(box(0.56, 0.03, 0.86, 0, 0.015, 0, '#ffffff', 'cloth')), o.paint, 14, 'papers-mat', G, true), rims = inst(built(box(0.64, 0.02, 0.94, 0, 0.008, 0, LOOK.paper, 'cloth')), o.paint, 14, 'papers-mat-rim', G)
  const bars: THREE.BufferGeometry[] = [box(1.2, 0.13, 2.06, 0, -0.065, 0, LOOK.concreteHi, 'concrete')]
  for (let i = 0; i <= 12; i++) bars.push(box(0.022, 0.86, 0.022, -0.56, 0.43, -0.98 + i * 0.1633, TOWN.dark)); for (const z of [-0.98, 0.98]) for (let i = 1; i < 7; i++) bars.push(box(0.022, 0.86, 0.022, -0.56 + i * 0.18, 0.43, z, TOWN.dark))
  bars.push(box(0.05, 0.045, 2.02, -0.56, 0.88, 0, TOWN.dark), ...[-0.98, 0.98].map(z => box(1.16, 0.045, 0.05, 0, 0.88, z, TOWN.dark)))
  const decks = inst(built(...bars), o.paint, 12, 'papers-balcony', G), cloths = inst(built(box(0.86, 0.62, 0.02, 0, -0.31, 0, '#ffffff', 'cloth'), box(0.86, 0.02, 0.09, 0, 0.005, 0.03, '#ffffff', 'cloth')), o.paint, 12, 'papers-cloth', G, true), hems = inst(built(box(0.86, 0.07, 0.024, 0, -0.55, 0, LOOK.paper, 'cloth')), o.paint, 12, 'papers-hem', G)
  const basket = mk(built(part(new THREE.CylinderGeometry(0.4, 0.3, 0.42, 18, 2, true).translate(0, 0.21, 0), LOOK.wood, 'wood'), part(new THREE.CylinderGeometry(0.38, 0.28, 0.41, 18, 2, true).scale(-1, 1, 1).translate(0, 0.21, 0), LOOK.woodDark, 'wood'), part(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 18).translate(0, 0.02, 0), LOOK.woodDark, 'wood'), part(new THREE.TorusGeometry(0.4, 0.05, 7, 22).rotateX(Math.PI / 2).translate(0, 0.42, 0), LOOK.paper, 'cloth'), ...[0.1, 0.2, 0.3].map(y => part(new THREE.TorusGeometry(0.31 + y * 0.22, 0.016, 5, 20).rotateX(Math.PI / 2).translate(0, y, 0), LOOK.woodGrain, 'wood')), ...[-1, 1].map(d => part(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 5).rotateZ(d * 0.42).translate(d * 0.2, 0.86, 0), LOOK.paperShade, 'cloth')), rod(0.013, 4.4, 0, 3.45, 0, LOOK.paperShade, 'cloth')), o.paint, 'papers-basket', G)
  const tins = inst(built(part(new THREE.CylinderGeometry(0.31, 0.27, 0.88, 20, 1, true).translate(0, 0.44, 0), LOOK.steel, 'steel'), part(new THREE.CylinderGeometry(0.29, 0.26, 0.86, 20, 1, true).scale(-1, 1, 1).translate(0, 0.45, 0), LOOK.steelDark, 'steel'), ...[0.04, 0.32, 0.6, 0.87].map(y => part(new THREE.TorusGeometry(0.272 + y * 0.045, 0.014, 5, 22).rotateX(Math.PI / 2).translate(0, y, 0), LOOK.steelHi, 'steel')), ...[-1, 1].map(d => part(new THREE.TorusGeometry(0.07, 0.012, 5, 12).rotateY(Math.PI / 2).translate(0, 0.62, d * 0.32), LOOK.steelHi, 'steel'))), o.paint, 16, 'papers-bin', G)
  const lids = inst(built(part(new THREE.CylinderGeometry(0.335, 0.345, 0.05, 22), LOOK.steelHi, 'steel'), part(new THREE.SphereGeometry(0.33, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.22, 1).translate(0, 0.02, 0), LOOK.steel, 'steel'), part(new THREE.TorusGeometry(0.07, 0.014, 5, 12, Math.PI).translate(0, 0.085, 0), LOOK.steelHi, 'steel')), o.paint, 16, 'papers-lid', G)
  /* a morning paper, folded for throwing; a slipper */
  const fold = built(box(0.32, 0.05, 0.22, 0, 0.025, 0, LOOK.paper, 'paper'), part(new THREE.CylinderGeometry(0.026, 0.026, 0.32, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.025, 0.108), LOOK.paper, 'paper'), box(0.26, 0.004, 0.03, 0, 0.052, 0.068, LOOK.inkDark, 'paper'), box(0.12, 0.004, 0.085, -0.07, 0.052, -0.02, LOOK.paperDark, 'paper'), ...[0.02, -0.005, -0.03, -0.055].map(z => box(0.12, 0.003, 0.009, 0.075, 0.052, z, LOOK.paperDark, 'paper')))
  const news = inst(fold, o.paint, 64, 'papers-news', G), inHand = mk(fold, o.paint, 'papers-in-hand', G), slips = inst(built(box(0.1, 0.025, 0.26, 0, 0.012, 0, LOOK.leather), part(new THREE.TorusGeometry(0.052, 0.022, 6, 12, Math.PI).scale(1, 1, 2.2).translate(0, 0.02, 0.05), LOOK.coat4, 'cloth')), o.paint, 6, 'papers-slipper', G), tail = glows(8, G, 'papers-tail')

  /* ─── the cycle ─── */
  const cycle = group('papers-cycle'); G.add(cycle)
  const front = wheels(false, LOOK.steelDark), back = front.children[0]!; cycle.add(front); front.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) { o.keep(m.geometry); o.keep(m.material as THREE.Material) } })
  const pair = [-0.56, 0.56].map(x => { const w = back.clone(); w.position.set(x, BIKE.wheel, -0.96); cycle.add(w); return w }); back.visible = false
  const mid = (BOX.v0 + BOX.v1) / 2, deep = BOX.v0 - BOX.v1, tallBox = BOX.rim - BOX.floor + 0.02, plank = (x: number, z: number, w: number, d: number) => [0, 1, 2].map(i => box(w, tallBox / 3 - 0.012, d, x, BOX.floor - 0.02 + (i + 0.5) * (tallBox / 3), z, i % 2 ? LOOK.woodLight : TOWN.wood, 'wood'))
  const crate = mk(built(box(BOX.u * 2, 0.04, deep, 0, BOX.floor - 0.02, mid, LOOK.wood, 'wood'), ...plank(-BOX.u, mid, 0.03, deep), ...plank(BOX.u, mid, 0.03, deep), ...plank(0, BOX.v0, BOX.u * 2 + 0.03, 0.03), ...plank(0, BOX.v1, BOX.u * 2 + 0.03, 0.03), ...[-1, 1].flatMap(x => [BOX.v0, BOX.v1].map(z => box(0.05, tallBox + 0.05, 0.05, x * BOX.u, BOX.floor + tallBox / 2, z, LOOK.woodDark, 'wood'))),
    ...[-1, 1].map(x => box(0.045, 0.045, 0.95, x * 0.3, BOX.floor - 0.06, mid + 0.1, LOOK.steelDark, 'steel')), part(new THREE.CylinderGeometry(0.016, 0.016, 1.16, 8).rotateZ(Math.PI / 2).translate(0, BIKE.wheel, -0.96), LOOK.steel, 'steel'), ...[-1, 1].map(x => box(0.04, 0.2, 0.04, x * 0.3, 0.42, -0.96, LOOK.steelDark, 'steel')), box(0.62, 0.05, 0.05, 0, BOX.floor - 0.06, -0.52, LOOK.steelDark, 'steel')), o.paint, 'papers-box', cycle); crate.castShadow = true
  // the club's own cloth, folded over the back board
  const flagged = mk(built(box(0.5, 0.26, 0.012, 0, BOX.rim - 0.11, BOX.v1 - 0.03, '#ffffff', 'cloth'), box(0.5, 0.012, 0.09, 0, BOX.rim + 0.03, BOX.v1 - 0.005, '#ffffff', 'cloth')), o.keep((o.paint as THREE.MeshStandardMaterial).clone()), 'papers-pennant', cycle); (flagged.material as THREE.MeshStandardMaterial).color.set(o.strong).multiplyScalar(0.5)

  /* ─── the light: across the road, and up both walls ─── */
  const across = lay(5.7, 1, tex(256, 1024, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 1024)
    for (let y = 0; y < 1024; y++) { const k = 1 - y / 1024 /* 1 at the far edge */, half = 0.05 + 0.44 * Math.pow(k, 0.85), a = k > 0.965 ? 1 : 0.1 + 0.34 * k * k, q = g.createLinearGradient(0, 0, 256, 0), c = (v: number) => { const n = Math.round(255 * clamp(v)); return `rgb(${n},${n},${n})` }
      q.addColorStop(0, c(k > 0.93 ? a * 0.7 : 0)); q.addColorStop(clamp(0.5 - half), c(k > 0.93 ? a * 0.8 : 0)); q.addColorStop(clamp(0.5 - half * 0.72), c(a)); q.addColorStop(clamp(0.5 + half * 0.72), c(a)); q.addColorStop(clamp(0.5 + half), c(k > 0.93 ? a * 0.8 : 0)); q.addColorStop(1, c(k > 0.93 ? a * 0.7 : 0)); g.fillStyle = q; g.fillRect(0, y, 256, 1) } }), LAMP, 'papers-light')
  const climb = tex(256, 256, g => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const k = x / 255, up = 1 - y / 255, v = 255 * (k > 0.955 ? 1 : 0.32 * k * k * k) * (1 - smooth((up - 0.55) / 0.45)), i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 } g.putImageData(im, 0, 0) })
  const walls = [-1, 1].map(d => { const m = lay(2.6, 3.7, climb, LAMP, 'papers-light-wall', false); m.rotation.y = -Math.PI / 2; m.position.x = -d * (RIDE.wall - 0.04); return m })

  /* ─── the washing over the lane, and the sheet that comes down on him ─── */
  const waves = (g: THREE.BufferGeometry, k = 0.05) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * Math.sin(p.getX(i) * 5.2) * (0.35 - p.getY(i) * 0.5)); g.computeVertexNormals(); return g }
  const line = mk(built(part(new THREE.CylinderGeometry(0.012, 0.012, 5.9, 6).rotateZ(Math.PI / 2), TOWN.dark), ...([[-2.2, 0.62, 0.8, LOOK.paperShade], [2.25, 0.5, 0.72, TOWN.awning], [1.65, 0.36, 0.5, LOOK.coat2]] as const).map(([x, w, h, c]) => part(waves(new THREE.PlaneGeometry(w, h, 8, 6).translate(x, -h / 2, 0), 0.03), c, 'cloth'))), film.cloth, 'papers-line', G)
  const hung = mk(built(part(waves(new THREE.PlaneGeometry(2.3, 1.75, 16, 10).translate(0, -0.875, 0)), LOOK.white, 'cloth')), film.cloth, 'papers-sheet', G)
  const hood = mk(built((() => { const pts = [[0.001, 0], [0.1, -0.015], [0.17, -0.09], [0.21, -0.26], [0.33, -0.42], [0.42, -0.7], [0.5, -1.02]].map(([x, y]) => new THREE.Vector2(x!, y!)), g = new THREE.LatheGeometry(pts, 40), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = clamp(-y - 0.15) * 0.17; p.setXYZ(i, x * (1 + k * Math.sin(a * 7)), y + 0.12 * k * Math.sin(a * 5 + 1), z * (1 + k * Math.sin(a * 7)) * 1.12) } g.computeVertexNormals(); return part(g, LOOK.white, 'cloth') })()), film.cloth, 'papers-hood', G)

  /* ─── his own house, across the end of the lane ─── */
  const home = group('papers-home'); G.add(home)
  const W = RIDE.wall, side = W - DOOR.w, over = 8.6 - DOOR.h - RIDE.step, plaster = LOOK.concreteHi
  mk(built(box(side, 8.6, 0.24, -(DOOR.w + side / 2), 4.3, 0.12, plaster, 'plaster'), box(side, 8.6, 0.24, DOOR.w + side / 2, 4.3, 0.12, plaster, 'plaster'), box(DOOR.w * 2, over, 0.24, 0, RIDE.step + DOOR.h + over / 2, 0.12, plaster, 'plaster'), box(W * 2, 0.5, 0.06, 0, 0.25, -0.03, TOWN.concrete, 'concrete'), box(W * 2, 0.12, 0.1, 0, 2.85, -0.05, TOWN.concrete, 'concrete'),
    box(1.9, RIDE.step, 1.15, 0, RIDE.step / 2, -0.575, LOOK.concreteHi, 'concrete'), box(1.6, RIDE.step, 3.2, 0, RIDE.step / 2, 1.7, LOOK.wood, 'wood'), ...[-1, 1].map(d => box(0.12, 2.6, 3, d * 0.86, 1.4, 1.72, LOOK.paperDark, 'plaster')), box(1.8, 0.1, 3, 0, 2.72, 1.72, LOOK.paperDark, 'plaster')), o.stone, 'papers-front', home)
  mk(built(...[-1, 1].map(d => box(0.09, DOOR.h + 0.06, 0.14, d * (DOOR.w + 0.02), RIDE.step + DOOR.h / 2, -0.02, TOWN.wood, 'wood')), box(DOOR.w * 2 + 0.2, 0.11, 0.14, 0, RIDE.step + DOOR.h + 0.04, -0.02, TOWN.wood, 'wood'), box(0.05, DOOR.h, DOOR.w * 1.9, DOOR.w - 0.03, RIDE.step + DOOR.h / 2, DOOR.w, TOWN.door, 'door'),
    ...PANES.flatMap(([x, y]) => [box(1.04, 1.3, 0.05, x, y, -0.005, TOWN.dark), box(1.22, 0.09, 0.2, x, y - 0.68, -0.09, TOWN.concrete, 'concrete'), ...[-1, 1].map(d => box(0.4, 1.28, 0.035, x + d * 0.72, y, -0.05, TOWN.door, 'wood')), ...[-1, 1].map(d => box(0.06, 1.34, 0.08, x + d * 0.53, y, -0.03, LOOK.paper, 'wood')), box(1.1, 0.06, 0.08, x, y + 0.66, -0.03, LOOK.paper, 'wood')]), rod(0.05, 8.4, 2.78, 4.2, -0.07, TOWN.dark, 'steel'), ...POTS.flatMap(([x, y], i) => [part(new THREE.CylinderGeometry(0.1, 0.075, 0.17, 12).translate(x, y - 0.545, -0.12), LOOK.copper, 'plaster'), ...[0, 1, 2, 3, 4].map(j => part(new THREE.IcosahedronGeometry(0.085 + 0.03 * wob(i * 7 + j), 1).translate(x + 0.16 * (wob(i + j * 3) - 0.5), y - 0.41 + 0.13 * wob(j + i * 5), -0.12 + 0.08 * (wob(j * 9 + i) - 0.5)), LOOK.grass, 'cloth'))])), o.paint, 'papers-front-wood', home)
  const roomGlow = inst(o.bench.gPlane, o.basic({color: '#ffffff', side: THREE.DoubleSide}), 8, 'papers-room', home, true)
  /* the paper, open: the back page is a grey man who has just hit it, before a stand out of focus; the other is columns, and not a word on either that can be read */
  const INK3 = {deep: LOOK.inkDark, mid: LOOK.concreteDark, pale: LOOK.paperShade, line: LOOK.paperDark, sheet: LOOK.paper} as const
  const cols = (g: CanvasRenderingContext2D, from: number, n: number, gap = 15) => { g.fillStyle = INK3.line; for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) g.fillRect(30 + c * 156, from + i * gap, i % 13 === 12 ? 80 : 140, 6) }
  const backPage = tex(512, 720, g => {
    g.fillStyle = INK3.sheet; g.fillRect(0, 0, 512, 720); g.fillStyle = INK3.deep; g.fillRect(30, 30, 452, 6); g.fillRect(30, 46, 452, 46); g.fillRect(30, 102, 330, 30)
    const X = 30, Y = 150, W0 = 452, H0 = 330, dot = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    g.fillStyle = INK3.deep; g.fillRect(X, Y, W0, H0); g.globalAlpha = 0.4; for (let i = 0; i < 520; i++) dot(X + 6 + wob(i) * (W0 - 12), Y + 6 + wob(i + 3) * 205, 3 + 3 * wob(i + 7), i % 3 ? INK3.mid : INK3.pale); g.globalAlpha = 1
    g.fillStyle = INK3.pale; g.fillRect(X, Y + 214, W0, 8); g.fillStyle = INK3.line; g.fillRect(X, Y + 222, W0, H0 - 222); g.fillStyle = INK3.mid; g.beginPath(); g.ellipse(232, 462, 92, 9, 0, 0, 7); g.fill(); g.lineJoin = g.lineCap = 'round'
    const path = (p: readonly number[]) => { g.beginPath(); g.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!) }, flat = (c: string, ...p: number[]) => { g.fillStyle = g.strokeStyle = c; g.lineWidth = 7; path(p); g.closePath(); g.stroke(); g.fill() }, limb = (c: string, w: number, ...p: number[]) => { g.strokeStyle = c; g.lineWidth = w; path(p); g.stroke() }
    // the far arm, the leg he stands on, his shirt, his shorts, the leg that hit it, the near arm, his head; and the ball
    limb(INK3.mid, 15, 214, 252, 176, 272, 150, 248); limb(INK3.pale, 25, 226, 350, 212, 392); limb(INK3.deep, 20, 211, 396, 204, 446); flat(INK3.deep, 196, 450, 222, 450, 226, 458, 192, 458)
    flat(INK3.sheet, 206, 238, 262, 232, 270, 290, 262, 330, 214, 334, 210, 286); limb(INK3.mid, 13, 212, 282, 266, 276); flat(INK3.pale, 212, 334, 264, 330, 300, 352, 284, 382, 240, 366, 212, 372)
    limb(INK3.pale, 24, 284, 364, 322, 374); limb(INK3.deep, 20, 326, 376, 372, 392); flat(INK3.deep, 372, 384, 392, 372, 398, 380, 382, 402); limb(INK3.sheet, 18, 256, 246, 292, 268); limb(INK3.mid, 13, 294, 270, 322, 250)
    g.fillStyle = INK3.mid; g.beginPath(); g.ellipse(238, 208, 18, 22, 0.15, 0, 7); g.fill(); g.fillStyle = INK3.deep; g.beginPath(); g.ellipse(233, 199, 21, 17, -0.35, 0, 7); g.fill()
    dot(436, 344, 19, INK3.sheet); for (const [x, y] of [[436, 344], [424, 332], [449, 335], [429, 358], [447, 357]] as const) dot(x, y, 4.6, INK3.deep)
    cols(g, 500, 13) })
  const inside = tex(512, 720, g => { g.fillStyle = INK3.sheet; g.fillRect(0, 0, 512, 720); cols(g, 100, 40); g.fillStyle = INK3.sheet; g.fillRect(336, 92, 160, 126); g.fillRect(20, 368, 480, 50); g.fillStyle = INK3.deep; g.fillRect(30, 30, 452, 6); g.fillRect(30, 50, 300, 30); g.fillRect(30, 384, 220, 22); g.fillStyle = INK3.pale; g.fillRect(342, 50, 140, 150) })
  const print = (map: THREE.Texture) => o.keep(new THREE.MeshStandardMaterial({map, side: THREE.DoubleSide, roughness: 0.9, emissive: LOOK.white, emissiveMap: map, emissiveIntensity: 0.12})), prints = [print(inside), print(backPage)] as const
  const leaves = [-1, 1].map(d => o.keep(new THREE.PlaneGeometry(1, 1).translate(d * 0.5, 0, 0))), leafCos = (k: number) => 1.45 - 1.2 * k
  /** two pages and their fold, how far open it is (0 … 1) and how far his hands are apart: the pages meet them */
  const paperOf = (name: string, into: THREE.Object3D) => { const g = new THREE.Group(), two = leaves.map((l, i) => new THREE.Mesh(l, prints[i]!)); g.name = name; for (const m of two) { m.castShadow = true; g.add(m) } into.add(g); g.visible = false; return {g, open(k: number, half: number, h: number) { const q = leafCos(k), w = Math.min(h * 0.75, half / Math.cos(q)); two.forEach((m, i) => { m.scale.set(w, h, 1); m.rotation.y = i ? q : -q }) }} }
  const his = paperOf('papers-his', G), theirs = PANES.map((_, i) => paperOf(`papers-window-${i}`, home))
  const heads = inst(built(part(new THREE.SphereGeometry(0.115, 14, 10).scale(1, 1.14, 0.9), LOOK.white, 'skin'), part(new THREE.SphereGeometry(0.122, 14, 8, 0, Math.PI * 2, 0, 1.25).scale(1, 1.12, 0.95).translate(0, 0.012, 0.012), LOOK.inkDark, 'cloth')), o.paint, 6, 'papers-readers', home, true), coats = inst(built(part(new THREE.CapsuleGeometry(0.15, 0.24, 4, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.3).translate(0, -0.27, 0), LOOK.white, 'cloth'), box(0.5, 0.5, 0.07, 0, -0.52, 0, LOOK.white, 'cloth')), o.paint, 6, 'papers-readers-coats', home, true), fists = inst(built(part(new THREE.SphereGeometry(0.042, 8, 6), LOOK.white, 'skin')), o.paint, 12, 'papers-fists', home, true)

  /* ─── the dog ─── */
  const dog = group('papers-dog'); G.add(dog); let sits: THREE.AnimationMixer | null = null, dogT = 0
  async function stray() {
    const g = await new GLTFLoader().loadAsync('/life/fauna/kiosk-dog.glb'), m = g.scene, b = new THREE.Box3().setFromObject(m, true), h = b.max.y - b.min.y; if (!(h > 0)) return
    m.traverse(x => { const y = x as THREE.SkinnedMesh; if (y.isMesh) { y.frustumCulled = false; y.castShadow = true; o.keep(y.geometry); o.keep(y.material as THREE.Material); if (y.isSkinnedMesh) o.keep(y.skeleton) } })
    m.scale.setScalar(0.66 / h); m.position.y = (-b.min.y * 0.66) / h; dog.add(m); dog.userData.in = true; const a = g.animations.find(x => /sit/i.test(x.name)) ?? g.animations.find(x => /idle/i.test(x.name)); if (a) { sits = new THREE.AnimationMixer(m); sits.clipAction(a).play() }
  }

  let asked: Promise<unknown> | null = null, called = false
  const need = () => { if (typeof window !== 'undefined' && !asked) { asked = Promise.all([piece('alley', lane, nobody, GAIN.evening), piece('doorway', ways, nobody, GAIN.evening)]).then(got => { if (got.includes(false)) asked = null }, () => { asked = null }); if (!called) { called = true; void stray().catch(() => { called = false }) } } }

  const all = [lane, ways, dark, bulbs, spots, flares, doors, steps, mats, rims, decks, cloths, hems, tins, lids, news, slips, tail, roomGlow, heads, coats, fists]
  /** where a paper is on its way (the way through the lane, not through the picture) */
  const flown = (q: Pick<Fly, 'from' | 'to' | 'high'>, k: number): L3 => ({u: q.from.u + (q.to.u - q.from.u) * k, y: q.from.y + (q.to.y - q.from.y) * k + (q.high ? 1.15 : 0.5) * 4 * k * (1 - k), v: q.from.v + (q.to.v - q.from.v) * k})
  const put = (m: THREE.Object3D, u: number, y: number, v: number) => m.position.set(-u, y, v)
  const palm = new THREE.Vector3(), palm2 = new THREE.Vector3(), along = new THREE.Vector3()
  const lampC = new THREE.Color(LAMP), hot = new THREE.Color(), strong = new THREE.Color(o.strong)

  return {
    group: G, need, come: async () => { need(); await asked },
    draw(f: ArenaFrame) {
      const s = f.scene as PapersScene; if (s.k !== 'papers') return
      need(); clear(...all); const behind = f.cam.look.v < f.cam.at.v, first = Math.floor((s.d - (behind ? 46 : 10)) / 12), end = RIDE.front - s.d, T = s.w
      land.slide(s.d)
      for (let i = 0; i < 8; i++) { const n = first + i, v = n * 12 - s.d; if (v > end - 0.5 || v > 62) break; const flip = (((n % 2) + 2) % 2) !== 0; more(lane, {u: 0, y: 0, v: flip ? v + 12 : v}, 1, flip ? Math.PI : 0) }

      /* the light: its edge is where a paper comes down */
      const L = s.L, on = s.lamp; across.visible = on > 0.02; across.scale.set(1, 1, L - 0.75); across.position.set(-s.weave, 0.03, (L + 0.75) / 2); (across.material as THREE.MeshBasicMaterial).color.copy(lampC).multiplyScalar(0.25 + 0.75 * on)
      for (const w of walls) { w.visible = across.visible; w.position.y = 1.85; w.position.z = L - 1.3; (w.material as THREE.MeshBasicMaterial).color.copy(lampC).multiplyScalar(0.2 + 0.6 * on) }
      if (on > 0.02) more(bulbs, {u: s.weave, y: 0.95, v: 0.5}, 0.34, 0, 0, LAMP, on)

      /* the houses */
      for (const h of s.houses) {
        const v = h.place - s.d, d = h.side, waits = h.got === 'no' && !h.past, up = h.up >= 0 ? smooth((T - h.up) / 0.18) : 0, fl = h.flare
        hot.copy(strong).lerp(lampC, 0.22 * fl); const tone = 1.1 + 1.1 * fl
        if (h.spot === 'step') {
          more(steps, {u: d * 2.36, y: 0, v}); more(ways, {u: d * RIDE.wall, y: 0, v}, 1, d < 0 ? -Math.PI : 0); more(rims, {u: d * RIDE.u, y: RIDE.step, v}); more(mats, {u: d * RIDE.u, y: RIDE.step + 0.008, v}, 1, 0, 0, hot, tone); more(dark, {u: d * 2.2, y: 0.02, v}, [1.5, 1, 1.9])
          if (waits) { more(bulbs, {u: d * 2.74, y: 2.36, v: v - 0.5}, 0.42, 0, 0, LAMP, 0.85); more(spots, {u: d * 2.2, y: RIDE.step + 0.05, v}, [1.6, 1, 1.9], 0, 0, LAMP, 0.08 + 0.14 * fl) }
          if (fl > 0.02) more(flares, {u: d * RIDE.u, y: 0.5, v}, 1.7, 0, 0, LAMP, 0.18 * fl)
          if (up > 0) { more(doors, {u: d * (RIDE.wall - 0.05), y: 1.2, v: v + 0.1}, [0.86, 2.02, 1], Math.PI / 2, 0, MORNING, 0.95 * up); more(spots, {u: d * 1.9, y: 0.05, v: v + 0.2}, [2.6, 1, 2.2], 0, 0, MORNING, 0.6 * up) }
        } else if (h.spot === 'balcony') {
          const y = RIDE.deck; more(decks, {u: d * 2.36, y, v}, 1, d < 0 ? Math.PI : 0); more(rims, {u: d * RIDE.u, y: y + 0.002, v}, [1.2, 1, 1.5]); more(mats, {u: d * RIDE.u, y: y + 0.008, v}, [1.2, 1, 1.5], 0, 0, hot, tone)
          more(cloths, {u: d * 2.36, y: y + 0.91, v: v - 1.02}, 1, 0, 0, hot, tone); more(hems, {u: d * 2.36, y: y + 0.91, v: v - 1.02}); more(dark, {u: d * 2.3, y: 0.02, v}, [1.9, 1, 2.6], 0, 0, undefined, 0.7)
          if (waits) { more(bulbs, {u: d * 2.74, y: y + 1.9, v}, 0.42, 0, 0, LAMP, 0.85); more(spots, {u: d * RIDE.u, y: y + 0.05, v}, [1.5, 1, 2.2], 0, 0, LAMP, 0.08 + 0.14 * fl) }
          if (fl > 0.02) more(flares, {u: d * RIDE.u, y: y + 0.55, v: v - 0.7}, 2, 0, 0, LAMP, 0.5 * fl)
          // the door onto it: dark while they sleep
          more(doors, {u: d * (RIDE.wall - 0.03), y: y + 1, v: v + 0.1}, [0.92, 2, 1], Math.PI / 2, 0, up > 0 ? MORNING : TOWN.pane, up > 0 ? 0.35 + 0.6 * up : 0.35)
        } else {
          const y = RIDE.rope + (h.got === 'dead' || h.got === 'ok' ? 2.6 * smooth((T - h.at - 0.25) / 0.8) : 0) + (f.still ? 0 : 0.03 * Math.sin(T * 3)); put(basket, d * 1.9, y, v + h.swing); basket.rotation.x = h.swing * 0.14; basket.visible = y < RIDE.rope + 2.5
          more(decks, {u: d * 2.42, y: RIDE.loft, v: v + 1.2}, 0.92, d < 0 ? Math.PI : 0); if (waits) { more(bulbs, {u: d * 1.9, y: y + 1.1, v: v + h.swing}, 0.4, 0, 0, LAMP, 0.7); more(flares, {u: d * 1.9, y: y + 0.25, v: v + h.swing - 0.2}, 1.5, 0, 0, LAMP, 0.16 + 0.5 * fl) }
        }
        if (h.bin) { const at = {u: d * 2.5, y: 0, v: v + RIDE.bin}; more(tins, at); more(dark, {...at, y: 0.02}, 1); const hit = s.lids.find(q => q.side === d && Math.abs(q.place - h.place - RIDE.bin) < 0.01), t = hit ? T - hit.t : 9, k = clamp(t / 1.1)
          if (hit) more(lids, {u: at.u - d * 0.1 * k, y: 0.9 + 1.5 * 4 * k * (1 - k) + 0.05 * k, v: at.v + 0.06 * k}, 1, 7 * k, k < 1 ? 11 * k : 0.2, undefined, 1, k < 1 ? 5 * k : 0.1); else more(lids, {...at, y: 0.9}) }
      }
      if (!s.houses.some(h => h.spot === 'basket')) basket.visible = false

      /* the papers: in the box, in the air, where they came down */
      const left = Math.min(24, Math.max(0, s.box - (s.phase === 'end' || s.box > 1 || s.phase === 'home' ? 1 : 0))); for (let i = 0; i < left; i++) more(news, {u: (i % 2 ? 0.19 : -0.19) + 0.03 * (wob(i) - 0.5) + s.weave, y: BOX.floor + 0.01 + Math.floor(i / 2) * 0.052, v: -1.24 - 0.03 * wob(i + 7)}, 1.08, 0.18 * (wob(i + 3) - 0.5))
      for (const q of s.fly) { const k = clamp((T - q.t0) / q.T), a = flown(q, k), v = a.v - s.d; if (v < -9 || v > 40) continue
        if (k < 1) { more(news, {...a, v}, 1.5, k * Math.PI * 5 * q.side, 0.35, undefined, 1, 0.3); for (let i = 1; i < 4; i++) { const b = flown(q, clamp(k - i * 0.055)); if (k > i * 0.055) more(tail, {...b, y: b.y + 0.03, v: b.v - s.d}, 0.3 - i * 0.05, 0, 0, LOOK.paper, 0.32 - 0.08 * i) } }
        else if (q.how !== 'late' && s.houses.find(h => h.i === q.house)?.got !== 'dog' || (q.how === 'slap' && s.dog === null)) { if (s.houses.find(h => h.i === q.house)?.spot === 'basket' && q.how !== 'slap') continue; more(news, {...a, v}, 1.35, q.how === 'dead' ? 0 : q.how === 'slap' ? 0.9 + q.n : q.e * 1.1 + 0.25) } }
      s.slips.forEach((q, i) => { const k = clamp((T - q.t) / 0.52), from: L3 = {u: q.side * 2.45, y: (q.high ? RIDE.deck : RIDE.step) + 1.35, v: q.place + 0.7 - s.d}, to: L3 = {u: 0.16 - 0.16 * (i % 3) + s.weave, y: BOX.floor + 0.06 + Math.ceil(left / 2) * 0.052, v: -1.27}; if (s.slips.length - i > 5) return
        more(slips, {u: from.u + (to.u - from.u) * k, y: from.y + (to.y - from.y) * k + 0.8 * 4 * k * (1 - k), v: from.v + (to.v - from.v) * k}, 1.25, k < 1 ? k * 9 : 0.7 + i, k < 1 ? k * 7 : 0) })

      /* the cycle */
      put(cycle, s.weave, 0, 0); cycle.rotation.y = -s.weave * 0.4; front.userData.turn?.(s.crank, s.d); for (const w of pair) w.rotation.x = s.d / BIKE.wheel
      more(dark, {u: s.weave, y: 0.022, v: 0.1}, [0.7, 1, 1.9]); more(dark, {u: s.weave, y: 0.022, v: -0.95}, [1.5, 1, 1.5]); inHand.visible = false

      /* her good sheet */
      const v0 = RIDE.sheet - s.d; line.visible = v0 > -12 && v0 < 48; put(line, 0, 3.55, v0); hung.visible = line.visible && s.sheet.st === 'line'; put(hung, 0, 3.54, v0); hung.rotation.x = f.still ? 0 : 0.07 * Math.sin(T * 2.1)
      hood.visible = s.sheet.st === 'on' || (s.sheet.st === 'gone' && s.sheet.k < 1.1)
      if (hood.visible) { const g = s.sheet.st === 'gone' ? s.sheet.k / 1.1 : 0, q = smooth(g); put(hood, s.weave + s.sheet.side * 2.3 * q, 2 + 0.9 * Math.sin(Math.PI * g) - 0.8 * q, 0.02 + (s.sheet.side * 0 - 1.8) * q); hood.rotation.set(0.12 + 1.2 * q, 0.8 * q, s.sheet.side * 1.1 * q); hood.scale.setScalar(1 - 0.12 * q) }

      /* the dog, and what it is so pleased about */
      dog.visible = !!s.dog && !!dog.userData.in; if (s.dog) { put(dog, s.dog.u, 0, s.dog.v); dog.rotation.y = s.dog.u > 0 ? 0.9 + Math.PI / 2 : -0.9 - Math.PI / 2; more(dark, {...s.dog, y: 0.022}, 0.8); if (s.dog.paper && dog.visible) more(news, {u: s.dog.u - Math.sign(s.dog.u) * 0.26, y: 0.4, v: s.dog.v - 0.24}, 0.95, s.dog.u > 0 ? 0.8 : -0.8) } if (sits && !f.still) { const dt = clamp(f.t - dogT, 0, 0.05); dogT = f.t; sits.update(dt) }

      /* his own front door */
      home.visible = end < 44; put(home, 0, 0, end)
      if (home.visible) { const e = s.lob, n = e < 0 ? 0 : s.share
        if (!behind) more(roomGlow, {u: 0, y: RIDE.step + 1.1, v: 1.2}, [1.5, 2.3, 1], 0, 0, MORNING, 0.95)
        more(spots, {u: 0, y: 0.03, v: end - 1.5}, [2.6, 1, 3.4], 0, 0, MORNING, 0.55)
        PANES.forEach(([x, y], i) => { const k = i < n ? smooth((e - END.all - 0.22 * i) / 0.32) : 0, lit = i < n ? smooth((e - END.all - 0.22 * i + 0.25) / 0.2) : 0, p = theirs[i]!; more(roomGlow, {u: -x, y, v: -0.034}, [0.98, 1.24, 1], 0, 0, lit > 0 ? MORNING : TOWN.pane, lit > 0 ? 0.55 + 0.35 * lit : 0.6)
          p.g.visible = k > 0.02; if (!p.g.visible) return; p.g.position.set(x, y - 0.12, -0.26); p.g.rotation.set(-0.12, Math.PI, 0); p.open(k, 0.4, 0.56)
          const tint = SKINS[i]!; more(heads, {u: -x, y: y + 0.25, v: -0.1}, 1, 0, 0, tint, 1); more(coats, {u: -x, y: y + 0.25, v: -0.075}, 1, 0, 0, COATS[i]!, 1); for (const d of [-1, 1]) more(fists, {u: -x + d * 0.385 * (0.35 + 0.65 * k), y: y - 0.12, v: -0.29}, 1, 0, 0, tint, 1) }) }
      // the last one: over his cap, onto the step
      if (s.lob >= 0 && s.lob < END.stoop + 0.35) { const k = clamp(s.lob / END.land), a = flown({from: {u: 0.31, y: 1.45, v: BOX.seat}, to: {u: 0.05, y: RIDE.step + 0.01, v: end - 0.82}, high: true}, k); more(news, a, 1.4, k * Math.PI * 4, k < 1 ? 0.3 : 0) }
      his.g.visible = false
      for (const c of [f.hero, ...f.cast]) if (c.at.y < 0.4) more(dark, {...c.at, y: c.at.y + 0.016}, 0.85)
      sent(...all)
    },
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as PapersScene; if (s.k !== 'papers') return
      G.updateWorldMatrix(true, false)
      // the next one waits by his ear
      const has = s.phase !== 'end' && (s.box > 1 || s.phase === 'home') && s.armT > 0.4
      inHand.visible = has && grip('hero', s.side > 0 ? 'r' : 'l', palm, along)
      if (inHand.visible) { G.worldToLocal(palm); inHand.position.set(palm.x, palm.y + 0.02, palm.z); inHand.rotation.set(0.5, s.side * 0.5, s.side * 0.5); inHand.scale.setScalar(1.1) }
      if (s.lob < END.stoop + 0.35) return
      const r = grip('dad', 'r', palm, along); if (!r) return; G.worldToLocal(palm)
      const k = smooth((s.lob - END.open) / 0.3)
      if (s.lob < END.up + 0.08) { inHand.visible = true; inHand.position.set(palm.x, palm.y - 0.1, palm.z - 0.01); inHand.rotation.set(-1.45, 0, 0.06); inHand.scale.setScalar(1.05); return }
      if (!grip('dad', 'l', palm2, along)) return; G.worldToLocal(palm2)
      const wide = palm.distanceTo(palm2); his.g.visible = true; his.g.position.set((palm.x + palm2.x) / 2, (palm.y + palm2.y) / 2 + 0.08, (palm.z + palm2.z) / 2 - 0.02); his.g.rotation.set(0.18, 0, 0); his.open(0.3 + 0.7 * k, wide * 0.52, 0.48)
    },
  }
}
