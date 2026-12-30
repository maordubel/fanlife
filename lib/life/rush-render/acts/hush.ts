/**
 * LIFE · the acts in the street — THE SILENCE, drawn (`lib/life/hood/acts3d/hush.ts`). Five small places dressed for two
 * people who do not speak: the kitchen at ten to six and at ten at night (one room, two hours), the dark behind the loose
 * board, the emptied terrace, the yard at the end of the light. The meter is in the picture: what he hides comes out as he
 * trembles (a ball, a slit of light, half a scarf), the edges of the glass close in as the silence grows. The faces do the
 * rest. Each place is made the first time it is asked for. No new light: the lamps are drawn, and one dark sheet dims a room.
 */
import * as THREE from 'three'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {passU, type HushScene, type HushV} from '@/lib/life/hood/acts3d/hush'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {loadProp, placeProp} from '../look/props'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Crowd, Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'
import {ballsFor} from '../look/balls'

type Set3 = {g: THREE.Group; draw(s: HushScene, f: ArenaFrame): void}
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const ramp = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const a3 = new THREE.Vector3(), x3 = new THREE.Vector3(), c3 = new THREE.Color()
/** a room's own paints: oil paint to the shoulder, lime above it, worn boards; nobody's colours */
const ROOM = {low: '#6d7f7a', high: '#b9ab98', floor: '#a89d91', top: '#9b9184', counter: '#7a5b3f', enamel: '#c9cdca', cloth: '#8f8579'} as const
/** the kitchen of his own flat as look/home.ts has it: lime all the way up, pale green cupboards, tiles in two tones. The set was a grey
 *  yard with paving stones, and he went from his lit room into it and back (played 29.12.2026) */
const FLAT = {low: '#cfc3ae', high: '#d6c8b0', top: '#cdc4b6', counter: '#93ad97', tile: ['#c4baab', '#aea496']} as const
/** the yard's paints and light, as the yard's own three games have them */
const YARD = {track: '#85807d', worn: '#78736f', pane: '#5b6d82', leaf: '#3f5a3c', bark: '#5b4a3a', cloth: '#6b7f8c', paper: '#c9bfae'}
const YARD_LIGHT = {track: 2, worn: 1.7, pave: 1.7, plaster: 1.3, paper: 1.2, brick: 1.4, concrete: 1.3, line: 1.3, club: 1.35, steel: 1.25, leaf: 1.35, wood: 1.3, awning: 1.3, pane: 1.9, glow: 2.2}
const TABLE = 0.745
/** her enamel, chipped, of no side's colour */
const POT = '#8b9a92'

