/**
 * LIFE · the acts in the street — BY THE HAIR (`packet-open`, the sticker packet; court and jury of 31.12.2026).
 * Two of them at a plain table: his friend's album page, nine squares, and his friend's stickers face down in a pile. One
 * thumb, one stroke: pull up and the near edge of the top one curls over and shows the man from the hair down; as soon as he
 * knows him, without letting go, he slides him left (we have him: a double) or right (he is missing: on to the page).
 *
 *   seal   (v `packets`, `first`) the flap of a packet, the same pull. Slowly it opens along the seam, in one go it tears
 *   ready  the pile lies there; there is no clock, ever
 *   lift   the edge is up as far as his thumb is. Nobody can be sent who was not looked at; to let go is to lay him down
 *   fly    where he goes, and what the friend says to it. A wrong one is held up, told, and goes back under the pile
 *   pause  after three and after six: the next packet, or the pile is put straight
 *   end    the page stands up with its one hole; or a tower of doubles, and one of them on a forehead
 *
 * What presses is the friend: while a sticker is up his head comes nearer, and if he sees him first he takes him. That
 * depends on time alone, never on who is on it. What is in the packets changes nothing: every round is four new ones and five
 * doubles, nothing is rare, and the one who is missing is never dealt. The men are drawn, nobody real; all of it is the
 * friend's, and nothing goes into the player's own album. Pure and deterministic; `rush-render/acts/packet.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const PACKET_ID = 'packet-open'
export type PacketV = 'plain' | 'packets' | 'first'
type Phase = 'seal' | 'ready' | 'lift' | 'fly' | 'pause' | 'end'
/** the whole table is laid out for a boy of 1.42 m and grows with whoever sits at it: the glass looks the same at ten and at fifty */
export const BODY = 1.42
/** metres, at that boy's size: the table, the pile, a sticker in his hand and one on the page, the page, the doubles, his friend, the lens */
export const DESK = {top: 0.585, pile: {u: 0, v0: 0.458}, big: 0.17, cell: 0.112, page: {u: 0.05, v0: 0.716, deep: 0.36, tilt: 0.2, pu: 0.135, pd: 0.116}, doubles: {u: -0.25, v: 0.89}, friend: 1.28, back: {u: 0, y: 0.755, v: 0.93}, spare: {u: 0.2, v: 0.55}, his: {u: -0.2, v: 0.53}} as const
export const PACKET = {/** as far as it opens: his shirt is seen, his number is not */ most: 0.88, /** pixels of a phone's glass: he pulls so far for all of him, so far to the side sends him, and the first few are nothing */ pull: 90, side: 44, dead: 8, rim: 12, rimSide: 24, back: 40,
  /** he has to have been seen for so much of the picture and so long */ look: 0.12, up: 0.25, /** seconds till the friend has seen him too, a level */ lean: [6, 5, 4.2, 3.5], /** the first two are never hurried: only a thumb that stays there for ever is */ first: 8,
  /** known by the edge: this much past the place where he differs */ slack: [0.3, 0.24, 0.2, 0.16], pairs: [0, 1, 2, 3], sharp: 6, all: 9, /** faster than this (pixels a second) the packet tears */ tear: 900,
  land: 0.42, fly: 0.55, last: 1.7, his: 1.05, wrong: 2, rest: 7, end: 2.8} as const

/* ─── the men on them ─── */
/** how far down the picture one of two look-alikes is known: at the eyes, at the mouth */
export const TELL = {eyes: 0.47, mouth: 0.63} as const
/** twelve drawn men. Eight heads of hair; the last four share theirs with one of the first and differ lower down */
export const MEN = ['curls', 'bald', 'band', 'cap', 'fringe', 'grey', 'quiff', 'curtains', 'curls-glasses', 'bald-beard', 'fringe-moustache', 'quiff-beard'] as const
/** each head of hair has its own height: a cap is known sooner than a bald man */
const HAIR = [0.24, 0.3, 0.27, 0.2, 0.28, 0.25, 0.22, 0.29, 0.24, 0.3, 0.28, 0.22] as const
const TWINS: readonly (readonly [number, number, number])[] = [[0, 8, TELL.eyes], [1, 9, TELL.mouth], [4, 10, TELL.mouth], [6, 11, TELL.mouth]]
export type Card = {m: number; /** how often he was sent the wrong way */ w: number}
export type Deal = {/** the square of each man of this round (−1: not in it) */ home: readonly number[]; page: number[]; pile: Card[]; hole: number; /** where each is known */ tell: readonly number[]}
const mixed = <T,>(l: readonly T[], r: () => number): T[] => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
/** four on the page, four to come, one hole that stays. Nine stickers: the first is plainly there, the second plainly is not, the last is the first one again */
export function dealOf(seed: number, pairs: number): Deal {
  const r = seeded(seed * 71 + 19); for (let i = 0; i < 3; i++) r()
  const twins = mixed(TWINS, r).slice(0, pairs).map(([a, b, at]) => (r() < 0.5 ? {on: a, off: b, at} : {on: b, off: a, at})), used = new Set(twins.flatMap(t => [t.on, t.off]))
  const free = mixed([0, 1, 2, 3, 4, 5, 6, 7].filter(m => !used.has(m)), r), plainOn = free.splice(0, 4 - pairs), plainOff = free.splice(0, 4 - pairs)
  const printed = [...plainOn, ...twins.map(t => t.on)], fresh = [...plainOff, ...twins.map(t => t.off)], first = printed[0]!, second = fresh[0]!, other = printed[printed.length - 1]!
  // the six in the middle: three new ones, one more that is there, and two who have only just been stuck in
  const again = mixed(fresh, r).slice(0, 2), six = [...fresh.slice(1), other, ...again]; let mid = six
  for (let i = 0; i < 60; i++) { const t = mixed(six, r), all = [first, second, ...t, first]; if (all.every((m, j) => (j < 2 || m !== all[j - 1]) && (!again.includes(m) || all.indexOf(m) !== j || all.lastIndexOf(m) > j))) { mid = t; break } }
  const spots = mixed([0, 1, 2, 3, 4, 5, 6, 7, 8], r), home = MEN.map(() => -1); [...printed, ...fresh].forEach((m, i) => { home[m] = spots[i]! })
  const tell = MEN.map((_, m) => twins.find(t => t.on === m || t.off === m)?.at ?? HAIR[m]!)
  return {home, page: Array.from({length: 9}, (_, i) => printed.find(m => home[m] === i) ?? -1), pile: [first, second, ...mid, first].map(m => ({m, w: 0})), hole: spots[8]!, tell}
}

