/**
 * LIFE · the acts in the street — THE HAND PRESS (press-night; wave 3): the evening before the match, one lamp, the smell of
 * ink, and tomorrow's paper rain. Three things a hand knows how to do. SQUARE the sheet against the stop. TURN the wheel: a
 * finger goes round and round, and the machine says by its voice whether it is slow (the ink blots), right, or hot. At some
 * turn it takes a sheet and will not give it back: draw it out SLOWLY, or it tears. And the pile is CUT with one stroke of
 * the knife, no two halves. What he printed carries his own design, and it is what falls over the end the next day.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type L3, type Stars} from './types'

export const PRESS_NIGHT = 'press-night' as unknown as ActId
/** the table's top, and the press on it: its middle, the wheel at its right cheek (build.py: press, crank) */
export const PRESS = {y: 0.92, v: 0.95, wheel: {u: 0.6, y: 1.28, v: 0.95}, /** how far from its middle the handle is */ pin: 0.22, limitS: 60, sheets: 24, per: 2, slow: 0.45, fine: [0.62, 1.5] as const, hot: 1.75, jamPull: 0.3, tear: 1.15, cuts: 2, cutV: 1.1} as const
export type PressS = Act3dState & {kind: 'press'; phase: 'square' | 'turn' | 'jam' | 'cut' | 'done'; phaseT: number
  /** the sheet on the near board: off its line, askew, and how far it is pushed in (0..1) */
  sheet: {x: number; r: number; in: number}; grab: {x: number; y: number; at: number} | null; ang: number | null; wheel: number; speed: number; heat: number; fed: number; good: number; blots: number; torn: number; jamAt: number; pulled: number
  cuts: number; knife: number; /** the knife's own swing after a cut */ fallT: number; waved: boolean; call: ActCall | null; next: () => number}

export function pressStart(o: {act: PressS['act']; seed: number; level: number}): PressS {
  const next = seeded(o.seed), side = next() > 0.5 ? 1 : -1
  return {act: o.act, kind: 'press', t: 0, done: false, lv: o.level, limit: PRESS.limitS, assist: false, fx: [], seed: o.seed, phase: 'square', phaseT: 0, sheet: {x: side * (0.13 + next() * 0.05), r: side * (0.24 + next() * 0.12), in: 0}, grab: null, ang: null, wheel: 0, speed: 0, heat: 0, fed: 0, good: 0, blots: 0, torn: 0, jamAt: 9 + Math.floor(next() * 6), pulled: 0, cuts: 0, knife: 0, fallT: -9, waved: false, call: null, next}
}
const go = (s: PressS, p: PressS['phase']) => { s.phase = p; s.phaseT = 0; s.grab = null; s.ang = null }
/** how straight it went in: a crooked first sheet is a crooked pile */
export const straight = (s: Pick<PressS, 'sheet'>): boolean => Math.abs(s.sheet.r) < 0.05 && Math.abs(s.sheet.x) < 0.045
/** what the machine says: slow, right, or too fast */
export const voice = (s: Pick<PressS, 'speed'>): 'still' | 'slow' | 'fine' | 'fast' => (s.speed < 0.1 ? 'still' : s.speed < PRESS.fine[0] ? 'slow' : s.speed <= PRESS.fine[1] ? 'fine' : 'fast')

