/**
 * LIFE · the acts in the street — OVER THE HATS, drawn (`lib/life/hood/acts3d/lift.ts`). An old end on a white afternoon: he and
 * his father on one step, coats and hats before them and beside them, three steps of people going down to a rail, and beyond
 * the rail everything he has not seen yet: the green, a goal with a ball still turning in its net, and the far end in the air.
 * From where he stands it is backs. No new light. The people are the crowd of the year; whoever is looked at is a real body.
 */
import * as THREE from 'three'
import type {ArenaFrame} from '@/lib/life/hood/acts3d/types'
import type {Grip} from './ultras'
import {AT, BOY, GRASS, STEP, type LiftScene} from '@/lib/life/hood/acts3d/lift'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {GAIN, TOWN, type Finish} from './film'
import {WAIT} from './set'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
/** each step below his own: how far off, how deep, and the rail under the last one */
const RUN = 0.92, RISE = STEP, FIRST = 0.98, ROWS = 3, RAIL = FIRST + ROWS * RUN - 0.3, ACROSS = 24, GOAL = 10.4
const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6] as const

export function drawLift(o: PictureKit): ActPicture {
  const {lite, end} = o, {group, mk, inst, more, clear, sent, piece, part, built, shades, gBox, crowd, dress, pick, film} = o.bench, G = group('acts3d-lift')
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, as)
  const pole = (r: number, h: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.CylinderGeometry(r, r, h, 10).translate(x, y, z), c, as)
  const bar = (r: number, w: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(0, y, z), c, as)

  /* the steps, the rail, the grass, the goal */
  const field = film.ground('grass', G, {hour: 'day'}); field.mesh.position.y = GRASS - 0.05
  const steps = mk(built(box(30, 0.5, 6, 0, -0.262, FIRST - 0.45 - 3, LOOK.concreteHi, 'concrete'), box(30, 0.014, 0.08, 0, 0.004, FIRST - 0.5, TOWN.line, 'concrete'),
    ...Array.from({length: ROWS}, (_, r) => [box(30, 1.4, RUN, 0, -(r + 1) * RISE - 0.7, FIRST - 0.45 + (r + 0.5) * RUN, LOOK.concreteHi, 'concrete'), box(30, 0.014, 0.08, 0, -(r + 1) * RISE + 0.004, FIRST - 0.49 + (r + 1) * RUN, TOWN.line, 'concrete')]).flat()), o.stone, 'old-step', G)
  steps.receiveShadow = true; const low = -ROWS * RISE
  const rail = mk(built(...[-8, -6, -4, -2, 0, 2, 4, 6, 8].map(x => pole(0.035, 1.05, x, low + 0.52, RAIL, LOOK.steel, 'steel')), ...[0.55, 1.05].map(y => bar(0.032, 18, low + y, RAIL, LOOK.steelHi, 'steel'))), o.paint, 'rail', G); rail.castShadow = false
  const grass = mk(gBox, o.stone, 'touch', G); grass.position.set(0, GRASS, RAIL + 0.35); grass.receiveShadow = true
  const W = 3.3, H = 2.35, net: THREE.BufferGeometry[] = []
  for (let i = 0; i <= 26; i++) net.push(box(0.012, H - 0.06, 0.012, -W + (i * W * 2) / 26, H / 2, 1.35, '#dcd9cf')); for (let i = 0; i <= 9; i++) net.push(box(W * 2, 0.012, 0.012, 0, 0.04 + (i * (H - 0.06)) / 9, 1.35, '#dcd9cf'))
  for (const x of [-W, W]) { for (let i = 1; i < 6; i++) net.push(box(0.012, H - 0.06, 0.012, x, H / 2, (i * 1.35) / 6, '#dcd9cf')); for (let i = 0; i < 10; i++) net.push(box(0.012, 0.012, 1.35, x, 0.04 + (i * (H - 0.06)) / 9, 0.675, '#dcd9cf')) }
  const goal = mk(built(pole(0.06, H, -W, H / 2, 0, '#f3f0e8'), pole(0.06, H, W, H / 2, 0, '#f3f0e8'), bar(0.06, W * 2 + 0.12, H, 0, '#f3f0e8'), ...net), o.paint, 'goal', G); goal.position.set(0.2, GRASS, GOAL); goal.castShadow = false
  // where the ball pushed it: the net is still out behind it
  const kick = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', G)

  // a big man's handkerchief, bunched in his fist and hanging from it
  const hanky = mk(built(part(new THREE.SphereGeometry(0.042, 14, 10).scale(1.15, 0.8, 0.75), LOOK.paper, 'cloth'), part((() => { const g = new THREE.PlaneGeometry(0.15, 0.15, 8, 6).translate(0, -0.085, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, 0.014 * Math.sin(p.getX(i) * 70) * (0.4 - p.getY(i) * 4)); g.computeVertexNormals(); return g })(), LOOK.paper, 'cloth')), o.paint, 'handkerchief', G); hanky.visible = false; const palm = new THREE.Vector3(), way = new THREE.Vector3()

  const near: [number, number, number, number][] = [[1.02, 0.42, 0.5, 1], [-1.42, 0.5, -0.4, 0], [1.6, 0.1, 0.4, 0], [-1.95, 0.05, -0.3, 1], [1.75, -0.75, 0.2, 1], [-1.8, -0.85, -0.2, 0]]
  /* the people: three steps of backs, some of them in hats, and their hats in the air */
  const folk = crowd(G, lite ? 34 : 60, {step: true, up: true}), feet = shades(lite ? 70 : 110, G, 'feet')
  const cap = built(part(new THREE.SphereGeometry(0.13, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1.12), LOOK.coat2, 'cloth'), part(new THREE.CylinderGeometry(0.128, 0.134, 0.02, 16).scale(1, 1, 1.12), LOOK.coat2, 'cloth'), part(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 14, 1, false, 0, Math.PI).rotateY(-Math.PI / 2).translate(0, 0.0, 0.11), LOOK.coat2, 'cloth')), caps = inst(cap, o.paint, 7, 'caps', G)
  const paper = inst(built(box(0.085, 0.004, 0.12, 0, 0, 0, '#ffffff')), o.basic({color: LOOK.paperShade, transparent: false}), lite ? 30 : 60, 'paper', G, true)
  const all = [caps, paper, feet, ...folk.step, ...folk.up]

  let asked: Promise<unknown> | null = null
  const ask = () => { end.need(); if (typeof window === 'undefined' || asked) return
    asked = Promise.all([piece('touch', grass, {...TOWN, turf: '#547a49', grass: '#48703f', track: '#8a5a48'}, GAIN.day), dress(folk)]).then(x => { if (x.includes(false)) asked = null }, () => { asked = null }) }
  type Folk = typeof folk
  const body = (c: Folk, i: number, u: number, y: number, v: number, yaw: number, up: boolean, tint: string, size = 1, go = WAIT) => { const w = mod(i, 4), im = (up && c.up[w]?.userData.in ? c.up : c.step)[w]; if (!im?.userData.in) return; const n = more(im, {u, y, v}, size, yaw + Math.PI, 0, tint, 0.95); if (im === c.step[w] && n >= 0) c.go[w]?.setX(n, go) }

  return {
    group: G, need: ask, come: async () => { ask(); await Promise.all([asked, end.come()]) }, terrace: () => ACROSS,
    draw(f: ArenaFrame) {
      const s = f.scene as LiftScene; if (s.k !== 'lift') return
      clear(...all); grass.visible = !!grass.userData.in; const T = f.still ? 1.3 : f.filmT !== undefined ? f.t : s.w, film = f.filmT !== undefined
      // everybody else is in the same slow second as he is: their arms stop, their paper hangs
      const j = (k: number, q: number) => (f.still ? 0.4 : Math.abs(Math.sin(T * k + q))) * (1 - 0.7 * s.slow)
      end.group.position.set(0, GRASS + 0.1, ACROSS); end.update({lift: [0.7, 1, 0.7], roar: s.roar, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still})
      // before them, on the three steps down: a shoulder apart, and nobody stands in front of the man who cries
      for (let r = 0; r < ROWS; r++) for (let i = 0; i < (lite ? 9 : 15); i++) { const id = r * 31 + i, u = (i - (lite ? 4 : 7)) * 0.6 + (r % 2 ? 0.3 : 0) + 0.12 * (wob(id) - 0.5), v = FIRST + r * RUN + 0.1 * wob(id + 5)
        if ((r === 1 && Math.abs(u - AT.man.u) < 0.62) || (r === 0 && Math.abs(u - AT.man.u + 0.1) < 0.34)) continue
        /* (nobody's arms go up right behind the two of them: they read as theirs) */ const up = wob(id + 9) > (Math.abs(u) < 1 ? (r ? 0.8 : 2) : 0.45), y = -(r + 1) * RISE + (up ? 0.12 * j(6.3, id) : 0); more(feet, {u, y: -(r + 1) * RISE + 0.012, v}, 0.86); body(folk, id + r, u, y, v, 0.25 * (wob(id + 3) - 0.5), up, wob(id + 2) > 0.55 ? pick(id * 5 + 3) : COATS[id % 6]!, 0.95 + 0.07 * wob(id + 4)) }
      // and on his own step: to both sides, off the middle of the picture, and one coat on each side of the lens
      near.forEach(([u, v, yaw, up], i) => { more(feet, {u, y: 0.012, v}, 0.88); body(folk, i + 1, u, up ? 0.1 * j(6, i) : 0, v, yaw, !!up, COATS[(i * 2 + 1) % 6]!, 1) })
      for (const c of f.cast) if (c.who !== 'mate' || c.at.y < 0.05) more(feet, {u: c.at.u, y: (c.who.startsWith('play') ? GRASS : c.who === 'guard:0' ? -2 * RISE : 0) + 0.014, v: c.at.v}, 0.8)
      more(feet, {u: BOY.u, y: 0.014, v: BOY.v}, 0.62 - 0.2 * Math.min(1, s.y))
      // the ball: it came down in the net, and it has not stopped
      const b = AT.net; kick.geometry = o.ball.geometry; kick.material = o.ball.material; kick.position.set(-b.u, GRASS + 0.15, b.v); kick.rotation.set(-(f.still ? 1 : f.t) * 7, 0.4, 0); kick.scale.setScalar(1.35); more(feet, {u: b.u, y: GRASS + 0.02, v: b.v}, 0.42)
      // what goes up when it goes in: hats, one of them beside him; paper all the time
      if (!film && s.slow < 0.3) for (let i = 0; i < 7; i++) { const k = i < 2 && s.air > 0 ? s.y + 0.2 + 0.25 * i : 0.62 * Math.max(0, Math.sin((f.still ? 0.8 : T * 1.7) + i * 1.9)), u = [-0.7, 0.95, -1.3, 1.25, 0.1, -0.5, 1.9][i]!, v = [1.6, 1.9, 1.9, 2.0, 2.6, 2.9, 1.1][i]!; if (k > 0.03) more(caps, {u, y: 1.62 - 0.2 * i * 0.3 + k, v}, 1, i * 1.3 + T * (1 - 0.8 * s.slow), 0.5 * Math.sin(T * 2 + i), undefined, 1, 0.5 + 0.4 * Math.sin(T * 1.6 + i)) }
      for (let i = 0; i < (lite ? 30 : 60); i++) { const q = mod(wob(i) + T * 0.09 * (0.6 + wob(i + 9)), 1); more(paper, {u: (wob(i * 3) - 0.5) * 5 + 0.25 * Math.sin(T * 1.3 + i), y: 3.9 - 4.2 * q, v: (s.slow > 0.3 ? 4.2 : 0.9) + 6.5 * wob(i * 7)}, 1, T * 2 + i, T * 3 * (0.4 + wob(i)) + i, LOOK.paper, 1) }
      for (const a of folk.go) if (a) a.needsUpdate = true
      sent(...all)
    },
    // what he holds to his eyes is in the hand that holds it
    hold(f: ArenaFrame, grip: Grip) {
      if (f.scene.k !== 'lift') return
      hanky.visible = grip('guard:0', 'r', palm, way); if (!hanky.visible) return
      G.updateWorldMatrix(true, false); G.worldToLocal(palm); hanky.position.set(palm.x, palm.y - 0.01, palm.z - 0.012); hanky.rotation.set(0.2, 0.25, 0.12)
    },
  }
}
