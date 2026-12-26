/**
 * LIFE · the hood — THE BIBLE'S OWN MINI-GAMES (GOLD file 06, round 14.12.2026): the multi-stage acts of the 24 authored
 * missions that the game played with a borrowed verb until now. Each is played as the bible writes it, stage by stage,
 * and a stage marked ONE-SHOT takes the first answer and keeps it:
 *
 *   CHALK GOAL (M07 · F05)      a look at the goal as Dad remembers it, then put the scorer, the defender, the keeper and
 *                               the ball back where they were, from memory.
 *   CUP TABLE (M15 · F16)       the same table with cups and a salt shaker; the rival fan shoves a piece across the offside
 *                               line and you put it back; then ONE-SHOT: clink glasses when his comes to the middle, or
 *                               swipe down and pack up.
 *   DUST TRIALS (M08 · F07)     cut at each cone on the beat, time one clean standing tackle (early is a foul), then
 *                               ONE-SHOT: meet the 50/50 ball on the line and sign the card before the intake closes.
 *   PLATFORM RUN (M10 · F10/11) drag a line through the commuters to the bus door before it pulls out; missed it: the only
 *                               bus left wears the rival's crest (swipe up and hop on, or wait); waited: three seats in a
 *                               cab, five fans, one of them a kid with no money; seat three and put the fare on the dash.
 *   CONCOURSE WALK (M24 · F31)  the same crowd, abroad, with Dad: reach the terrace steps together, never a body apart.
 *   CRATE SHIFT (M12 · F13)     sort the crates to their pallets on the foreman's beat (a hurried swipe breaks glass), then
 *                               he counts the notes into the open palm. (What becomes of them: `kit-detective`, wages.)
 *   TOUCHLINE MIC (M16 · F17)   keep the mic in the producer's cue while the crowd shoves; then spot the number on the sub
 *                               board, call it live, and pull the mic back before the twenty seconds are up. ONE-SHOT.
 *   DAD'S PACE (M22 · F27)      step when his foot lands, not before, not after; then take the phone out and call a ride.
 *   CUFF ROLL (M03 · F03)       the family shirt's sleeves to your knees: three even rolls on each cuff before kick-off.
 *   KEEPSAKE GIVE (M13 · F14)   the scene's one thing to the person in the room: hold it in that hand until it is theirs.
 *   ENCORE BEAT (M21 · F26)     press on the count and let go on the count: the band's last song, note for note.
 *
 * Same bar as every act: the real verb on touch, a TAP way that needs no timing, a meter, a hint per stage, a result the
 * story keeps. Pure and seeded; each registers itself (`registry.ts`). Coordinates 0..1 across the card. Flags are the
 * chapter's own (`script:Fnn:*`); a card's replay is filed under the card by `act-owner.ts`.
 */
import type {ActCue, ActResult, Pt} from './acts'
import {bark, registerAct, type ExtraState} from './registry'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
/** the bible's acts are played in portrait, filling a phone like the close-up scenes */
const PORTRAIT = {w: 720, h: 900} as const
const words = (id: string, phase: string) => ({goal: `story.act.${id}.goal.${phase}`, hint: `story.act.${id}.hint.${phase}`})
/** a swipe: where the finger went down, and when (s.t) */
type Press = {p: Pt; at: number} | null
const swipeOf = (pr: Press, p: Pt) => (pr ? {dx: p.x - pr.p.x, dy: p.y - pr.p.y, len: dist(p, pr.p)} : null)

