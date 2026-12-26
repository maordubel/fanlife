/**
 * LIFE · the acts in the street — THE HOUSE CUT OPEN, drawn (three-windows, `lib/life/hood/acts3d/panes.ts`): one night, one
 * house with its front off, and a life going on in every room of it. A theatre set: one long lens, rooms side by side, and
 * walls that really slide on a rail in the floor.
 *
 * What a room holds stays where it is and the walls come over it: every fragment knows which room it belongs to and is not
 * drawn past that room's walls. Each room has its own lamp, and it is not one of the scene's (the light of the street would
 * be the same in all of them): the lamps are three numbers each in the shader of whatever stands here, so a room can be
 * warm, or cold, or dark, by itself; and what falls out of the rooms lies on the pavement, as wide as they are.
 *
 * The things are the house's own (props, sets, people of the period); walls, floors and what is made here carry the film's
 * scanned surfaces (film.ts).
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {HOUSE, setsOf, type PaneRoom, type PanesScene, type PanesV, type RoomSet} from '@/lib/life/hood/acts3d/panes'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {loadProp, type PropId} from '../look/props'
import {TOWN, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'
import {redHeld} from '../human/coat'
import {loadSet, painted, WAIT, type SetId} from './set'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const {front: F, h: H, deep: D, wall: T} = HOUSE
/** as much of a room as can ever be seen: the widest a wall can make it, and a little */
const WIDE = 2.3
type Shape = THREE.BufferGeometry
type Put = {u: number; y?: number; v: number; yaw?: number; s?: number | readonly [number, number, number]}
type Lamp = {u: number; y: number; v: number; c: string; k: number; amb: number}
type Plan = {wall: string; dado: string; floor: string; as: Finish; under: Finish; lamp: Lamp; bits: Shape[]; props?: readonly (readonly [PropId, Put])[]; sets?: readonly (readonly [SetId, Put, Readonly<Record<string, string>>])[]}
type Built = {g: THREE.Group; sides: THREE.Mesh[]; lamp: Lamp; tint: THREE.Color}

/** the light of a room, laid into three's own standard material. `uPaneRoom`: whose thing it is (−1: the room it has its middle in now, −2: outside) */
const LAMPS = 4
export function paneShader(sh: {vertexShader: string; fragmentShader: string}): void {
  sh.vertexShader = 'varying vec3 vPane;\nvarying vec3 vPaneHome;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 paneP = vec4(transformed, 1.0), paneQ = vec4(0.0, 0.0, 0.0, 1.0);
#ifdef USE_INSTANCING
paneP = instanceMatrix * paneP; paneQ = instanceMatrix * paneQ;
#endif
vPane = (modelMatrix * paneP).xyz; vPaneHome = (modelMatrix * paneQ).xyz;`)
  sh.fragmentShader = `varying vec3 vPane;\nvarying vec3 vPaneHome;\nuniform float uPaneRoom;\nuniform vec3 uPaneO;\nuniform float uPaneEdge[${LAMPS + 1}];\nuniform vec3 uPaneAt[${LAMPS}];\nuniform vec4 uPaneLamp[${LAMPS}];\nuniform vec3 uPaneNight;\n` + sh.fragmentShader
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
vec3 paneW = vec3(uPaneO.x - vPane.x, vPane.y - uPaneO.y, vPane.z - uPaneO.z);
float paneMine = uPaneRoom, paneX = uPaneO.x - vPaneHome.x;
if (uPaneRoom > -1.5 && uPaneRoom < -0.5) for (int i = 0; i < ${LAMPS}; i++) if (paneX >= uPaneEdge[i] && paneX < uPaneEdge[i + 1]) paneMine = float(i);
if (paneMine > -0.5 && (uPaneRoom > -0.5 || vPaneHome.z - uPaneO.z > ${F.toFixed(2)})) { for (int i = 0; i < ${LAMPS}; i++) if (float(i) == paneMine && (paneW.x < uPaneEdge[i] || paneW.x > uPaneEdge[i + 1])) discard; }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
vec3 paneD = vec3(0.0), paneS = vec3(0.0), paneV = normalize(vViewPosition);
if (uPaneRoom < -1.5) {
  paneD = uPaneNight * (0.6 + 0.4 * normal.y);
  float paneZ = max(${F.toFixed(2)} - paneW.z, 0.0);
  for (int i = 0; i < ${LAMPS}; i++) { float off = max(max(uPaneEdge[i] - paneW.x, paneW.x - uPaneEdge[i + 1]), 0.0), wide = uPaneEdge[i + 1] - uPaneEdge[i], over = max(paneW.y - ${H.toFixed(2)}, 0.0);
    paneD += uPaneLamp[i].rgb * wide * 0.5 * exp(-off * off * (14.0 / (1.0 + 2.5 * paneZ))) / (1.0 + 0.9 * paneZ * paneZ + 9.0 * over); }
} else for (int i = 0; i < ${LAMPS}; i++) {
  if (float(i) != paneMine) continue;
  vec3 paneL = (viewMatrix * vec4(uPaneO.x - uPaneAt[i].x, uPaneAt[i].y + uPaneO.y, uPaneAt[i].z + uPaneO.z, 1.0)).xyz + vViewPosition; float paneR = length(paneL); paneL /= paneR;
  float paneN = dot(normal, paneL), paneEnd = min(paneW.x - uPaneEdge[i], uPaneEdge[i + 1] - paneW.x);
  float paneK = max(paneN * 0.85 + 0.15, 0.0) / (1.0 + 0.5 * paneR * paneR) + uPaneLamp[i].w * (0.75 + 0.25 * normal.y);
  paneK *= (0.62 + 0.38 * smoothstep(0.0, 0.3, paneEnd)) * (0.7 + 0.3 * smoothstep(0.0, 0.28, paneW.y)) * (0.74 + 0.26 * smoothstep(0.0, 0.45, ${(F + D).toFixed(2)} - paneW.z));
  paneD = uPaneLamp[i].rgb * paneK;
  paneS = uPaneLamp[i].rgb * pow(max(dot(normal, normalize(paneL + paneV)), 0.0), mix(70.0, 6.0, roughnessFactor)) * (1.0 - roughnessFactor) * 0.35 / (1.0 + 0.2 * paneR * paneR);
}
reflectedLight.directDiffuse = reflectedLight.directDiffuse * 0.12 + material.diffuseColor * paneD;
reflectedLight.directSpecular = reflectedLight.directSpecular * 0.12 + paneS;
reflectedLight.indirectDiffuse *= 0.2; reflectedLight.indirectSpecular *= 0.25;`)
}

