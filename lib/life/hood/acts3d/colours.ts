/**
 * LIFE · the acts in the street — HALF THE YARD (`half-the-yard`, the Monday everybody was going to come in colours; court of
 * 28.12.2026). Everybody said so, and he is the only one. He holds his scarf up over a grey yard and somebody looks round at
 * him with a bit of colour in a fist: he leans the scarf to whoever is LOOKING, and that one's comes out too. Nobody answers
 * who was not looked at, and nobody by chance.
 *
 *   gate    (`under`) both scarves in their fists, and up together on Ofir's three
 *   stand   alone with it up, and the whole yard looks
 *   yard    eyes come round one after another, sooner and shorter; each one lit is followed by whoever stands with him
 *   bell    what is up when it rings is the score: a handful, half the yard, or the wall
 *
 * No coat is opened and nothing is at anybody's neck: a scarf is a bunch in a fist, and then it is over two hands. Pure and
 * deterministic; `rush-render/acts/colours.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const COLOURS_ID = 'half-the-yard'
type Spot = {who: string; u: number; v: number; /** which way he stands while he looks at nobody */ face: number; shy?: true; /** those who stand with him (FOLK) */ with: readonly number[]}
/** who may be asked: Ofir first, and the one alone at the wall last */
export const KIDS: readonly Spot[] = [
  {who: 'mate', u: -0.63, v: 1.3, face: 0.35, with: []},
  {who: 'boy:0', u: 0.85, v: 2.1, face: -0.9, with: [0, 1]},
  {who: 'girl:0', u: -0.3, v: 3.0, face: 0.7, with: [2, 3]},
  {who: 'boy:1', u: 0.6, v: 3.8, face: 0.5, with: [4, 5]},
  {who: 'girl:1', u: -0.96, v: 5.0, face: -0.5, with: [6, 7]},
  {who: 'boy:2', u: 1.18, v: 5.4, face: 0.8, with: [8]},
  {who: 'boy:3', u: 0.05, v: 7.2, face: 0.15, shy: true, with: [9, 10, 11]},
]
/** and the rest of the class, who go with somebody */
export const FOLK: readonly {u: number; v: number; face: number}[] = [
  {u: 1.32, v: 2.9, face: 0.9}, {u: 1.3, v: 3.5, face: 2.0}, {u: -1.34, v: 3.6, face: -0.9}, {u: -1.24, v: 4.2, face: -2.1}, {u: -0.05, v: 4.6, face: -0.9}, {u: 1.31, v: 4.4, face: 1.4}, {u: -1.38, v: 5.4, face: -0.8}, {u: -0.27, v: 5.9, face: 0.9}, {u: 1.93, v: 6.1, face: 1.1}, {u: -0.98, v: 7.0, face: 0.1}, {u: 0.94, v: 6.9, face: -0.1}, {u: 1.74, v: 7.2, face: 0.2},
]
/** everybody there is, himself among them */
export const ALL = 1 + KIDS.length + FOLK.length, HALF = 10
export const YARD = {/** alone, with it up */ stand: 2.6, /** when the bell rings (the two who began together are half way there), and how long before it the first one is heard */ bell: {open: 26, under: 22}, warn: 6, end: 2.4, /** a scarf on whoever looks for this long and his comes out; the shy one takes twice as long */ take: 0.5, look: [2.4, 1.05], gap: [1.3, 0.8], /** the one at the wall only peeps, and what he saw he remembers */ peep: 0.85, /** a head begins to turn; whoever is waved at before his eyes are there thinks better of it */ tell: 0.7, eager: 0.24, cool: 1.9, near: 0.6, /** a scarf that only goes by is shown to nobody: how fast (metres a second over the yard) is still held to somebody */ steady: 0.5, /** a call to nobody, by the button: it is not heard again for so long */ lock: 1.5,
  /** whoever is leaned at while he looks away turns further from it */ press: 0.95, sulk: 1.6, beat: 0.82, count: 3, slack: 0.36, wait: 8, follow: [0.55, 1.05, 1.5], shyAfter: 4, wallV: 8.1, plane: 3.4} as const
