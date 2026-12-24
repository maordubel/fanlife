/**
 * LIFE · the acts in the street — THE MOSAIC (mosaic-raise; wave 3): the same picture he designed, in the hands of six
 * hundred people. Everybody has a card with the plain side out. He stands before them as the teams come out, and the palm
 * of his hand is the word that passes along the rows: where it sweeps, the cards turn over, and the turning runs on by
 * itself for a moment. Some hold theirs the wrong way round (a touch, and the one beside tells them); then the wind comes
 * across, and a corner of it wants to fold unless his hand is there. The photograph is taken when the whistle goes.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type L3, type Stars} from './types'

export const MOSAIC_RAISE = 'mosaic-raise' as unknown as ActId
/** the cards over the middle of the end (set.ts → END: the first step at v0 4.4, up 0.4 for every 0.8) */
export const CARDS = {cols: 32, rows: 35, size: 0.3, v0: 4.9, y0: 2.55, slope: 0.5} as const
const N = CARDS.cols * CARDS.rows, RISE = CARDS.size / Math.hypot(1, CARDS.slope)
/** `reach`: how wide the word goes round his hand; `run`: how far it runs on alone; `flash`: the photograph; `gusts` when the wind comes */
export const MOSAIC = {limitS: 34, reach: 1.15, turn: 3.4, wrong: 9, flashS: 31, gusts: [18.5, 25] as const, gustS: 3.6, hold: 1.5} as const
export const cardPos = (i: number): L3 => { const c = i % CARDS.cols, r = Math.floor(i / CARDS.cols); return {u: (c + 0.5 - CARDS.cols / 2) * CARDS.size, y: CARDS.y0 + r * RISE * CARDS.slope, v: CARDS.v0 + r * RISE} }

export type MosaicS = Act3dState & {kind: 'mosaic'; /** 0 the plain side, 1 the picture */ card: Float32Array; to: Uint8Array; due: Float32Array; /** the ones who hold theirs the wrong way round */ wrong: {u: number; v: number; fixed: number}[]
  hand: {u: number; v: number} | null; gust: {at: number; u: number; v: number; held: number; saved: boolean} | null; gustN: number; right: number; touched: boolean; shot: number; call: ActCall | null; combo: number; next: () => number}

export function mosaicStart(o: {act: MosaicS['act']; seed: number; level: number}): MosaicS {
  const next = seeded(o.seed), wrong: MosaicS['wrong'] = []
  for (let i = 0; i < 200 && wrong.length < MOSAIC.wrong + o.level * 2; i++) { const p = cardPos(Math.floor(next() * N)); if (Math.abs(p.u) < 4.3 && wrong.every(w => Math.hypot(w.u - p.u, w.v - p.v) > 1.9)) wrong.push({u: p.u, v: p.v, fixed: 0}) }
  return {act: o.act, kind: 'mosaic', t: 0, done: false, lv: o.level, limit: MOSAIC.limitS, assist: false, fx: [], seed: o.seed, card: new Float32Array(N), to: new Uint8Array(N), due: new Float32Array(N).fill(-1), wrong, hand: null, gust: null, gustN: 0, right: 0, touched: false, shot: 0, call: null, combo: 0, next}
}
const isWrong = (s: Pick<MosaicS, 'wrong'>, p: L3): boolean => s.wrong.some(w => !w.fixed && Math.hypot(w.u - p.u, w.v - p.v) < 0.62)
/** the word reaches these: the near ones now, the far ones a breath later */
function pass(s: MosaicS, at: {u: number; v: number}, reach: number): number {
  let n = 0
  for (let i = 0; i < N; i++) { if (s.to[i] || s.due[i]! >= 0) continue; const p = cardPos(i), d = Math.hypot(p.u - at.u, (p.v - at.v) * 1.12); if (d < reach) { s.due[i] = s.t + d * 0.13; n++ } }
  return n
}
/** how much of the picture is there, as the eye counts it */
export const shown = (s: Pick<MosaicS, 'card' | 'wrong'>): number => { let n = 0; for (let i = 0; i < N; i++) if (s.card[i]! > 0.6 && !isWrong(s, cardPos(i))) n++; return n / N }

