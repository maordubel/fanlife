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

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r
const words = (id: string, phase?: string) => ({goal: `story.act.${id}.goal${phase ? `.${phase}` : ''}`, hint: `story.act.${id}.hint${phase ? `.${phase}` : ''}`})
const shuffle = <T>(xs: T[], r: () => number): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
type G = CanvasRenderingContext2D
const dot = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
/** a small shape mark (circle, square, triangle) — the clue a slip, a card or a tray carries instead of a letter */
const mark = (g: G, k: number, x: number, y: number, s: number, c: string) => {
  g.fillStyle = c; g.beginPath()
  if (k % 3 === 0) g.arc(x, y, s, 0, Math.PI * 2)
  else if (k % 3 === 1) g.rect(x - s, y - s, s * 2, s * 2)
  else { g.moveTo(x, y - s); g.lineTo(x + s, y + s); g.lineTo(x - s, y + s); g.closePath() }
  g.fill()
}
/** the clock of an act, a thinning arc in the corner (the visual twin of the ticking) */
const clock = (g: G, W: number, t: number, limit: number, ink: Ink) => {
  g.strokeStyle = ink.line; g.lineWidth = 6; g.beginPath(); g.arc(W - 34, 34, 20, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = t > limit * 0.8 ? ink.accent : ink.cream; g.beginPath(); g.arc(W - 34, 34, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t / limit)); g.stroke()
}

/* ─────────── THE ROUTE · four-journeys: draw the way through every stop, in order, before the clock ─────────── */
export type Route = ExtraState & {act: 'four-journeys'; stops: Pt[]; reached: number; trail: Pt[]; drawing: boolean; limit: number}
export const ROUTE = {stops: 5, r: 0.07, limitS: 40, tapCost: 3} as const
export function route(seed: number): Route {
  const r = seeded(seed)
  const stops = Array.from({length: ROUTE.stops}, (_, i) => ({x: 0.12 + (i / (ROUTE.stops - 1)) * 0.76, y: 0.25 + r() * 0.6}))
  return {extra: true, act: 'four-journeys', t: 0, done: false, stops, reached: 1, trail: [stops[0]!], drawing: false, limit: ROUTE.limitS}
}
const reach = (s: Route): ActCue[] => { s.reached++; if (s.reached >= s.stops.length) { s.done = true; return ['bus', 'objective'] } return ['bus'] }
registerAct<Route>({
  id: 'four-journeys', start: o => route(o.seed),
  step: (s, dt) => { if (s.done) return []; const was = Math.floor(s.limit - s.t); s.t += dt; if (s.t >= s.limit) { s.done = true; return ['gauge-down'] } return s.limit - s.t < 10 && Math.floor(s.limit - s.t) !== was ? ['tick'] : [] },
  // the line starts from the last stop reached; it reaches the next only through it (no skipping a stop)
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.drawing = near(i.p, s.trail[s.trail.length - 1]!, ROUTE.r * 1.6); return s.drawing ? ['page'] : [] }
    if (i.k === 'up') { s.drawing = false; s.trail.push(s.stops[s.reached - 1]!); return [] }
    if (!s.drawing) return []
    s.trail.push(i.p); if (s.trail.length > 400) s.trail.shift()
    return near(i.p, s.stops[s.reached]!, ROUTE.r) ? reach(s) : []
  },
  // the tap way: the line walks itself to the next stop, at a cost of a few seconds of the clock
  tap: s => { if (s.done) return []; s.trail.push(s.stops[s.reached]!); s.t = Math.min(s.limit, s.t + ROUTE.tapCost); return reach(s) },
  result: s => ({grade: s.reached >= s.stops.length && s.t < s.limit ? 'clean' : 'part', flags: {'act:four-journeys:route': s.reached >= s.stops.length ? 'made' : 'late', 'act:four-journeys:stops': s.reached}, keep: null}),
  words: () => words('four-journeys'),
  meter: s => s.reached / s.stops.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 6; i++) { g.strokeStyle = ink.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, (H * i) / 6); g.lineTo(W, (H * i) / 6); g.stroke() }
    g.strokeStyle = ink.accent; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); s.trail.forEach((p, i) => (i ? g.lineTo(p.x * W, p.y * H) : g.moveTo(p.x * W, p.y * H))); g.stroke()
    s.stops.forEach((p, i) => { dot(g, p.x * W, p.y * H, 16, i < s.reached ? ink.accent : ink.b3); g.strokeStyle = ink.cream; g.lineWidth = 2; g.beginPath(); g.arc(p.x * W, p.y * H, 16, 0, Math.PI * 2); g.stroke() })
    if (!s.done) { const n = s.stops[s.reached]!; g.globalAlpha = 0.4; dot(g, n.x * W, n.y * H, 26, ink.cream); g.globalAlpha = 1 }
    clock(g, W, s.t, s.limit, ink)
  },
})

