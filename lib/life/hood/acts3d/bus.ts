/**
 * LIFE · the acts in the street — THE BUS (bus-list; mini-games wave 6): twenty three, the first bus he runs himself.
 *
 *   the belly   the hold is open and everybody hands him things. What he holds hangs over the hold: SLIDE it, touch once to
 *               turn it, LET GO and it drops where it is. Heavy on soft is a crunch. The door has to close over all of it.
 *   the watch   the lid comes down, and the driver holds his wrist under his nose. Then he goes up to his wheel.
 *   the door    then the people, one at a time, on the bottom step, and there are more of them than seats. He knows things:
 *               who paid, who never missed one, who is not speaking to whom. Push him UP the steps or wave him ASIDE. One
 *               seat was promised to somebody who is late. The police car in front starts its engine; that is all the time
 *               there is.
 *
 * Nobody is a bad choice. Whoever stays on the pavement stays there because of him, and he is told so for years.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const BUS_LIST = 'bus-list' as unknown as ActId
/** the hold: cells across and up, a cell in metres, its left edge and its floor; the seats; the clocks */
export const BUS = {w: 8, h: 4, cell: 0.3, floorY: 0.45, v: 1.45, hang: 0.55, loadS: 26, /** the lid, and then the driver's watch */ lidS: 1.3, shutS: 4, doorS: 46, seats: 5, limitS: 82, late: 27, wait: 5.2} as const
export type Goods = 'cooler' | 'drum' | 'poles' | 'scarves' | 'cake' | 'bag' | 'horn'
/** cells, how heavy, whether it is soft (nothing heavy goes on it) */
export const GOODS: Readonly<Record<Goods, {cells: readonly (readonly [number, number])[]; heavy: 0 | 1 | 2; soft?: true}>> = {
  cooler: {cells: [[0, 0], [1, 0], [0, 1], [1, 1]], heavy: 2}, drum: {cells: [[0, 0], [1, 0], [0, 1], [1, 1]], heavy: 1}, poles: {cells: [[0, 0], [1, 0], [2, 0], [3, 0]], heavy: 1},
  scarves: {cells: [[0, 0], [1, 0], [2, 0]], heavy: 0}, cake: {cells: [[0, 0], [1, 0]], heavy: 0, soft: true}, bag: {cells: [[0, 0], [1, 0], [0, 1]], heavy: 1}, horn: {cells: [[0, 0]], heavy: 0}}
/** six things: five are always there, the last one is what somebody ran back for */
const ORDER: readonly Goods[] = ['cooler', 'poles', 'drum', 'cake', 'bag'], LAST: readonly Goods[] = ['scarves', 'horn']
export type Piece = {k: Goods; turn: number; x: number; y: number; fall: number; id: number}
/** whoever stands on the step: what the list says of him (his words are the script's) */
export type Rider = 'paid' | 'never-missed' | 'half' | 'stranger' | 'quarrel-a' | 'quarrel-b' | 'young' | 'late'
export type BusS = Act3dState & {kind: 'bus'; phase: 'load' | 'shut' | 'door' | 'go' | 'end'; phaseT: number; queue: Goods[]; inHand: {k: Goods; turn: number; x: number; at: number} | null; packed: Piece[]; left: number; crunch: number; crunched: number; draw: {x: number; y: number; t: number; moved: boolean; from: number} | null
  line: Rider[]; on: Rider[]; off: Rider[]; step: {who: Rider; at: number; go: 0 | 1 | -1; goT: number} | null; swipe: number; late: 'no' | 'here' | 'on' | 'left'; honks: number; /** how long the door has stood empty, the promised seat still free */ empty: number; call: ActCall | null; next: () => number}

export function busStart(o: {act: BusS['act']; seed: number; level: number}): BusS {
  const next = seeded(o.seed), mid: Rider[] = ['paid', 'half', 'quarrel-b', 'young', 'stranger']; for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [mid[i], mid[j]] = [mid[j]!, mid[i]!] }
  return {act: o.act, kind: 'bus', t: 0, done: false, lv: o.level, limit: BUS.limitS, assist: false, fx: [], seed: o.seed, phase: 'load', phaseT: 0, queue: [...ORDER, LAST[Math.floor(next() * LAST.length)]!], inHand: null, packed: [], left: 0, crunch: 0, crunched: 0, draw: null, line: ['never-missed', 'quarrel-a', ...mid], on: [], off: [], step: null, swipe: 0, late: 'no', honks: 0, empty: 0, call: null, next}
}
const say = (s: BusS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: BusS, p: BusS['phase']) => { s.phase = p; s.phaseT = 0; s.draw = null; s.swipe = 0 }

