/**
 * LIFE · the acts in the street — CAN YOU SEE?, drawn (`lib/life/hood/acts3d/lines.ts`). The first steps of an end, seen from the
 * pitch: a low wall with the town's bills on it, the row of big ones, the row of small ones, and more coats going up behind
 * them. Everything is built on both sides, for the one time it is looked at from behind the smallest: a goal, a touch line, the
 * houses over the far fence. `little` is a pitch with a line and a fence and no stand. The people are the street's own; here is
 * only the place, the ball that goes by, and a hat. No lamp is added: the green on the last face is the grass, painted softly.
 */
import * as THREE from 'three'
import {FLOOR, RISE, ROW, type LinesScene} from '@/lib/life/hood/acts3d/lines'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {pin, pinUp} from '../look/housePrint'
import {GAIN, TOWN, toned, type Finish} from './film'
import {WAIT} from './set'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6] as const, HOUSES = ['#b3a99e', '#9fa6a4', '#a3968c', '#8f9a9c', '#ada6a0'] as const
/** how many steps go up, and how wide they are; the far goal, the far fence */
const ROWS = 7, WIDE = 26, GOAL = -23, FAR = -36, WALL = {v: -0.64, h: 0.86}
const palm = new THREE.Vector3(), way = new THREE.Vector3(), c3 = new THREE.Color()
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n

