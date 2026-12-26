/**
 * LIFE · the hood — SEVENTEEN KEYS (keepsake-give, `keys`): the founder's reverse day. The bunch comes off the belt and goes
 * over as one bunch, into the hand of the one who will open tomorrow. Before that he takes one off, to keep. Not because it
 * opens anything. A key turned out of the bunch is half a line: a door, and who stood in it.
 *
 *   PLAY   touch: the next key turns out. Draw it to the left, and it is in the pocket: one, no more. Draw to the right, and the
 *          bunch goes, all of it.
 *   ENDS   every one but one; every one of them; or she takes it from him, with nothing said. (`act:keepsake-give:keys`, `:kept`)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {clubOf, place} from './ground'
import {apart, clamp, ease, end, flags, fresh, holds, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, type G} from './paint'
import {sprite} from './sprites'

type Out = 'all' | 'one' | 'ring'
export type GiveKeys = Played<'keepsake-give', 'keys', Out> & {/** the few that turn out, one after the other, and which one is out now */ order: number[]; n: number; kept: number | null; p: Pt; held: boolean; from: Pt; moved: number; /** the one on its way into the pocket */ off: {from: Pt; t: number} | null}
export const KEYS = {of: 17, out: 5, slip: 0.03, ring: {x: 0.5, y: 0.24, r: 0.17}, next: {x: 0.5, y: 0.52}, palm: {x: 0.82, y: 0.79}, pocket: {x: 0.15, y: 0.84}, flick: 0.14, idleS: 16, breath: 2.8} as const
/** the key that is turned out of the bunch now: they go round, and the kept one is not among them */
export const keyNow = (s: Pick<GiveKeys, 'order' | 'n'>): number => s.order[s.n % s.order.length]!

/** the next key turns out, and says its door */
function turn(s: GiveKeys): ActCue[] { s.n++; s.moved = s.t; bark(s, `k.${keyNow(s) + 1}`); return ['click'] }
/** one comes off, into the pocket; a second one does not */
function keep(s: GiveKeys): ActCue[] {
  if (s.kept !== null) { bark(s, 'one'); return ['bounce'] }
  s.kept = keyNow(s); s.off = {from: {...s.p}, t: s.t}; s.order = s.order.filter(k => k !== s.kept); s.moved = s.t; s.p = {...KEYS.next}
  bark(s, 'kept'); return ['letter', 'sticker']
}
/** the whole bunch, into her hand */
function give(s: GiveKeys): ActCue[] { end(s, s.kept === null ? 'all' : 'one'); bark(s, s.kept === null ? 'all' : 'mine'); return ['coins', 'click', 'objective'] }