export function pressStep(s: PressS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt
  if (s.phase === 'square' && s.sheet.in >= 1 && !s.grab) { go(s, 'turn'); ev.push('objective') }
  if (s.phase === 'turn') {
    s.speed *= Math.exp(-dt * (s.ang === null ? 2.4 : 0.9)); const was = Math.floor(s.wheel * PRESS.per), tooth = Math.floor(s.wheel * 6); s.wheel += s.speed * dt
    // her own voice, a clunk every sixth of a turn: it hums, or it does not
    if (Math.floor(s.wheel * 6) > tooth) { const v = voice(s); if (v !== 'still') ev.push(`gear-${v}`) }
    s.heat = clamp(s.heat + (s.speed > PRESS.hot ? 0.55 : -0.3) * dt)
    if (Math.floor(s.wheel * PRESS.per) > was) { // a sheet comes out at the back
      s.fed++; const v = voice(s); if (v === 'fine' || (v === 'fast' && s.next() > 0.35)) { s.good++; ev.push('stamp') } else { s.blots++; ev.push('stamp-miss') }
      if (s.fed >= PRESS.sheets) { s.speed = 0; go(s, 'cut'); ev.push('objective'); s.call = {key: 'story.act3d.call.pile', at: s.t, good: true} }
      else if (s.fed === s.jamAt || s.heat >= 1) { if (s.heat >= 1) s.jamAt = -1; s.heat = 0.4; s.speed = 0; s.pulled = 0; go(s, 'jam'); ev.push('bounce'); s.call = {key: 'story.act3d.call.jam', at: s.t, good: false} } }
  }
  if (s.phase === 'done' && s.phaseT > 0.5 && !s.waved) { s.waved = true; if (!short(s)) { ev.push('clap'); burst(s, 'confetti', {u: 0, y: 1.9, v: 1}, 28) } }
  if (s.phase === 'done' && s.phaseT > (short(s) ? 2.5 : 1.7)) { s.done = true; ev.push('objective') }
  if (s.t >= s.limit && s.phase !== 'done') { go(s, 'done'); ev.push('whistle') }
  return ev
}

/** a pull too quick for paper: it tears, and the piece is in his hand */
function tear(s: PressS): ActCue[] { s.torn++; s.good = Math.max(0, s.good - 1); s.pulled = 0; s.grab = null; s.call = {key: 'story.act3d.call.torn', at: s.t, good: false}; return ['stamp-miss'] }
function free(s: PressS): ActCue[] { go(s, 'turn'); s.call = {key: 'story.act3d.call.free', at: s.t, good: true}; return ['page', 'clap'] }
function cut(s: PressS): ActCue[] { s.cuts++; s.fallT = s.t; s.grab = null; burst(s, 'dust', {u: 0, y: PRESS.y + 0.12, v: 0.3}, 8); if (s.cuts >= PRESS.cuts) go(s, 'done'); return ['knife'] }