type Kid = {/** when his came out, or −1 */ lit: number; /** 0 his back, 1 his eyes */ look: number; /** he looks until then (0: he does not) */ until: number; from: number; cool: number; /** how much of the scarf he has seen */ got: number; pressed: number; missed: number}
type Phase = 'gate' | 'stand' | 'yard' | 'bell' | 'end'
export type ColoursS = Act3dState & {kind: 'colours'; v: 'open' | 'under'; aspect: number; phase: Phase; pt: number; w: number; still: boolean; kids: Kid[]; folk: number[]
  down: boolean; aim: L3; lean: {u: number; v: number}; up: number; on: number; held: number; touched: boolean; next: number; last: number; order: number[]; /** together on three, before it, or after */ three: 'none' | 'early' | 'with' | 'late'; auto: number; bell: number; hinted: number; /** where the finger was, and how fast it goes */ was: L3; fast: number; /** by the button: whom he leans it to, and until when he is not heard */ call: number; lock: number}
export type ColoursScene = {k: 'colours'; phase: Phase; pt: number; w: number; up: number; kids: readonly {who: string; at: L3; face: number; look: number; lit: number; got: number; fist: number}[]; folk: readonly {at: L3; face: number; lit: number}[]; on: number; bell: number; still: boolean; done: boolean}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
/** the way from one to another, the way `face` is counted (0 is +v, positive turns toward −u) */
const toward = (a: {u: number; v: number}, b: {u: number; v: number}) => Math.atan2(-(b.u - a.u), b.v - a.v)
const turned = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
/** himself, once he has lifted it */
const mine = (s: Pick<ColoursS, 'held'>) => (s.held > 0.2 ? 1 : 0)
export const upOf = (s: Pick<ColoursS, 'kids' | 'folk' | 'w' | 'held'>): number => mine(s) + s.kids.filter(k => k.lit >= 0).length + s.folk.filter(t => t >= 0 && t <= s.w).length
/** (whoever is about to follow is counted: the bell cuts nobody off) */
const allOf = (s: ColoursS): number => mine(s) + s.kids.filter(k => k.lit >= 0).length + s.folk.filter(t => t >= 0).length
const asked = (s: ColoursS) => s.kids.slice(1).filter(k => k.lit >= 0).length

type StartO = {act: ColoursS['act']; seed: number; level: number; v?: string; still?: boolean}
export function start(o: StartO): ColoursS {
  const r = seeded(o.seed), v = o.v === 'under' ? 'under' : 'open', order = [1, 2, 3, 4, 5]
  for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!] }
  // (the first to look is one of the two who stand nearest)
  { const n = order.findIndex(i => i < 3); [order[0], order[n]] = [order[n]!, order[0]!] }
  return {act: o.act, kind: 'colours', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: Math.floor(r() * 1e6), v, aspect: 0.46, phase: v === 'under' ? 'gate' : 'stand', pt: 0, w: 0, still: !!o.still,
    kids: KIDS.map(() => ({lit: -1, look: 0, until: 0, from: 0, cool: 0, got: 0, pressed: 0, missed: 0})), folk: FOLK.map(() => -1), down: false, aim: p3(0, 1, YARD.plane), lean: {u: 0, v: 1}, up: 0, on: -1, held: 0, touched: false, next: 0, last: 0, order, three: 'none', auto: 0, bell: 0, hinted: 0, was: p3(0, 1, YARD.plane), fast: 0, call: -1, lock: 0}
}

