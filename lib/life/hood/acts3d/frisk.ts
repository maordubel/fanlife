/**
 * LIFE · the acts in the street — THE GATE (gate-flare; owner, 23.12.2026: he has to get a flare into the end, picks where
 * on his body it goes, is seen hiding it, and is searched). A grown man's round only (`FLARE_AGE`), fully dressed, and
 * played for the laugh and the held breath, never as advice.
 *
 * The place decides, always the same way (the owner's rule): under the foot, down the front or down the back of his
 * trousers, and he is in. Anywhere else the steward's hands find it, he is led away, and the match goes on without him.
 * Nobody tells him which three: two men are searched in front of him first, and the hands show it. Every place they go to
 * is a place that is found; the ones they skip on both men are the ones that pass. (A finger moves it on once one is through.)
 * The search is where he plays: the hands come close, he holds his breath as they touch him, and a man who stays calm
 * walks in like he owns the place (three stars). Nerves never get him caught and never save him: only the place does.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dDef, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

/** the act's id: played only in the world (it has no card version, so it is not in the script's `ACTS`) */
export const GATE_FLARE = 'gate-flare' as unknown as ActId

export const SPOTS = ['sleeve', 'chest', 'belt', 'groin', 'pocket', 'sock', 'sole', 'neck', 'back', 'seat'] as const
export type Spot = (typeof SPOTS)[number]
/** the three the search never reaches */
export const SAFE: readonly Spot[] = ['sole', 'groin', 'seat']
/** nobody under this is asked, and the act does not open for him */
export const FLARE_AGE = 18
type Place = {/** to his right, up, and in front of him, metres */ r: number; y: number; f: number; /** seen from behind */ rear?: boolean}
export const PLACE: Readonly<Record<Spot, Place>> = {
  sleeve: {r: -0.27, y: 1.14, f: 0.05}, chest: {r: 0.1, y: 1.34, f: 0.15}, belt: {r: -0.04, y: 1.05, f: 0.16}, groin: {r: 0, y: 0.86, f: 0.15}, pocket: {r: 0.16, y: 0.9, f: 0.1},
  sock: {r: 0.13, y: 0.24, f: 0.1}, sole: {r: -0.1, y: 0.05, f: 0.12},
  neck: {r: 0, y: 1.5, f: -0.13, rear: true}, back: {r: 0, y: 1.22, f: -0.17, rear: true}, seat: {r: 0.05, y: 0.88, f: -0.17, rear: true},
}
export type FriskPhase = 'pick' | 'hide' | 'walk' | 'search' | 'pass' | 'end' | 'caught' | 'led'
export type FriskS = Act3dState & {kind: 'frisk'; phase: FriskPhase; pt: number; pick: Spot | null; rear: boolean; order: Spot[]; i: number; found: boolean
  hold: boolean; breath: number; gasp: number; nerve: number; call: ActCall | null; from: {x: number; y: number} | null; tried: Spot[]; /** how long he has been watching the two before him (null: he is not) */ watch: number | null; /** the two are here tonight */ two: boolean}

export const FRISK = {hideS: 2.1, walkS: 2.4, patS: 0.95, lastS: 1.3, passS: 2.6, endS: 4.4, caughtS: 2.4, ledS: 4.2, mark: 4.3, steward: 5.15, gateV: 6.6, calm: 0.5, /** the two before him: how much quicker they are searched, and the step through the gate after it */ quick: 1.3, stepS: 0.75, drain: 0.62, fill: 0.85, van: {u: 5.6, v: 1.6}} as const
/** the gate stands behind the end: the same place, this far back (one act, two sets, and the picture is cut between them) */
export const GATE_V = -80
/** his step in the end, when he is in */
export const IN_END = {u: 0, y: 2.2, v: 4.6 + 3 * 0.8 + 0.4} as const