/* ─────────── CHALK GOAL / CUP TABLE · the goal rebuilt on a table, from memory ─────────── */
export type PieceKind = 'scorer' | 'defender' | 'keeper' | 'ball'
export type Piece = {k: PieceKind; home: Pt; p: Pt; tray: Pt; set: boolean}
export type Rebuild = ExtraState & {act: 'chalk-goal' | 'cup-table'; lv: number; phase: 'look' | 'place' | 'toast'; pieces: Piece[]; held: number | null; shoves: number; nextShove: number; shovedAt: number; pt: number; glass: number; clink: 'clinked' | 'walked' | null; press: Press; err: number}
export const REBUILD = {lookS: 2.8, limitS: 40, cupLimitS: 52, ok: 0.08, shoveEvery: 4.2, shoveBy: 0.16, toastS: 8, clinkWin: 0.09, grab: 0.09} as const
const KINDS: PieceKind[] = ['scorer', 'defender', 'keeper', 'ball']
function rebuild(id: 'chalk-goal' | 'cup-table', seed: number, lv: number): Rebuild {
  const r = seeded(seed)
  // the keeper on his line, the defender between, the scorer and the ball where the shot was struck
  const homes: Record<PieceKind, Pt> = {
    keeper: {x: 0.35 + r() * 0.3, y: 0.24}, defender: {x: 0.22 + r() * 0.56, y: 0.42 + r() * 0.08},
    scorer: {x: 0.2 + r() * 0.6, y: 0.6 + r() * 0.1}, ball: {x: 0, y: 0},
  }
  homes.ball = {x: clamp(homes.scorer.x + (r() - 0.5) * 0.12, 0.15, 0.85), y: homes.scorer.y - 0.07}
  const pieces = KINDS.map((k, i) => { const tray = {x: 0.2 + i * 0.2, y: 0.9}; return {k, home: homes[k], p: {...tray}, tray, set: false} })
  return {extra: true, act: id, t: 0, done: false, lv, phase: 'look', pieces, held: null, shoves: 0, nextShove: REBUILD.shoveEvery, shovedAt: -9, pt: 0, glass: 0, clink: null, press: null, err: 0}
}
const rebuildErr = (s: Rebuild) => s.pieces.reduce((a, q) => a + dist(q.p, q.home), 0) / s.pieces.length
const allSet = (s: Rebuild) => s.pieces.every(q => q.set)
/** the rival's shoves this table has in it (a sharper life argues longer) */
const shovesOf = (s: Rebuild) => (s.act === 'cup-table' ? 2 + Math.min(1, s.lv) : 0)
function rebuildSettle(s: Rebuild): ActCue[] {
  if (!allSet(s) || s.held !== null) return []
  if (s.shoves < shovesOf(s)) return []
  s.err = rebuildErr(s)
  if (s.act === 'cup-table') { s.phase = 'toast'; s.pt = 0; bark(s, 'bar'); return ['reveal'] }
  s.done = true; return ['keep']
}
function placeAt(s: Rebuild, i: number, p: Pt): ActCue[] {
  const q = s.pieces[i]!
  q.p = {x: clamp(p.x, 0.06, 0.94), y: clamp(p.y, 0.14, 0.8)}; q.set = true
  bark(s, dist(q.p, q.home) <= REBUILD.ok ? 'spot-on' : dist(q.p, q.home) <= REBUILD.ok * 2.5 ? 'near' : 'nah')
  return ['sticker', ...rebuildSettle(s)]
}
function rebuildDef(id: 'chalk-goal' | 'cup-table') {
  registerAct<Rebuild>({
    id, px: PORTRAIT, start: o => rebuild(id, o.seed, o.level ?? 0),
    step: (s, dt) => {
      if (s.done) return []
      s.t += dt; s.pt += dt
      const ev: ActCue[] = []
      if (s.phase === 'look' && s.pt >= REBUILD.lookS) { s.phase = 'place'; s.pt = 0; ev.push('page') }
      // the rival fan leans over and shoves a piece across the line (only a piece you have set down)
      if (s.phase === 'place' && s.shoves < shovesOf(s) && s.pt >= s.nextShove) {
        const set = s.pieces.map((q, i) => ({q, i})).filter(x => x.q.set && x.i !== s.held)
        if (set.length) { const {q} = set[(s.shoves * 3 + 1) % set.length]!; q.p = {x: clamp(q.p.x + (q.p.x < 0.5 ? REBUILD.shoveBy : -REBUILD.shoveBy), 0.06, 0.94), y: q.p.y}; q.set = false; s.shoves++; s.shovedAt = s.t; bark(s, 'shove'); ev.push('bounce') }
        s.nextShove = s.pt + REBUILD.shoveEvery
      }
      if (s.phase === 'toast') {
        // his glass slides across the table and back; the middle is where they meet
        s.glass = Math.sin(s.pt * 1.7) * 0.42
        if (s.pt >= REBUILD.toastS && !s.clink) { s.clink = 'walked'; s.done = true; ev.push('door') }
      }
      const lim = id === 'cup-table' ? REBUILD.cupLimitS : REBUILD.limitS
      if (s.t >= lim && !s.done) { s.err = rebuildErr(s); if (s.phase === 'toast' && !s.clink) s.clink = 'walked'; s.done = true }
      return ev
    },
    input: (s, i) => {
      if (s.done || s.phase === 'look') return []
      if (s.phase === 'toast') {
        if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
        if (i.k !== 'up') return []
        const sw = swipeOf(s.press, i.p); s.press = null
        if (s.clink) return []
        // ONE-SHOT: a swipe down packs up; a touch anywhere else is the clink, good or bad
        if (sw && sw.dy > 0.15) { s.clink = 'walked'; s.done = true; return ['door'] }
        s.clink = Math.abs(s.glass) <= REBUILD.clinkWin ? 'clinked' : 'walked'; s.done = true
        return s.clink === 'clinked' ? ['coins', 'keep'] : ['gauge-down']
      }
      if (i.k === 'down') { let best = -1, d: number = REBUILD.grab; s.pieces.forEach((q, k) => { const e = dist(q.p, i.p); if (e < d) { d = e; best = k } }); s.held = best >= 0 ? best : null; if (s.held !== null) s.pieces[s.held]!.set = false; return s.held !== null ? ['page'] : [] }
      if (i.k === 'move' && s.held !== null) { s.pieces[s.held]!.p = {...i.p}; return [] }
      if (i.k === 'up' && s.held !== null) { const k = s.held; s.held = null; return placeAt(s, k, i.p) }
      return []
    },
    // the tap way: Dad's finger puts the next piece where he remembers it (near enough, never exact)
    tap: s => {
      if (s.done) return []
      if (s.phase === 'look') { s.phase = 'place'; s.pt = 0; return ['page'] }
      if (s.phase === 'toast') { s.clink = 'clinked'; s.done = true; return ['coins', 'keep'] }
      const k = s.pieces.findIndex(q => !q.set)
      if (k < 0) { s.shoves = shovesOf(s); return rebuildSettle(s) }
      const q = s.pieces[k]!
      return placeAt(s, k, {x: q.home.x + 0.03, y: q.home.y + 0.02})
    },
    result: (s): ActResult => {
      const err = s.err || rebuildErr(s), drawn = err <= REBUILD.ok * 1.5 && allSet(s)
      if (id === 'chalk-goal') return {grade: err <= REBUILD.ok ? 'clean' : 'part', flags: {'script:F05:chalk': drawn ? 'true' : 'rough'}, keep: null}
      return {grade: s.clink === 'clinked' && drawn ? 'clean' : 'part', flags: {'script:F16:toast': s.clink ?? 'walked', 'script:F16:table': drawn ? 'settled' : 'disputed'}, keep: null}
    },
    limit: () => (id === 'cup-table' ? REBUILD.cupLimitS : REBUILD.limitS),
    tier: s => { const err = s.err || rebuildErr(s); return !allSet(s) && s.phase !== 'toast' ? 'missed' : err <= REBUILD.ok && (id === 'chalk-goal' || s.clink === 'clinked') ? 'clean' : 'scrappy' },
    words: s => words(id, s.phase === 'place' && s.t - s.shovedAt < 2.2 ? 'shoved' : s.phase),
    meter: s => (s.phase === 'toast' ? 1 - Math.min(1, Math.abs(s.glass) / 0.42) : s.pieces.filter(q => q.set).length / s.pieces.length),
  })
}
rebuildDef('chalk-goal')
rebuildDef('cup-table')

