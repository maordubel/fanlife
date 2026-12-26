/**
 * LIFE · the acts in the street — TWO MINUTES OF QUIET, drawn (`lib/life/hood/acts3d/square.ts`). An empty square from
 * above: a road goes through the middle of it, the crossing is a ladder of white bars with a man at each end, and two
 * crowds stand in the dark at the ends of the glass. They are the meter: they come nearer. The traffic light lays its
 * colour on the wet road whoever is there. Nobody here has a face, and the other side has no colours but a coat's.
 *
 * And years later, close: three boys across a gate with a scarf pulled tight between each two of them.
 *
 * No new light: lamps are drawn, and what they lay on the ground is the film's own pools.
 */
import * as THREE from 'three'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {ROW, SQUARE, type SquareScene} from '@/lib/life/hood/acts3d/square'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'
import {WAIT} from './set'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
/** nobody's colours: the coats of a night */
const COATS = [LOOK.coat1, LOOK.coat3, LOOK.coat6, LOOK.denim, LOOK.coat4] as const
const STOP = '#ff5a48', GO = '#62d6a6'
/** how far from the middle the first of each side stands, how many abreast */
const FRONT = 11.3, ABREAST = 13, PIECES = 9
const c3 = new THREE.Color(), palm = new THREE.Vector3(), axis = new THREE.Vector3()
type Hand = {u: number; y: number; v: number; on: boolean}