/* ─────────── THE COUNTER · late-shift: each order slip to the tray with its mark, before the handover ─────────── */
export type Counter = ExtraState & {act: 'late-shift'; slips: number[]; at: number; held: Pt | null; wrong: number; matched: number}
export const COUNTER = {slips: 6, trays: [0.2, 0.5, 0.8] as const, trayY: 0.78, slipAt: {x: 0.5, y: 0.22} as Pt, limitS: 45} as const
export function counter(seed: number): Counter {
  const r = seeded(seed)
  return {extra: true, act: 'late-shift', t: 0, done: false, slips: Array.from({length: COUNTER.slips}, () => Math.floor(r() * 3)), at: 0, held: null, wrong: 0, matched: 0}
}
function drop(s: Counter, tray: number): ActCue[] {
  if (tray === s.slips[s.at]) { s.matched++; s.at++; if (s.at >= s.slips.length) { s.done = true; return ['coins', 'objective'] } return ['coins'] }
  s.wrong++; return ['bounce']
}
registerAct<Counter>({
  id: 'late-shift', start: o => counter(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= COUNTER.limitS) { s.done = true; return ['whistle'] } return [] },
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
  words: () => words('late-shift'),
  meter: s => s.matched / s.slips.length,
  draw: (g, W, H, s, ink) => {
    COUNTER.trays.forEach((x, k) => { g.fillStyle = ink.b2; g.fillRect((x - 0.12) * W, (COUNTER.trayY - 0.08) * H, 0.24 * W, 0.2 * H); mark(g, k, x * W, (COUNTER.trayY + 0.02) * H, 14, ink.dim) })
    // the queue of slips waiting, the active one under his finger
    for (let j = s.at + 1; j < s.slips.length; j++) { g.fillStyle = ink.b3; g.fillRect(W * 0.05, H * (0.1 + (j - s.at) * 0.07), W * 0.12, H * 0.05) }
    if (!s.done) { const p = s.held ?? COUNTER.slipAt; g.fillStyle = ink.cream; g.fillRect(p.x * W - 50, p.y * H - 34, 100, 68); mark(g, s.slips[s.at]!, p.x * W + 30, p.y * H - 16, 9, ink.accent) }
    clock(g, W, s.t, COUNTER.limitS, ink)
  },
})

