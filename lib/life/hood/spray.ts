/**
 * LIFE · the hood — THE WALL: a graffiti piece, played as the real act (owner, 1.12.2026 16:02: "a graffiti mission must give
 * the real feel of making graffiti"). Pure and deterministic; the canvas (`components/clubs/life/hood/SprayWall.tsx`) draws
 * what this says and feeds it his hands.
 *
 * The act, verb by verb:
 *   SHAKE  — the can rattles (a sound and a buzz in the hand); an unshaken can sputters, a shaken one sprays clean, and
 *            the shake wears off as he sprays.
 *   SPRAY  — hold to spray: the pressure ramps up over a moment; near the wall the line is thin and hard, far it is wide
 *            and soft; mist drifts past every line (overspray); hold still too long and the paint runs (a drip).
 *   CARD   — for the last colour a friend holds a card on the wall; he sprays over it and it comes off: a hard edge.
 *   LAYERS — outline, then fill, then the light; each is its own colour of the club's own (never a rival's, never yellow
 *            on a club that bans it: the caller hands the palette in already filtered).
 *   PAINT  — every can runs out; the meter shows it, the can coughs as it ends.
 * It goes on by itself: a colour that is up is followed by the next can (`sprayFlow`), and the last one by a step back.
 * One clear goal (the design's three layers), about half a minute of paint, no letters anywhere (shapes and colours
 * only). The result is an object of the story: a DECAL kept with the life (`decalOf`), which the street can show on that
 * wall and talk about. Rule: docs/rules/life-missed-it-and-retry.md (its fail is the station's own: soft).
 */
import {TEEN_WALL} from './story/tracks/wall'

export const SPRAY_W = 48, SPRAY_H = 30
export type Layer = 0 | 1 | 2
export const LAYERS = ['outline', 'fill', 'light'] as const
/** the cards a boy can cut: shapes only, never a letter */
export type StencilShape = 'star' | 'stripe' | 'ball' | 'bars'
/** what goes up: the club's ring, or a scarf left on the wall for somebody (the court's ruling 37) */
export type WallDesign = 'ring' | 'scarf'
export const designOf = (mission: string | null | undefined): WallDesign => (mission && mission !== TEEN_WALL ? 'scarf' : 'ring')
export type Stencil = {shape: StencilShape; x: number; y: number; lifted: boolean}
export type Drip = {x: number; y: number; len: number; layer: Layer}
export type SprayEvent = 'rattle' | 'hiss' | 'sputter' | 'drip' | 'low' | 'empty' | 'place' | 'lift' | 'layer' | 'covered'

export type SprayState = {
  /** paint on the wall, per cell, per layer (0..1); the wall shows through where it is thin */
  paint: Float32Array[]
  layer: Layer
  /** 0..1: how well the can is shaken; it wears off while spraying */
  shake: number
  /** 0..1: paint left in the can of this layer */
  can: [number, number, number]
  pressure: number
  /** seconds held in one spot (a drip at DRIP_AFTER) */
  still: number
  last: {x: number; y: number} | null
  drips: Drip[]
  stencil: Stencil | null
  /** cells a stencil masks (only these take paint while it is down) */
  t: number
  warnedLow: boolean
  /** the layers whose part is covered enough (each lands once, with a pop) */
  covered: [boolean, boolean, boolean]
  design: WallDesign
  /** seconds since this colour was up (or its can ran out); below zero: still at it */
  landT: number
}

export const SPRAY = {
  /** seconds of spraying a full can gives at full pressure (three cans ≈ the half minute the piece takes) */
  canSeconds: 13,
  rampSeconds: 0.55,
  /** radius in cells, near and far (distance 0..1) */
  near: 1.1, far: 3.4,
  /** an unshaken can sputters below this */
  sputterBelow: 0.25,
  dripAfter: 0.85,
  /** the overspray ring, as a share of the line's radius, and what it leaves */
  mist: 1.9, mistAmount: 0.06,
  /** what a layer must cover of its own part of the design to count */
  enough: 0.7,
} as const

