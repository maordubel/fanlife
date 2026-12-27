/**
 * LIFE · the acts in the street — THE HOUSE CUT OPEN (three-windows): one evening, and he is needed in every room of it. The
 * glass is a house with its front off: three rooms, or four, side by side, and somebody in each of them who is going about it
 * NOW. His thumb has hold of the WALL between two rooms. A room that is widened gets him: he walks out, along the front and
 * in. The ones that were squeezed go on without him, and it shows on them: a pot goes over, a child stands at the front with
 * a coat half done up, a phone rings on, a friend looks at an empty chair.
 *
 *   three   the work, the home, the match: one evening, and the goal comes just as somebody goes quiet
 *   four    the week before: the cloth, the cards, the road, the drum, and one of the four is laughing
 *   night   the founder's third night: the line, the press, a child asleep, and the lights go
 *   week    the owner's seven days: the bank, the dressing room, the press, and every day the walls are closer
 *   row     three friends who each need him by eight, and then a fourth window opens, and it is his own
 *
 * Wide means HERE: there is no other way to help. He cannot be everywhere, so what he left is remembered by name, and
 * whoever he did not come to says one line when it is over. Twice he can send a friend (hold a room, or a second finger on
 * it): the friend stands in for him there a while, and leaves his own room emptier.
 */
import type {ActCue} from '../acts/acts'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const PANES_ID = 'three-windows'
export type PanesV = 'three' | 'four' | 'night' | 'week' | 'row'
/** what stands in a room (the picture builds one set for each) */
export type RoomSet = 'office' | 'kitchen' | 'stand' | 'cloth' | 'cards' | 'road' | 'drum' | 'hall' | 'press' | 'bed' | 'lockers' | 'mics' | 'sofa' | 'ward' | 'soup' | 'own'
type Room = {id: string; set: RoomSet; /** who is in it (null: they have no face near enough to need one) */ who: string | null; /** what is heard when they want him */ cue: ActCue}
/** `loud`: everybody looks at that room; `quiet`: meanwhile this one says nothing at all, and has to be SEEN; `rate`: how fast a room sours */
type Night = {rooms: readonly Room[]; open: number; w: number; min: number; wide: number; clock: number; twist: 'roar' | 'laugh' | 'dark' | 'narrow' | 'window'; loud: number; quiet: number; helper: number; rate: number; air: number}
const NIGHTS: Readonly<Record<PanesV, Night>> = {
  three: {open: 3, w: 2.7, min: 0.5, wide: 0.56, clock: 1145, twist: 'roar', loud: 2, quiet: 1, helper: 2, rate: 0.98, air: 0.55, rooms: [{id: 'work', set: 'office', who: 'guard:1', cue: 'phone'}, {id: 'table', set: 'soup', who: 'dad', cue: 'tick'}, {id: 'match', set: 'stand', who: 'mate', cue: 'crowd-murmur'}]},
  four: {open: 4, w: 3, min: 0.44, wide: 0.5, clock: 1290, twist: 'laugh', loud: 0, quiet: 2, helper: 3, rate: 0.64, air: 0.16, rooms: [{id: 'cloth', set: 'cloth', who: null, cue: 'roll'}, {id: 'cards', set: 'cards', who: 'boy:0', cue: 'page'}, {id: 'road', set: 'road', who: 'boy:1', cue: 'step'}, {id: 'drum', set: 'drum', who: 'mate', cue: 'drum'}]},
  night: {open: 3, w: 2.7, min: 0.5, wide: 0.56, clock: 60, twist: 'dark', loud: -1, quiet: 2, helper: 1, rate: 0.98, air: 0, rooms: [{id: 'line', set: 'hall', who: 'row:3', cue: 'phone'}, {id: 'paper', set: 'press', who: 'mate', cue: 'page'}, {id: 'sleep', set: 'bed', who: 'kid', cue: 'door'}]},
  week: {open: 3, w: 2.7, min: 0.42, wide: 0.56, clock: 1330, twist: 'narrow', loud: -1, quiet: 1, helper: 2, rate: 0.98, air: 0.2, rooms: [{id: 'bank', set: 'office', who: 'guard:1', cue: 'phone'}, {id: 'team', set: 'lockers', who: 'man:1', cue: 'bounce'}, {id: 'mics', set: 'mics', who: 'mate', cue: 'crowd-murmur'}]},
  row: {open: 3, w: 3, min: 0.44, wide: 0.54, clock: 1165, twist: 'window', loud: -1, quiet: 3, helper: 0, rate: 0.74, air: 0, rooms: [{id: 'sofa', set: 'sofa', who: 'man:3', cue: 'bounce'}, {id: 'ward', set: 'ward', who: 'row:3', cue: 'bell'}, {id: 'pot', set: 'soup', who: 'man:4', cue: 'tick'}, {id: 'own', set: 'own', who: null, cue: 'tick'}]},
}
/** the house, in the act's metres: its front is at `front`, he goes along `lip` to get from room to room, `h` is how high a room is and `deep` how far back; `wall`: a wall is as thick as a hand */
export const HOUSE = {front: 0.5, h: 3.05, deep: 2.1, wall: 0.1, lip: 0, lens: {y: 1.95, v: -10.5}} as const
/** seconds: the play and the end; a call; the last of it; how long a friend stands in. `was`: how content they are when it starts */
export const PANES = {playS: 45, lineS: 1.9, askS: 5.4, twistT: 24.5, quietS: 7.5, lastS: 9, sendS: 9.5, sends: 2, pressS: 0.48, hands: 0.45, pace: 4.5, was: 0.72, heal: 0.215, fall: 0.039, grab: 0.34} as const

type Ask = {room: number; at: number; end: number; quiet: boolean}
type Hold = {seam: number; room: number; u: number; at: number; from: number[]; moved: boolean; id: number}
export type PanesS = Act3dState & {kind: 'panes'; v: PanesV; phase: 'play' | 'end'; phaseT: number
  /** every open room's share of the house, as it is and as it is going to be */
  w: number[]; to: number[]; need: number[]; /** where he is going, whose floor he is on (−1: outside), since when he is with them */ goal: number; room: number; here: number; hereT: number; at: {u: number; v: number}; going: number
  hold: Hold | null; plan: {at: number; room: number}[]; asks: Ask[]; /** the friend: where he was sent, when, and until when */ sent: {room: number; at: number; until: number} | null; sends: number; sentTo: string
  came: number; asked: number; got: number[]; lost: number[]; saw: boolean | null; twisted: boolean; dark: number; days: number; last: boolean; fair: number; whole: number; drags: number; rung: number; call: ActCall | null; said: {key: string; who: string; at: number} | null; out: string | null; lines: number[]; roar: number}

const night = (s: Pick<PanesS, 'v'>): Night => NIGHTS[s.v]
/** every room this house will ever have, the one that opens late included (the picture builds them all before it starts) */
export const setsOf = (v: PanesV): RoomSet[] => NIGHTS[v].rooms.map(r => r.set)
/** how wide the house is now: the owner's gets narrower every day he does not sleep */
export const houseW = (s: Pick<PanesS, 'v' | 'days'>): number => night(s).w * (1 - 0.055 * s.days)
/** the walls, left to right, the two outer ones included */
export function edges(s: Pick<PanesS, 'v' | 'days' | 'w'>): number[] { const W = houseW(s), out = [-W / 2]; for (const w of s.w) out.push(out[out.length - 1]! + w * W); return out }
const wideOf = (s: PanesS, i: number): number => s.w[i]! * houseW(s)
const middle = (s: PanesS, i: number): number => { const e = edges(s); return (e[i]! + e[i + 1]!) / 2 }
/** where the two of them stand in it: some work at a thing between them and us, and stand behind it */
const BEHIND: ReadonlySet<RoomSet> = new Set<RoomSet>(['cards', 'drum', 'press', 'mics', 'soup'])
const deepOf = (s: PanesS, i: number): number => HOUSE.front + (BEHIND.has(night(s).rooms[i]!.set) ? 1 : 0.74)
/** how far from the middle of a room the two of them stand: a wide room has a place for him beside whoever is in it */
const beside = (s: PanesS, i: number): number => clamp((wideOf(s, i) - 0.5) * 0.46, 0, 0.44)

