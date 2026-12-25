/**
 * LIFE · eye-level (chapters 25 and 27): the thumb is his height. Held here: every way of playing it comes to an end
 * (thumb, one touch, buttons, nothing at all), a lost one is always found and each of the six ways he is found can be
 * played to, a finger the phone takes loses nothing, one seed is one game, and the lens never stands in a body and always
 * has him and the thing he looks for in the frame of a phone.
 */
import {describe, expect, it} from 'vitest'
import {aside, folkAt, LEVEL, LEVEL_ID, LEVEL_PLUG, levelInput, levelStart, levelStars, levelStep, levelTap, type LevelS, type LevelScene} from '@/lib/life/hood/acts3d/level'
import type {L3} from '@/lib/life/hood/acts3d/types'
import {story3d} from '@/lib/life/hood/acts3d/shell3d'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {GUIDE_WORDS} from '@/lib/life/hood/acts/guide-words'

const DT = 1 / 30, D = LEVEL_PLUG.def, VS = ['father', 'third'] as const, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const make = (seed: number, v?: string, level = 1) => levelStart({act: LEVEL_ID as never, seed, level, v})
const run = (s: LevelS, each: (s: LevelS, i: number) => void, max = 130) => { for (let i = 0; !s.done && s.t < max; i++) { each(s, i); levelStep(s, DT) } return s }
const found = (s: LevelS) => D.result(s).flags['script:eye-level:found']
/** a hand that does what the place asks: a drag to the height, a sweep to the side, and then it keeps still */
const hand = (s: LevelS, o: {slow?: number} = {}) => { const wait = {n: 0}; return run(s, x => {
  if (x.phase !== 'look' && x.phase !== 'meet') return
  if (o.slow && wait.n++ < o.slow) return
  if (!x.thumb) { levelInput(x, {k: 'down', p: {x: 0.5, y: 0.5}}); return }
  const m = x.marks[Math.min(x.leg, 2)]!, low = x.phase === 'meet' ? x.v === 'father' : m.low, wantH = low ? 1 : 0, dy = (wantH - x.h) * 0.26, dx = x.phase === 'meet' ? 0 : -wrap(m.yaw - x.yaw) / 3.1
  if (Math.abs(dy) > 0.012 || Math.abs(dx) > 0.03) levelInput(x, {k: 'move', p: {x: x.thumb.x + Math.max(-0.04, Math.min(0.04, dx)), y: x.thumb.y + Math.max(-0.05, Math.min(0.05, dy))}}) }) }
/** a hand that only ever does one thing: stands and shouts, or kneels and calls the wrong way */
const stuck = (s: LevelS, h: 0 | 1, away: boolean) => run(s, x => { if (x.phase !== 'look') { if (x.phase === 'meet') levelTap(x); return } if (!x.thumb) levelInput(x, {k: 'down', p: {x: 0.5, y: 0.5}}); x.h = h; x.thumb!.h = h; x.thumb!.y0 = x.thumb!.y; if (away) { x.yaw = x.marks[Math.min(x.leg, 2)]!.yaw + 2; x.thumb!.yaw = x.yaw; x.thumb!.x0 = x.thumb!.x } })

