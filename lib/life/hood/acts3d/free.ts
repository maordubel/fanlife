/**
 * LIFE · the acts in the street — IS THIS FREE? (`is-it-free`, a place on the bench kept with a scarf; court of 31.12.2026).
 * He came early. The scarf lies on the plank beside him and keeps a place, and everybody who comes asks. They point at a
 * place and he answers with his head: a thumb to the side is a no, a thumb down is a yes, and his head goes with the thumb.
 *
 *   ask    one after another, each points: at the scarf (no) or at the empty wood on his other side (yes). Some ask twice, one
 *          is already on his way down, one points at both. A wrong yes sits down on the scarf, and a quick no gets him up again
 *   elder  the last one is old, and it is not the scarf he asks about: it is the boy's own place. No clock, and no wrong answer
 *   end    the scarf kept its place; or that, and his own given away; or he slid over and sat on it himself
 *
 * No clock and no kick-off. Nobody shouts, nobody is sent off and nobody touches him. All of them ask “free?” and never
 * “taken?”: the other word would turn a yes into a no. A head thrown up and nothing after it is a no as well (it is one in
 * Greece). Pure and deterministic; `rush-render/acts/free.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const FREE_ID = 'is-it-free'
export type FreeV = 'hers' | 'open'
export type FreeEnd = 'kept' | 'gave' | 'onit'
type Kind = 'plain' | 'pass' | 'sure' | 'slow' | 'both' | 'drift'
/** where somebody stands who asks: at the end of the bench, behind the empty wood, or behind the two of them */
type Spot = 'aisle' | 'behind' | 'mid'
type Ph = 'gap' | 'in' | 'ask' | 'down' | 'rise' | 'sit' | 'sat' | 'leave' | 'take'
/** the plank, metres: a man sits on it with his feet on the ground, a boy has a board under his */
export const PLANK = {y: 0.41, v: 0.2, thick: 0.05} as const
/** the middles of the places along it, for a boy; a grown man and all that is round him is `big` times as far apart */
export const AT = {me: -0.24, kept: 0.24, free: -0.64, aisle: 0.65, end: 0.5} as const
const BIG = 1.18
export const FREE = {/** askers before the old man */ n: [7, 8, 9, 10], /** seconds: walking up, a hand going out, and how long it waits */ in: 0.55, point: 0.35, wait: [2.6, 2.2, 1.9, 1.6], teach: 6, gap: [0.7, 0.55, 0.42, 0.34], /** before this nobody can have read the hand, and a thumb that was so much too early still counts */ blind: 0.12, early: 0.4,
  /** going down on it, and sitting there till he sees what he sits on */ down: 1.4, slow: 2.6, sit: 0.5, sat: 1.5, /** two answers in one breath are none */ muddle: 0.5, /** a thumb rests so long between two answers */ rest: 0.25, up: 0.25, /** parts of the glass's short side: 28 of a phone's 390 */ far: 0.072, /** nobody answers: the line comes back */ hint: 7,
  leave: 1.45, take: 2.45, elder: 1.5, sure: 0.55, end: {kept: 3, gave: 4.6, onit: 3.4}} as const

type Asker = {i: number; k: Kind; who: string; spot: Spot; /** what is true of each place he points at: is it free */ ans: readonly boolean[]; n: number; line: string; ph: Ph; pt: number; again: number; /** he shrugged at him once */ shrug: boolean; /** where he stood, and how far down he was, when that changed */ was: L3 | null; low: number; /** how often he had a yes and a no at once, and how long after the last one he comes */ mud: number; gap: number; /** what he goes away with */ mood: ArenaPose['mood']}
type Ges = {k: 'yes' | 'no' | 'shrug'; t: number; dir: number; /** it was the empty wood that was asked about */ wood: boolean}
export type FreeS = Act3dState & {kind: 'free'; v: FreeV; aspect: number; phase: 'ask' | 'elder' | 'end'; pt: number; still: boolean; /** how far apart things are, and how high the board under his feet */ g: number; rise: number
  i: number; plan: readonly Kind[]; now: Asker; olds: Asker[]; /** asked, answered as they are, and wrong */ right: number; miss: number; lost: number; muddles: number
  /** the thumb: where it began (it goes along after a while), where it is, whether it may answer, and since when it rests */ down: boolean; ax: number; ay: number; x: number; y: number; armed: boolean; rest: number; up: number | null; fired: 'x' | 'y' | null
  /** his head: to the side and down, and how fast */ hx: number; hy: number; vx: number; vy: number; ges: Ges | null; gx: number
  buf: {yes: boolean; t: number} | null; last: {yes: boolean; t: number; i: number; n: number; ok: boolean} | null; auto: boolean; touched: boolean; idle: number
  /** what he said to the old man, till it stands; and how long only the help has been asked */ el: {yes: boolean; t: number; t0: number} | null; mine: boolean; way: FreeEnd | null; /** seconds since the free wood was taken for good */ full: number
  said: {key: string; who: string; t: number; for: number} | null}
