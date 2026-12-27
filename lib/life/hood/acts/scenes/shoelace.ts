/**
 * LIFE · the hood — THE BOY WITH THE BIG SHOES (lost-scarf, `lace`): the player's reverse day. He trains them now. Rain,
 * and one of eighty is hiding a limp: the boots are his brother's. He kneels to the height of the shoe. Paper into the
 * toe, two ears, and a knot that is pulled slowly, because a boy like this never says when it hurts.
 *
 *   PLAY   push the paper into the shoe; draw one full circle round the knot for each ear; pull down, slowly.
 *   ENDS   it sits, and nothing hurts; it was pulled too tight and he said nothing; he ran off with it open.
 *          (`act:lost-scarf:lace`)
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {chalkArrow, scribble} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, thumb, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, type G} from './paint'

type Out = 'snug' | 'tight' | 'undone'
export type Lace = Played<'lost-scarf', 'lace', Out> & {phase: 'stuff' | 'loop' | 'pull'; pt: number; paper: Pt; grab: boolean; ang: number; lastA: number | null; ears: number; from: number | null; at: number; y: number; pull: number; hurt: number; flinch: number}
/** the shoe's mouth and its knot; the circle an ear takes; how far and how fast (picture heights a second) the pull is */
export const LACE = {paper: {x: 0.8, y: 0.86}, mouth: {x: 0.66, y: 0.3, r: 0.17}, knot: {x: 0.42, y: 0.45}, inner: 0.05, loop: 5.3, ears: 2, pull: 0.24, fast: 0.62, runS: 48, breath: 2.8} as const
const angle = (p: Pt): number | null => (apart(p, LACE.knot) < LACE.inner ? null : Math.atan2((p.y - LACE.knot.y) * 1.25, p.x - LACE.knot.x))

function stuff(s: Lace): ActCue[] { s.phase = 'loop'; s.pt = 0; s.grab = false; s.paper = {...LACE.mouth}; bark(s, 'paper'); return ['page', 'sticker'] }
function ear(s: Lace): ActCue[] { s.ears++; s.ang = 0; s.lastA = null; if (s.ears >= LACE.ears) { s.phase = 'pull'; s.pt = 0; bark(s, 'ears'); return ['flick', 'reveal'] } bark(s, 'ear'); return ['flick'] }
function flinch(s: Lace): ActCue[] {
  s.hurt++; s.flinch = 1; s.pull = 0; s.from = null; bark(s, s.hurt > 1 ? 'silent' : 'ow')
  if (s.hurt >= 3) { s.pull = 1; end(s, 'tight'); return ['bounce'] }
  return ['bounce']
}
function tied(s: Lace): ActCue[] { s.pull = 1; s.from = null; end(s, s.hurt > 1 ? 'tight' : 'snug'); bark(s, s.out === 'snug' ? 'snug' : 'silent'); return s.out === 'snug' ? ['objective'] : ['gauge-down'] }

