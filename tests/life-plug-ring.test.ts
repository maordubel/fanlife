/**
 * LIFE · the acts in the street — THE RING (`lib/life/hood/acts3d/ring.ts`): the board (always one ring for everybody, never a straight
 * swap, never solved by going round), what a thumb, a button and nobody at all make of it, five bodies that walk and hold, the film, the
 * picture and the words. Everything is reached by playing: no test sets the state of a game it judges.
 */
import {existsSync, readFileSync} from 'node:fs'
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanGrip, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {readRig} from '@/lib/life/rush-render/human/rig'
import {changes} from '@/lib/life/hood/acts3d/handed'
import {CLOCK, closes, fair, gaze, lapped, links, MARK, RING, ringCam, ringEnd, RING_ID, RING_PLUG, rings, WHO, type RingS, type RingScene} from '@/lib/life/hood/acts3d/ring'
import {filmCam, TEMPO} from '@/lib/life/hood/acts3d/film'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {SFX} from '@/lib/life/hood/sfx'
import {drawRing} from '@/lib/life/rush-render/acts/ring'
import {lifeBench} from './fixtures/life-bench'

const D = RING_PLUG.def, DT = 1 / 60, PHONE = 390 / 844, LYING = 844 / 390, SEEDS = Array.from({length: 24}, (_, i) => i * 7 + 1)
type O = {seed?: number; level?: number; v?: string; aspect?: number}
const make = (o: O = {}): RingS => { const s = D.start({act: RING_ID as never, seed: o.seed ?? 3, level: o.level ?? 0, v: o.v}) as unknown as RingS; if (o.aspect) s.aspect = o.aspect; return s }
const S = (s: RingS) => s as never
const run = (s: RingS, sec: number, each?: () => void) => { for (let i = 0; i < sec * 60 && !s.done; i++) { D.step(S(s), DT); each?.() } return s }
/** a thumb on the glass, the way the shell hands it over */
const touch = (s: RingS, k: 'down' | 'move' | 'up', p: {x: number; y: number}, t = 0) => D.input(S(s), {k, p, t, aim: touchOn(D.cam(S(s), s.aspect), s.aspect, p.x, p.y, D.plane(S(s))!), aspect: s.aspect})
const markAt = (s: RingS, i: number) => glassOf(ringCam({phase: 'draw', v: s.v}, s.aspect), s.aspect, {u: MARK[i]!.u, y: 0, v: MARK[i]!.v})
/** the thumb slides from where it is to somebody's mark at `sp` parts of the glass a second, and rests there */
function slide(s: RingS, from: {x: number; y: number}, to: {x: number; y: number}, rest = 0.26, sp = 1.2): void {
  const n = Math.max(1, Math.round((Math.hypot(to.x - from.x, to.y - from.y) / sp) * 60)); for (let i = 1; i <= n && s.phase === 'draw'; i++) { touch(s, 'move', {x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n}); D.step(S(s), DT) } if (rest && s.phase === 'draw') run(s, rest)
}
/** somebody who looks: he goes round by everybody (or the short way), one way or the other */
function thumb(s: RingS, pick: (all: number[][]) => number[], back = false): void {
  const r = pick(rings(s.wants)), way = back ? [0, ...r.slice(1).reverse()] : r; let at = markAt(s, 0); touch(s, 'down', at); for (const i of [...way.slice(1), 0]) { const to = markAt(s, i); slide(s, at, to); at = to } if (s.phase === 'draw') touch(s, 'up', at)
}
const longest = (all: number[][]) => [...all].sort((a, b) => b.length - a.length)[0]!, shortest = (all: number[][]) => [...all].sort((a, b) => a.length - b.length)[0]!
const until = (s: RingS, phase: string) => { for (let i = 0; i < 60 * 20 && s.phase !== phase && !s.done; i++) D.step(S(s), DT) }
function play(o: O, pick: (all: number[][], round: number) => number[], back = false): RingS {
  const s = make(o); while (!s.done) { until(s, 'draw'); if (s.done) break; const r = s.round; thumb(s, a => pick(a, r), back); expect(s.phase, `seed ${s.seed} round ${r}: the ring he drew was let go`).not.toBe('draw'); until(s, 'draw') } return s
}

