/**
 * LIFE · the acts in the street — BEFORE THE STREET WAKES (`before-the-street`, the week's papers round; court of 28.12.2026).
 * Six in the morning. The kiosk man pedals a delivery cycle down a lane that is still asleep, the boy sits in the box behind him,
 * and the finger flicks a paper left or right while the lane goes by. Where on the glass he flicks is nothing; WHEN is the aim:
 * the light of the bicycle lies on the road ahead, and a paper lands where its edge was when it left the hand. When the light
 * touches a mat, flick. Too late, and it goes past the mat into a tin bin, and somebody wakes.
 *
 *   ride    sixteen neighbours, one at a time and then in pairs; a sheet, a dog and a basket; the lane tells him where, never how
 *   home    the cycle stops across from his own door, and the last one in the box is his father's
 *   end     his father opens it from the back page, and then so does the whole front of the house
 *
 * The first two houses are the kiosk man's own (`open`): one he hits without looking, and one he does not. Nobody is thrown at,
 * nobody falls, a slipper is thrown at a grown man and lands on the papers. Pure and deterministic: `rush-render/acts/papers.ts`
 * draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const PAPERS_ID = 'before-the-street'
/** the longest run of papers dead on the mat, kept in his life */
export const PAPERS_BEST = 'act:papers-round:best'
export type Side = -1 | 1
/** a step with its mat, a balcony, a basket on a rope */
export type Spot = 'step' | 'balcony' | 'basket'
export type How = 'dead' | 'ok' | 'late' | 'slap'
export type House = {i: number; place: number; side: Side; spot: Spot; /** a tin bin past it */ bin: boolean; /** the kiosk man's own two */ his: boolean
  got: 'no' | 'dead' | 'ok' | 'dog'; /** when it landed, and how crooked it lies */ at: number; off: number
  /** somebody is up, since when, and who */ up: number; who: string; slipped: boolean; tried: boolean; past: boolean}
export type Fly = {n: number; side: Side; from: L3; to: L3; t0: number; T: number; how: How; house: number; e: number; high: boolean; his: boolean; cloth: boolean; down: boolean}
type Phase = 'open' | 'ride' | 'home' | 'end'
export const RIDE = {
  /** where the cycle is when the picture opens, where he takes over, where it stops, and the front of his own house */ from: -9.1, his: 0, brake: 117, stop: 125.4, front: 131.4,
  /** the light's edge: so many metres ahead, and so many more for every metre a second */ lead: 4.4, more: 0.62,
  low: 0.62, high: 0.78, /** how far off is still dead on, and still delivered, by level */ dead: [0.35, 0.32, 0.28], ok: [0.95, 0.8, 0.62], late: 2.6, bin: 1.8,
  /** a flick: this much of the height of the glass within this many ms */ flick: 0.052, within: 220, again: 0.3, early: 0.12,
  /** papers over and above the houses and his own */ spare: [5, 4, 3], /** the slow breath at his very first mat */ beat: 1.4, wait: 5.5, end: 6.4,
  sheet: 55, wind: 65, u: 2.3, wall: 2.95, step: 0.17, deck: 2.6, /** the balcony a basket hangs from, one floor up */ loft: 4.5, rope: 1.9} as const
/** what the lane is: place, side (−1 left), what is there */
const ROAD: readonly (readonly [number, Side, Spot])[] = [[12, -1, 'step'], [20, 1, 'step'], [28, -1, 'balcony'], [36, 1, 'balcony'], [44, 1, 'step'], [51, -1, 'balcony'], [58, 1, 'basket'], [69, -1, 'step'],
  [82, 1, 'step'], [85.5, -1, 'step'], [92.5, 1, 'balcony'], [96, -1, 'step'], [103, 1, 'step'], [106.5, -1, 'balcony'], [113.5, 1, 'balcony'], [117, -1, 'step']]
/** the ones that are a step on one morning and a balcony on another (where the old lane has no balcony of its own) */
const EITHER = [1, 4, 8, 9, 12] as const
/** where the dog of the lane is found sitting: never within five metres of a mat on his own side */
export const DOG: readonly (readonly [number, Side])[] = [[20, -1], [66, 1], [101.2, -1], [130.7, -1]]
const SLEEPERS = ['neighbour', 'elder', 'man:3'] as const
export type PapersS = Act3dState & {kind: 'papers'; aspect: number; phase: Phase; pt: number
  /** the clock of the street (slow when it is slow), how far they have come, how fast */ w: number; d: number; v: number; crank: number; push: number
  first: boolean; still: boolean; /** how many mornings before this one */ times: number; was: number; beat: number; /** when that first one went by itself: a flick just after it is the same throw, and costs nothing */ auto: number
  houses: House[]; fly: Fly[]; box: number; n: number; lids: {side: Side; place: number; t: number}[]; slips: {side: Side; place: number; high: boolean; t: number}[]
  /** the finger: its last quarter of a second, and which way it already threw */ trail: {x: number; y: number; t: number}[]; down: boolean; spent: Side | 0; keep: {side: Side; wide: number; w: number} | null
  /** the boy's arm: which side, since when it let go; the cocked arm of a slow finger */ arm: Side; armT: number; cock: number; turn: number
  run: number; best: number; dead: number; given: number; miss: number; clangs: number; woken: number; wokeT: number; party: boolean; duck: number; laugh: number
  sheet: {st: 'line' | 'on' | 'gone'; t: number; side: Side}; dog: {of: number; from: number; seen: boolean}; /** the last sound of the round: loud brakes, or none and then a bell */ oiled: boolean; bell: number; brakes: number; no: number
  lob: number; own: boolean; bark: {key: string; who: string; t: number; s: number} | null; said: string[]; call: ActCall | null}
