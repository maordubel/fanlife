/**
 * LIFE · the hood — NO NAME (guarantee-sign, `nameless`): the songwriter's reverse day. The song is on the page, and under
 * it one word and a line to sign on. The pen wants the line. He draws it down, away from the page, three times, while they
 * tell him why he should write at least something; and the line stays empty. That is the full ending: the page goes from
 * hand to hand, and one day a boy says it was always there.
 *
 *   PLAY   swipe the pen down, off the line. It pulls back harder each time. Or write along the line, and it is signed.
 *   ENDS   nobody's name; his name; the page was taken before he decided. (`act:guarantee-sign:nameless`)
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {paintedWord} from '../variant-words'
import {farStand, clubOf, lettering, place, scribble} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, reach, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, grain, lin, noShadow, paper, rad, shade, tabletop, vignette} from './paint'
import {sprite} from './sprites'

type Out = 'nameless' | 'signed' | 'taken'
export type NoName = Played<'guarantee-sign', 'nameless', Out> & {pen: Pt; from: Pt | null; down: number; pulls: number; ink: number}
/** the line to sign on; how far down each pull has to go; how much of the finger the pen follows (it is heavy) */
export const NAMELESS = {y: 0.6, x0: 0.24, x1: 0.8, pull: [0.13, 0.18, 0.24], heavy: [0.9, 0.72, 0.58], takeS: 34, breath: 4.2} as const
const ASKS = ['initial', 'proud', 'sure'] as const
const home = (s: NoName): Pt => ({x: NAMELESS.x0 + (NAMELESS.x1 - NAMELESS.x0) * s.ink, y: NAMELESS.y})

function drop(s: NoName): ActCue[] {
  s.pulls++; s.from = null; s.down = 0
  if (s.pulls >= NAMELESS.pull.length) { s.pen = {x: 0.72, y: 1.2}; end(s, 'nameless'); bark(s, 'empty'); return ['flick', 'objective'] }
  s.pen = home(s); bark(s, ASKS[s.pulls]!); return ['dip', 'step']
}
const sign = (s: NoName): ActCue[] => { end(s, 'signed'); bark(s, 'signed'); return ['stamp', 'keep'] }

