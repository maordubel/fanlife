/**
 * LIFE · not a coin more (`lib/life/hood/acts3d/tin.ts`): whoever watches the circles stops on the last one, whoever slides all the
 * way spills three, laughs and plays on, a coin on the edge can still be taken back, and nobody is hurried, stalled or told off.
 */
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {circleAt, endOf, FINDS, FISTS, lipOf, PLACE, TIN, TIN_ID, TIN_PLUG, tinAt, tinCam, tinHands, tinStars, type TinS, type TinWay} from '@/lib/life/hood/acts3d/tin'
import {TEMPO} from '@/lib/life/hood/acts3d/film'
import {changes} from '@/lib/life/hood/acts3d/handed'
import {framed} from '@/lib/life/hood/acts3d'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {SFX} from '@/lib/life/hood/sfx'
import type {ArenaActor, ArenaCam, L3} from '@/lib/life/hood/acts3d/types'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawTin} from '@/lib/life/rush-render/acts/tin'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanGrip, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {readRig} from '@/lib/life/rush-render/human/rig'
import type {ActId} from '@/lib/life/hood/story/script/types'

const P = TIN_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210], WAYS: readonly TinWay[] = ['batteries', 'one', 'window', 'fund'], TALL = 390 / 844, LONG = 844 / 390
const make = (v: TinWay = 'fund', seed = 11, level = 0): TinS => D.start({act: TIN_ID as ActId, seed, level, ...(v === 'fund' ? {} : {v})}) as unknown as TinS
const step = (s: TinS) => D.step(s as never, DT), wait = (s: TinS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) step(s) }
const touch = (s: TinS, k: 'down' | 'move' | 'up', x: number, aspect = TALL) => D.input(s as never, {k, p: {x, y: 0.8}, t: s.t * 1000, aim: null, aspect} as never)
const press = (s: TinS, id: string, on: boolean) => P.press(s as never, id, on), flags = (s: TinS) => D.result(s as never).flags, stars = (s: TinS) => D.stars(s as never)
/** what is still to be filled in this row */
const missing = (s: TinS) => s.rows[s.row]! - s.n
/** he slides over the lip, watches, and comes back when the last circle is taken; `late` seconds after it is, `far` over the lip */
function careful(s: TinS, o: {late?: number; far?: number; x0?: number; aspect?: number} = {}, until: (s: TinS) => boolean = q => q.done): void {
  const x0 = o.x0 ?? 0.3, A = o.aspect ?? TALL; let full = 0
  for (let i = 0; i < 60 * 200 && !until(s); i++) {
    const want = s.phase === 'pour' && (s.v === 'window' ? s.left > 0 : missing(s) > 0); full = want ? 0 : full + DT
    if (want && !s.down) touch(s, 'down', x0, A)
    if (s.down && s.phase === 'pour') { const x = want || full <= (o.late ?? 0.2) ? x0 + (TIN.lip + 0.01 + (o.far ?? 0)) * s.fac / (A > 1 ? 2 : 1) : null; if (x === null) touch(s, 'up', x0, A); else touch(s, 'move', x, A) }
    step(s)
  }
}

