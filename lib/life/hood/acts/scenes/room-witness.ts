/**
 * LIFE · the hood — WHO WAS IN THE ROOM (who-was-there, `room`): the tin is a third short, and five friends say where they
 * stood last night. One room, one evening: he takes them one by one and stands them where each of them says he was, until
 * the whole room is full of people and one place, by the drawer, is empty. Nobody stood there. So nobody came in by the
 * door: the window.
 *
 *   PLAY   lift a friend, hear his line, put him there. Then touch what does not fit.
 *   ENDS   he saw the window by himself; he looked at a friend first, and everybody saw him look; nobody saw it.
 *          (`act:who-was-there:room`, and `:slips`, the times he pointed at the wrong thing)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {COATS, foot, place} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, texture, TAU, vignette, wood, type G} from './paint'
import {sprite, type SpriteId} from './sprites'

type Out = 'window' | 'accused' | 'unseen'
type Friend = {who: SpriteId; coat: number; spot: number; p: Pt; in: boolean; back: boolean}
export type Room = Played<'who-was-there', 'room', Out> & {phase: 'place' | 'look'; pt: number; friends: Friend[]; held: number | null; cur: number; slips: number; looked: boolean; seen: boolean}
/** where somebody can have stood (door, cupboard, the front of the table, the chair, under the lamp), and the place that stayed empty */
export const ROOM = {spots: [{x: 0.15, y: 0.5}, {x: 0.36, y: 0.47}, {x: 0.47, y: 0.7}, {x: 0.17, y: 0.71}, {x: 0.86, y: 0.7}], names: ['door', 'cupboard', 'table', 'chair', 'lamp'], gap: {x: 0.67, y: 0.52}, door: {x: 0.14, y: 0.27}, window: {x: 0.82, y: 0.2}, r: 0.125, benchY: 0.95, limitS: 75, breath: 2.8} as const
const TALL = 1.35, BODIES: readonly SpriteId[] = ['w-teen1', 'w-mum1', 'b-teen0', 'w-man1', 'w-girl1']
const bench = (k: number): Pt => ({x: 0.13 + k * 0.185, y: ROOM.benchY})
const next = (s: Room): number => s.friends.findIndex(f => !f.in)

function put(s: Room, k: number, p: Pt): ActCue[] {
  const f = s.friends[k]!, at = ROOM.spots.findIndex(q => apart(q, p, TALL) <= ROOM.r)
  s.held = null
  if (at < 0) { f.back = true; return [] }
  if (at !== f.spot) { f.back = true; s.slips++; bark(s, 'no'); return ['bounce'] }
  f.in = true; f.p = {...ROOM.spots[at]!}
  if (next(s) >= 0) return ['step', 'sticker']
  // all five stand, and one place is empty. Somebody says it was only a mistake in the counting, a little too fast
  s.phase = 'look'; s.pt = 0; s.cur = 0; bark(s, 'fast'); return ['step', 'reveal']
}
function point(s: Room, p: Pt): ActCue[] {
  if (apart(p, ROOM.window, TALL) < 0.17) { end(s, s.looked ? 'accused' : 'window'); bark(s, 'window'); return ['door', 'objective'] }
  if (apart(p, ROOM.gap, TALL) < 0.11) { s.seen = true; bark(s, 'empty'); return ['page'] }
  if (apart(p, ROOM.door, TALL) < 0.17) { s.slips++; s.seen = true; bark(s, 'door'); return ['bounce'] }
  if (s.friends.some(f => apart(p, {x: f.p.x, y: f.p.y - 0.12}, TALL) < 0.13)) { s.looked = true; s.slips++; bark(s, 'friend'); return ['gauge-down'] }
  return ['tick']
}
/** what a keyboard points at in the second half: the door, the empty place, the window */
const THINGS = [ROOM.door, ROOM.gap, ROOM.window]