export function drawSquare(o: PictureKit): ActPicture {
  const {lite} = o, {film, group, mk, inst, more, clear, sent, piece, built, cues, close, shades, glows, pools, gBox, crowd, dress, pick} = o.bench
  const root = group('acts3d-square'), N = new THREE.Group(), L = new THREE.Group(); N.name = 'acts3d-square-night'; L.name = 'acts3d-square-line'; root.add(N, L)
  const say = (paint: string, as: Finish, hour: keyof typeof GAIN) => '#' + toned(c3, as, paint, GAIN[hour][as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'night') => film.part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), say(paint, as, hour), as)
  const rod = (r: number, h: number, x: number, y: number, z: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'night') => film.part(new THREE.CylinderGeometry(r, r, h, 9).translate(x, y, z), say(paint, as, hour), as)

  /* ─── the square ─── */
  const land = film.ground('asphalt', N, {hour: 'night'}); land.mesh.position.y = -0.16
  const ends = [-1, 1]
  // two pavements of slabs with the road between them; a kerb, the bars of the crossing, a drain
  mk(built(...ends.flatMap(d => [box(34, 0.12, 15, 0, -0.06, d * 11.2, TOWN.pave, 'pave'), box(34, 0.14, 0.18, 0, -0.05, d * 3.62, LOOK.concreteHi, 'concrete')]), box(34, 0.1, 7.1, 0, -0.1, 0, TOWN.track, 'track')), o.stone, 'square', N)
  mk(built(...Array.from({length: 7}, (_, i) => box(3.3, 0.006, 0.52, 0, -0.045, (i - 3) * 1.02, TOWN.line, 'line')), ...ends.map(d => box(9, 0.006, 0.12, d * 8.4, -0.045, 0, TOWN.line, 'line'))), o.stone, 'bars', N)
  // the houses round it, dark, and a window here and there; two benches, two trees with nothing on them
  const wall = (x: number, z: number, w: number, d: number, h: number, i: number) => [box(w, h, d, x, h / 2, z, i % 2 ? TOWN.plaster : TOWN.concrete, 'plaster'), box(w + 0.3, 0.2, d + 0.3, x, h, z, TOWN.concrete, 'concrete')]
  mk(built(...[[-13, -12], [-13, -2.5], [-13, 8], [13, -9], [13, 2], [13, 12]].flatMap(([x, z], i) => wall(x!, z!, 5, 8.6, 6.5 + 3 * wob(i + 2), i)), ...ends.flatMap(d => [-7, 2.5].flatMap((x, i) => wall(x + d, d * 23, 9, 5, 8 + 3 * wob(i + 5 + d), i)))), o.stone, 'houses', N)
  const panes = Array.from({length: 26}, (_, i) => ({side: i % 2 ? 1 : -1, z: -15 + 30 * wob(i + 3), y: 1.8 + 1.9 * Math.floor(3 * wob(i * 3 + 1)), on: i < 3}))
  mk(built(...panes.filter(p => !p.on).map(p => box(0.04, 1, 0.75, p.side * 10.49, p.y, p.z, TOWN.pane, 'pane'))), o.paint, 'dark-windows', N)
  const lit = o.basic({color: '#7d5b42', transparent: false}); lit.depthWrite = true; mk(built(...panes.filter(p => p.on).map(p => box(0.05, 1, 0.75, p.side * 10.48, p.y, p.z, TOWN.glow, 'plain'))), lit, 'awake', N)
  const seat = (x: number, z: number) => [box(0.42, 0.05, 1.7, x, 0.44, z, TOWN.wood, 'wood'), ...[-0.65, 0.65].map(d => box(0.36, 0.42, 0.07, x, 0.21, z + d, TOWN.steel, 'steel'))]
  mk(built(...seat(-6.4, -6.2), ...seat(6.4, 6.6), ...ends.flatMap(d => [rod(0.06, 5.2, d * 5.2, 2.6, d * 4.6, TOWN.steel, 'steel'), box(0.5, 0.09, 0.2, d * 4.95, 5.2, d * 4.6, TOWN.steel, 'steel')])), o.paint, 'benches', N)
  const posts = ends.map(d => ({u: -d * 4.9, v: d * 4.6})), lampG = glows(4, N, 'lamps'), lampP = pools(12, N, 'lamplight'), wet = pools(6, N, 'signal-light'), sig = inst(gBox, o.paint, 2, 'signal', N), sigG = glows(2, N, 'signal-lamp'), feet = shades(lite ? 150 : 210, N, 'feet')
  const folk = crowd(N, lite ? 34 : 48, {step: true}), thrown = mk(built(film.part(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 8), LOOK.steelHi, 'glass')), o.paint, 'thrown', N)
  /* where his next step falls, and the palm */
  const next = cues(2, N, 'next-step', {flat: true}), open = cues(2, root, 'open-palm'); open.renderOrder = 6
  const mine = mk(gBox, o.paint, 'hat-mine', N), theirs = mk(gBox, o.paint, 'hat-his', N); mine.visible = theirs.visible = false

  /* ─── the gate they stand across ─── */
  const dusk = film.ground('asphalt', L, {hour: 'evening'}); dusk.mesh.position.y = -0.05
  const E = 'evening' as const
  mk(built(box(22, 0.05, 13, 0, -0.03, 2.2, TOWN.pave, 'pave', E), ...ends.flatMap(d => [box(8.2, 3.3, 0.5, d * 6.7, 1.65, -2.6, TOWN.concrete, 'concrete', E), box(8.4, 0.16, 0.7, d * 6.7, 3.38, -2.6, LOOK.concreteHi, 'concrete', E), box(8.2, 0.34, 0.02, d * 6.7, 2.2, -2.34, o.cA, 'plain', E), box(0.5, 3.9, 0.7, d * 2.75, 1.95, -2.6, TOWN.concrete, 'concrete', E)]),
    box(6.2, 0.7, 0.6, 0, 4.1, -2.6, TOWN.concrete, 'concrete', E), box(5.1, 0.3, 0.02, 0, 4.1, -2.29, o.cA, 'plain', E),
    // and behind it the end's own wall with a way up to the light, so nobody looks through the ground into the town
    ...ends.flatMap(d => [box(0.4, 4.2, 5, d * 2.8, 2.1, -5.2, TOWN.concrete, 'concrete', E), box(2.1, 4.6, 0.4, d * 1.95, 2.3, -7.6, TOWN.concrete, 'concrete', E)]), box(6, 1.7, 0.4, 0, 3.95, -7.6, TOWN.concrete, 'concrete', E),
    // the step under the gate: it is sat on afterwards
    box(5.0, 0.44, 0.62, 0, 0.22, -2.05, LOOK.concreteHi, 'concrete', E), box(5.0, 0.42, 5, 0, 0.21, -4.8, TOWN.concrete, 'concrete', E)), o.stone, 'gate-wall', L)
  mk(built(...ends.flatMap(d => [box(0.06, 2.9, 1.9, d * 2.42, 1.9, -3.7, TOWN.door, 'door', E), ...[0, 1, 2].map(i => rod(0.02, 2.7, d * 2.36, 1.9, -3.1 - i * 0.6, TOWN.steel, 'steel', E))])), o.paint, 'gate-leaves', L)
  const wait = crowd(L, lite ? 12 : 20, {step: true, up: true}), under = shades(70, L, 'feet'), glow = glows(2, L, 'inside')
  const strip = (c: string) => inst(built(film.part(new THREE.BoxGeometry(1, 1, 0.014), say(c, 'cloth', E), 'cloth')), o.paint, 40, 'scarf', L), bars = [strip(o.cA), strip(o.cB)]

  const all = [lampG, lampP, wet, sig, sigG, feet, next, open, under, glow, ...bars, ...folk.step, ...wait.step, ...wait.up]
  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return
    asked = Promise.all([piece('signal', sig, {...TOWN, line: LOOK.steelDark}, GAIN.night), piece('goods-cap', mine, {...TOWN, club: o.cA}, GAIN.night), piece('goods-cap', theirs, {...TOWN, club: '#50565e', line: '#50565e'}, GAIN.night), dress(folk), dress(wait)]) }

  /** a hundred of them: they stand, they lean in, and when it breaks they are gone to every side */
  function side(d: 1 | -1, s: SquareScene, f: ArenaFrame) {
    const n = lite ? 66 : 96, T = f.still ? 0 : f.t, home = s.end === 'home' ? Math.max(0, s.pt - 0.6) : 0, run = s.end === 'broke' ? Math.max(0, s.pt - 0.25) : 0
    for (let i = 0; i < n; i++) {
      const w = i % 4, im = folk.step[w]; if (!im?.userData.in) continue
      const row = Math.floor(i / ABREAST), col = i % ABREAST, a = wob(i * 3 + d * 40), b = wob(i * 7 + d * 90), late = 0.5 + b
      // whoever is in front comes first: it is seen before it is heard
      const press = (1.7 * s.heat ** 1.4 + 1.1 * s.surge) * (row < 2 ? 1 : 0.75) * (0.7 + 0.6 * a), sway = (0.02 + 0.07 * s.heat) * Math.sin(T * (1.2 + a) + i)
      let u = (col - (ABREAST - 1) / 2) * 0.68 + (a - 0.5) * 0.34 + (row % 2) * 0.3, v = d * (FRONT + row * 0.78 + (b - 0.5) * 0.4 + 0.02 * u * u - press) + sway, face = d > 0 ? Math.PI : 0, go = s.surge > 0.05 && s.surge < 0.95 ? 0.4 : 0
      if (home > 0) { const k = Math.max(0, home - 0.7 * late); v += d * k * 1.05; if (k > 0) { face = d > 0 ? 0 : Math.PI; go = 1 } }
      if (run > 0) { const k = Math.max(0, run - 0.3 * late), out = (u < 0 ? -1 : 1) * (0.35 + 0.8 * a), back = d * (0.9 - 0.5 * a); u += out * 4.4 * k; v += back * 4.4 * k; face = Math.atan2(-out, back); go = 2.6 }
      if (Math.abs(u) > 10.1 && Math.abs(v) < 17 || d < 0 && Math.hypot(u - 1.45, v + 11.6) < 0.55) continue
      const m = more(im, {u, y: 0, v}, 0.95 + 0.09 * wob(i * 11), face + Math.PI + (a - 0.5) * 0.35, 0, d > 0 ? COATS[i % COATS.length]! : pick(i * 5 + 3), (d > 0 ? 0.85 : 0.95) * (1 - 0.55 * s.dark))
      if (m >= 0) folk.go[w]?.setX(m, go && !f.still ? mod(T * go + a, 1) : WAIT); if (run < 1.2) more(feet, {u, y: 0.012, v}, 0.8)
    }
  }
  function night(s: SquareScene, f: ArenaFrame) {
    const on = 1 - s.dark, T = f.still ? 0 : f.t
    lit.color.set('#7d5b42').multiplyScalar(0.4 + 0.6 * on)
    for (const [i, p] of posts.entries()) { more(lampG, {u: p.u, y: 5.1, v: p.v}, 1.5, 0, 0, TOWN.lamp, 1.1 * on); more(lampP, {u: p.u, y: 0.02, v: p.v}, [7.5, 1, 7.5], 0, 0, TOWN.lamp, 0.5 * on * (1 + 0.02 * Math.sin(T * 9 + i))) }
    // the light over each of the two, and a little under each crowd: enough to see how many
    more(lampP, {u: 0, y: 0.021, v: 0}, [8, 1, 10], 0, 0, TOWN.lamp, 0.42 * on); for (const d of ends) more(lampP, {u: 0, y: 0.022, v: d * 10.5}, [12, 1, 7], 0, 0, TOWN.lamp, 0.36 * on)
    // the traffic light, and its colour on the road, for nobody (it goes on when the lamps have gone)
    const c = s.green ? GO : STOP
    for (const d of ends) { const at = {u: d * 2.05, v: d * 3.9}; more(sig, {...at, y: 0}, 1, d > 0 ? 0 : Math.PI); more(feet, {...at, y: 0.012}, 0.5); more(sigG, {...at, y: s.green ? 2.52 : 3.08, v: at.v - 0.32 * d}, 0.95, 0, 0, c, 1.5); more(wet, {u: at.u * 0.7, y: -0.03, v: at.v - 2.3 * d}, [4.6, 1, 5.4], 0, 0, c, 0.62) }
    side(1, s, f); side(-1, s, f); for (const g of folk.go) if (g) g.needsUpdate = true
    more(feet, {u: s.me.u, y: 0.014, v: s.me.v}, 0.95); more(feet, {u: s.him.u, y: 0.014, v: f.cast.find(q => q.who === 'opposite')?.at.v ?? s.him.v}, 0.95)
    thrown.visible = s.fly !== null; if (s.fly !== null) { const k = s.fly; thrown.position.set(-lerp(2.4, 8, k), 2 + 9 * k * (1 - k) - 1.6 * k, lerp(-10, 13, k)); thrown.rotation.set(k * 14, 0, k * 9) }
    if (f.filmT === undefined && s.phase === 'mine') more(next, {u: 0, y: 0.03, v: s.me.v + SQUARE.stride}, 0.62, 0, 0, s.heat > 0.62 ? o.warn : o.accent, 0.95)
    if (f.filmT === undefined && s.ask === 'step') more(next, {u: 0, y: 0.03, v: s.me.v + SQUARE.stride}, 0.62, 0, 0, o.chalk, 1)
  }
  function gate(s: SquareScene, f: ArenaFrame) {
    const T = f.still ? 0 : f.t, through = s.done && s.end === 'open'
    more(glow, {u: 0, y: 2.1, v: -6.8}, [6.5, 4.6, 1], 0, 0, TOWN.glow, 0.34)
    // the people they will not let through: behind the lens while he works, and in front of it when the film looks from the gate
    const n = through ? 0 : lite ? 26 : 38
    for (let i = 0; i < n; i++) { const w = i % 4, up = s.answer > 0.15 + 0.7 * wob(i) && wait.up[w]?.userData.in, im = (up ? wait.up : wait.step)[w]; if (!im?.userData.in) continue
      const at = {u: (i % 8 - 3.5) * 0.92 + (wob(i + 5) - 0.5) * 0.4, y: up ? 0.06 * Math.abs(Math.sin(T * 6 + i)) : 0, v: 7.4 + Math.floor(i / 8) * 0.95 + 0.4 * wob(i + 9)}, m = more(im, at, 0.93 + 0.1 * wob(i * 3), (wob(i + 2) - 0.5) * 0.4, 0, pick(i * 9 + 1), 0.96)
      if (!up && m >= 0) wait.go[w]?.setX(m, WAIT); more(under, {...at, y: 0.012}, 0.8) }
    for (const g of wait.go) if (g) g.needsUpdate = true
    for (const c of [f.hero, ...f.cast]) more(under, {u: c.at.u, y: 0.014, v: c.at.v}, 0.9)
  }

  /** a scarf from one hand to another: bars of two colours, and it hangs as much as they let it */
  const cloth = (a: L3, b: L3, sag: number, wide: number) => { const len = Math.hypot(b.u - a.u, b.y - a.y, b.v - a.v) / PIECES
    for (let i = 0; i < PIECES; i++) { const k = (i + 0.5) / PIECES, hang = (q: number) => 4 * sag * q * (1 - q), slope = (hang(k + 0.01) - hang(k - 0.01)) / 0.02
      more(bars[i % 2]!, {u: lerp(a.u, b.u, k), y: lerp(a.y, b.y, k) - hang(k), v: lerp(a.v, b.v, k)}, [len * Math.hypot(1, slope / Math.max(0.2, len * PIECES)) * 1.03, wide, 1], Math.atan2(b.v - a.v, b.u - a.u) , -Math.atan2(b.y - a.y - slope, Math.abs(b.u - a.u) || 1e-3) * Math.sign(-(b.u - a.u) || 1)) } }

  return {group: root, need: ask, come: async () => { ask(); await asked },
    draw(f) {
      const s = f.scene as SquareScene; if (s.k !== 'square') return
      N.visible = s.v === 'quiet'; L.visible = !N.visible; clear(...all); mine.visible = theirs.visible = false
      if (N.visible) night(s, f); else gate(s, f)
      sent(...all)
    },
    hold(f, grip) {
      const s = f.scene; if (s.k !== 'square') return
      const hand = (who: string, side: 'l' | 'r' | 'h'): Hand => { if (!grip(who, side, palm, axis)) return {u: 0, y: 0, v: 0, on: false}; root.updateWorldMatrix(true, false); root.worldToLocal(palm); return {u: -palm.x, y: palm.y, v: palm.z, on: true} }
      if (s.v === 'quiet') {
        // (far off he is a body without hands: then the hat stands where his head is)
        const wear = (m: THREE.Mesh, who: string, head: boolean, turn: number) => { const at = who === 'hero' ? f.hero.at : f.cast.find(c => c.who === who)?.at, got = hand(who, head ? 'h' : 'l'), p = got.on || !head || !at ? got : {u: at.u, y: 1.79, v: at.v, on: true}; m.visible = p.on && !!m.userData.in; if (!p.on) return; m.position.set(-p.u, p.y + (head ? 0 : 0.02), p.v); /* off his head it is empty wool: it hangs flat from the hand by its brim (round, it was a ball he carried, 26.12.2026) */ m.rotation.set(head ? 0.06 : 2.95, turn, 0, 'YXZ'); if (head) m.scale.setScalar(1.12); else m.scale.set(0.92, 0.95, 0.42) }
        wear(mine, 'hero', s.hat, f.hero.face); wear(theirs, 'opposite', s.hisHat, f.cast.find(c => c.who === 'opposite')?.face ?? Math.PI)
        // the ring is on the hand that speaks: his, until it has been answered
        if (f.filmT === undefined && (s.ask === 'palm' || s.ask === 'coat') && s.palm === null) { const p = hand('opposite', s.ask === 'palm' ? 'r' : 'l'); if (p.on) more(open, p, 0.5, 0, 0, o.chalk, 1) }
        if (f.filmT === undefined && s.palm !== null) { const p = hand('hero', 'r'); if (p.on) close(open, more(open, p, 0.5, 0, 0, o.accent, 1), 1 - 0.8 * s.palm) }
        sent(open); return
      }
      if (s.done && s.end === 'open') { for (let i = 0; i < 4; i++) more(bars[i % 2]!, {u: 0.02, y: 0.4 - i * 0.1, v: -1.725}, [0.17, 0.1, 1])
        // and the rest of it lies on the stone, or it is a strip stuck to the edge (26.12.2026)
        for (let i = 0; i < 4; i++) more(bars[(i + 1) % 2]!, {u: 0.02, y: 0.449, v: -1.775 - i * 0.1}, [0.17, 0.104, 1], 0, 0, undefined, 1, -Math.PI / 2); sent(...bars); return }
      const who = ['hero', 'teen:0', 'teen:1', 'teen:2'], wide = (k: number) => lerp(0.13, 0.17, Math.min(1, k))
      for (let i = 0; i < 3; i++) { const a = hand(who[i]!, 'l'), b = hand(who[i + 1]!, 'r'); if (!a.on || !b.on) continue; const k = s.low[i]!, m = s.low[i + 1]!, soft = Math.min(1, (k + m) / 2); cloth(a, b, k > 1 || m > 1 ? 0.05 : 0.004 + 0.15 * soft, wide(soft)) }
      // the two ends nobody holds hang from the outer hands
      for (const [w, side] of [['hero', 'r'], ['teen:2', 'l']] as const) { const p = hand(w, side); if (p.on) for (let i = 0; i < 4; i++) more(bars[i % 2]!, {u: p.u, y: p.y - 0.05 - i * 0.1, v: p.v}, [0.13, 0.1, 1]) }
      if (f.filmT === undefined && s.phase === 'arm') { const i = s.low.findIndex((l, j) => j < 3 && (l < 1 || s.low[j + 1]! < 1)); if (i >= 0) { const p = hand(who[i]!, 'l'); if (p.on) more(open, {u: ROW.u(i) - 0.54, y: 0.78, v: p.v + 0.12}, 0.2, 0, 0, o.accent, 1) } }
      sent(...bars, open)
    }}
}
