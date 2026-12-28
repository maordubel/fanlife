/**
 * LIFE · the hood — THE JUICE of every act (owner, 7.12.2026: "the mini-games and the missions must be high level and
 * very fun"). One layer under every act, so a touch always answers: the element under the finger squashes, the key
 * moment holds still for a heartbeat (a hit-stop of 60–90 ms), the card gives a small shake on a slip (never under
 * reduced motion), sparks fly in the card's own ink, a streak counts clean touches in a row, and the last seconds pulse.
 * Pure and deterministic (a counter, no dice); `drawJuice` paints it over the act's own scene from the card's tokens.
 * Coordinates are 0..1 across the card.
 */
import {headFont} from '../../type'
import type {ActCue, Pt} from './acts'
import type {Ink} from './registry'

export type Spark = {x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; hot: boolean}
export type Tier = 'clean' | 'scrappy' | 'missed'
export type Juice = {
  /** seconds the act stands still (the hit-stop) */
  stop: number
  /** 0..1 shake left, and 0..1 squash on the touched element */
  shake: number; pop: number; at: Pt | null
  sparks: Spark[]
  /** clean touches in a row; the best run; a pop when it grows */
  streak: number; best: number; streakPop: number
  /** a flash over the card on the key moment (accent) and on a slip (dim) */
  flash: number; slip: number
  /** the spark counter (the seed of the next burst) and the second of the countdown last ticked */
  n: number; lastSec: number | null
  /** the tier stamp, once the act is over, and how far it has landed (0..1) */
  stamp: Tier | null; stampT: number
}
export const JUICE = {stopKey: 0.09, stopHit: 0.06, sparksKey: 26, sparksHit: 9, maxSparks: 140, shakePx: 8, finalS: 5, stampS: 0.45} as const

/** what a sound means to the hand: the key moment, a clean touch, a slip, or nothing (a tick, a page, the hiss) */
export const CUE_KIND: Readonly<Partial<Record<ActCue, 'key' | 'hit' | 'miss'>>> = {
  objective: 'key', keep: 'key', 'crowd-roar': 'key', tune: 'key',
  clap: 'hit', coins: 'hit', sticker: 'hit', bus: 'hit', reveal: 'hit', phone: 'hit', kick: 'hit', door: 'hit', stamp: 'hit', 'gauge-up': 'hit',
  drum: 'hit', horn: 'hit', beep: 'hit', rocket: 'key', dip: 'hit', knife: 'hit', flick: 'key', bark: 'hit', mat: 'hit',
  bounce: 'miss', 'gauge-down': 'miss', lid: 'miss',
}

export const newJuice = (): Juice => ({stop: 0, shake: 0, pop: 0, at: null, sparks: [], streak: 0, best: 0, streakPop: 0, flash: 0, slip: 0, n: 0, lastSec: null, stamp: null, stampT: 0})

/** a seeded burst (the n-th burst always flies the same way) */
function burst(j: Juice, at: Pt, count: number, hot: boolean): void {
  for (let k = 0; k < count; k++) {
    const h = Math.sin((j.n * 97 + k * 31) * 12.9898) * 43758.5453, f = h - Math.floor(h)
    const a = (k / count) * Math.PI * 2 + f * 0.9, sp = 0.25 + f * (hot ? 0.75 : 0.4)
    j.sparks.push({x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (hot ? 0.25 : 0.1), life: 0, max: 0.45 + f * 0.5, r: hot ? 3 + f * 4 : 2 + f * 2.5, hot: hot || k % 3 === 0})
  }
  j.n++
  if (j.sparks.length > JUICE.maxSparks) j.sparks.splice(0, j.sparks.length - JUICE.maxSparks)
}

/** a finger on the card: the element under it squashes (anticipation before the verb lands) */
export function juiceTouch(j: Juice, p: Pt): void { j.pop = 1; j.at = {...p} }

/**
 * What a moment of the act said, felt: `touch` cues come from his own finger (they count for the streak and slip),
 * `step` cues from the act's own clock (a key moment still lands, the call of a rhythm does not count as his).
 */