/* ─── the lens, and what is under a finger ─── */
/** behind him and over his scarf: the yard goes up the glass, so nobody stands behind anybody */
export function coloursCam(aspect: number): ArenaCam {
  return aspect < 1 ? {at: p3(0.05, 3.15, -3.0), look: p3(0.05, 0.78, 3.0), fov: 52, rate: 9} : {at: p3(0.25, 2.75, -2.9), look: p3(0.1, 0.8, 3.2), fov: 36, rate: 9}
}
/** a point of the yard as it lies on the glass (where the ray through it meets the plane the finger is read on) */
const onGlass = (s: Pick<ColoursS, 'aspect'>, q: L3): {u: number; y: number} => { const c = coloursCam(s.aspect).at, k = (YARD.plane - c.v) / (q.v - c.v); return {u: lerp(c.u, q.u, k), y: lerp(c.y, q.y, k)} }
export const chestOf = (i: number): L3 => p3(KIDS[i]!.u, 1.02, KIDS[i]!.v)
/** whoever his scarf is leaned to: somebody who looks is found from further off than somebody who does not */
function under(s: ColoursS): number {
  let best = -1, d = 1e9
  s.kids.forEach((k, i) => { if (k.lit >= 0) return; const g = onGlass(s, chestOf(i)), far = Math.hypot(g.u - s.aim.u, (g.y - s.aim.y) * 0.8), looks = k.until > 0 && s.w >= k.from, r = YARD.near; const x = far - (looks ? 0.22 : 0); if (far < r && x < d) { d = x; best = i } })
  return best
}
function input(s: ColoursS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  const ev: ActCue[] = []; if (i.aim) s.aim = i.aim
  if (i.k === 'down') { s.auto = 0; s.call = -1; if (!s.down) ev.push('flap'); s.down = true; s.touched = true; three(s) } else if (i.k === 'up') s.down = false
  return ev
}
/** the third beat: the moment the two of them agreed on */
const THREE = 0.5 + YARD.beat * (YARD.count - 1)
/** (`under`) he went up with Ofir's three, before it or after it */
function three(s: ColoursS): void { if (s.phase !== 'gate' || s.three !== 'none') return; const d = s.pt - THREE; s.three = d < -YARD.slack ? 'early' : d <= YARD.slack ? 'with' : 'late' }
/** the way without drawing: he holds it up and leans it himself, a moment after somebody has looked */
function tap(s: ColoursS): ActCue[] { if (s.done || s.auto || s.down || s.phase === 'bell' || s.phase === 'end') return []; s.assist = true; s.auto = 1e-6; s.touched = true; s.down = true; three(s); return ['flap'] }
/** by the buttons he plays the same game: one lifts it, the other leans it to whoever looks now. Called to nobody it is not heard for a while, and a head that was coming round goes back */
function lift(s: ColoursS): ActCue[] { if (s.done || s.down || s.phase === 'bell' || s.phase === 'end') return []; s.auto = 1e-6; s.call = -1; s.touched = true; s.down = true; three(s); return ['flap'] }
function leanTo(s: ColoursS): ActCue[] {
  if (!s.auto || s.phase !== 'yard') return []
  let i = -1; s.kids.forEach((k, j) => { if (k.lit < 0 && k.until > 0 && s.w >= k.from && (i < 0 || k.from < s.kids[i]!.from)) i = j })
  if (i < 0 || s.w < s.lock) { s.lock = s.w + YARD.lock; s.hinted = s.w; s.call = -1; s.kids.forEach(k => { if (k.lit < 0 && k.until > 0 && s.w < k.from) turnsBack(s, k) }); return ['tick'] }
  s.call = i; return ['flap']
}
const turnsBack = (s: ColoursS, k: Kid) => { k.until = 0; k.pressed = 0; k.cool = s.w + 1.3; s.next = Math.max(s.next, s.w + 0.35); s.hinted = s.w }
function byItself(s: ColoursS, dt: number): void {
  if (!s.auto) return; s.auto += dt; s.down = true
  if (s.call >= 0 && (s.kids[s.call]!.lit >= 0 || !s.kids[s.call]!.until)) s.call = -1
  const i = s.assist ? s.kids.findIndex(k => k.lit < 0 && k.until > 0 && s.w - k.from > 0.5) : s.call, g = i >= 0 ? onGlass(s, chestOf(i)) : {u: 0, y: 1.9}, k = Math.min(1, dt * 7); s.aim = p3(lerp(s.aim.u, g.u, k), lerp(s.aim.y, g.y, k), YARD.plane)
}

