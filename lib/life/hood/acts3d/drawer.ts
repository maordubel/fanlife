/**
 * LIFE · the acts in the street — THE DRAWER (`drawer-pull`). He looks into an open drawer, shuts it, opens it again, and
 * something is in it that was not there before. The finger is the drawer: down the glass is shut, up the glass is open, and a
 * drawer that is shut opens whichever way he slides, so the first go always works. What is new he touches.
 *
 *   stuck   it gives a finger's breadth and knocks back; the second pull opens it (only where nobody has opened it for years)
 *   look    open: this is what is in it. He shuts it when he likes
 *   shut    in the dark for a moment. Gently, and everything stays where it was; hard, and things have moved
 *   find    open again: the new one, or two, or (from the second level) none at all, and then it is right to shut it
 *   hold    it is in his hand, near his face, and somebody has something to say about it. Any touch cuts that short
 *   last    a hand's breadth further out, from the very back
 *   end     everything seen at first look, or not quite: two pictures, neither of them a telling off
 *
 * Who asks for it: `pay` (nine years old; the neighbour whose window it was comes in for half of what he owns, and with every
 * shutting puts one thing back; four coins stay with him), `box` (twelve; his shoebox, and three things of Dad's in their order),
 * `sink` (seven; the drawer under the sink that wins every morning, with Dad), and with no name at all: a chest of drawers, on his
 * knees, any age, and no word about whose. A new one is a row in `ROWS`. No clock. Pure and deterministic;
 * `rush-render/acts/drawer.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {glassOf} from './project'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const DRAWER_ID = 'drawer-pull'
export type DrawerWay = 'plain' | 'small' | 'pay' | 'box' | 'sink'
export type DrawerEnd = 'a' | 'b'
type Phase = 'stuck' | 'look' | 'shut' | 'find' | 'hold' | 'last' | 'end'
/** small things, told apart by their shape */
export const KINDS = ['marble', 'cap', 'keyround', 'keysquare', 'coat', 'shirt', 'spool', 'thimble', 'dice', 'eraser', 'candle', 'peg', 'bulb', 'top', 'shell', 'car', 'comb', 'sock', 'padlock', 'opener', 'sheet', 'ticket', 'old', 'sweet', 'whistle', 'programme', 'stub', 'badge', 'photo', 'pennant', 'packet'] as const
export type Kind = (typeof KINDS)[number]
/** two that are easily taken for one another */
const BROTHERS: readonly (readonly [Kind, Kind])[] = [['keyround', 'keysquare'], ['coat', 'shirt'], ['spool', 'thimble'], ['dice', 'eraser'], ['candle', 'peg'], ['bulb', 'top'], ['marble', 'cap'], ['keysquare', 'opener']]

export const DRAWER = {/** rounds before the last one (one fewer in two goes of five), and things in it at the start, by level */ rounds: [5, 6, 7, 7], first: [3, 4, 4, 4], /** from this round on the new one looks like one that was there */ alike: [4, 3, 2, 2],
  /** pairs of things that change places: shut briskly, and shut hard */ brisk: [0, 1, 1, 2], hard: [1, 2, 2, 3], /** strokes a second: from here it is brisk, from here it is hard */ speed: [3.8, 7.5],
  /** a stroke, in heights of the glass: upright and lying down; a finger that moved less than this was a touch; a turn of this much is the next stroke */ stroke: [0.24, 0.42], dead: [0.028, 0.05], turn: [0.05, 0.09],
  /** half way is not needed: over this, or this fast, it goes the rest by itself */ go: 0.35, flick: 2.5,
  /** seconds: in the dark; a look that counts; the new one stirs by itself; the hand's way there, up, held, and back */ dark: 0.35, looked: 0.9, stir: [9, 9, 12, 14], reach: 0.16, up: 0.35, held: 1.25, back: 0.22, end: 2.8, /** one ending is told later: when the picture is cut to it, and how long it is then */ later: 2.4, alone: 1.6,
  /** he is told again what the hand does; a finger that stands still in the middle of a stroke is let go; between the last of the help and the thing itself */ rest: 7, stale: 2.5, help: 5,
  /** pixels round a thing that are the thing */ near: 46, tries: 3} as const

/* ─── the chest, and what it is like from in front of him: −v is him, +v is the lens ─── */
export const CHEST = {w: 0.72, top: 0.8, v0: 0.58, v1: 1.04, /** the drawer: the top edge of its front, its floor, half its inside, how long it is */ rim: 0.745, floor: 0.68, hw: 0.29, long: 0.42, /** where its front is when it is open */ open: 0.24} as const
/** where the front of the drawer is */
export const frontV = (x: number): number => lerp(CHEST.v0, CHEST.open, x)
const PU = 0.082
/** the eleven places, and the last one behind them all: across, and in from the front */
export const SLOTS: readonly {u: number; d: number}[] = [...[3, 1, -1, -3].map(n => ({u: n * PU, d: 0.055})), ...[2, 0, -2].map(n => ({u: n * PU, d: 0.14})), ...[3, 1, -1, -3].map(n => ({u: n * PU, d: 0.225})), {u: 0, d: 0.285}]
const BACK = 11, OUT = 1.15
/** the ends of the front stand out past the drawer: that is where it is held, so that no hand lies over what is in it */
export const EAR = 0.35
/** a hand on the front of it: behind the edge, and as it comes home, lower, out of the way of the top it goes under */
const grab1 = (u: number, x: number): L3 => { const k = 1 - clamp(x); return p3(u, CHEST.rim - 0.075 * k, frontV(x) - 0.02 - 0.035 * k) }

/* ─── who asks for it: a row each ─── */
type Row = {/** who is with him, and how */ mate: 'neighbour' | 'dad' | null; sit: boolean; /** he is on his knees */ knees: boolean; /** it sticks */ stuck: boolean; at: L3; mateAt: L3; /** how high he looks at a thing */ hold: number; hour: number
  /** what is in it first, what may come, and what is at the very back */ first: readonly Kind[]; pool: readonly Kind[]; last: readonly Kind[]; /** the rounds in their order, when they are told (`none`: an empty one) */ told?: readonly (readonly (readonly Kind[])[])[]
  /** he puts things in with his own hand; what of it goes back to its owner; what lies on top at the end */ puts: boolean; gives: readonly Kind[]; lay: readonly Kind[]; /** first in the words */ word: string}
