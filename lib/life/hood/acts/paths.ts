/**
 * LIFE · the hood — the acts of the adult paths (round 3, group paths): THE ROUTE (four-journeys), THE COUNTER
 * (late-shift), ONE EXPOSURE, WHO WAS THERE, SORT IT OUT (ticket-desk), THE MOSAIC (tifo-mosaic), MAKE IT FIT
 * (fanzine-deadline), SIGHTLINES (four-sightlines), THE PULL (print-room). Same bar as the wall: the real verb on touch,
 * one goal, 20–60 s, a TAP way that needs no steady hand, a meter for every sound, a hint after a stall, a result the
 * story keeps (`act:<id>:<what>` flags; the grade lands as `act:<mission>`). Pure and seeded; each registers itself
 * (`registry.ts`). Coordinates are 0..1 across the card. No colour literal: the card's ink only.
 */
import type {ActCue, ActInput, Pt} from './acts'
import {registerAct, type ExtraState, type Ink} from './registry'
import {squashed} from './juice'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r
const words = (id: string, phase?: string) => ({goal: `story.act.${id}.goal${phase ? `.${phase}` : ''}`, hint: `story.act.${id}.hint${phase ? `.${phase}` : ''}`})
const shuffle = <T>(xs: T[], r: () => number): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
type G = CanvasRenderingContext2D
const dot = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
/** a small shape mark (circle, square, triangle, diamond) — the clue a slip, a card or a tray carries instead of a letter */
const mark = (g: G, k: number, x: number, y: number, s: number, c: string) => {
  g.fillStyle = c; g.beginPath()
  if (k % 4 === 0) g.arc(x, y, s, 0, Math.PI * 2)
  else if (k % 4 === 1) g.rect(x - s, y - s, s * 2, s * 2)
  else if (k % 4 === 2) { g.moveTo(x, y - s); g.lineTo(x + s, y + s); g.lineTo(x - s, y + s); g.closePath() }
  else { g.moveTo(x, y - s * 1.2); g.lineTo(x + s, y); g.lineTo(x, y + s * 1.2); g.lineTo(x - s, y); g.closePath() }
  g.fill()
}
/** the clock of an act, a thinning arc in the corner (the visual twin of the ticking) */
const clock = (g: G, W: number, t: number, limit: number, ink: Ink) => {
  g.strokeStyle = ink.line; g.lineWidth = 6; g.beginPath(); g.arc(W - 34, 34, 20, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = t > limit * 0.8 ? ink.accent : ink.cream; g.beginPath(); g.arc(W - 34, 34, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t / limit)); g.stroke()
}

/* ─────────── THE ROUTE · four-journeys: draw the way through every stop, in order, before the clock ─────────── */
export type Route = ExtraState & {act: 'four-journeys'; lv: number; lanes: number[]; cut: number; stops: Pt[]; reached: number; trail: Pt[]; drawing: boolean; limit: number}
/** `busFrom`: the traffic starts after a few seconds and runs faster as the clock goes (a line drawn across a bus is cut) */
export const ROUTE = {stops: 5, r: 0.07, limitS: 40, tapCost: 3, busFrom: 4, bus: {w: 0.12, h: 0.05}} as const
/** where the bus in lane k is now (off the map before it starts) */
export const busAt = (s: Pick<Route, 't' | 'lanes' | 'lv'>, k: number): Pt => {
  const run = s.t - ROUTE.busFrom - k * 3
  if (run < 0) return {x: -1, y: s.lanes[k]!}
  const speed = 0.16 + 0.006 * run + 0.05 * s.lv, x = ((run * speed) % 1.5) - 0.25
  return {x: k % 2 ? 1 - x : x, y: s.lanes[k]!}
}
const onBus = (s: Route, p: Pt) => s.lanes.some((_, k) => { const b = busAt(s, k); return Math.abs(p.x - b.x) < ROUTE.bus.w / 2 + 0.02 && Math.abs(p.y - b.y) < ROUTE.bus.h / 2 + 0.02 })
export function route(seed: number, lv = 0): Route {
  const r = seeded(seed), n = ROUTE.stops + (lv >= 2 ? 1 : 0)
  const stops = Array.from({length: n}, (_, i) => ({x: 0.12 + (i / (n - 1)) * 0.76, y: 0.25 + r() * 0.6}))
  return {extra: true, act: 'four-journeys', t: 0, done: false, lv, lanes: Array.from({length: 1 + Math.min(1, lv)}, (_, k) => 0.35 + k * 0.3 + r() * 0.1), cut: 0, stops, reached: 1, trail: [stops[0]!], drawing: false, limit: ROUTE.limitS}
}
const reach = (s: Route): ActCue[] => { s.reached++; if (s.reached >= s.stops.length) { s.done = true; return ['bus', 'objective'] } return ['bus'] }
registerAct<Route>({
  id: 'four-journeys', start: o => route(o.seed, o.level ?? 0),
  step: (s, dt) => { if (s.done) return []; const was = Math.floor(s.limit - s.t); s.t += dt; if (s.t >= s.limit) { s.done = true; return ['gauge-down'] } return s.limit - s.t < 10 && Math.floor(s.limit - s.t) !== was ? ['tick'] : [] },
  // the line starts from the last stop reached; it reaches the next only through it (no skipping a stop)
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.drawing = near(i.p, s.trail[s.trail.length - 1]!, ROUTE.r * 1.6); return s.drawing ? ['page'] : [] }
    if (i.k === 'up') { s.drawing = false; s.trail.push(s.stops[s.reached - 1]!); return [] }
    if (!s.drawing) return []
    // a bus across the line: the leg is cut back to the last stop (draw round it, or wait for it to pass)
    if (onBus(s, i.p)) { s.drawing = false; s.cut++; const from = s.stops[s.reached - 1]!; while (s.trail.length && s.trail[s.trail.length - 1] !== from) s.trail.pop(); if (!s.trail.length) s.trail.push(from); return ['bounce'] }
    s.trail.push(i.p); if (s.trail.length > 400) s.trail.shift()
    return near(i.p, s.stops[s.reached]!, ROUTE.r) ? reach(s) : []
  },
  // the tap way: the line walks itself to the next stop, at a cost of a few seconds of the clock
  tap: s => { if (s.done) return []; s.trail.push(s.stops[s.reached]!); s.t = Math.min(s.limit, s.t + ROUTE.tapCost); return reach(s) },
  result: s => ({grade: s.reached >= s.stops.length && s.t < s.limit && s.cut === 0 ? 'clean' : 'part', flags: {'act:four-journeys:route': s.reached >= s.stops.length ? 'made' : 'late', 'act:four-journeys:stops': s.reached}, keep: null}),
  limit: s => s.limit,
  tier: s => (s.reached >= s.stops.length ? 'scrappy' : 'missed'),
  words: () => words('four-journeys'),
  meter: s => s.reached / s.stops.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 6; i++) { g.strokeStyle = ink.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, (H * i) / 6); g.lineTo(W, (H * i) / 6); g.stroke() }
    g.strokeStyle = ink.accent; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); s.trail.forEach((p, i) => (i ? g.lineTo(p.x * W, p.y * H) : g.moveTo(p.x * W, p.y * H))); g.stroke()
    s.stops.forEach((p, i) => { dot(g, p.x * W, p.y * H, 16, i < s.reached ? ink.accent : ink.b3); g.strokeStyle = ink.cream; g.lineWidth = 2; g.beginPath(); g.arc(p.x * W, p.y * H, 16, 0, Math.PI * 2); g.stroke() })
    if (!s.done) { const n = s.stops[s.reached]!; g.globalAlpha = 0.25 + 0.25 * Math.sin(s.t * 6); dot(g, n.x * W, n.y * H, 26, ink.cream); g.globalAlpha = 1 }
    // the traffic: a bus along each lane, its road marked
    s.lanes.forEach((y, k) => { g.strokeStyle = ink.line; g.lineWidth = 2; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(0, y * H); g.lineTo(W, y * H); g.stroke(); g.setLineDash([]); const b = busAt(s, k); g.fillStyle = ink.dim; g.fillRect((b.x - ROUTE.bus.w / 2) * W, (b.y - ROUTE.bus.h / 2) * H, ROUTE.bus.w * W, ROUTE.bus.h * H); g.fillStyle = ink.b2; for (let w = 0; w < 3; w++) g.fillRect((b.x - ROUTE.bus.w / 2 + 0.012 + w * 0.035) * W, (b.y - ROUTE.bus.h / 2 + 0.008) * H, 0.025 * W, 0.016 * H) })
    clock(g, W, s.t, s.limit, ink)
  },
})