/* ─── the yard ─── */
function to(s: ColoursS, phase: Phase): void { s.phase = phase; s.pt = 0 }
function looks(s: ColoursS, i: number, more = 0): void { const k = s.kids[i]!, n = asked(s), span = lerp(YARD.look[0], YARD.look[1], clamp(n / 5)) * (1 - 0.06 * s.lv) + 0.25 * Math.min(3, k.missed) + (s.three === 'with' && n < 2 ? 0.5 : 0); const tell = KIDS[i]!.shy || !i ? 0 : YARD.tell; k.from = s.w + tell; k.until = k.from + (KIDS[i]!.shy ? YARD.peep + 0.3 + 0.15 * Math.min(4, k.missed) : Math.max(1.05, span + more)); if (!KIDS[i]!.shy) k.got = 0; k.pressed = 0; s.last = i }
function lights(s: ColoursS, i: number, ev: ActCue[]): void {
  const k = s.kids[i]!, spot = KIDS[i]!; k.lit = s.w; k.until = 0; k.got = 1; k.look = 1; s.on = -1
  // whoever stands with him was only waiting for him; the one alone at the wall takes everybody who still is not sure
  spot.with.forEach((f, n) => { if (s.folk[f]! < 0) s.folk[f] = s.w + YARD.follow[n]! })
  if (spot.shy) { let n = 3; s.folk.forEach((t, f) => { if (t < 0) s.folk[f] = s.w + 0.45 * n++ }) }
  ev.push(`note-${Math.min(8, asked(s) + 1)}` as ActCue, 'crowd-murmur'); s.next = s.w + lerp(YARD.gap[0], YARD.gap[1], clamp(asked(s) / 5))
}
/** the next pair of eyes: whoever has been left longest, and not the one who has only just turned away */
function director(s: ColoursS): void {
  const n = asked(s), at = s.kids.filter(k => k.lit < 0 && k.until > 0).length, most = n >= 3 || (s.v === 'under' && n >= 1) ? 2 : 1
  if (s.w < s.next || at >= most) return
  const shy = KIDS.findIndex(k => k.shy), free = (i: number) => s.kids[i]!.lit < 0 && !s.kids[i]!.until && s.w >= s.kids[i]!.cool, ready = n >= YARD.shyAfter && free(shy) && s.last !== shy
  const i = ready && (s.kids[shy]!.missed < 3 || s.order.every(j => s.kids[j]!.lit >= 0) || s.w > s.kids[shy]!.cool + 3) ? shy : s.order.find(j => free(j) && (j !== s.last || s.order.filter(x => s.kids[x]!.lit < 0).length === 1)) ?? (n >= YARD.shyAfter && free(shy) ? shy : -1)
  if (i < 0) return
  s.order = [...s.order.filter(j => j !== i), ...(i === shy ? [] : [i])]; looks(s, i); s.next = s.w + 0.9
}
function step(s: ColoursS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.w += dt; s.pt += dt; byItself(s, dt)
  s.fast = lerp(s.fast, Math.hypot(s.aim.u - s.was.u, s.aim.y - s.was.y) / dt, Math.min(1, dt * 9)); s.was = s.aim
  const over = s.phase === 'bell' || s.phase === 'end'
  // (Ofir lifts it with him, and a hand that never came is not waited for for ever)
  const high = s.down || (over && s.held > 0.2); s.up = near(s.up, high ? 1 : 0, dt * (high ? 4.6 : 2.6)); if (s.down) s.held += dt
  if (s.phase === 'gate') {
    const at = THREE, b = Math.floor((s.pt - 0.5) / YARD.beat + 1e-6), was = Math.floor((s.pt - dt - 0.5) / YARD.beat + 1e-6); if (b !== was && b >= 0 && b < YARD.count) ev.push(b === YARD.count - 1 ? 'flap' : 'clap')
    const his = s.pt >= at - 0.1 || s.three === 'early'; if (his && s.kids[0]!.lit < 0) s.kids[0]!.lit = s.w
    if ((s.three !== 'none' && s.pt > at + 0.5) || s.pt > at + 4) { to(s, 'stand'); ev.push('crowd-hush') }
  } else if (s.phase === 'stand') {
    // the brave part: it only counts while it is up. If nobody lifts it Ofir looks round all the same
    if (s.held > 0.2 && s.held - dt <= 0.2 && s.v === 'open') ev.push('crowd-hush')
    if ((s.v === 'under' ? s.pt > 1.5 : s.held > YARD.stand) || s.pt > YARD.wait) { to(s, 'yard'); s.next = s.w + 0.4; if (s.kids[0]!.lit < 0) { looks(s, 0, 6); s.next = s.w + 1e3 } }
  } else if (s.phase === 'yard') {
    // (the clock is the yard's own: it begins when Ofir's is up, and at the latest after eight seconds)
    if (s.kids[0]!.lit < 0 && s.pt > 7.5) { s.kids[0]!.lit = s.w; s.next = s.w + 0.5 }
    if (s.kids[0]!.lit >= 0) { s.bell += dt; director(s) }
    const rings = YARD.bell[s.v], first = rings - YARD.warn; if (s.bell > first && s.bell - dt <= first) ev.push('bell')
    if (s.bell > rings || s.kids.every(k => k.lit >= 0)) { to(s, 'bell'); for (const k of s.kids) k.until = 0 }
  } else if (s.phase === 'bell') { const all = s.kids.every(k => k.lit >= 0), at = all ? 2.6 : 0.3; if (s.pt > at && s.pt - dt <= at) ev.push('school-bell'); if (s.pt > at + YARD.end) { to(s, 'end'); s.done = true } }
  // his scarf, and whoever it is on
  const on = s.up > 0.6 && !over && s.phase === 'yard' ? under(s) : -1; s.on = on
  { const q = on >= 0 ? KIDS[on]! : s.down && !over ? {u: s.aim.u * 1.3, v: 4} : {u: 0, v: 4}, L = Math.hypot(q.u, q.v), k = Math.min(1, dt * 7); s.lean = {u: lerp(s.lean.u, q.u / L, k), v: lerp(s.lean.v, q.v / L, k)} }
  s.kids.forEach((k, i) => {
    if (k.lit >= 0) { k.look = near(k.look, 1, dt * 4); return }
    const stare = (s.phase === 'stand' && (s.held > 0.3 || s.v === 'under') && s.up > 0.4) || over, sees = k.until > 0 && s.w >= k.from, turns = k.until > 0 && !sees
    if (sees && i === on) { k.got += (dt * clamp(1.6 - s.fast / YARD.steady)) / (YARD.take * (KIDS[i]!.shy ? 2 : 1) * (1 - 0.08 * Math.min(3, k.missed))); if (!KIDS[i]!.shy) k.until = Math.max(k.until, s.w + 0.35); if (k.got >= 1 && k.look > 0.8) { lights(s, i, ev); return } } else if (sees && !KIDS[i]!.shy) k.got = Math.max(0, k.got - dt * 2.4)
    if (sees && s.w > k.until) { k.until = 0; k.missed++; if (!KIDS[i]!.shy) k.got = 0; k.cool = s.w + (KIDS[i]!.shy ? 1.1 : YARD.cool); s.next = Math.max(s.next, s.w + 0.25) }
    if (turns && i === on) { k.pressed += dt; if (k.pressed > YARD.eager) turnsBack(s, k) }
    else if (!sees && i === on && !KIDS[i]!.shy) { k.pressed += dt; if (k.pressed > YARD.press) { k.cool = Math.max(k.cool, s.w + YARD.sulk); if (!s.hinted) s.hinted = s.w } } else if (!sees) k.pressed = Math.max(0, k.pressed - dt)
    k.look = near(k.look, sees ? 1 : k.until > 0 ? 0.34 : stare ? 0.82 : 0, dt * (sees ? 3.6 : 2.4))
  })
  return ev
}
/** (a boy who never lifted his was not one of them; and a whole yard is a whole yard) */
export const howMany = (s: ColoursS): 'none' | 'few' | 'half' | 'wall' => { const n = allOf(s); return !mine(s) ? 'none' : n >= ALL ? 'wall' : n >= HALF ? 'half' : 'few' }
export const coloursStars = (s: ColoursS): Stars => capped(s, (s.phase !== 'end' ? 0 : {none: 0, few: 1, half: 2, wall: 3}[howMany(s)]) as Stars)