export type PapersScene = {k: 'papers'; phase: Phase; pt: number; w: number; d: number; v: number; crank: number; L: number; /** how much of the light is left as the day comes (0 … 1) */ lamp: number; box: number
  houses: (House & {flare: number; swing: number})[]; fly: Fly[]; lids: PapersS['lids']; slips: PapersS['slips']; sheet: PapersS['sheet'] & {k: number}; weave: number; dog: {u: number; v: number; paper: boolean} | null
  side: Side; armT: number; bell: number; brakes: number; lob: number; share: number; best: number; party: boolean; loud: boolean}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
const cue = (...k: SfxName[]): ActCue[] => k as unknown as ActCue[]
const A = (5.2 * 5.2) / (2 * (RIDE.stop - RIDE.brake))
/** the road sets the pace: easy, a little quicker, slow under the washing, quick through the pairs, and the brakes */
export function speedAt(d: number): number {
  if (d < 34) return 3.8
  if (d < 38) return lerp(3.8, 4.4, (d - 34) / 4)
  if (d < 53) return 4.4
  if (d < 55) return lerp(4.4, 3, (d - 53) / 2)
  if (d < 64) return 3
  if (d < 70) return lerp(3, 5.2, (d - 64) / 6)
  if (d < RIDE.brake) return 5.2
  return Math.sqrt(Math.max(0.03, 2 * A * (RIDE.stop - d)))
}
/** where the edge of the light lies, ahead of the lamp; what leaves the hand now lands there */
export const leadOf = (v: number): number => RIDE.lead + RIDE.more * v
export const landsAt = (s: Pick<PapersS, 'd' | 'v'>): number => s.d + leadOf(s.v)
/** the basket swings along the lane */
const swing = (w: number, seed: number): number => 0.5 * Math.sin((w + (seed % 7) * 0.37) * Math.PI * 2 / 2.6)
const placeOf = (s: PapersS, h: House, w = s.w): number => h.place + (h.spot === 'basket' && h.got === 'no' ? swing(w, s.seed) : 0)
/** the houses of this morning: the same lane, a step here and a balcony there, a bin behind some of them */
export function houses(seed: number, lv: number): House[] {
  const r = seeded(seed ^ 0x51ed), mix = <T,>(a: readonly T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!] } return b }
  const high = new Set(mix(EITHER).slice(0, 3)), bins = new Set(mix(ROAD.map((_, i) => i).slice(1)).slice(0, [8, 12, 15][lv] ?? 8)), who = Math.floor(r() * 3)
  const one = (i: number, place: number, side: Side, spot: Spot, bin: boolean, his: boolean): House => ({i, place, side, spot, bin, his, got: 'no', at: -9, off: 0, up: -1, who: spot === 'basket' ? 'her' : SLEEPERS[(((i + who) % 3) + 3) % 3]!, slipped: false, tried: false, past: false})
  return [one(-2, -0.46, -1, 'balcony', false, true), one(-1, 1.2, 1, 'step', true, true), ...ROAD.map(([place, side, spot], i) => one(i, place, side, high.has(i as 1) ? 'balcony' : spot, bins.has(i), false))]
}
const COUNT = ROAD.length

type StartO = {act: Act3dState['act']; seed: number; level: number; v?: string; again?: boolean; times?: number; best?: number; still?: boolean}
function start(o: StartO): PapersS {
  const again = !!o.again, seed = (o.seed + (o.times ?? 0) * 131) >>> 0, all = houses(seed, o.level)
  // a second go is on the road at once: he has seen how it is done
  if (again) for (const h of all) if (h.his) { h.past = true; if (h.i === -2) { h.got = 'dead'; h.at = -9 } }
  return {act: o.act, kind: 'papers', t: 0, done: false, lv: o.level, limit: 70, assist: false, fx: [], seed, aspect: 390 / 844, phase: again ? 'ride' : 'open', pt: 0, w: 0, d: again ? RIDE.his : RIDE.from, v: 3.8, crank: 0, push: 0.2,
    first: !again && !o.times, still: !!o.still, times: o.times ?? 0, was: o.best ?? 0, beat: 0, auto: -9, houses: all, fly: [], box: COUNT + 1 + (RIDE.spare[o.level] ?? 3), n: 0, lids: [], slips: [], trail: [], down: false, spent: 0, keep: null,
    arm: -1, armT: 9, cock: 0, turn: 0, run: 0, best: 0, dead: 0, given: 0, miss: 0, clangs: 0, woken: 0, wokeT: -9, party: false, duck: -9, laugh: -9, sheet: {st: 'line', t: 0, side: 1}, dog: {of: -1, from: 0, seen: false},
    oiled: (o.times ?? 0) % 2 === 1 || (again && (o.seed & 1) === 1), bell: -1, brakes: -1, no: -9, lob: -1, own: false, bark: null, said: [], call: null}
}
/** somebody speaks: once each, one at a time, and hardly at all while the houses come in pairs */
function say(s: PapersS, key: string, who: string, sec = 1.9, over = false): void {
  if (s.said.includes(key) || (!over && s.bark && s.w - s.bark.t < s.bark.s) || (!over && s.d > 75 && s.d < RIDE.brake)) return
  s.said.push(key); s.bark = {key: `${K}.say.${key}`, who, t: s.w, s: sec}
}
/** the nearest lit house on this side that the light has not left behind */
export const nextOf = (s: PapersS, side?: Side): House | null => { const P = landsAt(s); return s.houses.find(h => !h.his && h.got === 'no' && !s.fly.some(f => !f.down && f.house === h.i && (f.how === 'dead' || f.how === 'ok')) && (side === undefined || h.side === side) && placeOf(s, h) > P - RIDE.late) ?? null }
/** what is still delivered at this house: the first two are easy, two misses open it up, and whoever is up reaches for it */
const okOf = (s: PapersS, h: House, wide = 1): number => ((RIDE.ok[s.lv] ?? 0.62) + (h.i < 2 ? 0.3 : 0) + (h.i < 3 && s.still ? 0.15 : 0)) * (s.miss >= 2 ? 1.35 : 1) * (h.up >= 0 ? 1.4 : 1) * wide
const HAND = {u: 0.62, y: 1.42, v: -0.5} as const