/* ─────────── THE SORT · one engine, two tables: the COUNTER (late-shift: each slip to the tray with its mark) and the
   DESK (ticket-desk: each card left or right by the rule). The same verb, so the same rules: the pile, the rush that joins
   it halfway (sooner on a sharper life), a clean run that counts, and the clock. ─────────── */
type SortCore = ExtraState & {lv: number; at: number; wrong: number; joined: number; rushSeed: number}
/** the rush: when more join the pile (the second only on a sharper life), and how many each time */
export const SORT = {rushAt: [18, 10] as const, rushN: 2} as const
/** the pile grows when the rush comes in (`make` draws the next item off the act's own seed) */
function sortRush<T>(s: SortCore, list: T[], make: (r: () => number) => T): ActCue[] {
  const due = [...SORT.rushAt].slice(0, 1 + Math.min(1, s.lv)).sort((a, b) => a - b).filter(at => s.t >= at).length
  if (due <= s.joined || s.done) return []
  const r = seeded(s.rushSeed + s.joined * 7)
  for (let k = 0; k < SORT.rushN; k++) list.push(make(r))
  s.joined = due
  return ['door']
}
/** one item judged: the right place takes it (a hit), the wrong one thuds; the last one rings the end */
function sortJudge<T>(s: SortCore, list: T[], ok: boolean, hit: ActCue): ActCue[] {
  if (!ok) { s.wrong++; return ['bounce'] }
  s.at++
  if (s.at >= list.length) { s.done = true; return [hit, 'objective'] }
  return [hit]
}
const sortTier = (s: SortCore, n: number): 'scrappy' | 'missed' => (s.at >= n ? 'scrappy' : 'missed')

export type Counter = SortCore & {act: 'late-shift'; slips: number[]; held: Pt | null; matched: number}
export const COUNTER = {slips: 6, trays: [0.2, 0.5, 0.8] as const, trayY: 0.78, slipAt: {x: 0.5, y: 0.22} as Pt, limitS: 45} as const
export function counter(seed: number, lv = 0): Counter {
  const r = seeded(seed)
  return {extra: true, act: 'late-shift', t: 0, done: false, lv, joined: 0, rushSeed: seed + 11, slips: Array.from({length: COUNTER.slips}, () => Math.floor(r() * 3)), at: 0, held: null, wrong: 0, matched: 0}
}
function drop(s: Counter, tray: number): ActCue[] {
  const ok = tray === s.slips[s.at]
  if (ok) s.matched++
  return sortJudge(s, s.slips, ok, 'coins')
}
registerAct<Counter>({
  id: 'late-shift', start: o => counter(o.seed, o.level ?? 0),
  step: (s, dt) => { if (s.done) return []; s.t += dt; const ev = sortRush(s, s.slips, r => Math.floor(r() * 3)); if (s.t >= COUNTER.limitS) { s.done = true; return ['whistle'] } return ev },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.held = near(i.p, COUNTER.slipAt, 0.12) ? i.p : null; return s.held ? ['page'] : [] }
    if (i.k === 'move') { if (s.held) s.held = i.p; return [] }
    if (!s.held) return []
    s.held = null
    const tray = COUNTER.trays.findIndex(x => Math.abs(i.p.x - x) < 0.13 && i.p.y > COUNTER.trayY - 0.15)
    return tray >= 0 ? drop(s, tray) : []
  },
  tap: s => (s.done ? [] : drop(s, s.slips[s.at]!)),
  result: s => ({grade: s.at >= s.slips.length && s.wrong <= 1 ? 'clean' : 'part', flags: {'act:late-shift:orders': s.matched, 'act:late-shift:handover': s.at >= s.slips.length ? 'on-time' : 'short'}, keep: null}),
  limit: () => COUNTER.limitS,
  tier: s => sortTier(s, s.slips.length),
  words: s => words('late-shift', s.joined > 0 && s.t - SORT.rushAt[s.lv >= 1 ? 1 : 0] < 3 ? 'rush' : undefined),
  meter: s => s.matched / s.slips.length,
  draw: (g, W, H, s, ink, _now, fx) => {
    // Rails, printed queue and receipt slots.
    g.fillStyle = ink.line
    for (let i = 0; i < 7; i++) g.fillRect(0, H * i / 7, W, 2)
    for (const x of COUNTER.trays) {
      g.fillStyle = ink.dim; g.fillRect((x - 0.123) * W, (COUNTER.trayY - 0.086) * H, 0.246 * W, 0.217 * H)
      g.fillStyle = ink.bg; g.fillRect((x - 0.09) * W, (COUNTER.trayY - 0.12) * H, 0.18 * W, 10)
    }
    COUNTER.trays.forEach((x, k) => { g.fillStyle = ink.b2; g.fillRect((x - 0.12) * W, (COUNTER.trayY - 0.08) * H, 0.24 * W, 0.2 * H); mark(g, k, x * W, (COUNTER.trayY + 0.02) * H, 14, ink.dim) })
    // the queue of slips waiting (it grows when the rush comes in), the active one under his finger
    for (let j = s.at + 1; j < s.slips.length; j++) { g.fillStyle = j >= COUNTER.slips ? ink.accent : ink.b3; g.fillRect(W * 0.05, H * (0.1 + (j - s.at) * 0.07), W * 0.12, H * 0.05) }
    if (!s.done) { const p = s.held ?? COUNTER.slipAt; squashed(g, p.x * W, p.y * H, fx?.pop ?? 0, !!fx?.reduced, () => { g.fillStyle = ink.cream; g.fillRect(p.x * W - 50, p.y * H - 34, 100, 68); mark(g, s.slips[s.at]!, p.x * W + 30, p.y * H - 16, 9, ink.accent) }) }
    clock(g, W, s.t, COUNTER.limitS, ink)
  },
})

