/**
 * LIFE · the acts in the street — HIS TURN TO CARRY (mini-games wave 6): a small one on his shoulders at the first match, his
 * father in the seat beside him with a glass of tea between them, the first bus he runs himself
 * (`lib/life/hood/acts3d/{shoulders,drive,bus}.ts`). Built on the ultras' bench: the pitch and the end across from it, a
 * road between two towns, a coach with its belly open. No new light.
 */
import * as THREE from 'three'
import type {ArenaFrame, BusScene, L3, RideScene, UpScene} from '@/lib/life/hood/acts3d/types'
import {BUS, BUS_NEAR, DOOR, queueAt, type Goods} from '@/lib/life/hood/acts3d/bus'
import {UP} from '@/lib/life/hood/acts3d/shoulders'
import {WAIT, type End, type SetId} from './set'
import type {Bench} from './ultras'
import {wristwatch} from './watch'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type LastKind = 'up' | 'ride' | 'bus'
export const isLast = (k: string): k is LastKind => k === 'up' || k === 'ride' || k === 'bus'
export type Last = {groups: Record<LastKind, THREE.Group>; need(k: LastKind): void; come(k: LastKind): Promise<unknown>; draw(f: ArenaFrame): void}

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
const DAY = {wood: 1.35, door: 1.35, plaster: 1.35, concrete: 1.3, club: 1.35, paper: 1.3, line: 1.35, dark: 1.4, steel: 1.35, pave: 1.4, grass: 1.5, turf: 1.5, track: 1.35, leaf: 1.4, worn: 1.35, bark: 1.3, glow: 1.9, awning: 1.35, sky: 1.5, red: 1.4, pane: 1.4, skin: 1.3}
const GOODS: readonly Goods[] = ['cooler', 'drum', 'poles', 'scarves', 'cake', 'bag', 'horn']
/** how far below the old concrete the pitch lies */
const DOWN = 0.75

