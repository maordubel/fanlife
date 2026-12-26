/**
 * LIFE · the acts in the street — THE ROLLER (cloth-roll; wave 3, owner 23.12.2026: "spray a sketch, paint it with a roller
 * with your friends, hang it … what you made, with its mistakes, goes up"). His own design lies on the floor of the workshop
 * under the stand, only sketched. The finger leads him; the long roller comes behind him, and where it passes the picture
 * wakes up. Two friends paint from the far end. The roller runs dry (there are pots at the sides), and paint is wet for a
 * while: walk over it and your shoe is on the cloth for ever, unless you roll over it again. Somebody leaves the door open,
 * and the dog comes in. What is bare and what is printed on it stays on the banner over the end (`rollOf`, PAINT_FLAG).
 *
 * The joke every house painter knows is the game: do not paint yourself into the corner.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type L3, type Stars} from './types'
import {PAINT_FLAG} from '../studio'

export const CLOTH_ROLL = 'cloth-roll' as unknown as ActId
/** the cloth on the floor (metres, the banner's own: arena.ts BW × BL) and its cells */
export const CLOTH = {u: 4.8, v0: 0.4, v1: 10.8, cols: 32, rows: 35} as const
export const HALL = {u: 5.9, v0: -1.8, v1: 12.6} as const
/** `drag`: how far behind him the roller goes; `half`: half its sleeve; `load`: cells a full roller covers; `wet`: seconds paint is wet; `step`: a print every … */
export const ROLL = {limitS: 48, walk: 3.5, drag: 1.05, half: 0.62, load: 330, wet: 5.5, step: 0.6, mates: 0.7, dogAt: 13, enough: 0.985, prints: 18} as const
export const POTS = [{u: -5.35, v: 4.2}, {u: 5.35, v: 7.4}] as const
const CELL = {w: (CLOTH.u * 2) / CLOTH.cols, h: (CLOTH.v1 - CLOTH.v0) / CLOTH.rows}, CELLS = CLOTH.cols * CLOTH.rows

export type Print = {u: number; v: number; r: number; k: 'shoe' | 'paw'; side: 1 | -1}
type Walker = {u: number; v: number; r: number; gone: number; side: 1 | -1}
export type ClothS = Act3dState & {kind: 'cloth'; me: Walker; speed: number; aim: {u: number; v: number} | null; roller: {u: number; v: number; r: number}; load: number; dipT: number
  /** when each cell was painted; below zero: bare */
  paint: Float32Array; n: number; mine: number; prints: Print[]; fresh: {u: number; v: number; r: number; half: number}[]; /** dabs so far (the renderer lays the new ones only) */ dabs: number
  mates: (Walker & {lane: number; dir: 1 | -1; from: number})[]; dog: (Walker & {state: 'in' | 'sit' | 'out'; path: number}) | null; dogSeen: boolean; call: ActCall | null; endT: number; next: () => number}

const cellAt = (u: number, v: number): number => { const i = Math.floor((u + CLOTH.u) / CELL.w), j = Math.floor((v - CLOTH.v0) / CELL.h); return i < 0 || j < 0 || i >= CLOTH.cols || j >= CLOTH.rows ? -1 : j * CLOTH.cols + i }
export const onCloth = (u: number, v: number): boolean => cellAt(u, v) >= 0
export const isWet = (s: Pick<ClothS, 'paint' | 't'>, u: number, v: number): boolean => { const c = cellAt(u, v); return c >= 0 && s.paint[c]! >= 0 && s.t - s.paint[c]! < ROLL.wet }
export const covered = (s: Pick<ClothS, 'n'>): number => s.n / CELLS
/** where it stayed white: the middle of the barest square metre and a half */
export function bare(s: Pick<ClothS, 'paint'>): L3 {
  let best = 0, at: L3 = {u: 0, y: 0, v: (CLOTH.v0 + CLOTH.v1) / 2}
  for (let j = 2; j < CLOTH.rows - 2; j += 2) for (let i = 2; i < CLOTH.cols - 2; i += 2) { let n = 0
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (s.paint[(j + y) * CLOTH.cols + i + x]! < 0) n++
    if (n > best) { best = n; at = {u: (i + 0.5) * CELL.w - CLOTH.u, y: 0, v: CLOTH.v0 + (j + 0.5) * CELL.h} } }
  return at
}