export type FreeScene = {k: 'free'; v: FreeV; g: number; rise: number; phase: FreeS['phase']; pt: number; /** the place that is asked about, and how surely */ lit: {u: number; k: number}; /** how full the stand is */ fill: number; scarf: 'place' | 'under' | 'neck'; /** how hard somebody sits on it */ press: number; stick: 'stand' | 'sit' | null; way: FreeEnd | null; still: boolean; done: boolean; seed: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** which way he is turned who goes from one spot to another */
const toward = (a: {u: number; v: number}, b: {u: number; v: number}) => Math.atan2(-(b.u - a.u), b.v - a.v)
/** three bodies for everybody who asks, and by the time one is back the one he was has gone */
const BODIES = ['man:3', 'guard:0', 'man:0'] as const, OLD = 'man:6'
/** how high the wood would be that he sits on with his feet on the ground (measured on the bodies: a boy of 1.16 to a man) */
const seatOf = (tall: number) => (tall < 1.5 ? 0.28 + (tall - 1.16) * 0.147 : lerp(0.33, 0.412, clamp((tall - 1.5) / 0.28)))
/** the top of what lies on the kept place */
export const topOf = (v: FreeV) => PLANK.y + (v === 'hers' ? 0.085 : 0.045)

/* ─── who comes ─── */
const ANS: Record<Kind, readonly boolean[]> = {plain: [false], pass: [true], sure: [false, false], slow: [false, false], both: [false, true], drift: [false]}
const POOL: readonly (readonly Kind[])[] = [['sure', 'pass', 'slow', 'pass', 'plain'], ['sure', 'pass', 'slow', 'both', 'pass', 'plain'], ['sure', 'pass', 'slow', 'both', 'drift', 'pass', 'plain'], ['sure', 'pass', 'slow', 'both', 'drift', 'drift', 'pass', 'sure']]
/** never more than three of one answer in a row, so that no thumb goes to sleep */
const lively = (l: readonly Kind[]) => { let n = 0, was: boolean | null = null; for (const a of l.flatMap(k => ANS[k])) { n = a === was ? n + 1 : 1; was = a; if (n > 3) return false } return true }
export function planOf(seed: number, level: number): Kind[] {
  const r = seeded(seed * 53 + 11), rest = [...lv(POOL, level)]
  for (let go = 0; go < 40; go++) { for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j]!, rest[i]!] } if (lively(['plain', 'pass', ...rest])) break }
  return ['plain', 'pass', ...rest]
}
function comer(s: Pick<FreeS, 'seed' | 'plan'>, i: number): Asker {
  const k = s.plan[Math.min(i, s.plan.length - 1)]!, r = seeded(s.seed * 17 + i * 101 + 3); r()
  // (whoever points at two of them does it in one order or the other, and so does the hand that changes its mind)
  const swap = r() < 0.5, ans = k === 'both' && swap ? [true, false] : k === 'drift' ? [swap] : ANS[k]
  return {i, k, who: BODIES[i % 3]!, spot: k === 'pass' ? 'behind' : k === 'both' || k === 'drift' ? 'mid' : 'aisle', ans, n: 0, line: k === 'both' ? 'family' : k === 'slow' ? 'slow' : r() < 0.5 ? 'free1' : 'free2', ph: 'gap', pt: 0, again: 0, shrug: false, was: null, low: 0, mud: 0, gap: 0.8 + 0.9 * r(), mood: 'neutral'}
}
type StartO = {act: FreeS['act']; seed: number; level: number; v?: string; still?: boolean; /** his height today, if whoever opens it knows it: the board under his feet is as high as he needs */ tall?: number}
export function start(o: StartO): FreeS {
  const v: FreeV = o.v === 'hers' ? 'hers' : 'open', tall = o.tall ?? (v === 'hers' ? 1.387 : 1.78), gap = PLANK.y - seatOf(tall), plan = planOf(o.seed, o.level), now = comer({seed: o.seed, plan}, 0)
  return {act: o.act, kind: 'free', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, v, aspect: 0.46, phase: 'ask', pt: 0, still: !!o.still, g: tall < 1.55 ? 1 : BIG, rise: gap < 0.055 ? 0 : Math.max(0.105, gap),
    i: 0, plan, now, olds: [], right: 0, miss: 0, lost: 0, muddles: 0, down: false, ax: 0, ay: 0, x: 0, y: 0, armed: true, rest: 0, up: null, fired: null, hx: 0, hy: 0, vx: 0, vy: 0, ges: null, gx: 0, buf: null, last: null, auto: false, touched: false, idle: 0, el: null, mine: false, way: null, full: 0, said: null}
}

/* ─── what an answer does ─── */
const say1 = (s: FreeS, key: string, who: string, sec = 1.5) => { s.said = {key, who, t: s.t, for: sec} }
const free = (a: Asker) => a.ans[a.n]!, teach = (a: Asker) => a.i < 2
const patience = (s: FreeS, a: Asker) => (a.k === 'slow' ? 0.5 : teach(a) ? FREE.teach : lv(FREE.wait, s.lv)) + (a.k === 'drift' ? 0.75 : 0) + (a.shrug ? 0.6 : 0)
const phase = (a: Asker, ph: Ph, pt = 0) => { a.ph = ph; a.pt = pt }
const hears = (a: Asker) => (a.ph === 'ask' && a.pt >= FREE.blind) || a.ph === 'down' || a.ph === 'sit' || a.ph === 'sat'
/** from where he is now, whatever comes next */
const stands = (s: FreeS, a: Asker) => { a.low = a.ph === 'down' ? clamp(a.pt / downFor(a)) : 0; a.was = asker(s, a)?.at ?? null }, downFor = (a: Asker) => (a.k === 'slow' ? FREE.slow : FREE.down)
/** he is done with: he goes, or he sits down on the free wood, and the next one comes */
function off(s: FreeS, takes: boolean, key: string, mood: Asker['mood']): void {
  const a = s.now; stands(s, a); a.mood = mood; phase(a, takes ? 'take' : 'leave'); say1(s, key, a.who); s.olds.push(a); if (s.olds.length > 2) s.olds.shift(); s.i++; s.buf = null
  if (s.i < s.plan.length) s.now = comer(s, s.i); else { s.phase = 'elder'; s.pt = 0; s.auto = s.mine = false; s.idle = 0 }
}
const asks = (s: FreeS, line: string, wait = -0.25) => { s.now.line = line; phase(s.now, 'ask', wait) }
/** answered as it is: the next place he points at, or he is done */
function good(s: FreeS): ActCue[] {
  const a = s.now, was = a.ph; if (!a.again) s.right++
  if (a.n + 1 < a.ans.length) { a.n++; if (was === 'down') { stands(s, a); phase(a, 'rise'); return ['tick'] } if (a.k === 'slow') { phase(a, 'down'); return ['tick'] } asks(s, a.k === 'sure' ? 'sure' : 'there', -FREE.sure); return ['tick'] }
  const takes = a.ans.includes(true); off(s, takes, takes ? 'thanks' : 'no-ok', takes ? 'smile' : 'neutral'); return [takes ? 'mat' : 'step']
}
function answer(s: FreeS, yes: boolean, dir = 1): ActCue[] {
  if (s.done || s.phase === 'end') return []; s.idle = 0; s.ges = {k: yes ? 'yes' : 'no', t: 0, dir, wood: s.phase === 'ask' && s.now.spot !== 'aisle' && free(s.now)}
  // the old man: he has a breath to think again, and then it stands
  if (s.phase === 'elder') { if (s.pt >= FREE.elder + 0.2) { if (s.el?.yes !== yes) s.el = {yes, t: s.t, t0: s.el?.t0 ?? s.t}; return ['tick'] } return [] }
  const l = s.last, sits = s.now.ph === 'sit' || s.now.ph === 'sat' || s.now.ph === 'down'
  if (l && l.yes !== yes && s.t - l.t < FREE.muddle && !sits) {
    // yes and no in one breath: whoever asked turns back and asks again
    if (l.i === s.i - 1 && s.olds[s.olds.length - 1]?.i === l.i) { s.now = s.olds.pop()!; s.i = l.i; s.phase = 'ask' }
    if (s.now.i === l.i) { if (l.ok) s.right--; s.now.n = l.n; s.now.mood = 'neutral'; if (++s.muddles > 1) s.miss++; s.last = s.buf = null; if (++s.now.mud > 2) { off(s, false, 'no-ok', 'neutral'); return ['stamp-miss'] } asks(s, s.now.line); say1(s, 'muddled', s.now.who, 1.3); return ['stamp-miss'] }
  }
  const a = s.now; if (!hears(a)) { s.buf = {yes, t: s.t}; return [] }
  s.buf = null; s.last = {yes, t: s.t, i: s.i, n: a.n, ok: !a.again && yes === free(a)}
  if (a.ph === 'sit' || a.ph === 'sat') { if (yes) return []; off(s, false, 'oops', 'surprised'); return ['flap'] }
  if (yes === free(a)) return good(s)
  if (yes) { // on the scarf. The first one of all only asks again
    if (teach(a) && !a.again) { a.again++; asks(s, 'free1', -0.4); return ['stamp-miss'] }
    s.miss++; stands(s, a); phase(a, 'sit'); return ['stamp-miss'] }
  if (!teach(a)) s.miss++
  if (++a.again > (teach(a) ? 2 : 1)) { if (teach(a)) s.miss++; off(s, false, 'no-ok', 'neutral'); return ['stamp-miss'] }
  asks(s, 'free1', -0.4); return ['stamp-miss']
}
/** half to the side and half down: he shrugs too, and it costs nothing; once with each of them */
function shrug(s: FreeS): ActCue[] { s.idle = 0; const a = s.now; s.ges = {k: 'shrug', t: 0, dir: 1, wood: false}; if (s.phase !== 'ask' || a.ph !== 'ask' || a.shrug) return []; a.shrug = true; say1(s, 'shrug', a.who, 1.1); return ['tick'] }
function end(s: FreeS, way: FreeEnd): ActCue[] { s.phase = 'end'; s.pt = 0; s.way = way; s.said = null; s.down = s.auto = false; s.up = null; return [way === 'onit' ? 'mat' : 'keep'] }

