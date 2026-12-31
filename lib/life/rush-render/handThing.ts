/**
 * LIFE · rush-render — A THING THAT PASSES FROM HAND TO HAND in a conversation (rule life-what-is-written-happens): built once,
 * held in the giver's palm, taken by the other, kept by the one who took it for as long as they talk. The clock and what passes on
 * which line are the hood's (`hood/speech/handover.ts`); here it is drawn, and here both hands are told where to go.
 *
 * Real size and real colours: a newspaper is paper, a scarf is his club's. Every thing is one mesh of painted parts (one draw).
 */
import * as THREE from 'three'
import {HAND, handNow, type Handover, type HandNow, type HandThing} from '@/lib/life/hood/speech/handover'
import {PAGE, type FilmThing} from '@/lib/life/hood/triumph'
import type {PhotoId} from '../photographs'
import {clothPrint, newsprint, packetPrint, paintedParts, blankPrint, RADIO_FACE, radioPrint, stickerPrint} from './human/print'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type G = THREE.BufferGeometry
type Form = {geo: () => G; map?: 'news' | 'photo' | 'sticker' | 'radio'; /** half of its length along the arm, metres: each hand has an end of it */ half: number; /** held in both hands once it is his, and read */ both?: boolean; rough?: number}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const rod = (r0: number, r1: number, l: number, x = 0, y = 0, z = 0, n = 12) => new THREE.CylinderGeometry(r0, r1, l, n).rotateZ(Math.PI / 2).translate(x, y, z)
/** a sheet with its printed lines, on both its faces */
const sheet = (w: number, h: number, paper: string, ink: string, rows: number, d = 0.004): G => paintedParts([[box(w, h, d), paper],
  ...Array.from({length: rows}, (_, i) => [box(w * (i % 3 === 2 ? 0.45 : 0.74), h * 0.05, d + 0.002, i % 3 === 2 ? -w * 0.14 : 0, h * (0.32 - 0.64 * i / Math.max(1, rows - 1))), ink] as const)])
/** a cloth folded once over the hand: its stripes run across */
const folded = (w: number, h: number, a: string, b: string, n: number): G => paintedParts([...Array.from({length: n}, (_, i) => [box(w / n + 0.0005, h, 0.034, w * ((i + 0.5) / n - 0.5)), i % 2 ? b : a] as const), [box(w * 0.98, h * 0.4, 0.05, 0, -h * 0.2), a]])

/** the family's transistor (owner's drawing, propRadio): the face is a picture on its two broad sides, the case, the two milled wheels on its edge and the telescopic aerial are bodies */
export const transistor = (/** its aerial is on it (in THE VOICE IN THE RAIN the boy holds it instead) */ whole = true): G => {
  const plain = (g: G): G => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.02); return g }
  const face = (back: boolean): G => { const g = new THREE.PlaneGeometry(0.19, 0.117), uv = g.attributes.uv as THREE.BufferAttribute, lo = RADIO_FACE.strip / RADIO_FACE.h; for (let i = 0; i < uv.count; i++) uv.setY(i, lo + uv.getY(i) * (1 - lo)); return back ? g.rotateY(Math.PI).translate(0, 0, -0.0335) : g.translate(0, 0, 0.0335) }
  const up = (g: G) => plain(g).rotateZ(0.27).translate(-0.082, 0.07, -0.012)
  return paintedParts([[plain(new RoundedBoxGeometry(0.2, 0.125, 0.066, 2, 0.009)), '#26272a'], [face(false), '#ffffff'], [face(true), '#ffffff'],
    ...[0.032, -0.03].map(y => [plain(rod(0.0155, 0.0155, 0.013, 0.1045, y, 0, 18)), '#3c3d41'] as const), ...[0.032, -0.03].map(y => [plain(rod(0.011, 0.011, 0.0145, 0.1045, y, 0, 18)), '#8b8d92'] as const),
    [plain(box(0.018, 0.01, 0.016, -0.084, 0.0665, -0.012)), '#8b8d92'], ...(whole ? [[up(rod(0.0036, 0.0036, 0.075, 0.037)), '#b9bcc2'], [up(rod(0.0027, 0.0027, 0.07, 0.109)), '#c8ccd2'], [up(rod(0.0019, 0.0019, 0.055, 0.171)), '#d6d9de'], [up(new THREE.SphereGeometry(0.0052, 10, 8).translate(0.2, 0, 0)), '#d6d9de']] as const : [])])
}

