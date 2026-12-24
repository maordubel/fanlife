/**
 * LIFE · the acts in the street — CLOSE TO SOMEBODY (mini-games wave 5): the way out of the ground on a father's hand, five
 * friends and one cab with its roof off, the last minutes against one striker (`lib/life/hood/acts3d/{hand,cab,mark}.ts`).
 * Built on the ultras' bench: the painted road to the ground and its people, a cab and a youth pitch from Blender. No new
 * light.
 */
import * as THREE from 'three'
import type {ArenaFrame, CabScene, HandScene, L3, MarkScene} from '@/lib/life/hood/acts3d/types'
import {CAB} from '@/lib/life/hood/acts3d/cab'
import {HAND} from '@/lib/life/hood/acts3d/hand'
import {WATCH} from '@/lib/life/hood/acts3d/mark'
import type {SetId} from './set'
import type {Bench} from './ultras'
import {wristwatch} from './watch'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type CloseKind = 'hand' | 'cab' | 'mark'
export const isClose = (k: string): k is CloseKind => k === 'hand' || k === 'cab' || k === 'mark'
export type Close = {groups: Record<CloseKind, THREE.Group>; need(k: CloseKind): void; come(k: CloseKind): Promise<unknown>; draw(f: ArenaFrame): void}

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
const EVENING = {pave: 1.45, plaster: 1.4, brick: 1.4, concrete: 1.3, line: 1.3, paper: 1.3, awning: 1.35, club: 1.35, glow: 2.2, lamp: 3.4, track: 1.3, steel: 1.3}
const NIGHT = {pave: 1.9, plaster: 1.6, brick: 1.7, concrete: 1.6, line: 1.6, paper: 1.5, awning: 1.5, club: 1.5, glow: 2.3, lamp: 3.4, track: 1.6, steel: 1.5}
/** a cab under a street lamp, open on top: lighter inside than a car at night is */
const INSIDE = {paper: 1.75, wood: 2.5, dark: 2.6, steel: 1.7, glow: 3, club: 1.7, red: 2.4, line: 1.7}
const FIELD = {grass: 1.45, turf: 1.5, line: 1.5, club: 1.35, leaf: 1.35, worn: 1.3, wood: 1.25, steel: 1.35, plaster: 1.35, concrete: 1.3, glow: 2, lamp: 3, awning: 1.3, dark: 1.3}

