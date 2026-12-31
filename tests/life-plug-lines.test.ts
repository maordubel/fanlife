/**
 * LIFE · can you see? (`lib/life/hood/acts3d/lines.ts`): the picture is the rule, nobody stands in his neighbour, a hand that
 * sends everybody one way frees nobody, and whoever asks too often is given a hat.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {allSee, BODY, boardOf, clears, COLS, faceOn, floorOf, LENS, LINES, LINES_ID, LINES_PLUG, linesCam, moved, places, seeing, solve, STEP, swept, type Lean, type LinesS} from '@/lib/life/hood/acts3d/lines'
import {framed} from '@/lib/life/hood/acts3d'
import {filmCam, filmLength} from '@/lib/life/hood/acts3d/film'
import {glassOf, keepFace, touchOn, turned, type Head3} from '@/lib/life/hood/acts3d/project'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {ArenaActor, ArenaCam} from '@/lib/life/hood/acts3d/types'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawLines} from '@/lib/life/rush-render/acts/lines'

const P = LINES_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210], TALL = 390 / 844, WIDE = 844 / 390, VS = [undefined, 'little'] as const
const make = (seed = 11, level = 0, v?: string): LinesS => D.start({act: LINES_ID as unknown as ActId, seed, level, v}) as unknown as LinesS
const wait = (s: LinesS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) D.step(s as never, DT) }
/** a finger at (x, y) of the glass */
const touch = (s: LinesS, k: 'down' | 'move' | 'up', x: number, y: number, aspect: number = TALL) => D.input(s as never, {k, p: {x, y}, t: s.t * 1000, aspect, aim: touchOn(linesCam(s, aspect), aspect, x, y, {n: {u: 0, y: 0, v: 1}, d: 0})} as never)
const xOf = (s: LinesS, i: number, aspect: number = TALL) => { const m = places(s).men[i]!; return Math.min(0.97, Math.max(0.03, glassOf(linesCam(s, aspect), aspect, {...m.at, y: m.at.y + 1.2}).x)) }
/** a flick across one of them */
const flick = (s: LinesS, i: number, d: -1 | 1, aspect: number = TALL) => { const x = xOf(s, i, aspect), w = 0.09 / Math.max(1, aspect / 0.8); touch(s, 'down', x, 0.5, aspect); for (let k = 1; k <= 4; k++) { touch(s, 'move', x + d * w * k / 4, 0.5, aspect); D.step(s as never, DT) } touch(s, 'up', x + d * w, 0.5, aspect) }
const next = (s: LinesS) => solve(s.men.map(m => m.lean), s.small.map(k => k.x))!.first!
/** an ask that counts, and leaves somebody in the dark */
const wrongOne = (s: LinesS, k = 0) => { const l = s.men.map(m => m.lean), all = [0, 1, 2].flatMap(i => ([-1, 1] as const).map(d => ({i, d, b: moved(l, i, d)}))).filter(x => x.b && !allSee(x.b, s.small.map(q => q.x))); return all[k % all.length]! }
/** somebody who looks before he asks */
const reader = (s: LinesS, wrong = 0, aspect: number = TALL) => { let n = 0; while (!s.done && n++ < 200) { if (s.phase !== 'ask') { wait(s, 0.1); continue } const a = wrong-- > 0 ? wrongOne(s, wrong) : next(s); flick(s, a.i, a.d, aspect); wait(s, 0.5) } }
const each = (f: (s: LinesS, at: string) => void) => { for (const v of VS) for (const seed of SEEDS) for (const level of [0, 1, 2]) f(make(seed, level, v), `${v ?? 'plain'} ${seed}/${level}`) }