/** `wheelAt`: where the wheel's middle is on the glass (ActWorld projects it), so a circle is round it wherever he draws it */
export function pressInput(s: PressS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (s.done || s.phase === 'done') return []
  const a = i.aspect ?? 0.5
  if (i.k === 'up') { const g = s.grab; s.grab = null; s.ang = null; return s.phase === 'cut' && g && s.knife > 0.12 ? (s.knife = 0, ['bounce']) : (s.knife = 0, []) }
  if (i.k === 'down' || !s.grab) { s.grab = {...i.p, at: i.t}; s.ang = null; return ['tick'] }
  const dx = (i.p.x - s.grab.x) * a, dy = i.p.y - s.grab.y, ms = Math.max(1, i.t - s.grab.at)
  if (s.phase === 'square') { const q = s.sheet
    // the hand that is off the middle turns it; against the stop it squares itself, and what is left is the line
    q.x = clamp(q.x + dx * 0.9, -0.26, 0.26); q.in = clamp(q.in - dy * 2.1); if (q.in < 0.86) q.r = clamp(q.r + (s.grab.x - 0.5) * dy * 1.6 - dx * 0.55, -0.5, 0.5); else q.r *= Math.max(0, 1 - Math.abs(dy) * 9 - Math.abs(dx) * 7)
    const was = q.in; s.grab = {...i.p, at: i.t}; return was >= 1 && Math.abs(q.r) > 0.02 ? ['tick'] : [] }
  if (s.phase === 'turn') { // round and round: the turn of the finger about the middle of its own circle
    const c = {x: 0.5, y: 0.56}, w = Math.atan2(i.p.y - c.y, (i.p.x - c.x) * a), far = Math.hypot((i.p.x - c.x) * a, i.p.y - c.y); s.grab = {...i.p, at: i.t}
    if (far < 0.03) return []
    if (s.ang !== null) { let d = w - s.ang; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; const rev = Math.abs(d) / (Math.PI * 2) / (ms / 1000); if (rev < 6) s.speed += (Math.min(2.6, rev) - s.speed) * 0.22 }
    s.ang = w; return [] }
  if (s.phase === 'jam') { const v = dy / (ms / 1000); s.grab = {...i.p, at: i.t}; if (dy <= 0) return []; if (v > PRESS.tear - 0.12 * s.lv) return tear(s); s.pulled += dy; return s.pulled >= PRESS.jamPull ? free(s) : [] }
  // the knife: one stroke, and a timid one only marks the paper
  if (dy > 0) { s.knife = clamp(dy / 0.26); if (s.knife >= 1) { const v = dy / (ms / 1000); s.knife = 0; if (v >= PRESS.cutV) return cut(s); s.grab = {...i.p, at: i.t}; s.call = {key: 'story.act3d.call.timid', at: s.t, good: false}; return ['bounce'] } }
  return []
}
/** the tap way, and the big buttons */
export function pressTap(s: PressS): ActCue[] {
  if (s.done || s.phase === 'done') return []
  s.assist = true
  if (s.phase === 'square') { s.sheet = {x: s.sheet.x * 0.35, r: s.sheet.r * 0.3, in: clamp(s.sheet.in + 0.4)}; return ['tick'] }
  if (s.phase === 'turn') { s.speed = Math.min(1.35, s.speed + 0.7); return [] }
  if (s.phase === 'jam') { s.pulled += PRESS.jamPull / 3 + 0.001; return s.pulled >= PRESS.jamPull ? free(s) : ['tick'] }
  return cut(s)
}
/** the night ran out before the knife came down once: whatever was printed, nothing is in the sack */
const uncut = (s: Pick<PressS, 'phase' | 'cuts'>): boolean => s.phase === 'done' && s.cuts === 0
/** the night ran out before the paper did: there is not enough to throw up, and his friend turns the sack over to see */
export const short = (s: Pick<PressS, 'phase' | 'good' | 'cuts'>): boolean => s.phase === 'done' && (uncut(s) || s.good < PRESS.sheets * 0.5)
/** his two hands on the mouth of it, and two shakes */
export const sackHands = (t: number): {reachR: L3; reachL: L3} => { const y = 1.12 + 0.07 * Math.sin(Math.min(t, 2.4) * 11) * Math.max(0, 1 - t / 2.4); return {reachR: {u: -0.75, y, v: 2.62}, reachL: {u: -0.36, y, v: 2.52}} }
export const pressStars = (s: PressS): Stars => capped(s, (s.cuts >= PRESS.cuts && s.good >= PRESS.sheets - 4 && !s.torn && straight(s) ? 3 : s.good >= PRESS.sheets * 0.6 && s.fed >= PRESS.sheets ? 2 : s.good >= 6 ? 1 : 0) as Stars)