/* ─────────── ONE EXPOSURE · drag the frame to hold everybody (the one at the edge too), then press once ─────────── */
export type Exposure = ExtraState & {act: 'one-exposure'; lv: number; home: number[]; people: number[]; cx: number; w: number; grab: Pt | null; shot: boolean; whole: boolean; blinked: boolean}
/** `wander`: the one at the edge will not stand still (more on a sharper life); `blink`: somebody blinks now and then — press between */
export const EXPOSURE = {people: 5, minW: 0.22, maxW: 0.8, shutterY: 0.86, limitS: 40, wander: 0.07, blinkEvery: 3.2, blinkS: 0.45, blinkFrom: 2.5} as const
/** is somebody blinking at t (a beat that comes round; the face that blinks is drawn with its eyes shut) */
export const blinking = (t: number): boolean => t >= EXPOSURE.blinkFrom && ((t - EXPOSURE.blinkFrom) % EXPOSURE.blinkEvery) < EXPOSURE.blinkS
export function exposure(seed: number, lv = 0): Exposure {
  const r = seeded(seed), mid = 0.35 + r() * 0.3
  // a group close together, and one more at the edge of it (the one a quick frame crops out)
  const people = [...Array.from({length: EXPOSURE.people - 1}, (_, i) => mid - 0.12 + i * 0.08), mid + (r() < 0.5 ? -0.26 : 0.3)].map(x => clamp(x, 0.08, 0.92))
  return {extra: true, act: 'one-exposure', t: 0, done: false, lv, home: [...people], people, cx: mid, w: 0.3, grab: null, shot: false, whole: false, blinked: false}
}
export const framed = (s: Pick<Exposure, 'people' | 'cx' | 'w'>) => s.people.filter(x => Math.abs(x - s.cx) <= s.w / 2).length
const shoot = (s: Exposure): ActCue[] => { s.shot = true; s.blinked = blinking(s.t); s.whole = framed(s) === s.people.length && !s.blinked; s.done = true; return ['reveal', ...(s.whole ? ['keep' as const] : [])] }
registerAct<Exposure>({
  id: 'one-exposure', start: o => exposure(o.seed, o.level ?? 0),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    // the group shuffles about, the one at the edge most of all, and more as the wait goes on
    const restless = EXPOSURE.wander * (1 + 0.5 * s.lv) * Math.min(1, 0.3 + s.t / 20)
    s.people = s.home.map((x, k) => clamp(x + Math.sin(s.t * (0.9 + k * 0.23) + k) * (k === s.home.length - 1 ? restless : restless * 0.25), 0.05, 0.95))
    return s.t >= EXPOSURE.limitS ? shoot(s) : []
  },
  // drag sideways moves the frame; drag up widens it, down narrows it; a touch on the shutter band takes the picture
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { if (i.p.y > EXPOSURE.shutterY) return shoot(s); s.grab = i.p; return [] }
    if (i.k === 'up') { s.grab = null; return [] }
    if (!s.grab) return []
    s.cx = clamp(s.cx + (i.p.x - s.grab.x), 0.1, 0.9); s.w = clamp(s.w - (i.p.y - s.grab.y), EXPOSURE.minW, EXPOSURE.maxW); s.grab = i.p
    return []
  },
  // the tap way: the frame widens and centres on the group a step at a time; once everyone is in, the tap takes it
  tap: s => {
    if (s.done) return []
    if (framed(s) === s.people.length) return shoot(s)
    const lo = Math.min(...s.people), hi = Math.max(...s.people)
    s.cx += ((lo + hi) / 2 - s.cx) * 0.5; s.w = clamp(s.w + 0.12, EXPOSURE.minW, EXPOSURE.maxW)
    return ['tick']
  },
  result: s => ({grade: s.whole ? 'clean' : 'part', flags: {'act:one-exposure:frame': s.whole ? 'whole' : s.blinked && framed(s) === s.people.length ? 'blinked' : 'cropped'}, keep: null}),
  limit: () => EXPOSURE.limitS,
  tier: s => (s.shot && framed(s) >= s.people.length - 1 ? 'scrappy' : 'missed'),
  words: s => words('one-exposure', s.shot ? 'shot' : undefined),
  meter: s => framed(s) / s.people.length,
  draw: (g, W, H, s, ink, now) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H * 0.8)
    const shut = blinking(s.t)
    s.people.forEach((x, k) => { dot(g, x * W, H * 0.38, 16, ink.cream); g.fillStyle = ink.cream; g.fillRect(x * W - 14, H * 0.42, 28, H * 0.22); g.fillStyle = ink.b3; if (shut && k === 1) g.fillRect(x * W - 9, H * 0.38 - 1, 18, 3); else { dot(g, x * W - 5, H * 0.38 - 1, 2.5, ink.b3); dot(g, x * W + 5, H * 0.38 - 1, 2.5, ink.b3) } })
    // outside the frame is dimmed, the frame itself has corner marks
    g.globalAlpha = s.shot ? 0.85 : 0.55; g.fillStyle = ink.bg
    g.fillRect(0, 0, (s.cx - s.w / 2) * W, H * 0.8); g.fillRect((s.cx + s.w / 2) * W, 0, W, H * 0.8); g.globalAlpha = 1
    g.strokeStyle = framed(s) === s.people.length ? ink.accent : ink.cream; g.lineWidth = 3; g.strokeRect((s.cx - s.w / 2) * W, H * 0.12, s.w * W, H * 0.6)
    g.fillStyle = ink.b3; g.fillRect(0, EXPOSURE.shutterY * H, W, H); dot(g, W / 2, H * 0.93, 22, s.shot ? ink.accent : ink.cream)
    if (s.shot) { g.globalAlpha = Math.max(0, 0.6 - (now % 1)); g.fillStyle = ink.cream; g.fillRect(0, 0, W, H * 0.8); g.globalAlpha = 1 }
  },
})