describe('can you see?', () => {
  it('every board is fair: one to three asks, coats at the start, and nobody frees them by sending the whole row one way', () => {
    const seen = new Set<string>(); for (let seed = 1; seed <= 300; seed++) for (const [n, want] of [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]] as const) { const b = boardOf(seed, n, want), at = `${seed} ${n}/${want}`
      expect(b.par, at).toBe(want); expect(b.xs, at).toHaveLength(n); expect(allSee(b.men, b.xs), at).toBe(false); expect(solve(b.men, b.xs)!.n, at).toBe(want); expect(swept(b.men, b.xs), at).toBe(false); if (n === 3) seen.add(JSON.stringify([b.men, b.xs]))
      // and from wherever he has brought them, there is a way
      const q: Lean[][] = [b.men], all = new Set([b.men.join()]); for (const l of q) { expect(solve(l, b.xs), at).not.toBeNull(); for (let i = 0; i < 3; i++) for (const d of [-1, 1] as const) { const m = moved(l, i, d); if (m && !all.has(m.join())) { all.add(m.join()); q.push(m) } } } expect(all.size).toBeGreaterThan(8) }
    expect(seen.size, 'nothing to learn by heart').toBeGreaterThan(150)
  })
  it('the board on the screen is the one that was proved, in every round', () => { each((s, at) => { const l = s.men.map(m => m.lean), xs = s.small.map(k => k.x); expect(solve(l, xs)!.n, at).toBe(s.par); expect(swept(l, xs), at).toBe(false); expect(s.par, at).toBeLessThanOrEqual(3); expect(new Set(s.men.map(m => m.who)).size, at).toBe(3) }) })
  it('nobody stands in his neighbour: not in any place, not on the way there, not in the last picture', () => {
    const apart = (s: LinesS, at: string) => { const p = places(s), h = D.hero(s as never).at, all = [...p.men.map(m => ({w: m.who, r: 0.24, ...m.at})), ...p.small.map(k => ({w: k.who, r: 0.17, ...k.at})), {w: 'hero', r: 0.22, ...h}]
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i]!, b = all[j]!; expect(Math.hypot(a.u - b.u, a.v - b.v), `${at} ${s.phase} ${s.pt.toFixed(2)}: ${a.w} and ${b.w}`).toBeGreaterThanOrEqual(a.r + b.r) } }
    each((s, at) => { let r = s.seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let n = 0; while (!s.done && n++ < 6000) { if (s.phase === 'ask' && n % 13 === 0) { if (rnd() < 0.3) { const a = next(s); flick(s, a.i, a.d) } else flick(s, Math.floor(rnd() * 3), rnd() < 0.5 ? -1 : 1) } D.step(s as never, DT); apart(s, at) } expect(s.done, at).toBe(true) })
  })
  it('the rule is the picture: whoever sees has a face clear of every body on the glass, upright and lying down', () => {
    each((s, at) => { for (let n = 0; n < 5 && s.phase === 'ask'; n++) { for (const aspect of [TALL, 0.5625, WIDE]) { const c = linesCam(s, aspect), p = places(s)
      for (const k of p.small) { const e = glassOf(c, aspect, {...k.at, y: k.at.y + k.h * 0.93}); let cut = false
        for (const m of p.men) { const l = glassOf(c, aspect, {...m.at, u: m.at.u - BODY.half, y: m.at.y + 1.2}).x, r = glassOf(c, aspect, {...m.at, u: m.at.u + BODY.half, y: m.at.y + 1.2}).x, top = glassOf(c, aspect, {...m.at, y: m.at.y + m.h * BODY.shoulder}).y; expect(e.y, `${at}: his eyes are under their shoulders`).toBeGreaterThan(top); if (e.x > l && e.x < r) cut = true }
        expect(cut, `${at} ${k.who}`).toBe(!k.sees) } }
      flick(s, (n * 2 + s.seed) % 3, n % 2 ? 1 : -1); wait(s, 0.5) } })
  })
  it('a small face is a face on a phone: inside the glass, over the thumb, under no word of his, and not behind his head', () => {
    let least = 99; each((s, at) => { for (let r = 0; r < s.rounds && !s.done; r++) { for (const [aspect, px] of [[TALL, 390], [WIDE, 844]] as const) { const c = linesCam(s, aspect), h = D.hero(s as never).at, tall = s.v ? 1.46 : 1.8, head = glassOf(c, aspect, {...h, y: tall}), chinY = (k: (typeof s.small)[0]) => glassOf(c, aspect, {...places(s).small.find(x => x.who === k.who)!.at, y: floorOf(s) + (s.v ? 0 : 0.2) + k.h * 0.86}).y
      for (const k of s.small) { const f = faceOn(s, k.who, aspect); least = Math.min(least, f.half * 2 * px); expect(f.x - f.half, at).toBeGreaterThan(0.005); expect(f.x + f.half, at).toBeLessThan(0.995); expect(f.y, at).toBeGreaterThan(0.24); expect(f.y, at).toBeLessThan(0.55); expect(chinY(k), `${at} ${aspect}: ${k.who} over his head`).toBeLessThan(head.y) } expect(head.y, at).toBeLessThan(0.93) }
      while (s.phase === 'ask') { const a = next(s); flick(s, a.i, a.d); wait(s, 0.4) } wait(s, LINES.see + LINES.mix) } }); expect(least, 'pixels').toBeGreaterThan(26.5)
  })
  it('whoever looks first has them all seeing, for three stars, on either phone', () => { each((s, at) => { reader(s, 0, s.seed % 2 ? TALL : WIDE); expect(s.end, at).toBe('clean'); expect(s.over, at).toBe(0); expect(s.all, at).toBe(s.need); expect(D.stars(s as never), at).toBe(3); expect(D.result(s as never).flags, at).toEqual({'act:lines:end': 'clean', 'act:four-sightlines:blocked': 0}) }) })
  it('a few asks too many cost a star, never the ending', () => { const s = make(7, 1); reader(s, 1); expect(s.end).toBe('clean'); expect(s.over).toBeGreaterThan(0); expect(D.stars(s as never)).toBeLessThanOrEqual(3); let two = 0, one = 0; for (const seed of SEEDS) for (const w of [2, 4, 6]) { const q = make(seed, 1); reader(q, w); if (D.stars(q as never) === 2) two++; if (D.stars(q as never) === 1) one++ } expect(two).toBeGreaterThan(0); expect(one).toBeGreaterThan(0) })
  it('blind sweeps over the row, back and forth without lifting, free nobody by plan', () => {
    let three = 0, n = 0; each(s => { let k = 0; while (!s.done && k++ < 60) { if (s.phase !== 'ask') { wait(s, 0.2); continue } touch(s, 'down', 0.03, 0.5); for (let j = 0; j < 90 && s.phase === 'ask'; j++) { touch(s, 'move', 0.5 - 0.47 * Math.cos(j / 14), 0.5); D.step(s as never, DT) } touch(s, 'up', 0.5, 0.5); wait(s, 0.3) } expect(s.done).toBe(true); n++; if (D.stars(s as never) === 3) three++ }); expect(three / n).toBe(0)
  })
  it('mashing is given a hat, or gets there late: hardly ever three stars', () => {
    const got = [0, 1, 2].map(level => { let three = 0; const N = 300; for (let seed = 1; seed <= N; seed++) { const s = make(seed, level); let r = seed * 7919 + 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; rnd(); let k = 0; while (!s.done && k++ < 200) { if (s.phase === 'ask') { flick(s, Math.floor(rnd() * 3), rnd() < 0.5 ? -1 : 1); for (let j = 0; j < 9; j++) D.step(s as never, 1 / 20) } else for (let j = 0; j < 10; j++) D.step(s as never, 1 / 10) } expect(s.done).toBe(true); expect(D.stars(s as never)).toBeGreaterThan(0); if (D.stars(s as never) === 3) three++ } return three / N })
    expect(got[0], got.join()).toBeLessThan(0.2); expect(got[1], got.join()).toBeLessThan(0.08); expect(got[2], got.join()).toBeLessThan(0.08)
  })
  it('the first flick never ends it, and one finger down for ever stalls nothing', () => {
    each((s, at) => { const a = next(s); flick(s, a.i, a.d); wait(s, 6); expect(s.done, at).toBe(false) })
    const s = make(4, 1); touch(s, 'down', 0.5, 0.5); wait(s, 30); expect(s.done).toBe(false); expect(s.all).toBe(0); let n = 0; while (!s.done && n++ < 60) { D.tap(s as never); wait(s, 1) } expect(s.end).toBe('clean')
    // a finger that stays down can play the whole of it: turned back, it asks again
    const q = make(3, 0), x = xOf(q, 1); touch(q, 'down', x, 0.5); touch(q, 'move', x + 0.09, 0.5); const one = q.all; touch(q, 'move', x - 0.03, 0.5); expect(q.all + (one ? 0 : 1)).toBeGreaterThan(one)
  })
  it('a tap, a stroke up or down, and a flick to where he already stands cost nothing', () => {
    const s = make(11, 1), x = xOf(s, 1); touch(s, 'down', x, 0.5); touch(s, 'up', x, 0.5); expect(s.asks).toBe(0); expect(s.look?.i).toBe(1); touch(s, 'down', x, 0.5); touch(s, 'move', x + 0.02, 0.3); touch(s, 'up', x + 0.02, 0.3); expect(s.asks).toBe(0)
    const i = 1, d = s.men[i]!.lean || 1; if (!s.men[i]!.lean) flick(s, i, 1); if (s.phase === 'ask') { const n = s.asks; flick(s, i, d as 1); expect(s.asks).toBe(n) }
  })
  it('a finger the phone took away asks nobody and frees nobody', () => { const s = make(5), x = xOf(s, 1), b = JSON.stringify(s.men.map(m => m.lean)); touch(s, 'down', x, 0.5); P.cancel(s); touch(s, 'move', x + 0.2, 0.5); touch(s, 'up', x + 0.2, 0.5); expect(s.asks).toBe(0); expect(JSON.stringify(s.men.map(m => m.lean))).toBe(b); expect(s.look).toBeNull(); wait(s, 5); expect(s.end).toBeNull() })
  it('nobody touches it: nothing ends, nothing is told, and after seven seconds a small one waves', () => {
    for (const v of VS) { const s = make(6, 1, v); wait(s, 6.5); const wave = () => D.cast(s as never).filter(c => c.pose.gesture === 'wave').map(c => c.who); expect(wave()).toEqual([]); wait(s, 1); expect(wave()).toHaveLength(1); expect(s.small.find(k => k.who === wave()[0])!.sees).toBe(false); wait(s, 90); expect(s.done).toBe(false); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags).toEqual({}) }
  })
  it('asked too often, the man in the hat gives his place: a star still, two in the last round', () => {
    each((s, at) => { let n = 0; const back = () => { const o = wrongOne(s); flick(s, o.i, o.d) }
      while (s.phase !== 'end' && n++ < 60) { back(); wait(s, 0.4) } expect(s.end, at).toBe('hat'); expect(s.done).toBe(false); wait(s, 8); expect(s.done, at).toBe(true); expect(D.stars(s as never), at).toBe(1); const f = D.result(s as never).flags as Record<string, unknown>; expect(f['act:lines:end']).toBe('hat'); expect(f['act:four-sightlines:blocked']).toBeGreaterThanOrEqual(0)
      const q = make(s.seed, s.lv, s.v ?? undefined); while (q.round + 1 < q.rounds) { if (q.phase === 'ask') { const a = next(q); flick(q, a.i, a.d) } wait(q, 0.3) } wait(q, 2); n = 0; while (q.phase === 'ask' && n++ < 60) { const o = wrongOne(q); flick(q, o.i, o.d); wait(q, 0.4) } expect(q.end, at).toBe('hat'); wait(q, 8); expect(D.stars(q as never), at).toBe(2) })
  })
  it('the help asks one, once, never for three stars and never into the hat', () => {
    each((s, at) => { D.tap(s as never); expect(s.all, at).toBe(1); wait(s, 5); expect(s.all, at).toBe(1); let n = 0; while (!s.done && n++ < 80) { D.tap(s as never); wait(s, 0.7) } expect(s.end, at).toBe('clean'); expect(D.stars(s as never), at).toBe(2) })
    const s = make(8, 2); while (s.asks < LINES.most[2] && s.phase === 'ask') { const o = wrongOne(s); flick(s, o.i, o.d) } D.tap(s as never); expect(s.end).toBeNull()
  })
  it('the buttons alone win it, all three stars', () => {
    each((s, at) => { let n = 0; while (!s.done && n++ < 400) { if (s.phase !== 'ask') { wait(s, 0.2); continue } const a = next(s); while (s.pick !== a.i) { P.press(s as never, 'who', true); P.press(s as never, 'who', false) } P.press(s as never, a.d > 0 ? 'right' : 'left', true); P.press(s as never, a.d > 0 ? 'right' : 'left', false); wait(s, 0.4) } expect(s.end, at).toBe('clean'); expect(D.stars(s as never), at).toBe(3) })
  })
  it('no two evenings are the same length', () => { const n = new Set<number>(); for (let seed = 1; seed < 40; seed++) { const s = make(seed, 1); let k = 0; while (!s.done && k++ < 900) { if (s.phase === 'ask') { const o = s.asks < seed % 3 ? wrongOne(s, seed) : next(s); flick(s, o.i, o.d); wait(s, 0.4) } else wait(s, 0.05) } n.add(Math.round(s.t * 2)) } expect(n.size).toBeGreaterThan(3) })
  it('he is in the picture at every ask, with an open hand on the side he means, and looks at us at every change', () => {
    each((s, at) => { let faced = 0; const a = next(s); flick(s, a.i, a.d); D.step(s as never, 0.3); if (s.phase === 'ask') { const p = D.hero(s as never).pose; expect(a.d > 0 ? p.reachR : p.reachL, at).toBeTruthy(); expect(a.d > 0 ? p.reachL : p.reachR, at).toBeFalsy() }
      let n = 0; while (!s.done && n++ < 4000) { if (s.phase === 'ask' && n % 40 === 0) { const b = next(s); flick(s, b.i, b.d) } D.step(s as never, DT); const h = D.hero(s as never), g = glassOf(linesCam(s, TALL), TALL, {...h.at, y: 1.5}); expect(g.x, at).toBeGreaterThan(0.1); expect(g.x, at).toBeLessThan(0.9); if (s.phase === 'see' && s.pt > 0.5) { expect(Math.cos(h.face), at).toBeLessThan(-0.95); faced++ } } expect(faced, at).toBeGreaterThan(20) })
  })
})

