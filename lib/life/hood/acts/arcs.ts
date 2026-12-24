/**
 * LIFE · the hood — THE ARCS' OWN BEATS (GOLD file 06, Part III, arcs A–F), each played as the bible writes it:
 *   RAID SLIP (A1, ONE-SHOT)      the steward's torch sweeps the corridor; hold to creep while it is away, or swipe down
 *                                 and walk out of it. Caught is caught: the silent ride home.
 *   DRUM TEMPO (A2)               the terrace engine (`terrace.ts`) beside the drummer: tap the drum, face the far row
 *                                 that drifts (swipe), until the whole stand holds.
 *   GUARANTEE (C1, ONE-SHOT)      trace your name along the line of the guarantee, or put the pen down.
 *   CREST AND KIT (C2)            drop one of three sketches on the shirt, hush the leaked call on the radio, pick
 *                                 sixteen training shirts off the rack.
 *   LOST CHILD (D1, ONE-SHOT)     two sightings that disagree; the one detail they share is where the child is.
 *   LEAFLET LEDGER (E1)           hand out the leaflets to the ones who stop, write each objection where it belongs
 *                                 (answered or still open), confirm tomorrow's shift.
 *   COMBO TWO (F1, ONE-SHOT)      the three-move combination with your partner: pass, one-two, shot, each in its window.
 *   EXHIBITION (F2, ONE-SHOT)     every item into a case; a gifted one carries its giver's name; once in, it stays.
 * Same bar as every act: a real verb, a tap way, a meter, words per stage, banter, a result the story keeps. Pure.
 */
import type {ActResult, Pt} from './acts'
import {bark, registerAct, type ExtraState} from './registry'
import {beatPhase, joinChant, keepBeat, newTerrace, stepTerrace, switchSection, unity, type Terrace} from '../terrace'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const words = (id: string, phase: string) => ({goal: `story.act.${id}.goal.${phase}`, hint: `story.act.${id}.hint.${phase}`})
const PORTRAIT = {w: 720, h: 900} as const
type Press = {p: Pt; at: number} | null

/* ─────────── RAID SLIP ─────────── */
export type Raid = ExtraState & {act: 'raid-slip'; lv: number; pos: number; holding: boolean; beamSpeed: number; out: 'slipped' | 'caught' | 'refused' | null; press: Press}
export const RAID = {len: 1, speed: 0.11, beamHalf: 0.16, limitS: 40} as const
/** where the torch points along the corridor (0 … 1) */
export const beamAt = (s: Pick<Raid, 't' | 'beamSpeed'>) => 0.5 + 0.5 * Math.sin(s.t * s.beamSpeed)
export const inBeam = (s: Pick<Raid, 't' | 'beamSpeed' | 'pos'>) => Math.abs(beamAt(s) - s.pos) < RAID.beamHalf
registerAct<Raid>({
  id: 'raid-slip', px: PORTRAIT,
  start: o => ({extra: true, act: 'raid-slip', t: 0, done: false, lv: o.level ?? 0, pos: 0, holding: false, beamSpeed: 1.1 + seeded(o.seed)() * 0.5 + 0.2 * (o.level ?? 0), out: null, press: null}),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    if (s.holding) {
      s.pos = clamp(s.pos + RAID.speed * dt)
      // ONE-SHOT: moving in the light is being seen
      if (inBeam(s) && s.pos > 0.04) { s.out = 'caught'; s.done = true; bark(s, 'caught'); return ['gauge-down'] }
      if (s.pos >= RAID.len) { s.out = 'slipped'; s.done = true; bark(s, 'through'); return ['keep'] }
    }
    if (s.t >= RAID.limitS) { s.out = s.out ?? 'refused'; s.done = true }
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; s.holding = true; return [] }
    if (i.k === 'up') { const pr = s.press; s.press = null; s.holding = false; if (pr && i.p.y - pr.p.y > 0.18) { s.out = 'refused'; s.done = true; bark(s, 'refused'); return ['door'] } }
    return []
  },
  // the tap way: a step at a time, only while the torch is the far side
  tap: s => { if (s.done) return []; if (!inBeam({...s, pos: Math.min(1, s.pos + 0.08)})) { s.pos = clamp(s.pos + 0.08); if (s.pos >= 1) { s.out = 'slipped'; s.done = true; return ['keep'] } return ['tick'] } return [] },
  result: (s): ActResult => ({grade: s.out === 'slipped' ? 'clean' : 'part', flags: {'script:F09:raid': s.out ?? 'refused'}, keep: null}),
  limit: () => RAID.limitS,
  tier: s => (s.out === 'caught' ? 'missed' : s.out === 'slipped' ? 'clean' : 'scrappy'),
  words: s => words('raid-slip', s.holding ? 'creep' : 'wait'),
  meter: s => s.pos,
})