export function mosaicStep(s: MosaicS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt
  let turned = 0
  if (s.hand && pass(s, s.hand, MOSAIC.reach)) s.combo += dt
  for (let i = 0; i < N; i++) {
    if (s.due[i]! >= 0 && s.t >= s.due[i]!) { s.due[i] = -1; s.to[i] = 1; turned++ }
    s.card[i] = clamp(s.card[i]! + (s.to[i] ? 1 : -1) * MOSAIC.turn * dt)
  }
  if (turned > 3) ev.push('page')
  for (const w of s.wrong) if (w.fixed) w.fixed = Math.min(1, w.fixed + dt * 3)
  // the wind: it leans on one corner; his palm there holds it, and without it that corner folds
  const g = MOSAIC.gusts[s.gustN]
  if (!s.gust && g !== undefined && s.t > g) { const right = s.next() > 0.5 ? 1 : -1; s.gust = {at: s.t, u: right * (2.4 + s.next() * 1.4), v: CARDS.v0 + 2 + s.next() * 5.6, held: 0, saved: false}; s.gustN++; ev.push('whistle'); s.call = {key: 'story.act3d.call.wind', at: s.t, good: false} }
  if (s.gust) { const w = s.gust, k = s.t - w.at, on = !!s.hand && Math.hypot(s.hand.u - w.u, s.hand.v - w.v) < 1.7
    if (on) { w.held += dt; if (w.held >= MOSAIC.hold && !w.saved) { w.saved = true; ev.push('clap'); s.call = {key: 'story.act3d.call.held', at: s.t, good: true} } }
    else if (!w.saved && k > 0.9) for (let i = 0; i < N; i++) { const p = cardPos(i), d = Math.hypot(p.u - w.u, p.v - w.v); if (d < 0.4 + (k - 0.9) * 0.85 && s.to[i]) { s.to[i] = 0; s.due[i] = -1 } }
    if (k > MOSAIC.gustS || w.saved && k > MOSAIC.hold + 0.6) s.gust = null }
  s.right = shown(s)
  // the teams are out, the whistle, the photograph
  if (!s.shot && (s.t >= MOSAIC.flashS || (s.right > 0.985 && s.gustN >= MOSAIC.gusts.length && !s.gust))) { s.shot = 0.01; ev.push('stamp'); s.call = {key: s.right > 0.9 ? 'story.act3d.call.picture' : 'story.act3d.call.holes', at: s.t, good: s.right > 0.9}; if (s.right > 0.85) { ev.push('crowd-roar'); for (const u of [-3.4, 0, 3.4]) burst(s, 'confetti', {u, y: 5.4, v: 8}, 18) } }
  if (s.shot) { s.shot += dt; if (s.shot > 1.6) { s.done = true; ev.push('objective') } }
  return ev
}
/** a touch on one that is wrong: the one beside him says it */
function tell(s: MosaicS, at: {u: number; v: number}): boolean {
  const w = s.wrong.find(q => !q.fixed && s.card[nearest(q)]! > 0.4 && Math.hypot(q.u - at.u, q.v - at.v) < 0.95); if (!w) return false
  w.fixed = 0.01; burst(s, 'spark', {u: w.u, y: CARDS.y0 + (w.v - CARDS.v0) * CARDS.slope + 0.3, v: w.v - 0.3}, 7); return true
}
const nearest = (p: {u: number; v: number}): number => clamp(Math.round((p.v - CARDS.v0) / RISE), 0, CARDS.rows - 1) * CARDS.cols + clamp(Math.floor(p.u / CARDS.size + CARDS.cols / 2), 0, CARDS.cols - 1)
export function mosaicInput(s: MosaicS, i: {k: 'down' | 'move' | 'up'; aim: L3 | null}): ActCue[] {
  if (s.done || s.shot) return []
  if (i.k === 'up' || !i.aim) { s.hand = null; return [] }
  s.touched = true; s.hand = {u: clamp(i.aim.u, -5.4, 5.4), v: clamp(i.aim.v, CARDS.v0 - 0.6, CARDS.v0 + CARDS.rows * RISE + 0.6)}
  return tell(s, s.hand) ? ['clap'] : i.k === 'down' ? ['tick'] : []
}
/** the tap way: the next place that needs him */
export function mosaicTap(s: MosaicS): ActCue[] {
  if (s.done || s.shot) return []
  s.assist = true; s.touched = true
  if (s.gust && !s.gust.saved) { s.hand = {u: s.gust.u, v: s.gust.v}; s.gust.held += 0.8; return ['tick'] }
  let i = -1; for (let k = 0; k < N; k++) { const j = (k * 37 + 11) % N; if (!s.to[j] && s.due[j]! < 0) { i = j; break } }
  if (i >= 0) { const p = cardPos(i); s.hand = null; pass(s, p, 2.2); return ['clap'] }
  const w = s.wrong.find(q => !q.fixed); if (w) { s.hand = null; tell(s, w); return ['clap'] }
  return ['tick']
}
/** the one the picture ends on when it did not come out: a man who still holds his the wrong way round */
export const upsideDown = (s: Pick<MosaicS, 'wrong'>): L3 | null => { const w = s.wrong.filter(x => !x.fixed).sort((a, b) => a.v - b.v || Math.abs(a.u) - Math.abs(b.u))[0]; return w ? {u: w.u, y: CARDS.y0 + (w.v - CARDS.v0) * CARDS.slope, v: w.v} : null }
export const mosaicStars = (s: MosaicS): Stars => capped(s, (s.right >= 0.97 ? 3 : s.right >= 0.85 ? 2 : s.right >= 0.5 ? 1 : 0) as Stars)
/** a ghost of a hand until he has touched it: across, and a row higher */
export const mosaicGhost = (s: MosaicS): L3 | null => { if (s.touched || s.done) return null; const k = (s.t * 0.42) % 1, r = Math.floor(s.t * 0.42) % 3; return {u: -3.6 + 7.2 * (r % 2 ? 1 - k : k), y: CARDS.y0 + (2 + r * 2.6) * CARDS.slope, v: CARDS.v0 + 2 + r * 2.6} }

