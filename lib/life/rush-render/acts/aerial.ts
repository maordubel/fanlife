/**
 * LIFE · the acts in the street — THE VOICE IN THE RAIN, drawn (`lib/life/hood/acts3d/aerial.ts`). His first kitchen at the
 * end of an afternoon: the window with the roofs and all their aerials behind it, the counter, the table, and on the table
 * the set. Everything the player has to know is in the picture: the lit dial and its needle, the rings that come off the
 * wire when the voice is near, his father's hand. When the voice is lost the room goes a shade darker, and when it comes
 * back it is the dial that lights the three of them. No new light: the lamps are drawn.
 */
import * as THREE from 'three'
import type {ArenaFrame} from '@/lib/life/hood/acts3d/types'
import {CHAIR_Y, TABLE_Y, type AerialScene} from '@/lib/life/hood/acts3d/aerial'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {loadProp, placeProp} from '../look/props'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), x3 = new THREE.Vector3(), c3 = new THREE.Color(), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), s3 = new THREE.Vector3()
const ROOM = {low: '#3f7f79', high: '#d8ab8e', floor: '#a7836a', top: '#b79a86', counter: '#7a5b3f', enamel: '#d2d4cf', tile: '#b9c4bd', oil: '#9d6a4c'} as const
/** the set stands here (x, y, z of its foot); the window's middle */
const SET = new THREE.Vector3(-0.12, TABLE_Y, 0.42), WIN = {x: 0.4, y: 1.72, w: 1.02, h: 1.12, z: -1.4} as const

