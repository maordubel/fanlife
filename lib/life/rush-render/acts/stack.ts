/**
 * LIFE · the acts in the street — YOU SAY WHEN, drawn (`lib/life/hood/acts3d/stack.ts`). Two fronts, each built when it is first
 * asked for: the kiosk from the pavement, with the shirt he is working for in its window, and for everybody else a yard's wall
 * and its roller door. What is looked at is one line: the foot of the crate in the air over the edge of the one that stands.
 * So the crates are wall on wall, one print, and the dark one throws on the tower comes together as it comes down.
 * The crate is our own (Leah); its bottles are most of its weight, and are drawn only on the tower and in the air.
 */
import * as THREE from 'three'
import {CRATE, PILE, TOWER, WINDOW, type StackScene} from '@/lib/life/hood/acts3d/stack'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {transistor} from '../handThing'
import {radioPrint} from '../human/print'
import {oneInk} from '../look/oneInk'
import {pin, pinUp} from '../look/housePrint'
import {loadProp} from '../look/props'
import {GAIN, toned, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'

const KIOSK = {lime: '#b5a79b', low: '#8b8178', board: '#5d7370', frame: '#48605d', inside: '#aab0ad', top: '#8b7f77', edge: '#767d84', dark: '#343b42', rail: '#7a6152'} as const
const YARD = {lime: '#a69c93', low: '#837a72', door: '#6f7a80', slat: '#7d888e', frame: '#565f65', pipe: '#7b6f66', step: '#9a958c'} as const
const WARES = ['#7a3b34', '#3b4a62', '#d2ccc6', '#5a6b5c', '#7d5648', '#9aa3ad', '#6a4a5c', '#bcb6b0', '#2f3540'] as const
/** the wall, its face to the street, and the holes in the kiosk's: from edge to edge */
const FRONT = WINDOW.v, HIGH = 4.4, WIDE = 8.6, PANE = {u0: WINDOW.u - 0.46, u1: WINDOW.u + 0.46, y0: 1.24, y1: 2.32} as const, HATCH = {u0: 0.12, u1: 1.72, y0: 1.02, y1: 2.12} as const
/** a crate's own size, and how far the last bottles stand out of theirs */
const GLASS_UP = 0.05
const c3 = new THREE.Color(), wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }

