/**
 * LIFE · the hood — five more acts (round 3, group chapters2): SPOT THE SHIRT (Kit Detective), SHIRT RESCUE, BANNER CREW,
 * PENALTY WALL, FIND MY PEOPLE. Same bar as the wall: the real verb on touch, one goal, 20–60 s, a TAP way, a meter for
 * every sound, a hint after a stall, a result the story keeps. Pure and seeded; each registers itself (`registry.ts`).
 * Coordinates are 0..1 across the card.
 */
import type {ActCue, Pt} from './acts'
import {registerAct, type ExtraState} from './registry'
import {squashed} from './juice'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
const words = (id: string, phase?: string) => ({goal: `story.act.${id}.goal${phase ? `.${phase}` : ''}`, hint: `story.act.${id}.hint${phase ? `.${phase}` : ''}`})

/* ─────────── SPOT THE SHIRT · move the loupe over three shirts, tap the real one (the card shows its details) ─────────── */
export type Shirt = {stripes: 2 | 3; collar: 'v' | 'round'; badge: 'left' | 'right'}
/** `pos[i]`: the slot shirt i lies in (the seller shuffles them on the stall, at `shuffleAt`, again on a sharper life) */
export type Spot = ExtraState & {act: 'spot-the-shirt'; lv: number; shirts: Shirt[]; real: number; pos: number[]; from: number[]; movedAt: number; shuffles: number; loupe: Pt | null; press: {p: Pt; t: number; moved: boolean} | null; looked: number[]; picks: number; found: boolean}
export const SPOT = {limitS: 45, x: [0.2, 0.5, 0.8] as const, y: 0.55, loupeR: 0.12, shuffleAt: [12, 26] as const, moveS: 0.7} as const
export function spot(seed: number, lv = 0): Spot {
  const r = seeded(seed), ref: Shirt = {stripes: r() < 0.5 ? 2 : 3, collar: r() < 0.5 ? 'v' : 'round', badge: r() < 0.5 ? 'left' : 'right'}
  const real = Math.floor(r() * 3)
  // two copies, each wrong in exactly one detail (the kind a fake gets wrong)
  const wrong = (k: number): Shirt => k === 0 ? {...ref, stripes: ref.stripes === 2 ? 3 : 2} : k === 1 ? {...ref, collar: ref.collar === 'v' ? 'round' : 'v'} : {...ref, badge: ref.badge === 'left' ? 'right' : 'left'}
  const ks = [0, 1, 2].sort(() => r() - 0.5).slice(0, 2)
  const shirts = [0, 1, 2].map(i => (i === real ? ref : wrong(ks.shift()!)))
  return {extra: true, act: 'spot-the-shirt', t: 0, done: false, lv, shirts, real, pos: [0, 1, 2], from: [0, 1, 2], movedAt: -9, shuffles: 0, loupe: null, press: null, looked: [0, 0, 0], picks: 0, found: false}
}
const nearSlot = (p: Pt) => SPOT.x.findIndex(x => Math.abs(p.x - x) < 0.13 && Math.abs(p.y - SPOT.y) < 0.25)
/** the shirt under a point (by the slot it lies in now) */
export const shirtAt = (s: Pick<Spot, 'pos'>, p: Pt): number => { const k = nearSlot(p); return k < 0 ? -1 : s.pos.indexOf(k) }
/** where shirt i is drawn: sliding from its old slot to its new one */
export const shirtX = (s: Pick<Spot, 'pos' | 'from' | 'movedAt' | 't'>, i: number): number => { const k = Math.min(1, (s.t - s.movedAt) / SPOT.moveS), e = k * k * (3 - 2 * k); return SPOT.x[s.from[i]!]! + (SPOT.x[s.pos[i]!]! - SPOT.x[s.from[i]!]!) * e }
function spotPick(s: Spot, i: number): ActCue[] {
  if (i < 0 || s.done) return []
  s.picks++
  if (i === s.real) { s.found = true; s.done = true; return ['reveal', 'keep'] }
  if (s.picks >= 2) { s.done = true; return ['gauge-down'] }
  return ['bounce']
}
registerAct<Spot>({
  id: 'spot-the-shirt', start: o => spot(o.seed, o.level ?? 0),
  step: (s, dt) => {
    if (s.done) return []
    const ev: ActCue[] = []
    s.t += dt
    if (s.loupe) { const i = shirtAt(s, s.loupe); if (i >= 0) s.looked[i] = (s.looked[i] ?? 0) + dt }
    // the seller shuffles the stall: a cyclic move every shirt makes (the real one is followed by eye, or lost)
    const at = SPOT.shuffleAt.slice(0, 1 + Math.min(1, s.lv))[s.shuffles]
    if (at !== undefined && s.t >= at) { s.from = [...s.pos]; s.pos = s.pos.map(k => (k + 1 + (s.shuffles % 2)) % 3); s.movedAt = s.t; s.shuffles++; ev.push('page') }
    if (s.t >= SPOT.limitS) s.done = true
    return ev
  },
  // the loupe follows the finger; a quick tap that does not drag picks the shirt under it
  input: (s, i) => { if (i.k === 'down') { s.loupe = i.p; s.press = {p: i.p, t: i.t, moved: false}; return ['page'] } if (i.k === 'move') { s.loupe = i.p; if (s.press && Math.hypot(i.p.x - s.press.p.x, i.p.y - s.press.p.y) > 0.03) s.press.moved = true; return [] } const pr = s.press; s.loupe = null; s.press = null; return pr && !pr.moved && i.t - pr.t < 350 ? spotPick(s, shirtAt(s, i.p)) : [] },
  // the tap way: the loupe moves to the next shirt and stays a beat; a second tap on the same one picks it
  tap: s => { const next = s.looked.findIndex(v => v < 0.6); if (next >= 0) { s.looked[next] = 0.6; s.loupe = {x: SPOT.x[s.pos[next]!]!, y: SPOT.y}; return ['page'] } return spotPick(s, s.real) },
  result: s => ({grade: s.found && s.picks === 1 ? 'clean' : 'part', flags: {'script:kit:spotted': s.found ? 'real' : 'fooled'}, keep: null}),
  limit: () => SPOT.limitS,
  tier: s => (s.found ? 'scrappy' : 'missed'),
  words: s => words('spot-the-shirt', s.t - s.movedAt < 2.5 ? 'shuffle' : s.loupe ? 'look' : undefined),
  meter: s => Math.min(1, s.looked.reduce((a, v) => a + Math.min(1, v / 0.6), 0) / 3),
  draw: (g, W, H, s, ink, _now, fx) => {
    // the reference card (top left): the real shirt's three details, always shown
    const shirt = (cx: number, cy: number, sc: number, sh: Shirt, detail: number) => {
      g.fillStyle = ink.b2; g.fillRect(cx - 50 * sc, cy - 60 * sc, 100 * sc, 120 * sc)
      g.globalAlpha = 0.25 + 0.75 * detail
      for (let k = 0; k < sh.stripes; k++) { g.fillStyle = ink.accent; g.fillRect(cx - 50 * sc + (k + 1) * (100 * sc) / (sh.stripes + 1) - 4 * sc, cy - 60 * sc, 8 * sc, 120 * sc) }
      g.fillStyle = ink.cream
      if (sh.collar === 'v') { g.beginPath(); g.moveTo(cx - 14 * sc, cy - 60 * sc); g.lineTo(cx, cy - 40 * sc); g.lineTo(cx + 14 * sc, cy - 60 * sc); g.fill() } else dot(g, cx, cy - 58 * sc, 12 * sc, ink.cream)
      dot(g, cx + (sh.badge === 'left' ? -28 : 28) * sc, cy - 30 * sc, 7 * sc, ink.cream)
      g.globalAlpha = 1
    }
    shirt(W * 0.1, H * 0.16, 0.5, s.shirts[s.real]!, 1)
    g.strokeStyle = ink.line; g.strokeRect(W * 0.03, H * 0.02, W * 0.14, H * 0.28)
    s.shirts.forEach((sh, i) => { const x = W * shirtX(s, i), lift = s.t - s.movedAt < SPOT.moveS ? Math.sin(Math.PI * (s.t - s.movedAt) / SPOT.moveS) * 18 : 0; shirt(x, H * SPOT.y - lift, 1, sh, s.loupe && shirtAt(s, s.loupe) === i ? 1 : s.done ? 1 : 0.15) })
    if (s.loupe) squashed(g, W * s.loupe.x, H * s.loupe.y, fx?.pop ?? 0, !!fx?.reduced, () => { g.strokeStyle = ink.cream; g.lineWidth = 4; g.beginPath(); g.arc(W * s.loupe!.x, H * s.loupe!.y, W * SPOT.loupeR, 0, Math.PI * 2); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(W * (s.loupe!.x + SPOT.loupeR * 0.7), H * s.loupe!.y + W * SPOT.loupeR * 0.7); g.lineTo(W * (s.loupe!.x + SPOT.loupeR * 1.2), H * s.loupe!.y + W * SPOT.loupeR * 1.2); g.stroke() })
    if (s.done) { g.globalAlpha = 0.4; dot(g, W * shirtX(s, s.real), H * SPOT.y, 80, s.found ? ink.accent : ink.dim); g.globalAlpha = 1 }
  },
})