describe('eye level · playing it', () => {
  it('a hand that goes to his height finds him itself, on every seed', () => { for (const v of VS) for (let seed = 1; seed < 25; seed++) { const s = hand(make(seed, v)); expect(s.done, `${v} ${seed}`).toBe(true); expect(found(s)).toBe(v === 'father' ? 'eyes' : 'whistle'); expect(levelStars(s), `${v} ${seed} ${s.worry}`).toBe(3); if (v === 'father') expect(s.shoe).toBe(true) } })
  it('after the last whistle of the big night: at night, no grandfather, no hand to hold, and he is found the same way', () => {
    for (let seed = 1; seed < 13; seed++) { const s = make(seed, 'late'), who = new Set<string>(), goals = new Set<string>(), said = new Set<string>()
      // (his film still has the hand in it, a minute ago; the count before he plays does not)
      expect(D.cast(s, true).some(c => c.who === 'kid')).toBe(true); expect(D.hero(s, true).pose.reachL).toBeTruthy(); expect(D.cast(s).some(c => c.who === 'kid')).toBe(false); expect(D.hero(s).pose.reachL).toBeFalsy()
      levelStep(s, DT); expect(s.phase).toBe('let'); expect(D.cast(s).some(c => c.who === 'kid')).toBe(false); expect(s.v).toBe('father')
      const t = hand(make(seed, 'late')); run(make(seed, 'late'), x => { if (x.t > 0) goals.add(D.words(x).goal); D.cast(x).forEach(c => who.add(c.who)); const b = D.say!(x); if (b) said.add(b.key) }, 30)
      expect(found(t), `${seed}`).toBe('eyes'); expect(levelStars(t)).toBe(3); expect(who.has('dad')).toBe(false); expect(goals.has('story.act3d.level.goal.with')).toBe(false); expect(said.has('story.act3d.level.say.dad')).toBe(false) }
    expect(D.clock!(make(1, 'late'))).toBeGreaterThan(21 * 60); expect(make(1, 'father').late).toBe(false)
    for (const k of ['story.act.eye-level.cut.1', 'story.act3d.do.eye-level', 'story.act3d.level.say.end.eyes']) expect(ACTS3D_WORDS[`${k}.late`], k).toBeTruthy()
    expect(Object.values(LEVEL_PLUG.words).filter(x => /go in\?/.test(x))).toHaveLength(1)
  })
  it('a slow hand finds him too, for two stars', () => { const s = hand(make(3, 'father'), {slow: 980}); expect(found(s)).toBe('eyes'); expect(levelStars(s)).toBe(2) })
  it('one touch at a time finishes it, and is never the best of it', () => { for (const v of VS) for (let seed = 1; seed < 12; seed++) { const s = run(make(seed, v), (x, i) => { if (i % 15 === 0) levelTap(x) }); expect(s.t, v).toBeLessThan(40); expect(found(s)).toBe(v === 'father' ? 'eyes' : 'whistle'); expect(levelStars(s)).toBe(2) } })
  it('the buttons alone finish it', () => { for (const v of VS) for (let seed = 1; seed < 12; seed++) {
    let held = ''; const s = run(make(seed, v), x => { const m = x.marks[Math.min(x.leg, 2)]!, low = x.phase === 'meet' ? v === 'father' : m.low, d = wrap(m.yaw - x.yaw), on = (id: string) => { expect(LEVEL_PLUG.controls.some(c => c.id === id)).toBe(true); return LEVEL_PLUG.shows(x, id) }
      if (held && (x.phase !== 'look' || Math.abs(d) < 0.15)) { LEVEL_PLUG.press(x, held, false); held = '' }
      if (x.phase !== 'look' && x.phase !== 'meet') return
      if (low ? x.h < 0.5 : x.h >= 0.5) { if (on(low ? 'down' : 'up') && x.aim.h === null) LEVEL_PLUG.press(x, low ? 'down' : 'up', true); return }
      if (x.phase === 'meet') { if (x.aim.h === null) LEVEL_PLUG.press(x, v === 'father' ? 'down' : 'up', true); return }
      if (x.aim.h !== null) return
      if (Math.abs(d) > 0.25) { const id = d > 0 ? 'left' : 'right'; if (held !== id && on(id)) { LEVEL_PLUG.press(x, id, true); held = id } return }
      const id = v === 'father' ? 'call' : 'whistle'; if (on(id)) LEVEL_PLUG.press(x, id, true) })
    expect(s.done, `${v} ${seed}`).toBe(true); expect(found(s)).toBe(v === 'father' ? 'eyes' : 'whistle'); expect(levelStars(s)).toBe(3) } })
})

describe('eye level · he is always found', () => {
  it('six ways, and each has its scene, its line and its number', () => {
    const got = {eyes: hand(make(2)), sung: stuck(make(2), 0, false), brought: stuck(make(2), 1, true), whistle: hand(make(2, 'third')), stood: run(make(2, 'third'), () => {}), bench: stuck(make(2, 'third'), 1, true)}
    for (const [k, s] of Object.entries(got)) { expect(s.done, k).toBe(true); expect(found(s)).toBe(k); expect(levelStars(s)).toBeGreaterThan(0); expect(ACTS3D_WORDS[LEVEL_PLUG.stat(s).key], k).toBeTruthy(); expect(story3d(LEVEL_ID as never, D.result(s)), k).toBe(`story.act.eye-level.story.${k}`); expect(D.cast(s).some(c => c.who === (s.v === 'father' ? 'kid' : 'dad')), k).toBe(true) } })
  it('nobody touches it: the child is brought, the old man comes from behind', () => { expect(found(run(make(5), () => {}))).toBe('brought'); expect(found(run(make(5, 'nonsense'), () => {}))).toBe('brought'); expect(found(run(make(5, 'third'), () => {}))).toBe('stood') })
  it('the name is not heard from up there, nor the whistle from down there', () => {
    for (const v of VS) { const s = make(4, v); while (s.phase === 'let') levelStep(s, DT); if (v === 'third') s.leg = 1; const m = s.marks[s.leg]!; s.yaw = m.yaw; s.h = m.low ? 0 : 1; LEVEL_PLUG.press(s, 'call', true); expect(s.wrong).toBe(1); expect(s.phase).toBe('look'); s.cool = 0; s.h = m.low ? 1 : 0; LEVEL_PLUG.press(s, 'call', true); expect(s.wrong).toBe(1); expect(v === 'father' ? s.phase : s.tries).toBe(v === 'father' ? 'walk' : 1) } })
  it('forty seconds are the most he looks alone, and nobody stands before a clock', () => { for (const v of VS) { const s = stuck(make(7, v), 1, true); expect(s.t).toBeLessThan(LEVEL.worryS + 12) } expect(LEVEL_PLUG.calm).toBe(true); expect(LEVEL_PLUG.count).toBeUndefined() })
})

