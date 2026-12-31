/**
 * LIFE · the drawer (`lib/life/hood/acts3d/drawer.ts`): whoever looks sees everything at first look, whoever touches anything gets
 * through it with one star, a drawer that is shut opens whichever way he slides, and nothing is lost by waiting, by a finger that
 * never lifts or by one that is taken away.
 */
import {beforeAll, describe, expect, it, vi} from 'vitest'
import * as THREE from 'three'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o() as never))
import {CHEST, DRAWER, DRAWER_ID, DRAWER_PLUG, drawerCam, drawerStars, endOf, fistOf, frontV, KINDS, later, placeOf, ROWS, SLOTS, type DrawerS, type DrawerWay, type Kind} from '@/lib/life/hood/acts3d/drawer'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {changes} from '@/lib/life/hood/acts3d/handed'
import type {ArenaActor, L3} from '@/lib/life/hood/acts3d/types'
import {SFX} from '@/lib/life/hood/sfx'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {bitsOf, drawDrawer} from '@/lib/life/rush-render/acts/drawer'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {readRig} from '@/lib/life/rush-render/human/rig'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {heroBody} from '@/lib/life/rush-render/human/age'

const P = DRAWER_PLUG, D = P.def, DT = 1 / 60, WAYS: readonly DrawerWay[] = ['plain', 'small', 'pay', 'box', 'sink'], TALL = 390 / 844, WIDE = 844 / 390, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210]
const make = (v: DrawerWay = 'pay', seed = 11, level = 0, more = {}): DrawerS => D.start({act: DRAWER_ID, seed, level, ...(v === 'plain' ? {} : {v}), ...more} as never) as unknown as DrawerS
const step = (s: DrawerS, dt = DT) => D.step(s as never, dt)
const wait = (s: DrawerS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) step(s) }
const till = (s: DrawerS, ok: () => boolean, max = 6) => { for (let i = 0; i < max / DT && !s.done && !ok(); i++) step(s) }
const send = (s: DrawerS, k: 'down' | 'move' | 'up', x: number, y: number, aspect = TALL) => D.input(s as never, {k, p: {x, y}, t: s.t * 1000, aspect, aim: null} as never)
/** one stroke over the glass, so many heights in so many seconds */
function stroke(s: DrawerS, dy: number, sec = 0.4, aspect = TALL, y0 = dy > 0 ? 0.45 : 0.75): void {
  const n = Math.max(2, Math.round(sec / DT)); send(s, 'down', 0.5, y0, aspect); for (let i = 1; i <= n; i++) { step(s); send(s, 'move', 0.5, y0 + (dy * i) / n, aspect) } send(s, 'up', 0.5, y0 + dy, aspect)
}
const L = (aspect: number) => (aspect > 1 ? 1.75 : 1)
const shut = (s: DrawerS, sec = 0.5, aspect = TALL) => { stroke(s, 0.27 * L(aspect), sec * L(aspect), aspect); till(s, () => s.x === 0 || s.phase === 'end') }
const open = (s: DrawerS, aspect = TALL) => { stroke(s, -0.27 * L(aspect), 0.4, aspect); till(s, () => s.x >= 1) }
const spot = (s: DrawerS, id: number, aspect = TALL) => glassOf(drawerCam(s, aspect), aspect, placeOf(s, s.box.find(b => b.id === id)!))
const poke = (s: DrawerS, id: number, aspect = TALL) => { const g = spot(s, id, aspect); send(s, 'down', g.x, g.y, aspect); step(s); const ev = send(s, 'up', g.x, g.y, aspect); if (aspect > 1 && s.sel === id) { send(s, 'down', g.x, g.y, aspect); step(s); return [...ev, ...send(s, 'up', g.x, g.y, aspect)] } return ev }
const seeing = (s: DrawerS) => (s.phase === 'find' || s.phase === 'last') && s.x >= 0.99
/** somebody who looks: `miss` of the rounds he touches something else first */
function looker(s: DrawerS, miss = 0, aspect = TALL): void {
  let n = 0, bad = miss; while (!s.done && s.phase !== 'end' && n++ < 200) {
    if (s.phase === 'hold') { till(s, () => s.phase !== 'hold'); continue }
    if (s.phase === 'stuck') { open(s, aspect); wait(s, 0.4); continue }
    if (s.phase === 'look') { shut(s, 0.5, aspect); wait(s, 0.4); continue }
    if (!seeing(s)) { open(s, aspect); wait(s, 0.05); continue }
    wait(s, 1); if (bad > 0 && s.phase === 'find' && !s.tries) { bad--; poke(s, s.box.find(b => !s.news.includes(b.id))!.id, aspect); wait(s, 0.3); if (s.phase !== 'find') continue }
    if (s.news.length) poke(s, s.news[0]!, aspect); else { shut(s, 0.5, aspect); wait(s, 0.4) } }
  wait(s, 6)
}

