/**
 * LIFE · the hood — FORTY SECONDS OF NOTHING (touchline-mic, `silence`): the broadcaster's reverse day. The light is red, a
 * bad day for the club, and everybody waits for his voice. He closes his thumb over the mouth of the microphone. Not the
 * switch: the thumb. For forty seconds there is a bird, an engine, a thud, and people who try to make him say something.
 *
 *   PLAY   hold. Letting go is speaking. A finger that slips may come back within a breath.
 *   REST   somebody whose hand cannot hold may tap once to close and once to open.
 *   ENDS   forty whole seconds; forty with a breath in them; he spoke. (`act:touchline-mic:silence`, `:held` in seconds)
 */
import type {ActCue} from '../acts'
import {bark, registerVariant} from '../registry'
import {place, scribble} from './ground'
import {apart, clamp, ease, end, flags, fresh, holding, outro, over, reach, thumb, type Played} from './kit'
import {LOOK} from './look'
import {alpha, disc, grain, lin, mix, noShadow, paper, rad, rr, shade, TAU, vignette, type G} from './paint'
import {prop, sprite} from './sprites'

type Out = 'forty' | 'breath' | 'spoke'
export type Silence = Played<'touchline-mic', 'silence', Out> & {down: boolean; latch: boolean; quiet: number; open: number; slips: number; full: boolean; cover: number}
export const SILENCE = {holdS: 40, breathS: 1.25, waitS: 9, afterS: 5, mic: {x: 0.5, y: 0.4, r: 0.24}, breath: 2.8} as const
/** what happens around him, by the second of the silence: a sound that is not him, or somebody who cannot stand it */
export const AROUND: readonly {at: number; k: string; ev: ActCue[]}[] = [
  {at: 4, k: 'bird', ev: ['page']}, {at: 9, k: 'wave', ev: ['tick']}, {at: 14.5, k: 'engine', ev: ['bus']}, {at: 20, k: 'paper', ev: ['page']},
  {at: 25.5, k: 'phone', ev: ['phone']}, {at: 30, k: 'ask', ev: ['step']}, {at: 34.5, k: 'thud', ev: ['bounce']}, {at: 37, k: 'caps', ev: ['crowd-murmur']},
]
const shut = (s: Silence): boolean => s.down || s.latch
function close(s: Silence): ActCue[] { s.down = true; if (s.quiet > 0 && s.open > 0) { s.slips++; bark(s, 'breath') } s.open = 0; return ['click'] }