/* ─────────── SHIRT RESCUE · scrub the old stain gently (fast fades the print), then fold it in three ─────────── */
export type Rescue = ExtraState & {act: 'shirt-rescue'; lv: number; foam: Pt[]; dirt: number; print: number; folds: number; last: Pt | null; lastT: number; phase: 'scrub' | 'fold'; foldFrom: Pt | null}
/** `sets`: the stain sets as the minutes go (a rub does less the longer he waits: the rising beat) */
export const RESCUE = {limitS: 50, gentle: 1.4, stain: {x: 0.5, y: 0.5, r: 0.18}, sets: 0.45} as const
/** how much a rub takes off now: less as the stain sets, less on a life that has rescued shirts before */
export const rubBite = (s: Pick<Rescue, 't' | 'lv'>): number => 0.9 * (1 - RESCUE.sets * Math.min(1, s.t / RESCUE.limitS)) * (1 - 0.12 * s.lv)
function fold(s: Rescue): ActCue[] {
  if (s.phase !== 'fold' || s.done) return []
  s.folds++
  if (s.folds >= 3) { s.done = true; return ['page', 'keep'] }
  return ['page']
}
registerAct<Rescue>({
  id: 'shirt-rescue', start: o => ({extra: true, act: 'shirt-rescue', t: 0, done: false, lv: o.level ?? 0, foam: [], dirt: 1, print: 1, folds: 0, last: null, lastT: 0, phase: 'scrub', foldFrom: null}),
  step: (s, dt) => { s.t += dt; if (s.t >= RESCUE.limitS && !s.done) s.done = true; return [] },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'scrub') {
      if (i.k === 'down') { s.last = i.p; s.lastT = i.t; return [] }
      if (i.k === 'up') { s.last = null; return [] }
      if (!s.last) return []
      const d = Math.hypot(i.p.x - s.last.x, i.p.y - s.last.y), sp = d / Math.max(0.016, (i.t - s.lastT) / 1000)
      s.last = i.p; s.lastT = i.t
      if (Math.hypot(i.p.x - RESCUE.stain.x, i.p.y - RESCUE.stain.y) > RESCUE.stain.r * 1.4) return []
      s.dirt = clamp(s.dirt - d * rubBite(s))
      s.foam.push({...i.p}); if (s.foam.length > 40) s.foam.shift()
      // a hard scrub takes the print with the stain (a finer print on a sharper life)
      if (sp > RESCUE.gentle - 0.2 * s.lv) s.print = clamp(s.print - d * 0.6)
      if (s.dirt <= 0.05) { s.phase = 'fold'; s.foam = []; return ['reveal'] }
      return sp > RESCUE.gentle - 0.2 * s.lv ? ['gauge-down'] : []
    }
    // fold: a swipe from one edge across (left third in, then right third in, then up)
    if (i.k === 'down') { s.foldFrom = i.p; return [] }
    if (i.k === 'up' && s.foldFrom) { const dx = i.p.x - s.foldFrom.x, dy = i.p.y - s.foldFrom.y; s.foldFrom = null; if (Math.hypot(dx, dy) > 0.15) return fold(s) }
    return []
  },
  tap: s => { if (s.phase === 'scrub') { s.dirt = clamp(s.dirt - 0.25); if (s.dirt <= 0.05) { s.phase = 'fold'; return ['reveal'] } return ['page'] } return fold(s) },
  result: s => ({grade: s.print >= 0.8 ? 'clean' : 'part', flags: {'script:shirt:rescued': s.print >= 0.8 ? 'saved' : 'faded'}, keep: null}),
  limit: () => RESCUE.limitS,
  tier: s => (s.folds >= 3 ? 'scrappy' : 'missed'),
  words: s => words('shirt-rescue', s.phase),
  meter: s => (s.phase === 'scrub' ? 0.6 * (1 - s.dirt) : 0.6 + 0.4 * s.folds / 3),
  draw: (g, W, H, s, ink) => {
    const w = s.phase === 'fold' ? [1, 0.7, 0.45, 0.35][s.folds]! : 1, h = s.folds >= 3 ? 0.5 : 1
    g.fillStyle = ink.b2; g.fillRect(W * (0.5 - 0.3 * w), H * (0.15 + 0.35 * (1 - h)), W * 0.6 * w, H * 0.7 * h)
    g.globalAlpha = s.print; g.fillStyle = ink.accent; g.fillRect(W * (0.5 - 0.3 * w), H * 0.3, W * 0.6 * w, H * 0.08); g.globalAlpha = 1
    if (s.dirt > 0.02) { g.globalAlpha = 0.85 * s.dirt; dot(g, W * RESCUE.stain.x, H * RESCUE.stain.y, W * RESCUE.stain.r * (1 + 0.15 * Math.min(1, s.t / RESCUE.limitS)), ink.dim); g.globalAlpha = 1 }
    // the suds where the cloth went, fading as they go
    s.foam.forEach((p, k) => { g.globalAlpha = 0.15 + 0.5 * (k / s.foam.length); dot(g, W * p.x + ((k * 13) % 9) - 4, H * p.y + ((k * 7) % 9) - 4, 5 + (k % 3) * 2, ink.cream) }); g.globalAlpha = 1
    // the fold to make next: an arrow across the shirt
    if (s.phase === 'fold' && s.folds < 3) { const k = s.folds, from = k === 0 ? [0.25, 0.5] : k === 1 ? [0.75, 0.5] : [0.5, 0.8], to = k === 0 ? [0.5, 0.5] : k === 1 ? [0.5, 0.5] : [0.5, 0.35]; g.strokeStyle = ink.accent; g.lineWidth = 5; g.globalAlpha = 0.5 + 0.4 * Math.sin(s.t * 6); g.beginPath(); g.moveTo(W * from[0]!, H * from[1]!); g.lineTo(W * to[0]!, H * to[1]!); g.stroke(); dot(g, W * to[0]!, H * to[1]!, 9, ink.accent); g.globalAlpha = 1 }
    if (s.last) dot(g, W * s.last.x, H * s.last.y, 10, ink.cream)
  },
})