describe('the drawer', () => {
  it('whoever looks sees it all, in every version and level, upright and lying down', () => {
    for (const v of WAYS) for (const level of [0, 1, 2]) for (const seed of [3, 42]) for (const a of [TALL, WIDE]) { const s = make(v, seed, level), said = `${v}/${level}/${seed}/${a.toFixed(1)}`; looker(s, 0, a); expect(s.done, said).toBe(true); expect(s.clean, said).toBe(s.of); expect(D.stars(s as never), said).toBe(3); expect(D.result(s as never).flags['act:drawer:end'], said).toBe(!ROWS[v].mate ? 'a' : `${v}-a`) }
  })
  it('both endings of every version are reached by playing, and two misses are two stars', () => {
    for (const v of WAYS) { const s = make(v, 7); looker(s, 2); expect(s.done, v).toBe(true); expect(D.stars(s as never), v).toBe(2); expect(endOf(s)).toBe('b'); const f = D.result(s as never).flags; expect(Object.keys(f)[0]).toBe('act:drawer:end'); expect(`story.act.${DRAWER_ID}.story.${String(f['act:drawer:end'])}` in P.words, v).toBe(true) }
  })
  it('the first slide always works: a drawer that is shut opens up the glass and down it', () => {
    for (const dy of [0.27, -0.27]) { const s = make('pay'); shut(s); wait(s, 0.5); expect(s.x).toBe(0); stroke(s, dy, 0.4, TALL, 0.5); till(s, () => s.x >= 1); expect(s.phase).toBe('find') }
  })
  it('one that sticks gives a finger’s breadth, knocks back, and opens on the second pull', () => {
    for (const v of ['plain', 'small', 'sink'] as const) { const s = make(v); expect(s.phase).toBe('stuck'); let far = 0; send(s, 'down', 0.5, 0.75); for (let i = 1; i <= 24; i++) { step(s); send(s, 'move', 0.5, 0.75 - i * 0.012); far = Math.max(far, s.x) } send(s, 'up', 0.5, 0.46); wait(s, 0.5); expect(far).toBeGreaterThan(0.03); expect(far).toBeLessThanOrEqual(0.1); expect(s.x).toBe(0); expect(s.phase).toBe('stuck'); open(s); expect(s.phase).toBe('look'); expect(s.pulls).toBe(2) }
  })
  it('the same finger may shut it and open it again: one shake', () => {
    const s = make('pay'); send(s, 'down', 0.5, 0.4); for (let i = 1; i <= 20; i++) { step(s); send(s, 'move', 0.5, 0.4 + i * 0.015) } expect(s.x).toBe(0); expect(s.phase).toBe('shut'); wait(s, 0.4); for (let i = 1; i <= 24; i++) { step(s); send(s, 'move', 0.5, 0.7 - i * 0.015) } send(s, 'up', 0.5, 0.34); till(s, () => s.x >= 1); expect(s.phase).toBe('find')
  })
  it('shut gently everything stays where it was; shut hard things have moved, and more of them later on', () => {
    const moved = (level: number, sec: number) => SEEDS.reduce((n, seed) => { const s = make('pay', seed, level), was = new Map(s.box.map(b => [b.id, b.slot])); shut(s, sec); return n + s.box.filter(b => was.has(b.id) && was.get(b.id) !== b.slot).length }, 0)
    for (const level of [0, 1, 2]) { expect(moved(level, 0.6), `gently ${level}`).toBe(0); expect(moved(level, 0.05), `hard ${level}`).toBeGreaterThan(moved(level, 0.6)) } expect(moved(2, 0.05)).toBeGreaterThan(moved(0, 0.05))
  })
  it('random touching gets through, with one star nearly always, and never with three', () => {
    let one = 0, three = 0, all = 0; for (const v of ['pay', 'sink'] as const) for (let seed = 1; seed <= 40; seed++) { const s = make(v, seed * 13, seed % 3); let r = seed * 7919 + 1; const rand = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 }
      for (let n = 0; n < 900 && !s.done; n++) { if (seeing(s)) { const b = s.box[Math.floor(rand() * s.box.length)]!; poke(s, b.id); wait(s, 0.35) } else if (s.phase === 'look') shut(s, 0.2); else if (s.phase === 'hold' || s.phase === 'end') wait(s, 0.5); else { stroke(s, -0.27, 0.2); wait(s, 0.4) } if (s.phase === 'find' && !s.news.length && s.tries > 1) shut(s) }
      expect(s.done, `${v} ${seed}`).toBe(true); all++; if (D.stars(s as never) === 1) one++; if (D.stars(s as never) === 3) three++ }
    expect(three).toBe(0); expect(one / all).toBeGreaterThan(0.85)
  })
  it('a blind sweep over the open drawer and mashing in one place find nothing', () => {
    const s = make('pay', 5); shut(s); wait(s, 0.4); open(s); const n = s.box.length; expect(s.news).toHaveLength(1)
    send(s, 'down', 0.1, 0.5); for (let i = 0; i < 300; i++) { send(s, 'move', 0.1 + 0.8 * ((i * 7) % 100) / 100, 0.5 + 0.02 * Math.sin(i)); step(s) } send(s, 'up', 0.9, 0.5); wait(s, 0.5); expect(s.clean).toBe(0); expect(s.tries).toBe(0); expect(s.box).toHaveLength(n)
    const q = make('pay', 5); for (let i = 0; i < 900; i++) { send(q, 'down', 0.5, 0.9); step(q); send(q, 'up', 0.5, 0.9); step(q) } expect(q.r).toBe(0); expect(q.phase).toBe('look'); expect(q.done).toBe(false)
  })
  it('no finger: nothing happens, nothing is lost, and after a while he is told again', () => {
    const s = make('pay'); wait(s, 90); expect(s.done).toBe(false); expect(s.r).toBe(0); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags).toEqual({})
    const line = (q: DrawerS) => P.cue(q as never, k => k).line; const q = make('pay', 3); let n = 0; while (!(q.r === 3 && q.phase === 'look') && n++ < 60) one(q); expect(q.phase).toBe('look'); wait(q, 2); expect(line(q)).toBe(''); wait(q, DRAWER.rest); expect(line(q)).toBe('drawer-shut'); const c = q.clean; wait(q, 60); looker(q); expect(q.clean).toBe(q.of); expect(c).toBe(3)
  })
  it('a finger that never lifts stalls nobody, wherever it stops', () => {
    for (const k of [0.05, 0.12, 0.2]) { const s = make('pay'); send(s, 'down', 0.5, 0.5); for (let i = 1; i <= 10; i++) { step(s); send(s, 'move', 0.5, 0.5 + (k * i) / 10) } wait(s, 4); expect([0, 1], String(k)).toContain(s.x); let n = 0; while (!s.done && n++ < 400) { D.tap(s as never); wait(s, 0.9) } expect(s.done, String(k)).toBe(true) }
  })
  it('a finger the system took away wins nothing and loses nothing', () => {
    const s = make('pay'); send(s, 'down', 0.5, 0.45); for (let i = 1; i <= 14; i++) { step(s); send(s, 'move', 0.5, 0.45 + i * 0.012) } expect(s.x).toBeLessThan(0.6); P.cancel(s as never); wait(s, 1); expect(s.x).toBe(1); expect(s.phase).toBe('look'); expect(s.shuts).toBe(0)
    shut(s); wait(s, 0.4); open(s); const g = spot(s, s.news[0]!), h = spot(s, s.box[0]!.id); send(s, 'down', g.x, g.y); P.cancel(s as never); send(s, 'up', g.x, g.y); send(s, 'down', h.x, h.y); P.cancel(s as never); wait(s, 0.5); expect(s.phase).toBe('find'); expect(s.tries).toBe(0); expect(s.hand).toBeNull()
    const q = make('sink'); send(q, 'down', 0.5, 0.7); for (let i = 1; i <= 9; i++) { step(q); send(q, 'move', 0.5, 0.7 - i * 0.012) } P.cancel(q as never); wait(q, 1); expect(q.x).toBe(0); expect(q.pulls).toBe(0)
  })
  it('a round with nothing new is won by shutting it again, and not by shutting it before he looked', () => {
    let seen = 0; for (const seed of SEEDS) { const s = make('pay', seed, 1); expect(s.plan.filter(p => !p.length)).toHaveLength(1); let n = 0; while (s.plan[s.r]?.length && n++ < 40) one(s); if (s.r >= s.of) continue; seen++
      expect(s.news).toHaveLength(0); const r = s.r, c = s.clean; if (!seeing(s)) open(s); stroke(s, 0.27, 0.2); till(s, () => s.x === 0); expect(s.r).toBe(r); wait(s, 0.5); open(s); wait(s, 1.2); shut(s); expect(s.r).toBe(r + 1); expect(s.clean).toBe(c + 1) }
    expect(seen).toBe(SEEDS.length)
  })
  it('shut on something new it is still in there: he looks again, and only the first look is gone', () => {
    const s = make('pay'); shut(s); wait(s, 0.4); open(s); const id = s.news[0]!; wait(s, 1); shut(s); expect(s.phase).toBe('shut'); wait(s, 0.4); open(s); expect(s.news).toEqual([id]); poke(s, id); till(s, () => s.phase === 'look'); expect(s.r).toBe(1); expect(s.clean).toBe(0)
  })
  it('after three wrong ones it is shown to him, and the last thing of all he always finds himself', () => {
    const s = make('sink', 9); open(s); wait(s, 0.3); open(s); shut(s); wait(s, 0.4); open(s); const old = s.box.filter(b => !s.news.includes(b.id)); for (let i = 0; i < 3; i++) { poke(s, old[i]!.id); wait(s, 0.4) } expect(s.phase).toBe('hold'); expect(s.passed).toBe(1)
    looker(s); expect(s.done).toBe(true); const q = make('pay', 9); let n = 0; while (q.phase !== 'last' && n++ < 60) one(q); if (!seeing(q)) open(q); for (let i = 0; i < 6; i++) { poke(q, q.box.find(b => !q.news.includes(b.id))!.id); wait(q, 0.4) } expect(q.phase).toBe('last'); expect(q.clean).toBe(q.of); poke(q, q.news[0]!); wait(q, 8); expect(D.stars(q as never)).toBe(3)
  })
  it('a touch cuts the looking at it short', () => { const s = make('pay'); shut(s); wait(s, 0.4); open(s); poke(s, s.news[0]!); wait(s, 0.7); expect(s.phase).toBe('hold'); send(s, 'down', 0.5, 0.5); wait(s, 0.3); expect(s.phase).toBe('look') })
  it('the help does one thing and hands it back, rules out two before it says which, and never gives three stars', () => {
    const s = make('sink', 4); D.tap(s as never); wait(s, 1.5); expect(s.phase).toBe('stuck'); expect(s.x).toBe(0); D.tap(s as never); wait(s, 1); expect(s.phase).toBe('look'); wait(s, 3); expect(s.x).toBe(1)
    D.tap(s as never); wait(s, 1); D.tap(s as never); wait(s, 1); expect(s.phase).toBe('find'); D.tap(s as never); expect(s.phase).toBe('find'); expect(s.out).not.toContain(s.news[0]); expect(s.box.length - s.out.length).toBeLessThanOrEqual(3)
    let n = 0; while (!s.done && n++ < 500) { D.tap(s as never); wait(s, 0.9) } expect(s.done).toBe(true); expect(s.t).toBeLessThan(130); expect(D.stars(s as never)).toBeLessThanOrEqual(2); expect(D.stars(s as never)).toBeGreaterThan(0)
    const q = make('pay', 4); D.tap(q as never); wait(q, 1); looker(q); expect(q.clean).toBe(q.of); expect(D.stars(q as never)).toBe(2); expect(endOf(q)).toBe('b')
  })
  it('the buttons alone win it, and pressed blindly they do not', () => {
    const press = (s: DrawerS, id: string) => { P.press(s as never, id, true); P.press(s as never, id, false) }
    for (const v of WAYS) for (const level of [0, 2]) { const s = make(v, 21, level); let n = 0; while (!s.done && n++ < 900) { if (s.phase === 'hold' || s.phase === 'end' || s.want !== null) { wait(s, 0.2); continue } if (!seeing(s)) { press(s, 'slide'); wait(s, 0.6); continue } if (!s.news.length) { wait(s, 1); press(s, 'slide'); wait(s, 0.6); continue } expect(P.shows(s as never, 'next')).toBe(true); if (s.news.includes(s.sel)) press(s, 'take'); else press(s, 'next'); wait(s, 0.1) } expect(s.done, v).toBe(true); expect(D.stars(s as never), v).toBe(3) }
    let won = 0; for (let seed = 1; seed <= 60; seed++) { const s = make('pay', seed * 31); let n = 0; while (!s.done && n++ < 900) { if (seeing(s) && s.news.length) { press(s, 'next'); press(s, 'take') } else press(s, 'slide'); wait(s, 0.7) } expect(s.done, String(seed)).toBe(true); if (D.stars(s as never) === 3) won++ } expect(won / 60).toBeLessThan(0.05)
  })
  it('no two goes are the same drawer, and another go begins a level on', () => {
    const say = (s: DrawerS) => JSON.stringify([s.box.map(b => [b.kind, b.slot]), s.plan]); expect(new Set(SEEDS.map(n => say(make('pay', n)))).size).toBe(SEEDS.length); expect(say(make('pay', 5))).toBe(say(make('pay', 5)))
    expect(make('pay', 5, 0, {again: true}).lv).toBe(1); expect(make('pay', 5, 2, {again: true}).lv).toBe(3); expect(P.again).toBe(true); expect(new Set([0, 1, 2].map(n => make('pay', 5, n).of)).size).toBeGreaterThan(1)
    for (const level of [0, 1, 2]) { const lens = new Set<number>(); for (const seed of SEEDS) { const s = make('pay', seed, level); let n = 0; while (!s.done && n++ < 200 && s.phase !== 'end') one(s); lens.add(Math.round(s.t)) } expect(lens.size, String(level)).toBeGreaterThan(1) }
    expect(make('nobody-knows' as never).v).toBe('plain')
  })
  it('everything in it is there once, in a place of its own, and there is room for all of it', () => {
    for (const v of WAYS) for (let seed = 1; seed <= 60; seed++) for (const level of [0, 1, 2]) for (const again of [false, true]) { const s = make(v, seed, level, {again}), kinds = [...s.box.map(b => b.kind), ...s.plan.flat(), s.last], said = `${v} ${seed} ${level}`; expect(new Set(kinds).size, said).toBe(kinds.length); expect(s.box.length + s.plan.flat().length, said).toBeLessThanOrEqual(11); for (const k of kinds) expect(KINDS).toContain(k); expect(s.plan[0]!.length, said).toBe(1) }
    const s = make('pay', 3, 2, {again: true}); for (let n = 0; n < 60 && s.phase !== 'end'; n++) { one(s); expect(new Set(s.box.map(b => b.slot)).size).toBe(s.box.length) } expect(s.phase).toBe('end')
  })
  it('Dad’s things come in their order, the key goes back to him, and what was under the sink is told on', () => {
    const s = make('box', 8), got: Kind[] = []; let n = 0; while (s.phase !== 'end' && n++ < 80) { one(s); if (s.hand) got.push(s.box.find(b => b.id === s.hand!.id)!.kind) } expect([...new Set(got)]).toEqual(['sweet', 'old', 'keyround', 'coat', 'programme']); expect(s.box.some(b => b.kind === 'keyround')).toBe(false)
    const q = make('sink', 8); looker(q); expect(D.result(q as never).flags).toEqual({'act:drawer:end': 'sink-a', 'script:F01:thing': q.last, 'script:F01:pulls': 2}); expect(['stub', 'badge', 'photo', 'pennant']).toContain(q.last); expect(new Set(SEEDS.map(x => make('sink', x).last)).size).toBeGreaterThan(2)
  })
  it('no finger of his is near a drawer that is coming home: the fist is out before the last hand’s breadth', () => {
    for (const v of ['pay', 'box'] as const) for (const sec of [0.04, 0.2, 0.6, 1.5]) { const s = make(v); let most = 0; send(s, 'down', 0.5, 0.45); const n = Math.max(2, Math.round(sec / DT)); for (let i = 1; i <= n; i++) { step(s); send(s, 'move', 0.5, 0.45 + (0.26 * i) / n); most = Math.max(most, fistOf(s)); if (s.x < 0.3) expect(fistOf(s), `${v} ${sec} ${s.x}`).toBe(0); const h = D.cast(s as never)[0]!.pose.reachL; if (s.x < 0.12 && h) expect(h.v).toBeLessThan(CHEST.v0 - 0.1) } if (sec >= 0.6) expect(most).toBeGreaterThan(0.8) }
    // and every round he does the same, whether there is something in the fist or not
    const s = make('pay', 5, 1), empty = make('pay', 5, 1); s.r = s.plan.findIndex(p => p.length === 1); empty.r = empty.plan.findIndex(p => !p.length); s.x = empty.x = 0.6; expect(D.cast(s as never)).toEqual(D.cast(empty as never))
  })
  it('every thing is a finger away from every other, on the glass and clear of the thumb, upright and lying down', () => {
    for (const a of [TALL, 0.56, WIDE]) { const s = make('pay'); s.aspect = a; const H = a > 1 ? 390 : 844, at = SLOTS.slice(0, 11).map((_, slot) => glassOf(drawerCam(s, a), a, placeOf(s, {id: 0, kind: 'cap', slot, turn: 0, du: 0, dd: 0}))); let near = 1e9
      at.forEach((g, i) => { expect(g.x * H * a).toBeGreaterThan(20); expect(g.x * H * a).toBeLessThan(H * a - 20); expect(g.y, String(a)).toBeLessThan(a > 1 ? 0.86 : 0.71); expect(g.y).toBeGreaterThan(0.2); at.forEach((q, j) => { if (j > i) near = Math.min(near, Math.hypot((g.x - q.x) * H * a, (g.y - q.y) * H)) }) }); expect(near, `${a.toFixed(2)}`).toBeGreaterThan(a > 1 ? 26 : 42) }
  })
  it('its film: two shots in time, two different last pictures, every sound is one we have', () => {
    for (const v of WAYS) for (const a of [TALL, WIDE]) { const s = make(v); s.aspect = a; const f = P.entry(s as never), sec = f.reduce((n, x) => n + x.s, 0); expect(f.length).toBe(2); expect(sec).toBeGreaterThan(2.5); expect(sec).toBeLessThan(6.5); for (const x of [...f, ...P.exit(s as never, ROWS[v].at, true), ...P.exit(s as never, ROWS[v].at, false)]) { if (x.cue) expect(x.cue in SFX).toBe(true); for (const c of [x.a, x.b]) { expect(c.at.y).toBeGreaterThan(0.9); expect(Math.hypot(c.at.u - c.look.u, c.at.y - c.look.y, c.at.v - c.look.v)).toBeGreaterThan(0.6) } } expect(P.exit(s as never, ROWS[v].at, true)).not.toEqual(P.exit(s as never, ROWS[v].at, false)) }
    for (const seed of SEEDS) for (const v of WAYS) { const s = make(v, seed), real = s as never; const heard: string[] = []; for (let i = 0; i < 60 * 40 && !s.done; i++) { if (i % 50 === 0) heard.push(...D.tap(real)); heard.push(...D.step(real, DT)) } for (const c of heard) expect(c in SFX, c).toBe(true) }
  })
  it('what is said is short, and is there when it is asked for', () => {
    const quote = /^“.*”$/; for (const [k, t] of Object.entries(P.words)) { expect(t, k).not.toMatch(/[—–]/); if (k.includes('.say.')) { expect(t, k).toMatch(quote); expect(t.length, k).toBeLessThanOrEqual(46); expect(t.split(/\s+/).length, k).toBeLessThanOrEqual(8) } if (k.includes('.cut.')) expect(t.length, k).toBeLessThanOrEqual(28) } expect(P.guide[2].length).toBeLessThanOrEqual(170)
    for (const v of WAYS) for (const seed of SEEDS) for (const level of [0, 2]) { const s = make(v, seed, level); for (let i = 0; i < 60 * 130 && !s.done; i++) { if (i % 55 === 0) D.tap(s as never); step(s); const l = D.say!(s as never), w = D.words(s as never); if (l) expect(l.key in P.words, l.key).toBe(true); expect(w.goal in P.words, w.goal).toBe(true); const c = P.cue(s as never, k => { expect(`story.act.cue.${k}` in P.words, k).toBe(true); return k }); expect(typeof c.line).toBe('string') } expect(s.done, `${v} ${seed}`).toBe(true) }
  })
})
/** one thing after another, by somebody who looks */
function one(s: DrawerS): void {
  if (s.phase === 'hold') { till(s, () => s.phase !== 'hold'); return } if (s.phase === 'stuck') { open(s); wait(s, 0.4); return } if (s.phase === 'look') { shut(s); wait(s, 0.4); return }
  if (!seeing(s)) { open(s); return } wait(s, 1); if (s.news.length) poke(s, s.news[0]!); else { shut(s); wait(s, 0.4) }
}