/* ─────────── WHO WAS THERE · each name card to the place that carries its clue ─────────── */
export type Witness = ExtraState & {act: 'who-was-there'; lv: number; places: {p: Pt; clue: number; shown: number}[]; cards: {clue: number; placed: boolean}[]; held: number | null; at: Pt | null; wrong: number}
/** `peekS`: the marks show at first, then the places go blank — it is his memory that puts the names back (a slip shows a place's mark again) */
export const WITNESS = {n: 4, cardY: 0.86, limitS: 50, peekS: 5, slipShowS: 1.4} as const
const peekOf = (s: Pick<Witness, 'lv'>) => WITNESS.peekS - s.lv
export function witness(seed: number, lv = 0): Witness {
  const r = seeded(seed), clues = shuffle([0, 1, 2, 3], r)
  const places = clues.map((clue, i) => ({p: {x: 0.16 + i * 0.22 + (r() - 0.5) * 0.06, y: 0.25 + r() * 0.35}, clue, shown: -9}))
  return {extra: true, act: 'who-was-there', t: 0, done: false, lv, places, cards: shuffle([0, 1, 2, 3], r).map(clue => ({clue, placed: false})), held: null, at: null, wrong: 0}
}
const cardPos = (i: number): Pt => ({x: 0.14 + i * 0.24, y: WITNESS.cardY})
function place(s: Witness, card: number, at: Pt): ActCue[] {
  const c = s.cards[card]!, spot = s.places.find(pl => near(at, pl.p, 0.11))
  if (!spot) return []
  if (spot.clue !== c.clue) { s.wrong++; spot.shown = s.t; return ['bounce'] }
  c.placed = true
  if (s.cards.every(k => k.placed)) { s.done = true; return ['reveal', 'objective'] }
  return ['reveal']
}
registerAct<Witness>({
  id: 'who-was-there', start: o => witness(o.seed, o.level ?? 0),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= WITNESS.limitS) { s.done = true; return ['gauge-down'] } return [] },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const k = s.cards.findIndex((c, j) => !c.placed && near(i.p, cardPos(j), 0.1)); s.held = k >= 0 ? k : null; s.at = i.p; return s.held !== null ? ['page'] : [] }
    if (i.k === 'move') { s.at = i.p; return [] }
    const k = s.held; s.held = null; s.at = null
    return k === null ? [] : place(s, k, i.p)
  },
  tap: s => { if (s.done) return []; const k = s.cards.findIndex(c => !c.placed); return k < 0 ? [] : place(s, k, s.places.find(pl => pl.clue === s.cards[k]!.clue)!.p) },
  result: s => ({grade: s.cards.every(c => c.placed) && s.wrong <= 1 ? 'clean' : 'part', flags: {'act:who-was-there:placed': s.cards.filter(c => c.placed).length, 'act:who-was-there:sure': s.wrong === 0}, keep: null}),
  limit: () => WITNESS.limitS,
  tier: s => (s.cards.every(c => c.placed) ? 'scrappy' : 'missed'),
  words: s => words('who-was-there', s.t < peekOf(s) ? 'peek' : undefined),
  meter: s => s.cards.filter(c => c.placed).length / s.cards.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H * 0.72)
    g.fillStyle = ink.line
    for (let i = 0; i < 22; i++) {
      g.fillRect(i * 30 + 4, H * 0.69, 17, 7); g.fillRect(i * 30 + 4, 8, 17, 7)
    }
    for (const pl of s.places) {
      const taken = s.cards.some(c => c.placed && c.clue === pl.clue)
      g.strokeStyle = taken ? ink.accent : ink.dim; g.lineWidth = 3; g.setLineDash(taken ? [] : [6, 5]); g.strokeRect(pl.p.x * W - 34, pl.p.y * H - 40, 68, 80); g.setLineDash([])
      // the mark over each place: clear while he looks, then gone (it flashes back after a slip there)
      const vis = s.t < peekOf(s) ? 1 - Math.max(0, (s.t - peekOf(s) + 1)) : s.t - pl.shown < WITNESS.slipShowS ? 1 : 0
      if (vis > 0) { g.globalAlpha = vis; mark(g, pl.clue, pl.p.x * W, pl.p.y * H - 52, 10, s.t - pl.shown < WITNESS.slipShowS ? ink.accent : ink.cream); g.globalAlpha = 1 } else if (!taken) dot(g, pl.p.x * W, pl.p.y * H - 52, 4, ink.line)
      if (taken) mark(g, pl.clue, pl.p.x * W, pl.p.y * H, 20, ink.cream)
    }
    s.cards.forEach((c, j) => {
      if (c.placed) return
      const p = s.held === j && s.at ? s.at : cardPos(j)
      g.fillStyle = ink.cream; g.fillRect(p.x * W - 32, p.y * H - 26, 64, 52); mark(g, c.clue, p.x * W, p.y * H, 12, ink.b3)
    })
  },
})