describe('the board', () => {
  it('has one ring for everybody, nobody who could just swap, a short way home, and is not solved by going round the yard', () => {
    for (let level = 0; level < 4; level++) for (let seed = 1; seed <= 60; seed++) for (const v of [undefined, 'album']) {
      const s = make({seed, level, v}), at = `level ${level} seed ${seed} ${v ?? ''}`
      while (!s.done) { until(s, 'draw'); if (s.done) break
        const extra = RING.extra[level]![s.round]!, n = s.n + 1, all = rings(s.wants), way = CLOCK.filter(i => i < n)
        expect(fair(s.wants, extra), at).toBe(true); expect(all.filter(r => r.length === n), at).toHaveLength(1); if (extra) expect(all.some(r => r.length < n), at).toBe(true)
        s.wants.forEach((w, i) => { expect(w).not.toContain(i); for (const j of w) { expect(s.wants[j], `${at}: ${i} and ${j} would just swap`).not.toContain(i); expect(s.had[i]![0], `${at}: ${i} wants back what he came with`).not.toBe(s.held[j]!.id) } })
        if (n > 3) for (const o of [way, [...way].reverse()]) expect(lapped(s.wants, o)?.length ?? 0, `${at}: round and round is not the ring`).toBeLessThan(n)
        expect(new Set(s.held.slice(0, n).map(h => h!.id)).size, `${at}: one thing each`).toBe(n)
        s.btn = true; for (const i of (seed % 2 ? longest : shortest)(all).slice(1)) { for (let k = 0; k < 8 && s.pick !== i; k++) RING_PLUG.press(S(s), 'who', true); RING_PLUG.press(S(s), 'to', true) } for (let k = 0; k < 8 && s.pick !== 0; k++) RING_PLUG.press(S(s), 'who', true); RING_PLUG.press(S(s), 'to', true); expect(s.closed, at).toBe(true); RING_PLUG.press(S(s), 'go', true); until(s, 'draw') }
    }
  }, 60_000)
  it('is the same for the same seed, another for another, and an unknown way in is the everyday one', () => {
    const of = (seed: number) => { const s = make({seed}); return JSON.stringify([s.wants, s.held.map(h => h!.k)]) }
    expect(of(5)).toBe(of(5)); expect(new Set(SEEDS.map(of)).size).toBeGreaterThan(18); expect(make({v: 'who-knows'}).v).toBe('things'); expect(make({v: 'album'}).v).toBe('album')
    const s = make({seed: 9}); run(s, 2); expect(JSON.parse(JSON.stringify(s)), 'plain data').toEqual(s)
  })
})