/** a sticker on its way: `need` and `got` as he sent it, `his` when the friend put it there, `stop` a man who is missing and `have` one who is there already */
export type Fly = {k: 'need' | 'got' | 'his' | 'stop' | 'have'; m: number; /** its square, −1: the doubles */ cell: number; t: number; r: number; su: number; rise: number; last: boolean}
export type PacketS = Act3dState & Deal & {kind: 'packet'; v: PacketV; k: number; aspect: number; wide: boolean; phase: Phase; pt: number; still: boolean
  /** how far it is up, how far his thumb wants it, the most that was seen of this one, and for how long */ r: number; want: number; seen: number; up: number; held: number; laid: number
  down: boolean; /** this touch has done its work: it begins again when it comes back down */ spent: boolean; ax: number; ay: number; lx: number; ly: number; sy: number; su: number; rise: number; btn: boolean; pressed: number; auto: number | null
  lean: number; asked: boolean; slip: number; fly: Fly | null; n: number; doubles: number; top: number; packs: number; tr: {t: number; y: number}[]; opened: 'careful' | 'torn' | null
  edge: number; wrong: number; his: number; slips: number; brow: number; rest: number; waited: boolean; nudge: number; touched: boolean; said: {key: string; t: number; for: number} | null}
export type PacketScene = {k: 'packet'; v: PacketV; size: number; phase: Phase; pt: number; page: readonly number[]; /** the man on top, and how many lie there */ man: number; pile: number; r: number; su: number; rise: number; fly: Fly | null; doubles: number; top: number; packs: number; opened: 'careful' | 'torn' | null; nudge: number; stand: number; tower: boolean; still: boolean; done: boolean; seed: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** the glass in a phone's own pixels, whichever way it is held */
const glassPx = (aspect: number) => (aspect < 1 ? {w: 390, h: 390 / aspect} : {w: 390 * aspect, h: 390})
/** (lying down the squares are half as big: one pair of look-alikes is enough) */
const pairsOf = (level: number, wide: boolean) => Math.min(lv(PACKET.pairs, level), wide ? 1 : 9)
const packed = (s: Pick<PacketS, 'v'>) => s.v !== 'plain'

function start(o: {act: PacketS['act']; seed: number; level: number; still?: boolean; v?: string; tall?: number}): PacketS {
  const v: PacketV = o.v === 'packets' || o.v === 'first' ? o.v : 'plain', tall = o.tall ?? BODY
  // (under a boy of eight the table would come nearer to the lens than a head may)
  return {act: o.act, kind: 'packet', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, ...dealOf(o.seed, pairsOf(o.level, false)), v, k: clamp(tall / BODY, 0.93, 1.35), aspect: 0.46, wide: false, phase: v === 'plain' ? 'ready' : 'seal', pt: 0, still: !!o.still,
    r: 0, want: 0, seen: 0, up: 0, held: 0, laid: 9, down: false, spent: false, ax: 0, ay: 0, lx: 0, ly: 0, sy: 0, su: 0, rise: 0, btn: false, pressed: -9, auto: null, lean: 0, asked: false, slip: 9, fly: null, n: 0, doubles: 6, top: -1, packs: v === 'plain' ? 0 : 3, tr: [], opened: null,
    edge: 0, wrong: 0, his: 0, slips: 0, brow: -9, rest: 0, waited: false, nudge: 9, touched: false, said: {key: v === 'plain' ? 'hi' : `hi.${v}`, t: 0.4, for: 3}}
}
/** the glass was turned before he touched anything: the page is dealt for it. Later it stays as it is */
const due = (s: PacketS) => !s.touched && s.aspect > 1 !== s.wide
const settle = (s: PacketS) => { if (due(s)) { s.wide = s.aspect > 1; Object.assign(s, dealOf(s.seed, pairsOf(s.lv, s.wide))) } }

/* ─── what the hand does ─── */
const say1 = (s: PacketS, key: string, sec = 2.2) => { s.said = {key, t: s.t, for: sec} }
export const slackOf = (s: Pick<PacketS, 'lv' | 'assist'>) => lv(PACKET.slack, s.lv) + (s.assist ? 0.12 : 0)
/** what lies on the table now: with packets only what is out of them */
export const onTable = (s: Pick<PacketS, 'pile' | 'packs' | 'v'>) => Math.max(0, s.pile.length - 3 * (packed(s) ? s.packs : 0))
const down0 = (s: PacketS) => { s.r = s.want = s.seen = s.up = s.held = s.su = s.rise = 0; s.laid = 9; s.asked = false; s.auto = null; s.btn = false; s.spent = s.down; s.ay = s.sy = s.ly; s.tr = [] }
/** he is looked at: long enough and far enough */
const looked = (s: PacketS) => s.seen >= PACKET.look && s.up >= PACKET.up
const place = (s: PacketS, c: Card, by: 'need' | 'got' | 'his') => {
  const need = !s.page.includes(c.m), cell = need ? s.home[c.m]! : -1; s.n++; const last = !s.pile.length
  s.fly = {k: by, m: c.m, cell, t: 0, r: s.r, su: s.su, rise: s.rise, last}; if (need) s.page[cell] = c.m; else { s.doubles++; s.top = c.m }
}
/** he goes: −1 to the doubles, 1 on to the page */
function send(s: PacketS, dir: -1 | 1): ActCue[] {
  const c = s.pile[0]; if (!c) return []
  if (!looked(s)) { s.slip = 0; s.slips++; s.up = s.seen = 0; s.ax = s.lx; s.su = 0; say1(s, 'look', 1.8); return ['stamp-miss'] }
  const need = !s.page.includes(c.m), right = dir > 0 === need, byEdge = right && s.auto === null && !c.w && s.seen <= s.tell[c.m]! + slackOf(s), printed = !need && dealPage(s).includes(c.m)
  s.pile.shift(); s.phase = 'fly'; s.pt = 0; s.rest = 0
  if (right) {
    place(s, c, need ? 'need' : 'got'); const last = s.fly!.last; if (byEdge) { s.edge++; s.brow = s.t }
    if (last) say1(s, packed(s) ? 'last.packets' : 'last', 2.6); else say1(s, byEdge && s.edge % 3 === 0 ? 'hair' : need ? 'need' : 'got', byEdge && s.edge % 3 === 0 ? 1.9 : 0.9)
    down0(s); return ['flick', need ? 'sticker' : 'clap']
  }
  s.wrong++; c.w++
  // the second time the friend puts him where he belongs, and it is over with
  if (c.w > 1) { place(s, c, 'his'); say1(s, 'mine', 1.8); down0(s); return ['flick', 'page'] }
  s.fly = {k: need ? 'stop' : 'have', m: c.m, cell: need ? -1 : s.home[c.m]!, t: 0, r: s.r, su: s.su, rise: s.rise, last: false}
  say1(s, need ? 'missing' : printed ? 'have' : 'stuck', 2.6)
  // under the pile, but the last one stays the last
  const there = onTable(s), at = packed(s) && s.packs ? there : Math.max(0, there - 1); s.pile.splice(at, 0, c); down0(s); return ['flick', 'mat']
}
/** who was on the page before the first sticker */
const dealPage = (s: PacketS): readonly number[] => dealOf(s.seed, pairsOf(s.lv, s.wide)).page
/** the friend has seen him first */
function taken(s: PacketS): ActCue[] { const c = s.pile.shift()!; s.phase = 'fly'; s.pt = 0; s.rest = 0; place(s, c, 'his'); s.his++; say1(s, 'mine', 1.9); down0(s); return ['page'] }
const flyFor = (f: Fly) => (f.k === 'stop' || f.k === 'have' ? PACKET.wrong : f.k === 'his' ? PACKET.his : f.last ? PACKET.last : PACKET.fly)
/** it has landed: the next one, the next packet, or that was all of them */
function landed(s: PacketS): ActCue[] {
  const f = s.fly; s.fly = null; s.pt = 0; s.rest = 0; s.nudge = 9
  if (!s.pile.length) { s.phase = 'end'; s.said = null; s.down = s.btn = false; s.lean = 0; return ['page'] }
  if (f && f.k !== 'stop' && f.k !== 'have' && (s.n === 3 || s.n === 6)) { s.phase = 'pause'; if (packed(s)) { say1(s, 'next', 1.6); return ['flap'] } return ['tick'] }
  s.phase = 'ready'; return []
}
const pauseFor = (s: PacketS) => (packed(s) ? 1.1 : 0.4)
const goOn = (s: PacketS): ActCue[] => { if (packed(s) && s.packs) s.packs--; s.phase = 'ready'; s.pt = 0; s.rest = 0; return packed(s) ? ['toss'] : [] }
/** he is in a hurry: what has been seen of it is over */
const hurry = (s: PacketS): ActCue[] => { const ev: ActCue[] = []; if (s.phase === 'fly' && s.fly && s.fly.t >= (s.fly.last ? 1.2 : s.fly.k === 'stop' || s.fly.k === 'have' ? 0.7 : 0.25)) ev.push(...landed(s)); if (s.phase === 'pause' && s.pt >= 0.25) ev.push(...goOn(s)); return ev }
/** the flap is up: three of them slide out */
function unseal(s: PacketS, how: 'careful' | 'torn'): ActCue[] { s.opened = how; s.packs--; down0(s); s.phase = 'ready'; s.pt = 0; s.rest = 0; s.nudge = -0.5; say1(s, how, 2.2); return how === 'torn' ? ['brush', 'toss'] : ['flap', 'toss'] }

function input(s: PacketS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.down = false; return [] }
  settle(s); const g = glassPx(s.aspect), {x, y} = i.p
  if (i.k === 'down') {
    s.touched = true; s.rest = 0; const ev = hurry(s); if ((s.phase as Phase) === 'end') return ev
    s.down = true; s.spent = false; s.btn = false; s.auto = null; s.ax = s.lx = x; s.ay = s.ly = y; s.held = 0; s.tr = [{t: i.t, y}]; s.want = 0
    // a flap that is half up goes on from there
    if (s.phase === 'seal') { s.want = s.r; if (s.r > 0.02) s.ay = y + (s.r * PACKET.pull + PACKET.dead) / g.h } return ev
  }
  if (!s.down) return []
  if (i.k === 'up') { s.down = s.spent = false; s.tr = []; s.rest = 0; if (s.phase !== 'seal') { s.want = 0; s.laid = 0 } return [] }
  const dx = (x - s.lx) * g.w, dy = (y - s.ly) * g.h; s.lx = x; s.ly = y; s.rest = 0
  // a thumb that never lets go: back down again is a new touch
  if (s.spent) { s.ay = Math.max(s.ay, y); if (s.phase !== 'ready' || (s.ay - s.sy) * g.h < PACKET.back || (s.ay - y) * g.h < PACKET.dead || Math.abs(dy) < Math.abs(dx)) return []; s.spent = false; s.ax = x; s.held = 0 }
  const up = Math.max(0, ((s.ay - y) * g.h - PACKET.dead) / PACKET.pull)
  if (s.phase === 'seal') {
    s.tr = [...s.tr.filter(q => i.t - q.t <= 90), {t: i.t, y}]; const a = s.tr[0]!, fast = i.t - a.t > 12 ? ((a.y - y) * g.h) / ((i.t - a.t) / 1000) : 0; s.want = Math.max(s.want, clamp(up))
    return fast > PACKET.tear && up > 0.3 ? unseal(s, 'torn') : []
  }
  if (s.phase !== 'ready' && s.phase !== 'lift') return []
  // while the thumb goes up more than across, its own arc never sends anybody
  if (Math.abs(dy) >= Math.abs(dx)) s.ax += (x - s.ax) * (Math.abs(dx) > 0 ? 1 : 0)
  s.want = Math.min(PACKET.most, up); if (s.want > 0) s.phase = 'lift'
  const off = (x - s.ax) * g.w, side = Math.abs(off), rim = off < 0 ? x * g.w : (1 - x) * g.w
  s.su = clamp(off / PACKET.side, -1, 1) * 0.045
  return side >= PACKET.side || (rim <= PACKET.rim && side >= PACKET.rimSide) ? send(s, off < 0 ? -1 : 1) : []
}
/** the way without drawing: this one is lifted, looked at and sent for him; the next is his again, and so is this one if he touches it */
function tap(s: PacketS): ActCue[] {
  if (s.done || s.phase === 'end') return []; settle(s); s.assist = s.touched = true; s.rest = 0; s.down = s.btn = false; const ev = s.phase === 'fly' || s.phase === 'pause' ? hurry(s) : []
  if ((s.phase as Phase) !== 'end' && s.auto === null) { s.auto = 0; s.want = Math.max(s.want, s.r) } return ev
}
function press(s: PacketS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end') return []; settle(s)
  if (!on) { if (id === 'lift' && s.btn) { s.btn = false; s.laid = 0; if (s.phase !== 'seal') s.want = 0 } return [] }
  s.touched = true; s.rest = 0; s.down = false; const ev = hurry(s); if ((s.phase as Phase) === 'end') return ev; s.auto = null
  if (id === 'lift') { const twice = s.t - s.pressed < 0.35; s.pressed = s.t; if (s.phase === 'seal' && twice) return [...ev, ...unseal(s, 'torn')]; s.btn = true; s.held = 0; s.want = s.r; return ev }
  if (s.phase !== 'ready' && s.phase !== 'lift') return ev
  if (s.r <= 0.05 && s.laid > 1.5) s.seen = 0
  s.lx = s.ax; return [...ev, ...send(s, id === 'left' ? -1 : 1)]
}