/** where the hands go on the two before him: between them every place that is found, and never one of the three */
export const QUEUE: readonly (readonly Spot[])[] = [['sleeve', 'chest', 'belt', 'pocket'], ['neck', 'back', 'sock']]
const turnS = (n: number): number => (QUEUE[n]!.length * FRISK.patS) / FRISK.quick + FRISK.stepS
export const WATCH_S = turnS(0) + turnS(1)
/** who is searched at this moment of the watching, and which place of his; `through`: he is done and walks in */
export function queueAt(t: number): {man: 0 | 1; i: number; pt: number; through: number} { const man = t < turnS(0) ? 0 : 1, q = (t - (man ? turnS(0) : 0)) * FRISK.quick, n = QUEUE[man]!.length, i = Math.min(n, Math.floor(q / FRISK.patS)); return {man, i, pt: q - i * FRISK.patS, through: i < n ? 0 : clamp((q - n * FRISK.patS) / (FRISK.stepS * FRISK.quick))} }

export function friskStart(o: {level: number; act: FriskS['act']; seed: number; /** the two are searched before he chooses */ watch?: boolean}): FriskS {
  // he always starts at the arms; the rest of the search is a little different every night
  const r = seeded(o.seed + 11), rest = (['neck', 'chest', 'back', 'belt', 'pocket'] as Spot[]).map(k => ({k, n: r()})).sort((a, b) => a.n - b.n).map(x => x.k)
  return {act: o.act, kind: 'frisk', t: 0, done: false, lv: o.level, limit: 0, assist: false, fx: [], seed: o.seed, phase: 'pick', pt: 0, pick: null, rear: false, order: ['sleeve', ...rest, 'sock'], i: 0, found: false,
    hold: false, breath: 1, gasp: 0, nerve: 0.2, call: null, from: null, tried: [], watch: o.watch ? 0 : null, two: !!o.watch}
}
const go = (s: FriskS, p: FriskPhase) => { s.phase = p; s.pt = 0 }
const pat = (s: Pick<FriskS, 'lv'>) => FRISK.patS * (1 - 0.08 * s.lv)
/** the hands are on him now (0 away … 1 on him), while he is searched */
export const touching = (s: Pick<FriskS, 'phase' | 'pt' | 'lv' | 'i' | 'order'>): number => { if (s.phase !== 'search' || s.i >= s.order.length) return 0; const k = s.pt / pat(s); return clamp(1 - Math.abs(k - 0.58) / 0.3) }

export function friskStep(s: FriskS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt
  switch (s.phase) {
    case 'pick': if (s.watch !== null) { const was = queueAt(s.watch); s.watch += dt; if (s.watch >= WATCH_S) { looked(s); ev.push('objective'); break } const q = queueAt(s.watch), hit = FRISK.patS * 0.58; if (q.i < QUEUE[q.man]!.length && q.pt >= hit && (was.i !== q.i || was.pt < hit)) ev.push('tick') } break
    case 'hide': if (s.pt >= FRISK.hideS) { go(s, 'walk'); ev.push('tick') } break
    case 'walk': if (s.pt >= FRISK.walkS) go(s, 'search'); break
    case 'search': {
      const near = touching(s) > 0.35
      if (s.hold && s.gasp <= 0) { s.breath = Math.max(0, s.breath - FRISK.drain * dt); if (s.breath <= 0) { s.gasp = 0.9; s.nerve = clamp(s.nerve + 0.14); ev.push('bounce') } } else s.breath = Math.min(1, s.breath + FRISK.fill * dt)
      s.gasp = Math.max(0, s.gasp - dt)
      s.nerve = clamp(s.nerve + (near ? (s.hold && s.gasp <= 0 ? -0.16 : 0.32) : -0.03) * dt)
      if (s.i >= s.order.length) { if (s.pt >= FRISK.lastS) { go(s, 'pass'); s.call = {key: 'story.act3d.call.in', at: s.t, good: true}; ev.push('clap', 'objective') } break }
      const was = s.pt - dt, hit = pat(s) * 0.58
      if (was < hit && s.pt >= hit) { ev.push('tick'); if (s.order[s.i] === s.pick) { s.found = true; s.call = {key: 'story.act3d.call.caught', at: s.t + 0.5, good: false}; go(s, 'caught'); ev.push('bounce', 'objective'); break } }
      if (s.pt >= pat(s)) { s.i++; s.pt = 0 }
      break }
    case 'pass': if (s.pt >= FRISK.passS) { go(s, 'end'); ev.push('crowd-roar') } break
    case 'end': if (s.pt > 0.9 && s.pt - dt <= 0.9) { ev.push('crowd-roar', 'objective'); burst(s, 'spark', {u: 0.25, y: IN_END.y + 2.2, v: IN_END.v - 0.1 - GATE_V}, 26) } if (s.pt >= FRISK.endS) s.done = true; break
    case 'caught': if (s.pt >= FRISK.caughtS) go(s, 'led'); break
    // from outside he hears it start
    case 'led': if (s.pt > 1.6 && s.pt - dt <= 1.6) ev.push('crowd-roar'); if (s.pt >= FRISK.ledS) s.done = true; break
  }
  return ev
}