export function createLast(o: {
  keep: Keep; lite: boolean; bench: Bench; end: End; farEnd: number; ball: THREE.Mesh; cA: string; cB: string; accent: string; chalk: string; dark: string; warn: string; paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; blob: THREE.Texture; ring: THREE.Texture
}): Last {
  const {lite} = o, {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, gBox, gPlane, gFlat, TOWN, crowd, dress, pick} = o.bench
  const groups = {up: group('acts3d-up'), ride: group('acts3d-ride'), bus: group('acts3d-bus')}
  const round = o.basic({color: o.dark, transparent: false}); round.depthWrite = true; for (const g of [groups.up, groups.bus]) { const m = mk(gFlat, round, 'round', g); m.position.set(0, -1.1, 8); m.scale.set(140, 1, 140) }
  const facing = (n: number, name: string, g: THREE.Object3D) => inst(gPlane, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), n, name, g, true)
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)
  const pole = (r: number, h: number, x: number, y: number, z: number, c: string) => part(new THREE.CylinderGeometry(r, r, h, 8).translate(x, y, z), c)

  /* ─── ON HIS SHOULDERS ─── */
  const U = groups.up, grass = mk(gBox, o.paint, 'touch', U), heads = crowd(U, lite ? 16 : 24, {step: true, up: true}), men = crowd(U, 7, {step: true, up: true}), soles = pools(lite ? 40 : 60, U, 'feet', o.blob, false), sight = pools(4, U, 'sight', o.ring, false), eyes = glows(12, U, 'his-look'), here = pools(2, U, 'stand', o.ring, false), kick = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', U)
  const terrace = mk(built(box(30, 0.5, 9, 0, -0.262, -2.05, '#a7a298'), box(30, 1.2, 0.18, 0, -0.45, 2.5, '#8d8981'), box(30, 0.05, 0.3, 0, 0.0, 2.36, '#c9c5ba')), o.stone, 'old-step', U)
  const rail = mk(built(...[-6, -4, -2, 0, 2, 4, 6].map(x => pole(0.03, 1.0, x, 0.5, 2.5, '#7c858c')), ...[0.55, 1.0].map(y => part(new THREE.CylinderGeometry(0.028, 0.028, 26, 8).rotateZ(Math.PI / 2).translate(0, y, 2.5), '#8b949b'))), o.paint, 'rail', U)
  const goal = mk(built(pole(0.06, 2.3, -3.2, 1.15, 0, '#f0ede4'), pole(0.06, 2.3, 3.2, 1.15, 0, '#f0ede4'), part(new THREE.CylinderGeometry(0.06, 0.06, 6.5, 8).rotateZ(Math.PI / 2).translate(0, 2.3, 0), '#f0ede4'), ...Array.from({length: 17}, (_, i) => box(0.018, 2.25, 0.018, -3.2 + i * 0.4, 1.12, 0.9, '#cfccc2')), ...Array.from({length: 7}, (_, i) => box(6.4, 0.018, 0.018, 0, 0.15 + i * 0.34, 0.9, '#cfccc2'))), o.paint, 'goal', U)
  const cups = inst(built(part(new THREE.CylinderGeometry(0.05, 0.036, 0.13, 10), '#efe9dc')), o.paint, 8, 'cups', U), tray = mk(built(box(0.62, 0.03, 0.42, 0, 0, 0, '#a8493c'), box(0.62, 0.06, 0.02, 0, 0.03, 0.2, '#a8493c'), box(0.62, 0.06, 0.02, 0, 0.03, -0.2, '#a8493c')), o.paint, 'tray', U)
  terrace.receiveShadow = grass.receiveShadow = true; grass.position.set(0, -DOWN, 2.9); goal.position.set(-1.2, -DOWN, 15.6); rail.position.y = 0
  function drawUp(s: UpScene, f: ArenaFrame) {
    clear(soles, sight, eyes, here, cups, ...heads.step, ...heads.up, ...men.step, ...men.up); grass.visible = !!grass.userData.in
    o.end.group.position.set(0, -DOWN, o.farEnd + 2.4); const X = s.sight, k = X?.k, t = X?.t ?? 0, wild = k === 'roar' && t > 1.2 ? Math.min(1, (t - 1.2) * 3) : 0
    o.end.update({lift: [s.roar, Math.max(s.roar, wild), s.roar], roar: s.roar, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still})
    const person = (c: typeof men, i: number, u: number, y: number, v: number, yaw: number, go: number, up: boolean, tint: string, size = 1, k = 1) => { const w = i % 4, im = (up && c.up[w]?.userData.in ? c.up : c.step)[w]; if (!im?.userData.in) return; const n = more(im, {u, y, v}, size, yaw, 0, tint, k); if (im === c.step[w] && n >= 0) c.go[w]?.setX(n, go); more(soles, {u, y: y + 0.024, v}, 0.8) }
    // the backs in front of them, who sway, and throw their arms up at the wrong moment
    s.backs.forEach((b, i) => { more(soles, {u: b.u, y: 0.024, v: UP.rowV}, 0.8); if (i < 5) return; const up = b.up > 0.5; person(heads, b.who, b.u, up && !f.still ? 0.1 * Math.abs(Math.sin(f.t * 7 + i)) : 0, UP.rowV, Math.PI, WAIT, up, pick(i * 5 + 2), 1.0, 0.92) })
    // the rest of the step: beside them, behind the row, never between them and the pitch
    for (let i = 0; i < (lite ? 12 : 22); i++) { const side = i % 2 ? 1 : -1, u = side * (2.55 + 0.62 * Math.floor(i / 4) + 0.2 * wob(i)), v = [0.1, 1.35][Math.floor(i / 2) % 2]! + 0.25 * wob(i * 3), up = wild > 0.5 && wob(i) > 0.25; person(heads, i + 1, u, up && !f.still ? 0.11 * Math.abs(Math.sin(f.t * 6.4 + i)) : 0, v, Math.PI, WAIT, up, pick(i * 3 + 9), 0.98, 0.92) }
    // eleven a side, or as many as a small one can count: the pitch goes on whether he looks or not
    const T = f.still ? 3 : f.t, g = -DOWN, run = (i: number, u: number, v: number, yaw: number, speed: number, ours: boolean, up = false) => person(men, i % 3, u, g, v, yaw, mod(T * speed / 1.45 + wob(i), 1), up, ours ? o.cA : i % 2 ? '#e9e5da' : '#e2ddd0')
    if (k === 'walkout' && X) for (let i = 0; i < 10; i++) { const row = i % 2, at = Math.min(1, t / 6), lead = Math.floor(i / 2); run(i, X.u + 4.6 * at - lead * 0.95 - 0.5 + 1.2, X.v + (row ? 0.55 : -0.55), -Math.PI / 2, t < 6 ? 1.1 : 0.02, !!row) }
    else for (let i = 0; i < 9; i++) { const u = -5.4 + 1.35 * i + 0.9 * Math.sin(T * 0.4 + i * 2.1), v = 6.2 + (i % 3) * 2.6 + 0.8 * Math.cos(T * 0.33 + i), near = k === 'roar' && t > 1.3 && i % 2 === 0, w = Math.min(1, (t - 1.3) / 1.4); run(i, near ? u + (X!.u - 0.5 + 0.35 * (i % 4) - u) * w : u, near ? v + (X!.v - 0.6 + 0.3 * (i % 3) - v) * w : v, near ? Math.PI : Math.sin(T * 0.3 + i) * 2, near && w >= 1 ? 0.02 : 1.7, i % 2 === 0, near && w > 0.8) }
    // what there is to see
    let b: L3 = {u: 2.4 * Math.sin(T * 0.5), y: g + 0.12, v: 9 + 2.6 * Math.cos(T * 0.37)}
    if (X) { const q = Math.min(1, t / 1.2)
      if (k === 'keeper') { const hop = Math.abs(Math.sin(t * 2.6)); person(men, 3, X.u + 0.7 * Math.sin(t * 1.3), g + 0.5 * hop, X.v, Math.PI, WAIT, hop > 0.3, '#5f8f6d' === o.cA ? '#e9e5da' : '#4b6f86'); b = {u: X.u + 0.7 * Math.sin(t * 1.3), y: g + 1.9 + 0.8 * hop, v: X.v - 0.3} }
      if (k === 'corner') { const c = mod(t, 3) / 1.5; person(men, 2, X.u + 0.3, g, X.v - 0.5, Math.PI * 0.7, mod(t, 1), false, o.cA); b = c < 1 ? {u: X.u + (1.2 - X.u) * c, y: g + 0.12 + 7.6 * c * (1 - c), v: X.v + 4 * c} : {u: X.u, y: g + 0.12, v: X.v} }
      if (k === 'miss') b = {u: X.u + 2.4 * q, y: g + 0.2 + 5.2 * q, v: X.v - 2.5 + 7.6 * Math.min(1.5, t / 1.2)}
      if (k === 'roar') b = q < 1 ? {u: X.u - 1.6 + 1.9 * q, y: g + 0.2 + 1.5 * q, v: X.v - 2 + 4.9 * q} : {u: X.u + 0.3, y: g + 0.13 + 0.4 * Math.max(0, 1.9 - t), v: X.v + 3.3}
      if (k === 'tray') { person(men, 1, X.u, g + 0.42, X.v + 0.75, 0.3 * Math.sin(t * 3), WAIT, false, '#e4ddcf'); const fall = Math.max(0, t - 0.9); for (let i = 0; i < 7; i++) { const w = Math.max(0, fall - i * 0.05), y = Math.max(g + 0.08, 0.75 + 0.9 * w - 4.6 * w * w); more(cups, {u: X.u + (i - 3) * 0.09 + (i - 3) * 0.5 * Math.min(0.9, w), y, v: X.v + 0.35 - 0.3 * Math.min(0.9, w)}, 1.1, i, y > g + 0.1 ? w * 9 : 1.5) } tray.position.set(-X.u, Math.max(g + 0.04, 0.66 - 4.4 * fall * fall), X.v + 0.32); tray.rotation.set(0, 0, Math.min(1.2, fall * 3)) } }
    tray.visible = k === 'tray'; kick.geometry = o.ball.geometry; kick.material = o.ball.material; kick.position.set(-b.u, b.y, b.v); kick.rotation.set(f.t * 4, f.t, 0); kick.scale.setScalar(1.35); more(soles, {u: b.u, y: g + 0.03, v: b.v}, 0.5)
    if (s.phase !== 'watch' || f.t < 0.05) { sent(soles, sight, eyes, here, cups, ...heads.step, ...heads.up, ...men.step, ...men.up); for (const c of [heads, men]) for (const a of c.go) if (a) a.needsUpdate = true; return }
    // what is worth seeing has a ring about it; it closes while he sees it. A line runs from his eyes to it, and breaks on a head
    if (X) { const at = {u: X.u, y: (k === 'tray' ? g + 0.44 : g) + 0.05, v: X.v}, clearWay = X.open > 0.35, on = clearWay && X.shown && !s.blind; more(sight, at, 2.7 + (f.still ? 0 : 0.12 * Math.sin(f.t * 4)), 0, 0, o.chalk, 0.75); more(sight, at, 2.7 - 1.7 * X.got, 0, 0, on ? o.accent : clearWay ? o.chalk : o.warn, 1)
      for (let i = 1; i < 11; i++) { const q = i / 11, a: L3 = {u: s.u, y: UP.eyeY, v: 0.2}; more(eyes, {u: a.u + (at.u - a.u) * q, y: a.y + (at.y + 0.4 - a.y) * q, v: a.v + (at.v - a.v) * q}, 0.1 + 0.02 * i, 0, 0, clearWay ? o.accent : o.warn, 0.4 + 0.5 * X.open) } }
    if (s.point) more(sight, {u: s.look.u, y: g + 0.06, v: s.look.v}, 1.0, 0, 0, o.accent, 0.8)
    more(here, {u: s.u, y: 0.03, v: 0}, 1.25 + 0.3 * Math.abs(s.tip), 0, 0, Math.abs(s.tip) > 0.6 ? o.warn : o.chalk, 0.35 + 0.65 * Math.abs(s.tip))
    for (const c of [heads, men]) for (const a of c.go) if (a) a.needsUpdate = true
    sent(soles, sight, eyes, here, cups, ...heads.step, ...heads.up, ...men.step, ...men.up)
  }

  /* ─── THE SEAT BESIDE HIM ─── */
  const R = groups.ride, car = mk(gBox, o.paint, 'front', R), road = inst(gBox, o.paint, 6, 'highway', R), post = inst(gBox, o.paint, 2, 'lights', R), bump = inst(gBox, o.paint, 2, 'hump', R), truck = mk(gBox, o.paint, 'lorry', R), stop = mk(gBox, o.stone, 'halt', R), other = inst(gBox, o.paint, 3, 'oncoming', R), lamps = glows(14, R, 'lamps'), under = pools(8, R, 'feet', o.blob, false), about = pools(3, R, 'glass', o.ring, false), beside = crowd(R, 3, {step: true})
  // the glass: a waist, a saucer of tin under it, the tea a thing of its own that leans when the car does
  const glass = mk(built(part(new THREE.CylinderGeometry(0.034, 0.027, 0.095, 16, 1, true).translate(0, 0.05, 0), '#dfe9ea'), part(new THREE.TorusGeometry(0.034, 0.0022, 6, 20).rotateX(Math.PI / 2).translate(0, 0.098, 0), '#ffffff')), o.basic({vertexColors: true, transparent: true, opacity: 0.3}), 'tea-glass', R)
  const saucer = mk(built(part(new THREE.CylinderGeometry(0.056, 0.05, 0.007, 20).translate(0, 0.002, 0), '#aeb6bb')), o.paint, 'saucer', R)
  const tea = mk(built(part(new THREE.CylinderGeometry(0.0305, 0.025, 1, 16).translate(0, 0.5, 0), '#8e4320')), o.paint, 'tea', R), drops = inst(built(part(new THREE.SphereGeometry(0.008, 6, 5), '#8e4320')), o.paint, 8, 'drops', R); let spilt = -9, last = 0
  function drawRide(s: RideScene, f: ArenaFrame) {
    clear(road, post, bump, other, lamps, under, about, drops, ...beside.step)
    const first = Math.floor((s.x - 24) / 24); for (let i = 0; i < 6; i++) more(road, {u: 0, y: 0, v: (first + i) * 24 - s.x})
    const rock = f.still ? 0 : 0.004 * Math.sin(f.t * 13) * Math.min(1, s.v / 10); car.visible = !!car.userData.in; car.position.y = rock; car.rotation.x = -s.a * 0.004
    for (const b of s.road) { if (b.d < -8 || b.d > 118) continue
      if (b.k === 'hump') { more(bump, {u: 0, y: 0, v: b.d}); continue }
      more(post, {u: 0, y: 0, v: b.d}); for (const [u, y] of [[0.2, 4.2], [2.35, 2.6]] as const) { const c = b.red ? '#e2593f' : '#7fc9a4', yy = y + (b.red ? 0.28 : -0.28); more(lamps, {u, y: yy, v: b.d - 0.16}, 0.3, 0, 0, c, 1); more(lamps, {u, y: yy, v: b.d - 0.18}, 0.95 + 0.01 * b.d, 0, 0, c, 0.4) } }
    truck.visible = !!s.lorry && !!truck.userData.in; if (s.lorry) { truck.position.set(0, rock * 2, s.lorry.d); more(under, {u: 0, y: 0.02, v: s.lorry.d + 2.6}, [3.4, 1, 7.4]); if (s.lorry.brake > 0.2) for (const d of [-1, 1]) more(lamps, {u: d * 0.9, y: 0.79, v: s.lorry.d - 0.05}, 0.75 * s.lorry.brake, 0, 0, '#e2593f', 0.9) }
    stop.visible = s.station > -30 && s.station < 125 && !!stop.userData.in; stop.position.set(0, 0, s.station)
    if (stop.visible) for (let i = 0; i < 3; i++) { const w = i % 4, im = beside.step[w]; if (im?.userData.in) { const n = more(im, {u: 5.2 + 0.4 * i, y: 0.02, v: s.station - 5.4 + i * 4.6}, 1, Math.PI * 0.5 * (i % 2 ? 1 : -0.6), 0, i ? '#d8d3c7' : o.cA); beside.go[w]?.setX(n, WAIT) } }
    // others who go the other way
    for (let i = 0; i < 3; i++) { const d = mod(140 * i + 37 - s.x - f.t * 15, 420) - 30; if (d < 110) { more(other, {u: -3.55, y: 0, v: d}); more(under, {u: -3.55, y: 0.02, v: d + 2.1}, [2.5, 1, 5]); for (const q of [-1, 1]) more(lamps, {u: -3.55 + q * 0.56, y: 0.6, v: d - 0.04}, 0.4, 0, 0, '#ffeedd', 0.6) } }
    more(under, {u: 0, y: 0.02, v: 0.4}, [2.6, 1, 5])
    // the tea: it leans the way he should have not braked; over the rim, and some of it is on the dash
    const at: L3 = {u: 0, y: 0.936 + rock, v: 0.645}, lean = Math.max(-0.5, Math.min(0.5, s.tea * 0.42)), h = 0.074 * s.full; glass.position.set(0, at.y, at.v); glass.rotation.x = lean * 0.12; saucer.position.copy(glass.position); tea.position.set(0, at.y + 0.004, at.v); tea.scale.set(1, h, 1); tea.rotation.x = lean * 0.55
    if (s.full < last - 0.05) spilt = f.t; last = s.full; const e = f.t - spilt; if (e >= 0 && e < 0.7) for (let i = 0; i < 8; i++) { const a = i * 2.4; more(drops, {u: Math.sin(a) * (0.03 + 0.16 * e), y: Math.max(0.935, at.y + 0.1 + 0.9 * e * (0.6 + 0.4 * wob(i)) - 4.4 * e * e), v: at.v + Math.cos(a) * (0.03 + 0.14 * e) - 0.1 * e}, 1) }
    if (s.phase === 'drive' && f.t > 0.05) { const near = Math.min(1, Math.abs(s.tea)); more(about, {...at, y: at.y + 0.004}, 0.21 + (near > 0.62 && !f.still ? 0.012 * Math.sin(f.t * 22) : 0), 0, 0, near > 0.62 ? o.warn : o.chalk, 0.5 + 0.5 * near); if (s.tale !== null) more(about, {...at, y: at.y + 0.006}, 0.21 + 0.14 * (1 - s.tale), 0, 0, o.accent, 1) }
    // over the last hill: the lights of the ground, and the far end of it
    const far = s.home + 34; o.end.group.visible = far < 150; if (far < 150) { o.end.group.position.set(-9, 0, far); o.end.update({lift: [0.4, 0.4, 0.4], roar: 0.4, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still}) }
    for (const g of beside.go) if (g) g.needsUpdate = true
    sent(road, post, bump, other, lamps, under, about, drops, ...beside.step)
  }

  /* ─── THE BUS ─── */
  const B = groups.bus, lot = mk(gBox, o.stone, 'lot', B), coach = mk(gBox, o.paint, 'coach', B), lid = mk(gBox, o.paint, 'coach-lid', B), watch = mk(wristwatch(o.bench, o.chalk), o.paint, 'watch', B), load = Object.fromEntries(GOODS.map(g => [g, inst(gBox, o.paint, 4, `load-${g}`, B)])) as Record<Goods, THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>>, cells = inst(gPlane, o.basic({color: '#ffffff', opacity: 0.42, side: THREE.DoubleSide}), 12, 'where', B, true), line = crowd(B, 10, {step: true}), feet = pools(24, B, 'feet', o.blob, false), marks = pools(3, B, 'marks', o.ring, false), keepSeat = facing(2, 'kept', B), blue = glows(4, B, 'ahead')
  lot.receiveShadow = coach.receiveShadow = true; const all = Object.values(load)
  function drawBus(s: BusScene, f: ArenaFrame) {
    clear(cells, feet, marks, keepSeat, blue, ...all, ...line.step); lot.visible = !!lot.userData.in; coach.visible = !!coach.userData.in; lid.visible = !!lid.userData.in
    const drove = s.phase === 'go' ? Math.max(0, s.pt - 0.7) ** 2 * 1.5 : s.phase === 'end' ? 5.4 + 3 * (1 - Math.exp(-1.8 * s.pt)) : 0, roll = f.still ? 0 : (s.phase === 'door' || s.phase === 'go' ? 0.004 * Math.sin(f.t * 24) : 0)
    coach.position.set(-drove, roll, 0); lid.position.set(-drove, 1.72 + roll, 0.9); lid.rotation.set(1.95 * (1 - s.lid), 0, 0)
    const put = (k: Goods, turn: number, u: number, y: number, v: number, wide: number, tall: number, size = 1) => more(load[k], {u: u + (wide * BUS.cell) / 2, y: y + (tall * BUS.cell) / 2, v}, size, 0, (turn * Math.PI) / 2)
    const span = (c: readonly (readonly [number, number])[]) => [Math.max(...c.map(p => p[0])) + 1, Math.max(...c.map(p => p[1])) + 1] as const, left = -(BUS.w * BUS.cell) / 2
    if (s.phase === 'load' || s.phase === 'shut') {
      for (const p of s.packed) { const [w, t] = span(p.cells), over = Math.max(0, Math.min(1, p.y - (BUS.h - 1.6))); put(p.k, p.turn, left + p.x * BUS.cell, BUS.floorY + p.y * BUS.cell, BUS.v - 0.85 * over, w, t) }
      // what he holds hangs before the hold; where it would come to rest is drawn in the cells
      if (s.hand) { const [w, t] = span(s.hand.cells), sway = f.still ? 0 : 0.012 * Math.sin(f.t * 3); put(s.hand.k, s.hand.turn, left + s.hand.x * BUS.cell, BUS.floorY + (BUS.h + 0.55) * BUS.cell + sway, BUS.v - 0.95, w, t, 1.04) }
      if (s.ghost) for (const [x, y] of s.ghost.cells) more(cells, {u: left + (x + 0.5) * BUS.cell, y: BUS.floorY + (y + 0.5) * BUS.cell, v: BUS.v - 0.3}, BUS.cell * 0.9, Math.PI, 0, s.ghost.bad ? o.warn : o.accent)
      s.queue.forEach((k, i) => { more(load[k], {u: 0.45 - i * 1.05, y: k === 'cooler' || k === 'drum' ? 0.29 : 0.17, v: -0.55 - 0.1 * i}, 0.92, 0.24 - 0.4 * i); more(feet, {u: 0.45 - i * 1.05, y: 0.025, v: -0.55 - 0.1 * i}, 0.9) })
    }
    // the people: heads behind the windows, one more for each who went up; the rest of them on the pavement
    const body = (i: number, u: number, y: number, v: number, yaw: number, tint: string) => { const w = i % 4, im = line.step[w]; if (!im?.userData.in) return; const n = more(im, {u, y, v}, 0.98, yaw, 0, tint); if (n >= 0) line.go[w]?.setX(n, WAIT) }
    if (s.lid >= 1) { for (let i = 0; i < s.on; i++) body(i * 3 + 1, 3.15 + drove - i * 0.84, 0.94, 1.5, i % 2 ? 2.7 : -2.6, pick(i * 9 + 4)) }
    // his watch, when the lid is down and he taps it
    const wrist = f.cast.find(c => c.who === 'guard:1')?.pose.reachL; watch.visible = !!wrist; if (wrist) { watch.position.set(-wrist.u - 0.012, wrist.y - 0.008, wrist.v + 0.012); watch.rotation.set(0, 0.85, 0.35, 'YXZ') }
    if (s.phase === 'door') { for (let i = BUS_NEAR; i < Math.min(6, s.line); i++) { const {u, v} = queueAt(i); body(i + 2, u, 0, v, -Math.PI / 2 + 0.5, pick(i * 7 + 3)); more(feet, {u, y: 0.025, v}, 0.85) }
      // the step he stands before; the seat that was promised
      more(marks, {u: DOOR.u, y: 0.03, v: 0.35}, 1.05 + 0.35 * s.swipe, 0, 0, s.swipe < -0.15 ? o.warn : s.swipe > 0.15 ? o.accent : o.chalk, 0.9)
      if (s.promised) { const u = 3.15 - (BUS.seats - 1) * 0.84; more(keepSeat, {u, y: 2.45, v: 0.84}, 0.62 + (f.still ? 0 : 0.03 * Math.sin(f.t * 3)), Math.PI, 0, o.accent, 1) } }
    if (s.police > 0) for (let i = 0; i < 2; i++) { const on = f.still ? 0.6 : Math.max(0, Math.sin(f.t * 9 + i * Math.PI)); more(blue, {u: 7.4 + i * 0.5, y: 1.7, v: 1.4}, 1.5, 0, 0, '#6d8fd0', on * s.police); more(blue, {u: 5.7, y: 1.9, v: 0.8}, 2.4, 0, 0, '#6d8fd0', 0.22 * on * s.police) }
    more(feet, {u: drove, y: 0.022, v: 2.2}, [13.4, 1, 3.6]); for (const a of [f.hero, ...f.cast]) if (a.at.y < 0.2) more(feet, {...a.at, y: 0.024}, 0.9)
    for (const g of line.go) if (g) g.needsUpdate = true
    sent(cells, feet, marks, keepSeat, blue, ...all, ...line.step)
  }

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<LastKind, Promise<unknown>>(), id = (x: SetId) => x, inside = {...TOWN, awning: '#6f8b94', dark: '#33383f', pane: '#2b3644', sky: '#c9d6da', wood: '#7a5b3f', turf: '#6f7f4e', grass: '#7d8552', leaf: '#55704a', worn: '#a08f6c', bark: '#5b4a3a'}
  const LOAD: Record<LastKind, () => Promise<unknown>[]> = {
    up: () => [piece(id('touch'), grass, {...TOWN, turf: '#547a49', grass: '#48703f', track: '#8a5a48'}, DAY), dress(heads), dress(men), o.end.come()],
    ride: () => [piece(id('front'), car, {...inside, door: '#8c9aa0'}, DAY), piece(id('highway'), road, inside, DAY), piece(id('lights'), post, inside, DAY), piece(id('hump'), bump, inside, DAY), piece(id('lorry'), truck, {...inside, door: '#4f6d78', leaf: '#4c7a47', turf: '#6b9455'}, DAY), piece(id('halt'), stop, inside, DAY), piece(id('cab'), other, {...TOWN, paper: '#d9d6cd', wood: '#75604f'}, DAY), dress(beside)],
    bus: () => [piece(id('lot'), lot, {...inside, leaf: '#3f5a3c'}, DAY), piece(id('coach'), coach, inside, {...DAY, pane: 1.7, dark: 1.7}), piece(id('coach-lid'), lid, inside, DAY), ...GOODS.map(g => piece(id(`load-${g}`), load[g], {...inside, dark: '#3b424b'}, DAY)), dress(line)],
  }
  const need = (k: LastKind) => { if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }
  return {groups, need, come: k => { need(k); return asked.get(k) ?? Promise.resolve() }, draw(f) { const s = f.scene; if (s.k === 'up') drawUp(s, f); else if (s.k === 'ride') drawRide(s, f); else if (s.k === 'bus') drawBus(s, f) }}
}