describe('the thumb', () => {
  it('draws it by everybody, either way round, and nobody is left out: three stars', () => {
    for (const aspect of [PHONE, LYING]) for (const back of [false, true]) for (const seed of SEEDS.slice(0, 10)) for (const level of [0, 3]) { const s = play({seed, level, aspect}, longest, back); expect(ringEnd(s), `${seed}`).toBe('all'); expect(D.stars(S(s))).toBe(3); expect(D.result(S(s)).flags).toMatchObject({'act:ring:end': 'all', 'script:F08:paste': 'straight'}) }
  }, 30_000)
  it('reaches the other two endings by the short way home', () => {
    const got = new Map<string, number>(); for (const seed of SEEDS) for (const level of [0, 2]) { const s = play({seed, level}, shortest); got.set(ringEnd(s), D.stars(S(s))) }
    expect([...got].sort()).toEqual([['few', 1], ['one', 2]])
    // one forgotten on the way and nobody in the last: still all of it
    expect(D.stars(S(play({seed: 5}, (a, r) => (r === 1 ? shortest : longest)(a))))).toBe(3)
  }, 30_000)
  it('passes somebody by and asks nothing; a rest asks, and a no takes nothing away', () => {
    for (const seed of SEEDS) { const s = make({seed}); until(s, 'draw')
      // a blind sweep back and forth over everybody, twice round, never still
      let at: {x: number; y: number} = markAt(s, 0); touch(s, 'down', at); for (let k = 0; k < 10; k++) { const to = markAt(s, [1, 2, 0][k % 3]!); slide(s, at, {x: to.x + 0.03, y: to.y}, 0, 0.9); at = {x: to.x + 0.03, y: to.y} } slide(s, at, {x: 0.5, y: 0.95}, 0, 1); expect(s.line).toEqual([0]); expect(s.no).toBeNull(); touch(s, 'up', {x: 0.5, y: 0.95}); expect(s.phase).toBe('draw') }
    let s = make(), r: number[] = [], first = 0, bad: number | undefined; for (let seed = 1; bad === undefined && seed < 40; seed++) { s = make({seed, level: 1}); until(s, 'draw'); thumb(s, longest); until(s, 'in'); until(s, 'draw'); r = longest(rings(s.wants)); first = r[1]!; bad = [1, 2, 3].find(i => i !== first && !links(s.wants, first, i, 1)) } expect(bad).toBeDefined()
    const wrong = bad!; touch(s, 'down', markAt(s, first)); run(s, 0.3); expect(s.line, 'wherever he puts it down the line begins at him').toEqual([0, first])
    slide(s, markAt(s, first), markAt(s, wrong)); expect(s.line).toEqual([0, first]); expect(s.no?.who).toBe(wrong)
    slide(s, markAt(s, wrong), markAt(s, r[2]!)); expect(s.line).toEqual([0, first, r[2]])
    // his own mark before it can close says so, and back over the one before takes the last one off
    if (!closes(s.wants, s.line, s.dir)) { slide(s, markAt(s, r[2]!), markAt(s, 0)); expect(s.closed).toBe(false); expect(s.t - s.early).toBeLessThan(1); expect(s.line).toHaveLength(3) } slide(s, markAt(s, 0), markAt(s, first)); expect(s.line).toEqual([0, first])
  })
  it('may be lifted: the line runs home, and he can take it up again before it does', () => {
    const s = make({seed: 6}); until(s, 'draw'); const r = longest(rings(s.wants)); touch(s, 'down', markAt(s, 0)); slide(s, markAt(s, 0), markAt(s, r[1]!)); touch(s, 'up', markAt(s, r[1]!)); run(s, 0.6); expect(s.line).toEqual([0, r[1]]); touch(s, 'down', markAt(s, r[1]!)); slide(s, markAt(s, r[1]!), markAt(s, r[2]!)); expect(s.line).toEqual([0, r[1], r[2]])
    touch(s, 'up', {x: 0.5, y: 0.9}); run(s, 1.7); expect(s.line).toEqual([0]); expect(s.phase).toBe('draw')
    // one tap after another does it too
    for (const i of [...r.slice(1), 0]) { touch(s, 'down', markAt(s, i)); run(s, 0.06); touch(s, 'up', markAt(s, i)); run(s, 0.2) } expect(s.phase).toBe('walk')
  })
  it('held down for ever on a closed ring lets go by itself, and held down anywhere else stops nothing', () => {
    const s = make({seed: 8}); until(s, 'draw'); const r = longest(rings(s.wants)); let at = markAt(s, 0); touch(s, 'down', at); for (const i of [...r.slice(1), 0]) { slide(s, at, markAt(s, i)); at = markAt(s, i) } expect(s.closed).toBe(true); run(s, RING.go + 0.1); expect(s.phase).toBe('walk'); until(s, 'in'); until(s, 'draw'); expect(s.round).toBe(1)
    for (const i of [0, 1, 2]) { const q = make({seed: 8}); until(q, 'draw'); touch(q, 'down', markAt(q, i)); run(q, 60); expect(q.phase).toBe('draw'); expect(q.done).toBe(false); expect(D.stars(S(q))).toBe(0); RING_PLUG.press(S(q), 'who', true); expect(q.pick).toBeGreaterThan(0) }
  })
  it('taken away by the system neither asks, nor closes, nor lets go', () => {
    const s = make({seed: 8}); until(s, 'draw'); const r = longest(rings(s.wants)); let at = markAt(s, 0); touch(s, 'down', at); for (const i of r.slice(1)) { slide(s, at, markAt(s, i)); at = markAt(s, i) } const had = [...s.line]
    slide(s, at, markAt(s, 0), 0.05); RING_PLUG.cancel(S(s)); run(s, 20); expect(s.line).toEqual(had); expect(s.closed).toBe(false); expect(s.phase).toBe('draw')
    touch(s, 'down', markAt(s, 0)); run(s, 0.25); expect(s.closed).toBe(true); RING_PLUG.cancel(S(s)); run(s, 20); expect(s.closed).toBe(true); expect(s.phase, 'nobody let go').toBe('draw'); touch(s, 'down', {x: 0.5, y: 0.5}); touch(s, 'up', {x: 0.5, y: 0.5}); expect(s.phase).toBe('walk')
  })
  it('nobody touches it: nobody is hurried, he is told once where to look, and nothing is lost', () => {
    const s = make({seed: 11}); let hint = 0; const L = (k: string) => k, said = new Set<string>(); run(s, 90, () => { if (RING_PLUG.cue(S(s), L).line === 'ring-eyes' && !hint) hint = s.t; const w = D.say!(S(s)); if (w) said.add(w.key) })
    expect(s.phase).toBe('draw'); expect(s.done).toBe(false); expect(hint).toBeGreaterThan(6.5); expect(hint).toBeLessThan(8.5); expect(D.stars(S(s))).toBe(0); expect(D.result(S(s)).flags).toEqual({}); expect([...said].some(k => /him|her/.test(k))).toBe(true); expect(RING_PLUG.none!(S(s))).toBe(true)
  })
  it('hammering on everybody hardly ever brings all of them round', () => {
    let three = 0, all = 0; for (let level = 0; level < 4; level++) for (const seed of SEEDS) { const s = make({seed, level}); let r = seed * 7919 + level; const rnd = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 }
      for (let i = 0; i < 60 * 150 && !s.done; i++) { if (i % 9 === 0 && s.phase === 'draw') { const p = markAt(s, Math.floor(rnd() * (s.n + 1))); touch(s, 'down', p); touch(s, 'up', p) } D.step(S(s), DT) } all++; if (D.stars(S(s)) === 3) three++ }
    expect(three / all).toBeLessThan(0.25)
  }, 30_000)
})