/* ─────────── BANNER CREW · three of you lift on "up", then keep the banner level against the gusts ─────────── */
export type Banner = ExtraState & {act: 'banner-crew'; lv: number; tilt: number; wind: number; level: number; held: Pt | null; lifted: boolean; liftAt: number; gustSeed: number}
export const BANNER = {limitS: 30, holdS: 18, levelWithin: 0.15, liftEvery: 2.4, gustS: 2.5, gust: 1.6, rise: 0.7} as const
/** the wind of gust k: seeded, and stronger the longer the banner is up (the end of the match is the windiest) */
export const gustOf = (s: Pick<Banner, 'gustSeed' | 'lv'>, k: number, up: number): number => (seeded(s.gustSeed + k)() - 0.5) * BANNER.gust * (1 + BANNER.rise * Math.min(1, up / BANNER.holdS) + 0.25 * s.lv)
registerAct<Banner>({
  id: 'banner-crew', start: o => ({extra: true, act: 'banner-crew', t: 0, done: false, lv: o.level ?? 0, tilt: 0, wind: 0, level: 0, held: null, lifted: false, liftAt: 0, gustSeed: o.seed}),
  step: (s, dt) => {
    if (s.done) return []
    const ev: ActCue[] = []
    s.t += dt
    if (!s.lifted) { if (Math.floor(s.t / BANNER.liftEvery) !== Math.floor((s.t - dt) / BANNER.liftEvery)) ev.push('tick'); if (s.t >= BANNER.limitS) s.done = true; return ev }
    // the gusts: a seeded wind that turns every few seconds
    const up = s.t - s.liftAt, k = Math.floor(up / BANNER.gustS), was = s.wind
    s.wind = gustOf(s, k, up)
    if (Math.abs(s.wind - was) > 0.5 && Math.abs(s.wind) > 0.6) ev.push('crowd-murmur')
    s.tilt = clamp(s.tilt + s.wind * dt * 0.5, -1, 1)
    if (Math.abs(s.tilt) <= BANNER.levelWithin) s.level += dt
    else if (Math.abs(s.tilt) > 0.6 && Math.abs(s.tilt - s.wind * dt * 0.5) <= 0.6) ev.push('gauge-down')
    if (s.level >= BANNER.holdS || s.t >= BANNER.limitS) { s.done = true; ev.push(s.level >= BANNER.holdS ? 'crowd-roar' : 'objective') }
    return ev
  },
  // lift: a swipe up on the beat; then lean into the wind by dragging the pole the other way
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.held = i.p; return [] }
    if (!s.held) return []
    const dx = i.p.x - s.held.x, dy = i.p.y - s.held.y
    if (!s.lifted) { if (i.k === 'up' && dy < -0.15) { s.held = null; const off = (s.t % BANNER.liftEvery) / BANNER.liftEvery; if (off < 0.25 || off > 0.75) { s.lifted = true; s.liftAt = s.t; return ['clap', 'reveal'] } return ['bounce'] } return [] }
    s.tilt = clamp(s.tilt + dx * 1.2, -1, 1); s.held = i.k === 'up' ? null : i.p
    return []
  },
  // the tap way: a tap lifts with the others, then each tap brings the banner one step back toward level
  tap: s => { if (!s.lifted) { s.lifted = true; s.liftAt = s.t; return ['clap', 'reveal'] } s.tilt *= 0.4; return ['tick'] },
  result: s => ({grade: s.level >= BANNER.holdS ? 'clean' : 'part', flags: {'script:banner:held': s.level >= BANNER.holdS ? 'level' : 'crooked'}, keep: null}),
  limit: () => BANNER.limitS,
  tier: s => (s.level >= BANNER.holdS * 0.5 ? 'scrappy' : 'missed'),
  words: s => words('banner-crew', s.lifted ? 'hold' : 'lift'),
  meter: s => (s.lifted ? s.level / BANNER.holdS : 0),
  draw: (g, W, H, s, ink, now) => {
    // the next gust, shown a beat before it comes (a flag on the pole leans its way)
    const up = s.t - s.liftAt, next = s.lifted ? gustOf(s, Math.floor(up / BANNER.gustS) + 1, up + BANNER.gustS) : 0, soon = s.lifted && (up % BANNER.gustS) > BANNER.gustS - 0.8
    if (soon) { g.globalAlpha = 0.8; g.fillStyle = ink.accent; g.beginPath(); g.moveTo(W / 2, H * 0.06); g.lineTo(W / 2 + Math.sign(next) * W * 0.06 * Math.min(1.6, Math.abs(next)), H * 0.08); g.lineTo(W / 2, H * 0.1); g.fill(); g.globalAlpha = 1 }
    const cy = H * (s.lifted ? 0.4 : 0.7), a = s.tilt * 0.5
    g.save(); g.translate(W / 2, cy); g.rotate(a)
    g.fillStyle = Math.abs(s.tilt) <= BANNER.levelWithin ? ink.accent : ink.b3; g.fillRect(-W * 0.38, -H * 0.1, W * 0.76, H * 0.2)
    g.fillStyle = ink.cream; for (const x of [-0.38, 0, 0.38]) g.fillRect(W * x - 3, -H * 0.1, 6, H * 0.45)
    g.restore()
    // the beat for the lift: a pulse that peaks on "up"
    if (!s.lifted) { const off = (s.t % BANNER.liftEvery) / BANNER.liftEvery, on = off < 0.25 || off > 0.75; g.globalAlpha = on ? 0.9 : 0.3; dot(g, W / 2, H * 0.12, on ? 20 : 10, ink.accent); g.globalAlpha = 1 }
    // the wind: streaks across the top, toward where it pushes
    g.globalAlpha = 0.5; for (let k = 0; k < 6; k++) { const x = ((now * 0.4 * Math.sign(s.wind || 1) + k / 6) % 1 + 1) % 1; g.fillStyle = ink.dim; g.fillRect(W * x, H * (0.05 + k * 0.03), W * 0.08 * Math.abs(s.wind), 2) } g.globalAlpha = 1
  },
})