function fire(s: PapersS, side: Side, wide = 1): ActCue[] {
  if (s.phase !== 'ride') return []
  if (s.box <= 1) { if (s.w - s.no > 1.2) { s.no = s.w; say(s, 'last', 'kiosk', 2.2, true) } return cue('tick') }
  const P = landsAt(s), h = nextOf(s, side), high = !!h && h.spot !== 'step', T = high ? RIDE.high : RIDE.low, x = h ? placeOf(s, h, s.w + T) : 0, e = h ? P - x : -9, ok = h ? okOf(s, h, wide) : 0
  const how: How = !h ? 'slap' : Math.abs(e) <= (RIDE.dead[s.lv] ?? 0.28) * (wide > 1 ? 1.15 : 1) ? 'dead' : Math.abs(e) <= ok ? 'ok' : e > 0 && e <= RIDE.late && h.bin ? 'late' : 'slap'
  const hit = how === 'dead' || how === 'ok', y = !hit ? 0.03 : h!.spot === 'step' ? RIDE.step + 0.03 : h!.spot === 'balcony' ? RIDE.deck + 0.05 : RIDE.rope + 0.12
  const to = how === 'late' ? p3(side * 2.5, 1, h!.place + RIDE.bin) : hit ? p3(side * (h!.spot === 'basket' ? 1.9 : RIDE.u), y, x + e * (how === 'dead' ? 0.15 : 0.4)) : p3(side * 1.72, y, P)
  if (h && e > -RIDE.late) h.tried = true
  s.box--; s.n++; s.arm = side; s.armT = 0; s.cock = 0; s.keep = null
  const cloth = s.sheet.st === 'on'; if (cloth) { s.sheet = {st: 'gone', t: s.w, side}; say(s, 'sheet', 'her', 1.8, true) }
  s.fly.push({n: s.n, side, from: p3(side * 0.34, 1.46, s.d + BOX.seat + 0.06), to, t0: s.w, T, how, house: h ? h.i : -9, e, high, his: false, cloth, down: false}); if (s.fly.length > 26) s.fly.shift()
  return cue('toss')
}
/** the kiosk man's own two, thrown over the bars as if there were nothing to it */
function his(s: PapersS, h: House, how: How): ActCue[] {
  const T = h.spot === 'step' ? RIDE.low : RIDE.high, to = how === 'dead' ? p3(h.side * RIDE.u, RIDE.deck + 0.05, h.place) : p3(h.side * 2.5, 1, h.place + RIDE.bin)
  h.tried = true; s.fly.push({n: -h.i, side: h.side, from: p3(h.side * 0.6, 1.5, s.d + 0.15), to, t0: s.w, T, how, house: h.i, e: 0, high: h.spot !== 'step', his: true, cloth: false, down: false}); return cue('toss')
}
const houseOf = (s: PapersS, i: number): House | undefined => s.houses.find(h => h.i === i)
/** somebody further on is up: never the house he is about to throw to */
function wake(s: PapersS, counts: boolean): boolean {
  const h = s.houses.find(q => !q.his && q.up < 0 && q.spot !== 'basket' && q.place > landsAt(s) + 1.2 * s.v); if (!h) return false
  h.up = s.wokeT = s.w; if (counts) s.woken++; return true
}
function clang(s: PapersS, f: Fly): ActCue[] {
  const h = houseOf(s, f.house)!; s.lids.push({side: f.side, place: h.place + RIDE.bin, t: s.w}); s.laugh = s.w; burst(s, 'spark', p3(f.side * 2.5, 1.05, h.place + RIDE.bin - s.d), 9)
  if (f.his) { h.up = s.w + 0.1; return cue('lid') }
  s.clangs++; s.miss++; s.run = 0
  if (s.w - s.wokeT >= 1.2 && !s.party && wake(s, true)) {
    if (s.woken === 1) say(s, 'us', 'kiosk', 1.7)
    // his own hush is louder than the bin
    if (s.woken === 3) { say(s, 'shh', 'kiosk', 1.3, true); wake(s, false) }
    if (s.woken >= 4) { s.party = true; say(s, 'morning', 'kiosk', 2.2, true); return cue('lid', 'bell') }
  }
  return cue('lid')
}
function land(s: PapersS, f: Fly): ActCue[] {
  f.down = true
  if (f.how === 'late') return clang(s, f)
  const h = houseOf(s, f.house)
  if (f.how === 'slap' || !h || h.got !== 'no') { if (h && !f.his) { if (h.got === 'no') { s.miss++; s.run = 0; if (s.dog.of < 0 && !s.dog.seen && f.e > -RIDE.late) s.dog = {of: h.i, from: s.d, seen: false} } } if (s.miss >= 2) say(s, 'light', 'kiosk', 2.2); return cue('page') }
  h.got = f.how as 'dead' | 'ok'; h.at = s.w; h.off = f.e
  if (f.his) return cue('mat')
  s.given++; s.miss = 0
  burst(s, 'dust', p3(f.to.u, f.to.y + 0.04, f.to.v - s.d), f.how === 'dead' ? 8 : 5)
  if (f.how === 'dead') { s.dead++; s.run++; s.best = Math.max(s.best, s.run); if (s.run === 3 || s.run === 6 || s.run === 10) s.call = {key: `story.act3d.call.papers.${s.run}`, at: s.t, good: true}; return cue('mat', `note-${((s.run - 1) % 8) + 1}` as SfxName) }
  s.run = 0; if (h.spot === 'balcony' && s.given < 9) say(s, 'never', 'kiosk', 2)
  return cue('mat')
}