describe('the other ways to play', () => {
  it('the buttons alone win it; pressing them blindly, from the left, does not', () => {
    for (const seed of SEEDS) for (const v of [undefined, 'album']) { const s = make({seed, v, level: 1}); while (!s.done) { until(s, 'draw'); if (s.done) break; const r = longest(rings(s.wants)); expect(RING_PLUG.shows(S(s), 'go')).toBe(false)
      for (const i of [...r.slice(1), 0]) { for (let k = 0; k < 9 && s.pick !== i; k++) RING_PLUG.press(S(s), 'who', true); expect(s.pick).toBe(i); RING_PLUG.press(S(s), 'to', true); run(s, 0.4) } expect(RING_PLUG.shows(S(s), 'go')).toBe(true); expect(RING_PLUG.shows(S(s), 'to')).toBe(false); RING_PLUG.press(S(s), 'go', true); until(s, 'draw') } expect(D.stars(S(s))).toBe(3) }
    let won = 0; for (const seed of SEEDS) { const s = make({seed}); for (let i = 0; i < 60 * 120 && !s.done; i++) { if (i % 12 === 0) RING_PLUG.press(S(s), s.closed ? 'go' : i % 24 ? 'who' : 'to', true); D.step(S(s), DT) } if (D.stars(S(s)) === 3) won++ } expect(won).toBeLessThan(SEEDS.length * 0.25)
  })
  it('drawn for him it goes the short way, hands back at the next touch, and is never three stars', () => {
    for (const seed of SEEDS) { const s = make({seed, level: 1}); for (let i = 0; i < 60 * 90 && !s.done; i++) { if (i % 40 === 0) D.tap(S(s)); D.step(S(s), DT) } expect(s.done, `${seed}`).toBe(true); expect(s.t).toBeLessThan(50); expect(D.stars(S(s))).toBeLessThan(3); expect(D.stars(S(s))).toBeGreaterThan(0) }
    const s = make({seed: 3}); until(s, 'draw'); D.tap(S(s)); run(s, 0.7); expect(s.line).toHaveLength(2); touch(s, 'down', markAt(s, s.line[1]!)); run(s, 3); expect(s.auto).toBeNull(); expect(s.line).toHaveLength(2)
    // helped once, he plays the rest himself: two stars at most
    touch(s, 'up', {x: 0.5, y: 0.95}); run(s, 3); while (!s.done) { until(s, 'draw'); if (s.done) break; thumb(s, longest); until(s, 'draw') } expect(ringEnd(s)).toBe('all'); expect(D.stars(S(s))).toBe(2)
  })
  it('takes about as long as a game should, and not the same every time', () => {
    const t = SEEDS.map(seed => play({seed, level: 1}, longest).t); expect(Math.min(...t)).toBeGreaterThan(18); expect(Math.max(...t)).toBeLessThan(60); expect(new Set(t.map(x => x.toFixed(1))).size).toBeGreaterThan(5)
  })
  it('the album fills by one a ring, whoever he looks at has come with a sticker, and one square stays empty', () => {
    for (const seed of SEEDS.slice(0, 12)) for (const pick of [longest, shortest]) { const s = make({seed, v: 'album'}); let r = 0; while (!s.done) { until(s, 'draw'); if (s.done) break; expect(s.stuck).toBe(r++); expect(s.held[0]!.k).toBe('doubles'); expect(s.held[s.wants[0]![0]!]!.k).toBe('sticker'); expect(s.held[2]!.k === 'sticker' && s.round === 0, 'his friend did not bring it').toBe(false); thumb(s, pick); until(s, 'draw') } expect(s.stuck).toBe(3); expect((D.scene(S(s)) as RingScene).page, 'eight squares, four of them full before today').toBe(3); expect(D.say!(S(s))!.key).toMatch(/say\.wall$/) }
  })
})

