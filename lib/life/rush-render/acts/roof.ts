/**
 * LIFE · the acts in the street — THE NIGHT ON THE ROOF (roof-run, `lib/life/hood/acts3d/roof.ts`): three roofs in a winter
 * storm, the town under them, and the building across that lives by what he holds up.
 *
 * The lightning is the only lamp, so nothing here is lit by the street's lights: every shape carries its own shade in its
 * colours and one number (`flash`) multiplies the whole night at once. No new light, no shadow, no picture to load: it opens
 * with the act. What stays lit in the dark is only what somebody lit: windows, a lamp by the ground's fence.
 */
import * as THREE from 'three'
import type {ArenaFrame, L3, RoofScene} from '@/lib/life/hood/acts3d/types'
import {ROOF, flashAt} from '@/lib/life/hood/acts3d/roof'
import type {Bench} from './ultras'
import {WAIT} from './set'

export const isRoof = (k: string): k is 'roof' => k === 'roof'
/** how high over the far ground his roof is: there has to be somewhere to fall */
export const ROOF_DECK = 15
export type Storm = {groups: Record<'roof', THREE.Group>; draw(f: ArenaFrame): void}

const COATS = ['#8a6f68', '#6b7683', '#a08f7c', '#5f7280', '#94707a', '#7a8a7c'] as const
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
const SUN = new THREE.Vector3(-0.38, 0.72, -0.58).normalize()
/** wide of the way he runs: the slab goes on past the low wall he is kept inside of */
const WIDE = 3.1, FAR = 50.5, DROP = -14.4