/* ─── the picture ─── */
const H = 1.36 // (nine years old; whoever is taller lifts it as far as his own arms go, project.ts)
/** his two hands: a bunch at the chest, and then over his head, leaned the way he leans it. `face` is his own */
const hands = (at: {u: number; v: number}, face: number, up: number, lean: number, sway = 0): {r: L3; l: L3} => {
  const f = {u: -Math.sin(face), v: Math.cos(face)}, side = {u: f.v, v: -f.u}, wide = lerp(0.055, 0.27, up), y = lerp(H * 0.73, H * 1.17, up), out = lerp(0.24, 0.1 + 0.16 * lean, up)
  const c = p3(at.u + f.u * out + side.u * sway, y - 0.05 * lean, at.v + f.v * out + side.v * sway); return {r: p3(c.u + side.u * wide, c.y, c.v + side.v * wide), l: p3(c.u - side.u * wide, c.y, c.v - side.v * wide)}
}
const held = (at: {u: number; v: number}, face: number, up: number, lean: number, sway: number): Pick<ArenaPose, 'reachR' | 'reachL' | 'grip'> => { const q = hands(at, face, up, lean, sway); return {reachR: q.r, reachL: q.l, grip: 1} }
/** the bell has rung: he and Ofir have turned round to whoever looks, and the yard is behind them */
const last = (s: ColoursS) => s.phase === 'end'
function hero(s: ColoursS, film = false): ArenaActor {
  const end = last(s), face = end ? Math.PI - 0.12 : toward({u: 0, v: 0}, s.lean) * 0.75, n = howMany(s), up = film && !end ? 0 : smooth(s.up), lone = s.phase === 'stand' && s.v === 'open'
  return {at: p3(0, 0, 0), face, pose: {speed: 0, joy: end || s.phase === 'bell' ? 0.8 : 0.3, mood: end ? (n === 'none' ? 'worried' : n === 'few' ? 'proud' : 'laugh') : lone || (film && !end) ? 'worried' : asked(s) ? 'smile' : 'neutral', lookDown: film && !end ? 0.1 : 0, ...held({u: 0, v: 0}, face, up, end ? 0 : 1, s.still || end ? 0 : 0.03 * Math.sin(s.w * 2.1))}}
}
/** which way somebody stands now: his back to him, round to him, and at the end round to whoever looks */
const faceOf = (s: ColoursS, i: number): number => { const q = KIDS[i]!, me = toward(q, {u: 0, v: 0}), k = s.kids[i]!, off = s.kids[i]!.pressed > 0.2 ? 0.5 * clamp(k.pressed) * Math.sign(q.face || 1) : 0; return i ? turned(q.face + off, me, smooth(k.look)) : turned(q.face, me, smooth(k.look) * (s.phase === 'gate' || s.v === 'under' ? 0.35 : 0.8)) }
function cast(s: ColoursS): (ArenaActor & {who: string})[] {
  const end = last(s)
  return KIDS.map((q, i) => {
    const k = s.kids[i]!, lit = k.lit >= 0 ? smooth((s.w - k.lit) / 0.4) : 0, sway = s.still ? 0 : 0.035 * Math.sin(s.w * 2.4 + i * 1.7), fist = i === 0 && s.phase === 'gate' ? 1 : fistOf(k)
    if (end && !i) { const at = {u: -0.86, v: 0.12}, face = Math.PI + 0.2; return {who: q.who, at: p3(at.u, 0, at.v), face, pose: {speed: 0, mood: 'laugh' as const, joy: 1, ...held(at, face, 1, 0, 0)}} }
    const face = end ? Math.PI + (q.u > 0 ? -0.1 : 0.1) : faceOf(s, i), nod = i === 0 && s.phase === 'gate' ? Math.max(0, Math.sin(((s.pt - 0.5) / YARD.beat) * Math.PI * 2)) * (s.pt > 0.5 && s.pt < 0.5 + YARD.beat * YARD.count ? 1 : 0) : 0
    const hold = lit > 0.02 ? held(q, face, lit, 0.2, sway) : fist > 0.05 ? held(q, face, 0, 0, 0) : {}
    return {who: q.who, at: p3(q.u, 0, q.v), face, pose: {speed: 0, mood: lit > 0.4 ? 'smile' as const : k.until ? (q.shy ? 'worried' as const : 'surprised' as const) : 'neutral' as const, joy: lit ? 0.8 : 0.2, ...(nod ? {lookDown: 0.35 * nod} : {}), ...hold}}
  })
}
const fistOf = (k: Kid) => (k.lit >= 0 ? 1 : k.until > 0 ? smooth((k.look - 0.35) / 0.5) : 0)
const scene = (s: ColoursS): ColoursScene => ({k: 'colours', phase: s.phase, pt: s.pt, w: s.w, up: smooth(s.up), on: s.on, bell: s.bell, still: s.still, done: s.done,
  kids: s.kids.map((k, i) => ({who: KIDS[i]!.who, at: p3(KIDS[i]!.u, 0, KIDS[i]!.v), face: faceOf(s, i), look: k.until > 0 && s.w >= k.from ? k.look : 0, lit: k.lit >= 0 ? smooth((s.w - k.lit) / 0.4) : 0, got: k.got, fist: i === 0 && s.phase === 'gate' ? 1 : fistOf(k)})),
  folk: FOLK.map((q, i) => { const t = s.folk[i]!, lit = t >= 0 ? clamp((s.w - t) / 0.35) : 0, stare = s.phase === 'stand' && s.up > 0.4 ? 0.8 * smooth(s.pt / 0.8) : 0; return {at: p3(q.u, 0, q.v), face: turned(q.face, toward(q, {u: 0, v: 0}), smooth(Math.max(lit, stare))), lit} })})