describe('not a coin more', () => {
  it('whoever watches the circles and comes back when the last is taken is exact, at every level and in every way of it', () => {
    for (const v of WAYS) for (const seed of SEEDS) for (const level of [0, 1, 2]) {
      const s = make(v, seed, level); careful(s); const at = `${v}/${seed}/${level}`; expect(s.done, at).toBe(true); expect(stars(s), at).toBe(3)
      expect(endOf(s), at).toBe(v === 'window' && s.own < 6 ? 'short' : 'exact'); expect(flags(s)['act:tin:end'], at).toBe(endOf(s)); expect(Object.keys(flags(s))[0]).toBe('act:tin:end')
    }
  })
  it('it is as easy near the edge of the glass, and with the phone on its side', () => {
    for (const [x0, aspect] of [[0.78, TALL], [0.86, TALL], [0.1, TALL], [0.5, LONG], [0.9, LONG]] as const) { const s = make('fund', 7, 1); careful(s, {x0, aspect}); expect(stars(s), `${x0} ${aspect}`).toBe(3) }
    // and from there the thumb still gets it a good way over
    const s = make(); touch(s, 'down', 0.86); touch(s, 'move', 0.995); wait(s, 0.5); expect(s.k!).toBeGreaterThan(0.2)
  })
  it('slow to see it costs one or two, and that is two stars', () => {
    let near = 0; for (const seed of SEEDS) { const s = make('fund', seed, 1); careful(s, {late: 1.0}); expect(s.done).toBe(true); if (endOf(s) === 'near') { near++; expect(stars(s)).toBe(2); expect(flags(s)['act:tin:end']).toBe('near') } } expect(near).toBeLessThan(SEEDS.length + 1)
    const s = make('fund', 3, 0); let once = false; careful(s, {}, q => q.done || (!once && q.phase === 'gather')); once = true; expect(s.extras).toBe(0)
    const t = make('fund', 5, 0); touch(t, 'down', 0.3); touch(t, 'move', 0.42); while (t.extra < 1) step(t); touch(t, 'up', 0.42); careful(t); expect(t.extras).toBe(1); expect(endOf(t)).toBe('near'); expect(stars(t)).toBe(2)
  })
  it('a wild first slide is a joke: three too many wedge it, they are swept back in, and the round goes on', () => {
    for (const v of ['batteries', 'fund'] as const) { const s = make(v, 9, 0), had = s.full; touch(s, 'down', 0.2); touch(s, 'move', 0.95); while (s.phase === 'pour') { step(s); expect(s.extra).toBeLessThanOrEqual(3) }
      expect(s.extra).toBe(3); expect(s.phase).toBe('gather'); expect(s.done).toBe(false); touch(s, 'up', 0.95); while (s.phase === 'gather') step(s); expect(s.left).toBe(had - s.rows[0]!); expect(s.phase).toBe('find'); careful(s); expect(s.done).toBe(true); expect(endOf(s)).toBe('heap'); expect(stars(s)).toBe(1) }
  })
  it('a coin that leans over the lip can be taken back, and past its weight it cannot', () => {
    for (const level of [0, 1, 2]) { const s = make('fund', 4, level); s.touched = true; touch(s, 'down', 0.3); touch(s, 'move', 0.4); while (s.p < TIN.gone[level]! - 0.08) step(s); touch(s, 'up', 0.4); wait(s, 1); expect(s.ids).toBe(0); expect(s.p).toBe(0)
      touch(s, 'down', 0.3); touch(s, 'move', 0.4); while (s.p < TIN.gone[level]! + 0.03) step(s); touch(s, 'up', 0.4); wait(s, 1); expect(s.ids).toBe(1) }
  })
  it('the further he slides the faster they come, and at the same place they go on coming', () => {
    const time = (x: number) => { const s = make('fund', 3, 0); s.touched = true; touch(s, 'down', 0.2); touch(s, 'move', x); while (s.ids < 1) step(s); const t = s.t; while (s.ids < 3) step(s); return (s.t - t) / 2 }
    expect(time(0.3)).toBeGreaterThan(0.95); expect(time(0.3)).toBeLessThan(1.1); expect(time(0.52)).toBeLessThan(0.34); expect(time(0.4)).toBeLessThan(time(0.32))
    // and it leans more and more to give them
    const s = make('fund', 3, 1), a = lipOf(s); careful(s, {}, q => q.row === 1 && q.phase === 'pour'); expect(lipOf(s)).toBeGreaterThan(a + 5); expect(lipOf({left: 0, full: 9})).toBe(TIN.empty)
  })
  it('no finger: the first one shows what the tin does, and then nobody hurries him; no star, and not a word of it later', () => {
    for (const v of WAYS) { const s = make(v); wait(s, 90); expect(s.done).toBe(false); expect(s.ids).toBe(v === 'one' ? 0 : 1); expect(s.extras).toBe(0); expect(stars(s)).toBe(0); expect(flags(s)).toEqual({}) }
  })
  it('one finger held for ever, at any place, ends the game by itself and wins nothing', () => {
    for (const v of WAYS) for (const x of [0.305, 0.4, 0.55, 0.95]) for (const level of [0, 2]) { const s = make(v, 8, level); touch(s, 'down', 0.2); touch(s, 'move', x); wait(s, 120); expect(s.done, `${v} ${x}`).toBe(true); expect(stars(s), `${v} ${x} ${level}`).toBeLessThanOrEqual(v === 'window' && x < 0.4 ? 3 : 1); if (v !== 'window') expect(endOf(s)).toBe('heap') }
    // held where nothing comes it stays where it is, and nothing is lost
    const s = make(); touch(s, 'down', 0.3); touch(s, 'move', 0.33); wait(s, 60); expect(s.ids).toBe(0); expect(s.done).toBe(false)
    // and a button that is never let go
    for (const id of ['tip', 'more']) { const q = make('fund', 3, 1); press(q, id, true); wait(q, 120); expect(q.done).toBe(true); expect(endOf(q)).toBe('heap') }
  })
  it('a blind sweep from side to side, and mashing the glass or the buttons, does not win it', () => {
    let won = 0; for (const seed of SEEDS) for (const beat of [0.7, 1.3, 2.1, 3.3]) { const s = make('fund', seed, 1); touch(s, 'down', 0.3); for (let i = 0; i < 60 * 120 && !s.done; i++) { touch(s, 'move', 0.3 + 0.3 * (0.5 - 0.5 * Math.cos((s.t * Math.PI * 2) / beat))); step(s) } if (s.done && stars(s) === 3) won++ } expect(won).toBe(0)
    const m = make('fund', 3, 0); m.touched = true; for (let i = 0; i < 60 * 30; i++) { if (i % 12 === 0) press(m, 'tip', true); if (i % 12 === 6) press(m, 'tip', false); step(m) } expect(m.ids).toBe(0)
    const g = make('fund', 3, 0); for (let i = 0; i < 60 * 30; i++) { if (i % 10 === 0) touch(g, 'down', 0.3); if (i % 10 === 2) touch(g, 'move', 0.9); if (i % 10 === 5) touch(g, 'up', 0.9); step(g) } expect(g.ids).toBe(0)
  })
  it('the buttons alone win it, the toffee with them', () => {
    for (const v of WAYS) for (const seed of SEEDS) { const s = make(v, seed, 1); for (let i = 0; i < 60 * 200 && !s.done; i++) { const want = s.phase === 'pour' && (v === 'window' ? s.left > 0 : missing(s) > 0); if (want !== (s.btn === 'tip')) press(s, 'tip', want); step(s) } expect(s.done).toBe(true); expect(stars(s), `${v} ${seed}`).toBe(3) }
  })
  it('help is one coin a press, does not stop at the last circle by itself, gives the tin back at the next touch, and never gets three stars', () => {
    for (const v of WAYS) { const s = make(v, 6, 1); let n = 0; while (!s.done && n++ < 200) { if (s.phase === 'pour' && !s.auto && (v === 'window' ? s.left > 0 : missing(s) > 0)) { const had = s.ids; D.tap(s as never); wait(s, 0.9); if (s.jam !== 'stuck') expect(s.ids).toBeLessThanOrEqual(had + 1) } else wait(s, 0.2) } expect(s.done, v).toBe(true); expect(stars(s), v).toBe(2) }
    const s = make('fund', 6, 0); let n = 0; while (!s.done && n++ < 400) { D.tap(s as never); wait(s, 0.5) } expect(endOf(s)).toBe('heap'); expect(stars(s)).toBe(1)
    const q = make('fund', 6, 0); wait(q, 2.2); D.tap(q as never); wait(q, 0.1); touch(q, 'down', 0.3); expect(q.auto).toBe(null); wait(q, 3); expect(q.ids).toBe(1)
  })
  it('a finger the system took away wins nothing and loses nothing: the coin on the edge goes back in', () => {
    const s = make('fund', 4, 0); touch(s, 'down', 0.3); touch(s, 'move', 0.4); while (s.p < 0.95) step(s); P.cancel(s as never); wait(s, 2); expect(s.ids).toBe(0); expect(s.down).toBe(false)
    press(s, 'more', true); while (s.p < 0.95) step(s); P.cancel(s as never); wait(s, 2); expect(s.ids).toBe(0); expect(s.btn).toBe(null)
  })
  it('the toffee: held over long enough it is knocked loose, let go of it waits, and level 0 has none', () => {
    for (const v of ['batteries', 'fund'] as const) { const s = make(v, 5, 1); careful(s, {}, q => q.jam === 'stuck'); touch(s, 'up', 0.3); const n = s.n; wait(s, 20); expect(s.jam).toBe('stuck'); expect(s.n).toBe(n); touch(s, 'down', 0.3); touch(s, 'move', 0.4); const heard: string[] = []; while (s.jam === 'stuck') heard.push(...step(s)); expect(heard.filter(x => x === 'mat')).toHaveLength(2); expect(s.n).toBe(n); const t = s.t; while (s.n === n) step(s); expect(s.t - t).toBeGreaterThan(TIN.grace[1]!) }
    const s = make('batteries', 5, 0); expect(s.rows).toHaveLength(2); careful(s); expect(s.jam).toBe('no'); expect(make('batteries', 5, 1).rows[2]).toBe(1)
  })
  it('one coin out of a full tin: best of three, a miss goes back, and his hand comes nearer', () => {
    const miss = (s: TinS) => { touch(s, 'down', 0.3); touch(s, 'move', 0.6); while (s.extra < 1) step(s); touch(s, 'up', 0.6); while (s.phase !== 'pour' && s.phase !== 'end' || s.extra) step(s) }
    const hand = (s: TinS) => D.cast!(s as never)[0]!.pose.reachL!.u
    for (let n = 0; n < 4; n++) { const s = make('one', 3, 1), full = s.left; let was = hand(s); for (let i = 0; i < n; i++) { miss(s); if (i < 2) { expect(s.left).toBe(full); expect(s.coins).toHaveLength(0); expect(hand(s)).toBeGreaterThan(was); was = hand(s) } } careful(s); expect(s.missed).toBe(n); expect(stars(s)).toBe([3, 2, 1, 1][n]); expect(endOf(s)).toBe(n < 3 ? 'exact' : 'heap') }
  })
  it('the window: what counts is that each lies down by itself; what is missing is what he never had', () => {
    const owns = new Set<number>(); for (let seed = 1; seed < 60; seed++) { const s = make('window', seed, 1); owns.add(s.own); careful(s); expect(flags(s)).toEqual({'act:tin:end': s.own === 6 ? 'exact' : 'short', 'script:F03:gap': 6 - s.own, 'script:F03:counted': s.own}); expect(s.coins.map(c => c.spot)).toEqual(Array.from({length: s.own}, (_, i) => i)); expect(s.extras).toBe(0) } expect([...owns].sort()).toEqual([3, 4, 5, 6])
    const s = make('window', 4, 1); careful(s, {far: 0.2}); expect(s.done).toBe(true); expect(s.coins).toHaveLength(s.own); expect(stars(s)).toBe(1); expect(s.flat).toBeLessThan(s.own)
    for (const v of ['batteries', 'one', 'fund'] as const) { const q = make(v); careful(q); expect(Object.keys(flags(q)).some(k => k.startsWith('script:'))).toBe(false) }
  })
  it('every ending is reached by playing, and every find is found', () => {
    const seen = new Set<string>(), found = new Set<unknown>(); for (let seed = 1; seed < 40; seed++) { const s = make('fund', seed, 0); careful(s, {late: seed % 3 === 0 ? 1.2 : 0.2}); seen.add(endOf(s)); found.add(flags(s)['act:tin:found']) } const w = make('window', 3, 0); careful(w); for (let seed = 1; seed < 9; seed++) { const q = make('window', seed, 0); careful(q); seen.add(endOf(q)) }
    const h = make('fund', 2, 0); touch(h, 'down', 0.2); touch(h, 'move', 0.9); wait(h, 60); seen.add(endOf(h)); const n = make('fund', 5, 0); touch(n, 'down', 0.3); touch(n, 'move', 0.42); while (n.extra < 1) step(n); touch(n, 'up', 0.42); careful(n); seen.add(endOf(n))
    expect([...seen].sort()).toEqual(['exact', 'heap', 'near', 'short']); expect([...found].sort()).toEqual([...FINDS].sort())
  })
  it('no two evenings are as long: the seed counts the circles and the coins', () => {
    const last = (seed: number, level: number) => { const s = make('fund', seed, level); careful(s); return Math.round(s.t) }; const all = SEEDS.map(x => last(x, 1)); expect(new Set(all).size).toBeGreaterThan(3); for (const t of all) { expect(t).toBeGreaterThan(15); expect(t).toBeLessThan(60) }
    const a = make('fund', 7, 1), b = make('fund', 7, 1); careful(a); careful(b); expect(a).toEqual(b)
  })
  it('the scale ends on the last circle, one note each; one too many says something else', () => {
    const s = make('fund', 7, 1), heard: string[] = []; s.touched = true; touch(s, 'down', 0.3); touch(s, 'move', 0.41); while (s.phase === 'pour') heard.push(...step(s)); const n = s.rows[0]!; expect(heard.filter(x => x.startsWith('note-'))).toEqual(Array.from({length: n}, (_, i) => `note-${8 - n + i + 1}`)); expect(heard.filter(x => x === 'bounce')).toHaveLength(3); for (const x of heard) expect(x in SFX, x).toBe(true)
  })
})