/* ─────────── DRUM TEMPO ─────────── */
export type Drum = ExtraState & {act: 'drum-tempo'; tr: Terrace; press: Press}
registerAct<Drum>({
  id: 'drum-tempo', px: PORTRAIT,
  start: o => { const tr = newTerrace({seed: o.seed}); joinChant(tr); return {extra: true, act: 'drum-tempo', t: 0, done: false, tr, press: null} },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; stepTerrace(s.tr, dt)
    if (s.tr.say && s.tr.say.t > s.t - dt - 0.001 && s.tr.say.key.endsWith('losing')) bark(s, 'far')
    if (s.tr.done === 'full') { s.done = true; bark(s, 'unified'); return ['crowd-roar'] }
    if (s.t >= 50) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up' || !s.press) return []
    const dx = i.p.x - s.press.p.x; s.press = null
    if (Math.abs(dx) > 0.12) { switchSection(s.tr, dx > 0 ? 1 : -1); return ['page'] }
    const r = keepBeat(s.tr); return r === 'hit' ? ['clap'] : r === 'miss' ? ['bounce'] : []
  },
  // the tap way: Melamed's arm comes down for you: the tap lands on the drum, facing the row furthest off
  tap: s => {
    if (s.done) return []
    const worst = s.tr.sections.map((x, k) => ({k, c: x.coh})).sort((a, b) => a.c - b.c)[0]!.k
    while (s.tr.target !== worst) switchSection(s.tr, 1)
    const ph = beatPhase(s.tr), P = 60 / s.tr.bpm; s.tr.t += (ph < 0.5 ? -ph : 1 - ph) * P
    return keepBeat(s.tr) === 'hit' ? ['clap'] : []
  },
  result: (s): ActResult => ({grade: s.tr.done === 'full' ? 'clean' : 'part', flags: {'script:F15:drum': s.tr.done === 'full' ? 'unified' : 'loose'}, keep: null}),
  limit: () => 50,
  tier: s => (s.tr.done === 'full' ? 'clean' : unity(s.tr) > 0.6 ? 'scrappy' : 'missed'),
  words: s => words('drum-tempo', s.tr.free ? 'listen' : 'beat'),
  meter: s => unity(s.tr),
})

/* ─────────── GUARANTEE ─────────── */
export type Guarantee = ExtraState & {act: 'guarantee-sign'; ink: number; err: number; n: number; last: Pt | null; out: 'signed' | 'declined' | null; press: Press}
export const SIGN = {y: 0.62, x0: 0.18, x1: 0.82, need: 0.6, limitS: 30} as const
/** the line his name follows: a gentle wave along the signature line */
export const signY = (x: number) => SIGN.y + Math.sin((x - SIGN.x0) * 18) * 0.02
registerAct<Guarantee>({
  id: 'guarantee-sign', px: PORTRAIT,
  start: () => ({extra: true, act: 'guarantee-sign', t: 0, done: false, ink: 0, err: 0, n: 0, last: null, out: null, press: null}),
  step: (s, dt) => { s.t += dt; if (s.t >= SIGN.limitS && !s.done) { s.out = s.ink > 0 ? 'signed' : 'declined'; s.done = true } return [] },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.last = i.p; s.press = {p: i.p, at: s.t}; return [] }
    if (i.k === 'move' && s.last) {
      const d = dist(i.p, s.last); s.last = i.p
      if (i.p.x >= SIGN.x0 && i.p.x <= SIGN.x1) { s.ink += d; s.err += Math.abs(i.p.y - signY(i.p.x)) * d; s.n++ }
      // ONE-SHOT: the name is in ink once it reaches the end of the line
      if (s.ink >= SIGN.need) { s.out = 'signed'; s.done = true; bark(s, 'signed'); return ['keep'] }
      return []
    }
    if (i.k === 'up') { const pr = s.press; s.press = null; s.last = null; if (pr && s.ink < 0.05 && i.p.y - pr.p.y > 0.2) { s.out = 'declined'; s.done = true; bark(s, 'declined'); return ['door'] } }
    return []
  },
  tap: s => { if (s.done) return []; s.ink += 0.15; if (s.ink >= SIGN.need) { s.out = 'signed'; s.done = true; return ['keep'] } return ['tick'] },
  result: (s): ActResult => ({grade: s.out === 'signed' && s.err / Math.max(0.01, s.ink) < 0.03 ? 'clean' : 'part', flags: {'script:F21:guarantee': s.out ?? 'declined'}, keep: null}),
  limit: () => SIGN.limitS,
  tier: s => (s.out === 'signed' ? (s.err / Math.max(0.01, s.ink) < 0.03 ? 'clean' : 'scrappy') : 'scrappy'),
  words: s => words('guarantee-sign', s.ink > 0 ? 'ink' : 'pen'),
  meter: s => s.ink / SIGN.need,
})