/* ─── the thumb ─── */
/** what is not as wide as it is high is measured by the same thumb: parts of the short side */
const on = (s: FreeS, p: {x: number; y: number}) => ({x: p.x * Math.max(1, s.aspect), y: p.y / Math.min(1, s.aspect)})
function moved(s: FreeS): ActCue[] {
  const ex = s.x - s.ax, ey = s.y - s.ay, X = Math.abs(ex), Y = Math.abs(ey), far = Math.hypot(ex, ey); if (far < FREE.far) return []
  const side = X >= Y * 1.3 ? 'x' : Y >= X * 1.3 ? 'y' : null
  // down after up is the nod it began as
  if (s.up !== null) { if (side === 'y' && ey > 0) { s.up = null; return fire(s, 'y', true) } if (side === 'x') { s.up = null; return fire(s, 'x', false) } return [] }
  // he has answered, and is on his way back with the thumb: only another way altogether is another answer
  if (!s.armed) { s.rest = 0; const other = s.fired === 'x' ? Y >= X * 1.8 && ey > 0 : s.fired === 'y' ? X >= Y * 1.8 : false; if (!other || far < FREE.far * 1.5) return [] }
  if (!side) { s.armed = false; s.fired = null; s.ax = s.x; s.ay = s.y; return shrug(s) }
  if (side === 'y' && ey < 0) { s.up = 0; s.ax = s.x; s.ay = s.y; return [] }
  return fire(s, side, side === 'y')
}
const fire = (s: FreeS, side: 'x' | 'y', yes: boolean): ActCue[] => { const dir = Math.sign(s.x - s.ax) || 1; s.fired = side; s.armed = false; s.rest = 0; s.ax = s.x; s.ay = s.y; return answer(s, yes, dir) }
function input(s: FreeS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect; if (s.done || s.phase === 'end') { s.down = false; return [] }
  const p = on(s, i.p)
  if (i.k === 'down') { s.touched = s.mine = true; s.auto = false; s.idle = 0; s.down = true; s.armed = true; s.fired = null; s.up = null; s.ax = s.x = p.x; s.ay = s.y = p.y; return [] }
  if (!s.down) return []; s.x = p.x; s.y = p.y; const ev = moved(s)
  if (i.k === 'up') s.down = false // (a head thrown up is still waiting for what comes after it)
  return ev
}
/** the way without a thumb: he looks at whoever asks and gives him the plain answer. The old man is not answered for him */
function tap(s: FreeS): ActCue[] {
  if (s.done || s.phase === 'end') return []; s.assist = s.touched = true; s.down = false; s.up = null
  if (s.phase === 'elder') { s.idle = 0; return !s.mine && !s.el && s.pt > FREE.elder + 5 ? answer(s, false) : [] }
  s.auto = true; return []
}
function press(s: FreeS, id: string, down: boolean): ActCue[] {
  if (!down || s.done || s.phase === 'end') return []; s.touched = s.mine = true; s.auto = false; s.down = false; s.up = null
  // (the head has to come back before it goes again, the same as with a thumb)
  if (s.ges && s.ges.t < FREE.rest && (s.ges.k === 'yes') === (id === 'yes')) return []
  return answer(s, id === 'yes', s.i % 2 ? -1 : 1)
}