describe('eye level · fair', () => {
  it('a finger the phone takes changes nothing', () => { for (const v of VS) { const s = make(6, v); while (s.phase === 'let') levelStep(s, DT); levelInput(s, {k: 'down', p: {x: 0.5, y: 0.3}}); levelInput(s, {k: 'move', p: {x: 0.4, y: 0.5}}); for (let i = 0; i < 12; i++) levelStep(s, DT); const h = s.h, yaw = s.yaw; LEVEL_PLUG.cancel(s); for (let i = 0; i < 40; i++) levelStep(s, DT); expect(s.h).toBeCloseTo(h, 6); expect(s.yaw).toBeCloseTo(yaw, 6); expect(s.called).toBe(0); levelInput(s, {k: 'down', p: {x: 0.9, y: 0.9}}); levelStep(s, DT); expect(s.h).toBeCloseTo(h, 6) } })
  it('one seed is one game, two are two', () => { for (const v of VS) { const a = make(9, v), b = make(9, v); for (let i = 0; i < 700; i++) { if (i % 20 === 0) { levelTap(a); levelTap(b) } levelStep(a, DT); levelStep(b, DT) } expect(JSON.stringify(D.scene(a))).toBe(JSON.stringify(D.scene(b))); expect(JSON.stringify(make(9, v).marks)).not.toBe(JSON.stringify(make(10, v).marks)) } })
  it('the two are two games: another place to look, another height, another voice', () => { const a = make(1), b = make(1, 'third'); expect(a.marks.map(m => m.low)).toEqual([true, true, true]); expect(b.marks.map(m => m.low)).toEqual([true, false, false]); expect(a.folk.every(f => f.sp === 0)).toBe(true); expect(b.folk.every(f => f.sp !== 0)).toBe(true); expect(D.clock!(a)).not.toBe(D.clock!(b)); expect(LEVEL_PLUG.entry(a)).not.toEqual(LEVEL_PLUG.entry(b)) })
  it('every line it can show is written', () => { for (const v of VS) for (const s of [make(3, v), make(4, v)]) run(s, (x, i) => { if (i % 40 === 0) levelTap(x); const w = D.words(x), b = D.say!(x); for (const k of [w.goal, w.hint, b?.key, x.call?.key]) if (k) expect(ACTS3D_WORDS[k], k).toBeTruthy(); const c = LEVEL_PLUG.cue(x, k => k); if (c.line) expect(GUIDE_WORDS[`story.act.cue.${c.line}`] ?? ACTS3D_WORDS[`story.act.cue.${c.line}`], c.line).toBeTruthy() }) })
})