/* ─────────── CREST AND KIT ─────────── */
export type CrestId = 'wheel' | 'star' | 'hands'
export type Crest = ExtraState & {act: 'crest-kit'; phase: 'crest' | 'radio' | 'rack'; pt: number; crest: CrestId | null; held: CrestId | null; at: Pt | null; hushed: boolean | null; picked: boolean[]}
export const CREST = {sketches: ['wheel', 'star', 'hands'] as const, shirt: {x: 0.5, y: 0.35}, radioS: 4, rack: 24, need: 16, limitS: 60} as const
export const sketchHome = (k: number): Pt => ({x: 0.2 + k * 0.3, y: 0.8})
export const rackAt = (k: number): Pt => ({x: 0.14 + (k % 6) * 0.145, y: 0.25 + Math.floor(k / 6) * 0.16})
registerAct<Crest>({
  id: 'crest-kit', px: PORTRAIT,
  start: () => ({extra: true, act: 'crest-kit', t: 0, done: false, phase: 'crest', pt: 0, crest: null, held: null, at: null, hushed: null, picked: Array.from({length: CREST.rack}, () => false)}),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    // the registration leaks on the local radio: hush it in time, or it runs
    if (s.phase === 'radio' && s.pt >= CREST.radioS) { s.hushed = false; s.phase = 'rack'; s.pt = 0; bark(s, 'leaked'); return ['static'] }
    if (s.t >= CREST.limitS) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'crest') {
      if (i.k === 'down') { const k = CREST.sketches.findIndex((_, n) => dist(sketchHome(n), i.p) < 0.12); s.held = k >= 0 ? CREST.sketches[k]! : null; s.at = i.p; return s.held ? ['page'] : [] }
      if (i.k === 'move' && s.held) { s.at = i.p; return [] }
      if (i.k === 'up' && s.held) { const h = s.held; s.held = null; if (dist(i.p, CREST.shirt) < 0.18) { s.crest = h; s.phase = 'radio'; s.pt = 0; bark(s, h); return ['sticker'] } return ['bounce'] }
      return []
    }
    if (s.phase === 'radio') { if (i.k === 'up') { s.hushed = true; s.phase = 'rack'; s.pt = 0; bark(s, 'hushed'); return ['tick'] } return [] }
    if (i.k !== 'up') return []
    const k = Array.from({length: CREST.rack}, (_, n) => n).find(n => dist(rackAt(n), i.p) < 0.06)
    if (k === undefined) return []
    s.picked[k] = !s.picked[k]
    if (s.picked.filter(Boolean).length === CREST.need) { s.done = true; bark(s, 'sixteen'); return ['keep'] }
    return ['page']
  },
  tap: s => {
    if (s.done) return []
    if (s.phase === 'crest') { s.crest = 'wheel'; s.phase = 'radio'; s.pt = 0; return ['sticker'] }
    if (s.phase === 'radio') { s.hushed = true; s.phase = 'rack'; s.pt = 0; return ['tick'] }
    const k = s.picked.findIndex(p => !p); s.picked[k] = true
    if (s.picked.filter(Boolean).length >= CREST.need) { s.done = true; return ['keep'] }
    return ['page']
  },
  result: (s): ActResult => ({grade: s.picked.filter(Boolean).length === CREST.need && s.hushed ? 'clean' : 'part', flags: {'script:F22:crest': s.crest ?? 'none', 'script:F22:leak': s.hushed ? 'hushed' : 'ran', 'script:F22:kit': s.picked.filter(Boolean).length}, keep: null}),
  limit: () => CREST.limitS,
  tier: s => (!s.crest ? 'missed' : s.picked.filter(Boolean).length === CREST.need && s.hushed ? 'clean' : 'scrappy'),
  words: s => words('crest-kit', s.phase),
  meter: s => (s.phase === 'rack' ? s.picked.filter(Boolean).length / CREST.need : s.phase === 'radio' ? 1 - s.pt / CREST.radioS : 0),
})

