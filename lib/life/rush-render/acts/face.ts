/**
 * LIFE · the acts in the street — STRAIGHT FACE: his own face in a dark window (`lib/life/hood/acts3d/face.ts`). The lens
 * stands where the glass is and looks back at him, so what he sees there is the man himself, the same body and skin that
 * walks the street: a corner of his mouth, one brow, one lid are moved by themselves through `human/face.ts → HELD_FACE`.
 * Behind him the place he is in (the other side's bus, a room before morning, the back of a kiosk), and the one who looks.
 * The meters are in the picture: they come nearer, his breath mists the glass, the dark closes in from its edges.
 * What is shown of the window itself is glued to the lens; everything else stands in the place. No new light.
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {partAt, type FaceScene, type FaceWhere, type Part} from '@/lib/life/hood/acts3d/face'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {HELD_FACE, U, type UNITS} from '../human/face'
import {loadProp, type PropId} from '../look/props'
import type {ActPicture, PictureKit} from './plugs'
import {WAIT} from './set'

type Unit = (typeof UNITS)[number]
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n, ease = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }
/** what strangers wear on that bus: coats of nobody's colour, never his own club's */
const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6] as const
/** where the wall with the window stands before him, and what is cut out of it (`w`: half its width) */
const PANE: Readonly<Record<FaceWhere, {v: number; w: number; y0: number; y1: number}>> = {bus: {v: 0.42, w: 0.72, y0: 0.98, y1: 2.06}, awake: {v: 0.62, w: 0.78, y0: 0.84, y1: 1.86}, bluff: {v: 0.62, w: 0.82, y0: 0.84, y1: 1.86}}

/** his face, as the act has it now: only what gives him away and what the thumb does to it is held, the rest is his own */
function wire(s: FaceScene, t: number, still: boolean): void {
  const row = HELD_FACE.row; row.fill(-1); HELD_FACE.left = 3; HELD_FACE.eyes = {y: s.eye.y, z: s.eye.v}; HELD_FACE.bare = s.v !== 'bluff'; HELD_FACE.eyeX = HELD_FACE.eyeY = 0
  if (s.phase !== 'play') return
  const set = (n: Unit, v: number) => { row[U[n]] = Math.max(row[U[n]]!, Math.max(0, v)) }, one = (n: 'mouthSmile' | 'cheekSquint' | 'mouthDimple' | 'eyeSquint' | 'mouthPress' | 'browOuterUp' | 'browDown' | 'eyeWide' | 'eyeBlink', side: number, v: number) => set(`${n}${side > 0 ? 'Left' : 'Right'}`, v)
  const {mouth: m, brow: b, lids: l} = s.show, grip = (p: Part) => (s.held === p ? s.grip : 0)
  if (s.v === 'awake') {
    // everything falls: both lids, a yawn that will not stay in, the brow with the head under it
    for (const side of [1, -1]) { one('eyeBlink', side, Math.max(0.1 + 0.92 * l, 0.62 * m, 0.42 * b) - 0.25 * grip('lids')); one('eyeWide', side, 0.7 * grip('lids')); one('browDown', side, 0.75 * b); one('browOuterUp', side, 0.5 * grip('brow')); one('eyeSquint', side, 0.6 * m); one('mouthPress', side, 0.7 * grip('mouth')) }
    set('jawOpen', 0.82 * m); set('viseme_O', 0.2 * m); set('browInnerUp', 0.6 * m + 0.5 * grip('brow')); HELD_FACE.eyeY = -0.4 * Math.max(l, b); return
  }
  // a smile on one side, with the cheek and the lid that go with it; the thumb presses the lips flat
  one('mouthSmile', s.side.mouth, 0.82 * m); one('mouthDimple', s.side.mouth, 0.3 * m); one('cheekSquint', s.side.mouth, 0.5 * m); one('eyeSquint', s.side.mouth, 0.35 * m); one('mouthSmile', -s.side.mouth, 0.16 * m); one('mouthPress', s.side.mouth, 0.75 * grip('mouth'))
  one('browOuterUp', s.side.brow, 1.35 * b); one('eyeWide', s.side.brow, 0.55 * b); set('browInnerUp', 0.4 * b); one('browDown', s.side.brow, 0.4 * grip('brow'))
  // a lid that flutters by itself: with motion reduced it only hangs
  one('eyeBlink', s.side.lids, l * (still ? 0.6 : 0.3 + 0.62 * Math.abs(Math.sin(t * 15) * Math.sin(t * 6.3 + 1)))); one('eyeSquint', s.side.lids, 0.7 * l); one('eyeBlink', s.side.lids, 0.16 * grip('lids'))
  // he cannot help a glance at whoever is about to look; found out or nearly, his eyes go from side to side
  HELD_FACE.eyeX = 0.55 * 4 * s.look * (1 - s.look) + (still ? 0 : 0.3 * s.doubt * Math.sin(t * 3.3))
}