/* ─────────── ONE EXPOSURE · drag the frame to hold everybody (the one at the edge too), then press once ─────────── */
export type Exposure = ExtraState & {act: 'one-exposure'; people: number[]; cx: number; w: number; grab: Pt | null; shot: boolean; whole: boolean}
export const EXPOSURE = {people: 5, minW: 0.22, maxW: 0.8, shutterY: 0.86, limitS: 40} as const
export function exposure(seed: number): Exposure {
  const r = seeded(seed), mid = 0.35 + r() * 0.3
  // a group close together, and one more at the edge of it (the one a quick frame crops out)
  const people = [...Array.from({length: EXPOSURE.people - 1}, (_, i) => mid - 0.12 + i * 0.08), mid + (r() < 0.5 ? -0.26 : 0.3)].map(x => clamp(x, 0.08, 0.92))
  return {extra: true, act: 'one-exposure', t: 0, done: false, people, cx: mid, w: 0.3, grab: null, shot: false, whole: false}
}
export const framed = (s: Pick<Exposure, 'people' | 'cx' | 'w'>) => s.people.filter(x => Math.abs(x - s.cx) <= s.w / 2).length
const shoot = (s: Exposure): ActCue[] => { s.shot = true; s.whole = framed(s) === s.people.length; s.done = true; return ['reveal', ...(s.whole ? ['keep' as const] : [])] }
registerAct<Exposure>({
  id: 'one-exposure', start: o => exposure(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; return s.t >= EXPOSURE.limitS ? shoot(s) : [] },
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
  result: s => ({grade: s.whole ? 'clean' : 'part', flags: {'act:one-exposure:frame': s.whole ? 'whole' : 'cropped'}, keep: null}),
  words: s => words('one-exposure', s.shot ? 'shot' : undefined),
  meter: s => framed(s) / s.people.length,
  draw: (g, W, H, s, ink, now) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H * 0.8)
    s.people.forEach(x => { dot(g, x * W, H * 0.38, 16, ink.cream); g.fillStyle = ink.cream; g.fillRect(x * W - 14, H * 0.42, 28, H * 0.22) })
    // outside the frame is dimmed, the frame itself has corner marks
    g.globalAlpha = s.shot ? 0.85 : 0.55; g.fillStyle = ink.bg
    g.fillRect(0, 0, (s.cx - s.w / 2) * W, H * 0.8); g.fillRect((s.cx + s.w / 2) * W, 0, W, H * 0.8); g.globalAlpha = 1
    g.strokeStyle = framed(s) === s.people.length ? ink.accent : ink.cream; g.lineWidth = 3; g.strokeRect((s.cx - s.w / 2) * W, H * 0.12, s.w * W, H * 0.6)
    g.fillStyle = ink.b3; g.fillRect(0, EXPOSURE.shutterY * H, W, H); dot(g, W / 2, H * 0.93, 22, s.shot ? ink.accent : ink.cream)
    if (s.shot) { g.globalAlpha = Math.max(0, 0.6 - (now % 1)); g.fillStyle = ink.cream; g.fillRect(0, 0, W, H * 0.8); g.globalAlpha = 1 }
  },
})

/* ─────────── WHO WAS THERE · each name card to the place that carries its clue ─────────── */
export type Witness = ExtraState & {act: 'who-was-there'; places: {p: Pt; clue: number}[]; cards: {clue: number; placed: boolean}[]; held: number | null; at: Pt | null; wrong: number}
export const WITNESS = {n: 4, cardY: 0.86, limitS: 50} as const
export function witness(seed: number): Witness {
  const r = seeded(seed), clues = shuffle([0, 1, 2, 3], r)
  const places = clues.map((clue, i) => ({p: {x: 0.16 + i * 0.22 + (r() - 0.5) * 0.06, y: 0.25 + r() * 0.35}, clue}))
  return {extra: true, act: 'who-was-there', t: 0, done: false, places, cards: shuffle([0, 1, 2, 3], r).map(clue => ({clue, placed: false})), held: null, at: null, wrong: 0}
}
const cardPos = (i: number): Pt => ({x: 0.14 + i * 0.24, y: WITNESS.cardY})
function place(s: Witness, card: number, at: Pt): ActCue[] {
  const c = s.cards[card]!, spot = s.places.find(pl => near(at, pl.p, 0.11))
  if (!spot) return []
  if (spot.clue !== c.clue) { s.wrong++; return ['bounce'] }
  c.placed = true
  if (s.cards.every(k => k.placed)) { s.done = true; return ['reveal', 'objective'] }
  return ['reveal']
}
registerAct<Witness>({
  id: 'who-was-there', start: o => witness(o.seed),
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
  words: () => words('who-was-there'),
  meter: s => s.cards.filter(c => c.placed).length / s.cards.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, 0, W, H * 0.72)
    for (const pl of s.places) {
      const taken = s.cards.some(c => c.placed && c.clue === pl.clue)
      g.strokeStyle = taken ? ink.accent : ink.dim; g.lineWidth = 3; g.setLineDash(taken ? [] : [6, 5]); g.strokeRect(pl.p.x * W - 34, pl.p.y * H - 40, 68, 80); g.setLineDash([])
      mark(g, pl.clue, pl.p.x * W, pl.p.y * H - 52, 8, ink.dim)
      if (taken) mark(g, pl.clue, pl.p.x * W, pl.p.y * H, 20, ink.cream)
    }
    s.cards.forEach((c, j) => {
      if (c.placed) return
      const p = s.held === j && s.at ? s.at : cardPos(j)
      g.fillStyle = ink.cream; g.fillRect(p.x * W - 32, p.y * H - 26, 64, 52); mark(g, c.clue, p.x * W, p.y * H, 12, ink.b3)
    })
  },
})