/* ─────────── LOST CHILD ─────────── */
export type Spot = 'stall' | 'gate' | 'steps' | 'toilets'
export type Lost = ExtraState & {act: 'lost-child'; truth: Spot; a: [Spot, Spot]; b: [Spot, Spot]; pick: Spot | null; read: number}
export const SPOTS: readonly Spot[] = ['stall', 'gate', 'steps', 'toilets']
export const LOST = {at: {stall: {x: 0.25, y: 0.3}, gate: {x: 0.75, y: 0.3}, steps: {x: 0.25, y: 0.62}, toilets: {x: 0.75, y: 0.62}} as Record<Spot, Pt>, limitS: 40} as const
registerAct<Lost>({
  id: 'lost-child', px: PORTRAIT,
  start: o => {
    const r = seeded(o.seed), truth = SPOTS[Math.floor(r() * 4)]!, others = SPOTS.filter(x => x !== truth)
    // each sighting names two places; only the true one is in both
    const x = others[Math.floor(r() * 3)]!, y = others.filter(q => q !== x)[Math.floor(r() * 2)]!
    return {extra: true, act: 'lost-child', t: 0, done: false, truth, a: r() < 0.5 ? [truth, x] : [x, truth], b: r() < 0.5 ? [truth, y] : [y, truth], pick: null, read: 0}
  },
  step: (s, dt) => { s.t += dt; if (s.t >= LOST.limitS && !s.done) s.done = true; return [] },
  input: (s, i) => {
    if (s.done || i.k !== 'up') return []
    if (i.p.y > 0.8) { s.read++; bark(s, s.read % 2 ? 'vendor' : 'friend'); return ['page'] }
    const k = SPOTS.find(q => dist(LOST.at[q], i.p) < 0.14)
    if (!k) return []
    // ONE-SHOT: you go where you go
    s.pick = k; s.done = true; bark(s, k === s.truth ? 'found' : 'wrong')
    return k === s.truth ? ['keep'] : ['gauge-down']
  },
  tap: s => { if (s.done) return []; s.pick = s.truth; s.done = true; return ['keep'] },
  result: (s): ActResult => ({grade: s.pick === s.truth ? 'clean' : 'part', flags: {'script:JOB:child': s.pick === s.truth ? 'reunited' : s.pick ? 'late' : 'colleague'}, keep: null}),
  limit: () => LOST.limitS,
  tier: s => (s.pick === s.truth ? 'clean' : s.pick ? 'scrappy' : 'missed'),
  words: () => words('lost-child', 'compare'),
  meter: s => (s.pick ? 1 : Math.min(1, s.read / 2) * 0.5),
})