const ticketParts = (club: {a: string}): (readonly [G, string])[] => [[box(0.15, 0.07, 0.004), '#f1ead9'], [box(0.03, 0.07, 0.006, -0.06), club.a], [box(0.07, 0.01, 0.006, 0.02, 0.018), '#3b3b40'], [box(0.05, 0.007, 0.006, 0.01, -0.004), '#7b7870'], [box(0.06, 0.007, 0.006, 0.015, -0.02), '#7b7870']]
/** where the second ticket stands to the first once it is out */
const SECOND = {turn: 0.3, x: -0.012, y: 0.036, z: -0.007}
/** things along x (giver → taker), their height y, their face z */
const forms = (club: {a: string; b: string}): Readonly<Record<HandThing, Form>> => ({
  newspaper: {geo: () => new THREE.BoxGeometry(0.31, 0.225, 0.014), map: 'news', half: 0.155, both: true, rough: 0.95},
  ticket: {geo: () => paintedParts(ticketParts(club)), half: 0.07},
  // two of them, one a little out from behind the other
  tickets: {geo: () => paintedParts([...ticketParts(club), ...ticketParts(club).map(([g, c]) => [g.rotateZ(SECOND.turn).translate(SECOND.x, SECOND.y, SECOND.z), c] as const)]), half: 0.07},
  stub: {geo: () => paintedParts([[box(0.085, 0.07, 0.004), '#f1ead9'], [box(0.03, 0.07, 0.006, -0.028), club.a], [box(0.035, 0.009, 0.006, 0.016, 0.01), '#3b3b40']]), half: 0.04},
  scarf: {geo: () => folded(0.3, 0.13, club.a, club.b, 6), half: 0.14, both: true, rough: 1},
  radio: {geo: transistor, map: 'radio', half: 0.1, both: true, rough: 0.55},
  coin: {geo: () => paintedParts([[new THREE.CylinderGeometry(0.017, 0.017, 0.004, 20).rotateX(Math.PI / 2), '#c9ccd2'], [new THREE.CylinderGeometry(0.012, 0.012, 0.005, 20).rotateX(Math.PI / 2), '#a8adb6']]), half: 0.012, rough: 0.35},
  ball: {geo: () => paintedParts([[new THREE.IcosahedronGeometry(0.108, 3), '#efeae0'], ...[[0, 0, 1], [0, 0, -1], [0.9, 0.4, 0], [-0.9, 0.4, 0], [0, 1, 0.1], [0, -1, 0.1], [0.55, -0.5, 0.65], [-0.55, -0.5, 0.65]].map(([x, y, z]) => { const v = new THREE.Vector3(x, y, z).normalize(), g = new THREE.CylinderGeometry(0.03, 0.03, 0.006, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); g.translate(v.x * 0.106, v.y * 0.106, v.z * 0.106); return [g, '#26262a'] as const })]), half: 0.1, both: true},
  // a sweet of our own (KOL), twisted at both ends
  sweet: {geo: () => paintedParts([[new THREE.SphereGeometry(0.013, 14, 10).scale(1.25, 1, 1), club.a], [new THREE.CylinderGeometry(0.0132, 0.0132, 0.006, 14).rotateZ(Math.PI / 2), '#f1ead9'], ...[1, -1].map(s => [new THREE.ConeGeometry(0.011, 0.016, 10).rotateZ(s * Math.PI / 2).translate(s * 0.022, 0, 0), club.b] as const)]), half: 0.02, rough: 0.35},
  note: {geo: () => sheet(0.14, 0.1, '#f4efe2', '#5a5f70', 5), half: 0.065},
  card: {geo: () => sheet(0.11, 0.15, '#f4efe2', '#5a5f70', 4), half: 0.05},
  photo: {geo: () => new THREE.BoxGeometry(0.15, 0.107, 0.003), map: 'photo', half: 0.065, rough: 0.6},
  envelope: {geo: () => paintedParts([[box(0.18, 0.11, 0.01), '#d8c8a4'], [box(0.128, 0.003, 0.012, -0.04, 0.02).rotateZ(-0.5).translate(0, 0, 0), '#a8966f'], [box(0.08, 0.008, 0.012, 0.02, -0.02), '#6b6355']]), half: 0.085},
  key: {geo: () => paintedParts([[new THREE.TorusGeometry(0.017, 0.005, 8, 18).translate(-0.03, 0, 0), '#c5a35a'], [box(0.06, 0.008, 0.005, 0.016), '#c5a35a'], [box(0.007, 0.014, 0.005, 0.036, -0.009), '#c5a35a'], [box(0.007, 0.01, 0.005, 0.024, -0.008), '#c5a35a']]), half: 0.04, rough: 0.4},
  pen: {geo: () => paintedParts([[rod(0.005, 0.005, 0.12), '#24407c'], [rod(0.0052, 0.0052, 0.03, 0.06), '#e9e4d8'], [rod(0.001, 0.005, 0.014, 0.08), '#33353a']]), half: 0.06, rough: 0.4},
  chalk: {geo: () => paintedParts([[rod(0.009, 0.009, 0.075), '#f7f5ee']]), half: 0.03},
  brush: {geo: () => paintedParts([[rod(0.011, 0.014, 0.16, -0.05), '#a8763f'], [box(0.035, 0.05, 0.02, 0.05), '#b9bcc2'], [box(0.055, 0.052, 0.018, 0.09), club.a]]), half: 0.1},
  megaphone: {geo: () => paintedParts([[rod(0.095, 0.03, 0.24, 0.04, 0, 0, 20), '#ece7da'], [rod(0.1, 0.095, 0.022, 0.168, 0, 0, 20), club.a], [rod(0.032, 0.032, 0.05, -0.1), club.a], [box(0.03, 0.09, 0.026, 0, -0.075), '#33353a']]), half: 0.13, both: true},
  tool: {geo: () => paintedParts([[box(0.17, 0.017, 0.009), '#9aa0a8'], [box(0.034, 0.042, 0.011, 0.09), '#9aa0a8'], [box(0.02, 0.018, 0.013, 0.1), '#4a4e55'], [new THREE.TorusGeometry(0.015, 0.006, 8, 14).translate(-0.095, 0, 0), '#9aa0a8']]), half: 0.09, rough: 0.35},
  coat: {geo: () => folded(0.34, 0.2, '#4d5157', '#474b51', 2), half: 0.16, both: true, rough: 1},
  shirt: {geo: () => paintedParts([[box(0.28, 0.2, 0.035), club.a], [box(0.09, 0.02, 0.04, 0, 0.092), club.b], [box(0.05, 0.05, 0.038, 0.06, 0.03), club.b]]), half: 0.13, both: true, rough: 1},
  flag: {geo: () => folded(0.32, 0.18, club.a, club.b, 2), half: 0.15, both: true, rough: 1},
  book: {geo: () => paintedParts([[box(0.22, 0.27, 0.022), club.a], [box(0.206, 0.262, 0.016, 0.01), '#f1ead9'], [box(0.22, 0.27, 0.003, 0, 0, 0.011), club.a], [box(0.22, 0.27, 0.003, 0, 0, -0.011), club.a], [box(0.12, 0.03, 0.028, 0.01, 0.06), '#f1ead9']]), half: 0.1, both: true},
  tape: {geo: () => paintedParts([[new THREE.TorusGeometry(0.042, 0.011, 6, 20).scale(1, 1, 1.5), '#e9e6de'], [new THREE.TorusGeometry(0.03, 0.004, 5, 20).scale(1, 1, 3.6), '#8f7f73']]), half: 0.045},
  cassette: {geo: () => paintedParts([[box(0.1, 0.064, 0.012), '#33353a'], [box(0.084, 0.034, 0.014, 0, 0.008), '#efe6cf'], [box(0.04, 0.012, 0.016, 0, 0.004), '#5a5f70']]), half: 0.045},
  poster: {geo: () => paintedParts([[rod(0.024, 0.024, 0.42), '#efe8d8'], [rod(0.0246, 0.0246, 0.012, 0.03), club.a]]), half: 0.17, both: true},
  cup: {geo: () => paintedParts([[new THREE.CylinderGeometry(0.036, 0.027, 0.09, 14), '#d9d4c8'], [new THREE.CylinderGeometry(0.0365, 0.034, 0.02, 14).translate(0, 0.015, 0), club.a]]), half: 0.02},
  boots: {geo: () => paintedParts([[box(0.2, 0.055, 0.075, 0, -0.02), '#26262a'], [box(0.08, 0.06, 0.072, -0.06, 0.03), '#26262a'], [box(0.2, 0.012, 0.077, 0, -0.052), '#efeae0'], [box(0.05, 0.006, 0.05, 0.02, 0.01), '#efeae0']]), half: 0.09, both: true},
  rope: {geo: () => paintedParts([0, 1, 2].map(i => [new THREE.TorusGeometry(0.085 - i * 0.006, 0.011, 8, 26).translate(0, 0, (i - 1) * 0.02), i % 2 ? '#b89a68' : '#c9ab78'] as const)), half: 0.09, both: true},
  microphone: {geo: () => paintedParts([[rod(0.013, 0.017, 0.15, -0.02), '#2b2d33'], [new THREE.SphereGeometry(0.027, 14, 10).translate(0.07, 0, 0), '#8d929b']]), half: 0.08, rough: 0.45},
  tin: {geo: () => paintedParts([[new THREE.CylinderGeometry(0.052, 0.052, 0.1, 18), club.a], [new THREE.CylinderGeometry(0.054, 0.054, 0.014, 18).translate(0, 0.052, 0), '#c9ccd2']]), half: 0.045, rough: 0.4},
  // (held by its foot, and it stands up out of the hand: lying across, it was a line over everybody's face)
  aerial: {geo: () => paintedParts(([[rod(0.0035, 0.0035, 0.32, 0.2), '#c8ccd2'], [rod(0.006, 0.006, 0.17, 0.015), '#a8adb6'], [new THREE.SphereGeometry(0.008, 8, 6).translate(0.36, 0, 0), '#c8ccd2']] as const).map(([q, c]) => [q.rotateZ(1.15), c] as const)), half: 0.02, rough: 0.3},
  box: {geo: () => paintedParts([[box(0.24, 0.16, 0.16), '#b98f5c'], [box(0.24, 0.004, 0.03, 0, 0.081), '#dcc48f'], [box(0.03, 0.162, 0.162), '#dcc48f']]), half: 0.11, both: true},
})
/** which things there is a form for (the test holds it to the hood's list) */
export const HAND_FORMS = Object.keys(forms({a: '#888888', b: '#ffffff'})) as HandThing[]
/** and what only a film holds up (createShown) */
export const SHOWN_FORMS: readonly string[] = [...HAND_FORMS, 'loot', 'banner', 'shout', 'shout-odd', 'hoop', 'loaf', 'slice', 'slip', 'sticker', 'hat', 'hatful', 'coats', 'phone', 'camera', 'papers']