const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: ColoursS): FilmShot[] {
  const c = coloursCam(s.aspect), tall = s.aspect < 1
  return [
    // a grey yard on a Monday morning, from above, and everybody has his back to us
    shot(1.9, [p3(-1.9, 2.5, -2.4), p3(0.1, 0.9, 4.4), tall ? 58 : 40], [p3(-1.5, 2.2, -1.9), p3(0.1, 0.95, 4.4), tall ? 56 : 38], 'step'),
    // him, and the one thing in it that has a colour, in his two fists
    shot(1.7, [p3(0.42, 1.18, 1.9), p3(0, 1.06, 0), tall ? 36 : 24], [p3(0.3, 1.14, 1.6), p3(0, 1.06, 0), tall ? 35 : 23]),
    // and back over his shoulder to all of them
    shot(1.9, [p3(0.35, 1.55, -1.5), p3(0.05, 1.05, 3), 44], [c.at, c.look, c.fov], 'crowd-murmur'),
  ]
}
function exit(s: ColoursS, _hero: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1
  // half the yard: the two of them from the front, and then how many there are behind them. A handful: close, two boys with their arms up
  return good ? [shot(6, [p3(-0.43, 1.35, -2.4), p3(-0.43, 1.2, 0.4), tall ? 48 : 32], [p3(-0.43, 2.0, -3.7), p3(-0.4, 1.05, 1.6), tall ? 51 : 36])]
    : [shot(6, [p3(0.35, 1.3, -3.0), p3(-0.36, 1.12, 0.1), tall ? 45 : 28], [p3(0.1, 1.28, -2.5), p3(-0.38, 1.16, 0.1), tall ? 44 : 27])]
}