/** how much higher he has to hold it for its foot to be over the thumb that pulls: where that is on the glass, asked of the lens itself */
function over(s: PacketS): number {
  const g = glassPx(s.aspect); if (Math.abs(s.lx - 0.5) * g.w > 100) return 0
  const cam = packetCam({k: 1}, s.aspect), foot = (rise: number) => glassOf(cam, s.aspect, peel(Math.max(s.r, s.want), pileHigh(onTable(s)), rise).hinge).y * g.h, a = foot(0), b = foot(0.08); return clamp(((a - s.ly * g.h + 14) / Math.max(1, a - b)) * 0.08, 0, 0.17)
}
function step(s: PacketS, dt: number): ActCue[] {
  if (s.done) return []
  settle(s); const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.slip += dt; s.nudge += dt; s.laid += dt
  if (s.said && s.t - s.said.t > s.said.for) s.said = null
  const T = lv(PACKET.lean, s.lv) * (s.assist ? 2 : 1) * (s.still ? 1.5 : 1), up = (s.phase === 'ready' || s.phase === 'lift') && s.r > 0.05
  if (!up) s.lean = Math.max(0, s.lean - (2 * dt) / T)
  if (s.phase === 'end') { if (s.pt >= PACKET.end) { s.done = true; ev.push('objective') } return ev }
  if (s.phase === 'fly') { const f = s.fly!; const was = f.t; f.t += dt; if (was < PACKET.land && f.t >= PACKET.land && (f.k === 'need' || f.k === 'got')) ev.push('mat'); if (f.t >= flyFor(f)) ev.push(...landed(s)); return ev }
  if (s.phase === 'pause') { if (s.pt >= pauseFor(s)) ev.push(...goOn(s)); return ev }
  if (s.auto !== null) s.auto += dt
  if (s.phase === 'seal') {
    if (s.btn || s.auto !== null) s.want = Math.min(1, s.want + dt / 1.1); s.r = lerp(s.r, s.want, 1 - Math.exp(-dt * 18)); if (s.r >= 0.97) ev.push(...unseal(s, 'careful')); return [...ev, ...idle(s, dt)]
  }
  /* the edge */
  const goal = s.auto !== null ? clamp((s.auto - 0.1) / 0.6) * Math.min(1, s.tell[s.pile[0]!.m]! + 0.07) : null
  if (s.btn) s.want = Math.min(PACKET.most, s.want + dt * 0.5); if (goal !== null) s.want = goal
  const was = s.r; s.r = lerp(s.r, s.want, 1 - Math.exp(-dt * (s.want < s.r ? 12 : 22))); if (s.want === 0 && s.r < 0.012) s.r = 0
  // higher up on the glass his thumb would lie on what he reads: the sticker comes up with it
  s.rise = near(s.rise, s.down && !s.spent && s.want > 0 ? over(s) : 0, dt * 1.2)
  if (was <= 0.05 && s.r > 0.05) ev.push('flap')
  if (s.r > 0.05) { s.phase = 'lift'; s.seen = Math.max(s.seen, s.r); s.up += dt; s.held += dt; s.rest = 0
    const calm = s.n < 2 && !s.pile[0]!.w ? s.held - PACKET.first : 1
    if (s.auto === null && calm > 0) { s.lean += dt / T; if (s.lean > 0.6 && !s.asked) { s.asked = true; say1(s, 'lean', 1.6) } if (s.lean >= 1) { s.lean = 1; return [...ev, ...taken(s)] } } }
  else if (s.want === 0 && !s.btn && s.auto === null && s.r < 0.02) { if (s.phase !== 'ready') { s.phase = 'ready'; s.pt = 0 } s.su = 0 }
  if (s.auto !== null && s.auto > 1.25 && s.r > 0.1) return [...ev, ...send(s, s.page.includes(s.pile[0]!.m) ? -1 : 1)]
  return [...ev, ...idle(s, dt)]
}
/** he waits: one line, once, and the edge stirs. Nothing is lost by it */
function idle(s: PacketS, dt: number): ActCue[] {
  if (s.r > 0.05 && s.phase !== 'seal') return []; s.rest += dt; if (s.rest < PACKET.rest || s.waited) return []; s.waited = true; s.nudge = 0; say1(s, 'wait', 3.2); return ['tick']
}