registerVariant<Room>({
  id: 'who-was-there', v: 'room',
  start: o => {
    const r = seeded(o.seed), mix5 = () => { const a = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
    const spots = mix5(), who = mix5()
    return {...fresh('who-was-there', 'room', o.level), phase: 'place', pt: 0, friends: spots.map((spot, k) => ({who: BODIES[who[k]!]!, coat: who[k]!, spot, p: bench(k), in: false, back: false})), held: null, cur: 0, slips: 0, looked: false, seen: false}
  },
  step: (s, dt) => {
    if (over(s, dt, ROOM.breath)) return []
    s.pt += dt
    s.friends.forEach((f, k) => { if (f.back) { toward(f.p, bench(k), Math.min(1, dt * 9)); if (apart(f.p, bench(k)) < 0.01) { f.p = bench(k); f.back = false } } })
    // the curtain moves by itself when he does not see it
    if (s.phase === 'look' && s.pt > 9 && !s.seen) { s.seen = true; bark(s, 'curtain'); return ['page'] }
    if (s.t >= ROOM.limitS) { end(s, 'unseen'); bark(s, 'late'); return ['crowd-murmur'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (s.phase === 'look') return i.k === 'down' && s.pt > 0.5 ? point(s, i.p) : []
    if (i.k === 'down') {
      const near = s.friends.map((f, k) => ({f, k, d: apart(i.p, {x: f.p.x, y: f.p.y - 0.07}, TALL)})).filter(q => !q.f.in).sort((a, b) => a.d - b.d)[0]
      if (!near || near.d > 0.13) return []
      s.held = near.k; near.f.back = false; bark(s, `at.${ROOM.names[near.f.spot]!}`); return ['step']
    }
    if (s.held === null) return []
    const f = s.friends[s.held]!; f.p = {x: i.p.x, y: i.p.y + 0.04}
    return i.k === 'up' ? put(s, s.held, f.p) : []
  },
  tap: s => {
    if (s.out) return []
    if (s.phase === 'look') return s.pt < 0.6 ? [] : s.seen ? point(s, ROOM.window) : point(s, ROOM.gap)
    const k = next(s); return put(s, k, ROOM.spots[s.friends[k]!.spot]!)
  },
  cancel: s => { if (s.held !== null) { s.friends[s.held]!.back = true; s.held = null } },
  keys: [{id: 'left', keys: ['ArrowLeft', 'a']}, {id: 'right', keys: ['ArrowRight', 'd']}, {id: 'put', keys: ['Enter', ' ']}],
  press: (s, id, on) => {
    if (!on || s.out) return []
    const n = s.phase === 'look' ? THINGS.length : ROOM.spots.length
    if (id !== 'put') { s.cur = (s.cur + (id === 'left' ? n - 1 : 1)) % n; if (s.phase === 'place') bark(s, `at.${ROOM.names[s.friends[next(s)]!.spot]!}`); return ['tick'] }
    return s.phase === 'look' ? point(s, THINGS[s.cur]!) : put(s, next(s), ROOM.spots[s.cur]!)
  },
  demo: s => { const f = s.friends[0]!, to = ROOM.spots[f.spot]!; return [{at: 0.3, dur: 1.4, pts: [{x: f.p.x, y: f.p.y - 0.06}, {x: (f.p.x + to.x) / 2, y: 0.76}, {x: to.x, y: to.y - 0.04}]}] },
  cue: s => (s.out ? {k: ''} : s.phase === 'look' ? {k: s.seen ? 'near' : 'odd', hot: s.seen} : s.held !== null ? {k: 'put'} : {k: 'lift'}),
  words: s => ({goal: 'story.act.who-was-there.room.do', hint: `story.act.who-was-there.room.hint.${s.phase}`}),
  result: s => ({grade: s.out === 'window' && s.slips <= 1 ? 'clean' : 'part', flags: flags('who-was-there', 'room', s.out ?? 'unseen', {slips: s.slips}), keep: null}),
  tier: s => (s.out === 'unseen' || s.out === null ? 'missed' : 'scrappy'),
  meter: s => (s.out === 'window' || s.out === 'accused' ? 1 : s.friends.filter(f => f.in).length / 6),
  count: s => (s.phase === 'place' ? {n: s.friends.filter(f => f.in).length, of: 5} : null),
  stat: s => ({n: String(s.slips)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, dark = s.phase === 'look' ? ease(clamp(s.pt / 0.9)) : 0, k = outro(s, ROOM.breath, fx.reduced), won = s.out === 'window' || s.out === 'accused'
    place(g, W, H, fx, 0.6, LOOK.room)
    // the clubroom: a painted wall, a board floor going away
    g.fillStyle = lin(g, 0, 0, 0, Y(0.42), [[0, mix(LOOK.cloth, LOOK.night, 0.35)], [1, LOOK.cloth]]); g.fillRect(0, 0, W, Y(0.42)); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, 0, W, Y(0.42), 0.4, 'soft-light')
    g.fillStyle = mix(LOOK.cloth, LOOK.night, 0.55); g.fillRect(0, Y(0.27), W, Y(0.15)); g.fillStyle = alpha(LOOK.paper, 0.18); g.fillRect(0, Y(0.268), W, 4)
    floor(g, W, H)
    door(g, X(ROOM.door.x), Y(0.42), W, H); cupboard(g, X(0.37), Y(0.43), W, H); window_(g, X(ROOM.window.x), Y(ROOM.window.y), W, H, won ? ease(k * 2) : 0, s.phase === 'look' && !fx.reduced ? Math.sin(now * 2.2) * (s.seen ? 1 : 0.5) : 0)
    lamp(g, W, H)
    // the five who say where they stood, the far ones first; the table with its drawer between them
    const body = (f: Friend, i: number) => { const far = clamp((f.p.y - 0.42) / 0.5), h = Y(0.27 + 0.1 * far) * (f.in || i === s.held ? 1 : 0.72), acc = s.phase === 'look' && s.looked && !s.out; foot(g, X(f.p.x), Y(f.p.y), X(0.07 + 0.03 * far), 0.55); /* he stands and looks at you; he walks only while you carry him */ sprite(g, (i === s.held ? f.who : f.who.replace(/^[wb]-([a-z]+)\d$/, 's-$1')) as SpriteId, X(f.p.x), Y(f.p.y), {h, tint: COATS[f.coat]!, flip: f.p.x > 0.56, alpha: acc ? 0.85 : 1}) }
    const order = s.friends.map((f, i) => ({f, i})).filter(q => q.f.in || q.i === s.held).sort((a, b) => a.f.p.y - b.f.p.y)
    for (const q of order) if (q.i !== s.held && q.f.p.y < 0.6) body(q.f, q.i)
    if (s.phase === 'look') { foot(g, X(ROOM.gap.x), Y(ROOM.gap.y), X(0.1), 0.6); g.save(); g.globalAlpha = 0.5 + (fx.reduced ? 0 : 0.2 * Math.sin(now * 3)); sprite(g, 'w-teen1', X(ROOM.gap.x), Y(ROOM.gap.y), {h: Y(0.29), dark: LOOK.night, flip: true}); g.restore() }
    table(g, W, H, dark)
    for (const q of order) if (q.i !== s.held && q.f.p.y >= 0.6) body(q.f, q.i)
    // where he can be put, while one is in the hand
    if (s.phase === 'place' && !s.out) ROOM.spots.forEach((q, i) => { if (s.friends.some(f => f.in && f.spot === i)) return; const hot = s.held !== null && apart(q, s.friends[s.held]!.p, TALL) <= ROOM.r; g.strokeStyle = alpha(LOOK.paper, hot ? 1 : s.held !== null ? 0.6 : 0.22); g.lineWidth = hot ? 7 : 4; g.setLineDash(hot ? [] : [12, 11]); g.beginPath(); g.ellipse(X(q.x), Y(q.y), X(0.085), X(0.03), 0, 0, TAU); g.stroke(); g.setLineDash([]) })
    // the evening goes dark round the one thing that is odd
    if (dark > 0) { const c = won ? ROOM.window : ROOM.gap; g.fillStyle = rad(g, X(c.x), Y(c.y - 0.08), X(0.12), X(1.05), [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.72 * dark)]]); g.fillRect(0, 0, W, H) }
    if (s.phase === 'look' && s.seen && !s.out) beacon(g, X(ROOM.window.x), Y(ROOM.window.y), X(0.13), now, LOOK.white, fx.reduced)
    if (won) { g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, X(0.82), Y(0.2), 0, X(0.75), [[0, alpha(LOOK.sky, 0.55 * ease(k * 2))], [1, alpha(LOOK.sky, 0)]]); g.fillRect(0, 0, W, H); g.restore() }
    // the ones still waiting, along the front of the picture
    if (s.phase === 'place') { g.fillStyle = lin(g, 0, Y(0.76), 0, Y(0.84), [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.82)]]); g.fillRect(0, Y(0.76), W, Y(0.24)); s.friends.forEach((f, i) => { if (!f.in && i !== s.held) body(f, i) }) }
    if (s.held !== null) body(s.friends[s.held]!, s.held)
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})

