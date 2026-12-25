/**
 * LIFE · the acts in the street — NEAREST THE WALL (tile-flick; mini-games wave 7): bottle caps on the paving, him and the
 * other boy, three each. Nearest the wall takes the end, and every one of yours that is nearer than his best counts too.
 * Three ends. The finger is a finger on a cap: PULL it back, see the chalk line say where, and let go.
 *
 * The caps are bodies: they knock each other off, they come back off the bricks, they slow down in sand and run away on
 * wet stone. So there are always three things to want: the wall, his cap out of the way, and your own left alone.
 * (The cards at the swap table are thrown, `swap.ts`; these are pushed. Same wall, another hand.)
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaCam, type L3, type Stars} from './types'

export const CAPS = {
  wallV: 3.3, startV: 0.42, r: 0.07, side: 1.25, each: 3, ends: 3, /** a level game is not a lost one: they push again, at most so many times */ more: 2, limitS: 150, mu: 2.1, /** what each ground does to it */ sand: 2.3, wet: 0.42,
  back: 0.34, knock: 0.86, /** the furthest a full pull would send it on dry stone */ far: 4.4, near: 0.5, full: 0.34, lookS: 2.3, hisS: 0.95, turn: 0.62,
} as const
export type Cap = {mine: boolean; u: number; v: number; vu: number; vv: number; yaw: number; spin: number; out: boolean}
export type Patch = {k: 'sand' | 'wet'; u: number; v: number; r: number}
export type CapsS = Act3dState & {kind: 'caps'; phase: 'mine' | 'slide' | 'his' | 'measure' | 'end'; pt: number; end: number; caps: Cap[]; left: [number, number]; starts: boolean; score: [number, number]; got: [number, number]; patches: Patch[]
  pull: {x: number; y: number; dx: number; dy: number; on: boolean} | null; aim: {a: number; p: number} | null; charge: number | null; sway: number; best: number; bent: number; call: ActCall | null; bark: {key: string; at: number} | null; flickAt: number; hisAt: number; tick: number; next: () => number}

