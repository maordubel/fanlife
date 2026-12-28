/**
 * LIFE · the acts in the street — THE YARD'S THREE (mini-games wave 7): one touch against the bricks, bottle caps up to the
 * wall, the give and go between the jackets (`lib/life/hood/acts3d/{rally,caps,moves}.ts`). Built on the ultras' bench: the
 * schoolyard is one mesh from Blender, stood wherever a game wants its wall. No new light: after dark each wall has one warm
 * lamp of its own, painted (`lampAt`), and the game is played inside what it lays on the bricks and on the ground.
 */
import * as THREE from 'three'
import type {ArenaFrame, CapsScene, L3, MovesScene, RallyScene} from '@/lib/life/hood/acts3d/types'
import {CAPS} from '@/lib/life/hood/acts3d/caps'
import {MOVES} from '@/lib/life/hood/acts3d/moves'
import {RALLY} from '@/lib/life/hood/acts3d/rally'
import type {SetId} from './set'
import type {Bench} from './ultras'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type YardKind = 'rally' | 'caps' | 'moves'
export const isYard = (k: string): k is YardKind => k === 'rally' || k === 'caps' || k === 'moves'
export type Yard = {groups: Record<YardKind, THREE.Group>; need(k: YardKind): void; come(k: YardKind): Promise<unknown>; draw(f: ArenaFrame): void; /** the plain wall of a game whose set has not come; null once it has */ plain(k: YardKind): {v: number; w: number; h: number} | null}

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const DAY = {track: 2.1, worn: 1.75, pave: 1.75, plaster: 1.3, paper: 1.25, brick: 1.4, concrete: 1.3, line: 1.35, club: 1.4, steel: 1.3, leaf: 1.35, wood: 1.3, awning: 1.3, pane: 1.9, glow: 2.2}
/** where the yard's wall stands behind the jackets */
const BEHIND = 2.3