/* ─────────── PENALTY WALL · chalk squares on the wall: aim with a drag, hold for power, five shots ─────────── */
export type Wall = ExtraState & {act: 'penalty-wall'; lv: number; r: number; targets: Pt[]; hit: boolean[]; aim: Pt | null; charge: number; held: number; charging: boolean; shots: number; last: Pt | null; lastAt: number}
/** the power swings up and back while he holds (`swing` per second); each square he hits, the next ones are smaller */
export const WALL = {shots: 5, need: 3, r: 0.075, limitS: 50, sweet: [0.55, 0.85] as const, swing: 0.9, shrink: 0.82} as const
/** the power after holding `held` seconds: up to full and back down, again (a gauge, not a ramp) */
export const wallCharge = (held: number, lv = 0): number => { const k = (held * (WALL.swing + 0.15 * lv)) % 2; return k <= 1 ? k : 2 - k }
registerAct<Wall>({
  id: 'penalty-wall',
  start: o => { const r = seeded(o.seed), lv = o.level ?? 0; return {extra: true, act: 'penalty-wall', t: 0, done: false, lv, r: WALL.r - 0.008 * lv, held: 0, lastAt: -9, targets: [0, 1, 2].map(k => ({x: 0.2 + k * 0.3 + (r() - 0.5) * 0.08, y: 0.18 + r() * 0.22})), hit: [false, false, false], aim: null, charge: 0, charging: false, shots: 0, last: null} },
  step: (s, dt) => { s.t += dt; if (s.charging) { s.held += dt; s.charge = wallCharge(s.held, s.lv) } if (s.t >= WALL.limitS && !s.done) s.done = true; return [] },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.aim = i.p; s.charging = true; s.charge = 0; s.held = 0; return [] }
    if (i.k === 'move') { s.aim = i.p; return [] }
    s.charging = false
    return shoot(s, s.aim ?? i.p, s.charge)
  },
  // the tap way: the ball goes at the next square with a fair strike
  tap: s => { const k = s.hit.findIndex(h => !h); return shoot(s, k >= 0 ? s.targets[k]! : {x: 0.5, y: 0.3}, 0.7) },
  result: s => { const n = s.hit.filter(Boolean).length; return {grade: n >= WALL.need ? 'clean' : 'part', flags: {'script:wall:squares': n}, keep: null} },
  limit: () => WALL.limitS,
  tier: s => (s.hit.some(Boolean) ? 'scrappy' : 'missed'),
  words: s => words('penalty-wall', s.charging ? 'power' : undefined),
  meter: s => s.hit.filter(Boolean).length / s.targets.length,
  draw: (g, W, H, s, ink, _now, fx) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H * 0.62)
    for (let r = 0; r < 8; r++) for (let k = 0; k < 10; k++) { g.fillStyle = (r + k) % 2 ? ink.b3 : ink.b2; g.fillRect(k * W / 10 + (r % 2) * W / 20, r * H * 0.0775, W / 10 - 2, H * 0.0775 - 2) }
    s.targets.forEach((t, k) => { const r = s.hit[k] ? WALL.r : s.r; if (s.hit[k]) { g.fillStyle = ink.accent; g.globalAlpha = 0.35; g.fillRect(W * (t.x - r), H * (t.y - r), W * r * 2, H * r * 2); g.globalAlpha = 1 } g.strokeStyle = s.hit[k] ? ink.accent : ink.cream; g.lineWidth = 3; g.strokeRect(W * (t.x - r), H * (t.y - r), W * r * 2, H * r * 2) })
    // the mark the ball leaves on the bricks, and the ball flying to it for a moment
    if (s.last) { const k = Math.min(1, (s.t - s.lastAt) * 4); dot(g, W * (0.5 + (s.last.x - 0.5) * k), H * (0.86 + (s.last.y - 0.86) * k), 8 + 10 * (1 - k), ink.cream) }
    for (let k = 0; k < WALL.shots; k++) dot(g, W * (0.06 + k * 0.04), H * 0.66, 5, k < s.shots ? ink.dim : ink.cream)
    if (s.aim) { g.strokeStyle = ink.dim; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(W * 0.5, H * 0.9); g.lineTo(W * s.aim.x, H * s.aim.y); g.stroke(); g.setLineDash([]) }
    // the power bar: the sweet band is marked
    g.fillStyle = ink.b3; g.fillRect(W * 0.1, H * 0.94, W * 0.8, 10); g.fillStyle = ink.line; g.fillRect(W * (0.1 + 0.8 * WALL.sweet[0]), H * 0.94, W * 0.8 * (WALL.sweet[1] - WALL.sweet[0]), 10)
    g.fillStyle = ink.accent; g.fillRect(W * 0.1, H * 0.94 + 2, W * 0.8 * s.charge, 6)
    if (!s.last || s.t - s.lastAt > 0.25) squashed(g, W * 0.5, H * 0.86, s.charging ? 0.6 * s.charge : fx?.pop ?? 0, !!fx?.reduced, () => dot(g, W * 0.5, H * 0.86, 12, ink.cream))
  },
})
function shoot(s: Wall, at: Pt, power: number): ActCue[] {
  if (s.done) return []
  s.shots++
  // too soft drops short, too hard sails high; in the sweet band it goes where he aimed
  const sweet = power >= WALL.sweet[0] && power <= WALL.sweet[1]
  const land = {x: at.x, y: sweet ? at.y : power < WALL.sweet[0] ? at.y + (WALL.sweet[0] - power) * 0.6 : at.y - (power - WALL.sweet[1]) * 0.8}
  s.last = land; s.lastAt = s.t; s.aim = null; s.charge = 0; s.held = 0
  const k = s.targets.findIndex((t, j) => !s.hit[j] && Math.abs(t.x - land.x) <= s.r && Math.abs(t.y - land.y) <= s.r)
  // a square hit: the next ones are chalked smaller (better feet, a harder wall)
  if (k >= 0) { s.hit[k] = true; s.r *= WALL.shrink }
  if (s.shots >= WALL.shots || s.hit.every(Boolean)) s.done = true
  return ['kick', k >= 0 ? 'clap' : 'bounce']
}

