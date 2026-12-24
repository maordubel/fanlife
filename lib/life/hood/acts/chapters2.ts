/**
 * LIFE · the hood — five more acts (round 3, group chapters2): SPOT THE SHIRT (Kit Detective), SHIRT RESCUE, BANNER CREW,
 * PENALTY WALL, FIND MY PEOPLE. Same bar as the wall: the real verb on touch, one goal, 20–60 s, a TAP way, a meter for
 * every sound, a hint after a stall, a result the story keeps. Pure and seeded; each registers itself (`registry.ts`).
 * Coordinates are 0..1 across the card.
 */
import type {ActCue, Pt} from './acts'
import {registerAct, type ExtraState} from './registry'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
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
export const CROWD = {limitS: 45, width: 3, waveS: 1.2, rows: [0.26, 0.41, 0.57, 0.74], a: 21} as const
/** who stands at place k: one of the street's own bodies (never the scarf he is looking for) */
export const crowdFace = (k: number): {id: 'f-man' | 'f-mum' | 'f-teen' | 'f-big' | 'f-old' | 'f-girl' | 'f-boy'} => ({id: (['f-man', 'f-mum', 'f-teen', 'f-big', 'f-old', 'f-girl', 'f-boy'] as const)[(k * 5 + (k >> 2)) % 7]!})
/** a full terrace: four rows, one place each, then him, and the ones who only look like him, in places of their own */
function crowdPlaces(r: () => number, decoys: number): {who: Pt; decoys: Pt[]; others: Pt[]} {
  const all: Pt[] = CROWD.rows.flatMap((y, n) => Array.from({length: CROWD.a}, (_, i) => ({x: (i + 0.25 + 0.5 * (n % 2)) * CROWD.width / CROWD.a + (r() - 0.5) * 0.03, y})))
  // not on the screen he opens on, and not at the very edge
  const far = all.map((p, i) => ({p, i})).filter(q => q.p.x > 1.05 && q.p.x < CROWD.width - 0.2), at = far[Math.floor(r() * far.length)]!.i, off = new Set<number>()
  while (off.size < decoys) { const i = Math.floor(r() * all.length); if (i !== at) off.add(i) }
  return {who: all[at]!, decoys: [...off].map(i => all[i]!), others: all.filter((_, i) => i !== at && !off.has(i))}
}
registerAct<Crowd>({
  id: 'find-my-people',
  start: o => { const lv = o.level ?? 0; return {extra: true, act: 'find-my-people', t: 0, done: false, lv, view: 0, ...crowdPlaces(seeded(o.seed), 4 + 2 * lv), drag: null, wave: 0, shouts: 0, found: false, misses: 0} },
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
})