/* ─────────── DUST TRIALS · cones on the beat, a clean tackle, the 50/50 and the card ─────────── */
export type Trials = ExtraState & {act: 'dust-trials'; lv: number; phase: 'cones' | 'tackle' | 'fifty' | 'sign'; pt: number; sides: ('L' | 'R')[]; cone: number; cut: number; clipped: number; loose: number[]; fouls: number; tackled: boolean; fifty: 'won' | 'lost' | null; ink: number; signed: boolean; press: Press; lastPen: Pt | null}
export const TRIALS = {firstCone: 1.1, coneEvery: 1.05, cones: 6, win: 0.3, tackleS: 10, looseS: 0.45, fiftyRoll: 2.3, fiftyWin: [0.46, 0.58] as const, signS: 6, signLen: 0.55, limitS: 48} as const
export const coneAt = (k: number) => TRIALS.firstCone + k * TRIALS.coneEvery
/** where the rolling ball is in the 50/50 (0 top … 1 bottom) */
export const fiftyY = (pt: number) => 0.18 + 0.66 * Math.min(1, pt / TRIALS.fiftyRoll)
export const trialsLoose = (s: Trials) => s.loose.some(a => s.pt >= a && s.pt <= a + TRIALS.looseS - 0.06 * s.lv)
function trialsNext(s: Trials, to: Trials['phase']): ActCue[] { s.phase = to; s.pt = 0; s.press = null; return ['whistle'] }
function trialsCut(s: Trials, side: 'L' | 'R' | null): ActCue[] {
  if (s.cone >= TRIALS.cones) return []
  const dt = s.pt - coneAt(s.cone)
  if (Math.abs(dt) > TRIALS.win - 0.05 * s.lv) return []
  const ok = side === null || side === s.sides[s.cone]
  if (ok) s.cut++; else s.clipped++
  bark(s, ok ? (s.cut >= 3 && s.clipped === 0 ? 'flying' : 'cut') : 'clip')
  s.cone++
  const ev: ActCue[] = [ok ? 'kick' : 'gauge-down']
  if (s.cone >= TRIALS.cones) ev.push(...trialsNext(s, 'tackle'))
  return ev
}
function trialsTackle(s: Trials): ActCue[] {
  if (trialsLoose(s)) { s.tackled = true; bark(s, 'tackle'); return ['kick', ...trialsNext(s, 'fifty')] }
  s.fouls++; bark(s, 'foul')
  return s.fouls >= 2 ? ['whistle', ...trialsNext(s, 'fifty')] : ['whistle']
}
function trialsFifty(s: Trials): ActCue[] {
  if (s.fifty) return []
  const y = fiftyY(s.pt)
  s.fifty = y >= TRIALS.fiftyWin[0] && y <= TRIALS.fiftyWin[1] ? 'won' : 'lost'
  bark(s, s.fifty)
  return [s.fifty === 'won' ? 'kick' : 'bounce', ...trialsNext(s, 'sign')]
}
function trialsSign(s: Trials, d: number): ActCue[] {
  s.ink += d
  if (s.ink >= TRIALS.signLen) { s.signed = true; s.done = true; return ['keep'] }
  return []
}
registerAct<Trials>({
  id: 'dust-trials', px: PORTRAIT,
  start: o => {
    const r = seeded(o.seed), lv = o.level ?? 0
    const sides = Array.from({length: TRIALS.cones}, (_, k) => ((k + (r() < 0.5 ? 0 : 1)) % 2 === 0 ? 'L' : 'R') as 'L' | 'R')
    const loose = [1.4 + r() * 0.8, 4.2 + r() * 0.9, 7 + r() * 1.2]
    return {extra: true, act: 'dust-trials', t: 0, done: false, lv, phase: 'cones', pt: 0, sides, cone: 0, cut: 0, clipped: 0, loose, fouls: 0, tackled: false, fifty: null, ink: 0, signed: false, press: null, lastPen: null}
  },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    const ev: ActCue[] = []
    if (s.phase === 'cones' && s.cone < TRIALS.cones && s.pt > coneAt(s.cone) + TRIALS.win) { s.clipped++; s.cone++; ev.push('gauge-down'); if (s.cone >= TRIALS.cones) ev.push(...trialsNext(s, 'tackle')) }
    else if (s.phase === 'tackle' && s.pt >= TRIALS.tackleS) ev.push(...trialsNext(s, 'fifty'))
    else if (s.phase === 'fifty' && s.pt >= TRIALS.fiftyRoll + 0.6 && !s.fifty) { s.fifty = 'lost'; ev.push('bounce', ...trialsNext(s, 'sign')) }
    else if (s.phase === 'sign' && s.pt >= TRIALS.signS - 0.5 * s.lv) { s.done = true; ev.push('door') }
    if (s.t >= TRIALS.limitS && !s.done) s.done = true
    return ev
  },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'sign') {
      if (i.k === 'down') { s.lastPen = i.p; return [] }
      if (i.k === 'move' && s.lastPen) { const d = dist(i.p, s.lastPen); s.lastPen = i.p; return Math.abs(i.p.y - 0.62) < 0.12 ? trialsSign(s, d) : [] }
      s.lastPen = null; return []
    }
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up') return []
    const sw = swipeOf(s.press, i.p); s.press = null
    if (s.phase === 'cones') return trialsCut(s, sw && Math.abs(sw.dx) > 0.06 ? (sw.dx < 0 ? 'L' : 'R') : i.p.x < 0.5 ? 'L' : 'R')
    if (s.phase === 'tackle') return trialsTackle(s)
    return trialsFifty(s)
  },
  // the tap way: the coach's whistle tells the moment; each tap is the right move at the next right time
  tap: s => {
    if (s.done) return []
    if (s.phase === 'cones') { if (s.cone >= TRIALS.cones) return []; s.pt = Math.max(s.pt, coneAt(s.cone)); return trialsCut(s, null) }
    if (s.phase === 'tackle') { s.pt = Math.max(s.pt, s.loose.find(a => a + TRIALS.looseS > s.pt) ?? s.pt); if (!trialsLoose(s)) return trialsNext(s, 'fifty'); return trialsTackle(s) }
    if (s.phase === 'fifty') { s.pt = Math.max(s.pt, TRIALS.fiftyRoll * (TRIALS.fiftyWin[0] + 0.03 - 0.18) / 0.66); return trialsFifty(s) }
    return trialsSign(s, 0.2)
  },
  result: s => ({grade: s.signed && s.fifty === 'won' && s.fouls === 0 && s.cut >= 5 ? 'clean' : 'part', flags: {'script:F07:trial': s.signed ? 'signed' : 'late', 'script:F07:ball': s.fifty ?? 'lost', 'script:F07:fouls': s.fouls}, keep: null}),
  limit: () => TRIALS.limitS,
  tier: s => (!s.signed ? 'missed' : s.fifty === 'won' && s.fouls === 0 && s.cut >= 5 ? 'clean' : 'scrappy'),
  words: s => words('dust-trials', s.phase),
  meter: s => (s.phase === 'cones' ? s.cone / TRIALS.cones : s.phase === 'tackle' ? s.pt / TRIALS.tackleS : s.phase === 'fifty' ? fiftyY(s.pt) : s.ink / TRIALS.signLen),
})