registerVariant<Lace>({
  id: 'lost-scarf', v: 'lace',
  start: o => ({...fresh('lost-scarf', 'lace', o.level), phase: 'stuff', pt: 0, paper: {...LACE.paper}, grab: false, ang: 0, lastA: null, ears: 0, from: null, at: 0, y: 0, pull: 0, hurt: 0, flinch: 0}),
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, LACE.breath)) return s.out === 'snug' && Math.floor((was - s.endT) * 4) !== Math.floor((s.t - s.endT) * 4) && s.t - s.endT > 1 ? ['step'] : []
    s.pt += dt; s.flinch = Math.max(0, s.flinch - dt * 2.2)
    if (was < 0.8 && s.t >= 0.8) bark(s, 'big')
    if (!s.grab && s.phase === 'stuff') { s.paper.x += (LACE.paper.x - s.paper.x) * Math.min(1, dt * 8); s.paper.y += (LACE.paper.y - s.paper.y) * Math.min(1, dt * 8) }
    if (s.phase === 'pull' && s.from === null) s.pull = Math.max(0, s.pull - dt * 0.5)
    if (s.t >= LACE.runS) { end(s, 'undone'); bark(s, 'undone'); return ['whistle'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (s.phase === 'stuff') {
      if (i.k === 'down') { s.grab = apart(i.p, s.paper) < 0.2; return s.grab ? ['page'] : [] }
      if (!s.grab) return []
      s.paper = {...i.p}; if (i.k === 'move') return []
      s.grab = false; return apart(i.p, LACE.mouth) <= LACE.mouth.r ? stuff(s) : []
    }
    if (s.phase === 'loop') {
      if (i.k === 'up') { s.lastA = null; return [] }
      const a = angle(i.p); if (a === null) return []
      if (i.k === 'down' || s.lastA === null) { s.lastA = a; return [] }
      let d = a - s.lastA; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU
      const was = Math.floor(Math.abs(s.ang) * 1.6); s.ang += d; s.lastA = a
      return Math.abs(s.ang) >= LACE.loop ? ear(s) : Math.floor(Math.abs(s.ang) * 1.6) !== was ? ['tick'] : []
    }
    // the pull: the lace follows, and a hand that is in a hurry is felt in the foot
    if (i.k === 'down') { s.from = i.p.y; s.y = i.p.y; s.at = i.t; s.pull = 0; return ['tick'] }
    if (s.from === null) return []
    const dt = (i.t - s.at) / 1000, v = dt > 0.004 ? (i.p.y - s.y) / dt : 0; if (dt > 0.004) { s.y = i.p.y; s.at = i.t }
    if (v > LACE.fast && i.p.y - s.from > 0.05) return flinch(s)
    s.pull = clamp((i.p.y - s.from) / LACE.pull); if (s.pull >= 1) return tied(s)
    if (i.k === 'up') s.from = null
    return []
  },
  tap: s => (s.out ? [] : s.phase === 'stuff' ? stuff(s) : s.phase === 'loop' ? ear(s) : s.pull >= 0.3 ? tied(s) : ((s.pull = 0.9), ['tick'])),
  cancel: s => { s.grab = false; s.lastA = null; s.from = null },
  keys: [{id: 'tie', keys: [' ', 'Enter', 'ArrowDown']}],
  press: (s, _id, on) => (!on || s.out ? [] : s.phase === 'stuff' ? stuff(s) : s.phase === 'loop' ? ear(s) : s.pull >= 0.3 ? tied(s) : ((s.pull = 0.9), ['tick'])),
  demo: () => [{at: 0.3, dur: 1.3, pts: [LACE.paper, {x: 0.78, y: 0.55}, LACE.mouth]}],
  cue: s => (s.out ? {k: ''} : s.phase === 'stuff' ? {k: 'stuff'} : s.phase === 'loop' ? {k: s.ears ? 'loop2' : 'loop', value: Math.abs(s.ang) / LACE.loop} : {k: s.hurt ? 'soft' : 'pull', hot: s.from !== null, value: s.pull}),
  words: s => ({goal: 'story.act.lost-scarf.lace.do', hint: `story.act.lost-scarf.lace.hint.${s.phase}`}),
  result: s => ({grade: s.out === 'snug' && s.hurt === 0 ? 'clean' : 'part', flags: flags('lost-scarf', 'lace', s.out ?? 'undone', {hurt: s.hurt}), keep: null}),
  tier: s => (s.out === 'undone' || s.out === null ? 'missed' : 'scrappy'),
  meter: s => (s.out === 'snug' || s.out === 'tight' ? 1 : s.phase === 'stuff' ? 0 : s.phase === 'loop' ? 0.2 + 0.25 * (s.ears + clamp(Math.abs(s.ang) / LACE.loop)) : 0.7 + 0.3 * s.pull),
  stat: s => ({n: String(s.hurt)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, LACE.breath, still), kx = X(LACE.knot.x), ky = Y(LACE.knot.y)
    // out in the open, whatever room the story is in: it rains, and there are puddles (it rained in a kitchen until 26.12.2026)
    g.fillStyle = lin(g, 0, -H * 0.4, 0, Y(0.3), [[0, LOOK.night], [1, mix(LOOK.night, LOOK.sky, 0.45)]]); g.fillRect(-W, -H, W * 3, H * 1.3); g.fillStyle = mix(LOOK.night, LOOK.cloth, 0.4); for (let i = 0; i < 9; i++) { const w = X(0.16 + 0.1 * hash(i * 5)), x = X(-0.1 + i * 0.14); g.fillRect(x, Y(0.02 - 0.14 * hash(i * 9)), w, Y(0.4)) } g.strokeStyle = alpha(LOOK.steelDark, 0.8); g.lineWidth = 3 * u; for (let i = -4; i < 34; i++) { g.beginPath(); g.moveTo(X(i * 0.035), Y(-0.04)); g.lineTo(X(i * 0.035 + 0.14), Y(0.24)); g.moveTo(X(i * 0.035 + 0.14), Y(-0.04)); g.lineTo(X(i * 0.035), Y(0.24)); g.stroke() }
    // the ground at the height of a shoe: wet, brown, the far legs of the others in the rain
    g.fillStyle = lin(g, 0, Y(0.2), 0, Y(0.6), [[0, alpha(LOOK.dustDark, 0)], [1, mix(LOOK.dustDark, LOOK.night, 0.25)]]); g.fillRect(0, Y(0.2), W, Y(0.8)); for (let i = 0; i < 7; i++) { const x = X(0.04 + i * 0.155 + 0.05 * hash(i)), h = Y(0.16 + 0.08 * hash(i * 3)), st = still ? 0 : Math.sin(now * 3 + i * 2) * 6 * u; g.strokeStyle = alpha(mix(LOOK.night, LOOK.coat1, 0.5 * hash(i)), 0.75); g.lineWidth = 24 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -h * 3); g.lineTo(x + st, Y(0.25)); g.lineTo(x + st + 16 * u, Y(0.255)); g.stroke() }
    g.fillStyle = lin(g, 0, Y(0.6), 0, H, [[0, mix(LOOK.dustDark, LOOK.night, 0.25)], [1, mix(LOOK.dustDark, LOOK.night, 0.6)]]); g.fillRect(0, Y(0.6), W, Y(0.4)); texture(g, '/life/rush/tex/asphalt-albedo.webp', 0, Y(0.25), W, Y(0.75), 0.6, 'soft-light')
    for (const [a, b, r] of [[0.2, 0.9, 0.3], [0.86, 0.76, 0.2]] as const) { g.save(); g.translate(X(a), Y(b)); g.scale(X(r), X(r * 0.2)); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fillStyle = lin(g, 0, -1, 0, 1, [[0, alpha(LOOK.sky, 0.5)], [1, alpha(LOOK.night, 0.7)]]); g.fill(); g.restore(); if (!still) for (let i = 0; i < 3; i++) { const z = (now * 1.1 + i * 0.37 + a) % 1; g.strokeStyle = alpha(LOOK.white, 0.4 * (1 - z)); g.lineWidth = 2.5 * u; g.beginPath(); g.ellipse(X(a + (hash(i + Math.floor(now * 1.1 + i * 0.37 + a)) - 0.5) * r * 1.2), Y(b), X(0.05 * z), X(0.012 * z), 0, 0, TAU); g.stroke() } }
    // he pulls the foot back when it hurts; when it sits, he stamps once and is gone
    const run = s.out === 'snug' || s.out === 'undone' ? ease((k - 0.42) / 0.4) : 0, back = s.flinch * Math.sin(s.flinch * 9) * 14 * u, stamp = s.out === 'snug' && !still ? Math.abs(Math.sin(clamp(k / 0.4) * Math.PI * 2)) * -26 * u : 0
    g.save(); g.translate(back + run * W * 1.2, stamp - run * 60 * u); g.rotate(-run * 0.12)
    shoe(g, W, H, u, s.phase !== 'stuff')
    laces(g, kx, ky, u, s, still ? 0 : now)
    g.restore()
    if (!s.out) {
      if (s.phase === 'stuff') { const p = s.paper; beacon(g, X(LACE.mouth.x), Y(LACE.mouth.y), X(0.1), now, LOOK.white, still); ball(g, X(p.x), Y(p.y), (s.grab ? 78 : 70) * u); if (!s.grab) { g.strokeStyle = alpha(LOOK.paper, 0.6); g.lineWidth = 5 * u; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(X(p.x), Y(p.y) - 84 * u); g.quadraticCurveTo(X(0.86), Y(0.52), X(LACE.mouth.x) + 40 * u, Y(LACE.mouth.y) + 60 * u); g.stroke(); g.setLineDash([]) } }
      else if (s.phase === 'loop') { const dir = s.ang < 0 ? -1 : 1, q = clamp(Math.abs(s.ang) / LACE.loop), r = 150 * u, a0 = s.lastA === null ? -Math.PI / 2 : s.lastA; g.strokeStyle = alpha(LOOK.white, 0.8); g.lineWidth = 9 * u; g.setLineDash([16, 14]); g.beginPath(); g.arc(kx, ky, r, a0, a0 + dir * TAU * (1 - q), dir < 0); g.stroke(); g.setLineDash([]); beacon(g, kx + Math.cos(a0) * r, ky + Math.sin(a0) * r, 34 * u, now, LOOK.white, still); const ax = kx + Math.cos(a0) * r, ay = ky + Math.sin(a0) * r; if (s.lastA !== null) thumb(g, ax, ay, 84 * u, -0.7) }
      else { const y = ky + 70 * u + s.pull * Y(LACE.pull); for (const m of [-1, 1]) thumb(g, kx + m * (118 + 40 * s.pull) * u, y + 26 * u, 84 * u, m * -0.8 + (still ? 0 : Math.sin(now * 2) * 0.01), {flip: m < 0}); if (s.from === null) chalkArrow(g, kx, ky + 190 * u + (still ? 0 : Math.abs(Math.sin(now * 2)) * 14 * u), 44 * u, Math.PI / 2, LOOK.white) }
    }
    // the rain, near
    g.strokeStyle = alpha(LOOK.glass, 0.35); g.lineWidth = 2.6 * u; for (let i = 0; i < 34; i++) { const x = X(hash(i * 3) * 1.1), y = Y(((hash(i * 7) + (still ? 0 : now * (0.9 + 0.5 * hash(i)))) % 1.1) - 0.05); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7 * u, y + 36 * u); g.stroke() }
    if (s.out === 'tight') { g.fillStyle = alpha(LOOK.night, 0.4 * ease(k * 1.5)); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.03)
  },
})
/** a boot that is two sizes too big: worn toe, wet leather, a wool sock that goes in and does not fill it */
function shoe(g: G, W: number, H: number, u: number, full: boolean): void {
  const X = (x: number) => x * W, Y = (y: number) => y * H; g.fillStyle = rad(g, 0, 0, 0, 1, [[0, alpha(LOOK.shadow, 0.7)], [1, alpha(LOOK.shadow, 0)]]); g.save(); g.translate(X(0.48), Y(0.72)); g.scale(X(0.55), Y(0.06)); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore()
  // the leg: a thin shin in a sock that has slid down
  g.fillStyle = lin(g, X(0.56), 0, X(0.78), 0, [[0, LOOK.skinShade], [0.4, LOOK.skin], [1, LOOK.skinShade]]); g.beginPath(); g.moveTo(X(0.585), -H * 0.6); g.lineTo(X(0.765), -H * 0.6); g.lineTo(X(0.75), Y(0.2)); g.lineTo(X(0.605), Y(0.2)); g.fill(); g.fillStyle = lin(g, X(0.56), 0, X(0.78), 0, [[0, LOOK.fabricShade], [0.45, LOOK.fabric], [1, LOOK.fabricShade]]); g.beginPath(); g.moveTo(X(0.575), Y(0.13)); g.quadraticCurveTo(X(0.68), Y(0.105), X(0.775), Y(0.13)); g.lineTo(X(0.765), Y(0.34)); g.lineTo(X(0.585), Y(0.34)); g.fill(); g.strokeStyle = alpha(LOOK.shadow, 0.25); g.lineWidth = 4 * u; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(X(0.578), Y(0.15 + i * 0.028)); g.quadraticCurveTo(X(0.68), Y(0.165 + i * 0.03), X(0.772), Y(0.148 + i * 0.028)); g.stroke() }
  // the hole that is left round the ankle, until there is paper in it
  g.fillStyle = LOOK.shadow; g.beginPath(); g.ellipse(X(0.68), Y(0.315), X(0.175), Y(0.038), -0.04, 0, TAU); g.fill(); if (full) { for (const [a, r] of [[0.545, 34], [0.8, 30]] as const) ball(g, X(a), Y(0.312), r * u) } 
  // the sock goes down INTO it, behind the near edge of the boot (his leg ended in a disc over the hole until 26.12.2026)
  g.fillStyle = lin(g, X(0.56), 0, X(0.78), 0, [[0, LOOK.fabricShade], [0.45, LOOK.fabric], [1, LOOK.fabricShade]]); g.fillRect(X(0.585), Y(0.27), X(0.18), Y(0.1)); g.fillStyle = lin(g, 0, Y(0.28), 0, Y(0.345), [[0, alpha(LOOK.shadow, 0)], [1, alpha(LOOK.shadow, 0.6)]]); g.fillRect(X(0.585), Y(0.28), X(0.18), Y(0.09))
  const body = () => { g.beginPath(); g.moveTo(X(0.5), Y(0.31)); g.quadraticCurveTo(X(0.66), Y(0.375), X(0.86), Y(0.305)); g.bezierCurveTo(X(0.9), Y(0.44), X(0.92), Y(0.56), X(0.89), Y(0.665)); g.lineTo(X(0.1), Y(0.69)); g.bezierCurveTo(X(0.02), Y(0.66), X(0.04), Y(0.56), X(0.14), Y(0.53)); g.bezierCurveTo(X(0.27), Y(0.49), X(0.4), Y(0.42), X(0.5), Y(0.31)); g.closePath() }
  shade(g, 30 * u, 18 * u, 0.65); body(); g.fillStyle = lin(g, 0, Y(0.3), 0, Y(0.7), [[0, LOOK.leather], [0.5, mix(LOOK.leather, LOOK.night, 0.45)], [1, mix(LOOK.leather, LOOK.night, 0.75)]]); g.fill(); noShadow(g); g.save(); body(); g.clip(); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, Y(0.28), W, Y(0.45), 0.55, 'soft-light')
  g.fillStyle = rad(g, X(0.2), Y(0.54), 0, X(0.2), [[0, alpha(LOOK.white, 0.3)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, Y(0.3), W, Y(0.4)); g.fillStyle = alpha(LOOK.dust, 0.55); for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(X(0.06 + 0.86 * hash(i)), Y(0.69 - 0.07 * hash(i * 5) ** 2), 13 * u * hash(i * 3), 8 * u * hash(i * 7), 0, 0, TAU); g.fill() }
  g.strokeStyle = alpha(LOOK.shadow, 0.45); g.lineWidth = 5 * u; g.beginPath(); g.moveTo(X(0.21), Y(0.505)); g.quadraticCurveTo(X(0.29), Y(0.6), X(0.24), Y(0.7)); g.moveTo(X(0.7), Y(0.35)); g.quadraticCurveTo(X(0.66), Y(0.52), X(0.74), Y(0.68)); g.stroke(); g.setLineDash([9, 7]); g.strokeStyle = alpha(LOOK.brassHi, 0.55); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(X(0.226), Y(0.5)); g.quadraticCurveTo(X(0.306), Y(0.6), X(0.256), Y(0.7)); g.stroke(); g.setLineDash([]); g.restore()
  // the tongue and the sole with its studs
  rr(g, X(0.012), Y(0.672), X(0.9), Y(0.034), 14 * u); g.fillStyle = lin(g, 0, Y(0.67), 0, Y(0.71), [[0, LOOK.paperDark], [1, LOOK.night]]); g.fill(); for (const x of [0.12, 0.25, 0.4, 0.7, 0.83]) { g.fillStyle = LOOK.steelDark; g.beginPath(); g.moveTo(X(x) - 19 * u, Y(0.703)); g.lineTo(X(x) + 19 * u, Y(0.703)); g.lineTo(X(x) + 11 * u, Y(0.735)); g.lineTo(X(x) - 11 * u, Y(0.735)); g.fill() }
}
/** the laces up the front of it, and the knot: open ends, one ear, two ears, pulled */
function laces(g: G, x: number, y: number, u: number, s: Lace, now: number): void {
  const line = (path: () => void, w = 15) => { g.lineCap = 'round'; g.lineJoin = 'round'; shade(g, 9 * u, 6 * u, 0.6); path(); g.strokeStyle = LOOK.paperShade; g.lineWidth = w * u; g.stroke(); noShadow(g); path(); g.strokeStyle = alpha(LOOK.white, 0.75); g.lineWidth = w * 0.4 * u; g.stroke(); path(); g.strokeStyle = alpha(LOOK.shadow, 0.24); g.lineWidth = w * u; g.setLineDash([3, 6]); g.stroke(); g.setLineDash([]) }
  // three rows between the eyelets, down the slope of the boot
  for (let i = 0; i < 3; i++) { const a = i * 52 * u, b = i * 35 * u; disc(g, x - 86 * u - a, y + 10 * u + b, 9 * u, LOOK.brassHi); disc(g, x + 38 * u - a, y + 96 * u + b, 9 * u, LOOK.brassHi); line(() => { g.beginPath(); g.moveTo(x - 86 * u - a, y + 10 * u + b); g.lineTo(x + 38 * u - a, y + 96 * u + b) }, 13) }
  const tight = s.pull, sway = Math.sin(now * 1.6) * 6 * u, grow = clamp(Math.abs(s.ang) / LACE.loop)
  const ear = (m: number, q: number) => { if (q <= 0.03) return; const l = (128 - 26 * tight) * q * u, h = (74 - 22 * tight) * q * u; line(() => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + m * l * 0.6, y - h * 1.5, x + m * l * 1.5, y - h * 0.9 + sway * 0.4, x + m * l * 1.15, y + h * 0.18); g.bezierCurveTo(x + m * l * 0.9, y + h * 0.7, x + m * l * 0.3, y + h * 0.3, x, y) }) }
  ear(-1, s.ears > 0 ? 1 : s.phase === 'loop' ? grow : 0); ear(1, s.ears > 1 ? 1 : s.ears === 1 ? grow : 0)
  for (const m of [-1, 1]) { const loose = m < 0 ? s.ears < 1 : s.ears < 2, dx = (loose ? 118 : 52) * u, dy = (loose ? 104 : 96 + 40 * tight) * u; line(() => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + m * dx * 0.5, y + 14 * u, x + m * dx * 0.7, y + dy * 0.7, x + m * dx + sway * (loose ? 1 : 0.3), y + dy) }, 13) }
  shade(g, 10 * u, 6 * u, 0.6); rr(g, x - (25 - 6 * tight) * u, y - (21 - 5 * tight) * u, (50 - 12 * tight) * u, (42 - 10 * tight) * u, 15 * u); g.fillStyle = LOOK.paperShade; g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.shadow, 0.35); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - 10 * u, y - 16 * u); g.quadraticCurveTo(x + 5 * u, y, x - 7 * u, y + 17 * u); g.stroke()
}
/** a ball of newspaper */
function ball(g: G, x: number, y: number, r: number): void {
  shade(g, r * 0.25, r * 0.14, 0.55); g.beginPath(); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, q = r * (0.84 + 0.24 * hash(i * 3)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fillStyle = rad(g, x - r * 0.3, y - r * 0.35, r * 0.1, r * 1.2, [[0, LOOK.paper], [1, LOOK.paperDark]]); g.fill(); noShadow(g); g.save(); g.clip(); g.translate(x, y); g.rotate(0.5); scribble(g, -r * 0.75, -r * 0.55, r * 1.5, 5, r * 0.26, alpha(LOOK.inkDark, 0.42), 7); g.restore(); g.strokeStyle = alpha(LOOK.shadow, 0.3); g.lineWidth = r * 0.05; for (let i = 0; i < 5; i++) { const a = hash(i * 9) * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15); g.lineTo(x + Math.cos(a + 0.5) * r * 0.85, y + Math.sin(a + 0.5) * r * 0.85); g.stroke() }
}