function panesStart(o: {act: PanesS['act']; seed: number; level: number; v?: string}): PanesS {
  const v: PanesV = o.v && o.v in NIGHTS ? o.v as PanesV : 'three', n = NIGHTS[v], next = seeded(o.seed), order = Array.from({length: n.open}, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!] }
  // one, then another, then two at once; what nobody announces; and two at once again before everything is at once
  const plan = [4.6, 11, 17.2, 18.6, 30.6, 33.4].map((at, i) => ({at: at + (next() - 0.5) * 1.1 - 0.4 * o.level, room: order[i % n.open]!}))
  const s: PanesS = {act: o.act, kind: 'panes', v, t: 0, done: false, lv: o.level, limit: PANES.playS, assist: false, fx: [], seed: o.seed, phase: 'play', phaseT: 0, w: order.map(() => 1 / n.open), to: order.map(() => 1 / n.open), need: order.map(() => PANES.was - 0.06 * next()), goal: -1, room: -1, here: -1, hereT: 0, at: {u: 0, v: 0}, going: 0,
    hold: null, plan, asks: [], sent: null, sends: PANES.sends, sentTo: 'none', came: 0, asked: 0, got: order.map(() => 0), lost: order.map(() => 0), saw: null, twisted: false, dark: 0, days: 0, last: false, fair: 0, whole: 0, drags: 0, rung: -9, call: null, said: null, out: null, lines: [], roar: 0}
  // he starts beside a wall of the house and not before a window: nobody behind him is covered by his back
  s.at.u = edges(s)[n.open - 1]!; return s
}

/* ─────────── the walls ─────────── */
/** a wall is pushed: the room behind it grows by `d`, and the rooms ahead of it give way one after the other, none below what a body needs */
export function pushed(from: readonly number[], seam: number, d: number, min: number): number[] {
  const w = [...from], grow = d > 0 ? seam : seam + 1, step = d > 0 ? 1 : -1; let left = Math.abs(d)
  for (let i = grow + step; i >= 0 && i < w.length && left > 0; i += step) { const give = Math.min(left, Math.max(0, w[i]! - min)); w[i]! -= give; w[grow]! += give; left -= give }
  return w
}
const least = (s: PanesS): number => night(s).min / houseW(s)
/** one room wide, the rest as they were to each other */
export function widen(s: PanesS, room: number): ActCue[] {
  if (s.done || s.phase !== 'play' || room < 0 || room >= s.w.length) return []
  const n = s.w.length, min = least(s), big = Math.max(night(s).wide, 1.2 / n), rest = (1 - big) / (n - 1), known = s.to[room]! >= big - 0.01
  s.to = s.to.map((_, i) => (i === room ? big : Math.max(min, rest)))
  const sum = s.to.reduce((a, b) => a + b, 0); s.to[room]! += 1 - sum; s.drags++
  return known ? ['tick'] : ['door']
}
const under = (s: PanesS, u: number): number => { const e = edges(s); for (let i = 0; i < s.w.length; i++) if (u < e[i + 1]!) return i; return s.w.length - 1 }

/* ─────────── the friend ─────────── */
export const helperOf = (s: PanesS): string => night(s).rooms[night(s).helper]!.who!
/** he can be sent: he is not out already, and among the three friends only one who has been helped has his hands free */
export const canSend = (s: PanesS): boolean => s.phase === 'play' && !s.done && s.sends > 0 && !s.sent && (s.v !== 'row' || s.got[night(s).helper]! > 0)
export function sendTo(s: PanesS, room: number): ActCue[] {
  if (!canSend(s) || room < 0 || room >= s.w.length || room === night(s).helper || room === s.here) return []
  s.sends--; s.sent = {room, at: s.t, until: s.t + PANES.sendS}; s.sentTo = night(s).rooms[room]!.id
  // whoever asked there has somebody now; it is not him, and they know it, but it is somebody
  s.asks = s.asks.filter(a => a.room !== room); s.need[room] = Math.min(1, s.need[room]! + 0.1)
  s.call = {key: 'story.act3d.call.panes-send', at: s.t, good: true}
  return ['step', 'clap']
}
/** how far out of his own room the friend is: along the front, and into theirs (0 at home … 1 there) */
const friendK = (s: PanesS): number => (s.sent ? Math.min(clamp((s.t - s.sent.at) / 1.3), clamp((s.sent.until - s.t) / 1.3)) : 0)
const standsIn = (s: PanesS, i: number): boolean => s.sent?.room === i && friendK(s) >= 0.98
/** the one who most needs somebody now: whoever asks first, the worst of the rest after them */
function neediest(s: PanesS, but = -1): number {
  let best = -1, worst = 9
  for (let i = 0; i < s.w.length; i++) { if (i === but || s.sent?.room === i) continue; const q = s.need[i]! - (s.asks.some(a => a.room === i) ? 0.55 : 0) - (s.here === i && s.hereT < 1.1 ? 0.7 : 0); if (q < worst) { worst = q; best = i } }
  return best
}

/* ─────────── the hand ─────────── */
function panesInput(s: PanesS, i: Touch3): ActCue[] {
  if (s.done) return []
  const u = i.aim?.u ?? (i.p.x - 0.5) * night(s).w, id = i.id ?? 1
  if (s.phase === 'end') { if (i.k === 'down') s.phaseT += 0.7; return [] }
  if (i.k === 'down') {
    // the second finger is the friend's
    if (s.hold && s.hold.id !== id) { const r = under(s, u), c = sendTo(s, r); if (c.length) s.hold.moved = true; return c }
    const e = edges(s); let seam = 0, d = 9
    for (let k = 0; k < s.w.length - 1; k++) { const q = Math.abs(e[k + 1]! - u); if (q < d) { d = q; seam = k } }
    s.hold = {seam, room: under(s, u), u, at: s.t, from: [...s.to], moved: false, id}
    return ['tick']
  }
  const h = s.hold; if (!h || h.id !== id) return []
  const du = u - h.u
  if (i.k === 'move') {
    if (!h.moved && Math.abs(du) > 0.045) { h.moved = true; s.drags++; return drag(s, h, du, ['roll']) }
    return h.moved && h.seam >= 0 ? drag(s, h, du, []) : []
  }
  s.hold = null
  if (h.moved) return h.seam >= 0 ? ['bounce'] : []
  return widen(s, h.room)
}
function drag(s: PanesS, h: Hold, du: number, cue: ActCue[]): ActCue[] { s.to = pushed(h.from, h.seam, du / houseW(s), least(s)); return cue }