/* ─── what is seen ─── */
/** every moment of a game, played by whoever watches, by whoever spills, by the help and by nobody */
function moments(v: TinWay, see: (s: TinS, at: string) => void, every = 6, levels: readonly number[] = [0, 2]): void {
  for (const level of levels) for (const how of ['careful', 'wild', 'help', 'none'] as const) { const s = make(v, 9, level); let i = 0, full = 0
    while (!s.done && s.t < (how === 'none' ? 6 : 90)) { const want = s.phase === 'pour' && (v === 'window' ? s.left > 0 : missing(s) > 0); full = want ? 0 : full + 1
      if (how === 'careful') { if (want && !s.down) touch(s, 'down', 0.3); if (s.down) touch(s, want || full < 10 ? 'move' : 'up', 0.4) } else if (how === 'wild') { if (!s.down) touch(s, 'down', 0.2); touch(s, 'move', 0.8) } else if (how === 'help' && i % 60 === 0) D.tap(s as never)
      step(s); if (i++ % every === 0) see(s, `${v} ${how} ${level} ${s.phase} ${s.t.toFixed(1)}`) } }
}
const BODY: Readonly<Record<TinWay, readonly number[]>> = {batteries: [1.16, 1.27], one: [1.27], window: [1.33], fund: [1.42, 1.76]}
/** the lens to somebody, as the engine asks it: the upper part of him, a head's room beyond the near plane (rush-render/lens.ts) */
const away = (c: ArenaCam, a: L3, tall: number) => { let m = 9; for (let i = 0; i <= 10; i++) { const y = a.y + tall * (0.62 + 0.038 * i); m = Math.min(m, Math.hypot(c.at.u - a.u, c.at.y - y, c.at.v - a.v)) } return m }