function head(s: FreeS, dt: number): void {
  let x = 0, y = 0; if (s.down) { x = clamp(((s.x - s.ax) / 0.16) * 0.7, -0.75, 0.75); y = clamp(((s.y - s.ay) / 0.2) * 0.35, -0.3, 0.4); const k = 1 - Math.exp(-dt * 6); s.ax = lerp(s.ax, s.x, k); s.ay = lerp(s.ay, s.y, k) }
  // whatever the thumb did, the answer is a whole one: twice to the side, or down and once more
  if (s.ges) { const q = s.ges, k = q.t; q.t += dt; const w = Math.exp(-k * 1.9) * (1 - smooth((k - 0.75) / 0.2)); if (q.k === 'no') x = clamp(x * 0.4 + q.dir * 0.72 * w * Math.cos(k * 14.5), -0.8, 0.8); else if (q.k === 'yes') y = clamp(y * 0.4 + 0.46 * w * (0.45 + 0.55 * Math.cos(k * 13)), -0.3, 0.44); else x = 0.16 * w * Math.sin(k * 9); if (k > 0.95) s.ges = null }
  // a spring at nine a second that runs a little past
  for (let n = 0; n < 4; n++) { const h = dt / 4, w = 28; s.vx += ((x - s.hx) * w * w - 1.3 * w * s.vx) * h; s.vy += ((y - s.hy) * w * w - 1.3 * w * s.vy) * h; s.hx += s.vx * h; s.hy += s.vy * h }
}
function step(s: FreeS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], a = s.now; s.t += dt; s.pt += dt; s.idle += dt; head(s, dt)
  if (s.said && s.t - s.said.t > s.said.for) s.said = null
  if (!s.armed && s.down) { s.rest += dt; if (s.rest >= FREE.rest) { s.armed = true; s.fired = null; s.ax = s.x; s.ay = s.y } }
  if (s.up !== null) { s.up += dt; if (s.up >= FREE.up) { s.up = null; s.fired = 'y'; s.armed = false; s.rest = 0; ev.push(...answer(s, false)) } }
  for (const q of s.olds) { const t = q.pt; q.pt += dt; if (q.ph === 'take' && t < sitsAt(q) && q.pt >= sitsAt(q)) ev.push('mat') }
  s.olds = s.olds.filter(q => q.pt < (q.ph === 'take' ? FREE.take + (q.spot === 'mid' ? 0.4 : 0) : FREE.leave))
  const look = s.phase === 'end' ? 0 : s.phase === 'elder' ? 0.55 : a.ph === 'gap' ? 0.1 : {aisle: a.ph === 'ask' || a.ph === 'in' ? 0.5 : 0.42, behind: -0.42, mid: 0.12}[a.spot]; s.gx += (look - s.gx) * (1 - Math.exp(-dt * 5))
  if (s.phase !== 'ask' && !s.olds.some(q => q.who === spareOf(s))) s.full += dt
  if (s.phase === 'end') { if (s.way === 'gave' && s.pt - dt < SWAP.sits && s.pt >= SWAP.sits) ev.push('mat'); if (s.pt >= FREE.end[s.way!]) { s.done = true; ev.push('objective') } return ev }
  if (s.phase === 'elder') { if (s.pt - dt < 0.7 && s.pt >= 0.7) ev.push('stamp'); if (s.el && (s.t - s.el.t > 0.55 || s.t - s.el.t0 > 2)) ev.push(...end(s, s.el.yes ? 'gave' : 'kept')); return ev }
  a.pt += dt
  switch (a.ph) {
    case 'gap': if (a.pt >= lv(FREE.gap, s.lv) * a.gap) { phase(a, 'in'); ev.push('step') } break
    case 'in': if (a.pt >= inFor(a)) phase(a, 'ask'); break
    case 'ask': {
      if (s.buf && a.pt >= FREE.blind) { const b = s.buf; s.buf = null; if (s.t - b.t <= FREE.early + 0.05) { ev.push(...answer(s, b.yes)); break } }
      if (s.auto && a.pt >= (a.k === 'drift' ? 1.15 : 0.6)) { s.auto = false; ev.push(...answer(s, free(a))); break }
      if (a.pt < FREE.point + patience(s, a)) break
      // nobody has laid a finger on it yet: he only asks again. After that a hand that gets no answer goes down on the scarf, and from the free wood it goes away
      if (!s.touched) asks(s, a.line === 'free1' ? 'free2' : 'free1'); else if (!free(a)) phase(a, 'down'); else if (a.again++ < 1) asks(s, 'free1'); else { s.miss++; off(s, false, 'no-ok', 'neutral') }
      break }
    case 'rise': if (a.pt >= 0.55) phase(a, 'down', RISEN * downFor(a)); break
    case 'down': if (s.auto && a.pt > 0.3) { s.auto = false; ev.push(...answer(s, false)) } else if (a.pt >= downFor(a)) { s.miss++; stands(s, a); phase(a, 'sit', FREE.sit * 0.6) } break
    case 'sit': if (a.pt >= FREE.sit) { phase(a, 'sat'); ev.push('mat') } break
    case 'sat': if (s.auto && a.pt > 0.3) { s.auto = false; ev.push(...answer(s, false)) }
      // he finds out by himself what he is sitting on; the second time the boy has had enough of it, and slides over
      else if (a.pt >= FREE.sat) { s.lost++; off(s, false, 'scarf', 'surprised'); ev.push('flap'); if (s.lost > 1) ev.push(...end(s, 'onit')) } break
  }
  return ev
}
/** how far down he still is when he goes down again */
const RISEN = 0.12
const inFor = (a: Asker) => (a.spot === 'mid' ? 0.8 : FREE.in), sitsAt = (a: Asker) => 1.05 + (a.spot === 'mid' ? 0.4 : 0)

/* ─── what became of it ─── */
export const freeStars = (s: FreeS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : s.way === 'onit' ? 1 : s.miss <= 1 && !s.lost ? 3 : 2) as Stars)