export function drawFace(o: PictureKit): ActPicture {
  const {lite, bench} = o, {group, mk, inst, more, clear, sent, glows, part, built, cues, shades, film, crowd, dress, gPlane, TOWN} = bench
  const G = group('acts3d-face'), room: Record<FaceWhere, THREE.Group> = {bus: new THREE.Group(), awake: new THREE.Group(), bluff: new THREE.Group()}; for (const g of Object.values(room)) G.add(g)
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, c: string, as?: Parameters<typeof part>[2]) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), c, as)
  const soft = (w: number, h: number, d: number, r: number, u: number, y: number, v: number, c: string, as?: Parameters<typeof part>[2]) => part(new RoundedBoxGeometry(w, h, d, 2, r).translate(-u, y, v), c, as)
  const pole = (r: number, h: number, u: number, y: number, v: number, c: string, lie = false) => part((lie ? new THREE.CylinderGeometry(r, r, h, 10).rotateZ(Math.PI / 2) : new THREE.CylinderGeometry(r, r, h, 10)).translate(-u, y, v), c, 'steel')
  /** a wall with one window in it, `W` metres to each side of him */
  const pierced = (at: {v: number; w: number; y0: number; y1: number}, W: number, y: number, h: number, thick: number, c: string, as: Parameters<typeof part>[2]) => [box(W - at.w, h, thick, (W + at.w) / 2, y + h / 2, at.v + thick / 2, c, as), box(W - at.w, h, thick, -(W + at.w) / 2, y + h / 2, at.v + thick / 2, c, as), box(at.w * 2, at.y0 - y, thick, 0, (y + at.y0) / 2, at.v + thick / 2, c, as), box(at.w * 2, y + h - at.y1, thick, 0, (y + h + at.y1) / 2, at.v + thick / 2, c, as)]
  const framed = (at: {v: number; w: number; y0: number; y1: number}, t: number, d: number, c: string, as: Parameters<typeof part>[2]) => [soft(at.w * 2 + t * 2, t, d, 0.012, 0, at.y1, at.v + d / 2 - 0.02, c, as), soft(at.w * 2 + t * 2, t, d, 0.012, 0, at.y0, at.v + d / 2 - 0.02, c, as), soft(t, at.y1 - at.y0, d, 0.012, at.w, (at.y0 + at.y1) / 2, at.v + d / 2 - 0.02, c, as), soft(t, at.y1 - at.y0, d, 0.012, -at.w, (at.y0 + at.y1) / 2, at.v + d / 2 - 0.02, c, as)]
  const still = (m: THREE.Mesh) => { m.castShadow = false; m.receiveShadow = true; return m }, lamp = (...p: THREE.BufferGeometry[]) => built(...p)

  /* ─── THE OTHER SIDE'S BUS: a coach at night, its lights on, everybody on their feet ─── */
  const B = room.bus, wallC = '#aeb4b6', seat = '#47525f', seatsAt: readonly (readonly [number, number])[] = [[1.12, 0.02], [1.98, 0.02], [-1.12, 0.02], [-1.98, 0.02], [1.98, -2.0], [-1.98, -2.0], [2.84, 0.02], [-2.84, 0.02], [2.84, -2.0], [-2.84, -2.0]]
  still(mk(built(...pierced(PANE.bus, 4.6, 0, 2.5, 0.07, wallC, 'plain'), box(9.2, 1.05, 0.1, 0, -0.5, 0.45, '#6d7780', 'plain'), box(9.2, 0.16, 0.012, 0, 0.62, 0.497, '#59646d', 'plain'), box(9.2, 0.05, 2.9, 0, -0.025, -0.98, '#3a3f45', 'worn'), box(9.2, 0.06, 2.9, 0, 2.3, -0.98, '#c9cbc8', 'plaster'), box(9.2, 1.0, 0.07, 0, 0.5, -2.42, '#8d9396', 'plain'), box(9.2, 0.3, 0.07, 0, 2.16, -2.42, '#8d9396', 'plain'), box(0.07, 2.4, 2.9, 4.6, 1.2, -0.98, '#8d9396', 'plain'), box(0.07, 2.4, 2.9, -4.6, 1.2, -0.98, '#8d9396', 'plain'),
    ...[-3.4, -1.7, 0, 1.7, 3.4].map(u => box(0.09, 1.2, 0.07, u, 1.55, -2.42, '#8d9396', 'plain'))), o.stone, 'bus-body', B))
  mk(built(...framed(PANE.bus, 0.05, 0.07, '#23282e', 'dark'), ...[-3, -1.62, 1.62, 3].map(u => soft(1.24, 1.08, 0.02, 0.05, u, 1.52, 0.492, LOOK.night, 'pane')), box(9.2, 1.1, 0.02, 0, 1.55, -2.45, LOOK.night, 'pane'),
    ...seatsAt.flatMap(([u, v]) => [soft(0.12, 0.74, 0.46, 0.05, u, 0.82, v, seat, 'cloth'), soft(0.46, 0.12, 0.46, 0.05, u - 0.24, 0.42, v, seat, 'cloth'), soft(0.13, 0.12, 0.42, 0.05, u, 1.2, v, '#8b9298', 'cloth'), box(0.06, 0.38, 0.36, u - 0.2, 0.19, v, '#2c3238', 'steel')]),
    pole(0.017, 2.28, 0.36, 1.14, 0.2, '#c3c8cb'), pole(0.017, 2.28, 1.5, 1.14, -0.62, '#c3c8cb'), pole(0.015, 8.8, 0, 2.02, -0.52, '#c3c8cb', true), pole(0.015, 8.8, 0, 2.02, -1.5, '#c3c8cb', true), ...[-1.5, -0.9, 0.55, 1.2, 1.8].flatMap(u => [box(0.018, 0.16, 0.03, u, 1.94, -0.52, '#2c3238', 'cloth'), part(new THREE.TorusGeometry(0.045, 0.009, 6, 14).translate(-u, 1.83, -0.52), '#d8d6cf', 'plain')])), o.paint, 'bus-seats', B)
  still(mk(lamp(...[-3.2, -1.6, 0, 1.6, 3.2].map(u => soft(1.0, 0.03, 0.14, 0.012, u, 2.262, -0.98, '#ffe6d2', 'lamp'))), o.paint, 'bus-lights', B))
  // (a small one stands on the wheel's arch to see out)
  const arch = mk(built(soft(0.62, 1, 0.5, 0.04, 0, -0.5, -0.02, '#59626a', 'steel')), o.paint, 'arch', B), folk = crowd(B, lite ? 5 : 9, {step: true, up: true}), city = glows(lite ? 12 : 20, B, 'city'), past = glows(5, B, 'past')
  
  /* ─── BEFORE MORNING: a desk under a window, a small bed, a door that is still shut ─── */
  const A = room.awake, plaster = '#9aa3a4', woodC = '#7a5b3f'
  still(mk(built(...pierced(PANE.awake, 2.3, 0, 2.6, 0.16, plaster, 'plaster'), box(4.6, 0.05, 4.1, 0, -0.025, -1.35, '#6d4f38', 'wood'), box(4.6, 0.05, 4.1, 0, 2.62, -1.35, '#b7bab4', 'plaster'), box(0.1, 2.6, 4.1, 2.35, 1.3, -1.35, plaster, 'plaster'), box(0.1, 2.6, 4.1, -2.35, 1.3, -1.35, plaster, 'plaster'),
    box(2.6, 2.6, 0.1, -1.0, 1.3, -3.35, plaster, 'plaster'), box(1.05, 2.6, 0.1, 1.77, 1.3, -3.35, plaster, 'plaster'), box(0.95, 0.5, 0.1, 0.77, 2.35, -3.35, plaster, 'plaster')), o.stone, 'room', A))
  mk(built(...framed(PANE.awake, 0.06, 0.1, '#d3d0c6', 'wood'), soft(1.7, 0.04, 0.4, 0.012, 0, 0.775, 0.4, woodC, 'wood'), box(0.05, 0.76, 0.34, 0.8, 0.38, 0.4, woodC, 'wood'), box(0.05, 0.76, 0.34, -0.8, 0.38, 0.4, woodC, 'wood'),
    // the bed: its foot to the window, a quilt with a hollow where somebody small has been sitting for hours
    soft(0.98, 0.16, 1.9, 0.03, -0.2, 0.14, -2.0, '#5f4630', 'wood'), soft(0.98, 0.72, 0.07, 0.03, -0.2, 0.4, -2.97, '#5f4630', 'wood'), soft(0.92, 0.12, 1.84, 0.055, -0.2, 0.245, -2.0, '#e2ddd0', 'cloth'), soft(0.98, 0.06, 1.3, 0.03, -0.2, 0.29, -1.68, '#566f80', 'cloth'), soft(0.5, 0.12, 0.32, 0.055, -0.2, 0.35, -2.7, '#efe9dc', 'cloth'),
    ...[0.31, 1.24].map(u => box(0.07, 2.12, 0.16, u, 1.06, -3.34, '#d3d0c6', 'wood')), box(1.0, 0.07, 0.16, 0.775, 2.12, -3.34, '#d3d0c6', 'wood')), o.paint, 'bed', A)
  // (its street side, for the end of it: bricks, a sill with a pot, shutters thrown open, a pipe)
  const slats = (u: number, at: {v: number; y0: number; y1: number}, thick: number, w: number, c: string) => [soft(w, at.y1 - at.y0 + 0.1, 0.03, 0.01, u, (at.y0 + at.y1) / 2, at.v + thick + 0.03, c, 'wood'), ...Array.from({length: 12}, (_, i) => box(w - 0.1, 0.03, 0.03, u, at.y0 + 0.04 + i * ((at.y1 - at.y0 - 0.08) / 11), at.v + thick + 0.05, c, 'wood'))]
  still(mk(built(...pierced({...PANE.awake, v: 0.785}, 4.6, -0.09, 4.2, 0.02, TOWN.brick!, 'brick'), box(9.2, 0.4, 0.05, 0, 0.1, 0.81, TOWN.concrete!, 'concrete'), soft(1.86, 0.07, 0.2, 0.015, 0, 0.8, 0.86, TOWN.concrete!, 'concrete'), ...slats(1.17, PANE.awake, 0.17, 0.68, '#5d7f86'), ...slats(-1.17, PANE.awake, 0.17, 0.68, '#5d7f86'), pole(0.04, 4.2, 1.95, 2, 0.87, '#8b8f90'), part(new THREE.CylinderGeometry(0.07, 0.05, 0.13, 14).translate(0.5, 0.9, 0.88), '#a8614b', 'concrete'), ...[0, 1, 2, 3, 4].map(i => part(new THREE.IcosahedronGeometry(0.055, 1).translate(0.5 + 0.05 * Math.cos(i * 1.26), 1.0 + 0.03 * (i % 2), 0.88 + 0.05 * Math.sin(i * 1.26)), '#4f6b45', 'leaf'))), o.stone, 'house', A))
  const leaf = mk(built(part(new THREE.BoxGeometry(0.86, 2.08, 0.045).translate(0.43, 1.04, 0), '#8b8a80', 'door'), part(new THREE.BoxGeometry(0.13, 0.022, 0.022).translate(0.74, 0.94, 0.06), LOOK.steel, 'steel'), part(new THREE.BoxGeometry(0.035, 0.16, 0.012).translate(0.79, 0.94, 0.028), LOOK.steel, 'steel')), o.paint, 'door', A); leaf.position.set(-1.205, 0, -3.33)
  const hall = mk(gPlane, o.basic({color: LOOK.glowSoft, transparent: false, side: THREE.DoubleSide}), 'hall', A); hall.position.set(-0.775, 1.04, -4.5); hall.scale.set(1.5, 2.3, 1)

  /* ─── THE KIOSK FOR SALE: its back room, one bulb, a table with a key on it ─── */
  const K = room.bluff
  still(mk(built(...pierced(PANE.bluff, 2.1, 0, 2.5, 0.12, '#8b8478', 'plaster'), box(4.2, 0.05, 3.4, 0, -0.025, -1.0, '#77736b', 'concrete'), box(4.2, 0.05, 3.4, 0, 2.52, -1.0, '#8f8a80', 'plaster'), box(0.1, 2.5, 3.4, 2.15, 1.25, -1.0, '#8b8478', 'plaster'), box(0.1, 2.5, 3.4, -2.15, 1.25, -1.0, '#8b8478', 'plaster'), box(4.2, 2.5, 0.1, 0, 1.25, -2.7, '#7f7a70', 'plaster')), o.stone, 'kiosk', K))
  mk(built(...framed(PANE.bluff, 0.07, 0.12, '#3f5a58', 'wood'), soft(1.7, 0.04, 0.34, 0.012, 0, 0.775, 0.43, woodC, 'wood'), box(0.05, 0.76, 0.3, 0.8, 0.38, 0.43, woodC, 'wood'), box(0.05, 0.76, 0.3, -0.8, 0.38, 0.43, woodC, 'wood'),
    // between him and the other: a table, papers, and the key nobody touches
    soft(1.06, 0.045, 0.44, 0.012, 0.56, 0.775, -0.58, '#6b4a31', 'wood'), box(0.05, 0.76, 0.05, 0.08, 0.38, -0.42, '#543a26', 'wood'), box(0.05, 0.76, 0.05, 0.08, 0.38, -0.74, '#543a26', 'wood'), box(0.05, 0.76, 0.05, 1.04, 0.38, -0.42, '#543a26', 'wood'), box(0.05, 0.76, 0.05, 1.04, 0.38, -0.74, '#543a26', 'wood'), box(0.21, 0.006, 0.29, 0.42, 0.801, -0.56, '#e4ddcf', 'paper'), box(0.21, 0.006, 0.29, 0.5, 0.806, -0.6, '#efe9dc', 'paper'),
    part(new THREE.TorusGeometry(0.016, 0.0035, 6, 14).rotateX(Math.PI / 2).translate(-0.24, 0.803, -0.52), LOOK.brassHi, 'steel'), box(0.05, 0.005, 0.008, 0.28, 0.802, -0.52, LOOK.brassHi, 'steel'), ...[0.95, 1.4, 1.85].flatMap(y => [soft(3.6, 0.035, 0.28, 0.01, 0, y, -2.5, '#6b4a31', 'wood')]), ...Array.from({length: lite ? 36 : 48}, (_, i) => { const y = [0.97, 1.42, 1.87][i % 3]!, h = 0.1 + 0.12 * wob(i * 7), c = ['#a8493c', '#e4ddcf', '#7d9aa3', '#4f6b45', '#8b6a52', '#c9c5ba'][Math.floor(wob(i * 5) * 6)]!; return soft(0.09 + 0.07 * wob(i), h, 0.12, 0.012, -1.65 + 3.3 * ((i + 0.6 * wob(i * 3)) / (lite ? 36 : 48)), y + h / 2, -2.48, c, 'paper') })), o.paint, 'kiosk-things', K)

  // (its street side: boards, an awning over the window, yesterday's papers in the rack under it)
  mk(built(...pierced({...PANE.bluff, v: 0.745}, 2.1, -0.09, 2.7, 0.03, '#4d6b69', 'wood'), ...Array.from({length: 13}, (_, i) => box(0.02, 0.84, 0.012, -1.8 + i * 0.3, 0.38, 0.782, '#3f5a58', 'wood')), part(new THREE.BoxGeometry(2.2, 0.025, 0.72).rotateX(0.5).translate(0, 2.05, 1.08), '#8fa3a6', 'awning'), box(2.2, 0.13, 0.015, 0, 1.82, 1.39, '#7d9aa3', 'awning'),
    ...[0, 1].flatMap(k => Array.from({length: 5}, (_, i) => part(new THREE.BoxGeometry(0.27, 0.36, 0.02).rotateX(-0.22).translate(-0.72 + i * 0.36, 0.2 + k * 0.36, 0.86 - k * 0.02), ['#e4ddcf', '#d8d3c7', '#c9c5ba'][(i + k) % 3]!, 'paper'))), ...[0.02, 0.38].map(y => box(1.9, 0.03, 0.1, 0, y, 0.88, '#5b4a3a', 'wood')), soft(0.62, 0.34, 0.42, 0.02, 1.62, 0.09, 1.1, '#7a5b3f', 'wood'), soft(0.5, 0.3, 0.38, 0.02, 1.58, 0.4, 1.08, '#8a6a48', 'wood')), o.stone, 'kiosk-front', K)

  /* ─── what more than one of them has ─── */
  const street = film.ground('asphalt', G, {hour: 'evening'})
  const stool = built(part(new THREE.CylinderGeometry(0.17, 0.18, 0.045, 18).translate(0, 0.4275, 0), '#7a5b3f', 'wood'), ...[0, 1, 2, 3].map(i => part(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 7).translate(0.12 * Math.cos(i * 1.571 + 0.785), 0.21, 0.12 * Math.sin(i * 1.571 + 0.785)), '#5b4a3a', 'wood'))), seats = inst(stool, o.paint, 3, 'stools', G), feet = shades(16, G, 'feet')
  const pane = mk(gPlane, film.guide({color: '#16202b', opacity: 0.16}), 'pane', G); pane.renderOrder = 2
  // the thumb's marks lie on his face, over everything
  const rings = cues(4, G, 'hold', {real: true}), arrows = cues(3, G, 'way', {map: o.arrow, real: true}), touchLight = cues(3, G, 'touch', {map: o.soft, real: true}); for (const m of [rings, arrows, touchLight]) { (m.material as THREE.Material).depthTest = false; m.renderOrder = m === touchLight ? 5 : 6 }
  const bulbs = glows(6, G, 'bulbs')

  /* ─── the glass before the lens: the dark at its edges, his breath on it, lids that close from above and below ─── */
  const GLASS = 0.42, half = new THREE.Vector2(1, 1), at4 = new THREE.Matrix4()
  /** `put(x, y, w, h)` in halves of the glass, wherever the lens is this frame */
  const glued = (g: THREE.BufferGeometry, m: THREE.Material, name: string, order: number) => {
    const x = mk(o.keep(g), m, name, G), p = {x: 0, y: 0, w: 1, h: 1}; x.frustumCulled = false; x.renderOrder = order
    x.onBeforeRender = (_r, _s, cam) => { const c = cam as THREE.PerspectiveCamera; half.y = GLASS * Math.tan((c.fov * Math.PI) / 360) / c.zoom; half.x = half.y * c.aspect; x.matrixWorld.multiplyMatrices(c.matrixWorld, at4.makeScale(p.w * half.x, p.h * half.y, 1).setPosition(p.x * half.x, p.y * half.y, -GLASS)) }
    return {x, p, m}
  }
  /** a grid whose alpha is written in its corners: `f(x, y)` over -1 … 1 */
  const shaded = (nx: number, ny: number, f: (x: number, y: number) => number) => { const g = new THREE.PlaneGeometry(2, 2, nx, ny), p = g.getAttribute('position'), c = new Float32Array(p.count * 4).fill(1); for (let i = 0; i < p.count; i++) c[i * 4 + 3] = Math.max(0, Math.min(1, f(p.getX(i), p.getY(i)))); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g }
  const ink = (c: string) => { const m = film.guide({color: c, vertexColors: true}); m.depthTest = false; return m }
  const edge = glued(shaded(14, 20, (x, y) => (Math.hypot(x * 0.92, y * 0.86) - 0.62) * 1.7), ink(LOOK.night), 'edge', 7), breath = glued(shaded(16, 12, (x, y) => ease((-0.1 - y + 0.35 * x * x + 0.1 * Math.sin(x * 5)) * 0.9) * (0.75 + 0.25 * Math.sin(x * 9 + y * 7))), ink('#c3ced3'), 'breath', 3)
  // (an eyelid's edge is a curve, and it is never sharp from inside)
  const lid = (up: 1 | -1) => glued(shaded(12, 10, (x, y) => ease((up * y + 0.35 + 0.75 * x * x) * 3)), ink('#0b0808'), up > 0 ? 'lid-over' : 'lid-under', 8), over = lid(1), under = lid(-1)

  const slow = {edge: 0, dawn: 0}
  function draw(f: ArenaFrame): void {
    const s = f.scene; if (s.k !== 'face') return
    const t = f.t, filming = f.filmT !== undefined, play = s.phase === 'play' && !filming, q = Math.min(1, s.pt / 0.5), run = f.still ? 0 : t, P = PANE[s.v]
    wire(filming ? {...s, phase: 'show'} : s, t, f.still)
    for (const k of ['bus', 'awake', 'bluff'] as const) room[k].visible = k === s.v
    street.mesh.position.y = s.v === 'bus' ? -1.08 : -0.09
    clear(rings, arrows, touchLight, bulbs, feet, seats)
    const up = Math.max(0, HELD_FACE.raised), sit = s.v !== 'bus'
    pane.position.set(0, (P.y0 + P.y1) / 2, P.v + 0.03); pane.scale.set(P.w * 2, P.y1 - P.y0, 1)

    if (s.v === 'bus') {
      clear(city, past, ...folk.step, ...folk.up); arch.visible = up > 0.06; arch.scale.y = Math.max(0.01, up); arch.position.y = up
      // the town goes by behind them in the far windows, and over the glass between him and himself
      const pace = f.still ? 0 : t * 2.6
      for (let i = 0; i < (lite ? 12 : 20); i++) { const d = 0.6 + 1.6 * wob(i * 3), u = mod(i * 1.13 + pace * d, 10) - 5; more(city, {u, y: 1.2 + 0.75 * wob(i * 7), v: -2.4}, 0.12 + 0.34 * wob(i), 0, 0, i % 4 ? LOOK.glowSoft : LOOK.steelHi, 0.5) }
      if (!f.still) for (let i = 0; i < 4; i++) { const u = mod(i * 1.7 + t * 1.45, 6.8) - 3.4; if (Math.abs(u) < 1.4) more(past, {u, y: 1.72 - 0.16 * (i % 3), v: P.v + 0.05}, [0.5, 0.2 + 0.1 * (i % 2), 1], 0, 0.12, LOOK.glowSoft, 0.2) }
      // they sing until somebody calls for quiet: a sway together, arms up in the chorus
      const sing = 1 - s.dark, n = lite ? 5 : 9, chorus = sing > 0.6 && !f.still && Math.sin(t * 0.55) > 0.1
      for (let i = 0; i < n; i++) { const w = i % 4, arms = chorus && wob(i * 3) > 0.45, im = (arms && folk.up[w]?.userData.in ? folk.up : folk.step)[w]; if (!im?.userData.in) continue
        const u = -1.55 + 3.1 * (i / (n - 1)) + 0.12 * wob(i), k = more(im, {u: u + 0.045 * sing * Math.sin(run * 2.2 + i * 0.3), y: arms ? 0.035 * Math.abs(Math.sin(run * 4.4 + i)) : 0, v: -1.98 - 0.12 * (i % 2)}, 0.98, 0.3 * (wob(i) - 0.5), 0.03 * sing * Math.sin(run * 2.2 + i * 0.3), COATS[i % COATS.length], 1.1); if (im === folk.step[w]) folk.go[w]?.setX(k, WAIT) }
      for (const g of folk.go) if (g) g.needsUpdate = true
      sent(city, past, ...folk.step, ...folk.up)
      for (const u of [-1.6, 0, 1.6]) more(bulbs, {u, y: 2.16, v: -0.98}, [1.5, 0.5, 1], 0, 0, LOOK.glowSoft, 0.42 * (1 - 0.6 * s.dark))
    }
    if (s.v === 'awake') {
      // the lamp on the desk, until it goes; the light under the door, and then all of it
      const open = s.phase === 'end' ? ease(s.pt / 1.1) : 0, coming = s.last || s.phase === 'end' ? 1 : 0; slow.dawn += ((s.night > 0.6 ? 1 : 0) - slow.dawn) * 0.02
      leaf.rotation.y = -1.75 * open; hall.visible = open > 0.01
      more(bulbs, {u: 0.55, y: 1.18, v: 0.3}, 0.95, 0, 0, LOOK.glow, 0.42 * (1 - s.dark) * (1 - 0.6 * s.night)); if (coming) more(bulbs, {u: 0.775, y: 0.03 + 0.9 * open, v: -3.2}, [1.1 + 0.6 * open, 0.18 + 2.4 * open, 1], 0, 0, LOOK.glowSoft, 0.4 + 0.25 * open)
      more(bulbs, {u: -0.9, y: 1.5, v: -1.6}, 3.4, 0, 0, '#8fa8c4', 0.1 * slow.dawn)
    }
    if (s.v === 'bluff') { const swing = f.still ? 0 : 0.03 * Math.sin(t * 0.9); more(bulbs, {u: 0.45 + swing, y: 1.98, v: -1.05}, 0.26, 0, 0, LOOK.silverHi, 0.9 * (1 - 0.75 * s.dark)); more(bulbs, {u: 0.45 + swing, y: 1.96, v: -1.05}, 1.9, 0, 0, LOOK.glowSoft, 0.38 * (1 - 0.7 * s.dark)) }
    // whoever looks at him has the light on his own face: that is when it counts
    const him = f.cast[0]; if (him && play && s.look > 0.05) more(bulbs, {u: him.at.u - 0.03, y: s.v === 'bus' ? 1.76 : s.v === 'awake' ? 1.08 : 1.24, v: him.at.v - 0.18}, 0.62, 0, 0, LOOK.glowSoft, 0.5 * s.look)

    // on the ground: a dark under everybody, a stool under whoever sits on one
    more(feet, {u: 0, y: up > 0.06 && !sit ? up + 0.01 : 0.012, v: 0.02}, 0.62); for (const c of f.cast) more(feet, {u: c.at.u, y: 0.012, v: c.at.v}, 0.62)
    if (sit) { more(seats, {u: 0, y: 0, v: -0.02}, [1, 1 + up / 0.45, 1]); if (s.v === 'bluff') for (const c of f.cast) if (c.who === 'mate' || c.who === 'guard:1') more(seats, c.who === 'mate' ? {u: c.at.u, y: 0, v: c.at.v} : {u: -0.19, y: 0, v: -1.0}) }

    // what gives him away has a ring about it, drawn at a thumb's own size; held, it closes in until the thing has passed
    if (play) {
      const spot = (p: Part): L3 => ({...partAt(s, p), v: s.eye.v + 0.03}), breathe = f.still ? 0 : 0.003 * Math.sin(t * 7), lift = s.v === 'awake'
      for (const p of ['mouth', 'brow', 'lids'] as const) { const k = s.show[p], a = spot(p); if (p === s.held) { more(rings, a, 0.112 - 0.042 * s.calm + breathe, 0, 0, s.grip > 0.4 ? o.accent : o.warn, 1); more(touchLight, a, 0.1, 0, 0, o.chalk, 0.08 + 0.1 * s.grip) } else if (k > 0.1) more(rings, a, 0.074 + breathe * 2, 0, 0, s.look > 0.4 && k > 0.3 ? o.warn : o.chalk, Math.min(1, 0.35 + k))
        if (lift && (p === s.held ? s.grip < 0.5 : k > 0.25)) more(arrows, {u: a.u + 0.062, y: a.y + 0.004 + (f.still ? 0 : 0.014 * mod(t * 1.3, 1)), v: a.v}, 0.034, 0, 0, p === s.held ? o.accent : o.chalk, 0.9) }
      // it has passed: one ring opens and is gone
      if (s.gone && s.goneT < 0.45) more(rings, spot(s.gone), 0.075 + 0.16 * s.goneT, 0, 0, o.accent, 1 - s.goneT / 0.45)
      // the last question has another way out: the corner of the mouth up, the lids down
      if (s.last && s.held !== (lift ? 'lids' : 'mouth')) { const a = spot(lift ? 'lids' : 'mouth'); more(arrows, {u: a.u - (lift ? 0.062 : 0), y: a.y + (lift ? -0.004 : 0.05), v: a.v}, 0.034, 0, lift ? Math.PI : 0, o.chalk, 0.55) }
    }
    sent(rings, arrows, touchLight, bulbs, feet, seats)

    // the glass itself. It is nothing in the film but a window; in his hand it is the whole of the world
    const close = play || (s.phase === 'show' && !filming) ? 1 : 0; slow.edge += ((close ? 0.62 + 0.38 * s.doubt : 0.28) - slow.edge) * 0.08
    edge.x.visible = !filming; edge.m.opacity = slow.edge; breath.x.visible = play && s.doubt > 0.04; breath.m.opacity = 0.8 * ease(s.doubt); breath.p.y = -0.7 + 0.6 * s.doubt + (f.still ? 0 : 0.015 * Math.sin(t * 2.4))
    const shut = s.v === 'awake' ? (play ? 0.62 * Math.max(s.show.lids, 0.55 * s.show.brow) : s.phase === 'end' && s.way === 'told' ? q : 0) : 0; for (const [l, d] of [[over, 1], [under, -1]] as const) { l.x.visible = shut > 0.02; l.p.w = 1.3; l.p.y = d * (2.05 - 1.7 * shut) }
  }

  /* ─── fetched when it is asked of him ─── */
  const stand = (id: PropId, g: THREE.Object3D, u: number, y: number, v: number, high: number, yaw = 0) => loadProp(id).then(p => { if (!p) return false; const x = p.clone(true); x.scale.setScalar(high / (p.userData.size as THREE.Vector3).y); x.position.set(-u, y, v); x.rotation.y = yaw; g.add(x); return true })
  let asked: Promise<unknown> | null = null
  const once = new Set<string>(), first = (k: string, go: () => Promise<boolean>) => (once.has(k) ? Promise.resolve(true) : go().then(in_ => { if (in_) once.add(k); return in_ }))
  const need = () => { if (typeof window === 'undefined' || asked) return
    asked = Promise.all([dress(folk).then(() => true), first('lamp', () => stand('desk-lamp', A, 0.6, 0.795, 0.36, 0.42, -0.6)), first('clock', () => stand('alarm-clock', A, -0.5, 0.795, 0.42, 0.13, Math.PI - 0.5)), first('till', () => stand('cash-register', K, 0.9, 0.795, -0.6, 0.3, 0.3)), first('crate', () => stand('crate-wood', K, -1.45, 0, -0.9, 0.34, 0.4)), first('crate2', () => stand('crate-wood', K, -1.42, 0.34, -0.92, 0.32, 0.1)), first('bulb', () => stand('hanging-lamp', K, 0.45, 1.9, -1.05, 0.6))])
      .then(all => { if (all.includes(false)) asked = null }, () => { asked = null }) }
  return {group: G, need, come: async () => { need(); await asked }, draw}
}