function step(s: PapersS, dt0: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt0
  // the very first mat of his life waits for him a little, and then he throws it by himself
  const h0 = s.houses[2]!, due = s.first && s.phase === 'ride' && h0.got === 'no' && !h0.tried && landsAt(s) >= h0.place - 0.12
  let dt = dt0
  if (due) { if (s.beat < RIDE.beat && !s.still) { s.beat += dt0; dt = dt0 * 0.24 } else { ev.push(...fire(s, h0.side)); s.auto = s.w } }
  s.w += dt; s.pt += dt; s.armT += dt; s.turn += (s.arm - s.turn) * Math.min(1, dt * 9)
  for (const f of s.fly) if (!f.down && s.w >= f.t0 + f.T) ev.push(...land(s, f))
  if (s.phase === 'end') return [...ev, ...finish(s)]
  if (s.phase === 'home') {
    s.v = 0; if (s.oiled && !loud(s)) { if (s.bell < 0 && s.pt > 1.1) { s.bell = s.w; ev.push(...cue('bell')) } if (s.pt > 0.15) say(s, 'oiled', 'kiosk', 2) } else if (s.pt > 0.25) say(s, 'brakes', 'kiosk', 1.7)
    if (s.pt > 2.4) say(s, 'last', 'kiosk', 2.4)
    if (s.pt > RIDE.wait) ev.push(...homeward(s, false))
    return ev
  }
  // the road
  const was = s.v; s.v = speedAt(s.d); s.d = Math.min(RIDE.stop, s.d + s.v * dt); s.push += (clamp((s.v - was) / Math.max(1e-3, dt) / 3 + 0.18) - s.push) * Math.min(1, dt * 4); if (s.d < RIDE.brake) s.crank = (s.crank - dt * s.v / 5.3 * Math.PI * 2) % (Math.PI * 2)
  if (s.phase === 'open') {
    const [a, b] = [s.houses[0]!, s.houses[1]!]
    if (!a.tried && landsAt(s) >= a.place) ev.push(...his(s, a, 'dead')); if (!b.tried && landsAt(s) >= b.place + RIDE.bin - 0.02) ev.push(...his(s, b, 'late'))
    if (s.d >= RIDE.his) { s.phase = 'ride'; s.pt = 0 }
  }
  if (s.keep && s.armT >= RIDE.again) { const k = s.keep; s.keep = null; ev.push(...fire(s, k.side, k.wide)) }
  // the arm goes to whoever is next
  if (s.armT > 0.45) { const h = nextOf(s); if (h && h.place - landsAt(s) < 9) s.arm = h.side }
  for (const h of s.houses) {
    if (!h.past && landsAt(s) > h.place + RIDE.late) { h.past = true; if (!h.his && h.got === 'no' && !h.tried) { s.miss++; s.run = 0; if (s.miss >= 2) say(s, 'light', 'kiosk', 2.2) } }
    // whoever is up has one slipper, and it is meant for the kiosk man
    if (h.up >= 0 && !h.slipped && h.spot !== 'basket' && s.w - h.up > 0.45 && h.place - s.d < 3.4 && h.place - s.d > -1.5) { h.slipped = true; if (!s.party) { s.slips.push({side: h.side, place: h.place, high: h.spot !== 'step', t: s.w}); s.duck = s.w; ev.push(...cue('step')); if (!h.his) say(s, 'six', h.who, 1.6, true) } }
    if (s.party && h.up < 0 && h.place > s.d + 2 && h.place - s.d < 24) h.up = s.w + 0.02 * (h.place - s.d)
  }
  if (s.sheet.st === 'line' && s.d >= RIDE.sheet - 0.15) { s.sheet = {st: 'on', t: s.w, side: 1}; ev.push(...cue('page')); say(s, 'off', 'kiosk', 1.5, true) }
  if (s.sheet.st === 'on') { if (s.w - s.sheet.t > 1.6) say(s, 'straight', 'hero', 1.7, true); if (s.d >= RIDE.wind) { s.sheet = {st: 'gone', t: s.w, side: 1}; say(s, 'sheet', 'her', 1.8, true) } }
  // the one that went astray: the dog has it, and he is there first
  if (s.dog.of >= 0 && !s.dog.seen) { const at = DOG.find(([p]) => p > s.dog.from + 14), h = houseOf(s, s.dog.of); if (h && h.got !== 'no') s.dog = {of: -1, from: 0, seen: false}; else if (at && at[0] - s.d < 11 && at[0] < 130 && h) { s.dog.seen = true; h.got = 'dog'; h.at = s.w; s.given++; say(s, 'hire', 'kiosk', 1.8, true); ev.push(...cue('bark')) } }
  if (s.brakes < 0 && s.d > RIDE.brake + 1 && s.v < 2.3) { s.brakes = s.w; if (loud(s) || !s.oiled) ev.push(...cue('brakes')) }
  if (s.d >= RIDE.stop - 0.02) { s.phase = 'home'; s.pt = 0; s.v = 0; s.bark = null; s.arm = 1 }
  return ev
}
/** the street was up anyway, or he never oiled them */
const loud = (s: Pick<PapersS, 'party' | 'oiled' | 'woken'>): boolean => s.party || !s.oiled || s.woken > 1
/** the last one goes over his cap to the step across the way. It always gets there */
function homeward(s: PapersS, own: boolean): ActCue[] { s.lob = s.w; s.own = own; s.box = Math.max(0, s.box - 1); s.arm = 1; s.armT = 0; s.phase = 'end'; s.pt = 0; s.bark = null; return cue('toss') }
/** the end by the clock: it lands, he picks it up, looks at the front of it, turns it over, and then the whole house does */
export const END = {land: 0.85, stoop: 1.0, up: 1.75, open: 2.5, all: 3.7} as const
function finish(s: PapersS): ActCue[] {
  const ev: ActCue[] = [], at = (t: number) => s.pt >= t && !s.said.includes(`#${t}`) && (s.said.push(`#${t}`), true)
  if (at(END.land)) ev.push(...cue('mat')); if (at(END.open)) { ev.push(...cue('flap')); say(s, 'won', 'dad', 1.7, true) }
  const n = openAt(s); for (let i = 0; i < n; i++) if (at(END.all + 0.22 * i)) ev.push(...cue('flap'))
  if (s.pt >= RIDE.end) { s.done = true; ev.push('objective') }
  return ev
}
/** how many of the six windows have a paper of their own to open */
const openAt = (s: Pick<PapersS, 'given'>): number => Math.max(1, Math.round((s.given / COUNT) * 6))