describe('what is seen of it', () => {
  it('his whole face, the tin, every circle and the hand that sweeps are on the glass, over the thumb, upright and lying down', () => {
    for (const v of WAYS) for (const tall of BODY[v]) for (let seed = 1; seed < 12; seed++) for (const aspect of [TALL, 0.56, LONG]) { const s = make(v, seed, 2), c = tinCam(s, aspect), q = PLACE[v], g = (p: L3) => glassOf(c, aspect, p), at = `${v} ${tall} ${aspect.toFixed(2)}`, wide = aspect > 1
      const crown = g({u: 0, y: q.step + tall + 0.02, v: 0}), chin = g({u: 0, y: q.step + tall * 0.86, v: 0.08}); expect(crown.y, at).toBeGreaterThan(0.07); expect(crown.x, at).toBeGreaterThan(0.14); expect(crown.x, at).toBeLessThan(0.86)
      for (const tilt of [0, 38, 80]) { const m = g(tinAt(v, tilt, 0, q.h)); expect(m.y, at).toBeGreaterThan(chin.y + 0.02); for (const h of Object.values(tinHands(v, tilt))) { expect(g(h).x, at).toBeGreaterThan(0.03) } }
      s.rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const o = circleAt(v, s.rows, r, i), p = g({...o, v: o.v + 0.024 * q.z}), l = g({...o, u: o.u + 0.024 * q.z}), rr = g({...o, u: o.u - 0.024 * q.z}); expect(p.y, at).toBeLessThan(wide ? 0.82 : 0.75); expect(p.y, at).toBeGreaterThan(chin.y + 0.05); expect(l.x, at).toBeGreaterThan(0.04); expect(rr.x, at).toBeLessThan(0.96); if (!wide) expect((rr.x - l.x) * 844 * aspect, at).toBeGreaterThan(23)
        // the tin does not stand on what he fills
        expect(o.v - 0.024 * q.z, at).toBeGreaterThan(q.tv + q.r - 0.002) } }) }
  })
  it('whoever stands with him is never so near the lens that he is not drawn, in any moment', () => {
    for (const v of WAYS) for (const aspect of [TALL, LONG]) moments(v, (s, at) => { s.aspect = aspect; const c = D.cam(s as never, aspect) as ArenaCam; for (const a of D.cast!(s as never)) expect(away(c, a.at, 1.78), at).toBeGreaterThan(1.1) }, 30, [0])
    for (const v of WAYS) for (const aspect of [TALL, LONG]) { const s = make(v); s.aspect = aspect; for (const x of [...P.entry(s as never), ...P.exit(s as never, {u: 0, y: PLACE[v].step, v: 0}, true), ...P.exit(s as never, {u: 0, y: PLACE[v].step, v: 0}, false)]) for (const k of [x.a, x.b]) for (const a of D.cast!(s as never, true)) expect(away({...k, rate: 1}, a.at, 1.78), v).toBeGreaterThan(1.1) }
  })
  it('every number of every moment is a number', () => {
    const sane = (x: unknown, at: string): void => { if (typeof x === 'number') { if (!Number.isFinite(x)) throw new Error(`${at}: ${x}`) } else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) sane(y, `${at} ${k}`) }
    for (const v of WAYS) moments(v, (s, at) => { for (const film of [false, true]) sane([D.scene(s as never), D.hero(s as never, film), D.cast!(s as never, film), D.cam(s as never, TALL), D.cam(s as never, LONG), D.meter(s as never)], at); D.say!(s as never); D.words(s as never); P.stat(s as never) })
  })
  it('its film: two or three shots on the track’s beat, and another picture for every ending', () => {
    expect(TEMPO[P.track]).toBeGreaterThan(60)
    for (const v of WAYS) for (const aspect of [TALL, LONG]) { const s = make(v); s.aspect = aspect; const f = P.entry(s as never); expect(f).toHaveLength(3); const n = f.reduce((k, x) => k + x.s, 0); expect(n).toBeGreaterThan(2.5); expect(n).toBeLessThan(6.2); for (const x of f) { if (x.cue) expect(x.cue in SFX).toBe(true); for (const k of [x.a, x.b]) { expect(k.at.y).toBeGreaterThan(0.2); expect(Math.hypot(k.at.u - k.look.u, k.at.y - k.look.y, k.at.v - k.look.v), v).toBeGreaterThan(0.6) } } const h = {u: 0, y: PLACE[v].step, v: 0}; expect(P.exit(s as never, h, true)).not.toEqual(P.exit(s as never, h, false)) }
    const e = make('window', 3); e.phase = 'end'; e.own = 4; const a = P.exit(e as never, {u: 0, y: 0.125, v: 0}, true); e.own = 6; expect(P.exit(e as never, {u: 0, y: 0.125, v: 0}, true)).not.toEqual(a)
  })
  it('in the last picture his whole head is on the glass, over the card, on both glasses, whatever became of it', () => {
    for (const v of WAYS) for (const tall of BODY[v]) for (const aspect of [TALL, LONG]) for (const end of v === 'window' ? ['exact', 'short'] : v === 'one' ? ['exact', 'heap'] : ['exact', 'near', 'heap']) { const s = make(v, 3); s.aspect = aspect; s.phase = 'end'; s.pt = 2.6; s.extras = end === 'near' ? 1 : end === 'heap' ? 4 : 0; s.missed = v === 'one' && end === 'heap' ? 3 : 0; s.own = end === 'short' ? 4 : 6; s.n = s.v === 'window' ? s.own : s.rows.at(-1)!; expect(endOf(s)).toBe(end)
      const last = P.exit(s as never, {u: 0, y: PLACE[v].step, v: 0}, tinStars({...s, touched: true}) >= 2).at(-1)!; for (const k of [last.a, last.b]) for (const [u, y, w] of [[-0.1, tall + 0.02], [0.1, tall + 0.02], [-0.1, tall * 0.86], [0.1, tall * 0.86], /* and whoever is with him */ ...D.cast!(s as never).flatMap(a => [0, 1].flatMap(k => [-0.1, 0.1].map(q => [a.at.u + q, (v === 'fund' ? tall : 1.78) * (k ? 1 : 0.86) - PLACE[v].step, a.at.v] as const)))] as const) { const c = aspect < 1 ? framed({...k, rate: 1}, aspect, {x: 0.5, y: 0.3}) : {...k, rate: 1}, g = glassOf(c, aspect, {u, y: PLACE[v].step + y, v: w ?? 0}); const at = `${v} ${end} ${tall} ${aspect.toFixed(2)} ${g.x.toFixed(2)},${g.y.toFixed(2)}`; expect(g.front).toBe(true); expect(g.x, at).toBeGreaterThan(0.02); expect(g.x, at).toBeLessThan(0.98); expect(g.y, at).toBeGreaterThan(w === undefined ? 0.03 : -0.03); expect(g.y, at).toBeLessThan(aspect < 1 ? 0.47 : 0.6) } }
  })
})