/* ─────────── LEAFLET LEDGER ─────────── */
export type Objection = {answered: boolean; to: 'answered' | 'open' | null}
export type Ledger = ExtraState & {act: 'leaflet-ledger'; phase: 'hand' | 'log' | 'confirm'; pt: number; passers: number[]; given: number; obs: Objection[]; ob: number; confirmed: boolean; press: Press}
export const LEDGER = {leaflets: 6, handS: 16, limitS: 60} as const
registerAct<Ledger>({
  id: 'leaflet-ledger', px: PORTRAIT,
  start: o => { const r = seeded(o.seed); return {extra: true, act: 'leaflet-ledger', t: 0, done: false, phase: 'hand', pt: 0, passers: Array.from({length: 10}, (_, k) => -0.2 - k * 0.22 - r() * 0.1), given: 0, obs: Array.from({length: 4}, () => ({answered: r() < 0.5, to: null})), ob: 0, confirmed: false, press: null} },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    if (s.phase === 'hand') { s.passers = s.passers.map(x => x + dt * 0.14); if (s.given >= LEDGER.leaflets || s.pt >= LEDGER.handS) { s.phase = 'log'; s.pt = 0; bark(s, 'objections'); return ['page'] } }
    if (s.t >= LEDGER.limitS) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'hand') {
      if (i.k !== 'up') return []
      const k = s.passers.findIndex(x => Math.abs(x - i.p.x) < 0.08 && x > 0 && x < 1 && Math.abs(i.p.y - 0.5) < 0.15)
      if (k < 0) return []
      s.passers[k] = 2; s.given++; if (s.given === 3) bark(s, 'taking')
      return ['page']
    }
    if (s.phase === 'log') {
      if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
      if (i.k !== 'up' || !s.press) return []
      const dx = i.p.x - s.press.p.x; s.press = null
      if (Math.abs(dx) < 0.12) return []
      const o = s.obs[s.ob]!; o.to = dx < 0 ? 'answered' : 'open'
      if (o.to === 'answered' && !o.answered) bark(s, 'not-yet')
      s.ob++; if (s.ob >= s.obs.length) { s.phase = 'confirm'; s.pt = 0 }
      return ['page']
    }
    if (i.k === 'up') { s.confirmed = true; s.done = true; bark(s, 'tomorrow'); return ['keep'] }
    return []
  },
  tap: s => {
    if (s.done) return []
    if (s.phase === 'hand') { s.given++; if (s.given >= LEDGER.leaflets) { s.phase = 'log'; s.pt = 0 } return ['page'] }
    if (s.phase === 'log') { const o = s.obs[s.ob]!; o.to = o.answered ? 'answered' : 'open'; s.ob++; if (s.ob >= s.obs.length) { s.phase = 'confirm'; s.pt = 0 } return ['page'] }
    s.confirmed = true; s.done = true; return ['keep']
  },
  result: (s): ActResult => { const honest = s.obs.every(o => o.to === null || (o.to === 'answered') === o.answered); return {grade: honest && s.confirmed && s.given >= LEDGER.leaflets ? 'clean' : 'part', flags: {'script:ARC:ledger': honest ? 'kept' : 'smoothed', 'script:ARC:leaflets': s.given, 'script:ARC:shift': s.confirmed}, keep: null} },
  limit: () => LEDGER.limitS,
  tier: s => { const honest = s.obs.every(o => o.to === null || (o.to === 'answered') === o.answered); return honest && s.confirmed ? 'clean' : s.confirmed ? 'scrappy' : 'missed' },
  words: s => words('leaflet-ledger', s.phase),
  meter: s => (s.phase === 'hand' ? s.given / LEDGER.leaflets : s.phase === 'log' ? s.ob / s.obs.length : 1),
})

/* ─────────── COMBO TWO ─────────── */
export type Move = 'pass' | 'one-two' | 'shot'
export type Combo = ExtraState & {act: 'combo-two'; k: number; at: number[]; hits: Move[]; miss: boolean; press: Press}
export const COMBO = {moves: ['pass', 'one-two', 'shot'] as const, dir: {pass: 'L', 'one-two': 'U', shot: 'R'} as const, first: 2, gap: 1.6, win: 0.45, limitS: 20} as const
const want = (k: number) => COMBO.dir[COMBO.moves[k]!]
registerAct<Combo>({
  id: 'combo-two', px: PORTRAIT,
  start: () => ({extra: true, act: 'combo-two', t: 0, done: false, k: 0, at: COMBO.moves.map((_, k) => COMBO.first + k * COMBO.gap), hits: [], miss: false, press: null}),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    // ONE-SHOT: a move missed in its window ends the combination
    if (s.k < 3 && s.t > s.at[s.k]! + COMBO.win) { s.miss = true; s.done = true; bark(s, 'broke'); return ['gauge-down'] }
    if (s.t >= COMBO.limitS) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up' || !s.press) return []
    const dx = i.p.x - s.press.p.x, dy = i.p.y - s.press.p.y; s.press = null
    if (Math.hypot(dx, dy) < 0.08) return []
    const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : dy < 0 ? 'U' : 'D'
    if (Math.abs(s.t - s.at[s.k]!) > COMBO.win || d !== want(s.k)) { s.miss = true; s.done = true; bark(s, 'broke'); return ['gauge-down'] }
    s.hits.push(COMBO.moves[s.k]!); s.k++
    if (s.k >= 3) { s.done = true; bark(s, 'goal'); return ['crowd-roar', 'keep'] }
    bark(s, COMBO.moves[s.k - 1]!); return ['kick']
  },
  tap: s => { if (s.done || s.k >= 3) return []; s.t = Math.max(s.t, s.at[s.k]!); s.hits.push(COMBO.moves[s.k]!); s.k++; if (s.k >= 3) { s.done = true; return ['keep'] } return ['kick'] },
  result: (s): ActResult => ({grade: s.k >= 3 ? 'clean' : 'part', flags: {'script:ARC:tournament': s.k >= 3 ? 'won' : 'lost'}, keep: s.k >= 3 ? 'tournament-shirt' : null}),
  limit: () => COMBO.limitS,
  tier: s => (s.k >= 3 ? 'clean' : s.k >= 2 ? 'scrappy' : 'missed'),
  words: s => words('combo-two', s.k < 3 ? COMBO.moves[s.k]! : 'shot'),
  meter: s => s.k / 3,
})