/* ——— the belly ——— */
/** the cells of a thing, turned */
export function cellsOf(k: Goods, turn: number): [number, number][] { let c = GOODS[k].cells.map(([x, y]) => [x, y] as [number, number]); for (let i = 0; i < turn % 4; i++) c = c.map(([x, y]) => [y, -x] as [number, number]); const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => [x - mx, y - my]) }
export const wide = (k: Goods, turn: number): number => Math.max(...cellsOf(k, turn).map(c => c[0])) + 1
const grid = (s: BusS): Map<string, Piece> => { const g = new Map<string, Piece>(); for (const p of s.packed) for (const [x, y] of cellsOf(p.k, p.turn)) g.set(`${p.x + x},${p.y + y}`, p); return g }
/** how low it comes to rest in that column (null: over the door line) */
export function rest(s: BusS, k: Goods, turn: number, x: number): number | null { const g = grid(s), c = cellsOf(k, turn); let y = BUS.h; const fits = (y0: number) => c.every(([cx, cy]) => y0 + cy >= 0 && !g.has(`${x + cx},${y0 + cy}`)); if (!fits(y)) return null; while (y > 0 && fits(y - 1)) y--; return Math.max(...c.map(p => p[1])) + y < BUS.h ? y : null }
/** what it would be put down on */
export function below(s: BusS, k: Goods, turn: number, x: number, y: number): Piece[] { const g = grid(s), out = new Set<Piece>(); for (const [cx, cy] of cellsOf(k, turn)) { const p = g.get(`${x + cx},${y + cy - 1}`); if (p) out.add(p) } return [...out] }
export function turnIt(s: BusS): ActCue[] { const h = s.inHand; if (!h || s.phase !== 'load') return []; h.turn = (h.turn + 1) % 4; h.x = clamp(h.x, 0, BUS.w - wide(h.k, h.turn)); return ['tick'] }
export function letGo(s: BusS): ActCue[] {
  const h = s.inHand; if (!h || s.phase !== 'load') return []
  const x = Math.round(clamp(h.x, 0, BUS.w - wide(h.k, h.turn))), y = rest(s, h.k, h.turn, x); s.inHand = null
  if (y === null) { s.left++; say(s, 'nofit', false); return ['bounce', 'crowd-groan'] }
  const soft = below(s, h.k, h.turn, x, y).some(p => GOODS[p.k].soft) && GOODS[h.k].heavy > 0; s.packed.push({k: h.k, turn: h.turn, x, y, fall: BUS.h + 1.3 - y, id: s.packed.length})
  if (soft) { s.crunched++; s.crunch = 1; say(s, 'cake', false); return ['bounce', 'crowd-groan'] }
  return [GOODS[h.k].heavy ? 'bounce' : 'step']
}

/* ——— the door ——— */
export const free = (s: BusS): number => BUS.seats - s.on.length
const pair = (a: Rider): Rider | null => (a === 'quarrel-a' ? 'quarrel-b' : a === 'quarrel-b' ? 'quarrel-a' : null)
export function answer(s: BusS, up: boolean): ActCue[] {
  const p = s.step; if (!p || p.go || s.phase !== 'door') return []
  if (up && free(s) <= 0) { say(s, 'full', false); return ['bounce'] }
  p.go = up ? 1 : -1; p.goT = 0; (up ? s.on : s.off).push(p.who); if (p.who === 'late') s.late = up ? 'on' : 'left'
  const other = pair(p.who); if (up && other && s.on.includes(other)) say(s, 'quarrel', false); else say(s, up ? `up.${p.who}` : 'aside', up)
  return up ? ['step', 'keep'] : ['tick']
}