const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const HOME: readonly Kind[] = ['marble', 'cap', 'keyround', 'keysquare', 'coat', 'shirt', 'spool', 'thimble', 'dice', 'eraser', 'candle', 'peg', 'top', 'shell', 'padlock', 'bulb', 'comb']
const PLAIN: Row = {mate: null, sit: false, knees: true, stuck: true, at: p3(0, 0, -0.12), mateAt: p3(0, 0, 0), hold: 0.86, hour: 16 * 60 + 40, first: ['spool', 'keyround', 'coat', 'marble'], pool: HOME, last: ['packet'], puts: false, gives: [], lay: [], word: ''}
export const ROWS: Readonly<Record<DrawerWay, Row>> = {
  plain: PLAIN,
  // the same drawer for a boy: on his knees he is a crown of hair behind the chest, so he stands
  small: {...PLAIN, knees: false, at: p3(0, 0, 0), hold: 0.92},
  pay: {mate: 'neighbour', sit: true, knees: false, stuck: false, at: p3(0.19, 0, 0), mateAt: p3(-0.21, 0, -0.2), hold: 0.94, hour: 17 * 60 + 10, first: ['dice', 'keyround', 'cap', 'shell'], pool: ['marble', 'cap', 'keyround', 'keysquare', 'coat', 'shirt', 'dice', 'eraser', 'top', 'shell', 'car', 'comb', 'sock', 'padlock', 'peg', 'spool', 'thimble'], last: ['whistle'], puts: true, gives: [], lay: [], word: 'pay.'},
  box: {mate: 'dad', sit: true, knees: false, stuck: false, at: p3(0.19, 0, -0.06), mateAt: p3(-0.21, 0, -0.2), hold: 1.0, hour: 19 * 60 + 10, first: ['ticket', 'shirt', 'sheet', 'marble'], pool: HOME, last: ['programme'],
    told: [[['sweet'], ['old'], ['keyround'], ['coat']], [['sweet'], ['old'], [], ['keyround'], ['coat']], [['sweet'], ['old'], [], ['keysquare', 'opener'], ['coat']], [['sweet'], ['old'], [], ['keysquare', 'opener'], ['coat']]], puts: true, gives: ['keyround', 'keysquare'], lay: ['old', 'coat'], word: 'box.'},
  sink: {mate: 'dad', sit: false, knees: true, stuck: true, at: p3(0.19, 0, 0), mateAt: p3(-0.21, 0, -0.14), hold: 0.9, hour: 8 * 60, first: ['candle', 'spool', 'keyround', 'cap'], pool: HOME, last: ['stub', 'badge', 'photo', 'pennant'], puts: false, gives: [], lay: [], word: 'dad.'}}
/** nobody is with him */
const alone = (v: DrawerWay): boolean => !ROWS[v].mate
/** a grown one by himself is on his knees; under the sink that is Dad */
const kneels = (v: DrawerWay): boolean => ROWS[v].knees && !ROWS[v].mate

export type Thing = {id: number; kind: Kind; slot: number; turn: number; du: number; dd: number}
/** the finger: where the stroke began, which way, from which side, and how fast; `over`: it has done its work and must turn or lift */
type Finger = {y0: number; x: number; y: number; dir: -1 | 0 | 1; from: 0 | 1; k: number; vel: number; ly: number; lt: number; at: number; over: boolean; ext: number; moved: boolean}
export type DrawerS = Act3dState & {kind: 'drawer'; v: DrawerWay; aspect: number; phase: Phase; pt: number; still: boolean
  /** how far it is out, which end it was at last, where it goes by itself and how fast */ x: number; base: 0 | 1; want: 0 | 1 | null; rate: number; auto: boolean; down: Finger | null
  r: number; of: number; plan: Kind[][]; box: Thing[]; news: number[]; last: Kind; n: number; dark: number; pulls: number
  hand: {id: number; back: boolean; from: L3; final: boolean} | null; took: 'r' | 'l'; no: {id: number; t: number} | null; tries: number; missed: boolean; helped: boolean; shown: boolean; looked: number; clean: number; passed: number; opened: number; shuts: number; slams: number
  out: number[]; sel: number; lastHelp: number; rest: number; touched: boolean; laid: Kind[]; said: {key: string; t: number; for: number} | null; roll: number}
/** a thing as it is seen: where, how it lies, how high it is lifted, ruled out, and in his hand */
export type Seen = {id: number; kind: Kind; at: L3; turn: number; tip: number; out: boolean; sel: boolean; held: number}
export type DrawerScene = {k: 'drawer'; v: DrawerWay; phase: Phase; pt: number; x: number; /** what the drawer itself does at the end: aside, nearer to him, tipped */ aside: number; nearer: number; tip: number; things: readonly Seen[]; took: 'r' | 'l'; both: boolean; lid: number; coins: 'tin' | 'palm'; /** his palm on the other side of the drawer, when there is something on it */ mateHand: L3 | null; /** later, and nobody with him */ later: boolean; end: DrawerEnd | null; still: boolean; done: boolean; seed: number}

const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d), mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!
/** the next number of the seed: the state carries it, so a go can be played again to the letter */
const rnd = (s: {roll: number}): number => { s.roll = (Math.imul(s.roll, 1103515245) + 12345) >>> 0; return (s.roll >>> 8) / 16777216 }

function start(o: {act: DrawerS['act']; seed: number; level: number; v?: string; still?: boolean; again?: boolean}): DrawerS {
  const v: DrawerWay = o.v && o.v !== 'plain' && o.v in ROWS ? (o.v as DrawerWay) : 'plain', R = ROWS[v], L = Math.min(3, o.level + (o.again ? 1 : 0)), r = seeded(o.seed * 37 + 11)
  const mixd = <T,>(l: readonly T[]): T[] => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
  const n = lv(DRAWER.first, L), last = R.last[Math.floor(r() * R.last.length)]!, first = R.told ? R.first.slice(0, n) : mixd([...R.first, ...R.pool.filter(k => !R.first.includes(k))].slice(0, 9)).slice(0, n)
  let plan: Kind[][]
  if (R.told) plan = lv(R.told, L).map(k => [...k])
  else { // which rounds are empty and which bring two; then what they bring
    const of = lv(DRAWER.rounds, L) - (r() < 0.4 ? 1 : 0), none = L === 0 ? -1 : L === 1 ? 2 + Math.floor(r() * 3) : 2 + Math.floor(r() * 2), two = L >= 2 ? 4 + Math.floor(r() * (of - 4)) : -1, had = new Set<Kind>(first), pool = mixd(R.pool.filter(k => !had.has(k) && k !== last)); plan = []
    const next = (i: number): Kind => { const twin = i >= lv(DRAWER.alike, L) - 1 ? mixd(BROTHERS).flatMap(([a, b]) => (had.has(a) && pool.includes(b) ? [b] : had.has(b) && pool.includes(a) ? [a] : []))[0] : undefined, k = twin ?? pool[0]!; pool.splice(pool.indexOf(k), 1); had.add(k); return k }
    for (let i = 0; i < of; i++) plan.push(i === none ? [] : i === two ? [next(i), next(i)] : [next(i)])
  }
  const s: DrawerS = {act: o.act, kind: 'drawer', t: 0, done: false, lv: L, limit: 1e9, assist: false, fx: [], seed: o.seed, v, aspect: 0.46, phase: R.stuck ? 'stuck' : 'look', pt: 0, still: !!o.still, x: R.stuck ? 0 : 1, base: R.stuck ? 0 : 1, want: null, rate: 4, auto: false, down: null,
    r: 0, of: plan.length, plan, box: [], news: [], last, n: 0, dark: 0, pulls: 0, hand: null, took: 'r', no: null, tries: 0, missed: false, helped: false, shown: false, looked: 0, clean: 0, passed: 0, opened: 0, shuts: 0, slams: 0, out: [], sel: -1, lastHelp: -9, rest: 0, touched: false, laid: [], said: {key: 'hi', t: 0.5, for: 3}, roll: (o.seed * 2654435761 + 97) >>> 0}
  if (R.stuck) s.said = null
  for (const k of first) put(s, k); return s
}
/** a thing goes into a free place, a little out of line */
function put(s: DrawerS, kind: Kind, slot?: number): number {
  const free = SLOTS.map((_, i) => i).filter(i => i !== BACK && !s.box.some(b => b.slot === i)), at = slot ?? free[Math.floor(rnd(s) * free.length)] ?? 5
  s.box.push({id: s.n, kind, slot: at, turn: (rnd(s) - 0.5) * 1.6, du: (rnd(s) - 0.5) * 0.012, dd: (rnd(s) - 0.5) * 0.01}); return s.n++
}