describe('the bodies over it', () => {
  type Fig = THREE.Object3D; const heroes = new Map<number, Fig>(); let men: Fig[] = [], lad: Fig
  beforeAll(async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await Promise.all((['father', 'boy', 'teen', 'mother'] as const).map(c => loadChar(c))); const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
    const mk = (cast: string, height: number, child: boolean) => troupe.make(cast as never, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, child, rank: 1, seed: 5} as unknown as HumanOptions, () => new THREE.Group())
    for (const a of [7, 9, 12, 30, 60]) { const b = heroBody(a); heroes.set(a, mk(b.cast, b.height, b.child)) } men = [mk('father', 1.76, false), mk('father', 1.76, false)]; lad = mk('boy', 1.42, false); await troupe.dressing(); vi.unstubAllGlobals()
  }, 60_000)
  const p = new THREE.Vector3(), was = new Map<Fig, boolean>()
  /** he stands as the act says, and is measured: his crown and his chin on the glass, and how far each hand is from what it is told to hold */
  function put(f: Fig, a: ArenaActor, t: number, dt: number) {
    const turned = changes(a, was.get(f)), q = turned ? {...a.pose, reachR: a.pose.reachL, reachL: a.pose.reachR} : a.pose; was.set(f, turned); f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true); const at = (l?: L3 | null) => (l ? {x: -l.u, y: l.y, z: l.v} : null)
    pose(f as never, {...q, palm: true, sit: !!q.sit, reach: at(q.reachR), reachL: at(q.reachL)} as unknown as Pose, t, dt); const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r)
    const w = (v: THREE.Vector3): L3 => { const x = v.clone(); H.model!.localToWorld(x); return {u: -x.x, y: x.y, v: x.z} }, up = r.j.head.p.clone().sub(r.j.neck_01.p).normalize(), k = r.A.k
    const off = (['r', 'l'] as const).map(s => { const g = s === 'r' ? q.reachR : q.reachL; if (!g) return 0; palmOf(r, s, p); const h = w(p); return Math.hypot(h.u - g.u, h.y - g.y, h.v - g.v) })
    return {crown: w(r.j.head.p.clone().addScaledVector(up, 0.17 * k)), chin: w(r.j.head.p.clone().addScaledVector(up, -0.01 * k)), head: w(r.j.head.p), off}
  }
  const AGES: Readonly<Record<DrawerWay, readonly number[]>> = {plain: [12, 30, 60], small: [7, 9, 12], pay: [9], box: [12], sink: [7]}
  it('every head is whole in the glass from the first frame to the last, upright and lying down, two heads never touch, and the lens is never in anybody’s hair', () => {
    for (const v of WAYS) for (const age of AGES[v]) for (const miss of [0, 2]) for (const a of [TALL, WIDE]) { const s = make(v, 7); s.aspect = a; const f = heroes.get(age)!; const bad: string[] = []; let n = 0
      const seen = () => { if (n++ % 12) return; const c = drawerCam(s, a), all = [D.hero(s as never), ...D.cast(s as never)] as ArenaActor[], heads: L3[] = []
        all.forEach((x, i) => { const m = put(i ? men[0]! : f, x, s.t, 0.2); heads.push(m.head); if ((s.phase === 'find' || s.phase === 'look') && s.x > 0.9 && m.head.v > frontV(1) - 0.02) bad.push(`${i} is over the drawer`); for (const h of [m.crown, m.chin]) { const g = glassOf(c, a, h); if (g.y < 0.035 || g.y > 0.8 || g.x < 0.03 || g.x > 0.97) bad.push(`${i ? 'mate' : 'he'} ${s.phase} ${s.pt.toFixed(1)} at ${g.x.toFixed(2)},${g.y.toFixed(2)}`) } const d = Math.hypot(m.head.u - c.at.u, m.head.y - c.at.y, m.head.v - c.at.v); if (d < 1.1) bad.push(`lens ${d.toFixed(2)} from ${i} ${s.phase}`) })
        if (heads.length > 1 && Math.hypot(heads[0]!.u - heads[1]!.u, heads[0]!.y - heads[1]!.y, heads[0]!.v - heads[1]!.v) < 0.3) bad.push(`two heads ${s.phase}`) }
      for (let i = 0; i < 40; i++) put(f, D.hero(s as never), i / 5, 0.2); for (let i = 0; i < 40 && ROWS[v].mate; i++) put(men[0]!, D.cast(s as never)[0]!, i / 5, 0.2)
      watch(s, miss, seen, a); expect(s.done).toBe(true); expect([...new Set(bad)].slice(0, 6), `${v} ${age} ${miss} ${a.toFixed(2)}`).toEqual([])
      const hero = D.hero(s as never), mates = D.cast(s as never) as ArenaActor[]; for (const good of [endOf(s) === 'a']) for (const shot of P.exit(s as never, hero.at, good)) for (const c of [shot.a, shot.b]) { const h = [put(f, hero, s.t, 0.2), ...mates.map(x => put(men[0]!, x, s.t, 0.2))]; h.forEach((m, i) => { for (const [w, x] of [['crown', m.crown], ['chin', m.chin]] as const) { const g = glassOf(c as never, a, x); expect(g.y, `${v} ${age} last ${i} ${w}`).toBeGreaterThan(0.02); expect(g.y, `${v} ${age} last ${i} ${w}`).toBeLessThan(0.66); expect(g.x, `${v} ${age} last ${i} ${w}`).toBeGreaterThan(0.04); expect(g.x, `${v} ${age} last ${i} ${w}`).toBeLessThan(0.96) } }) } }
  })
  it('whoever is told to hold something reaches it: the boy, the man, and the ones beside them', () => {
    const bad = new Map<string, number>(); for (const v of WAYS) for (const age of AGES[v]) for (const miss of [0, 2]) { const s = make(v, 7), still = new Map<string, {l: L3; n: number}>(); let n = 0; const f = heroes.get(age)!
      watch(s, miss, () => { if (n++ % 12) return; ([D.hero(s as never), ...D.cast(s as never)] as ArenaActor[]).forEach((x, i) => { const m = put(i ? men[1]! : f, x, s.t, 0.2); (['reachR', 'reachL'] as const).forEach((k, j) => { const l = x.pose[k], id = `${i}${k}`; if (!l) { still.delete(id); return } const o = still.get(id), same = o && Math.hypot(o.l.u - l.u, o.l.y - l.y, o.l.v - l.v) < 0.012; still.set(id, {l, n: same ? o.n + 1 : 0}); const d = changes(x, was.get(i ? men[1]! : f)) ? m.off[1 - j]! : m.off[j]!; if (still.get(id)!.n >= 4 && d > 0.1) { const w = `${v} ${age} ${i ? 'mate' : 'he'} ${k} ${s.phase}`; bad.set(w, Math.max(bad.get(w) ?? 0, d)) } }) }) }) }
    expect([...bad].map(([w, d]) => `${w}: ${d.toFixed(2)}`)).toEqual([]); expect(lad).toBeTruthy()
  })
  function watch(s: DrawerS, miss: number, seen: () => void, a = TALL): void { const real = D.step; try { (D as {step: unknown}).step = (q: never, dt: number) => { const ev = real(q, dt); seen(); return ev }; looker(s, miss, a) } finally { (D as {step: unknown}).step = real } }
})