function flick(s: PapersS, side: Side, wide = 1): ActCue[] {
  if (s.phase === 'home') return s.pt > 0.35 ? homeward(s, true) : []
  if (s.phase !== 'ride' || s.w - s.auto < 0.6) return []
  if (s.armT < RIDE.again) { if (s.armT > RIDE.again - RIDE.early) s.keep = {side, wide, w: s.w}; return [] }
  return fire(s, side, wide)
}
/** a finger on its way back throws only when the light is at a mat on that side: otherwise it is just a finger coming back */
const near = (s: PapersS, side: Side): boolean => { const h = nextOf(s, side), e = h ? landsAt(s) - placeOf(s, h) : -9; return s.phase !== 'ride' || Math.abs(e) <= 1.2 }
function input(s: PapersS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (i.k === 'down') { s.trail = [{x: i.p.x, y: i.p.y, t: i.t}]; s.down = true; s.spent = 0; return [] }
  if (!s.down) return []
  s.trail.push({x: i.p.x, y: i.p.y, t: i.t}); while (s.trail.length > 1 && i.t - s.trail[0]!.t > RIDE.within) s.trail.shift()
  const a = s.trail[0]!, dx = (i.p.x - a.x) * s.aspect, dy = i.p.y - a.y, far = Math.hypot(dx, dy), aside = Math.abs(dx) >= 0.35 * Math.abs(dy)
  if (i.k === 'up') { s.down = false; s.cock = 0 } else s.cock = clamp(s.cock + 0.12)
  if (far < RIDE.flick) return []
  const side: Side = aside ? (dx > 0 ? 1 : -1) : nextOf(s)?.side ?? s.arm
  // one flick, one paper: the same finger throws again only by turning back the other way
  if (s.spent === side || (s.spent && !near(s, side))) return []
  s.spent = side; s.trail = [{x: i.p.x, y: i.p.y, t: i.t}]; return flick(s, side)
}
/** the tap way: one press throws to whoever is next, when he presses it */
function tap(s: PapersS): ActCue[] {
  if (s.done || s.phase === 'open') return []
  const h = nextOf(s); if (s.phase === 'ride' && !h) return []
  if (s.phase === 'ride') s.assist = true // (the last one always gets there: a tap for it helps with nothing)
  return flick(s, h?.side ?? 1, 1.3)
}
export const papersStars = (s: PapersS): Stars => capped(s, (s.phase !== 'end' ? 0 : s.given >= 14 && s.woken <= 1 ? 3 : s.given >= 10 || (s.woken >= 4 && s.given >= 7) ? 2 : 1) as Stars)
export const howOf = (s: Pick<PapersS, 'woken' | 'oiled'>): 'asleep' | 'oiled' | 'few' | 'up' => (!s.woken ? (s.oiled ? 'oiled' : 'asleep') : s.woken < 4 ? 'few' : 'up')