const cells = SPRAY_W * SPRAY_H
export function newSpray(design: WallDesign = 'ring'): SprayState {
  return {paint: [new Float32Array(cells), new Float32Array(cells), new Float32Array(cells)], layer: 0, shake: 0, can: [1, 1, 1], pressure: 0, still: 0, last: null, drips: [], stencil: null, t: 0, warnedLow: false, covered: [false, false, false], design, landT: -1}
}

/**
 * The DESIGN on the wall, one mask per layer (the club's piece: a ring, the shape inside it, a light stroke across it).
 * Shapes only. `inDesign(layer, x, y)` says whether a cell belongs to that layer's part.
 */
const CX = SPRAY_W / 2, CY = SPRAY_H / 2
/** a shirt's three stripes, across a ring (one slanted bar over a red disc read as a road sign) */
const stripes = (dx: number, more: number): boolean => Math.abs(dx) < 1.5 + more || Math.abs(Math.abs(dx) - 5.5) < 1.25 + more
export function inDesign(layer: Layer, x: number, y: number, design: WallDesign = 'ring'): boolean {
  if (design === 'scarf') {
    // laid across the wall with a wave in it, two bars at each end, and its fringe
    const u = x + 0.5 - CX, v = (y + 0.5 - CY) - 2.2 * Math.sin(u * 0.17), a = Math.abs(u), b = Math.abs(v)
    if (layer === 0) return (a < 17.5 && b >= 4.2 && b < 5.8) || (a >= 16 && a < 17.5 && b < 5.8) || (a >= 17.5 && a < 21 && b < 5.8 && Math.floor(y) % 2 === 0)
    if (layer === 1) return a < 16 && b < 4.2
    return b < 4.2 && ((a > 8 && a < 10) || (a > 12 && a < 14))
  }
  const dx = (x + 0.5 - CX) / 1.0, dy = (y + 0.5 - CY) * 1.45, r = Math.hypot(dx, dy)
  if (layer === 0) return r >= 10 && r <= 12.5
  if (layer === 1) return r < 10
  return r < 10 && stripes(dx, 0)
}
export const designCells = (layer: Layer, design: WallDesign = 'ring'): number => { let n = 0; for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (inDesign(layer, x, y, design)) n++; return n }

/** a card's cut-out: the cells it lets paint through */
export function stencilLets(st: Stencil, x: number, y: number): boolean {
  const dx = x + 0.5 - st.x, dy = y + 0.5 - st.y
  if (st.shape === 'bars') return inDesign(2, x - Math.round(st.x - CX), y - Math.round(st.y - CY), 'scarf')
  if (st.shape === 'stripe') return Math.hypot(dx, dy * 1.45) < 10 && stripes(dx, 0)
  if (st.shape === 'ball') return Math.hypot(dx, dy * 1.45) < 9.5
  const a = Math.atan2(dy * 1.45, dx), r = Math.hypot(dx, dy * 1.45), k = 0.55 + 0.45 * Math.cos(a * 5)
  return r < 4 + 5 * k
}
/** the card that fits the layer he is on (the tap way) */
export const stencilFor = (layer: Layer, design: WallDesign = 'ring'): StencilShape => (design === 'scarf' && layer === 2 ? 'bars' : layer === 2 ? 'stripe' : layer === 1 ? 'ball' : 'star')

/** shake the can: each shake adds, and rattles */
export function shake(s: SprayState, amount = 0.22): SprayEvent[] {
  s.shake = Math.min(1, s.shake + amount)
  return ['rattle']
}

export function placeStencil(s: SprayState, x: number, y: number): SprayEvent[] { s.stencil = {shape: stencilFor(s.layer, s.design), x, y, lifted: false}; return ['place'] }
export function liftStencil(s: SprayState): SprayEvent[] { if (!s.stencil) return []; s.stencil = null; return ['lift'] }

/**
 * One moment of the act. `at`: where the nozzle points, in cells (null: the finger is up); `dist` 0..1 (near..far).
 * Returns what the hand and ear should feel.
 */