/** he has seen enough: the lens comes back to him */
function looked(s: FriskS): void { s.watch = null; s.pt = 0; s.from = null }
/** he tries a place: his hand goes there, his mate has something to say about it, nothing is decided */
export function friskPick(s: FriskS, k: Spot): ActCue[] { if (s.phase !== 'pick') return []; if (s.watch !== null) looked(s); s.pick = k; s.rear = !!PLACE[k].rear; if (!s.tried.includes(k)) s.tried.push(k); s.pt = 0; return ['tick'] }
export function friskTurn(s: FriskS): ActCue[] { if (s.phase !== 'pick') return []; if (s.watch !== null) looked(s); s.rear = !s.rear; s.pick = null; return ['tick'] }
/** the place is chosen: it goes in */
export function friskHide(s: FriskS): ActCue[] { if (s.phase !== 'pick' || !s.pick) return []; go(s, 'hide'); return ['clap'] }
export function friskHold(s: FriskS, on: boolean): ActCue[] { s.hold = on && s.phase === 'search'; return on ? ['tick'] : [] }
/** the next place in the row, for the keyboard and for "play with buttons" */
export function friskNext(s: FriskS, d: 1 | -1 = 1): ActCue[] { const i = s.pick ? SPOTS.indexOf(s.pick) : d > 0 ? -1 : 0; return friskPick(s, SPOTS[(i + d + SPOTS.length) % SPOTS.length]!) }
export const seen = (s: Pick<FriskS, 'rear'>): Spot[] => SPOTS.filter(k => !!PLACE[k].rear === s.rear)

/** which place a finger is on: the glass point laid on the plane he stands in */
export function spotAt(s: Pick<FriskS, 'rear'>, p: {u: number; y: number}): Spot | null {
  const best = seen(s).map(k => { const q = atBody(HERE, s.rear ? 0 : Math.PI, PLACE[k]); return {k, d: Math.hypot(q.u - p.u, q.y - p.y)} }).sort((a, b) => a.d - b.d)[0]!
  return best.d < 0.17 ? best.k : null
}
export function friskInput(s: FriskS, i: Touch3): ActCue[] {
  if (s.done) return []
  if (s.phase === 'search') return i.k === 'move' ? [] : friskHold(s, i.k === 'down')
  if (s.phase !== 'pick') return []
  // while he watches, a finger only moves it on, and only once the first man is through
  if (s.watch !== null) { if (i.k === 'down' && s.watch > turnS(0)) { looked(s); return ['tick'] } return [] }
  if (i.k === 'down') { s.from = i.p; return [] }
  if (i.k !== 'up' || !s.from) return []
  const dx = i.p.x - s.from.x; s.from = null
  if (Math.abs(dx) > 0.16) return friskTurn(s)
  const k = i.aim ? spotAt(s, i.aim) : null
  return k ? friskPick(s, k) : []
}
/** the tap way: his mate chooses for him, and he breathes when he should */
export function friskTap(s: FriskS): ActCue[] {
  s.assist = true
  if (s.watch !== null) { looked(s); return ['tick'] }
  if (s.phase === 'pick') return s.pick && SAFE.includes(s.pick) ? friskHide(s) : friskPick(s, SAFE[s.seed % SAFE.length]!)
  if (s.phase === 'search') { s.nerve = clamp(s.nerve - 0.1); return ['tick'] }
  return []
}