/* ─────────── PLATFORM RUN / CONCOURSE WALK · a line through the crowd ─────────── */
export type Walker = {y: number; x: number; v: number; w: number}
export type Fan = {p: Pt; home: Pt; kid: boolean; seat: number | null}
export type Run = ExtraState & {act: 'platform-run' | 'concourse-walk'; lv: number; phase: 'flow' | 'rival' | 'cab'; pt: number; hero: Pt; dad: Pt; aim: Pt | null; crowd: Walker[]; bumps: number; apart: number; way: 'our-bus' | 'rival-bus' | 'cab' | 'stranded' | 'together' | 'apart' | null; fans: Fan[]; coins: Pt[]; paid: number; held: {k: 'fan' | 'coin'; i: number} | null; press: Press}
export const RUN = {busS: 11, walkS: 15, rivalS: 8, cabS: 14, speed: 0.42, bump: 0.065, door: {x: 0.5, y: 0.1}, seats: [{x: 0.3, y: 0.24}, {x: 0.5, y: 0.24}, {x: 0.7, y: 0.24}] as const, dash: {x: 0.5, y: 0.42}, near: 0.09, dadGap: 0.2, limitS: 40} as const
function runStart(id: Run['act'], seed: number, lv: number): Run {
  const r = seeded(seed)
  const crowd = Array.from({length: 6 + lv}, (_, k) => ({y: 0.24 + k * (0.5 / (6 + lv)), x: r(), v: (0.18 + r() * 0.22) * (k % 2 ? 1 : -1), w: 0.05 + r() * 0.05}))
  const kid = 1 + Math.floor(r() * 3)
  const fans = Array.from({length: 5}, (_, k) => { const home = {x: 0.12 + k * 0.19, y: 0.82}; return {p: {...home}, home, kid: k === kid, seat: null} })
  const coins = Array.from({length: 3}, (_, k) => ({x: 0.08 + k * 0.06, y: 0.62}))
  return {extra: true, act: id, t: 0, done: false, lv, phase: 'flow', pt: 0, hero: {x: 0.5, y: 0.9}, dad: {x: 0.5, y: 0.95}, aim: null, crowd, bumps: 0, apart: 0, way: null, fans, coins, paid: 0, held: null, press: null}
}
const atDoor = (s: Run) => s.hero.y < RUN.door.y + 0.06 && Math.abs(s.hero.x - RUN.door.x) < 0.14
function runEnd(s: Run, way: NonNullable<Run['way']>): ActCue[] { s.way = way; s.done = true; return way === 'stranded' || way === 'apart' ? ['gauge-down'] : ['bus', 'keep'] }
function cabCheck(s: Run): ActCue[] { const seated = s.fans.filter(f => f.seat !== null).length; return seated >= 3 && s.paid >= 3 ? runEnd(s, 'cab') : [] }
function runMove(s: Run, to: Pt, dt: number) { const d = dist(to, s.hero), k = Math.min(1, (RUN.speed * dt) / Math.max(0.0001, d)); s.hero = {x: s.hero.x + (to.x - s.hero.x) * k, y: s.hero.y + (to.y - s.hero.y) * k} }
function runDef(id: Run['act']) {
  const walk = id === 'concourse-walk'
  registerAct<Run>({
    id, px: PORTRAIT, start: o => runStart(id, o.seed, o.level ?? 0),
    step: (s, dt) => {
      if (s.done) return []
      s.t += dt; s.pt += dt
      const ev: ActCue[] = []
      if (s.phase === 'flow') {
        for (const c of s.crowd) { c.x += c.v * dt; if (c.x < -0.1) c.x = 1.1; if (c.x > 1.1) c.x = -0.1 }
        if (s.aim) runMove(s, s.aim, dt)
        // a body in the way: a bump puts you back a step (abroad, Dad slows with you)
        for (const c of s.crowd) if (Math.abs(c.y - s.hero.y) < 0.035 && Math.abs(c.x - s.hero.x) < c.w + 0.02) { s.hero.y = Math.min(0.92, s.hero.y + RUN.bump); s.bumps++; bark(s, 'bump'); c.x += c.v > 0 ? 0.2 : -0.2; ev.push('bounce') }
        if (walk) { s.dad = {x: s.dad.x + (s.hero.x - s.dad.x) * Math.min(1, dt * 1.6), y: s.dad.y + (s.hero.y + 0.05 - s.dad.y) * Math.min(1, dt * 1.1)}; if (dist(s.dad, s.hero) > RUN.dadGap) { if (s.apart === 0 || s.t - (s.bk?.t ?? 0) > 4) bark(s, 'dad'); s.apart += dt } }
        if (atDoor(s)) ev.push(...(walk ? runEnd(s, s.apart < 2.5 ? 'together' : 'apart') : runEnd(s, 'our-bus')))
        else if (s.pt >= (walk ? RUN.walkS : RUN.busS)) { if (walk) ev.push(...runEnd(s, 'apart')); else { s.phase = 'rival'; s.pt = 0; s.aim = null; bark(s, 'rival'); ev.push('bus') } }
      } else if (s.phase === 'rival' && s.pt >= RUN.rivalS) { s.phase = 'cab'; s.pt = 0; bark(s, 'cab'); ev.push('page') }
      else if (s.phase === 'cab' && s.pt >= RUN.cabS) ev.push(...runEnd(s, s.fans.some(f => f.seat !== null) ? 'cab' : 'stranded'))
      if (s.t >= RUN.limitS && !s.done) ev.push(...runEnd(s, walk ? 'apart' : 'stranded'))
      return ev
    },
    input: (s, i) => {
      if (s.done) return []
      if (s.phase === 'flow') { s.aim = i.k === 'up' ? null : {...i.p}; return [] }
      if (s.phase === 'rival') {
        if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
        if (i.k !== 'up') return []
        const sw = swipeOf(s.press, i.p); s.press = null
        return sw && sw.dy < -0.15 ? runEnd(s, 'rival-bus') : []
      }
      // the cab: drag a fan onto a seat, a coin onto the dashboard
      if (i.k === 'down') {
        const f = s.fans.findIndex(q => q.seat === null && dist(q.p, i.p) < RUN.near), c = s.coins.findIndex(q => dist(q, i.p) < RUN.near * 0.8)
        s.held = f >= 0 ? {k: 'fan', i: f} : c >= 0 ? {k: 'coin', i: c} : null
        return s.held ? ['page'] : []
      }
      if (i.k === 'move' && s.held) { if (s.held.k === 'fan') s.fans[s.held.i]!.p = {...i.p}; else s.coins[s.held.i] = {...i.p}; return [] }
      if (i.k === 'up' && s.held) {
        const h = s.held; s.held = null
        if (h.k === 'fan') {
          const f = s.fans[h.i]!, taken = new Set(s.fans.map(q => q.seat)), seat = RUN.seats.findIndex((p, k) => !taken.has(k) && dist(p, i.p) < RUN.near * 1.3)
          if (seat >= 0) { f.seat = seat; f.p = {...RUN.seats[seat]!}; bark(s, f.kid ? 'kid' : 'in'); return ['door', ...cabCheck(s)] }
          f.p = {...f.home}; return ['bounce']
        }
        if (dist(i.p, RUN.dash) < RUN.near * 1.6) { s.coins.splice(h.i, 1); s.paid++; return ['coins', ...cabCheck(s)] }
        s.coins[h.i] = {x: 0.08 + h.i * 0.06, y: 0.62}; return ['bounce']
      }
      return []
    },
    // the tap way: a step at a time, round the next body; the rival bus is a tap away; a tap seats the next fan and pays
    tap: s => {
      if (s.done) return []
      if (s.phase === 'flow') { s.hero = {x: s.hero.x + (RUN.door.x - s.hero.x) * 0.3, y: Math.max(RUN.door.y, s.hero.y - 0.12)}; if (walk) s.dad = {x: s.hero.x, y: s.hero.y + 0.05}; return atDoor(s) ? (walk ? runEnd(s, s.apart < 2.5 ? 'together' : 'apart') : runEnd(s, 'our-bus')) : ['page'] }
      if (s.phase === 'rival') return runEnd(s, 'rival-bus')
      const f = s.fans.findIndex(q => q.seat === null && !q.kid) >= 0 && s.fans.filter(q => q.seat !== null).length < 2 ? s.fans.findIndex(q => q.seat === null && !q.kid) : s.fans.findIndex(q => q.seat === null && q.kid)
      const taken = new Set(s.fans.map(q => q.seat)), seat = RUN.seats.findIndex((_, k) => !taken.has(k))
      if (f >= 0 && seat >= 0) { s.fans[f]!.seat = seat; s.fans[f]!.p = {...RUN.seats[seat]!} }
      if (s.coins.length) { s.coins.pop(); s.paid++ }
      return ['coins', ...cabCheck(s)]
    },
    result: (s): ActResult => {
      if (walk) return {grade: s.way === 'together' && s.bumps <= 2 ? 'clean' : 'part', flags: {'script:F31:together': s.way === 'together' ? 'side-by-side' : 'apart'}, keep: null}
      const kid = s.fans.some(f => f.kid && f.seat !== null) && s.paid >= 3
      return {grade: s.way === 'our-bus' && s.bumps <= 1 ? 'clean' : 'part', flags: {'script:F10:way': s.way ?? 'stranded', ...(s.way === 'cab' ? {'script:F11:kid': kid ? 'carried' : 'left'} : {})}, keep: null}
    },
    limit: () => RUN.limitS,
    tier: s => (s.way === 'our-bus' || s.way === 'together' ? (s.bumps <= 1 ? 'clean' : 'scrappy') : s.way === 'stranded' || s.way === 'apart' ? 'missed' : 'scrappy'),
    words: s => words(id, s.phase),
    meter: s => (s.phase === 'flow' ? clamp((0.9 - s.hero.y) / (0.9 - RUN.door.y)) : s.phase === 'rival' ? 1 - s.pt / RUN.rivalS : s.fans.filter(f => f.seat !== null).length / 3),
  })
}
runDef('platform-run')
runDef('concourse-walk')