export function clothStart(o: {act: ClothS['act']; seed: number; level: number}): ClothS {
  const next = seeded(o.seed)
  return {act: o.act, kind: 'cloth', t: 0, done: false, lv: o.level, limit: ROLL.limitS, assist: false, fx: [], seed: o.seed, me: {u: 0, v: -0.9, r: 0, gone: 0, side: 1}, speed: 0, aim: null, roller: {u: 0, v: -1.7, r: 0}, load: 1, dipT: -9,
    paint: new Float32Array(CELLS).fill(-1), n: 0, mine: 0, prints: [], fresh: [], dabs: 0, dog: null, dogSeen: false, call: null, endT: 0, next,
    // the two of them start at the far corners and come toward him, lane by lane
    mates: [{u: -3.9, v: CLOTH.v1 - 0.5, r: 0, gone: 0, side: 1, lane: 0, dir: 1, from: -1}, {u: 3.9, v: CLOTH.v1 - 0.5, r: 0, gone: 0, side: 1, lane: 0, dir: -1, from: 1}]}
}

/** a sleeve laid down here: the cells under it are painted now, and a print it goes over is gone */
function dab(s: ClothS, u: number, v: number, r: number, half: number, mine: boolean): number {
  const c = Math.cos(r), q = Math.sin(r); let got = 0
  for (let k = -half; k <= half + 0.01; k += CELL.w * 0.5) for (const d of [-0.12, 0.12]) { const i = cellAt(u - k * c - d * q, v - k * q + d * c); if (i < 0) continue; if (s.paint[i]! < 0) { s.n++; got++; if (mine) s.mine++ } s.paint[i] = s.t }
  if (s.prints.length) s.prints = s.prints.filter(p => { const du = p.u - u, dv = p.v - v; return Math.abs(du * c + dv * q) > half + 0.08 || Math.abs(-du * q + dv * c) > 0.3 })
  s.fresh.push({u, v, r, half}); if (s.fresh.length > 160) s.fresh.shift(); s.dabs++
  return got
}
/** a foot on wet paint leaves itself there */
function tread(s: ClothS, w: Walker, k: Print['k'], len: number): boolean {
  w.gone += len; if (w.gone < (k === 'paw' ? 0.34 : ROLL.step)) return false
  w.gone = 0; w.side = w.side === 1 ? -1 : 1
  if (!isWet(s, w.u, w.v) || s.prints.length >= ROLL.prints * 2) return false
  const o = k === 'paw' ? 0.1 : 0.13; s.prints.push({u: w.u + Math.cos(w.r) * o * w.side, v: w.v + Math.sin(w.r) * o * w.side, r: w.r, k, side: w.side}); return true
}
const turn = (from: number, to: number, k: number): number => { const d = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return from + d * k }

