/**
 * LIFE · the acts in the street — THROUGH THE BODIES (through-crowd). He is small, or against the stream, and between him
 * and what he wants there is nothing but backs. The thumb goes INTO the gap between two bodies and draws one of them aside
 * like a curtain. It is open only while it is held, and he slips through as it opens. Pull too far and that man turns
 * round. Stand still and the crowd closes, and takes him along a little. There is always one thing to follow, and it is
 * seen only through the gaps.
 *
 *   legs     five years old, the end has scored and all of it moves: his father's bag, through legs. Somebody stands on
 *            the end of his scarf, and then the hand has to let go. It always ends the same: no shoes, and found. What is
 *            remembered is how many he went past, and whether he kept his eyes on him.
 *   rows     backs like a wall, and over them a newspaper folded in four. The goal comes while he is on his way, or
 *            beside him, and then there is one thing to do: hold on.
 *   against  the other side's people come up the street, singing. The song shuts the gaps and the breath between two
 *            lines opens them. His scarf is under his coat, until a shoulder knocks it out.
 *
 * Everybody keeps his own place in a row, the rows come to him and he stays at the origin, so the lens is always at his
 * back and the street never runs out.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import type {FilmShot} from './film'
import {plug} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type ArenaPose, type L3, type Stars} from './types'

export const THRONG_ID = 'through-crowd'
type ThrongV = 'legs' | 'rows' | 'against'
type ThrongEnd = 'kept' | 'lost' | 'before' | 'goal' | 'over' | 'across' | 'carried'
/** a gap's width from middle to middle, the depth of a row, how far off the next row is, half a body, how far off the middle he
 *  waits (the gap ahead of him stays open to the eye), how much of a pull is too much, and how wide the glass is at the row */
export const THRONG = {w: 0.58, d: 1.1, ahead: 0.85, half: 0.2, stand: -0.1, light: 0.22, heavy: 0.3, over: 0.2, glass: 1.47, slip: 0.95, idle: 3.8, room: 1.55,
  rows: {legs: 11, rows: 10, against: 9}, song: 2.9, sing: 1.25, snagRow: 4, scarfRow: 3, giftRow: 6, limitS: 70, lens: {u: 0.29, v: -1.75}} as const
type Pull = {g: number; /** which of the two is drawn aside: the one on the right (1) or on the left (−1); 0 not chosen yet */ side: -1 | 0 | 1; from: {x: number; y: number}; /** metres the finger asks for, and how far he has moved */ want: number; k: number; over: number; gain: number; /** drawn for him: one tap, one button */ auto: boolean; open: boolean}
export type ThrongS = Act3dState & {kind: 'throng'; v: ThrongV; phase: 'go' | 'swell' | 'part' | 'end'; pt: number; /** the same crowd in the last sun, not under the lamps (`against-day`): a mission keeps its hour */ early: boolean
  /** the row before him, how many are left, the lane he stands in, the lane of what he follows */
  row: number; left: number; lane: number; dad: number; x: number; far: number; dadU: number
  pull: Pull | null; finger: {x: number; y: number} | null; hold: boolean; slip: number; thru: {g: number; j: number; side: -1 | 1; k: number} | null; shove: number; back: number; idle: number
  turn: {r: number; j: number; at: number; n: number} | null; twist: 'snag' | 'scarf' | null; free: number; twisted: number; shown: number
  sight: number; passed: number; wrong: number; turned: number; goalT: number; held: number; hung: boolean | null; beside: boolean; room: number; ground: number; end: ThrongEnd | null; call: ActCall | null; next: () => number}
type ThrongBody = {id: number; u: number; y: number; v: number; face: number; who: number; /** a real body of the cast stands here: the crowd's own is not drawn */ near: string | null; up: boolean; size: number; walk: number}
export type ThrongScene = {k: 'throng'; v: ThrongV; early: boolean; phase: ThrongS['phase']; pt: number; x: number; ground: number; bodies: readonly ThrongBody[]
  /** the gap he has his hand in, and the one that is right when he needs to be shown */
  gap: {u: number; y: number; v: number; open: number; shut: boolean} | null; hint: {u: number; y: number; v: number} | null
  /** what looks like it and is not: another man's bag, another man's paper */
  decoy: L3 | null; song: number; hush: number; jump: number; room: number; exitV: number; shoe: L3 | null; scarf: 'in' | 'out' | null; snag: boolean; dust: number; end: ThrongEnd | null}

const mod = (a: number, n: number) => ((a % n) + n) % n
const ease = (k: number) => k * k * (3 - 2 * k)
/** a man's own number, always the same for the same place in the same crowd */
const own = (s: Pick<ThrongS, 'seed'>, r: number, j: number, k = 0): number => { const h = Math.sin(r * 12.9898 + j * 78.233 + k * 37.719 + (s.seed % 997) * 0.613) * 43758.5453; return h - Math.floor(h) }
const heavy = (s: ThrongS, r: number, j: number) => r > 2 && own(s, r, j, 1) < 0.3 + 0.06 * s.lv
/** how loud they sing (0 … 1): the gaps are shut while they do. The first breath is his */
export const songOf = (s: Pick<ThrongS, 'v' | 't' | 'phase'>): number => { if (s.v !== 'against' || s.phase === 'end') return 0; const p = mod(s.t + THRONG.sing + 0.25, THRONG.song); return p < THRONG.sing ? clamp(Math.min(p / 0.18, (THRONG.sing - p) / 0.18)) : 0 }
/** the gap that takes him nearer to what he follows */
export const rightGap = (s: Pick<ThrongS, 'lane' | 'dad'>): number => s.lane + clamp(s.dad - s.lane, -1, 1)
/** how far a body has to be drawn before he fits: a heavy one further, and everybody closes up when his colours show */
export const needOf = (s: ThrongS, g: number, side: -1 | 0 | 1): number => (heavy(s, s.row, side < 0 ? g - 1 : g) ? THRONG.heavy : THRONG.light) * (s.twist === 'scarf' ? 1.3 : 1)
const openOf = (s: ThrongS): number => (s.pull ? clamp(s.pull.k / needOf(s, s.pull.g, s.pull.side)) : s.thru ? s.thru.k : 0)