export function juiceCues(j: Juice, cues: readonly ActCue[], src: 'touch' | 'step', at: Pt | null): void {
  const kinds = new Set(cues.map(c => CUE_KIND[c]).filter(Boolean))
  const where = at ?? j.at ?? {x: 0.5, y: 0.5}
  if (kinds.has('key')) { j.stop = Math.max(j.stop, JUICE.stopKey); j.flash = 1; j.shake = Math.max(j.shake, 0.35); burst(j, src === 'touch' ? where : {x: 0.5, y: 0.5}, JUICE.sparksKey, true) }
  if (src !== 'touch') return
  if (kinds.has('miss')) { j.streak = 0; j.shake = 1; j.slip = 1; return }
  if (kinds.has('hit') || kinds.has('key')) {
    if (!kinds.has('key')) { j.stop = Math.max(j.stop, JUICE.stopHit); burst(j, where, JUICE.sparksHit, false) }
    j.streak++; j.best = Math.max(j.best, j.streak); if (j.streak >= 2) j.streakPop = 1
  }
}

/**
 * One frame. Returns `frozen` while the hit-stop holds (the act's own clock does not run then), and `tick` when the
 * countdown crosses a second in its last seconds (`left`: seconds the act has left, null when it has no clock).
 */
export function juiceStep(j: Juice, dt: number, left: number | null, done: boolean): {frozen: boolean; tick: boolean} {
  const frozen = j.stop > 0
  j.stop = Math.max(0, j.stop - dt)
  j.shake = Math.max(0, j.shake - dt * 4); j.pop = Math.max(0, j.pop - dt * 6); j.flash = Math.max(0, j.flash - dt * 2.5); j.slip = Math.max(0, j.slip - dt * 3); j.streakPop = Math.max(0, j.streakPop - dt * 4)
  for (const s of j.sparks) { s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.9 * dt; s.vx *= 1 - dt * 1.5 }
  j.sparks = j.sparks.filter(s => s.life < s.max)
  if (done && j.stampT < 1) j.stampT = Math.min(1, j.stampT + dt / JUICE.stampS)
  let tick = false
  if (!done && left !== null && left <= JUICE.finalS && left > 0) { const sec = Math.ceil(left); if (sec !== j.lastSec) { tick = true; j.lastSec = sec } }
  return {frozen, tick}
}

/** the act is over: the stamp lands with the key moment's weight */
export function juiceEnd(j: Juice, tier: Tier): void {
  if (j.stamp) return
  j.stamp = tier; j.stampT = 0; j.stop = Math.max(j.stop, JUICE.stopKey)
  if (tier !== 'missed') { j.flash = 1; burst(j, {x: 0.5, y: 0.5}, tier === 'clean' ? JUICE.sparksKey + 10 : JUICE.sparksHit + 4, tier === 'clean') }
}

/** the screen micro-shake, in pixels (nothing under reduced motion) */
export const shakeAt = (j: Juice, now: number, reduced: boolean): Pt => (reduced || j.shake <= 0 ? {x: 0, y: 0} : {x: Math.sin(now * 91) * JUICE.shakePx * j.shake, y: Math.cos(now * 77) * JUICE.shakePx * 0.6 * j.shake})
/** how much the touched element squashes: wider and shorter on the hit, springing back (a still under reduced motion) */
export const squashOf = (pop: number, reduced: boolean): {sx: number; sy: number} => (reduced ? {sx: 1, sy: 1} : {sx: 1 + 0.22 * pop * Math.cos(pop * 3), sy: 1 - 0.18 * pop * Math.cos(pop * 3)})
/** draw `fn` squashed about (x, y) by the touch's pop */
export function squashed(g: CanvasRenderingContext2D, x: number, y: number, pop: number, reduced: boolean, fn: () => void): void {
  const {sx, sy} = squashOf(pop, reduced)
  if (sx === 1 && sy === 1) { fn(); return }
  g.save(); g.translate(x, y); g.scale(sx, sy); g.translate(-x, -y); fn(); g.restore()
}