/* ─────────── CRATE SHIFT · crates on the foreman's beat, then he counts the notes into his palm (what he does with them is the kitchen table's: kit-detective, `wages`) ─────────── */
export type Crates = ExtraState & {act: 'crate-shift'; lv: number; phase: 'stack' | 'pay'; pt: number; kinds: ('glass' | 'cans')[]; at: number; stacked: number; wrong: number; dropped: number; late: number; /** the notes in his palm */ paid: number; press: Press}
export const CRATES = {beat: 1.25, n: 9, fast: 2.6, notes: 6, least: 3, noteS: 0.42, breath: 1.3, limitS: 40} as const
export const crateBeat = (s: Crates) => CRATES.beat - 0.1 * s.lv
/** what he is paid: a note less for every crate of glass on the ground */
export const crateWage = (s: Pick<Crates, 'dropped'>): number => Math.max(CRATES.least, CRATES.notes - s.dropped)
function cratesPay(s: Crates): ActCue[] { s.phase = 'pay'; s.pt = 0; bark(s, 'wages'); return ['reveal'] }
/** one more note into his palm; the last one closes the shift */
function cratesNote(s: Crates): ActCue[] {
  if (s.paid >= crateWage(s)) return []
  s.paid++; s.pt = s.paid * CRATES.noteS
  if (s.paid < crateWage(s)) return ['page']
  if (s.dropped) bark(s, 'glass')
  return ['coins', 'keep']
}
function crateSort(s: Crates, side: 'L' | 'R', speed: number): ActCue[] {
  if (s.phase !== 'stack' || s.at >= s.kinds.length) return []
  const k = s.kinds[s.at]!, want = k === 'glass' ? 'L' : 'R'
  const ev: ActCue[] = []
  if (k === 'glass' && speed > CRATES.fast) { s.dropped++; bark(s, 'drop'); ev.push('gauge-down') }
  else if (side === want) { s.stacked++; if (s.stacked % 3 === 0) bark(s, 'rhythm'); ev.push('tick') } else { s.wrong++; bark(s, 'wrong'); ev.push('bounce') }
  s.at++
  if (s.at >= s.kinds.length) ev.push(...cratesPay(s))
  return ev
}
const cratesClean = (s: Crates): boolean => s.dropped === 0 && s.wrong + s.late <= 1
registerAct<Crates>({
  id: 'crate-shift', px: PORTRAIT,
  start: o => { const r = seeded(o.seed); return {extra: true, act: 'crate-shift', t: 0, done: false, lv: o.level ?? 0, phase: 'stack', pt: 0, kinds: Array.from({length: CRATES.n}, () => (r() < 0.5 ? 'glass' : 'cans')), at: 0, stacked: 0, wrong: 0, dropped: 0, late: 0, paid: 0, press: null} },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    if (s.phase === 'pay') {
      if (s.pt >= crateWage(s) * CRATES.noteS + CRATES.breath) { s.done = true; return [] }
      return s.pt >= (s.paid + 1) * CRATES.noteS ? cratesNote(s) : []
    }
    // the next crate comes off the van on the beat whether this one is down or not
    if (s.pt < (s.at + 1) * crateBeat(s) + 0.6) return []
    s.late++; s.at++
    return ['gauge-down', ...(s.at >= s.kinds.length ? cratesPay(s) : [])]
  },
  input: (s, i) => {
    // his palm is open and the foreman counts: there is nothing left to carry
    if (s.done || s.phase === 'pay') return []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up') return []
    const sw = swipeOf(s.press, i.p), took = s.press ? Math.max(0.05, s.t - s.press.at) : 1; s.press = null
    const side = sw && Math.abs(sw.dx) > 0.08 ? (sw.dx < 0 ? 'L' : 'R') : i.p.x < 0.5 ? 'L' : 'R'
    return crateSort(s, side, sw ? sw.len / took : 0)
  },
  // the tap way: the crate goes where its label says, gently; then the next note is counted
  tap: s => (s.done ? [] : s.phase === 'pay' ? cratesNote(s) : crateSort(s, s.kinds[s.at] === 'glass' ? 'L' : 'R', 0)),
  result: s => ({grade: cratesClean(s) ? 'clean' : 'part', flags: {'script:F13:van': s.dropped ? 'glass' : cratesClean(s) ? 'whole' : 'behind', 'script:F13:dropped': s.dropped}, keep: null}),
  limit: () => CRATES.limitS,
  tier: s => (cratesClean(s) ? 'clean' : s.stacked >= 5 ? 'scrappy' : 'missed'),
  words: s => words('crate-shift', s.phase),
  meter: s => s.at / s.kinds.length,
})