export function sprayStep(s: SprayState, o: {dt: number; at: {x: number; y: number} | null; dist: number}): SprayEvent[] {
  const ev: SprayEvent[] = []
  s.t += o.dt
  if (!o.at) { s.pressure = Math.max(0, s.pressure - o.dt * 4); s.still = 0; s.last = null; return ev }
  const can = s.can[s.layer]!
  if (can <= 0) { s.pressure = 0; return ['empty'] }
  s.pressure = Math.min(1, s.pressure + o.dt / SPRAY.rampSeconds)
  const moved = s.last ? Math.hypot(o.at.x - s.last.x, o.at.y - s.last.y) : 1
  s.still = moved < 0.15 ? s.still + o.dt : 0
  s.last = {...o.at}
  const sputter = s.shake < SPRAY.sputterBelow
  const r = SPRAY.near + (SPRAY.far - SPRAY.near) * Math.max(0, Math.min(1, o.dist))
  // far is soft: the same paint over a wider ring is thinner
  const flow = s.pressure * o.dt * 3.2 * (1.25 - 0.55 * o.dist) * (sputter ? 0.35 : 1)
  const p = s.paint[s.layer]!
  const x0 = Math.max(0, Math.floor(o.at.x - r * SPRAY.mist)), x1 = Math.min(SPRAY_W - 1, Math.ceil(o.at.x + r * SPRAY.mist))
  const y0 = Math.max(0, Math.floor(o.at.y - r * SPRAY.mist)), y1 = Math.min(SPRAY_H - 1, Math.ceil(o.at.y + r * SPRAY.mist))
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (s.stencil && !stencilLets(s.stencil, x, y)) continue
    // an unshaken can spits: every other cell, by a fixed pattern (no dice)
    if (sputter && ((x * 7 + y * 13 + Math.floor(s.t * 20)) % 3 === 0)) continue
    const d = Math.hypot(x + 0.5 - o.at.x, y + 0.5 - o.at.y)
    const add = d <= r ? flow * Math.exp(-(d * d) / (2 * (r * 0.6) ** 2)) : d <= r * SPRAY.mist ? flow * SPRAY.mistAmount : 0
    if (add > 0) { const i = y * SPRAY_W + x; p[i] = Math.min(1, p[i]! + add) }
  }
  s.can[s.layer] = Math.max(0, can - (s.pressure * o.dt) / SPRAY.canSeconds)
  s.shake = Math.max(0, s.shake - o.dt * 0.08)
  ev.push(sputter ? 'sputter' : 'hiss')
  if (s.still >= SPRAY.dripAfter) { s.drips.push({x: o.at.x, y: o.at.y, len: 0.6, layer: s.layer}); s.still = 0; ev.push('drip') }
  for (const d of s.drips) if (d.len < 4 && d.layer === s.layer) d.len = Math.min(4, d.len + o.dt * 0.6)
  if (!s.warnedLow && s.can[s.layer]! < 0.2) { s.warnedLow = true; ev.push('low') }
  if (s.can[s.layer]! <= 0) ev.push('empty')
  // the moment the layer's part is covered: it lands once, with a pop (checked a few times a second)
  if (!s.covered[s.layer] && Math.floor(s.t * 4) !== Math.floor((s.t - o.dt) * 4) && layerCover(s, s.layer) >= SPRAY.enough) { s.covered[s.layer] = true; ev.push('covered') }
  return ev
}

/** how much of a layer's own part of the design is painted (0..1) */
export function layerCover(s: SprayState, l: Layer): number {
  let n = 0, on = 0
  for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (inDesign(l, x, y, s.design)) { n++; if (s.paint[l]![y * SPRAY_W + x]! > 0.35) on++ }
  return n ? on / n : 0
}

/** the next colour: outline → fill → light (the can of the new layer is full and unshaken) */
export function nextLayer(s: SprayState): SprayEvent[] {
  if (s.layer >= 2) return []
  s.layer = (s.layer + 1) as Layer; s.shake = 0; s.warnedLow = false; s.stencil = null; s.landT = -1; s.last = null
  return ['layer']
}