/* ─────────── the evening ─────────── */
function panesStep(s: PanesS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], n = night(s); s.t += dt; s.phaseT += dt
  const k = 1 - Math.exp(-dt * (s.hold?.moved ? 22 : 6.5)); s.w = s.w.map((w, i) => w + (s.to[i]! - w) * k)
  s.dark = Math.max(0, s.dark - dt / 7); s.roar = Math.max(0, s.roar - dt / 4.5)
  walk(s, dt)
  if (s.phase === 'end') { ending(s, ev); return ev }
  // held still on a room: the friend goes there
  const h = s.hold; if (h && !h.moved && s.t - h.at > PANES.pressS) { h.moved = true; h.seam = -1; ev.push(...sendTo(s, h.room)) }
  if (s.sent && s.t >= s.sent.until) s.sent = null
  const left = s.limit - s.t
  // they start to ask
  while (s.plan.length && s.plan[0]!.at <= s.t) { const p = s.plan.shift()!; ask(s, p.room, PANES.askS - 0.35 * s.lv, false) }
  if (!s.twisted && s.t > PANES.twistT) turn(s, ev)
  if (s.v === 'week') { const d = s.t > 36 ? 3 : s.t > PANES.twistT ? 2 : s.t > 13 ? 1 : 0; if (d > s.days) { if (Number.isInteger(s.days)) ev.push('page'); s.days = Math.min(d, s.days + dt * 0.7) } fit(s) }
  // and at the end of it everybody at once
  if (!s.last && left < PANES.lastS) { s.last = true; s.call = {key: 'story.act3d.call.panes-last', at: s.t, good: false}; ev.push('reveal'); s.asks = s.w.map((_, i) => ({room: i, at: s.t, end: s.limit, quiet: false})); s.plan = [] }
  const hard = (1 + 0.55 * (s.t / s.limit)) * (1 + 0.1 * s.lv) * n.rate
  for (let i = 0; i < s.w.length; i++) {
    const w = s.w[i]!, wants = s.asks.some(a => a.room === i)
    if (s.here === i) s.need[i] = Math.min(1, s.need[i]! + PANES.heal * (0.35 + 1.3 * clamp(w - 1 / s.w.length, 0, 0.4)) * dt)
    else if (standsIn(s, i)) s.need[i] = s.need[i]! < 0.66 ? s.need[i]! + 0.03 * dt : s.need[i]!
    else s.need[i] = Math.max(0, s.need[i]! - PANES.fall * hard * (1.25 - 1.1 * w) * (wants ? 1.75 : 1) * (s.sent && i === n.helper ? 1.25 : 1) * dt)
  }
  for (const a of [...s.asks]) {
    // he is with them, and has stood there long enough to have come
    if (s.here === a.room && s.hereT >= PANES.hands) { s.asks = s.asks.filter(x => x !== a); s.got[a.room]!++; ev.push('clap')
      // at the very end it is only a hand on a shoulder on the way past
      if (s.last) { s.need[a.room] = Math.min(1, s.need[a.room]! + 0.08); continue }
      s.came++; s.need[a.room] = Math.min(1, s.need[a.room]! + 0.2); if (a.quiet) s.saw = true; s.call = {key: a.quiet ? 'story.act3d.call.panes-saw' : 'story.act3d.call.panes-there', at: s.t, good: true}; speak(s, a.room, 'there', 1.15); ev.push('objective') }
    else if (s.t >= a.end && !s.last) { s.asks = s.asks.filter(x => x !== a); s.lost[a.room]!++; s.need[a.room] = Math.max(0, s.need[a.room]! - 0.18); if (a.quiet) s.saw = false; else { s.call = {key: 'story.act3d.call.panes-late', at: s.t, good: false}; ev.push('gauge-down') } }
  }
  // a room that is narrow is heard less often, never not at all
  const loud = s.asks.filter(a => !a.quiet); if (loud.length) { const a = loud[Math.floor(s.t / 1.3) % loud.length]!; if (s.t - s.rung > 1.25 + 0.9 * (1 - s.w[a.room]!)) { s.rung = s.t; ev.push(n.rooms[a.room]!.cue) } }
  s.fair += dt; s.whole += (s.need.reduce((a, b) => a + b, 0) / s.need.length) * dt
  if (s.t >= s.limit) close(s, ev)
  return ev
}
function ask(s: PanesS, room: number, span: number, quiet: boolean): void {
  // already with them: it was needed, and he was there before anybody had to say it
  s.asked++; s.asks = s.asks.filter(a => a.room !== room); s.asks.push({room, at: s.t, end: s.t + span, quiet}); if (!quiet) speak(s, room, 'want', 0.35)
}
const speak = (s: PanesS, room: number, what: 'want' | 'there', after: number): void => { const r = night(s).rooms[room]!; s.said = {key: `story.act3d.panes.say.${r.id}.${what}`, who: r.who ?? r.id, at: s.t + after} }
/** the thing nobody planned for, and the one who goes quiet behind it */
function turn(s: PanesS, ev: ActCue[]): void {
  const n = night(s); s.twisted = true
  const call = (key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
  if (n.twist === 'roar') { s.roar = 1; s.need[n.loud] = 1; call('goal', true); ev.push('crowd-roar'); burst(s, 'confetti', {u: middle(s, n.loud), y: 2.3, v: HOUSE.front + 0.7}, 16) }
  if (n.twist === 'laugh') { s.roar = 1; s.need[n.loud] = Math.max(0.8, s.need[n.loud]!); s.need[1] = Math.max(0, s.need[1]! - 0.12); call('panes-laugh', true); ev.push('clap', 'crowd-murmur') }
  if (n.twist === 'dark') { s.dark = 1; s.need = s.need.map(x => Math.max(0.05, x - 0.05)); call('panes-dark', false); ev.push('click') }
  if (n.twist === 'narrow') { call('panes-day', false); ev.push('page') }
  if (n.twist === 'window') { const w = 0.03; s.w = [...s.w.map(x => x * (1 - w)), w]; const room = Math.max(least(s), 0.17); s.to = [...s.to.map(x => x * (1 - room)), room]; s.need.push(0.6); s.got.push(0); s.lost.push(0); s.hold = null; fit(s); ev.push('door') }
  ask(s, n.quiet, PANES.quietS, true)
}
/** no room is ever narrower than a body, however the house has changed */
function fit(s: PanesS): void { const m = least(s), low = s.to.map(w => Math.max(0, m - w)), owed = low.reduce((a, b) => a + b, 0); if (owed <= 0) return; const i = s.to.indexOf(Math.max(...s.to)); s.to = s.to.map((w, k) => w + low[k]! - (k === i ? owed : 0)) }
/** he goes where it is widest: out over the threshold, along the front, in over the next one */
function walk(s: PanesS, dt: number): void {
  const inV = s.goal >= 0 ? deepOf(s, s.goal) : 0, step = PANES.pace * dt
  if (s.phase === 'play') { const max = Math.max(...s.w); if (s.goal < 0 ? s.drags > 0 && max > 1 / s.w.length + 0.045 : s.w[s.goal]! < max - 0.05) s.goal = s.w.indexOf(max) } else s.goal = -1 /* the night is over: he comes out and stands before the house, whoever it was that had him beside him (the last picture was his back over another back in a dark room, 26.12.2026) */
  s.hereT += dt; const from = s.at.u, v0 = s.at.v
  if (s.room >= 0 && s.room !== s.goal) { s.here = -1; s.at.v = Math.max(HOUSE.lip, s.at.v - step); if (s.at.v <= HOUSE.lip) s.room = -1; else s.at.u = keepIn(s, s.room, s.at.u) }
  else if (s.goal < 0) { const d = -s.at.u; s.at.u += Math.sign(d) * Math.min(Math.abs(d), step * 0.6) }
  else { const to = keepIn(s, s.goal, middle(s, s.goal) - beside(s, s.goal)), d = to - s.at.u
    if (s.room < 0) { s.at.u += Math.sign(d) * Math.min(Math.abs(d), step); if (Math.abs(d) < 0.14) s.room = s.goal }
    else { s.at.u = keepIn(s, s.room, s.at.u + Math.sign(d) * Math.min(Math.abs(d), step * 0.5)); s.at.v = Math.min(inV, s.at.v + step); if (s.at.v >= inV && s.here !== s.room) { s.here = s.room; s.hereT = 0 } } }
  s.going = lerp(s.going, dt > 0 ? Math.hypot(s.at.u - from, s.at.v - v0) / dt : 0, Math.min(1, dt * 12))
}
/** inside the walls of the room he stands in, whatever his thumb is doing to them */
const keepIn = (s: PanesS, i: number, u: number): number => { const e = edges(s); return clamp(u, e[i]! + 0.24, e[i + 1]! - 0.24) }

/* ─────────── how it ends ─────────── */
const HELD = 0.46
/** it is over: who had him, and who did not */
function close(s: PanesS, ev: ActCue[]): void {
  const near = s.here >= 0 ? s.here : s.room, at = near >= 0 && s.need[near]! >= 0.5 ? near : s.need.indexOf(Math.max(...s.need)), rooms = night(s).rooms
  s.lines = s.need.map((q, i) => ({q, i})).filter(x => x.q < HELD && x.i !== at).sort((a, b) => a.q - b.q).slice(0, 3).map(x => x.i)
  s.out = !s.lines.length && s.need.every(q => q >= HELD) ? 'all' : s.need[at]! >= 0.52 ? rooms[at]!.id : 'late'
  if (s.out === 'late' && !s.lines.length) s.lines = [neediest(s)]
  s.phase = 'end'; s.phaseT = 0; s.asks = []; s.sent = null; s.hold = null; s.call = null; s.to = s.to.map(() => 1 / s.to.length); if (s.saw === null) s.saw = false
  ev.push(s.out === 'all' ? 'objective' : 'door')
}
/** the walls come to rest where they started, and whoever was left says one thing, and puts out the light */
const endS = (s: PanesS): number => 1 + PANES.lineS * Math.max(1, s.lines.length) + (s.out === 'all' ? 1.4 : 0.4)
function ending(s: PanesS, ev: ActCue[]): void {
  const i = Math.floor((s.phaseT - 0.7) / PANES.lineS), key = s.out === 'all' ? `all.${s.v}` : s.lines[i] !== undefined && i >= 0 ? `${night(s).rooms[s.lines[i]!]!.id}.end` : null
  if (key && s.phaseT > 0.7 && !s.said?.key.endsWith(`.say.${key}`)) { s.said = {key: `story.act3d.panes.say.${key}`, who: s.out === 'all' ? helperOf(s) : night(s).rooms[s.lines[i]!]!.who ?? 'somebody', at: s.t}; ev.push(s.out === 'all' ? 'clap' : 'click') }
  if (s.phaseT >= endS(s)) { s.done = true; ev.push(s.out === 'all' ? 'keep' : 'door') }
}
const mean = (s: PanesS): number => (s.fair ? s.whole / s.fair : PANES.was)
function panesStars(s: PanesS): Stars {
  const held = s.need.filter(q => q >= HELD).length, m = mean(s)
  return capped(s, (s.out === 'late' ? (m >= 0.42 ? 1 : 0) : s.out === 'all' && m >= 0.6 ? 3 : m >= 0.5 && held >= s.need.length - 1 ? 2 : 1) as Stars)
}
/** the light of a room: whoever has him has the light, and the one he left puts it out behind him */
function lampOf(s: PanesS, i: number): number {
  if (s.phase === 'end') { const k = s.lines.indexOf(i); return s.out === 'all' ? 0.92 : k >= 0 ? lerp(0.55, 0.05, clamp((s.phaseT - 0.7 - PANES.lineS * (k + 0.75)) * 2.4)) : ofHis(s) === i ? 1 : 0.5 }
  const lit = 0.52 + 0.3 * clamp(s.w[i]! * s.w.length - 0.55, 0, 1) + 0.18 * s.need[i]!, off = s.dark > 0 ? clamp(s.dark * 9) * clamp((1 - s.dark) * 40) : 0
  return lit * (1 - off * (s.here === i ? 0.45 : 0.86))
}

/* ─────────── the people ─────────── */
export type PaneRoom = {set: RoomSet; /** who lives in it (what is in their hand is drawn there) */ who: string | null; u: number; w: number; need: number; asks: boolean; here: number; lamp: number; /** where the one who lives in it stands */ at: {u: number; v: number}; /** somebody stands in for him here */ friend: boolean}
export type PanesScene = {k: 'panes'; v: PanesV; w: number; seams: number[]; held: number; /** he has not moved a wall yet: the first one shows how */ hint: boolean; rooms: PaneRoom[]; hero: {u: number; v: number}; roar: number; dark: number; out: string | null; endT: number}
/** their own place in the room, and where the trouble takes them: at the front, looking out for him */
function placeOf(s: PanesS, i: number): {u: number; v: number; fwd: number} {
  const set = night(s).rooms[i]!.set, q = s.need[i]!, wants = s.asks.some(a => a.room === i), sour = clamp((0.58 - q) / 0.3) * (s.here === i ? 0 : 1), fwd = Math.max(sour, wants && s.here !== i ? 0.85 : 0)
  const pace = (set === 'road' || set === 'ward') && s.here !== i ? Math.sin(s.t * (1.1 + 0.7 * fwd) + i) * clamp(wideOf(s, i) / 2 - 0.3, 0, 0.5) : 0, still = set === 'sofa' || BEHIND.has(set)
  return {u: keepIn(s, i, middle(s, i) + (pace || beside(s, i))), v: HOUSE.front + (still ? (set === 'sofa' ? 0.74 : 1) : lerp(lerp(1, 0.4, fwd), 1.08, s.sent?.room === i ? clamp(friendK(s) / 0.7) : 0)), fwd}
}
const at3 = (p: {u: number; v: number}, u: number, y: number, v: number): L3 => ({u: p.u + u, y, v: p.v + v})
type Body = {face: number; pose: ArenaPose}
/** what they do about it: with him there, without him, and when it has gone on too long (`f`) */
function doing(s: PanesS, i: number, p: {u: number; v: number}, f: number): Body {
  const set = night(s).rooms[i]!.set, here = s.here === i && s.phase !== 'end' || standsIn(s, i), t = s.t, out = Math.PI, to = Math.PI / 2 + 0.42, beat = Math.abs(Math.sin(t * Math.PI * (here ? 1.05 : 0.7))), mood: ArenaPose['mood'] = here ? 'smile' : f > 0.5 ? 'worried' : 'neutral'
  switch (set) {
    case 'office': return here ? {face: to, pose: {mood, reachR: at3(p, -0.26, 1.06, -0.1), grip: 0.7, lookDown: 0.2}} : {face: out + 0.2, pose: {mood, lookDown: f > 0.5 ? 0.45 : 0.05, reachR: at3(p, 0.16, f > 0.5 ? 1.2 : 1.16, -0.26), reachL: f > 0.5 ? at3(p, 0.02, 1.2, -0.27) : null, grip: 0.8}}
    case 'kitchen': return here ? {face: to, pose: {mood: 'laugh', joy: 0.6, reachL: null}} : {face: out + 0.12 * Math.sin(t * 0.8), pose: {mood, lookDown: f > 0.8 ? 0.35 : -0.1, reachR: f > 0.3 ? at3(p, 0.05, 1.0, -0.17) : null, grip: 0.8}}
    case 'stand': return s.roar > 0.25 ? {face: out, pose: {celebrate: true, mood: 'laugh', joy: 1}} : here ? {face: out + 0.2, pose: {mood: 'laugh', joy: 0.7, reachR: at3(p, -0.24, 1.36, -0.2)}} : {face: f > 0.35 ? out - 0.95 : out, pose: {mood, lookDown: f > 0.35 ? 0.4 : 0, gesture: f > 0.7 ? 'wave' : null}}
    case 'cards': return {face: here ? out + 0.3 : f > 0.35 ? out - 0.7 : out, pose: {mood: here ? 'smile' : f > 0.35 ? 'warm' : 'neutral', lean: f > 0.35 && !here ? 0.12 : 0.05, lookDown: here ? 0.35 : f > 0.35 ? -0.12 : 0.45, reachR: at3(p, 0.21, 0.99 + (here ? 0.05 * beat : 0), -0.3), reachL: at3(p, -0.21, 0.99, -0.28), grip: 0.5}}
    case 'road': return here ? {face: to, pose: {mood: 'laugh', joy: 0.4}} : {face: Math.cos(t * (1.1 + 0.7 * f) + i) > 0 ? -Math.PI / 2 - 0.3 : Math.PI / 2 + 0.3, pose: {speed: 0.8 + 0.6 * f, mood: f > 0.4 ? 'worried' : 'neutral'}}
    case 'drum': return {face: out + (f > 0.6 && !here ? 0.5 : 0.1), pose: {mood, joy: here ? 0.7 : 0, effort: here ? 0.7 : 0.25, grip: 1, lookDown: f > 0.6 ? 0.3 : 0.1, reachR: at3(p, 0.12, f > 0.75 && !here ? 0.95 : 1.02 + 0.3 * beat, -0.36), reachL: at3(p, -0.2, 0.96, -0.22)}}
    case 'hall': return here ? {face: to, pose: {mood: 'warm'}} : {face: f > 0.3 ? out - 0.25 : out + 0.5, pose: {mood: f > 0.3 ? 'worried' : 'neutral', reachL: f > 0.3 ? at3(p, -0.25, 0.8, 0.02) : null, grip: 1, lookDown: 0.1}}
    case 'press': return here ? {face: out + 0.45, pose: {mood, effort: 0.8, grip: 1, lookDown: 0.3, reachR: at3(p, 0.2, 1.02 + 0.16 * Math.sin(t * 5), -0.3 + 0.14 * Math.cos(t * 5))}} : {face: out + 0.2, pose: {mood, effort: 0.4, grip: 1, lookDown: f > 0.4 ? 0.5 : 0.25, reachR: at3(p, 0.2, f > 0.4 ? 1.0 : 1.02 + 0.13 * Math.sin(t * 3), f > 0.4 ? -0.3 : -0.3 + 0.12 * Math.cos(t * 3))}}
    case 'bed': return {face: here ? to : out, pose: {mood: here ? 'warm' : 'worried', lookDown: here ? 0 : -0.1}}
    case 'lockers': return here ? {face: to, pose: {mood: 'proud', reachR: at3(p, -0.26, 1.0, -0.12), grip: 0.6}} : f < 0.3 ? {face: out + 0.3, pose: {knees: true, lookDown: 0.45, reachR: at3(p, 0.16, 0.32, -0.44), reachL: at3(p, -0.14, 0.3, -0.44), grip: 0.6}} : {face: out - 0.3 * f, pose: {mood: 'worried', reachR: at3(p, 0.2, 1.2, -0.24), grip: 1, lookDown: 0.1}}
    case 'mics': return {face: here ? out + 0.35 : f > 0.4 ? out + 1 : out, pose: {mood, lookDown: f > 0.4 && !here ? 0.35 : 0.05, reachR: at3(p, 0.16, 0.95 + (here ? 0 : 0.12 * beat), -0.32), reachL: f > 0.4 && !here ? null : at3(p, -0.18, 0.95, -0.3), grip: 0.4}}
    // side by side at its two ends, both turned to it: two men lifting a sofa, never two men head to head
    case 'sofa': { const y = here ? 0.82 : 0.76 - 0.06 * f; return {face: 0.82, pose: {mood: here ? 'laugh' : mood, effort: here ? 0.7 : 1, crouch: here ? 0 : 0.25 + 0.3 * f, lean: 0.06, lookDown: 0.2, grip: 1, reachR: at3(p, -0.14, y, 0.41), reachL: at3(p, -0.42, y, 0.11)}} }
    case 'ward': return here ? {face: to, pose: {mood: 'proud', joy: 0.8}} : {face: Math.cos(t * (1.1 + 0.7 * f) + i) > 0 ? -Math.PI / 2 - 0.3 : Math.PI / 2 + 0.3, pose: {speed: 0.7 + 0.7 * f, mood: 'worried', lookDown: 0.2}}
    case 'soup': return here ? {face: to, pose: {mood: 'warm', lookDown: 0.15, reachR: at3(p, -0.18, 1.0, -0.2), grip: 0.7}} : {face: out + 0.15, pose: {mood, lookDown: 0.45, reachR: at3(p, 0.16, 1.06 - 0.04 * f, -0.3), reachL: at3(p, -0.16, 1.06 - 0.04 * f, -0.3), grip: 0.7}}
    default: return {face: out, pose: {mood}}
  }
}
/** what he does when he is there: the thing that was needed, with his own hands */
function helping(s: PanesS, i: number): Body {
  const set = night(s).rooms[i]!.set, p = s.at, w = placeOf(s, i), to = -(Math.PI / 2 + 0.42), t = s.t, first = s.hereT < 1.05, d = w.u - p.u
  switch (set) {
    // the pen, and then the phone that would not stop
    case 'office': return first ? {face: to, pose: {reachL: at3(p, 0.2, 1.42, -0.06), grip: 1, mood: 'neutral'}} : {face: to, pose: {reachR: at3(p, d * 0.5, 1.02, -0.16), grip: 0.9, lookDown: 0.4, mood: 'neutral'}}
    // the pot first, and then down on his knees for the top button
    case 'kitchen': return first ? {face: -0.5, pose: {reachR: at3(p, 0.18, 1.02, 0.42), effort: 0.6, grip: 0.8, mood: 'surprised'}} : {face: to, pose: {knees: true, reachR: at3(p, d - 0.12, 0.86, -0.12), reachL: at3(p, d - 0.12, 0.88, 0.08), grip: 0.6, mood: 'warm'}}
    case 'stand': return s.roar > 0.25 ? {face: Math.PI, pose: {celebrate: true, mood: 'laugh', joy: 1}} : {face: Math.PI - 0.25, pose: {mood: 'smile', joy: 0.6, reachL: at3(p, Math.min(0.42, d - 0.08), 1.36, 0.06)}}
    case 'cloth': return {face: Math.PI - 0.3, pose: {knees: true, lookDown: 0.5, effort: 0.6, grip: 1, mood: 'laugh', reachR: at3(p, 0.1 + 0.16 * Math.sin(t * 3), 0.16, -0.42)}}
    case 'cards': return {face: Math.PI - 0.35, pose: {lookDown: 0.35, mood: 'smile', reachR: at3(p, 0.2, 1.05 + 0.06 * Math.abs(Math.sin(t * 5)), -0.32), reachL: at3(p, -0.16, 1.05, -0.32), grip: 0.6}}
    case 'road': return {face: to, pose: {mood: 'laugh', reachL: at3(p, Math.min(0.44, d - 0.1), 1.3, -0.04), grip: 0.3, gesture: 'point'}}
    case 'drum': return {face: Math.PI - 0.4, pose: {mood: 'laugh', joy: 0.7, effort: 0.6, reachR: at3(p, 0.06, 1.14 + 0.16 * Math.abs(Math.sin(t * Math.PI * 1.05)), -0.3), reachL: at3(p, -0.06, 1.2 - 0.1 * Math.abs(Math.sin(t * Math.PI * 1.05)), -0.3)}}
    case 'hall': return first ? {face: to, pose: {reachL: at3(p, 0.16, 1.46, -0.05), grip: 1}} : {face: to, pose: {mood: 'warm', reachR: at3(p, Math.min(0.42, d - 0.1), 1.24, -0.06), grip: 0.4}}
    case 'press': return {face: Math.PI - 0.25, pose: {effort: 0.9, lookDown: 0.4, grip: 1, mood: 'neutral', reachR: at3(p, 0.12, 1.02, -0.32), reachL: at3(p, -0.14, 1.02 + 0.08 * Math.sin(t * 5), -0.3)}}
    case 'bed': return {face: to, pose: {knees: true, mood: 'warm', lookDown: 0.2, reachR: at3(p, Math.min(0.4, d - 0.06), 0.8, -0.06), grip: 0.3}}
    case 'lockers': return {face: to, pose: {mood: 'neutral', reachR: at3(p, d * 0.5, 1.0, -0.12), grip: 0.7}}
    case 'mics': return {face: Math.PI, pose: {lean: 0.12, mood: 'neutral', effort: 0.3, reachR: at3(p, 0.2, 0.93, -0.32), reachL: at3(p, -0.2, 0.93, -0.32), grip: 0.2}}
    case 'sofa': return {face: -0.82, pose: {effort: 0.9, lean: 0.06, mood: 'laugh', grip: 1, reachR: at3(p, 0.42, 0.84, 0.11), reachL: at3(p, 0.14, 0.84, 0.41)}}
    // two hours old: both arms, and he does not move
    case 'ward': return {face: Math.PI - 0.3, pose: {lookDown: 0.5, mood: 'warm', joy: 0.4, grip: 0.4, reachR: at3(p, -0.1, 1.12, -0.26), reachL: at3(p, 0.14, 1.1, -0.27)}}
    case 'soup': return {face: Math.PI - 0.35, pose: {mood: 'warm', lookDown: 0.3, grip: 0.8, reachR: at3(p, 0.1, 1.02 + 0.16 * clamp(Math.sin(t * 2.2)), -0.28)}}
    default: return {face: -0.5, pose: {knees: true, mood: 'warm', lookDown: 0.15, reachR: at3(p, 0.26, 0.95, 0.28), grip: 0.3}}
  }
}
/** everybody comes out to the front of the house and stands together, one beside the other */
/** the one the night ends with, when it was not all of them: the room he is said to have held (-1: all, or nobody) */
const ofHis = (s: PanesS): number => (s.phase === 'end' && s.out !== 'all' ? night(s).rooms.findIndex(r => r.id === s.out) : -1)
const outside = (s: PanesS, slot: number): {u: number; v: number; k: number} => ({u: [-0.62, 0.6, 1.02, -1.02][slot]!, v: HOUSE.lip + 0.02 * slot, k: clamp((s.phaseT - 0.35 - 0.18 * slot) / 1.5)})
function heroOf(s: PanesS): ArenaActor {
  const y0 = {u: s.at.u, y: 0, v: s.at.v}
  // (the night is over: he lets go of what was in his hands and stands there with them, 25.12.2026)
  if (s.here >= 0 && s.going < 0.9 && !(s.phase === 'end' && s.out === 'all')) { const b = helping(s, s.here); return {at: y0, face: b.face, pose: {speed: 0, ...b.pose}} }
  if (s.phase === 'end' && ofHis(s) >= 0 && s.going < 0.9) return {at: y0, face: Math.PI + (middle(s, ofHis(s)) < 0 ? 0.3 : -0.3), pose: {speed: 0, mood: 'smile'}}
  if (s.phase === 'end' && (s.goal < 0 || s.here >= 0) && s.going < 0.9) return {at: y0, face: Math.PI + 0.12, pose: {speed: 0, mood: s.out === 'all' ? 'laugh' : 'worried', joy: s.out === 'all' ? 0.8 : 0, lookDown: s.out === 'all' ? 0 : 0.35, reachR: s.out === 'all' && s.v === 'three' ? at3(y0, 0.1, 1.24, -0.26) : null, grip: 0.9}}
  const inside = s.room >= 0, leaving = inside && s.room !== s.goal, side = s.goal >= 0 ? Math.sign(middle(s, s.goal) - s.at.u) : Math.sign(-s.at.u)
  // at the start he stands before the house and looks at all of it
  if (s.going < 0.15) return {at: y0, face: 0.85 + 0.2 * Math.sin(s.t * 0.9), pose: {speed: 0, mood: 'neutral', lookDown: 0}}
  return {at: y0, face: leaving ? Math.PI : inside ? 0 : side > 0 ? -Math.PI / 2 : Math.PI / 2, pose: {speed: Math.min(3.4, s.going), mood: 'worried', effort: 0.4}}
}
function castOf(s: PanesS): (ArenaActor & {who: string})[] {
  const rooms = night(s).rooms, out: (ArenaActor & {who: string})[] = [], hi = night(s).helper, k = friendK(s)
  rooms.forEach((r, i) => {
    if (!r.who || i >= s.w.length) return
    // asleep: there is only the shape of him under the blanket (the picture's)
    if (r.set === 'bed' && s.phase === 'play' && s.need[i]! >= 0.5 && !s.asks.some(a => a.room === i)) return
    // the founder's third night ends with the child asleep: he is not on the pavement with a hand up (26.12.2026)
    if (r.set === 'bed' && s.phase === 'end' && s.out === 'all' && s.v === 'night') return
    const p = placeOf(s, i)
    if (s.phase === 'end' && s.out === 'all') { const o = outside(s, out.length), a = clamp(o.k / 0.4), b = clamp((o.k - 0.4) / 0.6), v = lerp(p.v, o.v, a), u = lerp(p.u, o.u, b); out.push({who: r.who, at: {u, y: 0, v}, face: b >= 1 ? Math.PI + (u < 0 ? -0.35 : 0.35) : a < 1 ? Math.PI : o.u > p.u ? -Math.PI / 2 : Math.PI / 2, pose: {speed: b >= 1 || o.k <= 0 ? 0 : 1.6, mood: 'laugh', joy: 0.8, /* a hand up to whoever is watching, the other down at his own side (left to itself it swung across his lap, 26.12.2026) */ ...(b >= 1 ? (u < 0 ? {reachR: at3({u, v}, -0.26, 2.02, -0.14), reachL: at3({u, v}, 0.3, 0.86, -0.04)} : {reachL: at3({u, v}, 0.26, 2.02, -0.14), reachR: at3({u, v}, -0.3, 0.86, -0.04)}) : {}), grip: 0.2}}); return }
    if (i === ofHis(s)) { const o = outside(s, middle(s, i) < 0 ? 0 : 1), a = clamp(o.k / 0.4), b = clamp((o.k - 0.4) / 0.6), u = lerp(p.u, o.u, b); out.push({who: r.who, at: {u, y: 0, v: lerp(p.v, o.v, a)}, face: b >= 1 ? Math.PI + (o.u < 0 ? -0.35 : 0.35) : a < 1 ? Math.PI : o.u > p.u ? -Math.PI / 2 : Math.PI / 2, pose: {speed: b >= 1 || o.k <= 0 ? 0 : 1.6, mood: 'smile'}}); return }
    if (i === hi && s.sent && k > 0) {
      const j = s.sent.room, q = {u: keepIn(s, j, middle(s, j) - beside(s, j)), v: HOUSE.front + 0.5}, back = s.t > (s.sent.at + s.sent.until) / 2, a = clamp(k / 0.3), b = clamp((k - 0.3) / 0.45), c = clamp((k - 0.75) / 0.25), lane = HOUSE.lip - 0.45
      const at = c > 0 ? {u: q.u, y: 0, v: lerp(lane, q.v, c)} : b > 0 ? {u: lerp(p.u, q.u, b), y: 0, v: lane} : {u: p.u, y: 0, v: lerp(p.v, lane, a)}, side = q.u > p.u !== back ? -Math.PI / 2 : Math.PI / 2
      out.push({who: r.who, at, face: k >= 0.98 ? -Math.PI / 2 - 0.42 : c > 0 ? (back ? Math.PI : 0) : b > 0 ? side : back ? 0 : Math.PI, pose: k >= 0.98 ? {speed: 0, mood: 'smile', reachR: at3(at, 0.2, 1.05, -0.12), grip: 0.4} : {speed: 3, mood: 'neutral', effort: 0.4}}); return
    }
    const b = doing(s, i, p, p.fwd); out.push({who: r.who, at: {u: p.u, y: 0, v: p.v}, face: b.face, pose: {speed: 0, ...b.pose}})
  })
  return out
}

/* ─────────── the picture's own frame ─────────── */
/** one long lens in front of the house, as from a seat in the stalls: on a phone the house IS the glass, wall to wall */
function camOf(s: PanesS, aspect: number): ArenaCam {
  const dist = HOUSE.front - HOUSE.lens.v, tall = aspect < 0.85, high = tall ? (night(s).w + 0.03) / aspect : 4.5, y = tall ? 1.52 : 1.62
  return {at: {u: 0, y: HOUSE.lens.y, v: HOUSE.lens.v}, look: {u: 0, y, v: HOUSE.front}, fov: (Math.atan(high / 2 / dist) * 360) / Math.PI, rate: 5}
}
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: FilmShot['cue'], stay?: boolean): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {}), ...(stay ? {stay} : {})})
const v3 = (u: number, y: number, v: number): L3 => ({u, y, v})
/** the house from across the road as its lights come on; one of them, close, as they look up; all of it, and him small in front */
function entry(s: PanesS): FilmShot[] {
  const n = s.w.length, near = middle(s, s.v === 'three' ? 1 : s.v === 'night' ? 2 : 0), far = middle(s, n - 1), cam = camOf(s, 0.46)
  return [
    shot(2, [v3(2.6, 0.5, -7.4), v3(0, 1.7, 0.5), 42], [v3(1.7, 0.62, -6.4), v3(0, 1.6, 0.5), 38], s.v === 'four' ? 'drum' : 'car'),
    shot(2, [v3(near + 0.55, 1.35, -2.5), v3(near, 1.15, 1.4), 40], [v3(lerp(near, far, 0.35) + 0.4, 1.35, -2.9), v3(lerp(near, far, 0.35), 1.15, 1.4), 42], NIGHTS[s.v].rooms[0]!.cue === 'phone' ? 'phone' : 'door'),
    shot(2, [v3(0.5, 1.5, -5.6), v3(0, 1.35, 0.5), cam.fov * 1.2], [v3(0, 1.85, -9.6), v3(0, 1.5, 0.5), cam.fov], 'step'),
  ]
}
/** good: away from the house, all of it, with whoever is standing before it. Not: in, to the room he did not go to, and its light goes */
function exit(s: PanesS, hero: L3, good: boolean): FilmShot[] {
  if (good && s.out === 'all') return [/* all of them, nobody cut by the edge (26.12.2026) */ shot(2.2, [v3(0.9, 1.3, -5.9), v3(0.12, 1.1, 0), 46], [v3(0.4, 1.4, -6.2), v3(0.12, 1.12, 0), 46]), shot(3.4, [v3(0, 1.6, -6.4), v3(0, 1.5, 0.5), 40], [v3(-0.4, 3.3, -11.5), v3(0, 2.1, 0.5), 40], undefined, true)]
  if (good) { const c = middle(s, Math.max(0, ofHis(s))) < 0 ? -0.31 : 0.3; return [/* the two of them */ shot(2.4, [v3(c + 0.6, 1.4, -4.9), v3(c, 1.12, 0), 40], [v3(c + 0.2, 1.4, -4.5), v3(c, 1.14, 0), 40]), shot(3.2, [v3(0, 1.7, -6), v3(0, 1.5, 0.5), 40], [v3(0.3, 2.4, -11), v3(0, 1.8, 0.5), 38], undefined, true)] }
  const left = middle(s, s.lines[0] ?? 0)
  return [shot(2.6, [v3(left - 0.3, 1.5, -4.6), v3(left, 1.2, 1.4), 36], [v3(left - 0.1, 1.35, -2.7), v3(left, 1.05, 1.6), 34]), shot(3, [v3(-1.4, 0.7, -5), v3(0, 1.3, 0.5), 40], [v3(-2.6, 0.55, -7.6), v3(0, 1.6, 0.5), 42], undefined, true)]
}