export type HandSide = {reach: THREE.Vector3 | null; reachL: THREE.Vector3 | null; /** 0 … 1: his eyes are on the thing */ look: number; grip: number}
export type HandAt = {/** the feet */ x: number; z: number; /** how high his chest is */ chest: number; /** something stands between them, and what passes goes over it: this high (a table) */ over?: number}
export type HandPass = {
  /** this frame's act (null: nothing passes; what one of them holds he keeps until the talk is over) */
  step(pass: (Handover & {at: string}) | null, talking: boolean, dt: number, them: HandAt | null, hero: HandAt, still: boolean, /** he is where he will stand (not on his way over) */ there?: boolean): void
  /** it is where it was going (a scarf is round his neck): out of the hands */ done(): void
  /** how far up to his own neck he has brought what he was given (0..1) */ raise(k: number): void
  /** where the hands of one of the two go this frame, or null when they are free */
  hands(who: 'them' | 'hero'): HandSide | null
  /** the lens stands on the two of them: where it looks, and across which way they stand */
  readonly two: {x: number; y: number; z: number; ax: number; az: number} | null
  /** something passes, or is about to */ readonly busy: boolean; /** which act it is (one act is one shot) */ readonly at: string
  /** the hero is holding this out, or has given it: it is not on him any more */ readonly gave: HandThing | null
  /** what is in a hand now, and whose (probe) */ readonly now: {thing: HandThing; own: number; t: number; seen: boolean} | null
  /** after both of them are posed: the thing goes into the palms as they are */
  place(palm: (who: 'them' | 'hero', side: 'l' | 'r', at: THREE.Vector3) => boolean, eyes: (who: 'them' | 'hero', at: THREE.Vector3) => boolean, eye: THREE.Vector3): void
}
export function createHandPass(o: {scene: THREE.Scene; keep: <T extends {dispose(): void}>(x: T) => T; club: {a: string; b: string}; /** what a newspaper is printed with, once it has come (look/housePrint.ts) */ front?: (m: THREE.MeshStandardMaterial) => void; /** the photograph, printed on its card */ snap?: (m: THREE.MeshStandardMaterial, id: PhotoId) => void}): HandPass {
  const F = forms(o.club), made = new Map<HandThing, THREE.Mesh>()
  let cur: (Handover & {at: string}) | null = null, due: (Handover & {at: string}) | null = null, was = 9, calm = 0, t = 0, N: HandNow = handNow(0), them: HandAt | null = null, hero: HandAt = {x: 0, z: 0, chest: 1}, seen = false, apart = 1
  const ax = new THREE.Vector3(1, 0, 0), S = {them: {reach: null, reachL: null, look: 0, grip: 0} as HandSide, hero: {reach: null, reachL: null, look: 0, grip: 0} as HandSide}
  const vg = new THREE.Vector3(), vt = new THREE.Vector3(), vl = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion()
  const mesh = (k: HandThing): THREE.Mesh => { let m = made.get(k)
    if (!m) { const f = F[k]; m = new THREE.Mesh(o.keep(f.geo()), o.keep(new THREE.MeshStandardMaterial(f.map === 'radio' ? {map: o.keep(radioPrint()), vertexColors: true, roughness: f.rough} : f.map ? {color: '#f2ece0', map: o.keep(f.map === 'photo' ? blankPrint() : newsprint()), roughness: f.rough} : {vertexColors: true, roughness: f.rough ?? 0.8}))); if (f.map === 'news') o.front?.(m.material as THREE.MeshStandardMaterial); if (f.map === 'photo') o.snap?.(m.material as THREE.MeshStandardMaterial, 'together'); m.castShadow = true; m.visible = false; m.name = `hand:${k}`; o.scene.add(m); made.set(k, m) }
    return m }
  let lift = 0
  const drop = () => { cur = null; seen = false; lift = 0; for (const m of made.values()) m.visible = false }
  const giver = () => cur!.from === 'them' ? 'them' as const : 'hero' as const, taker = () => cur!.from === 'them' ? 'hero' as const : 'them' as const
  const right = (s: number, out: THREE.Vector3, f: THREE.Vector3) => out.set(f.z * -s, 0, f.x * s)   // his right hand's side, facing f
  return {
    step(pass, talking, dt, themAt, heroAt, still, there = true) {
      if (!talking) { if (cur) drop(); due = null; was = 9; calm = 0; return }
      // it starts when the two of them stand still within reach, however long he took to come over; the words may be a beat ahead by then
      if (pass && pass.at !== cur?.at) due = pass
      const d = themAt ? Math.hypot(themAt.x - heroAt.x, themAt.z - heroAt.z) : 9; calm = there && d < 1.5 && Math.abs(d - was) < 0.25 * Math.max(dt, 1e-3) ? calm + dt : 0; was = d
      if (due && themAt && (due.keeps || calm > 0.12 || (still && d < 1.5))) { drop(); cur = due; due = null; t = 0 } else if (cur) t += dt
      if (cur && !themAt) { drop(); return }
      if (!cur || !themAt) return
      them = themAt; hero = heroAt
      // (reduced motion: no hands travelling. The picture is the moment both of them hold it, then it is his)
      if (cur.keeps) { // both hands on it, at his chest, and his eyes come back to it
        const g0 = giver(), at = g0 === 'them' ? them : hero, to = g0 === 'them' ? hero : them, w = F[cur.thing].half * 0.9; ax.set(to.x - at.x, 0, to.z - at.z).normalize(); right(1, c, ax); b.set(at.x + ax.x * 0.3, at.chest - 0.02, at.z + ax.z * 0.3)
        vg.copy(b).addScaledVector(c, w); vl.copy(b).addScaledVector(c, -w); N = {giver: 1, taker: 0, own: 0, home: 0, looks: 0, giverLooks: 0, two: false}
        const Sk = S[g0]; Sk.reach = vg; Sk.reachL = vl; Sk.look = t < 1.6 || t % 6 > 4.4 ? 0.8 : 0; Sk.grip = 0.6; S[taker()].reach = S[taker()].reachL = null; S[taker()].look = 0; return }
      N = handNow(still ? (t < 1.6 ? HAND.takes : HAND.looks + 1) : t)
      const g = giver(), G0 = g === 'them' ? them : hero, T0 = g === 'them' ? hero : them, half = F[cur.thing].half
      ax.set(T0.x - G0.x, 0, T0.z - G0.z); apart = ax.length() || 1; ax.divideScalar(apart)
      // where they meet: between them, a little nearer the one who is given it, at the lower chest of the two
      const mh = Math.max(hero.over ?? 0, Math.min(G0.chest, T0.chest) + Math.min(0.12, Math.abs(G0.chest - T0.chest) * 0.3)), mx = G0.x + ax.x * apart * 0.54, mz = G0.z + ax.z * apart * 0.54
      vg.set(mx - ax.x * half * 0.86, mh, mz - ax.z * half * 0.86)
      // the taker: out to its other end, then in to his own chest, in front of his eyes
      vt.set(mx + ax.x * half * 0.86, mh, mz + ax.z * half * 0.86)
      const f = a.copy(ax).negate(), hold = F[cur.thing].both ? half * 0.9 : 0.06
      right(1, c, f); { const out = 0.27 - 0.1 * lift; b.set(T0.x + f.x * out, T0.chest + 0.02 + 0.2 * lift, T0.z + f.z * out) } vl.copy(b).addScaledVector(c, -hold); b.addScaledVector(c, hold); vt.lerp(b, N.home)
      const Sg = S[g], St = S[taker()]
      Sg.reach = N.giver > 0.02 ? vg : null; Sg.reachL = null; Sg.look = N.giverLooks * 0.6; Sg.grip = N.own < 0.5 ? 0.6 : 0
      St.reach = N.taker > 0.02 ? vt : null; St.reachL = F[cur.thing].both && N.home > 0.35 ? vl : null; St.look = N.looks; St.grip = N.taker > 0.9 ? 0.6 : 0.15
    },
    done: drop,
    raise: k => { lift = k },
    hands: who => (cur ? S[who] : null),
    get two() { return cur && N.two && them ? {x: (them.x + hero.x) / 2, y: (them.chest + hero.chest) / 2, z: (them.z + hero.z) / 2, ax: ax.x, az: ax.z} : null },
    get at() { return cur?.at ?? '' },
    get busy() { return !!(due ?? cur) && !(due ?? cur)!.keeps },
    get gave() { return cur && cur.from === 'hero' ? cur.thing : null },
    get now() { return cur ? {thing: cur.thing, own: N.own, t, seen} : null },
    place(palm, eyes, eye) {
      if (!cur) return
      const m = mesh(cur.thing), F0 = F[cur.thing], half = F0.half, okG = N.own < 1 && palm(giver(), 'r', a), okT = N.taker > 0.5 && palm(taker(), 'r', b), ok = (okG && N.giver > 0.12) || (okT && N.own > 0)
      seen = m.visible = !!ok; if (!ok) return
      if (cur.keeps) { if (palm(giver(), 'l', c)) a.add(c).multiplyScalar(0.5); a.y += 0.05; m.position.copy(a)
        z.copy(ax).addScaledVector(up, 0.35); if (eyes(giver(), e)) z.lerp(vt.subVectors(eye, m.position).setY(0).normalize(), 0.4); z.normalize(); x.crossVectors(up, z).normalize(); y.crossVectors(z, x); m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); return }
      // in the giver's hand by its near end; in the taker's by its far end, then between his hands (or over his palm)
      a.addScaledVector(ax, half * 0.86); a.y += 0.012
      if (okT) { const two = F0.both && N.home > 0.35 && palm(taker(), 'l', c)
        e.copy(b).addScaledVector(ax, -half * 0.86); if (two) c.add(b).multiplyScalar(0.5); else c.copy(b).addScaledVector(ax, -0.02); c.y += two ? 0.04 : 0.03; b.copy(e).lerp(c, N.home) }
      m.position.copy(!okT ? a : !okG ? b : a.lerp(b, N.own))
      // held out: upright by its end, its face to the lens. His: turned up to his eyes
      z.crossVectors(ax, up); if (z.dot(e.subVectors(eye, m.position)) < 0) z.negate()
      y.copy(up).addScaledVector(z, 0.28).normalize(); x.crossVectors(y, z).normalize(); z.crossVectors(x, y); q0.setFromRotationMatrix(M.makeBasis(x, y, z))
      if (N.home > 0 && eyes(taker(), e)) { z.subVectors(e, m.position).normalize(); z.lerp(vl.subVectors(eye, m.position).setY(0).normalize(), 0.35).normalize(); x.crossVectors(up, z).normalize(); y.crossVectors(z, x); q1.setFromRotationMatrix(M.makeBasis(x, y, z)); q0.slerp(q1, N.home) }
      m.quaternion.copy(q0)
    },
  }
}