/* ─────────── SORT IT OUT · ticket-desk: each card to its tray by the rule (written down, or only said) ─────────── */
export type Desk = ExtraState & {act: 'ticket-desk'; cards: ('written' | 'said')[]; at: number; from: Pt | null; dx: number; wrong: number}
export const DESK = {cards: 8, swipe: 0.18, limitS: 45} as const
export function desk(seed: number): Desk {
  const r = seeded(seed)
  return {extra: true, act: 'ticket-desk', t: 0, done: false, cards: Array.from({length: DESK.cards}, () => (r() < 0.5 ? 'written' : 'said')), at: 0, from: null, dx: 0, wrong: 0}
}
function sortTo(s: Desk, side: 'written' | 'said'): ActCue[] {
  if (side !== s.cards[s.at]) s.wrong++
  s.at++
  if (s.at >= s.cards.length) { s.done = true; return ['page', 'objective'] }
  return side === s.cards[s.at - 1] ? ['page'] : ['bounce']
}
registerAct<Desk>({
  id: 'ticket-desk', start: o => desk(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= DESK.limitS) { s.done = true; return ['whistle'] } return [] },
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
  words: () => words('ticket-desk'),
  meter: s => s.at / s.cards.length,
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(0, H * 0.55, W * 0.22, H * 0.4); g.fillRect(W * 0.78, H * 0.55, W * 0.22, H * 0.4)
    // left tray: lines of writing; right tray: a speech bubble (shapes, no letters)
    for (let k = 0; k < 3; k++) { g.fillStyle = ink.dim; g.fillRect(W * 0.04, H * (0.62 + k * 0.07), W * 0.14, 4) }
    dot(g, W * 0.89, H * 0.7, 26, ink.dim)
    for (let j = s.cards.length - 1; j > s.at; j--) { g.fillStyle = ink.b3; g.fillRect(W * 0.38 + (j - s.at) * 3, H * 0.2 - (j - s.at) * 3, W * 0.24, H * 0.4) }
    if (!s.done) {
      const x = W * (0.38 + s.dx), c = s.cards[s.at]!
      g.fillStyle = ink.cream; g.fillRect(x, H * 0.2, W * 0.24, H * 0.4)
      if (c === 'written') for (let k = 0; k < 4; k++) { g.fillStyle = ink.b3; g.fillRect(x + W * 0.03, H * (0.28 + k * 0.07), W * 0.18, 4) }
      else { dot(g, x + W * 0.12, H * 0.38, 30, ink.b3); g.fillStyle = ink.b3; g.beginPath(); g.moveTo(x + W * 0.08, H * 0.44); g.lineTo(x + W * 0.06, H * 0.52); g.lineTo(x + W * 0.12, H * 0.45); g.fill() }
    }
    clock(g, W, s.t, DESK.limitS, ink)
  },
})

/* ─────────── THE MOSAIC · tifo-mosaic: flip the cards until the block matches the plan ─────────── */
export type Mosaic = ExtraState & {act: 'tifo-mosaic'; plan: boolean[]; now: boolean[]; flips: number; startWrong: number}
export const MOSAIC = {n: 4, grid: {x: 0.08, y: 0.12, s: 0.13}, limitS: 45} as const
export function mosaic(seed: number): Mosaic {
  const r = seeded(seed), plan = Array.from({length: MOSAIC.n * MOSAIC.n}, () => r() < 0.5)
  const now = [...plan]; for (const i of shuffle(plan.map((_, i) => i), r).slice(0, 5)) now[i] = !now[i]
  return {extra: true, act: 'tifo-mosaic', t: 0, done: false, plan, now, flips: 0, startWrong: 5}
}
const wrongOf = (s: Mosaic) => s.now.filter((v, i) => v !== s.plan[i]).length
function flip(s: Mosaic, i: number): ActCue[] {
  s.now[i] = !s.now[i]; s.flips++
  if (wrongOf(s) === 0) { s.done = true; return ['sticker', 'objective'] }
  return ['sticker']
}
registerAct<Mosaic>({
  id: 'tifo-mosaic', start: o => mosaic(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= MOSAIC.limitS) { s.done = true; return ['gauge-down'] } return [] },
  input: (s, i) => {
    if (s.done || i.k !== 'down') return []
    const {x, y, s: z} = MOSAIC.grid, c = Math.floor((i.p.x - x) / z), r = Math.floor((i.p.y - y) / (z * 1.3))
    return c >= 0 && c < MOSAIC.n && r >= 0 && r < MOSAIC.n ? flip(s, r * MOSAIC.n + c) : []
  },
  tap: s => { if (s.done) return []; const i = s.now.findIndex((v, k) => v !== s.plan[k]); return i < 0 ? [] : flip(s, i) },
  result: s => ({grade: wrongOf(s) === 0 && s.flips <= s.startWrong + 1 ? 'clean' : 'part', flags: {'act:tifo-mosaic:pattern': wrongOf(s) === 0 ? 'matched' : 'off'}, keep: null}),
  words: () => words('tifo-mosaic'),
  meter: s => 1 - wrongOf(s) / s.plan.length,
  draw: (g, W, H, s, ink) => {
    const {x, y, s: z} = MOSAIC.grid
    s.now.forEach((v, i) => { const c = i % MOSAIC.n, r = Math.floor(i / MOSAIC.n); g.fillStyle = v ? ink.accent : ink.cream; g.fillRect((x + c * z) * W + 3, (y + r * z * 1.3) * H + 3, z * W - 6, z * 1.3 * H - 6) })
    // the plan, small, on the right
    s.plan.forEach((v, i) => { const c = i % MOSAIC.n, r = Math.floor(i / MOSAIC.n); g.fillStyle = v ? ink.accent : ink.dim; g.fillRect(W * (0.7 + c * 0.06), H * (0.2 + r * 0.08), W * 0.05, H * 0.07) })
    clock(g, W, s.t, MOSAIC.limitS, ink)
  },
})