export function createClose(o: {
  keep: Keep; lite: boolean; bench: Bench; ball: THREE.Mesh; cA: string; cB: string; accent: string; chalk: string; dark: string; warn: string; paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; blob: THREE.Texture; ring: THREE.Texture; arrow: THREE.Texture
}): Close {
  const {lite} = o, {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, gBox, gPlane, gFlat, TOWN, crowd, dress, pick} = o.bench
  const groups = {hand: group('acts3d-hand'), cab: group('acts3d-cab'), mark: group('acts3d-mark')}
  const round = o.basic({color: o.dark, transparent: false}); round.depthWrite = true; for (const g of [groups.hand, groups.cab, groups.mark]) { const m = mk(gFlat, round, 'round', g); m.position.set(0, -0.3, 8); m.scale.set(140, 1, 140) }
  const facing = (n: number, name: string, g: THREE.Object3D) => inst(gPlane, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), n, name, g, true)

  /* ─── HIS HAND ─── */
  const H = groups.hand, PPL = lite ? 30 : 52, way = inst(gBox, o.stone, 8, 'street', H), folk = crowd(H, Math.ceil(PPL / 2), {step: true}), feet = pools(PPL + 8, H, 'feet', o.blob, false), lane = pools(8, H, 'comes', o.arrow, false), about = pools(3, H, 'about', o.ring, false), grip = facing(3, 'hands', H), seen = glows(3, H, 'his-look', o.ring)
  way.receiveShadow = true
  function drawHand(s: HandScene, f: ArenaFrame) {
    clear(way, feet, lane, about, grip, seen, ...folk.step)
    const first = Math.floor((s.along - 9) / 8); for (let i = 0; i < 7; i++) more(way, {u: 0, y: -0.14, v: (first + i) * 8 - s.along})
    // the way home: thick at the gate, thin at the end; they part round the two of them
    const lost = s.phase === 'lost' || s.phase === 'found', LEN = 26, thick = s.v === 'old' ? 0.42 : lost ? 1 : 1 - 0.45 * Math.min(1, s.along / HAND.home), n = Math.round(PPL * thick)
    for (let i = 0; i < n; i++) { const w = i % 4, im = folk.step[w]; if (!im?.userData.in) continue
      const back = i % 5 === 3, sp = back ? -1.1 - 0.3 * wob(i) : (lost ? 0.7 : 0.95) + 0.35 * wob(i * 3), v = mod(wob(i * 7) * LEN + sp * f.t - s.along, LEN) - 4, side = i % 2 ? 1 : -1, u = side * (lost ? 0.95 + 2.1 * wob(i + 31) : 1.25 + 2.3 * wob(i + 31))
      if (lost && s.look > 0.2 && Math.abs(u - s.dad.u) < 0.55 && v < s.dad.v + 0.5 && v > 1) continue
      const k = more(im, {u, y: 0, v}, 0.95 + 0.11 * wob(i * 9), back ? 0 : Math.PI, 0, pick(i * 7 + 2)); if (k >= 0) folk.go[w]?.setX(k, (f.t * Math.abs(sp)) / 1.45 + wob(i)); more(feet, {u, y: 0.02, v}, 0.85) }
    for (const g of folk.go) if (g) g.needsUpdate = true
    for (const a of [f.hero, ...f.cast]) more(feet, {...a.at, y: 0.022}, 0.95)
    // whoever is coming, on which side, how soon: a row of arrows on the ground before them
    for (const c of s.comers) if (c.v > HAND.v + 0.6 && c.v < 9.5) { const u = c.k === 'small' ? 0 : (c.k === 'left' ? -1 : 1) * HAND.pass, near = 1 - (c.v - HAND.v) / 9; for (let j = 0; j < 3; j++) { const v = c.v - 0.75 - j * 0.62; if (v > HAND.v + 0.25) more(lane, {u, y: 0.03, v}, 0.42 - 0.05 * j, 0, 0, c.k === 'small' ? o.accent : o.warn, (0.35 + 0.65 * near) * (1 - 0.25 * j)) } }
    // (no ring in the film before it or after it: there it is only two hands)
    if (s.hand && f.t > 0.05 && s.phase !== 'end') { const free = !s.next || (s.next.k === 'small' ? s.hand.y > HAND.lowY : (s.next.k === 'left' ? 1 : -1) * s.hand.u > HAND.wide * 0.55), slack = 1 - s.grip, beat = f.still ? 0 : 0.012 * Math.sin(f.t * 5), at = {u: s.hand.u, y: s.hand.y, v: s.hand.v - 0.05}
      more(grip, at, 0.3 + 0.2 * slack + beat, Math.PI, 0, s.pull > 0.3 || s.grip < 0.4 ? o.warn : s.next && free ? o.accent : o.chalk, s.held ? 0.95 : 0.55)
      if (!s.held && s.phase === 'walk') more(grip, at, 0.5 + (f.still ? 0 : 0.1 * Math.sin(f.t * 4)), Math.PI, 0, o.accent, 0.8)
      if (s.still !== null) more(about, {u: 0, y: 0.035, v: 0.4}, 1.5 + 0.8 * (1 - s.still), 0, 0, o.accent, 0.9) }
    if (lost) { more(about, {...f.hero.at, y: 0.035}, 1.25 + (f.still ? 0 : 0.06 * Math.sin(f.t * 3)), 0, 0, s.up > 0.6 ? o.accent : o.chalk, 0.95); if (s.look > 0.05) more(seen, {u: s.dad.u, y: 1.72, v: s.dad.v - 0.2}, 1.0 + 0.5 * (1 - s.look), Math.PI, 0, o.accent, s.look) }
    sent(way, feet, lane, about, grip, seen, ...folk.step)
  }

  /* ─── ONE CAB ─── */
  const C = groups.cab, road = inst(gBox, o.stone, 6, 'street', C), car = mk(gBox, o.paint, 'cab', C), doors = inst(gBox, o.paint, 4, 'cab-door', C), under = pools(12, C, 'feet', o.blob, false), beams = pools(3, C, 'headlights'), eyes = glows(5, C, 'eyes'), places = inst(gFlat, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), 6, 'places', C, true), sore = facing(6, 'sore', C), cloth = mk(gBox, o.paint, 'flag', C)
  const rolled = mk(built(part(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 8).rotateZ(Math.PI / 2), TOWN.wood!), part(new THREE.CylinderGeometry(0.062, 0.05, 1.35, 12).rotateZ(Math.PI / 2), o.cA), part(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 12).rotateZ(Math.PI / 2).translate(0.28, 0, 0), o.cB), part(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 12).rotateZ(Math.PI / 2).translate(-0.28, 0, 0), o.cB)), o.paint, 'rolled-flag', C)
  road.receiveShadow = car.receiveShadow = true
  function drawCab(s: CabScene, f: ArenaFrame) {
    clear(road, doors, under, beams, eyes, places, sore)
    for (let i = -2; i < 4; i++) more(road, {u: 0, y: -0.14, v: i * 8 - 4})
    // it settles on its springs each time somebody drops into it
    const dip = f.still ? 0 : -0.028 * s.squeeze * Math.abs(Math.sin(f.t * 17)), v = -s.drove
    car.visible = !!car.userData.in; car.position.set(0, dip, v); car.rotation.set(0, 0, f.still ? 0 : 0.012 * s.squeeze * Math.sin(f.t * 21))
    for (const d of [-1, 1]) for (const z of [1.33, 2.21]) more(doors, {u: d * 0.85, y: dip, v: z + v}, 1, -d * 1.12 * s.doors)
    more(under, {u: 0, y: 0.02, v: 2.1 + v}, [2.5, 1, 5.1]); for (const p of s.feet) more(under, {u: p.u, y: 0.022, v: p.v}, 0.9)
    more(beams, {u: 0, y: 0.03, v: -1.5 + v}, [2.6, 1, 3.6], 0, 0, TOWN.lamp, 0.34); for (const d of [-1, 1]) { more(eyes, {u: d * 0.56, y: 0.6, v: v - 0.03}, 0.5, 0, 0, TOWN.lamp, 0.32); more(eyes, {u: d * 0.56, y: 0.6, v: v - 0.04}, 0.2, 0, 0, TOWN.lamp, 0.8) }
    // a place that is free, while somebody is in the air; the one under him
    for (const q of s.free) { const p = CAB.seat[q], on = q === s.over; more(places, {u: p.u, y: 0.92, v: p.v}, on ? 0.62 : 0.46, 0, 0, on ? o.accent : o.chalk, on ? 1 : 0.75) }
    if (s.over && !s.free.includes(s.over)) { const p = CAB.seat[s.over]; more(places, {u: p.u, y: 1.02, v: p.v}, 0.62, 0, 0, o.accent, 1) }
    for (const b of s.sore) more(sore, {u: b.u, y: b.y, v: b.v + v}, 0.52 + (f.still ? 0 : 0.03 * Math.sin(f.t * 6)), Math.PI, 0, o.warn, 0.9, -0.5)
    const F = s.flag; rolled.visible = F.k !== 'out'; rolled.position.set(-F.at.u, F.at.y + (F.k === 'across' ? dip : 0), F.at.v + (F.k === 'kerb' || F.k === 'held' ? 0 : v)); rolled.rotation.set(0, F.k === 'kerb' ? 0.05 : 0, 0)
    cloth.visible = F.k === 'out' && !!cloth.userData.in; cloth.position.set(-F.at.u, F.at.y, F.at.v + v + 0.3); cloth.rotation.set(-0.25 - (s.drove > 0 ? 0.5 : 0), -Math.PI / 2 + (f.still ? 0 : 0.1 * Math.sin(f.t * (s.drove > 0 ? 9 : 2))), 0.35); cloth.scale.setScalar(0.62)
    sent(road, doors, under, beams, eyes, places, sore)
  }

  /* ─── THE LAST MINUTES ─── */
  const M = groups.mark, pitch = mk(gBox, o.stone, 'field', M), ball = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', M), parents = crowd(M, lite ? 5 : 8, {step: true, up: true}), soles = pools(20, M, 'feet', o.blob, false), rings = pools(6, M, 'ball-ring', o.ring, false), line = pools(3, M, 'the-line', o.ring, false)
  // the one wristwatch: a strap, a pale face, two hands on it
  const watch = mk(wristwatch(o.bench, o.chalk), o.paint, 'watch', M)
  /** the five who lean in over it: where each stands from the one who wears it, and which way he looks */
  const ROUND = [[-0.04, -0.52, 0.85], [-0.04, 0.52, 2.3], [0.48, -0.42, 0.95], [0.48, 0.42, 2.2], [0.78, 0.02, 1.57]] as const
  let roll = 0, was: L3 = {u: 0, y: 0, v: 0}
  pitch.receiveShadow = true
  function drawMark(s: MarkScene, f: ArenaFrame) {
    clear(soles, rings, line, ...parents.step, ...parents.up); pitch.visible = !!pitch.userData.in
    ball.geometry = o.ball.geometry; ball.material = o.ball.material; ball.position.set(-s.ball.u, s.ball.y, s.ball.v); roll += Math.hypot(s.ball.u - was.u, s.ball.v - was.v) * 8; was = {...s.ball}; ball.rotation.set(-roll, 0, 0); ball.scale.setScalar(1.1)
    more(soles, {u: s.ball.u, y: 0.03, v: s.ball.v}, 0.42); for (const a of [f.hero, ...f.cast]) more(soles, {...a.at, y: 0.028}, 0.95)
    // the ball while it is his: a ring that closes. The house's colour the moment a leg would find it
    if (s.phase === 'come') more(rings, {u: s.ball.u, y: 0.036, v: s.ball.v}, s.now ? 0.72 + (f.still ? 0 : 0.06 * Math.sin(f.t * 14)) : 1.5 - 0.75 * s.open, 0, 0, s.now ? o.accent : o.chalk, s.now ? 1 : 0.25 + 0.5 * s.open)
    // and the corner that is closing on him
    if (s.pin > 0.02) { const p = {u: Math.sign(s.him.u) * 3.35, y: 0.034, v: s.him.v}; more(line, p, 2.1, 0, 0, o.chalk, 0.6); more(line, p, 2.1 - 1.3 * s.pin, 0, 0, o.accent, 1) }
    for (let i = 0; i < (lite ? 9 : 16); i++) { const w = i % 4, up = s.roar > 0.6 && parents.up[w]?.userData.in, im = (up ? parents.up : parents.step)[w]; if (!im?.userData.in) continue; const u = (i % 2 ? 1 : -1) * (4.7 + 0.7 * wob(i * 5)), v = 1 + i * 0.95 + 0.6 * wob(i); if (u > 0 && Math.abs(v - WATCH.v) < 1.35) continue; const n = more(im, {u, y: up && !f.still ? 0.12 * Math.abs(Math.sin(f.t * 7 + i)) : 0, v}, 0.97, (u > 0 ? 1 : -1) * (Math.PI / 2 - 0.25), 0, pick(i * 3 + 1)); if (!up && n >= 0) parents.go[w]?.setX(n, 0.02); more(soles, {u, y: 0.028, v}, 0.85) }
    ROUND.forEach(([du, dv, yaw], i) => { const w = (i + 1) % 4, im = parents.step[w]; if (!im?.userData.in) return; const at = {u: WATCH.u + du, y: 0, v: WATCH.v + dv}, n = more(im, at, 0.96, yaw, 0, pick(i * 5 + 2)); if (n >= 0) parents.go[w]?.setX(n, 0.02); more(soles, {...at, y: 0.028}, 0.85) })
    // it is on his wrist, and only looked at when there is something to count
    const arm = f.cast.find(c => c.who === 'row:0')?.pose.reachL; watch.visible = !!arm; if (arm) { watch.position.set(-arm.u - 0.014, arm.y - 0.01, arm.v - 0.015); watch.rotation.set(0, -0.85, 0.45, 'YXZ') }
    for (const g of parents.go) if (g) g.needsUpdate = true
    sent(soles, rings, line, ...parents.step, ...parents.up)
  }

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<CloseKind, Promise<unknown>>(), id = (x: SetId) => x
  const LOAD: Record<CloseKind, () => Promise<unknown>[]> = {
    hand: () => [piece(id('street'), way, TOWN, EVENING), dress(folk)],
    cab: () => [piece(id('street'), road, TOWN, NIGHT), piece(id('cab'), car, {...TOWN, paper: '#d9d6cd', wood: '#75604f', dark: '#30343b'}, INSIDE), piece(id('cab-door'), doors, {...TOWN, paper: '#d9d6cd', dark: '#30343b'}, INSIDE), piece(id('flag'), cloth, {cloth: o.cA, wood: '#6a5238'}, {cloth: 1.5})],
    mark: () => [piece(id('field'), pitch, {...TOWN, turf: '#56794a', grass: '#4a6f40', leaf: '#3f5a3c', wood: '#8a7350', worn: '#565f3a', bark: '#5b4a3a', awning: '#8fb0ba'}, FIELD), dress(parents)],
  }
  const need = (k: CloseKind) => { if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }
  return {groups, need, come: k => { need(k); return asked.get(k) ?? Promise.resolve() }, draw(f) { const s = f.scene; if (s.k === 'hand') drawHand(s, f); else if (s.k === 'cab') drawCab(s, f); else if (s.k === 'mark') drawMark(s, f) }}
}