export const calmNow = (s: Pick<FriskS, 'nerve'>): boolean => s.nerve < FRISK.calm
export const friskStars = (s: FriskS): Stars => capped(s, (s.found || !s.pick || s.phase === 'pick' ? 0 : s.phase === 'end' ? (calmNow(s) ? 3 : 2) : 0) as Stars)

/* ─── the picture ─── */
/** where he picks: a few metres before the gate, its lamps behind him */
const HERE = {u: 0, v: 0}
function atBody(at: {u: number; v: number}, face: number, p: {r: number; y: number; f: number}): L3 { return {u: at.u + Math.cos(face) * p.r - Math.sin(face) * p.f, y: p.y, v: at.v + Math.sin(face) * p.r + Math.cos(face) * p.f} }
const ease = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const mix = (a: L3, b: L3, k: number): L3 => ({u: lerp(a.u, b.u, k), y: lerp(a.y, b.y, k), v: lerp(a.v, b.v, k)})
/** the act's own numbers → the ground behind the end */
const back = (p: L3): L3 => ({...p, v: p.v + GATE_V})

type Body = {at: {u: number; v: number}; face: number}
function body(s: FriskS): Body {
  switch (s.phase) {
    case 'pick': return {at: HERE, face: s.rear ? 0 : Math.PI}
    case 'hide': return {at: HERE, face: PLACE[s.pick!].rear ? 0 : Math.PI}
    case 'walk': return {at: {u: 0, v: FRISK.mark * ease(s.pt / FRISK.walkS)}, face: 0}
    case 'pass': { const k = clamp((s.pt - 0.7) / (FRISK.passS - 0.7)); return {at: {u: 0, v: FRISK.mark + 4.2 * k}, face: 0} }
    case 'led': { const k = clamp(s.pt / (FRISK.ledS * 0.95)); return {at: {u: (FRISK.van.u - 1.4) * k, v: lerp(FRISK.mark, FRISK.van.v, k)}, face: Math.atan2(-(FRISK.van.u - 1.4), FRISK.van.v - FRISK.mark)} }
    default: return {at: {u: 0, v: FRISK.mark}, face: 0}
  }
}
/** how far the hand is toward the place while he hides it: there, in, and a pat to be sure */
const reachIn = (s: FriskS): number => { const t = s.pt; return t < 0.6 ? ease(t / 0.6) : t < 1.35 ? 1 : t < 1.75 ? 1 - 0.12 * Math.abs(Math.sin((t - 1.35) * 15)) : ease((FRISK.hideS - t) / 0.35) }
const REST = {r: 0.24, y: 1.22, f: 0.36}