export function drawPanes(o: PictureKit): ActPicture {
  const {bench, keep, lite, cB, chalk, dark} = o, /* under a warm lamp a bright red is an orange, and that is another club's (26.12.2026) */ cA = '#' + redHeld(new THREE.Color(o.cA)).getHexString(), {mk, inst, more, clear, sent, part, built, pick} = bench, group = bench.group('acts3d-panes')

  /* ─── the light ─── */
  const light = {uPaneO: {value: new THREE.Vector3()}, uPaneEdge: {value: new Array<number>(LAMPS + 1).fill(0)}, uPaneAt: {value: Array.from({length: LAMPS}, () => new THREE.Vector3())}, uPaneLamp: {value: Array.from({length: LAMPS}, () => new THREE.Vector4())}, uPaneNight: {value: new THREE.Color('#465377')}}
  /** anything here is lit by the rooms: `was` is what its own shader already does */
  const litBy = <M extends THREE.Material>(m: M, room: number): M => {
    const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m)()
    m.onBeforeCompile = (sh, r) => { was(sh, r); Object.assign(sh.uniforms, light, {uPaneRoom: {value: room}}); paneShader(sh) }
    m.customProgramCacheKey = () => key + '|life-panes'; m.userData.dayFixed = true; (m as M & {fog?: boolean}).fog = false; return m
  }
  /** the film's surfaces under a room's own lamp */
  const film = (room: number, p: THREE.MeshStandardMaterialParameters = {}) => { const m = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85, metalness: 0, ...p})); m.onBeforeCompile = bench.film.paint.onBeforeCompile; m.customProgramCacheKey = () => 'life-film'; return litBy(m, room) }
  const mOut = film(-2), mAny = film(-1), mTint = film(-1, {side: THREE.DoubleSide})
  /** far away, or behind somebody else's curtain: lit by nothing of this house */
  const mFar = keep(new THREE.MeshBasicMaterial({vertexColors: true, fog: false})); mFar.userData.dayFixed = true

  /* ─── shapes ─── */
  const bx = (w: number, h: number, d: number, u: number, y: number, v: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), c, as)
  /** the edges nearest to us are never sharp */
  const rb = (w: number, h: number, d: number, u: number, y: number, v: number, c: string, as?: Finish, r = 0.012) => part(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(-u, y, v), c, as)
  const cy = (r0: number, r1: number, h: number, u: number, y: number, v: number, c: string, as?: Finish, lay: 'up' | 'u' | 'v' = 'up', seg = 14) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (lay === 'u') g.rotateZ(Math.PI / 2); if (lay === 'v') g.rotateX(Math.PI / 2); return part(g.translate(-u, y, v), c, as) }
  const ball = (r: number, u: number, y: number, v: number, c: string, sq: readonly [number, number, number] = [1, 1, 1], as?: Finish) => part(new THREE.SphereGeometry(r, 16, 12).scale(...sq).translate(-u, y, v), c, as)
  const B = F + D
  /** a window in the back wall: set in, with a sill, a bar across and the dark behind it */
  const windowAt = (u: number, y: number, w: number, h: number, frame = TOWN.paper as string) => [bx(w, h, 0.02, u, y, B - 0.02, '#141c2b', 'pane'), rb(w + 0.12, 0.06, 0.12, u, y - h / 2 - 0.03, B - 0.08, frame, 'wood'), rb(w + 0.1, 0.05, 0.07, u, y + h / 2, B - 0.05, frame, 'wood'), ...[-1, 1].map(s => rb(0.05, h, 0.07, u + s * w / 2, y, B - 0.05, frame, 'wood')), rb(0.03, h, 0.05, u, y, B - 0.04, frame, 'wood'), rb(w, 0.03, 0.05, u, y + h * 0.12, B - 0.04, frame, 'wood'), bx(0.05, 0.05, 0.01, u + w * 0.24, y - h * 0.2, B - 0.035, '#e9b48c', 'glow'), bx(0.05, 0.07, 0.01, u - w * 0.3, y + h * 0.02, B - 0.035, '#a9bcd8', 'glow')]
  /** a door in the back wall, set in, with its frame, its two panels and its handle */
  const doorAt = (u: number, c: string, w = 0.78) => [bx(w, 2.05, 0.03, u, 1.025, B - 0.03, c, 'door'), rb(0.07, 2.12, 0.09, u - w / 2 - 0.03, 1.06, B - 0.06, TOWN.paper, 'wood'), rb(0.07, 2.12, 0.09, u + w / 2 + 0.03, 1.06, B - 0.06, TOWN.paper, 'wood'), rb(w + 0.16, 0.08, 0.1, u, 2.12, B - 0.06, TOWN.paper, 'wood'), rb(w - 0.24, 0.72, 0.03, u, 1.5, B - 0.045, c, 'door'), rb(w - 0.24, 0.66, 0.03, u, 0.55, B - 0.045, c, 'door'), ball(0.028, u + w / 2 - 0.08, 1.02, B - 0.08, '#a8703f', [1, 1, 1], 'steel')]
  /** a table: a top and four legs, its front at the hands of whoever stands behind it */
  const table = (w: number, d: number, y: number, v: number, c: string, top = c) => [rb(w, 0.045, d, 0, y - 0.022, v, top, 'wood'), rb(w - 0.12, 0.08, d - 0.12, 0, y - 0.085, v, c, 'wood'), ...[-1, 1].flatMap(a => [-1, 1].map(b => rb(0.055, y - 0.05, 0.055, a * (w / 2 - 0.07), (y - 0.05) / 2, v + b * (d / 2 - 0.07), c, 'wood')))]
  const bowl = (u: number, y: number, v: number, c: string) => [cy(0.07, 0.04, 0.045, u, y + 0.023, v, c, 'label'), cy(0.058, 0.058, 0.004, u, y + 0.044, v, '#a4572f', 'plain')]
  /** a shirt on its hook, in his club's colour */
  const shirt = (u: number, y: number, v: number, c: string, trim: string) => { const s = new THREE.Shape(); s.moveTo(-0.17, -0.34); s.lineTo(0.17, -0.34); s.lineTo(0.165, 0.1); s.lineTo(0.25, 0.0); s.lineTo(0.31, 0.09); s.lineTo(0.15, 0.27); s.quadraticCurveTo(0, 0.2, -0.15, 0.27); s.lineTo(-0.31, 0.09); s.lineTo(-0.25, 0.0); s.lineTo(-0.165, 0.1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6}); return [part(g.rotateY(Math.PI).translate(-u, y, v), c, 'cloth'), rb(0.34, 0.035, 0.066, u, y - 0.32, v - 0.017, trim, 'cloth'), part(new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI).rotateZ(Math.PI).translate(-u, y + 0.265, v - 0.04), trim, 'cloth')] }

  /** what they are painting: a heart as big as a man, and the other half of it still a line of chalk */
  const heart = (u: number, y: number, v: number) => { const at = (a: number, k: number): [number, number] => [0.036 * k * 16 * Math.sin(a) ** 3, 0.036 * k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))], fill = new THREE.Shape(), all = Array.from({length: 25}, (_, i) => (i / 24) * Math.PI); all.forEach((a, i) => { const [x, z] = at(a, 1); if (i) fill.lineTo(x, z); else fill.moveTo(x, z) }); fill.closePath()
    return [part(new THREE.ShapeGeometry(fill).rotateY(Math.PI).translate(-u, y, v), cB, 'cloth'), ...all.slice(1).map((a, i) => { const [x0, y0] = at(-all[i]!, 1), [x1, y1] = at(-a, 1); return part(new THREE.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0) * 0.7, 0.018).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0).rotateY(Math.PI).translate(-u, y, v), chalk, 'line') })] }

  /* ─── the rooms ─── */
  const plans: Readonly<Record<RoomSet, () => Plan>> = {
    // the light that hums, the desk that is never clear, and no window that opens
    office: () => ({wall: '#93a09c', dado: '#5f716f', floor: '#77797a', as: 'plaster', under: 'concrete', lamp: {u: 0, y: 2.8, v: 1.35, c: '#dcefea', k: 3.3, amb: 0.17},
      bits: [...windowAt(-0.02, 1.95, 0.8, 0.72, '#b4b8ba'), rb(0.42, 1.28, 0.44, 0.86, 0.64, B - 0.26, '#6f7a80', 'steel'), ...[0.22, 0.64, 1.06].flatMap(y => [rb(0.38, 0.36, 0.02, 0.86, y, B - 0.49, '#7d898f', 'steel'), rb(0.12, 0.02, 0.03, 0.86, y + 0.08, B - 0.51, '#c8ccd2', 'steel')]), cy(0.012, 0.012, 2.9, -0.98, 1.5, B - 0.06, '#8d949c', 'steel'), rb(0.3, 0.42, 0.02, 0.55, 1.98, B - 0.03, TOWN.paper, 'paper')],
      props: [['office-desk', {u: 0, v: 1.98, yaw: Math.PI, s: [0.8, 0.94, 0.72]}], ['fluorescent', {u: 0, y: H - 0.05, v: 1.6}], ['desk-lamp', {u: -0.52, y: 0.75, v: 2.1, yaw: 2.5, s: 0.5}], ['school-chair', {u: -0.3, v: 1.5, yaw: 0.4, s: 0.85}]]}),
    // the lamp over the table, the pot, the drawings on the door
    kitchen: () => ({wall: '#d0a98a', dado: '#c4cbc4', floor: '#8d654a', as: 'plaster', under: 'wood', lamp: {u: 0.12, y: 2.02, v: 1.35, c: '#ffc893', k: 4.1, amb: 0.14},
      bits: [...windowAt(-0.5, 1.86, 0.62, 0.7), rb(1.6, 0.04, 0.24, -0.42, 1.36, B - 0.13, TOWN.wood, 'wood'), ...[-0.92, -0.72, -0.1, 0.12].map((u, i) => cy(0.045, 0.04, 0.13 + 0.02 * (i % 2), u, 1.45, B - 0.14, ['#b4623a', '#c9cfd8', '#7a2a22', '#8f98a6'][i]!, 'plain')), ...doorAt(0.68, '#a9b7ab', 0.66), rb(0.2, 0.26, 0.012, 0.6, 1.5, B - 0.07, TOWN.paper, 'paper'), cy(0.045, 0.045, 0.014, 0.6, 1.53, B - 0.078, cA, 'plain', 'v')],
      props: [['stove', {u: -0.26, v: 1.74, yaw: Math.PI, s: [1.1, 1, 0.95]}], ['pot', {u: -0.26, y: 0.87, v: 1.62, s: 1.35}], ['hanging-lamp', {u: 0.12, y: 1.98, v: 1.35, s: [0.8, 0.8, 0.8]}], ['wooden-stool', {u: 0.86, v: 1.7, yaw: 0.4}]]}),
    // four steps of an end, a light that is all from the front, and a chair somebody is keeping
    stand: () => ({wall: '#1a2234', dado: '#8b8f92', floor: '#8b8f92', as: 'plain', under: 'concrete', lamp: {u: 0, y: 2.9, v: 0.1, c: '#dfe9ff', k: 4.4, amb: 0.14},
      bits: [...[0, 1, 2].flatMap(i => [rb(WIDE, 0.38, 0.5, 0, 0.19 + i * 0.38, F + 1.42 + i * 0.36, '#9a9ea1', 'concrete', 0.02), rb(WIDE, 0.03, 0.05, 0, 0.385 + i * 0.38, F + 1.19 + i * 0.36, chalk, 'line')]), ...[-0.62, 0.62].flatMap(u => [cy(0.022, 0.022, 0.95, u, 0.47, F + 1.12, TOWN.steel, 'steel'), cy(0.02, 0.02, 0.95, u, 1.6, B - 0.1, TOWN.steel, 'steel')]), cy(0.022, 0.022, WIDE, 0, 0.95, F + 1.12, TOWN.steel, 'steel', 'u'), rb(1.5, 0.2, 0.1, 0, 2.78, B - 0.06, '#3c434b', 'steel')],
      props: [['monobloc', {u: -0.33, v: F + 0.98, yaw: Math.PI + 0.15, s: 0.92}]]}),
    // the one wall long enough for it, and paint on everything
    cloth: () => ({wall: '#8c5a49', dado: '#6e463a', floor: '#6e6862', as: 'brick', under: 'concrete', lamp: {u: 0.15, y: 2.3, v: 1.0, c: '#ffbd90', k: 4.4, amb: 0.13},
      bits: [rb(1.9, 0.05, 0.05, 0, 2.62, B - 0.1, TOWN.wood, 'wood'), part(new THREE.PlaneGeometry(1.86, 1.62, 18, 8).rotateY(Math.PI).translate(0, 1.8, B - 0.09), cA, 'cloth'), ...[-0.76, 0.76].map(u => part(new THREE.PlaneGeometry(0.2, 1.62).rotateY(Math.PI).translate(-u, 1.8, B - 0.095), cB, 'cloth')), ...heart(0.02, 1.82, B - 0.1),
        part(new THREE.PlaneGeometry(1.7, 0.85).rotateX(-Math.PI / 2).translate(0, 0.012, F + 0.62), chalk, 'cloth'), part(new THREE.PlaneGeometry(0.75, 0.5).rotateX(-Math.PI / 2).translate(0.32, 0.016, F + 0.66), cA, 'cloth'), part(new THREE.CircleGeometry(0.13, 20).rotateX(-Math.PI / 2).translate(-0.3, 0.016, F + 0.6), cB, 'cloth'),
        cy(0.09, 0.08, 0.19, 0.62, 0.095, F + 1.15, TOWN.steel, 'steel'), cy(0.082, 0.082, 0.008, 0.62, 0.186, F + 1.15, cA, 'water'), cy(0.09, 0.08, 0.19, -0.72, 0.095, F + 1.3, TOWN.steel, 'steel'), cy(0.082, 0.082, 0.008, -0.72, 0.186, F + 1.3, cB, 'water')],
      props: [['ladder', {u: 0.72, v: 2.15, yaw: 2.9, s: [0.8, 1.25, 0.9]}], ['caged-lamp', {u: 0.1, y: 2.32, v: 1.0, s: 0.75}]]}),
    // a card for every seat, and a plan of them on the wall
    cards: () => ({wall: '#7d8794', dado: '#59636f', floor: '#80654d', as: 'plaster', under: 'wood', lamp: {u: 0, y: 1.98, v: F + 0.72, c: '#ffcd9e', k: 3.9, amb: 0.12},
      bits: [...table(1.7, 0.55, 0.92, F + 0.62, TOWN.wood, '#93603b'), rb(1.5, 1.06, 0.03, 0, 1.92, B - 0.04, '#3b2f26', 'wood'), ...Array.from({length: 84}, (_, i) => bx(0.094, 0.114, 0.012, -0.66 + (i % 12) * 0.12, 1.5 + Math.floor(i / 12) * 0.14, B - 0.062, Math.hypot((i % 12) - 5.5, (Math.floor(i / 12) - 3) * 1.25) < 2.9 ? cB : cA, 'paper')), ...[0, 1, 2].map(i => rb(0.42, 0.3, 0.34, 0.68 - 0.04 * i, 0.15 + i * 0.3, 2.2, '#8f6a48', 'plain')), cy(0.004, 0.004, 1.0, 0, 2.5, F + 0.72, dark, 'dark')],
      props: [['hanging-lamp', {u: 0, y: 1.92, v: F + 0.72, s: [0.72, 0.8, 0.72]}], ['stool', {u: -0.5, v: 2.0}]]}),
    // a corner that looks like every other corner
    road: () => ({wall: '#8f8478', dado: '#6e665f', floor: '#5b6068', as: 'plaster', under: 'track', lamp: {u: 0.3, y: 2.72, v: 1.2, c: '#ffb887', k: 3.4, amb: 0.1},
      bits: [rb(WIDE, 0.14, 0.95, 0, 0.0, B - 0.46, TOWN.concrete, 'concrete'), rb(0.96, 1.9, 0.05, -0.48, 1.0, B - 0.05, '#5d6b70', 'steel'), ...Array.from({length: 15}, (_, i) => rb(0.92, 0.075, 0.025, -0.48, 0.16 + i * 0.118, B - 0.085, '#6f7d82', 'steel', 0.01)), part(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 20, 1, true, -0.2, 1.4).rotateZ(Math.PI / 2).rotateX(0.9).translate(0.48, 1.86, B - 0.12), '#7d5a54', 'awning'), ...doorAt(0.62, '#51625c', 0.62), cy(0.03, 0.03, 2.9, 1.0, 1.45, B - 0.07, '#7e8890', 'steel'), rb(0.5, 0.36, 0.05, 0.62, 2.55, B - 0.05, '#39424d', 'pane')],
      props: [['street-lamp', {u: 0.42, v: 1.78, yaw: -Math.PI / 2, s: 0.74}], ['trash-bag', {u: -0.75, y: 0.07, v: 2.1, s: 0.8}], ['box', {u: -0.42, y: 0.07, v: 2.05, yaw: 0.5}]]}),
    // under the stand: stone, one bulb, and what the whole week is counted on
    drum: () => ({wall: '#6b7180', dado: '#525866', floor: '#6b6966', as: 'concrete', under: 'concrete', lamp: {u: -0.05, y: 2.28, v: 1.05, c: '#ffd0b0', k: 3.9, amb: 0.1},
      bits: [cy(0.31, 0.31, 0.4, 0.02, 0.72, F + 0.62, cA, 'club', 'up', 26), ...[0.54, 0.9].map(y => cy(0.322, 0.322, 0.045, 0.02, y, F + 0.62, chalk, 'line', 'up', 26)), cy(0.3, 0.3, 0.012, 0.02, 0.925, F + 0.62, '#ece7da', 'skin', 'up', 26), ...Array.from({length: 8}, (_, i) => cy(0.006, 0.006, 0.36, 0.02 + 0.318 * Math.cos(i * 0.785), 0.72, F + 0.62 + 0.318 * Math.sin(i * 0.785), TOWN.steel, 'steel')), ...[0.4, 2.5, 4.6].map(a => cy(0.016, 0.016, 0.56, 0.02 + 0.2 * Math.cos(a), 0.27, F + 0.62 + 0.2 * Math.sin(a), TOWN.steel, 'steel')),
        cy(0.06, 0.06, WIDE, 0, 2.78, B - 0.18, '#59616c', 'steel', 'u'), cy(0.035, 0.035, WIDE, 0, 2.62, B - 0.1, '#7a4f3f', 'steel', 'u'), rb(0.7, 0.05, 0.3, 0.5, 1.62, B - 0.16, TOWN.wood, 'wood'), ...[0.28, 0.5, 0.72].map((u, i) => part(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 14).rotateZ(Math.PI / 2).translate(-u, 1.7, B - 0.16), [cA, cB, cA][i]!, 'cloth'))],
      props: [['caged-lamp', {u: -0.05, y: 2.3, v: 1.05, s: 0.75}]]}),
    // the corridor of a flat: everybody passes here, and the telephone lives here
    hall: () => ({wall: '#8a9788', dado: '#66756a', floor: '#a08d79', as: 'plaster', under: 'pave', lamp: {u: 0.1, y: 2.4, v: 1.2, c: '#ffd3ab', k: 3.4, amb: 0.11},
      bits: [...doorAt(0.4, '#6e5546'), rb(0.7, 0.05, 0.03, -0.45, 1.72, B - 0.04, TOWN.wood, 'wood'), ...[-0.7, -0.45, -0.2].map(u => cy(0.012, 0.012, 0.08, u, 1.71, B - 0.08, '#a8703f', 'steel', 'v')), ...shirt(-0.7, 1.38, B - 0.1, '#46525a', '#3a444b'), ...shirt(-0.2, 1.38, B - 0.12, '#7a4b3f', '#663c32')],
      props: [['nightstand', {u: -0.36, v: 1.9, yaw: Math.PI, s: [0.95, 1.18, 0.8]}], ['ceiling-lamp', {u: 0.1, y: 2.28, v: 1.2, s: 0.8}], ['clock', {u: 0.4, y: 2.34, v: B - 0.05, yaw: Math.PI}]]}),
    // paper, ink, and a wheel that is older than he is
    press: () => ({wall: '#7b6e66', dado: '#5e534d', floor: '#66605b', as: 'brick', under: 'concrete', lamp: {u: 0.1, y: 2.25, v: 1.0, c: '#ffd6b4', k: 4, amb: 0.12},
      bits: [cy(0.004, 0.004, WIDE, 0, 2.3, B - 0.5, TOWN.paper, 'cloth', 'u'), rb(1.5, 0.05, 0.3, 0, 1.5, B - 0.16, TOWN.wood, 'wood'), ...Array.from({length: 7}, (_, i) => cy(0.055, 0.055, 0.17, -0.62 + i * 0.2, 1.61, B - 0.17, [cA, dark, cB, '#5d636c', cA, '#7a2a22', dark][i]!, 'plain'))],
      sets: [['press', {u: 0, y: 0.92 * 0.62, v: F + 0.62, s: [0.42, 0.62, 0.42]}, {paper: '#efe9dc', wood: '#8a6d4d'}]], props: [['caged-lamp', {u: 0.1, y: 2.3, v: 1.0, s: 0.75}], ['box', {u: 0.72, v: 2.1, yaw: 0.3}]]}),
    // a small light left on, because he asked
    bed: () => ({wall: '#5f7196', dado: '#4a5a7c', floor: '#77604f', as: 'plaster', under: 'wood', lamp: {u: 0.7, y: 1.02, v: 1.45, c: '#ffb89c', k: 3, amb: 0.2},
      bits: [...windowAt(-0.38, 1.95, 0.66, 0.74), ...Array.from({length: 11}, (_, i) => part(new THREE.CircleGeometry(0.014 + 0.01 * wob(i), 5).rotateY(Math.PI).translate(0.75 - 1.5 * wob(i * 3), 2.4 + 0.5 * wob(i * 7), B - 0.012), '#cfe0dc', 'glow')), rb(0.86, 0.12, 0.6, 0.05, 0.62, 1.98, TOWN.paper, 'cloth', 0.05), part(new THREE.CapsuleGeometry(0.11, 0.22, 6, 12).rotateZ(Math.PI / 2).scale(1, 0.75, 1.3).translate(-0.34, 0.7, 2.0), '#dfe3ea', 'cloth'), ball(0.11, -0.7, 0.11, 1.35, chalk, [1, 1, 1], 'plain'), rb(1.0, 0.012, 0.6, 0, 0.006, F + 0.55, '#7a3b36', 'cloth', 0.005), rb(0.12, 0.62, 0.04, -0.95, 1.4, B - 0.05, cA, 'cloth', 0.015)],
      props: [['day-bed', {u: 0, v: 2.0, yaw: Math.PI, s: [0.78, 0.86, 0.9]}], ['nightstand', {u: 0.82, v: 2.05, yaw: Math.PI, s: 0.8}], ['desk-lamp', {u: 0.78, y: 0.5, v: 2.0, yaw: 2.6, s: 0.6}]]}),
    // five shirts on five hooks, and whoever wears them
    lockers: () => ({wall: '#a9b6b4', dado: '#72878a', floor: '#87898a', as: 'plaster', under: 'pave', lamp: {u: 0, y: 2.8, v: 1.3, c: '#e6f1ee', k: 3, amb: 0.16},
      bits: [rb(WIDE, 0.09, 0.03, 0, 1.98, B - 0.03, TOWN.wood, 'wood'), ...[-0.64, 0, 0.64].flatMap((u, i) => [cy(0.01, 0.01, 0.09, u, 1.97, B - 0.07, '#c8ccd2', 'steel', 'v'), ...shirt(u, 1.6, B - 0.09, cA, i === 1 ? chalk : cB)]), rb(WIDE, 0.05, 0.36, 0, 0.45, B - 0.24, TOWN.wood, 'wood'), ...[-0.8, 0, 0.8].map(u => rb(0.05, 0.43, 0.3, u, 0.21, B - 0.24, TOWN.steel, 'steel')), rb(0.3, 0.1, 0.12, -0.3, 0.06, B - 0.3, dark, 'dark', 0.04), rb(0.3, 0.1, 0.12, 0.36, 0.06, B - 0.32, chalk, 'plain', 0.04)],
      props: [['fluorescent', {u: 0, y: H - 0.05, v: 1.4}]]}),
    // a table with too many microphones on it, and one empty chair behind it
    mics: () => ({wall: '#33425a', dado: '#2a364a', floor: '#54555c', as: 'cloth', under: 'cloth', lamp: {u: 0, y: 2.7, v: -0.2, c: '#eef3ff', k: 4.2, amb: 0.14},
      bits: [...Array.from({length: 12}, (_, i) => rb(0.24, 0.24, 0.015, -0.78 + (i % 4) * 0.52, 1.3 + Math.floor(i / 4) * 0.52, B - 0.02, i % 2 ? cA : chalk, 'cloth', 0.03)), rb(1.75, 0.045, 0.56, 0, 0.8, F + 0.6, '#2c313a', 'cloth'), rb(1.7, 0.76, 0.04, 0, 0.4, F + 0.36, '#262d3b', 'cloth'), rb(1.71, 0.13, 0.05, 0, 0.7, F + 0.355, cA, 'cloth'), ...[-0.24, -0.1, 0.03, 0.17].flatMap((u, i) => [cy(0.007, 0.007, 0.2, u, 0.92, F + 0.5, TOWN.steel, 'steel'), ball(0.03, u, 1.03, F + 0.49, ['#2a2f36', '#a33a2e', '#2f5f9e', '#2a2f36'][i]!, [1, 1.35, 1], 'cloth')]), cy(0.03, 0.03, 0.17, 0.5, 0.9, F + 0.62, '#9fb6c7', 'water')],
      props: [['chair-blue', {u: -0.34, v: F + 1.42, yaw: Math.PI, s: 1}]]}),
    // the third floor, and the sofa is on the second
    sofa: () => ({wall: '#b3a08c', dado: '#7b8a86', floor: '#8a857d', as: 'plaster', under: 'concrete', lamp: {u: -0.1, y: 2.5, v: 1.1, c: '#ffd9b8', k: 3.5, amb: 0.12},
      bits: [...Array.from({length: 8}, (_, i) => rb(0.27, 0.19 * (i + 1), 0.62, -0.95 + i * 0.27, 0.095 * (i + 1), B - 0.34, '#a7a096', 'concrete', 0.015)), ...Array.from({length: 7}, (_, i) => cy(0.011, 0.011, 0.86, -0.82 + i * 0.27, 0.19 * (i + 1) + 0.43, B - 0.63, '#4b545c', 'steel')), part(new THREE.CylinderGeometry(0.024, 0.024, 2.35, 10).rotateZ(Math.PI / 2 - 0.613).translate(-0.02, 1.62, B - 0.63), '#6b3f24', 'wood')],
      props: [['box', {u: -0.72, v: 1.32, yaw: 0.35}], ['box', {u: -0.7, y: 0.34, v: 1.34, yaw: -0.2, s: 0.85}], ['ceiling-lamp', {u: -0.1, y: 2.4, v: 1.1, s: 0.7}]]}),
    // the corridor where they tell you any minute now
    ward: () => ({wall: '#c3d2cf', dado: '#86aaa6', floor: '#a4aaa9', as: 'plaster', under: 'pave', lamp: {u: 0, y: 2.8, v: 1.2, c: '#e2f4f0', k: 3, amb: 0.18},
      bits: [...[-0.36, 0.36].flatMap(u => [rb(0.7, 2.08, 0.05, u, 1.04, B - 0.05, '#8fa7a4', 'door'), cy(0.15, 0.15, 0.02, u, 1.56, B - 0.08, '#ffe6d2', 'glow', 'v', 24), part(new THREE.TorusGeometry(0.155, 0.018, 8, 24).translate(-u, 1.56, B - 0.085), '#c8ccd2', 'steel'), rb(0.44, 0.22, 0.012, u, 0.3, B - 0.082, '#c8ccd2', 'steel')]), rb(0.1, 0.012, 0.06, 0, 1.0, B - 0.09, TOWN.steel, 'steel'), rb(WIDE, 0.1, 0.05, 0, 0.92, B - 0.12, '#d3ddda', 'plain', 0.02), rb(0.34, 0.13, 0.08, 0, 2.32, B - 0.05, '#5e8f82', 'glow')],
      props: [['bench', {u: 0.6, v: 2.1, yaw: Math.PI - 0.15, s: 0.8}], ['fluorescent', {u: 0, y: H - 0.05, v: 1.3}], ['potted-plant-2', {u: -0.86, v: 2.15, s: 0.9}]]}),
    // soup for ten, and one spoon
    soup: () => ({wall: '#a3ad95', dado: '#d1cdbf', floor: '#7f6a58', as: 'plaster', under: 'pave', lamp: {u: 0, y: 1.96, v: F + 0.66, c: '#ffc697', k: 3.9, amb: 0.12},
      bits: [...table(1.75, 0.6, 0.9, F + 0.62, '#6b4a33', '#9a7350'), ...[-0.62, -0.42, 0.44, 0.64].flatMap((u, i) => bowl(u, 0.9, F + 0.5 + 0.1 * (i % 2), ['#c9cfd8', '#d9d6ce', '#b9c6c4', '#d9d6ce'][i]!)), ...[-0.52, 0.54].flatMap(u => bowl(u, 0.9, F + 0.76, '#c9cfd8')), ...windowAt(0.3, 1.95, 0.66, 0.7), rb(0.7, 0.9, 0.5, -0.62, 0.45, B - 0.26, '#d5d2c8', 'plain'), rb(0.74, 0.04, 0.54, -0.62, 0.92, B - 0.26, '#6f6a64', 'concrete')],
      props: [['pot', {u: 0, y: 0.9, v: F + 0.58, s: 1.7}], ['hanging-lamp', {u: 0, y: 1.92, v: F + 0.66, s: [0.72, 0.8, 0.72]}], ['kettle', {u: -0.62, y: 0.94, v: B - 0.24, yaw: 2.6, s: 0.85}]]}),
    // his own: two plates, one lamp, and nobody rang
    own: () => ({wall: '#a17c66', dado: '#7c5d4d', floor: '#74533e', as: 'plaster', under: 'wood', lamp: {u: 0.05, y: 1.86, v: 1.35, c: '#ffb884', k: 3.2, amb: 0.08},
      bits: [...windowAt(-0.02, 1.98, 0.7, 0.7), ...table(0.8, 0.55, 0.74, 1.62, '#5c3a26', '#7a5638'), cy(0.11, 0.09, 0.014, -0.2, 0.75, 1.56, '#d9d6ce', 'label'), cy(0.11, 0.09, 0.014, 0.2, 0.75, 1.68, '#d9d6ce', 'label'), cy(0.075, 0.075, 0.05, 0.2, 0.785, 1.68, '#c9cfd8', 'steel'), cy(0.004, 0.004, 1.1, 0.05, 2.5, 1.35, dark, 'dark')],
      props: [['dining-chair', {u: -0.52, v: 1.72, yaw: Math.PI / 2 + 0.2}], ['hanging-lamp', {u: 0.05, y: 1.86, v: 1.35, s: [0.62, 0.72, 0.62]}], ['frame', {u: -0.72, y: 1.6, v: B - 0.03, yaw: Math.PI, s: 0.6}]]}),
  }
  /** a loaded thing, stood in its place, each of its materials one shape and lit by the room it is in */
  function stand(root: THREE.Object3D, p: Put, i: number, g: THREE.Group): void {
    const by = new Map<THREE.Material, Shape[]>(), at = new THREE.Matrix4(), s = p.s ?? 1, v = new THREE.Vector4()
    at.compose(new THREE.Vector3(-p.u, p.y ?? 0, p.v), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.yaw ?? 0, 0)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); root.updateMatrixWorld(true)
    root.traverse(q => { const k = q as THREE.Mesh; if (!k.isMesh) return; const x = new THREE.BufferGeometry()
      for (const a of ['position', 'normal', 'uv'] as const) { const src = k.geometry.getAttribute(a) as THREE.BufferAttribute | undefined; if (!src) return; const w = a === 'uv' ? 2 : 3, out = new Float32Array(src.count * w); for (let j = 0; j < src.count; j++) { v.fromBufferAttribute(src, j); out[j * w] = v.x; out[j * w + 1] = v.y; if (w > 2) out[j * w + 2] = v.z } x.setAttribute(a, new THREE.BufferAttribute(out, w)) }
      x.setIndex(k.geometry.index ? Array.from(k.geometry.index.array) : Array.from({length: x.getAttribute('position').count}, (_, j) => j)); x.applyMatrix4(k.matrixWorld).applyMatrix4(at); const m = ([] as THREE.Material[]).concat(k.material)[0]!; by.set(m, [...(by.get(m) ?? []), x]) })
    for (const [m, all] of by) { const x = mergeGeometries(all); all.forEach(a => a.dispose()); if (!x) continue; const own = keep(m.clone()); if (own instanceof THREE.MeshStandardMaterial) own.envMapIntensity = 0.12; mk(keep(x), litBy(own, i), 'pane-thing', g) }
  }
  function room(set: RoomSet, i: number, into: THREE.Object3D): Built {
    const p = plans[set](), g = new THREE.Group(), m = film(i); g.name = 'acts3d-pane-' + set; into.add(g)
    const night = set === 'stand', shell = [bx(WIDE, D + 0.02, 0.04, 0, -0.001, 0, p.floor, p.under).rotateX(Math.PI / 2).translate(0, -0.02, F + D / 2),
      ...(night ? [bx(WIDE, H, 0.04, 0, H / 2, B + 0.02, p.wall, p.as)] : [bx(WIDE, H - 1.12, 0.04, 0, 1.12 + (H - 1.12) / 2, B + 0.02, p.wall, p.as), bx(WIDE, 1.12, 0.04, 0, 0.56, B + 0.02, p.dado, p.as), rb(WIDE, 0.04, 0.03, 0, 1.13, B - 0.01, TOWN.paper, 'wood'), rb(WIDE, 0.11, 0.03, 0, 0.055, B - 0.01, TOWN.paper, 'wood'), rb(WIDE, 0.07, 0.07, 0, H - 0.035, B - 0.03, TOWN.paper, 'plaster')]), bx(WIDE, 0.04, D, 0, H + 0.02, F + D / 2, night ? '#2a3040' : '#cfc7ba', 'plaster')]
    mk(built(...shell, ...p.bits), m, 'pane-' + set, g)
    // its two side walls: they are the ones that move
    const face = (s: 1 | -1) => built(bx(0.004, H, D, 0, H / 2, F + D / 2, night ? '#6f757c' : p.wall, night ? 'concrete' : p.as), ...(night ? [] : [bx(0.006, 1.12, D, -s * 0.001, 0.56, F + D / 2, p.dado, p.as), bx(0.02, 0.1, D, -s * 0.008, 0.05, F + D / 2, TOWN.paper, 'wood'), bx(0.02, 0.04, D, -s * 0.008, 1.13, F + D / 2, TOWN.paper, 'wood')]))
    const mw = film(-1), sides = ([-1, 1] as const).map(s => mk(face(s), mw, 'pane-wall', g))
    for (const [id, at] of p.props ?? []) waits.push(loadProp(id).then(x => { if (x) stand(x, at, i, g) }))
    for (const [id, at, paint] of p.sets ?? []) waits.push(loadSet(id).then(x => { const q = x && painted(x, {...TOWN, club: cA, cloth: cA, line: chalk, ...paint}); if (!q) return; const s = at.s ?? 1; q.scale(...(typeof s === 'number' ? [s, s, s] as const : s)).translate(-at.u, at.y ?? 0, at.v); mk(keep(q), m, 'pane-set', g) }))
    return {g, sides, lamp: p.lamp, tint: new THREE.Color(p.lamp.c)}
  }
  const waits: Promise<unknown>[] = []

  /* ─── the street it stands in ─── */
  const SKY: Readonly<Record<PanesV, readonly [string, string, string]>> = {three: ['#10182c', '#3b3c58', '#8a5b52'], four: ['#0c1324', '#232e49', '#3f4a66'], night: ['#070b16', '#141d33', '#26314a'], week: ['#11151f', '#2a3242', '#4a5364'], row: ['#141a30', '#42405c', '#9a6354']}
  const FRONT: Readonly<Record<PanesV, readonly [string, Finish]>> = {three: ['#a99b8a', 'plaster'], four: ['#8d5a48', 'brick'], night: ['#8f9199', 'plaster'], week: ['#8b9097', 'concrete'], row: ['#b09c88', 'plaster']}
  type House = {g: THREE.Group; rooms: Built[]; wings: THREE.Mesh[]; sky: THREE.Mesh}
  const houses = new Map<PanesV, House>()
  function house(v: PanesV): House {
    const g = new THREE.Group(); g.name = 'acts3d-house-' + v; group.add(g)
    const rooms = setsOf(v).map((s, i) => room(s, i, g)), [c, as] = FRONT[v], shut = '#5b6b66', L = 7
    // what is left of its front on either side (a wide screen sees it): windows set in, sills, shutters, a pipe, a plinth
    const wing = (s: 1 | -1) => { const u = (d: number) => s * d; return built(bx(L, H + 0.9, 0.3, u(L / 2), (H + 0.9) / 2 - 0.3, F + 0.16, c, as), rb(L, 0.34, 0.36, u(L / 2), 0.17, F + 0.14, '#7d766c', 'concrete', 0.02), cy(0.045, 0.045, H + 0.2, u(0.24), H / 2, F - 0.04, '#6d757c', 'steel'),
      ...[1.25, 3.2, 5.2].flatMap((d, k) => [bx(0.86, 1.2, 0.02, u(d), 1.72, F + 0.004, '#141b28', 'pane'), rb(1.02, 0.07, 0.2, u(d), 1.09, F - 0.05, '#c3b9a9', 'concrete'), rb(1.0, 0.08, 0.1, u(d), 2.36, F - 0.02, '#c3b9a9', 'concrete'), ...[-1, 1].flatMap(q => [rb(0.4, 1.2, 0.035, u(d) + q * 0.66, 1.72, F - 0.015, shut, 'door'), ...Array.from({length: 9}, (_, j) => bx(0.34, 0.03, 0.02, u(d) + q * 0.66, 1.2 + j * 0.13, F - 0.036, '#6d7f79', 'door'))]), rb(0.03, 1.2, 0.04, u(d), 1.72, F - 0.01, TOWN.paper, 'wood')])) }
    const wings = ([-1, 1] as const).map(s => { const x = mk(wing(s), mOut, 'pane-front', g); mk(built(...[-0.22, 0.22].map(q => part(new THREE.PlaneGeometry(0.4, 1.16).rotateY(Math.PI).translate(-s * 3.2 + q, 1.72, F - 0.008), s > 0 ? '#c98a5e' : '#8d7a86', 'glow'))), mFar, 'pane-home', x); return x })
    /** a line of washing, each night's own: a small coat on one, four shirts on another */
    const washing = (n: PanesV) => { const hung = ({three: ['#5b6876', TOWN.paper, cA], four: [cA, cB, cA, cB], night: ['#dfe3ea', '#8797b8'], week: [TOWN.paper, TOWN.paper, '#2e3440', cA], row: ['#5d7a73', cA, TOWN.paper]} as const)[n], at = (x: number) => H + 1.24 - 0.12 * Math.sin((x + 0.45) / 1.75 * Math.PI)
      return [...[-0.45, 1.3].map(x => cy(0.016, 0.016, 0.85, x, H + 0.95, F + 0.62, '#8b949b', 'steel')), ...Array.from({length: 10}, (_, i) => { const a = -0.45 + i * 0.175, b = a + 0.175; return part(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 4).rotateZ(Math.PI / 2 - Math.atan2(at(b) - at(a), 0.175)).translate(-(a + b) / 2, (at(a) + at(b)) / 2, F + 0.62), TOWN.paper, 'cloth') }), ...hung.map((k, i) => { const x = -0.18 + i * (1.35 / hung.length), g = new THREE.PlaneGeometry(0.25, 0.36 + 0.08 * wob(i * 3), 5, 5), p = g.getAttribute('position'); for (let j = 0; j < p.count; j++) p.setZ(j, 0.03 * Math.sin(p.getX(j) * 22 + i) * (0.6 - p.getY(j) * 2)); g.computeVertexNormals(); return part(g.rotateY(Math.PI).translate(-x, at(x) - 0.2, F + 0.62), k, 'cloth') })] }
    // over the rooms: the edge of the roof, and what every roof here has on it
    const mast = (u: number, h: number) => [cy(0.018, 0.018, h, u, H + 0.6 + h / 2, F + 1.4, '#a3abb3', 'steel'), ...Array.from({length: 5}, (_, i) => cy(0.008, 0.008, 0.62 - i * 0.08, u, H + 0.55 + h - i * 0.02, F + 1.15 + i * 0.12, '#a3abb3', 'steel', 'u'))]
    mk(built(rb(20, 0.3, 0.5, 0, H + 0.19, F + 0.2, c, as, 0.03), rb(20, 0.08, 0.62, 0, H + 0.38, F + 0.16, '#c3b9a9', 'concrete', 0.02), bx(20, 0.2, 0.2, 0, H + 0.42, F + 0.3, c, as), rb(20, 0.05, 0.28, 0, H + 0.54, F + 0.28, '#c3b9a9', 'concrete', 0.015), ...Array.from({length: 40}, (_, i) => rb(0.07, 0.09, 0.09, -3.9 + i * 0.2, H + 0.3, F - 0.06, '#c3b9a9', 'concrete', 0.01)), ...washing(v), ...mast(-0.72, 1.05), ...(v === 'week' ? [] : [part(new THREE.CapsuleGeometry(0.2, 0.62, 5, 16).rotateZ(Math.PI / 2).translate(0.95, H + 1.0, F + 1.7), '#c9ccca', 'steel'), ...[-0.7, -1.2].map(u => cy(0.016, 0.016, 0.5, u, H + 0.75, F + 1.7, '#8b949b', 'steel'))]), ...(v === 'four' ? mast(0.1, 0.7) : [])), mOut, 'pane-roof', g)
    // the street behind: its roofs against the sky, a tank here and an aerial there, and who is still up
    const row = Array.from({length: 13}, (_, i) => { const u = (i - 6) * 3.1 + 0.9 * wob(i * 3), h = 5.1 + 1.7 * wob(i * 7 + setsOf(v).length), w = 2.3 + 1.1 * wob(i * 5); return [bx(w, h, 1, u, h / 2, 13, '#1a2030', 'plain'), bx(0.5, 0.42, 0.5, u + 0.5, h + 0.2, 13, '#171c2a', 'plain'), bx(0.03, 1.1, 0.03, u - w * 0.3, h + 0.5, 12.9, '#171c2a', 'plain'), bx(0.5, 0.03, 0.03, u - w * 0.3, h + 0.92, 12.9, '#171c2a', 'plain'), ...[0, 1, 2, 3].filter(k => wob(i * 11 + k) > 0.45).map(k => bx(0.24, 0.36, 0.02, u - 0.62 + 0.42 * k, h - 0.55 - 0.7 * (k % 2), 12.48, k % 3 ? '#e0a478' : '#9fb3cc', 'glow'))] }).flat()
    mk(built(...row), mFar, 'pane-town', g)
    // the pavement, a kerb, the road he is seen from; the rail the walls run on
    mk(built(bx(26, 5.2, 0.04, 0, 0, 0, '#8f8d88', 'pave').rotateX(Math.PI / 2).translate(0, -0.02, F - 2.6), rb(26, 0.16, 0.18, 0, -0.07, F - 5.25, TOWN.concrete, 'concrete', 0.02), bx(26, 12, 0.04, 0, 0, 0, '#6f7074', 'track').rotateX(Math.PI / 2).translate(0, -0.15, F - 11.3), rb(20, 0.012, 0.07, 0, 0.006, F - 0.03, '#a8703f', 'steel', 0.005), rb(20, 0.03, 0.16, 0, 0.0, F + 0.02, '#8a8378', 'concrete', 0.01)), mOut, 'pane-street', g)
    // the night over it: darkest above, and the town's own light low down
    const s = new THREE.PlaneGeometry(90, 40, 1, 40), n = s.getAttribute('position'), a = new Float32Array(n.count * 3), [hi, mid, lo] = SKY[v].map(x => new THREE.Color(x)) as [THREE.Color, THREE.Color, THREE.Color], q = new THREE.Color()
    for (let j = 0; j < n.count; j++) { const k = Math.max(0, Math.min(1, (n.getY(j) + 1) / 10)); q.copy(lo).lerp(mid, Math.min(1, k * 2.4)).lerp(hi, Math.max(0, k * 1.6 - 0.6)); a.set([q.r, q.g, q.b], j * 3) }
    s.setAttribute('color', new THREE.BufferAttribute(a, 3)); const sky = mk(keep(s), o.basic({vertexColors: true, transparent: false, depthWrite: true, fog: false, side: THREE.DoubleSide}), 'pane-sky', g); sky.position.set(0, 4, 24); (sky.material as THREE.Material).userData.dayFixed = true
    return {g, rooms, wings, sky}
  }

  /* ─── what moves in them ─── */
  const walls = inst(built(rb(T, H, 0.05, 0, H / 2, 0, '#8d8172', 'plaster', 0.014), rb(0.052, 0.3, 0.02, 0, 1.16, -0.032, '#7a5b3f', 'wood', 0.008), cy(0.011, 0.011, 0.22, 0, 1.16, -0.07, '#c08a5c', 'steel'), ...[-0.1, 0.1].map(y => cy(0.008, 0.008, 0.05, 0, 1.16 + y, -0.05, '#c08a5c', 'steel', 'v'))), mOut, 5, 'pane-walls', group)
  const sheets = inst(built(rb(0.21, 0.006, 0.29, 0, 0.003, 0, '#ffffff', 'paper', 0.002)), mTint, 150, 'pane-paper', group, true)
  const phones = inst(built(rb(0.2, 0.055, 0.17, 0, 0.028, 0, '#2c2a2d', 'label', 0.02), rb(0.13, 0.05, 0.11, 0, 0.07, 0.01, '#2c2a2d', 'label', 0.02), cy(0.045, 0.045, 0.012, 0, 0.082, -0.045, '#c8ccd2', 'label', 'up', 18)), mAny, 2, 'pane-phone', group)
  const gEar = built(rb(0.2, 0.026, 0.035, 0, 0.02, 0, '#2c2a2d', 'label', 0.012), ...[-0.085, 0.085].map(u => cy(0.03, 0.026, 0.035, u, 0, 0, '#2c2a2d', 'label'))), ears = inst(gEar, mAny, 2, 'pane-ear', group)
  const steam = inst(bench.gPlane, o.basic({map: o.soft, color: '#ffffff', opacity: 0.34, side: THREE.DoubleSide, fog: false}), 34, 'pane-steam', group, true); (steam.material as THREE.Material).userData.dayFixed = true
  const foam = inst(built(ball(0.045, 0, 0, 0, '#ffffff', [1, 0.7, 1], 'plain')), mTint, 26, 'pane-foam', group, true)
  const flash = bench.glows(10, group, 'pane-flash'), feet = bench.shades(34, group, 'pane-feet'), marks = bench.cues(2, group, 'pane-cue')
  const folk = bench.crowd(group, 10, {step: true, up: true})
  const mound = mk(built(part(new THREE.CapsuleGeometry(0.17, 0.62, 8, 18).rotateZ(Math.PI / 2).scale(1, 0.86, 1.25), '#8797b8', 'cloth'), part(new THREE.CapsuleGeometry(0.1, 0.34, 6, 12).rotateZ(Math.PI / 2 + 0.3).translate(-0.28, 0.02, 0.05), '#8797b8', 'cloth')), mAny, 'pane-asleep', group), hair = mk(built(ball(0.105, 0, 0, 0, '#2a1d16', [1.12, 0.95, 1.05], 'cloth')), mAny, 'pane-hair', group)
  const couch = new THREE.Group(); couch.name = 'pane-couch'; group.add(couch)
  let couchAsked = false
  const lamps = bench.glows(14, group, 'pane-lamps')
  /** where a bulb itself is seen; the tubes and the floodlight have their own */
  const BULB: ReadonlySet<RoomSet> = new Set<RoomSet>(['kitchen', 'cloth', 'cards', 'road', 'drum', 'hall', 'press', 'bed', 'sofa', 'soup', 'own'])

  /* ─── what is in their hands ─── */
  const thing = (name: string, ...parts: Shape[]) => { const m = mk(built(...parts), mAny, 'pane-' + name, group); m.visible = false; return m }
  const inHand = {
    ear: thing('receiver', rb(0.03, 0.2, 0.03, 0, 0, 0, '#2c2a2d', 'label', 0.012), ...[-0.085, 0.085].map(y => cy(0.028, 0.028, 0.035, 0.02, y, 0, '#2c2a2d', 'label', 'u'))),
    pages: thing('pages', ...[0, 1, 2].map(i => part(new THREE.BoxGeometry(0.21, 0.28, 0.002).rotateZ(0.05 * (i - 1)).translate(0.03 + 0.004 * i, 0.115, 0.004 * i), TOWN.paper, 'paper'))),
    coat: thing('coat', part(new THREE.CapsuleGeometry(0.1, 0.32, 6, 12).scale(1, 1, 0.5).translate(0, -0.24, 0), '#7a2a22', 'cloth'), ...[-1, 1].map(s => part(new THREE.CapsuleGeometry(0.042, 0.3, 4, 8).rotateZ(0.16 * s).translate(0.1 * s, -0.27, 0.01), '#6b241d', 'cloth')), rb(0.09, 0.05, 0.06, 0, 0, 0, '#8b3a30', 'cloth', 0.02)),
    case: thing('case', rb(0.44, 0.31, 0.14, 0, -0.24, 0, '#6e452d', 'plain', 0.03), ...[-0.15, 0.15].map(u => rb(0.03, 0.315, 0.145, u, -0.24, 0, '#4a2c1c', 'plain', 0.01)), part(new THREE.TorusGeometry(0.055, 0.011, 8, 16, Math.PI).translate(0, -0.075, 0), '#4a2c1c', 'plain')),
    bag: thing('bag', part(new THREE.CapsuleGeometry(0.15, 0.36, 6, 14).rotateZ(Math.PI / 2).translate(0, -0.42, 0.05), cA, 'cloth'), rb(0.5, 0.03, 0.31, 0, -0.33, 0.05, cB, 'cloth', 0.01), part(new THREE.TorusGeometry(0.17, 0.014, 6, 18, Math.PI).translate(0, -0.3, 0.05), '#2a2f36', 'cloth')),
    stick: thing('stick', cy(0.011, 0.013, 0.34, 0, 0.1, 0, TOWN.wood, 'wood'), ball(0.036, 0, 0.28, 0, TOWN.paper, [1, 1, 1], 'cloth')),
    baby: thing('baby', part(new THREE.CapsuleGeometry(0.085, 0.24, 8, 16).rotateZ(Math.PI / 2 - 0.25).translate(0, 0.02, 0), '#dfe6ec', 'cloth'), ball(0.058, -0.17, 0.09, -0.02, '#d8a184', [1, 1.05, 1], 'skin'), part(new THREE.SphereGeometry(0.063, 14, 8, 0, Math.PI * 2, 0, 1.5).translate(0.17, 0.1, -0.012), cA, 'cloth')),
    slice: /* its point up and the rind in his palm, the seeds in the red (the point was in his hand and the seeds hung in the air, 25.12.2026) */
      thing('slice', ...([[0.128, 0.034, '#c8352c', 'water'], [0.142, 0.032, '#f1ead8', 'plain'], [0.157, 0.03, '#2f6a3c', 'plain']] as const).map(([r, d, c, m]) => part(new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, 0).absarc(0, 0, r, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62, false).lineTo(0, 0) as THREE.Shape, {depth: d, bevelEnabled: false, curveSegments: 14}).translate(0, 0.135, -d / 2), c, m)),
      ...[[-0.034, 0.045], [0, 0.036], [0.036, 0.047], [-0.016, 0.068], [0.018, 0.07], [0, 0.095]].flatMap(([u, y]) => [-1, 1].map(z => ball(0.0055, u!, y!, z * 0.0172, '#1a1412', [0.8, 1.5, 0.4], 'plain')))),
    spoon: thing('spoon', cy(0.006, 0.006, 0.24, 0, -0.06, 0, '#c8ccd2', 'steel'), ball(0.028, 0, -0.19, 0, '#c8ccd2', [1, 0.5, 1.2], 'steel')),
  } as const
  type Held = keyof typeof inHand
  const palm = new THREE.Vector3(), axis = new THREE.Vector3(), other = new THREE.Vector3()

  let asked: Promise<unknown> | null = null, now: House | null = null
  function need(): Promise<unknown> { return asked ??= bench.dress(folk).then(() => { for (const im of [...folk.step, ...folk.up]) if (im.userData.in && !im.userData.pane) { for (const m of [im.material].flat()) { litBy(m, -1); /* they are painted bright for a far stand; under a lamp an arm away a face burnt out (26.12.2026) */ if (m instanceof THREE.MeshStandardMaterial) m.color.multiplyScalar(0.62) } im.userData.pane = true } }) }
  /** the sofa he and his friend have between them: a thing of its own, because it is what moves */
  function wantCouch(): void { if (couchAsked) return; couchAsked = true; waits.push(loadProp('sofa').then(x => { if (x) stand(x, {u: 0, v: 0, yaw: Math.PI, s: [0.66, 0.78, 0.78]}, -1, couch) })) }

  /** where the people of the rooms stand: [across, back, turn] */
  const PAINTERS = [[0.12, 1.35, 0.3], [0.58, 1.05, 0.9], [-0.5, 1.5, -0.8]] as const, /* one, in the gap between him and the drum: the second stood behind the drummer and gave him three legs */ DRUMMED = [[-0.08, 1.45, -0.2]] as const, TEAM = [[0.02, 1.5, -0.4], [0.5, 1.58, 0.5]] as const, SEATS = [-0.02, 0.5, -0.5, 0.96] as const, FLOOD = [-0.6, -0.2, 0.2, 0.6] as const, EYES = [-0.36, 0.36] as const
  /** a narrow room keeps the thing it is about in sight: how far its things are moved over for it */
  const KEEPS: Partial<Record<RoomSet, number>> = {kitchen: 0.15, bed: -0.2, mics: 0.05, lockers: 0}
  let off = 0
  /** somebody from the crowd in a room: `up` with their arms in the air */
  function person(r: PaneRoom, w: number, at: number, y: number, v: number, yaw: number, up = false, hop = 0, go?: number): void {
    // a squeezed room squeezes them too: the ones at its ends come in behind the ones in the middle, and then only those are seen
    const k = Math.max(0, Math.min(1, (r.w - 0.45) / 0.9)), u = at * k, im = up && folk.up[w]?.userData.in ? folk.up[w]! : folk.step[w]!; if (!im.userData.in || Math.abs(u) > r.w / 2 - 0.2 || (k < 0.35 && Math.abs(at) > 0.2)) return
    const n = more(im, {u: r.u + u, y: y + hop, v}, 0.94 + 0.06 * wob(w * 7 + at), yaw + Math.PI, 0, pick(w * 5 + Math.round(at * 9))); if (n >= 0 && im === folk.step[w]) { const a = folk.go[w]; a?.setX(n, go ?? WAIT); if (a) a.needsUpdate = true }
    more(feet, {u: r.u + u, y: y + 0.012, v}, 0.6)
  }
  /** nothing of a room is put down where its walls have come over it */
  const fits = (r: PaneRoom, u: number, half = 0.01) => Math.abs(u + off) < r.w / 2 - T / 2 - half
  const puff = (r: PaneRoom, u: number, y: number, v: number, size: number, k: number, c: string = chalk) => { if (fits(r, u, 0.06)) more(steam, {u: r.u + off + u, y, v}, [size, size, 1], 0, 0, c, k * (0.35 + 0.65 * r.lamp)) }
  const leaf = (r: PaneRoom, u: number, y: number, v: number, yaw: number, c: string, s: readonly [number, number, number] = [1, 1, 1], pitch = 0) => { if (fits(r, u)) more(sheets, {u: r.u + off + u, y, v}, s, yaw, 0, c, 1, pitch) }
  function telephone(r: PaneRoom, u: number, y: number, v: number, f: ArenaFrame): void {
    if (!fits(r, u)) return
    // it shakes when it rings, and the receiver is off it while he has it at his ear
    const rings = r.asks && r.here < 0 && !f.still && (f.t * 0.9) % 1 < 0.55, d = rings ? 0.006 * Math.sin(f.t * 90) : 0
    more(phones, {u: r.u + off + u + d, y, v}, 1.15, 0.2, d * 3); if (!(r.here >= 0 && r.here < 1.05)) more(ears, {u: r.u + off + u + d, y: y + 0.125 + (rings ? Math.abs(d) : 0), v}, 1.15, 0.2, d * 5)
  }
  function live(r: PaneRoom, i: number, s: PanesScene, f: ArenaFrame): void {
    const t = f.still ? 0 : f.t, bad = Math.max(0, Math.min(1, (0.6 - r.need) / 0.5)), quiet = r.here >= 1 || r.friend
    switch (r.set) {
      case 'office': {
        telephone(r, -0.18, 0.75, 1.76, f)
        // the pile he is not there for: it leans, and then it is on the floor
        const n = 4 + Math.round(20 * (1 - r.need)), lean = Math.max(0, bad - 0.35)
        for (let k = 0; k < n; k++) leaf(r, 0.2 + lean * 0.011 * k * Math.sin(k * 0.3 + 1) + 0.012 * (wob(k + i) - 0.5), 0.75 + k * 0.011, 1.84, 0.3 * (wob(k * 3) - 0.5), k % 5 === 3 ? '#c9d3d8' : TOWN.paper, [1, 1.7, 1])
        for (let k = 0; k < Math.round(9 * Math.max(0, bad - 0.4) / 0.6); k++) leaf(r, 0.7 * (wob(k * 5 + 1) - 0.4), 0.01 + 0.003 * k, F + 0.55 + 0.5 * wob(k * 9), 6 * wob(k), TOWN.paper)
        break }
      case 'kitchen': {
        // it simmers; it lifts the lid; it goes over the edge and down the front of the stove, until somebody comes
        const boil = quiet ? 0 : bad, n = 3 + Math.round(9 * boil)
        for (let k = 0; k < n; k++) { const a = (t * (0.35 + 0.35 * boil) + k / n) % 1; puff(r, -0.26 + 0.1 * Math.sin(k * 2 + t) * a, 1.12 + a * (0.5 + 0.5 * boil), 1.6, 0.16 + 0.34 * a, (1 - a) * (0.35 + 0.65 * boil)) }
        if (boil > 0.25) for (let k = 0; k < Math.round(28 * (boil - 0.2)); k++) { const a = wob(k * 3), run = Math.max(0, boil - 0.55) * wob(k * 11) * 1.4; if (fits(r, -0.26)) more(foam, {u: r.u + off - 0.26 + (a - 0.5) * 0.36, y: 1.1 - run * 0.5 + 0.012 * Math.sin(t * 9 + k), v: 1.44 + 0.1 * wob(k * 7) - run * 0.05}, [0.5 + 0.5 * wob(k), 0.35 + 0.3 * wob(k * 2), 0.5], 0, 0, '#f1f4fa', 1) }
        break }
      case 'stand': {
        const up = s.roar > 0.12, k = Math.max(r.need, s.roar)
        for (let j = 0; j < 12; j++) { const row = j % 3, u = SEATS[Math.floor(j / 3)]! + 0.13 * (row - 1); person(r, (j + row) % 4, u, 0.38 * (row + 1), F + 1.38 + row * 0.36, Math.PI + 0.2 * (wob(j) - 0.5), up || (k > 0.55 && wob(j + Math.floor(t * 0.4)) > 0.7), up ? 0.14 * Math.abs(Math.sin(t * 7 + j)) : 0) }
        for (const u of FLOOD) if (fits(r, u)) more(lamps, {u: r.u + off + u, y: 2.78, v: B - 0.14}, 0.32, 0, 0, '#e6eeff', 0.9 * r.lamp)
        // whose chair it is: a scarf laid over the back of it
        if (fits(r, -0.33)) { more(sheets, {u: r.u + off - 0.33, y: 0.8, v: F + 1.2}, [0.8, 4, 1.3], 0, 0, cA, 1, 1.35); more(sheets, {u: r.u + off - 0.33, y: 0.62, v: F + 1.175}, [0.8, 4, 0.22], 0, 0, cB, 1, 1.45) }
        break }
      case 'cloth': {
        // three of them on one cloth: at work, or holding on to each other laughing
        const laugh = Math.max(s.roar, quiet ? 0 : bad * 0.8)
        PAINTERS.forEach(([u, v, a], j) => person(r, (j + 1) % 4, u, 0, F + v, Math.PI + a, laugh > 0.45 && Math.sin(t * 2 + j * 2) > 0.1, laugh > 0.3 && !f.still ? 0.07 * laugh * Math.abs(Math.sin(t * 9 + j * 1.7)) : 0))
        for (let k = 0; k < Math.round(7 * bad); k++) if (fits(r, 0.9 * (wob(k * 3) - 0.5))) more(foam, {u: r.u + off + 0.9 * (wob(k * 3) - 0.5), y: 0.016, v: F + 0.25 + 0.7 * wob(k * 5)}, [1.5 + wob(k), 0.08, 1.2 + wob(k * 2)], 0, 0, k % 2 ? cA : cB, 0.9)
        break }
      case 'cards': {
        // four piles, one for each block; when nobody is counting they grow as they like, and then they are on the floor
        for (let p = 0; p < 4; p++) { const n = Math.round(5 + 5 * r.need + (bad > 0.3 ? 4 * wob(p * 3) * bad : 0)); for (let k = 0; k < n; k++) leaf(r, -0.54 + p * 0.36 + bad * 0.012 * k * (p % 2 ? 1 : -1), 0.922 + k * 0.011, F + 0.56, bad * 0.6 * (wob(k + p * 9) - 0.5), (p + (bad > 0.5 && k % 3 === 0 ? 1 : 0)) % 2 ? cB : cA, [0.92, 1.7, 0.72]) }
        for (let k = 0; k < Math.round(12 * Math.max(0, bad - 0.3)); k++) leaf(r, 1.1 * (wob(k * 7) - 0.5), 0.01 + 0.002 * k, F + 0.1 + 0.24 * wob(k * 3), 6 * wob(k), k % 2 ? cB : cA, [0.92, 1, 0.72])
        break }
      case 'road': { if (r.asks || bad > 0.3) for (let k = 0; k < 3; k++) { const a = (t * 0.4 + k / 3) % 1; puff(r, r.at.u - r.u - 0.12, 1.55 + 0.14 * a, r.at.v - 0.2, 0.1 + 0.16 * a, (1 - a) * 0.3) } break }
      case 'drum': { const hit = Math.abs(Math.sin(t * Math.PI * (r.here >= 0 ? 1.05 : 0.7))), many = r.need > 0.45; DRUMMED.forEach(([u, v, a], j) => person(r, j + 1, u, 0, F + v, Math.PI + a, many && hit < 0.4)); if (hit < 0.12 && fits(r, 0.02)) puff(r, 0.02, 0.97, F + 0.55, 0.5, 0.35); break }
      case 'hall': telephone(r, -0.36, 0.735, 1.84, f); if (!r.asks && bad < 0.4 && fits(r, 0.62, 0.2)) { inHand.case.visible = true; inHand.case.position.set(-(r.u + off + 0.62), 0.4, 2.2); inHand.case.rotation.set(0, 0.1, 0) } break
      case 'press': {
        // what came out hangs in a row; what jammed is round their feet
        for (let k = 0; k < Math.round(1 + 6 * r.need); k++) if (fits(r, -0.75 + k * 0.25)) more(sheets, {u: r.u + off - 0.75 + k * 0.25, y: 2.14 + 0.01 * Math.sin(t * 1.4 + k), v: B - 0.5}, [0.95, 1, 1], 0, 0, k % 3 === 1 ? cA : TOWN.paper, 1, 1.5)
        for (let k = 0; k < Math.round(16 * bad); k++) leaf(r, 1.2 * (wob(k * 7) - 0.5), 0.012 + 0.03 * wob(k), F + 0.12 + 0.3 * wob(k * 3), 6 * wob(k), TOWN.paper, [0.9, 1 + 9 * wob(k * 5), 0.8], 0.25 * (wob(k * 9) - 0.5))
        break }
      case 'bed': {
        // breathing, or an empty blanket and somebody standing in front of us
        const asleep = s.endT < 0 ? r.need >= 0.5 && !r.asks : s.v === 'night' && s.out === 'all', on = fits(r, 0.05); mound.visible = on; hair.visible = asleep && fits(r, 0.36, 0.03)
        mound.position.set(-(r.u + off + 0.08), asleep ? 0.76 : 0.7, 1.96); mound.scale.set(1, asleep ? 1 + 0.045 * Math.sin(t * 1.5) : 0.42, 1); hair.position.set(-(r.u + off + 0.36), 0.83, 1.95)
        break }
      case 'lockers': TEAM.forEach(([u, v, a], j) => { if (bad < 0.75 || j === 0) person(r, j * 2 + 1, u, 0, F + v, Math.PI + (bad > 0.4 && r.here < 0 ? (j ? -2.4 : 2.2) : a)) }); break
      case 'mics': {
        // they come closer the longer nobody says anything
        if (r.w > 0.95) for (let j = 0, u = -1; j < 2; j++, u = 1) person(r, j + 1, u * (r.w / 2 - 0.24), 0, F + 0.28 - 0.1 * bad, u * -0.35)
        for (let k = 0; k < 4; k++) { const a = (t * (0.7 + 1.5 * bad) + wob(k * 5) * 7) % 1; if (a < 0.09 && !f.still && fits(r, 1.4 * (wob(k + Math.floor(t)) - 0.5), 0.1)) more(flash, {u: r.u + off + 1.4 * (wob(k + Math.floor(t)) - 0.5), y: 1.3 + 0.35 * wob(k * 3), v: F + 0.2}, 1.1, 0, 0, '#ffffff', 0.9) }
        break }
      case 'sofa': {
        const lift = r.here >= 0 ? Math.min(1, r.here * 1.6) : r.friend ? 1 : 0, low = 0.02 + 0.3 * lift; couch.visible = true; couch.position.set(-(r.u + (r.at.u - r.u) * 0.12), low + (1 - lift) * 0.1 * (1 - bad), F + 1.14); couch.rotation.z = (1 - lift) * 0.2 * (1 - 0.7 * bad) + (lift && !f.still ? 0.015 * Math.sin(t * 3) : 0)
        break }
      case 'ward': for (const u of EYES) if (fits(r, u)) more(lamps, {u: r.u + off + u, y: 1.56, v: B - 0.12}, 0.5, 0, 0, '#ffe0c8', (0.35 + 0.25 * Math.sin(t * 1.3 + u)) * r.lamp); break
      case 'soup': { const n = 3 + Math.round(3 * r.need); for (let k = 0; k < n; k++) { const a = (t * 0.32 + k / n) % 1; puff(r, 0.05 * Math.sin(k * 2 + t), 1.2 + 0.55 * a, F + 0.56, 0.14 + 0.3 * a, (1 - a) * 0.5 * r.need) } break }
      case 'own': if (r.need > 0.22 || r.here >= 0) person(r, 1, 0.42, 0, B - 0.42, r.here >= 0 ? Math.PI - 0.5 : 0.25); break
    }
  }

  return {
    group, need: () => { void need() }, come: () => need(),
    draw(f) {
      const s = f.scene; if (s.k !== 'panes') return
      if (now !== houses.get(s.v) || !now) { let h = houses.get(s.v); if (!h) houses.set(s.v, h = house(s.v)); for (const x of houses.values()) x.g.visible = x === h; now = h; if (setsOf(s.v).includes('sofa')) wantCouch() }
      clear(walls, sheets, phones, ears, steam, foam, flash, feet, marks, lamps, ...folk.step, ...folk.up)
      couch.visible = mound.visible = hair.visible = false; for (const m of Object.values(inHand)) m.visible = false
      group.updateWorldMatrix(true, false); light.uPaneO.value.setFromMatrixPosition(group.matrixWorld)
      const n = s.rooms.length, end = s.seams[n]!
      for (let i = 0; i <= LAMPS; i++) light.uPaneEdge.value[i] = s.seams[i] ?? end
      now.rooms.forEach((b, i) => {
        const r = s.rooms[i]; b.g.visible = !!r; if (!r) { light.uPaneLamp.value[i]!.set(0, 0, 0, 0); return }
        off = (KEEPS[r.set] ?? 0) * (1 - Math.max(0, Math.min(1, (r.w - 0.5) / 0.8))); b.g.position.x = -(r.u + off); b.sides[0]!.position.x = r.w / 2 - T / 2 + off; b.sides[1]!.position.x = -(r.w / 2 - T / 2) + off
        // while the film runs they are lit one after the other; a tube hums, a bulb does not
        const on = f.filmT === undefined ? 1 : Math.max(0.12, Math.min(1, (f.filmT - 0.25 - 0.42 * i) * 5)), hum = (r.set === 'office' || r.set === 'ward' || r.set === 'lockers') && !f.still ? 1 - 0.05 * Math.max(0, Math.sin(f.t * 31 + i) - 0.6) : 1, k = b.lamp.k * r.lamp * on * hum
        light.uPaneAt.value[i]!.set(r.u + Math.max(-r.w / 2 + 0.12, Math.min(r.w / 2 - 0.12, b.lamp.u + off)), b.lamp.y, b.lamp.v); light.uPaneLamp.value[i]!.set(b.tint.r * k, b.tint.g * k, b.tint.b * k, b.lamp.amb)
        if (BULB.has(r.set) && fits(r, b.lamp.u, 0.05)) { const at = {u: r.u + off + b.lamp.u, y: b.lamp.y, v: b.lamp.v - 0.3}, c = b.lamp.c; more(lamps, at, 0.42, 0, 0, c, 0.8 * r.lamp * on); more(lamps, at, [Math.min(1.9, r.w * 1.3), 1.9, 1], 0, 0, c, 0.13 * r.lamp * on) }
        live(r, i, s, f)
      })
      for (let i = now.rooms.length; i < LAMPS; i++) light.uPaneLamp.value[i]!.set(0, 0, 0, 0)
      more(feet, {u: f.hero.at.u, y: 0.014, v: f.hero.at.v}, 0.66); for (const a of f.cast) more(feet, {u: a.at.u, y: 0.014, v: a.at.v}, a.who === 'kid' ? 0.48 : 0.62)
      s.seams.forEach(u => more(walls, {u, y: 0, v: F}, 1)); now.wings[0]!.position.x = s.w / 2; now.wings[1]!.position.x = -s.w / 2
      // the wall under his thumb, and at the beginning the first wall there is
      if (s.held >= 0) more(marks, {u: s.seams[s.held + 1]!, y: 1.16, v: F - 0.16}, 0.34, 0, 0, chalk, 0.75)
      else if (s.hint) more(marks, {u: s.seams[1]! + (f.still ? 0 : 0.07 * Math.sin(f.t * 2.6)), y: 1.16, v: F - 0.16}, 0.4, 0, 0, chalk, 0.95)
      sent(walls, sheets, phones, ears, steam, foam, flash, feet, marks, lamps, ...folk.step, ...folk.up)
    },
    hold(f, grip) {
      const s = f.scene; if (s.k !== 'panes') return
      group.updateWorldMatrix(true, false)
      const give = (what: Held, who: string, side: 'l' | 'r', yaw = 0, drop: L3 = {u: 0, y: 0, v: 0}) => { if (!grip(who, side, palm, axis)) return; const m = inHand[what]; group.worldToLocal(palm); m.visible = true; m.position.set(palm.x - drop.u, palm.y + drop.y, palm.z + drop.v); m.rotation.set(0, yaw, 0) }
      if (s.endT >= 0 && s.out === 'all') { if (s.v === 'three' && s.endT > 1.4) give('slice', 'hero', 'r'); return }
      for (const r of s.rooms) {
        const alone = r.here < 0, bad = r.need < 0.5 || r.asks
        if ((r.set === 'office' || r.set === 'hall') && !alone && r.here < 1.05) give('ear', 'hero', 'l', 0.3, {u: 0, y: 0.03, v: 0})
        if (!r.who) continue
        if (r.set === 'office') give('pages', r.who, 'r', 0.1)
        else if (r.set === 'kitchen' && alone && r.need < 0.55) give('coat', r.who, 'r', 0.2)
        else if (r.set === 'hall' && alone && bad) give('case', r.who, 'l', 0.15)
        else if (r.set === 'lockers' && alone && r.need < 0.45) give('bag', r.who, 'r', 0.1)
        else if (r.set === 'drum') give('stick', r.who, 'r')
        else if (r.set === 'soup') give('spoon', alone ? r.who : 'hero', 'r')
        else if (r.set === 'ward' && !alone && grip('hero', 'l', palm, axis) && grip('hero', 'r', other, axis)) { palm.add(other).multiplyScalar(0.5); group.worldToLocal(palm); inHand.baby.visible = true; inHand.baby.position.set(palm.x, palm.y + 0.07, palm.z - 0.03); inHand.baby.rotation.set(0, 0.3, 0) }
      }
    },
  }
}