/** the ball of the other game: orange, its seams dark */
const HOOP: Form = {geo: () => paintedParts([[new THREE.IcosahedronGeometry(0.118, 3), '#b9582c'], ...[0, 1, 2].map(i => { const t = new THREE.TorusGeometry(0.1175, 0.0028, 6, 36); return [i === 1 ? t.rotateX(Math.PI / 2) : i === 2 ? t.rotateY(Math.PI / 2) : t, '#2b1f1a'] as const })]), half: 0.1}
/** a note folded in two, and what is in it is not seen */
const SLIP: Form = {geo: () => paintedParts([[box(0.1, 0.062, 0.003).translate(0, 0.031, 0).rotateX(0.16).translate(0, -0.031, 0), '#f4efe2'], [box(0.1, 0.06, 0.003).translate(0, 0.03, 0).rotateX(-0.16).translate(0, -0.031, 0), '#e6dfcd']]), half: 0.045}
/** a sticker of the album, the size the packet's own is */
const STICKER: Form = {geo: () => new THREE.BoxGeometry(0.094, 0.125, 0.002), map: 'sticker', half: 0.045, rough: 0.4}
/** a supporter's hat, a little home-made: a felt brim and five rings, two of them loose */
const hat = (club: {a: string; b: string}): Form => ({geo: () => paintedParts([[new THREE.CylinderGeometry(0.168, 0.172, 0.012, 28), club.a], ...[0, 1, 2, 3, 4].map(i => [new THREE.CylinderGeometry(0.106 + 0.004 * (i % 2), 0.104 + 0.004 * (i % 2), 0.0585, 24).rotateZ(i > 2 ? 0.05 : 0).translate(0.004 * i, 0.034 + i * 0.058, 0), i % 2 ? club.a : club.b] as const)]), half: 0.1, rough: 1})
const hatful = (club: {a: string; b: string}): Form => { const h = hat(club); return {...h, geo: () => h.geo().rotateX(Math.PI)} }
/** two coats thrown down for posts: each a heap with its sleeves out, lower at its edges than in the middle */
const coatHeap = (x: number, turn: number): G[] => { const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), P = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), r = 1 + 0.14 * Math.sin(a * 3 + x * 5) + 0.07 * Math.sin(a * 7), y = P.getY(i); P.setXYZ(i, P.getX(i) * r * 0.25, y * (0.1 + 0.022 * Math.sin(a * 5 + y * 4)), P.getZ(i) * r * 0.19) }
  g.computeVertexNormals(); return [g, new THREE.CapsuleGeometry(0.052, 0.26, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.62, 1).rotateY(0.5).translate(0.27, 0.032, 0.1), new THREE.CapsuleGeometry(0.052, 0.22, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.62, 1).rotateY(-0.7).translate(-0.25, 0.032, 0.11), new THREE.TorusGeometry(0.075, 0.021, 6, 18).rotateX(Math.PI / 2 - 0.25).translate(0.02, 0.1, -0.04)].map(q => q.rotateY(turn).translate(x, 0, 0)) }