/* ─────────── SORT IT OUT · ticket-desk: the sort engine's DESK, each card left (written down) or right (only said) ─────────── */
export type Desk = SortCore & {act: 'ticket-desk'; cards: ('written' | 'said')[]; from: Pt | null; dx: number; flung: number; fling: number}
export const DESK = {cards: 8, swipe: 0.18, limitS: 45} as const
const deskCard = (r: () => number): 'written' | 'said' => (r() < 0.5 ? 'written' : 'said')
export function desk(seed: number, lv = 0): Desk {
  const r = seeded(seed)
  return {extra: true, act: 'ticket-desk', t: 0, done: false, lv, joined: 0, rushSeed: seed + 13, cards: Array.from({length: DESK.cards}, () => deskCard(r)), at: 0, from: null, dx: 0, wrong: 0, flung: 0, fling: -9}
}
const sortTo = (s: Desk, side: 'written' | 'said'): ActCue[] => { s.flung = side === 'written' ? -1 : 1; s.fling = s.t; const ok = side === s.cards[s.at]; if (!ok) { s.wrong++; s.at++; if (s.at >= s.cards.length) { s.done = true; return ['bounce', 'objective'] } return ['bounce'] } return sortJudge(s, s.cards, true, 'stamp') }
registerAct<Desk>({
  id: 'ticket-desk', start: o => desk(o.seed, o.level ?? 0),
  step: (s, dt) => { if (s.done) return []; s.t += dt; const ev = sortRush(s, s.cards, deskCard); if (s.t >= DESK.limitS) { s.done = true; return ['whistle'] } return ev },
  // swipe the card left (written down) or right (only said)
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.from = i.p; s.dx = 0; return [] }
    if (!s.from) return []
    s.dx = i.p.x - s.from.x
    if (i.k !== 'up') return []
    s.from = null; const dx = s.dx; s.dx = 0
    return Math.abs(dx) < DESK.swipe ? [] : sortTo(s, dx < 0 ? 'written' : 'said')
  },
  tap: s => (s.done ? [] : sortTo(s, s.cards[s.at]!)),
  result: s => ({grade: s.at >= s.cards.length && s.wrong === 0 ? 'clean' : 'part', flags: {'act:ticket-desk:sorted': s.at, 'act:ticket-desk:slips': s.wrong}, keep: null}),
  limit: () => DESK.limitS,
  tier: s => sortTier(s, s.cards.length),
  words: s => words('ticket-desk', s.joined > 0 && s.t - SORT.rushAt[s.lv >= 1 ? 1 : 0] < 3 ? 'rush' : undefined),
  meter: s => s.at / s.cards.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, H * 0.55, W * 0.22, H * 0.4); g.fillRect(W * 0.78, H * 0.55, W * 0.22, H * 0.4)
    // left tray: lines of writing; right tray: a speech bubble (shapes, no letters)
    for (let k = 0; k < 3; k++) { g.fillStyle = ink.dim; g.fillRect(W * 0.04, H * (0.62 + k * 0.07), W * 0.14, 4) }
    dot(g, W * 0.89, H * 0.7, 26, ink.dim)
    for (let j = Math.min(s.cards.length - 1, s.at + 6); j > s.at; j--) { g.fillStyle = j >= DESK.cards ? ink.accent : ink.b3; g.fillRect(W * 0.38 + (j - s.at) * 3, H * 0.2 - (j - s.at) * 3, W * 0.24, H * 0.4) }
    // the last card flies to its tray
    const fl = s.t - s.fling
    if (fl < 0.3) { const k = fl / 0.3; g.globalAlpha = 1 - k; g.fillStyle = ink.cream; g.save(); g.translate(W * (0.5 + s.flung * 0.4 * k), H * (0.4 + 0.3 * k)); g.rotate(s.flung * k * 0.6); g.fillRect(-W * 0.12, -H * 0.2, W * 0.24, H * 0.4); g.restore(); g.globalAlpha = 1 }
    if (!s.done) {
      const x = W * (0.38 + s.dx), c = s.cards[s.at]!
      g.save(); g.translate(x + W * 0.12, H * 0.4); g.rotate(s.dx * 0.8); g.translate(-x - W * 0.12, -H * 0.4)
      g.fillStyle = ink.cream; g.fillRect(x, H * 0.2, W * 0.24, H * 0.4)
      if (c === 'written') for (let k = 0; k < 4; k++) { g.fillStyle = ink.b3; g.fillRect(x + W * 0.03, H * (0.28 + k * 0.07), W * 0.18, 4) }
      else { dot(g, x + W * 0.12, H * 0.38, 30, ink.b3); g.fillStyle = ink.b3; g.beginPath(); g.moveTo(x + W * 0.08, H * 0.44); g.lineTo(x + W * 0.06, H * 0.52); g.lineTo(x + W * 0.12, H * 0.45); g.fill() }
      g.restore()
    }
    clock(g, W, s.t, DESK.limitS, ink)
  },
})