/* ─── what the hand does ─── */
const say1 = (s: DrawerS, key: string, sec = 2.4) => { s.said = {key, t: s.t, for: sec} }
const isOpen = (s: DrawerS): boolean => s.x >= 0.8
/** he may touch something in it now */
const looking = (s: DrawerS): boolean => (s.phase === 'find' || s.phase === 'last') && isOpen(s)
const lie = (s: Pick<DrawerS, 'aspect'>): 0 | 1 => (s.aspect > 1 ? 1 : 0)
/** how fast it was going when it came home: gently (0), briskly (1), hard (2) */
const force = (perSec: number): 0 | 1 | 2 => (perSec >= DRAWER.speed[1] ? 2 : perSec >= DRAWER.speed[0] ? 1 : 0)
/** what was in it slides about: some change places with another, or with nothing */
function shake(s: DrawerS, f: 0 | 1 | 2): void {
  for (const b of s.box) { b.du = clamp(b.du + (rnd(s) - 0.5) * 0.008, -0.012, 0.012); b.dd = clamp(b.dd + (rnd(s) - 0.5) * 0.006, -0.008, 0.008); b.turn += (rnd(s) - 0.5) * (f === 2 ? 1.6 : 0.22) }
  const n = f === 2 ? lv(DRAWER.hard, s.lv) : f === 1 ? lv(DRAWER.brisk, s.lv) : 0
  for (let i = 0; i < n; i++) { const b = s.box[Math.floor(rnd(s) * s.box.length)]!, to = Math.floor(rnd(s) * BACK); if (b.slot === BACK || to === b.slot) continue; const c = s.box.find(x => x.slot === to); if (c) c.slot = b.slot; b.slot = to }
}
/** in the dark: what this round brings is in it, and everything before it is forgotten */
function bring(s: DrawerS): void {
  s.dark = DRAWER.dark; s.tries = 0; s.missed = s.helped = s.shown = false; s.looked = 0; s.out = []; s.sel = -1; s.no = null; s.pt = 0
  if (s.r >= s.of) { s.phase = 'last'; s.news = [put(s, s.last, BACK)]; return }
  s.phase = 'shut'; s.news = s.plan[s.r]!.map(k => put(s, k))
}
/** it has come to one of its two ends */
function land(s: DrawerS, to: 0 | 1, f: 0 | 1 | 2): ActCue[] {
  s.want = null; if (s.phase === 'stuck') { s.x = 0; if (!to) return []
    if (!s.pulls++) { s.auto = false; say1(s, ROWS[s.v].mate ? 'hi' : 'stuck'); return ['knob'] }
    s.x = 1; s.base = 1; s.phase = 'look'; s.pt = 0; s.auto = false; if (s.v === 'sink') say1(s, 'two', 2); return ['lid'] }
  s.x = to && s.phase === 'last' ? OUT : to; s.auto = false; if (to === s.base) return []
  s.base = to
  if (to) { s.opened++; return ['tick'] }
  s.shuts++; const ev: ActCue[] = [f === 2 ? 'door' : 'click'], loud = f === 2 && !s.slams++ && !!ROWS[s.v].mate && s.v !== 'box'
  if (s.phase === 'look') { shake(s, f); bring(s) }
  else if (s.phase === 'find') {
    if (s.news.length) { s.missed = true; s.phase = 'shut'; s.dark = DRAWER.dark; shake(s, f); s.sel = -1 } // (it is still in there: he may look again)
    else if (s.looked < DRAWER.looked && !s.helped && !s.tries) { s.phase = 'shut'; s.dark = DRAWER.dark } // too quick to have seen anything
    else { if (!s.tries && !s.helped) s.clean++; s.r++; say1(s, 'none'); shake(s, f); bring(s); return [...ev, 'note-3'] }
  } else if (s.phase === 'last') { s.dark = DRAWER.dark; s.sel = -1 }
  if (loud) say1(s, 'slam'); return ev
}
/** where a thing lies, in the act's own metres */
export function placeOf(s: Pick<DrawerS, 'x'>, b: Thing): L3 { const q = SLOTS[b.slot]!; return p3(q.u + b.du, CHEST.floor + 0.012, frontV(s.x) + q.d + b.dd) }
/** the thing under this point of the glass, or −1 */
function under(s: DrawerS, x: number, y: number): number {
  const H = lie(s) ? 390 : 844, c = drawerCam(s, s.aspect); let best = -1, d = DRAWER.near as number
  for (const b of s.box) { const g = glassOf(c, s.aspect, placeOf(s, b)), e = Math.hypot((g.x - x) * H * s.aspect, (g.y - y) * H); if (e < d) { d = e; best = b.id } } return best
}
/** this one, he says */
function take(s: DrawerS, id: number): ActCue[] {
  const b = s.box.find(x => x.id === id); if (!b || !looking(s)) return []; s.sel = -1; s.touched = true
  if (!s.news.includes(id)) {
    s.no = {id, t: s.t}; s.tries++; say1(s, 'old', 1.9)
    // (after the third one it is shown to him; the last of all he finds himself, however long he likes)
    if (s.phase === 'find' && s.news.length && s.tries >= DRAWER.tries) { s.shown = true; s.passed++; return ['stamp-miss', ...grab(s, s.news[0]!, 'show')] } return ['stamp-miss'] }
  return grab(s, id, b.kind)
}
function grab(s: DrawerS, id: number, key: string): ActCue[] {
  const b = s.box.find(x => x.id === id)!, final = s.phase === 'last'; s.hand = {id, back: false, from: placeOf(s, b), final}; s.took = b.slot !== BACK ? (placeOf(s, b).u < ROWS[s.v].at.u - 0.02 ? 'l' : 'r') : alone(s.v) ? 'r' : 'l'; s.phase = 'hold'; s.pt = 0; s.down = null; s.want = null; s.out = []; s.x = final ? OUT : 1
  if (key === 'old') key = 'first' // (Dad's first ticket; `old` is what is said of a thing that was always there)
  const own = `${ROWS[s.v].word}${key}`; if (`${K}.say.${own}` in WORDS) say1(s, key, 2.3); else if (final) s.said = null; else say1(s, 'new', 2.2)
  return final ? ['page', 'keep'] : ['reveal']
}
/** it goes back to its place, and the round is over when nothing new is left */
function lower(s: DrawerS): ActCue[] {
  const h = s.hand!, b = s.box.find(x => x.id === h.id)!; s.hand = null; s.pt = 0; s.news = s.news.filter(i => i !== h.id)
  if (h.final) { s.phase = 'end'; s.said = null; return [] }
  if (ROWS[s.v].gives.includes(b.kind)) s.box = s.box.filter(x => x !== b)
  if (s.news.length) { s.phase = 'find'; s.looked = 0; return [] }
  if (!s.tries && !s.missed && !s.helped) s.clean++; s.r++; s.phase = 'look'; return []
}
/** a touch while he looks at it: enough of that */
const enough = (s: DrawerS) => { if (s.phase === 'hold' && s.hand && !s.hand.final && s.pt > DRAWER.reach + DRAWER.up && !s.hand.back) { s.pt = DRAWER.reach + DRAWER.up + DRAWER.held; s.hand.back = true } }