export function drawHush(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, piece, built, glows, shades, gBox, gPlane, crowd, dress, pick} = bench
  const root = group('acts3d-hush')
  /* ─── shapes ─── */
  const say = (paint: string, as: Finish, hour: keyof typeof GAIN) => '#' + toned(c3, as, paint, GAIN[hour][as] ?? 1).getHexString()
  const shape = (g: THREE.BufferGeometry, x: number, y: number, z: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'room') => film.part(g.translate(x, y, z), say(paint, as, hour), as)
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, paint: string, as: Finish, hour?: keyof typeof GAIN) => shape(new THREE.BoxGeometry(w, h, d), x, y, z, paint, as, hour)
  const rod = (r: number, h: number, x: number, y: number, z: number, paint: string, as: Finish, hour?: keyof typeof GAIN, r2 = r, n = 14) => shape(new THREE.CylinderGeometry(r2, r, h, n), x, y, z, paint, as, hour)
  const lit = (g: THREE.BufferGeometry, color: string, name: string, parent: THREE.Object3D) => { const m = o.basic({color, transparent: false}); m.depthWrite = true; return mk(keep(g), m, name, parent) }
  /** half a scarf, hanging from its top: bars across, a torn edge below, his own club's two colours */
  const half = (hour: keyof typeof GAIN) => built(...Array.from({length: 7}, (_, i) => box(0.15, 0.06, 0.014, 0, -0.03 - i * 0.06, 0, i % 2 ? o.cB : o.cA, 'cloth', hour)), ...Array.from({length: 6}, (_, i) => box(0.017, 0.03 + 0.035 * wob(i + 3), 0.01, -0.062 + i * 0.025, -0.43 - 0.012 * wob(i), 0, i % 2 ? o.cA : o.cB, 'cloth', hour)))

  /* ─── what every place has: the dark at the edges, the breath behind the thing he looks at, the shade under them ─── */
  const rim = (() => { const N = 48, pos: number[] = [], cl: number[] = [], ix: number[] = []; for (const [r, a] of [[0.52, 0], [0.8, 0.45], [1.25, 0.92], [6, 1]] as const) for (let i = 0; i <= N; i++) { const q = (i / N) * Math.PI * 2; pos.push(Math.cos(q) * r * (r > 2 ? 1 : 0.62), Math.sin(q) * r, 0); cl.push(1, 1, 1, a) }
    for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const p = k * (N + 1) + i, q = p + N + 1; ix.push(p, p + 1, q, q, p + 1, q + 1) }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4)); g.setIndex(ix); return g })()
  const mEdge = film.guide({color: LOOK.night, vertexColors: true, depthTest: false, opacity: 0}), edge = mk(rim, mEdge, 'edges', root), mDim = film.guide({color: LOOK.night, depthTest: false, opacity: 0}), dim = mk(gPlane, mDim, 'dim', root)
  edge.renderOrder = 8; dim.renderOrder = 7; dim.scale.set(14, 8, 1)
  const mSoft = film.guide({map: o.soft, color: '#ffeadf', opacity: 0}), halo = mk(gPlane, mSoft, 'looked-at', root), under = shades(5, root, 'feet'), seen = new THREE.Vector3(); let warm = 0
  /** how dark the room is made for a moment (a lamp that goes, a fridge that dies) */
  let gloom = 0

  /* ─── the kitchen, both evenings ─── */
  const steamMap = film.guide({map: o.soft, color: '#e9e6df', opacity: 0.16})
  function shell(g: THREE.Group, hour: 'room' | 'night') {
    const day = hour === 'room', P = day ? {...ROOM, ...FLAT} : ROOM, wall = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => box(w, h, d, x, y, z, c, 'plaster', hour)
    const tiles = day ? Array.from({length: 13 * 17}, (_, i) => box(0.317, 0.1, 0.323, (i % 13 - 6) * 0.323, -0.05, -1.34 + ((i / 13) | 0) * 0.33, FLAT.tile[(i % 13 + ((i / 13) | 0)) % 2]!, 'plain', hour)) : [box(4.2, 0.1, 5.6, 0, -0.05, 1.3, P.floor, 'pave', hour)]
    const walls = mk(built(...tiles, wall(4.2, 1.2, 0.1, 0, 0.6, -1.45, P.low), wall(4.2, 1.5, 0.1, 0, 1.95, -1.45, P.high), ...[-1.95, 1.95].flatMap(x => [wall(0.1, 1.2, 5.6, x, 0.6, 1.3, P.low), wall(0.1, 1.5, 5.6, x, 1.95, 1.3, P.high)]), wall(4.2, 0.1, 5.6, 0, 2.72, 1.3, P.top)), film.stone, 'kitchen', g)
    // the counter along the back wall, the stove in it, a shelf of jars, the line of paint, the window's frame, the tap
    const jar = (x: number, h: number, c: string) => [rod(0.045, h, x, 1.62 + h / 2, -1.31, c, 'glass', hour, 0.045, 12), rod(0.047, 0.02, x, 1.63 + h, -1.31, TOWN.red, 'steel', hour, 0.047, 12)]
    const fixed = mk(built(box(2.1, 0.86, 0.55, -0.9, 0.43, -1.12, P.counter, 'door', hour), box(2.16, 0.04, 0.6, -0.9, 0.88, -1.11, TOWN.pave, 'concrete', hour), box(0.62, 0.9, 0.56, 0.5, 0.45, -1.11, ROOM.enamel, 'steel', hour), box(0.5, 0.36, 0.02, 0.5, 0.4, -0.82, TOWN.dark, 'pane', hour), rod(0.012, 0.44, 0.5, 0.66, -0.8, TOWN.steel, 'steel', hour), box(4.1, 0.025, 0.02, 0, 1.2, -1.39, TOWN.wood, 'wood', hour),
      box(0.9, 0.03, 0.2, -1.2, 1.605, -1.3, TOWN.wood, 'wood', hour), ...jar(-1.52, 0.13, '#8c6a4c'), ...jar(-1.38, 0.1, '#c9b79a'), ...jar(-1.24, 0.15, '#6d4a35'), ...jar(-1.08, 0.11, '#a7b0a0'),
      box(0.76, 0.05, 0.08, 1.2, 1.24, -1.38, TOWN.paper, 'door', hour), box(0.76, 0.05, 0.08, 1.2, 2.06, -1.38, TOWN.paper, 'door', hour), box(0.05, 0.82, 0.08, 0.84, 1.65, -1.38, TOWN.paper, 'door', hour), box(0.05, 0.82, 0.08, 1.56, 1.65, -1.38, TOWN.paper, 'door', hour), box(0.03, 0.82, 0.06, 1.2, 1.65, -1.38, TOWN.paper, 'door', hour),
      rod(0.014, 0.22, -0.7, 1.0, -1.32, TOWN.steel, 'steel', hour), box(0.022, 0.022, 0.16, -0.7, 1.11, -1.25, TOWN.steel, 'steel', hour)), film.paint, 'counter', g)
    // the table: its top is where hands rest
    const table = mk(built(box(1.3, 0.035, 0.68, 0, TABLE - 0.0175, 0.64, LOOK.tableLit, 'wood', hour), box(1.2, 0.07, 0.58, 0, TABLE - 0.07, 0.64, LOOK.table, 'wood', hour), ...[[-0.58, 0.36], [0.58, 0.36], [-0.58, 0.92], [0.58, 0.92]].map(([x, z]) => box(0.055, TABLE - 0.04, 0.055, x!, (TABLE - 0.04) / 2, z!, LOOK.table, 'wood', hour))), film.paint, 'table', g)
    film.contact([{x0: -1.95, x1: 0.15, z0: -1.4, z1: -0.85}, {x0: 0.19, x1: 0.81, z0: -1.4, z1: -0.83}, ...[[-0.58, 0.36], [0.58, 0.36], [-0.58, 0.92], [0.58, 0.92]].map(([x, z]) => ({x0: x! - 0.03, x1: x! + 0.03, z0: z! - 0.03, z1: z! + 0.03}))], 0.004, g)
    // the lamp over the table: the shade is above the glass, what it lays on the wood is not
    const bulb = glows(2, g, 'lamp')
    return {walls, fixed, table, bulb}
  }
  const chair = (g: THREE.Group, u: number, v: number, turn: number) => placeProp(g, 'chair-white', {x: -u, y: 0, z: v, turn, h: 0.92}, keep)

  function kitchen(): Set3 {
    const g = new THREE.Group(); root.add(g); const {bulb} = shell(g, 'room')
    // ten to six: the face, and three hands of which one is heard
    const at = new THREE.Vector3(-0.32, 1.62, -1.38), face = mk(built(shape(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 32).rotateX(Math.PI / 2), 0, 0, 0, TOWN.dark, 'dark'), shape(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 32).rotateX(Math.PI / 2), 0, 0, 0.003, TOWN.paper, 'paper'), ...Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2; return shape(new THREE.BoxGeometry(0.008, i % 3 ? 0.018 : 0.032, 0.004).rotateZ(-a), Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.025, TOWN.dark, 'dark') }),
      shape(new THREE.BoxGeometry(0.013, 0.075, 0.004).translate(0, 0.032, 0).rotateZ(-2.92), 0, 0, 0.028, TOWN.dark, 'dark'), shape(new THREE.BoxGeometry(0.009, 0.112, 0.004).translate(0, 0.05, 0).rotateZ(-5.24), 0, 0, 0.031, TOWN.dark, 'dark')), film.paint, 'clock', g), second = mk(built(shape(new THREE.BoxGeometry(0.004, 0.14, 0.003).translate(0, 0.045, 0), 0, 0, 0, TOWN.red, 'red')), film.paint, 'second-hand', g)
    face.position.copy(at); second.position.copy(at).add(a3.set(0, 0, 0.036))
    // the pot she stands over, and its lid; the bread that is half a loaf; her tin of thread; a string bag
    const pot = mk(built(rod(0.12, 0.15, 0.36, 0.985, -1.02, POT, 'steel'), box(0.05, 0.015, 0.02, 0.22, 1.03, -1.02, TOWN.dark, 'dark'), box(0.05, 0.015, 0.02, 0.5, 1.03, -1.02, TOWN.dark, 'dark')), film.paint, 'pot', g), lid = mk(built(rod(0.125, 0.018, 0, 0, 0, POT, 'steel', 'room', 0.118), shape(new THREE.SphereGeometry(0.018, 10, 8), 0, 0.022, 0, TOWN.dark, 'dark')), film.paint, 'lid', g)
    pot.receiveShadow = true
    const crust = new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI).rotateY(-Math.PI / 2).scale(1.5, 0.75, 0.95)
    mk(built(shape(crust, 0.16, TABLE + 0.07, 0.66, '#9a6238', 'cloth'), shape(new THREE.CircleGeometry(0.094, 20).rotateY(Math.PI / 2).scale(1, 0.75, 0.95), 0.159, TABLE + 0.07, 0.66, '#e0cba6', 'cloth'), box(0.42, 0.016, 0.24, 0.16, TABLE + 0.008, 0.66, TOWN.wood, 'wood'), ...Array.from({length: 7}, (_, i) => box(0.009, 0.005, 0.008, -0.02 + 0.1 * wob(i), TABLE + 0.004, 0.6 + 0.16 * wob(i + 9), '#c39a63', 'cloth')),
      rod(0.075, 0.05, 0.46, TABLE + 0.026, 0.52, LOOK.copper, 'steel'), rod(0.017, 0.045, 0.45, TABLE + 0.072, 0.51, TOWN.paper, 'cloth'), rod(0.017, 0.045, 0.495, TABLE + 0.072, 0.53, TOWN.dark, 'cloth')), film.paint, 'bread', g)
    const ball = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', g), steam = inst(gPlane, steamMap, 7, 'steam', g)
    // the knee: skin where the cloth is not, and the threads round it
    const knee = mk(built(shape(new THREE.CircleGeometry(0.026, 7).scale(1.15, 0.9, 1).rotateZ(0.3), 0, 0, 0.002, '#7e4a3b', 'cloth'), shape(new THREE.CircleGeometry(0.011, 6).scale(1.5, 0.8, 1), 0.004, -0.002, 0.004, '#8d5848', 'cloth'), ...Array.from({length: 9}, (_, i) => shape(new THREE.PlaneGeometry(0.0022, 0.012 + 0.012 * wob(i)).rotateZ(i * 0.7 + wob(i + 3)), 0.029 * Math.sin(i * 0.7), 0.023 * Math.cos(i * 0.7), 0.005, '#c9c4b8', 'cloth'))), film.paint, 'torn-knee', g)
    knee.position.set(-0.12, 0.36, 0.1); knee.castShadow = false; g.userData.knee = knee
    const sky = lit(new THREE.PlaneGeometry(0.72, 0.8).translate(1.2, 1.65, -1.395), '#c98a68', 'window', g); sky.castShadow = false
    const thread = mk(built(shape(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 5).translate(0, 0.5, 0), 0, 0, 0, TOWN.paper, 'cloth')), film.paint, 'thread', g)
    return {g, draw(s, f) {
      const T = f.still ? 0 : f.t, J = s.jolt, hop = J?.k === 'lid' && J.t < 1.3 ? Math.abs(Math.sin(J.t * 19)) * (1 - J.t / 1.3) : 0, simmer = f.still ? 0 : 0.004 * Math.max(0, Math.sin(T * 11)) * Math.max(0, Math.sin(T * 1.7))
      lid.position.set(0.36 + 0.02 * hop, 1.068 + simmer + 0.05 * hop, -1.02); lid.rotation.z = 0.05 + 0.22 * hop
      second.rotation.z = -Math.floor(f.t) * (Math.PI / 30); if (J?.k === 'lamp') gloom = Math.max(gloom, J.t < 0.12 || (J.t > 0.22 && J.t < 0.5) || (J.t > 0.6 && J.t < 0.68) ? 0.5 : 0)
      if (s.ball) { ball.geometry = o.ball.geometry; ball.material = o.ball.material; ball.position.set(-s.ball.u, s.ball.y, s.ball.v); ball.rotation.z = -s.ball.u / 0.11; ball.rotation.x = s.ball.v / 0.11; more(under, {...s.ball, y: 0.008}, 0.3) }
      clear(steam, bulb); for (let i = 0; i < 7; i++) { const k = f.still ? (i + 0.5) / 7 : (T * 0.22 + i / 7) % 1; more(steam, {u: -0.36 + 0.05 * Math.sin(i * 2 + k * 4), y: 1.1 + 0.62 * k, v: -1.0}, (0.1 + 0.28 * k) * Math.sin(Math.PI * k) * (1 + hop)) }
      more(bulb, {u: 0, y: 2.05, v: 0.3}, 0.7, 0, 0, TOWN.lamp, gloom > 0 ? 0 : 0.4); sent(steam, bulb)
      const sew = f.cast[0]?.pose.knees ? f.cast[0].pose.reachR : null; thread.visible = !!sew
      if (sew) { a3.set(knee.position.x, knee.position.y + 0.005, knee.position.z + 0.006); /* from the tear itself to her fingers */ x3.set(-sew.u, sew.y, sew.v).sub(a3); thread.position.copy(a3); thread.scale.set(1, x3.length(), 1); thread.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, x3.normalize()) }
    }}
  }

  function supper(): Set3 {
    const g = new THREE.Group(); root.add(g); const {bulb} = shell(g, 'night')
    chair(g, -0.3, -0.06, 0); chair(g, 0.86, 0.62, -1.9)
    // the fridge stands open: her lamp tonight. Its light dies when it shudders
    mk(built(box(0.62, 1.55, 0.05, -1.42, 0.8, -1.36, ROOM.enamel, 'steel', 'night'), box(0.04, 1.55, 0.55, -1.71, 0.8, -1.1, ROOM.enamel, 'steel', 'night'), box(0.04, 1.55, 0.55, -1.13, 0.8, -1.1, ROOM.enamel, 'steel', 'night'), box(0.62, 0.04, 0.55, -1.42, 1.58, -1.1, ROOM.enamel, 'steel', 'night'), box(0.05, 1.5, 0.56, -1.09, 0.8, -0.56, ROOM.enamel, 'steel', 'night')), film.paint, 'fridge', g)
    const inside = lit(new THREE.PlaneGeometry(0.54, 1.46).translate(-1.42, 0.8, -1.33), '#dfe9ea', 'fridge-light', g), shelves = mk(built(...[0.45, 0.8, 1.15].map(y => box(0.54, 0.015, 0.4, -1.42, y, -1.12, TOWN.steel, 'steel', 'night')), rod(0.04, 0.24, -1.56, 0.93, -1.12, TOWN.paper, 'glass', 'night'), rod(0.07, 0.1, -1.36, 0.51, -1.1, POT, 'steel', 'night'), box(0.2, 0.09, 0.16, -1.38, 1.2, -1.1, '#8f9c98', 'plain', 'night')), film.paint, 'fridge-shelves', g); inside.castShadow = shelves.castShadow = false
    const glass = glows(3, g, 'cold-light'), sky = lit(new THREE.PlaneGeometry(0.72, 0.8).translate(1.2, 1.65, -1.395), '#18202c', 'window', g); sky.castShadow = false
    // a cloth is laid for a guest, and it hangs well below the edge: nobody who sits here is seen under the table
    mk(built(box(1.36, 0.003, 0.74, 0, TABLE + 0.0015, 0.64, TOWN.paper, 'cloth', 'night'), ...Array.from({length: 17}, (_, i) => box(0.081, 0.5 + 0.012 * wob(i), 0.012, -0.64 + i * 0.08, TABLE - 0.25, 1.01 + (i % 2 ? 0.006 : 0), TOWN.paper, 'cloth', 'night')), ...[-0.68, 0.68].map(x => box(0.01, 0.5, 0.74, x, TABLE - 0.25, 0.64, TOWN.paper, 'cloth', 'night')),
      // the good one: two woven lines near the hem
      ...[[0.36, 0.035], [0.42, 0.012]].map(([y, h]) => box(1.37, h!, 0.022, 0, TABLE - y!, 1.013, o.cA, 'cloth', 'night'))), film.paint, 'cloth', g)
    const hers = mk(half('night'), film.paint, 'half-hers', g), his = mk(half('night'), film.paint, 'half-his', g); hers.rotation.set(-Math.PI / 2, 0, 0.42); hers.position.set(0.125, TABLE + 0.012, 0.52); hers.scale.set(0.9, 0.78, 1)
    const plate = mk(built(rod(0.085, 0.012, 0, 0.006, 0, TOWN.paper, 'line', 'night', 0.12, 28), rod(0.118, 0.008, 0, 0.015, 0, TOWN.paper, 'line', 'night', 0.124, 28), shape(new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), 0, 0.018, 0, '#e2ddcf', 'plaster', 'night'), ...Array.from({length: 9}, (_, i) => box(0.014, 0.008, 0.012, 0.045 * Math.sin(i * 2.4), 0.056 - 0.012 * (i % 3), 0.045 * Math.cos(i * 2.4), i % 2 ? '#9a5a35' : '#5d7a4c', 'plain', 'night')), box(0.012, 0.004, 0.17, 0.17, 0.004, 0, TOWN.steel, 'steel', 'night')), film.paint, 'plate', g)
    // the guest's own plate, empty, at the end where the chair is pushed out
    mk(built(rod(0.085, 0.012, -0.48, TABLE + 0.007, 0.62, TOWN.paper, 'line', 'night', 0.12, 28), rod(0.028, 0.09, -0.46, TABLE + 0.045, 0.42, '#9fb6c7', 'glass', 'night', 0.032, 14), box(0.012, 0.004, 0.16, -0.48, TABLE + 0.018, 0.62, TOWN.steel, 'steel', 'night')), film.paint, 'guest', g)
    const drop = mk(built(shape(new THREE.SphereGeometry(0.009, 8, 6), 0, 0, 0, '#dfe9ea', 'water', 'night')), film.paint, 'drop', g)
    return {g, draw(s, f) {
      const J = s.jolt, L = s.open; (inside.material as THREE.MeshBasicMaterial).color.set('#dfe9ea').multiplyScalar(0.12 + 0.88 * L); if (J?.k === 'fridge') gloom = Math.max(gloom, 0.42 * (1 - L))
      clear(glass, bulb); more(glass, {u: 1.42, y: 0.95, v: -0.9}, [1.5, 2.3, 1], 0, 0, '#cfe0e6', 0.4 * L); more(glass, {u: 1.0, y: 0.7, v: -0.4}, [2.6, 2.4, 1], 0, 0, '#a9c0cc', 0.12 * L); more(bulb, {u: 0, y: 2.05, v: 0.3}, 0.5, 0, 0, TOWN.glow, 0.16); sent(glass, bulb)
      const p = s.plate; plate.position.set(-p.u, TABLE, p.v)
      const fall = J?.k === 'drip' ? (J.t % 0.7) / 0.7 : (f.t % 5) / 0.6; drop.visible = fall < 1 && !f.still; drop.position.set(-0.7, 1.09 - 0.2 * fall * fall, -1.17)
      // his half: at his coat it comes out as he shakes, down to nearly all of it; and then on the table, beside hers
      const h = f.hero.at, k = ramp(0, 1, s.laid), hem = 0.2 + 0.72 * Math.min(1, s.show) + 0.02 * Math.sin(f.t * 30) * s.trem, pull = s.end === 'scarf-seen' ? ramp(1, 2.6, s.pt) : 0, on = Math.max(k, pull)
      his.position.set(THREE.MathUtils.lerp(-h.u - 0.15, -0.035, on), THREE.MathUtils.lerp(0.9, TABLE + 0.014, on) + 0.12 * Math.sin(Math.PI * on), THREE.MathUtils.lerp(h.v + 0.2, 0.53, on)); his.rotation.set(-Math.PI / 2 * on, 0, THREE.MathUtils.lerp(0.06 + 0.05 * Math.sin(f.t * 1.3) * (f.still ? 0 : 1), 0.42, on)); his.scale.set(THREE.MathUtils.lerp(0.62, 0.9, on), THREE.MathUtils.lerp(hem * 0.78, 0.78, on), 1); fist = on < 0.02 ? his : null
    }}
  }

  /* ─── behind the loose board ─── */
  const TIN = new THREE.Vector3(-0.02, 0, 0.58)
  function board(): Set3 {
    const g = new THREE.Group(); root.add(g); const plank = '#6a5140', old = '#54433a', W = 0.17
    const boards: THREE.BufferGeometry[] = []; for (let i = -9; i <= 9; i++) { const x = i * 0.186; if (x < -0.05 && x > -0.62) continue; boards.push(box(W, 2.1, 0.03, x, 1.02 + 0.02 * wob(i), -0.72, wob(i * 3) > 0.5 ? plank : old, 'wood', 'evening')) }
    // the stand over them, seen from below: treads, the light between them, the beams that carry it
    const tread = (i: number) => ({y: 1.98 - i * 0.085, z: -0.66 + i * 0.29}); for (let i = 0; i < 9; i++) { const t = tread(i); boards.push(box(4, 0.045, 0.25, 0, t.y, t.z, i % 2 ? plank : old, 'wood', 'evening')) }
    for (const x of [-1.02, 1.02]) boards.push(shape(new THREE.BoxGeometry(0.1, 0.13, 2.9).rotateX(0.286), x, 1.5, 0.55, old, 'bark', 'evening'), box(0.12, 1.6, 0.12, x, 0.8, 0.4, old, 'bark', 'evening'))
    mk(built(box(4.4, 0.08, 4.6, 0, -0.04, 1.5, '#5d554c', 'track', 'evening'), box(0.1, 2.4, 4.6, -1.75, 1.2, 1.5, '#7d766b', 'concrete', 'evening'), box(0.1, 2.4, 4.6, 1.75, 1.2, 1.5, '#7d766b', 'concrete', 'evening'), box(8, 0.06, 3.4, 0, -0.03, -2.4, TOWN.pave, 'pave', 'evening'), ...[[-2.4, 1.7, 1.5], [-0.9, 1.1, 1.3], [0.5, 1.45, 1.4], [2.2, 0.95, 1.9]].map(([x, h, w]) => box(w!, h!, 0.1, x!, h! / 2, -3.3, '#4d342d', 'plaster', 'evening'))), film.stone, 'under-stand', g); mk(built(...boards), film.paint, 'boards', g)
    // the world out there is one warm wall of light, as the dark sees it
    const out = lit(new THREE.PlaneGeometry(9, 4).translate(0, 1.6, -3.4), '#a5674a', 'outside', g), slits = lit((() => { const all = Array.from({length: 8}, (_, i) => { const t = tread(i); return new THREE.PlaneGeometry(4, 0.05).rotateX(Math.PI / 2).translate(0, t.y + 0.03, t.z + 0.145) }); const n = all.map(x => x.toNonIndexed()), a = new Float32Array(n.reduce((k, x) => k + x.getAttribute('position').array.length, 0)); let at = 0; for (const x of n) { a.set(x.getAttribute('position').array, at); at += x.getAttribute('position').array.length; x.dispose() } all.forEach(x => x.dispose()); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); return q })(), '#c98a62', 'slits', g); out.castShadow = slits.castShadow = false
    const pivot = new THREE.Group(); pivot.position.set(-0.6, 1.98, -0.69); g.add(pivot); mk(built(...[0, 1, 2].map(i => box(W + 0.008, 1.96, 0.03, 0.09 + i * 0.186, -0.99, 0, i === 1 ? old : plank, 'wood', 'evening')), box(0.54, 0.09, 0.03, 0.27, -0.5, 0.03, old, 'wood', 'evening')), film.paint, 'loose-board', pivot)
    // an old football, its white gone the brown of tea, and the tin
    const tan = keep((o.ball.material as THREE.MeshStandardMaterial).clone()); ballsFor(keep, lite).dress(tan, 'classic'); tan.color.set('#b98a5c')
    const ball = mk(o.ball.geometry, tan, 'old-ball', g); ball.scale.setScalar(1.18)
    const tin = new THREE.Group(); tin.position.copy(TIN); g.add(tin); mk(built(box(0.24, 0.006, 0.15, 0, 0.006, 0, '#77807c', 'steel', 'evening'), box(0.24, 0.07, 0.006, 0, 0.038, 0.075, '#4d6470', 'steel', 'evening'), box(0.24, 0.07, 0.006, 0, 0.038, -0.075, '#4d6470', 'steel', 'evening'), box(0.006, 0.07, 0.15, -0.12, 0.038, 0, '#4d6470', 'steel', 'evening'), box(0.006, 0.07, 0.15, 0.12, 0.038, 0, '#4d6470', 'steel', 'evening'),
      shape(new THREE.BoxGeometry(0.1, 0.002, 0.045).rotateY(0.3), -0.045, 0.045, 0.02, TOWN.paper, 'paper', 'evening'), shape(new THREE.BoxGeometry(0.1, 0.002, 0.045).rotateY(-0.2), -0.03, 0.049, -0.02, o.cA, 'paper', 'evening'), shape(new THREE.BoxGeometry(0.075, 0.002, 0.095).rotateY(0.12), 0.055, 0.047, -0.01, '#b9aa92', 'paper', 'evening'), shape(new THREE.BoxGeometry(0.06, 0.0022, 0.07).rotateY(0.12), 0.055, 0.0484, -0.012, '#6d6257', 'paper', 'evening'), shape(new THREE.SphereGeometry(0.014, 12, 10), 0.08, 0.06, 0.05, '#7fa8b5', 'glass', 'evening')), film.paint, 'tin', tin)
    const lid = mk(built(box(0.25, 0.02, 0.16, 0, 0.005, 0.08, '#4d6470', 'steel', 'evening'), box(0.12, 0.002, 0.08, 0, 0.0165, 0.08, '#8fa3a8', 'steel', 'evening')), film.paint, 'tin-lid', tin); lid.position.set(0, 0.074, -0.08)
    const soles = inst(gBox, o.basic({color: LOOK.room, transparent: false}), 24, 'soles', g), beam = glows(2, g, 'torch'), coin = mk(built(rod(0.014, 0.004, 0, 0, 0, '#a9adb0', 'steel', 'evening')), film.paint, 'coin', g)
    return {g, draw(s, f) {
      const J = s.jolt; pivot.rotation.z = -1.25 * s.open + (s.trem > 0.02 ? 0.004 * Math.sin(f.t * 40) * s.trem : 0); if (s.ball) { ball.position.set(-s.ball.u, s.ball.y, s.ball.v); ball.rotation.set(0.4, 0.7, 0.2) }
      more(under, {u: 0.04, y: 0.006, v: 0.34}, 0.34); more(under, {u: 0.02, y: 0.007, v: 0.58}, [0.36, 1, 0.26])
      // whoever walks up there takes the light from the slits, two feet at a time
      clear(soles, beam); if (s.pass !== null) for (let m = 0; m < 3; m++) { const u = passU(s.pass) + (m - 1) * 0.34, row = 1 + m * 2; for (const side of [0, 1]) { const t = tread(row + side), lift = f.still ? 0 : Math.max(0, Math.sin(f.t * 6.8 + side * Math.PI + m)); more(soles, {u: u + (side ? 0.07 : -0.07), y: t.y + 0.05 + 0.02 * lift, v: t.z + 0.145}, [0.3, 0.014, 0.12]) } }
      if (J?.k === 'torch' && J.t < 1.6) { const k = J.t / 1.6, a = Math.sin(Math.PI * k); more(beam, {u: 0.9 - 1.8 * k, y: 1.2, v: -0.62}, [0.5, 2.2, 1], 0, 0.12, '#e8f0f4', 0.75 * a); more(beam, {u: 0.8 - 1.6 * k, y: 0.9, v: 0.3}, [0.34, 1.6, 1], 0, 0.12, '#cfdde4', 0.2 * a) }
      const t = J?.k === 'coin' ? J.t : -1, d = t - 0.55; coin.visible = t >= 0; coin.position.set(-0.16 - 0.22 * Math.min(1.2, Math.max(0, d)), t < 0.55 ? 1.7 - 5.6 * t * t : 0.016 + 0.12 * Math.abs(Math.sin(d * 9)) * Math.max(0, 1 - d * 1.4), 0.5); coin.rotation.set(d < 1.2 ? Math.PI / 2 : 0, t * 9, 0); sent(soles, beam)
      lid.rotation.x = -1.95 * (s.end === 'board-silent' ? ramp(1.4, 2.3, s.pt) : 0)
      if (s.end === 'board-gap' && s.pt > 2.4) for (let i = 0; i < 2; i++) pivot.rotation.z += 0.01 * Math.sin(f.t * 50 + i)
    }}
  }

  /* ─── after the whistle: a terrace with nobody on it ─── */
  let few: Crowd | null = null
  function terrace(): Set3 {
    const g = new THREE.Group(); root.add(g), few = crowd(g, 8, {step: true}); const men = few
    const rows = Array.from({length: 7}, (_, i) => box(30, 0.34 * (i + 1), 0.82, 0, 0.17 * (i + 1), -0.95 - 0.8 * i, i % 2 ? '#a39e94' : '#a8a298', 'concrete', 'evening')), lips = Array.from({length: 7}, (_, i) => box(30, 0.03, 0.06, 0, 0.34 * (i + 1) + 0.004, -0.57 - 0.8 * i, '#c5bfb3', 'concrete', 'evening'))
    mk(built(box(30, 0.9, 2.7, 0, -0.45, 0.8, '#a39e94', 'concrete', 'evening'), ...rows, ...lips, box(30, 1.1, 0.3, 0, 2.6, -6.7, TOWN.plaster, 'plaster', 'evening'), box(30, 0.34, 0.16, 0, 0.17, 2.1, '#8d8981', 'concrete', 'evening'), ...Array.from({length: 7}, (_, i) => box(34, 0.55 * (i + 1), 0.95, 0, -0.75 + 0.275 * (i + 1), 27 + i * 0.95, i % 2 ? '#9a958b' : '#918c83', 'concrete', 'evening'))), film.stone, 'terrace', g)
    const bar = (x: number, z: number, y: number) => [rod(0.026, 1, x - 0.8, y + 0.5, z, TOWN.steel, 'steel', 'evening'), rod(0.026, 1, x + 0.8, y + 0.5, z, TOWN.steel, 'steel', 'evening'), shape(new THREE.CylinderGeometry(0.03, 0.03, 1.66, 10).rotateZ(Math.PI / 2), x, y + 1, z, TOWN.steel, 'steel', 'evening')], post = '#e4e1d8'
    mk(built(...bar(-1.9, -1.35, 0.68), ...bar(1.8, -2.15, 1.02), ...bar(-2.8, -3.75, 1.7), ...bar(3.6, -1.35, 0.68), ...bar(-4, -2.95, 1.36), rod(0.06, 2.4, -3.6, 0.45, 13, post, 'line', 'evening'), rod(0.06, 2.4, 3.6, 0.45, 13, post, 'line', 'evening'), shape(new THREE.CylinderGeometry(0.06, 0.06, 7.3, 8).rotateZ(Math.PI / 2), 0, 1.65, 13, post, 'line', 'evening'), ...[-1, 1].flatMap(k => [rod(0.09, 8, k * 1.42, 0.3, -9.6, TOWN.steel, 'steel', 'evening', 0.06, 8), box(1.05, 0.5, 0.14, k * 1.42, 4.3, -9.5, '#4b5258', 'dark', 'evening')])), film.paint, 'rails', g)
    const grass = film.ground('grass', g, {hour: 'evening'}); grass.mesh.position.y = -0.76
    const lamps = glows(14, g, 'floodlights'), bits = inst(gBox, film.paint, 26, 'left-behind', g, true); bits.geometry = built(box(0.12, 0.004, 0.09, 0, 0.002, 0, TOWN.paper, 'paper', 'evening')); bits.castShadow = false
    const cup = mk(built(shape(new THREE.CylinderGeometry(0.036, 0.026, 0.1, 14, 1, true), 0, 0, 0, TOWN.paper, 'paper', 'evening'), rod(0.026, 0.004, 0, -0.048, 0, TOWN.paper, 'paper', 'evening')), film.cloth, 'cup', g), scarf = mk(half('evening'), film.paint, 'scarf', g); scarf.scale.set(0.82, 0.95, 1)
    clear(bits); for (let i = 0; i < 26; i++) { const r = i % 7; more(bits, {u: 4.4 * (wob(i) - 0.5) * (1 + 0.3 * r), y: 0.34 * (r + 1) + 0.006, v: -0.8 - 0.8 * r - 0.3 * wob(i + 5)}, 0.7 + 0.6 * wob(i + 2), wob(i * 3) * 6, 0, i % 4 === 0 ? o.cA : '#ffffff', 1) } sent(bits)
    scarf.userData.held = true
    return {g, draw(s, f) {
      const J = s.jolt, off = J?.k === 'lights' ? J.t : -1; clear(lamps, ...men.step)
      for (const k of [0, 1]) for (let i = 0; i < 6; i++) { const on = off < 0 || off < 0.12 + 0.62 * k + 0.07 * i ? 1 : 0; more(lamps, {u: (k ? -1 : 1) * 1.42 + (i % 3 - 1) * 0.32, y: 4.19 + 0.23 * Math.floor(i / 3), v: -9.38}, 0.62, 0, 0, TOWN.lamp, 0.62 * on) }
      if (off >= 0) gloom = Math.max(gloom, 0.2 * ramp(0.1, 1.1, off))
      // the last of them go up and out, and nobody comes; the longer he is quiet, the fewer
      const n = Math.round(7 * (1 - 0.85 * s.held)); for (let i = 0; i < n; i++) { const w = i % 4, im = men.step[w]; if (!im?.userData.in) continue; const side = i % 2 ? 1 : -1, r = 2 + (i % 4), t = f.still ? 6 : f.t, u = side * (1.3 + 0.75 * i * 0.6 + 0.11 * t), k = more(im, {u, y: 0.34 * (r + 1), v: -0.98 - 0.8 * r}, 0.98, side > 0 ? -Math.PI / 2 - 0.4 : Math.PI / 2 + 0.4, 0, pick(i * 5 + 2), 0.95); if (k >= 0) men.go[w]?.setX(k, (t * 0.5 + wob(i)) % 1) }
      sent(lamps, ...men.step.filter(m => m.userData.in)); for (const x of men.go) if (x) x.needsUpdate = true
      const t = J?.k === 'cup' ? Math.min(1.6, J.t) : f.still ? 0 : 0.06 * Math.sin(f.t * 0.9); cup.position.set(0.95 - 1.15 * t, 0.378 + (J?.k === 'cup' && J.t < 1.6 ? 0.07 * Math.abs(Math.sin(t * 7)) : 0), -0.72); cup.rotation.set(Math.PI / 2, 0, 9 * t)
      // where his hand is; the street's own hands put it right in `hold`
      const h = f.hero.pose.reachR, drop = s.end === 'dad-seen' ? s.pt : -1
      if (drop >= 0) { const k = ramp(0, 0.7, drop); scarf.position.set(-0.38, THREE.MathUtils.lerp(0.62, 0.02, k), THREE.MathUtils.lerp(0.22, 0.16, k)); scarf.rotation.set(-Math.PI / 2 * k, 0, 0.5 * k) } else if (h) { scarf.position.set(-h.u, h.y + 0.02, h.v + 0.03); scarf.rotation.set(0.04, 0, 0.08 * Math.sin(f.t * 1.2) * (f.still ? 0 : 1) + 0.12 * s.trem * Math.sin(f.t * 31)) }
      scarf.userData.held = drop < 0
      held = scarf
    }}
  }

  /* ─── the yard, the last of the light ─── */
  const yard = new THREE.Mesh()
  function schoolyard(): Set3 {
    const g = new THREE.Group(); root.add(g); yard.name = 'acts3d-yard'; yard.material = film.stone; yard.receiveShadow = true; yard.rotation.y = Math.PI; yard.position.z = -2.2; if (!yard.userData.in) { yard.geometry = gBox; yard.visible = false } /* (it may have come before the first time it is drawn) */ g.add(yard)
    // two bags for a goal, thrown down where the bell found them
    const bag = (x: number, c: string, t: number) => [shape(new THREE.SphereGeometry(0.2, 18, 12).scale(1, 1.05, 0.62).rotateZ(t), x, 0.2, -1.78, c, 'cloth', 'day'), shape(new THREE.SphereGeometry(0.13, 14, 10).scale(1, 0.8, 0.5).rotateZ(t), x + 0.02, 0.14, -1.66, c, 'awning', 'day'), shape(new THREE.TorusGeometry(0.05, 0.01, 6, 16), x - 0.02, 0.42, -1.78, TOWN.dark, 'cloth', 'day')]
    mk(built(...bag(0.86, '#5f7482', 0.16), ...bag(-0.92, '#7a4b40', -0.12)), film.paint, 'bags', g)
    const ball = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', g), leaves = inst(gBox, film.cloth, 9, 'leaves', g); leaves.geometry = built(shape(new THREE.CircleGeometry(0.035, 7).scale(0.6, 1, 1).rotateX(-Math.PI / 2), 0, 0, 0, '#9a6a45', 'leaf', 'day'))
    // a rubber band, wound twice, worn too long
    const band = mk(built(shape(new THREE.TorusGeometry(0.029, 0.0042, 7, 22), 0, 0, 0, TOWN.red, 'red', 'day'), shape(new THREE.TorusGeometry(0.0285, 0.0036, 7, 22).rotateX(0.16), 0, 0, 0.009, TOWN.red, 'red', 'day')), film.paint, 'band', g); band.castShadow = false
    return {g, draw(s, f) {
      yard.visible = !!yard.userData.in; if (s.ball) { ball.geometry = o.ball.geometry; ball.material = o.ball.material; ball.position.set(-s.ball.u, s.ball.y, s.ball.v); ball.rotation.set(s.ball.v / 0.11, 0, s.ball.u / 0.11); more(under, {u: s.ball.u, y: 0.026, v: s.ball.v}, Math.max(0.12, 0.32 - 0.16 * s.ball.y)) }
      const J = s.jolt, t = J?.k === 'wind' ? J.t : -1; clear(leaves); for (let i = 0; i < 9; i++) { const k = t < 0 ? 0 : Math.min(1, t / (1.1 + 0.6 * wob(i))), u = 1.6 * (wob(i) - 0.5) + 0.7 - 2.4 * ramp(0, 1, k); more(leaves, {u, y: 0.03 + (0.25 + 0.4 * wob(i + 4)) * Math.sin(Math.PI * k), v: -1.5 + 2 * wob(i + 8)}, 1, k * 7 + i, k * 5) } sent(leaves)
      wrist = band
    }}
  }
  let fist: THREE.Mesh | null = null, held: THREE.Mesh | null = null, wrist: THREE.Mesh | null = null

  /* ─── one of the five at a time ─── */
  const MAKE: Record<HushV, () => Set3> = {kitchen, board, dad: terrace, ofir: schoolyard, scarf: supper}, sets: Partial<Record<HushV, Set3>> = {}
  let asked: Promise<unknown> | null = null, peopled: Promise<unknown> | null = null
  const all = Object.keys(MAKE) as HushV[]
  return {
    group: root,
    need() { asked ??= Promise.all([loadProp('chair-white'), piece('yard', yard, {...TOWN, ...YARD}, YARD_LIGHT).then(ok => { if (!ok) asked = null })]) },
    come: () => asked ?? Promise.resolve(),
    draw(f) {
      const s = f.scene; if (s.k !== 'hush') return
      const set = (sets[s.v] ??= MAKE[s.v]()); for (const v of all) { const x = sets[v]; if (x) x.g.visible = v === s.v }
      if (few && !peopled) peopled = dress(few)
      clear(under); gloom = 0; held = wrist = fist = null
      for (const a of [f.hero, ...f.cast]) more(under, {u: a.at.u, y: s.v === 'ofir' ? 0.024 : 0.006, v: a.at.v}, a.at.y < 0 || s.v === 'board' ? 0.72 : 0.62)
      set.draw(s, f); sent(under)
      const play = s.phase === 'hold' ? 1 : Math.max(0, 1 - s.pt), shut = 0.72 * s.held * play; mEdge.opacity = shut; edge.visible = shut > 0.01; edge.position.set(-f.cam.at.u * 0.5, (f.cam.at.y + f.cam.look.y) / 2, 1.5); edge.scale.setScalar(0.78 - 0.12 * s.held)
      mDim.opacity = gloom; dim.visible = gloom > 0.01; dim.position.set(0, 1.1, 1.45)
      // not a mark: only as if there were a little more air behind the thing he looks at
      warm += ((s.look ? 0.26 : 0) - warm) * 0.1; if (s.look) behind(s.look); halo.visible = warm > 0.01; mSoft.opacity = warm
    },
    hold(f, grip: Grip) {
      const s = f.scene; if (s.k !== 'hush') return
      if (held?.userData.held && grip('hero', 'r', a3, x3)) { held.parent!.worldToLocal(a3); held.position.set(a3.x, a3.y + 0.02, a3.z + 0.012) }
      if (fist && grip('hero', 'r', a3, x3)) { fist.parent!.worldToLocal(a3); fist.position.set(a3.x, a3.y + 0.025, a3.z) }
      // the tear is on his own knee, the one nearer to her (it hung in the air beside the leg of a taller boy, 26.12.2026)
      const torn = s.v === 'kitchen' ? sets.kitchen?.g.userData.knee as THREE.Object3D | undefined : undefined
      if (torn && grip('hero', 'kl', a3, x3)) { torn.parent!.worldToLocal(a3); torn.position.copy(a3); torn.lookAt(torn.getWorldPosition(new THREE.Vector3()).add(x3)) }
      if (wrist) { wrist.visible = grip('mate', 'wr', a3, x3); if (wrist.visible) { x3.add(a3); wrist.position.copy(wrist.parent!.worldToLocal(a3)); wrist.lookAt(x3) } }
    },
  }
  function behind(p: L3) { const near = p.v > 0.2 ? 0.12 : 0.16; seen.set(-p.u, p.y, p.v - near); if (warm < 0.03) halo.position.copy(seen); else halo.position.lerp(seen, 0.16); halo.scale.setScalar(p.y > 0.8 && p.v < 0.2 ? 0.62 : 0.5) }
}
