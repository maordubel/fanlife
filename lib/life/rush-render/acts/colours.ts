/**
 * LIFE · the acts in the street — HALF THE YARD, drawn (`lib/life/hood/acts3d/colours.ts`). A schoolyard on a grey morning in
 * which nothing has a colour but the cloth: a bunch of it in a fist, and then a scarf over two hands. Seven of the class are
 * people of the stage, the rest are the baked children of `near-class`; every scarf on the screen is one instanced mesh of each
 * of the club's two colours. No new light.
 */
import * as THREE from 'three'
import {FOLK, KIDS, YARD, type ColoursScene} from '@/lib/life/hood/acts3d/colours'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {TOWN} from './film'
import {WAIT} from './set'
import type {ActPicture, PictureKit} from './plugs'

/** a scarf is this many bars, and this many pieces to a bar where it is near enough to be seen to bend */
const BARS = 7, HANGS = 3
const DAY = {track: 1.9, worn: 1.75, pave: 1.75, plaster: 1.35, paper: 1.2, brick: 2.3, concrete: 1.3, line: 1.2, club: 1.7, steel: 1.1, leaf: 1.05, wood: 1.05, awning: 1.0, pane: 1.5, glow: 1.2}
/** school grey: the wall's own paint, its line and its door as well */
const GREY = {...TOWN, track: '#7d7f82', worn: '#74767a', pane: '#66717c', leaf: '#55605a', bark: '#59524c', cloth: '#7a8187', paper: '#b3b2ac', club: '#8d959c', awning: '#7a8087', brick: '#aaa7a3', plaster: '#a9a8a4', concrete: '#a6a7a6', line: '#b9bcbe'}
const COATS = ['#4a525b', '#5a6068', '#3f474f', '#666a6e', '#525a5c', '#474b55'] as const
const palm = new THREE.Vector3(), way = new THREE.Vector3()
type Two = {r: L3; l: L3}