function input(s: DrawerS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.down = null; return [] }
  const {x, y} = i.p, L = lie(s), k = DRAWER.stroke[L]
  if (i.k === 'down') { s.touched = true; s.rest = 0; s.auto = false; if (s.phase === 'hold') { enough(s); s.down = null; return [] }
    s.down = {y0: y, x, y, dir: 0, from: s.x >= 0.5 ? 1 : 0, k: 0, vel: 0, ly: y, lt: i.t, at: s.t, over: false, ext: y, moved: false}; return [] }
  const d = s.down; if (!d) return []
  const dt = (i.t - d.lt) / 1000; if (dt > 0.004) { d.vel = lerp(d.vel, (y - d.ly) / dt, 0.65); d.ly = y; d.lt = i.t }
  if (i.k === 'up') { s.down = null; s.rest = 0; if (!d.moved) return touch(s, d.x, d.y); if (d.over) return []
    const fast = (d.vel * d.dir) / k; s.want = d.k > DRAWER.go || fast > DRAWER.flick ? ((1 - d.from) as 0 | 1) : d.from; s.rate = s.want === d.from ? 5.5 : clamp(fast, 3.3, 9); return [] }
  s.rest = 0; d.x = x; d.y = y
  if (d.over) { // the same finger turns round: that is the next stroke
    if ((y - d.ext) * d.dir > 0) d.ext = y; if (Math.abs(y - d.ext) < DRAWER.turn[L]) return []
    d.y0 = d.ext; d.dir = 0; d.over = false; d.k = 0; d.from = s.base; if (s.phase === 'hold') return [] }
  const dy = y - d.y0; if (!d.dir) { if (Math.abs(dy) < DRAWER.dead[L]) return []; d.dir = dy > 0 ? 1 : -1; d.moved = true; s.sel = -1; const had = s.want; s.want = null
    if (d.from && d.dir < 0) { d.over = true; d.ext = y; s.want = had === null && s.x >= 1 ? null : 1; return [] } // it is as far out as it goes
    d.y0 = y - d.dir * (DRAWER.dead[L] + k * clamp(d.from ? 1 - s.x : s.phase === 'stuck' ? 0 : s.x) * (had === null ? 0 : 1)) } // (caught on its way: from where it is)
  d.at = s.t; const run = clamp((dy * d.dir - DRAWER.dead[L] * 0.5) / k); d.k = run; follow(s, d.from ? 1 - run : run)
  if (run < 1) return []
  d.over = true; d.ext = y; if (!d.from && s.dark > 0) { s.want = 1; s.rate = 7; return [] } return land(s, (1 - d.from) as 0 | 1, d.from ? force(Math.abs(d.vel) / k) : 0)
}
/** how far out it may be just now: in the dark it stays shut, and one that sticks gives a finger's breadth */
const follow = (s: DrawerS, x: number) => { s.x = s.phase === 'stuck' && !s.pulls ? Math.min(0.1, x * 0.14) : s.dark > 0 && !s.base ? Math.min(0.03, x) : x * (s.phase === 'last' ? OUT : 1); seen(s) }
/** far enough out to be looked into */
const seen = (s: DrawerS) => { if (s.phase === 'shut' && s.dark <= 0 && s.x >= 0.8) { s.phase = 'find'; s.pt = 0; s.lastHelp = s.t - DRAWER.help * 0.5 } }
/** upright, a touch is the answer; lying down everything is half as big: the first touch lifts it, the second takes it */
function touch(s: DrawerS, x: number, y: number): ActCue[] {
  if (!looking(s)) return []; const id = under(s, x, y); if (id < 0) { s.sel = -1; return [] }
  if (lie(s) && s.sel !== id) { s.sel = id; return ['tick'] } return take(s, id)
}

/** the way without looking: a stroke for him, then two that were always there are ruled out, and only then the thing itself; after each the hand is his again */
function tap(s: DrawerS): ActCue[] {
  if (s.done || s.phase === 'end') return []; s.assist = s.touched = true; s.down = null; s.rest = 0
  if (s.phase === 'hold') { enough(s); return [] }
  if (!looking(s)) { if (s.want === null) { s.want = s.phase === 'look' ? 0 : 1; s.rate = 3.2; s.auto = true } return [] }
  const left = s.box.filter(b => !s.out.includes(b.id)), old = left.filter(b => !s.news.includes(b.id))
  if (left.length > 3 && old.length) { s.lastHelp = s.t; for (let i = 0; i < Math.min(2, left.length - 3) && old.length; i++) s.out.push(old.splice(Math.floor(rnd(s) * old.length), 1)[0]!.id); return ['flick'] }
  if (s.t - s.lastHelp < DRAWER.help) return []
  s.helped = true; s.lastHelp = s.t; if (s.news.length) return grab(s, s.news[0]!, s.box.find(b => b.id === s.news[0])!.kind); s.want = 0; s.rate = 3.2; s.auto = true; return []
}
/** what the light may stop at, from the far left */
const rowOf = (s: DrawerS): Thing[] => s.box.filter(b => !s.out.includes(b.id)).sort((a, b) => SLOTS[a.slot]!.d - SLOTS[b.slot]!.d || SLOTS[b.slot]!.u - SLOTS[a.slot]!.u)
function press(s: DrawerS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end' || !on) return []; s.touched = true; s.rest = 0; s.down = null; if (s.phase === 'hold') { enough(s); return [] }
  if (id === 'slide') { if (s.want === null) { s.want = s.x >= 0.5 ? 0 : 1; s.rate = 3.4; s.sel = -1 } return [] }
  if (!looking(s)) return []
  if (id === 'next') { const l = rowOf(s), i = l.findIndex(b => b.id === s.sel); s.sel = l[(i < 0 ? s.seed + s.r * 3 + s.tries : i + 1) % l.length]!.id; return ['tick'] }
  return id === 'take' && s.sel >= 0 ? take(s, s.sel) : []
}
/** a finger the system took away: the drawer goes back to where it was, and nothing was touched */
const cancel = (s: DrawerS) => { const d = s.down; s.down = null; if (d?.moved && !d.over) { s.want = d.from; s.rate = 5.5 } }