/* ─── what became of it ─── */
export type Ending = 'page' | 'doubles'
export const endOf = (s: Pick<PacketS, 'wrong' | 'his'>): Ending => (s.wrong + s.his <= 2 ? 'page' : 'doubles')
export const packetStars = (s: PacketS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : !s.wrong && !s.his && s.edge >= PACKET.sharp ? 3 : endOf(s) === 'page' ? 2 : 1) as Stars)

/* ─── the picture ─── */
/** how steep he stands it up: his chin stays over it */
export const STAND = 0.62
/** a point of the page: `x` across it from its middle, `d` up it from the near edge; `stand` 1: he has stood it up */
export const pageAt = (stand: number, x: number, d: number, off = 0): L3 => { const a = lerp(DESK.page.tilt, STAND, stand), v0 = DESK.page.v0 + 0.085 * stand; return p3(DESK.page.u + x, DESK.top + 0.008 + d * Math.sin(a) + off * Math.cos(a), v0 + d * Math.cos(a) - off * Math.sin(a)) }
export const cellAt = (i: number, stand = 0, off = 0.004): L3 => pageAt(stand, (i % 3 - 1) * DESK.page.pu, DESK.page.deep / 2 + (1 - Math.floor(i / 3)) * DESK.page.pd, off)
export const pileHigh = (n: number) => 0.004 + 0.0028 * n
const LIFT = 0.13
/** the edge that is up: where it turns over, and which way it stands (past straight up, so the picture looks at him). He holds it up to look, as far as a boy's arm goes, so it stays over his own thumb */
export function peel(r: number, high: number, rise = 0): {hinge: L3; tip: L3; a: number; long: number} {
  const long = DESK.big * clamp(r), a = lerp(0.85, 1.5, smooth(r)), y = DESK.top + high + rise + 0.003 + LIFT * clamp(r), v = DESK.pile.v0 + long * 0.35 + rise * 0.6; return {hinge: p3(0, y, v), tip: p3(0, y + long * Math.sin(a), v + long * Math.cos(a)), a, long}
}
/** where a wrong one is held up, and where the friend takes one from him */
const HELD = p3(0, DESK.top + 0.155, DESK.back.v), TAKE = p3(-0.03, DESK.top + 0.14, 0.8)
const stirred = (s: Pick<PacketS, 'phase' | 'nudge' | 'pt' | 'n' | 'touched' | 'still'>) => { const t = s.nudge < 5 ? s.nudge : s.n === 0 && !s.touched && s.phase !== 'seal' ? s.pt - 0.5 : 9; return s.still || t < 0 || t > 0.55 ? 0 : Math.sin((Math.PI * t) / 0.55) }
/** (a phone upright: his face over the page, the page over the pile, and the last hundred pixels for his thumb. Lying down the same, closer together) */
export function packetCam(s: Pick<PacketS, 'k'>, aspect: number): ArenaCam { const k = s.k, tall = aspect < 1; return {at: p3(0, 1.5 * k, 0.08 * k), look: p3(0, (tall ? 0.4 : 0.5) * k, 1.28 * k), fov: tall ? 66 : 56, rate: 6} }
/** he sits right at the table, so that his head stays under the lens and out of its picture */
const SEAT = 0.03
const up = (s: Pick<PacketS, 'k'>, p: L3): L3 => p3(p.u * s.k, p.y * s.k, p.v * s.k)