/* ─── the picture ─── */
/** the box behind the saddle: its floor, its rim, and where he sits in it */
export const BOX = {u: 0.44, v0: -0.5, v1: -1.42, floor: 0.55, rim: 0.96, seat: -0.88} as const
const weave = (s: PapersS): number => (s.sheet.st === 'on' ? 0.26 * Math.sin((s.w - s.sheet.t) * 3.4) * smooth((s.w - s.sheet.t) / 0.5) : s.sheet.st === 'gone' && s.w - s.sheet.t < 0.6 ? 0.26 * Math.sin((s.w - s.sheet.t) * 3.4) * (1 - (s.w - s.sheet.t) / 0.6) : 0)
const mixed = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
function hero(s: PapersS): ArenaActor {
  const x = weave(s), side = s.arm, t = s.armT, ear = p3(side * 0.31, 1.45, BOX.seat + 0.06), out = p3(side * HAND.u, HAND.y, HAND.v), heap = p3(side * 0.3, 1.08, BOX.seat - 0.12), end = s.phase === 'end'
  // from the ear to the full arm with the paper, down for the next one, and up to the ear again
  const hand = t < 0.13 ? mixed(ear, out, t / 0.13) : t < 0.42 ? mixed(out, heap, smooth((t - 0.2) / 0.22)) : mixed(heap, ear, smooth((t - 0.42) / 0.24)), empty = end || (s.box <= 1 && s.phase === 'ride')
  const rim = (q: number): L3 => p3(q * (BOX.u - 0.02) + x, BOX.rim + 0.02, BOX.seat + 0.2), low = {u: hand.u + x, y: hand.y - 0.05 * s.cock, v: hand.v - 0.06 * s.cock}, duck = s.sheet.st === 'on' && s.w - s.sheet.t < 0.5
  const free = empty && t > 0.42 ? rim(side) : low, laughs = s.w - s.laugh < 1.1
  return {at: p3(x, BOX.floor, BOX.seat), face: -s.turn * (laughs && s.armT > 0.5 ? 0.75 : 0.22), pose: {speed: 0, sit: true, lean: duck ? 0.45 : t < 0.3 ? 0.12 : 0.02, mood: laughs ? 'laugh' : s.run > 2 || end ? 'laugh' : 'smile', grip: 0.85, lookDown: duck ? 0.5 : 0.05, reachR: side > 0 ? free : rim(1), reachL: side > 0 ? rim(-1) : free}}
}
function rider(s: PapersS): ArenaActor & {who: string} {
  const x = weave(s), at = (h: House): number => { const f = s.fly.find(q => q.his && q.house === h.i); return f ? s.w - f.t0 : -9 }, a = at(s.houses[0]!), b = at(s.houses[1]!), up = (k: number, side: Side): L3 | null => (k > 0 && k < 0.5 ? mixed(p3(side * 0.66, 1.5, 0.4), p3(side * 0.42, 1.12, 0.3), smooth((k - 0.2) / 0.3)) : null)
  const l = up(a, -1), r = up(b, 1), low = s.w - s.duck > 0.12 && s.w - s.duck < 0.8 ? Math.sin(((s.w - s.duck - 0.12) / 0.68) * Math.PI) : 0, wince = s.w - s.laugh < 0.7 ? 1 - (s.w - s.laugh) / 0.7 : 0
  return {who: 'kiosk', at: p3(x, 0, 0), face: -x * 0.4, pose: {speed: 0, cycle: {crank: s.crank, push: s.push}, lean: 0.1 + 0.42 * low + 0.08 * wince, lookDown: 0.5 * low + 0.12 * wince, mood: s.phase === 'end' || s.party ? 'laugh' : wince > 0.2 ? 'surprised' : s.sheet.st === 'on' ? 'worried' : 'smile', grip: 0.9, ...(l ? {reachL: l} : {}), ...(r ? {reachR: r} : {})}}
}
/** who is up stands in his own door, off the mat; on a balcony, beside where it falls */
const standsAt = (h: House): L3 => h.spot === 'basket' ? p3(h.side * 2.74, RIDE.loft + 0.03, h.place + 1.2) : p3(h.side * (h.spot === 'step' ? 2.72 : 2.68), h.spot === 'step' ? RIDE.step : RIDE.deck + 0.03, h.place + 0.86)
const DAD_V = RIDE.front - RIDE.stop - 0.36
function dad(s: PapersS): ArenaActor & {who: string} {
  const v = RIDE.front - 0.36 - s.d, t = s.phase === 'end' ? s.pt : -1, k = t < 0 ? 0 : smooth((t - END.stoop) / 0.35) * (1 - smooth((t - END.up + 0.35) / 0.4)), read = smooth((t - END.up + 0.25) / 0.45), open = smooth((t - END.open) / 0.3)
  // down for it with one hand, then both hands on it at his chest; open, they stand a paper's width apart
  const w = lerp(0.12, 0.27, open), y = 1.4 + 0.05 * open, right = mixed(p3(-0.3, 1.0, v - 0.2), p3(-0.16, 0.42, v - 0.42), k), held = mixed(right, p3(-w, y, v - 0.36), read)
  return {who: 'dad', at: p3(0, RIDE.step, v), face: Math.PI, pose: t < 0 ? {speed: 0, mood: 'smile', gesture: s.phase === 'home' && s.pt > 0.4 && s.pt < 2.2 ? 'wave' : null} : {speed: 0, crouch: 0.85 * k, lean: 0.25 * k, lookDown: 0.4 * k + 0.24 * read, mood: 'smile', grip: 0.8, ...(k > 0.02 || read > 0.02 ? {reachR: held} : {}), ...(read > 0.02 ? {reachL: mixed(p3(0.24, 0.95, v - 0.15), p3(w, y, v - 0.36), read)} : {})}}
}
/** how much of a resident's morning has happened: the light first, and then he is there */
const RISEN = 0.35
function cast(s: PapersS): (ArenaActor & {who: string})[] {
  const out = [rider(s)], near = s.houses.filter(h => (h.spot === 'basket' ? true : h.up >= 0 && s.w - h.up > RISEN) && h.place - s.d > -7 && h.place - s.d < 26).sort((a, b) => Math.abs(a.place - s.d - 4) - Math.abs(b.place - s.d - 4)), used = new Set<string>()
  for (const h of near) { if (used.has(h.who) || used.size >= 3) continue; used.add(h.who); const at = standsAt(h), throwing = h.slipped && s.slips.some(q => q.place === h.place && s.w - q.t < 0.4)
    out.push({who: h.who, at: {...at, v: at.v - s.d}, face: h.side * (Math.PI / 2 + 0.45), pose: {speed: 0, mood: s.party || h.got !== 'no' || h.spot === 'basket' ? 'laugh' : 'worried', gesture: throwing ? 'point' : s.party ? 'wave' : null, lookDown: h.spot === 'step' ? 0 : 0.25}}) }
  if (RIDE.front - s.d < 40) out.push(dad(s))
  return out
}
/** the dog of the lane: seen where he already sits, never on his way there */
function dogOf(s: PapersS): PapersScene['dog'] { const at = DOG.find(([p]) => p - s.d > -6 && p - s.d < 26); return at ? {u: at[1] * (at[0] > 130 ? 1.75 : 2.45), v: at[0] - s.d, paper: s.dog.seen && !!houseOf(s, s.dog.of) && at[0] > s.dog.from + 14} : null }
/** how strongly a mat takes the light: from a metre before it to the last moment it still counts */
const flareOf = (s: PapersS, h: House): number => { if (h.got !== 'no' || h.his) return 0; const e = landsAt(s) - placeOf(s, h), ok = okOf(s, h); return e < -1 || e > ok ? 0 : e < 0 ? smooth(1 + e) : 1 - 0.5 * smooth(e / ok) }
const lampOf = (s: PapersS): number => lerp(1, [0.7, 0.45, 0.25][s.lv] ?? 0.25, clamp(s.d / RIDE.brake))
const scene = (s: PapersS): PapersScene => ({k: 'papers', phase: s.phase, pt: s.pt, w: s.w, d: s.d, v: s.v, crank: s.crank, L: leadOf(s.v), lamp: s.phase === 'home' || s.phase === 'end' ? 0 : lampOf(s) * (s.d > RIDE.brake ? clamp((RIDE.stop - s.d) / 4) : 1), box: s.box,
  houses: s.houses.filter(h => h.place - s.d > -12 && h.place - s.d < 46).map(h => ({...h, flare: flareOf(s, h), swing: h.spot === 'basket' && h.got === 'no' ? swing(s.w, s.seed) : 0})), fly: s.fly, lids: s.lids, slips: s.slips, sheet: {...s.sheet, k: s.w - s.sheet.t}, weave: weave(s), dog: dogOf(s),
  side: s.arm, armT: s.armT, bell: s.bell, brakes: s.brakes, lob: s.phase === 'end' ? s.pt : -1, share: openAt(s), best: Math.max(s.was, s.best), party: s.party, loud: loud(s)})