/** the stool that waits under a father's table: a round seat, three legs that lean out, and a ring for small feet */
const STOOL: Form = {geo: () => { const leg = (a: number) => new THREE.CylinderGeometry(0.015, 0.018, 0.43, 8).rotateX(0.16).translate(0, 0.212, 0.125).rotateY(a)
  return paintedParts([[new THREE.CylinderGeometry(0.165, 0.158, 0.032, 24).translate(0, 0.44, 0), '#8b633d'], [new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20).translate(0, 0.418, 0), '#6f4d2f'], ...[0, 1, 2].map(i => [leg(i * Math.PI * 2 / 3), '#7a5633'] as const), [new THREE.TorusGeometry(0.135, 0.009, 6, 24).rotateX(Math.PI / 2).translate(0, 0.17, 0), '#6f4d2f']]) }, half: 0.2, rough: 0.9}
const COATS: Form = {geo: () => paintedParts([...coatHeap(-0.95, 0.4).map(q => [q, '#5c5248'] as const), ...coatHeap(0.95, -2.5).map(q => [q, '#474a4c'] as const)]), half: 0.2, rough: 1}
/** a telephone of the pocket: a dark slab, its glass lit a little, and the thin line of its edge */
const PHONE: Form = {geo: () => paintedParts([[new THREE.BoxGeometry(0.072, 0.148, 0.009, 2, 2, 1), '#23262a'], [new THREE.BoxGeometry(0.064, 0.132, 0.0015).translate(0, 0.001, 0.0052), '#9fb4bf'], [new THREE.BoxGeometry(0.05, 0.03, 0.0012).translate(0, 0.036, 0.0064), '#dfe9ec'], [new THREE.BoxGeometry(0.05, 0.012, 0.0012).translate(0, 0.004, 0.0064), '#7d929c'], [new THREE.BoxGeometry(0.036, 0.012, 0.0012).translate(-0.007, -0.016, 0.0064), '#7d929c'], [new THREE.CylinderGeometry(0.0075, 0.0075, 0.003, 14).rotateX(Math.PI / 2).translate(-0.02, 0.055, -0.0055), '#0f1113']]), half: 0.036, rough: 0.35}
/** a camera: its black body with a metal top, the round of its lens, the little window over it, and the strap hanging */
const CAMERA: Form = {geo: () => paintedParts([[new THREE.BoxGeometry(0.142, 0.07, 0.042), '#25272a'], [new THREE.BoxGeometry(0.142, 0.017, 0.043).translate(0, 0.043, 0), '#a9adb0'], [new THREE.BoxGeometry(0.046, 0.026, 0.036).translate(0, 0.062, 0), '#a9adb0'], [new THREE.BoxGeometry(0.026, 0.013, 0.002).translate(0, 0.063, 0.019), '#3f4a52'], [new THREE.CylinderGeometry(0.034, 0.037, 0.05, 24).rotateX(Math.PI / 2).translate(0, -0.002, 0.044), '#1b1d20'], [new THREE.CylinderGeometry(0.031, 0.031, 0.004, 24).rotateX(Math.PI / 2).translate(0, -0.002, 0.069), '#8d9296'], [new THREE.CylinderGeometry(0.024, 0.024, 0.003, 24).rotateX(Math.PI / 2).translate(0, -0.002, 0.0715), '#33454f'], [new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 14).translate(0.049, 0.056, 0), '#7b7f82'], [new THREE.TorusGeometry(0.076, 0.0036, 6, 22, Math.PI).rotateZ(Math.PI).translate(0, 0.026, -0.012), '#4a3527']]), half: 0.066, rough: 0.55}
/** a few sheets, one not quite on the other, with grey lines that are read as writing and are not words */
const PAPERS: Form = {geo: () => paintedParts([[new THREE.BoxGeometry(0.21, 0.297, 0.0014).rotateZ(-0.05).translate(0.006, -0.004, -0.003), '#d9d2c2'], [new THREE.BoxGeometry(0.21, 0.297, 0.0014).rotateZ(0.03).translate(-0.003, 0.002, -0.0012), '#e6e0d2'], [new THREE.BoxGeometry(0.21, 0.297, 0.0014), '#f3eee2'], [new THREE.BoxGeometry(0.1, 0.012, 0.0012).translate(-0.035, 0.115, 0.001), '#5d5a55'], ...[0.082, 0.064, 0.046, 0.028, 0.0, -0.018, -0.036, -0.054, -0.082].map((y, i) => [new THREE.BoxGeometry(i % 4 === 3 ? 0.1 : 0.164, 0.0052, 0.0012).translate(i % 4 === 3 ? -0.032 : 0, y, 0.001), '#a39d92'] as const), [new THREE.BoxGeometry(0.052, 0.004, 0.0012).rotateZ(0.12).translate(0.05, -0.118, 0.001), '#4b5563']]), half: 0.1, rough: 1}
/** half of one: baked on its tray, so flat below and domed above, dark on top and pale at its foot; three cuts of the baker's
 *  knife that opened in the oven, flour in them; and where it was halved, the crumb with its holes right up to the crust (a
 *  smooth tube of one brown before: a block in his arms, 30.12.2026) */