export function clothStep(s: ClothS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt
  if (s.endT > 0) { s.endT += dt; s.speed *= 0.8; if (s.endT > 1.1) { s.done = true; ev.push('objective') } return ev }
  // him: he goes where the finger is, and the roller is pulled along behind
  const a = s.aim, d = a ? Math.hypot(a.u - s.me.u, a.v - s.me.v) : 0, want = a && d > 0.25 ? ROLL.walk * clamp(d / 1.1, 0.35, 1) : 0
  s.speed += (want - s.speed) * Math.min(1, dt * 9)
  if (a && d > 0.25) s.me.r = turn(s.me.r, Math.atan2(-(a.u - s.me.u), a.v - s.me.v), Math.min(1, dt * 8))
  if (s.speed > 0.05) {
    const len = s.speed * dt; s.me.u = clamp(s.me.u - Math.sin(s.me.r) * len, -HALL.u, HALL.u); s.me.v = clamp(s.me.v + Math.cos(s.me.r) * len, HALL.v0, HALL.v1)
    if (tread(s, s.me, 'shoe', len)) { ev.push('bounce'); if (s.prints.filter(p => p.k === 'shoe').length === 1) s.call = {key: 'story.act3d.call.shoe', at: s.t, good: false} }
    const du = s.roller.u - s.me.u, dv = s.roller.v - s.me.v, L = Math.hypot(du, dv) || 1; s.roller.u = s.me.u + (du / L) * ROLL.drag; s.roller.v = s.me.v + (dv / L) * ROLL.drag; s.roller.r = Math.atan2(du / L, -dv / L)
    if (s.load > 0) { const got = dab(s, s.roller.u, s.roller.v, s.roller.r, ROLL.half, true); if (got) { s.load = Math.max(0, s.load - got / ROLL.load); if (!s.load) { ev.push('stamp-miss'); s.call = {key: 'story.act3d.call.dry', at: s.t, good: false} } else if (Math.floor(s.t * 5) !== Math.floor((s.t - dt) * 5)) ev.push('roll') } }
    // a pot at the side: he only has to come near it
    if (s.load < 0.86 && POTS.some(p => Math.hypot(p.u - s.me.u, p.v - s.me.v) < 1.15)) { s.load = 1; s.dipT = s.t; ev.push('dip'); burst(s, 'spark', {u: s.me.u, y: 0.4, v: s.me.v}, 6) }
  }
  // the two others: up and down their own side, a lane at a time, and never over what is done
  for (const m of s.mates) {
    const half = 0.5, v = CLOTH.v1 - 0.5 - m.lane * half * 1.9; if (v < CLOTH.v0 + 2.6) { m.r = turn(m.r, Math.PI, dt * 4); continue }
    const to = m.dir > 0 ? (m.from < 0 ? -0.3 : CLOTH.u + 0.6) : m.from < 0 ? -CLOTH.u - 0.6 : 0.3, len = ROLL.mates * dt
    if (Math.abs(m.v - v) > 0.06) { m.v += Math.sign(v - m.v) * Math.min(len, Math.abs(v - m.v)); m.r = turn(m.r, v < m.v ? Math.PI : 0, dt * 7) }
    else { m.u += m.dir * len; m.r = turn(m.r, m.dir > 0 ? -Math.PI / 2 : Math.PI / 2, dt * 7); dab(s, m.u - m.dir * ROLL.drag, m.v, Math.PI / 2, half, false); if ((to - m.u) * m.dir <= 0) { m.lane++; m.dir = m.dir > 0 ? -1 : 1 } }
  }
  // the dog: in at the door, across the wet paint, and out when somebody goes to him
  if (!s.dog && !s.dogSeen && s.t > ROLL.dogAt) { s.dog = {u: 0.3, v: 12.8, r: Math.PI, gone: 0, side: 1, state: 'in', path: 0}; s.dogSeen = true; ev.push('whistle'); s.call = {key: 'story.act3d.call.dog', at: s.t, good: false} }
  if (s.dog) { const g = s.dog, near = Math.hypot(g.u - s.me.u, g.v - s.me.v) < 1.5
    if (g.state !== 'out' && near) { g.state = 'out'; ev.push('clap') }
    const way: {u: number; v: number}[] = [{u: -2.6, v: 9}, {u: 2.4, v: 6.8}, {u: -1.6, v: 4.4}, {u: 3, v: 2.2}, {u: 5.6, v: 0.2}], to = g.state === 'out' ? {u: g.u < 0 ? -6.4 : 6.4, v: g.v} : way[g.path]
    if (to) { const L = Math.hypot(to.u - g.u, to.v - g.v), sp = (g.state === 'out' ? 4 : 2.5) * dt; g.r = turn(g.r, Math.atan2(-(to.u - g.u), to.v - g.v), Math.min(1, dt * 6)); g.u -= Math.sin(g.r) * sp; g.v += Math.cos(g.r) * sp; if (tread(s, g, 'paw', sp)) ev.push('tick'); if (L < 0.45) g.path++ }
    if (Math.abs(g.u) > 6.2 || (!to && g.state === 'in')) s.dog = null }
  if (covered(s) >= ROLL.enough) { s.endT = 0.01; s.call = {key: 'story.act3d.call.whole', at: s.t, good: true}; ev.push('clap'); burst(s, 'confetti', {u: 0, y: 1.6, v: 5}, 26) }
  else if (s.t >= s.limit) { s.endT = 0.01; ev.push('whistle') }
  return ev
}