/* ─── the bodies ─── */
describe('the hands on it', () => {
  const HZ = 5, HELD = 4, REACH = 0.13, axis = new THREE.Vector3(), figs = new Map<number, THREE.Object3D>(); let men: THREE.Object3D[] = []
  beforeAll(async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['father', 'boy'] as const).map(c => loadChar(c)))
    const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true); const make1 = (c: 'father' | 'boy', height: number, seed: number) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed} as HumanOptions, () => new THREE.Group())
    for (const h of [1.16, 1.27, 1.33, 1.42]) figs.set(h, make1('boy', h, 5)); figs.set(1.76, make1('father', 1.76, 5)); men = [make1('father', 1.76, 42), make1('boy', 1.42, 42)]; await troupe.dressing(); vi.unstubAllGlobals()
  }, 60_000)
  it('are where the thing is, on every body that plays it: none in a lap, none across a chest, nobody bent double', () => {
    const bad = new Map<string, number>(), worst = new Map<string, number>()
    for (const v of WAYS) for (const tall of v === 'fund' ? [1.42, 1.76] : [...BODY[v], 1.42]) { const run = new Map<string, number>(), was = new Map<string, L3 & {n: number}>(), swapped = new Set<string>(); let seen = ''
      moments(v, (s, at) => {
        const how = at.split(' ')[1]!; if (how !== seen) { seen = how; run.clear(); was.clear() }
        const all = [D.hero(s as never), ...D.cast!(s as never)] as (ArenaActor & {who?: string})[], head: THREE.Vector3[] = []
        all.forEach((a, i) => { const who = i ? a.who! : 'hero', f = i ? (v === 'fund' && tall < 1.6 ? men[1]! : men[0]!) : figs.get(tall)!, turned = changes(a, swapped.has(who)), q = turned ? {...a.pose, reachR: a.pose.reachL, reachL: a.pose.reachR} : a.pose, p = new THREE.Vector3(); if (turned) swapped.add(who); else swapped.delete(who)
          f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true)
          pose(f, {...q, palm: true, sit: false, reach: q.reachR ? {x: -q.reachR.u, y: q.reachR.y, z: q.reachR.v} : null, reachL: q.reachL ? {x: -q.reachL.u, y: q.reachL.y, z: q.reachL.v} : null} as unknown as Pose, s.t, 1 / HZ)
          const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const k = r.A.k, hip = r.j.pelvis.p, note = (what: string, is: boolean, n = 0) => { const key = `${v} ${tall} ${how} ${s.phase} ${who}: ${what}`; run.set(key, is ? (run.get(key) ?? 0) + 1 : 0); if (run.get(key)! >= HELD) { bad.set(key, (bad.get(key) ?? 0) + 1); worst.set(key, Math.max(worst.get(key) ?? 0, n)) } }
          { const h = r.j.head.p.clone(); H.model!.localToWorld(h); head.push(h) }
          const R = r.j.upperarm_r.p, L = r.j.upperarm_l.p, across = R.clone().sub(L).setY(0).normalize(), chest = R.clone().add(L).multiplyScalar(0.5), own = (side: 'r' | 'l') => (palmOf(r, side, p), (side === 'r' ? 1 : -1) * p.sub(chest).dot(across) / k), right = own('r'), left = own('l')
          note('right over the chest', !!q.reachR && right < -0.28, right); note('left over the chest', !!q.reachL && left < -0.28, left); note('crossed', !!q.reachR && !!q.reachL && right + left < -0.14, right + left); note('bent double', r.j.head.p.clone().sub(hip).angleTo(new THREE.Vector3(0, 1, 0)) > 0.7)
          const before = (side: 'r' | 'l') => { palmOf(r, side, p); return Math.abs(p.x - hip.x) < 0.19 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.3 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.45 * k }; note('both before the lap', before('r') && before('l'))
          for (const side of ['r', 'l'] as const) { const g = side === 'r' ? q.reachR : q.reachL; palmOf(r, side, p)
            note(`${side} in the lap`, Math.abs(p.x - hip.x) < 0.11 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.22 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.29 * k)
            if (g) { const S = r.j[`upperarm_${side}`].p, E = r.j[`lowerarm_${side}`].p; note(`${side} elbow wrung`, p.y < S.y - 0.06 * k && (E.y > S.y + 0.02 * k || (E.y > S.y - 0.06 * k && E.z < S.z - 0.2 * k && p.z > S.z + 0.1 * k))) }
            const key = who + side; if (!g || (q.grip ?? 1) < 0.25) { was.delete(key); continue } const w = was.get(key), still = !!w && Math.hypot(w.u - g.u, w.y - g.y, w.v - g.v) < 0.03; was.set(key, {...g, n: still ? w!.n + 1 : 0}); if (!still || was.get(key)!.n < HELD) continue
            const laid = q.flat === true || q.flat === side; if (laid || !humanGrip(f as never, q.tip === side ? `i${side}` : side, p, axis)) { palmOf(r, side, p); H.model!.localToWorld(p) }
            const off = p.distanceTo(new THREE.Vector3(-g.u, g.y, g.v)); if (off > REACH) { const kk = `${v} ${tall} ${how} ${s.phase} ${who}: ${side} is off it`; bad.set(kk, (bad.get(kk) ?? 0) + 1); worst.set(kk, Math.max(worst.get(kk) ?? 0, off)) } } })
        if (head[0]!.distanceTo(head[1]!) < 0.3) bad.set(`${v} two heads in one place`, 1)
      }, 60 / HZ, [1]) }
    expect([...bad].map(([k, n]) => `${k} x${n} ${(worst.get(k) ?? 0).toFixed(2)}`)).toEqual([])
  }, 90_000)
})