function step(s: DrawerS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.rest += dt; if (s.said && s.t - s.said.t > s.said.for) s.said = null
  if (s.no && s.t - s.no.t > 0.6) s.no = null
  if (s.phase === 'end') { s.x = near(s.x, endX(s), dt * 2.4); if (s.pt >= (s.v === 'pay' && endOf(s) === 'b' ? DRAWER.later + DRAWER.alone : DRAWER.end)) { s.done = true; ev.push('objective') } return ev }
  if (s.dark > 0) { s.dark -= dt; if (s.dark <= 0 && s.down && !s.down.over && s.down.dir && !s.down.from) follow(s, s.down.k) }
  const d = s.down; if (d?.dir && !d.over && s.t - d.at > DRAWER.stale) { s.want = d.k > DRAWER.go ? ((1 - d.from) as 0 | 1) : d.from; s.rate = 3.4; d.over = true; d.ext = d.y }
  if (s.want !== null && !(s.want === 1 && s.dark > 0 && !s.base)) {
    const top = s.phase === 'stuck' && !s.pulls ? 0.1 : s.phase === 'last' ? OUT : 1, to = s.want ? top : 0; s.x = near(s.x, to, dt * (s.phase === 'stuck' && !s.pulls ? 0.7 : s.rate)); seen(s)
    if (Math.abs(s.x - to) < 1e-6) { const w = s.want; ev.push(...land(s, w, w === 0 && !s.auto ? force(s.rate) : 0)) } }
  // (left half way by a help or a button: it goes to the end it is nearer to)
  else if (s.want === null && !s.down && s.x > 0 && s.x < 1) { s.want = s.x >= 0.5 ? 1 : 0; s.rate = 5 }
  if (looking(s)) s.looked += dt
  // sink: what one does with a drawer that is open at last
  if (s.v === 'sink' && s.phase === 'look' && !s.r && s.pt > 2.1 && s.pt - dt <= 2.1) say1(s, 'shut', 3)
  if (s.phase === 'hold') { const [a, b, c] = [DRAWER.reach + DRAWER.up, DRAWER.held, DRAWER.back]; if (s.pt >= a + b) { if (s.hand!.final) ev.push(...lower(s)); else { s.hand!.back = true; if (s.pt >= a + b + c) ev.push(...lower(s)) } } }
  return ev
}

/* ─── what became of it ─── */
export const drawerStars = (s: DrawerS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : s.clean >= s.of - 1 ? 3 : s.clean >= Math.ceil(s.of / 2) ? 2 : 1) as Stars)
export const endOf = (s: DrawerS): DrawerEnd => (drawerStars(s) === 3 ? 'a' : 'b')
/** where the drawer comes to rest in the last picture */
const endX = (s: DrawerS): number => (s.v === 'pay' && endOf(s) === 'a' ? 0.5 : alone(s.v) || s.v === 'sink' ? OUT : 1)
/** the neighbour has gone home, and he opens it once more */
export const later = (s: DrawerS): boolean => s.phase === 'end' && s.v === 'pay' && s.pt >= DRAWER.later && endOf(s) === 'b'
const tale = (s: DrawerS): string => (alone(s.v) ? endOf(s) : `${s.v}-${endOf(s)}`)

/* ─── the picture ─── */
/** over the back of the chest, down into the drawer, with both faces over it; lying down it stands to one side, so that what is said has a place of its own. At the end it comes down to look at them */
export function drawerCam(s: DrawerS, aspect: number): ArenaCam {
  const tall = aspect < 1; if (later(s)) return {at: p3(-0.34, 1.66, 1.62), look: p3(0.02, 0.98, 0.12), fov: tall ? 50 : 36, rate: 500} // (a cut)
  if (s.phase === 'end') return tall ? {at: p3(0, 1.72, 1.86), look: p3(0, 0.96, 0.1), fov: 52, rate: 4} : {at: p3(-0.4, 1.75, 1.8), look: p3(-0.4, 0.98, 0.1), fov: 38, rate: 4}
  return tall ? {at: p3(0, 1.94, 1.38), look: p3(0, 0.8, 0.16), fov: 56, rate: 6} : {at: p3(-0.55, 2.1, 1.38), look: p3(-0.55, 0.83, 0.1), fov: 40, rate: 6}
}
/** where he holds a thing to look at it: on the side of the hand that took it */
const holdAt = (s: DrawerS): L3 => { const R = ROWS[s.v], m = s.took === 'r' ? 1 : -1; return kneels(s.v) ? p3(m * 0.1, R.hold, R.at.v + 0.36) : p3(R.at.u + m * 0.05, R.hold, R.at.v + 0.25) }
/** 0 at its place, 1 in front of his face; `r`: how far the empty hand has come */
function lift(s: DrawerS): {k: number; r: number} { if (!s.hand) return {k: 0, r: 0}; const a = DRAWER.reach, b = DRAWER.up, c = DRAWER.held; return {r: smooth(s.pt / a), k: s.pt < a + b + c ? smooth((s.pt - a) / b) : s.hand.final ? 1 : 1 - smooth((s.pt - a - b - c) / DRAWER.back)} }
/** what the drawer does at the end, when it has had enough: all of it comes out */
const whole = (s: DrawerS): number => (s.phase === 'end' && endOf(s) === 'b' && (alone(s.v) || s.v === 'sink') ? smooth((s.pt - 0.35) / 0.4) : 0)
/** at the end he has it in both hands (not where it lies in the drawer again) */
const keeps = (s: DrawerS): boolean => s.phase === 'end' && (s.v === 'sink' || (endOf(s) === 'a' && s.v !== 'pay'))
const KEEP = (s: DrawerS): L3 => { const R = ROWS[s.v]; return p3(R.at.u + (s.v === 'sink' && endOf(s) === 'b' ? 0.05 : 0), R.hold - 0.02, R.at.v + (kneels(s.v) ? 0.34 : 0.27)) }