const loafGeo = (): G => {
  const X0 = -0.07, X1 = 0.092, nx = 44, na = 40, dark = new THREE.Color('#74431f'), side = new THREE.Color('#a8764a'), foot = new THREE.Color('#c9a980'), open = new THREE.Color('#e3cda6'), flour = new THREE.Color('#efe6d4'), crumb = new THREE.Color('#f2e8d3'), hole = new THREE.Color('#cdb792'), rim = new THREE.Color('#8a5a33')
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), step = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q) }
  const lump = (x: number, a: number) => 0.5 * Math.sin(x * 90 + a * 3) + 0.3 * Math.sin(a * 7 - x * 60) + 0.2 * Math.sin(x * 210 + a * 11)
  const at = (t: number, a: number, r = 1): [number, number, number, number] => { const x = X0 + (X1 - X0) * t, k = (t - 0.5) / 0.5, end = k > 0 ? Math.pow(Math.max(0, 1 - Math.pow(k, 2.6)), 0.46) : 1, up = Math.sin(a), z = Math.cos(a)
    // the baker's cuts, slantwise over the top
    let cut = 0; for (const m of [-0.034, 0.006, 0.046]) cut = Math.max(cut, 1 - Math.min(1, Math.abs(x - m - z * 0.016) / 0.0088)); cut = step(cut) * step((up - 0.42) / 0.3) * step(end * 1.6 - 0.5)
    const y = (up > 0 ? up * 0.056 : Math.max(-0.027, up * 0.044)) * end, w = z * 0.06 * end * (up < 0 ? 1 : 1 - 0.08 * up), grow = 1 + 0.012 * lump(x, a) - 0.085 * cut + 0.045 * step(cut * 2.2) * (1 - cut)
    return [x, y * grow * r, w * grow * r, cut] }
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) { const a = j / na * Math.PI * 2, [x, y, z, cut] = at(i / nx, a); pos.push(x, y, z)
    c.copy(side).lerp(dark, step((Math.sin(a) - 0.05) / 0.75)).lerp(foot, step((-Math.sin(a) - 0.1) / 0.45)).lerp(flour, 0.16 * step(lump(x * 1.7, a * 1.3) * 1.6)).lerp(open, cut * 0.92).multiplyScalar(1 + 0.07 * lump(x, a)); col.push(c.r, c.g, c.b) }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  // where the knife went through: rings of crumb, the crust a thin line round it
  const b0 = pos.length / 3, nr = 12
  for (let k = 0; k <= nr; k++) for (let j = 0; j <= na; j++) { const r = k / nr, a = j / na * Math.PI * 2, [x, y, z] = at(0, a, r), h = Math.sin(z * 310 + y * 140) * Math.sin(y * 290 - z * 90) * Math.sin(z * 120 + y * 210 + 1)
    pos.push(x - 0.0006 + (h > 0.34 && r < 0.9 ? 0.003 : 0), y, z); c.copy(crumb).lerp(hole, h > 0.34 ? 0.75 : Math.max(0, h) * 0.5).lerp(rim, step((r - 0.88) / 0.08)); col.push(c.r, c.g, c.b) }
  for (let k = 0; k < nr; k++) for (let j = 0; j < na; j++) { const a = b0 + k * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
export const LOAF: Form = {geo: loafGeo, half: 0.1, rough: 0.92}
/** one slice of it, thin as they were cut that evening: the crust's own line round it, domed above and flat below */
const SLICE: Form = {geo: () => { const line = (r: number): THREE.Shape => { const s = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, up = Math.sin(a), x = Math.cos(a) * 0.064 * r, y = (up > 0 ? up * 0.056 : Math.max(-0.032, up * 0.05)) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y) } return s }
  const cut = (r: number, d: number) => new THREE.ExtrudeGeometry(line(r), {depth: d, bevelEnabled: false, curveSegments: 1}).translate(0, 0, -d / 2)
  return paintedParts([[cut(1, 0.006), '#9a6538'], [cut(0.93, 0.0068), '#f4ead6'], ...[[-0.02, 0.02, 4], [0.018, 0.028, 3], [0.03, 0.002, 3.4], [-0.034, -0.006, 2.6], [0.004, -0.012, 4.2], [-0.008, 0.038, 2.4], [0.02, -0.018, 2.4], [-0.018, -0.02, 2.8]].map(([x, y, r]) => [new THREE.CylinderGeometry(r! / 1000, r! / 1000, 0.0072, 9).rotateX(Math.PI / 2).translate(x!, y!, 0), '#d9c6a4'] as const)]) }, half: 0.055, rough: 1}
/** a sheet two arms wide, hung from two hands: theirs (nobody's colours, what it said crossed out), ours, a flag, a scarf held open */
type Sheet = 'loot' | 'banner' | 'shout' | 'shout-odd'
const isPrinted = (k: string): k is Sheet => k === 'loot' || k === 'banner' || k === 'shout' || k === 'shout-odd'
const cloth = (k: Sheet | 'flag' | 'scarf', c: {a: string; b: string}): {geo: G; w: number; h: number} => {
  const w = k === 'scarf' ? 1.05 : k === 'flag' ? 0.98 : 1.24, h = k === 'scarf' ? 0.17 : k === 'flag' ? 0.66 : 0.6, print = isPrinted(k), nx = k === 'scarf' ? 36 : 26, ny = 15
  const flat = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, -h / 2, 0), g = print ? flat : flat.toNonIndexed(), P = g.getAttribute('position') as THREE.BufferAttribute, col = new Float32Array(P.count * 3).fill(1), q = new THREE.Color(), A = new THREE.Color(c.a), B = new THREE.Color(c.b)
  // (a stripe ends where it ends: a face of it is one colour, so no edge is a blur)
  if (!print) for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3 / w + 0.5, y = -(P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3 / h
    q.copy(k === 'scarf' ? Math.floor(x * 9) % 2 === 1 ? B : A : y > 1 / 3 && y < 2 / 3 ? B : A); for (let j = 0; j < 3; j++) q.toArray(col, (i + j) * 3) }
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w + 0.5, y = -P.getY(i) / h
    // it hangs between two hands: a belly in the middle, folds from each hand
    P.setY(i, P.getY(i) - Math.sin(Math.PI * x) * 0.05 * (1 - y * 0.4)); P.setZ(i, Math.sin(x * 17 + y * 2) * 0.014 * (0.3 + y) + Math.sin(x * 7 - y * 3) * 0.016 * y) }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (g !== flat) flat.dispose(); g.computeVertexNormals(); return {geo: g, w, h} }
/** the season's real shirt, hung by its shoulders: the sleeves fall, the front has a body behind it */
const kitCloth = (): G => { const g = new THREE.PlaneGeometry(1, 1.12, 18, 16).translate(0, -0.4, 0), P = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, 0.1 * Math.cos(Math.PI * Math.min(1, Math.abs(x) * 1.7) / 2) - 0.05 + Math.sin(x * 15 + y * 4) * 0.012 * (0.4 - y)); P.setY(i, y - Math.max(0, Math.abs(x) - 0.3) * 0.35) }
  g.computeVertexNormals(); return g }
/** the same shirt folded for a drawer: the chest of it on top, soft at its edges, and the rest of it under (28.12.2026: what he gave back looked like a box) */
const FOLD = {w: 0.27, h: 0.27, d: 0.046, u: [0.26, 0.74], v: [0.455, 0.94]} as const
const foldedKit = (): {front: G; under: G} => { const soft = (g: G, z0: number) => { const P = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / FOLD.w * 2, y = P.getY(i) / FOLD.h * 2, e = Math.max(Math.abs(x), Math.abs(y)) ** 6
    P.setZ(i, P.getZ(i) * (1 - 0.55 * e) + z0 * (1 - 0.55 * e) + Math.sin(x * 5 + y * 3) * 0.0025) } g.computeVertexNormals(); return g }
  const front = new THREE.PlaneGeometry(FOLD.w, FOLD.h, 14, 14), U = front.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < U.count; i++) U.setXY(i, FOLD.u[0] + U.getX(i) * (FOLD.u[1] - FOLD.u[0]), FOLD.v[0] + U.getY(i) * (FOLD.v[1] - FOLD.v[0]))
  return {front: soft(front, FOLD.d / 2 + 0.002), under: soft(new THREE.BoxGeometry(FOLD.w, FOLD.h, FOLD.d, 10, 10, 2), 0)} }
/** a paper packet, small: its torn top is a second piece */
const PK = {w: 0.105, h: 0.14, top: 0.022}
const packetPiece = (top: boolean): G => { const h = top ? PK.top : PK.h - PK.top, g = new THREE.BoxGeometry(PK.w, h, top ? 0.004 : 0.009, 14, 1, 1), P = g.getAttribute('position') as THREE.BufferAttribute, U = g.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < P.count; i++) { const y0 = top ? PK.h / 2 - PK.top + (P.getY(i) + h / 2) : -PK.h / 2 + (P.getY(i) + h / 2); U.setXY(i, P.getZ(i) < 0 ? 0.5 - P.getX(i) / PK.w : 0.5 + P.getX(i) / PK.w, 0.5 + y0 / PK.h)
    // (torn paper: the edge between the two is ragged)
    if (top ? P.getY(i) < 0 : P.getY(i) > 0) P.setY(i, P.getY(i) + (((i * 7919) % 13) / 13 - 0.5) * 0.007) }
  g.computeVertexNormals(); return g }
