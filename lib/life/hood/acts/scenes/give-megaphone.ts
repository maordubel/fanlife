/**
 * LIFE · the hood — THE CHILD BEHIND YOU (keepsake-give, `megaphone`): the leader's reverse day. He stands with his back to
 * nobody for the first time: the megaphone is still warm from his hand, and behind him a child knows every word. He holds
 * it out behind him without turning round. Two small tugs, and he lets go.
 *
 *   PLAY   draw the megaphone down, behind you. Wait for the second tug. Let go.
 *   ENDS   passed on; dropped (he let go of it into nobody's hand); kept (his hand did not open).
 *          (`act:keepsake-give:megaphone`)
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {clubOf, FACES, farStand, pitch, place} from './ground'
import {apart, clamp, ease, end, flags, fresh, holds, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, grain, lin, mix, noShadow, rad, rr, shade, TAU, vignette, type G} from './paint'
import {sprite, type SpriteId} from './sprites'

type Out = 'passed' | 'dropped' | 'kept'
export type GiveMegaphone = Played<'keepsake-give', 'megaphone', Out> & {p: Pt; held: boolean; behind: number; tugs: number; jerk: number; turn: number; turned: boolean; falls: number}
/** where it is in his hand, how far down is "behind him", when the small hand tugs and how long he may still hold on */
export const MEGA = {rest: {x: 0.5, y: 0.5}, line: 0.8, tug: [1.1, 2.1], holdS: 6, idleS: 26, breath: 3.2} as const
const pass = (s: GiveMegaphone): ActCue[] => { end(s, 'passed'); s.held = false; bark(s, 'passed'); return ['keep', 'horn'] }