function floor(g: G, W: number, H: number): void {
  const y0 = H * 0.42; g.fillStyle = lin(g, 0, y0, 0, H, [[0, LOOK.woodDark], [1, LOOK.wood]]); g.fillRect(0, y0, W, H - y0); texture(g, '/life/rush/tex/boards-albedo.webp', 0, y0, W, H - y0, 0.5, 'overlay')
  g.strokeStyle = alpha(LOOK.shadow, 0.35); g.lineWidth = 3; for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(W * (0.5 + i * 0.09), y0); g.lineTo(W * (0.5 + i * 0.26), H); g.stroke() }
  g.fillStyle = LOOK.woodDark; g.fillRect(0, y0 - H * 0.012, W, H * 0.014); g.fillStyle = rad(g, W * 0.6, H * 0.6, 0, W * 0.7, [[0, alpha(LOOK.glowSoft, 0.26)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, y0, W, H - y0)
}
/** the door: shut, the key in it, a coat on its hook. Nobody came this way */
function door(g: G, x: number, y: number, W: number, H: number): void {
  const w = W * 0.19, h = H * 0.33; shade(g, 14, 4, 0.5); g.fillStyle = LOOK.woodDark; g.fillRect(x - w * 0.58, y - h * 1.04, w * 1.16, h * 1.04); noShadow(g); wood(g, x - w / 2, y - h, w, h, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight, vertical: true, seed: 12, r: 2})
  g.strokeStyle = alpha(LOOK.shadow, 0.45); g.lineWidth = 4; for (const [a, b] of [[0.08, 0.38], [0.52, 0.4]] as const) g.strokeRect(x - w * 0.34, y - h + h * a, w * 0.68, h * b)
  disc(g, x + w * 0.36, y - h * 0.47, w * 0.05, LOOK.brassHi); g.fillStyle = LOOK.brassDark; g.fillRect(x + w * 0.345, y - h * 0.44, w * 0.03, h * 0.05); disc(g, x + w * 0.36, y - h * 0.375, w * 0.04, LOOK.brass)
}
function cupboard(g: G, x: number, y: number, W: number, H: number): void {
  const w = W * 0.2, h = H * 0.245; shade(g, 20, 8, 0.55); rr(g, x - w / 2, y - h, w, h, 5); g.fillStyle = lin(g, x - w / 2, 0, x + w / 2, 0, [[0, LOOK.steelDark], [0.4, LOOK.steel], [1, LOOK.steelDark]]); g.fill(); noShadow(g)
  g.strokeStyle = alpha(LOOK.shadow, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - h + 6); g.lineTo(x, y - 6); g.stroke(); for (const m of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + m * w * 0.14, y - h * (0.88 - i * 0.03)); g.lineTo(x + m * w * 0.36, y - h * (0.88 - i * 0.03)); g.stroke() }
  g.fillStyle = LOOK.chromeHi; for (const m of [-1, 1]) g.fillRect(x + m * w * 0.06 - 2, y - h * 0.55, 5, h * 0.1)
  for (let i = 0; i < 3; i++) { g.fillStyle = [LOOK.coat2, LOOK.paperShade, LOOK.coat1][i]!; g.fillRect(x - w * 0.42 + i * w * 0.26, y - h * 1.14, w * 0.22, h * 0.14) }
}
/** the window over the yard: the catch is up. `open` swings it, `air` moves the curtain */
function window_(g: G, x: number, y: number, W: number, H: number, open: number, air: number): void {
  const w = W * 0.25, h = H * 0.2; shade(g, 12, 4, 0.5); g.fillStyle = LOOK.paperShade; g.fillRect(x - w * 0.55, y - h * 0.57, w * 1.1, h * 1.16); noShadow(g)
  g.fillStyle = lin(g, 0, y - h / 2, 0, y + h / 2, [[0, mix(LOOK.night, LOOK.sky, 0.3)], [1, mix(LOOK.night, LOOK.sky, 0.6)]]); g.fillRect(x - w / 2, y - h / 2, w, h)
  g.fillStyle = LOOK.night; g.beginPath(); g.moveTo(x - w / 2, y + h / 2); for (let i = 0; i <= 8; i++) g.lineTo(x - w / 2 + w * i / 8, y + h * (0.24 - 0.16 * hash(i + 4))); g.lineTo(x + w / 2, y + h / 2); g.fill()
  const pane = w * 0.5 * (1 - open * 0.72); g.strokeStyle = LOOK.paper; g.lineWidth = 8; g.strokeRect(x - w / 2 + 4, y - h / 2 + 4, w / 2 - 4, h - 8); g.save(); g.translate(x + w / 2 - 4, 0); g.strokeRect(-pane, y - h / 2 + 4 - open * 12, pane, h - 8 + open * 24); g.restore()
  g.fillStyle = LOOK.brassHi; g.save(); g.translate(x, y + h * 0.05); g.rotate(-0.9 - open); g.fillRect(-3, -h * 0.09, 6, h * 0.13); g.restore()
  g.fillStyle = LOOK.paperShade; g.fillRect(x - w * 0.6, y + h * 0.57, w * 1.2, h * 0.09)
  // somebody's shoe was on the sill
  g.fillStyle = alpha(LOOK.dustDark, 0.85); for (const q of [0.02, 0.2]) { g.beginPath(); g.ellipse(x - w * (0.1 - q), y + h * 0.6, w * 0.055, h * 0.022, 0.15, 0, TAU); g.fill() }
  const sway = air * w * 0.09 + open * w * 0.5; g.fillStyle = lin(g, x - w * 0.6, 0, x - w * 0.2, 0, [[0, alpha(LOOK.fabric, 0.92)], [0.5, alpha(LOOK.fabricShade, 0.9)], [1, alpha(LOOK.fabric, 0.85)]]); g.beginPath(); g.moveTo(x - w * 0.62, y - h * 0.62); g.lineTo(x - w * 0.24, y - h * 0.62); g.quadraticCurveTo(x - w * 0.22 + sway * 0.4, y, x - w * 0.3 + sway, y + h * 0.72); g.lineTo(x - w * 0.66 + sway * 0.7, y + h * 0.74); g.closePath(); g.fill()
  g.fillStyle = LOOK.brassDark; g.fillRect(x - w * 0.68, y - h * 0.66, w * 1.36, 7)
}
/** the standing lamp over the front right corner, and the chair on the left */
function lamp(g: G, W: number, H: number): void {
  const x = W * 0.95, y = H * 0.66; g.strokeStyle = LOOK.steelDark; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, H * 0.36); g.stroke(); disc(g, x, y, 14, LOOK.steelDark); g.fillStyle = LOOK.glowSoft; g.beginPath(); g.moveTo(x - W * 0.035, H * 0.33); g.lineTo(x + W * 0.035, H * 0.33); g.lineTo(x + W * 0.07, H * 0.385); g.lineTo(x - W * 0.07, H * 0.385); g.fill()
  g.fillStyle = rad(g, x - W * 0.05, H * 0.45, 0, W * 0.34, [[0, alpha(LOOK.glowSoft, 0.4)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, H)
  const cx = W * 0.07, cy = H * 0.7; shade(g, 12, 6, 0.5); wood(g, cx - W * 0.05, cy - H * 0.16, W * 0.016, H * 0.17, {vertical: true, r: 3}); wood(g, cx + W * 0.055, cy - H * 0.16, W * 0.016, H * 0.17, {vertical: true, r: 3}); wood(g, cx - W * 0.05, cy - H * 0.155, W * 0.12, H * 0.03, {r: 4}); wood(g, cx - W * 0.055, cy - H * 0.07, W * 0.14, H * 0.02, {r: 4}); noShadow(g)
}
/** the table in the middle, its drawer pulled out and the tin in it */
function table(g: G, W: number, H: number, odd: number): void {
  const x = W * 0.56, y = H * 0.5, w = W * 0.37; shade(g, 24, 14, 0.6); wood(g, x - w / 2, y, w, H * 0.032, {r: 4, seed: 5}); noShadow(g); wood(g, x - w * 0.47, y + H * 0.03, w * 0.94, H * 0.045, {base: LOOK.woodDark, r: 2, seed: 7})
  for (const m of [-0.45, 0.42]) wood(g, x + w * m, y + H * 0.07, W * 0.02, H * 0.075, {vertical: true, r: 2})
  // the drawer, a hand's width open
  shade(g, 14, 8, 0.6); wood(g, x + w * 0.05, y + H * 0.036, w * 0.36, H * 0.05, {base: LOOK.woodLight, r: 3, seed: 9}); noShadow(g); g.fillStyle = LOOK.shadow; g.fillRect(x + w * 0.07, y + H * 0.032, w * 0.32, H * 0.008); disc(g, x + w * 0.23, y + H * 0.063, W * 0.009, LOOK.brassHi)
  shade(g, 8, 4, 0.5); rr(g, x + w * 0.12, y - H * 0.012, w * 0.2, H * 0.036, 4); g.fillStyle = lin(g, 0, y - H * 0.01, 0, y + H * 0.03, [[0, LOOK.enamelHi], [1, LOOK.enamelDark]]); g.fill(); noShadow(g); g.fillStyle = alpha(LOOK.shadow, 0.6); g.fillRect(x + w * 0.13, y - H * 0.01, w * 0.18, H * 0.009)
  if (odd > 0) { g.strokeStyle = alpha(LOOK.glowSoft, 0.6 * odd); g.lineWidth = 4; rr(g, x + w * 0.05, y + H * 0.036, w * 0.36, H * 0.05, 3); g.stroke() }
}