/* ─────────── TOUCHLINE MIC · steady in the cue, the number on the board, the mic back in twenty ─────────── */
export type Mic = ExtraState & {act: 'touchline-mic'; lv: number; phase: 'hold' | 'board' | 'pull'; mic: Pt; v: Pt; finger: Pt | null; steady: number; seq: number[]; amit: number; amitAt: number; called: boolean | null; armed: boolean; pulled: boolean; press: Press; r: number}
export const MIC = {holdS: 8, live: 20, cue: {x: 0.5, y: 0.42}, cueR: 0.1, flash: 0.9, push: 0.5} as const
export const boardShows = (s: Pick<Mic, 'seq' | 't'>): number | null => { const k = Math.floor((s.t - MIC.holdS) / MIC.flash); return k >= 0 && k < s.seq.length ? s.seq[k]! : null }
function micCall(s: Mic): ActCue[] {
  if (s.phase !== 'board' || s.called !== null) return []
  s.called = boardShows(s) === s.amit
  s.phase = 'pull'
  bark(s, s.called ? 'called' : 'wrong')
  return s.called ? ['crowd-roar'] : ['gauge-down']
}
registerAct<Mic>({
  id: 'touchline-mic', px: PORTRAIT,
  start: o => {
    const r = seeded(o.seed), amit = 2 + Math.floor(r() * 21), amitAt = 3 + Math.floor(r() * 5)
    // the board shows other numbers in turn; his comes up once
    const other = () => { const n = 2 + Math.floor(r() * 21); return n === amit ? (amit === 23 ? 2 : amit + 1) : n }
    const seq = Array.from({length: 12}, (_, k) => (k === amitAt ? amit : other()))
    return {extra: true, act: 'touchline-mic', t: 0, done: false, lv: o.level ?? 0, phase: 'hold', mic: {...MIC.cue}, v: {x: 0, y: 0}, finger: null, steady: 0, seq, amit, amitAt, called: null, armed: false, pulled: false, press: null, r: o.seed % 997}
  },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    const ev: ActCue[] = []
    if (s.phase === 'hold') {
      // the crowd shoves the cameraman, the cameraman shoves you: a push every second, harder on the spikes
      const spike = Math.sin(s.t * 1.3 + s.r) > 0.7 ? 2 : 1
      s.v = {x: s.v.x * 0.9 + Math.sin(s.t * 3.1 + s.r) * MIC.push * spike * dt, y: s.v.y * 0.9 + Math.cos(s.t * 2.3 + s.r * 0.5) * MIC.push * spike * dt}
      s.mic = {x: clamp(s.mic.x + s.v.x * (s.finger ? 0.35 : 1)), y: clamp(s.mic.y + s.v.y * (s.finger ? 0.35 : 1))}
      if (s.finger) s.mic = {x: s.mic.x + (s.finger.x - s.mic.x) * Math.min(1, dt * 6), y: s.mic.y + (s.finger.y - s.mic.y) * Math.min(1, dt * 6)}
      // it stays within his arm: from under the face he is asking, never over it
      s.mic = {x: Math.min(0.82, Math.max(0.26, s.mic.x)), y: Math.min(0.72, Math.max(0.42, s.mic.y))}
      if (dist(s.mic, MIC.cue) <= MIC.cueR) s.steady += dt
      if (spike > 1 && s.t - (s.bk?.t ?? -9) > 3) bark(s, 'crowd')
      if (s.t >= MIC.holdS) { s.phase = 'board'; s.finger = null; bark(s, 'board'); ev.push('whistle') }
    } else if (s.phase === 'board') {
      if (s.armed && boardShows(s) === s.amit) ev.push(...micCall(s))
      else if (boardShows(s) === null) { s.called = false; s.phase = 'pull' }
    }
    // the producer counts the twenty seconds down; past them the cut is his
    if (s.t >= MIC.live && !s.done) { s.done = true; ev.push(s.pulled ? 'keep' : 'gauge-down') }
    return ev
  },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'hold') { s.finger = i.k === 'up' ? null : i.p; return [] }
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up') return []
    const sw = swipeOf(s.press, i.p); s.press = null
    if (s.phase === 'board') return i.p.y < 0.45 ? micCall(s) : []
    if (sw && sw.dy > 0.15) { s.pulled = true; s.done = true; return ['keep'] }
    return []
  },
  // the tap way: the mic snaps into the cue; on the board the call waits for his number; then the mic comes back
  tap: s => {
    if (s.done) return []
    if (s.phase === 'hold') { s.mic = {...MIC.cue}; s.v = {x: 0, y: 0}; s.steady += 0.8; return ['tick'] }
    if (s.phase === 'board') { s.armed = true; return ['tick'] }
    s.pulled = true; s.done = true; return ['keep']
  },
  result: s => ({grade: s.called && s.pulled && s.steady >= MIC.holdS * 0.6 ? 'clean' : 'part', flags: {'script:F17:live': s.called ? (s.pulled ? 'called' : 'cut') : 'missed', 'script:F17:steady': Math.round((s.steady / MIC.holdS) * 100)}, keep: null}),
  limit: () => MIC.live,
  tier: s => (s.called && s.pulled ? (s.steady >= MIC.holdS * 0.6 ? 'clean' : 'scrappy') : s.pulled ? 'scrappy' : 'missed'),
  words: s => words('touchline-mic', s.phase),
  meter: s => (s.phase === 'hold' ? clamp(s.steady / (MIC.holdS * 0.6)) : 1 - (s.t - MIC.holdS) / (MIC.live - MIC.holdS)),
})