registerVariant<GiveMegaphone>({
  id: 'keepsake-give', v: 'megaphone',
  start: o => ({...fresh('keepsake-give', 'megaphone', o.level), p: {...MEGA.rest}, held: false, behind: 0, tugs: 0, jerk: 0, turn: 0, turned: false, falls: 0}),
  step: (s, dt) => {
    const was = s.t; s.jerk = Math.max(0, s.jerk - dt * 3); if (over(s, dt, MEGA.breath)) return s.out === 'passed' && was - s.endT < 1.4 && s.t - s.endT >= 1.4 ? ['crowd-roar'] : []
    if (was < 1 && s.t >= 1) bark(s, 'knows')
    if (!s.held) { toward(s.p, MEGA.rest, Math.min(1, dt * 6)); s.turn += (0 - s.turn) * Math.min(1, dt * 5) }
    if (s.held && s.p.y >= MEGA.line) {
      const b = s.behind; s.behind += dt
      for (const [n, at] of MEGA.tug.entries()) if (b < at && s.behind >= at) { s.tugs = n + 1; s.jerk = 1; bark(s, n ? 'tug2' : 'tug1'); return ['step'] }
      if (s.behind >= MEGA.holdS) { end(s, 'kept'); bark(s, 'kept'); return ['gauge-down'] }
    } else if (s.behind > 0 && s.tugs === 0) s.behind = 0
    if (s.t >= MEGA.idleS && !s.held) { end(s, 'kept'); bark(s, 'kept'); return ['crowd-murmur'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { if (apart(i.p, s.p) > 0.3) return []; s.held = true; return ['click'] }
    if (!s.held) return []
    s.p = {x: 0.5 + (i.p.x - 0.5) * 0.55, y: clamp(i.p.y, 0.36, 0.95)}
    // looking round is what makes the child shy: the picture leans, and goes back
    s.turn = clamp((Math.abs(i.p.x - 0.5) - 0.24) * 4) * Math.sign(i.p.x - 0.5); if (Math.abs(s.turn) > 0.6 && !s.turned) { s.turned = true; bark(s, 'turn'); return ['bounce'] } if (Math.abs(s.turn) < 0.2) s.turned = false
    if (i.k !== 'up') return []
    s.held = false; if (s.p.y < MEGA.line) return []
    if (s.tugs >= 2) return pass(s)
    // nobody had it yet
    s.falls++; s.behind = 0; s.tugs = 0; if (s.falls >= 2) { end(s, 'dropped'); bark(s, 'dropped'); return ['door', 'gauge-down'] }
    bark(s, 'early'); return ['bounce']
  },
  // the tap way: down behind him, and the hand opens by itself on the second tug
  tap: s => { if (s.out) return []; if (s.held && s.tugs >= 2) return pass(s); if (!s.held) { s.held = true; s.p = {x: 0.5, y: 0.88}; return ['click'] } return ['tick'] },
  cancel: s => { s.held = false; s.behind = 0; s.tugs = 0 },
  keys: [{id: 'back', keys: ['ArrowDown', ' ', 'Enter'], hold: true}],
  press: (s, _id, on) => { if (s.out) return []; if (on) { s.held = true; s.p = {x: 0.5, y: 0.88}; return ['click'] } if (!s.held) return []; s.held = false; if (s.tugs >= 2) return pass(s); s.behind = 0; s.tugs = 0; bark(s, 'early'); return ['bounce'] },
  demo: () => [{at: 0.3, dur: 0.9, pts: [MEGA.rest, {x: 0.5, y: 0.7}, {x: 0.5, y: 0.88}]}, {at: 1.25, dur: 1.3, pts: [{x: 0.5, y: 0.88}, {x: 0.503, y: 0.88}]}],
  cue: s => (s.out ? {k: ''} : s.held && s.p.y >= MEGA.line ? {k: s.tugs >= 2 ? 'let' : 'wait', hot: s.tugs >= 2, value: clamp(s.behind / MEGA.tug[1])} : {k: 'back'}),
  words: s => ({goal: 'story.act.keepsake-give.megaphone.do', hint: `story.act.keepsake-give.megaphone.hint${s.held && s.p.y >= MEGA.line ? '.let' : ''}`}),
  result: s => ({grade: s.out === 'passed' && s.falls === 0 ? 'clean' : 'part', flags: flags('keepsake-give', 'megaphone', s.out ?? 'kept'), keep: null}),
  tier: s => (s.out === 'passed' ? 'scrappy' : 'missed'),
  meter: s => (s.out === 'passed' ? 1 : clamp((s.p.y - MEGA.rest.y) / (MEGA.line - MEGA.rest.y)) * 0.4 + (s.tugs / 2) * 0.5),
  stat: s => ({n: String(Math.round(s.t))}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, MEGA.breath, still), club = clubOf(ink), passed = s.out === 'passed', wave = passed ? ease((k - 0.42) / 0.2) : 0, lean = still ? 0 : s.turn
    place(g, W, H, fx, 0.5, LOOK.night); g.save(); g.translate(-lean * X(0.12), 0); g.rotate(lean * 0.02)
    // in front of him: the game he never saw, because he always stood with his back to it
    g.fillStyle = lin(g, 0, 0, 0, Y(0.4), [[0, LOOK.night], [1, mix(LOOK.night, LOOK.sky, 0.35)]]); g.fillRect(-X(0.2), 0, W * 1.4, Y(0.4)); farStand(g, W, Y(0.13), Y(0.27), now, still, club, wave); pitch(g, W, H, 0.27); for (const x of [0.1, 0.9]) { g.strokeStyle = LOOK.steelDark; g.lineWidth = 8 * u; g.beginPath(); g.moveTo(X(x), Y(0.28)); g.lineTo(X(x), Y(0.03)); g.stroke(); g.fillStyle = rad(g, X(x), Y(0.04), 0, X(0.4), [[0, alpha(LOOK.white, 0.75)], [0.1, alpha(LOOK.white, 0.3)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, 0, W, Y(0.45)) }
    // the rows below him, the backs of heads: when the small voice starts they come up, front to back
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const n = r * 7 + i, up = clamp(wave * 2.4 - Math.abs(i - 3) * 0.2 - r * 0.25), hop = up && !still ? Math.max(0, Math.sin(now * 7 + i * 0.4)) * 12 * u : 0, x = X(-0.02 + i * 0.175 + (r % 2) * 0.08), y = Y(0.7 + r * 0.1) - hop; if (up > 0.5) sprite(g, FACES[n % 5]!.replace('f-', 'u-') as SpriteId, x, y + Y(0.02), {h: Y(0.27), dark: mix(LOOK.night, LOOK.coat3, 0.25)}); else sprite(g, FACES[n % 5]!, x, y + Y(0.02), {h: Y(0.2), dark: mix(LOOK.night, LOOK.coat3, 0.25)}) }
    g.restore(); g.fillStyle = lin(g, 0, Y(0.5), 0, H, [[0, alpha(LOOK.night, 0)], [0.6, alpha(LOOK.night, 0.8)], [1, LOOK.night]]); g.fillRect(0, Y(0.5), W, Y(0.5))
    g.fillStyle = mix(LOOK.night, LOOK.coat3, 0.12); g.fillRect(0, Y(0.8), W, Y(0.6)); g.fillStyle = lin(g, 0, Y(0.62), 0, Y(0.81), [[0, alpha(LOOK.night, 0)], [1, mix(LOOK.night, LOOK.coat3, 0.12)]]); g.fillRect(0, Y(0.62), W, Y(0.19))
    // the line behind which nothing is seen any more, only felt
    const back = clamp((s.p.y - 0.62) / 0.2) * (s.held ? 1 : 0); if (!s.out) { g.strokeStyle = alpha(LOOK.paper, 0.35 + 0.4 * back); g.lineWidth = 4 * u; g.setLineDash([18, 16]); g.beginPath(); g.moveTo(X(0.06), Y(MEGA.line - 0.075)); g.quadraticCurveTo(X(0.5), Y(MEGA.line - 0.115), X(0.94), Y(MEGA.line - 0.075)); g.stroke(); g.setLineDash([]) }
    // the small hand, coming up from behind
    const small = s.behind > 0 || passed ? ease(clamp(s.behind / 0.9) + (passed ? 1 : 0)) : 0, tug = s.jerk > 0 && !still ? Math.sin(s.jerk * 11) * 26 * u * s.jerk : 0, drop = s.out === 'dropped' ? ease(k * 2.5) : 0, go = passed ? ease(k / 0.42) : 0
    const mx = X(s.p.x), my = Y(s.p.y) + tug + (drop + go) * Y(0.4); if (small > 0) reach(g, 'palm-boy', mx + X(0.19), Y(1.04 - 0.13 * small) + tug + go * Y(0.4), Y(0.34), -0.42, {sleeve: club, of: 'f-boy'})
    // his own hand round the grip, opening when he lets go
    const open = passed || s.out === 'dropped' ? ease(k * 3) : 0, horn = () => megaphone(g, mx, my, u * (1 - 0.1 * back), LOOK.paper, club, 0.05 + back * 0.12 + drop * 1.2)
    if (open < 0.12) holds(g, 'grip', mx - 14 * u, my + 112 * u, Y(0.42), 1.24, horn, {sleeve: LOOK.coat3, flip: true})
    else { horn(); reach(g, 'palm', mx - X(0.035) - open * X(0.08), my + Y(0.12) - (go + drop) * Y(0.4) - open * Y(0.03), Y(0.44), 0.3 + open * 0.2, {sleeve: LOOK.coat3, flip: true}) }
    if (!s.held && !s.out) { beacon(g, mx, my, X(0.16), now, LOOK.white, still); for (let i = 0; i < 3; i++) { const q = still ? i / 3 : (now * 0.5 + i / 3) % 1; g.strokeStyle = alpha(LOOK.skinHi, 0.3 * Math.sin(q * Math.PI)); g.lineWidth = 5 * u; g.beginPath(); const x = mx + (i - 1) * 40 * u, y = my - (90 + q * 70) * u; g.moveTo(x, y); g.quadraticCurveTo(x + 14 * u, y - 16 * u, x, y - 32 * u); g.quadraticCurveTo(x - 14 * u, y - 48 * u, x, y - 62 * u); g.stroke() } }
    if (s.tugs >= 2 && !s.out) { const q = still ? 0.4 : (now * 1.4) % 1; g.strokeStyle = alpha(LOOK.white, 0.9 * (1 - q)); g.lineWidth = 8 * u; g.beginPath(); g.arc(mx, my, X(0.16 + 0.12 * q), 0, TAU); g.stroke() }
    // the first line, from behind: a little too high, and exactly on time
    if (passed && k > 0.3) for (let i = 0; i < 4; i++) { const q = still ? 0.2 + i * 0.2 : ((k - 0.3) * 1.5 + i / 4) % 1; g.strokeStyle = alpha(LOOK.paper, 0.75 * (1 - q)); g.lineWidth = 9 * u * (1 - q * 0.6); g.beginPath(); g.arc(X(0.56), Y(1.06), X(0.15 + 1.1 * q), -Math.PI * 0.86, -Math.PI * 0.14); g.stroke() }
    vignette(g, W, H, 0.42); grain(g, W, H, 0.03)
  },
})
/** the megaphone from behind and a little above: the bell away from him, the grip, tape where it broke once */
function megaphone(g: G, x: number, y: number, u: number, body: string, trim: string, rot: number): void {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(u, u)
  // the grip and the trigger
  shade(g, 14, 10, 0.55); g.beginPath(); g.moveTo(-34, 30); g.lineTo(18, 30); g.lineTo(6, 176); g.lineTo(-48, 176); g.closePath(); g.fillStyle = lin(g, -48, 0, 18, 0, [[0, LOOK.night], [0.5, LOOK.steelDark], [1, LOOK.night]]); g.fill(); rr(g, 12, 54, 22, 44, 9); g.fillStyle = LOOK.enamelHi; g.fill(); noShadow(g)
  // the bell: wide at the far end
  shade(g, 30, 18, 0.6); g.beginPath(); g.moveTo(-52, 44); g.lineTo(-138, -150); g.quadraticCurveTo(0, -196, 138, -150); g.lineTo(52, 44); g.quadraticCurveTo(0, 62, -52, 44); g.closePath(); g.fillStyle = lin(g, -138, 0, 138, 0, [[0, mix(body, LOOK.shadow, 0.45)], [0.34, body], [0.56, mix(body, LOOK.white, 0.6)], [1, mix(body, LOOK.shadow, 0.5)]]); g.fill(); noShadow(g)
  g.save(); g.clip(); g.fillStyle = trim; g.beginPath(); g.moveTo(-150, -122); g.quadraticCurveTo(0, -166, 150, -122); g.lineTo(134, -86); g.quadraticCurveTo(0, -126, -134, -86); g.fill(); g.fillStyle = alpha(LOOK.shadow, 0.22); g.fillRect(-150, -8, 300, 5); g.save(); g.rotate(-0.2); g.fillStyle = alpha(LOOK.steel, 0.75); g.fillRect(-70, -52, 66, 26); g.restore(); g.restore()
  g.beginPath(); g.ellipse(0, -154, 138, 30, 0, Math.PI, TAU); g.strokeStyle = LOOK.night; g.lineWidth = 11; g.stroke(); g.beginPath(); g.ellipse(0, 46, 54, 15, 0, 0, TAU); g.fillStyle = LOOK.night; g.fill(); disc(g, 0, 46, 9, LOOK.chrome)
  // the strap
  g.strokeStyle = LOOK.leather; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(-44, 168); g.bezierCurveTo(-130, 230, -170, 40, -96, -60); g.stroke(); g.restore()
}