/** where he stands with what was never his */
const ALONE = {u: 0.06, v: 0.26}
function hero(s: DrawerS, film = false): ArenaActor {
  const R = ROWS[s.v], al = alone(s.v), e = s.phase === 'end' ? endOf(s) : null, w = whole(s), shut = 1 - clamp(s.x), base: Partial<ArenaPose> = {speed: 0, ...(kneels(s.v) ? {knees: true} : {})}
  // he goes with it: a drawer that is shut is a hand's breadth further than one that is open
  const at = p3(R.at.u, 0, R.at.v + 0.12 * shut - (al ? 0.5 * Math.max(0, s.x - 1) : 0)), rail = (u: number): L3 => grab1(u, s.x), u = EAR
  if (later(s)) return {at: p3(ALONE.u, 0, 0), face: 0, pose: {speed: 0, mood: 'surprised', joy: 0.6, lookDown: 0.04, reachR: p3(ALONE.u + 0.045, 0.96, ALONE.v), reachL: p3(ALONE.u - 0.045, 0.96, ALONE.v), grip: 0.7}}
  if (e) {
    const k = smooth(s.pt / 0.35), h = holdAt(s), two = (r: L3, l: L3 | null): Partial<ArenaPose> => ({reachR: s.took === 'r' ? mix(h, r, k) : r, ...(l ? {reachL: s.took === 'l' ? mix(h, l, k) : l} : s.took === 'l' && k < 1 ? {reachL: h} : {})})
    if (keeps(s)) { const c = KEEP(s), other = rail(s.took === 'l' ? EAR : al ? -EAR : R.at.u - 0.12), a = p3(c.u + 0.05, c.y, c.v), b = p3(c.u - 0.05, c.y, c.v), q: Partial<ArenaPose> = s.took === 'r' ? two(a, mix(other, b, k)) : two(mix(other, a, k), b); return {at: p3(lerp(R.at.u, c.u, k), 0, R.at.v), face: 0, pose: {...base, speed: 0, mood: s.v === 'sink' && e === 'b' ? 'laugh' : 'smile', joy: 0.5, lookDown: lerp(0.3, 0.03, smooth((s.pt - 0.9) / 0.5)), ...q, grip: 0.7}} }
    if (alone(s.v)) { const x = CHEST.hw + 0.012; return {at: p3(0, 0, R.at.v), face: 0, pose: {...base, speed: 0, mood: w > 0.5 ? 'laugh' : 'surprised', joy: w, lookDown: lerp(0.2, 0.02, smooth((s.pt - 1) / 0.5)), ...two(mix(rail(u), p3(x, 0.7, 0.27), w), mix(rail(-u), p3(-x, 0.7, 0.27), w)), grip: 0.6}} }
    // his drawer, and his hands on it; or a hand on his own box while somebody puts the lid on
    return {at, face: 0, pose: {speed: 0, mood: e === 'a' ? 'proud' : 'smile', joy: 0.5, lookDown: 0.05, lookY: e === 'b' ? 0.3 : 0, ...two(rail(EAR), s.v === 'pay' ? rail(R.at.u - 0.13) : null), grip: 0.55}} }
  if (s.phase === 'hold' && s.hand) { const {k, r} = lift(s), side = s.took, m = side === 'r' ? 1 : -1, h = holdAt(s), from = p3(s.hand.from.u, s.hand.from.y + 0.02, s.hand.from.v), rest = rail(al ? m * EAR : side === 'r' ? EAR : 0.02), hand = mix(mix(rest, from, r), h, k), go = r * (1 - k), face = smooth((s.pt - 0.75) / 0.4) * (s.hand.back ? 0 : 1)
    return {at: p3(at.u + clamp(s.hand.from.u - at.u, al ? -0.06 : -0.05, al ? 0.06 : 0.12) * go, 0, at.v + 0.1 * go), face: 0, pose: {...base, speed: 0, mood: s.shown ? 'surprised' : 'smile', lean: (al ? 0.08 : 0) + (al ? 0.12 : 0.16) * go, lookDown: lerp(0.24, 0.12, k), lookY: R.mate ? 0.22 * face : 0, grip: 0.6, [side === 'r' ? 'reachR' : 'reachL']: hand, ...(al ? {[side === 'r' ? 'reachL' : 'reachR']: rail(-m * EAR)} : {})}} }
  const look = film && !s.touched ? 0.12 : looking(s) || s.phase === 'look' ? 0.22 : 0.14
  return {at, face: 0, pose: {...base, speed: 0, mood: s.phase === 'stuck' && s.pulls ? 'worried' : s.no ? 'worried' : 'neutral', lean: 0.04 + 0.12 * shut, lookDown: look, reachR: rail(u), ...(al ? {reachL: rail(-u)} : {}), grip: 0.5}}
}
/** the fist that goes over the edge while he shuts it: open over the gap, and out of it long before the front comes home */
export const FIST = {/** how far out it is when the fist sets out, opens, and is away again */ go: 0.98, open: 0.62, off: 0.3} as const
export function fistOf(s: Pick<DrawerS, 'v' | 'phase' | 'x' | 'base' | 'r' | 'of'>): number { return ROWS[s.v].puts && s.phase === 'look' && s.base === 1 ? smooth((FIST.go - s.x) / 0.2) * smooth((s.x - FIST.off) / 0.18) : 0 }
function cast(s: DrawerS, film = false): (ArenaActor & {who: string})[] {
  const R = ROWS[s.v]; if (!R.mate) return []
  const e = s.phase === 'end' ? endOf(s) : null, base: Partial<ArenaPose> = R.sit ? {sit: true} : {knees: true}, at = p3(R.mateAt.u, 0, R.mateAt.v + (R.sit ? 0 : 0.12 * (1 - clamp(s.x)))), corner = R.sit ? p3(-0.3, 0.56, 0.16) : grab1(-EAR, s.x), /** the hand he does not need lies on his own knee: on his knees an arm left alone would hang into the drawer */ knee = p3(-0.12, 0.42, at.v + 0.19), idle: Partial<ArenaPose> = R.sit ? {} : {reachR: knee}, talk = !!s.said && s.t >= s.said.t, who = R.mate
  if (later(s)) return [] // (the chair is empty)
  const one = (pose: Partial<ArenaPose>): (ArenaActor & {who: string})[] => [{who, at, face: 0, pose: {...base, speed: 0, ...pose}}]
  if (e) {
    if (s.v === 'pay') return one({mood: 'smile', joy: 0.6, lookDown: 0.06, lookY: -0.3, flat: 'under', reachL: mateHand(s)!})
    if (s.v === 'sink' && e === 'b') { const w = whole(s), x = CHEST.hw + 0.012, a = R.mateAt.u; return one({mood: w > 0.5 ? 'laugh' : 'surprised', joy: w, lookDown: lerp(0.2, 0.02, smooth((s.pt - 1) / 0.5)), grip: 0.6, reachR: mix(knee, p3(a + x, 0.7, 0.24), w), reachL: mix(corner, p3(a - x, 0.7, 0.24), w)}) }
    if (s.v === 'box' && e === 'b') { const k = lidOf(s); return one({mood: 'smile', joy: 0.2, lookDown: lerp(0.25, -0.02, smooth((s.pt - 1.1) / 0.4)), flat: true, reachR: p3(-0.07, LID + 0.16 * (1 - k), 0.33), reachL: p3(-0.3, LID + 0.16 * (1 - k), 0.33)}) }
    return one({mood: 'smile', joy: 0.4, lookDown: 0.05, lookY: -0.3, ...(R.sit ? {} : {grip: 0.5, reachL: corner, ...idle})}) }
  const f = fistOf(s), caught = s.phase === 'hold' && R.puts, held = caught ? smooth((s.pt - 0.2) / 0.3) * (1 - smooth((s.pt - 1.3) / 0.3)) : 0
  if (f > 0.02) return one({mood: 'neutral', lean: 0.18 * f, lookDown: 0.1, grip: s.x > FIST.open ? 1 : 0.2, reachL: mix(corner, p3(-0.12, 0.86, 0.36), f)})
  // while it is shut he looks at the ceiling (Dad does not: he wants to be found)
  const sky = s.v === 'pay' && (s.phase === 'shut' || (s.phase === 'find' && s.pt < 1.2)) ? 1 : 0, mood: ArenaPose['mood'] = caught ? 'laugh' : sky ? 'neutral' : talk || film ? 'smile' : 'warm'
  if (held > 0.02) return one({mood, joy: held, lookDown: 0.1, lookY: -0.3, flat: 'under', reachL: mix(corner, p3(-0.33, 0.93, 0.18), held), reachR: mix(p3(-0.12, 0.6, 0.1), p3(-0.1, 0.93, 0.18), held)})
  return one({mood, lookDown: sky ? -0.35 : film && !s.touched ? 0.1 : 0.16, lookY: s.phase === 'hold' ? -0.3 : s.v === 'box' && s.phase === 'find' ? -0.3 : 0, lean: R.sit ? 0.02 : 0.04 + 0.12 * (1 - clamp(s.x)), ...(R.sit ? {} : {reachL: corner, grip: 0.5, ...idle})})
}
/** how high a palm lies on the lid when it is on */
export const LID = 0.785
const lidOf = (s: DrawerS): number => (s.v === 'box' && s.phase === 'end' && endOf(s) === 'b' ? smooth((s.pt - 0.35) / 0.6) : 0)
/** four coins on an open palm */
const mateHand = (s: DrawerS): L3 | null => (s.v === 'pay' && s.phase === 'end' ? mix(p3(-0.3, 0.56, 0.16), p3(-0.24, 0.93, 0.2), smooth(s.pt / 0.5)) : null)