/* ─────────── DAD'S PACE · step when his foot lands, then the phone ─────────── */
/** `v: 'walk'`: the walk alone. Only the night the last bus went does anybody take out a phone (a boy of eight rang from a phone of 2020, and it was Dad on the screen, who was walking beside him; 26.12.2026) */
export type Pace = ExtraState & {act: 'dads-pace'; v?: string; lv: number; phase: 'walk' | 'call'; pt: number; period: number; good: number; early: number; late: number; gap: number; leaned: number; out: boolean; called: boolean; press: Press}
export const PACE = {walkS: 12, /** the walk is the whole game: a little longer */ moreS: 6, callS: 8, win: 0.2, period: 1.3, gapStep: 0.06, call: {x: 0.5, y: 0.72}, limitS: 24} as const
/** the time of his next footfall after t, and of the nearest one */
const footfall = (s: Pick<Pace, 'period' | 'pt'>) => { const k = Math.round(s.pt / s.period); return k * s.period }
function paceStep(s: Pace, assisted: boolean): ActCue[] {
  if (s.phase !== 'walk') return []
  const e = s.pt - footfall(s)
  if (assisted) { s.good++; s.leaned++; s.gap *= 0.6; return ['tick'] }
  if (Math.abs(e) <= PACE.win - 0.04 * s.lv) { s.good++; s.gap *= 0.6; if (s.good % 4 === 0) bark(s, 'story'); return ['tick'] }
  if (e < 0) { s.early++; s.gap = clamp(s.gap + PACE.gapStep, -0.3, 0.3); bark(s, 'ahead'); return ['bounce'] }
  s.late++; bark(s, 'behind'); s.gap = clamp(s.gap - PACE.gapStep, -0.3, 0.3); return ['bounce']
}
registerAct<Pace>({
  id: 'dads-pace', px: PORTRAIT,
  start: o => ({extra: true, act: 'dads-pace', v: o.v, t: 0, done: false, lv: o.level ?? 0, phase: 'walk', pt: 0, period: PACE.period + (seeded(o.seed)() - 0.5) * 0.2, good: 0, early: 0, late: 0, gap: 0, leaned: 0, out: false, called: false, press: null}),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    if (s.phase === 'walk' && s.v === 'walk' && s.pt >= PACE.walkS + PACE.moreS) { s.done = true; return ['door', 'keep'] }
    if (s.phase === 'walk' && s.v !== 'walk' && s.pt >= PACE.walkS) { s.phase = 'call'; s.pt = 0; return ['page'] }
    if (s.phase === 'call' && s.pt >= PACE.callS) { s.done = true; return ['door'] }
    if (s.t >= PACE.limitS && !s.done) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (s.phase === 'walk') return i.k === 'down' ? paceStep(s, false) : []
    if (i.k === 'down') { s.press = {p: i.p, at: s.t}; return [] }
    if (i.k !== 'up') return []
    const sw = swipeOf(s.press, i.p); s.press = null
    if (!s.out) { if (sw && sw.dy < -0.15) { s.out = true; return ['page'] } return [] }
    if (dist(i.p, PACE.call) < 0.1) { s.called = true; s.done = true; return ['door', 'keep'] }
    return []
  },
  // the tap way: lean on his arm; you fall into his step (the story knows you leaned)
  tap: s => {
    if (s.done) return []
    if (s.phase === 'walk') { s.pt = Math.max(s.pt, footfall(s)); return paceStep(s, true) }
    if (!s.out) { s.out = true; return ['page'] }
    s.called = true; s.done = true; return ['door', 'keep']
  },
  result: s => {
    const steps = s.good + s.early + s.late, sync = steps ? s.good / steps : 0
    return {grade: sync >= 0.75 && s.leaned === 0 ? 'clean' : 'part', flags: {'script:F27:pace': sync >= 0.6 ? 'with-him' : s.early >= s.late ? 'ahead' : 'behind', 'script:F27:called': s.called}, keep: null}
  },
  limit: () => PACE.limitS,
  tier: s => { const steps = s.good + s.early + s.late, sync = steps ? s.good / steps : 0; return sync >= 0.75 && s.leaned === 0 ? 'clean' : sync >= 0.5 ? 'scrappy' : 'missed' },
  words: s => words('dads-pace', s.phase === 'walk' ? (s.gap > 0.12 ? 'ahead' : s.gap < -0.12 ? 'behind' : 'walk') : s.out ? 'dial' : 'call'),
  meter: s => { const steps = s.good + s.early + s.late; return s.phase === 'walk' ? (steps ? s.good / steps : 0) : s.out ? 0.6 : 0.2 },
})

/* ─────────── CUFF ROLL · three even rolls on each cuff ─────────── */
export type Cuffs = ExtraState & {act: 'cuff-roll'; lv: number; rolls: [number, number]; lens: number[]; creases: number; uneven: number; press: Press; side: 0 | 1 | null}
export const CUFFS = {per: 3, min: 0.06, max: 0.2, even: 0.08, at: [{x: 0.27, y: 0.8}, {x: 0.73, y: 0.8}] as const, rise: 0.06, limitS: 25} as const
export const cuffAt = (s: Cuffs, k: 0 | 1) => ({x: CUFFS.at[k].x, y: CUFFS.at[k].y - s.rolls[k] * CUFFS.rise})
function roll(s: Cuffs, k: 0 | 1, len: number): ActCue[] {
  if (s.rolls[k] >= CUFFS.per) return []
  if (len > CUFFS.max) { s.creases++; bark(s, 'crease') } else bark(s, 'neat')
  const prev = s.lens[s.lens.length - 1]
  if (prev !== undefined && Math.abs(prev - len) > CUFFS.even) s.uneven++
  s.lens.push(len); s.rolls[k]++
  if (s.rolls[0] >= CUFFS.per && s.rolls[1] >= CUFFS.per) { s.done = true; return ['page', 'keep'] }
  return ['page']
}
registerAct<Cuffs>({
  id: 'cuff-roll', px: PORTRAIT,
  start: o => ({extra: true, act: 'cuff-roll', t: 0, done: false, lv: o.level ?? 0, rolls: [0, 0], lens: [], creases: 0, uneven: 0, press: null, side: null}),
  step: (s, dt) => { s.t += dt; if (s.t >= CUFFS.limitS && !s.done) s.done = true; return [] },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const k = ([0, 1] as const).find(q => dist(i.p, cuffAt(s, q)) < 0.12); s.side = k ?? null; s.press = k !== undefined ? {p: i.p, at: s.t} : null; return [] }
    if (i.k !== 'up' || s.side === null) return []
    const sw = swipeOf(s.press, i.p), k = s.side; s.press = null; s.side = null
    return sw && sw.dy < -CUFFS.min ? roll(s, k, -sw.dy) : []
  },
  // the tap way: Dad's two fingers roll the next cuff with yours, one even turn
  tap: s => (s.done ? [] : roll(s, s.rolls[0] <= s.rolls[1] ? 0 : 1, 0.12)),
  result: s => ({grade: s.creases + s.uneven === 0 && s.done ? 'clean' : 'part', flags: {'script:F03:cuffs': s.rolls[0] + s.rolls[1] < CUFFS.per * 2 ? 'loose' : s.creases + s.uneven === 0 ? 'neat' : 'creased'}, keep: null}),
  limit: () => CUFFS.limitS,
  tier: s => (s.rolls[0] + s.rolls[1] < CUFFS.per * 2 ? 'missed' : s.creases + s.uneven === 0 ? 'clean' : 'scrappy'),
  words: s => words('cuff-roll', s.creases + s.uneven > 0 && s.lens.length && !s.done ? 'even' : 'roll'),
  meter: s => (s.rolls[0] + s.rolls[1]) / (CUFFS.per * 2),
})