const NOW: Act3dDef<PanesS> = {
  kind: 'panes', start: panesStart, step: panesStep, input: panesInput, stars: panesStars, score: s => s.came,
  // the tap way: he goes to whoever needs him most, and when two call at once the friend takes the other
  tap: s => { if (s.done) return []; s.assist = true; if (s.phase === 'end') { s.phaseT += 0.6; return ['tick'] } const a = neediest(s), b = s.asks.length > 1 ? neediest(s, a) : -1; return [...widen(s, a), ...(b >= 0 && s.asks.some(x => x.room === b) ? sendTo(s, b) : [])] },
  result: s => resultOf(panesStars(s), {[`script:${PANES_ID}:out`]: s.out ?? 'late', [`script:${PANES_ID}:left`]: s.lines.map(i => night(s).rooms[i]!.id).join('+') || 'nobody', [`script:${PANES_ID}:saw`]: !!s.saw, [`script:${PANES_ID}:sent`]: s.sentTo, [`script:${PANES_ID}:came`]: s.came}),
  words: s => ({goal: `story.act3d.panes.goal.${s.phase === 'end' ? 'done' : s.last ? 'last' : s.asks.some(a => !a.quiet) ? 'want' : 'go'}`, hint: 'story.act3d.panes.hint'}),
  say: s => (s.said && s.t >= s.said.at && s.t - s.said.at < (s.phase === 'end' ? PANES.lineS - 0.1 : 2.7) ? {key: s.said.key, who: s.said.who} : null),
  meter: s => (s.phase === 'end' ? 1 : clamp(s.t / s.limit)), plane: () => ({n: {u: 0, y: 0, v: 1}, d: HOUSE.front}), clock: s => night(s).clock,
  scene: s => ({k: 'panes', v: s.v, w: houseW(s), seams: edges(s), held: s.hold?.moved ? s.hold.seam : -1, hint: s.phase === 'play' && s.drags === 0, hero: {...s.at}, roar: s.roar, dark: s.dark, out: s.out, endT: s.phase === 'end' ? s.phaseT : -1,
    rooms: night(s).rooms.slice(0, s.w.length).map((r, i) => { const p = placeOf(s, i); return {set: r.set, who: r.who, u: middle(s, i), w: wideOf(s, i), need: s.need[i]!, asks: s.asks.some(a => a.room === i), here: s.here === i ? s.hereT : -1, lamp: lampOf(s, i), at: {u: p.u, v: p.v}, friend: standsIn(s, i)} })}),
  hero: heroOf, cast: castOf, cam: camOf,
}