function hero(s: PacketS, film?: boolean): ArenaActor {
  const y = DESK.top + 0.018, base = {at: p3(0, 0, SEAT * s.k), face: 0}, on = (r: L3, l: L3, more: Partial<ArenaActor['pose']> = {}): ArenaActor => ({...base, pose: {speed: 0, sit: true, mood: 'neutral', lookDown: 0.02, grip: 0.6, flat: 'l', reachR: up(s, r), reachL: up(s, l), ...more}})
  const restR = p3(0.16, y, 0.4), restL = p3(-0.13, y, 0.42)
  if (film && !s.touched) return on(restR, restL, {flat: true})
  if (s.phase === 'end') return on(p3(0.2, y, 0.38), p3(-0.18, y, 0.38), {flat: true, mood: 'laugh', lookDown: 0.02})
  const high = pileHigh(onTable(s)), left = p3(-0.095, DESK.top + high + 0.012, DESK.pile.v0 + 0.004)
  if (s.phase === 'seal') { const e = peel(0.9 * s.r, 0.016); return on(p3(0.045, e.tip.y + 0.004, e.tip.v - 0.012), left, {flat: 'l', grip: 0.7}) }
  if (s.phase === 'fly') { const f = s.fly!, q = Math.sin(Math.PI * clamp(f.t / 0.3)), d = f.k === 'got' || f.k === 'stop' ? -1 : 1; return on(p3(0.12 + 0.05 * q * d, y + 0.05 * q, 0.44), left) }
  // the thumb and a finger on its right corner: never over the face on it
  const e = peel(s.r, high, s.rise), k = 0.4; return on(p3(DESK.big / 2 + 0.006 + s.su, lerp(e.hinge.y, e.tip.y, k), lerp(e.hinge.v, e.tip.v, k) - 0.012), left, {grip: 0.7})
}
function cast(s: PacketS, film?: boolean): (ArenaActor & {who: string})[] {
  const y = DESK.top + 0.018, who = 'mate', flatD = p3(DESK.doubles.u, DESK.top + pileHigh(s.doubles) + 0.014, DESK.doubles.v - 0.01), corner = p3(0.335, y, 0.99)
  const on = (r: L3, l: L3, more: Partial<ArenaActor['pose']> = {}) => [{who, at: up(s, p3(0, 0, DESK.friend)), face: Math.PI, pose: {speed: 0, sit: true, mood: 'warm' as const, lean: 0.03, lookDown: 0, flat: true as const, reachR: up(s, r), reachL: up(s, l), ...more}}]
  if (film && !s.touched) return on(flatD, corner, {mood: 'smile'})
  if (s.phase === 'end') { const q = smooth(s.pt / 0.7)
    if (endOf(s) === 'page') { const a = pageAt(q, -0.215, 0.17, 0.004), b = pageAt(q, 0.215, 0.17, 0.004); return on(a, b, {flat: false, grip: 0.45, mood: 'laugh', lean: 0.05 * q, lookDown: -0.02}) }
    return on(p3(-0.055, lerp(y, DESK.top + 0.09, q), 1.03), p3(0.055, lerp(y, DESK.top + 0.09, q), 1.03), {flat: 'under', grip: 0.5, mood: 'laugh', lean: -0.02, lookDown: -0.05}) }
  // how near he is depends on how long it is up, never on who is on it
  const l = smooth(s.lean), lean = {lean: 0.03 + 0.16 * l, lookDown: -0.12 * l, mood: (s.t - s.brow < 0.8 ? 'surprised' : s.lean > 0.55 ? 'smile' : 'warm') as 'surprised' | 'smile' | 'warm'}
  if (s.phase === 'pause' && packed(s)) return on(p3(-0.07, y + 0.05, 0.86), p3(0.07, y + 0.05, 0.86), {flat: false, grip: 0.5, mood: 'smile'})
  const f = s.fly; if (!f) return on(flatD, corner, lean)
  if (f.k === 'stop' || f.k === 'have') { const q = smooth((f.t - 0.42) / 0.25) * (1 - smooth((f.t - 1.55) / 0.35)), a = p3(-0.075, HELD.y - 0.03, HELD.v), b = p3(0.075, HELD.y - 0.03, HELD.v), go = (from: L3, to: L3) => p3(lerp(from.u, to.u, q), lerp(from.y, to.y, q), lerp(from.v, to.v, q)); return on(go(flatD, a), go(corner, b), {flat: q < 0.3, grip: q < 0.3 ? 0.2 : 0.5, mood: 'laugh', lookDown: 0.02}) }
  // he comes for it, or lays his palm on it: the hand that is nearer, and only as long as that takes
  const to = f.cell < 0 ? null : cellAt(f.cell, 0, 0.02), his = f.k === 'his', q = smooth((f.t - (his ? 0 : 0.18)) / 0.2) * (1 - smooth((f.t - (his ? 0.85 : 0.5)) / 0.2)), at = his && f.t < 0.35 ? TAKE : to ?? flatD
  if (!to && !his) return on({...flatD, y: flatD.y + 0.05 * Math.sin(Math.PI * clamp(f.t / PACKET.land))}, corner, {...lean, mood: f.last ? 'laugh' : 'smile'})
  const right = his || (to && f.cell % 3 < 2), from = right ? flatD : corner, hand = p3(lerp(from.u, at.u, q), lerp(from.y, at.y, q) + 0.02 * Math.sin(Math.PI * q), lerp(from.v, at.v, q)); return on(right ? hand : flatD, right ? corner : hand, {...lean, grip: 0.2, mood: his ? 'laugh' : 'proud'})
}
const standOf = (s: PacketS) => (s.phase === 'end' && endOf(s) === 'page' ? smooth(s.pt / 0.7) : 0)
const scene = (s: PacketS): PacketScene => { const d = due(s) ? dealOf(s.seed, pairsOf(s.lv, s.aspect > 1)) : s; return {k: 'packet', v: s.v, size: s.k, phase: s.phase, pt: s.pt, page: d.page, man: d.pile[0]?.m ?? -1, pile: onTable({...s, pile: d.pile}), r: s.r, su: s.su + (s.slip < 0.3 ? 0.04 * Math.sin((Math.PI * s.slip) / 0.3) : 0), rise: s.rise, fly: s.fly, doubles: s.doubles, top: s.top, packs: s.packs, opened: s.opened, nudge: stirred(s), stand: standOf(s), tower: s.phase === 'end' && endOf(s) === 'doubles', still: s.still, done: s.done, seed: s.seed} }