/* ─────────── THE MOSAIC · tifo-mosaic: flip the cards until the block matches the plan ─────────── */
export type Mosaic = ExtraState & {act: 'tifo-mosaic'; lv: number; plan: boolean[]; now: boolean[]; flips: number; startWrong: number; gusts: number; gustAt: number; gusted: number}
/** a gust off the roof turns a right card wrong every few seconds, oftener as the clock runs (race it) */
export const MOSAIC = {n: 4, grid: {x: 0.08, y: 0.12, s: 0.13}, limitS: 45, gustFrom: 6, gustEvery: 7, gustMin: 3.5} as const
export const nextGust = (s: Pick<Mosaic, 'gusts' | 'lv'>): number => { let t = MOSAIC.gustFrom; for (let k = 0; k < s.gusts; k++) t += Math.max(MOSAIC.gustMin, MOSAIC.gustEvery - k * 0.8 - s.lv); return t }
export function mosaic(seed: number, lv = 0): Mosaic {
  const r = seeded(seed), plan = Array.from({length: MOSAIC.n * MOSAIC.n}, () => r() < 0.5), wrong = 5 + 2 * lv
  const now = [...plan]; for (const i of shuffle(plan.map((_, i) => i), r).slice(0, wrong)) now[i] = !now[i]
  return {extra: true, act: 'tifo-mosaic', t: 0, done: false, lv, plan, now, flips: 0, startWrong: wrong, gusts: 0, gustAt: -9, gusted: -1}
}
const wrongOf = (s: Mosaic) => s.now.filter((v, i) => v !== s.plan[i]).length
function flip(s: Mosaic, i: number): ActCue[] {
  s.now[i] = !s.now[i]; s.flips++
  if (wrongOf(s) === 0) { s.done = true; return ['sticker', 'objective'] }
  return ['sticker']
}
registerAct<Mosaic>({
  id: 'tifo-mosaic', start: o => mosaic(o.seed, o.level ?? 0),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    if (s.t >= MOSAIC.limitS) { s.done = true; return ['gauge-down'] }
    if (s.t >= nextGust(s)) {
      // the gust takes a card that was right (the seed says which)
      const right = s.now.map((v, i) => (v === s.plan[i] ? i : -1)).filter(i => i >= 0), i = right[Math.floor(seeded(s.gusts * 31 + s.plan.length)() * right.length)]
      s.gusts++
      if (i !== undefined) { s.now[i] = !s.now[i]; s.gustAt = s.t; s.gusted = i; return ['crowd-murmur'] }
    }
    return []
  },
  input: (s, i) => {
    if (s.done || i.k !== 'down') return []
    const {x, y, s: z} = MOSAIC.grid, c = Math.floor((i.p.x - x) / z), r = Math.floor((i.p.y - y) / (z * 1.3))
    return c >= 0 && c < MOSAIC.n && r >= 0 && r < MOSAIC.n ? flip(s, r * MOSAIC.n + c) : []
  },
  tap: s => { if (s.done) return []; const i = s.now.findIndex((v, k) => v !== s.plan[k]); return i < 0 ? [] : flip(s, i) },
  result: s => ({grade: wrongOf(s) === 0 && s.flips <= s.startWrong + s.gusts + 1 ? 'clean' : 'part', flags: {'act:tifo-mosaic:pattern': wrongOf(s) === 0 ? 'matched' : 'off'}, keep: null}),
  limit: () => MOSAIC.limitS,
  tier: s => (wrongOf(s) <= 2 ? 'scrappy' : 'missed'),
  words: () => words('tifo-mosaic'),
  meter: s => 1 - wrongOf(s) / s.plan.length,
  draw: (g, W, H, s, ink) => {
    const {x, y, s: z} = MOSAIC.grid
    s.now.forEach((v, i) => {
      const c = i % MOSAIC.n, r = Math.floor(i / MOSAIC.n), gust = i === s.gusted ? Math.max(0, 1 - (s.t - s.gustAt) * 2) : 0
      g.fillStyle = v ? ink.accent : ink.cream; g.fillRect((x + c * z) * W + 3, (y + r * z * 1.3) * H + 3, z * W - 6, z * 1.3 * H - 6)
      g.save()
      g.translate((x + c * z) * W + 3, (y + r * z * 1.3) * H + 3)
      g.globalAlpha = 0.2; g.fillStyle = ink.bg
      g.beginPath(); g.moveTo(0, z * 1.3 * H - 6); g.lineTo(z * W - 6, 0); g.lineTo(z * W - 6, z * 1.3 * H - 6); g.fill()
      g.fillStyle = ink.cream; g.fillRect(3, 3, z * W - 12, 3)
      g.restore()
      if (gust > 0) { g.strokeStyle = ink.dim; g.lineWidth = 5; g.globalAlpha = gust; g.strokeRect((x + c * z) * W + 3, (y + r * z * 1.3) * H + 3, z * W - 6, z * 1.3 * H - 6); g.globalAlpha = 1 }
    })
    // the wind on the roof: streaks that thicken before the next gust
    const soon = Math.max(0, 1 - (nextGust(s) - s.t) / 1.5)
    if (soon > 0 && !s.done) { g.globalAlpha = soon * 0.8; g.fillStyle = ink.dim; for (let k = 0; k < 5; k++) g.fillRect(W * (((s.t * 0.9 + k * 0.21) % 1)), H * (0.04 + k * 0.012), W * 0.1, 3); g.globalAlpha = 1 }
    // the plan, small, on the right
    s.plan.forEach((v, i) => { const c = i % MOSAIC.n, r = Math.floor(i / MOSAIC.n); g.fillStyle = v ? ink.accent : ink.dim; g.fillRect(W * (0.7 + c * 0.06), H * (0.2 + r * 0.08), W * 0.05, H * 0.07) })
    clock(g, W, s.t, MOSAIC.limitS, ink)
  },
})