registerVariant<GiveKeys>({
  id: 'keepsake-give', v: 'keys',
  start: o => {
    // his story keeps its first key (the first door) and its last (the one that opens nothing); between them, three out of the pocketful
    const r = seeded(o.seed), a = Array.from({length: KEYS.of - 2}, (_, i) => i + 1); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] }
    return {...fresh('keepsake-give', 'keys', o.level), order: [0, ...a.slice(0, KEYS.out - 2), KEYS.of - 1], n: 0, kept: null, p: {...KEYS.next}, held: false, from: {...KEYS.next}, moved: 0, off: null}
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
    const far = apart(i.p, s.from)
    s.p = {x: KEYS.next.x + i.p.x - s.from.x, y: KEYS.next.y + i.p.y - s.from.y}
    if (i.k !== 'up') return []
    s.held = false
    const dx = i.p.x - s.from.x; if (Math.abs(dx) >= KEYS.flick) return dx > 0 ? give(s) : keep(s)
    return far < KEYS.slip ? turn(s) : []
  },
  tap: s => (s.out ? [] : s.kept === null ? keep(s) : give(s)),
  cancel: s => { s.held = false },
  keys: [{id: 'give', keys: ['ArrowRight', 'd', ' ', 'Enter']}, {id: 'keep', keys: ['ArrowLeft', 'a']}, {id: 'turn', keys: ['ArrowUp', 'ArrowDown', 'w', 's']}],
  press: (s, id, on) => (!on || s.out ? [] : id === 'keep' ? keep(s) : id === 'turn' ? turn(s) : give(s)),
  demo: () => [{at: 0.3, dur: 0.6, pts: [KEYS.next, {x: 0.34, y: 0.62}, KEYS.pocket]}, {at: 1.35, dur: 0.6, pts: [KEYS.next, {x: 0.6, y: 0.58}]}],
  cue: s => (s.out ? {k: ''} : {k: s.kept !== null ? 'give' : keyNow(s) === KEYS.of - 1 ? 'last' : 'keep', hot: s.kept !== null}),
  words: () => ({goal: 'story.act.keepsake-give.keys.do', hint: 'story.act.keepsake-give.keys.hint'}),
  result: s => ({grade: s.out === 'all' || s.out === 'one' ? 'clean' : 'part', flags: flags('keepsake-give', 'keys', s.out ?? 'ring', {kept: s.kept === null ? 0 : s.kept + 1}), keep: null}),
  tier: s => (s.out === 'ring' ? 'missed' : 'scrappy'),
  meter: s => (s.out ? 1 : s.kept === null ? 0 : 0.5),
  stat: s => ({n: String(KEYS.of - (s.kept === null ? 0 : 1))}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, KEYS.breath, still), cx = X(KEYS.ring.x), cy = Y(KEYS.ring.y), r = X(KEYS.ring.r)
    place(g, W, H, fx, 0.6, LOOK.room)
    // the one who gets them, standing close; the evening light of a hall that is empty
    g.fillStyle = rad(g, X(0.6), Y(0.2), 0, X(0.9), [[0, alpha(LOOK.glowSoft, 0.26)], [1, alpha(LOOK.night, 0.35)]]); g.fillRect(0, 0, W, H); sprite(g, 'f-mum', X(0.76), Y(1.34), {h: Y(1.02), tint: clubOf(ink), alpha: 0.9}); g.fillStyle = lin(g, 0, 0, 0, H, [[0, alpha(LOOK.night, 0.3)], [0.5, alpha(LOOK.night, 0.6)], [1, alpha(LOOK.night, 0.72)]]); g.fillRect(0, 0, W, H)
    // the pocket of his own jacket, and the open hand
    pocket(g, X(KEYS.pocket.x), Y(KEYS.pocket.y), u, s.kept !== null, !s.out && s.held && s.p.x < 0.5 - KEYS.flick)
    const over1 = s.held && s.p.x > 0.5 + KEYS.flick, gone = s.out ? ease(k * 2.4) : 0
    reach(g, 'palm', X(KEYS.palm.x), Y(KEYS.palm.y - (over1 ? 0.012 : 0)), Y(0.5), -0.5, {sleeve: clubOf(ink)})
    // the ring with all that is on it: drawn to the right it goes with his finger, given it lies in her hand
    const drag = s.held ? Math.max(0, s.p.x - KEYS.next.x) : 0, small = 1 - 0.42 * gone, bx = cx + X(drag) + (X(KEYS.palm.x - 0.02) - cx - X(drag)) * gone, by = cy + Y(drag * 0.6) + (Y(KEYS.palm.y - 0.1) - cy - Y(drag * 0.6)) * gone
    const n = KEYS.of - (s.kept === null ? 0 : 1) - (s.out ? 0 : 1), now1 = keyNow(s), pull = s.held && s.p.x < KEYS.next.x && s.kept === null, sway = still || s.out ? 0 : Math.sin(now * 1.5) * 0.035
    // (it hangs from his own hand, that comes in from the side, until it is given)
    const bunch = () => { g.save(); g.translate(bx, by); g.scale(small, small)
    for (let i = 0; i < n; i++) { const q = (now1 + 1 + i) % KEYS.of, a = Math.PI * 0.5 + (i - (n - 1) / 2) * 0.17; key(g, Math.cos(a) * r, Math.sin(a) * r, 150 * u, a - Math.PI / 2 + sway * (1 + hash(q)), q) }
    // the one that is turned out hangs in front, in the light; to the left it comes off alone
    if (!s.out && !pull) { const born = still ? 1 : ease((s.t - s.moved) / 0.22); key(g, 0, r, (150 + 110 * born) * u, (1 - born) * 0.8 + sway, now1, 0.5) }
    shade(g, 10 * u, 8 * u, 0.6); g.strokeStyle = LOOK.chromeDark; g.lineWidth = 17 * u; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r, 0.18, TAU - 0.1); g.stroke(); noShadow(g); g.strokeStyle = LOOK.chromeHi; g.lineWidth = 6 * u; g.beginPath(); g.arc(-2 * u, -3 * u, r, Math.PI * 0.9, Math.PI * 1.75); g.stroke(); g.restore() }
    if (s.out) bunch(); else holds(g, 'pinch', bx - r - 6 * u, by + 34 * u, Y(0.42), 1.25, bunch, {sleeve: LOOK.coat3, flip: true})
    if (pull) key(g, X(s.p.x), Y(s.p.y - 0.11), 260 * u, (s.p.x - 0.5) * -1.3, now1, 0.7)
    else if (!s.out && !s.held) beacon(g, X(KEYS.next.x), Y(KEYS.next.y), X(0.12), now, LOOK.white, still)
    if (s.off && !still) { const z = (s.t - s.off.t) / 0.28; if (z < 1) key(g, X(s.off.from.x + (KEYS.pocket.x - s.off.from.x) * z), Y(s.off.from.y + (KEYS.pocket.y - s.off.from.y) * z - Math.sin(z * Math.PI) * 0.06), (260 - 170 * z) * u, -z * 3, s.kept ?? 0) }
    // his hand, with nothing in it
    if (s.out === 'all' || s.out === 'one') { reach(g, 'palm', X(0.4), Y(0.62 - 0.05 * ease(k)), Y(0.62), -0.12, {sleeve: LOOK.coat3, flip: true, alpha: ease(k * 2)}); if (s.kept !== null) key(g, X(0.43), Y(0.545 - 0.05 * ease(k)), 150 * u, 0.5, s.kept, 0.3) }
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