export function flareOf(s: FriskS): {at: L3; lit: number; big?: boolean; by: 'hero' | 'steward'} | null {
  const b = body(s)
  if (s.phase === 'pick') { const k = s.pick ? ease(s.pt / 0.35) : 0, a = atBody(b.at, b.face, REST), at0 = s.pick ? PLACE[s.pick] : REST, p = atBody(b.at, b.face, at0.y < 0.7 ? {r: at0.r * 1.6, y: 0.66, f: 0.22} : at0); return {at: back(mix(a, {...p, y: p.y + 0.04}, k * 0.86)), lit: 0, by: 'hero'} }
  if (s.phase === 'hide') { if (s.pt > 1.2) return null; const low = PLACE[s.pick!].y < 0.7, q = atBody(b.at, b.face, low ? {r: -0.16, y: 0.2, f: 0.4} : PLACE[s.pick!]); return {at: back({...q, y: q.y + 0.1 * (1 - ease((s.pt - 0.6) / 0.6))}), lit: 0, by: 'hero'} }
  // led away: it is in the steward's pocket, both his hands are on him
  if (s.phase === 'caught') { const h = stewardHand(s); return h ? {at: back({...h, y: h.y + 0.08}), lit: 0, by: 'steward'} : null }
  if (s.phase === 'end') return {at: {u: 0.25, y: IN_END.y + 2 + 0.05 * Math.sin(s.t * 3), v: IN_END.v - 0.18}, lit: ease((s.pt - 0.9) / 0.5), big: true, by: 'hero'}
  return null
}
function stewardHand(s: FriskS): L3 | null {
  if (s.phase !== 'caught' && s.phase !== 'led') return null
  const at = steward(s), p = atBody(HERE.u === 0 ? {u: 0, v: FRISK.mark} : HERE, 0, PLACE[s.pick!]), up = atBody(at.at, at.face, {r: 0.2, y: 1.78, f: 0.34})
  return s.phase === 'caught' ? mix(p, up, ease((s.pt - 0.35) / 0.6)) : atBody(at.at, at.face, {r: 0.3, y: 1.1, f: 0.3})
}
/** the search of one of the two, as the round itself has it: the same hands, the same lens */
const onOther = (s: FriskS): FriskS => { const q = queueAt(s.watch ?? 0); return {...s, lv: 0, phase: 'search', order: [...QUEUE[q.man]!], i: q.i, pt: q.pt, pick: null, nerve: 0, watch: null, two: false} }
/** the man at the gate: in front of him, or behind him for his back */
function steward(s: FriskS): Body {
  const front = {u: 0, v: FRISK.steward}, rear = {u: 0, v: 2 * FRISK.mark - FRISK.steward}
  if (s.phase === 'search' || s.phase === 'caught') {
    const k = s.order[Math.min(s.i, s.order.length - 1)]!, was = s.order[Math.max(0, s.i - 1)]!, to = s.i < s.order.length && PLACE[k].rear, from = s.i > 0 && PLACE[was].rear, m = s.phase === 'caught' ? 1 : ease(s.pt / (pat(s) * 0.45))
    // round him, never through him
    const a = lerp(from ? Math.PI : 0, to ? Math.PI : 0, m), R = FRISK.steward - FRISK.mark
    return {at: {u: -Math.sin(a) * R, v: FRISK.mark + Math.cos(a) * R}, face: a + Math.PI}
  }
  if (s.phase === 'pass') { const k = ease(s.pt / 0.7); return {at: {u: -1.15 * k, v: FRISK.steward}, face: lerp(Math.PI, Math.PI * 1.25, k)} }
  if (s.phase === 'led') { const h = body(s); return {at: atBody(h.at, h.face, {r: -0.3, y: 0, f: -0.42}), face: h.face} }
  return {at: s.phase === 'walk' ? front : rear.v < 0 ? rear : front, face: Math.PI}
}