/* ─────────── KEEPSAKE GIVE · one thing into the hand of whoever is there, until it is theirs ─────────── */
export type KeepKind = 'shirt' | 'scarf' | 'badge'
/** whose hand takes it: a child's two, or an old man's one */
export type Taker = 'child' | 'old'
export type Give = ExtraState & {act: 'keepsake-give'; lv: number; k: KeepKind; to: Taker; p: Pt; held: number | null; hold: number; gave: boolean; pt: number}
export const GIVE = {home: {x: 0.5, y: 0.88}, hands: {x: 0.5, y: 0.6}, r: 0.13, holdS: 0.9, breath: 1.4, limitS: 30} as const
const KEEPS: readonly KeepKind[] = ['shirt', 'scarf', 'badge'], TAKERS: readonly Taker[] = ['child', 'old']
const giveIt = (s: Give): ActCue[] => { s.gave = true; s.pt = 0; s.held = null; s.p = {...GIVE.hands}; bark(s, `to.${s.to}`); return ['keep'] }
registerAct<Give>({
  id: 'keepsake-give', px: PORTRAIT,
  // what is given and who takes it are the scene's: its name in `v` (`scarf-old`), else the life's seed; there is nothing to choose
  start: o => ({extra: true, act: 'keepsake-give', t: 0, done: false, lv: o.level ?? 0, k: KEEPS.find(k => o.v?.startsWith(`${k}-`)) ?? KEEPS[o.seed % 3]!, to: TAKERS.find(k => o.v?.endsWith(`-${k}`)) ?? TAKERS[Math.floor(o.seed / 3) % 2]!, p: {...GIVE.home}, held: null, hold: 0, gave: false, pt: 0}),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt; s.pt += dt
    // the hand closes and goes back with it, and that is seen before the card turns
    if (s.gave) { if (s.pt >= GIVE.breath) s.done = true; return [] }
    // ONE-SHOT: held in that hand long enough, it is theirs; there is no taking it back
    if (s.held !== null && dist(s.p, GIVE.hands) < GIVE.r) { s.hold += dt; if (s.hold >= GIVE.holdS) return giveIt(s) } else s.hold = 0
    if (s.t >= GIVE.limitS) s.done = true
    return []
  },
  input: (s, i) => {
    if (s.done || s.gave) return []
    if (i.k === 'down') { s.held = dist(s.p, i.p) < 0.14 ? 0 : null; if (s.held !== null) bark(s, s.k); return s.held !== null ? ['page'] : [] }
    if (i.k === 'move' && s.held !== null) { s.p = {...i.p}; return [] }
    if (i.k === 'up' && s.held !== null) { s.p = {...GIVE.home}; s.held = null; s.hold = 0; return ['bounce'] }
    return []
  },
  // the tap way: it goes to that hand, and each tap holds it there a little longer
  tap: s => {
    if (s.done || s.gave) return []
    if (s.held === null) { s.held = 0; s.p = {...GIVE.hands}; return ['page'] }
    s.hold += 0.35; return s.hold >= GIVE.holdS ? giveIt(s) : ['tick']
  },
  result: s => ({grade: s.gave ? 'clean' : 'part', flags: {'script:F14:gave': s.gave ? s.k : 'nothing', 'script:F14:to': s.to}, keep: null}),
  limit: () => GIVE.limitS,
  tier: s => (s.gave ? 'clean' : 'scrappy'),
  words: s => words('keepsake-give', s.held !== null ? 'hold' : 'pick'),
  meter: s => (s.gave ? 1 : s.hold / GIVE.holdS),
})

/* ─────────── ENCORE BEAT · press on the count, let go on the count ─────────── */
export type Note = {at: number; len: number; hit: 'good' | 'half' | 'miss' | null; down: number | null; /** the tap way: he said yes to it, it is taken and let go on its own count */ auto?: boolean}
export type Encore = ExtraState & {act: 'encore-beat'; lv: number; notes: Note[]; held: number | null}
export const ENCORE = {lead: 1.6, win: 0.2, n: 7, limitS: 20, speed: 0.4} as const
const noteNow = (s: Encore) => s.notes.findIndex(n => n.hit === null && s.t >= n.at - ENCORE.win && s.t <= n.at + ENCORE.win)
registerAct<Encore>({
  id: 'encore-beat', px: PORTRAIT,
  start: o => {
    const r = seeded(o.seed)
    let at = ENCORE.lead
    const notes = Array.from({length: ENCORE.n}, () => { const len = 0.35 + Math.round(r() * 3) * 0.3, n = {at, len, hit: null, down: null}; at += len + 0.45 + r() * 0.35; return n })
    return {extra: true, act: 'encore-beat', t: 0, done: false, lv: o.level ?? 0, notes, held: null}
  },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    const ev: ActCue[] = []
    s.notes.forEach((n, k) => {
      if (!n.auto || n.hit !== null) return
      if (n.down === null && s.t >= n.at) { n.down = n.at; s.held = k; ev.push('clap') } else if (n.down !== null && s.t >= n.at + n.len) { n.hit = 'good'; s.held = null; bark(s, 'good'); ev.push('tick') }
    })
    for (const n of s.notes) if (n.hit === null && n.down === null && s.t > n.at + ENCORE.win) { n.hit = 'miss'; bark(s, 'miss'); ev.push('gauge-down') }
    // a note held past its end by more than the window is let go for you, late
    if (s.held !== null) { const n = s.notes[s.held]!; if (s.t > n.at + n.len + ENCORE.win * 2) { n.hit = 'half'; s.held = null } }
    if (s.notes.every(n => n.hit !== null) || s.t >= ENCORE.limitS) { for (const n of s.notes) n.hit ??= 'miss'; s.done = true; ev.push('crowd-roar') }
    return ev
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const k = noteNow(s); if (k < 0) return ['bounce']; s.notes[k]!.down = s.t; s.held = k; return ['clap'] }
    if (i.k === 'up' && s.held !== null) { const n = s.notes[s.held]!; if (n.auto) return []; n.hit = Math.abs(s.t - (n.at + n.len)) <= ENCORE.win + 0.05 ? 'good' : 'half'; s.held = null; bark(s, n.hit === 'good' ? 'good' : 'loose'); return [n.hit === 'good' ? 'tick' : 'bounce'] }
    return []
  },
  // the tap way: a tap takes the next note, and the band holds it for you to its end (it used to run through the song at the speed of the taps, and could not be passed, 26.12.2026)
  tap: s => {
    if (s.done) return []
    const n = s.notes.find(q => q.hit === null && !q.auto && q.down === null)
    if (!n) return []
    n.auto = true
    return ['clap']
  },
  result: s => { const good = s.notes.filter(n => n.hit === 'good').length, half = s.notes.filter(n => n.hit === 'half').length; return {grade: good >= s.notes.length - 1 ? 'clean' : 'part', flags: {'script:F26:encore': good + half * 0.5 >= s.notes.length * 0.6 ? 'in-time' : 'loose'}, keep: null} },
  limit: () => ENCORE.limitS,
  tier: s => { const good = s.notes.filter(n => n.hit === 'good').length, half = s.notes.filter(n => n.hit === 'half').length; return good >= s.notes.length - 1 ? 'clean' : good + half * 0.5 >= s.notes.length * 0.6 ? 'scrappy' : 'missed' },
  words: s => words('encore-beat', s.held !== null ? 'hold' : 'press'),
  meter: s => s.notes.filter(n => n.hit === 'good' || n.hit === 'half').length / s.notes.length,
})