/* ─── the bodies ─── */
const every = (o: O, pick: (all: number[][]) => number[], see: (s: RingS) => void) => { const s = make(o); while (!s.done) { let i = 0; while (s.phase !== 'draw' && !s.done && i++ < 1800) { D.step(S(s), DT); see(s) } if (s.done) break; const r = pick(rings(s.wants)); let at = markAt(s, 0); touch(s, 'down', at); for (const w of [...r.slice(1), 0]) { slide(s, at, markAt(s, w)); at = markAt(s, w); see(s) } touch(s, 'up', at) } return s }
describe('five of them in a yard', () => {
  it('never walk through each other, stand with their feet on the ground, and every number is a number', () => {
    for (const v of [undefined, 'album']) for (const pick of [longest, shortest]) for (const seed of SEEDS.slice(0, 12)) for (const level of [0, 3]) every({seed, v, level}, pick, s => {
      const all: ArenaActor[] = [D.hero(S(s)), ...D.cast(S(s))]; expect(all).toHaveLength(5)
      all.forEach((a, i) => { if (a.at.y) expect.fail('off the ground'); for (const b of all.slice(i + 1)) if (Math.hypot(a.at.u - b.at.u, a.at.v - b.at.v) < 0.44) expect.fail(`${seed} ${s.phase} ${s.pt.toFixed(2)}: one in the other`) })
      JSON.stringify([all, D.scene(S(s)), D.cam(S(s), s.aspect)], (k, x) => { if (typeof x === 'number' && !Number.isFinite(x)) expect.fail(`${k} ${s.phase} ${s.pt}`); return x })
    })
  }, 60_000)
  it('give from an open palm onto an open palm: the thing is never over nobody’s hand', () => {
    for (const seed of SEEDS.slice(0, 12)) { let passed = 0; const s = every({seed, level: 2}, longest, q => { if (q.phase === 'end' || (q.phase === 'look' && q.pt > 1)) return
      const all = [{who: 'hero', ...D.hero(S(q))}, ...D.cast(S(q))], sc = D.scene(S(q)) as RingScene
      for (const l of sc.things) { const palms = all.flatMap(a => [a.pose.reachR, a.pose.reachL].filter((x): x is L3 => !!x)), d = Math.min(...palms.map(p => Math.hypot(p.u - l.at.u, p.y - l.at.y, p.v - l.at.v))); expect(d, `${seed} ${q.phase} ${q.pt.toFixed(2)} ${l.k}`).toBeLessThan(0.1); if (l.to) { passed++; expect(all.find(a => a.who === l.to!.who)!.pose.flat).toBe('under') } } }); expect(passed).toBeGreaterThan(20); expect(s.held.filter(h => h).length).toBe(5) }
  }, 30_000)

  const HZ = 5, axis = new THREE.Vector3(), p = new THREE.Vector3(), figs: Record<string, THREE.Object3D[]> = {}, HIGH = {'a boy of seven': 1.217, 'a boy of ten': 1.39, 'a man': 1.77} as const
  beforeAll(async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['father', 'boy'] as const).map(c => loadChar(c)))
    const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
    for (const [k, height] of Object.entries(HIGH)) figs[k] = Array.from({length: 5}, (_, i) => troupe.make(height > 1.6 ? 'father' : 'boy', {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height: height * (i ? 0.95 + 0.02 * i : 1), rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
    await troupe.dressing(); vi.unstubAllGlobals()
  }, 60_000)
  it.each(Object.keys(HIGH).flatMap(k => [[k, 'things'], [k, 'album']] as const))('%s has everything where his palm is, and no arm across him (%s)', (k, v) => {
    if (k !== 'a boy of ten' && v === 'album') return // (the album is his at ten)
    const off = new Set<string>(), heads: THREE.Vector3[] = [], swapped = new Set<string>(), still = new Map<string, {g: L3; n: number}>(), run1 = new Map<string, number>(), bad = (key: string, is: boolean) => { run1.set(key, is ? (run1.get(key) ?? 0) + 1 : 0); if (run1.get(key)! >= 4) off.add(key) }; let n = 0, closest = 9, near = ''
    const look = (s: RingS) => { heads.length = 0; const all: (ArenaActor & {who: string})[] = [{who: 'hero', ...D.hero(S(s))}, ...D.cast(S(s))]
      all.forEach((a, i) => { const turned = changes(a, swapped.has(a.who)); expect(turned, `${a.who} ${s.phase} ${s.pt.toFixed(2)}: his hands would change places`).toBe(false); if (turned) swapped.add(a.who)
        const f = figs[k]![i]!, q = a.pose; f.position.set(-a.at.u, 0, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true); pose(f, {...q, palm: true, reach: q.reachR ? {x: -q.reachR.u, y: q.reachR.y, z: q.reachR.v} : null, reachL: q.reachL ? {x: -q.reachL.u, y: q.reachL.y, z: q.reachL.v} : null} as unknown as Pose, s.t, 1 / HZ)
        const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const g = r.A.k, hip = r.j.pelvis.p, h = r.j.head.p.clone(); H.model!.localToWorld(h); heads.push(h)
        const R = r.j.upperarm_r.p, L = r.j.upperarm_l.p, across = R.clone().sub(L).setY(0).normalize(), chest = R.clone().add(L).multiplyScalar(0.5), own = (side: 'r' | 'l') => (palmOf(r, side, p), (side === 'r' ? 1 : -1) * p.sub(chest).dot(across) / g)
        if (q.reachR || q.reachL) { bad(`${a.who}.${s.phase} right over the chest`, !!q.reachR && own('r') < -0.28); bad(`${a.who}.${s.phase} left over the chest`, !!q.reachL && own('l') < -0.28); bad(`${a.who}.${s.phase} crossed`, !!q.reachR && !!q.reachL && own('r') + own('l') < -0.14) }
        const low = (side: 'r' | 'l', w: number, d: number, up: number) => (palmOf(r, side, p), Math.abs(p.x - hip.x) < w * g && p.y < hip.y + 0.05 * g && p.y > hip.y - up * g && p.z - hip.z > 0.03 * g && p.z - hip.z < d * g)
        if (!q.speed) { bad(`${a.who}.${s.phase} both at the lap`, low('r', 0.19, 0.45, 0.3) && low('l', 0.19, 0.45, 0.3)); for (const side of ['r', 'l'] as const) bad(`${a.who}.${s.phase} ${side} in the lap`, low(side, 0.11, 0.29, 0.22)) }
        bad(`${a.who}.${s.phase} bent`, r.j.head.p.clone().sub(hip).angleTo(new THREE.Vector3(0, 1, 0)) > 0.7)
        for (const side of ['r', 'l'] as const) { const to = side === 'r' ? q.reachR : q.reachL, key = `${a.who}.${side}.${s.phase}`; if (!to || (q.grip ?? 1) < 0.25) { still.delete(key); continue } const w = still.get(key), same = !!w && Math.hypot(w.g.u - to.u, w.g.y - to.y, w.g.v - to.v) < 0.03; still.set(key, {g: {...to}, n: same ? w!.n + 1 : 0}); if (!same || still.get(key)!.n < 3) continue
          if (!humanGrip(f as never, side, p, axis)) { palmOf(r, side, p); H.model!.localToWorld(p) } n++; const miss = p.distanceTo(new THREE.Vector3(-to.u, to.y, to.v)); if (miss > 0.13) off.add(`${key} ${miss.toFixed(2)} m off`) } })
      heads.forEach((h, i) => heads.slice(i + 1).forEach(o => { const d = h.distanceTo(o); if (d < closest) { closest = d; near = `${all[i]!.who} ${s.phase} ${s.pt.toFixed(2)} ${JSON.stringify([all[i], all[heads.indexOf(o)]])}` } })) }
    for (const pick of [longest, shortest]) for (const seed of [5, 12]) { const s = make({seed, v, level: 2}); let w = 0; const go = (sec: number) => run(s, sec, () => { if (++w % 12 === 0) look(s) })
      while (!s.done) { for (let i = 0; i < 400 && s.phase !== 'draw' && !s.done; i++) go(DT); if (s.done) break; go(1.6); const r = pick(rings(s.wants)); for (const i of [...r.slice(1), 0]) { touch(s, 'down', markAt(s, i)); touch(s, 'up', markAt(s, i)); go(0.5) } } }
    expect([...off]).toEqual([]); expect(n).toBeGreaterThan(100); expect(closest, near).toBeGreaterThan(0.3)
  }, 90_000)
})