function scene(s: DrawerS): DrawerScene {
  const e = s.phase === 'end' ? endOf(s) : null, w = whole(s), {k} = lift(s), R = ROWS[s.v], aside = s.v === 'sink' ? R.mateAt.u * w : 0, nearer = w * 0.04, down = 1 - smooth(s.pt / 0.35)
  const stir = s.news.length && looking(s) && s.looked > lv(DRAWER.stir, s.lv) && !s.still ? s.news[0]! : -1
  const things = s.box.map((b): Seen => { const p = placeOf(s, b), last = b.slot === BACK, no = s.no?.id === b.id ? Math.sin((s.t - s.no.t) * 38) * (1 - (s.t - s.no.t) / 0.6) : 0, seen: Seen = {id: b.id, kind: b.kind, at: p3(p.u + aside + no * 0.004, p.y + (s.sel === b.id ? 0.03 : 0), p.v - nearer), turn: b.turn + (stir === b.id ? 0.22 * Math.sin(s.t * 7) * clamp(Math.sin(s.t * 1.6) * 3) : 0), tip: 0, out: s.out.includes(b.id), sel: s.sel === b.id, held: 0}
    const inHand = (k: number, to = holdAt(s)): Seen => { const q = mix(p, to, k); return {...seen, at: p3(q.u, q.y + 0.03 * Math.sin(k * Math.PI), q.v), turn: b.turn * (1 - k), tip: k, held: k} }
    if (s.hand?.id === b.id) return inHand(k)
    if (last && e) return keeps(s) ? inHand(1, mix(KEEP(s), holdAt(s), down)) : inHand(down)
    // two of the three on top, one in his hands
    const row = s.v === 'box' && e === 'a' ? R.lay.indexOf(b.kind) : -1; return row >= 0 ? {...seen, at: p3(0.02 - row * 0.13, CHEST.top + 0.004, CHEST.v0 + 0.07), turn: 0.1} : seen })
  const now: DrawerScene = {k: 'drawer', v: s.v, phase: s.phase, pt: s.pt, x: s.x, aside, nearer, tip: w * 0.09, things, took: s.took, both: keeps(s), lid: lidOf(s), coins: s.v === 'pay' && e ? 'palm' : 'tin', mateHand: mateHand(s), later: false, end: e, still: s.still, done: s.done, seed: s.seed}
  if (!later(s)) return now
  // everything he ever had is in it, and one thing more that he never owned
  return {...now, later: true, x: 1, both: true, coins: 'tin', mateHand: null, things: [...s.box.map((b): Seen => ({id: b.id, kind: b.kind, at: placeOf({x: 1}, b), turn: b.turn, tip: 0, out: false, sel: false, held: 0})), {id: 99, kind: 'sweet', at: p3(ALONE.u, 0.96, ALONE.v), turn: 0, tip: 1, out: false, sel: false, held: 1}]}
}

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: DrawerS): FilmShot[] {
  const c = drawerCam(s, s.aspect), tall = s.aspect < 1, two = !!ROWS[s.v].mate, m = two ? 0 : 0.02
  return [
    // the thing itself, near: shut for years, or everything he has
    ROWS[s.v].stuck ? shot(2.1, [p3(0.95, 1.12, 1.2), p3(m, 0.8, 0.45), tall ? 52 : 34], [p3(0.78, 1.14, 1.3), p3(m, 0.82, 0.4), tall ? 50 : 33], 'step') : shot(2.1, [p3(0.12, 1.5, 1.3), p3(0.02, 0.7, 0.36), tall ? 44 : 30], [p3(0.02, 1.52, 1.24), p3(-0.02, 0.7, 0.36), tall ? 42 : 29], 'page'),
    // who is there with it
    shot(2.1, [p3(-0.6, 1.45, 2.05), p3(two ? -0.02 : 0, 0.98, 0.05), tall ? 54 : 36], [c.at, c.look, c.fov], 'click'),
  ]
}
function exit(s: DrawerS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, w = s.phase === 'end' ? endOf(s) : good ? 'a' : 'b', kn = kneels(s.v), pay = later(s), dads = w === 'b' && (s.v === 'sink' || s.v === 'box'), mid = alone(s.v) || pay ? h.u : dads ? -0.08 : 0, y = kn ? 0.93 : s.v === 'box' ? 1.08 : 1.0, f = tall ? 52 : 34
  // everything seen: nearly straight at them, and nearer. Not quite: from the other side, and the lens goes back for all of it
  return w === 'a' ? [shot(6, [p3(mid + 0.22, y + 0.52, 2.15), p3(mid, y, 0.1), f], [p3(mid + 0.14, y + 0.5, 1.95), p3(mid, y + 0.01, 0.1), f])]
    : [shot(6, [p3(mid - 0.34, y + 0.5, 1.9), p3(mid + 0.02, y - 0.02, 0.1), f + 2], [p3(mid - 0.42, y + 0.6, 2.2), p3(mid + 0.02, y - 0.04, 0.1), f + 2])]
}