/** how far from the wall he holds each can: the line is close, the fill stands back, the card is in between */
export const HAND_DIST = [0.2, 0.8, 0.3] as const
/** a colour that is up is looked at for a moment, then the next one is in his hand; after the last one he steps back */
export const LAND_S = 0.7
/** while his finger is still on the wall he is finishing it: the next can waits for the finger, but not for ever */
export const HOLD_S = 2.4
export function sprayFlow(s: SprayState, dt: number, spraying = false): 'next' | 'done' | null {
  if (s.landT < 0 && (s.covered[s.layer] || s.can[s.layer]! <= 0)) s.landT = 0
  if (s.landT < 0) return null
  s.landT += dt
  return s.landT < (spraying && s.can[s.layer]! > 0 ? HOLD_S : LAND_S) ? null : s.layer < 2 ? 'next' : 'done'
}
/** the next can; for the last colour the friend holds the card up */
export function nextCan(s: SprayState): SprayEvent[] { const ev = nextLayer(s); if (s.layer === 2) ev.push(...placeStencil(s, CX, CY)); return ev }

/** where a hand that does it for him goes, 0..1 through this colour */
export function handPath(s: Pick<SprayState, 'design' | 'layer'>, k: number): {x: number; y: number} {
  if (s.design === 'scarf') {
    const wave = (u: number) => 2.2 * Math.sin(u * 0.17), at = (u: number, v: number) => ({x: CX + u, y: CY + v + wave(u)})
    if (s.layer === 0) { const q = k * 5; return q < 1.8 ? at(-20 + (q / 1.8) * 40, -5) : q < 2.4 ? at(18.5, -5 + ((q - 1.8) / 0.6) * 10) : q < 4.2 ? at(20 - ((q - 2.4) / 1.8) * 40, 5) : at(-18.5, 5 - ((q - 4.2) / 0.8) * 10) }
    if (s.layer === 1) return at(-15 + k * 30, 2.4 * Math.sin(k * Math.PI * 9))
    const bar = Math.min(3, Math.floor(k * 4)); return at([-13, -9, 9, 13][bar]!, -4 + 8 * (k * 4 - bar))
  }
  // the ring is walked round once, the fill spirals out, the stripes come down one by one
  const a = k * Math.PI * 2 * (s.layer === 1 ? 3 : 1), rr = s.layer === 0 ? 11.2 : 1.5 + 7.5 * k, bar3 = Math.min(2, Math.floor(k * 3))
  return s.layer === 2 ? {x: CX + [-5.5, 0, 5.5][bar3]!, y: CY + (-1 + 2 * (k * 3 - bar3)) * [5.6, 6.7, 5.6][bar3]!} : {x: CX + Math.cos(a) * rr, y: CY + (Math.sin(a) * rr) / 1.45}
}
const TAP_N = 140
/** a stretch of that way, `from`..`to` of its steps: the tap plays it over a second or two, so he sees it done */
export function tapWalk(s: SprayState, from: number, to: number): {x: number; y: number} {
  for (let k = from; k < Math.min(TAP_N, to); k++) sprayStep(s, {dt: 1 / 20, at: handPath(s, k / TAP_N), dist: HAND_DIST[s.layer]})
  return handPath(s, Math.min(1, to / TAP_N))
}
export const TAP_STEPS = TAP_N
/** the whole of it at once */
export function tapLayer(s: SprayState): SprayEvent[] {
  const ev: SprayEvent[] = [...(s.layer === 2 && !s.stencil ? placeStencil(s, CX, CY) : []), ...shake(s, 1)]
  tapWalk(s, 0, TAP_N); ev.push(...liftStencil(s))
  return ev
}

