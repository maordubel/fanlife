/**
 * LIFE · the acts in the street — TURN AND TAKE, drawn (`lib/life/hood/acts3d/turn.ts`): a bolt with its thread showing, the
 * spanner in his fist, and the thing it held. Three places hang the same things in the same spots: two brick posts before the
 * empty steps in the last light, a wall of new boards in the hall before dawn, a passage with a pipe that has had enough.
 *
 * Budget: a place is one built piece and one mesh of ours, every thing is one mesh, bolts and drops are instanced with their
 * counts packed. No new light: the low sun on the bricks, the window and the bulb are self-lit, and the dark of the hall is a
 * sheet between him and the lens with a friend's torch cut into it.
 */
import * as THREE from 'three'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {SPOT, TURN, type JobId, type TurnScene} from '@/lib/life/hood/acts3d/turn'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {loadModel, studioMaterial} from '../look/field'
import {GAIN, toned, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'
import {WAIT} from './set'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
/** rust, and what is under it */
const RUST = '#8a5236', RUST_DARK = '#5d3826', IRON = '#8b9298'
/** how far a bolt comes out before it is out */
const OUT = 0.05
/** where each thing lies once it is on the friend's blanket (or before it leaves it) */
const PILE: Partial<Record<JobId, {at: L3; yaw: number; pitch: number}>> = {
  seat: {at: {u: -0.62, y: 0.2, v: 1.98}, yaw: 0.35, pitch: 0}, clock: {at: {u: -1.12, y: 0.27, v: 2.26}, yaw: -0.2, pitch: 0.22}, /* on its side, the bracket under it: standing on its lip it looked hung on the air */ bell: {at: {u: -0.42, y: 0.145, v: 1.56}, yaw: 0.5, pitch: 1.5},
  rail: {at: {u: -0.92, y: 0.06, v: 2.36}, yaw: 0.05, pitch: 1.5}, board: {at: {u: -1.0, y: 0.04, v: 1.86}, yaw: 0.25, pitch: 0},
}
const palm = new THREE.Vector3(), way = new THREE.Vector3(), white = '#ffffff'

export function drawTurn(o: PictureKit): ActPicture {
  const {lite} = o, {film, group, mk, inst, more, clear, sent, piece, part, built, cues, close, shades, glows, pools, gBox, gPlane, gFlat, crowd, dress, pick, TOWN} = o.bench
  const G = group('acts3d-turn'), place = {down: new THREE.Group(), up: new THREE.Group(), leak: new THREE.Group()}; G.add(place.down, place.up, place.leak)
  // everything here is written in the act's own metres: u to the right of the glass, so x is its opposite
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), c, as)
  const rod = (r: number, L: number, u: number, y: number, v: number, along: 'u' | 'y' | 'v', c: string, as: Finish = 'steel', n = 12) => { const g = new THREE.CylinderGeometry(r, r, L, n); if (along === 'u') g.rotateZ(Math.PI / 2); if (along === 'v') g.rotateX(Math.PI / 2); return part(g.translate(-u, y, v), c, as) }
  const inside = (c: string, as: string) => '#' + toned(new THREE.Color(), as, c, GAIN.room[as]).getHexString()
  /** years of rain: its corners go brown, each its own way */
  const rusty = (g: THREE.BufferGeometry, k: number) => { const c = g.getAttribute('color'), p = g.getAttribute('position'), a = new THREE.Color(), b = new THREE.Color(RUST), d = new THREE.Color(RUST_DARK)
    for (let i = 0; i < c.count; i++) { const n = wob(Math.round(p.getX(i) * 90) * 3.1 + Math.round(p.getY(i) * 90) * 7.7 + Math.round(p.getZ(i) * 90)); a.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(n > 0.7 ? d : b, Math.min(1, k * (0.45 + 0.9 * n))); c.setXYZ(i, a.r, a.g, a.b) } return g }

  // what the rail is bolted to at its two ends
  const lugs = [0.33, 1.47]

  /* ─── the old place: two brick posts, a beam between them, the steps behind ─── */
  const ground = film.ground('concrete', place.down, {hour: 'evening'}), stand = mk(gBox, o.stone, 'terrace', place.down); ground.mesh.position.y = -0.04; stand.position.z = TURN.wall - 4.4 + 0.42
  mk(built(...[0, 1.75].flatMap(u => [box(0.5, 2.36, 0.42, u, 1.18, 2.67, TOWN.brick, 'brick'), box(0.6, 0.1, 0.52, u, 2.41, 2.67, TOWN.concrete, 'concrete'), box(0.56, 0.16, 0.48, u, 0.08, 2.67, TOWN.concrete, 'concrete')]),
    box(1.0, 0.38, 0.5, 0.72, 0.19, 2.06, TOWN.concrete, 'concrete'), box(2.4, 0.04, 1.7, 1.2, -0.012, 1.7, '#8f8a80', 'concrete')), o.stone, 'posts', place.down)
  mk(built(rusty(rod(0.04, 2.3, 0.875, 2.6, 2.67, 'u', TOWN.steel), 0.5), ...[0, 1.75].map(u => rusty(rod(0.03, 0.2, u, 2.54, 2.67, 'y', TOWN.steel), 0.6)), ...lugs.map(u => rusty(box(0.2, 0.34, 0.06, u, 0.94, 2.41, TOWN.steel, 'steel'), 0.6))), o.paint, 'beam', place.down)
  const van = mk(gBox, o.paint, 'van', place.down), hatch = mk(built(box(1.36, 0.9, 0.03, 0, 1.18, 0, TOWN.dark, 'dark'), box(1.5, 0.05, 0.22, 0, 0.7, -0.1, LOOK.steelDark, 'steel'), box(1.4, 0.045, 0.36, 0, 1.8, -0.17, o.chalk, 'plain')), o.paint, 'hatch', place.down); van.visible = hatch.visible = false
  const sun = inst(gPlane, o.basic({map: o.soft, color: white, side: THREE.DoubleSide}), 3, 'last-sun', place.down, true)

  /* ─── the new one: a wall of fresh boards at the end of the hall, a window in it ─── */
  const hall = mk(gBox, o.stone, 'hall', place.up), wood = inside('#a5835f', 'wood'), club = inside(o.cA, 'club'); hall.position.z = TURN.wall - 13.6 + 0.35
  // the boards leave the window free: its middle is at (0.9, 1.78)
  const boards = Array.from({length: 17}, (_, i) => { const u = -1.32 + i * 0.26, c = '#' + new THREE.Color(wood).multiplyScalar(0.86 + 0.24 * wob(i * 3 + 1)).getHexString(), over = Math.abs(u - 0.9) < 0.38; return over ? [box(0.252, 0.56, 0.05, u, 1.16, 2.49, c, 'wood'), box(0.252, 0.5, 0.05, u, 2.37, 2.49, c, 'wood')] : [box(0.252, 1.74, 0.05, u, 1.75, 2.49, c, 'wood')] }).flat()
  mk(built(...boards, box(4.42, 0.86, 0.06, 0.76, 0.43, 2.49, club, 'door'), box(4.42, 0.05, 0.09, 0.76, 0.88, 2.47, wood, 'wood'), box(4.42, 0.09, 0.12, 0.76, 2.65, 2.49, wood, 'wood'),
    ...[[0.86, 0.05, 0.9, 1.45], [0.86, 0.05, 0.9, 2.1]].map(([w, h, u, y]) => box(w!, h!, 0.1, u!, y!, 2.47, inside(TOWN.line, 'line'), 'plain')), ...[0.5, 0.9, 1.3].map(u => box(0.045, 0.66, 0.1, u, 1.78, 2.47, inside(TOWN.line, 'line'), 'plain')),
    box(1.0, 0.38, 0.5, 0.72, 0.19, 2.06, inside('#8f6c48', 'wood'), 'wood'), box(1.04, 0.03, 0.54, 0.72, 0.385, 2.06, wood, 'wood'), ...lugs.map(u => box(0.2, 0.34, 0.08, u, 0.94, 2.42, wood, 'wood'))), o.stone, 'boards', place.up)
  const mSky = o.basic({color: white, transparent: false}), pane = mk(gPlane, mSky, 'window', place.up); pane.position.set(-0.9, 1.78, 2.5); pane.rotation.y = Math.PI; pane.scale.set(0.8, 0.62, 1)
  const night = new THREE.Color('#141c2b'), dawn = new THREE.Color('#e3c3b4')
  const trestle = mk(built(...[0.05, 0.52].flatMap(u => [box(0.06, 0.32, 0.05, u, 0.16, 1.25, wood, 'wood'), box(0.06, 0.32, 0.05, u, 0.16, 1.53, wood, 'wood'), box(0.07, 0.05, 0.42, u, 0.345, 1.39, wood, 'wood')])), o.paint, 'trestle', place.up)

  /* ─── the founder's door: a passage, one pipe that goes round it, a hatch in the ceiling ─── */
  const store = mk(gBox, o.stone, 'store', place.leak); store.position.z = TURN.wall - 14.2 + 0.2
  const wet = inside('#a79c8c', 'plaster'), band = inside(TOWN.door, 'door'), lead = LOOK.steel
  mk(built(box(5.9, 1.66, 0.16, 0, 1.88, 2.56, wet, 'plaster'), box(5.9, 1.06, 0.18, 0, 0.53, 2.55, band, 'door'), box(5.9, 0.12, 9.6, 0, 2.76, -2.2, inside('#8f8a82', 'concrete'), 'concrete'), /* the boxed-in shaft over the pipe, painted boards with an edge round it: in the wall's own plaster it was a pale square on the wall (26.12.2026) */ box(0.92, 0.68, 0.6, 1.02, 2.38, 2.14, inside('#5d6a60', 'door'), 'door'), box(0.98, 0.05, 0.66, 1.02, 2.065, 2.12, inside('#48534b', 'door'), 'door'), ...[0.58, 1.46].map(u => box(0.05, 0.62, 0.02, u, 2.4, 1.835, inside('#48534b', 'door'), 'door')), box(0.84, 0.02, 0.5, 1.02, 2.035, 2.12, TOWN.dark, 'dark')), o.stone, 'passage', place.leak)
  const pipe = (L: number, u: number, y: number, along: 'u' | 'y') => rusty(rod(0.05, L, u, y, 2.36, along, lead, 'steel', 16), 0.35), bend = (u: number, y: number) => rusty(part(new THREE.SphereGeometry(0.062, 14, 10).translate(-u, y, 2.36), lead, 'steel'), 0.45)
  mk(built(pipe(1.02, 0.05, 2.2, 'y'), bend(0.05, 1.62), pipe(1.65, 0.875, 1.62, 'u'), bend(1.7, 1.62), pipe(1.0, 1.7, 1.12, 'y'), bend(1.7, 0.62), pipe(0.98, 1.21, 0.62, 'u'), bend(0.72, 0.62), pipe(0.62, 0.72, 0.31, 'y'),
    ...[[0.45, 1.62], [1.25, 1.62], [1.21, 0.62]].map(([u, y]) => box(0.05, 0.16, 0.14, u!, y!, 2.42, LOOK.steelDark, 'steel')), box(0.1, 0.16, 0.14, 0.86, 1.8, 2.4, LOOK.steelDark, 'steel'), rod(0.012, 0.5, 0.9, 2.46, 0.6, 'y', TOWN.dark, 'dark', 6), rod(0.03, 0.06, 0.9, 2.19, 0.6, 'y', TOWN.dark, 'dark', 8), part(new THREE.SphereGeometry(0.052, 12, 9).translate(-0.9, 2.12, 0.6), '#fff1cf')), o.paint, 'pipe', place.leak)
  const pool = new THREE.MeshStandardMaterial({color: '#46626a', roughness: 0.07, metalness: 0.1, transparent: true, opacity: 0.74, depthWrite: false}); o.keep(pool)
  const water = mk(gFlat, pool, 'water', place.leak), drops = inst(o.keep(new THREE.OctahedronGeometry(0.006, 1).scale(0.6, 3.2, 0.6)), o.basic({color: white, opacity: 0.6}), lite ? 60 : 110, 'drops', place.leak, true), rounds = cues(8, place.leak, 'ripples', {flat: true, real: true}), stains = inst(gPlane, o.basic({map: o.blob, side: THREE.DoubleSide}), 5, 'wet', place.leak, true), sheets = inst(built(box(0.2, 0.004, 0.28, 0, 0, 0, TOWN.paper, 'paper')), o.paint, 3, 'papers', place.leak)
  water.scale.set(5.86, 1, 9.4); water.position.set(0, 0, -2.2)

  /* ─── the things: each made round the middle it is held by, its face to him ─── */
  const strap = (u: number, y: number, v: number, w = 0.06, h = 0.2) => rusty(box(w, h, 0.014, u, y, v, IRON, 'steel'), 0.55), dish = (r: number, h: number, v: number, c: string, as: Finish, n = 36) => part(new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2).translate(0, 0, v), c, as)
  /** a point on a clock's face, minutes round it */
  const hand = (min: number, L: number, w: number, v: number) => part(new THREE.BoxGeometry(w, L, 0.006).translate(0, L / 2 - 0.02, 0).rotateZ((min / 60) * Math.PI * 2).translate(0, 0, v), LOOK.inkDark, 'dark')
  const bellShape = [[0.02, 0.1], [0.05, 0.096], [0.066, 0.07], [0.072, 0.02], [0.082, -0.04], [0.112, -0.085], [0.12, -0.1], [0.106, -0.1]].map(([r, y]) => new THREE.Vector2(r!, y!))
  const made = {
    // ten minutes slow, and nobody may touch it
    clock: built(dish(0.2, 0.07, 0.02, LOOK.steelDark, 'steel'), rusty(part(new THREE.TorusGeometry(0.2, 0.016, 8, 40).translate(0, 0, -0.018), IRON, 'steel'), 0.3), dish(0.182, 0.008, -0.016, LOOK.paper, 'label'), ...Array.from({length: 12}, (_, i) => part(new THREE.BoxGeometry(i % 3 ? 0.007 : 0.014, i % 3 ? 0.022 : 0.036, 0.004).translate(0, 0.156, -0.022).rotateZ((i / 12) * Math.PI * 2), LOOK.inkDark, 'dark')), hand(25.2, 0.1, 0.014, -0.026), hand(2, 0.155, 0.01, -0.031), dish(0.012, 0.012, -0.034, LOOK.inkDark, 'dark', 12), strap(0, -0.25, 0.024)),
    bell: built(part(new THREE.LatheGeometry(bellShape, 28), LOOK.copper, 'steel'), part(new THREE.SphereGeometry(0.024, 10, 8).translate(0, -0.11, 0), LOOK.steelDark, 'steel'), rod(0.012, 0.12, 0, 0.15, 0, 'y', IRON, 'steel', 8), rusty(rod(0.014, 0.16, 0, 0.21, 0.07, 'v', IRON, 'steel', 8), 0.6), strap(0, 0.2, 0.135, 0.09, 0.22), rod(0.007, 0.2, 0, -0.2, 0, 'y', TOWN.paper, 'cloth', 6)),
    rail: built(rusty(rod(0.032, 1.14, 0, 0, 0, 'u', lead, 'steel', 14), 0.42), rusty(rod(0.02, 1.1, 0, -0.2, 0.01, 'u', lead, 'steel', 12), 0.5), strap(-0.54, 0, -0.012, 0.11, 0.32), strap(0.54, 0, -0.012, 0.08, 0.3)),
    seat: built(box(0.44, 0.035, 0.38, 0, 0, -0.02, o.cA, 'plain'), box(0.44, 0.05, 0.04, 0, -0.02, -0.2, o.cA, 'plain'), part(new THREE.BoxGeometry(0.44, 0.36, 0.032).rotateX(-0.12).translate(0, 0.19, 0.18), o.cA, 'plain'), part(new THREE.BoxGeometry(0.3, 0.04, 0.05).translate(0, 0.35, 0.2), o.cA, 'plain'), rusty(box(0.4, 0.03, 0.26, 0, -0.035, 0, IRON, 'steel'), 0.6), strap(-0.16, -0.13, -0.172), strap(0.16, -0.13, -0.172)),
    board: built(box(0.72, 0.045, 0.25, 0, 0, 0, '#7d6750', 'wood'), box(0.7, 0.004, 0.03, 0, 0.024, -0.1, '#a08a70', 'wood'), ...[-0.24, 0.24].map(u => rusty(box(0.1, 0.008, 0.12, u, 0.026, 0, IRON, 'steel'), 0.6)), ...[-0.24, 0.24].map(u => box(0.09, 0.05, 0.22, u, -0.045, 0, '#5a4a3a', 'wood'))),
  }
  // and what there was in the kitchen, when he had saved nothing to put there
  const found = {
    clock: built(dish(0.17, 0.016, 0.01, LOOK.silver, 'steel'), rusty(part(new THREE.TorusGeometry(0.17, 0.009, 8, 36).translate(0, 0, 0), LOOK.silver, 'steel'), 0.1), part(new THREE.SphereGeometry(0.03, 12, 8).translate(0, 0, -0.03), TOWN.dark, 'dark'), hand(25.2, 0.1, 0.014, -0.012), hand(2, 0.15, 0.01, -0.016), strap(0, -0.23, 0.02)),
    bell: built(part(new THREE.CylinderGeometry(0.1, 0.11, 0.15, 24, 1, true), LOOK.enamel, 'steel'), part(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 24).translate(0, 0.075, 0), LOOK.enamel, 'steel'), rod(0.011, 0.2, 0.18, 0.03, 0, 'u', TOWN.dark, 'dark', 8), rod(0.01, 0.2, 0, -0.08, 0, 'y', TOWN.wood, 'wood', 8), rod(0.008, 0.12, 0, 0.13, 0, 'y', TOWN.paper, 'cloth', 6), rod(0.014, 0.16, 0, 0.21, 0.07, 'v', TOWN.wood, 'wood', 8), strap(0, 0.2, 0.135, 0.09, 0.22)),
    rail: built(rod(0.015, 1.14, 0, 0, 0, 'u', '#a5835f', 'wood', 10), box(0.07, 0.07, 0.3, 0.52, 0, 0, TOWN.wood, 'wood'), box(0.06, 0.09, 0.28, 0.55, -0.06, 0, LOOK.dustHi, 'cloth'), strap(-0.54, 0, -0.012, 0.09, 0.3)),
    seat: built(box(0.62, 0.04, 0.26, 0, 0.02, -0.02, '#a5835f', 'wood'), ...[-0.2, 0.2].flatMap(u => [rod(0.07, 0.1, u, -0.05, 0.02, 'y', u < 0 ? LOOK.silver : LOOK.enamelHi, 'steel', 18), rod(0.074, 0.008, u, -0.004, 0.02, 'y', LOOK.silver, 'steel', 18)]), strap(-0.16, -0.12, -0.172, 0.05, 0.26), strap(0.16, -0.12, -0.172, 0.05, 0.26)),
    board: built(box(0.72, 0.04, 0.25, 0, 0, 0, TOWN.door, 'door'), box(0.5, 0.008, 0.13, 0, 0.022, 0, '#4d6c69', 'door'), rod(0.016, 0.04, 0.3, 0.04, 0.02, 'y', LOOK.steelHi, 'steel', 10), ...[-0.24, 0.24].map(u => box(0.09, 0.05, 0.22, u, -0.045, 0, '#5a4a3a', 'wood'))),
  }
  // the clamp round a pipe: a sleeve, two ears, and the gap that closes between them; the hatch; the bucket
  const sleeve = built(rusty(part(new THREE.CylinderGeometry(0.072, 0.072, 0.15, 20).rotateZ(Math.PI / 2), IRON, 'steel'), 0.6), rusty(box(0.13, 0.05, 0.03, 0, 0, -0.07, IRON, 'steel'), 0.55))
  const cover = built(rusty(box(0.84, 0.03, 0.5, 0, 0, 0, LOOK.steel, 'steel'), 0.35), box(0.7, 0.012, 0.04, 0, -0.02, 0.12, LOOK.steelDark, 'steel'), box(0.7, 0.012, 0.04, 0, -0.02, -0.12, LOOK.steelDark, 'steel'), strap(-0.16, -0.12, 0.225, 0.07, 0.2))
  const own = Object.fromEntries(Object.entries(made).map(([id, g]) => [id, inst(g, o.paint, 1, 'thing-' + id, G, true)])) as Record<keyof typeof made, THREE.InstancedMesh>, other = Object.fromEntries(Object.entries(found).map(([id, g]) => [id, inst(g, o.paint, 1, 'made-' + id, place.up, true)])) as Record<keyof typeof made, THREE.InstancedMesh>
  const clamps = inst(sleeve, o.paint, 3, 'clamps', place.leak, true), hood = inst(cover, o.paint, 1, 'cover', place.leak, true), pail = mk(gBox, o.paint, 'bucket', place.leak), isThing = (id: JobId): id is keyof typeof made => id in made
  const tin = mk(built(box(0.17, 0.07, 0.12, 0, 0.035, 0, LOOK.enamel, 'steel'), box(0.175, 0.016, 0.125, 0, 0.074, 0, LOOK.silver, 'steel'), box(0.012, 0.096, 0.13, 0.03, 0.043, 0, LOOK.dust, 'cloth')), o.paint, 'tin', G), blanket = mk(built(box(1.25, 0.012, 1.0, -0.82, 0.006, 1.98, LOOK.denim, 'cloth')), o.stone, 'blanket', G)

  /* ─── the bolt, close enough to count its thread; the spanner ─── */
  const head = built(rusty(part(new THREE.CylinderGeometry(0.029, 0.029, 0.02, 6, 2).rotateX(Math.PI / 2).translate(0, 0, -0.016), IRON, 'steel'), 0.75), rusty(part(new THREE.CylinderGeometry(0.02, 0.026, 0.004, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.028), IRON, 'steel'), 0.5), rusty(part(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 14).rotateX(Math.PI / 2).translate(0, 0, 0.028), IRON, 'steel'), 0.3),
    ...Array.from({length: 11}, (_, i) => rusty(part(new THREE.TorusGeometry(0.0125, 0.0022, 5, 16).rotateX(0.12).translate(0, 0, 0.001 + i * 0.006), i % 2 ? IRON : LOOK.steelHi, 'steel'), i < 4 ? 0.2 : 0.55)))
  const bolts = inst(head, o.paint, 9, 'bolts', G, true), washers = inst(built(rusty(part(new THREE.CylinderGeometry(0.04, 0.04, 0.005, 24).rotateX(Math.PI / 2), LOOK.washer, 'steel'), 0.6)), o.paint, 9, 'washers', G, true)
  // a ring that grips all six sides at one end, his fist round the other
  /* (the open end is one forged piece with the shaft, its mouth away from the fist: it was a broken ring that touched him by one tip, 26.12.2026) */
  const jaw = (() => { const R = 0.034, w = 0.0145, a = Math.asin(w / R), sh = new THREE.Shape(); sh.absarc(0, 0, R, Math.PI - a, -Math.PI + a, true); sh.lineTo(0.006, -w); sh.lineTo(0.006, w); sh.closePath()
    return new THREE.ExtrudeGeometry(sh, {depth: 0.009, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 20}).translate(0, 0, -0.0045).rotateZ(0.26).translate(-0.207, 0, -0.012) })()
  const spanner = mk(built(part(new THREE.TorusGeometry(0.038, 0.011, 8, 24), LOOK.steelHi, 'steel'), box(0.15, 0.02, 0.009, 0.115, 0, -0.012, LOOK.chrome, 'steel'), box(0.12, 0.008, 0.011, 0.12, 0, -0.012, LOOK.chromeDark, 'steel'), part(jaw, LOOK.steelHi, 'steel')), o.paint, 'spanner', G)
  // which way round: an arrow bent about the bolt, thin as chalk
  const arc = (() => { const R = 0.2, w = 0.0045, N = 40, from = 0.5, to = from + Math.PI * 1.25, pos: number[] = [], ix: number[] = []
    for (let i = 0; i <= N; i++) { const a = from + ((to - from) * i) / N, k = w * (0.25 + 0.75 * (i / N)); pos.push(Math.cos(a) * (R - k), Math.sin(a) * (R - k), 0, Math.cos(a) * (R + k), Math.sin(a) * (R + k), 0); if (i < N) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) } }
    const t = pos.length / 3, tip = to + 0.17; for (const [r, a] of [[R - 0.024, to - 0.03], [R + 0.024, to - 0.03], [R, tip]] as const) pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); ix.push(t, t + 1, t + 2)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); return o.keep(g) })()
  const mArc = film.guide({color: o.chalk}), arrow = mk(arc, mArc, 'round-arrow', G); arrow.renderOrder = 5

  /* ─── what is under them, what is left behind them, what tells him where ─── */
  const feet = shades(20, G, 'feet'), marks = cues(7, G, 'marks'), ghosts = inst(gPlane, o.basic({color: white, opacity: 0.2, side: THREE.DoubleSide}), 5, 'where-it-was', G, true), folk = crowd(place.up, 10, {step: true, up: true})
  const lamps = glows(3, G, 'bulbs'), light = pools(3, G, 'lamplight')
  const dim = (() => { const N = 96, px = new Uint8Array(N * N * 4), a = new THREE.Color(LOOK.night); for (let i = 0; i < N * N; i++) { const r = Math.hypot((i % N) - N / 2, Math.floor(i / N) - N / 2) / (N / 2), k = Math.min(1, Math.max(0, (r - 0.1) / 0.13)); px.set([a.r * 255, a.g * 255, a.b * 255, 232 * k * k * (3 - 2 * k)], i * 4) } const t = o.keep(new THREE.DataTexture(px, N, N)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t })()
  const mDark = film.guide({map: dim}), dark = mk(gPlane, mDark, 'lights-out', place.up); mDark.depthTest = false; dark.renderOrder = 9; dark.visible = false
  const every = [sun, drops, rounds, stains, sheets, clamps, hood, bolts, washers, feet, marks, ghosts, lamps, light, ...Object.values(own), ...Object.values(other), ...folk.step, ...folk.up]
  /** the marks they leave: width, height */
  const LEFT: Record<keyof typeof made, readonly [number, number]> = {clock: [0.42, 0.42], bell: [0.12, 0.26], rail: [1.2, 0.1], seat: [0.44, 0.24], board: [0.74, 0.27]}

  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return
    const wagon = loadModel('vehicles/vw-bus').then(raw => { const g = raw?.lods[lite ? Math.min(1, raw.lods.length - 1) : 0]; if (!raw || !g) return false; g.computeBoundingBox(); van.geometry = g; van.material = o.keep(studioMaterial(raw.source, {second: o.chalk})); van.position.set(3.72, -g.boundingBox!.min.y, 1.3); van.rotation.y = Math.PI / 2; van.visible = hatch.visible = true; return true })
    asked = Promise.all([piece('terrace', stand, {...TOWN, club: o.cA}, GAIN.evening), piece('hall', hall, {...TOWN, wood: '#8a6d4d', door: '#6b5842', dark: '#3a3f47', plaster: '#b3a899'}, GAIN.room), piece('store', store, TOWN, GAIN.room), piece('bucket', pail, {...TOWN, club: LOOK.washer, steel: LOOK.washer}, GAIN.room), dress(folk), wagon]).then(x => { if (x.includes(false)) asked = null }, () => { asked = null }) }
  hatch.position.set(1.44, 0, 1.3); hatch.rotation.y = Math.PI / 2

  const person = (i: number, u: number, v: number, yaw: number, up: boolean) => { const w = i % 4, im = (up && folk.up[w]?.userData.in ? folk.up : folk.step)[w]; if (!im?.userData.in) return; const n = more(im, {u, y: 0, v}, 0.98 + 0.05 * wob(i), yaw, 0, pick(i * 5 + 1), 1.2); if (im === folk.step[w] && n >= 0) folk.go[w]?.setX(n, WAIT); more(feet, {u, y: 0.024, v}, 0.8) }

  function draw(f: ArenaFrame) {
    const s = f.scene; if (s.k !== 'turn') return
    clear(...every); const T = f.still ? 0 : f.t, room = s.v === 'down' ? 1 : 1.55, on = s.bolt, deep = s.water * 0.42
    for (const v of ['down', 'up', 'leak'] as const) place[v].visible = s.v === v
    stand.visible = !!stand.userData.in; hall.visible = !!hall.userData.in; store.visible = !!store.userData.in; blanket.visible = s.v !== 'leak'
    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: 0.022 + (s.v === 'leak' ? deep : 0), v: a.at.v}, 0.85)
    /* the things */
    for (const j of s.jobs) {
      const q = SPOT[j.id], b = q.bolts[0], fixed = j.state === 'on' || j.state === 'up' || (j.state === 'hand' && Math.abs(j.at.u - q.at.u) + Math.abs(j.at.y - q.at.y) + Math.abs(j.at.v - q.at.v) < 0.01), lying = j.state === 'away' || (j.state === 'wait' && s.v === 'up'), pile = PILE[j.id]
      if (isThing(j.id)) {
        const im = (j.own ? own : other)[j.id], ring = j.id === 'bell' ? 0.32 * s.swing * Math.sin(T * 11) : 0
        if (lying && pile) { more(im, pile.at, 1, pile.yaw, 0, white, room, pile.pitch); more(feet, {u: pile.at.u, y: 0.026, v: pile.at.v}, [q.half * 2.8, 1, 0.5], pile.yaw) }
        else if (fixed && b) { // what hangs crooked hangs from its first bolt
          const c = Math.cos(j.tilt), n = Math.sin(j.tilt), x = -(q.at.u - b.u), y = q.floor ? q.at.v - b.v : q.at.y - b.y, u = b.u - (x * c - y * n), w = x * n + y * c; if (q.floor) more(im, {u, y: q.at.y, v: b.v + w}, 1, -j.tilt, 0, white, room); else more(im, {u, y: b.y + w, v: q.at.v}, 1, 0, j.tilt + ring, white, room)
          if (q.at.y < 0.6) more(feet, {u: q.at.u, y: 0.024, v: q.at.v}, [q.half * 2.7, 1, 0.62]) }
        else { more(im, j.at, 1, j.yaw, j.tilt + ring, white, room); more(feet, {u: j.at.u, y: 0.024, v: j.at.v}, [q.half * 2.2, 1, 0.42], j.yaw) }
        // the wall remembers what was there; the new one has a chalk mark where it will be
        const [w, h] = LEFT[j.id]; if ((s.v === 'down' && !fixed) || (s.v === 'up' && !fixed)) { if (q.floor) more(ghosts, {u: q.at.u, y: 0.014, v: q.at.v}, [w, h, 1], 0, 0, s.v === 'down' ? TOWN.dark : o.chalk, 1, Math.PI / 2); else if (j.id !== 'rail') more(ghosts, {u: q.at.u, y: j.id === 'seat' ? 0.28 : j.id === 'bell' ? 1.7 : q.at.y, v: j.id === 'seat' ? 1.803 : s.v === 'down' ? 2.452 : 2.455}, [w, h, 1], 0, 0, o.chalk, 1) } }
      else if (j.id === 'panel') more(hood, {...q.at, y: q.at.y - 0.2 * j.tilt}, 1, 0, 0, white, room, j.tilt)
      else if (j.id !== 'bucket') more(clamps, {...q.at, v: 2.36}, 1 + 0.05 * (1 - (j.turned[0] ?? 0)), 0, j.id === 'joint' ? Math.PI / 2 : 0, white, room)
      // its bolts: out of the wall as far as they were turned
      if (fixed) q.bolts.forEach((p, n) => { const k = j.turned[n]!, mine = on && Math.abs(on.at.u - p.u) + Math.abs(on.at.y - p.y) < 0.001, out = OUT * (s.v === 'down' ? k : 1 - k), spin = mine ? on.ang : n * 0.7 + p.u * 3; const at = q.floor ? {...p, y: p.y + out} : {...p, v: p.v - out}; more(bolts, at, 1, 0, spin, white, room * (mine ? 1.15 : 1), q.floor ? Math.PI / 2 : 0); more(washers, p, 1, 0, 0, white, room, q.floor ? Math.PI / 2 : 0) })
      if (j.mark && j.mark !== 'full') { const n = more(marks, j.state === 'hand' ? j.at : {...q.at, v: q.at.v - 0.12}, j.id === 'rail' || j.id === 'board' ? 0.62 : 0.5, 0, 0, j.mark === 'sel' ? o.accent : o.chalk, j.mark === 'sel' ? 0.95 : 0.55); close(marks, n, 0) }
    }
    tin.visible = s.under > 0; tin.position.set(-SPOT.board.at.u, 0.02 + 0.1 * Math.sin(Math.PI * s.under), SPOT.board.at.v); tin.scale.setScalar(Math.max(0.01, s.under)); if (tin.visible) more(feet, {u: SPOT.board.at.u, y: 0.026, v: SPOT.board.at.v}, 0.3)
    /* the spanner and the way round */
    spanner.visible = arrow.visible = !!on
    if (on) { turnTo(spanner, on, on.ang); const lead = f.still ? 0 : (T * 1.5) % (Math.PI * 2); arrow.position.set(-on.at.u, on.at.y + (on.floor ? 0.07 : 0), on.at.v - (on.floor ? 0 : 0.09)); arrow.rotation.set(on.floor ? Math.PI / 2 : 0, 0, lead * on.way, 'YXZ'); arrow.scale.set(1, on.way, 1); mArc.color.set(on.slip > 0 ? o.warn : o.chalk); mArc.opacity = on.slip > 0 ? 0.95 : 0.7 * (1 - Math.min(0.75, on.done * 1.6)) }
    // where it has to get to: his friend's hands, or its own place on the wall
    if (s.phase === 'carry' || s.phase === 'fell') { const j = s.jobs.find(x => x.state === 'hand'), n = j ? more(marks, s.phase === 'fell' ? j.at : s.v === 'up' ? {...SPOT[j.id].at, v: SPOT[j.id].at.v - 0.12} : {u: -0.56, y: 1.04, v: 1.1}, 0.5, 0, 0, o.accent, 0.9) : -1; close(marks, n, 0) }
    if (s.palm !== null) { const j = s.jobs.find(x => x.open > 0 && x.id !== 'bucket'), n = j ? more(marks, {...SPOT[j.id].at, v: SPOT[j.id].at.v - 0.2}, 0.6, 0, 0, o.chalk, 0.9) : -1; close(marks, n, Math.max(0.02, 1 - s.palm)) }

    if (s.v === 'down') { // the last of the sun goes up the bricks and off them
      const k = s.light; if (k > 0.05) for (const u of [0, 1.75]) more(sun, {u, y: 2.5 - 1.7 * k, v: 2.445}, [0.62, 1.1 * k + 0.25, 1], 0, 0, LOOK.glowSoft, 0.32 * Math.min(1, k * 1.6)); more(feet, {u: -3.72, y: 0.02, v: 1.3}, [5.4, 1, 2.7]) }
    else if (s.v === 'up') { const m = s.morning, lit = s.dark ? 0 : 1; mSky.color.copy(night).lerp(dawn, m * m); trestle.visible = s.jobs.some(j => j.id === 'rail' && j.own && j.state !== 'up')
      more(lamps, {u: -0.5, y: 2.75, v: 1.1}, 0.5, 0, 0, TOWN.lamp, 0.75 * lit); more(light, {u: 0.2, y: 0.03, v: 1.0}, [4.6, 1, 3.6], 0, 0, TOWN.lamp, 0.3 * lit); more(light, {u: 0.8, y: 0.032, v: 1.0}, [1.6, 1, 2.6], 0, 0, LOOK.glowSoft, 0.45 * m * m)
      dark.visible = s.dark; if (s.dark) { const c = f.cam, look = on ? on.at : c.look, k = 0.45, d = Math.hypot(look.u - c.at.u, look.y - c.at.y, look.v - c.at.v); dark.position.set(-(c.at.u + (look.u - c.at.u) * k), c.at.y + (look.y - c.at.y) * k, c.at.v + (look.v - c.at.v) * k); dark.lookAt(G.localToWorld(palm.set(-c.at.u, c.at.y, c.at.v))); const w = f.still ? 0 : 0.012 * Math.sin(T * 2.3); dark.position.x += w; dark.scale.setScalar(d * k * 3.6) }
      // whoever helped, and whoever heard that it opens
      if (s.crowd) for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1; person(i, side < 0 ? -1.9 - 0.55 * wob(i) - 0.3 * Math.floor(i / 4) : 2.85 + 0.4 * wob(i), 1.9 - 0.62 * Math.floor(i / 2), side < 0 ? -2.1 : 2.1, i % 3 === 0) }
      for (const a of folk.go) if (a) a.needsUpdate = true }
    else { water.visible = s.water > 0.004; water.position.y = 0.012 + deep; pail.visible = !!pail.userData.in
      const bucket = s.jobs.find(j => j.id === 'bucket')!; pail.position.set(-bucket.at.u, bucket.state === 'hand' ? bucket.at.y - 0.2 : Math.max(0, deep - 0.06), bucket.at.v); more(feet, {u: bucket.at.u, y: 0.024 + deep, v: bucket.at.v}, 0.5)
      more(lamps, {u: 0.9, y: 2.2, v: 0.6}, 0.42, 0, 0, TOWN.lamp, 0.85); more(light, {u: 0.9, y: 0.02 + deep, v: 0.9}, [4.4, 1, 3.6], 0, 0, TOWN.lamp, 0.3)
      for (let i = 0; i < 3; i++) more(sheets, {u: -1.6 + i * 1.5 + 0.1 * Math.sin(T * 0.5 + i * 2), y: 0.018 + deep, v: 0.35 + 0.75 * wob(i + 3)}, 1, i * 1.3 + 0.15 * Math.sin(T * 0.4 + i))
      let k = 0; const per = Math.floor(drops.instanceMatrix.count / 3)
      for (const j of s.jobs) { if (j.open <= 0) continue; const q = SPOT[j.id], over = j.id === 'panel'; if (!over) more(stains, {u: q.at.u, y: q.at.y - 0.3, v: 2.462}, [0.42, 0.95, 1], 0, 0, white, 1)
        for (let i = 0; i < Math.min(per, Math.ceil(per * 0.62 * j.open)); i++, k++) { const a = wob(k * 1.7 + 0.3), b = wob(k * 2.9 + 1.1), life = over ? 0.62 : 0.55 + 0.25 * b, t = ((T * (0.9 + 0.2 * a) + b * 7) % life + life) % life, side = (a - 0.5) * 1.5, y0 = over ? q.at.y - 0.02 : q.at.y, y = y0 + (over ? 0 : (0.7 * b - 0.1) * t) - 4.9 * t * t
          if (y > deep + 0.01) more(drops, over ? {u: q.at.u + (a - 0.5) * 0.8, y, v: q.at.v + (b - 0.5) * 0.44} : {u: q.at.u + side * t, y, v: q.at.v - 0.08 - (0.5 + 0.9 * b) * t}, 0.8 + 0.7 * a, 0, side * 0.5, LOOK.foilHi, 0.9) }
        if (s.water > 0.02 && !f.still) for (let i = 0; i < 2; i++) { const g = (T * 0.8 + i * 0.5 + q.at.u) % 1; more(rounds, {u: q.at.u, y: 0.02 + deep, v: q.at.v - (over ? 0 : 0.42)}, 0.2 + 0.9 * g, 0, 0, LOOK.foilHi, 0.4 * (1 - g)) } } }
    sent(...every)
  }
  /** the ring on the bolt, the handle out along the angle */
  function turnTo(m: THREE.Object3D, b: NonNullable<TurnScene['bolt']>, a: number) { const out = OUT * (b.way < 0 ? b.done : 1 - b.done) + 0.016; m.position.set(-b.at.u, b.at.y + (b.floor ? out : 0), b.at.v - (b.floor ? 0 : out)); m.rotation.set(b.floor ? Math.PI / 2 : 0, 0, a, 'YXZ') }

  return {group: G, need: ask, come: () => { ask(); return asked ?? Promise.resolve() }, draw,
    // the handle goes through his fist, wherever his arm really got to
    hold(f, grip) { const s = f.scene; if (s.k !== 'turn' || !s.bolt || !grip('hero', 'r', palm, way)) return
      G.updateWorldMatrix(true, false); G.worldToLocal(palm); const b = s.bolt, dx = palm.x + b.at.u, dy = b.floor ? palm.z - b.at.v : palm.y - b.at.y; if (Math.hypot(dx, dy) < 0.05 || Math.hypot(dx, dy) > 0.32) return
      turnTo(spanner, b, Math.atan2(-dy, -dx)) }}
}