/* ─────────── MAKE IT FIT · fanzine-deadline: swipe lines out of the column until it fits; never the source line ─────────── */
export type Column = ExtraState & {act: 'fanzine-deadline'; lines: boolean[]; source: number; fit: number; from: Pt | null; sourceCut: boolean}
export const COLUMN = {lines: 10, fit: 7, top: 0.1, h: 0.075, swipe: 0.2, limitS: 40} as const
export function column(seed: number): Column {
  const r = seeded(seed)
  return {extra: true, act: 'fanzine-deadline', t: 0, done: false, lines: Array(COLUMN.lines).fill(true), source: 2 + Math.floor(r() * 6), fit: COLUMN.fit, from: null, sourceCut: false}
}
const kept = (s: Column) => s.lines.filter(Boolean).length
function cut(s: Column, i: number): ActCue[] {
  if (!s.lines[i]) return []
  s.lines[i] = false
  const ev: ActCue[] = i === s.source ? (s.sourceCut = true, ['gauge-down']) : ['page']
  if (kept(s) <= s.fit) { s.done = true; ev.push('objective') }
  return ev
}
registerAct<Column>({
  id: 'fanzine-deadline', start: o => column(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= COLUMN.limitS) { s.done = true; return ['whistle'] } return [] },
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
  words: () => words('fanzine-deadline'),
  meter: s => clamp((COLUMN.lines - kept(s)) / (COLUMN.lines - s.fit)),
  draw: (g, W, H, s, ink) => {
    // the box the column must fit, then the lines (the source one marked)
    g.strokeStyle = ink.accent; g.lineWidth = 2; g.strokeRect(W * 0.18, H * COLUMN.top - 4, W * 0.64, H * COLUMN.h * s.fit + 8)
    s.lines.forEach((on, i) => {
      const y = H * (COLUMN.top + i * COLUMN.h)
      g.globalAlpha = on ? 1 : 0.15; g.fillStyle = i === s.source ? ink.accent : ink.cream
      g.fillRect(W * 0.2, y + H * 0.02, W * (0.5 + ((i * 37) % 10) / 100), H * 0.03); g.globalAlpha = 1
      if (i === s.source && on) dot(g, W * 0.14, y + H * 0.035, 7, ink.accent)
    })
    clock(g, W, s.t, COLUMN.limitS, ink)
  },
})