describe('eye level · the picture', () => {
  const ASPECT = 390 / 844
  /** where a point falls on the glass (0..1), through the act's own lens */
  const glass = (s: LevelS, p: L3) => { const c = D.cam(s, ASPECT), f = {u: c.look.u - c.at.u, y: c.look.y - c.at.y, v: c.look.v - c.at.v}, n = Math.hypot(f.u, f.y, f.v), z = {u: f.u / n, y: f.y / n, v: f.v / n}, h = Math.hypot(z.u, z.v), r = {u: z.v / h, v: -z.u / h}, up = {u: -z.y * z.u / h, y: h, v: -z.y * z.v / h}, d = {u: p.u - c.at.u, y: p.y - c.at.y, v: p.v - c.at.v}, k = Math.tan(c.fov * Math.PI / 360)
    const depth = d.u * z.u + d.y * z.y + d.v * z.v; return {x: 0.5 + (d.u * r.u + d.v * r.v) / depth / k / ASPECT / 2, y: 0.5 - (d.u * up.u + d.y * up.y + d.v * up.v) / depth / k / 2, depth} }
  it('he is in the frame, and so is what he looks for once he looks at it; the lens is in nobody', () => {
    for (const v of VS) for (let seed = 1; seed < 9; seed++) run(make(seed, v), (s, i) => {
      if (i % 12 === 0) levelTap(s); if (i % 3) return
      const sc = D.scene(s) as LevelScene, c = D.cam(s, ASPECT), him = glass(s, {u: s.at.u, y: s.h > 0.5 ? 0.8 : 1.3, v: s.at.v}), tag = `${v} ${seed} ${s.phase} ${s.leg} ${s.t.toFixed(1)}`
      expect(c.at.y, tag).toBeGreaterThan(0.5); if (s.phase === 'look' || s.phase === 'end') { expect(him.depth, tag).toBeGreaterThan(1.2); expect(him.x, tag).toBeGreaterThan(0.02); expect(him.x, tag).toBeLessThan(0.98); expect(him.y, tag).toBeGreaterThan(0.05); expect(him.y, tag).toBeLessThan(0.98) }
      const out = {u: 0, v: 0}; for (const f of sc.folk) { folkAt(sc, f, s.t, out); expect(Math.hypot(out.u - c.at.u, out.v - c.at.v), tag).toBeGreaterThan(0.45); expect(Math.hypot(out.u - s.at.u, out.v - s.at.v), tag).toBeGreaterThan(0.9) }
      for (const a of D.cast(s)) if (s.phase !== 'let') expect(Math.hypot(a.at.u - c.at.u, a.at.v - c.at.v), `${tag} ${a.who}`).toBeGreaterThan(0.6)
      const m = s.marks[Math.min(s.leg, 2)]!; if (s.phase === 'look' && Math.abs(wrap(m.yaw - s.yaw)) < 0.03 && Math.abs(wrap(s.lens.az - s.yaw - Math.PI - Math.atan2(0.62, m.low ? 2.45 : 2.02))) < 0.02 && (m.low ? s.h > 0.97 : s.h < 0.03)) { const g = glass(s, {u: m.at.u, y: m.low ? 0.08 : m.k === 'paper' ? 2.05 : 1.7, v: m.at.v}); expect(g.x, tag).toBeGreaterThan(0.25); expect(g.x, tag).toBeLessThan(0.8); expect(g.y, tag).toBeGreaterThan(0.2); expect(g.y, tag).toBeLessThan(0.86) } }) })
  it('low, there is a way to see him between them; and they step back from the lens without a jump', () => {
    for (let seed = 1; seed < 20; seed++) { const s = make(seed), sc = D.scene(s) as LevelScene; for (const m of s.marks) for (const f of sc.folk) expect(Math.hypot(f.u - m.at.u, f.v - m.at.v)).toBeGreaterThan(0.7) }
    const s = make(3); while (s.phase === 'let') levelStep(s, DT); const p = {u: s.at.u + 1.2, v: s.at.v - 1.3}; let last = aside(D.scene(s) as LevelScene, p); for (let i = 0; i < 400; i++) { s.turn = 1; s.quiet = 0; levelStep(s, DT); if (s.phase !== 'look') break; const now = aside(D.scene(s) as LevelScene, p); expect(Math.hypot(now.u - last.u, now.v - last.v)).toBeLessThan(0.45); last = now } })
  it('nobody walks out of the place, and a face at the end is at his own height', () => { for (const v of VS) for (let seed = 1; seed < 40; seed++) for (const m of make(seed, v).marks) { expect(Math.abs(m.at.u)).toBeLessThan(6.6); expect(m.at.v).toBeGreaterThan(-9.5); expect(m.at.v).toBeLessThan(9) }
    const s = hand(make(1)), kid = D.cast(s).find(c => c.who === 'kid')!, him = D.hero(s); expect(him.pose.knees).toBe(true); expect(Math.hypot(kid.at.u - him.at.u, kid.at.v - him.at.v)).toBeCloseTo(s.hug ? 0.74 : 0.8, 1); expect(Math.hypot(kid.at.u - him.at.u, kid.at.v - him.at.v)).toBeGreaterThan(0.65); expect(Math.abs(wrap(kid.face - him.face - Math.PI))).toBeLessThan(0.3) })
})