const WORDS: PlugWords = {
  'story.act.three-windows.title': 'Three windows',
  'story.act.three-windows.title.four': 'Four rooms, one gate',
  'story.act.three-windows.title.night': 'The third night',
  'story.act.three-windows.title.week': 'Seven days awake',
  'story.act.three-windows.title.row': 'The whole row',
  'story.act.three-windows.cut.1': 'One more evening like that',
  'story.act.three-windows.cut.2': 'Each of them said: only you',
  'story.act.three-windows.cut.3': 'And there is one of you',
  'story.act.three-windows.cut.1.four': 'Forty people, one gate',
  'story.act.three-windows.cut.2.four': 'Four rooms, one week',
  'story.act.three-windows.cut.3.four': 'They all ask where you are',
  'story.act.three-windows.cut.1.night': 'The third night',
  'story.act.three-windows.cut.2.night': 'A phone, a press, a child',
  'story.act.three-windows.cut.3.night': 'And one pair of hands',
  'story.act.three-windows.cut.1.week': 'Day one without sleep',
  'story.act.three-windows.cut.2.week': 'Enough for one door only',
  'story.act.three-windows.cut.3.week': 'And the walls are closing',
  'story.act.three-windows.cut.1.row': 'It all happens this week',
  'story.act.three-windows.cut.2.row': 'Kick-off is at eight',
  'story.act.three-windows.cut.3.row': 'And the row has to be full',
  'story.act.three-windows.story.all': 'They all came out and found each other on one step: the office, the pot and the empty chair. Somebody had cut a watermelon.',
  'story.act.three-windows.story.all.four': 'Four rooms came out on the same beat. Forty people, and nobody was lost.',
  'story.act.three-windows.story.all.night': 'By morning the phone was quiet, the paper was dry and the child was asleep. So were you, on the stairs.',
  'story.act.three-windows.story.all.week': 'You looked each of them in the eye. Then you went home and slept in your shoes.',
  'story.act.three-windows.story.all.row': 'At kick-off the row was full. Nobody in it knew what that took.',
  'story.act.three-windows.story.late': 'You ran between three doors and did not stand in any of them.',
  'story.act.three-windows.story.late.four': 'Everybody got a minute of you. Nobody got you.',
  'story.act.three-windows.story.late.night': 'The power went, the paper stuck, and somebody sat in the dark and waited for you to see.',
  'story.act.three-windows.story.late.week': 'Seven days, and what you remember is the corridor.',
  'story.act.three-windows.story.late.row': 'You were in your seat by eight. There was room on both sides.',
  'story.act.three-windows.story.work': 'The report went out on time. The coat went back on its hook.',
  'story.act.three-windows.story.table': 'You ate with him while it was still hot. The rest of the evening managed without you.',
  'story.act.three-windows.story.match': 'You sat in the chair he had kept. At home the pot went back on the stove, with its lid on.',
  'story.act.three-windows.story.cloth': 'It is the best cloth you ever made. One of you is still out there looking for the gate.',
  'story.act.three-windows.story.cards': 'Every card is on its seat, and you know who he was looking at.',
  'story.act.three-windows.story.road': 'You went and brought him back. The rest got done without you, crooked and loud.',
  'story.act.three-windows.story.drum': 'You kept the beat. The rooms that could not hear it did what they could.',
  'story.act.three-windows.story.line': 'You put the phone down and saw the small suitcase. It is back in the cupboard.',
  'story.act.three-windows.story.paper': 'The paper came out on time. At home one window was still lit.',
  'story.act.three-windows.story.sleep': 'You stayed until the breathing got slow. The press waited, and so did the bill.',
  'story.act.three-windows.story.bank': 'The numbers add up. You did not see one face all week.',
  'story.act.three-windows.story.team': 'You said it to them yourself, in the dressing room. In the morning they turned up.',
  'story.act.three-windows.story.mics': 'Everybody heard your sentence. The ones it was about heard it on the radio.',
  'story.act.three-windows.story.sofa': 'The sofa is in. He has no table yet, so you ate on it.',
  'story.act.three-windows.story.ward': 'You held somebody two hours old and did not think about the time.',
  'story.act.three-windows.story.pot': 'Soup for ten, the two of you. He told you at the last spoon.',
  'story.act.three-windows.story.own': 'The row did without you tonight. They moved up, left a place, and did not ask.',
  'story.act3d.do.three-windows': 'Be in three places at once',
  'story.act3d.do.three-windows.four': 'Keep all four rooms going',
  'story.act3d.do.three-windows.night': 'Get the house to morning',
  'story.act3d.do.three-windows.week': 'Hold it for seven days',
  'story.act3d.do.three-windows.row': 'Be there for all of them',
  'story.act3d.how.panes': 'Drag a wall. Hold a room to send a friend',
  'story.act3d.tap.panes': 'To whoever needs you',
  'story.act3d.stat.panes': 'You came {n} times out of {of}',
  'story.act3d.score.panes': 'you came',
  'story.act3d.call.panes-there': 'You came',
  'story.act3d.call.panes-late': 'Too late',
  'story.act3d.call.panes-saw': 'You noticed',
  'story.act3d.call.panes-laugh': 'They can’t stop',
  'story.act3d.call.panes-dark': 'Lights out',
  'story.act3d.call.panes-day': 'Another day',
  'story.act3d.call.panes-send': 'He is on it',
  'story.act3d.call.panes-last': 'All at once',
  'story.act3d.panes.goal.go': 'Somebody always gets less. Choose who',
  'story.act3d.panes.goal.want': 'Somebody is calling. Give him room',
  'story.act3d.panes.goal.last': 'All of them, now. Choose',
  'story.act3d.panes.goal.done': 'The evening is over',
  'story.act3d.panes.hint': 'The one who says nothing needs you too.',
  'story.act3d.panes.ctl.left': 'Room to the left',
  'story.act3d.panes.ctl.right': 'Room to the right',
  'story.act3d.panes.ctl.send': 'Send a friend',
  'story.act.cue.panes-seam': 'Drag a wall: that room gets you',
  'story.act.cue.panes-send': 'Two at once. Hold a room: a friend goes',
  'story.act.cue.panes-last': 'All of them, now. Choose',
  'story.act3d.panes.say.work.want': '“It goes out tonight. Are you here?”',
  'story.act3d.panes.say.work.there': '“Good. Here. And here.”',
  'story.act3d.panes.say.work.end': '“I sent it without you. It’s fine.”',
  'story.act3d.panes.say.table.want': '“The pot’s still warm. Are you coming?”',
  'story.act3d.panes.say.table.there': '“There you are. Taste it.”',
  'story.act3d.panes.say.table.end': '“I put the lid on. For tomorrow.”',
  'story.act3d.panes.say.match.want': '“I’m keeping your chair! Where are you?”',
  'story.act3d.panes.say.match.there': '“Sit. Don’t talk. Sit.”',
  'story.act3d.panes.say.match.end': '“I told them all the chair was taken.”',
  'story.act3d.panes.say.cloth.want': '“Who wrote it like that? Come and see!”',
  'story.act3d.panes.say.cloth.there': '“Now read it backwards.”',
  'story.act3d.panes.say.cloth.end': '“We painted it again. It’s worse.”',
  'story.act3d.panes.say.cards.want': '“Third time I’ve counted this pile.”',
  'story.act3d.panes.say.cards.there': '“Don’t look now. By the door.”',
  'story.act3d.panes.say.cards.end': '“I dealt them wrong. I was looking.”',
  'story.act3d.panes.say.road.want': '“I’m by the bakery. Which one? No idea.”',
  'story.act3d.panes.say.road.there': '“This way? I swear it moved.”',
  'story.act3d.panes.say.road.end': '“I found it in the end. Shut.”',
  'story.act3d.panes.say.drum.want': '“I can’t hold the beat on my own.”',
  'story.act3d.panes.say.drum.there': '“There. Now it’s a heart.”',
  'story.act3d.panes.say.drum.end': '“I played until I couldn’t feel my hands.”',
  'story.act3d.panes.say.line.want': '“It’s for you. All night, for you.”',
  'story.act3d.panes.say.line.there': '“Put it down. Look at me a second.”',
  'story.act3d.panes.say.line.end': '“I wanted to see if you’d notice.”',
  'story.act3d.panes.say.paper.want': '“It’s jammed again!”',
  'story.act3d.panes.say.paper.there': '“Hold that side. Slowly.”',
  'story.act3d.panes.say.paper.end': '“Half of it printed. Half the town knows.”',
  'story.act3d.panes.say.sleep.want': '“I heard something.”',
  'story.act3d.panes.say.sleep.there': '“Stay till I’m asleep.”',
  'story.act3d.panes.say.sleep.end': '“I went back to bed by myself.”',
  'story.act3d.panes.say.bank.want': '“There’s enough for one. Which one?”',
  'story.act3d.panes.say.bank.there': '“Then you tell him. Not me.”',
  'story.act3d.panes.say.bank.end': '“I chose for you. Don’t ask me who.”',
  'story.act3d.panes.say.team.want': '“We heard. Now you tell us.”',
  'story.act3d.panes.say.team.there': '“All right. Training’s at nine.”',
  'story.act3d.panes.say.team.end': '“Nobody came down. So we went home.”',
  'story.act3d.panes.say.mics.want': '“They want a sentence. One.”',
  'story.act3d.panes.say.mics.there': '“Say it. Don’t read it.”',
  'story.act3d.panes.say.mics.end': '“They wrote it without you.”',
  'story.act3d.panes.say.sofa.want': '“It’s stuck in the stairs. So am I.”',
  'story.act3d.panes.say.sofa.there': '“On three. No, after three.”',
  'story.act3d.panes.say.sofa.end': '“It’s still on the stairs. I slept there.”',
  'story.act3d.panes.say.ward.want': '“Any minute now, they said.”',
  'story.act3d.panes.say.ward.there': '“Here. Mind the head.”',
  'story.act3d.panes.say.ward.end': '“You should have seen how small.”',
  'story.act3d.panes.say.pot.want': '“Soup for ten. Don’t ask me why.”',
  'story.act3d.panes.say.pot.there': '“Don’t say anything. Eat.”',
  'story.act3d.panes.say.pot.end': '“I put it in the freezer. All ten.”',
  'story.act3d.panes.say.own.there': '“You’re home? At this hour?”',
  'story.act3d.panes.say.own.end': '“The light was on till late.”',
  'story.act3d.panes.say.all.three': '“All of us on one step. Look.”',
  'story.act3d.panes.say.all.four': '“Four rooms, one beat. Did you hear it?”',
  'story.act3d.panes.say.all.night': '“It’s morning. And everything’s still here.”',
  'story.act3d.panes.say.all.week': '“Seven days. Go to sleep.”',
  'story.act3d.panes.say.all.row': '“Move up. There’s one more.”',
}
/** the room beside the one that is wide */
const step = (s: PanesS, d: 1 | -1): ActCue[] => { const now = s.to.indexOf(Math.max(...s.to)), flat = Math.max(...s.to) - Math.min(...s.to) < 0.02; return widen(s, clamp(flat ? (d > 0 ? s.w.length - 1 : 0) : now + d, 0, s.w.length - 1)) }
export const PANES_PLUG = plug<PanesS>({
  id: PANES_ID, kind: 'panes', def: NOW, home: 'home', family: 'find', track: 'against-the-concrete-wall', calm: true, demo: 1.1, words: WORDS,
  controls: [{id: 'left', label: 'story.act3d.panes.ctl.left', keys: ['ArrowLeft', 'a']}, {id: 'right', label: 'story.act3d.panes.ctl.right', keys: ['ArrowRight', 'd']}, {id: 'send', label: 'story.act3d.panes.ctl.send', keys: ['Enter', ' ']}, ...['1', '2', '3', '4'].map(k => ({id: `r${k}`, label: '', keys: [k]}))],
  shows: (s, id) => (id === 'send' ? canSend(s) : s.phase === 'play'),
  press: (s, id, on) => (!on || s.done || s.phase !== 'play' ? [] : id === 'left' ? step(s, -1) : id === 'right' ? step(s, 1) : id === 'send' ? sendTo(s, neediest(s, s.goal)) : widen(s, Number(id.slice(1)) - 1)),
  cancel: s => { s.hold = null },
  // it says what the wall is for until he has moved it twice, what the friend is for the first time two call at once, and then no more
  cue: (s, L) => ({line: s.phase === 'end' ? '' : s.drags < 2 ? L('panes-seam') : s.last && s.limit - s.t > PANES.lastS - 3 ? L('panes-last') : s.asks.length > 1 && canSend(s) && s.sends === PANES.sends ? L('panes-send') : '', hot: s.drags >= 2}),
  stat: s => ({key: 'story.act3d.stat.panes', vars: {n: String(s.came), of: String(s.asked)}}),
  entry, exit,
  // the ground is heard as much as its room is wide; the other nights have only what is in them
  air: (s, phase) => { const n = night(s), i = n.rooms.findIndex(r => r.set === 'stand' || r.set === 'mics' || r.set === 'cloth'), w = s.w[i] ?? 0; return n.air <= 0 || i < 0 ? null : {name: phase === 'result' ? 'crowd-real-after' : s.roar > 0.3 ? 'crowd-real-build' : 'crowd-real-murmur', level: n.air * (0.3 + 0.7 * clamp((w - 0.15) / 0.4))} },
  mouth: who => (who === 'kid' ? 1.45 : who.startsWith('boy:') ? 1.95 : 2.02),
  guide: ['Go in', 'Drag a wall. The wide room gets you.', 'The rooms share one evening. Drag the wall between two, or tap a room: you go where it is widest. The others wait, and it shows. Hold a room and your friend goes there.'],
})