export const PRESS_DEF: Act3dDef<PressS> = {
  kind: 'press', start: o => pressStart(o), step: pressStep, input: pressInput, tap: pressTap, stars: pressStars,
  result: s => resultOf(pressStars(s), {'act:print-room:print': uncut(s) ? 'uncut' : s.good >= PRESS.sheets - 4 ? 'clean' : short(s) ? 'thin' : 'patchy', 'display:snow': uncut(s) ? 0 : s.good * PRESS.cuts}),
  words: s => ({goal: `story.act3d.press.goal.${s.phase === 'turn' && voice(s) === 'fast' ? 'hot' : short(s) ? 'thin' : s.phase}`, hint: 'story.act3d.press.hint'}),
  say: s => (s.t < 3 ? {key: 'story.act3d.press.say.start', who: 'mate'} : s.phase === 'jam' && s.phaseT > 0.9 ? {key: 'story.act3d.press.say.jam', who: 'mate'} : null),
  meter: s => clamp((s.phase === 'square' ? 0.08 * s.sheet.in : 0.1 + 0.75 * (s.fed / PRESS.sheets)) + 0.075 * s.cuts),
  plane: () => null, score: () => 0, clock: () => 17 * 60 + 30,
  scene: s => ({k: 'press', phase: s.phase, sheet: {...s.sheet}, wheel: s.wheel, speed: s.speed, heat: s.heat, fed: s.fed, good: s.good, blots: s.blots, pulled: clamp(s.pulled / PRESS.jamPull), cuts: s.cuts, knife: Math.max(s.knife * 0.75, clamp(1 - (s.t - s.fallT) / 0.3)), throwT: s.phase === 'done' ? s.phaseT : -1, few: uncut(s) ? 0 : short(s) ? s.good : null}),
  hero: s => { const w = PRESS.wheel, a = s.wheel * Math.PI * 2, on = s.phase === 'turn', q = s.sheet
    // at the wheel he stands behind it, clear of the table, and his fist goes round with the handle (from over the table no arm reached it, 25.12.2026)
    return {at: on ? {u: 0.86, y: 0, v: w.v - 0.44} : {u: s.phase === 'jam' ? 0.2 : 0, y: 0, v: 0.04}, face: on ? -0.12 : 0, pose: {speed: 0, lookDown: s.phase === 'done' ? (short(s) ? 0.45 : 0) : 0.7, grip: 1, effort: on ? 0.3 : 0.1, mood: s.phase === 'done' ? (short(s) ? 'worried' : 'laugh') : 'neutral', celebrate: s.phase === 'done' && !short(s) && s.phaseT > 0.45,
      ...(s.phase === 'done' ? {} : on ? {reachR: {u: w.u + 0.13, y: w.y + Math.cos(a) * PRESS.pin, v: w.v - Math.sin(a) * PRESS.pin}} : s.phase === 'jam' ? {reachR: {u: 0.12, y: PRESS.y + 0.2, v: 0.62 - 0.25 * clamp(s.pulled / PRESS.jamPull)}, reachL: {u: -0.12, y: PRESS.y + 0.2, v: 0.62 - 0.25 * clamp(s.pulled / PRESS.jamPull)}}
        : s.phase === 'cut' ? {flat: 'l' as const, reachR: {u: 0.78, y: PRESS.y + 0.34 - 0.26 * s.knife, v: 0.34}, reachL: {u: -0.24, y: PRESS.y + 0.09, v: 0.36}} : {flat: true, reachR: {u: 0.24 + q.x, y: PRESS.y + 0.16, v: 0.2 + 0.22 * q.in}, reachL: {u: -0.24 + q.x, y: PRESS.y + 0.16, v: 0.2 + 0.22 * q.in}})}} },
  cast: s => [{who: 'mate', /* past the end of the table: he stood inside it, its lamp on his head (25.12.2026) */ at: short(s) ? {u: -0.5, y: 0, v: 3} : {u: -0.9, y: 0, v: 2.62}, face: short(s) ? Math.PI + 0.25 : Math.PI + 0.35, pose: short(s) ? {speed: 0, lookDown: 0.6, mood: 'worried' as const, grip: 1, ...sackHands(s.phaseT)} : {speed: 0, lookDown: s.phase === 'done' ? 0 : 0.5, mood: s.phase === 'jam' ? 'worried' : 'smile', celebrate: s.phase === 'done' && s.phaseT > 0.45, reachR: s.phase === 'turn' ? {u: -0.72, y: PRESS.y + 0.1, v: 2.12} : null}}],
  // the paper from straight above while his hands are on it; the wheel from across the press, his face behind it and the sheets coming at us
  cam: (s, aspect) => { const tall = aspect < 1
    if (s.phase === 'done') return {at: {u: 0.9, y: 1.7, v: 3.3}, look: {u: -0.25, y: 1.35, v: 0.6}, fov: tall ? 56 : 42, rate: 3}
    return s.phase === 'turn' ? {at: {u: 0.42, y: tall ? 2.5 : 2, v: tall ? 4 : 3.2}, look: {u: 0.42, y: tall ? 0.9 : 1.1, v: 0.8}, fov: tall ? 60 : 42, rate: 3}
      : {at: {u: 0, y: tall ? 3.15 : 2.7, v: 0.86}, look: {u: 0, y: PRESS.y, v: 0.62}, fov: tall ? 52 : 46, rate: 4} },
}