export function busStep(s: BusS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt; s.crunch = Math.max(0, s.crunch - dt * 1.6)
  for (const p of s.packed) if (p.fall > 0) { p.fall = Math.max(0, p.fall - dt * (7 + 5 * (1 - p.fall / BUS.h))); if (p.fall === 0) ev.push('step') }
  if (s.phase === 'load') {
    if (!s.inHand && s.packed.every(p => p.fall <= 0.6)) { const k = s.queue.shift(); if (k) s.inHand = {k, turn: 0, x: (BUS.w - wide(k, 0)) / 2, at: s.t}; else { go(s, 'shut'); say(s, s.left ? 'shut.part' : 'shut', !s.left); ev.push('door', s.left ? 'tick' : 'clap'); if (!s.left && !s.crunched) burst(s, 'confetti', {u: 0, y: 1.7, v: 0.7}, 16) } }
    if (s.phase === 'load' && s.phaseT > BUS.loadS) { s.left += s.queue.length + (s.inHand ? 1 : 0); s.queue = []; s.inHand = null; go(s, 'shut'); say(s, 'shut.part', false); ev.push('door', 'horn') }
  } else if (s.phase === 'shut') { if (s.phaseT >= BUS.lidS && s.phaseT - dt < BUS.lidS) ev.push('tick'); if (s.phaseT > BUS.shutS) { go(s, 'door'); ev.push('objective') } }
  else if (s.phase === 'door') {
    const p = s.step
    if (p) { if (p.go) { p.goT += dt; if (p.goT > 0.62) s.step = null } else if (s.t - p.at > BUS.wait * 2.2) ev.push(...answer(s, false)) }
    // the one it was promised to comes running, late
    s.empty = s.late === 'no' && !s.step && !s.line.length ? s.empty + dt : 0
    if (s.late === 'no' && (s.phaseT > BUS.late || s.empty > 2.8)) { s.late = 'here'; s.line.unshift('late'); say(s, 'running', true); ev.push('whistle') }
    if (!s.step) { const who = s.line.shift(); if (who) { s.step = {who, at: s.t, go: 0, goT: 0}; ev.push('step') } else if (s.late !== 'no') { depart(s); ev.push('door', 'horn') } }
    const L = BUS.doorS - s.phaseT; if (L < 14 && s.honks < 1 || L < 6 && s.honks < 2) { s.honks++; say(s, s.honks > 1 ? 'police.now' : 'bus.police', false); ev.push('horn') }
    if (L <= 0 && s.phase === 'door') { if (s.step && !s.step.go) s.off.push(s.step.who); s.off.push(...s.line); if (s.late === 'no') s.late = 'left'; s.line = []; depart(s); ev.push('door', 'horn') }
  } else if (s.phase === 'go') { if (s.phaseT > 2.6) { go(s, 'end'); ev.push('objective') } } else if (s.phaseT > 0.8) s.done = true
  return ev
}
function depart(s: BusS): void { go(s, 'go'); s.step = null; const ok = s.late === 'on'; say(s, ok ? 'away' : 'away.without', ok) }
export function busInput(s: BusS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (s.phase === 'load') {
    if (i.k === 'down') { s.draw = {x: i.p.x, y: i.p.y, t: i.t, moved: false, from: s.inHand?.x ?? 0}; return [] }
    const d = s.draw, h = s.inHand; if (!d) return []
    if (i.k === 'move') { if (Math.abs(i.p.x - d.x) > 0.03) d.moved = true; if (d.moved && h) h.x = clamp(d.from + (i.p.x - d.x) * 10.5, 0, BUS.w - wide(h.k, h.turn)); return [] }
    s.draw = null; if (i.p.y - d.y > 0.07 && !d.moved) return letGo(s)
    return d.moved ? letGo(s) : i.t - d.t < 320 ? turnIt(s) : letGo(s)
  }
  if (s.phase !== 'door' || !s.step || s.step.go) { if (i.k === 'up') s.draw = null; return [] }
  if (i.k === 'down') { s.draw = {x: i.p.x, y: i.p.y, t: i.t, moved: false, from: 0}; return [] }
  const d = s.draw; if (!d) return []
  const up = d.y - i.p.y, side = Math.abs(i.p.x - d.x); s.swipe = clamp(up / 0.16) - clamp(side / 0.2)
  if (up > 0.16 && up > side) { s.draw = null; s.swipe = 0; return answer(s, true) }
  if (side > 0.2 && side > up) { s.draw = null; s.swipe = 0; return answer(s, false) }
  if (i.k === 'up') { s.draw = null; s.swipe = 0 }
  return []
}
/** the best place for what is in his hand: low, no heavy thing on a soft one, few holes under it */
export function bestSpot(s: BusS): {x: number; turn: number} | null { const h = s.inHand; if (!h) return null; let best: {x: number; turn: number} | null = null, n = 1e9; const g = grid(s); for (let t = 0; t < 4; t++) for (let x = 0; x <= BUS.w - wide(h.k, t); x++) { const y = rest(s, h.k, t, x); if (y === null) continue; const c = cellsOf(h.k, t), top = Math.max(...c.map(p => p[1])) + y, holes = c.reduce((a, [cx, cy]) => { let k = 0; for (let yy = y + cy - 1; yy >= 0; yy--) if (!g.has(`${x + cx},${yy}`) && !c.some(([ax, ay]) => ax === cx && ay + y === yy)) k++; return a + k }, 0), soft = below(s, h.k, t, x, y).some(p => GOODS[p.k].soft) && GOODS[h.k].heavy > 0, cake = GOODS[h.k].soft ? -y * 3 : 0; const v = top * 4 + y * 2 + holes * 7 + (soft ? 60 : 0) + cake + x * 0.05 + t * 0.01; if (v < n) { n = v; best = {x, turn: t} } } return best }
/** the tap way: each thing in its place, then the ones who paid and the one who was promised */
export function busTap(s: BusS): ActCue[] {
  if (s.done) return []
  s.assist = true
  if (s.phase === 'load') { const b = bestSpot(s), h = s.inHand; if (!h) return []; if (b) { h.turn = b.turn; h.x = b.x } return letGo(s) }
  if (s.phase !== 'door' || !s.step || s.step.go) return []
  const w = s.step.who, keep = s.late === 'no' || s.late === 'here' ? 1 : 0; return answer(s, w === 'late' || (free(s) > keep && w !== 'stranger' && !(pair(w) && s.on.includes(pair(w)!))))
}
export const busStars = (s: BusS): Stars => { const hold = s.left === 0 && s.crunched === 0, door = s.late === 'on' && !(s.on.includes('quarrel-a') && s.on.includes('quarrel-b')); return capped(s, (s.phase !== 'end' && !s.done ? 0 : hold && door && s.on.length >= BUS.seats ? 3 : s.packed.length >= 5 && s.on.length >= 3 ? 2 : s.on.length ? 1 : 0) as Stars) }