export function friskHero(s: FriskS): ArenaActor {
  if (s.phase === 'end') return {at: {...IN_END}, face: Math.PI, pose: {speed: 0, grip: 1, mood: 'laugh', joy: 1, reachR: {u: 0.25, y: IN_END.y + 1.9, v: IN_END.v - 0.18}, reachL: s.pt > 0.9 ? {u: -0.34, y: IN_END.y + 1.84, v: IN_END.v - 0.12} : null}}
  const b = body(s), at = back({u: b.at.u, y: 0, v: b.at.v}), to = (p: {r: number; y: number; f: number}) => back(atBody(b.at, b.face, p))
  // for his foot he goes all the way down (half a kneel puts the arm through the leg)
  const low = s.pick === 'sole' || s.pick === 'sock' ? 1.67 : 0
  switch (s.phase) {
    case 'pick': { const k = s.pick ? ease(s.pt / 0.35) : 0; return {at, face: b.face, pose: {speed: 0, mood: s.pick ? 'smile' : 'warm', grip: 1, reachR: flareOf(s)!.at, lookDown: 0.25 * k}} }
    case 'hide': { const k = reachIn(s), a = atBody(b.at, b.face, REST), p = atBody(b.at, b.face, low ? {r: -0.16, y: 0.2, f: 0.4} : PLACE[s.pick!]); return {at, face: b.face, pose: {speed: 0, ...(low ? {lean: 0.42 * k, reachL: back(atBody(b.at, b.face, {r: -0.3, y: lerp(0.95, 0.3, k), f: 0.38}))} : {}), mood: s.pt > 1.4 ? 'laugh' : 'neutral', effort: 0.4, grip: s.pt < 1.2 ? 1 : 0, lookDown: 0.5 * k, crouch: low * k, reachR: s.pt > 1.9 ? null : back(mix(a, p, k))}} }
    case 'walk': return {at, face: b.face, pose: {speed: s.pt < FRISK.walkS * 0.95 ? 1.7 : 0, mood: 'neutral'}}
    case 'search': case 'caught': { const up = s.phase === 'caught' ? 1 - ease((s.pt - 0.7) / 0.6) : ease(s.i === 0 ? s.pt / 0.35 : 1), shake = Math.sin(s.t * 31) * 0.012 * s.nerve
      return {at, face: b.face, pose: {speed: 0, mood: s.phase === 'caught' ? 'surprised' : s.nerve > 0.6 ? 'worried' : 'neutral', panting: s.gasp > 0, reachR: up > 0.05 ? to({r: 0.3 + 0.36 * up, y: 1.0 + 0.4 * up + shake, f: 0.06}) : null, reachL: up > 0.05 ? to({r: -0.3 - 0.36 * up, y: 1.0 + 0.4 * up - shake, f: 0.06}) : null}} }
    case 'pass': return {at, face: b.face, pose: {speed: s.pt > 0.7 ? 1.9 : 0, mood: 'smile', joy: 0.8}}
    default: return {at, face: b.face, pose: {speed: 1.25, mood: 'worried', lookDown: 0.6, /* his wrists together in the small of his back */ grip: 0.7, reachR: to({r: 0.035, y: 1.0, f: -0.17}), reachL: to({r: -0.035, y: 1.05, f: -0.2})}}
  }
}
/** one of the two, in already: he waits for the others behind the gate */
const through = (n: 0 | 1): ArenaActor & {who: string} => ({who: `man:${n}`, at: back({u: -1.15 - 0.75 * n, y: 0, v: 8.7 + 0.5 * n}), face: Math.PI - 0.5 - 0.9 * n, pose: {speed: 0, mood: 'smile'}})
export function friskCast(s: FriskS): (ArenaActor & {who: string})[] {
  if (s.phase === 'end') return [{who: 'mate', at: {u: -0.8, y: IN_END.y, v: IN_END.v}, face: Math.PI - 0.25, pose: {speed: 0, celebrate: s.pt > 0.9, joy: 1, mood: 'laugh'}}]
  if (s.watch !== null) { const q = queueAt(s.watch), sub = onOther(s), hero = friskHero(sub), go = q.through; return [...friskCast(sub).filter(c => c.who === 'steward').map(c => (go > 0 ? {...c, pose: {speed: 0, gesture: 'point' as const, mood: 'warm' as const}} : c)), {who: 'mate', at: back({u: 0.98, y: 0, v: 0.45}), face: 0.2, pose: {speed: 0, mood: 'neutral', lean: 0.05}},
    {who: `man:${q.man}`, ...hero, at: {...hero.at, u: -0.9 * ease(go * 2.5), v: hero.at.v + 2.6 * go}, pose: go > 0 ? {speed: 1.9, mood: 'smile'} : hero.pose}, ...(q.man ? [through(0)] : [{who: 'man:1', at: back({u: -0.25 * (1 - go), y: 0, v: FRISK.mark - 1.7 * (1 - go)}), face: 0, pose: {speed: go > 0 ? 1.9 : 0, mood: 'neutral' as const}}])] }
  const w = steward(s), out: (ArenaActor & {who: string})[] = s.two ? [through(0), through(1)] : []
  let pose: ArenaActor['pose'] = {speed: 0, mood: 'neutral'}, aside = 0
  if (s.phase === 'search' && s.i < s.order.length) { const k = s.order[s.i]!, p = PLACE[k], on = ease(touching(s) * 1.4), away = atBody(w.at, w.face, {r: 0.2, y: 1.1, f: 0.3}), away2 = atBody(w.at, w.face, {r: -0.2, y: 1.1, f: 0.3}), m = Math.max(0.12, Math.abs(p.r))
    // for a leg he goes down on a knee beside the man, never bent double in front of him
    aside = k === 'sock' ? 0.5 * on : k === 'pocket' ? 0.36 * on : 0
    pose = {speed: s.pt < pat(s) * 0.4 && s.i > 0 && PLACE[s.order[s.i - 1]!].rear !== p.rear ? 1.2 : 0, knees: k === 'sock' && on > 0.45, crouch: 0, lookDown: 0.4, reachR: back(mix(away, atBody({u: 0, v: FRISK.mark}, 0, {...p, r: p.rear ? m : -m}), on)), reachL: back(mix(away2, atBody({u: 0, v: FRISK.mark}, 0, {...p, r: p.rear ? -m : m}), on))} }
  // the three he never reaches: he looks at the shoes, or he looks away
  else if (s.phase === 'search') pose = {speed: 0, lookDown: s.pick === 'sole' ? 0.9 : 0, mood: s.pick === 'sole' ? 'neutral' : 'worried'}
  else if (s.phase === 'caught') pose = {speed: 0, mood: 'proud', grip: s.pt > 0.3 ? 1 : 0, reachR: back(stewardHand(s)!)}
  else if (s.phase === 'pass') pose = {speed: 0, gesture: s.pt < 1.8 ? 'point' : null, mood: 'warm'}
  else if (s.phase === 'led') pose = {speed: 1.25, /* one hand round his arm, the other on his wrists */ grip: 0.8, reachR: back(atBody(body(s).at, body(s).face, {r: -0.2, y: 1.2, f: -0.1})), reachL: back(atBody(body(s).at, body(s).face, {r: 0.0, y: 1.04, f: -0.26})), mood: 'neutral'}
  out.push({who: 'steward', at: back({u: w.at.u + aside, y: 0, v: w.at.v}), face: w.face, pose})
  // his mate: at his shoulder while he chooses, through the gate first, and looking back
  const m = s.phase === 'pick' || s.phase === 'hide' ? {at: {u: 0.98, v: 0.45}, face: Math.PI - 0.75} : {at: {u: 1.35, v: 8.2}, face: Math.PI}
  out.push({who: 'mate', at: back({...m.at, y: 0}), face: m.face, pose: {speed: 0, mood: s.phase === 'caught' || s.phase === 'led' ? 'worried' : s.phase === 'hide' ? 'laugh' : 'smile', joy: 0.6}})
  return out
}
export function friskCam(s: FriskS, aspect: number): ArenaCam {
  const tall = aspect < 1, c = (at: L3, look: L3, fov: number, rate: number): ArenaCam => ({at: back(at), look: back(look), fov, rate})
  const b = body(s)
  if (s.watch !== null) { const k = friskCam(onOther(s), aspect); return {...k, rate: s.watch < 0.1 ? 9 : k.rate} }
  switch (s.phase) {
    case 'pick': return c({u: tall ? -0.04 : 0.4, y: 1.12, v: tall ? -3.2 : -3.2}, {u: tall ? -0.04 : 0.4, y: tall ? 0.8 : 0.86, v: 0}, tall ? 50 : 40, 6)
    case 'hide': { const p = PLACE[s.pick!]; return c({u: tall ? 0.35 : 0.6, y: Math.max(0.5, p.y * 0.5 + 0.55), v: tall ? -2.7 : -2.9}, {u: 0.05, y: lerp(0.9, p.y, 0.2), v: 0}, tall ? 50 : 42, 4) }
    case 'walk': return c({u: 0.75, y: 1.75, v: b.at.v - 2.7}, {u: 0, y: 1.25, v: b.at.v + 3}, tall ? 58 : 48, 4)
    // from behind him while the hands are at his front, and round to his face when they go behind his back
    case 'search': { const rear = s.i < s.order.length && PLACE[s.order[s.i]!].rear ? 1 : -1; return rear > 0 ? c({u: 1.35, y: 1.62, v: FRISK.mark + 2.1}, {u: 0, y: 1.12, v: FRISK.mark - 0.3}, tall ? 54 : 46, 3) : c({u: tall ? 2.6 : 2.4, y: 1.45, v: FRISK.mark - (tall ? 1.5 : 1.3)}, {u: 0, y: 0.95, v: FRISK.mark + 0.3}, tall ? 54 : 46, 3) }
    case 'caught': return c({u: 1.75, y: 1.5, v: FRISK.mark - 1.1}, {u: 0, y: 1.3, v: FRISK.mark + (s.i < s.order.length && PLACE[s.order[s.i]!].rear ? -0.3 : 0.5)}, tall ? 50 : 42, 5)
    case 'pass': return c({u: 0.9, y: 1.7, v: FRISK.mark - 2.9}, {u: 0, y: 1.35, v: FRISK.gateV + 2}, tall ? 56 : 48, 3)
    case 'led': return c({u: 2.2, y: 1.7, v: -2.4}, {u: b.at.u * 0.7 + 0.5, y: 1.25, v: 4.5}, tall ? 60 : 50, 2.5)
    default: return {at: {u: tall ? 0.35 : 1.1, y: IN_END.y + 1.1 + 0.35 * ease(s.pt / 3), v: IN_END.v - (tall ? 4.6 : 4.4) - 0.8 * ease(s.pt / 4)}, look: {u: 0, y: IN_END.y + 1.75, v: IN_END.v}, fov: tall ? 60 : 48, rate: 2}
  }
}