export function clothInput(s: ClothS, i: {k: 'down' | 'move' | 'up'; aim: L3 | null}): ActCue[] {
  if (s.done || s.endT) return []
  if (i.k === 'up') { s.aim = null; return [] }
  if (i.aim) s.aim = {u: clamp(i.aim.u, -HALL.u, HALL.u), v: clamp(i.aim.v, HALL.v0, HALL.v1)}
  return i.k === 'down' ? ['tick'] : []
}
/** the next place worth going to: a pot when he is dry, else the nearest bare patch (the tap way, and the title's own play) */
export function nextBare(s: ClothS): {u: number; v: number} | null {
  if (s.load < 0.06) return [...POTS].sort((a, b) => Math.hypot(a.u - s.me.u, a.v - s.me.v) - Math.hypot(b.u - s.me.u, b.v - s.me.v))[0]!
  let best = -1, d = 1e9
  for (let i = 0; i < CELLS; i++) { if (s.paint[i]! >= 0) continue; const u = -CLOTH.u + ((i % CLOTH.cols) + 0.5) * CELL.w, v = CLOTH.v0 + (Math.floor(i / CLOTH.cols) + 0.5) * CELL.h, q = Math.abs(v - s.me.v) * 2.2 + Math.abs(u - s.me.u) + (Math.hypot(u - s.me.u, v - s.me.v) < 0.8 ? 3 : 0); if (q < d) { d = q; best = i } }
  if (best < 0) return null
  // past it, so the sleeve behind him gets there too
  const u = -CLOTH.u + ((best % CLOTH.cols) + 0.5) * CELL.w, v = CLOTH.v0 + (Math.floor(best / CLOTH.cols) + 0.5) * CELL.h, L = Math.hypot(u - s.me.u, v - s.me.v) || 1
  return {u: clamp(u + ((u - s.me.u) / L) * 1.3, -HALL.u, HALL.u), v: clamp(v + ((v - s.me.v) / L) * 1.3, HALL.v0, HALL.v1)}
}
export function clothTap(s: ClothS): ActCue[] { s.assist = true; s.aim = nextBare(s); return ['tick'] }

/* ─────────── what stays on it ─────────── */
export type Roll = {bare: readonly boolean[]; prints: readonly {x: number; y: number; r: number; k: 'shoe' | 'paw'}[]}
/** the record is a coarse one: twelve by thirteen, a bit a place, and the prints */
export const ROLL_GRID = {cols: 12, rows: 13} as const
export function rollFlag(s: Pick<ClothS, 'paint' | 'prints'>): string {
  let bits = ''
  for (let j = 0; j < ROLL_GRID.rows; j++) { let row = 0; for (let i = 0; i < ROLL_GRID.cols; i++) { const u = -CLOTH.u + ((i + 0.5) / ROLL_GRID.cols) * CLOTH.u * 2, v = CLOTH.v1 - ((j + 0.5) / ROLL_GRID.rows) * (CLOTH.v1 - CLOTH.v0), c = cellAt(u, v); if (s.paint[c]! < 0) row |= 1 << i } bits += row.toString(16).padStart(3, '0') }
  return bits + '|' + s.prints.slice(-ROLL.prints).map(p => `${p.k === 'paw' ? 'p' : 's'}${Math.round(((p.u + CLOTH.u) / (CLOTH.u * 2)) * 99)}.${Math.round(((CLOTH.v1 - p.v) / (CLOTH.v1 - CLOTH.v0)) * 99)}.${Math.round(((p.r % 6.2832) + 6.2832) * 10) % 63}`).join(' ')
}
export function rollOf(raw: unknown): Roll | null {
  if (typeof raw !== 'string' || !/^[0-9a-f]{39}\|/.test(raw)) return null
  const [bits, rest] = raw.split('|') as [string, string], bare: boolean[] = []
  for (let j = 0; j < ROLL_GRID.rows; j++) { const row = parseInt(bits.slice(j * 3, j * 3 + 3), 16); for (let i = 0; i < ROLL_GRID.cols; i++) bare.push(!!(row & (1 << i))) }
  return {bare, prints: rest.split(' ').flatMap(p => { const m = /^([ps])(\d+)\.(\d+)\.(\d+)$/.exec(p); return m ? [{k: m[1] === 'p' ? 'paw' as const : 'shoe' as const, x: Number(m[2]) / 99, y: Number(m[3]) / 99, r: Number(m[4]) / 10}] : [] }).slice(0, ROLL.prints)}
}