/* ─── the picture ─── */
/** from in front, a little over the eyes of whoever sits: the scarf in the middle of it, the empty wood at one side, the end of the bench at the other */
export function freeCam(s: Pick<FreeS, 'g'> & {phase?: FreeS['phase']}, aspect: number): ArenaCam {
  const tall = aspect < 1, d = -3.6 * s.g; return tall ? {at: p3(0.02, 1.47, d), look: p3(0.02, 0.72, 0), fov: 54, rate: 3} : {at: p3(0.02, 1.4, d), look: p3(0.02, 0.98, 0), fov: s.g > 1 ? 31 : 34, rate: 3}
}
/** seconds of the swap: he is up, he has made way, the old one sits, and he stands by the rail */
const SWAP = {up: 0.4, clear: 1.25, go: 1.05, sits: 2.45, by: 3.2} as const
/** a grown man's hands while he sits: on his knees */
const knees = (u: number): ArenaPose => ({flat: true, grip: 0.3, reachR: p3(u - 0.13, 0.605, -0.33), reachL: p3(u + 0.13, 0.605, -0.33)})
const seat = (u: number, face: number, pose: ArenaPose, y = 0): ArenaActor => ({at: p3(u, y, 0), face, pose: {speed: 0, sit: true, ...pose}})
export function hero(s: FreeS, film?: boolean): ArenaActor {
  const {g} = s, B = PLANK.y, me = AT.me * g, kept = AT.kept * g, r = s.rise, k = topOf(s.v), flatL = p3(me + 0.21, B + 0.025, -0.06), flatR = p3(me - 0.2, B + 0.02, -0.12), onScarf = p3(kept - 0.09, k + 0.015, -0.05)
  if (film) return seat(me, Math.PI, {mood: 'neutral', lookY: 0.45, lookDown: 0.2, flat: true, grip: 0.3, reachL: onScarf, reachR: flatR}, r)
  if (s.phase === 'end' && s.way === 'gave') {
    // up, round in front of them, and by the rail at the end of the bench: straight, as he stands who is asked
    const q = s.pt, a = p3(me, 0, 0), b = p3(me + 0.1, 0, -0.62), c = p3(kept + 0.24, 0, -0.78), d = p3(AT.end * g + 0.2, 0, 0.1)
    if (q < SWAP.up) return seat(me, Math.PI, {mood: 'warm', lookY: 0.5, flat: true, grip: 0.3, reachL: onScarf, reachR: flatR}, r)
    const m = smooth((q - SWAP.up) / (SWAP.clear - SWAP.up)), n = smooth((q - 2) / (SWAP.by - 2)), at = q < 2 ? (m < 0.5 ? p3(lerp(a.u, b.u, m * 2), 0, lerp(a.v, b.v, m * 2)) : p3(lerp(b.u, c.u, m * 2 - 1), 0, lerp(b.v, c.v, m * 2 - 1))) : p3(lerp(c.u, d.u, Math.min(1, n * 1.6)), 0, lerp(c.v, d.v, n))
    if (q < SWAP.clear) return {at, face: toward(m < 0.5 ? a : b, m < 0.5 ? b : c), pose: {speed: 1.4, mood: 'warm'}}
    if (q < 2) return {at, face: 0.35, pose: {speed: 0, mood: 'warm'}}
    if (q < SWAP.by) return {at, face: toward(c, d), pose: {speed: 1.1, mood: 'warm'}}
    return {at: d, face: Math.PI - 0.12, pose: {speed: 0, mood: 'proud', lookY: -0.2, grip: 0.7, reachR: p3(AT.end * g, 0.82, 0.13)}}
  }
  if (s.phase === 'end' && s.way === 'onit') {
    // he slides over onto it himself; the scarf comes up with him and lies round his neck, and he holds on to both ends of it
    const m = smooth((s.pt - 0.9) / 0.7), u = lerp(me, kept, m), y = B + r + 0.31 * (s.g > 1 ? 1.2 : 1)
    return seat(u, Math.PI, {mood: 'neutral', lookY: 0, ...(m < 1 ? {} : {grip: 0.8, reachR: p3(u - 0.11, y, -0.2), reachL: p3(u + 0.11, y, -0.2)})}, r)
  }
  if (s.phase === 'end') return seat(me, Math.PI, {mood: 'proud', lookY: 0.12, lookDown: 0, flat: true, grip: 0.3, reachL: onScarf, reachR: flatR}, r)
  // his head goes where the thumb goes (sent a little ahead of itself, because a neck is slower than a thumb), and the rest of him goes along: a nod is his back too
  const x = clamp(s.gx + s.hx + s.vx / 9, -1.2, 1.2), y = clamp(s.hy + s.vy / 9, -0.35, 0.6), q = s.ges, no = q?.k === 'no' ? 1 - smooth((q.t - 0.7) / 0.25) : 0, yes = q?.k === 'yes' ? 1 - smooth((q.t - 0.7) / 0.25) : 0, a = s.now
  const pose: ArenaPose = {mood: s.phase === 'elder' ? 'warm' : a.ph === 'sit' || a.ph === 'sat' ? 'worried' : 'neutral', lookY: x, lookDown: y, lean: clamp(0.03 + Math.max(0, s.hy) * 0.5, 0, 0.26), grip: 0.3, flat: true, reachL: no ? p3(lerp(flatL.u, onScarf.u, Math.min(1, no * 1.5)), lerp(flatL.y, onScarf.y, Math.min(1, no * 1.5)), -0.05) : flatL, reachR: flatR}
  // yes: the hand on that side turns up and opens to the place
  if (yes > 0.1) { pose.grip = 0.1; if (q?.wood) { pose.flat = 'under-r'; pose.reachR = p3(me - 0.3, B + 0.15, -0.16) } else { pose.flat = 'under-l'; pose.reachL = p3(me + 0.26, B + 0.17, -0.16) } }
  return seat(me, Math.PI + 0.2 * clamp(s.hx, -0.8, 0.8), pose, r)
}
/** whichever of the three sits on the free wood in the end: not the one who has just been answered */
const spareOf = (s: Pick<FreeS, 'i'>) => BODIES[(s.i + 1) % 3]!
/** where a hand is that points at a place, and how sure the light on it is */
const litOf = (s: FreeS): {u: number; k: number} => {
  const {g} = s, a = s.now; if (s.phase === 'elder') return {u: AT.me * g, k: smooth((s.pt - FREE.elder) / 0.4)}; if (s.phase === 'end') return {u: (s.way === 'gave' ? AT.me : AT.kept) * g, k: s.way === 'gave' ? 1 - smooth(s.pt / 0.5) : 0}
  const to = (free(a) ? AT.free : AT.kept) * g, other = (free(a) ? AT.kept : AT.free) * g, d = a.k === 'drift' ? smooth((a.pt - 0.6) / 0.35) : 1
  return {u: lerp(other, to, a.ph === 'ask' ? d : 1), k: a.ph === 'ask' ? smooth(a.pt / FREE.point) : a.ph === 'down' || a.ph === 'sit' || a.ph === 'sat' || a.ph === 'rise' ? 1 : 0}
}
/** one of those who ask */
function asker(s: FreeS, a: Asker): (ArenaActor & {who: string}) | null {
  const {g} = s, B = PLANK.y, end3 = {aisle: p3(AT.aisle * g, 0, -0.1), behind: p3(AT.free * g, 0, 0.55), mid: p3(0.02, 0, 0.6)}[a.spot], from = {aisle: p3(1.5 * g, 0, 0.95), behind: p3(-1.75 * g, 0, 0.62), mid: p3(1.6 * g, 0, 0.85)}[a.spot], face = a.spot === 'aisle' ? 2.2 : Math.PI, A = (at: L3, f: number, pose: ArenaPose) => ({who: a.who, at, face: f, pose: {speed: 0, mood: a.mood, ...pose}}), t = a.pt
  if (a.ph === 'gap') return null
  if (a.ph === 'in') { const k = clamp(t / inFor(a)), q = k * (2 - k); return A(p3(lerp(from.u, end3.u, q), 0, lerp(from.v, end3.v, q)), k > 0.8 ? face : toward(from, end3), {speed: k > 0.8 ? 0.4 : 2}) }
  const at = {u: AT.kept * g, v: 0}
  if (a.ph === 'ask') {
    const k = smooth(t / FREE.point), w = litOf(s).u, l = clamp((w / g - AT.free) / (AT.kept - AT.free)), hover = (u: number, y: number, v: number) => p3(u, lerp(1.08, y, k), v), base: ArenaPose = {lookDown: t < 0.9 ? 0.34 : 0.22, lean: 0.05 + 0.17 * k, grip: 0.1}
    if (a.spot === 'aisle') return A(end3, face, {...base, ...(k > 0.02 ? {tip: 'r' as const, reachR: hover(AT.aisle * g - 0.35, 0.92, -0.18)} : {})})
    if (a.spot === 'behind') return A(end3, face, {...base, lookY: t > 0.9 ? 0.35 : 0, ...(k > 0.02 ? {tip: 'r' as const, reachR: hover(AT.free * g + 0.03, 0.8, 0.14)} : {})})
    // over the two of them: one hand for each place, and only one of them is out
    return A(end3, face, {...base, lean: 0.1 + 0.1 * k, lookY: lerp(-0.4, 0.4, l), ...(k > 0.02 ? (l > 0.5 ? {tip: 'l' as const, reachL: hover(0.4, 0.97, 0.24)} : {tip: 'r' as const, reachR: hover(-0.36 - 0.13 * g, 0.97, 0.24)}) : {})})
  }
  // down on it: from wherever he stood to the front of the place, bent, and slower than he thinks
  const over = p3(at.u + 0.06, 0, -0.34)
  if (a.ph === 'down' || a.ph === 'rise') { const k = a.ph === 'rise' ? lerp(a.low, RISEN, smooth(t / 0.5)) : clamp(t / downFor(a)), q = smooth(k / 0.35); return A(p3(lerp(end3.u, over.u, q), 0, lerp(end3.v, over.v, q)), lerp(face, Math.PI, q), {speed: q > 0.02 && q < 0.95 && a.ph === 'down' ? 0.8 : 0, crouch: 0.75 * smooth((k - 0.3) / 0.7), lean: 0.08 + 0.16 * k, mood: 'neutral', lookY: -0.35 * q}) }
  if (a.ph === 'sit') { const q = smooth(t / FREE.sit), f = a.was ?? end3; return A(p3(lerp(f.u, at.u, Math.min(1, q * 1.4)), 0, q < 0.5 ? lerp(f.v, -0.34, q * 2) : lerp(-0.34, 0, q * 2 - 1)), lerp(a.low ? Math.PI : face, Math.PI, q), q > 0.7 ? {sit: true, mood: 'smile', ...knees(lerp(f.u, at.u, Math.min(1, q * 1.4)))} : {crouch: 0.75 * (a.low ? 1 : q), lean: 0.2}) }
  if (a.ph === 'sat') return A({...at, y: 0}, Math.PI, {sit: true, ...knees(at.u), mood: t > 0.9 ? 'surprised' : 'smile', lookDown: t > 0.9 ? 0.5 : 0, lookY: t > 0.9 ? -0.1 : -0.4})
  if (a.ph === 'leave') { // away to his own side, and he is not cross
    const q = smooth((t - 0.35) / 1.1), f = a.was ? p3(a.was.u, 0, Math.min(a.was.v, a.was.u < AT.aisle * g - 0.1 && a.spot === 'aisle' ? lerp(a.was.v, -0.36, smooth(t / 0.3)) : a.was.v)) : end3, to = a.spot === 'behind' ? p3(-1.85 * g, 0, 0.7) : a.spot === 'mid' ? p3(1.75 * g, 0, 1.0) : p3(1.75 * g, 0, -0.75)
    return A(p3(lerp(f.u, to.u, q), 0, lerp(f.v, to.v, q)), t < 0.35 ? face : toward(f, to), {speed: t < 0.35 ? 0 : 1.6, ...(t < 0.35 ? {lookDown: 0.15} : {})}) }
  // the free wood: over the plank, down on it, and he slides along to make room for the next
  const d = a.spot === 'mid' ? 0.4 : 0, u = AT.free * g, q = t - d
  if (q < 0.35) { const k = d ? smooth(t / (d + 0.35)) : 1; return A(p3(lerp(end3.u, u, k), 0, lerp(end3.v, 0.55, k)), d && k < 0.95 ? Math.PI / 2 : face, {speed: d && k < 0.95 ? 1.8 : 0, lookDown: 0.2, lookY: 0.3}) }
  if (q < 1.05) { const k = (q - 0.35) / 0.7; return A(p3(u - 0.24 * smooth(k * 1.6), B * smooth(Math.sin(k * Math.PI) * 1.3), lerp(0.55, -0.1, smooth(k))), face, {speed: 0.9, lean: 0.12, crouch: 0.4 * Math.sin(k * Math.PI), lookDown: 0.4}) }
  const x = lerp(u - 0.24, -2.75 * g, smooth((q - 1.4) / 1.05)); return A(p3(x, 0, 0), face, {sit: true, ...knees(x), lookY: q < 1.4 ? 0.5 : -0.2})
}
export function cast(s: FreeS, film?: boolean): (ArenaActor & {who: string})[] {
  if (film) return []
  const {g} = s, out: (ArenaActor & {who: string})[] = [], put = (a: (ArenaActor & {who: string}) | null) => { if (a && !out.some(x => x.who === a.who)) out.push(a) }
  if (s.phase === 'ask') put(asker(s, s.now)); for (const a of [...s.olds].reverse()) put(asker(s, a)); if (s.phase === 'ask') return out
  // by now the row is full: somebody sits on the free wood as well (whichever of the three is not still on his way)
  const spare = spareOf(s), at = {aisle: p3(AT.aisle * g, 0, -0.12), from: p3(1.5 * g, 0, 0.95)}, stick = (u: number, v: number, y = 0.86): L3 => p3(u, y, v)
  if (s.way !== 'onit') { const k = smooth((s.full - 0.1) / 1.1), u = lerp(-2.75, AT.free - 0.02, k) * g; put({who: spare, at: p3(u, 0, 0), face: Math.PI, pose: {speed: 0, sit: true, ...knees(u), mood: 'warm', lookY: s.phase === 'end' ? -0.15 : k > 0.95 ? 0.3 : 0}}) }
  if (s.phase === 'elder') { const k = clamp(s.pt / FREE.elder), q = smooth(k), asked = smooth((s.pt - FREE.elder) / 0.5), p = p3(lerp(at.from.u, at.aisle.u, q), 0, lerp(at.from.v, at.aisle.v, q))
    // his open hand is low and short of the boy: it is a question
    put({who: OLD, at: p, face: k > 0.85 ? 2.2 : toward(at.from, at.aisle), pose: {speed: k < 0.92 ? 1 : 0, mood: 'warm', lean: 0.05 + 0.09 * asked, lookDown: 0.26 * asked, grip: 0.12, flat: 'under-r', ...(k > 0.85 ? {reachL: stick(p.u + 0.2, p.v - 0.28)} : {}), ...(asked > 0.02 ? {reachR: p3(p.u - 0.4, lerp(0.8, 0.94, asked), -0.32)} : {})}}); return out }
  if (s.way === 'kept') { // he stands, and it is all the same to him: he has the rail
    const k = smooth((s.pt - 0.5) / 0.9); put({who: OLD, at: p3(at.aisle.u + 0.04 * k, 0, lerp(at.aisle.v, 0.1, k)), face: lerp(2.2, Math.PI - 0.1, k), pose: {speed: 0, mood: 'smile', lookY: -0.15, grip: 0.7, ...(k > 0.9 ? {reachR: p3(AT.end * g, 0.82, 0.13)} : {}), reachL: stick(at.aisle.u + 0.24, lerp(at.aisle.v, 0.1, k) - 0.2)}}); return out }
  if (s.way === 'gave') { // round the corner of the bench while the boy makes way, and down where he sat
    const q = smooth((s.pt - SWAP.go) / (SWAP.sits - 0.15 - SWAP.go)), u = lerp(at.aisle.u, AT.me * g, q), v = lerp(at.aisle.v, -0.36, smooth(q / 0.3)); if (s.pt < SWAP.sits - 0.15) { const go = q > 0.02; put({who: OLD, at: p3(u, 0, v), face: go ? (q > 0.9 ? Math.PI : Math.PI / 2 + 0.3) : 2.2, pose: {speed: go && q < 0.95 ? 1.1 : 0, mood: 'smile', grip: 0.6, lean: 0.08}}); return out }
    const k = smooth((s.pt - SWAP.sits + 0.15) / 0.3); put({who: OLD, at: p3(AT.me * g, 0, lerp(-0.2, 0, k)), face: Math.PI, pose: {speed: 0, sit: true, mood: 'smile', lookY: 0.5, lookDown: -0.14, grip: 0.8, reachR: p3(AT.me * g - 0.17, 0.74, -0.42), reachL: p3(AT.me * g + 0.13, 0.605, -0.33), flat: 'l'}}); return out }
  // two of them close to him, one on each side, and both of them look at the grass
  const k = smooth((s.pt - 0.2) / 1.1), b = BODIES[(s.i + 2) % 3]!; for (let i = out.length - 1; i >= 0; i--) if (out[i]!.who === b || out[i]!.who === spare) out.splice(i, 1)
  const w = lerp(-2.6 * g, AT.me * g - 0.04, smooth((s.full - 1.1) / 1)); put({who: spare, at: p3(w, 0, 0), face: Math.PI, pose: {speed: 0, sit: true, ...knees(w), mood: 'neutral', lookY: -0.12}})
  // (the one at the end is he who has just got up from it: he stays, and stands)
  const f = s.olds[s.olds.length - 1]?.was ?? p3(AT.kept * g, 0, 0), e = p3(AT.kept * g + 0.54, 0, 0.06), h = p3(lerp(f.u, e.u, 0.5), 0, -0.36), l = Math.min(1, k * 2), j = Math.max(0, k * 2 - 1)
  put({who: b, at: p3(k < 0.5 ? lerp(f.u, h.u, l) : lerp(h.u, e.u, j), 0, k < 0.5 ? lerp(f.v, h.v, l) : lerp(h.v, e.v, j)), face: k > 0.05 && k < 0.95 ? Math.PI * 1.35 : Math.PI, pose: {speed: k > 0.05 && k < 0.95 ? 1 : 0, mood: 'neutral', lookY: 0.1}}); return out
}
const scarfOf = (s: FreeS): FreeScene['scarf'] => (s.way === 'onit' ? (s.pt < 0.9 ? 'place' : 'neck') : s.phase === 'ask' && s.now.ph === 'sat' ? 'under' : 'place')
const scene = (s: FreeS): FreeScene => ({k: 'free', v: s.v, g: s.g, rise: s.rise, phase: s.phase, pt: s.pt, lit: litOf(s), fill: s.phase === 'ask' ? clamp((s.i + clamp(s.now.pt)) / (s.plan.length + 1)) : 1, scarf: scarfOf(s), press: scarfOf(s) === 'under' ? 1 : 0, stick: s.phase === 'elder' || s.way === 'kept' ? 'stand' : s.way === 'gave' ? (s.pt < SWAP.sits ? 'stand' : 'sit') : null, way: s.way, still: s.still, done: s.done, seed: s.seed})

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: FreeS): FilmShot[] {
  const c = freeCam(s, s.aspect), tall = s.aspect < 1, {g} = s, k = AT.kept * g
  return [
    // the whole of an empty stand, and one who came early
    shot(1.8, [p3(1.7, 1.75, -3.6), p3(0, 0.8, 0.4), tall ? 60 : 42], [p3(1.35, 1.6, -3.1), p3(-0.05, 0.8, 0.2), tall ? 58 : 40], 'step'),
    // along the plank: the scarf, and his hand on it
    shot(1.8, [p3(k + 0.7, 0.92, -1.0), p3(k - 0.02, 0.42, 0), tall ? 44 : 32], [p3(k + 0.56, 0.9, -0.95), p3(k - 0.05, 0.44, 0), tall ? 42 : 31], 'mat'),
    shot(1.6, [p3(-0.7, 1.55, -4.1 * g), p3(0.02, 0.8, 0), c.fov], [c.at, c.look, c.fov], 'crowd-murmur'),
  ]
}
/** three ends and three pictures: his hand on the scarf in a full row; the two of them, the boy on his feet; a face between two shoulders */
function exit(s: FreeS, _h: L3, ok: boolean): FilmShot[] {
  const tall = s.aspect < 1, {g} = s, w: FreeEnd = s.way ?? (ok ? 'kept' : 'onit')
  return w === 'kept' ? [shot(6, [p3(0.2, 1.36, -3.5 * g), p3(0.12, tall ? 0.72 : 0.82, 0), tall ? 53 : 35], [p3(0.16, 1.3, -3.15 * g), p3(0.12, tall ? 0.74 : 0.84, 0), tall ? 52 : 34])]
    : w === 'gave' ? [shot(6, [p3(-0.5 * g, 1.26, -3.75 * g), p3(0.2 * g, tall ? 0.8 : 0.9, 0), tall ? 56 : 36], [p3(-0.3 * g, 1.22, -3.45 * g), p3(0.24 * g, tall ? 0.82 : 0.92, 0), tall ? 55 : 35])]
      : [shot(6, [p3(AT.kept * g, 1.2, -2.3 * g), p3(AT.kept * g, tall ? 0.76 : 0.84, 0), tall ? 48 : 32], [p3(AT.kept * g, 1.12, -1.75 * g), p3(AT.kept * g, tall ? 0.86 : 0.9, 0), tall ? 47 : 31])]
}