export function drawStack(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, shades} = bench
  const G = group('acts3d-stack'), kiosk = new THREE.Group(), yard = new THREE.Group(); kiosk.name = 'the-kiosk'; yard.name = 'the-yard'; G.add(kiosk, yard); kiosk.visible = yard.visible = false
  /** the club's colour a shade down: in the afternoon sun a bright red turns orange, and a dark one comes out red */
  const DEEP = '#' + new THREE.Color(o.strong).multiplyScalar(0.58).getHexString()
  const say = (paint: string, as: Finish, hour: keyof typeof GAIN) => '#' + toned(c3, as, paint, GAIN[hour][as] ?? 1).getHexString()
  /** a box from edge to edge: u0 … u1, y0 … y1, v0 … v1 */
  const slab = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'day') => part(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate(-(u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), say(paint, as, hour), as)
  film.ground('slabs', G, {hour: 'day'})

  /* ─── the kiosk, from the pavement ─── */
  let roll: THREE.Mesh | null = null
  function openKiosk(): void {
    const F = FRONT, B = F + 0.2, P = PANE, H = HATCH, wall = (u0: number, u1: number, y0: number, y1: number) => slab(u0, u1, y0, y1, F, B, KIOSK.lime, 'plaster')
    // the wall with its two holes, the boards under them, and what is inside each: a pale box behind the shirt, a dark shop behind the counter
    mk(built(wall(-WIDE, P.u0, 0, HIGH), wall(P.u1, H.u0, 0, HIGH), wall(H.u1, WIDE, 0, HIGH), wall(P.u0, P.u1, 0, P.y0), wall(P.u0, P.u1, P.y1, HIGH), wall(H.u0, H.u1, 0, H.y0), wall(H.u0, H.u1, H.y1, HIGH),
      slab(-WIDE, -1.42, 0, 0.8, F - 0.014, F, KIOSK.low, 'plaster'), slab(2.06, WIDE, 0, 0.8, F - 0.014, F, KIOSK.low, 'plaster'), slab(-WIDE, WIDE, 0, 0.1, F - 0.05, F, '#8f8a82', 'concrete'),
      slab(P.u0 - 0.04, P.u1 + 0.04, P.y0 - 0.04, P.y1 + 0.04, F + 0.42, F + 0.46, KIOSK.inside, 'plaster', 'room'), slab(P.u0 - 0.04, P.u0, P.y0, P.y1, B, F + 0.44, KIOSK.inside, 'plaster', 'room'), slab(P.u1, P.u1 + 0.04, P.y0, P.y1, B, F + 0.44, KIOSK.inside, 'plaster', 'room'), slab(P.u0, P.u1, P.y1, P.y1 + 0.04, B, F + 0.44, KIOSK.inside, 'plaster', 'room'), slab(P.u0, P.u1, P.y0 - 0.04, P.y0, B, F + 0.44, KIOSK.inside, 'plaster', 'room'),
      slab(H.u0 - 0.3, H.u1 + 0.3, 0.6, 2.5, F + 1.1, F + 1.16, KIOSK.dark, 'plaster'), slab(H.u0 - 0.34, H.u0 - 0.3, 0.6, 2.5, B, F + 1.12, KIOSK.dark, 'plaster'), slab(H.u1 + 0.3, H.u1 + 0.34, 0.6, 2.5, B, F + 1.12, KIOSK.dark, 'plaster'), slab(H.u0 - 0.3, H.u1 + 0.3, 2.5, 2.54, B, F + 1.12, KIOSK.dark, 'plaster')), film.stone, 'kiosk', kiosk)
    const bars = (q: {u0: number; u1: number; y0: number; y1: number}) => [slab(q.u0 - 0.05, q.u0, q.y0 - 0.05, q.y1 + 0.05, F - 0.03, F + 0.09, KIOSK.frame, 'door'), slab(q.u1, q.u1 + 0.05, q.y0 - 0.05, q.y1 + 0.05, F - 0.03, F + 0.09, KIOSK.frame, 'door'), slab(q.u0, q.u1, q.y1, q.y1 + 0.05, F - 0.03, F + 0.09, KIOSK.frame, 'door'), slab(q.u0, q.u1, q.y0 - 0.05, q.y0, F - 0.03, F + 0.09, KIOSK.frame, 'door')]
    mk(built(...bars(P), ...bars(H), // the boards somebody nailed under them, one a little prouder than the next
      ...Array.from({length: 11}, (_, i) => slab(-1.4 + i * 0.3145, -1.4 + i * 0.3145 + 0.306, 0.1, 0.93, F - 0.018 - 0.006 * (i % 2), F, i % 3 === 1 ? '#566b68' : KIOSK.board, 'door')),
      // the counter, and on it yesterday's papers and a jar; the shelves behind it
      slab(H.u0 - 0.06, H.u1 + 0.06, H.y0 - 0.045, H.y0, F - 0.2, F + 0.3, KIOSK.top, 'door'), slab(H.u0 - 0.05, H.u1 + 0.05, H.y0 - 0.06, H.y0 - 0.045, F - 0.19, F + 0.29, KIOSK.edge, 'steel'), ...[0, 1, 2, 3, 4].map(i => slab(1.24 + 0.01 * (i % 2), 1.56 + 0.01 * (i % 2), H.y0 + i * 0.016, H.y0 + 0.015 + i * 0.016, F - 0.14, F + 0.09, i % 2 ? '#cfcac4' : '#dcd8d2', 'paper')),
      ...[0.62, 0.98, 1.34, 1.7, 2.06].flatMap((y, j) => [slab(H.u0 - 0.28, H.u1 + 0.28, y, y + 0.028, F + 0.86, F + 1.1, KIOSK.rail, 'wood', 'room'), ...(y < 0.9 ? [] : Array.from({length: lite ? 10 : 15}, (_, i) => { const n = j * 17 + i, h = 0.1 + 0.15 * wob(n), w = 0.06 + 0.06 * wob(n + 40), u = H.u0 - 0.2 + (i * 2) / (lite ? 9 : 14); return slab(u - w / 2, u + w / 2, y + 0.028, y + 0.028 + h, F + 0.9, F + 1.0, WARES[n % WARES.length]!, 'label', 'room') }))]),
      // the rod in the window, its hook, and a row of small things under the shirt
      slab(P.u0, P.u1, 2.225, 2.24, F + 0.2, F + 0.215, '#9aa0a6', 'steel'), part(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI * 1.3).rotateZ(-0.4).translate(-WINDOW.u, 2.2, F + 0.207), say('#9aa0a6', 'steel', 'day'), 'steel'), part(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6).rotateZ(Math.PI / 2).translate(-WINDOW.u, 2.105, F + 0.207), say(KIOSK.rail, 'wood', 'day'), 'wood'), slab(WINDOW.u - 0.003, WINDOW.u + 0.003, 2.1, 2.18, F + 0.204, F + 0.21, '#9aa0a6', 'steel'),
      ...[0, 1, 2, 3, 4].map(i => { const u = P.u0 + 0.12 + i * 0.165, h = 0.07 + 0.05 * wob(i + 4); return slab(u - 0.05, u + 0.05, P.y0, P.y0 + h, F + 0.26, F + 0.35, WARES[(i * 4 + 1) % WARES.length]!, 'label') })), film.paint, 'kiosk-wood', kiosk)
    // the cloth over both of them, in the club's own colour and the chalk's; it shades nothing he has to see
    const n = 12, u0 = -1.42, w = 3.48 / n, run = 0.72, drop = 0.26, tilt = Math.atan2(drop, run)
    const awning = mk(built(...Array.from({length: n}, (_, i) => { const c = say(i % 2 ? o.chalk : DEEP, 'awning', 'day'), u = u0 + (i + 0.5) * w; return [part(new THREE.BoxGeometry(w, 0.008, Math.hypot(run, drop)).rotateX(-tilt).translate(-u, 2.72 - drop / 2, F - run / 2), c, 'awning'), part(new THREE.BoxGeometry(w - 0.012, 0.13, 0.008).translate(-u, 2.72 - drop - 0.06, F - run), c, 'awning')] }).flat(), ...[u0 + 0.02, u0 + 3.46].map(u => part(new THREE.CylinderGeometry(0.011, 0.011, 0.78, 7).rotateX(Math.PI / 2 + 0.42).translate(-u, 2.3, F - 0.35), say('#767d84', 'steel', 'day'), 'steel'))), film.paint, 'awning', kiosk); awning.castShadow = false
    // what it is all for: on a hanger, its arms down, and nobody's name on it yet
    const s = new THREE.Shape(); s.moveTo(-0.085, 0.31); s.quadraticCurveTo(0, 0.225, 0.085, 0.31); s.lineTo(0.2, 0.265); s.quadraticCurveTo(0.27, 0.2, 0.335, 0.02); s.lineTo(0.225, -0.02); s.lineTo(0.195, 0.09); s.quadraticCurveTo(0.185, -0.1, 0.2, -0.32); s.quadraticCurveTo(0, -0.345, -0.2, -0.32); s.quadraticCurveTo(-0.185, -0.1, -0.195, 0.09); s.lineTo(-0.225, -0.02); s.lineTo(-0.335, 0.02); s.quadraticCurveTo(-0.27, 0.2, -0.2, 0.265); s.closePath()
    const own = say(DEEP, 'cloth', 'day'), trim = say(o.chalk, 'cloth', 'day'), cuff = (k: number) => part(new THREE.BoxGeometry(0.122, 0.03, 0.036).rotateZ(k * 0.35).translate(k * 0.281, 0.006, 0), trim, 'cloth')
    const shirt = mk(built(part(new THREE.ExtrudeGeometry(s, {depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 7}).translate(0, 0, -0.009), own, 'cloth'), cuff(1), cuff(-1), part(new THREE.TorusGeometry(0.093, 0.0105, 6, 16, 2.05).rotateZ(Math.PI + 0.545).translate(0, 0.335, -0.012), trim, 'cloth'), part(new THREE.BoxGeometry(0.39, 0.012, 0.036).translate(0, -0.3, 0), trim, 'cloth')), film.paint, 'the-shirt', kiosk); shirt.position.set(-WINDOW.u, WINDOW.y - 0.03, F + 0.207)
    // his shutter, half way down on the evening he closes for good
    roll = mk(built(...Array.from({length: 8}, (_, i) => part(new THREE.CylinderGeometry(0.043, 0.043, HATCH.u1 - HATCH.u0, 7, 1, true, Math.PI * 0.5, Math.PI).scale(1, 1, 0.35).rotateZ(Math.PI / 2).translate(-(H.u0 + H.u1) / 2, H.y1 - 0.04 - i * 0.078, F + 0.06), say(i % 2 ? '#79848a' : '#828d93', 'steel', 'day'), 'steel')), slab(H.u0, H.u1, H.y1 - 0.68, H.y1 - 0.63, F + 0.03, F + 0.09, '#5f686e', 'steel')), film.cloth, 'shutter', kiosk)
    kiosk.add(pinUp([pin('k-ices', 'z-', -1.86, 1.52, F - 0.006, 0.62, 0.02), pin('p-street', 'z-', -2.42, 1.5, F - 0.006, 0.7, -0.03), pin('c-leah', 'z-', 0.4, 0.76, F - 0.03, 0.15, 0.03), pin('c-coffee', 'z-', 0.78, 0.77, F - 0.03, 0.15, -0.04), pin('p-band', 'z-', 2.16, 1.5, F - 0.006, 0.68, 0.02)], o.paper(), 'stack-bills', keep))
  }

  /* ─── a yard's wall, and its roller door ─── */
  function openYard(): void {
    const F = FRONT, B = F + 0.2, D = {u0: -0.95, u1: 1.55, y1: 2.55}
    mk(built(slab(-WIDE, D.u0, 0, HIGH, F, B, YARD.lime, 'plaster'), slab(D.u1, WIDE, 0, HIGH, F, B, YARD.lime, 'plaster'), slab(D.u0, D.u1, D.y1, HIGH, F, B, YARD.lime, 'plaster'), slab(-WIDE, D.u0 - 0.09, 0, 0.9, F - 0.014, F, YARD.low, 'plaster'), slab(D.u1 + 0.09, WIDE, 0, 0.9, F - 0.014, F, YARD.low, 'plaster'),
      slab(-WIDE, D.u0 - 0.09, 0.9, 0.95, F - 0.03, F, YARD.step, 'concrete'), slab(D.u1 + 0.09, WIDE, 0.9, 0.95, F - 0.03, F, YARD.step, 'concrete'), slab(D.u0 - 0.1, D.u1 + 0.1, 0, 0.035, F - 0.3, B, YARD.step, 'concrete'), slab(-WIDE, WIDE, 3.3, 3.42, F - 0.09, F, YARD.step, 'concrete')), film.stone, 'yard', yard)
    const slats = lite ? 18 : 26, h = (D.y1 - 0.05) / slats
    mk(built(...Array.from({length: slats}, (_, i) => part(new THREE.BoxGeometry(D.u1 - D.u0, h * 0.74, 0.03).rotateX(i % 2 ? 0.16 : -0.16).translate(-(D.u0 + D.u1) / 2, 0.05 + (i + 0.5) * h, F + 0.05), say(i % 2 ? YARD.slat : YARD.door, 'steel', 'day'), 'steel')), slab(D.u0, D.u1, 0.03, D.y1, F + 0.08, F + 0.1, YARD.frame, 'steel'), slab(D.u0 - 0.08, D.u0, 0, D.y1, F - 0.05, F + 0.1, YARD.frame, 'steel'), slab(D.u1, D.u1 + 0.08, 0, D.y1, F - 0.05, F + 0.1, YARD.frame, 'steel'), slab(D.u0 - 0.08, D.u1 + 0.08, D.y1, D.y1 + 0.32, F - 0.22, F + 0.02, YARD.frame, 'steel'), slab(D.u0, D.u1, 0.035, 0.09, F + 0.0, F + 0.07, YARD.frame, 'steel'), slab(0.2, 0.42, 0.42, 0.45, F - 0.01, F + 0.05, '#33393e', 'dark'),
      // the pipe off the roof, with its three clips
      part(new THREE.CylinderGeometry(0.045, 0.045, HIGH, 10).translate(1.98, HIGH / 2, F - 0.06), say(YARD.pipe, 'steel', 'day'), 'steel'), ...[0.7, 2, 3.2].map(y => slab(-2.05, -1.91, y, y + 0.035, F - 0.08, F, YARD.frame, 'steel'))), film.paint, 'roller-door', yard)
    yard.add(pinUp([pin('p-street', 'z-', -1.42, 1.56, F - 0.006, 0.7, 0.03), pin('p-sea', 'z-', 2.32, 1.6, F - 0.006, 0.62, -0.02), pin('p-stand', 'z-', 3.1, 1.55, F - 0.006, 0.66, 0.02)], o.paper(), 'yard-bills', keep))
  }

  /* ─── the crates ─── */
  // (boards nailed in our own shop until the printed ones are in: the same size, the same gap between them)
  const C = CRATE, wood = (i: number) => say(i % 2 ? '#86604f' : '#7d5848', 'wood', 'day'), rim = 0.014
  const plain = built(...[-1, 1].flatMap(k => [0, 1, 2].flatMap(i => [part(new THREE.BoxGeometry(C.w, 0.061, rim).translate(0, 0.0335 + i * 0.0685, (k * (C.d - rim)) / 2), wood(i), 'wood'), part(new THREE.BoxGeometry(rim, 0.061, C.d - rim * 2).translate((k * (C.w - rim)) / 2, 0.0335 + i * 0.0685, 0), wood(i + 1), 'wood')])), part(new THREE.BoxGeometry(C.w - rim * 2, 0.012, C.d - rim * 2).translate(0, 0.008, 0), wood(1), 'wood'))
  const crates = inst(plain, film.paint, 18, 'crates', G); crates.castShadow = true
  // what is in the closed ones: a box, taped; and what is in the open ones, until our bottles are in
  const load = inst(built(part(new THREE.BoxGeometry(C.w - 0.036, 0.15, C.d - 0.036).translate(0, 0.118, 0), say('#a5745c', 'paper', 'day'), 'paper'), part(new THREE.BoxGeometry(C.w - 0.034, 0.002, 0.046).translate(0, 0.194, 0), say('#c3bcb2', 'paper', 'day'), 'paper')), film.paint, 14, 'load', G)
  const necks = built(...Array.from({length: 24}, (_, i) => part(new THREE.CylinderGeometry(0.009, 0.026, 0.19, 7).translate((i % 6 - 2.5) * 0.06, 0.107, (Math.floor(i / 6) - 1.5) * 0.066), say('#6b4636', 'glass', 'day'), 'glass')))
  const bottles = inst(necks, film.paint, 3, 'bottles', G), far = inst(built(...Array.from({length: 24}, (_, i) => part(new THREE.CylinderGeometry(0.009, 0.026, 0.19, 5, 1, true).translate((i % 6 - 2.5) * 0.06, 0.107, (Math.floor(i / 6) - 1.5) * 0.066), say('#6b4636', 'glass', 'day'), 'glass'))), film.paint, 4, 'on-the-pile', G)
  const under = shades(3, G, 'under'), feet = shades(8, G, 'feet')
  let radio: THREE.Mesh | null = null
  const wireless = (): THREE.Mesh => { if (radio) return radio; const paper = typeof document === 'undefined' ? null : keep(radioPrint()); radio = mk(keep(transistor()), keep(new THREE.MeshStandardMaterial({map: paper, vertexColors: true, roughness: 0.55})), 'his-radio', G); radio.castShadow = true; return radio }

  /* ─── what is asked for ─── */
  let asked: Promise<unknown> | null = null, inIt = false
  const ask = () => { if (typeof window === 'undefined' || asked || inIt) return
    const ink = o.banned('#a81f28') ? o.strong : null
    asked = loadProp('product:leah-crate').then(x => { if (!x) { setTimeout(() => { asked = null }, 5000); return } inIt = true; x.updateMatrixWorld(true)
      x.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const mt = m.material as THREE.MeshStandardMaterial, glass = /bottle/.test(mt.name), g = keep(m.geometry.clone().applyMatrix4(m.matrixWorld)); g.computeBoundingBox(); const b = g.boundingBox!
        // the shell as high as a crate is, so that wall stands on wall; the glass as it is
        if (glass) g.translate(0, 0.004, 0); else g.scale(C.w / (b.max.x - b.min.x), C.h / (b.max.y - b.min.y), C.d / (b.max.z - b.min.z))
        const into = (glass ? bottles : crates) as THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>; into.geometry = g; into.material = ink && mt.map ? keep(Object.assign(mt.clone(), {map: oneInk(mt.map, ink, keep)})) : mt; into.receiveShadow = true }) }, () => { asked = null }) }

  let kioskIn = false, yardIn = false
  function draw(f: ArenaFrame): void {
    const s = f.scene as StackScene; if (s.k !== 'stack') return; const home = s.v !== 'grown'
    if (home && !kioskIn) { kioskIn = true; openKiosk() } if (!home && !yardIn) { yardIn = true; openYard() }
    kiosk.visible = home; yard.visible = !home; if (roll) roll.visible = s.v === 'his'; clear(crates, load, bottles, far, under, feet)
    // one that was set down hard goes through all of them once, more at the top
    const shake = s.still || s.shiver > 0.5 ? 0 : Math.sin(s.shiver * 44) * 0.007 * (1 - s.shiver / 0.5)
    /** one crate: what is in it is shown when it is seen into (`open`), and the last ones stand a neck out of it */
    const one = (at: L3, i: number, w: {roll?: number; yaw?: number; glass: boolean; open: boolean; proud?: boolean; far?: boolean}) => { const yaw = w.yaw ?? 0, r = w.roll ?? 0
      more(crates, at, 1, yaw, r); if (!w.open) return; if (w.glass) more(w.far ? far : bottles, w.proud ? {...at, y: at.y + GLASS_UP} : at, 1, yaw + (i % 2 ? Math.PI : 0), r); else more(load, at, 1, yaw, r) }
    const n = s.tower.length
    s.tower.forEach((c, i) => one({...c.at, u: c.at.u + shake * ((i + 1) / n)}, i, {roll: s.tilt, glass: c.glass, open: i === n - 1, proud: s.v !== 'seat' && s.set === s.n}))
    if (s.air) one(s.air.at, 1, {roll: s.air.roll, glass: s.air.glass, open: true, proud: s.air.glass && s.air.last})
    if (s.held) one(s.held.at, 2, {glass: s.held.glass, open: true, proud: s.held.glass && s.held.last})
    // (the pile is from the top down, the ones with glass beside the closed ones)
    s.pile.forEach((c, i) => { const over = s.pile.some(q => q !== c && Math.abs(q.at.u - c.at.u) < 0.05 && q.at.y > c.at.y); one(c.at, i, {yaw: (wob(s.seed + Math.round(c.at.y * 40) + (c.at.u > PILE.u + 0.1 ? 9 : 0)) - 0.5) * 0.09, glass: c.glass, open: !over, far: true}) })
    s.seat.forEach((at, i) => one(at, i, {yaw: i ? 0 : 0.03, glass: false, open: i === s.seat.length - 1}))
    /* the dark one crate throws on the one under it: apart while it is out, one while it is over it */
    if (s.air && s.near < 0.4) { const seat = s.v === 'seat' && s.set === s.n - 1, to = seat ? s.seat[0]! : s.tower[n - 1]!.at, top = to.y + C.h, d = s.air.at.u - to.u, w = C.w - Math.abs(d), k = 1 - Math.min(1, s.near / 0.4); if (w > 0.06) more(under, {u: to.u + d / 2, y: top + 0.004, v: TOWER.v}, [w * (0.62 + 0.36 * k), 1, C.d * (0.5 + 0.45 * k)], 0, s.tilt) }
    if (s.radio) { const m = wireless(), up = s.phase !== 'radio' && s.radio.y > s.top && Math.abs(s.radio.v - TOWER.v) < 0.02; m.visible = true; m.position.set(-s.radio.u, s.radio.y, s.radio.v); m.rotation.set(0, 0, up ? s.tilt : 0) } else if (radio) radio.visible = false
    const foot = (u: number, v: number, k = 1) => more(feet, {u, y: 0.009, v}, [0.62 * k, 1, 0.52 * k])
    foot(s.tower[0]!.at.u, TOWER.v); if (s.pile.some(c => c.at.u < PILE.u + 0.1)) foot(PILE.u, PILE.v); { const g = s.pile.find(c => c.at.u > PILE.u + 0.1); if (g) foot(g.at.u, g.at.v) } if (s.seat[0]) foot(s.seat[0].u, s.seat[0].v)
    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: 0.008, v: a.at.v}, [0.62, 1, 0.5])
    sent(crates, load, bottles, far, under, feet)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw}
}