export function capsStart(o: {act: CapsS['act']; seed: number; level: number}): CapsS {
  const s: CapsS = {act: o.act, kind: 'caps', t: 0, done: false, lv: o.level, limit: CAPS.limitS, assist: false, fx: [], seed: o.seed, phase: 'mine', pt: 0, end: 0, caps: [], left: [CAPS.each, CAPS.each], starts: true, score: [0, 0], got: [0, 0], patches: [], pull: null, aim: null, charge: null, sway: 0, best: 9, bent: 0, call: null, bark: null, flickAt: -9, hisAt: -9, tick: 0, next: seeded(o.seed)}
  set(s); say(s, 'hello'); return s
}
const say = (s: CapsS, k: string) => { s.bark = {key: `story.act3d.caps.say.${k}`, at: s.t} }
const call = (s: CapsS, k: string, good: boolean) => { s.call = {key: `story.act3d.call.caps.${k}`, at: s.t, good} }
const go = (s: CapsS, p: CapsS['phase']) => { s.phase = p; s.pt = 0 }
/** the ground of each end: clean, then sand somebody dropped, then sand and a wet stone */
function set(s: CapsS): void {
  s.caps = []; s.left = [CAPS.each, CAPS.each]; s.got = [0, 0]; const side = s.next() < 0.5 ? -1 : 1
  s.patches = s.end === 0 ? [] : s.end === 1 ? [{k: 'sand', u: side * 0.35, v: 2.35, r: 0.5}] : [{k: 'wet', u: side * 0.42, v: 2.1, r: 0.52}, {k: 'sand', u: -side * 0.62, v: 2.5, r: 0.38}]
}
const live = (c: Cap) => !c.out
/** how far a cap is from the bricks */
export const gapOf = (c: Pick<Cap, 'v'>): number => Math.max(0, CAPS.wallV - CAPS.r - c.v)
/** who has it now, and by how many */
export function countEnd(caps: readonly Cap[]): [number, number] {
  const on = caps.filter(live), best = (m: boolean) => Math.min(9, ...on.filter(c => c.mine === m).map(gapOf)), a = best(true), b = best(false)
  if (a === b) return [0, 0]
  return a < b ? [on.filter(c => c.mine && gapOf(c) < b).length, 0] : [0, on.filter(c => !c.mine && gapOf(c) < a).length]
}
export const nearest = (s: Pick<CapsS, 'caps'>): Cap | null => s.caps.filter(live).sort((a, b) => gapOf(a) - gapOf(b))[0] ?? null
/** the push for a distance on dry stone */
export const pushFor = (d: number): number => Math.sqrt(2 * CAPS.mu * Math.max(0, d))
export const reachOf = (p: number): number => lerp(CAPS.near, CAPS.far, clamp(p))
const from = (mine: boolean) => ({u: mine ? 0 : 0.12, v: CAPS.startV})
function shoot(s: CapsS, mine: boolean, a: number, d: number): void {
  const f = from(mine), sp = pushFor(d); s.caps.push({mine, ...f, vu: Math.sin(a) * sp, vv: Math.cos(a) * sp, yaw: 0, spin: 9 * (s.next() - 0.5), out: false}); s.left[mine ? 0 : 1]--; if (mine) s.flickAt = s.t; else s.hisAt = s.t; go(s, 'slide')
}
/** the ground under it */
const groundAt = (s: Pick<CapsS, 'patches'>, u: number, v: number): number => { for (const p of s.patches) if (Math.hypot(u - p.u, v - p.v) < p.r) return p.k === 'sand' ? CAPS.sand : CAPS.wet; return 1 }
/** one small step of everything that slides */
export function slide(s: Pick<CapsS, 'caps' | 'patches'>, dt: number, met?: (k: 'wall' | 'cap' | 'out', c: Cap, hard: number) => void): boolean {
  let moving = false
  for (const c of s.caps) { if (c.out) continue; const sp = Math.hypot(c.vu, c.vv); if (sp < 0.02) { c.vu = c.vv = 0; continue }
    moving = true; const k = Math.max(0, sp - CAPS.mu * groundAt(s, c.u, c.v) * dt) / sp; c.vu *= k; c.vv *= k; c.u += c.vu * dt; c.v += c.vv * dt; c.yaw += c.spin * dt * sp
    if (c.v > CAPS.wallV - CAPS.r && c.vv > 0) { met?.('wall', c, c.vv); c.v = CAPS.wallV - CAPS.r; c.vv *= -CAPS.back; c.vu *= 0.7 }
    if (Math.abs(c.u) > CAPS.side + 0.25 || c.v < -0.2) { c.out = true; met?.('out', c, sp) } }
  for (let i = 0; i < s.caps.length; i++) for (let j = i + 1; j < s.caps.length; j++) { const a = s.caps[i]!, b = s.caps[j]!; if (a.out || b.out) continue; const du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv) || 1e-6; if (d >= 2 * CAPS.r) continue
    const nu = du / d, nv = dv / d, over = (2 * CAPS.r - d) / 2; a.u -= nu * over; a.v -= nv * over; b.u += nu * over; b.v += nv * over
    const rel = (a.vu - b.vu) * nu + (a.vv - b.vv) * nv; if (rel <= 0) continue; const q = rel * (1 + CAPS.knock) / 2; a.vu -= q * nu; a.vv -= q * nv; b.vu += q * nu; b.vv += q * nv; moving = true; met?.('cap', b, rel) }
  return moving
}
/** where a push would stop, bodies and all (the other boy thinks with it, the tap way too) */
export function wouldEnd(s: Pick<CapsS, 'caps' | 'patches'>, mine: boolean, a: number, d: number): {caps: Cap[]; me: Cap} {
  const f = from(mine), sp = pushFor(d), me: Cap = {mine, ...f, vu: Math.sin(a) * sp, vv: Math.cos(a) * sp, yaw: 0, spin: 0, out: false}, w = {caps: [...s.caps.map(c => ({...c})), me], patches: s.patches}
  for (let i = 0; i < 260 && slide(w, 1 / 50); i++) { /* it slides */ }
  return {caps: w.caps, me}
}
/** the push he would choose with a cool head: what it leaves counts, his own side first */
function think(s: CapsS, mine: boolean): {a: number; d: number} {
  let out = {a: 0, d: 2.8}, top = -99
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const a = -0.28 + 0.07 * i, d = 2.35 + 0.17 * j, w = wouldEnd(s, mine, a, d), [x, y] = countEnd(w.caps), v = (mine ? x - y : y - x) - gapOf(w.me) * 0.6 - (w.me.out ? 1 : 0); if (v > top) { top = v; out = {a, d} } }
  return out
}
export function capsStep(s: CapsS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt
  if (s.phase === 'mine') { s.sway = s.t; s.limit += dt; return ev }
  if (s.phase === 'slide') {
    let still = true
    for (let k = 0; k < 4; k++) if (slide(s, dt / 4, (what, c, hard) => {
      if (what === 'wall') { ev.push('bounce'); burst(s, 'dust', {u: c.u, y: 0.05, v: CAPS.wallV}, 8); if (hard > 1.5) { if (c.mine) s.bent++; call(s, 'hard', !c.mine) } }
      else if (what === 'cap') { if (s.t - s.tick > 0.08) { ev.push('coins'); s.tick = s.t } burst(s, 'spark', {u: c.u, y: 0.06, v: c.v}, 8); if (hard > 0.5) { const last = s.caps[s.caps.length - 1]!; if (last.mine !== c.mine) { call(s, last.mine ? 'knock' : 'knocked', last.mine); if (!last.mine) say(s, 'knock') } } }
      else call(s, 'gone', !c.mine)
    })) still = false
    if (!still || s.pt < 0.35) return ev
    const me = s.caps[s.caps.length - 1]!; if (me.mine && !me.out) { const g = gapOf(me); s.best = Math.min(s.best, g); if (g < 0.09) { call(s, 'kiss', true); ev.push('clap'); say(s, 'kiss') } }
    if (!s.left[0] && !s.left[1]) { s.got = countEnd(s.caps); go(s, 'measure'); ev.push('tick'); return ev }
    // turn about; whoever has none left waits
    const mine = me.mine ? s.left[1] === 0 : s.left[0] > 0; go(s, mine ? 'mine' : 'his'); return ev
  }
  if (s.phase === 'his') { if (s.pt > CAPS.hisS) { const w = think(s, false), off = 0.34 - 0.07 * s.lv - 0.05 * s.end; shoot(s, false, w.a + (s.next() - 0.5) * off * 0.32, w.d + (s.next() - 0.5) * off * 2.4); ev.push('step') } return ev }
  if (s.phase === 'measure') {
    if (s.pt - dt < 0.9 && s.pt >= 0.9) { s.score[0] += s.got[0]; s.score[1] += s.got[1]; const good = s.got[0] > 0; call(s, s.got[0] + s.got[1] === 0 ? 'even' : good ? (s.got[0] > 1 ? 'many' : 'one') : 'his', good); say(s, good ? 'yours' : 'mine'); ev.push(good ? 'coins' : 'objective', ...(good ? ['clap' as const] : [])) }
    if (s.pt > CAPS.lookS) { s.end++; if ((s.end >= CAPS.ends && (s.score[0] !== s.score[1] || s.end >= CAPS.ends + CAPS.more)) || s.t > s.limit) { const won = s.score[0] > s.score[1]; go(s, 'end'); call(s, won ? 'won' : 'lost', won); say(s, won ? 'won' : 'lost'); ev.push(won ? 'crowd-roar' : 'objective'); if (won) burst(s, 'confetti', {u: 0, y: 1, v: 0.9}, 24) } else { const first = s.got[0] > 0 ? false : true; set(s); s.starts = first; go(s, first ? 'mine' : 'his'); if (s.end < CAPS.ends) say(s, s.end === 1 ? 'sand' : 'wet') } }
    return ev
  }
  if (s.pt > 1.7) s.done = true
  return ev
}
const canPull = (s: CapsS) => !s.done && s.phase === 'mine' && s.left[0] > 0
export function capsInput(s: CapsS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (i.k === 'down') { if (canPull(s)) s.pull = {...i.p, dx: 0, dy: 0, on: false}; return [] }
  const d = s.pull; if (!d) return []; if (!canPull(s)) { s.pull = s.aim = null; return [] }
  const asp = clamp(i.aspect ?? 0.5, 0.35, 1.8); d.dx = (i.p.x - d.x) * asp; d.dy = i.p.y - d.y; const len = Math.hypot(d.dx, d.dy), was = s.aim?.p ?? 0; d.on = len > 0.03 && d.dy > 0.015
  s.aim = d.on ? {a: clamp(Math.atan2(-d.dx, Math.max(0.05, d.dy)) * 0.72, -0.62, 0.62), p: clamp((len - 0.03) / CAPS.full)} : null
  const ev: ActCue[] = s.aim && Math.floor(was * 9) !== Math.floor(s.aim.p * 9) ? ['tick'] : []
  if (i.k === 'up') { const a = s.aim; s.pull = s.aim = null; if (a) { shoot(s, true, a.a, reachOf(a.p)); return ['step'] } }
  return ev
}
/** the keys: a step of aim to a side; hold and let go */
export function capsAim(s: CapsS, by: number): ActCue[] { if (!canPull(s)) return []; s.aim = {a: clamp((s.aim?.a ?? 0) + by * 0.07, -0.62, 0.62), p: s.aim?.p ?? 0.35}; return ['tick'] }
export const chargeOf = (s: Pick<CapsS, 'charge' | 't'>): number => (s.charge === null ? 0 : 0.5 - 0.5 * Math.cos((s.t - s.charge) * 1.7))
/** something is in his hand to let go of: a cap pulled back, or the push held down */
export const heldCap = (s: Pick<CapsS, 'charge' | 'pull'>): boolean => s.charge !== null || !!s.pull?.on
export function capsHold(s: CapsS, on: boolean): ActCue[] { if (!canPull(s)) { s.charge = null; return [] } if (on) { s.charge = s.t; return [] } if (s.charge === null) return []; const p = chargeOf(s), a = s.aim?.a ?? 0; s.charge = null; s.aim = null; shoot(s, true, a, reachOf(p)); return ['step'] }
/** the tap way: a fair push, by itself */
export function capsTap(s: CapsS): ActCue[] { if (!canPull(s)) return []; s.assist = true; const w = think(s, true); s.pull = s.aim = null; shoot(s, true, w.a + (s.next() - 0.5) * 0.05, w.d + (s.next() - 0.5) * 0.3); return ['step'] }
export const capsStars = (s: CapsS): Stars => capped(s, (s.score[0] > s.score[1] ? (s.score[0] - s.score[1] >= 2 ? 3 : 2) : s.score[0] > 0 ? 1 : 0) as Stars)
/** the aim as he sees it: the line says where, and only so far how hard */
const lineOf = (s: CapsS): {from: L3; a: number; len: number; p: number} | null => { const p = s.charge !== null ? chargeOf(s) : s.aim?.p; return s.phase !== 'mine' || p === undefined || (!s.aim && s.charge === null) ? null : {from: {u: 0, y: 0, v: CAPS.startV}, a: s.aim?.a ?? 0, len: 0.35 + 1.25 * p, p} }