/* ─── what is seen ─── */
const crown = (a: ArenaActor, H: number): L3 => ({u: a.at.u, y: H, v: a.at.v})
describe('the glass', () => {
  it('has every mark a thumb apart and over the thumb’s edge, every face and every thing on it, and nothing that matters behind a nearer head', () => {
    for (const aspect of [PHONE, LYING]) for (const H of [1.217, 1.39, 1.62, 1.78]) for (const seed of SEEDS.slice(0, 6)) every({seed, level: 1, aspect}, longest, s => { if (s.phase !== 'draw' || (s.round && s.pt < 1.2)) return
      const w = aspect < 1 ? 390 : 844, h = aspect < 1 ? 844 : 390, c = D.cam(S(s), aspect), px = (q: L3) => { const g = glassOf(c, aspect, q); return {x: g.x * w, y: g.y * h} }, all = [{who: 'hero', ...D.hero(S(s))}, ...D.cast(S(s))]
      const marks = MARK.map(m => px({u: m.u, y: 0, v: m.v})); marks.forEach((a, i) => { expect(a.x).toBeGreaterThan(24); expect(a.x).toBeLessThan(w - 24); expect(a.y).toBeLessThan(h * 0.82); marks.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(aspect < 1 ? 60 : 36)) })
      const settled = all.slice(0, s.n + 1).filter(a => !a.pose.speed); for (const a of settled) { const t = px(crown(a, H)); expect(t.x, `${a.who}’s head`).toBeGreaterThan(12); expect(t.x).toBeLessThan(w - 12); expect(t.y).toBeGreaterThan(h * 0.06) }
      for (const l of (D.scene(S(s)) as RingScene).things) { const own = settled.find(a => a.who === l.who); if (!own) continue; const t = px({...l.at, y: l.at.y + 0.08}); for (const b of settled) { const far = (q: L3) => Math.hypot(q.u - c.at.u, q.y - c.at.y, q.v - c.at.v), head = {u: b.at.u, y: H * 0.93, v: b.at.v}; if (far(head) > far(l.at)) continue; const g = px(head), r = (px({...head, y: H}).y - g.y) * -1; expect(Math.hypot(t.x - g.x, t.y - g.y), `${l.k} of ${l.who} behind ${b.who} at ${H} ${aspect.toFixed(1)} ${s.phase} ${s.pt.toFixed(2)} ${settled.find(q => q.who === l.who)!.face.toFixed(2)} ${JSON.stringify(l.at)} ${l.hand}`).toBeGreaterThan(Math.min(r * 0.8, 12)) } }
    })
  }, 60_000)
  it('says on the ground whose thing each one looks at, at every level, and his eyes go there', () => {
    for (let level = 0; level < 4; level++) { const s = make({seed: 5, level}); until(s, 'draw'); run(s, 1); const sc = D.scene(S(s)) as RingScene; expect(sc.eyes).toHaveLength(s.wants.slice(0, s.n + 1).flat().length)
      for (let i = 0; i <= s.n; i++) { const a = i ? D.cast(S(s))[i - 1]! : D.hero(S(s)), g = gaze(s, i), b = s.at[g]!, want = Math.atan2(-(b.u - a.at.u), b.v - a.at.v), eye = a.face + (a.pose.lookY ?? 0); expect(Math.abs(Math.atan2(Math.sin(want - eye), Math.cos(want - eye))), `${WHO[i]}`).toBeLessThan(0.45) } }
  })
  it('ends on a whole face over the card, upright and lying down, at every height, and each ending is its own picture', () => {
    const seen = new Set<string>(); for (const aspect of [PHONE, LYING]) for (const v of [undefined, 'album']) for (const pick of [longest, shortest]) for (const seed of SEEDS.slice(0, 12)) { const s = play({seed, v, aspect, level: seed % 3}, pick), him = D.hero(S(s)), k = ringEnd(s), good = D.stars(S(s)) >= 2, film = RING_PLUG.exit(S(s), him.at, good); seen.add(`${v ?? 'things'} ${k} ${JSON.stringify(film[0]!.b.at.u.toFixed(2))}`)
      for (const H of v ? [1.39, 1.5] : [1.217, 1.39, 1.62, 1.78]) for (const t of [0.5, 3, 6.5]) { const c = filmCam(film, t, true)!.cam, a = glassOf(c, aspect, crown(him, H)), b = glassOf(c, aspect, {...crown(him, H * 0.86)}); for (const q of [a, b]) { expect(q.x, `${k} ${H}`).toBeGreaterThan(0.1); expect(q.x).toBeLessThan(0.9) } expect(a.y, `${k} ${v} ${H} at ${t}: his crown`).toBeGreaterThan(0.01); expect(b.y, `${k} ${v} ${H} at ${t}: his chin`).toBeLessThan(0.5)
        // whoever is between the lens and him hides him, and a head within an arm of the lens is not drawn
        for (const o of D.cast(S(s))) { expect(Math.hypot(o.at.u - c.at.u, H * 0.93 - c.at.y, o.at.v - c.at.v), o.who).toBeGreaterThan(1.15); expect(o.at.v, `${o.who} is not in front of him`).toBeGreaterThan(him.at.v) } }
      expect(Math.cos(him.face), `${v} ${k} ${seed}: he looks this way (${him.face.toFixed(2)}, ${s.pace[0]!.toFixed(2)}, ${JSON.stringify(him.at)})`).toBeLessThan(-0.6); if (k === 'one' && !v) { const f = D.cast(S(s)).find(a => Math.hypot(a.at.u - him.at.u, a.at.v - him.at.v) < 0.75)!, c = filmCam(film, 6.5, true)!.cam, g = glassOf(c, aspect, crown(f, 1.39)); expect(g.x).toBeGreaterThan(0.1); expect(g.x, 'and the one who was left out').toBeLessThan(0.93) } }
    expect(new Set([...seen].map(x => x.split(' ').slice(0, 2).join(' '))).size).toBe(6)
  }, 60_000)
  it('its film is cut on a beat, from places nobody stands in, and nothing is said in it that does not fit', () => {
    expect(TEMPO[RING_PLUG.track]).toBeGreaterThan(90)
    for (const aspect of [PHONE, LYING]) for (const v of [undefined, 'album']) { const s = make({v, aspect}), film = RING_PLUG.entry(S(s)); expect(film.length).toBeGreaterThanOrEqual(2); expect(film.reduce((a, x) => a + x.s, 0)).toBeLessThan(6.5)
      for (const x of film) { if (x.cue) expect(x.cue in SFX, x.cue).toBe(true); for (const c of [x.a, x.b]) { expect(c.at.y).toBeGreaterThan(0.2); expect(Math.hypot(c.at.u - c.look.u, c.at.y - c.look.y, c.at.v - c.look.v)).toBeGreaterThan(0.6); for (const H of [1.217, 1.39, 1.78]) for (const a of [D.hero(S(s), true), ...D.cast(S(s), true)]) expect(Math.hypot(a.at.u - c.at.u, H * 0.93 - c.at.y, a.at.v - c.at.v), 'a head at the lens').toBeGreaterThan(1.12) } }
      const e = film[film.length - 1]!.b, c = D.cam(S(s), aspect); expect([e.at, e.look, e.fov]).toEqual([c.at, c.look, c.fov]) }
  })
})

