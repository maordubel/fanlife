/**
 * LIFE · the hood — HE TAKES ONLY THE NOTE (keepsake-give, `envelope`): three of them in one picture for the first time
 * since they were children, with the pink light behind the one who was always bigger. The envelope can be held out to him,
 * and then it is his hand that has to come, and it does not come to somebody who waves it. Or it is kept against the
 * chest, and nobody says anything.
 *
 *   PLAY   hold the envelope out and keep still until his hand is there. Or draw it back to you and be quiet.
 *   ENDS   given: he takes the page and leaves the money; quiet: he goes to the fence and opens it from inside.
 *          (`act:keepsake-give:envelope`, and `:rushed`, the times his hand went back)
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {place, scribble} from './ground'
import {apart, clamp, ease, end, flags, fresh, holding, holds, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, grain, hash, lin, mix, noShadow, paper, rad, rr, shade, TAU, vignette, type G} from './paint'
import {sprite} from './sprites'

type Out = 'given' | 'quiet'
export type GiveNote = Played<'keepsake-give', 'envelope', Out> & {p: Pt; held: boolean; last: Pt; lastT: number; hand: number; still: number; chest: number; rushed: number; offered: boolean}
export const NOTE = {rest: {x: 0.5, y: 0.8}, hand: {x: 0.5, y: 0.47}, r: 0.15, chestY: 0.9, handS: 1.7, chestS: 1.3, jerk: 0.75, waitS: 24, breath: 3.4} as const
const give = (s: GiveNote): ActCue[] => { end(s, 'given'); bark(s, 'given'); return ['page', 'keep'] }
const quiet = (s: GiveNote): ActCue[] => { end(s, 'quiet'); bark(s, 'quiet'); s.held = false; return ['step'] }

registerVariant<GiveNote>({
  id: 'keepsake-give', v: 'envelope',
  start: o => ({...fresh('keepsake-give', 'envelope', o.level), p: {...NOTE.rest}, held: false, last: {...NOTE.rest}, lastT: 0, hand: 0, still: 0, chest: 0, rushed: 0, offered: false}),
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, NOTE.breath)) return s.out === 'quiet' && was - s.endT < 1.9 && s.t - s.endT >= 1.9 ? ['door'] : []
    if (!s.held) toward(s.p, NOTE.rest, Math.min(1, dt * 5))
    const out = s.held && apart(s.p, NOTE.hand) <= NOTE.r, back = s.held && s.p.y >= NOTE.chestY
    // his hand comes to a thing that is held out quietly, and only then
    s.still += dt; if (out) { if (!s.offered) { s.offered = true; bark(s, 'offer') } if (s.still > 0.25) { const a = s.hand; s.hand = Math.min(1, s.hand + dt / (NOTE.handS + s.lv * 0.25)); if (a < 0.5 && s.hand >= 0.5) { bark(s, 'hand'); return ['step'] } if (s.hand >= 1) return give(s) } } else s.hand = Math.max(0, s.hand - dt * 0.35)
    s.chest = back ? s.chest + dt : Math.max(0, s.chest - dt * 2); if (s.chest >= NOTE.chestS) return quiet(s)
    if (s.t >= NOTE.waitS && !s.held) return quiet(s)
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { if (apart(i.p, s.p) > 0.26) return []; s.held = true; s.last = {...i.p}; s.lastT = i.t; return ['page'] }
    if (!s.held) return []
    if (i.k === 'up') { s.held = false; return [] }
    const dt = (i.t - s.lastT) / 1000, v = dt > 0.004 ? apart(i.p, s.last) / dt : 0; if (dt > 0.004) { s.last = {...i.p}; s.lastT = i.t }
    s.p = {...i.p}; if (v > 0.12) s.still = 0
    if (v > NOTE.jerk && s.hand > 0.15 && apart(s.p, NOTE.hand) <= NOTE.r) { s.hand = 0; s.rushed++; bark(s, 'back'); return ['bounce'] }
    return []
  },
  tap: s => { if (s.out) return []; s.offered = true; s.held = false; s.hand += 0.5; return s.hand >= 1 ? give(s) : (bark(s, 'hand'), ['step']) },
  cancel: s => { s.held = false },
  keys: [{id: 'offer', keys: ['ArrowUp', ' ', 'Enter'], hold: true}, {id: 'keep', keys: ['ArrowDown', 's']}],
  press: (s, id, on) => { if (s.out) return []; if (id === 'keep') return on ? quiet(s) : []; s.held = on; if (on) { s.p = {...NOTE.hand}; s.still = 1 } return on ? ['page'] : [] },
  demo: () => [{at: 0.3, dur: 1, pts: [NOTE.rest, {x: 0.49, y: 0.62}, {x: 0.5, y: 0.49}]}, {at: 1.32, dur: 1.2, pts: [{x: 0.5, y: 0.49}, {x: 0.502, y: 0.49}]}],
  cue: s => (s.out ? {k: ''} : s.held && s.p.y >= NOTE.chestY - 0.04 ? {k: 'chest', hot: true, value: s.chest / NOTE.chestS} : s.held && apart(s.p, NOTE.hand) <= NOTE.r ? {k: 'still', hot: true, value: s.hand} : {k: s.t < 9 ? 'offer' : 'or'}),
  words: () => ({goal: 'story.act.keepsake-give.envelope.do', hint: 'story.act.keepsake-give.envelope.hint'}),
  result: s => ({grade: s.rushed === 0 && s.out !== null ? 'clean' : 'part', flags: flags('keepsake-give', 'envelope', s.out ?? 'quiet', {rushed: s.rushed}), keep: null}),
  tier: () => 'scrappy',
  meter: s => (s.out ? 1 : Math.max(s.hand, clamp(s.chest / NOTE.chestS)) * 0.95),
  stat: s => ({n: String(s.rushed)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, NOTE.breath, still), given = s.out === 'given', gone = s.out === 'quiet' ? ease((k - 0.25) / 0.6) : 0
    place(g, W, H, fx, 0.6, LOOK.room)
    // the doorway he stands in, and the sky behind him
    g.fillStyle = mix(LOOK.roomLit, LOOK.night, 0.5); g.fillRect(0, 0, W, H);
    const dx = X(0.16), dw = X(0.68), dy = Y(0.02); g.fillStyle = lin(g, 0, dy, 0, Y(0.75), [[0, mix(LOOK.sky, LOOK.copperHi, 0.45)], [0.45, LOOK.skinHi], [0.8, LOOK.copperHi], [1, LOOK.wool]]); g.fillRect(dx, dy, dw, Y(0.75)); fence(g, dx, Y(0.44), dw, Y(0.3), u, s.out === 'quiet' ? ease((k - 0.55) / 0.35) : 0)
    // he comes closer when he gives his hand; when nobody speaks he turns round and walks to the fence
    const h = Y(0.86 - 0.3 * gone), x = X(0.5 + 0.02 * gone), y = Y(0.93 - 0.18 * gone)
    if (gone > 0.12) sprite(g, 'b-man2', x, Y(0.74 - 0.02 * gone), {h: Y(0.5 - 0.16 * gone), tint: LOOK.coat3})
    else { g.save(); shade(g, 40 * u, 0, 0.5); sprite(g, 'f-big', x, y, {h, tint: LOOK.coat3}); noShadow(g); /* the light is behind him: a little of the room on him, never a black figure (rule life-close-ups-are-ours) */ sprite(g, 'f-big', x, y, {h, dark: LOOK.night, alpha: 0.16 - 0.1 * s.hand}); g.restore() }
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, X(0.5), Y(0.2), 0, X(0.8), [[0, alpha(LOOK.skinHi, 0.12)], [1, alpha(LOOK.skinHi, 0)]]); g.fillRect(0, 0, W, H); g.restore()
    for (const m of [0, 1]) { g.fillStyle = lin(g, m ? W : 0, 0, m ? X(0.84) : X(0.16), 0, [[0, LOOK.night], [1, mix(LOOK.night, LOOK.concreteDark, 0.6)]]); g.fillRect(m ? X(0.84) : 0, 0, X(0.16), H) } g.fillStyle = lin(g, 0, Y(0.68), 0, H, [[0, alpha(LOOK.night, 0)], [0.5, alpha(LOOK.night, 0.85)]]); g.fillRect(0, Y(0.68), W, Y(0.32))
    // the friend, at the edge of it, who looks at neither of them
    sprite(g, 'f-man', X(-0.02), Y(1.34), {h: Y(0.78), tint: LOOK.coat4, alpha: 0.95}); g.fillStyle = lin(g, 0, 0, X(0.3), 0, [[0, alpha(LOOK.night, 0.65)], [1, alpha(LOOK.night, 0)]]); g.fillRect(0, Y(0.45), X(0.3), Y(0.95))
    // his hand
    const take = given ? ease(k * 2.2) : 0; if (gone < 0.12) reach(g, 'palm', X(0.56 + 0.2 * (1 - ease(s.hand)) * (1 - take)), Y(0.505 - 0.1 * (1 - ease(s.hand)) + 0.02 * take), Y(0.44), -2.05 - 0.4 * (1 - s.hand), {sleeve: mix(LOOK.night, LOOK.coat3, 0.6), alpha: clamp(s.hand * 4 + take * 4)})
    // the place where it can be held out, and the envelope with everything still in it
    if (!s.out && s.held) { const near = apart(s.p, NOTE.hand) <= NOTE.r; g.strokeStyle = alpha(LOOK.paper, near ? 0 : 0.6); g.lineWidth = 5 * u; g.setLineDash([14, 12]); g.beginPath(); g.arc(X(NOTE.hand.x), Y(NOTE.hand.y), X(0.13), 0, TAU); g.stroke(); g.setLineDash([]); if (near || s.chest > 0) holding(g, X(s.p.x), Y(s.p.y), X(0.17), near ? s.hand : s.chest / NOTE.chestS, LOOK.white) }
    if (!s.held && !s.out) beacon(g, X(s.p.x), Y(s.p.y), X(0.13), now, LOOK.white, still)
    const ex = X(s.p.x), ey = Y(s.p.y + (given ? 0.3 * take : s.out ? 0.05 : 0)); holds(g, 'pinch', ex - 52 * u, ey + 62 * u, Y(0.4), 0.42, () => envelope(g, ex, ey, u, s.held ? 1.06 : 1, given ? 1 : 0.6), {sleeve: LOOK.coat1, flip: true})
    if (given) { /* on his open palm, not over his wrist */ const nx = X(0.49 - 0.03 * take), ny = Y(0.5 - 0.005 * take); paper(g, nx, ny, 130 * u, 165 * u, {rot: 0.06, lift: 0.5}); g.save(); g.translate(nx, ny); g.rotate(0.06); scribble(g, -48 * u, -60 * u, 96 * u, 6, 21 * u, LOOK.inkBlue, 4); g.restore() }
    vignette(g, W, H, 0.42); grain(g, W, H, 0.03)
  },
})
/** the brown envelope, open at the top, the notes in it */
function envelope(g: G, x: number, y: number, u: number, k: number, money: number): void {
  const w = 250 * u * k, h = 158 * u * k, c = mix(LOOK.brass, LOOK.paperShade, 0.42); g.save(); g.translate(x, y); g.rotate(-0.05); for (let i = 0; i < 3; i++) { g.fillStyle = [LOOK.feltLit, LOOK.clothLit, LOOK.coat6][i]!; g.save(); g.rotate((i - 1) * 0.05); g.fillRect(-w * 0.4, -h * 0.5 - (26 - i * 5) * u * money, w * 0.8, h * 0.4); g.fillStyle = alpha(LOOK.paper, 0.6); g.fillRect(-w * 0.4, -h * 0.5 - (26 - i * 5) * u * money, w * 0.8, h * 0.4); g.restore() }
  shade(g, 24 * u * k, 14 * u * k, 0.6); rr(g, -w / 2, -h / 2, w, h, 5 * u); g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [[0, mix(c, LOOK.white, 0.15)], [1, mix(c, LOOK.shadow, 0.3)]]); g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.shadow, 0.25); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(-w * 0.5, h * 0.1); g.lineTo(w * 0.5, h * 0.05); g.stroke(); for (let i = 0; i < 9; i++) { g.fillStyle = alpha(LOOK.woodDark, 0.18); g.beginPath(); g.arc((hash(i) - 0.5) * w, (hash(i * 3) - 0.5) * h * 0.9, 7 * u * hash(i * 5), 0, TAU); g.fill() } g.restore()
}
/** the fence of the ground at the end of the yard, and its gate that he opens from inside */
function fence(g: G, x: number, y: number, w: number, h: number, u: number, open: number): void {
  g.fillStyle = lin(g, 0, y, 0, y + h, [[0, mix(LOOK.wool, LOOK.night, 0.45)], [1, LOOK.night]]); g.fillRect(x, y + h * 0.62, w, h * 0.38); g.strokeStyle = alpha(LOOK.night, 0.8); g.lineWidth = 4 * u; const gate = [x + w * 0.38, x + w * 0.62] as const
  for (let i = 0; i <= 26; i++) { const q = x + w * i / 26; if (q > gate[0] && q < gate[1]) continue; g.beginPath(); g.moveTo(q, y + h * 0.05); g.lineTo(q, y + h * 0.7); g.stroke() } g.lineWidth = 8 * u; for (const [a, b] of [[x, gate[0]], [gate[1], x + w]] as const) { g.beginPath(); g.moveTo(a, y + h * 0.1); g.lineTo(b, y + h * 0.1); g.stroke() }
  if (open > 0) { g.fillStyle = rad(g, x + w / 2, y + h * 0.4, 0, w * 0.35, [[0, alpha(LOOK.white, 0.85 * open)], [1, alpha(LOOK.skinHi, 0)]]); g.fillRect(x, y - h * 0.3, w, h * 1.2) }
  for (const m of [-1, 1]) { const px = m < 0 ? gate[0] : gate[1], gw = (gate[1] - gate[0]) / 2 * (1 - 0.75 * open); g.strokeStyle = LOOK.night; g.lineWidth = 6 * u; g.strokeRect(m < 0 ? px : px - gw, y + h * 0.02 - open * 12 * u, gw, h * 0.7 + open * 24 * u); for (let i = 1; i < 4; i++) { const q = m < 0 ? px + gw * i / 4 : px - gw * i / 4; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(q, y + h * 0.02); g.lineTo(q, y + h * 0.72); g.stroke() } }
}