export function createRoof(o: {lite: boolean; bench: Bench; cA: string; accent: string; chalk: string; basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; blob: THREE.Texture}): Storm {
  const {group, mk, inst, more, clear, sent, built, glows, pools, crowd, dress, pick} = o.bench, g = group('acts3d-roof'), {lite} = o
  /** a shape with its shade painted in: how much of the sky each of its faces sees */
  const lit = (x: THREE.BufferGeometry, c: string, low = 0.4) => { const p = x.index ? x.toNonIndexed() : x; p.computeVertexNormals(); const n = p.attributes.normal!, k = new THREE.Color(c), a = new Float32Array(n.count * 3), v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { const s = low + (1 - low) * Math.max(0, v.fromBufferAttribute(n, i).dot(SUN)); a.set([k.r * s, k.g * s, k.b * s], i * 3) } p.setAttribute('color', new THREE.BufferAttribute(a, 3)); return p }
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, c: string) => lit(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), c)
  const tube = (r: number, h: number, u: number, y: number, v: number, c: string, lay: 'up' | 'u' | 'v' = 'up') => { const t = new THREE.CylinderGeometry(r, r, h, 8); if (lay === 'u') t.rotateZ(Math.PI / 2); if (lay === 'v') t.rotateX(Math.PI / 2); return lit(t.translate(-u, y, v), c) }
  /** one material for the whole night: its colour is the lamp */
  const night = o.basic({vertexColors: true, transparent: false, depthWrite: true, fog: false}), nightI = o.basic({vertexColors: true, transparent: false, depthWrite: true, fog: false}), skyM = o.basic({vertexColors: true, transparent: false, side: THREE.BackSide, fog: false}), lipM = o.basic({color: o.chalk, transparent: false, depthWrite: true, fog: false}), boltM = o.basic({color: '#eef3ff', fog: false})

  // the sky: heavier over the town, a little lighter where the street lamps reach it
  { const s = new THREE.SphereGeometry(115, 24, 14), n = s.attributes.position!, a = new Float32Array(n.count * 3), hi = new THREE.Color('#39435c'), lo = new THREE.Color('#6d7086'), c = new THREE.Color(); for (let i = 0; i < n.count; i++) { const y = n.getY(i) / 115; c.copy(lo).lerp(hi, Math.max(0, Math.min(1, y * 1.6 + 0.12))).multiplyScalar(0.82 + 0.3 * wob(i * 3)); a.set([c.r, c.g, c.b], i * 3) } s.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = mk(s, skyM, 'storm', g); m.position.set(0, -4, 25); m.renderOrder = -9 }

  // the three roofs: the slab, the low wall round it, the house under it with its face to the gap
  const slabs = ROOF.roofs.flatMap(({v0, v1}, i) => { const d = v1 - v0, m = (v0 + v1) / 2, c = ['#8f8a82', '#86807a', '#948f86'][i]!, wall = ['#a49a8c', '#9a8f84', '#a89d8e'][i]!, tall = i === 0 ? 14 : 14.4
    return [box(WIDE * 2, 0.3, d, 0, -0.15, m, c), box(WIDE * 2 - 0.3, tall - 0.4, d - 0.24, 0, -0.35 - tall / 2, m, wall),
      ...[-1, 1].flatMap(s => [box(0.2, 0.62, d, s * (WIDE - 0.1), 0.31, m, wall), box(0.3, 0.07, d, s * (WIDE - 0.1), 0.65, m, '#c3b9a9')]),
      // tar seams across, so the speed is seen under him
      ...Array.from({length: Math.floor(d / 2.1)}, (_, k) => box(WIDE * 2 - 0.5, 0.012, 0.09, 0, 0.006, v0 + 1.2 + k * 2.1, '#6b665f'))] })
  // the way up: the iron ladder on the front of the first house, one rung short
  const ladder = [-0.27, 0.27].map(u => tube(0.028, 6.4, u, -2.35, -0.17, '#7e8890')).concat(Array.from({length: 13}, (_, i) => i).filter(i => i !== 2).map(i => tube(0.02, 0.54, 0, -4.9 + i * 0.42, -0.17, '#97a1a8', 'u')), [0.27, -0.27].map(u => tube(0.028, 0.5, u, 0.86, 0.06, '#7e8890', 'v')))
  const face = [box(WIDE * 2, 14, 0.2, 0, -7.3, 0.02, '#b3a591'), ...[-2, 2].flatMap(u => [-2.4, -5.6].map(y => box(0.95, 1.35, 0.06, u, y, -0.1, '#39424d')))]
  /** a mast with its bars, standing or thrown down */
  const mast = (u: number, v: number, h: number, bars: number, c = '#b3bcc4') => [tube(0.032, h, u, h / 2, v, c), ...Array.from({length: bars}, (_, i) => tube(0.012, 0.95 - i * 0.13, u, h - 0.12 - i * 0.02, v - 0.42 + i * 0.2, c, 'u')), tube(0.014, 1.15, u, h - 0.1, v, c, 'v')]
  const fell = [tube(0.032, 2.5, -1.15, 0.42, 3.2, '#b3bcc4', 'v'), ...Array.from({length: 5}, (_, i) => tube(0.012, 0.95 - i * 0.12, -1.15, 0.42 - i * 0.01, 4.2 - i * 0.2, '#b3bcc4', 'u')), box(0.5, 0.36, 0.5, -1.15, 0.18, 1.9, '#8d867c')]
  const last = mast(ROOF.aerial.u, ROOF.aerial.v, 3.3, 6).concat([box(0.44, 0.3, 0.44, ROOF.aerial.u, 0.15, ROOF.aerial.v, '#8d867c')])
  // over the gap the houses are joined at the back by a pipe: the one he may have to hold on to
  const pipes = [15.3, 32.3].flatMap(v => [tube(0.055, 5.6, 0, -0.1, v - 0.1, '#8b7a6c', 'u'), tube(0.05, 6, 2.5, -3.1, v - 0.12, '#8b7a6c')])
  const theirs = [box(17, 25, 6, 0, -4.4, FAR + 3, '#9b9184'), ...[0, 1, 2, 3, 4].flatMap(r => [box(16.6, 0.94, 0.12, 0, 4.63 - r * 2.55, FAR - 0.86, '#c3b8a7'), box(16.6, 0.1, 0.95, 0, 4.13 - r * 2.55, FAR - 0.44, '#8f867a')]), ...[-6, -3.6, -1.2, 1.2, 3.6, 6].map(u => box(0.12, 12.75, 0.9, u, -0.55, FAR - 0.42, '#a79c8e')), box(17.4, 0.3, 6.4, 0, 8.2, FAR + 3, '#b8ae9f'), ...[-6.4, 5.6].flatMap(u => mast(u, FAR + 1.4, 2.4, 4).map(x => x.translate(0, 8.3, 0))),
    // (it is a street of this town: shutters beside every window, what was not brought in from the rain, and the club over a rail or two)
    ...Array.from({length: 35}, (_, i) => i).flatMap(i => { const u = -7.2 + (i % 7) * 2.4, y = 5.9 - Math.floor(i / 7) * 2.55, c = ['#4d6b5c', '#5b7487', '#7d6a58'][Math.floor(i / 7) % 3]!; return [box(0.4, 1.62, 0.07, u - 0.9, y, FAR - 0.08, c), box(0.4, 1.62, 0.07, u + 0.9, y, FAR - 0.08, c),
      ...(wob(i * 19) > 0.62 ? [box(0.62 + 0.4 * wob(i), 0.62, 0.03, u + 0.35 * (wob(i * 3) - 0.5), y - 1.1, FAR - 0.95, wob(i * 23) > 0.45 ? ['#cfd3d6', '#a9b6c4', '#b89f95'][i % 3]! : o.cA)] : [])] })]
  // the ground: a black bowl behind the houses, four masts with their lamps out, and a fence with a hole in it
  const far = [box(36, 6, 5, 24, -11.6, 84, '#767880'), box(30, 3.4, 5, 24, -7.2, 87, '#7f818a'), ...[8, 40].flatMap(u => [tube(0.28, 24, u, -3, 80, '#8a8f98'), box(3.4, 2, 0.5, u, 9, 80, '#a9aeb7')]), box(13, 1.9, 0.1, 13, -13.3, 62, '#8b9097'), box(11, 1.9, 0.1, 27, -13.3, 62, '#8b9097')]
  mk(built(...slabs, ...ladder, ...face, ...fell, ...last, ...pipes, ...theirs, ...far, box(260, 0.2, 260, 0, DROP - 0.2, 40, '#4a4d55')), night, 'roofs', g).frustumCulled = false

  // what stands in his way: the sun tank with its drum, the vent
  const tank = inst(built(box(1.3, 0.08, 0.86, 0, 0.62, -0.12, '#4d5d74'), ...[-0.55, 0.55].flatMap(u => [tube(0.03, 0.9, u, 0.45, 0.38, '#8b949b'), tube(0.03, 0.5, u, 0.25, -0.4, '#8b949b')]), tube(0.29, 1.36, 0, 1.12, 0.42, '#d9d8d3', 'u')), nightI, 4, 'tank', g), vent = inst(built(box(0.72, 0.95, 0.72, 0, 0.47, 0, '#a79c8e'), box(0.9, 0.09, 0.9, 0, 1.06, 0, '#bdb3a4'), ...[-0.3, 0.3].map(u => box(0.08, 0.12, 0.7, u, 0.98, 0, '#6b665f'))), nightI, 4, 'vent', g)
  tank.frustumCulled = vent.frustumCulled = false
  // the town below and round, and whoever is still up in it
  const block = inst(built(lit(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), '#8f8a86', 0.3)), nightI, 72, 'town', g, true), panes = inst(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), o.basic({color: '#ffffff', transparent: false, fog: false}), 190, 'panes', g, true)
  for (let i = 0; i < 60; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 20), u = side * (9 + row * 9 + 5 * wob(i)), v = -8 + (i % 20) * 4.6 + 3 * wob(i * 7), h = 6 + 6.4 * wob(i * 3) + row * 1.1; more(block, {u, y: DROP, v}, [6 + 2 * wob(i * 5), h, 4.4], 0, 0, ['#b4aa9c', '#9f9a94', '#a79384'][i % 3]!, 1)
    for (let k = 0; k < 2; k++) if (wob(i * 11 + k) > 0.45) more(panes, {u: u - side * (0.6 + 1.5 * k), y: DROP + h * (0.42 + 0.3 * wob(i + k * 5)), v: v - 2.24}, [0.62, 0.86, 1], 0, 0, wob(i * 9 + k) > 0.3 ? '#e8b48c' : '#a9c0dc', 0.42) }
  const town = panes.count; sent(block, panes)
  // the hole in the fence, and the one lamp by it
  const lamps = glows(20, g, 'lamps'), wet = pools(lite ? 16 : 26, g, 'wet', o.blob), edge = [0, 1].map(i => { const m = mk(new THREE.BoxGeometry(WIDE * 2 - 0.4, 0.05, 0.16).translate(0, 0.03, ROOF.roofs[i]!.v1 - 0.08), lipM, 'lip' + i, g); return m })
  const landing = [1, 2].map(i => mk(new THREE.BoxGeometry(WIDE * 2 - 0.4, 0.05, 0.12).translate(0, 0.03, ROOF.roofs[i]!.v0 + 0.06), night, 'land' + i, g)); landing.forEach(m => { const n = m.geometry.attributes.position!.count; m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.85), 3)) })
  // the neighbours: the game's own people, out on their balconies (rule life-close-ups-are-ours, 30.12.2026: black cut-outs with their arms up stood in
  // the windows). The balcony's front hides them from the waist, so they stand as people do at a rail
  const folk = crowd(g, lite ? 14 : 22, {step: true, up: true}), us = [...folk.step, ...folk.up], /** the light of their own room: by the street's hour they were black cuts in the windows */ room = {value: new THREE.Vector3(1, 1, 1)}; let asked = false
  // the storm itself
  const drops = inst(new THREE.BoxGeometry(0.009, 0.5, 0.009), o.basic({color: '#b9c7dd', opacity: 0.4, fog: false}), lite ? 110 : 210, 'rain', g), wire = inst(new THREE.BoxGeometry(0.03, 0.03, 1), nightI, 30, 'cable', g)
  const bolt = mk((() => { const all: THREE.BufferGeometry[] = []; let x = 0, y = 46; for (let i = 0; i < 9; i++) { const nx = x + (wob(i * 5) - 0.5) * 9, ny = y - 5.4, L = Math.hypot(nx - x, ny - y), s = new THREE.BoxGeometry(0.42 - 0.03 * i, L + 0.2, 0.05).rotateZ(-Math.atan2(nx - x, ny - y)).translate((x + nx) / 2, (y + ny) / 2, 0); all.push(s.toNonIndexed()); x = nx; y = ny } return built(...all) })(), boltM, 'bolt', g)

  const lamp = new THREE.Color(), DIM = new THREE.Color('#566588'), WHITE = new THREE.Color('#f3f6ff')
  /** a wire from here to there, hanging a little */
  const strand = (a: L3, b: L3, n: number, sag: number) => { let p = a; for (let i = 1; i <= n; i++) { const k = i / n, q = {u: a.u + (b.u - a.u) * k, y: a.y + (b.y - a.y) * k - sag * Math.sin(Math.PI * k), v: a.v + (b.v - a.v) * k}, dx = -(q.u - p.u), dy = q.y - p.y, dz = q.v - p.v, L = Math.hypot(dx, dy, dz) || 1e-3; more(wire, {u: (p.u + q.u) / 2, y: (p.y + q.y) / 2, v: (p.v + q.v) / 2}, [1, 1, L * 1.04], Math.atan2(dx, dz), 0, undefined, 1, -Math.asin(dy / L)); p = q } }

  function draw(f: ArenaFrame) {
    const s = f.scene as RoofScene, T = f.still ? 2 : (f.filmT ?? f.t)
    // in the film every cut comes with its own bolt (the act's clock has not started yet)
    const k = f.still ? 0.55 : f.filmT !== undefined ? Math.max(0.16, flashAt({strikes: [0.1, 0.95, 2.02, 2.9, 3.98, 4.9], t: f.filmT})) : s.flash
    // the one lamp of the night; in the dark the shapes are only just there
    lamp.copy(DIM).multiplyScalar(0.92).lerp(WHITE, k).multiplyScalar(1 + 0.45 * k); night.color.copy(lamp); nightI.color.copy(lamp); skyM.color.copy(lamp).multiplyScalar(0.62 + 0.5 * k)
    lipM.color.set(s.hint ? o.accent : '#aab4c6').multiplyScalar(s.hint ? 1.25 : 0.34 + 0.9 * k)
    for (const m of edge) m.scale.y = s.hint ? 1.8 : 1
    clear(lamps, wet, tank, vent, ...us, drops, wire); if (!asked && typeof window !== 'undefined') { asked = true; void dress(folk, room).catch(() => { asked = false }) }; panes.count = town
    // (one he has just passed is under the lens: it is not drawn there)
    for (const x of s.things) if (x.v > f.hero.at.v - 0.7 || x.v < f.cam.at.v - 1) more(x.k === 'tank' ? tank : vent, {u: x.u, y: 0, v: x.v})
    // whoever is home below has the light on: the stairwell beside the ladder, and it warms his back; on the roofs a warm line where each of them ends
    if (s.phase === 'climb') for (const [u, y] of [[-0.95, -2.9], [0.98, -1.1]] as const) { more(panes, {u, y, v: -0.13}, [0.5, 0.74, 1], 0, 0, '#d99a78', 0.6); more(lamps, {u: u * 0.62, y: y - 0.1, /* on the wall behind him: hung before him, it stopped at his back in patches */ v: -0.15}, 2.1, 0, 0, '#e8906a', 0.4) }
    else for (const r of ROOF.roofs) { if (r.v1 < f.cam.at.v) continue; for (const d of [-1, 1]) more(lamps, {u: d * (WIDE - 0.2), y: 0.72, v: r.v1 - 0.2}, 1.2, 0, 0, '#e8906a', 0.34) }
    // the wet of the roofs gives the sky back
    for (let i = 0; i < (lite ? 16 : 26); i++) { const v = 1 + i * 1.72; if (ROOF.roofs.some(r => v > r.v0 + 0.8 && v < r.v1 - 0.8)) more(wet, {u: (wob(i * 3) - 0.5) * 4, y: 0.02, v}, [1.2 + 1.3 * wob(i), 1, 0.7 + 0.8 * wob(i * 7)], 0, 0, '#93a6cc', 0.1 + 0.6 * k) }
    // the building across: dark with a hiss in it, or every window warm and somebody in each
    const on = s.phase === 'line' || s.phase === 'end', hear = s.phase === 'end' ? (s.out === 'lost' ? 0.12 : 1) : on ? s.clear : 0.1, glad = s.news !== null && s.news < 6 ? 1 : 0, claps = s.phase === 'end' && s.out !== 'lost'
    { const q = (0.55 + 0.45 * Math.min(1, hear * 1.25)) * (1 + 0.5 * k); room.value.set(5.4 * q, 4.5 * q, 3.9 * q) }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const i = r * 7 + c, u = -7.2 + c * 2.4, y = 5.9 - r * 2.55, home = wob(i * 13) > 0.16, hiss = on && hear < 0.4 ? 0.75 + 0.5 * wob(i + Math.floor(T * 9)) : 1, b = home ? (0.24 + 0.72 * Math.min(1, hear * 1.25)) * hiss : 0.07
      more(panes, {u, y, v: FAR - 0.06}, [1.35, 1.6, 1], 0, 0, home ? (wob(i * 5) > 0.35 ? '#ec9f86' : '#e6b9ad') : '#5d6a80', b)
      if (!home) continue
      for (let p = 0; p < 1 + (lite ? 0 : i % 2); p++) { const q = i * 3 + p, up = (glad || claps) && wob(q) > 0.12, w = q % 4, im = (up && folk.up[w]?.userData.in ? folk.up : folk.step)[w]; if (!im?.userData.in) continue
        // (they lean to the set when it hisses, and jump when it comes in)
        const hop = up && !f.still ? 0.2 * Math.abs(Math.sin(T * (glad ? 8 : 5.5) + q)) : 0, k = more(im, {u: u + (i % 2 && !lite ? (p ? 0.4 : -0.38) : 0.3 * (wob(i) - 0.5)), y: y - 1.72 + hop, v: FAR - 0.42 - 0.06 * p}, 0.95 + 0.09 * wob(q * 5), /* (the baked people look the other way) */ 0.5 * (wob(q * 7) - 0.5), 0, wob(q * 3) > 0.6 ? pick(q) : COATS[q % COATS.length]!)
        if (k >= 0 && im !== folk.up[w]) folk.go[w]?.setX(k, WAIT) } }
    for (const x of folk.go) if (x) x.needsUpdate = true
    if (on) for (let i = 0; i < 6; i++) more(lamps, {u: -6 + i * 2.4, y: 4.5 - 2.5 * (i % 3), v: FAR - 0.3}, 5.5, 0, 0, '#e79a6a', 0.16 * hear)
    // over there, one lamp by a fence, and it lights a gap
    more(lamps, {u: 20.5, y: -11.6, v: 61.6}, 4.6, 0, 0, '#d9a277', 0.7); more(lamps, {u: 20.5, y: -10.9, v: 61.6}, 1.1, 0, 0, '#ffe9d8', 0.9)
    // the end of the cable is where the voice comes in
    if (s.cable) { const c = s.cable; strand(c, {u: -0.7, y: 0.04, v: c.v + 1.1}, 9, 0.12); strand({u: -0.7, y: 0.04, v: c.v + 1.1}, {u: -1.3, y: 0.1, v: 45}, 4, 0); strand({u: -1.3, y: 0.1, v: 45}, {u: -2.6, y: 3.2, v: FAR}, 9, 0.7); if (s.holds) { more(lamps, c, 0.16 + 0.12 * s.clear, 0, 0, o.chalk, 0.4 + 0.6 * s.clear); if (s.clear > 0.36) more(lamps, c, 0.5 + 0.1 * Math.sin(T * 12), 0, 0, o.accent, 0.4 * s.clear) } }
    else strand({u: -1.7, y: 0.03, v: 4}, {u: -1.75, y: 0.03, v: 12.8}, 5, 0)
    // the rain goes round the lens, and the wind leans it
    const at = f.cam.at, blow = 0.14 + 0.5 * s.gust, n = f.still ? 60 : lite ? 110 : 210; for (let i = 0; i < n; i++) { const h = mod(wob(i) * 9 - T * (10 + 3 * wob(i * 3)), 9); more(drops, {u: at.u + (wob(i * 7) - 0.5) * 10 + blow * (h - 4), y: at.y - 4 + h, v: at.v + 1.9 + 12 * wob(i * 11)}, [1, 1, 1], 0, blow) }
    ;(drops.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.4 * k
    bolt.visible = k > 0.34 && !f.still; if (bolt.visible) { const w = wob(Math.floor(T / 1.3)); bolt.position.set(-(-34 + 68 * w), -2, 96); bolt.scale.x = w > 0.5 ? 1 : -1; boltM.opacity = Math.min(1, k * 1.2) }
    sent(lamps, wet, tank, vent, panes, ...us, drops, wire)
  }
  return {groups: {roof: g}, draw}
}
