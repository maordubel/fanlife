/**
 * LIFE · the hood — THIS ONE IS ON ME (keepsake-give, `scarf`): the same picture as at five, with the sun on the other side.
 * The man who once found a boy in a crowd has just found this one. One hand is on the child and does not come off it. The
 * other one is free, and what it does is the payment.
 *
 *   PLAY   one finger keeps the child's hand; another holds the scarf out. With one thumb: hold, let go, offer, and come
 *          back before the small hand has slipped out of yours.
 *   ENDS   he gives the scarf back, he has one, half; he sits down with them, four in a row; he nods and goes.
 *          (`act:keepsake-give:scarf`, and `:slipped`, whether the hand was let go of)
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {clubOf, farStand, place, tread} from './ground'
import {apart, clamp, ease, end, flags, fresh, holding, holds, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, grain, lin, mix, noShadow, rad, rr, shade, TAU, vignette} from './paint'
import {bodyAt, sprite} from './sprites'
import {keepThing} from './tables'

type Out = 'half' | 'sit' | 'nod'
type Hold = 'child' | 'scarf' | 'seat' | null
export type GiveScarf = Played<'keepsake-give', 'scarf', Out> & {on: [Hold, Hold]; grip: number; scarf: Pt; offer: number; seat: number; slipped: number; warned: boolean}
export const KIN = {child: {x: 0.2, y: 0.8}, rest: {x: 0.68, y: 0.88}, hands: {x: 0.55, y: 0.53}, seat: {x: 0.88, y: 0.66}, r: 0.15, slipS: 4.6, offerS: 1.1, waitS: 24, breath: 3.4} as const
const has = (s: GiveScarf, what: Hold): boolean => s.on.includes(what)
const half = (s: GiveScarf): ActCue[] => { end(s, 'half'); bark(s, 'half'); s.on = ['child', null]; return ['keep'] }
const sit = (s: GiveScarf): ActCue[] => { end(s, 'sit'); bark(s, 'sit'); s.on = ['child', null]; return ['objective'] }

registerVariant<GiveScarf>({
  id: 'keepsake-give', v: 'scarf', two: true,
  start: o => ({...fresh('keepsake-give', 'scarf', o.level), on: [null, null], grip: 1, scarf: {...KIN.rest}, offer: 0, seat: 0, slipped: 0, warned: false}),
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, KIN.breath)) return []
    if (was < 0.8 && s.t >= 0.8) bark(s, 'me')
    // a hand that is held is held; one that is only near slips, slowly, and says so before it does
    s.grip = has(s, 'child') ? Math.min(1, s.grip + dt * 2.6) : Math.max(0, s.grip - dt / (KIN.slipS - s.lv * 0.4))
    if (s.grip > 0.7) s.warned = false; else if (s.grip < 0.4 && !s.warned && s.grip > 0) { s.warned = true; bark(s, 'dad'); return ['step'] }
    // it slipped: everything waits, and the first thing is to take it again
    if (s.grip <= 0) { s.slipped++; s.on = [null, null]; s.offer = 0; s.seat = 0; s.grip = 0.45; bark(s, 'slip'); return ['bounce'] }
    if (!has(s, 'scarf')) toward(s.scarf, KIN.rest, Math.min(1, dt * 7))
    const near = has(s, 'scarf') && apart(s.scarf, KIN.hands) <= KIN.r, first = near && s.offer === 0
    s.offer = near ? s.offer + dt : Math.max(0, s.offer - dt * 0.6)
    if (first) return ['page']
    s.seat = has(s, 'seat') ? s.seat + dt : Math.max(0, s.seat - dt * 2)
    if (s.offer >= KIN.offerS) return half(s)
    if (s.seat >= KIN.offerS) return sit(s)
    if (s.t >= KIN.waitS && s.on.every(q => q === null || q === 'child')) { end(s, 'nod'); bark(s, 'nod'); return ['step'] }
    return []
  },
  input: (s, i) => {
    if (s.out) return []
    const f = i.f ?? 0
    if (i.k === 'down') {
      const what: Hold = apart(i.p, KIN.child) < 0.19 ? 'child' : apart(i.p, s.scarf) < 0.2 ? 'scarf' : apart(i.p, KIN.seat) < 0.16 ? 'seat' : null
      if (what && has(s, what)) return []
      s.on[f] = what; return what === 'child' ? ['sticker'] : what ? ['tick'] : []
    }
    if (s.on[f] === 'scarf') s.scarf = {...i.p}
    if (i.k === 'up') s.on[f] = null
    return []
  },
  // the tap way: the child's hand first, whenever it needs it, then the scarf
  tap: s => { if (s.out) return []; if (s.grip < 0.6) { s.grip = 1; return ['sticker'] } s.offer += KIN.offerS * 0.55; s.scarf = {...KIN.hands}; s.grip = Math.max(s.grip, 0.7); return s.offer >= KIN.offerS ? half(s) : ['tick'] },
  cancel: s => { s.on = [null, null] },
  keys: [{id: 'child', keys: ['ArrowLeft', 'a'], hold: true}, {id: 'offer', keys: ['ArrowUp', ' ', 'Enter'], hold: true}, {id: 'seat', keys: ['ArrowRight', 'd'], hold: true}],
  press: (s, id, on) => { if (s.out) return []; const f = id === 'child' ? 0 : 1; s.on[f] = on ? (id === 'offer' ? 'scarf' : id as 'child' | 'seat') : null; if (id === 'offer' && on) s.scarf = {...KIN.hands}; return on ? ['tick'] : [] },
  demo: () => [{at: 0.2, dur: 0.6, pts: [KIN.child, {x: 0.205, y: 0.8}]}, {at: 1, dur: 0.7, pts: [KIN.rest, {x: 0.6, y: 0.7}, KIN.hands]}, {at: 1.72, dur: 0.8, pts: [KIN.hands, {x: 0.552, y: 0.53}]}],
  cue: s => (s.out ? {k: ''} : s.grip < 0.4 ? {k: 'child', hot: true, value: s.grip} : has(s, 'seat') ? {k: 'sit', hot: true, value: s.seat / KIN.offerS} : has(s, 'scarf') ? {k: 'offer', value: s.offer / KIN.offerS} : {k: s.t < 5 ? 'hold' : 'free'}),
  words: () => ({goal: 'story.act.keepsake-give.scarf.do', hint: 'story.act.keepsake-give.scarf.hint'}),
  result: s => ({grade: s.out !== 'nod' && s.out !== null && s.slipped === 0 ? 'clean' : 'part', flags: flags('keepsake-give', 'scarf', s.out ?? 'nod', {slipped: s.slipped > 0}), keep: null}),
  tier: () => 'scrappy',
  meter: s => (s.out ? 1 : clamp(Math.max(s.offer, s.seat) / KIN.offerS) * 0.95),
  stat: s => ({n: String(s.slipped)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, KIN.breath, still), club = clubOf(ink), sat = s.out === 'sit' ? ease(k * 1.8) : 0, off = s.out === 'nod' ? ease((k - 0.25) / 0.7) : 0
    // the steps are outside the ground, whatever room the story is in
    if (['ground', 'corner', 'street', 'pitch'].includes(fx.stage?.set ?? '')) place(g, W, H, fx, 0.32, LOOK.concreteDark); else { g.fillStyle = lin(g, 0, 0, 0, Y(0.4), [[0, LOOK.night], [1, mix(LOOK.night, LOOK.copper, 0.45)]]); g.fillRect(0, 0, W, H); farStand(g, W, Y(0.14), Y(0.36), still ? 0 : now, still, club, 0.45) }
    // the steps outside the ground, and a low sun from the side it was not on the first time
    for (let i = 0; i < 4; i++) tread(g, W, Y(0.36 + i * 0.13), Y(0.13), 0.45 + 0.12 * i)
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rad(g, X(1.04), Y(0.12), 0, X(1.3), [[0, alpha(LOOK.skinHi, 0.85)], [0.35, alpha(LOOK.copperHi, 0.4)], [1, alpha(LOOK.copper, 0)]]); g.fillRect(0, 0, W, H); g.restore()
    // the place next to them on the step: nobody's yet
    if (!sat) { const on = has(s, 'seat'); rr(g, X(KIN.seat.x - 0.13), Y(KIN.seat.y - 0.02), X(0.26), Y(0.045), 8 * u); g.fillStyle = alpha(LOOK.paper, on ? 0.6 : 0.2); g.fill(); g.strokeStyle = alpha(LOOK.paper, on ? 0.95 : 0.5); g.lineWidth = 4 * u; g.setLineDash(on ? [] : [12, 10]); g.stroke(); g.setLineDash([]); if (s.seat > 0) holding(g, X(KIN.seat.x), Y(KIN.seat.y), X(0.105), s.seat / KIN.offerS, LOOK.white) }
    // him: a man of nearly sixty now, at the same height for once
    const mx = X(0.53 + 0.17 * sat + 0.55 * off), my = Y(1.02 + 0.09 * sat); sprite(g, 'f-old', mx, my, {h: Y(0.88), tint: LOOK.coat3}); g.fillStyle = lin(g, 0, Y(0.45), 0, H, [[0, alpha(LOOK.night, 0)], [0.6, alpha(LOOK.night, 0.55)], [1, alpha(LOOK.night, 0.85)]]); g.fillRect(0, Y(0.45), W, Y(0.55))
    // half of an old one hangs out of his coat, where nobody would look for it
    if (s.out === 'half') { const q = ease((k - 0.3) / 0.3); g.save(); g.globalAlpha = q; g.translate(mx + X(0.155), Y(0.615)); g.rotate(0.06)
      /* it comes out of a pocket: it lay on his chest like a ribbon (26.12.2026) */ g.beginPath(); g.moveTo(-60 * u, -16 * u); g.lineTo(60 * u, -16 * u); g.lineTo(57 * u, 92 * u); g.quadraticCurveTo(54 * u, 108 * u, 38 * u, 109 * u); g.lineTo(-38 * u, 109 * u); g.quadraticCurveTo(-54 * u, 108 * u, -57 * u, 92 * u); g.closePath(); g.fillStyle = alpha(LOOK.night, 0.16); g.fill(); g.strokeStyle = alpha(LOOK.night, 0.5); g.lineWidth = 3 * u; g.stroke(); g.beginPath(); g.ellipse(0, -18 * u, 58 * u, 8 * u, 0, 0, TAU); g.fillStyle = alpha(LOOK.night, 0.85); g.fill()
      shade(g, 6 * u, 4 * u, 0.4); g.beginPath(); g.moveTo(-34 * u, -20 * u); g.lineTo(34 * u, -20 * u); g.lineTo(36 * u, 120 * u); g.lineTo(18 * u, 138 * u); g.lineTo(4 * u, 118 * u); g.lineTo(-14 * u, 142 * u); g.lineTo(-33 * u, 122 * u); g.closePath(); g.fillStyle = mix(club, LOOK.dust, 0.35); g.fill(); noShadow(g); g.save(); g.clip(); g.fillStyle = alpha(LOOK.paperShade, 0.85); for (let i = 0; i < 3; i++) g.fillRect(-40 * u, (6 + i * 46) * u, 80 * u, 17 * u); g.fillStyle = lin(g, 0, -22 * u, 0, 10 * u, [[0, alpha(LOOK.night, 0.75)], [1, alpha(LOOK.night, 0)]]); g.fillRect(-40 * u, -22 * u, 80 * u, 32 * u); g.restore(); g.restore() }
    // his hands, waiting for nothing; they come up a little for the scarf
    const near = has(s, 'scarf') && !s.out ? clamp(1 - (apart(s.scarf, KIN.hands) - KIN.r) / 0.3) : s.out === 'half' ? 1 - ease((k - 0.5) * 3) : 0; if (near > 0.02) for (const m of [-1, 1] as const) reach(g, 'palm', X(KIN.hands.x + m * 0.115), Y(KIN.hands.y + 0.06 - 0.02 * near), Y(0.36), Math.PI + m * 0.5, {sleeve: LOOK.coat3, alpha: near, flip: m > 0})
    if (has(s, 'scarf') && !s.out) { const in1 = apart(s.scarf, KIN.hands) <= KIN.r; if (in1) holding(g, X(KIN.hands.x), Y(KIN.hands.y), X(0.18), s.offer / KIN.offerS, LOOK.white); else { g.strokeStyle = alpha(LOOK.white, 0.6); g.setLineDash([14, 12]); g.lineWidth = 5 * u; g.beginPath(); g.arc(X(KIN.hands.x), Y(KIN.hands.y), X(0.14), 0, TAU); g.stroke(); g.setLineDash([]) } }
    // the scarf, over his own arm, held out, given back
    const back = s.out === 'half' ? ease((k - 0.35) / 0.35) : 0, sx = s.out === 'half' ? KIN.hands.x + (KIN.rest.x - KIN.hands.x) * back : s.scarf.x, sy = s.out === 'half' ? KIN.hands.y + (KIN.rest.y - KIN.hands.y) * back : s.scarf.y; if (!has(s, 'scarf') && !s.out && s.t > 1.5) beacon(g, X(sx), Y(sy), X(0.12), now, LOOK.white, still); const it = () => keepThing(g, 'scarf', X(sx), Y(sy), X(has(s, 'scarf') ? 0.27 : 0.24), club); if (s.out === 'half') it(); else holds(g, 'grip', X(sx), Y(sy) + 6 * u, Y(0.36), -0.42, it, {sleeve: LOOK.coat1, flip: true})
    // the child, in front of him on the left, and two hands that are one thing in the middle of the picture
    const tug = s.grip < 0.4 && !still && !s.out ? Math.sin(now * 14) * 5 * u : 0, gap = (1 - s.grip) * X(0.075), hx = X(KIN.child.x), hy = Y(KIN.child.y), kx = X(0.1) - gap * 0.6 + tug, kid = sprite(g, 'f-boy', kx, Y(0.8), {h: Y(0.3), tint: club}), B = bodyAt('f-boy', kx, Y(0.8), Y(0.3)); /* the foot of it goes into the dark, and nobody is cut off at the belt */ g.fillStyle = lin(g, 0, Y(0.7), 0, H, [[0, alpha(LOOK.night, 0)], [0.5, alpha(LOOK.night, 0.98)], [1, LOOK.night]]); g.fillRect(0, Y(0.7), W, Y(0.3))
    // his own arm, from his own shoulder to the hand that is held: the forearm hung in the air beside his shirt, and on a slow phone it was there before he was (26.12.2026)
    const inner = [B?.shoulderL, B?.shoulderR].filter(Boolean).sort((a, b) => b!.x - a!.x)[0] ?? {x: kx + X(0.07), y: Y(0.7)}, px = hx - 6 * u - gap + tug, py = hy + 4 * u, ax = inner.x - 4 * u, ay = inner.y + 12 * u, dx = px - ax, dy = py - ay, len = Math.hypot(dx, dy), arm = Math.PI - Math.atan2(dx, dy)
    const small = () => { reach(g, 'palm-boy', px, py, len / 0.63, arm, {of: 'f-boy'}); g.save(); g.translate(ax, ay); g.rotate(-Math.atan2(dx, dy)); const w = Math.min(X(0.115), len * 0.42), l = len * 0.42; shade(g, 8 * u, 5 * u, 0.4); g.beginPath(); g.moveTo(-w * 0.46, -w * 0.1); g.quadraticCurveTo(0, -w * 0.62, w * 0.46, -w * 0.1); g.lineTo(w * 0.5, l); g.quadraticCurveTo(0, l + w * 0.14, -w * 0.5, l); g.closePath(); g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, mix(club, LOOK.shadow, 0.3)], [0.4, mix(club, LOOK.white, 0.06)], [1, mix(club, LOOK.shadow, 0.45)]]); g.fill(); noShadow(g); g.restore() }
    if (!kid) { /* nobody's hand before there is somebody */ } else if (s.grip > 0.45) /* his hand lies in the big one, and only the thumb goes over it: a fist round it was a knot of fingers (26.12.2026) */ holds(g, 'pinch', hx + 2 * u + gap, hy + 6 * u, len * 2.85, -1, small, {sleeve: LOOK.coat1}); else { reach(g, 'palm', hx + 26 * u + gap, hy + 26 * u, Y(0.38), -0.3, {sleeve: LOOK.coat1, flip: true}); small() }
    if (kid && !s.out) holding(g, hx, hy, X(0.115), s.grip, s.grip < 0.4 ? LOOK.glow : LOOK.paper)
    // four in a row, and one of them does not know how to sit
    if (sat) { g.fillStyle = rad(g, X(0.7), Y(0.4), 0, X(0.9), [[0, alpha(LOOK.skinHi, 0.28 * sat)], [1, alpha(LOOK.skinHi, 0)]]); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})