export const FRISK_DEF: Act3dDef<FriskS> = {
  kind: 'frisk',
  start: o => friskStart({level: o.level, act: o.act, seed: o.seed, watch: true}),
  step: friskStep, input: friskInput, tap: friskTap, stars: friskStars,
  result: s => { const st = friskStars(s); return s.phase === 'end' || s.found ? resultOf(st, {'act:gate-flare:in': s.found ? 'caught' : 'passed', 'act:gate-flare:where': s.pick!}) : resultOf(0, {}) },
  words: s => ({goal: `story.act3d.frisk.goal.${s.watch !== null ? 'watch' : s.phase === 'pick' ? 'pick' : s.phase === 'search' ? 'search' : 'wait'}`, hint: 'story.act3d.frisk.hint'}),
  say: s => {
    if (s.watch !== null) return s.watch < 3.6 ? {key: 'story.act3d.frisk.say.watch', who: 'mate'} : null
    if (s.phase === 'pick') return s.pick ? {key: `story.act3d.frisk.say.${s.pick}`, who: 'mate'} : s.pt < 4 ? {key: 'story.act3d.frisk.say.open', who: 'mate'} : null
    if (s.phase === 'search') return s.i === 0 ? {key: 'story.act3d.frisk.say.arms', who: 'steward'} : s.i >= s.order.length ? {key: s.pick === 'sole' ? 'story.act3d.frisk.say.shoes' : 'story.act3d.frisk.say.go', who: 'steward'} : null
    if (s.phase === 'caught') return s.pt > 0.6 ? {key: 'story.act3d.frisk.say.found', who: 'steward'} : null
    return s.phase === 'end' && s.pt > 1.6 ? {key: 'story.act3d.frisk.say.in', who: 'mate'} : null
  },
  meter: s => (s.phase === 'pick' ? 0 : s.phase === 'hide' ? 0.12 : s.phase === 'walk' ? 0.25 : s.phase === 'search' ? 0.3 + 0.55 * (s.i / s.order.length) : s.found ? 0.6 : 1),
  // the finger is read on the plane he stands in
  plane: s => (s.phase === 'pick' && s.watch === null ? {n: {u: 0, y: 0, v: 1}, d: GATE_V} : null),
  score: s => Math.round((1 - s.nerve) * 100),
  scene: s => ({k: 'frisk', set: s.phase === 'end' ? 'end' : 'gate', flare: flareOf(s), van: FRISK.van, roar: s.phase === 'end' ? ease((s.pt - 0.9) / 0.8) : 0}),
  hero: friskHero, cast: friskCast, cam: friskCam,
}
/** the dots on his body, for the glass (none once it is in) */
export const friskDots = (s: FriskS): {k: Spot; at: L3; on: boolean}[] => (s.phase !== 'pick' || s.watch !== null ? [] : seen(s).map(k => ({k, at: back(atBody(HERE, s.rear ? 0 : Math.PI, PLACE[k])), on: s.pick === k})))