describe('its picture', () => {
  const kit = (banned = (_: string) => false) => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}}), full: string[] = []
    return {full, pic: drawDrawer({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full.push(im.name); return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned})}
  }
  it('every frame of every version can be drawn, inside its budget, with numbers in it', () => {
    const {pic, full} = kit(); for (const v of WAYS) for (const miss of [0, 2]) { const s = make(v, 9, 2); let n = 0
      const frame = () => { pic.draw({act: DRAWER_ID, anchor: {}, cam: D.cam(s as never, TALL), hero: D.hero(s as never), cast: D.cast(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false} as never); pic.hold!({hero: D.hero(s as never), cast: [], scene: D.scene(s as never)} as never, (_w, _s, at, axis) => { at.set(0.1, 0.9, 0.3); axis.set(0, 1, 0); return true })
        let calls = 0, tris = 0; pic.group.traverseVisible(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); const nums = m.isInstancedMesh ? [...m.instanceMatrix.array.slice(0, m.count * 16)] : [...m.position.toArray(), m.rotation.x, m.rotation.y]; if (!nums.every(Number.isFinite)) full.push(`${m.name}: not a number`) })
        expect(full, `${v} ${s.t.toFixed(1)}`).toEqual([]); expect(calls, v).toBeLessThanOrEqual(30); expect(tris, v).toBeLessThan(12000)
        const nums: number[] = []; const walk = (x: unknown): void => { if (typeof x === 'number') nums.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk) }; walk([D.hero(s as never), D.cast(s as never), D.scene(s as never), D.cam(s as never, WIDE)]); expect(nums.every(Number.isFinite), `${v} ${s.t}`).toBe(true) }
      frame(); const real = D.step; try { (D as {step: unknown}).step = (q: never, dt: number) => { const ev = real(q, dt); if (n++ % 9 === 0) frame(); return ev }; looker(s, miss) } finally { (D as {step: unknown}).step = real } expect(s.done).toBe(true); frame(); if (v === 'pay') expect(later(s)).toBe(endOf(s) === 'b') }
  })
  it('each thing is a shape of its own; no yellow in any of them, and none of a rival’s colours', () => {
    const size = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox! }, seen = new Map<string, Kind>(), hsv = new THREE.Color()
    for (const k of KINDS) { const bits = bitsOf(k, {a: '#aa2222', b: '#eeeeee'}, h => h), all = new THREE.Box3(); let tris = 0; for (const [g, c] of bits) { all.union(size(g)); tris += (g.index?.count ?? g.getAttribute('position').count) / 3; hsv.set(c); const [r, gr, b] = [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255] as const, hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), sat = hi ? (hi - lo) / hi : 0, hue = hi === lo ? 0 : hi === r ? (60 * ((gr - b) / (hi - lo)) + 360) % 360 : hi === gr ? 60 * ((b - r) / (hi - lo)) + 120 : 60 * ((r - gr) / (hi - lo)) + 240; expect(hue >= 38 && hue <= 70 && sat > 0.35 && hi > 0.35, `${k} ${c}`).toBe(false) }
      const d = all.getSize(new THREE.Vector3()); expect(Math.max(d.x, d.z), k).toBeLessThan(0.095); expect(all.min.y, k).toBeGreaterThan(-0.004); expect(tris, k).toBeLessThan(1400); const id = [d.x, d.y, d.z].map(n => n.toFixed(3)).join(); if (k !== 'stub') { expect(seen.get(id), `${k} and ${seen.get(id)}`).toBeUndefined(); seen.set(id, k) } }
    const asked: string[] = [], none = (h: string, alt: string) => { asked.push(h); return alt }; for (const k of KINDS) for (const [, c] of bitsOf(k, {a: '#aa2222', b: '#eeeeee'}, none)) expect(asked, `${k} ${c}`).not.toContain(c)
  })
  it('the front of the drawer, open, is clear of whoever is behind it, and shut it is in the chest', () => { expect(frontV(0)).toBe(CHEST.v0); expect(frontV(1)).toBe(CHEST.open); for (const v of WAYS) expect(ROWS[v].at.v + 0.12).toBeLessThan(CHEST.open - 0.05); expect(drawerStars(make())).toBe(0) })
})