export type SprayResult = {grade: 'clean' | 'part' | 'out'; cover: [number, number, number]; spill: number; drips: number}
/** less than this of every layer is no paint to speak of */
const BARE = 0.05
/** he left before paint went up: neither the picture kept of the wall nor the wall itself has any to speak of */
export const bareWall = (r: Pick<SprayResult, 'cover'>, decal: string): boolean => !/[1-9]/.test(decal) && Math.max(...r.cover) < BARE
/** how the piece came out: every layer on its part (clean), some (part), or the paint ran out before the outline was up (out) */
export function sprayResult(s: SprayState): SprayResult {
  const cover = ([0, 1, 2] as Layer[]).map(l => layerCover(s, l)) as [number, number, number]
  let spill = 0, out = 0
  for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (!inDesign(0, x, y, s.design) && !inDesign(1, x, y, s.design)) { out++; if (Math.max(s.paint[0]![y * SPRAY_W + x]!, s.paint[1]![y * SPRAY_W + x]!, s.paint[2]![y * SPRAY_W + x]!) > 0.35) spill++ }
  const grade = cover[0] < SPRAY.enough && s.can[0] <= 0 ? 'out' : cover.every(c => c >= SPRAY.enough) ? 'clean' : 'part'
  return {grade, cover, spill: out ? spill / out : 0, drips: s.drips.length}
}

/** the piece, kept with the life: a 12×8 picture, one character a cell (0 bare, 1–3 the top layer there) */
export function decalOf(s: SprayState): string {
  // a faint piece is still a piece: when no cell is well covered but the wall is not bare, its strongest marks are the picture
  const pic = decalAt(s, 0.3); if (/[1-9]/.test(pic) || Math.max(layerCover(s, 0), layerCover(s, 1), layerCover(s, 2)) < BARE) return pic
  for (let least = 0.15; least > 0.004; least /= 2) { const faint = decalAt(s, least); if (/[1-9]/.test(faint)) return faint }
  return pic
}
function decalAt(s: SprayState, least: number): string {
  const W = 12, H = 8, out: string[] = []
  for (let j = 0; j < H; j++) { let row = ''; for (let i = 0; i < W; i++) {
    let top = 0
    for (const l of [2, 1, 0] as Layer[]) { let sum = 0, n = 0; for (let y = Math.floor(j * SPRAY_H / H); y < Math.floor((j + 1) * SPRAY_H / H); y++) for (let x = Math.floor(i * SPRAY_W / W); x < Math.floor((i + 1) * SPRAY_W / W); x++) { sum += s.paint[l]![y * SPRAY_W + x]!; n++ } if (n && sum / n > least) { top = l + 1; break } }
    row += String(top) } out.push(row) }
  return out.join('/')
}
export const DECAL_RE = /^[0-3]{12}(\/[0-3]{12}){7}$/

/** the street's word for it, by how it came out (a person reacts; the reaction is remembered) */
export const reactionKey = (r: SprayResult): string => `hood.spray.react.${r.grade}${r.grade !== 'out' && r.drips > 2 ? '.drips' : ''}`

/** what each verb sounds and feels like: a sample of the street's own set (`components/clubs/life/sound.ts`) and a buzz pattern */
export const SPRAY_FEEL: Readonly<Record<SprayEvent, {cue: string | null; buzz: number | number[] | null}>> = {
  rattle: {cue: 'clang', buzz: [18, 30, 18]}, hiss: {cue: 'spray', buzz: null}, sputter: {cue: 'tick', buzz: 8}, drip: {cue: 'tick', buzz: 25},
  low: {cue: 'gauge-down', buzz: [40, 60, 40]}, empty: {cue: 'stamp-miss', buzz: 80}, place: {cue: 'page', buzz: 12}, lift: {cue: 'stamp', buzz: 20}, layer: {cue: 'objective', buzz: 15}, covered: {cue: 'stamp-pass', buzz: [20, 30, 40]},
}

/**
 * The palette he sprays with: the club's own colours, never a yellow where the club bans it (the caller says `banYellow`),
 * with the wall's own dark for the outline when the club gives too few. `yellow(hex)` is `lib/isYellow`'s test.
 */
export function sprayPalette(colours: readonly (string | null | undefined)[], o: {banYellow: boolean; yellow: (c: string) => boolean; dark: string; light: string}): [string, string, string] {
  const own = [...new Set(colours.filter((c): c is string => !!c && /^#[0-9a-f]{3,8}$/i.test(c)))].filter(c => !(o.banYellow && o.yellow(c)))
  return [own[1] ?? o.dark, own[0] ?? o.light, own[2] ?? o.light]
}