/* ——— what it looks like ——— */
/** the lens is on the driver's wrist */
export const onWatch = (s: BusS): boolean => s.phase === 'shut' && s.phaseT >= BUS.lidS
export const cellAt = (x: number, y: number): L3 => ({u: (x + 0.5 - BUS.w / 2) * BUS.cell, y: BUS.floorY + (y + 0.5) * BUS.cell, v: BUS.v})
const BODY: Readonly<Record<Rider, string>> = {paid: 'man:3', 'never-missed': 'man:0', half: 'man:1', stranger: 'guard:0', 'quarrel-a': 'man:2', 'quarrel-b': 'man:4', young: 'kid', late: 'guard:2'}
export const DOOR = {u: 4.1, v: 0.35, top: 1.04} as const
/** the rest of the line on the pavement: the first of them stand close to the lens, so they are whole people (`row:`) */
export const BUS_NEAR = 3
export const queueAt = (i: number): {u: number; v: number} => ({u: DOOR.u - 1.02 - i * 0.52, v: 0.3 - 0.42 * (i % 2) - 0.05 * i})
export const BUS_DEF: Act3dDef<BusS> = {
  kind: 'bus', start: o => busStart(o), step: busStep, input: busInput, tap: busTap, stars: busStars,
  result: s => resultOf(busStars(s), {'act:bus:packed': s.packed.length, 'act:bus:on': s.on.length, ...(s.crunched ? {'bus:cake': true} : {}), ...(s.late === 'on' ? {'bus:kept-seat': true} : {'bus:left-late': true}), ...(s.on.includes('young') ? {'bus:young-one': true} : {}), ...(s.off.includes('never-missed') ? {'bus:left-never-missed': true} : {}), ...(s.on.includes('quarrel-a') && s.on.includes('quarrel-b') ? {'bus:quarrel': true} : {})}),
  words: s => ({goal: `story.act3d.bus.goal.${s.phase === 'load' ? (s.inHand && GOODS[s.inHand.k].soft ? 'soft' : 'load') : s.phase === 'shut' ? 'shut' : s.phase === 'door' ? (s.late !== 'on' && s.late !== 'left' && free(s) === 1 ? 'promised' : 'door') : 'done'}`, hint: `story.act3d.bus.hint.${s.phase === 'load' || s.phase === 'shut' ? 'load' : 'door'}`}),
  say: s => (s.phase === 'door' && s.step && !s.step.go ? {key: `story.act3d.bus.who.${s.step.who}`, who: BODY[s.step.who]} : s.phase === 'load' && s.t < 3.2 ? {key: 'story.act3d.bus.say.first', who: 'mate'} : s.phase === 'load' && s.crunch > 0.2 ? {key: 'story.act3d.bus.say.cake', who: 'mate'} : onWatch(s) ? {key: 'story.act3d.bus.say.driver', who: 'guard:1'} : s.phase === 'shut' ? {key: `story.act3d.bus.say.shut${s.left ? '.part' : ''}`, who: 'mate'} : s.phase === 'go' || s.phase === 'end' ? {key: `story.act3d.bus.say.end.${s.late === 'on' ? 'kept' : 'left'}`, who: 'mate'} : null),
  meter: s => (s.phase === 'load' ? clamp(1 - s.phaseT / BUS.loadS) : s.phase === 'door' ? clamp(1 - s.phaseT / BUS.doorS) : 1), plane: () => null, score: s => (s.phase === 'load' || s.phase === 'shut' ? s.packed.length : s.on.length), clock: () => 9 * 60 + 10,
  scene: s => { const h = s.inHand, y = h ? rest(s, h.k, h.turn, Math.round(h.x)) : null; return {k: 'bus', phase: s.phase, pt: s.phaseT, packed: s.packed.map(p => ({k: p.k, cells: cellsOf(p.k, p.turn), turn: p.turn, x: p.x, y: p.y + p.fall})), hand: h ? {k: h.k, cells: cellsOf(h.k, h.turn), turn: h.turn, x: h.x} : null, ghost: h && y !== null ? {cells: cellsOf(h.k, h.turn).map(([cx, cy]): [number, number] => [Math.round(h.x) + cx, y + cy]), bad: below(s, h.k, h.turn, Math.round(h.x), y).some(p => GOODS[p.k].soft) && GOODS[h.k].heavy > 0} : null, queue: s.queue.slice(0, 2), crunch: s.crunch, seats: BUS.seats, on: s.on.length, promised: s.late === 'no' || s.late === 'here', line: s.line.length, swipe: s.swipe, police: s.phase === 'door' ? clamp((s.phaseT - (BUS.doorS - 14)) / 2) : 0, lid: s.phase === 'load' ? 0 : s.phase === 'shut' ? clamp(s.phaseT / 0.9) : 1} },
  hero: s => { const load = (s.phase === 'load' || s.phase === 'shut') && !onWatch(s), h = s.inHand
    if (load) return {at: {u: 1.42, y: 0, v: 0.35}, face: -0.55, pose: {speed: 0, mood: s.crunch > 0.2 ? 'surprised' : 'neutral', gesture: h && s.t - h.at < 0.7 ? 'point' : null, lookDown: 0.1}}
    // it is over: the two of them on the step of it, turned round to whoever is taking the picture (it was a bus with nobody, 25.12.2026)
    if (s.phase === 'end') return {at: {u: DOOR.u + 0.9, y: 0, v: 0.1}, face: Math.PI - 0.12, pose: {speed: 0, mood: 'laugh', gesture: 'wave', lookDown: -0.05}}
    return {at: {u: DOOR.u + 0.9, y: 0, v: 0.45}, face: s.phase === 'door' || s.phase === 'shut' ? -1.2 : -0.6, pose: {speed: 0, mood: s.step ? 'neutral' : 'smile', lookDown: s.step && s.t - s.step.at < 0.8 ? 0.45 : 0, grip: 0.8, gesture: s.step?.go === 1 ? 'point' : null, reachL: {u: DOOR.u + 0.72, y: 1.08, v: 0.12}}} },
  cast: s => { const out: (ArenaActor & {who: string})[] = [], load = (s.phase === 'load' || s.phase === 'shut') && !onWatch(s)
    if (load) { out.push({who: 'mate', at: {u: -1.42, y: 0, v: 0.35}, face: 0.55, pose: {speed: 0, mood: s.crunch > 0.2 ? 'surprised' : 'smile', carry: s.queue.length > 0}}); return out }
    out.push(s.phase === 'end' ? {who: 'mate', at: {u: DOOR.u + 1.56, y: 0, v: 0.16}, face: Math.PI + 0.25, pose: {speed: 0, mood: 'laugh', celebrate: s.late === 'on'}} : {who: 'mate', at: {u: DOOR.u + 1.62, y: 0, v: 0.05}, face: -1.1, pose: {speed: 0, mood: 'smile'}})
    // the driver: his wrist up where they can all see it, a finger on the glass of it, and then up to his wheel
    if (onWatch(s)) { const k = clamp((s.phaseT - BUS.shutS + 0.75) / 0.7), W = {u: DOOR.u + 0.02, y: 1.24, v: DOOR.v - 0.3}, tap = 0.025 * Math.max(0, Math.sin(s.t * 9)); out.push({who: 'guard:1', at: {u: DOOR.u, y: DOOR.top * clamp(k * 1.25), v: lerp(DOOR.v, 1.7, k)}, face: k > 0 ? 0 : Math.PI, pose: {speed: k > 0 ? 1.3 : 0, mood: 'neutral', ...(k > 0 ? {} : {lookDown: 0.45, reachL: W, reachR: {u: W.u - 0.03, y: W.y + 0.055 + tap, v: W.v - 0.02}})}}) }
    if (s.phase === 'door') for (let i = 0; i < Math.min(BUS_NEAR, s.line.length); i++) { const q = queueAt(i); out.push({who: `row:${i}`, at: {...q, y: 0}, face: 1.15 - 0.3 * (i % 2) + 0.08 * Math.sin(s.t * 0.6 + i * 2), pose: {speed: 0, mood: i === 1 ? 'smile' : 'neutral'}}) }
    const p = s.step; if (p) { const k = clamp((s.t - p.at) / 0.55), g = clamp(p.goT / 0.6), up = p.go === 1, late = p.who === 'late'; out.push({who: BODY[p.who], at: p.go ? (up ? {u: DOOR.u, y: DOOR.top * clamp(g * 1.25), v: lerp(DOOR.v, 1.7, g)} : {u: DOOR.u - 1.7 * g, y: 0, v: lerp(DOOR.v, -1.0, g)}) : {u: DOOR.u + lerp(late ? 2.6 : -1.5, 0, k), y: 0, v: lerp(late ? -1.6 : 0.1, DOOR.v, k)}, face: p.go ? (up ? 0 : -2.2) : k < 1 ? (late ? -0.8 : 1.3) : Math.PI - 0.5, pose: {speed: p.go ? 1.3 : k < 1 ? (late ? 2.6 : 1.3) : 0, panting: late && !p.go, mood: p.who === 'young' ? 'worried' : p.go === -1 ? 'worried' : p.who.startsWith('quarrel') ? 'neutral' : 'smile', scarfUp: up}}) }
    return out },
  cam: (s, aspect) => { const tall = aspect < 1
    if (onWatch(s)) return {at: {u: DOOR.u - 0.42, y: 1.62, v: DOOR.v - (tall ? 1.75 : 1.5)}, look: {u: DOOR.u, y: 1.32, v: DOOR.v}, fov: tall ? 44 : 34, rate: 12}
    if (s.phase === 'load' || s.phase === 'shut') return {at: {u: 0, y: 1.95, v: tall ? -6.9 : -3.9}, look: {u: 0, y: tall ? 1.3 : 1.2, v: 1.2}, fov: tall ? 57 : 43, rate: 3.4}
    if (s.phase === 'go' || s.phase === 'end') return {at: {u: DOOR.u + 1.9, y: 1.5, v: -3.4}, look: {u: DOOR.u - 1.1, y: 1.5, v: 1}, fov: tall ? 62 : 46, rate: 2}
    return {at: {u: DOOR.u + 0.2, y: 1.7, v: tall ? -4.2 : -3.2}, look: {u: DOOR.u - 0.16, y: 1.24, v: 0.9}, fov: tall ? 56 : 44, rate: 2.8} },
}