const shot = (k: number, sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => { const m = (p: L3) => p3(p.u * k, p.y * k, p.v * k); return {s: sec, a: {at: m(a[0]), look: m(a[1]), fov: a[2]}, b: {at: m(b[0]), look: m(b[1]), fov: b[2]}, ...(cue ? {cue} : {})} }
function entry(s: PacketS): FilmShot[] {
  const k = s.k, c = packetCam({k: 1}, s.aspect), tall = s.aspect < 1
  return [
    // along the table: the backs of them, all alike
    shot(k, 1.9, [p3(-0.62, 0.92, 0.12), p3(0.02, 0.6, 0.56), tall ? 44 : 28], [p3(-0.55, 0.9, 0.16), p3(0.03, 0.6, 0.6), tall ? 42 : 27], packed(s) ? 'coins' : 'flap'),
    // the two of them, and between them the page
    shot(k, 1.9, [p3(1.35, 1.28, -0.98), p3(0.02, 0.82, 0.78), tall ? 56 : 34], [p3(1.25, 1.26, -0.92), p3(0.02, 0.82, 0.8), tall ? 55 : 33], 'page'),
    // over his head and down to his hands
    shot(k, 1.8, [p3(0.3, 1.78, -0.85), p3(0.02, 0.6, 0.9), tall ? 60 : 44], [c.at, c.look, c.fov], 'tick'),
  ]
}
/** over his own shoulder, so that both heads are whole and in the upper half: from the right for the page that is stood up, from the left for the tower */
function exit(s: PacketS, h: L3, good: boolean): FilmShot[] {
  const k = s.k, tall = s.aspect < 1, side = good || endOf(s) === 'page' ? 1 : -1, at = (u: number, y: number, v: number) => p3(h.u / k + u * side, y, h.v / k - SEAT + v)
  return tall ? [shot(k, 6, [at(0.66, 1.64, -1.13), at(-0.1, 0.42, 0.66), 52], [at(0.6, 1.6, -1.05), at(-0.1, 0.42, 0.66), 52])] : [shot(k, 6, [at(0.96, 1.43, -1.27), at(0.05, 0.67, 0.66), 34], [at(0.9, 1.4, -1.2), at(0.05, 0.67, 0.66), 34])]
}

const K = 'story.act3d.packet'
export const WORDS: PlugWords = {
  'story.act.packet-open.title': 'By the hair',
  'story.act.packet-open.cut.1': 'Face down first',
  'story.act.packet-open.cut.2': 'A page full of holes',
  'story.act.packet-open.cut.3': 'Lift only the edge',
  'story.act.packet-open.story.page': 'Eight men and one hole. He carries that page home like a trophy.',
  'story.act.packet-open.story.doubles': 'A tower of doubles, and one of them stuck to his forehead.',
  'story.act3d.do.packet-open': 'Lift the edge. Left: double. Right: new.',
  'story.act3d.how.packet': 'Pull up slowly, then left or right.',
  'story.act3d.tap.packet': 'Do this one for me',
  'story.act3d.score.packet': 'known by the edge',
  'story.act3d.stat.packet': 'Known by the edge: {n} of 9',
  [`${K}.goal.seal`]: 'Lift the flap', [`${K}.goal.look`]: 'Left: double. Right: new.', [`${K}.goal.end`]: 'Look at him',
  [`${K}.hint`]: 'Is he on the page? Then he’s a double.',
  [`${K}.ctl.lift`]: 'Lift', [`${K}.ctl.left`]: 'Double', [`${K}.ctl.right`]: 'New',
  [`${K}.say.hi`]: '“My page, my pile. Only the edge!”',
  [`${K}.say.hi.packets`]: '“My packets, my page. You open them.”',
  [`${K}.say.hi.first`]: '“First packet’s yours. The page is mine.”',
  [`${K}.say.look`]: '“Look first! Lift the edge.”',
  [`${K}.say.got`]: '“Got!”', [`${K}.say.need`]: '“Need!”',
  [`${K}.say.hair`]: '“From the hair? Only the hair?”',
  [`${K}.say.have`]: '“Look at the page. He’s there.”',
  [`${K}.say.stuck`]: '“You only just stuck him in!”',
  [`${K}.say.missing`]: '“Stop! I haven’t got him!”',
  [`${K}.say.lean`]: '“Who? Who? Show me!”',
  [`${K}.say.mine`]: '“I know him! Give him here.”',
  [`${K}.say.next`]: '“Next packet. Quiet a second.”',
  [`${K}.say.torn`]: '“In one go! Half the wrapper’s gone!”',
  [`${K}.say.careful`]: '“Along the seam. Like a surgeon.”',
  [`${K}.say.wait`]: '“Take your time. He isn’t going anywhere.”',
  [`${K}.say.last`]: '“Him again? He’s everywhere!”',
  [`${K}.say.last.packets`]: '“Him again? He lives in every packet!”',
  [`${K}.say.end.sharp`]: '“You knew them by their hair!”',
  [`${K}.say.end.page`]: '“One hole left. Like a missing tooth.”',
  [`${K}.say.end.doubles`]: '“I’ve got a whole team of him.”',
  'story.act.cue.packet-seal': 'Pull the flap up', 'story.act.cue.packet-lift': 'Pull the edge up', 'story.act.cue.packet-send': 'Left: double · Right: new',
}
function say(s: PacketS): {key: string; who: string} | null {
  if (s.phase === 'end') return s.pt < 0.8 ? null : {key: `${K}.say.end.${packetStars(s) === 3 ? 'sharp' : endOf(s)}`, who: 'mate'}
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: 'mate'} : null
}