export function drawAerial(o: PictureKit): ActPicture {
  const {bench, keep, lite} = o, {film, group, mk, inst, more, clear, sent, built, glows, shades, cues, gPlane} = bench, root = group('acts3d-aerial')
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.room[as] ?? 1).getHexString()
  const shape = (g: THREE.BufferGeometry, x: number, y: number, z: number, paint: string, as: Finish) => film.part(g.translate(x, y, z), say(paint, as), as)
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, paint: string, as: Finish) => shape(new THREE.BoxGeometry(w, h, d), x, y, z, paint, as)
  const rod = (r: number, h: number, x: number, y: number, z: number, paint: string, as: Finish, r2 = r, n = 14) => shape(new THREE.CylinderGeometry(r2, r, h, n), x, y, z, paint, as)
  const lit = (g: THREE.BufferGeometry, color: string, name: string, parent: THREE.Object3D = root) => { const m = o.basic({color, transparent: false}); m.depthWrite = true; const x = mk(keep(g), m, name, parent); x.castShadow = false; return x }

  /* ─── the room ─── */
  const L = WIN.x - WIN.w / 2, R = WIN.x + WIN.w / 2, B = WIN.y - WIN.h / 2, T = WIN.y + WIN.h / 2, W = 2.3, wall = (x0: number, x1: number, y0: number, y1: number, c: string) => box(x1 - x0, y1 - y0, 0.1, (x0 + x1) / 2, (y0 + y1) / 2, -1.45, c, 'plaster')
  // the back wall is built round the window, so what is behind the glass is behind the wall
  mk(built(box(2 * W, 0.1, 5.8, 0, -0.05, 1.3, ROOM.floor, 'pave'), wall(-W, W, 0, 0.92, ROOM.low), wall(-W, L, 0.92, 3.4, ROOM.high), wall(R, W, 0.92, 3.4, ROOM.high), wall(L, R, 0.92, B, ROOM.high), wall(L, R, T, 3.4, ROOM.high),
    ...[-W, W].flatMap(x => [box(0.1, 1.2, 5.8, x, 0.6, 1.3, ROOM.low, 'plaster'), box(0.1, 2.2, 5.8, x, 2.3, 1.3, ROOM.high, 'plaster')]), box(2 * W, 0.1, 5.8, 0, 3.42, 1.3, ROOM.top, 'plaster'),
    // a course of tiles over the counter, a few of them a shade off, as they were put back
    ...Array.from({length: 22}, (_, i) => box(0.138, 0.138, 0.012, -W + 0.12 + i * 0.145, 0.99, -1.395, wob(i) > 0.84 ? '#a5b5b0' : ROOM.tile, 'glass')).filter((_, i) => { const x = -W + 0.12 + i * 0.145; return x < L - 0.06 || x > R + 0.06 })), film.stone, 'room', root)
  const jar = (x: number, h: number, c: string) => [rod(0.045, h, x, 1.72 + h / 2, -1.31, c, 'glass'), rod(0.047, 0.02, x, 1.73 + h, -1.31, TOWN.red, 'steel')]
  mk(built(
    // the counter under it all, the stove, and what is on them
    box(2.5, 0.86, 0.5, -0.95, 0.43, -1.15, ROOM.counter, 'door'), box(2.56, 0.04, 0.54, -0.95, 0.88, -1.14, TOWN.pave, 'concrete'), ...[-1.9, -1.35, -0.8, -0.25].map(x => box(0.5, 0.7, 0.012, x, 0.42, -0.895, '#84654a', 'door')), ...[-1.72, -1.17, -0.62, -0.07].map(x => rod(0.012, 0.02, x, 0.6, -0.88, TOWN.steel, 'steel')),
    box(0.6, 0.9, 0.55, -0.72, 0.452, -1.12, ROOM.enamel, 'steel'), box(0.48, 0.36, 0.02, -0.72, 0.42, -0.84, TOWN.dark, 'pane'), rod(0.12, 0.15, -0.72, 0.985, -1.08, ROOM.oil, 'steel'), rod(0.125, 0.018, -0.72, 1.068, -1.08, ROOM.oil, 'steel', 0.118), shape(new THREE.SphereGeometry(0.018, 10, 8), -0.72, 1.09, -1.08, TOWN.dark, 'dark'),
    box(0.95, 0.03, 0.2, -0.85, 1.705, -1.3, TOWN.wood, 'wood'), ...jar(-1.2, 0.13, '#8c6a4c'), ...jar(-1.05, 0.1, '#c9b79a'), ...jar(-0.9, 0.15, '#6d4a35'), ...jar(-0.74, 0.11, '#a7b0a0'), box(0.16, 0.12, 0.02, -0.52, 1.78, -1.28, '#8d8478', 'paper'),
    // the window: a deep sill, a frame, one leaf of it open into the room, a string of peppers
    box(WIN.w + 0.16, 0.05, 0.26, WIN.x, B - 0.02, -1.33, TOWN.paper, 'door'), box(0.06, WIN.h, 0.09, L, WIN.y, -1.4, TOWN.paper, 'door'), box(0.06, WIN.h, 0.09, R, WIN.y, -1.4, TOWN.paper, 'door'), box(WIN.w, 0.06, 0.09, WIN.x, T, -1.4, TOWN.paper, 'door'), box(0.045, WIN.h, 0.05, WIN.x + 0.02, WIN.y, -1.42, TOWN.paper, 'door'),
    box(0.035, WIN.h - 0.04, 0.05, R + 0.01, WIN.y, -0.93, TOWN.paper, 'door'), box(0.03, 0.05, 0.46, R + 0.01, T - 0.04, -1.16, TOWN.paper, 'door'), box(0.03, 0.05, 0.46, R + 0.01, B + 0.04, -1.16, TOWN.paper, 'door'),
    ...Array.from({length: 9}, (_, i) => shape(new THREE.ConeGeometry(0.016, 0.07, 7).rotateZ(2.8 + 0.5 * wob(i)), L + 0.09 + 0.02 * Math.sin(i * 2.1), T - 0.1 - i * 0.045, -1.33, i % 3 ? '#8f2f26' : '#6d3a22', 'plain')),
    // a plant on the sill, a calendar with one square ringed
    rod(0.055, 0.1, R - 0.16, B + 0.055, -1.3, '#9a5c42', 'concrete', 0.07), ...Array.from({length: 9}, (_, i) => shape(new THREE.SphereGeometry(0.035, 8, 6).scale(1, 0.5, 0.7).rotateZ(i), R - 0.16 + 0.07 * Math.sin(i * 1.7), B + 0.15 + 0.07 * wob(i), -1.3 + 0.03 * Math.cos(i * 2.3), i % 2 ? '#4a6b45' : '#5a7a50', 'leaf')),
    box(0.26, 0.36, 0.008, -0.2, 1.7, -1.396, TOWN.paper, 'paper'), box(0.26, 0.1, 0.01, -0.2, 1.83, -1.394, o.cA, 'paper'), ...Array.from({length: 20}, (_, i) => box(0.02, 0.012, 0.004, -0.285 + (i % 5) * 0.042, 1.72 - Math.floor(i / 5) * 0.045, -1.39, '#77716a', 'paper'))), film.paint, 'fixed', root)
  mk(built(shape(new THREE.TorusGeometry(0.019, 0.0035, 6, 18), -0.117, 1.63, -1.385, TOWN.red, 'red')), film.paint, 'ringed', root)
  // the table: oilcloth, its corner lifting; the glasses of tea nobody has drunk; the match pages folded under the set
  mk(built(box(1.5, 0.035, 0.76, 0, TABLE_Y - 0.0175, 0.5, LOOK.tableLit, 'wood'), box(1.38, 0.07, 0.64, 0, TABLE_Y - 0.07, 0.5, LOOK.table, 'wood'), ...[[-0.68, 0.2], [0.68, 0.2], [-0.68, 0.8], [0.68, 0.8]].map(([x, z]) => box(0.055, TABLE_Y - 0.04, 0.055, x!, (TABLE_Y - 0.04) / 2, z!, LOOK.table, 'wood')),
    box(1.52, 0.004, 0.78, 0, TABLE_Y + 0.002, 0.5, '#a9b6ae', 'cloth'), box(1.53, 0.16, 0.006, 0, TABLE_Y - 0.08, 0.892, '#9caaa2', 'cloth'), ...Array.from({length: 13}, (_, i) => box(0.05, 0.003, 0.78, -0.66 + i * 0.11, TABLE_Y + 0.0035, 0.5, i % 2 ? '#7f938c' : '#b7c2ba', 'cloth')),
    box(0.42, 0.012, 0.3, -0.14, TABLE_Y + 0.008, 0.46, '#c6c0b2', 'paper'), box(0.4, 0.002, 0.012, -0.14, TABLE_Y + 0.015, 0.585, '#5b5750', 'paper'), box(0.17, 0.002, 0.05, -0.22, TABLE_Y + 0.0152, 0.55, '#7d776e', 'paper'),
    ...[[-0.52, 0.62], [0.42, 0.66]].flatMap(([x, z]) => [rod(0.03, 0.085, x!, TABLE_Y + 0.047, z!, '#8a4a2a', 'glass', 0.034), rod(0.052, 0.008, x!, TABLE_Y + 0.006, z!, TOWN.paper, 'glass', 0.056)])), film.paint, 'table', root)
  film.contact([{x0: -2.2, x1: 0.3, z0: -1.4, z1: -0.9}, ...[[-0.68, 0.2], [0.68, 0.2], [-0.68, 0.8], [0.68, 0.8]].map(([x, z]) => ({x0: x! - 0.03, x1: x! + 0.03, z0: z! - 0.03, z1: z! + 0.03}))], 0.004, root)
  void placeProp(root, 'chair-white', {x: 0.3, y: 0, z: -0.72, turn: Math.PI, h: 0.92}, keep)

  /* ─── what the window looks at: roofs in the last of the sun, an aerial on every one, and windows with the same radio in them ─── */
  const sky = (() => { const g = new THREE.PlaneGeometry(5, 3, 1, 6), n = g.getAttribute('position'), col: number[] = []; for (let i = 0; i < n.count; i++) { const k = (n.getY(i) + 1.5) / 3; c3.set('#d08a63').lerp(new THREE.Color('#5d6d8a'), Math.min(1, Math.max(0, (k - 0.32) / 0.5))); col.push(c3.r, c3.g, c3.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.translate(WIN.x, 1.85, -4.4); const m = o.basic({vertexColors: true, transparent: false}); m.depthWrite = true; const x = mk(keep(g), m, 'sky', root); x.castShadow = false; return x })()
  void sky
  const roofs: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = []
  for (let i = 0; i < 7; i++) { const w = 0.55 + 0.35 * wob(i), h = 0.9 + 0.75 * wob(i + 5), x = WIN.x - 1.7 + i * 0.58, z = -3.2 - 0.7 * wob(i + 9); roofs.push(new THREE.BoxGeometry(w, h, 0.3).translate(x, 0.6 + h / 2, z))
    // a mast, its crossbars
    const top = 0.6 + h; roofs.push(new THREE.BoxGeometry(0.012, 0.34, 0.012).translate(x + 0.1, top + 0.17, z)); for (let k = 0; k < 3; k++) roofs.push(new THREE.BoxGeometry(0.24 - k * 0.06, 0.01, 0.01).translate(x + 0.1, top + 0.32 - k * 0.06, z))
    for (let k = 0; k < 4; k++) if (wob(i * 7 + k) > 0.45) panes.push(new THREE.PlaneGeometry(0.075, 0.1).translate(x - w / 4 + (k % 2) * w * 0.45, top - 0.16 - Math.floor(k / 2) * 0.24, z + 0.16)) }
  const flat = (all: THREE.BufferGeometry[]) => built(...all.map(g => film.part(g, '#ffffff', 'plain')))
  lit(flat(roofs), '#3b3440', 'roofs'); const homes = lit(flat(panes), '#e0a273', 'homes')
  // the light the window leaves on the wall and on the boards
  const beam = glows(5, root, 'window-light')

  /* ─── the set ─── */
  const set = new THREE.Group(); set.position.copy(SET); set.rotation.y = 0.16; root.add(set)
  const H = 0.215, WD = 0.36, D = 0.105
  mk(built(box(WD, H, D, 0, H / 2 + 0.012, 0, '#6b4229', 'door'), box(WD - 0.024, H - 0.028, 0.012, 0, H / 2 + 0.012, D / 2 + 0.002, '#b8ad98', 'steel'), box(0.19, 0.13, 0.008, -0.066, H / 2 - 0.004, D / 2 + 0.008, '#2c2723', 'cloth'), ...Array.from({length: 7}, (_, i) => box(0.19, 0.006, 0.006, -0.066, 0.052 + i * 0.019, D / 2 + 0.014, '#8f8675', 'steel')),
    ...[[0.09, 0.062, 0.03], [0.09, 0.128, 0.02], [0.146, 0.128, 0.014]].map(([x, y, r]) => shape(new THREE.CylinderGeometry(r!, r!, 0.026, 24).rotateX(Math.PI / 2), x!, y!, D / 2 + 0.018, '#2b2622', 'dark')), ...[[0.09, 0.062, 0.022]].map(([x, y, r]) => shape(new THREE.CylinderGeometry(r!, r!, 0.004, 24).rotateX(Math.PI / 2), x!, y!, D / 2 + 0.033, '#b8ad98', 'steel')),
    box(0.012, 0.045, 0.02, -WD / 2 + 0.03, H + 0.03, 0, TOWN.steel, 'steel'), box(0.012, 0.045, 0.02, WD / 2 - 0.03, H + 0.03, 0, TOWN.steel, 'steel'), box(WD - 0.04, 0.014, 0.024, 0, H + 0.055, 0, '#3a2a20', 'dark'), ...[-0.15, 0.15].map(x => box(0.03, 0.012, 0.08, x, 0.006, 0, TOWN.dark, 'dark'))), film.paint, 'set', set)
  // the long lit window with its numbers, and the needle that walks along it
  const dial = lit(new THREE.PlaneGeometry(WD - 0.05, 0.034).translate(0, H - 0.024, D / 2 + 0.0095), '#e7b98c', 'dial', set); mk(built(...Array.from({length: 15}, (_, i) => box(0.0024, i % 5 ? 0.008 : 0.017, 0.002, -0.14 + i * 0.02, H - 0.03 + (i % 5 ? 0 : 0.004), D / 2 + 0.0105, '#3b2a20', 'dark'))), film.paint, 'marks', set)
  const needle = mk(built(box(0.0042, 0.034, 0.004, 0, 0, 0, TOWN.red, 'red')), film.paint, 'needle', set), halo = glows(3, root, 'dial-light')

  /* ─── the wire: a V of two rods in his fist, and the lead that hangs from it down to the set ─── */
  const wand = new THREE.Group(); root.add(wand); mk(built(rod(0.013, 0.11, 0, -0.01, 0, '#2c2723', 'dark'), ...[-0.3, 0.3].flatMap(a => [shape(new THREE.CylinderGeometry(0.0034, 0.0046, 0.42, 8).translate(0, 0.21, 0).rotateZ(a), 0, 0.045, 0, TOWN.steel, 'steel'), shape(new THREE.SphereGeometry(0.0085, 10, 8), -Math.sin(a) * 0.42, 0.045 + Math.cos(a) * 0.42, 0, TOWN.steel, 'steel')])), film.paint, 'wand', wand)
  const N = 14, lead = inst(built(shape(new THREE.CylinderGeometry(0.0048, 0.0048, 1, 6).translate(0, 0.5, 0), 0, 0, 0, '#2c2723', 'dark')), film.paint, N, 'lead', root)
  const waves = cues(6, root, 'waves'), out = cues(4, root, 'voice'), under = shades(4, root, 'feet')
  const mDim = film.guide({color: LOOK.night, depthTest: false, opacity: 0}), dim = mk(gPlane, mDim, 'dim', root); dim.renderOrder = 7; dim.scale.set(14, 9, 1); let dark = 0

  const lay = (from: THREE.Vector3): void => {
    // it hangs: three points and a sag, from the bottom of his fist to the back of the set
    b3.set(SET.x + 0.12, SET.y + 0.12, SET.z - 0.08); const at = (k: number, v: THREE.Vector3) => v.copy(from).lerp(b3, k).setY(from.y + (b3.y - from.y) * k - 0.34 * Math.sin(Math.PI * Math.pow(k, 0.8)))
    for (let i = 0; i < N; i++) { at(i / N, a3); at((i + 1) / N, x3); const len = x3.sub(a3).length(); q4.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, x3.normalize()); lead.setMatrixAt(i, m4.compose(a3, q4, s3.set(1, len * 1.03, 1))) }
    lead.count = N; lead.instanceMatrix.needsUpdate = true
  }
  const place = (s: AerialScene, at: THREE.Vector3, t: number, still: boolean): void => {
    wand.position.copy(at); x3.set(-(s.tip.u - s.hand.u), s.tip.y - s.hand.y, s.tip.v - s.hand.v).normalize(); wand.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, x3)
    if (!still) wand.rotateZ(0.05 * s.shake * Math.sin(t * 31) + 0.05 * s.bus * Math.sin(t * 44)); lay(at)
  }
  return {
    group: root,
    need() { void loadProp('chair-white') },
    come: () => loadProp('chair-white'),
    draw(f: ArenaFrame) {
      const s = f.scene; if (s.k !== 'aerial') return
      const t = f.still ? 0 : f.t, over = s.phase === 'goal' || s.phase === 'street', rain = over ? 0 : 1 - s.sig, flick = f.still ? 1 : 1 - 0.16 * rain * (0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7.3))
      ;(dial.material as THREE.MeshBasicMaterial).color.set('#f0c294').multiplyScalar((0.42 + 0.72 * s.sig) * flick)
      needle.position.set(-0.14 + 0.28 * s.dial + (f.still ? 0 : 0.004 * rain * Math.sin(t * 19)), H - 0.024, D / 2 + 0.013)
      ;(homes.material as THREE.MeshBasicMaterial).color.set('#e0a273').multiplyScalar(s.phase === 'street' ? 1.25 + 0.25 * Math.sin(t * 9) : 1)
      place(s, a3.set(-s.hand.u, s.hand.y, s.hand.v).clone(), f.t, f.still)
      clear(beam, halo, waves, out, under)
      more(beam, {u: -WIN.x, y: WIN.y, v: -1.2}, [2.4, 2.1, 1], 0, 0, '#ee9f72', 0.34); more(beam, {u: -0.2, y: 0.9, v: -0.5}, [2.6, 1.5, 1], 0, 0, '#e08c62', 0.13); sent(beam)
      more(halo, {u: -SET.x, y: SET.y + 0.17, v: SET.z + 0.1}, [0.95, 0.6, 1], 0, 0, '#f0b98a', (0.1 + 0.6 * s.sig) * flick); more(halo, {u: -SET.x - 0.1, y: 1.35, v: 0.1}, [1.5, 1.3, 1], 0, 0, '#eea173', 0.24 * s.sig); sent(halo)
      // rings off the wire: one, two, three, as the voice comes nearer (and out of the set, once it is in)
      const n = s.sig < 0.12 ? 0 : s.sig < 0.38 ? 1 : s.sig < 0.7 ? 2 : 3; if (!over) for (let i = 0; i < n; i++) { const k = f.still ? (i + 1) / 3.4 : (t * 0.85 + i / 3) % 1; more(waves, {u: s.tip.u, y: s.tip.y, v: s.tip.v}, 0.1 + 0.42 * k, 0, 0, s.sig > 0.72 ? o.chalk : TOWN.steel, (0.35 + 0.65 * s.sig) * Math.sin(Math.PI * Math.min(1, k * 1.1))) }
      if (s.sig > 0.72) for (let i = 0; i < 2; i++) { const k = f.still ? 0.4 + 0.3 * i : (t * 0.7 + i / 2) % 1; more(out, {u: -SET.x + 0.05, y: SET.y + 0.13, v: SET.z + 0.09}, 0.14 + 0.34 * k, 0, 0, o.chalk, 0.75 * Math.sin(Math.PI * k)) } sent(waves, out)
      for (const a of [f.hero, ...f.cast]) more(under, {u: a.at.u, y: a.at.y > 0.2 ? CHAIR_Y + 0.004 : 0.006, v: a.at.v}, a.at.y > 0.2 ? 0.34 : 0.62); sent(under)
      dark += ((s.phase === 'name' ? 0.26 : over ? 0 : 0.1 * rain) - dark) * (f.still ? 1 : 0.08); mDim.opacity = dark; dim.visible = dark > 0.01; dim.position.set(0, 1.2, -1.36)
    },
    // it is in his fist, wherever the body's own reach put that
    hold(f: ArenaFrame, grip: Grip) { const s = f.scene; if (s.k !== 'aerial') return; if (grip('hero', 'r', b3, x3)) { root.worldToLocal(b3); place(s, b3.clone(), f.t, f.still) } },
  }
  void lite
}