const K = 'story.act3d.drawer', A = 'story.act.drawer-pull'
const WORDS: PlugWords = {
  [`${A}.title`]: 'The drawer',
  [`${A}.cut.1`]: 'Closed for years', [`${A}.cut.2`]: 'It opens on the second pull',
  [`${A}.cut.1.pay`]: 'Everything you own', [`${A}.cut.2.pay`]: 'He came in for half of it',
  [`${A}.cut.1.sink`]: 'It wins every morning', [`${A}.cut.2.sink`]: 'Now there are two of you',
  [`${A}.cut.1.box`]: 'Your box, all of it', [`${A}.cut.2.box`]: 'Dad has one in his fist',
  [`${A}.story.a`]: 'At the very back lay a thing you had forgotten you had.',
  [`${A}.story.b`]: 'The whole drawer came out in your arms. Everything was in it.',
  [`${A}.story.pay-a`]: 'Four coins for the glass. The rest crept back, and you saw every bit of it.',
  [`${A}.story.pay-b`]: 'After he left you opened the drawer. It was fuller than before.',
  [`${A}.story.sink-a`]: 'Something older than you came out from the back. You held it with both hands.',
  [`${A}.story.sink-b`]: 'The whole drawer came out, onto his knees. It took you both a while to stop laughing.',
  [`${A}.story.box-a`]: 'A ticket, a button, a chewed programme. Tonight they sleep in your box.',
  [`${A}.story.box-b`]: 'He put the lid on himself, and looked far too innocent.',
  'story.act3d.do.drawer-pull': 'Find what was not there before',
  'story.act3d.how.drawer': 'Slide it shut, slide it open, touch what’s new.',
  'story.act3d.tap.drawer': 'Help me look',
  'story.act3d.score.drawer': 'found at first look',
  'story.act3d.stat.drawer': 'Found at first look: {n} of {of}',
  [`${K}.goal.stuck`]: 'Get it open', [`${K}.goal.look`]: 'Remember what is in it', [`${K}.goal.find`]: 'What was not here before?', [`${K}.goal.end`]: 'There it is',
  [`${K}.hint`]: 'Shut it gently and things stay where they were.',
  [`${K}.ctl.slide`]: 'Open or shut', [`${K}.ctl.next`]: 'Next thing', [`${K}.ctl.take`]: 'This one',
  [`${K}.say.stuck`]: '“Something’s caught at the back.”',
  [`${K}.say.old`]: '“No. That was always here.”',
  [`${K}.say.new`]: '“And where have you been?”',
  [`${K}.say.none`]: '“Nothing this time.”',
  [`${K}.say.show`]: '“Oh. Right in front of me.”',
  [`${K}.say.end.a`]: '“There you are.”', [`${K}.say.end.b`]: '“Well. That’s one way to open it.”',
  [`${K}.say.pay.hi`]: '“Shut it. I’m not touching anything.”',
  [`${K}.say.pay.new`]: '“That? No idea how it got there.”',
  [`${K}.say.pay.old`]: '“That one is really yours.”',
  [`${K}.say.pay.none`]: '“You see? Clean hands.”',
  [`${K}.say.pay.slam`]: '“Easy. We’re one window short already.”',
  [`${K}.say.pay.show`]: '“All right. This one was me.”',
  [`${K}.say.pay.end.a`]: '“Good eyes. Four coins, and we’re even.”', [`${K}.say.pay.end.b`]: '“Four coins, and we’re even.”',
  [`${K}.say.dad.hi`]: '“One. And…”',
  [`${K}.say.dad.two`]: '“Two! See? Never three.”',
  [`${K}.say.dad.shut`]: '“Give it a shake. Shut it again.”',
  [`${K}.say.dad.new`]: '“I looked for that all winter.”',
  [`${K}.say.dad.old`]: '“That one lives here.”',
  [`${K}.say.dad.none`]: '“Nothing. It’s thinking about it.”',
  [`${K}.say.dad.slam`]: '“Hey. The wall is ours too.”',
  [`${K}.say.dad.show`]: '“Here. It was under your nose.”',
  [`${K}.say.dad.end.a`]: '“Slowly. That one is older than you.”', [`${K}.say.dad.end.b`]: '“So that’s what happens on three.”',
  [`${K}.say.box.hi`]: '“Shut your box. I’ll be quick.”',
  [`${K}.say.box.sweet`]: '“That’s for the road.”',
  [`${K}.say.box.old`]: '“That’s yours. Mine are older.”',
  [`${K}.say.box.first`]: '“My first. I was shorter than you.”',
  [`${K}.say.box.new`]: '“That’s the car. Give it here.”',
  [`${K}.say.box.opener`]: '“Not a key. It opens bottles.”',
  [`${K}.say.box.coat`]: '“Off my coat. When we scored.”',
  [`${K}.say.box.programme`]: '“The corner? I was hungry at half-time.”',
  [`${K}.say.box.none`]: '“Empty hand. You checked. Good.”',
  [`${K}.say.box.show`]: '“This one. Look how small.”',
  [`${K}.say.box.end.a`]: '“Three things. That was my whole box.”', [`${K}.say.box.end.b`]: '“There’s one more in there. No hurry.”',
  'story.act.cue.drawer-pull': 'Slide up to open it', 'story.act.cue.drawer-again': 'Once more', 'story.act.cue.drawer-shut': 'Slide down to shut it', 'story.act.cue.drawer-touch': 'Touch the new one', 'story.act.cue.drawer-twice': 'Touch it again to take it', 'story.act.cue.drawer-none': 'Nothing new? Shut it.',
}
const goal = (s: DrawerS): string => (s.phase === 'stuck' || s.phase === 'end' ? s.phase : s.phase === 'look' ? 'look' : s.phase === 'hold' ? 'end' : 'find')
/** whose line it is: the one who is with him, or himself where there is nobody */
function say(s: DrawerS): {key: string; who: string} | null {
  const R = ROWS[s.v], who = R.mate ?? 'hero'; if (s.phase === 'end') return s.pt < 0.8 || later(s) ? null : {key: `${K}.say.${R.word}end.${endOf(s)}`, who}
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${R.word}${s.said.key}`, who} : null
}

export const DRAWER_PLUG = plug<DrawerS>({
  id: DRAWER_ID, kind: 'drawer', home: 'street', family: 'hands', calm: true, track: 'cobblestones-and-saltwater', demo: 1e9, words: WORDS, cancel, again: true,
  guide: ['Open it', 'Slide it shut, slide it open, touch what’s new.', 'Every time it is shut, something may turn up in it. Shut it gently and the rest stays where it was. If nothing is new, just shut it again.'],
  controls: [{id: 'slide', label: `${K}.ctl.slide`, keys: ['ArrowDown', 'ArrowUp', 's', 'w']}, {id: 'next', label: `${K}.ctl.next`, keys: ['ArrowRight', 'd']}, {id: 'take', label: `${K}.ctl.take`, keys: [' ', 'Enter']}],
  shows: (s, id) => s.phase !== 'end' && s.phase !== 'hold' && (id === 'slide' || (looking(s) && (id === 'next' || s.sel >= 0))), press,
  cue: (s, L) => {
    const told = s.r < 2 || s.rest >= DRAWER.rest; if (s.phase === 'end' || s.phase === 'hold' || s.auto || s.down?.moved) return {line: ''}
    if (s.phase === 'stuck') return {line: L(s.pulls ? 'drawer-again' : 'drawer-pull'), hot: s.pulls > 0}
    if (s.phase === 'look') return {line: told && s.pt > 1.2 ? L('drawer-shut') : ''}
    if (!looking(s)) return {line: told ? L('drawer-pull') : ''}
    if (s.aspect > 1 && s.sel >= 0) return {line: L('drawer-twice')}
    return {line: s.rest >= DRAWER.rest * 1.7 && s.phase === 'find' && s.lv > 0 ? L('drawer-none') : told || s.phase === 'last' ? L('drawer-touch') : ''}
  },
  count: s => ({n: Math.min(s.of, s.r), of: s.of}),
  stat: s => ({key: 'story.act3d.stat.drawer', vars: {n: String(s.clean), of: String(s.of)}}),
  entry, exit: (s, h, good) => exit(s, h, good), under: () => true, air: () => null,
  def: {
    kind: 'drawer', start, step, input, tap, stars: drawerStars,
    // (what the drawer under the sink gave him is spoken of for years: `story/remember.ts`)
    result: s => resultOf(drawerStars(s), s.phase !== 'end' ? {} : {'act:drawer:end': tale(s), ...(s.v === 'sink' ? {'script:F01:thing': s.last, 'script:F01:pulls': s.pulls} : {})}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}),
    say, meter: s => clamp(s.r / s.of), plane: () => ({n: p3(0, 1, 0), d: CHEST.floor}), scene, hero: (s, film) => hero(s, film), cast: (s, film) => cast(s, film), cam: drawerCam, score: s => s.clean, clock: s => ROWS[s.v].hour,
  },
})