export const PACKET_PLUG = plug<PacketS>({
  id: PACKET_ID, kind: 'packet', home: 'kiosk', family: 'hands', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel: s => { if (s.phase !== 'seal') s.want = 0; s.down = s.spent = s.btn = false; s.su = 0; s.tr = [] },
  guide: ['Lift and send', 'Pull up slowly, then left or right.', 'Pull the edge up until you know him, then slide: left if he’s on the page, right if he’s missing. Let go and he lies down again. Too long, and your friend sees him first.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, keys: ['ArrowLeft', 'a']}, {id: 'lift', label: `${K}.ctl.lift`, hold: true, keys: ['ArrowUp', 'w', ' ']}, {id: 'right', label: `${K}.ctl.right`, keys: ['ArrowRight', 'd']}],
  shows: (s, id) => s.phase !== 'end' && (id === 'lift' || s.phase !== 'seal'),
  press, value: (s, id) => (id === 'lift' && (s.phase === 'seal' || s.phase === 'lift') ? s.r : null),
  cue: (s, L) => s.phase === 'seal' ? {line: s.r < 0.1 ? L('packet-seal') : ''} : s.phase === 'end' || s.auto !== null || s.n >= 3 ? {line: ''} : s.r >= PACKET.look && s.seen >= PACKET.look ? {line: L('packet-send'), hot: true} : s.n < 2 && (s.phase === 'ready' || s.phase === 'lift') ? {line: L('packet-lift')} : {line: ''},
  stat: s => ({key: 'story.act3d.stat.packet', vars: {n: String(s.edge)}}),
  entry, exit, mouth: (_, s) => ((s as PacketS | undefined)?.aspect ?? 0) > 1 ? 1 * ((s as PacketS).k) : 1.045 * ((s as PacketS | undefined)?.k ?? 1), air: () => null,
  def: {
    kind: 'packet', start, step, input, tap, stars: packetStars,
    // (how he opened it is only told where he did: the packets of the story remember it)
    result: s => resultOf(packetStars(s), s.phase !== 'end' || !s.touched ? {} : {'act:packet:end': endOf(s), 'script:F06:new': 4, 'script:F06:doubles': 5, ...(s.opened ? {'script:F06:opened': s.opened} : {})}),
    words: s => ({goal: `${K}.goal.${s.phase === 'seal' || s.phase === 'end' ? s.phase : 'look'}`, hint: `${K}.hint`}),
    say, meter: s => clamp(s.n / PACKET.all), plane: s => ({n: p3(0, 1, 0), d: DESK.top * s.k}), scene, hero: (s, film) => hero(s, film), cast: (s, film) => cast(s, film), cam: packetCam, score: s => s.edge, clock: () => 16 * 60 + 30,
  },
})