/** behind and above, the lane before them; after a throw it looks a little to that side, so the mat is seen to the end */
export function papersCam(s: PapersS, aspect: number): ArenaCam {
  const tall = aspect < 1, ride = {at: tall ? p3(0, 4.6, -8) : p3(0, 3.5, -6.2), look: p3(0, 0.6, 6), fov: tall ? 58 : 44}
  if (s.phase === 'open' || s.phase === 'ride') {
    const k = s.still || s.phase === 'open' ? 0 : s.armT < 0.25 ? smooth(s.armT / 0.25) : 1 - smooth((s.armT - 0.25) / 0.7), a = s.arm * k * 0.0785, near = smooth((s.d - RIDE.stop + 7) / 7)
    const look = p3(ride.at.u + Math.sin(a) * 14, ride.look.y, ride.at.v + Math.cos(a) * 14), home = {at: tall ? p3(0, 4.1, -4.6) : p3(0, 3.2, -4), look: p3(0, 1, 6)}
    return {at: mixed(ride.at, home.at, near), look: mixed(look, home.look, near), fov: lerp(ride.fov, tall ? 54 : 40, near), rate: 6}
  }
  const t = s.phase === 'end' ? s.pt : 0, near = smooth((t - 0.5) / 0.8) * (1 - smooth((t - END.all + 0.35) / 0.9)), all = smooth((t - END.all + 0.35) / 0.9)
  const home = {at: tall ? p3(0, 4.1, -4.6) : p3(0, 3.2, -4), look: p3(0, 1, 6)}, his = {at: tall ? p3(0.5, 1.9, 1.9) : p3(0.6, 1.9, 1.3), look: p3(0, tall ? 1.1 : 1.22, DAD_V)}, wide = {at: tall ? p3(0, 4.3, -6) : p3(0, 3.6, -5), look: p3(0, 3.5, 6)}
  const a = mixed(mixed(home.at, his.at, near), wide.at, all), b = mixed(mixed(home.look, his.look, near), wide.look, all)
  return {at: a, look: b, fov: lerp(lerp(tall ? 54 : 40, tall ? 46 : 36, near), tall ? 60 : 46, all), rate: 5}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], sfx?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(sfx ? {cue: sfx} : {})})
const entry = (): FilmShot[] => [
  // his face, a paper going out of his hand to a balcony, and he is not even looking; and then the one that does not
  shot(1.3, [p3(-1.5, 1.35, 4.3), p3(0, 1.32, -0.2), 44], [p3(-1.15, 1.5, 3.7), p3(0, 1.36, -0.2), 44]),
  shot(1.4, [p3(-0.9, 2.5, -4.6), p3(0.7, 0.95, 4.4), 54], [p3(-0.2, 3.7, -6.6), p3(0.2, 0.7, 5.4), 57])]
function exit(s: PapersS, _hero: L3, good: boolean): FilmShot[] {
  // the lens stays in the lane (a look from the door would swing through the wall): the whole house over the card first, a paper in every window he earned, and then over their heads to his father on the step. A noisy round gets there sooner, from the other side and stands further back
  const tall = s.aspect < 1, v = RIDE.front - s.d, from = tall ? [p3(0, 4.9, -6.9), p3(0, 0.45, v), 60] as const : [p3(0, 4, -5.8), p3(0, 2.7, v), 46] as const
  if (!good) return [shot(4.5, [...from], tall ? [p3(-0.5, 2.6, 0), p3(0, 1.25, v), 54] : [p3(-0.5, 2.8, -0.4), p3(0, 1.7, v), 44])]
  return [shot(6, [...from], tall ? [p3(0.45, 2.3, 0.9), p3(0, 1.3, v), 50] : [p3(0.5, 2.5, 0.4), p3(0, 1.6, v), 42])]
}