const K = 'story.act3d.free'
export const WORDS: PlugWords = {
  'story.act.is-it-free.title': 'Is this free?',
  'story.act.is-it-free.cut.1': 'You came early',
  'story.act.is-it-free.cut.1.hers': 'You ran ahead',
  'story.act.is-it-free.cut.2': 'The scarf keeps a place',
  'story.act.is-it-free.cut.3': 'And everybody asks',
  'story.act.is-it-free.story.kept': 'The scarf is still there.',
  'story.act.is-it-free.story.gave': 'One kept. One given away.',
  'story.act.is-it-free.story.onit': 'The only way to be sure.',
  'story.act3d.do.is-it-free': 'Keep the place with the scarf',
  'story.act3d.how.free': 'They point. Sideways is no, down is yes.',
  'story.act3d.tap.free': 'Answer this one for me',
  'story.act3d.score.free': 'have asked',
  'story.act3d.stat.free': 'Clear answers: {n} of {of}',
  [`${K}.goal.ask`]: 'Keep the place with the scarf', [`${K}.goal.elder`]: 'He asks about yours', [`${K}.goal.end`]: 'The row is full',
  [`${K}.hint`]: 'Sideways: no. Down: yes.',
  [`${K}.ctl.no`]: 'Shake no', [`${K}.ctl.yes`]: 'Nod yes',
  [`${K}.say.free1`]: '“Free?”',
  [`${K}.say.free2`]: '“Can I sit here?”',
  [`${K}.say.sure`]: '“Sure? I’m thin.”',
  [`${K}.say.slow`]: '“Just till it starts.”',
  [`${K}.say.family`]: '“One here, and one there?”',
  [`${K}.say.there`]: '“And there?”',
  [`${K}.say.thanks`]: '“Thanks. Mind your knees.”',
  [`${K}.say.no-ok`]: '“All right, all right.”',
  [`${K}.say.muddled`]: '“Is that a yes?”',
  [`${K}.say.shrug`]: '“Me neither.”',
  [`${K}.say.oops`]: '“You said yes!”',
  [`${K}.say.scarf`]: '“Oh. There’s a scarf here.”',
  [`${K}.say.elder`]: '“And yours, is it free?”',
  [`${K}.say.end.gave`]: '“Good man. My legs thank you.”',
  [`${K}.say.end.gave.hers`]: '“Good boy. My legs thank you.”',
  [`${K}.say.end.kept`]: '“I’ll stand. Forty years I’ve stood.”',
  [`${K}.say.end.onit`]: '“I’m sitting on it.”',
  'story.act.cue.free-no': 'That’s the scarf. Swipe sideways', 'story.act.cue.free-yes': 'That one is free. Swipe down', 'story.act.cue.free-sits': 'Still going down. Sideways', 'story.act.cue.free-elder': 'This one is up to you', 'story.act.cue.free-how': 'Sideways: no. Down: yes',
}
function say(s: FreeS): {key: string; who: string} | null {
  if (s.phase === 'end') { const w = s.way!; return s.pt < (w === 'kept' ? 0.5 : w === 'gave' ? SWAP.sits + 0.3 : 1.7) ? null : {key: `${K}.say.end.${w}${w === 'gave' && s.v === 'hers' ? '.hers' : ''}`, who: w === 'onit' ? 'hero' : OLD} }
  if (s.said) return {key: `${K}.say.${s.said.key}`, who: s.said.who}
  if (s.phase === 'elder') return s.pt > FREE.elder ? {key: `${K}.say.elder`, who: OLD} : null
  const a = s.now; return (a.ph === 'ask' && a.pt > 0) || (a.ph === 'down' && a.pt < 1.5) ? {key: `${K}.say.${a.line}`, who: a.who} : null
}
const cueOf = (s: FreeS): {key: string; hot?: boolean} | null => {
  const a = s.now; if (s.phase === 'end' || s.auto) return null; if (s.phase === 'elder') return s.pt > FREE.elder + 0.4 ? {key: 'free-elder'} : null
  if (a.ph === 'down' || a.ph === 'sit' || a.ph === 'sat') return {key: 'free-sits', hot: true}
  if (a.ph === 'ask' && teach(a) && a.pt > 0) return {key: free(a) ? 'free-yes' : 'free-no'}
  return s.idle > FREE.hint ? {key: 'free-how'} : null
}