export const MOSAIC_DEF: Act3dDef<MosaicS> = {
  kind: 'mosaic', start: o => mosaicStart(o), step: mosaicStep, input: mosaicInput, tap: mosaicTap, stars: mosaicStars,
  result: s => { const st = mosaicStars(s); return resultOf(st, {'act:tifo-mosaic:pattern': s.right >= 0.97 ? 'matched' : 'off', ...(st >= 2 ? {'crew:mosaic': true} : {})}) },
  words: s => ({goal: `story.act3d.mosaic.goal.${s.shot || s.done ? 'photo' : s.gust && !s.gust.saved ? 'wind' : s.right > 0.8 ? 'fix' : 'sweep'}`, hint: 'story.act3d.mosaic.hint'}),
  say: s => (s.t < 3.2 ? {key: 'story.act3d.mosaic.say.start', who: 'mate'} : null),
  meter: s => s.right,
  // the slope of the cards themselves
  plane: () => { const L = Math.hypot(1, CARDS.slope), n = {u: 0, y: 1 / L, v: -CARDS.slope / L}; return {n, d: n.y * CARDS.y0 + n.v * CARDS.v0} },
  score: () => 0,
  scene: s => ({k: 'mosaic', card: s.card, wrong: s.wrong, hand: s.hand, gust: s.gust ? {u: s.gust.u, v: s.gust.v, k: clamp((s.t - s.gust.at) / MOSAIC.gustS), held: clamp(s.gust.held / MOSAIC.hold), saved: s.gust.saved} : null, flash: s.shot > 0 && s.shot < 0.5 ? 1 - s.shot * 2 : 0, roar: 0.25 + 0.7 * s.right}),
  hero: s => { const h = s.hand, a = h ? clamp((h.v - CARDS.v0) / 9.6) : 0, u = h ? clamp(h.u / 4.8, -1, 1) : 0
    return {at: {u: 0, y: 0, v: 0}, face: -u * 0.35, pose: {speed: 0, celebrate: s.shot > 0 && s.right > 0.85, mood: s.right > 0.8 ? 'laugh' : 'smile', joy: s.right, ...(h ? {reachR: {u: 0.34 + u * 0.35, y: 1.25 + 0.72 * a, v: 0.46}, reachL: {u: -0.34 + u * 0.35, y: 1.25 + 0.72 * a, v: 0.46}} : {})}} },
  cast: s => [{who: 'mate', at: {u: 1.7, y: 0, v: 0.9}, face: -0.2, pose: {speed: 0, celebrate: s.shot > 0 && s.right > 0.85, gesture: s.t < 3 ? 'point' : null, mood: 'smile'}}],
  cam: (_, aspect) => (aspect < 1 ? {at: {u: 0, y: 11.4, v: -11.6}, look: {u: 0, y: 3.9, v: 7.6}, fov: 55, rate: 4} : {at: {u: -0.4, y: 9.2, v: -7.4}, look: {u: 0, y: 3.7, v: 8}, fov: 44, rate: 4}),
}