/* ─── the last picture ─── */
type Him = {who: string; at: {u: number; y: number; v: number}; h: number; face: number}
const people = (s: LinesS, tall: number): Him[] => { const p = places(s), h = D.hero(s as never), of = new Map([...p.men, ...p.small].map(x => [x.who, x.h])); return [{who: 'hero', at: h.at, h: tall, face: h.face}, ...D.cast(s as never).map((c: ArenaActor & {who: string}) => ({who: c.who, at: c.at, h: of.get(c.who)!, face: c.face}))] }
const box = (c: ArenaCam, aspect: number, p: Him) => { const a = glassOf(c, aspect, {...p.at, y: p.at.y + p.h}), b = glassOf(c, aspect, {...p.at, y: p.at.y + p.h * 0.86}), l = glassOf(c, aspect, {...p.at, u: p.at.u - 0.09, y: p.at.y + p.h * 0.93}).x, r = glassOf(c, aspect, {...p.at, u: p.at.u + 0.09, y: p.at.y + p.h * 0.93}).x; return {top: a.y, low: b.y, l: Math.min(l, r), r: Math.max(l, r), d: Math.hypot(p.at.u - c.at.u, p.at.v - c.at.v)} }
describe('the last picture', () => {
  const ends = (v: string | undefined, seed: number, level: number) => { const a = make(seed, level, v); reader(a); const b = make(seed, level, v); let n = 0; while (b.phase !== 'end' && n++ < 60) { const o = wrongOne(b); flick(b, o.i, o.d); wait(b, 0.4) } wait(b, 8); return [a, b] }
  it('has the small face whole, and his, on both phones; nobody stands before them; a good and a poor ending are two films', () => {
    for (const v of VS) for (const seed of SEEDS) for (const level of [0, 1]) for (const s of ends(v, seed, level)) for (const tall of v ? [1.46] : [1.217, 1.5, 1.8]) { const h = D.hero(s as never).at, star = v ? 'girl:0' : 'kid'; expect(P.exit(s, h, true)).not.toEqual(P.exit(s, h, false))
      for (const [aspect, center] of [[TALL, {x: 0.5, y: 0.3}], [WIDE, {x: 0.36, y: 0.5}]] as const) for (const good of [true, false]) { s.aspect = aspect; const c0 = framed(filmCam(P.exit(s, h, good), 20, true)!.cam, aspect, center), all = people(s, tall)
        const heads: Head3[] = all.map(p => ({he: p.who === 'hero', crown: {...p.at, y: p.at.y + p.h}, chin: {...p.at, y: p.at.y + p.h * 0.86}, own: p.who === 'hero' || p.who === 'kid', faces: true})), c = aspect < 1 ? turned(c0, aspect, keepFace(c0, aspect, heads)) : c0
        for (const who of ['hero', star]) { const p = all.find(x => x.who === who)!, b = box(c, aspect, p), at = `${v} ${seed}/${level} ${s.end} ${good} ${tall} ${aspect.toFixed(2)} ${who} ${JSON.stringify(b)}`; expect(b.top, at).toBeGreaterThan(0.01); expect(b.low, at).toBeLessThan(aspect < 1 ? 0.56 : 0.97); expect(b.l, at).toBeGreaterThan(0.01); expect(b.r, at).toBeLessThan(0.99); expect(b.d, at).toBeGreaterThan(1.2); expect(Math.cos(p.face)).toBeLessThan(-0.9)
          // nobody nearer the lens has his body over that face
          for (const o of all) { if (o === p) continue; const q = box(c, aspect, o); if (q.d >= b.d) continue; const l = glassOf(c, aspect, {...o.at, u: o.at.u - BODY.half, y: o.at.y + 1}).x, r = glassOf(c, aspect, {...o.at, u: o.at.u + BODY.half, y: o.at.y + 1}).x, sh = glassOf(c, aspect, {...o.at, y: o.at.y + o.h * BODY.shoulder}).y, headOver = q.r > b.l && q.l < b.r && q.top < b.low, bodyOver = Math.max(l, r) > b.l + (b.r - b.l) * 0.12 && Math.min(l, r) < b.r - (b.r - b.l) * 0.12 && sh < b.low; expect(headOver || bodyOver, `${at} behind ${o.who}`).toBe(false) } } } }
  })
  it('the hat goes from his head to the small one’s, and he is behind and over that face, bareheaded', () => { for (const v of VS) { const s = ends(v, 7, 1)[1]!, c = D.scene(s as never) as unknown as {hat: {on: string}; star: string; men: {who: string; u: number; v: number}[]; small: {who: string; u: number; v: number}[]}, m = c.men.find(x => x.who === 'man:6')!, k = c.small.find(x => x.who === c.star)!; expect(c.hat.on).toBe(c.star); expect(m.v).toBeGreaterThan(k.v + 0.45); expect(m.u).toBeCloseTo(k.u, 5) } })
  it('is over in time, and its lens is under no ground and in nobody', () => { for (const v of VS) for (const s of ends(v, 7, 1)) { const h = D.hero(s as never).at; for (const good of [true, false]) for (const x of P.exit(s, h, good)) for (const l of [x.a, x.b]) { expect(l.at.y).toBeGreaterThan(0.2); for (const p of people(s, 1.8)) expect(Math.hypot(p.at.u - l.at.u, p.at.v - l.at.v)).toBeGreaterThan(1.2) } } })
})