registerVariant<NoName>({
  id: 'guarantee-sign', v: 'nameless',
  start: o => ({...fresh('guarantee-sign', 'nameless', o.level), pen: {x: NAMELESS.x0, y: NAMELESS.y}, from: null, down: 0, pulls: 0, ink: 0}),
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, NAMELESS.breath)) return s.out === 'nameless' && was - s.endT < 1.7 && s.t - s.endT >= 1.7 ? ['crowd-murmur'] : s.out === 'nameless' && was - s.endT < 3 && s.t - s.endT >= 3 ? ['clap'] : []
    if (was < 0.9 && s.t >= 0.9) bark(s, ASKS[0])
    if (!s.from) { s.pen.x += (home(s).x - s.pen.x) * Math.min(1, dt * 8); s.pen.y += (home(s).y - s.pen.y) * Math.min(1, dt * 8); s.down = Math.max(0, s.down - dt * 2) }
    if (s.t >= NAMELESS.takeS) { end(s, 'taken'); bark(s, 'taken'); return ['page'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { if (apart(i.p, s.pen) > 0.3) return []; s.from = {...i.p}; return ['tick'] }
    if (!s.from) return []
    const n = s.pulls, dx = i.p.x - s.from.x, dy = (i.p.y - s.from.y) * NAMELESS.heavy[n]!, h = home(s)
    // along the line it writes; down, it lets go of the page
    if (dx > 0.03 && Math.abs(i.p.y - s.from.y) < 0.05) { const was = Math.floor(s.ink * 8); s.ink = clamp(s.ink + dx / (NAMELESS.x1 - NAMELESS.x0)); s.from = {...i.p}; s.pen = home(s); if (s.ink >= 0.98) return sign(s); return Math.floor(s.ink * 8) !== was ? ['brush'] : [] }
    s.down = clamp(dy / NAMELESS.pull[n]!); s.pen = {x: h.x + dx * 0.25, y: h.y + Math.max(0, dy)}
    if (s.down >= 1) return drop(s)
    if (i.k === 'up') s.from = null
    return []
  },
  tap: s => (s.out ? [] : drop(s)),
  cancel: s => { s.from = null },
  keys: [{id: 'down', keys: ['ArrowDown', 's', ' ', 'Enter']}, {id: 'write', keys: ['ArrowRight', 'd']}],
  press: (s, id, on) => { if (!on || s.out) return []; if (id === 'down') return drop(s); s.ink = clamp(s.ink + 0.2); return s.ink >= 0.98 ? sign(s) : ['brush'] },
  demo: () => [{at: 0.5, dur: 1, pts: [{x: 0.26, y: 0.6}, {x: 0.28, y: 0.7}, {x: 0.3, y: 0.82}]}],
  cue: s => (s.out ? {k: ''} : s.from && s.down > 0.05 ? {k: 'more', hot: s.down > 0.6, value: s.down} : {k: s.pulls ? 'again' : 'down', value: s.pulls / 3}),
  words: () => ({goal: 'story.act.guarantee-sign.nameless.do', hint: 'story.act.guarantee-sign.nameless.hint'}),
  result: s => ({grade: s.out === 'nameless' && s.ink < 0.05 ? 'clean' : 'part', flags: flags('guarantee-sign', 'nameless', s.out ?? 'taken', {ink: s.ink >= 0.05}), keep: null}),
  tier: s => (s.out === 'taken' || s.out === null ? 'missed' : 'scrappy'),
  meter: s => (s.out === 'nameless' || s.out === 'signed' ? 1 : (s.pulls + s.down * 0.9) / NAMELESS.pull.length),
  stat: s => ({n: String(s.pulls)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, NAMELESS.breath - 0.4, still), pass = s.out === 'nameless' ? ease((k - 0.24) / 0.3) : 0
    place(g, W, H, fx, 0.7); tabletop(g, W, H, {lamp: {x: 0.5, y: 0.4}, seed: 8})
    g.fillStyle = rad(g, X(0.5), Y(0.42), X(0.2), X(0.95), [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.7)]]); g.fillRect(0, 0, W, H)
    // the table goes away and a whole stand is there: the page is over their heads, small, and still going
    if (pass > 0) { g.save(); g.globalAlpha = pass; g.fillStyle = LOOK.night; g.fillRect(0, 0, W, H); farStand(g, W, Y(0.08), Y(0.62), still ? 0 : now, still, clubOf(ink), 0.8); g.fillStyle = lin(g, 0, Y(0.5), 0, H, [[0, alpha(LOOK.night, 0)], [0.5, LOOK.night]]); g.fillRect(0, Y(0.5), W, Y(0.5)); g.restore() }
    const run = still ? 0.5 : clamp((k - 0.45) / 0.55), px = X(0.5 + pass * (0.26 - 0.52 * run)), py = Y(0.47 + pass * (0.13 - 0.16 * Math.sin(run * Math.PI))), sc = 1 - 0.55 * pass, rot = -0.025 + pass * (0.12 * Math.sin(run * 9))
    if (pass > 0.2) for (let i = 0; i < 4; i++) reach(g, i % 2 ? 'palm' : 'palm-boy', X(0.14 + i * 0.24), Y(0.83 - 0.07 * Math.max(0, 1 - Math.abs(px / W - (0.14 + i * 0.24)) * 4)), Y(0.42), (i - 1.5) * 0.09, {sleeve: [LOOK.coat1, LOOK.coat4, LOOK.coat3, LOOK.coat2][i], alpha: pass, flip: i > 1})
    g.save(); g.translate(px, py); g.rotate(rot); g.scale(sc, sc); g.translate(-X(0.5), -Y(0.47))
    paper(g, X(0.5), Y(0.45), X(0.8), Y(0.64), {lift: 0.2 + pass}); g.strokeStyle = alpha(LOOK.paperDark, 0.45); g.lineWidth = 2; g.beginPath(); g.moveTo(X(0.1), Y(0.452)); g.lineTo(X(0.9), Y(0.45)); g.stroke()
    // four lines he wrote, twice over, and what he struck out
    scribble(g, X(0.19), Y(0.19), X(0.58), 4, Y(0.047), LOOK.inkBlue, 5); scribble(g, X(0.19), Y(0.4), X(0.52), 2, Y(0.047), LOOK.inkBlue, 11); g.strokeStyle = alpha(LOOK.inkBlue, 0.7); g.lineWidth = 6 * u; g.beginPath(); g.moveTo(X(0.18), Y(0.447)); g.lineTo(X(0.48), Y(0.44)); g.stroke()
    lettering(g, paintedWord('story.act.guarantee-sign.nameless.w.by'), X(0.5), Y(0.525), 38 * u, alpha(LOOK.inkDark, 0.8), X(0.5))
    const glow = s.out === 'nameless' ? ease(k / 0.2) * (1 - pass * 0.4) : 0; if (glow > 0) { g.fillStyle = rad(g, 0, 0, 0, 1, [[0, alpha(LOOK.glowSoft, 0.75 * glow)], [1, alpha(LOOK.glowSoft, 0)]]); g.save(); g.translate(X(0.52), Y(NAMELESS.y)); g.scale(X(0.4), Y(0.06)); g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore() }
    g.strokeStyle = LOOK.inkDark; g.lineWidth = 4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(NAMELESS.x0 - 0.03), Y(NAMELESS.y + 0.02)); g.lineTo(X(NAMELESS.x1 + 0.03), Y(NAMELESS.y + 0.02)); g.stroke()
    // what he wrote before he thought again
    if (s.ink > 0) { g.strokeStyle = LOOK.inkBlue; g.lineWidth = 8 * u; g.beginPath(); for (let i = 0; i <= 60 * s.ink; i++) { const q = i / 60; g[i ? 'lineTo' : 'moveTo'](X(NAMELESS.x0 + (NAMELESS.x1 - NAMELESS.x0) * q), Y(NAMELESS.y + Math.sin(q * 30) * 0.018 * (1 - q * 0.4))) } g.stroke() }
    // a pen that waits on a line leaves a blot, and it grows
    if (!s.out && !s.ink) disc(g, X(NAMELESS.x0), Y(NAMELESS.y + 0.012), (4 + Math.min(9, s.t * 0.5)) * u, alpha(LOOK.inkBlue, 0.85))
    g.restore()
    if (s.out !== 'nameless' || k < 0.12) {
      const fx0 = X(s.pen.x), fy = Y(s.pen.y), strain = s.from && !still ? Math.sin(now * 40) * 2.4 * u * s.down : 0
      if (s.from && s.down > 0) { g.strokeStyle = alpha(LOOK.inkBlue, 0.5 * (1 - s.down)); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(X(home(s).x), Y(NAMELESS.y)); g.lineTo(fx0, fy); g.stroke() }
      if (!s.from && !s.out) { beacon(g, fx0, fy, 34 * u, now, LOOK.stampRed, still); const q = still ? 0.5 : (now * 0.8) % 1; g.strokeStyle = alpha(LOOK.paper, 0.85 * (1 - q)); g.lineWidth = 8 * u; g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const y = fy + (90 + 50 * q + i * 30) * u; g.beginPath(); g.moveTo(fx0 - 24 * u, y); g.lineTo(fx0, y + 22 * u); g.lineTo(fx0 + 24 * u, y); g.stroke() } }
      shade(g, 14 * u, 10 * u, 0.5); sprite(g, 'pen', fx0 + X(0.115) + strain, fy + 6 * u, {h: Y(0.24)}); noShadow(g)
    }
    if (s.out === 'taken') { reach(g, 'palm', X(1.1 - 0.35 * ease(k * 2)), Y(0.4), Y(0.5), -Math.PI / 2, {sleeve: LOOK.coat2}); g.fillStyle = alpha(LOOK.night, 0.35 * k); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.42); grain(g, W, H, 0.03)
  },
})