export type ShownPic = {/** which photograph the scene is about */ photo?: PhotoId; /** the shirt of the season, drawn */ kit?: THREE.Texture | null; /** what is printed on a packet */ name?: string; /** the face of the first sticker */ card?: THREE.Texture | null}
export type ShownThing = {/** what he has in his hands in this picture; after he is posed, the thing goes into the palms as they are */ place(thing: FilmThing | null, palm: (side: 'l' | 'r', at: THREE.Vector3) => boolean, eye: THREE.Vector3, pic?: ShownPic, /** his height, metres */ tall?: number): void}
/** what he shows them after it worked (hood/triumph.ts) */
export function createShown(o: {/** the street's own ball (look/balls.ts): the one he plays with */ ball?: () => THREE.Mesh; scene: THREE.Scene; keep: <T extends {dispose(): void}>(x: T) => T; club: {a: string; b: string}; /** the alphabet of his street: what is painted on a sheet is in it */ tongue?: () => 'en' | 'he' | 'el'; /** what a newspaper is printed with, once it has come (look/housePrint.ts) */ front?: (m: THREE.MeshStandardMaterial) => void; /** the photograph, printed on its card */ snap?: (m: THREE.MeshStandardMaterial, id: PhotoId) => void}): ShownThing {
  const F = forms(o.club), made = new Map<string, {m: THREE.Mesh; w: number}>(), a = new THREE.Vector3(), b = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(), M = new THREE.Matrix4()
  const get = (id: HandThing | 'second' | Sheet | 'hoop' | 'loaf' | 'slice' | 'slip' | 'sticker' | 'hat' | 'hatful' | 'coats' | 'stool' | 'phone' | 'camera' | 'papers') => { let q = made.get(id)
    if (!q && id === 'ball' && o.ball) { const m = o.ball(); m.visible = false; o.scene.add(m); q = {m, w: 0}; made.set(id, q) }
    if (!q) { const big = isPrinted(id) || id === 'flag' || id === 'scarf' ? cloth(id, o.club) : null, f = big ? null : id === 'second' || id === 'tickets' ? F.ticket : id === 'hoop' ? HOOP : id === 'loaf' ? LOAF : id === 'slice' ? SLICE : id === 'slip' ? SLIP : id === 'sticker' ? STICKER : id === 'hat' ? hat(o.club) : id === 'hatful' ? hatful(o.club) : id === 'coats' ? COATS : id === 'stool' ? STOOL : id === 'phone' ? PHONE : id === 'camera' ? CAMERA : id === 'papers' ? PAPERS : F[id as HandThing]
      const m = new THREE.Mesh(o.keep(big ? big.geo : f!.geo()), o.keep(new THREE.MeshStandardMaterial(isPrinted(id) ? {map: o.keep(clothPrint(id, o.club, o.tongue?.())), roughness: 1, side: THREE.DoubleSide} : f?.map === 'radio' ? {map: o.keep(radioPrint()), vertexColors: true, roughness: f.rough} : f?.map ? {color: '#f2ece0', map: o.keep(f.map === 'photo' ? blankPrint() : f.map === 'sticker' ? stickerPrint(o.club) : newsprint()), roughness: f.map === 'sticker' ? 0.45 : 0.95} : {vertexColors: true, roughness: big ? 1 : f?.rough ?? 0.8, side: big ? THREE.DoubleSide : THREE.FrontSide})))
      if (f?.map === 'news') o.front?.(m.material as THREE.MeshStandardMaterial)
      m.castShadow = true; m.visible = false; m.name = `shown:${id}`; o.scene.add(m); q = {m, w: big?.w ?? 0}; made.set(id, q) }
    return q }
  /** a photograph is printed whoever has it, the main thing of the picture or one beside it (a white card was given away in the-box, 29.12.2026) */
  const show = (id: Parameters<typeof get>[0], pic: ShownPic) => { const q = get(id); if (id === 'photo') o.snap?.(q.m.material as THREE.MeshStandardMaterial, pic.photo ?? 'together'); return q }
  // the shirt, and the packet with the card in it: made when a film asks for them
  let folded: {front: THREE.Mesh; under: THREE.Mesh} | null = null, kit: THREE.Mesh | null = null, pk: {body: THREE.Mesh; top: THREE.Mesh; card: THREE.Mesh} | null = null
  const c = new THREE.Vector3(), basis = (m: THREE.Mesh, face: THREE.Vector3, lean = 0) => { z.copy(face).normalize(); x.crossVectors(y.set(0, 1, 0), z).normalize(); y.crossVectors(z, x); m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); if (lean) m.rotateX(lean) }
  const mesh = (g: G, m: THREE.Material) => { const o1 = new THREE.Mesh(o.keep(g), o.keep(m)); o1.castShadow = true; o1.visible = false; o.scene.add(o1); return o1 }
  const packet = (pic: ShownPic) => { if (!pk) { const print = o.keep(packetPrint(o.club, pic.name ?? '')), mat = new THREE.MeshStandardMaterial({map: print, roughness: 0.55}); pk = {body: mesh(packetPiece(false), mat), top: mesh(packetPiece(true), mat), card: mesh(new THREE.BoxGeometry(0.086, 0.115, 0.0016), new THREE.MeshStandardMaterial({color: '#f6f1e4', roughness: 0.4}))} }
    const cm = pk.card.material as THREE.MeshStandardMaterial; if (pic.card && cm.map !== pic.card) { cm.map = pic.card; cm.color.set('#ffffff'); cm.needsUpdate = true }
    return pk }
  /** a thing in nobody's hand: where the film has it */
  const laid = (q: {m: THREE.Mesh}, thing: FilmThing, eye: THREE.Vector3) => { const at = thing.at!; q.m.visible = true; q.m.position.set(at.x, at.y, at.z)
    // (what goes from a hand to a hand does not roll: it is upright, and seen)
    if (thing.id === 'hat' || thing.id === 'hatful' || thing.id === 'coats' || thing.id === 'stool') { q.m.rotation.set(0, thing.turn ?? 0, 0); return }
    if (thing.id !== 'ball' && thing.id !== 'hoop') { basis(q.m, c.subVectors(eye, q.m.position))
      // (in a hand: by its lower edge, and before the fingers: a fist is a hand's breadth thick, and at two and a half centimetres it stood in front of the picture. The photograph of his father was a fist, 29.12.2026)
      if (thing.held) { const g = q.m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const h = g.boundingBox!.max.y - g.boundingBox!.min.y, page = PAGE.has(thing.id), small = thing.id === 'key' || thing.id === 'coin' || thing.id === 'phone'
        if (thing.id === 'loaf') q.m.position.addScaledVector(y, 0.058).addScaledVector(z, 0.034)
        // (a ticket beside the main thing of the picture is held as that one is: over the fist, by its edge. His father "held up a third" with an empty hand, 31.12.2026)
        if (thing.id === 'ticket') q.m.position.addScaledVector(y, 0.05).addScaledVector(z, 0.03)
        if (page || small) q.m.position.addScaledVector(y, page ? h * 0.48 : 0.045).addScaledVector(z, page ? 0.056 : 0.024) }
      return }
    q.m.rotation.set(at.z / 0.11, 0, -at.x / 0.11) }
  return {place(thing, palm, eye, pic = {}, tall = 1.76) {
    const near = new Set<string>(); for (let u = thing; u; u = u.also ?? null) near.add(u.id); if (thing?.id === 'tickets') near.add('second')
    for (const [k, q] of made) if (!near.has(k)) q.m.visible = false
    for (let u = thing?.also ?? null; u; u = u.also ?? null) if (u.at) laid(show(u.id as HandThing, pic), u, eye)
    if (kit && thing?.id !== 'kit') kit.visible = false
    if (folded && !(thing?.id === 'shirt' && pic.kit)) folded.front.visible = folded.under.visible = false
    if (pk && thing?.id !== 'packet') pk.body.visible = pk.top.visible = pk.card.visible = false
    if (!thing) return
    if (thing.id === 'kit') { if (!pic.kit) { if (kit) kit.visible = false; return }
      kit ??= mesh(kitCloth(), new THREE.MeshStandardMaterial({roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.35})); const km = kit.material as THREE.MeshStandardMaterial; if (km.map !== pic.kit) { km.map = pic.kit; km.needsUpdate = true }
      kit.visible = palm('r', a) && palm('l', b); if (!kit.visible) return
      x.subVectors(b, a).normalize(); z.crossVectors(x, y.set(0, 1, 0)).normalize(); if (z.x * (eye.x - a.x) + z.z * (eye.z - a.z) < 0) { z.negate(); x.negate() } y.crossVectors(z, x)
      kit.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); kit.position.addVectors(a, b).multiplyScalar(0.5).addScaledVector(z, 0.02); kit.scale.setScalar(0.4 * tall); return }
    if (thing.id === 'packet') { const p = packet(pic), torn = Math.min(1, thing.up), out = thing.card ?? 0; p.body.visible = true; p.top.visible = torn < 1 || out < 0.35; /* (it is in there from the first picture, too small to see: what a card is painted with is ready when his hand comes out) */ p.card.visible = true; p.card.scale.setScalar(out > 0.02 ? 1 : 0.01)
      if (thing.at) { p.body.position.set(thing.at.x, thing.at.y, thing.at.z); z.set(eye.x - thing.at.x, 0, eye.z - thing.at.z).normalize(); x.set(0, 1, 0).addScaledVector(z, 0.24); basis(p.body, c.copy(x)); p.body.rotateZ(0.35); p.top.quaternion.copy(p.body.quaternion); p.top.position.copy(p.body.position).add(c.set(0, PK.h / 2, 0).applyQuaternion(p.body.quaternion)); p.top.visible = true; p.card.position.copy(p.body.position); return }
      const okR = palm('r', a), whole = torn <= 0 && out <= 0, okL = !whole && palm('l', b)
      const hold = whole ? a : b; if (whole ? !okR : !okL) { p.body.visible = p.top.visible = p.card.visible = false; return }
      c.subVectors(eye, hold); basis(p.body, c); p.body.position.copy(hold).addScaledVector(z, 0.022).addScaledVector(y, whole ? 0.02 : 0.035)
      p.top.quaternion.copy(p.body.quaternion); p.top.position.copy(p.body.position).addScaledVector(y, PK.h / 2)
      if (torn > 0 && okR) { // it comes away from one end to the other, in the hand that pulls it
        x.setFromMatrixColumn(M.makeRotationFromQuaternion(p.body.quaternion), 0); c.copy(a).addScaledVector(z, 0.02); p.top.position.lerp(c, torn * torn); p.top.rotateZ(-0.9 * torn); if (out > 0) p.top.position.y -= out * 0.5 }
      if (out <= 0.02) p.card.position.copy(p.body.position)
      else { c.subVectors(eye, a); basis(p.card, c); c.copy(p.body.position); p.card.position.copy(a).addScaledVector(z, 0.03).addScaledVector(y, 0.045); p.card.position.lerp(c, 1 - Math.min(1, out * 1.6)) }
      return }
    // the season's own shirt, folded, on his two hands
    if (thing.id === 'shirt' && pic.kit && !thing.at) { const g0 = made.get('shirt'); if (g0) g0.m.visible = false
      if (!folded) { const g = foldedKit(); folded = {front: mesh(g.front, new THREE.MeshStandardMaterial({roughness: 0.95, alphaTest: 0.35})), under: mesh(g.under, new THREE.MeshStandardMaterial({color: o.club.a, roughness: 1}))} }
      const fm = folded.front.material as THREE.MeshStandardMaterial; if (fm.map !== pic.kit) { fm.map = pic.kit; fm.needsUpdate = true }
      const ok = palm('r', a), two = palm('l', b); folded.front.visible = folded.under.visible = ok; if (!ok) return
      if (two) a.lerp(b, 0.5); c.subVectors(eye, a); basis(folded.under, c, -0.35); folded.under.position.copy(a).addScaledVector(y, 0.085).addScaledVector(z, 0.035); folded.front.quaternion.copy(folded.under.quaternion); folded.front.position.copy(folded.under.position); return }
    const q = show(thing.id, pic)
    // (it lies or rolls on the ground, in nobody's hand: it turns as far as it has gone)
    if (thing.at) { laid(q, thing, eye); return }
    const okR = palm('r', a)
    if (q.w) { const okL = palm('l', b); q.m.visible = okR && okL; if (!q.m.visible) return
      // its two top corners are in his two fists: as wide as his arms are apart, and it hangs from them
      x.subVectors(b, a); const span = Math.max(0.12, x.length()); x.divideScalar(span); z.crossVectors(x, y.set(0, 1, 0)).normalize(); if (z.x * (eye.x - a.x) + z.z * (eye.z - a.z) < 0) { z.negate(); x.negate() } y.crossVectors(z, x)
      q.m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); q.m.position.addVectors(a, b).multiplyScalar(0.5).addScaledVector(z, 0.03); q.m.position.y += 0.03; q.m.scale.set((span + 0.1) / q.w, Math.min(1, (span + 0.25) / q.w), 1); return }
    q.m.visible = okR; if (!okR) return
    z.subVectors(eye, a).normalize(); x.crossVectors(y.set(0, 1, 0), z).normalize(); y.crossVectors(z, x)
    // (bread lies ON his hands, on both when both are there, and a man's fists are higher than a boy's: it hung over the one and was lost in the sleeve of the other)
    const bread = thing.id === 'loaf', two = bread && palm('l', b) && a.distanceTo(b) < 0.3; if (two) a.lerp(b, 0.5)
    q.m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); q.m.position.copy(a).addScaledVector(y, two ? 0.038 * tall - 0.01 : bread ? 0.072 : 0.05).addScaledVector(z, 0.03)
    // (one behind the other in the same fingers, until a thumb moves it out)
    if (thing.id === 'tickets') { const p = get('second').m, k = thing.up; p.visible = k > 0.01; p.quaternion.copy(q.m.quaternion); p.rotateZ(SECOND.turn * k); p.position.copy(q.m.position).addScaledVector(x, SECOND.x * k).addScaledVector(y, SECOND.y * k).addScaledVector(z, SECOND.z) }
  }}
}