registerVariant<Silence>({
  id: 'touchline-mic', v: 'silence',
  start: o => ({...fresh('touchline-mic', 'silence', o.level), down: false, latch: false, quiet: 0, open: 0, slips: 0, full: false, cover: 0}),
  step: (s, dt) => {
    s.cover = clamp(s.cover + (shut(s) ? 1 : -1) * dt * 7)
    if (over(s, dt, SILENCE.breath)) return []
    if (!shut(s)) {
      if (s.full) { end(s, s.slips ? 'breath' : 'forty'); bark(s, 'thanks'); return ['objective'] }
      s.open += dt
      // before he has closed it at all they only wait; after that, an open microphone is a man who speaks
      if (s.quiet === 0 ? s.open >= SILENCE.waitS : s.open >= SILENCE.breathS) { end(s, 'spoke'); bark(s, 'spoke'); return ['crowd-murmur'] }
      return []
    }
    const was = s.quiet; s.quiet += dt
    if (!s.full && s.quiet >= SILENCE.holdS) { s.full = true; bark(s, 'full'); return ['tune'] }
    if (s.quiet >= SILENCE.holdS + SILENCE.afterS) { s.down = false; s.latch = false; return [] }
    const e = AROUND.find(q => was < q.at && s.quiet >= q.at); if (e) { bark(s, e.k); return e.ev }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { if (s.latch) { s.latch = false; s.down = false; return ['click'] } return apart(i.p, SILENCE.mic) <= SILENCE.mic.r + 0.08 ? close(s) : [] }
    // the thumb rolls a little and that is fine; off the microphone it is off
    if (i.k === 'move') { if (s.down && apart(i.p, SILENCE.mic) > SILENCE.mic.r + 0.16) s.down = false; return [] }
    s.down = false; return []
  },
  tap: s => { if (s.out) return []; if (shut(s)) { s.latch = false; s.down = false; return ['click'] } const ev = close(s); s.latch = true; s.down = false; return ev },
  // a call that takes the glass away is not him speaking: the thumb stays where it was
  cancel: s => { if (s.down) { s.down = false; s.latch = true } },
  keys: [{id: 'hold', keys: [' ', 'Enter'], hold: true}],
  press: (s, _id, on) => { if (s.out) return []; if (on) return shut(s) ? [] : close(s); s.down = false; return ['click'] },
  demo: () => [{at: 0.5, dur: 2.05, pts: [{x: 0.5, y: 0.4}, {x: 0.505, y: 0.405}]}],
  cue: s => (s.out ? {k: ''} : s.full ? {k: 'lift', hot: true, value: 1} : !shut(s) ? {k: s.quiet > 0 ? 'back' : 'close', hot: s.quiet > 0} : {k: s.quiet < 6 ? 'stay' : s.quiet > 30 ? 'last' : '', value: s.quiet / SILENCE.holdS}),
  words: s => ({goal: 'story.act.touchline-mic.silence.do', hint: `story.act.touchline-mic.silence.hint${shut(s) ? '.hold' : ''}`}),
  result: s => ({grade: s.out === 'forty' ? 'clean' : 'part', flags: flags('touchline-mic', 'silence', s.out ?? 'spoke', {held: Math.min(SILENCE.holdS, Math.round(s.quiet))}), keep: null}),
  tier: s => (s.out === 'breath' || s.quiet >= SILENCE.holdS * 0.6 ? 'scrappy' : 'missed'),
  meter: s => clamp(s.quiet / SILENCE.holdS),
  stat: s => ({n: String(Math.min(SILENCE.holdS, Math.round(s.quiet)))}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, q = s.quiet, k = outro(s, SILENCE.breath, still), hush = clamp(q / 8) * s.cover
    place(g, W, H, fx, 0.5 + 0.2 * hush, LOOK.room)
    // the people round the desk: each comes in to ask, and at the end each of them stops too
    const come = (from: number, to: number) => ease(clamp((q - from) / 0.9)) * (1 - ease(clamp((q - to) / 1.2))), calm = q > 37 ? 1 : 0
    sprite(g, 'f-near', X(-0.02 + 0.17 * come(9, 19.5) + (calm ? 0.12 * ease((q - 37) / 1.2) : 0)), Y(0.8), {h: Y(0.62), tint: LOOK.coat1, alpha: 0.96}); if (come(9, 19.5) > 0.05) reach(g, 'palm', X(0.29), Y(0.61 - (still ? 0 : 0.012 * Math.sin(now * 7))), Y(0.3) * come(9, 19.5), 0.35, {sleeve: LOOK.coat1})
    sprite(g, 'f-star', X(1.04 - 0.17 * come(30, 37) - (calm ? 0.12 * ease((q - 37) / 1.2) : 0)), Y(0.8), {h: Y(0.62), tint: LOOK.coat4, alpha: 0.96})
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, alpha(LOOK.night, 0.15 + 0.35 * hush)], [1, alpha(LOOK.night, 0.55 + 0.25 * hush)]]); g.fillRect(0, 0, W, H)
    // the light that says everybody hears this, and the needle that shows how little there is to hear
    const on = !s.out || s.out !== 'spoke'; shade(g, 14 * u, 6 * u, 0.6); rr(g, X(0.37), Y(0.03), X(0.26), Y(0.065), 12 * u); g.fillStyle = LOOK.night; g.fill(); noShadow(g); rr(g, X(0.38), Y(0.038), X(0.24), Y(0.049), 9 * u); g.fillStyle = on ? LOOK.enamelHi : LOOK.enamelDark; g.fill(); for (let i = 0; i < 3; i++) for (const m of [-1, 1]) { g.strokeStyle = alpha(LOOK.white, 0.9); g.lineWidth = 5 * u; g.beginPath(); const a = m < 0 ? Math.PI : 0; g.arc(X(0.5), Y(0.0625), (14 + i * 15) * u, a - 0.6, a + 0.6); g.stroke() } disc(g, X(0.5), Y(0.0625), 7 * u, LOOK.white)
    g.fillStyle = rad(g, X(0.5), Y(0.06), 0, X(0.75), [[0, alpha(LOOK.glowDeep, on ? 0.42 : 0.1)], [1, alpha(LOOK.glowDeep, 0)]]); g.fillRect(0, 0, W, Y(0.6))
    desk(g, W, H, u); needle(g, X(0.17), Y(0.885), u, s, now, still)
    if (q > 20 && !s.out) { const z = ease((q - 20) / 0.8); paper(g, X(1.18 - 0.36 * z), Y(0.87), X(0.3), Y(0.17), {rot: -0.09, lift: 0.4}); g.save(); g.translate(X(1.18 - 0.36 * z), Y(0.87)); g.rotate(-0.09); scribble(g, -X(0.11), -Y(0.045), X(0.22), 3, Y(0.042), LOOK.stampRed, 4); g.restore() }
    if (q > 25.5 && q < 30 && !s.out) { const z = still ? 0 : Math.sin(now * 40) * 4 * u; prop(g, 'propPhone2010', X(0.42) + z, Y(0.93), Y(0.17), 1.2); disc(g, X(0.42) + z, Y(0.93), X(0.09), alpha(LOOK.sky, 0.18)) }
    // the microphone, and the thumb over its mouth. Over the last ten seconds the thumb is the heaviest thing he ever held
    const tired = clamp((q - 28) / 12) * (still || s.full ? 0 : 1), sh = Math.sin(now * 23) * 3.4 * u * tired, mx = X(SILENCE.mic.x) + sh * 0.4, my = Y(SILENCE.mic.y)
    mic(g, mx, my, u)
    if (!s.out && !shut(s)) { const z = still ? 0.5 : (now * 1.3) % 1; g.strokeStyle = alpha(LOOK.paper, 0.9 * (1 - z)); g.lineWidth = 7 * u; g.beginPath(); g.arc(mx, my, X(0.2 + 0.09 * z), 0, TAU); g.stroke() }
    if (q > 0) holding(g, mx, my, X(0.262), q / SILENCE.holdS, s.full ? ink.accent : LOOK.paper)
    fist(g, mx, my, u); const c = ease(s.cover); thumb(g, mx + X(0.012) + sh + X(0.2) * (1 - c), my + Y(0.005) + Y(0.15) * (1 - c), X(0.235), -0.5 + 0.5 * (1 - c), LOOK.skin)
    if (c < 0.4 && !s.out && s.quiet > 0 && !still) for (let i = 0; i < 3; i++) { const z = (now * 1.6 + i / 3) % 1; g.strokeStyle = alpha(LOOK.glow, 0.8 * (1 - z)); g.lineWidth = 6 * u; g.beginPath(); g.arc(mx, my, X(0.2 + 0.4 * z), 0, TAU); g.stroke() }
    if (s.out === 'forty' || s.out === 'breath') { g.fillStyle = rad(g, X(0.5), Y(0.35), 0, X(0.9), [[0, alpha(LOOK.glowSoft, 0.32 * ease(k * 1.6))], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.45 + 0.2 * hush); grain(g, W, H, 0.03)
  },
})
/** the head of the microphone from the front: a steel net, a ring, the body, and the switch he does not use */
function mic(g: G, x: number, y: number, u: number): void {
  const r = 138 * u; shade(g, 34 * u, 18 * u, 0.7); g.beginPath(); g.moveTo(x - 74 * u, y + r * 0.8); g.lineTo(x - 56 * u, y + 520 * u); g.lineTo(x + 56 * u, y + 520 * u); g.lineTo(x + 74 * u, y + r * 0.8); g.closePath(); g.fillStyle = lin(g, x - 74 * u, 0, x + 74 * u, 0, [[0, LOOK.night], [0.32, LOOK.steelDark], [1, LOOK.night]]); g.fill()
  disc(g, x, y, r, LOOK.steelDark); noShadow(g); g.save(); g.beginPath(); g.arc(x, y, r * 0.96, 0, TAU); g.clip(); g.fillStyle = rad(g, x - r * 0.35, y - r * 0.4, r * 0.1, r * 1.35, [[0, LOOK.chrome], [0.5, LOOK.steel], [1, LOOK.night]]); g.fillRect(x - r, y - r, r * 2, r * 2)
  g.strokeStyle = alpha(LOOK.night, 0.6); g.lineWidth = 3.4 * u; for (let i = -11; i <= 11; i++) { const q = i * 15 * u; g.beginPath(); g.moveTo(x + q - r, y - r); g.quadraticCurveTo(x + q * 1.15, y, x + q + r, y + r); g.moveTo(x + q + r, y - r); g.quadraticCurveTo(x + q * 1.15, y, x + q - r, y + r); g.stroke() }
  g.strokeStyle = alpha(LOOK.white, 0.18); g.lineWidth = 1.6 * u; for (let i = -11; i <= 11; i++) { const q = i * 15 * u + 2 * u; g.beginPath(); g.moveTo(x + q - r, y - r); g.quadraticCurveTo(x + q * 1.15, y, x + q + r, y + r); g.stroke() } g.restore()
  g.strokeStyle = LOOK.chromeDark; g.lineWidth = 18 * u; g.beginPath(); g.arc(x, y, r * 0.99, 0.3, Math.PI - 0.3); g.stroke(); g.strokeStyle = alpha(LOOK.chromeHi, 0.6); g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, r * 1.02, 0.5, Math.PI - 0.5); g.stroke()
  rr(g, x - 13 * u, y + 262 * u, 26 * u, 58 * u, 12 * u); g.fillStyle = LOOK.shadow; g.fill(); rr(g, x - 10 * u, y + 265 * u, 20 * u, 27 * u, 9 * u); g.fillStyle = LOOK.chrome; g.fill()
}
/** the other fingers, round the body of it */
function fist(g: G, x: number, y: number, u: number): void {
  for (let i = 3; i >= 0; i--) { const fy = y + (196 + i * 62) * u, w = (116 - i * 5) * u; shade(g, 12 * u, 8 * u, 0.55); rr(g, x - w * 0.86, fy - 31 * u, w * 1.72, 60 * u, 30 * u); g.fillStyle = lin(g, 0, fy - 31 * u, 0, fy + 30 * u, [[0, LOOK.skinHi], [0.35, LOOK.skin], [1, LOOK.skinShade]]); g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.skinShade, 0.55); g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(x - w * 0.2, fy - 20 * u); g.quadraticCurveTo(x - w * 0.14, fy, x - w * 0.2, fy + 18 * u); g.stroke() }
}
function desk(g: G, W: number, H: number, u: number): void {
  const y = H * 0.78; shade(g, 26 * u, -10 * u, 0.6); g.fillStyle = lin(g, 0, y, 0, H, [[0, mix(LOOK.felt, LOOK.night, 0.35)], [1, LOOK.night]]); g.fillRect(0, y, W, H - y); noShadow(g); g.fillStyle = alpha(LOOK.woodLight, 0.7); g.fillRect(0, y, W, 6 * u)
}
/** the needle of the desk: with the thumb on it, it only moves for the world */
function needle(g: G, x: number, y: number, u: number, s: Silence, now: number, still: boolean): void {
  const w = 176 * u, h = 118 * u, near = AROUND.reduce((a, e) => { const d = s.quiet - e.at; return d >= 0 && d < 1.6 ? Math.max(a, 1 - d / 1.6) : a }, 0), loud = s.out === 'spoke' ? 0.85 : !shut(s) ? 0.55 + (still ? 0 : 0.15 * Math.sin(now * 13)) : 0.04 + near * 0.32
  shade(g, 14 * u, 8 * u, 0.6); rr(g, x - w / 2, y - h / 2, w, h, 10 * u); g.fillStyle = LOOK.bakelite; g.fill(); noShadow(g); rr(g, x - w * 0.44, y - h * 0.4, w * 0.88, h * 0.7, 6 * u); g.fillStyle = LOOK.paper; g.fill()
  const cx = x, cy = y + h * 0.26, r = h * 0.56; g.lineWidth = 3 * u; for (let i = 0; i <= 10; i++) { const a = -Math.PI * 0.82 + i / 10 * Math.PI * 0.64; g.strokeStyle = i > 7 ? LOOK.stampRed : LOOK.inkDark; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke() }
  const a = -Math.PI * 0.82 + clamp(loud) * Math.PI * 0.64; g.strokeStyle = LOOK.inkDark; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95); g.stroke(); disc(g, cx, cy, 7 * u, LOOK.inkDark)
}