const K = 'story.act3d.colours'
const WORDS: PlugWords = {
  'story.act.half-the-yard.title': 'Half the yard',
  'story.act.half-the-yard.cut.1': 'Monday. Everyone, he said',
  'story.act.half-the-yard.cut.2': 'You brought yours',
  'story.act.half-the-yard.cut.3': 'So where is everyone?',
  'story.act.half-the-yard.story.none': 'He held his up alone. Yours stayed in your fists.',
  'story.act.half-the-yard.story.few': 'A handful of you. By next Monday nobody will ask who started it.',
  'story.act.half-the-yard.story.half': 'They all had one in a fist. Somebody had to go first.',
  'story.act.half-the-yard.story.wall': 'Even the one who stands alone at the wall. The whole yard, one colour.',
  'story.act3d.do.half-the-yard': 'Hold it up. Lean it to whoever looks',
  'story.act3d.how.colours': 'Hold to lift your scarf. Slide it to whoever looks at you.',
  'story.act3d.tap.colours': 'Hold it up for me',
  'story.act3d.score.colours': 'in colours',
  'story.act3d.stat.colours.up': 'Scarves in the yard: {n} of {of}',
  [`${K}.goal.three`]: 'Together, on three', [`${K}.goal.stand`]: 'Hold it up', [`${K}.goal.look`]: 'Find who’s looking at you', [`${K}.goal.bell`]: 'Look at them',
  [`${K}.hint`]: 'Whoever looks round at you has one too.',
  [`${K}.ctl.up`]: 'Hold it up', [`${K}.ctl.to`]: 'Lean it to them',
  'story.act.cue.col-three': 'On three, together', 'story.act.cue.col-hold': 'Hold: your scarf goes up', 'story.act.cue.col-with': 'Together!', 'story.act.cue.col-early': 'You first, and he’s right behind', 'story.act.cue.col-late': 'He went. Yours comes after', 'story.act.cue.col-stay': 'Keep it up', 'story.act.cue.col-look': 'Lean it to whoever looks', 'story.act.cue.col-wait': 'Wait till they look at you',
}
const goal = (s: ColoursS): string => (s.phase === 'gate' ? 'three' : s.phase === 'stand' ? 'stand' : s.phase === 'yard' ? 'look' : 'bell')

