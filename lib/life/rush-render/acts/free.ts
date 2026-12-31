/**
 * LIFE · the acts in the street — IS THIS FREE? drawn (`lib/life/hood/acts3d/free.ts`). One long bench on the lowest step of
 * an old stand, and on it what the whole game is about: a scarf that lies there and keeps a place. Behind it the steps go up,
 * and with everybody who has asked there are more people on them. A ring lies on the wood that a hand points at. No new light.
 */
import * as THREE from 'three'
import {AT, PLANK, topOf, type FreeScene} from '@/lib/life/hood/acts3d/free'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {GAIN, TOWN, toned, type Finish} from './film'
import {WAIT} from './set'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }, ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const c3 = new THREE.Color(), palm = new THREE.Vector3(), way = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3()
/** the stand behind them: its first step, how deep and how high each is, and how many */
const STEPS = {v: 1.35, run: 0.82, rise: 0.36, n: 5} as const
const COATS = ['#4a525b', '#5f656b', '#6b5f58', '#3f474f', '#77736d', '#525a5c', '#5b4f55'] as const
/** the scarf where it lies: how long, how deep, and its bars */
const LONG = 0.4, DEEP = 0.17, BARS = 6

export function drawFree(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, shades, cues, close, crowd, dress} = bench, G = group('acts3d-free')
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.day[as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as), as)
  const rod = (r: number, h: number, u: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.CylinderGeometry(r, r, h, 12).translate(-u, y, v), say(paint, as), as)

  /* ─── the stand ─── */
  film.ground('concrete', G, {hour: 'day'})
  const back = STEPS.v + STEPS.run * STEPS.n, top = STEPS.rise * STEPS.n
  mk(built(...Array.from({length: STEPS.n}, (_, i) => box(16, STEPS.rise, back - STEPS.v - i * STEPS.run, 0, STEPS.rise * (i + 0.5), (back + STEPS.v + i * STEPS.run) / 2, i % 2 ? '#a7a298' : TOWN.concrete, 'concrete')), ...Array.from({length: STEPS.n}, (_, i) => box(16, 0.014, 0.07, 0, STEPS.rise * (i + 1) + 0.004, STEPS.v + i * STEPS.run + 0.05, TOWN.line, 'line')),
    box(16, 1.15, 0.2, 0, top + 0.57, back + 0.1, TOWN.plaster, 'plaster'), box(16.1, 0.08, 0.28, 0, top + 1.18, back + 0.1, TOWN.concrete, 'concrete')), film.stone, 'stand', G)
  mk(built(box(16, 0.26, 0.02, 0, top + 0.72, back - 0.012, o.strong, 'club')), film.paint, 'band', G)
  // the bench: two boards on iron feet, worn where people sit; it goes on out of the picture on the side everybody moves up to
  const iron = '#5d666d', bench1 = (g: number) => { const end = AT.end * g, far = -4.3, w = end - far, m = (end + far) / 2, feet: number[] = []; for (let u = end - 0.16; u > far; u -= 1.15) feet.push(u)
    return built(...[-1, 1].map(k => box(w, PLANK.thick, PLANK.v - 0.012, m, PLANK.y - PLANK.thick / 2, k * (PLANK.v / 2 + 0.003), k < 0 ? '#84624a' : TOWN.wood, 'wood')), ...feet.flatMap(u => [box(0.05, PLANK.y - PLANK.thick, 0.05, u, (PLANK.y - PLANK.thick) / 2, -0.13, iron, 'steel'), box(0.05, PLANK.y - PLANK.thick, 0.05, u, (PLANK.y - PLANK.thick) / 2, 0.13, iron, 'steel'), box(0.07, 0.03, 0.4, u, PLANK.y - PLANK.thick - 0.015, 0, iron, 'steel')]),
      // the rail at the end of it, by which one can stand for forty years
      rod(0.021, 0.86, end, 0.43, 0.15, iron, 'steel'), rod(0.021, 0.86, end, 0.43, 0.95, iron, 'steel'), part(new THREE.CapsuleGeometry(0.021, 0.8, 4, 12).rotateX(Math.PI / 2).translate(-end, 0.86, 0.55), say(iron, 'steel'), 'steel')) }
  const benches = [1, 1.18].map((g, i) => mk(bench1(g), film.paint, `bench-${i}`, G))
  const board = mk(built(box(0.36, 1, 0.24, 0, 0.5, 0, '#6d5341', 'wood'), box(0.37, 0.12, 0.25, 0, 0.94, 0, '#7d614c', 'wood')), film.paint, 'foot-board', G)

  /* ─── what keeps the place ─── */
  // knitted: every bar a little thicker in its middle, and the lower half of it folded under
  const knit = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d, 2, 1, 6), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.5 * Math.cos((p.getZ(i) / d) * Math.PI)) + (p.getY(i) > 0 ? 0.003 * Math.cos((p.getZ(i) / d) * Math.PI * 7) : 0)); g.computeVertexNormals(); return g }
  const fold = (y: number, turn: number, first: number, shift: number) => Array.from({length: BARS}, (_, i) => part(knit(LONG / BARS + 0.001, 0.018, DEEP).translate((i + 0.5) * (LONG / BARS) - LONG / 2 + shift, y, 0).rotateY(turn), (i + first) % 2 ? o.cB : o.cA, 'cloth'))
  // one end of it hangs over the front of the bench, with its fringe
  const tail = Array.from({length: 3}, (_, i) => part(knit(DEEP * 0.92, 0.07, 0.017).rotateZ(0.03).translate(0.1, -0.03 - i * 0.068, -PLANK.v - 0.012), i % 2 ? o.cB : o.cA, 'cloth')), fringe = Array.from({length: 7}, (_, i) => part(new THREE.BoxGeometry(0.009, 0.05, 0.007).translate(0.1 - 0.066 + i * 0.022, -0.225 - 0.006 * wob(i), -PLANK.v - 0.012), i % 2 ? o.cA : o.cB, 'cloth')), over = part(knit(DEEP * 0.92, 0.017, 0.15).translate(0.1, 0.012, -PLANK.v + 0.06), o.cB, 'cloth')
  const scarf = mk(built(...fold(0.012, 0.05, 0, 0), ...fold(0.032, -0.07, 1, 0.012), over, ...tail, ...fringe), film.paint, 'scarf', G)
  const worn = inst(built(part(knit(1, 1, 1), '#ffffff', 'cloth')), film.paint, 26, 'scarf-worn', G, true)
  // in her place there is a cushion under it, and a flask
  const hers = new THREE.Group(); hers.name = 'her-things'; G.add(hers)
  mk(built(part(new THREE.CapsuleGeometry(0.03, 0.3, 5, 14).rotateZ(Math.PI / 2).scale(1.05, 0.72, 5.4).translate(0, 0.021, 0), say('#69757f', 'cloth'), 'cloth'), rod(0.041, 0.2, 0.235, 0.1, 0.12, '#6f8a86', 'steel'), rod(0.034, 0.055, 0.235, 0.228, 0.12, '#c9ccd0', 'steel'), rod(0.043, 0.012, 0.235, 0.2, 0.12, '#c9ccd0', 'steel')), film.paint, 'cushion', hers)

  /* ─── the hand's place, the people, the stick ─── */
  const mSoft = film.guide({map: o.soft, color: o.chalk}), soft = mk(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mSoft, 'asked', G); soft.castShadow = false; soft.renderOrder = 3
  const ring = cues(1, G, 'asked-ring', {flat: true}), feet = shades(5, G, 'feet'), N = lite ? 12 : 18, folk = crowd(G, N, {step: true}), under = shades(N, G, 'folk-feet')
  const stick = mk(built(part(new THREE.CylinderGeometry(0.011, 0.009, 1, 10).translate(0, -0.5, 0), say('#5a4334', 'wood'), 'wood')), film.paint, 'stick', G), crook = mk(built(part(new THREE.TorusGeometry(0.045, 0.011, 8, 16, Math.PI).translate(0.045, 0, 0), say('#5a4334', 'wood'), 'wood')), film.paint, 'crook', G)
  /** who stands where on the steps, and after how many have asked he is there */
  const FOLK = Array.from({length: N}, (_, i) => { const row = i % 4, n = Math.floor(i / 4), of = Math.ceil(N / 4); return {at: {u: (n + 0.5 + (wob(i + 3) - 0.5) * 0.5 + (row % 2) * 0.4) * (6.4 / of) - 3.4, y: STEPS.rise * (row + 1), v: STEPS.v + STEPS.run * (row + 0.5)} as L3, face: Math.PI + (wob(i + 9) - 0.5) * 0.7, from: 0.05 + 0.9 * wob(i * 3 + 1), coat: i % 5 === 2 ? o.strong : COATS.filter(c => !o.banned(c))[i % 6] ?? '#5f656b', size: 0.95 + 0.08 * wob(i + 5)} })
  const pieces = [ring, feet, under, ...folk.step]

  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return; asked = Promise.resolve(dress(folk)).catch(() => { setTimeout(() => { asked = null }, 5000) }) }

  function draw(f: ArenaFrame): void {
    const s = f.scene as FreeScene; if (s.k !== 'free') return; const {g} = s, kept = AT.kept * g; clear(...pieces); worn.count = 0
    benches.forEach((b, i) => { b.visible = (g > 1) === (i === 1) })
    const him = s.way === 'gave' && s.pt > 0.4, slid = s.way === 'onit' ? ease((s.pt - 0.9) / 0.7) : 0
    // the board his feet are on: his heel sends it under the bench when he gets up
    board.visible = s.rise > 0; board.scale.set(1, Math.max(0.02, s.rise - 0.004), 1); board.position.set(-(AT.me * g + (kept - AT.me * g) * slid), 0, him ? -0.36 + 0.42 * ease((s.pt - 0.4) / 0.35) : -0.36)
    hers.visible = s.v === 'hers'; hers.position.set(-kept, PLANK.y, 0); scarf.visible = s.scarf !== 'neck'; scarf.position.set(-kept, topOf(s.v) - 0.045, 0); scarf.scale.y = s.press ? 0.6 : 1
    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: 0.012, v: a.at.v - (a.pose.sit ? 0.3 : 0)}, a.pose.sit ? 0.62 : 0.72)
    FOLK.forEach((q, i) => { if (q.from > s.fill && s.phase === 'ask') return; const w = i % 4, im = folk.step[w]; if (!im?.userData.in) return; more(under, {...q.at, y: q.at.y + 0.014}, 0.7); const n = more(im, q.at, q.size, q.face + Math.PI, 0, q.coat, 0.95); if (n >= 0) folk.go[w]?.setX(n, WAIT) })
    for (const w of folk.go) if (w) w.needsUpdate = true
    const lit = f.filmT === undefined || f.filmT === null ? s.lit.k : 0, near = Math.max(0, 1 - Math.abs(s.lit.u - kept) / 0.3), y = PLANK.y + 0.008 + near * (topOf(s.v) - PLANK.y)
    soft.visible = lit > 0.02; soft.position.set(-s.lit.u, y, -0.01); soft.scale.set(0.62, 1, 0.52); mSoft.opacity = 0.34 * lit
    if (lit > 0.02) close(ring, more(ring, {u: s.lit.u, y: y + 0.006, v: -0.02}, 0.5, 0, 0, o.chalk, lit), 1)
    stick.visible = crook.visible = false; sent(...pieces, worn)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as FreeScene; if (s.k !== 'free') return
      const at = (who: string, side: 'l' | 'r' | 'n', or?: L3 | null): L3 | null => { if (!grip(who, side, palm, way)) return or ?? null; G.updateWorldMatrix(true, false); G.worldToLocal(palm); return {u: -palm.x, y: palm.y, v: palm.z} }
      if (s.stick) { const old = f.cast.find(c => c.who === 'man:6'), sits = s.stick === 'sit', h = old && at('man:6', sits ? 'r' : 'l', sits ? old.pose.reachR : old.pose.reachL)
        if (h) { const len = Math.max(0.2, h.y + 0.02), lean = sits ? 0.02 : 0.04; stick.visible = crook.visible = true; stick.position.set(-h.u, h.y + 0.02, h.v); d3.set(-lean, len, lean * 0.6).normalize(); stick.quaternion.setFromUnitVectors(UP, d3); stick.scale.set(1, len / Math.max(0.5, d3.y), 1); crook.position.copy(stick.position); crook.rotation.set(0, sits ? 1.2 : 0.4, 0) } }
      worn.count = 0
      if (s.scarf === 'neck') { const me = f.hero.at, n = at('hero', 'n', {u: me.u, y: me.y + 0.8 * s.g, v: me.v}), r = at('hero', 'r', f.hero.pose.reachR), l = at('hero', 'l', f.hero.pose.reachL), k = s.g > 1 ? 1.2 : 1
        if (n) { // loose: a wide bow behind his neck and down over his chest, an end in each hand
          const wide = 0.115 * k, bow = Array.from({length: 7}, (_, i) => { const a = (i / 6) * Math.PI; return {u: n.u - Math.cos(a) * wide, y: n.y - 0.035 + 0.02 * Math.sin(a), v: n.v + Math.sin(a) * 0.075 * k} }), R = r ?? {u: n.u - 0.1, y: n.y - 0.24, v: n.v - 0.15}, L = l ?? {u: n.u + 0.1, y: n.y - 0.24, v: n.v - 0.15}
          const down = (a: L3, b: L3): L3[] => [a, {u: a.u, y: a.y - 0.005, v: a.v - 0.06 * k}, {u: a.u, y: a.y - 0.05, v: a.v - 0.12 * k}, {u: b.u, y: b.y, v: b.v + 0.016}, {u: b.u * 1.01 - me.u * 0.01, y: b.y - 0.13, v: b.v + 0.004}], path = [...down(bow[0]!, R).reverse(), ...bow.slice(1, -1), ...down(bow[6]!, L)]
          // one length of cloth, cut into bars of one size
          const line: L3[] = [path[0]!]; let left = 0.062 * k; for (let i = 1; i < path.length; i++) { let a = path[i - 1]!; const b = path[i]!; for (;;) { const d = Math.hypot(b.u - a.u, b.y - a.y, b.v - a.v); if (d < left) { left -= d; break } const q = left / d; a = {u: a.u + (b.u - a.u) * q, y: a.y + (b.y - a.y) * q, v: a.v + (b.v - a.v) * q}; line.push(a); left = 0.062 * k } }
          line.slice(0, 27).forEach((b, i) => { const a = line[i - 1]; if (!a) return; const du = b.u - a.u, dy = b.y - a.y, dv = b.v - a.v, len = Math.hypot(du, dy, dv), down = Math.abs(du) < 0.5 * len
            // down his chest its breadth is across him and it follows the slope to his hand; behind his neck it lies on edge
            more(worn, {u: (a.u + b.u) / 2, y: (a.y + b.y) / 2, v: (a.v + b.v) / 2}, down ? [0.058 * k, len * 1.08, 0.018] : [len * 1.2, 0.055 * k, 0.026], down ? 0 : Math.atan2(dv, du), 0, i % 2 ? o.cB : o.cA, 1, down ? Math.atan2(dv, dy) : 0) }) } }
      sent(worn)
    }}
}