/* ─── the picture and the words ─── */
describe('the picture and the words of it', () => {
  it('it can be drawn, every frame of it, inside its budget', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const pic = drawTin({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
    for (const v of WAYS) moments(v, (s, at) => {
      pic.draw({act: TIN_ID as never, anchor: {} as never, cam: D.cam(s as never, 0.46), hero: D.hero(s as never), cast: D.cast!(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: null} as never)
      let calls = 0, tris = 0; pic.group.traverseVisible(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number` })
      expect(full, at).toBe(''); expect(calls, at).toBeLessThanOrEqual(40); expect(tris, at).toBeLessThan(20000)
      // what he holds is where his hands are: the tin of the picture is the tin of the rules
      const tin = pic.group.children.find(x => x.visible && x.children.some(k => /tin$/.test(k.name)))!; if (endOf(s) !== 'heap' || s.phase !== 'end') { pic.group.updateMatrixWorld(true); const q = PLACE[v], a = tinAt(v, s.tilt, -q.r, q.h), b = tin.children[0]!.localToWorld(new THREE.Vector3(q.r, q.h, 0)); expect(Math.hypot(b.x + a.u, b.y - a.y, b.z - a.v), at).toBeLessThan(0.006) }
    })
  })
  it('nothing in it is yellow, whatever the hour does to its paint', () => {
    for (const f of ['lib/life/rush-render/acts/tin.ts', 'lib/life/hood/acts3d/tin.ts']) for (const [hex] of readFileSync(f, 'utf8').matchAll(/#[0-9a-f]{6}\b/gi)) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, top = Math.max(r, g, b), d = top - Math.min(r, g, b), h = d ? 60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0; expect(h >= 38 && h <= 70 && d / top > 0.35 && top > 0.35, `${f} ${hex}`).toBe(false) }
  })
  it('its words: every line there is, short enough to be said and to be read, in English quotes of its own', () => {
    const W = P.words, said = Object.entries(W).filter(([k]) => k.includes('.say.')); expect(P.guide[2].length).toBeLessThanOrEqual(170)
    for (const [k, l] of said) { expect(l.split(/\s+/).length, k).toBeLessThanOrEqual(8); expect(l.length, k).toBeLessThanOrEqual(46); expect(l, k).toMatch(/^“.*”$/) } for (const [k, l] of Object.entries(W)) { expect(l, k).not.toMatch(/—|–/); if (/\.cut\./.test(k)) expect(l.length, k).toBeLessThanOrEqual(28) }
    // whatever a moment asks for, it is there: what is said, the goal, the hint, the number at the end, and the line of the finger
    for (const v of WAYS) moments(v, s => { const l = D.say!(s as never), w = D.words(s as never); for (const k of [...(l ? [l.key] : []), w.goal, w.hint, P.stat(s as never).key]) expect(W[k], k).toBeTruthy(); P.cue(s as never, k => { expect(W[`story.act.cue.${k}`], k).toBeTruthy(); return k }) }); for (const v of WAYS) { const s = make(v); wait(s, 0.6); expect(D.say!(s as never)!.key).toContain(`${v}.start`) }
    for (const e of ['exact', 'near', 'heap', 'short']) expect(W[`story.act.coin-count.story.${e}`]).toBeTruthy()
  })
  it('the table is neutral: whoever plays it with no name to it is told nothing of a kiosk, a battery or a price', () => {
    const s = make('fund'); expect(D.cast!(s as never)[0]!.who).toBe('mate'); const lines = new Set<string>(); moments('fund', q => { const l = D.say!(q as never); if (l) { lines.add(P.words[l.key]!); expect(l.who).toBe('mate') } }); expect(lines.size).toBeGreaterThan(5); for (const l of [...lines, ...[1, 2, 3].map(i => P.words[`story.act.coin-count.cut.${i}`]!), P.words['story.act3d.do.coin-count']!]) expect(l).not.toMatch(/counter|kiosk|batter|ticket|taxi|shirt|six|seat/i); expect(D.start({act: TIN_ID as ActId, seed: 1, level: 0, v: 'little'} as never)).toMatchObject({v: 'fund'})
  })
  it('two fists with a battery each, on the wood', () => { const s = make('batteries', 3); careful(s); expect(endOf(s)).toBe('exact'); const h = D.hero(s as never).pose; expect(h.reachL).toEqual(FISTS[0]); expect(h.reachR).toEqual(FISTS[1]); expect(h.grip).toBe(1) })
})