/* ─────────── SIGHTLINES · four-sightlines: move people between the steps until every small one can see ─────────── */
export type Steps = ExtraState & {act: 'four-sightlines'; h: number[]; held: number | null; at: Pt | null; moves: number}
export const STEPS = {cols: 3, rows: 3, x0: 0.2, dx: 0.3, y0: 0.72, dy: -0.2, limitS: 45} as const
/** cell i: column i % cols, row floor(i / cols) (row 0 at the front, lowest step); heights 1 small … 3 tall */
export function steps(seed: number): Steps {
  const r = seeded(seed), h = shuffle([1, 1, 1, 2, 2, 2, 3, 3, 3], r)
  if (blocked(h) === 0) [h[0], h[6]] = [h[6]!, h[0]!]
  return {extra: true, act: 'four-sightlines', t: 0, done: false, h, held: null, at: null, moves: 0}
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
  id: 'four-sightlines', start: o => steps(o.seed),
  step: (s, dt) => { if (s.done) return []; s.t += dt; if (s.t >= STEPS.limitS) { s.done = true; return ['whistle'] } return [] },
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
  result: s => ({grade: blocked(s.h) === 0 && s.moves <= 4 ? 'clean' : 'part', flags: {'act:four-sightlines:blocked': blocked(s.h)}, keep: null}),
  words: () => words('four-sightlines'),
  meter: s => 1 - blocked(s.h) / s.h.length,
  draw: (g, W, H, s, ink) => {
    // the pitch lies below the lowest step (the front row): looking down the terrace at it
    g.fillStyle = ink.accent; g.globalAlpha = 0.35; g.fillRect(0, H * 0.86, W, H * 0.14); g.globalAlpha = 1
    for (let r = 0; r < STEPS.rows; r++) { g.fillStyle = ink.b2; g.fillRect(0, (STEPS.y0 + r * STEPS.dy + 0.06) * H, W, H * 0.05) }
    const bl = new Set(s.h.map((_, i) => i).filter(i => isBlocked(s.h, i)))
    s.h.forEach((v, i) => {
      const p = s.held === i && s.at ? s.at : cell(i), tall = v * 0.05
      g.fillStyle = bl.has(i) ? ink.dim : ink.cream; g.fillRect(p.x * W - 14, (p.y - tall) * H, 28, tall * H)
      dot(g, p.x * W, (p.y - tall) * H - 12, 12, bl.has(i) ? ink.dim : ink.cream)
    })
    clock(g, W, s.t, STEPS.limitS, ink)
  },
})

/* ─────────── THE PULL · print-room: pull the squeegee down the screen, steady and level, until the ink is through ─────────── */
export type Pull = ExtraState & {act: 'print-room'; ink: number[]; y: number; tilt: number; last: {y: number; t: number} | null; strokes: number; smudge: number}
export const PULL = {rows: 16, strokes: 4, good: [0.5, 2.2] as const, limitS: 40} as const
export const pull = (): Pull => ({extra: true, act: 'print-room', t: 0, done: false, ink: Array(PULL.rows).fill(0), y: 0.12, tilt: 0, last: null, strokes: 0, smudge: 0})
const inkOf = (s: Pull) => s.ink.reduce((a, v) => a + v, 0) / s.ink.length
function endStroke(s: Pull): ActCue[] {
  s.strokes++; s.last = null
  if (inkOf(s) >= 0.9 || s.strokes >= PULL.strokes) { s.done = true; return ['reveal', ...(inkOf(s) >= 0.9 ? ['objective' as const] : [])] }
  return ['tick']
}
registerAct<Pull>({
  id: 'print-room', start: () => pull(),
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
      const level = 1 - Math.abs(s.tilt), steady = v >= PULL.good[0] && v <= PULL.good[1] ? 1 : 0.35
      for (let r = 0; r < PULL.rows; r++) { const ry = 0.12 + (r / PULL.rows) * 0.72; if (ry >= s.last.y && ry < i.p.y) s.ink[r] = clamp(s.ink[r]! + 0.45 * level * steady) }
      if (level < 0.5) s.smudge++
    }
    s.y = i.p.y; s.last = {y: i.p.y, t: i.t}
    return []
  },
  // the tap way: one steady, level stroke of the whole screen (half the ink of a perfect one)
  tap: s => { if (s.done) return []; s.ink = s.ink.map(v => clamp(v + 0.32)); s.tilt = 0; return endStroke(s) },
  result: s => ({grade: inkOf(s) >= 0.9 && s.smudge < 6 ? 'clean' : 'part', flags: {'act:print-room:print': inkOf(s) >= 0.9 ? 'clean' : 'patchy'}, keep: null}),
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
export const PATH_ACTS = ['four-journeys', 'late-shift', 'one-exposure', 'who-was-there', 'ticket-desk', 'tifo-mosaic', 'fanzine-deadline', 'four-sightlines', 'print-room'] as const
export type PathActInput = ActInput