export function createYard(o: {
  keep: Keep; lite: boolean; bench: Bench; ball: THREE.Mesh; cA: string; cB: string; accent: string; chalk: string; dark: string; paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; blob: THREE.Texture; ring: THREE.Texture; soft: THREE.Texture
}): Yard {
  const {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, gBox, gPlane, gFlat, TOWN} = o.bench
  const groups = {rally: group('acts3d-rally'), caps: group('acts3d-caps'), moves: group('acts3d-moves')}
  const round = o.basic({color: o.dark, transparent: false}); round.depthWrite = true; const rounds = Object.values(groups).map(g => { const m = mk(gFlat, round, 'round', g); m.position.set(0, -0.3, 8); m.scale.set(140, 1, 140); return m })
  const PAINT = {...TOWN, track: '#85807d', worn: '#78736f', pane: '#5b6d82', leaf: '#3f5a3c', bark: '#5b4a3a', cloth: '#6b7f8c', paper: '#c9bfae'}
  // chalk on the ground and on the bricks: short strokes, never one clean line
  const chalkMat = o.basic({color: '#ffffff', side: THREE.DoubleSide}), strokes = (n: number, parent: THREE.Object3D, name: string) => inst(gFlat, chalkMat, n, name, parent, true), onWall = (n: number, parent: THREE.Object3D, name: string) => inst(gPlane, chalkMat, n, name, parent, true)
  const rolling = (parent: THREE.Object3D) => { const m = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', parent), tail = inst(gPlane, o.basic({map: o.soft, color: '#ffffff', side: THREE.DoubleSide}), 10, 'ball-tail', parent, true); let was: L3 = {u: 0, y: 0, v: 0}; const past: L3[] = []
    return {to(p: L3, size: number, still: boolean) { const du = p.u - was.u, dv = p.v - was.v, d = Math.hypot(du, dv); was = {...p}; m.geometry = o.ball.geometry; m.material = o.ball.material; m.position.set(-p.u, p.y, p.v); m.scale.setScalar(size); if (d < 2) { m.rotation.x += (dv / 0.11) * 0.7; m.rotation.z += (du / 0.11) * 0.7 }
      past.push({...p}); if (past.length > 9) past.shift(); clear(tail); if (!still) past.slice(0, -1).forEach((q, i) => { const n = past[i + 1]!; if (Math.hypot(n.u - q.u, n.v - q.v) > 0.05) more(tail, q, 0.1 + 0.018 * i, 0, 0, o.chalk, 0.05 * i) }); sent(tail) }} }

  // the lamp on the wall: an arm, a tin shade, what it lays on the bricks and before them. The light only adds, so by day it is out
  const lampAt = (parent: THREE.Object3D, w: {v: number; y: number; /** how far out over the ground it reaches, and how strong there */ out: number; k: number; lift: number}) => {
    const lamp = mk(built(part(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateX(Math.PI / 2).translate(0, 0.1, -0.25), TOWN.dark!), part(new THREE.CylinderGeometry(0.05, 0.2, 0.15, 18, 1, true).translate(0, 0.02, -0.5), '#4d5f5a'), part(new THREE.SphereGeometry(0.055, 12, 8).translate(0, -0.03, -0.5), '#fff0d2')), o.paint, 'wall-lamp', parent); lamp.position.set(0, w.y, w.v)
    const lit = glows(2, parent, 'wall-lamp-light'), laid = pools(1, parent, 'wall-lamp-pool')
    more(lit, {u: 0, y: w.y - 0.03, v: w.v - 0.56}, 0.6, 0, 0, TOWN.lamp, 0.6); more(lit, {u: 0, y: w.y * 0.62, v: w.v - 0.02}, [6.4, w.y * 1.5, 1], 0, 0, TOWN.lamp, 0.13); more(laid, {u: 0, y: w.lift, v: w.v - w.out * 0.46}, [7.2, 1, w.out], 0, 0, TOWN.lamp, w.k); sent(lit, laid)
  }
  lampAt(groups.rally, {v: RALLY.wallV, y: 2.98, out: RALLY.wallV - RALLY.feetV + 4, k: 0.26, lift: 0.019}); lampAt(groups.caps, {v: CAPS.wallV, y: 2.44, out: 4.6, k: 0.28, lift: 0.009}); lampAt(groups.moves, {v: MOVES.goalV + BEHIND, y: 2.98, out: 15, k: 0.2, lift: 0.019})

  /* ─── ONE TOUCH ─── */
  const R = groups.rally, court = mk(gBox, o.stone, 'yard', R), rBall = rolling(R), rFeet = pools(4, R, 'feet', o.blob, false), rings = pools(4, R, 'ball-ring', o.ring, false), marks = onWall(40, R, 'chalk'), thud = inst(gPlane, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), 2, 'thud', R, true), fill = inst(gPlane, o.basic({map: o.soft, color: '#ffffff', side: THREE.DoubleSide}), 2, 'square', R, true)
  court.receiveShadow = true; court.position.z = RALLY.wallV
  const wallAt = (u: number, y: number, lift = 0.03): L3 => ({u, y, v: RALLY.wallV - lift})
  function drawRally(s: RallyScene, f: ArenaFrame) {
    clear(rFeet, rings, marks, thud, fill); court.visible = !!court.userData.in
    rBall.to(s.ball, 1.12, f.still); more(rFeet, {u: s.ball.u, y: 0.022, v: s.ball.v}, 0.42 - 0.12 * Math.min(1, s.ball.y)); for (const a of [f.hero, ...f.cast]) more(rFeet, {...a.at, y: 0.02}, 0.95)
    // where it comes down: a ring that closes on the foot. His own is in the house's colour
    if (s.due) { const v = RALLY.feetV + 0.42, k = s.due.k; more(rings, {u: s.due.u, y: 0.03, v}, 0.5 + 1.5 * k, 0, 0, s.due.mine ? o.accent : o.chalk, s.due.mine ? 0.55 + 0.45 * (1 - k) : 0.35); if (s.due.mine) more(rings, {u: s.due.u, y: 0.032, v}, 0.52 + (s.due.now && !f.still ? 0.05 * Math.sin(f.t * 16) : 0), 0, 0, s.due.now ? o.accent : o.chalk, s.due.now ? 1 : 0.5) }
    // the square: four strokes that cross at the corners, lit from inside
    const q = s.square, h = RALLY.half, near = 1 + 0.35 * q.pop; more(fill, wallAt(q.u, q.y, 0.035), h * 3.1 * near, Math.PI, 0, o.accent, f.still ? 0.5 : 0.42 + 0.14 * Math.sin(f.t * 4) + q.pop)
    for (const d of [-1, 1]) { more(marks, wallAt(q.u + d * h, q.y), [0.055, 2 * h + 0.14, 1], Math.PI, 0.02 * d, o.chalk, 1.25); more(marks, wallAt(q.u, q.y + d * h), [2 * h + 0.16, 0.055, 1], Math.PI, -0.025 * d, o.chalk, 1.25) }
    // how many each has, on the bricks: his in the club's colour, the friend's in chalk; the fifth goes across
    s.tally.forEach((n, w) => { for (let i = 0; i < Math.min(n, 5); i++) { const u0 = w ? 1.5 : -2.5; if (i < 4) more(marks, wallAt(u0 + i * 0.24, 2.55), [0.06, 0.5, 1], Math.PI, 0.08 * (wob(i + w * 7) - 0.5), w ? o.chalk : o.accent, 1.2); else more(marks, wallAt(u0 + 0.36, 2.55, 0.04), [1.05, 0.06, 1], Math.PI, 0.32, w ? o.chalk : o.accent, 1.2) } more(marks, wallAt(w ? 1.86 : -2.14, 2.2), [0.95, 0.03, 1], Math.PI, 0.01, w ? o.chalk : o.accent, 0.8) })
    if (s.thud && s.thud.k > 0) more(thud, wallAt(s.thud.u, s.thud.y, 0.045), 0.35 + 0.9 * (1 - s.thud.k), Math.PI, 0, o.chalk, s.thud.k)
    sent(rFeet, rings, marks, thud, fill)
  }

  /* ─── NEAREST THE WALL ─── */
  const C = groups.caps, corner = mk(gBox, o.stone, 'corner', C), cFeet = pools(16, C, 'feet', o.blob, false), dashes = strokes(24, C, 'aim'), round2 = pools(4, C, 'nearest', o.ring, false), wet = pools(3, C, 'wet', o.soft, false)
  corner.receiveShadow = true
  // a bottle cap: its crimped skirt, its lip, the round on top with a star somebody scratched in it
  const crimp = (() => { const N = 42, g = new THREE.CylinderGeometry(0.056, CAPS.r, 0.03, N, 1, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = i % (N + 1) % 2 ? 1 : 0.9; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k) } g.computeVertexNormals(); return g })()
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.015 : 0.036, a = (i * Math.PI) / 5; if (i) star.lineTo(Math.sin(a) * r, Math.cos(a) * r); else star.moveTo(0, r) }
  const cap = built(part(crimp.clone(), '#b9b9b9'), part(new THREE.CylinderGeometry(0.056, 0.056, 0.003, 28).translate(0, 0.0155, 0), '#ffffff'), part(new THREE.RingGeometry(0.044, 0.05, 28).rotateX(-Math.PI / 2).translate(0, 0.0178, 0), '#cfcfcf'), part(new THREE.ShapeGeometry(star).rotateX(-Math.PI / 2).translate(0, 0.0182, 0), '#d6d6d6')); crimp.dispose()
  const caps = inst(cap, o.paint, 14, 'caps', C, true); caps.castShadow = true
  const grit = inst(built(...Array.from({length: 90}, (_, i) => { const a = wob(i) * 6.28, r = Math.sqrt(wob(i + 40)) * 0.98; return part(new THREE.IcosahedronGeometry(0.008 + 0.012 * wob(i + 9), 0).translate(Math.cos(a) * r, 0.004, Math.sin(a) * r), i % 3 ? '#a49b8e' : '#8b857c') })), o.paint, 2, 'grit', C)
  function drawCaps(s: CapsScene, f: ArenaFrame) {
    clear(cFeet, dashes, round2, wet, caps, grit); corner.visible = !!corner.userData.in
    const mine = o.cA, his = '#cfc8b8', put = (u: number, v: number, m: boolean, yaw = 0, k = 1.35) => { more(cFeet, {u, y: 0.008, v: v - 0.012}, 0.26); more(caps, {u, y: 0.02, v}, 1.18, yaw, 0, m ? mine : his, k) }
    for (const p of s.patches) if (p.k === 'wet') { more(wet, {u: p.u, y: 0.006, v: p.v}, p.r * 2.6, 0, 0, '#2b3440', 1); more(wet, {u: p.u + 0.05, y: 0.007, v: p.v + 0.04}, p.r * 1.5, 0, 0, '#5f7284', 0.5) } else more(grit, {u: p.u, y: 0.004, v: p.v}, p.r, p.u * 9)
    for (const c of s.caps) if (!c.out) put(c.u, c.v, c.mine, c.yaw, c.counts ? 1.7 : 1.35)
    if (s.ready) put(s.ready.u, s.ready.v, s.ready.mine)
    // what each has left lies beside his knee
    s.left.forEach((n, w) => { const rest = n - (s.ready && s.ready.mine === !w ? 1 : 0); for (let i = 0; i < rest; i++) put((w ? 0.36 : -0.3) + (w ? 0.17 : -0.17) * i, 0.3 + 0.03 * i, !w, i) })
    if (s.line) { const {from, a, len} = s.line, n = Math.max(2, Math.round(len / 0.13)); for (let i = 0; i < n; i++) { const d = 0.12 + i * 0.13; more(dashes, {u: from.u + Math.sin(a) * d, y: 0.012, v: from.v + Math.cos(a) * d}, [0.022 + 0.004 * (i === n - 1 ? 3 : 0), 1, 0.075], -a, 0, i === n - 1 ? o.accent : o.chalk, 1.2) } }
    // whoever is nearest now; and when they lean in to look, how near
    if (s.best) { const b = s.best; more(round2, {u: b.u, y: 0.011, v: b.v}, 0.27 + (f.still ? 0 : 0.015 * Math.sin(f.t * 5)), 0, 0, b.mine ? o.accent : o.chalk, s.look ? 1 : 0.7); if (s.look && b.gap > 0.01) for (const d of [-1, 1]) more(dashes, {u: b.u + d * 0.05, y: 0.013, v: b.v + CAPS.r + b.gap / 2}, [0.012, 1, b.gap], 0, 0, b.mine ? o.accent : o.chalk, 1.2) }
    sent(cFeet, dashes, round2, wet, caps, grit)
  }

  /* ─── GIVE AND GO ─── */
  const M = groups.moves, yard = mk(gBox, o.stone, 'yard', M), mBall = rolling(M), mFeet = pools(9, M, 'feet', o.blob, false), way = strokes(40, M, 'pass'), spots = pools(5, M, 'run', o.ring, false), posts = inst(gBox, o.paint, 2, 'jackets', M), mouth = strokes(14, M, 'goal-line'), hit = inst(gPlane, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), 2, 'goal', M, true)
  yard.receiveShadow = true; posts.castShadow = true
  function drawMoves(s: MovesScene, f: ArenaFrame) {
    clear(mFeet, way, spots, posts, mouth, hit); yard.visible = !s.court && !!yard.userData.in; yard.position.z = s.goalV + BEHIND
    mBall.to(s.ball, 1.12, f.still); more(mFeet, {u: s.ball.u, y: 0.022, v: s.ball.v}, 0.42 - 0.12 * Math.min(1, s.ball.y)); for (const a of [f.hero, ...f.cast]) more(mFeet, {...a.at, y: 0.02}, 0.95)
    if (!s.court) for (const d of [-1, 1]) if (posts.userData.in) more(posts, {u: d * s.postU, y: 0, v: s.goalV}, 1.15, 0.35 * d); else more(mFeet, {u: d * s.postU, y: 0.021, v: s.goalV}, 0.8)
    if (!s.court) for (let i = 0; i < 12; i++) more(mouth, {u: -s.postU + 0.35 + (i * (2 * s.postU - 0.7)) / 11, y: 0.024, v: s.goalV + 0.02 * wob(i)}, [0.17, 1, 0.05], 0.05 * (wob(i + 3) - 0.5), 0, o.chalk, 1)
    // what the finger is drawing: the ball goes over these very marks
    s.path.forEach((p, i, all) => { if (!i) return; const q = all[i - 1]!, du = p.u - q.u, dv = p.v - q.v, L = Math.hypot(du, dv); if (L < 0.02) return; const last = i === all.length - 1; more(way, {u: (p.u + q.u) / 2, y: 0.03 + Math.max(0, p.y - 0.4), v: (p.v + q.v) / 2}, [last ? 0.2 : 0.095, 1, L * 0.72], -Math.atan2(du, dv), 0, i % 2 ? o.accent : o.chalk, 1.15) })
    if (s.spot) { more(spots, {u: s.spot.u, y: 0.03, v: s.spot.v}, 1.15 + (f.still ? 0 : 0.08 * Math.sin(f.t * 5)), 0, 0, o.accent, 0.95) }
    // the ball is his: how long it stays so
    if (s.mine) { const k = Math.max(0, s.left); more(spots, {u: s.ball.u, y: 0.028, v: s.ball.v}, 0.5 + 0.45 * k, 0, 0, k < 0.35 ? o.accent : o.chalk, 0.9) }
    if (s.net && s.net.k > 0) more(hit, {u: s.net.u, y: s.net.y, v: s.goalV + 0.3}, 0.5 + 1.5 * (1 - s.net.k), Math.PI, 0, o.accent, s.net.k)
    sent(mFeet, way, spots, posts, mouth, hit)
  }

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<YardKind, Promise<unknown>>(), id = (x: SetId) => x
  const LOAD: Record<YardKind, () => Promise<unknown>[]> = {
    rally: () => [piece(id('yard'), court, PAINT, DAY)],
    caps: () => [piece(id('corner'), corner, PAINT, {...DAY, dark: 1.2})],
    moves: () => [piece(id('yard'), yard, PAINT, DAY), piece(id('jackets'), posts, {...PAINT, cloth: '#5f7482'}, {club: 1.35, cloth: 1.35, dark: 1.3})],
  }
  const need = (k: YardKind) => { if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }
  /** the set did not come (no signal): the game keeps a plain wall and a floor under their feet until it does */
  const PLAIN: Record<YardKind, {at: THREE.Mesh; v: number; w: number; h: number}> = {rally: {at: court, v: RALLY.wallV, w: 9, h: 3}, caps: {at: corner, v: CAPS.wallV, w: 5, h: 1.4}, moves: {at: yard, v: MOVES.goalV + BEHIND, w: 9, h: 3}}
  const plain = (k: YardKind) => { const p = PLAIN[k], bare = !p.at.userData.in; for (const m of rounds) m.position.y = bare ? -0.01 : -0.3; return bare ? {v: p.v, w: p.w, h: p.h} : null }
  return {groups, need, plain, come: k => { need(k); return asked.get(k) ?? Promise.resolve() }, draw(f) { const s = f.scene; if (s.k === 'rally') drawRally(s, f); else if (s.k === 'caps') drawCaps(s, f); else if (s.k === 'moves') drawMoves(s, f) }}
}