const K = 'story.act3d.papers'
const WORDS: PlugWords = {
  'story.act.before-the-street.title': 'Before the street wakes',
  'story.act.before-the-street.cut.1': 'Six in the morning',
  'story.act.before-the-street.cut.2': 'He never misses',
  'story.act.before-the-street.story.asleep': 'You didn’t wake a soul. The brakes did.',
  'story.act.before-the-street.story.oiled': 'You didn’t wake a soul. And he oiled the brakes.',
  'story.act.before-the-street.story.few': 'The papers got there. So did a few slippers.',
  'story.act.before-the-street.story.up': 'You woke the whole street. They said good morning.',
  'story.act.before-the-street.story.half': 'Half the street reads over the other half’s shoulder.',
  'story.act3d.do.before-the-street': 'Papers on mats. Not a soul awake',
  'story.act3d.how.papers': 'When the light touches a mat, flick.',
  'story.act3d.tap.papers': 'Tap when the light gets there',
  'story.act3d.score.papers': 'dead on, in a row',
  'story.act3d.stat.papers.run': 'Dead on, in a row: {n}. Your best: {best}.',
  'story.act3d.stat.papers.given': 'Papers delivered: {n}',
  [`${K}.goal.ride`]: 'When the light touches a mat, flick', [`${K}.goal.home`]: 'The last one is Dad’s', [`${K}.goal.end`]: 'Who won?',
  [`${K}.hint`]: 'Flick to the side the mat is on. A bin wakes the street.',
  [`${K}.ctl.left`]: 'Left', [`${K}.ctl.right`]: 'Right', [`${K}.ctl.home`]: 'To Dad',
  [`${K}.say.never`]: '“I never missed a balcony.”', [`${K}.say.us`]: '“Wasn’t us.”', [`${K}.say.shh`]: '“SHHH!”', [`${K}.say.morning`]: '“Good morning! Good morning!”',
  [`${K}.say.off`]: '“Who turned off the morning?”', [`${K}.say.straight`]: 'Straight, sir. Straight. Straight!', [`${K}.say.sheet`]: '“I only just washed that!”', [`${K}.say.hire`]: '“Hire the dog.”',
  [`${K}.say.six`]: '“It’s six in the morning!”', [`${K}.say.light`]: '“Throw when the light gets there.”', [`${K}.say.last`]: '“One left. That one’s your father’s.”',
  [`${K}.say.brakes`]: '“Brakes? They’re a bit loud.”', [`${K}.say.oiled`]: '“I oiled them. Listen. Nothing.”', [`${K}.say.won`]: '“Who won?”',
  'story.act3d.call.papers.3': 'Three!', 'story.act3d.call.papers.6': 'Six!', 'story.act3d.call.papers.10': 'Ten!',
  'story.act.cue.papers-flick': 'The light touches it: flick', 'story.act.cue.papers-last': 'Any flick. He’s waiting',
}

export const PAPERS_PLUG = plug<PapersS>({
  id: PAPERS_ID, kind: 'papers', home: 'street', family: 'hands', calm: true, track: 'steps-to-the-terrace', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.trail = []; s.cock = 0; s.keep = null }, again: true, record: PAPERS_BEST,
  guide: ['Ride', 'When the light touches a mat, flick to that side.', 'The bicycle’s light lies on the road. When its edge touches a mat, flick to that side, anywhere on the glass. Too late and it hits a bin, and somebody wakes up.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, keys: ['ArrowLeft', 'a']}, {id: 'right', label: `${K}.ctl.right`, keys: ['ArrowRight', 'd']}, {id: 'home', label: `${K}.ctl.home`, keys: ['ArrowUp', 'ArrowLeft', 'ArrowRight']}],
  shows: (s, id) => (id === 'home' ? s.phase === 'home' : s.phase === 'ride' || s.phase === 'open'),
  press: (s, id, on) => (on ? flick(s, id === 'left' ? -1 : 1, 1.15) : []),
  // the ring on a button is full when the light is on the mat
  value: (s, id) => { if (s.phase !== 'ride' || id === 'home') return null; const h = nextOf(s, id === 'left' ? -1 : 1), e = h ? placeOf(s, h) - landsAt(s) : 9; return e < 6 && e > -1 ? clamp(1 - Math.max(0, e) / 6) : 0 },
  cue: (s, L) => s.phase === 'home' && s.pt > 1.2 ? {line: L('papers-last')} : s.phase === 'ride' && s.first && s.given < 2 ? {line: L('papers-flick'), hot: flareOf(s, nextOf(s) ?? s.houses[0]!) > 0.6} : {line: ''},
  count: () => null,
  stat: s => ({key: `story.act3d.stat.papers.${s.best && !s.assist ? 'run' : 'given'}`, vars: {n: String(s.assist ? s.given : s.best || s.given), best: String(Math.max(s.was, s.best))}}),
  entry, exit,
  // nothing but a street asleep, and then all of it at once
  air: (_s, phase) => ({name: 'amb-park', level: phase === 'result' ? 0.4 : 0.2}),
  mouth: who => (who === 'kiosk' ? 1.95 : who === 'hero' ? 1.2 : 1.95), under: s => s.phase !== 'end',
  def: {
    kind: 'papers', start: o => start(o as StartO), step, input, tap, stars: papersStars,
    result: s => resultOf(papersStars(s), s.phase !== 'end' ? {} : {'act:papers:how': s.given < 6 && s.woken < 4 ? 'half' : howOf(s), [PAPERS_BEST]: s.assist ? s.was : Math.max(s.was, s.best)}),
    words: s => ({goal: `${K}.goal.${s.phase === 'home' ? 'home' : s.phase === 'end' ? 'end' : 'ride'}`, hint: `${K}.hint`}),
    say: s => (s.bark && s.w - s.bark.t < s.bark.s ? {key: s.bark.key, who: s.bark.who} : null),
    meter: s => clamp((s.d - RIDE.his) / (RIDE.stop - RIDE.his)), plane: () => null, scene, hero, cast, cam: papersCam, score: s => s.run, clock: s => 368 + 30 * clamp((s.d - RIDE.from) / (RIDE.stop - RIDE.from)),
  },
})