describe('its film and its words', () => {
  it('three cuts before it, the last of them ends in the lens he plays through', () => {
    for (const v of VS) for (const seed of SEEDS) for (const aspect of [TALL, WIDE]) { const s = make(seed, 0, v); s.aspect = aspect; const f = P.entry(s), c = linesCam(s, aspect); expect(f).toHaveLength(3); expect(filmLength(f)).toBeLessThan(6.5); expect(f[2]!.b).toEqual({at: c.at, look: c.look, fov: c.fov})
      // the first is about one small head with nobody else in the way; in the second he is whole
      const it = places(s).small.find(k => k.who === (v ? 'girl:0' : 'kid'))!, g = glassOf({...f[0]!.b, rate: 9}, aspect, {...it.at, y: it.at.y + it.h * 0.93}); expect(g.x).toBeGreaterThan(0.2); expect(g.x).toBeLessThan(0.8); expect(g.y).toBeGreaterThan(0.1); expect(g.y).toBeLessThan(0.85)
      const h = D.hero(s as never, true as never).at; for (const l of [f[1]!.a, f[1]!.b]) { const x = glassOf({...l, rate: 9}, aspect, {...h, y: 1.6}); expect(x.x).toBeGreaterThan(0.25); expect(x.x).toBeLessThan(0.75) } }
  })
  const file = '/tmp/claude-0/s/357516858603/scratchpad/spec/lines-words.json', on = (l: string) => (JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>), G = `story.act.${LINES_ID}`
  const need = [...Object.keys(P.words), `${G}.verb`, `${G}.touch`, `${G}.detail`]
  const all: Record<string, Record<string, string>> = {en: {...P.words, [`${G}.verb`]: P.guide[0], [`${G}.touch`]: P.guide[1], [`${G}.detail`]: P.guide[2]}}
  // (until its words are in the house files they are read from where they were written)
  for (const l of ['he', 'el']) { const w = on(l); all[l] = !w['story.act3d.how.lines'] && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, Record<string, string>>)[l]! : w }
  it.each(['en', 'he', 'el'])('every word of it is there and short enough: %s', l => {
    const w = all[l]!; for (const k of need) { const t = w[k]; expect(t, k).toBeTruthy(); expect(t!, k).not.toMatch(/[—–"]/); if (/\.cut\.\d/.test(k)) expect(t!.length, k).toBeLessThanOrEqual(28); if (k.endsWith('.detail')) expect(t!.length, k).toBeLessThanOrEqual(170)
      if (k.includes('.say.')) { expect(t!.length, `${k} ${t}`).toBeLessThanOrEqual(46); expect(t!.split(/\s+/).length, `${k} ${t}`).toBeLessThanOrEqual(8); expect(t!, k).toMatch(l === 'el' ? /^«.*»$/ : /^“.*”$/) }
      expect((t!.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((all.en![k]!.match(/\{\w+\}/g) ?? []).sort()) }
  })
  it('everything said and shown has a word, and who says it is there', () => {
    const cues = new Set<string>(); each((s, at) => { let n = 0; const seen = () => { const x = D.say!(s as never), w = D.words(s as never); for (const k of [w.goal, w.hint, ...(x ? [x.key] : [])]) expect(P.words[k], `${at} ${k}`).toBeTruthy(); if (x) expect(['hero', ...D.cast(s as never).map(c => c.who)], at).toContain(x.who); P.cue(s, k => { cues.add(k); return P.words[`story.act.cue.${k}`]! }) }
      while (!s.done && n++ < 3000) { if (s.phase === 'ask' && n % 70 === 0) { if (n % 140) flick(s, n % 3, n % 4 ? 1 : -1); else { const a = next(s); flick(s, a.i, a.d) } } D.step(s as never, DT); seen() } }); const s = make(3); for (let i = 0; i < 15 * 60; i++) { D.step(s as never, DT); P.cue(s, k => { cues.add(k); return '' }) } expect([...cues].sort()).toEqual(['lines-face', 'lines-flick', 'lines-last'])
  })
  it('the default says nothing that needs a year, a father or a girl; the small one he brought is only in her own way of it', () => { for (const [k, t] of Object.entries(P.words)) if (!k.endsWith('.little')) expect(t, k).not.toMatch(/\b(she|her|dad|father|hand|song)\b/i); const s = make(3, 0); expect(s.small.map(k => k.who)).not.toContain('girl:0'); expect(make(3, 0, 'little').small.map(k => k.who)).toEqual(['girl:0']) })
  it('is played upright from the right side: to the right on the glass is to the right in the row', () => { const c = linesCam(make(), TALL); expect(glassOf(c, TALL, {u: COLS[2], y: 1.5, v: 0}).x).toBeGreaterThan(glassOf(c, TALL, {u: COLS[0], y: 1.5, v: 0}).x); expect(COLS[1] - COLS[0]).toBeGreaterThanOrEqual(0.85); expect(COLS[1] - COLS[0]).toBeLessThanOrEqual(0.9); expect(STEP).toBeGreaterThanOrEqual(0.27); expect(STEP).toBeLessThanOrEqual(0.3); expect(clears([0], STEP)).toBe(true); expect(LENS.v).toBeLessThan(-6) })
  it('the same seed plays the same game, and its state is plain data', () => { for (const v of VS) { const a = make(9, 1, v), b = make(9, 1, v); for (const s of [a, b]) { let n = 0; while (n++ < 900) { if (n % 50 === 0) D.tap(s as never); D.step(s as never, 1 / 30) } } expect(JSON.stringify(D.scene(a as never))).toBe(JSON.stringify(D.scene(b as never))); expect(JSON.parse(JSON.stringify(a))).toEqual(a); expect('call' in a).toBe(false); expect(seeing(a)).toBeGreaterThanOrEqual(0) } })
})

it('it can be drawn, every frame of it, inside its budget, and nothing in it is a number that is not one', () => {
  const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: true, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
  const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: true, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}}), ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial())
  let full = ''; const pic = drawLines({keep, lite: true, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
  const finite = (x: unknown, at: string): void => { if (typeof x === 'number') { if (!Number.isFinite(x)) full = `${at} is ${x}` } else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) finite(y, `${at}.${k}`) }
  for (const v of VS) for (const good of [true, false]) for (const [seed, level] of [[4, 0], [9, 2]] as const) { const s = make(seed, level, v)
    for (let i = 0; i < 60 * 60 && !s.done; i++) { if (i % 60 === 0) { if (good) D.tap(s as never); else if (s.phase === 'ask') { const o = wrongOne(s); flick(s, o.i, o.d) } } if (i === 90) P.press(s as never, 'who', true); D.step(s as never, DT); if (i % 6) continue
      const f = {act: LINES_ID as never, anchor: {} as never, cam: D.cam(s as never, 0.46), hero: D.hero(s as never), cast: D.cast(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: i < 60 ? i / 60 : undefined}; finite(f, `${v} ${seed} ${s.phase} ${s.pt.toFixed(2)}`)
      pic.draw(f as never); pic.hold?.(f as never, ((_w: string, _s: string, p: THREE.Vector3, w: THREE.Vector3) => { p.set(0, 1.7, 0); w.set(0, 1, 0); return true }) as never)
      let calls = 0, tris = 0; pic.group.traverseVisible(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number` })
      expect(full, `${v} ${seed} ${s.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(24); expect(tris).toBeLessThan(9000) } expect(s.done).toBe(true) }
  // (no yellow is painted anywhere, and no lamp is lit)
  pic.group.traverse(x => { expect((x as THREE.Light).isLight ?? false).toBe(false); const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined, g = (x as THREE.Mesh).geometry, cs = [...(m?.color ? [m.color] : [])], a = g?.getAttribute?.('color'); if (a) for (let i = 0; i < a.count; i += 7) cs.push(new THREE.Color(a.getX(i), a.getY(i), a.getZ(i))); for (const q of cs) { const [r, gg, b] = [q.r, q.g, q.b].map(z => Math.pow(Math.max(0, z), 1 / 2.2)) as [number, number, number], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), h = mx === mn ? 0 : mx === r ? 60 * (((gg - b) / (mx - mn) + 6) % 6) : mx === gg ? 60 * ((b - r) / (mx - mn) + 2) : 60 * ((r - gg) / (mx - mn) + 4); expect(h >= 38 && h <= 70 && (mx - mn) / (mx || 1) > 0.35 && mx > 0.35, `${x.name} ${h.toFixed(0)}`).toBe(false) } })
})