/* ─────────── FIND MY PEOPLE · pan across the crowd on the grass; shout, and the one you look for waves ─────────── */
export type Crowd = ExtraState & {act: 'find-my-people'; lv: number; decoys: Pt[]; view: number; who: Pt; others: Pt[]; drag: Pt | null; wave: number; shouts: number; found: boolean; misses: number}
export const CROWD = {limitS: 45, width: 3, waveS: 1.2} as const
registerAct<Crowd>({
  id: 'find-my-people',
  start: o => { const r = seeded(o.seed), lv = o.level ?? 0; return {extra: true, act: 'find-my-people', t: 0, done: false, lv, decoys: Array.from({length: 3 + 2 * lv}, () => ({x: r() * CROWD.width, y: 0.25 + r() * 0.55})), view: 0, who: {x: 0.4 + r() * 2.2, y: 0.3 + r() * 0.45}, others: Array.from({length: 70}, () => ({x: r() * CROWD.width, y: 0.2 + r() * 0.65})), drag: null, wave: 0, shouts: 0, found: false, misses: 0} },
  step: (s, dt) => { s.t += dt; s.wave = Math.max(0, s.wave - dt); if (s.t >= CROWD.limitS && !s.done) s.done = true; return [] },
  limit: () => CROWD.limitS,
  tier: s => (s.found ? 'scrappy' : 'missed'),
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.drag = i.p; return [] }
    if (i.k === 'move' && s.drag) { s.view = clamp(s.view - (i.p.x - s.drag.x), 0, CROWD.width - 1); s.drag = i.p; return [] }
    if (i.k === 'up') {
      const moved = s.drag ? Math.abs(i.p.x - s.drag.x) : 0
      s.drag = null
      if (moved > 0.02) return []
      // a tap on a face: is it him?
      const at = {x: s.view + i.p.x, y: i.p.y}
      if (Math.hypot(at.x - s.who.x, at.y - s.who.y) < 0.06) { s.found = true; s.done = true; return ['reveal', 'crowd-roar'] }
      s.misses++; return ['bounce']
    }
    return []
  },
  // the tap way: shout his name; he waves, and the view turns a little toward him
  tap: s => { s.shouts++; s.wave = CROWD.waveS; s.view = clamp(s.view + (s.who.x - 0.5 - s.view) * 0.5, 0, CROWD.width - 1); if (Math.abs(s.who.x - 0.5 - s.view) < 0.05 && s.shouts >= 3) { s.found = true; s.done = true; return ['reveal'] } return ['whistle'] },
  result: s => ({grade: s.found && s.shouts <= 1 ? 'clean' : 'part', flags: {'script:crowd:found': s.found ? 'found' : 'found-me'}, keep: null}),
  words: s => words('find-my-people', s.wave > 0 ? 'wave' : undefined),
  meter: s => clamp(1 - Math.abs(s.who.x - 0.5 - s.view) / (CROWD.width - 1)),
  draw: (g, W, H, s, ink, now) => {
    g.fillStyle = ink.b2; g.fillRect(0, H * 0.15, W, H * 0.8)
    // The treads scroll with the same view as the supporters.
    g.fillStyle = ink.line
    for (let i = 0; i < 9; i++) {
      const y = H * (0.18 + i * 0.09)
      g.fillRect(0, y, W, 2)
      for (let n = -1; n < 9; n++) g.fillRect(n * 90 - ((s.view * W) % 90), y - 9, 64, 4)
    }
    // the crowd sways, more as the kick-off nears (the rising beat): finding one face gets harder by the second
    const sway = (k: number) => Math.sin(now * (1.5 + (k % 5) * 0.2) + k) * 0.006 * (1 + 2 * Math.min(1, s.t / CROWD.limitS))
    s.others.forEach((p, k) => { const x = p.x - s.view + sway(k); if (x > -0.05 && x < 1.05) { dot(g, W * x, H * p.y, 9, ink.dim); g.fillStyle = ink.b3; g.fillRect(W * x - 7, H * p.y + 8, 14, 18)
      g.fillStyle = ink.bg; g.fillRect(W * x - 7, H * p.y - 7, 14, 4)
      g.fillStyle = ink.cream; g.fillRect(W * x - 5, H * p.y - 1, 2, 2); g.fillRect(W * x + 3, H * p.y - 1, 2, 2)
      if (k % 3 === 0) { g.fillStyle = ink.line; g.fillRect(W * x - 7, H * p.y + 15, 14, 4) } } })
    // the ones in the colour too: a hat, not his scarf (the detail he is looking for)
    s.decoys.forEach((p, k) => { const x = p.x - s.view + sway(k + 70); if (x > -0.05 && x < 1.05) { dot(g, W * x, H * p.y, 9, ink.dim); dot(g, W * x, H * p.y - 9, 6, ink.accent); g.fillStyle = ink.b3; g.fillRect(W * x - 7, H * p.y + 8, 14, 18) } })
    const x = s.who.x - s.view
    if (x > -0.05 && x < 1.05) {
      dot(g, W * x, H * s.who.y, 9, ink.dim); g.fillStyle = ink.accent; g.fillRect(W * x - 8, H * s.who.y + 8, 16, 6) // his scarf, the one thing to look for
      if (s.wave > 0) { g.strokeStyle = ink.cream; g.lineWidth = 4; g.beginPath(); g.moveTo(W * x + 8, H * s.who.y); g.lineTo(W * x + 20, H * s.who.y - 20 - 8 * Math.sin(now * 12)); g.stroke() }
    }
    // where the view is, along the whole crowd
    g.fillStyle = ink.line; g.fillRect(W * 0.1, H * 0.06, W * 0.8, 4); g.fillStyle = ink.cream; g.fillRect(W * (0.1 + 0.8 * s.view / CROWD.width), H * 0.06 - 2, W * 0.8 / CROWD.width, 8)
  },
})