function throngStart(o: {act: ActId; seed: number; level: number; v?: string}): ThrongS {
  const early = o.v === 'against-day', v: ThrongV = early ? 'against' : o.v === 'legs' || o.v === 'against' ? o.v : 'rows', next = seeded(o.seed * 7 + 3)
  for (let i = 0; i < 3; i++) next()
  return {act: o.act, kind: 'throng', v, t: 0, done: false, lv: o.level, limit: THRONG.limitS, assist: false, fx: [], seed: o.seed, early, phase: 'go', pt: 0, row: 0, left: THRONG.rows[v] + (o.level > 1 ? 1 : 0), lane: 0, dad: 0, x: 0, far: v === 'rows' ? 0.58 + 3 * THRONG.d : 0.58 + THRONG.d, dadU: 0,
    pull: null, finger: null, hold: false, slip: 0, thru: null, shove: 0, back: 0, idle: 0, turn: null, twist: null, free: 0, twisted: 0, shown: 0, sight: 1, passed: 0, wrong: 0, turned: 0, goalT: 24 - o.level + 2 * next(), held: 0, hung: null, beside: false, room: 0, ground: 0, end: null, call: null, next}
}
const say = (s: ThrongS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.throng-${key}`, at: s.t, good} }
const go = (s: ThrongS, p: ThrongS['phase'], pt = 0) => { s.phase = p; s.pt = pt; s.pull = null; s.finger = null; s.hold = false; s.idle = 0; s.turn = null; s.thru = null; s.slip = 0 }
const over = (s: ThrongS, end: ThrongEnd) => { go(s, 'end'); s.end = end; s.twist = null }
/** the one he follows moves on: he stays within two of the boy, and within the street */
const drift = (s: ThrongS) => { const r = s.next(), late = s.passed > 1; const to = s.dad + (r < 0.4 ? -1 : r > 0.6 ? 1 : late ? (s.next() < 0.5 ? -1 : 1) : 0); s.dad = clamp(clamp(to, s.lane - 2, s.lane + 2), -3, 3) }
/** he pulled too far: that man turns round, the gap is gone, and in the wrong street it is the scarf that he sees */
function turnRound(s: ThrongS, ev: ActCue[]): void {
  const p = s.pull!; s.turn = {r: s.row, j: p.side < 0 ? p.g - 1 : p.g, at: s.t, n: s.turned % 3}; s.turned++; s.pull = null; s.finger = null; s.slip = 0; s.sight = clamp(s.sight - 0.12); ev.push('bounce')
  if (s.v === 'against' && s.twisted) s.twist = 'scarf'
}
/** he is through: one row further, and nearer to it if this was the way */
function pass(s: ThrongS, ev: ActCue[]): void {
  const g = s.thru!.g, right = g === rightGap(s); s.passed++; s.row++; s.lane = g; s.slip = 0; s.thru = null; s.idle = 0; s.far -= THRONG.d; ev.push('step')
  if (right) { s.left--; s.sight = clamp(s.sight + 0.22); if (s.passed % 4 === 0) ev.push('keep') } else { s.wrong++; s.far += THRONG.d; s.sight = clamp(s.sight - 0.3); say(s, `wrong.${s.v}`, false); ev.push('gauge-down') }
  if (s.v === 'legs') burst(s, 'dust', {u: 0, y: 0.12, v: 0.2}, 7)
  if (s.left <= 0) {
    if (s.v === 'legs') { go(s, 'part'); ev.push('crowd-roar') }
    else if (s.v === 'against') { over(s, 'across'); say(s, 'across', true); ev.push('objective') }
    else if (s.hung === null) { s.beside = true; go(s, 'swell', -1.3); ev.push('objective') }
    else { over(s, 'goal'); say(s, 'dad', true); ev.push('objective') }
    return
  }
  drift(s)
  // a shoulder in passing, and what was hidden is not
  if (s.v === 'against' && !s.twisted && s.row >= THRONG.scarfRow) { s.twisted = s.row; s.twist = 'scarf'; say(s, 'scarf', false); ev.push('bounce') }
}
/** nobody waits for him: the crowd closes and he goes where it goes */
function swept(s: ThrongS, ev: ActCue[]): void {
  s.idle = 1; s.sight = clamp(s.sight - 0.2); s.back++; say(s, `swept.${s.v}`, false); ev.push('bounce', 'crowd-murmur')
  if (s.v === 'against') { s.row--; s.shove = 1; s.left = Math.min(THRONG.rows.against + 1, s.left + 1); if (s.back >= 3) { over(s, 'carried') } } else { s.lane = clamp(s.lane + (s.next() < 0.5 ? -1 : 1), -3, 3); s.dad = clamp(s.dad, s.lane - 2, s.lane + 2) }
}

function throngStep(s: ThrongS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], was = songOf(s), q = Math.min(1, dt * 5); s.t += dt; s.pt += dt
  const song = songOf(s); if (song > 0 && was === 0) ev.push('drum')
  s.shove = Math.max(0, s.shove - dt * 1.5)
  if (s.phase === 'go') {
    s.sight = clamp(s.sight - (s.v === 'legs' ? 0.022 + 0.004 * s.lv : 0) * dt)
    if (s.turn && s.t - s.turn.at > 1.25) s.turn = null
    if (s.twist === 'scarf') s.shown += dt
    const p = s.pull
    if (s.thru) { s.slip += dt / THRONG.slip; if (s.slip >= 1) pass(s, ev) }
    else if (p && s.twist !== 'snag') {
      // the body gives as fast as its weight lets it, and not at all while they sing
      const need = needOf(s, p.g, p.side), gift = s.v === 'against' && s.row === THRONG.giftRow && p.g === rightGap(s), want = p.auto ? need + 0.04 : gift ? Math.max(p.want, need + 0.02) : p.want, most = song > 0.4 ? need * 0.35 : need + THRONG.over
      if (gift && !p.side) p.side = 1
      p.k += (Math.min(want, most) - p.k) * Math.min(1, dt * (heavy(s, s.row, p.side < 0 ? p.g - 1 : p.g) ? 6 : 10))
      const open = p.k >= need * 0.92; if (open && !p.open) ev.push('tick'); p.open = open
      p.over = !p.auto && p.want > need + THRONG.over ? p.over + dt : 0
      if (p.over > 0.16) turnRound(s, ev)
      else if (open) { s.slip += dt / THRONG.slip
        if (s.v === 'legs' && !s.twisted && s.row >= THRONG.snagRow && s.slip > 0.2) { s.twisted = s.row; s.twist = 'snag'; s.free = 0.55; s.slip = 0; if (p.auto) s.pull = null; say(s, 'snag', false); ev.push('bounce') }
        else if (s.slip >= 0.5) { s.thru = {g: p.g, j: p.side < 0 ? p.g - 1 : p.g, side: p.side || 1, k: 1}; s.pull = null } }
      else s.slip = Math.max(0, s.slip - dt * 1.8)
    } else if (s.twist !== 'snag') s.slip = Math.max(0, s.slip - dt * 1.8)
    // somebody stands on the end of the scarf: while he pulls it only gets tighter
    if (s.twist === 'snag') { if (s.pull) s.free = 0.55; else { s.free -= dt; if (s.free <= 0) { s.twist = null; say(s, 'free', true); ev.push('keep') } } }
    if (s.phase === 'go') {
      if (s.pull || s.thru || s.turn || s.twist === 'snag' || s.slip > 0) s.idle = 0; else if (song < 0.4) { s.idle += dt; if (s.idle > THRONG.idle) swept(s, ev) }
    }
    if (s.phase === 'go' && s.v === 'rows' && s.hung === null && s.t >= s.goalT && !s.thru) { go(s, 'swell'); ev.push('crowd-murmur') }
    if (s.phase === 'go' && s.v === 'legs' && (s.t > 40 || (s.sight <= 0 && s.t > 12))) { go(s, 'part'); ev.push('crowd-roar') }
    if (s.phase === 'go' && s.v === 'rows' && s.t > 46) { over(s, 'over'); say(s, 'seen', true); ev.push('objective') }
    if (s.phase === 'go' && s.v === 'against' && s.t > 62) over(s, 'carried')
  } else if (s.phase === 'swell') {
    // one breath, and then the whole place is in the air
    const jump = s.pt >= 1, first = jump && s.pt - dt < 1; if (first) { ev.push('crowd-roar'); say(s, 'goal', true) }
    if (jump && (s.finger || s.hold)) { const n = Math.floor(s.held * 2); s.held += dt; if (Math.floor(s.held * 2) !== n) ev.push('tick') }
    if (s.pt >= 3.6) { s.hung = s.held >= 1.4; ev.push(s.hung ? 'keep' : 'crowd-murmur')
      if (s.beside) { over(s, 'before'); ev.push('objective') }
      else if (!s.hung && s.left > Math.ceil(THRONG.rows.rows * 0.4)) { over(s, 'over'); say(s, 'seen', true); ev.push('objective') }
      else { if (!s.hung) { s.left++; s.back++ } say(s, s.hung ? 'held' : 'swept.rows', s.hung); go(s, 'go') } }
  } else if (s.phase === 'part') {
    // it always goes this way: a heel, a shoe, and there is nobody he knows
    s.sight = Math.max(0, s.sight); if (s.pt >= 0.7 && s.pt - dt < 0.7) { say(s, 'shoe', false); ev.push('bounce') }
    if (s.pt >= 3) { over(s, s.sight > 0 ? 'kept' : 'lost'); say(s, 'found', true); ev.push('objective') }
  } else if (s.pt > 3.2) { s.done = true; ev.push('objective') }
  // the lens, what he follows, and the ground go on smoothly whatever the rules decided
  const to = s.thru?.g ?? s.lane; s.x += (to * THRONG.w - s.x) * Math.min(1, dt * 3.4)
  const target = 0.58 + THRONG.d * (s.phase === 'part' ? 4 : s.v === 'rows' ? clamp(s.left - 1, 0, 3) : s.sight < 0.45 ? 2 : 1); s.far += (target - s.far) * Math.min(1, dt * 2.6); s.dadU += (s.dad * THRONG.w - s.dadU) * Math.min(1, dt * 2.6)
  const open = s.phase === 'end' || (s.phase === 'part' && s.pt > 1.5) || (s.phase === 'swell' && s.beside); s.room += ((open ? 1 : 0) - s.room) * q
  s.ground += (s.v === 'legs' && s.phase !== 'end' && !(s.phase === 'part' && s.pt > 1) ? 1.05 : s.v === 'against' && s.phase === 'go' ? -0.1 : 0) * dt
  return ev
}

/** a hand into the gap nearest the finger: beside him, or on either side */
const into = (s: ThrongS, u: number): number => clamp(Math.round((u + s.x) / THRONG.w), s.lane - 1, s.lane + 1)
const free = (s: ThrongS) => s.phase === 'go' && !s.thru && !s.turn
const reach = (s: ThrongS, g: number, side: -1 | 0 | 1, from: {x: number; y: number}, auto: boolean): Pull => ({g, side, from, want: 0, k: 0, over: 0, gain: 1, auto, open: false})
const tuck = (s: ThrongS): ActCue[] => { s.twist = null; s.pull = null; say(s, 'tuck', true); return ['keep', 'click'] }
function throngInput(s: ThrongS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; aim: L3 | null}): ActCue[] {
  if (s.done || s.phase === 'end' || s.phase === 'part') return []
  if (i.k === 'up') { s.finger = null; if (s.pull && !s.pull.auto) s.pull = null; return [] }
  if (i.k === 'down') { s.finger = {...i.p}; if (!free(s) || s.pull?.auto) return ['tick']
    s.pull = reach(s, into(s, i.aim ? i.aim.u : (i.p.x - 0.5) * THRONG.glass), 0, {...i.p}, false); return ['tick'] }
  if (!s.finger) return []
  s.finger = {...i.p}; const p = s.pull; if (!p || p.auto) return []
  const dx = i.p.x - p.from.x, dy = i.p.y - p.from.y
  if (s.twist === 'scarf' && dy > 0.09 && dy > Math.abs(dx) * 1.2) return tuck(s)
  // near the edge of the glass there is less room for the thumb, so there it counts for more
  if (Math.abs(dx) > 0.012) { const side = dx > 0 ? 1 : -1; if (side !== p.side) { p.side = side; p.k = 0; const need = (needOf(s, p.g, side) + 0.08) / THRONG.glass, space = (side > 0 ? 1 - p.from.x : p.from.x) - 0.03; p.gain = clamp(need / Math.max(0.05, space), 1, 3) } }
  p.want = Math.abs(dx) * THRONG.glass * p.gain; return []
}
/** the tap way: the next right gap is drawn open for him, his scarf is put away, the coat is held */
function throngTap(s: ThrongS): ActCue[] {
  if (s.done || s.phase === 'end' || s.phase === 'part') return []
  s.assist = true; return drawFor(s, rightGap(s))
}
function drawFor(s: ThrongS, g: number): ActCue[] {
  if (s.phase === 'swell') { s.hold = true; return ['tick'] }
  if (s.twist === 'scarf') return tuck(s)
  if (s.twist === 'snag') { s.pull = null; s.finger = null; return ['tick'] }
  if (!free(s) || s.pull) return []
  s.pull = reach(s, g, g >= s.lane ? 1 : -1, {x: 0.5, y: 0.5}, true); return ['tick']
}
function throngPress(s: ThrongS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end' || s.phase === 'part') return []
  if (id === 'go' && s.phase === 'swell') { s.hold = on; return on ? ['tick'] : [] }
  if (!on) return []
  if (id === 'tuck') return s.twist === 'scarf' ? tuck(s) : s.twist === 'snag' ? drawFor(s, s.lane) : []
  return s.twist || s.phase === 'swell' ? (id === 'go' ? drawFor(s, s.lane) : []) : drawFor(s, s.lane + (id === 'left' ? -1 : id === 'right' ? 1 : 0))
}
const throngStars = (s: ThrongS): Stars => { const clean = s.turned <= 1 && s.wrong <= 1 && s.back === 0
  return capped(s, s.end === null ? 0 : s.end === 'kept' ? (clean ? 3 : 2) : s.end === 'before' ? (clean && s.hung ? 3 : 2) : s.end === 'goal' ? (s.hung ? 2 : 1) : s.end === 'across' ? (clean && s.shown < 5 ? 3 : 2) : 1) }

/* ─── the picture's numbers ─── */
/** how far the active row has come to him (0 … 1 of a row's depth) */
const come = (s: ThrongS): number => ease(clamp(s.slip)) - ease(s.shove)
const rowV = (s: ThrongS, r: number): number => THRONG.ahead + (r - s.row - come(s)) * THRONG.d
/** where he goes to: the lane he is slipping into, or the one he stands in */
const lanes = (s: ThrongS): number => s.thru?.g ?? s.pull?.g ?? s.lane
const jumpOf = (s: ThrongS): number => (s.phase === 'swell' && s.pt > 1 ? clamp(Math.min((s.pt - 1) * 4, (3.6 - s.pt) * 2.5)) : 0)
/** the bodies near enough to be somebody: two on each side of him, and the two behind them as he goes through */
function nameOf(s: ThrongS, r: number, j: number): string | null {
  const to = lanes(s), d = r - s.row, late = s.slip > 0.35, inner = j === to - 1 || j === to, outer = j === to - 2 || j === to + 1
  const slot = inner && (d === 0 || (d === 1 && late)) ? mod(r, 2) * 2 + mod(j, 2) : outer && d === (late ? 1 : 0) ? 4 + mod(j, 2) : -1
  return slot < 0 ? null : s.v === 'against' ? `guard:${slot}` : slot === 5 ? 'man:3' : `row:${slot}`
}
const LENS = {legs: [[0.8, -1.2]], rows: [[-0.2, 1.5], [-0.24, 1.68], [-0.28, 1.85], [0.35, 1.38]]} as const
export function throngBodies(s: ThrongS): ThrongBody[] {
  const out: ThrongBody[] = [], to = Math.round(s.x / THRONG.w), song = songOf(s), jump = jumpOf(s), hand = s.pull ?? s.thru, held = hand ? (s.pull ? (s.pull.side < 0 ? s.pull.g - 1 : s.pull.g) : s.thru!.j) : null, right = rightGap(s), last = s.v === 'against' ? s.row + s.left : Infinity, across = s.end === 'across', him = heroAt(s).u, crush = s.phase === 'part' ? clamp(s.pt / 0.7) * (1 - s.room) : 0
  for (let r = s.row - (across ? 5 : 2); r <= s.row + (s.v === 'against' ? 8 : 4) && r < last; r++) for (let j = to - 4; j <= to + 3; j++) {
    const a = own(s, r, j, 2), b = own(s, r, j, 3), active = r === s.row, late = clamp((r - 5) / 5)
    let u = (j + 0.5) * THRONG.w + (own(s, r, 0, 4) - 0.5) * 0.1 + 0.022 * Math.sin(s.t * (1.1 + a) + b * 6.28) + 0.05 * late * Math.sin(s.t * 0.7 + r) - s.x, v = rowV(s, r) + (b - 0.5) * 0.14 - (across ? 1.2 * s.room : 0), y = 0
    // the way on breathes a little, so it can be seen; and whoever he has hold of gives
    if (active && !s.thru) u += (j === right ? 1 : j === right - 1 ? -1 : 0) * 0.03 * (0.5 + 0.5 * Math.sin(s.t * 2.4))
    if (held === j && active) u += hand!.side * (s.pull ? s.pull.k : needOf(s, s.thru!.g, s.thru!.side) + 0.02)
    if (song > 0) { y += 0.05 * song * Math.abs(Math.sin(s.t * 7 + (r + j) * 0.4)); if (active && hand && s.pull) u += (j < hand.g ? 0.05 : -0.05) * song }
    u -= Math.sign(u) * Math.min(0.1, Math.abs(u) * 0.2) * crush
    if (jump > 0) y += 0.2 * jump * Math.abs(Math.sin(s.t * 6.2 + a * 2.2))
    // those he has gone past make room behind him (nobody stands before the lens), and at the end they all do
    if (v < 0.5 && !across) { const k = clamp((0.4 - v) / 0.6), mid = him * (1 - k), side = u >= mid ? 1 : -1, least = lerp(0.4, 1.05, k) * clamp((0.5 - v) / 0.12); if (Math.abs(u - mid) < least) u = mid + side * least }
    if (s.room > 0.01 && !across) { const du = u, dv = v - 0.3, n = Math.hypot(du, dv) || 0.01, R = s.room * (THRONG.room + 0.35 * a); if (n < R) { u = du / n * R; v = 0.3 + dv / n * R } }
    // the two of them are looked at from here at the end: nobody stands where the lens stands, nor where it draws back to
    if (s.phase === 'end' && s.v !== 'against') for (const [lu, lv] of LENS[s.v]) { const du = u - lu, dv = v - lv, n = Math.hypot(du, dv) || 0.01, R = 0.46 * clamp(s.pt / 0.5); if (n < R) { u = lu + du / n * R; v = lv + dv / n * R } }
    const turned = s.turn && s.turn.r === r && s.turn.j === j ? clamp(Math.min((s.t - s.turn.at) * 6, (1.25 - (s.t - s.turn.at)) * 6)) : 0, base = s.v === 'against' ? Math.PI : 0, open = held === j && active ? openOf(s) : 0
    const inRing = s.room > 0.5 && s.v !== 'rows' && !across ? 0.5 * s.room : 0
    // a boy of eight reaches a man's belt: whoever comes up to him goes past shoulder first, a whole row to one side (two who turned to each other stood nose to nose, 26.12.2026)
    const past = s.early && base ? clamp((1.75 - v) / 0.6) : 0
    out.push({id: r * 16 + mod(j, 16), u, y, v, face: base + (a - 0.5) * 0.3 * (1 - open) * (1 - 0.7 * past) + (hand && open ? (base ? 1 : -1) * hand.side * 0.75 * open * (1 - past) : 0) + (r % 2 ? -1.4 : 1.4) * past + (base ? 0 : Math.PI * 0.92 * turned) + inRing * (a - 0.5), who: Math.floor(a * 4) % 4, near: nameOf(s, r, j), up: (jump > 0.3 && b > 0.2) || (song > 0.4 && b > 0.6 && r > s.row), size: 0.95 + 0.09 * b, walk: s.v === 'legs' && s.room < 0.4 ? 1.05 : s.v === 'against' && s.phase === 'go' ? 0.35 : 0})
  }
  return out
}
const heroAt = (s: ThrongS): L3 => { const g = s.thru?.g ?? s.pull?.g ?? s.lane, e = s.thru ? ease(clamp((s.slip - 0.3) / 0.4)) : s.pull ? 0.45 * openOf(s) : 0, on = Math.max(s.slip > 0 ? 1 : 0, openOf(s)), stand = THRONG.stand * (1 - s.room), base = lerp(s.lane * THRONG.w + stand, g * THRONG.w + (s.thru ? stand * clamp((s.slip - 0.75) / 0.25) : 0), e)
  return {u: base - s.x, y: s.phase === 'swell' && s.pt > 1 ? 0.12 * jumpOf(s) * Math.abs(Math.sin(s.t * 6.2)) : 0, v: 0.24 * (s.slip > 0 ? Math.sin(Math.PI * clamp(0.5 + s.slip / 2)) : ease(on))} }
/** where the hand goes on a coat, by the world he is in: a trouser leg, a coat's hem, a sleeve */
const HAND_Y: Readonly<Record<ThrongV, number>> = {legs: 0.72, rows: 1.08, against: 1.12}
const gapU = (s: ThrongS, g: number): number => g * THRONG.w + (own(s, s.row, 0, 4) - 0.5) * 0.1 - s.x
const hinted = (s: ThrongS): boolean => s.phase === 'go' && !s.pull && !s.thru && !s.turn && !s.twist && songOf(s) < 0.4 && (s.passed < 2 || s.idle > 2)
/** the father in it: walking off with the bag, standing with the paper, and at the end beside him */
function dadOf(s: ThrongS): ArenaActor | null {
  if (s.v === 'against') return null
  const e = s.phase === 'end' ? ease(clamp(s.pt / 1.5)) : 0
  if (s.v === 'legs') {
    if (s.phase === 'end') { const lost = s.end === 'lost', from: L3 = lost ? {u: 1.5, y: 0, v: 2.1} : {u: 0.1, y: 0, v: 2.4}, at = {u: lerp(from.u, 0.02, e), y: 0, v: lerp(from.v, 0.62, e)}, down = s.pt > 1.45; return {at, face: Math.PI - (lost ? 0.75 * (1 - e) : 0), pose: {speed: down ? 0 : 1.9, mood: down ? 'warm' : 'worried', lookDown: down ? 0.12 : 0.45, ...(down ? {knees: true, grip: lost ? 0.8 : 0.05, /* on the boy's shoulder, open: it was half a fist in the air beside him (26.12.2026) */ reachR: {u: -0.12, y: 0.93, v: 0.0}, /* the shoe he found, held out where it is seen; or his other hand on the boy too */ reachL: lost ? {u: 0.4, y: 0.6, v: 0.3} : {u: 0.17, y: 0.8, v: 0.06}} : {})}} }
    return {at: {u: s.dadU - s.x, y: 0, v: THRONG.ahead - come(s) * THRONG.d + s.far}, face: 0.12 * Math.sin(s.t * 0.8), pose: {speed: 1.1, mood: 'neutral', grip: 1}}
  }
  const side: L3 = {u: 0.42, y: 0, v: -0.08}
  if (s.beside || s.phase === 'end') { const k = s.phase === 'end' && s.end !== 'before' ? e : 1, from: L3 = s.end === 'over' ? {u: 0.5, y: 0, v: 2.3} : {u: 0.3, y: 0, v: 0.9}, come2 = s.end === 'over' && k < 0.98, jump = jumpOf(s)
    // he does not look at first: his hand comes down on the boy's shoulder, and then he does
    return {at: {u: lerp(from.u, side.u, k), y: 0.12 * jump * Math.abs(Math.sin(s.t * 6.2 + 0.6)), v: lerp(from.v, side.v, k)}, face: come2 ? Math.PI : s.phase === 'end' ? (s.pt > 1.7 ? 0.75 : 0.1) : 0, pose: {speed: come2 ? 1.6 : 0, mood: s.phase === 'end' ? 'smile' : jump > 0.3 ? 'laugh' : 'neutral', lookDown: s.phase === 'end' && s.pt > 1.7 ? 0.5 : 0, grip: s.phase === 'end' && !come2 ? 0.3 : 0.9, ...(s.phase === 'end' && !come2 ? {reachL: {u: 0.06, y: 1.14, v: 0.1}, /* the paper hangs at his side: it lay across the boy's throat, edge on (26.12.2026) */ reachR: {u: 0.72, y: 0.86, v: 0.1}} : {}), ...(jump > 0.3 ? {reachR: {u: 0.62, y: 2.05, v: 0.25}} : {})}} }
  const at = {u: s.dadU - s.x, y: 0, v: THRONG.ahead - come(s) * THRONG.d + s.far}
  return {at, face: 0, pose: {speed: 0, mood: 'neutral', grip: 1, reachR: {u: at.u + 0.12, y: 2 + 0.03 * Math.sin(s.t * 3), v: at.v + 0.08}}}
}
/** whoever turned round, whoever holds him, whoever lets him wait: the one who speaks */
const speaker = (s: ThrongS): string | null => { if (!s.turn) return null; const n = nameOf(s, s.turn.r, s.turn.j); return n }

function heroOf(s: ThrongS): ArenaActor {
  const at = heroAt(s), hand = s.pull ?? s.thru, y = s.early ? 1 : HAND_Y[s.v], arm = s.early ? 0.84 : 1 /* a boy of eight has a boy's arm */, moving = s.thru ? 1.3 : s.v === 'legs' && s.phase === 'go' ? 0.85 : 0, base: ArenaPose = {speed: moving, mood: 'neutral', lookDown: s.v === 'legs' ? -0.1 : -0.25, grip: 0.9}
  if (s.phase === 'end') {
    if (s.v === 'legs') return {at, face: 0, pose: {speed: 0, mood: s.pt > 1.2 ? 'smile' : 'worried', lookDown: s.pt > 1.45 ? 0 : -0.35, ...(s.pt > 1.45 ? {} : {grip: 0.8}), ...(s.pt > 1.45 ? {/* laid on his father's shoulder */ reachR: {u: 0.17, y: 1.03, v: 0.41}, grip: 0.3} : {reachR: {u: 0.12, y: 1.2, v: 0.4}})}}
    if (s.v === 'rows') return {at, face: s.pt > 1.7 ? -0.5 : 0, pose: {speed: 0, mood: s.end === 'over' && s.pt < 1.2 ? 'worried' : 'smile', lookDown: s.pt > 1.7 ? -0.45 : -0.1}}
    return s.end === 'across' ? {at, face: 0.7 * ease(clamp((s.pt - 2) / 0.8)), pose: {speed: 0, mood: s.pt > 1 ? 'smile' : 'neutral', panting: s.pt < 1.4, ...(s.pt > 1.2 ? {reachR: {u: at.u + 0.17, y: 1.24, v: at.v + 0.32}, grip: 1} : {})}} : {at, face: 0.4, pose: {speed: 0, mood: 'neutral', panting: true, lookDown: 0.1, reachL: {u: at.u - 0.06, y: 1.14, v: 0.3}, grip: 1}}
  }
  if (s.phase === 'part') { const down = clamp(s.pt / 0.6) * (1 - s.room); return {at, face: s.room > 0.4 ? 0.6 * Math.sin(s.pt * 2.2) : 0, pose: {...base, speed: s.pt < 0.9 ? 0.8 : 0, mood: 'worried', lean: 0.18 * down, lookDown: s.room > 0.4 ? -0.3 : 0.4, ...(s.room > 0.4 ? {} : {reachR: {u: at.u + 0.12, y: 1.05, v: at.v + 0.5}})}} }
  if (s.phase === 'swell') { const on = !!s.finger || s.hold, u = s.beside ? 0.24 : gapU(s, s.lane) + 0.12; return {at, face: 0, pose: {...base, speed: 0, mood: s.pt > 1 ? (on ? 'laugh' : 'surprised') : 'surprised', ...(on ? {reachR: {u, y: 1.05, v: s.beside ? 0.16 : THRONG.ahead - 0.16}, grip: 1} : {})}} }
  // the near hand is on the coat; the other one is out in front of him, or over what he hides
  const pose = {...base}
  if (s.twist === 'snag') return {at: {...at, v: at.v - 0.08}, face: 0.7, pose: {...pose, speed: 0, lean: -0.14, mood: 'surprised', lookDown: 0.4, reachL: {u: at.u - 0.12, y: 0.8, v: -0.2}}}
  const near = (p: L3): L3 => ({...p, u: clamp(p.u, at.u - 0.5 * arm, at.u + 0.5 * arm), v: Math.min(p.v, at.v + 0.6 * arm)}) // (as far as an arm goes with his back straight: he steps to a coat, he does not dive for it)
  const other: L3 = s.v === 'against' ? {u: at.u - 0.04, y: y + (s.twist === 'scarf' ? 0.01 : 0.05), v: at.v + 0.36 * arm} : {u: at.u + 0.02, y: y + 0.06, v: at.v + 0.42}
  if (hand && hand.side && s.slip < 0.62) { const j = hand.side < 0 ? hand.g - 1 : hand.g, him = throngBodies(s).find(b => b.id === s.row * 16 + mod(j, 16)), edge: L3 = {u: him ? him.u - hand.side * THRONG.half * 0.9 : gapU(s, hand.g), y, v: Math.max(at.v + 0.16, (him?.v ?? rowV(s, s.row)) - 0.12)}; Object.assign(pose, hand.side > 0 ? {reachR: near(edge), reachL: other} : {reachL: near(edge), reachR: other}, {grip: 1, lean: 0.1}) }
  else if (s.v === 'against') pose.reachL = other
  else if (s.pull) pose.reachR = near({u: gapU(s, s.pull.g), y, v: rowV(s, s.row) - 0.1})
  return {at, face: s.turn ? 0 : hand ? -0.5 * (hand.g - s.lane) * (1 - clamp(s.slip)) : 0, pose: {...pose, mood: s.turn ? 'surprised' : s.twist === 'scarf' ? 'worried' : 'neutral', ...(s.turn ? {lookDown: -0.45} : {})}}
}
function castOf(s: ThrongS): (ArenaActor & {who: string})[] {
  const out: (ArenaActor & {who: string})[] = [], dad = dadOf(s), right = rightGap(s), song = songOf(s), jump = jumpOf(s)
  if (dad) out.push({who: 'dad', ...dad})
  if (s.v === 'legs' && s.phase === 'end' && s.end === 'lost') out.push({who: 'big', at: {u: -0.72, y: 0, v: 0.55}, face: Math.PI + 0.92, pose: {speed: 0, mood: 'warm', lookDown: 0.4, ...(s.pt < 1.7 ? {gesture: 'wave' as const} : {})}})
  // the one who let him in among them: a hand on his shoulder when the place came down, a doorway when the street would not
  const with2 = s.phase === 'end' && s.end === 'over' ? 'man:4' : s.phase === 'end' && s.end === 'carried' ? 'man:3' : null
  if (with2) out.push({who: with2, at: {u: -0.62, y: 0, v: 0.12}, face: -0.9, pose: {speed: 0, mood: 'warm', lookDown: 0.4, ...(s.end === 'over' ? {reachR: {u: -0.14, y: 1.15, v: 0.04}, grip: 0.6} : {})}})
  for (const b of throngBodies(s)) { if (!b.near) continue
    const r = Math.floor(b.id / 16), j = b.id - r * 16, turned = !!s.turn && s.turn.r === r && mod(s.turn.j, 16) === j, kind = s.v === 'against' && r === s.row && (mod(right, 16) === j || mod(right - 1, 16) === j)
    out.push({who: b.near, at: {u: b.u, y: b.y, v: b.v}, face: b.face, pose: {speed: b.walk, mood: turned ? 'surprised' : jump > 0.3 ? 'laugh' : kind ? 'warm' : 'neutral', lookDown: turned ? 0.5 : kind && song < 0.4 ? 0.36 : s.v === 'against' ? -0.04 : 0.05, ...(jump > 0.3 ? {celebrate: true, joy: 1} : {}), ...(turned && s.v === 'against' ? {lean: 0.12} : {})}}) }
  return out
}
/** the lens at his shoulder, at his height: legs at five, backs at eight, faces that come at him later */
const EYE: Readonly<Record<ThrongV, {y: number; look: number; fov: number}>> = {legs: {y: 0.74, look: 0.8, fov: 63}, rows: {y: 1.42, look: 1.22, fov: 63}, against: {y: 1.5, look: 1.3, fov: 63}}
const at = (u: number, y: number, v: number): L3 => ({u, y, v})
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: FilmShot['cue']): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})

const DEF: Act3dDef<ThrongS> = {
  kind: 'throng', start: o => throngStart(o), step: throngStep, input: throngInput, tap: throngTap, stars: throngStars,
  result: s => { const id = 'script:through-crowd'; return resultOf(throngStars(s), {[`${id}:end`]: s.end ?? (s.v === 'legs' ? 'lost' : s.v === 'rows' ? 'over' : 'carried'), [`${id}:passed`]: s.passed, [`${id}:turned`]: s.turned, ...(s.v === 'legs' ? {[`${id}:saw-him`]: s.sight > 0, 'crowd:lost-shoes': true} : s.v === 'rows' ? {[`${id}:held-on`]: !!s.hung} : {[`${id}:scarf`]: s.shown > 5 ? 'seen' : 'hidden'})}) },
  words: s => ({goal: `story.act3d.throng.goal.${s.phase === 'end' ? `done.${s.end}` : s.phase === 'part' ? 'part' : s.phase === 'swell' ? (s.pt < 0.6 ? 'hush' : 'hold') : s.turn ? 'turn' : s.twist ?? (songOf(s) > 0.4 ? 'song' : s.v)}`, hint: `story.act3d.throng.hint.${s.v}`}),
  say: s => { const who = speaker(s), k = 'story.act3d.throng.say'
    if (s.phase === 'end') return s.v === 'against' ? (s.end === 'carried' && s.pt > 0.7 ? {key: `${k}.carried`, who: 'man:3'} : null) : s.end === 'lost' && s.pt < 1.6 ? {key: `${k}.big`, who: 'big'} : s.end === 'over' && s.pt < 1.5 ? {key: `${k}.over`, who: 'man:4'} : s.pt > 1.6 ? {key: `${k}.end.${s.end}`, who: 'dad'} : null
    if (who && s.turn) return {key: `${k}.${s.v}.${s.turn.n + 1}`, who}
    if (s.v === 'legs' && s.t < 2.2) return {key: `${k}.start`, who: 'dad'}
    if (s.v === 'against' && s.row === THRONG.giftRow && s.phase === 'go' && s.pull?.g === rightGap(s) && !s.turn) { const n = nameOf(s, s.row, s.pull.g); return n ? {key: `${k}.gift`, who: n} : null }
    return null },
  meter: s => { const n = THRONG.rows[s.v] + (s.lv > 1 ? 1 : 0); return s.phase === 'end' || s.phase === 'part' ? 1 : clamp(1 - s.left / n) },
  plane: () => ({n: {u: 0, y: 0, v: 1}, d: THRONG.ahead}), score: s => s.passed, clock: s => (s.v === 'legs' ? 17 * 60 + 20 : s.v === 'rows' ? 16 * 60 + 10 : s.early ? 17 * 60 + 10 : 20 * 60 + 40),
  scene: s => { const hand = s.pull ?? (s.thru && s.slip < 0.7 ? s.thru : null), y = HAND_Y[s.v], v = rowV(s, s.row), right = rightGap(s), wrongLane = own(s, s.row, 0, 7) < 0.5 ? right - 1 : right + 1
    return {k: 'throng', v: s.v, early: s.early, phase: s.phase, pt: s.pt, x: s.x, ground: s.ground + (s.row + come(s)) * THRONG.d, bodies: throngBodies(s),
      gap: hand && s.phase === 'go' ? {u: gapU(s, hand.g) + (hand.side || 0) * (s.pull ? s.pull.k / 2 : 0.12), y, v: v - 0.05, open: openOf(s), shut: songOf(s) > 0.4} : null, hint: hinted(s) ? {u: gapU(s, right), y, v: v - 0.05} : null,
      decoy: s.v !== 'against' && s.phase === 'go' && s.row > 2 && s.row % 3 !== 1 ? {u: gapU(s, wrongLane) + 0.04, y: s.v === 'legs' ? 0.52 : 1.62, v: v + THRONG.d - 0.24} : null, song: songOf(s), hush: s.phase === 'swell' && s.pt > -0.2 && s.pt < 1 ? 1 : 0, jump: jumpOf(s), room: s.room, exitV: THRONG.ahead + (s.left - come(s)) * THRONG.d,
      shoe: s.v === 'legs' && (s.phase === 'end' || (s.phase === 'part' && s.pt > 0.7)) ? {u: 0.34, y: s.phase === 'part' ? 0.18 * Math.max(0, Math.sin(Math.PI * clamp((s.pt - 0.7) / 0.5))) : 0, v: -0.42} : null, scarf: s.v !== 'against' ? null : s.twist === 'scarf' || s.end === 'across' ? 'out' : 'in', snag: s.twist === 'snag', dust: s.v === 'legs' ? (s.phase === 'part' ? 1 : 0.5) : 0, end: s.end} },
  hero: heroOf, cast: castOf,
  cam: (s, aspect) => { const tall = aspect < 1, E = EYE[s.v], fov = (n: number) => (tall ? n : n * 0.74)
    if (s.phase === 'end') return s.v === 'legs' ? {at: at(0.8, 1.35, -1.2), look: at(0, 0.8, 0.32), fov: fov(60), rate: 2.2} : s.v === 'rows' ? {at: at(0.35, 1.4, 1.38), look: at(0.16, 1.22, 0), fov: fov(60), rate: 2.2} : s.end === 'across' ? {at: at(0.35, 1.35, 1.35), look: at(-0.02, 1.2, -0.1), fov: fov(58), rate: 2.2} : {at: at(0.75, 1.35, 1.2), look: at(-0.25, 1.2, 0.05), fov: fov(62), rate: 2.2}
    if (s.phase === 'part' && s.pt > 1.2) return {at: at(0.5, 0.55, -0.95), look: at(-0.05, 0.85, 1), fov: fov(64), rate: 2.4}
    if (s.phase === 'swell' && s.beside) return {at: at(0.18, 1.62, -1.2), look: at(0.14, 1.3, 2.4), fov: fov(64), rate: 2.4}
    // it leans in as the gap opens, and is pushed up with everybody when they jump
    const lean = openOf(s) * 0.12, j = jumpOf(s)
    return {at: at(THRONG.lens.u, E.y + 0.12 * j, THRONG.lens.v + lean), look: at(0, E.look + 0.25 * j, THRONG.ahead), fov: fov(E.fov - 3 * openOf(s) + 4 * songOf(s)), rate: 4.5} },
}

export const THRONG_PLUG = plug<ThrongS>({
  id: THRONG_ID, kind: 'throng', def: DEF, home: 'street', family: 'find',
  controls: [{id: 'left', label: 'story.act3d.throng.ctl.left', keys: ['ArrowLeft', 'a']}, {id: 'go', label: 'story.act3d.throng.ctl.go', hold: true, keys: [' ', 'ArrowUp', 'w']}, {id: 'right', label: 'story.act3d.throng.ctl.right', keys: ['ArrowRight', 'd']}, {id: 'tuck', label: 'story.act3d.throng.ctl.tuck', keys: ['ArrowDown', 's']}],
  shows: (s, id) => (id === 'go' ? s.phase === 'swell' || (s.phase === 'go' && !s.twist) : id === 'tuck' ? !!s.twist : s.phase === 'go' && !s.twist),
  press: throngPress, value: (s, id) => (id === 'go' && s.phase === 'swell' ? clamp(s.held / 1.4) : null),
  cancel: s => { s.finger = null; s.hold = false; if (s.pull && !s.pull.auto) s.pull = null },
  // it is said until he has done it twice, and again only when the hand has to do something else
  cue: (s, L) => (s.phase === 'swell' && s.pt > 0.2 ? {line: L('throng-hold'), hot: !!s.finger || s.hold, value: clamp(s.held / 1.4)} : s.phase !== 'go' ? {line: ''} : s.twist ? {line: L(`throng-${s.twist}`), hot: true} : s.turn ? {line: ''} : songOf(s) > 0.4 && s.passed < 5 ? {line: L('throng-song')} : s.passed > 1 && s.idle < 2.4 ? {line: ''} : s.pull?.open || s.thru ? {line: L('throng-keep'), hot: true} : {line: L('throng-pull')}),
  calm: true,
  stat: s => ({key: `story.act3d.stat.throng${s.end ? `.${s.end}` : ''}`, vars: {n: String(s.passed)}}),
  entry: s => (s.v === 'legs' ? [
    // the whole end moves, seen from where his eyes are
    shot(1.8, [at(0.05, 0.5, -1.7), at(0, 0.75, 2), 62], [at(0.12, 0.62, -1.2), at(0, 0.7, 2.4), 56], 'crowd-roar'),
    // one thing in all of it that he knows
    shot(1.6, [at(0.02, 0.6, 0.42), at(0, 0.62, 2.5), 40], [at(0.02, 0.62, 0.52), at(0, 0.6, 2.5), 32], 'step'),
    shot(1.7, [at(0, 0.98, 0.72), at(-0.1, 0.98, -0.02), 58], [at(0.01, 0.94, 0.7), at(-0.1, 1.0, -0.02), 50], 'heart'),
  ] : s.v === 'rows' ? [
    shot(1.8, [at(0.5, 2.75, -1.9), at(0, 1.5, 5), 54], [at(0.3, 2.35, -1.5), at(0, 1.6, 6), 50], 'crowd-murmur'),
    // over all the heads, the only thing that is held like that
    shot(1.7, [at(-0.25, 2.2, 3.1), at(0.1, 2.08, 4.8), 42], [at(-0.1, 2.16, 3.4), at(0.1, 2.1, 4.8), 34], 'page'),
    shot(1.6, [at(0, 1.2, 0.72), at(-0.1, 1.16, -0.02), 60], [at(0.01, 1.14, 0.7), at(-0.1, 1.18, -0.02), 52], 'heart'),
  ] : [
    shot(1.8, [at(0.5, 2.5, -1.8), at(0, 1.5, 5), 52], [at(0.3, 2.1, -1.5), at(0, 1.5, 5), 48], 'drum'),
    // a hand over what must not be seen
    shot(1.7, [at(0, 1.22, 0.72), at(-0.1, 1.12, -0.02), 56], [at(0.01, 1.14, 0.7), at(-0.1, 1.08, -0.02), 46], 'heart'),
    shot(1.6, [at(0.3, 2.3, 0.2), at(0, 1.9, 9), 48], [at(0.2, 2.45, 0.7), at(0, 1.9, 11), 42], 'step'),
  ]),
  exit: (s, _hero, good) => (s.v === 'legs' ? good ? [shot(4.5, /* both of them over the card: his father's face is the prize (it was cut at the moustache, 25.12.2026) */ [at(0.8, 1.35, -1.2), at(0, 0.74, 0.32), 58], [at(0.55, 2.6, -1.35), at(0, 0.55, 0.4), 52], 'keep')]
    // his shoe, and past it the two of them
    : [shot(4.5, [at(0.62, 0.3, -0.92), at(0.05, 0.6, 0.35), 54], [at(0.75, 0.42, -0.98), at(0.02, 0.75, 0.4), 46], 'heart')]
    : s.v === 'rows' ? good ? [shot(4.5, /* the two of them from the front, looking at each other: it was two backs (26.12.2026) */ [at(-0.2, 1.42, 1.5), at(0.2, 1.36, -0.04), 56], [at(-0.28, 1.5, 1.85), at(0.2, 1.32, -0.04), 58], 'crowd-swell')]
      : [shot(4.5, [at(-0.1, 1.4, 1.35), at(0.1, 1.25, 0), 48], [at(0.3, 2.9, 2.2), at(0.05, 1.0, 0), 54], 'keep')]
      : good ? [shot(4.5, [at(0.5, 1.45, 1.9), at(0, 1.02, -0.1), 52], [at(0.6, 1.5, 2.7), at(0, 1.0, -0.6), 44], 'keep')]
        : [shot(4.5, [at(0.7, 1.35, 1.15), at(-0.25, 1.15, 0.05), 54], [at(0.6, 2.8, 2.4), at(-0.2, 0.9, 0), 50], 'door')]),
  track: 'steps-to-the-terrace',
  // under the coats it is a sound from another room; for one second there is none; then all of it
  air: (s, phase) => (phase === 'result' ? {name: s.v === 'against' ? 'crowd-real-murmur' : 'crowd-real-after', level: s.v === 'against' ? 0.12 : 0.35} : s.phase === 'swell' ? (s.pt < 1 ? {name: 'crowd-real-murmur', level: s.pt < 0 ? 0.2 : 0.02} : {name: 'crowd-real-goal', level: 0.8}) : s.phase === 'end' ? {name: 'crowd-real-murmur', level: 0.12} : s.v === 'legs' ? {name: 'crowd-real-build', level: s.phase === 'part' ? 0.08 : 0.32} : s.v === 'rows' ? {name: 'crowd-real-murmur', level: 0.36} : {name: songOf(s) > 0.3 ? 'crowd-real-build' : 'crowd-real-murmur', level: 0.1 + 0.4 * songOf(s)}),
  demo: 1.1, mouth: who => (who === 'dad' ? 1.95 : who === 'big' ? 1.85 : 2.0),
  guide: ['Slip in', 'Thumb into the gap. Pull one body aside, and hold.', 'Put your thumb between two bodies and pull one aside, gently. The gap is open while you hold. Pull too far and he turns round. Stand still and the crowd takes you along.'],
  words: {
    'story.act.through-crowd.title': 'Through the bodies',
    'story.act.through-crowd.title.legs': 'The wave', 'story.act.through-crowd.title.rows': 'Folded in four', 'story.act.through-crowd.title.against': 'The upside-down city',
    'story.act.through-crowd.cut.1': 'Backs. Hundreds of them.', 'story.act.through-crowd.cut.2': 'One paper, folded in four', 'story.act.through-crowd.cut.3': 'And you, behind all of them',
    'story.act.through-crowd.cut.1.legs': 'The whole end is moving',
    'story.act.through-crowd.cut.2.legs': 'One bag that you know',
    'story.act.through-crowd.cut.3.legs': 'And you, as high as a knee',
    'story.act.through-crowd.cut.1.against': 'All of them, coming this way',
    'story.act.through-crowd.cut.2.against': 'The scarf goes inside',
    'story.act.through-crowd.cut.3.against': 'Your stop is over there',
    // the afternoon in the other street: the shirt is inside out, and it is a ground he is on his way to
    'story.act.through-crowd.cut.2.against-day': 'Seams out, scarf inside', 'story.act.through-crowd.cut.3.against-day': 'The ground is behind them',
    'story.act.through-crowd.story.kept': 'You came out of it without your shoes, and you never lost sight of him.', 'story.act.through-crowd.story.lost': 'For one minute you were nobody’s. Then a hand came down through all of it.', 'story.act.through-crowd.story.before': 'You got to him before the goal. He did not look, he only made room.', 'story.act.through-crowd.story.goal': 'You were among strangers when it went in. Every one of them hugged you.', 'story.act.through-crowd.story.over': 'A man you did not know held you up, and over all the heads Dad saw you.', 'story.act.through-crowd.story.across': 'You went through all of them. On the other side it was quiet.', 'story.act.through-crowd.story.carried': 'The street took you back one corner. You waited in a doorway till the song was gone.',
    'story.act3d.do.through-crowd': 'Find him among the backs',
    'story.act3d.do.through-crowd.legs': 'Follow Dad’s bag', 'story.act3d.do.through-crowd.rows': 'Find Dad’s newspaper', 'story.act3d.do.through-crowd.against': 'Get across, scarf hidden',
    'story.act3d.how.throng': 'Thumb into a gap, pull aside, hold',
    'story.act3d.tap.throng': 'Next gap',
    'story.act3d.score.throng': 'People passed',
    'story.act3d.stat.throng': 'Went past {n}',
    'story.act3d.stat.throng.kept': 'Past {n} pairs of legs, and you saw him all the way', 'story.act3d.stat.throng.lost': 'Past {n} pairs of legs. Lost, and found', 'story.act3d.stat.throng.before': 'Past {n} backs, and there before the goal', 'story.act3d.stat.throng.goal': 'Past {n} backs, with a goal on the way', 'story.act3d.stat.throng.over': 'Past {n} backs. He saw you first', 'story.act3d.stat.throng.across': 'Past {n} of them, and across', 'story.act3d.stat.throng.carried': 'Past {n} of them, and one corner back',
    'story.act3d.throng.goal.legs': 'After the bag', 'story.act3d.throng.goal.rows': 'Go to the folded paper', 'story.act3d.throng.goal.against': 'Now. They take a breath', 'story.act3d.throng.goal.song': 'They sing. Wait', 'story.act3d.throng.goal.turn': 'Too hard. He turned round', 'story.act3d.throng.goal.snag': 'Let go of the coat', 'story.act3d.throng.goal.scarf': 'Swipe down: scarf inside', 'story.act3d.throng.goal.hush': 'Nobody is breathing', 'story.act3d.throng.goal.hold': 'Hold on', 'story.act3d.throng.goal.part': 'Where is he?',
    'story.act3d.throng.goal.done.kept': 'There he is', 'story.act3d.throng.goal.done.lost': 'Found', 'story.act3d.throng.goal.done.before': 'Beside him', 'story.act3d.throng.goal.done.goal': 'Beside him', 'story.act3d.throng.goal.done.over': 'He saw you', 'story.act3d.throng.goal.done.across': 'Across', 'story.act3d.throng.goal.done.carried': 'Let them go by',
    'story.act3d.throng.hint.legs': 'There is more than one bag in here.', 'story.act3d.throng.hint.rows': 'His is folded. The open one is somebody else’s.', 'story.act3d.throng.hint.against': 'Somebody in every row looks at you kindly.',
    'story.act3d.throng.say.start': '“Hold on to me!”',
    'story.act3d.throng.say.legs.1': '“Hey! There is a kid down here.”', 'story.act3d.throng.say.legs.2': '“Whose is this one?”', 'story.act3d.throng.say.legs.3': '“Those are my trousers, sweetie.”',
    'story.act3d.throng.say.rows.1': '“Easy, kid. The coat is new.”', 'story.act3d.throng.say.rows.2': '“Where are you off to? Now?”', 'story.act3d.throng.say.rows.3': '“Now? It is a corner!”',
    'story.act3d.throng.say.against.1': '“Wrong way, friend.”', 'story.act3d.throng.say.against.2': '“Easy. We are all going home.”', 'story.act3d.throng.say.against.3': '“What have you got in there?”',
    'story.act3d.throng.say.gift': '“Go on, son. Through here.”', 'story.act3d.throng.say.big': '“Hey. Whose are you?”', 'story.act3d.throng.say.over': '“Whose kid is this? He is up here!”', 'story.act3d.throng.say.carried': '“Stand here a minute. It will pass.”',
    'story.act3d.throng.say.end.kept': '“You saw me the whole time?”', 'story.act3d.throng.say.end.lost': '“Got you. And one shoe.”', 'story.act3d.throng.say.end.before': '“You came.”', 'story.act3d.throng.say.end.goal': '“Did you see it?”', 'story.act3d.throng.say.end.over': '“Best seat here, and he takes it.”',
    'story.act3d.throng.ctl.left': 'Left', 'story.act3d.throng.ctl.go': 'Through', 'story.act3d.throng.ctl.right': 'Right', 'story.act3d.throng.ctl.tuck': 'Let go',
    'story.act3d.call.throng-wrong.legs': 'Not his bag', 'story.act3d.call.throng-wrong.rows': 'Not that way', 'story.act3d.call.throng-wrong.against': 'Pushed aside', 'story.act3d.call.throng-swept.legs': 'Carried along', 'story.act3d.call.throng-swept.rows': 'Carried along', 'story.act3d.call.throng-swept.against': 'Carried back', 'story.act3d.call.throng-snag': 'The scarf!', 'story.act3d.call.throng-free': 'Free', 'story.act3d.call.throng-scarf': 'The scarf is out', 'story.act3d.call.throng-tuck': 'Hidden', 'story.act3d.call.throng-across': 'Across', 'story.act3d.call.throng-dad': 'Dad', 'story.act3d.call.throng-seen': 'He saw you', 'story.act3d.call.throng-goal': 'Goal!', 'story.act3d.call.throng-held': 'You held on', 'story.act3d.call.throng-shoe': 'A shoe!', 'story.act3d.call.throng-found': 'Found',
    'story.act.cue.throng-pull': 'Thumb in a gap, pull aside', 'story.act.cue.throng-keep': 'Keep holding', 'story.act.cue.throng-song': 'Wait for their breath', 'story.act.cue.throng-hold': 'Finger down. Hold on', 'story.act.cue.throng-snag': 'Lift your finger', 'story.act.cue.throng-scarf': 'Swipe down',
  },
})