/** the layer over the act: the touch ring, the sparks, the streak, the last seconds, the flash and the tier stamp */
export function drawJuice(g: CanvasRenderingContext2D, W: number, H: number, j: Juice, ink: Ink, o: {left: number | null; reduced: boolean; now: number; /** the act shell shows the streak, the seconds and the result itself: only the light is drawn here */ shell?: boolean}): void {
  g.save()
  if (j.at && j.pop > 0) { g.globalAlpha = j.pop * 0.6; g.strokeStyle = ink.cream; g.lineWidth = 3; g.beginPath(); g.arc(j.at.x * W, j.at.y * H, 14 + (1 - j.pop) * 26, 0, Math.PI * 2); g.stroke() }
  for (const s of j.sparks) { g.globalAlpha = Math.max(0, 1 - s.life / s.max); g.fillStyle = s.hot ? ink.accent : ink.cream; g.beginPath(); g.arc(s.x * W, s.y * H, s.r * (1 - 0.5 * s.life / s.max), 0, Math.PI * 2); g.fill() }
  // the streak: a row of pips and the count, popping as it grows
  if (j.streak >= 2 && !o.shell) {
    const k = 1 + 0.35 * j.streakPop
    g.globalAlpha = 0.95; g.fillStyle = ink.accent
    for (let i = 0; i < Math.min(j.streak, 8); i++) { g.beginPath(); g.arc(16 + i * 12, H - 16, 4 * k, 0, Math.PI * 2); g.fill() }
    g.font = headFont(Math.round(22 * k)); g.textBaseline = 'middle'; g.textAlign = 'start'; g.fillStyle = ink.cream
    g.fillText(String(j.streak), 16 + Math.min(j.streak, 8) * 12 + 6, H - 17)
  }
  // the last seconds: a border that pulses each second, and the count, big and faint
  if (o.left !== null && o.left <= JUICE.finalS && o.left > 0 && !j.stamp) {
    const f = o.left - Math.floor(o.left), p = o.reduced ? 0.6 : f
    g.globalAlpha = 0.35 + 0.55 * p; g.strokeStyle = ink.accent; g.lineWidth = 4 + 6 * p; g.strokeRect(2, 2, W - 4, H - 4)
    g.globalAlpha = 0.12 + 0.18 * p; g.fillStyle = ink.cream; g.font = headFont(Math.round(H * (0.32 + 0.08 * p))); g.textAlign = 'center'; g.textBaseline = 'middle'
    if (!o.shell) g.fillText(String(Math.ceil(o.left)), W / 2, H / 2)
  }
  if (j.flash > 0) { g.globalAlpha = j.flash * (o.reduced ? 0.12 : 0.22); g.fillStyle = ink.accent; g.fillRect(0, 0, W, H) }
  if (j.slip > 0) { g.globalAlpha = j.slip * 0.25; g.fillStyle = ink.bg; g.fillRect(0, 0, W, H) }
  // the stamp: it drops in big and lands (clean: a double ring and a star; scrappy: one ring; missed: a broken ring)
  if (j.stamp && !o.shell) {
    const t = o.reduced ? 1 : j.stampT, land = 1 + 0.6 * (1 - t) * (1 - t), r = Math.min(W, H) * 0.2 * land
    g.globalAlpha = 0.55 * t; g.fillStyle = ink.bg; g.beginPath(); g.arc(W / 2, H / 2, r * 1.15, 0, Math.PI * 2); g.fill()
    g.globalAlpha = Math.min(1, t * 1.4); g.lineWidth = 8
    g.strokeStyle = j.stamp === 'missed' ? ink.dim : j.stamp === 'scrappy' ? ink.cream : ink.accent
    if (j.stamp === 'missed') g.setLineDash([18, 14])
    g.beginPath(); g.arc(W / 2, H / 2, r, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
    if (j.stamp === 'clean') {
      g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, r * 0.78, 0, Math.PI * 2); g.stroke()
      g.fillStyle = ink.accent; g.beginPath()
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.22 : r * 0.55; g[k ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr) }
      g.closePath(); g.fill()
    } else if (j.stamp === 'scrappy') { g.fillStyle = ink.cream; g.beginPath(); g.arc(W / 2, H / 2, r * 0.3, 0, Math.PI * 2); g.fill() }
  }
  g.restore()
}