/* ─────────── MAKE IT FIT · fanzine-deadline: swipe lines out of the column until it fits; never the source line ─────────── */
export type Column = ExtraState & {act: 'fanzine-deadline'; lv: number; lines: boolean[]; late: number; source: number; fit: number; from: Pt | null; sourceCut: boolean; cutAt: number[]}
/** `lateAt`: the editor phones a late line in (one more to cut): the column fights back as the deadline nears */
export const COLUMN = {lines: 10, fit: 7, top: 0.1, h: 0.075, swipe: 0.2, limitS: 40, lateAt: [14, 26, 8] as const, max: 12} as const
export function column(seed: number, lv = 0): Column {
  const r = seeded(seed)
  return {extra: true, act: 'fanzine-deadline', t: 0, done: false, lv, lines: Array(COLUMN.lines).fill(true), late: 0, source: 2 + Math.floor(r() * 6), fit: COLUMN.fit, from: null, sourceCut: false, cutAt: Array(COLUMN.max).fill(-9)}
}
const kept = (s: Column) => s.lines.filter(Boolean).length
function cut(s: Column, i: number): ActCue[] {
  if (!s.lines[i]) return []
  s.lines[i] = false; s.cutAt[i] = s.t
  const ev: ActCue[] = i === s.source ? (s.sourceCut = true, ['gauge-down']) : ['page']
  if (kept(s) <= s.fit) { s.done = true; ev.push('objective') }
  return ev
}
registerAct<Column>({
  id: 'fanzine-deadline', start: o => column(o.seed, o.level ?? 0),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    if (s.t >= COLUMN.limitS) { s.done = true; return ['whistle'] }
    const due = [...COLUMN.lateAt].slice(0, 2 + Math.min(1, s.lv)).filter(at => s.t >= at).length
    if (due > s.late && s.lines.length < COLUMN.max) { s.late = due; s.lines.push(true); return ['phone'] }
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.from = i.p; return [] }
    if (i.k !== 'up' || !s.from) return []
    const from = s.from; s.from = null
    if (Math.abs(i.p.x - from.x) < COLUMN.swipe) return []
    const line = Math.floor((from.y - COLUMN.top) / COLUMN.h)
    return line >= 0 && line < s.lines.length ? cut(s, line) : []
  },
  // the tap way cuts the last spare line (never the source)
  tap: s => { if (s.done) return []; for (let i = s.lines.length - 1; i >= 0; i--) if (s.lines[i] && i !== s.source) return cut(s, i); return [] },
  result: s => ({grade: kept(s) <= s.fit && !s.sourceCut ? 'clean' : 'part', flags: {'act:fanzine-deadline:source': s.sourceCut ? 'cut' : 'kept', 'act:fanzine-deadline:fits': kept(s) <= s.fit}, keep: null}),
  limit: () => COLUMN.limitS,
  tier: s => (kept(s) <= s.fit ? 'scrappy' : 'missed'),
  words: () => words('fanzine-deadline'),
  meter: s => clamp((COLUMN.lines - kept(s)) / (COLUMN.lines - s.fit)),
  draw: (g, W, H, s, ink) => {
    // the box the column must fit, then the lines (the source one marked)
    g.strokeStyle = ink.accent; g.lineWidth = 2; g.strokeRect(W * 0.18, H * COLUMN.top - 4, W * 0.64, H * COLUMN.h * s.fit + 8)
    s.lines.forEach((on, i) => {
      const y = H * (COLUMN.top + i * COLUMN.h)
      const gone = Math.min(1, (s.t - s.cutAt[i]!) * 4)
      g.globalAlpha = on ? 1 : 0.15 * gone; g.fillStyle = i === s.source ? ink.accent : i >= COLUMN.lines ? ink.dim : ink.cream
      g.fillRect(W * 0.2, y + H * 0.02, W * (0.5 + ((i * 37) % 10) / 100), H * 0.03); g.globalAlpha = 1
      if (!on && gone < 1) { g.globalAlpha = 1 - gone; g.fillStyle = ink.cream; g.fillRect(W * (0.2 + gone * 0.6), y + H * 0.02, W * 0.5 * (1 - gone), H * 0.03); g.globalAlpha = 1 }
      if (i === s.source && on) dot(g, W * 0.14, y + H * 0.035, 7, ink.accent)
    })
    clock(g, W, s.t, COLUMN.limitS, ink)
  },
})

/* ─────────── SIGHTLINES · four-sightlines: move people between the steps until every small one can see ─────────── */
export type Steps = ExtraState & {act: 'four-sightlines'; lv: number; h: number[]; held: number | null; at: Pt | null; moves: number; late: number; lateAt: number}
/** `lateAt`: a latecomer pushes down to the front just before kick-off (once; twice on a sharper life) */
export const STEPS = {cols: 3, rows: 3, x0: 0.2, dx: 0.3, y0: 0.72, dy: -0.2, limitS: 45, lateAt: [16, 30] as const} as const
/** cell i: column i % cols, row floor(i / cols) (row 0 at the front, lowest step); heights 1 small … 3 tall */
export function steps(seed: number, lv = 0): Steps {
  const r = seeded(seed), h = shuffle([1, 1, 1, 2, 2, 2, 3, 3, 3], r)
  if (blocked(h) === 0) [h[0], h[6]] = [h[6]!, h[0]!]
  return {extra: true, act: 'four-sightlines', t: 0, done: false, lv, h, held: null, at: null, moves: 0, late: 0, lateAt: -9}
}
const cell = (i: number): Pt => ({x: STEPS.x0 + (i % STEPS.cols) * STEPS.dx, y: STEPS.y0 + Math.floor(i / STEPS.cols) * STEPS.dy})
/** how many people cannot see: somebody taller stands in front of them on a lower step */
export const isBlocked = (h: readonly number[], i: number): boolean => { const c = i % STEPS.cols, r = Math.floor(i / STEPS.cols); for (let k = 0; k < r; k++) if (h[k * STEPS.cols + c]! > h[i]!) return true; return false }
export const blocked = (h: readonly number[]) => h.filter((_, i) => isBlocked(h, i)).length
function swap(s: Steps, a: number, b: number): ActCue[] {
  if (a === b) return [];
  [s.h[a], s.h[b]] = [s.h[b]!, s.h[a]!]; s.moves++
  if (blocked(s.h) === 0) { s.done = true; return ['crowd-roar', 'objective'] }
  return ['door']
}
registerAct<Steps>({
  id: 'four-sightlines', start: o => steps(o.seed, o.level ?? 0),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    if (s.t >= STEPS.limitS) { s.done = true; return ['whistle'] }
    const due = [...STEPS.lateAt].slice(0, 1 + Math.min(1, s.lv)).filter(at => s.t >= at).length
    if (due > s.late) {
      s.late = due
      // the tallest at the back of a column pushes to its front step
      const c = (s.late * 2 + s.moves) % STEPS.cols
      const tall = [0, 1, 2].map(r => r * STEPS.cols + c).sort((a, b) => s.h[b]! - s.h[a]!)[0]!
      if (tall !== c) { [s.h[c], s.h[tall]] = [s.h[tall]!, s.h[c]!]; s.lateAt = s.t; return ['door'] }
    }
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    const at = s.h.findIndex((_, k) => near(i.p, cell(k), 0.12))
    if (i.k === 'down') { s.held = at >= 0 ? at : null; s.at = i.p; return s.held !== null ? ['page'] : [] }
    if (i.k === 'move') { s.at = i.p; return [] }
    const from = s.held; s.held = null; s.at = null
    return from !== null && at >= 0 ? swap(s, from, at) : []
  },
  // the tap way: the tallest one blocking somebody swaps with the shortest one behind him in his column
  tap: s => {
    if (s.done) return []
    for (let c = 0; c < STEPS.cols; c++) for (let r = 0; r < STEPS.rows; r++) for (let k = r + 1; k < STEPS.rows; k++) {
      const a = r * STEPS.cols + c, b = k * STEPS.cols + c
      if (s.h[a]! > s.h[b]!) return swap(s, a, b)
    }
    return []
  },
  result: s => ({grade: blocked(s.h) === 0 && s.moves <= 4 + s.late ? 'clean' : 'part', flags: {'act:four-sightlines:blocked': blocked(s.h)}, keep: null}),
  limit: () => STEPS.limitS,
  tier: s => (blocked(s.h) <= 1 ? 'scrappy' : 'missed'),
  words: () => words('four-sightlines'),
  meter: s => 1 - blocked(s.h) / s.h.length,
  draw: (g, W, H, s, ink) => {
    // the pitch lies below the lowest step (the front row): looking down the terrace at it
    g.fillStyle = ink.accent; g.globalAlpha = 0.35; g.fillRect(0, H * 0.86, W, H * 0.14); g.globalAlpha = 1
    for (let r = 0; r < STEPS.rows; r++) { g.fillStyle = ink.b2; g.fillRect(0, (STEPS.y0 + r * STEPS.dy + 0.06) * H, W, H * 0.05) }
    g.strokeStyle = ink.cream; g.lineWidth = 2
    g.strokeRect(W * 0.27, H * 0.88, W * 0.46, H * 0.18)
    g.strokeRect(W * 0.41, H * 0.94, W * 0.18, H * 0.1)
    const bl = new Set(s.h.map((_, i) => i).filter(i => isBlocked(s.h, i)))
    s.h.forEach((v, i) => {
      const p = s.held === i && s.at ? s.at : cell(i), tall = v * 0.05
      g.fillStyle = bl.has(i) ? ink.dim : ink.cream; g.fillRect(p.x * W - 14, (p.y - tall) * H, 28, tall * H)
      dot(g, p.x * W, (p.y - tall) * H - 12, 12, bl.has(i) ? ink.dim : ink.cream)
      g.fillStyle = bl.has(i) ? ink.bg : ink.accent
      g.fillRect(p.x * W - 16, (p.y - tall) * H, 32, 5)
      g.fillRect(p.x * W + 6, (p.y - tall) * H, 5, 15)
    })
    clock(g, W, s.t, STEPS.limitS, ink)
  },
})