export const COLOURS_PLUG = plug<ColoursS>({
  id: COLOURS_ID, kind: 'colours', home: 'street', family: 'hands', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.auto = 0; s.call = -1 }, again: true,
  guide: ['Hold it up', 'Hold to lift your scarf. Slide it to whoever looks at you.', 'Everybody has one in a fist and nobody wants to be first. Hold your scarf up, wait for a pair of eyes, and lean it to them. Too soon, and they turn their back again.'],
  controls: [{id: 'up', label: `${K}.ctl.up`, keys: [' ', 'Enter']}, {id: 'to', label: `${K}.ctl.to`, keys: [' ', 'Enter']}],
  shows: (s, id) => id === 'to' ? s.auto > 0 && !s.assist && s.phase === 'yard' : !s.down && (s.phase === 'stand' || s.phase === 'yard' || (s.phase === 'gate' && s.pt > 0.4)),
  press: (s, id, on) => (!on ? [] : id === 'to' ? leanTo(s) : lift(s)),
  cue: (s, L) => s.phase === 'gate' ? {line: s.three === 'none' ? L('col-three') : ''} : s.phase === 'stand' ? {line: s.v === 'under' && s.three !== 'none' && s.pt < 1.3 ? L(`col-${s.three}`) : s.down ? (s.v === 'open' ? L('col-stay') : '') : L('col-hold')}
    : s.phase !== 'yard' ? {line: ''} : !s.down ? {line: L('col-hold')} : s.hinted && s.w - s.hinted < 2.4 ? {line: L('col-wait')} : asked(s) < 1 && s.kids.some(k => k.until > 0 && s.w >= k.from) ? {line: L('col-look')} : {line: ''},
  count: () => null,
  stat: s => ({key: 'story.act3d.stat.colours.up', vars: {n: String(allOf(s)), of: String(ALL)}}),
  entry, exit,
  // (a yard that goes quiet when he lifts it: nothing plays under that)
  air: () => null,
  mouth: () => 1.72,
  def: {
    kind: 'colours', start, step, input, tap, stars: coloursStars,
    result: s => resultOf(coloursStars(s), s.phase !== 'end' ? {} : {'act:colours:lit': howMany(s)}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}),
    meter: s => clamp(s.bell / YARD.bell[s.v]), plane: () => ({n: p3(0, 0, 1), d: YARD.plane}), scene, hero, cast, cam: s => coloursCam(s.aspect), score: s => allOf(s), clock: () => 7 * 60 + 40,
  },
})