export function drawLines(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, more, clear, sent, part, built, shades, cues, crowd, dress, pick} = bench
  const G = group('acts3d-lines'), stand = new THREE.Group(), flat = new THREE.Group(); stand.name = 'the-steps'; flat.name = 'the-pitch-side'; G.add(stand, flat)
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.day[as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as), as)
  const pole = (r: number, h: number, u: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.CylinderGeometry(r, r, h, 8).translate(-u, y, v), say(paint, as), as), bar = (r: number, w: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.CylinderGeometry(r, r, w, 8).rotateZ(Math.PI / 2).translate(0, y, v), say(paint, as), as)

  /* ─── the pitch, and what is over it ─── */
  film.ground('grass', G, {hour: 'day'})
  // the far fence, the houses behind it, three trees: what a tall man sees
  mk(built(box(44, 1.3, 0.12, 0, 0.62, FAR + 2, '#8c8f8d', 'concrete'), ...Array.from({length: 11}, (_, i) => { const h = 3.6 + 3.4 * wob(i + 3), w = 3.6 + 1.6 * wob(i + 8); return box(w, h, 2.4, (i - 5) * 4.4, h / 2, FAR - 1.5 - 2 * wob(i), HOUSES[i % HOUSES.length]!, 'plaster') })), film.stone, 'over-the-fence', G).castShadow = false
  const trees = (list: readonly (readonly [number, number, number])[]) => list.flatMap(([u, v, k], i) => [pole(0.12 * k, 2.4 * k, u, 1.2 * k, v, TOWN.bark, 'wood'), ...[0, 1, 2].map(j => part(new THREE.IcosahedronGeometry((0.95 + 0.25 * wob(i * 3 + j)) * k, 1).translate(-(u + (j - 1) * 0.75 * k), (2.9 + 0.5 * wob(i + j * 5)) * k, v + 0.3 * j), say(j % 2 ? '#4c6b47' : '#577650', 'plain'), 'plain'))])
  const W = 3.3, H = 2.3, white = '#e9e7e2', net = [...Array.from({length: 16}, (_, i) => box(0.014, H, 0.014, -W + (i * W * 2) / 15, H / 2, -1.2, '#cfcfca', 'plain')), ...Array.from({length: 6}, (_, i) => box(W * 2, 0.014, 0.014, 0, 0.1 + (i * H) / 6, -1.2, '#cfcfca', 'plain'))]
  const goal = mk(built(pole(0.06, H, -W, H / 2, 0, white, 'steel'), pole(0.06, H, W, H / 2, 0, white, 'steel'), bar(0.06, W * 2 + 0.12, H, 0, white, 'steel'), ...net), film.paint, 'goal', G); goal.position.set(-0.6, 0, GOAL); goal.castShadow = false
  mk(built(...trees([[-9, FAR + 4, 1.5], [-2.5, FAR + 3.4, 1.2], [8, FAR + 4.4, 1.6]])), film.paint, 'far-trees', G).castShadow = false

  /* ─── the steps ─── */
  const F = FLOOR.steps, tread = (r: number) => [box(WIDE, F + r * RISE, ROW, 0, (F + r * RISE) / 2 - 0.02, r * ROW, LOOK.concreteHi, 'concrete'), box(WIDE, 0.014, 0.07, 0, F + r * RISE - 0.018, r * ROW - ROW / 2 + 0.04, TOWN.line, 'concrete')]
  // the path he stands on, the wall before the first row, the steps, and the wall they lean against at the top
  const steps = mk(built(box(WIDE, 0.05, 2.3, 0, -0.022, -1.75, TOWN.pave, 'pave'), box(WIDE, WALL.h, 0.14, 0, WALL.h / 2, WALL.v, LOOK.concreteHi, 'concrete'), box(WIDE, 0.05, 0.2, 0, WALL.h, WALL.v, TOWN.concrete, 'concrete'), ...Array.from({length: ROWS}, (_, r) => tread(r)).flat(), box(WIDE, 3.2, 0.2, 0, F + ROWS * RISE + 1.4, ROWS * ROW - 0.3, HOUSES[0], 'plaster'), box(WIDE, 0.09, 0.3, 0, F + ROWS * RISE + 3.04, ROWS * ROW - 0.3, TOWN.concrete, 'concrete')), film.stone, 'steps', stand); steps.receiveShadow = true
  stand.add(pinUp([pin('p-street', 'z-', -2.0, 0.44, WALL.v - 0.078, 0.6, 0.02), pin('p-band', 'z-', 2.1, 0.44, WALL.v - 0.078, 0.6, -0.03), pin('p-sea', 'z-', 3.4, 0.45, WALL.v - 0.078, 0.5, 0.02)], o.paper(), 'lines-bills', keep))
  const chalk = (v: number, into: THREE.Object3D) => { const m = mk(built(box(WIDE, 0.008, 0.1, 0, -0.022, v, TOWN.line, 'plain')), film.stone, 'touch-line', into); m.castShadow = false }
  chalk(-3.15, stand)

  /* ─── the pitch with no stand: a line, a fence they left their bags at, and the trees of the next street ─── */
  chalk(-0.62, flat)
  mk(built(...Array.from({length: 11}, (_, i) => pole(0.035, 1.1, (i - 5) * 2, 0.52, 3.6, LOOK.steel, 'steel')), bar(0.026, 20, 1.04, 3.6, LOOK.steelHi, 'steel'), bar(0.02, 20, 0.55, 3.6, LOOK.steelHi, 'steel'), ...trees([[-4.4, 7.4, 1.25], [-1.1, 8.6, 1.05], [2.3, 7.8, 1.3], [5.6, 8.8, 1.1], [-8, 8.4, 1.3], [8.8, 7.6, 1.2]])), film.paint, 'fence', flat)
  mk(built(...Array.from({length: 7}, (_, i) => { const h = 4.4 + 2.6 * wob(i + 21); return box(4.6, h, 2, (i - 3) * 4.8, h / 2, 12.5, HOUSES[(i + 2) % HOUSES.length]!, 'plaster') })), film.stone, 'next-street', flat).castShadow = false

  /* ─── what moves ─── */
  const kick = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', G); kick.visible = false; kick.castShadow = true
  // an old man's hat with a brim: it sits on him, it goes up when he is asked, and at the end it is on somebody it does not fit
  const felt = '#6a6460', hat = mk(built(part(new THREE.CylinderGeometry(0.098, 0.112, 0.105, 20, 1).translate(0, 0.055, 0), say(felt, 'cloth'), 'cloth'), part(new THREE.SphereGeometry(0.099, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1).translate(0, 0.106, 0), say(felt, 'cloth'), 'cloth'), part(new THREE.CylinderGeometry(0.114, 0.115, 0.03, 20, 1, true).translate(0, 0.02, 0), say('#3b3a3c', 'cloth'), 'cloth'), part(new THREE.CylinderGeometry(0.168, 0.162, 0.01, 24).scale(1, 1, 1.08), say(felt, 'cloth'), 'cloth')), film.paint, 'hat', G); hat.castShadow = true; hat.visible = false
  const folk = crowd(G, lite ? 34 : 60, {step: true}), feet = shades(lite ? 50 : 76, G, 'feet'), marks = cues(2, G, 'marks')
  // the grass, given back to the last face: a soft green over it, no light
  const green = '#8fbd88', mGreen = o.basic({map: o.soft, color: green, opacity: 0.16}), bounce = mk(keep(new THREE.PlaneGeometry(1, 1)), mGreen, 'grass-on-a-face', G); bounce.visible = false; bounce.castShadow = false; bounce.renderOrder = 6
  const all = [feet, marks, ...folk.step], may = !o.banned(green)

  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return; asked = dress(folk).catch(() => { setTimeout(() => { asked = null }, 5000) }) }
  /** one more coat, looking at the pitch (the crowd's bodies look the other way until they are given half a turn: this is that half) */
  const body = (id: number, u: number, y: number, v: number) => { const w = mod(id, folk.step.length || 1), im = folk.step[w]; more(feet, {u, y: y + 0.012, v}, 0.84); if (!im?.userData.in) return; const n = more(im, {u, y, v}, 0.95 + 0.07 * wob(id + 4), 0.3 * (wob(id + 3) - 0.5), 0, wob(id + 2) > 0.7 ? pick(id * 5 + 3) : COATS[id % 6]!, 0.95); if (n >= 0) folk.go[w]?.setX(n, WAIT) }

  function draw(f: ArenaFrame): void {
    const s = f.scene as LinesScene; if (s.k !== 'lines') return
    const little = s.v === 'little', behind = f.cam.at.v > 0, playing = f.filmT === undefined || f.filmT === null; stand.visible = !little; flat.visible = little; clear(...all)
    /* the others: up behind them, and at both ends of their two rows; nobody of them stands where he could be asked */
    if (little) { [[-2.5, 0.05], [2.45, 0.2], [-3.4, 0.5], [3.3, 0.1], [2.95, 1.1], [-4.2, 0.2]].forEach(([u, v], i) => body(i + 2, u!, 0, v!)) }
    else { let left = lite ? 34 : 60; const at = (id: number, u: number, r: number) => { if (left-- > 0) body(id, u, F + r * RISE, r * ROW + 0.08 * (wob(id + 5) - 0.5)) }
      for (const r of [0, 1]) for (const k of [-1, 1]) for (let i = 0; i < (lite ? 2 : 3); i++) at(r * 17 + i * 3 + (k > 0 ? 1 : 0), k * (2.15 + i * 0.74 + 0.1 * wob(i + r)), r)
      for (let r = 2; r < ROWS; r++) { const n = lite ? (r < 4 ? 6 : 5) : 9; for (let i = 0; i < n; i++) { const id = r * 31 + i, u = (i - (n - 1) / 2) * 0.74 + (r % 2 ? 0.2 : -0.12) + 0.12 * (wob(id) - 0.5); if (behind && r < 6 && Math.abs(u) < 1.9) continue; if (r < 6 || wob(id + 11) > 0.35) at(id, u, r) } } }
    const y0 = (a: {at: L3}) => a.at.y + 0.013; for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: y0(a), v: a.at.v}, [0.6, 1, 0.48])
    /* the ball */
    kick.visible = !!s.ball; if (s.ball) { kick.geometry = o.ball.geometry; kick.material = o.ball.material; kick.position.set(-s.ball.u, s.ball.y, s.ball.v); kick.rotation.set(0.3, 0, s.roll); more(feet, {u: s.ball.u, y: 0.012, v: s.ball.v}, 0.34) }
    /* whom the buttons are at */
    if (playing && s.pick >= 0) { const m = s.men[s.pick]!; more(marks, {u: m.u, y: s.floor + m.h + 0.26, v: m.v - 0.05}, 0.2, 0, 0, o.accent, 1) }
    if (s.done) film.over()
    const it = s.small.find(k => k.who === s.star); bounce.visible = s.near && may && !!it
    if (it && bounce.visible) { const y = it.y + it.h * 0.86, du = f.cam.at.u - it.u, dy = f.cam.at.y - y, dv = f.cam.at.v - it.v, l = Math.hypot(du, dy, dv) || 1, k = 0.2 / l; bounce.position.set(-(it.u + du * k), y + dy * k, it.v + dv * k); bounce.rotation.set(0, Math.atan2(-du, dv), 0); bounce.scale.set(0.42, 0.42, 1) }
    wear(s, f); for (const g of folk.go) if (g) g.needsUpdate = true
    sent(...all)
  }
  /** the hat where a head is, before anybody has told us where the head is */
  function wear(s: LinesScene, f: ArenaFrame): void {
    const a = f.cast.find(c => c.who === s.hat.on), h = s.men.find(m => m.who === s.hat.on)?.h ?? s.small.find(m => m.who === s.hat.on)?.h; hat.visible = !!a && !!h; if (!a || !h) return
    hat.position.set(-a.at.u, a.at.y + h * 0.945, a.at.v); hat.rotation.set(0.05, a.face, 0, 'YXZ'); hat.scale.setScalar(1)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as LinesScene; if (s.k !== 'lines' || !hat.visible) return
      const a = f.cast.find(c => c.who === s.hat.on), at = (side: 'r' | 'h') => { if (!grip(s.hat.on, side, palm, way)) return false; G.updateWorldMatrix(true, false); G.worldToLocal(palm); return true }; if (!a) return
      if (s.hat.hand) { if (at('r')) { hat.position.set(palm.x, palm.y - 0.02, palm.z - 0.05); hat.rotation.set(0.35, a.face, 0.12, 'YXZ') } return }
      // on a small head it goes down to the eyebrows and a little to one side; on his own it goes up with his hand
      if (at('h')) { const own = s.men.some(m => m.who === s.hat.on), look = a.face + (a.pose.lookY ?? 0); hat.position.set(palm.x, palm.y + (own ? 0.05 * s.hat.up : 0.005), palm.z); hat.rotation.set(own ? 0.04 : -0.1, look, own ? 0 : 0.09, 'YXZ'); hat.scale.setScalar(own ? 1 : 1.1) }
    }}
}