/* ─────────── EXHIBITION ─────────── */
export type Piece = {k: string; gifted: boolean; slot: number | null; p: Pt; home: Pt}
export type Exhibit = ExtraState & {act: 'exhibition'; items: Piece[]; held: number | null}
export const EXHIBIT = {kinds: ['shirt', 'scarf', 'ticket', 'badge', 'photo'] as const, slots: 5, limitS: 45} as const
export const slotAt = (k: number): Pt => ({x: k < 3 ? 0.18 + k * 0.32 : 0.34 + (k - 3) * 0.32, y: k < 3 ? 0.21 : 0.49})
registerAct<Exhibit>({
  id: 'exhibition', px: PORTRAIT,
  start: o => { const r = seeded(o.seed), g1 = Math.floor(r() * 5), g2 = (g1 + 2) % 5; return {extra: true, act: 'exhibition', t: 0, done: false, held: null, items: EXHIBIT.kinds.map((k, n) => { const home = {x: 0.12 + n * 0.19, y: 0.82}; return {k, gifted: n === g1 || n === g2, slot: null, p: {...home}, home} })} },
  step: (s, dt) => { s.t += dt; if (s.t >= EXHIBIT.limitS && !s.done) s.done = true; return [] },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const k = s.items.findIndex(q => q.slot === null && dist(q.p, i.p) < 0.09); s.held = k >= 0 ? k : null; return s.held !== null ? ['page'] : [] }
    if (i.k === 'move' && s.held !== null) { s.items[s.held]!.p = {...i.p}; return [] }
    if (i.k === 'up' && s.held !== null) {
      const q = s.items[s.held]!; s.held = null
      const taken = new Set(s.items.map(x => x.slot)), k = Array.from({length: EXHIBIT.slots}, (_, n) => n).find(n => !taken.has(n) && dist(slotAt(n), i.p) < 0.16)
      if (k === undefined) { q.p = {...q.home}; return ['bounce'] }
      // ONE-SHOT: in the case it stays
      q.slot = k; q.p = slotAt(k); bark(s, q.gifted ? 'gifted' : 'owned')
      if (s.items.every(x => x.slot !== null)) { s.done = true; return ['keep'] }
      return ['sticker']
    }
    return []
  },
  tap: s => { if (s.done) return []; const q = s.items.find(x => x.slot === null); if (!q) return []; const taken = new Set(s.items.map(x => x.slot)), k = Array.from({length: EXHIBIT.slots}, (_, n) => n).find(n => !taken.has(n))!; q.slot = k; q.p = slotAt(k); if (s.items.every(x => x.slot !== null)) { s.done = true; return ['keep'] } return ['sticker'] },
  result: (s): ActResult => ({grade: s.items.every(x => x.slot !== null) ? 'clean' : 'part', flags: {'script:ARC:exhibit': s.items.every(x => x.slot !== null) ? 'curated' : 'half', 'script:ARC:gifted-shown': s.items.filter(x => x.gifted && x.slot !== null).length}, keep: null}),
  limit: () => EXHIBIT.limitS,
  tier: s => (s.items.every(x => x.slot !== null) ? 'clean' : s.items.some(x => x.slot !== null) ? 'scrappy' : 'missed'),
  words: s => words('exhibition', s.held !== null ? 'place' : 'pick'),
  meter: s => s.items.filter(x => x.slot !== null).length / EXHIBIT.slots,
})