export function drawColours(o: PictureKit): ActPicture {
  const {group, mk, inst, more, clear, sent, piece, part, built, cues, close, shades, gBox, crowd, dress} = o.bench, {film} = o.bench
  const G = group('acts3d-colours'), ground = film.ground('asphalt', G, {hour: 'day', paint: GREY.track}); ground.mesh.position.y = -0.05
  const yard = mk(gBox, o.stone, 'yard', G); yard.position.z = YARD.wallV
  const folk = crowd(G, FOLK.length, {step: true, up: true, kids: true}), feet = shades(FOLK.length + KIDS.length + 1, G, 'feet')
  const ring = cues(2, G, 'eyes-ring'); ring.renderOrder = 6
  // knitted cloth: one bar of it, a hand high and as long as it is asked to be, thicker in the middle than at its edges
  const knit = () => { const g = new THREE.BoxGeometry(1, 1, 0.016, 2, 4, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 + 0.9 * Math.cos(p.getY(i) * Math.PI)) + 0.006 * Math.sin(p.getY(i) * Math.PI * 3)); g.computeVertexNormals(); return g }
  const all = 1 + KIDS.length + FOLK.length, strip = (n: string) => inst(built(part(knit(), '#ffffff', 'cloth')), o.paint, all * (BARS + 2 * HANGS + 4), n, G, true), bars = strip('scarf')
  // a scarf in two fists: folded over and over, every fold across the last, and its two ends hang; bars of the club's two colours
  const fold = (w: number, h: number, x: number, y: number, z: number, tilt: number, first: 0 | 1) => Array.from({length: 4}, (_, i) => part(knit().scale(w / 4, h, 1.5).translate((i - 1.5) * (w / 4), 0, 0).rotateZ(tilt).translate(x, y, z), (i + first) % 2 ? o.cB : o.cA, 'cloth'))
  const tail = (x: number, len: number, lean: number, z: number) => Array.from({length: 4}, (_, i) => part(knit().scale(0.088, len / 4 + 0.004, 0.9).rotateX(0.05 * i).translate(x + lean * i, -0.045 - (i + 0.5) * (len / 4), z + 0.004 * i), i % 2 ? o.cB : o.cA, 'cloth'))
  const bunch = inst(built(...fold(0.2, 0.1, 0, 0, -0.022, 0.1, 0), ...fold(0.185, 0.092, 0.008, 0.012, 0, -0.16, 1), ...fold(0.17, 0.086, -0.006, 0.002, 0.024, 0.06, 0), ...tail(0.05, 0.26, 0.004, 0.012), ...tail(-0.052, 0.17, -0.004, -0.008)), o.paint, KIDS.length + 1, 'scarf-bunch', G); bunch.geometry.translate(0, 0, -0.03)
  const pieces = [feet, ring, bars, bunch, ...folk.step, ...folk.up]

  let asked: Promise<unknown> | null = null, called = false
  const ask = () => { if (typeof window === 'undefined' || asked) return; asked = piece('yard', yard, GREY, DAY).then(x => { if (x === false) asked = null }, () => { asked = null }); if (!called) { called = true; void Promise.resolve(dress(folk)).catch(() => { called = false }) } }

  /** cloth from one hand to the other, its bars in turn, and an end that hangs from each */
  const scarf = (q: Two, k: number, sway: number, plain = false) => {
    const d = {u: q.l.u - q.r.u, y: q.l.y - q.r.y, v: q.l.v - q.r.v}, flat = Math.hypot(d.u, d.v), yaw = Math.atan2(d.v, d.u), len = Math.hypot(flat, d.y) / BARS, wide = 0.15, sag = 0.035
    for (let i = 0; i < BARS; i++) { const a = (i + 0.5) / BARS, hang = 4 * sag * a * (1 - a), slope = 4 * sag * (1 - 2 * a) / Math.max(0.2, flat)
      more(bars, {u: q.r.u + d.u * a, y: q.r.y + d.y * a - hang - 0.02, v: q.r.v + d.v * a}, [len * 1.05 * k, wide, 1], yaw, Math.atan(slope - d.y / Math.max(0.2, flat)), i % 2 ? o.cB : o.cA) }
    if (plain) return
    for (const [h, s] of [[q.r, -1], [q.l, 1]] as const) for (let i = 0; i < HANGS; i++) more(bars, {u: h.u + (d.u / Math.max(0.01, flat)) * s * 0.05 + 0.02 * sway * i, y: h.y - 0.07 - i * 0.085, v: h.v + (d.v / Math.max(0.01, flat)) * s * 0.05}, [0.12, 0.088, 1], yaw, 0.12 * s + 0.08 * sway * i, i % 2 ? o.cB : o.cA)
  }
  /** where the two hands of a baked child are, from his own shape: the highest of him on each side */
  const UP = new Map<THREE.BufferGeometry, Two>()
  const handsOf = (g: THREE.BufferGeometry): Two => { let t = UP.get(g); if (t) return t
    const p = g.getAttribute('position'), top = (side: 1 | -1): L3 => { const q: number[][] = []; for (let i = 0; i < p.count; i++) if (p.getX(i) * side > 0.1) q.push([p.getX(i), p.getY(i), p.getZ(i)]); q.sort((a, b) => b[1]! - a[1]!); const n = Math.max(1, Math.min(24, q.length)), c = q.slice(0, n).reduce((a, b) => [a[0]! + b[0]! / n, a[1]! + b[1]! / n, a[2]! + b[2]! / n], [0, 0, 0]); return {u: c[0]!, y: c[1]! - 0.03, v: c[2]!} }
    t = {r: top(-1), l: top(1)}; UP.set(g, t); return t }

  let far = 0
  function draw(f: ArenaFrame) {
    const s = f.scene as ColoursScene; if (s.k !== 'colours') return
    clear(...pieces); yard.visible = !!yard.userData.in
    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: 0.016, v: a.at.v}, 0.72)
    s.folk.forEach((q, i) => { const w = i % 4, up = q.lit > 0.35, im = (up ? folk.up : folk.step)[w]; more(feet, {...q.at, y: 0.014}, 0.72); if (!im?.userData.in) return
      // (a jump of a hand's height, the way arms go up)
      const size = 0.95 + 0.03 * ((i * 7) % 4), hop = up && !s.still ? 0.07 * Math.sin(Math.PI * Math.min(1, (q.lit - 0.35) / 0.65)) : 0, n = more(im, {...q.at, y: hop}, size, q.face + Math.PI, 0, COATS[i % COATS.length]!, 0.95); if (n < 0) return
      if (!up) { folk.go[w]?.setX(n, WAIT); return }
      const h = handsOf(im.geometry), yaw = q.face + Math.PI, c = Math.cos(yaw), z = Math.sin(yaw), at = (p: L3): L3 => ({u: q.at.u - (p.u * c + p.v * z) * size, y: hop + p.y * size, v: q.at.v + (-p.u * z + p.v * c) * size}); scarf({r: at(h.r), l: at(h.l)}, 1, 0, true) })
    for (const g of folk.go) if (g) g.needsUpdate = true
    // the ring stands at whoever looks, and shuts as his scarf reaches him: never at somebody who does not look
    if (f.filmT === undefined) for (const q of s.kids) if (q.look > 0.55 && q.lit < 0.05) close(ring, more(ring, {u: q.at.u, y: 1.06, v: q.at.v - 0.42}, 0.62, 0, 0, q.got > 0.02 ? o.accent : o.chalk), 1 - 0.95 * Math.min(1, q.got))
    far = bars.count; sent(...pieces)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f, grip) {
      const s = f.scene; if (s.k !== 'colours') return
      bars.count = far; bunch.count = 0 // (the class behind them is there already)
      const hand = (who: string, side: 'l' | 'r'): L3 | null => { if (!grip(who, side, palm, way)) return null; G.updateWorldMatrix(true, false); G.worldToLocal(palm); return {u: -palm.x, y: palm.y, v: palm.z} }
      const of = (who: string, up: number, fist: boolean, pose: {reachR?: L3 | null; reachL?: L3 | null}) => { if (!fist && up < 0.02) return; const r = hand(who, 'r') ?? pose.reachR, l = hand(who, 'l') ?? pose.reachL; if (!r || !l) return
        const w = Math.hypot(r.u - l.u, r.y - l.y, r.v - l.v); if (w < 0.24) { const yaw = Math.atan2(l.v - r.v, l.u - r.u); more(bunch, {u: (r.u + l.u) / 2, y: (r.y + l.y) / 2 + 0.006, v: (r.v + l.v) / 2}, 0.94, yaw) } else scarf({r, l}, 1, f.still ? 0 : Math.sin(f.t * 2 + r.u * 3)) }
      const end = s.phase === 'end'
      of('hero', s.up, true, f.hero.pose); s.kids.forEach(q => { const c = f.cast.find(c => c.who === q.who); if (c) of(q.who, end && q.who === 'mate' ? 1 : q.lit, q.fist > 0.3 || (end && q.who === 'mate'), c.pose) })
      sent(bars, bunch)
    }}
}