/* ─────────── THE PULL · print-room: pull the squeegee down the screen, steady and level, until the ink is through ─────────── */
export type Pull = ExtraState & {act: 'print-room'; lv: number; ink: number[]; y: number; tilt: number; last: {y: number; t: number} | null; strokes: number; smudge: number}
/** `clog`: each stroke pushes a little less ink through (the first pull matters most) */
export const PULL = {rows: 16, strokes: 4, good: [0.5, 2.2] as const, limitS: 40, clog: 0.1} as const
/** the steady band of the stroke's speed: narrower on a sharper life */
export const pullBand = (lv: number): [number, number] => [PULL.good[0] + 0.1 * lv, PULL.good[1] - 0.25 * lv]
export const pull = (lv = 0): Pull => ({extra: true, act: 'print-room', t: 0, done: false, lv, ink: Array(PULL.rows).fill(0), y: 0.12, tilt: 0, last: null, strokes: 0, smudge: 0})
const inkOf = (s: Pull) => s.ink.reduce((a, v) => a + v, 0) / s.ink.length
function endStroke(s: Pull): ActCue[] {
  s.strokes++; s.last = null
  if (inkOf(s) >= 0.9 || s.strokes >= PULL.strokes) { s.done = true; return ['reveal', ...(inkOf(s) >= 0.9 ? ['objective' as const] : [])] }
  return ['tick']
}
registerAct<Pull>({
  id: 'print-room', start: o => pull(o.level ?? 0),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= PULL.limitS) { s.done = true; return ['whistle'] } return [] },
  // the finger holds the squeegee: its height is the stroke, its distance from the middle is how crooked it is;
  // a steady downward speed pushes ink through the rows it passes; too fast skips, too slow or crooked smudges
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.last = {y: i.p.y, t: i.t}; s.y = i.p.y; return ['page'] }
    if (i.k === 'up') return s.last ? endStroke(s) : []
    if (!s.last) return []
    const dy = i.p.y - s.last.y, dt = Math.max(0.016, (i.t - s.last.t) / 1000), v = dy / dt
    s.tilt = clamp((i.p.x - 0.5) * 2, -1, 1)
    if (dy > 0) {
      const [lo, hi] = pullBand(s.lv), level = 1 - Math.abs(s.tilt), steady = v >= lo && v <= hi ? 1 : 0.35, clog = 1 - PULL.clog * s.strokes
      for (let r = 0; r < PULL.rows; r++) { const ry = 0.12 + (r / PULL.rows) * 0.72; if (ry >= s.last.y && ry < i.p.y) s.ink[r] = clamp(s.ink[r]! + 0.45 * level * steady * clog) }
      if (level < 0.5) s.smudge++
    }
    s.y = i.p.y; s.last = {y: i.p.y, t: i.t}
    return []
  },
  // the tap way: one steady, level stroke of the whole screen (half the ink of a perfect one)
  tap: s => { if (s.done) return []; const clog = 1 - PULL.clog * s.strokes; s.ink = s.ink.map(v => clamp(v + 0.32 * clog)); s.tilt = 0; return endStroke(s) },
  result: s => ({grade: inkOf(s) >= 0.9 && s.smudge < 6 ? 'clean' : 'part', flags: {'act:print-room:print': inkOf(s) >= 0.9 ? 'clean' : 'patchy'}, keep: null}),
  limit: () => PULL.limitS,
  tier: s => (inkOf(s) >= 0.7 ? 'scrappy' : 'missed'),
  words: () => words('print-room'),
  meter: s => inkOf(s),
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(W * 0.15, H * 0.1, W * 0.7, H * 0.76)
    // the design comes through row by row: a stripe and a circle, shapes only
    s.ink.forEach((v, r) => { g.globalAlpha = v; g.fillStyle = ink.accent; const y = H * (0.12 + (r / PULL.rows) * 0.72); g.fillRect(W * 0.3, y, W * 0.4, H * 0.72 / PULL.rows - 2); g.globalAlpha = 1 })
    g.save(); g.translate(W / 2, s.y * H); g.rotate(s.tilt * 0.25); g.fillStyle = ink.cream; g.fillRect(-W * 0.38, -6, W * 0.76, 12); dot(g, -W * 0.38, 0, 12, ink.cream); dot(g, W * 0.38, 0, 12, ink.cream); g.restore()
    for (let k = 0; k < PULL.strokes; k++) dot(g, W * (0.06 + k * 0.04), H * 0.95, 6, k < s.strokes ? ink.accent : ink.line)
  },
})

/** the ids of the acts this file registers (tests, and the stand's index) */
export {PATH_ACTS} from './path-ids'
export type PathActInput = ActInput
