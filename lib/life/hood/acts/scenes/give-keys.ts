/**
 * LIFE · the hood — SEVENTEEN KEYS (keepsake-give, `keys`): the founder's reverse day. The bunch comes off the belt, and the
 * ring is opened, and one by one the keys go into the hand of the one who will open tomorrow. Each is half a line: a door,
 * and who stood in it. He may keep one. Not because it opens anything.
 *
 *   PLAY   flick a key to the right, into the open hand; to the left, into the pocket. One goes in the pocket, no more.
 *   ENDS   every one of them; every one but one; the whole ring at once, with nothing said. (`act:keepsake-give:keys`, `:kept`)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {clubOf, place} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, type G} from './paint'
import {sprite} from './sprites'

type Out = 'all' | 'one' | 'ring'
export type GiveKeys = Played<'keepsake-give', 'keys', Out> & {order: number[]; n: number; kept: number | null; p: Pt; held: boolean; from: Pt; moved: number; flying: {k: number; from: Pt; to: 1 | -1; t: number}[]}
export const KEYS = {of: 17, ring: {x: 0.5, y: 0.24, r: 0.17}, next: {x: 0.5, y: 0.52}, palm: {x: 0.82, y: 0.79}, pocket: {x: 0.15, y: 0.84}, flick: 0.14, idleS: 16, breath: 2.8} as const
export const keyNow = (s: Pick<GiveKeys, 'order' | 'n'>): number | null => s.order[s.n] ?? null
const left = (s: GiveKeys): number => KEYS.of - s.n

function send(s: GiveKeys, to: 1 | -1): ActCue[] {
  const k = keyNow(s)!; s.held = false
  if (to < 0 && s.kept !== null) { bark(s, 'one'); return ['bounce'] }
  s.flying.push({k, from: {...s.p}, to, t: s.t}); if (s.flying.length > 3) s.flying.shift()
  if (to < 0) s.kept = k
  s.n++; s.moved = s.t; s.p = {...KEYS.next}
  if (s.n >= KEYS.of) { end(s, s.kept === null ? 'all' : 'one'); bark(s, s.kept === null ? 'all' : 'mine'); return [to < 0 ? 'letter' : 'click', 'objective'] }
  bark(s, to < 0 ? 'kept' : `k.${keyNow(s)! + 1}`); return [to < 0 ? 'letter' : 'click', 'sticker']
}

registerVariant<GiveKeys>({
  id: 'keepsake-give', v: 'keys',
  start: o => {
    // his story keeps its first key (the first door) and its last (the one that opens nothing); between them it is a pocketful
    const r = seeded(o.seed), a = Array.from({length: KEYS.of - 2}, (_, i) => i + 1); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] }
    return {...fresh('keepsake-give', 'keys', o.level), order: [0, ...a, KEYS.of - 1], n: 0, kept: null, p: {...KEYS.next}, held: false, from: {...KEYS.next}, moved: 0, flying: []}
  },
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, KEYS.breath)) return []
    if (was < 0.5 && s.t >= 0.5) bark(s, 'k.1')
    if (!s.held) toward(s.p, KEYS.next, Math.min(1, dt * 12))
    if (s.t - s.moved >= KEYS.idleS && !s.held) { end(s, 'ring'); bark(s, 'ring'); return ['coins'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { if (apart(i.p, s.p) > 0.24) return []; s.held = true; s.from = {...i.p}; return ['tick'] }
    if (!s.held) return []
    s.p = {x: KEYS.next.x + i.p.x - s.from.x, y: KEYS.next.y + i.p.y - s.from.y}
    if (i.k !== 'up') return []
    const dx = i.p.x - s.from.x; if (Math.abs(dx) >= KEYS.flick) return send(s, dx > 0 ? 1 : -1)
    s.held = false; return []
  },
  tap: s => (s.out ? [] : send(s, 1)),
  cancel: s => { s.held = false },
  keys: [{id: 'give', keys: ['ArrowRight', 'd', ' ', 'Enter']}, {id: 'keep', keys: ['ArrowLeft', 'a']}],
  press: (s, id, on) => (!on || s.out ? [] : send(s, id === 'keep' ? -1 : 1)),
  demo: () => [{at: 0.3, dur: 0.6, pts: [KEYS.next, {x: 0.66, y: 0.6}, KEYS.palm]}, {at: 1.35, dur: 0.6, pts: [KEYS.next, {x: 0.66, y: 0.6}, KEYS.palm]}],
  cue: s => (s.out ? {k: ''} : left(s) === 1 ? {k: 'last', hot: true} : {k: s.n < 2 ? 'give' : s.kept === null && s.n % 5 === 4 ? 'keep' : '', vars: {n: String(left(s))}, value: s.n / KEYS.of}),
  words: () => ({goal: 'story.act.keepsake-give.keys.do', hint: 'story.act.keepsake-give.keys.hint'}),
  result: s => ({grade: s.out === 'all' || s.out === 'one' ? 'clean' : 'part', flags: flags('keepsake-give', 'keys', s.out ?? 'ring', {kept: s.kept === null ? 0 : s.kept + 1}), keep: null}),
  tier: s => (s.n >= 6 ? 'scrappy' : 'missed'),
  meter: s => s.n / KEYS.of,
  count: s => ({n: s.n, of: KEYS.of}),
  stat: s => ({n: String(s.n)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, KEYS.breath, still), cx = X(KEYS.ring.x), cy = Y(KEYS.ring.y), r = X(KEYS.ring.r)
    place(g, W, H, fx, 0.6, LOOK.room)
    // the one who gets them, standing close; the evening light of a hall that is empty
    g.fillStyle = rad(g, X(0.6), Y(0.2), 0, X(0.9), [[0, alpha(LOOK.glowSoft, 0.26)], [1, alpha(LOOK.night, 0.35)]]); g.fillRect(0, 0, W, H); sprite(g, 'f-star', X(0.62), Y(1.2), {h: Y(1.02), tint: clubOf(ink), alpha: 0.9}); g.fillStyle = lin(g, 0, 0, 0, H, [[0, alpha(LOOK.night, 0.3)], [0.5, alpha(LOOK.night, 0.6)], [1, alpha(LOOK.night, 0.72)]]); g.fillRect(0, 0, W, H)
    // the pocket of his own jacket, and the open hand
    pocket(g, X(KEYS.pocket.x), Y(KEYS.pocket.y), u, s.kept !== null, !s.out && s.held && s.p.x < 0.5 - KEYS.flick)
    const lift = s.held && s.p.x > 0.5 + KEYS.flick ? 0.012 : 0; reach(g, 'palm', X(KEYS.palm.x), Y(KEYS.palm.y - lift), Y(0.5), -0.5, {sleeve: clubOf(ink)})
    const given = s.n - (s.kept !== null ? 1 : 0), inHand = Math.min(given, 13); for (let i = 0; i < inHand; i++) key(g, X(KEYS.palm.x) + (hash(i * 3) - 0.6) * 120 * u, Y(KEYS.palm.y) + (hash(i * 7) - 0.45) * 90 * u - i * 1.6 * u, 82 * u, hash(i * 11) * TAU, i * 5 + 3)
    // the ring, open at one side, with what is still on it
    const rest = s.order.slice(s.n + 1), drop = s.out === 'ring' ? ease(k * 2) : 0; g.save(); g.translate(drop * X(0.3), drop * Y(0.5)); const sway = still ? 0 : Math.sin(now * 1.5) * 0.035
    if (!s.out || s.out === 'ring') rest.forEach((q, i) => { const a = Math.PI * 0.5 + (i - (rest.length - 1) / 2) * Math.min(0.24, 2.9 / Math.max(1, rest.length)); key(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 150 * u, a - Math.PI / 2 + sway * (1 + hash(q)), q) })
    if (s.out === 'ring') key(g, cx, cy + r, 150 * u, 0, keyNow(s) ?? 0)
    shade(g, 10 * u, 8 * u, 0.6); g.strokeStyle = LOOK.chromeDark; g.lineWidth = 17 * u; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r, 0.18, TAU - 0.1); g.stroke(); noShadow(g); g.strokeStyle = LOOK.chromeHi; g.lineWidth = 6 * u; g.beginPath(); g.arc(cx - 2 * u, cy - 3 * u, r, Math.PI * 0.9, Math.PI * 1.75); g.stroke(); g.restore()
    // the key he is about to give: big, in the light
    const q = keyNow(s); if (q !== null && !s.out) { const px = X(s.p.x), py = Y(s.p.y), born = still ? 1 : ease((s.t - s.moved) / 0.22); if (!s.held) beacon(g, px, py, X(0.12), now, LOOK.white, still); g.fillStyle = rad(g, px, py, 0, X(0.3), [[0, alpha(LOOK.glowSoft, 0.3)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(px - X(0.3), py - X(0.3), X(0.6), X(0.6)); key(g, cx + (px - cx) * born, cy + r + (py - cy - r) * born, (150 + 110 * born) * u, (s.p.x - 0.5) * -1.3, q, 0.5) }
    for (const f of s.flying) { const z = still ? 1 : (s.t - f.t) / 0.28; if (z >= 1) continue; const to = f.to > 0 ? KEYS.palm : KEYS.pocket; key(g, X(f.from.x + (to.x - f.from.x) * z), Y(f.from.y + (to.y - f.from.y) * z - Math.sin(z * Math.PI) * 0.06), (260 - 170 * z) * u, z * 3 * f.to, f.k) }
    // his hand, with nothing in it
    if (s.out === 'all' || s.out === 'one') { reach(g, 'palm', X(0.4), Y(0.62 - 0.05 * ease(k)), Y(0.62), -0.12, {sleeve: LOOK.coat3, flip: true, alpha: ease(k * 2)}); if (s.kept !== null) key(g, X(0.4), Y(0.6 - 0.05 * ease(k)), 170 * u, 1.2, s.kept, 0.3) }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.03)
  },
})
/** one key, hanging down from its bow at (x, y): every number is another key (its head, its metal, its teeth) */
function key(g: G, x: number, y: number, len: number, rot: number, n: number, lift = 0): void {
  const q = len / 100, m = Math.floor(hash(n * 13 + 1) * 4), metal = [[LOOK.brassHi, LOOK.brass, LOOK.brassDark], [LOOK.chromeHi, LOOK.chrome, LOOK.chromeDark], [LOOK.copperHi, LOOK.copper, LOOK.wool], [LOOK.steelHi, LOOK.steel, LOOK.steelDark]][m]! as [string, string, string], shape = Math.floor(hash(n * 7 + 2) * 4), thin = 0.8 + 0.5 * hash(n * 3)
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(q, q); const c = lin(g, -20, 0, 20, 0, [[0, metal[2]], [0.35, metal[0]], [0.6, metal[1]], [1, metal[2]]]); shade(g, (6 + lift * 14) * q, (4 + lift * 10) * q, 0.55); g.fillStyle = c; g.beginPath()
  if (shape === 0) g.arc(0, 16, 19, 0, TAU); else if (shape === 1) g.ellipse(0, 15, 23, 15, 0, 0, TAU); else if (shape === 2) for (const [a, b] of [[-12, 20], [12, 20], [0, 5]] as const) { g.moveTo(a + 12, b); g.arc(a, b, 12, 0, TAU) } else rr(g, -18, 0, 36, 31, 6, false)
  g.fill(); g.fillRect(-4.5 * thin, 28, 9 * thin, 72); for (let i = 0; i < 3 + (n % 2); i++) g.fillRect(0, 70 + i * 8, 9 + 12 * hash(n * 5 + i), 5.5); noShadow(g)
  g.fillStyle = alpha(LOOK.night, 0.92); g.beginPath(); if (shape === 1) g.ellipse(0, 14, 11, 6, 0, 0, TAU); else g.arc(0, shape === 2 ? 12 : 14, shape === 2 ? 5 : 8.5, 0, TAU); g.fill()
  if (hash(n * 17) < 0.4) { g.fillStyle = alpha([LOOK.stampRed, LOOK.inkBlue, LOOK.felt][n % 3]!, 0.9); g.fillRect(-6 * thin, 33, 12 * thin, 9) } g.fillStyle = alpha(LOOK.white, 0.5); g.fillRect(-2.6 * thin, 32, 2 * thin, 62); g.restore()
}
function pocket(g: G, x: number, y: number, u: number, full: boolean, hot: boolean): void {
  g.save(); shade(g, 24 * u, 6 * u, 0.6); g.fillStyle = mix(LOOK.coat3, LOOK.night, 0.25); g.beginPath(); g.moveTo(-30, y - 210 * u); g.quadraticCurveTo(x + 150 * u, y - 180 * u, x + 160 * u, y + 300 * u); g.lineTo(-30, y + 300 * u); g.fill(); noShadow(g); g.clip(); texture(g, '/life/town/tex/fabric/denim.webp', -30, y - 210 * u, x + 200 * u, 520 * u, 0.5, 'soft-light'); g.restore()
  if (full) key(g, x + 8 * u, y - 74 * u, 100 * u, 0.12, 4); shade(g, 12 * u, 6 * u, 0.5); rr(g, x - 82 * u, y - 22 * u, 170 * u, 176 * u, 16 * u); g.fillStyle = LOOK.coat3; g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.paper, 0.4); g.lineWidth = 3 * u; g.setLineDash([9, 7]); rr(g, x - 72 * u, y - 10 * u, 150 * u, 152 * u, 12 * u); g.stroke(); g.setLineDash([]); g.fillStyle = LOOK.night; rr(g, x - 72 * u, y - 24 * u, 150 * u, 15 * u, 7 * u); g.fill(); if (hot && !full) { g.strokeStyle = LOOK.white; g.lineWidth = 7 * u; rr(g, x - 86 * u, y - 28 * u, 178 * u, 186 * u, 18 * u); g.stroke() }
}