describe('its picture', () => {
  it('draws every moment of it within a phone’s means, with no yellow, and every place a number', () => {
    const b = lifeBench(), pic = drawRing({...b, end: {} as never, blob: b.blob, paper: () => new THREE.MeshStandardMaterial(), banned: () => false} as never); let calls = 0, tris = 0; const m = new THREE.Matrix4(), seen = new Set<string>()
    const show = (s: RingS) => { const f = {act: RING_ID, anchor: {x: 0, z: 0, yaw: 0}, cam: D.cam(S(s), PHONE), hero: D.hero(S(s)), cast: D.cast(S(s)), scene: D.scene(S(s)), fx: s.fx, t: s.t, still: false} as unknown as ArenaFrame; pic.draw(f); pic.hold!(f, (_w, _s, at) => { at.set(0.3, 0.96, 0.4); return true }); pic.draw(f)
      let c = 0, n = 0; pic.group.traverseVisible(x => { const g = x as THREE.InstancedMesh; if (!g.isMesh || (g.isInstancedMesh && !g.count)) return; if (/yard|ground/.test(g.name)) return; c++; const range = g.geometry.drawRange.count, k = Math.min(range, g.geometry.index?.count ?? g.geometry.getAttribute('position')?.count ?? 0) / 3; n += k * (g.isInstancedMesh ? g.count : 1); if (g.isInstancedMesh) for (let i = 0; i < g.count; i++) { g.getMatrixAt(i, m); expect(m.elements.every(Number.isFinite), g.name).toBe(true) } if (/thing|album|line|crate/.test(g.name)) seen.add(g.name.replace('acts3d-', '')) }); calls = Math.max(calls, c); tris = Math.max(tris, n) }
    for (const seed of [1, 8, 15, 22]) for (const v of [undefined, 'album']) every({seed, v, level: 1}, longest, show)
    expect(calls).toBeLessThanOrEqual(26); expect(tris).toBeLessThan(12_000); for (const k of ['ball', 'whistle', 'cap', 'top', 'comic', 'marbles', 'caps', 'sticker', 'doubles']) expect([...seen], k).toContain(`thing-${k}`); for (const k of ['line', 'album', 'crate', 'in-the-album']) expect([...seen]).toContain(k)
    const hsv = (hex: string) => { const [r, g, l] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number], M = Math.max(r, g, l), d = M - Math.min(r, g, l), h = d ? (M === r ? ((g - l) / d + 6) % 6 : M === g ? (l - r) / d + 2 : (r - g) / d + 4) * 60 : 0; return {h, s: M ? d / M : 0, v: M} }
    for (const hex of readFileSync('lib/life/rush-render/acts/ring.ts', 'utf8').match(/#[0-9a-f]{6}\b/gi)!) { const q = hsv(hex); expect(q.h >= 38 && q.h <= 70 && q.s > 0.35 && q.v > 0.35, hex).toBe(false) }
  }, 30_000)
})

describe('its words', () => {
  const W = RING_PLUG.words, FILE = process.env.RING_WORDS ?? ''
  const i18n = (l: string) => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>
  // (the two languages are in i18n once it is entered in the game; until then in the file RING_WORDS names)
  const ready = !!i18n('he')['story.act3d.ring.say.start'], given = FILE && existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) as {he: Record<string, string>; el: Record<string, string>} : null, L = ready ? {he: i18n('he'), el: i18n('el')} : given
  it('says only what is written, and everything it may say', () => {
    const asked = new Set<string>(), cue = (k: string) => { asked.add(`story.act.cue.${k}`); return k }
    for (const seed of SEEDS) for (const v of [undefined, 'album']) for (const pick of [longest, shortest]) every({seed, v}, pick, s => { asked.add(D.words(S(s)).goal); asked.add(D.words(S(s)).hint); RING_PLUG.cue(S(s), cue); const w = D.say!(S(s)); if (w) { asked.add(w.key); expect(['hero', ...WHO]).toContain(w.who) } asked.add(RING_PLUG.stat(S(s)).key) })
    for (const k of asked) expect(W[k], k).toBeTruthy(); for (const c of RING_PLUG.controls) expect(W[c.label], c.id).toBeTruthy()
    for (const v of ['', '.album']) for (const k of ['title', 'cut.1', 'cut.2', 'cut.3', 'story.all', 'story.one', 'story.few']) expect(W[`story.act.${RING_ID}.${k}${v}`], k + v).toBeTruthy()
  }, 30_000)
  it('is short enough for the glass in three languages, and nobody in it is given a price', () => {
    const all = {en: {...W, ...Object.fromEntries(RING_PLUG.guide.map((t, i) => [`story.act.${RING_ID}.${['verb', 'touch', 'detail'][i]}`, t]))}, ...(L ?? {})} as Record<string, Record<string, string>>
    for (const [l, m] of Object.entries(all)) for (const k of Object.keys(all.en!)) { const t = m[k]; expect(t, `${l} ${k}`).toBeTruthy(); expect(t, `${l} ${k}`).not.toMatch(/—|\$|€|₪/); if (l !== 'en') expect(t, `${l} ${k}`).not.toMatch(/['"]/)
      if (/\.say\./.test(k)) { const bare = t!.replace(/[“”«»]/g, ''); expect(bare.length, `${l} ${k}: ${bare}`).toBeLessThanOrEqual(46); expect(bare.split(/\s+/).length, `${l} ${k}`).toBeLessThanOrEqual(8); expect(t).toMatch(l === 'el' ? /^«.*»$/ : /^“.*”$/) }
      if (/\.cut\.\d/.test(k)) expect(t!.length, `${l} ${k}: ${t}`).toBeLessThanOrEqual(28); if (/\.detail$/.test(k)) expect(t!.length, `${l} ${k}`).toBeLessThanOrEqual(170)
      expect((t!.match(/\{\w+\}/g) ?? []).sort(), `${l} ${k}`).toEqual((all.en![k]!.match(/\{\w+\}/g) ?? []).sort()) }
  })
})