export const CAPS_DEF: Act3dDef<CapsS> = {
  kind: 'caps', start: o => capsStart(o), step: capsStep, input: capsInput, tap: capsTap, stars: capsStars,
  result: s => { const st = capsStars(s), won = s.score[0] > s.score[1]; return resultOf(st, {'script:F08:flick': won ? 'won' : s.bent >= 3 ? 'bent' : 'lost'}) },
  words: s => ({goal: `story.act3d.caps.goal.${s.phase === 'mine' ? (heldCap(s) ? 'let-go' : 'pull') : s.phase}`, hint: 'story.act3d.caps.hint'}),
  say: s => (s.bark && s.t - s.bark.at < 2.3 ? {key: s.bark.key, who: 'mate'} : null),
  meter: s => clamp((s.end + (CAPS.each * 2 - s.left[0] - s.left[1]) / (CAPS.each * 2)) / CAPS.ends), plane: () => null, score: s => s.score[0],
  scene: s => { const n = nearest(s), look = s.phase === 'measure'; return {k: 'caps', caps: s.caps.map(c => ({u: c.u, v: c.v, yaw: c.yaw, mine: c.mine, out: c.out, counts: look && !c.out && c.mine === (s.got[0] > 0) && s.got[0] + s.got[1] > 0 && gapOf(c) < Math.min(9, ...s.caps.filter(x => live(x) && x.mine !== c.mine).map(gapOf))})), left: [...s.left] as [number, number],
    ready: s.phase === 'mine' ? {u: 0, v: CAPS.startV - (s.charge !== null ? chargeOf(s) : s.aim?.p ?? 0) * 0.13, mine: true} : s.phase === 'his' ? {...from(false), mine: false} : null, line: lineOf(s), patches: s.patches, best: n && s.phase !== 'end' ? {u: n.u, v: n.v, mine: n.mine, gap: gapOf(n)} : null, look, score: [...s.score] as [number, number]} },
  hero: s => { const end = s.phase === 'end', won = s.score[0] > s.score[1], flick = s.t - s.flickAt < 0.35, mine = s.phase === 'mine' || flick
    return {at: {u: end ? -0.3 : -0.46, y: 0, v: 0}, face: end ? -2.3 : -0.18, pose: {speed: 0, knees: !end, lookDown: end ? 0 : 0.5, lean: s.phase === 'measure' ? 0.4 : 0.22, reachR: mine && !end ? {u: flick ? 0.02 : 0, y: 0.05, v: CAPS.startV - 0.08 - (s.charge !== null ? chargeOf(s) : s.aim?.p ?? 0) * 0.13 + (flick ? 0.12 : 0)} : null, grip: flick ? 0.1 : 0.6, celebrate: end && won, mood: end ? (won ? 'laugh' : 'worried') : s.call && s.t - s.call.at < 1.4 ? (s.call.good ? 'smile' : 'surprised') : 'neutral'}} },
  cast: s => { const end = s.phase === 'end', won = s.score[0] > s.score[1], flick = s.t - s.hisAt < 0.35, his = s.phase === 'his' || flick
    return [{who: 'mate', at: {u: end ? 0.46 : 0.67, y: 0, v: 0.02}, face: end ? 2.3 : 0.3, pose: {speed: 0, knees: !end, lookDown: end ? 0 : 0.45, lean: 0.2, reachL: his && !end ? {u: 0.12, y: 0.05, v: CAPS.startV - 0.06 + (flick ? 0.12 : 0)} : null, grip: 0.5, mood: end ? (won ? 'worried' : 'laugh') : s.call && s.t - s.call.at < 1.4 ? (s.call.good ? 'surprised' : 'laugh') : 'neutral', celebrate: end && !won}}] },
  cam: (s, aspect) => { const tall = aspect < 1, n = nearest(s), m: ArenaCam = s.phase === 'measure' ? {at: {u: (n?.u ?? 0) * 0.6, y: 1.25, v: 1.75}, look: {u: (n?.u ?? 0) * 0.6, y: 0, v: 2.72}, fov: tall ? 62 : 46, rate: 5} : s.phase === 'end' ? {at: {u: 0.25, y: 1.2, v: -2.2}, look: {u: 0.08, y: 0.95, v: 0}, fov: tall ? 62 : 48, rate: 2.6} : {at: {u: 0.1, y: 0.98, v: -0.86}, look: {u: 0.02, y: 0.1, v: 2.15}, fov: tall ? 56 : 42, rate: 5}; return m },
}