export const FREE_PLUG = plug<FreeS>({
  id: FREE_ID, kind: 'free', home: 'ground', family: 'hands', calm: true, track: 'steps-to-the-terrace', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.up = null; s.armed = true; s.fired = null },
  guide: ['Answer them', 'They point. Sideways is no, down is yes.', 'Look at the hand. The scarf keeps a place: a thumb sideways says no. The empty wood is free: a thumb down says yes. Said yes by mistake? A quick no gets him up.'],
  controls: [{id: 'no', label: `${K}.ctl.no`, keys: ['ArrowLeft', 'ArrowRight', 'a', 'd']}, {id: 'yes', label: `${K}.ctl.yes`, keys: ['ArrowDown', 's', 'Enter']}],
  shows: s => s.phase !== 'end', press,
  cue: (s, L) => { const c = cueOf(s); return c ? {line: L(c.key), ...(c.hot ? {hot: true} : {})} : {line: ''} },
  count: s => ({n: Math.min(s.plan.length + 1, s.i + (s.phase === 'end' && s.way !== 'onit' ? 1 : 0)), of: s.plan.length + 1}),
  stat: s => ({key: 'story.act3d.stat.free', vars: {n: String(Math.min(s.right, allOf(s))), of: String(allOf(s))}}),
  mouth: (who, s) => { const a = s?.now, sits = who !== OLD && a?.who === who && (a.ph === 'sit' || a.ph === 'sat'); return sits || (who === OLD && s?.way === 'gave') ? 1.55 : 2 },
  entry, exit, air: () => null,
  def: {
    kind: 'free', start, step, input, tap, stars: freeStars,
    result: s => resultOf(freeStars(s), s.phase !== 'end' || !s.way ? {} : {'act:free:end': s.way}),
    words: s => ({goal: `${K}.goal.${s.phase}`, hint: `${K}.hint`}),
    say, meter: s => clamp((s.i + (s.phase === 'end' ? 1 : 0)) / (s.plan.length + 1)), plane: () => null, scene, hero, cast, cam: freeCam, score: s => s.i,
  },
})
/** how many answers all of them together ask for */
export const allOf = (s: Pick<FreeS, 'plan'>): number => s.plan.reduce((n, k) => n + ANS[k].length, 0)