export const shoes = (s: Pick<ClothS, 'prints'>): number => s.prints.filter(p => p.k === 'shoe').length
export const clothStars = (s: ClothS): Stars => capped(s, (covered(s) >= 0.965 && shoes(s) <= 3 ? 3 : covered(s) >= 0.85 ? 2 : covered(s) >= 0.55 ? 1 : 0) as Stars)

export const CLOTH_DEF: Act3dDef<ClothS> = {
  kind: 'cloth', start: o => clothStart(o), step: clothStep, input: clothInput, tap: clothTap, stars: clothStars,
  result: s => resultOf(clothStars(s), {'act:cloth-roll:out': clothStars(s) === 3 ? 'clean' : 'patchy', [PAINT_FLAG]: rollFlag(s)}),
  words: s => ({goal: `story.act3d.cloth.goal.${s.endT || s.done ? 'done' : s.load <= 0 ? 'dry' : s.dog ? 'dog' : covered(s) > 0.8 ? 'last' : 'roll'}`, hint: 'story.act3d.cloth.hint'}),
  say: s => (s.t < 3.4 ? {key: 'story.act3d.cloth.say.start', who: 'mate'} : s.dog ? {key: 'story.act3d.cloth.say.dog', who: 'neighbour'} : s.endT > 0 && s.prints.some(p => p.k === 'paw') ? {key: 'story.act3d.cloth.say.paw', who: 'mate'} : null),
  meter: covered, plane: () => ({n: {u: 0, y: 1, v: 0}, d: 0}), score: () => 0,
  scene: s => ({k: 'cloth', roller: {u: s.roller.u, v: s.roller.v, r: s.roller.r + Math.PI, load: s.load}, mates: s.mates.map(m => ({u: m.u + Math.sin(m.r) * ROLL.drag, v: m.v - Math.cos(m.r) * ROLL.drag, r: m.r + Math.PI})), dabs: s.fresh, dabN: s.dabs, prints: s.prints, paint: s.paint, now: s.t, seed: s.seed, dog: s.dog ? {at: {u: s.dog.u, y: 0, v: s.dog.v}, face: s.dog.r, go: 1} : null, dry: s.load <= 0, dip: Math.max(0, 1 - (s.t - s.dipT) / 0.4)}),
  // the pole at his left side: his right hand before him on it, his left behind (they were the other way round, across his back)
  hero: s => { const walking = s.speed > 0.15, c = Math.cos(s.me.r), q = Math.sin(s.me.r)
    return {at: {u: s.me.u, y: 0, v: s.me.v}, face: s.me.r, pose: {speed: s.speed, effort: walking ? 0.4 : 0.1, lean: 0.1, grip: 1, mood: s.endT ? 'laugh' : 'neutral', celebrate: s.endT > 0 && covered(s) > 0.9,
      ...(s.endT ? {} : {reachR: {u: s.me.u - 0.04 * c - 0.26 * q, y: 1.1, v: s.me.v - 0.04 * q + 0.26 * c}, reachL: {u: s.me.u - 0.27 * c - 0.03 * q, y: 0.96, v: s.me.v - 0.27 * q + 0.03 * c}})}} },
  // it dried with a white strip in it: they stand, and look at it, and one of them points
  cast: s => s.endT > 0 && covered(s) < 0.85 ? s.mates.map((m, i) => { const b = bare(s); return {who: i ? 'neighbour' : 'mate', at: {u: m.u, y: 0, v: m.v}, face: Math.atan2(m.u - b.u, b.v - m.v), pose: {speed: 0, lookDown: 0.45, gesture: i ? null : 'point' as const, mood: 'worried' as const}} }) : s.mates.map((m, i) => ({who: i ? 'neighbour' : 'mate', at: {u: m.u, y: 0, v: m.v}, face: m.r, pose: {speed: s.endT ? 0 : ROLL.mates, effort: 0.3, lookDown: 0.5, celebrate: s.endT > 0 && covered(s) > 0.9, mood: 'smile' as const}})),
  // from over the door: all of the cloth is in it, and it does not move (the picture that wakes up is the game)
  cam: (_, aspect) => (aspect < 1 ? {at: {u: 0, y: 19.6, v: -5.4}, look: {u: 0, y: 0, v: 5.1}, fov: 55, rate: 4} : {at: {u: 0, y: 11.4, v: -5.2}, look: {u: 0, y: 0, v: 5.2}, fov: 46, rate: 4}),
}
