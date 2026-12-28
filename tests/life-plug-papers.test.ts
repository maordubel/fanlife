/**
 * LIFE · before the street wakes (`lib/life/hood/acts3d/papers.ts`): the light touches a mat, the thumb flicks, and the paper is
 * where the light was. Played by a good thumb, a slow one, one that never comes, one that shakes, by the buttons and the tap; and
 * nobody is ever thrown at, no two houses wake at once, and the last paper is always his father's.
 */
import {describe, expect, it} from 'vitest'
import {BOX, DOG, houses, howOf, landsAt, leadOf, nextOf, PAPERS_BEST, PAPERS_ID, PAPERS_PLUG, RIDE, speedAt, type House, type PapersS, type Side} from '@/lib/life/hood/acts3d/papers'
import {takenHome, type Went} from '@/lib/life/hood/acts3d/plug'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import type {ActId} from '@/lib/life/hood/story/script/types'

const ASPECT = 390 / 844, DT = 1 / 60, P = PAPERS_PLUG, D = P.def
type O = {level?: number; seed?: number; again?: boolean; times?: number; best?: number; still?: boolean}
const make = ({level = 0, seed = 7, ...o}: O = {}) => D.start({act: PAPERS_ID as unknown as ActId, seed, level, ...o}) as PapersS
/** a flick: down, three moves and up inside a tenth of a second, wherever it lands */
function flick(s: PapersS, side: number, up = 0) { const t = s.t * 1000, i = (k: 'down' | 'move' | 'up', q: number) => D.input(s, {k, p: {x: 0.5 + side * 0.24 * q, y: 0.8 - up * q}, t: t + 90 * q, aim: null, aspect: ASPECT}); i('down', 0); i('move', 0.4); i('move', 0.8); i('up', 1) }
const edge = (s: PapersS, h: House) => landsAt(s) - h.place
/** a thumb that flicks `late` seconds after the light is on the mat; `skip`: the ones it leaves */
function play(s: PapersS, o: {late?: number; skip?: (h: House) => boolean; each?: (s: PapersS) => void; how?: 'flick' | 'button' | 'one' | 'tap'} = {}) {
  const {late = 0, skip = () => false, how = 'flick'} = o, done = new Set<number>()
  while (!s.done && s.t < 90) {
    if (s.phase === 'ride') { const h = s.houses.find(q => !q.his && q.got === 'no' && !done.has(q.i) && !q.past); if (h && !skip(h) && s.armT >= RIDE.again) { const lead = s.v * late; if (landsAt(s) - (h.spot === 'basket' ? h.place + 0.5 * Math.sin((s.w + RIDE.high + (s.seed % 7) * 0.37) * Math.PI * 2 / 2.6) : h.place) >= lead) { done.add(h.i); if (how === 'flick') flick(s, h.side); else if (how === 'button') P.press(s, h.side < 0 ? 'left' : 'right', true); else D.tap(s) } } }
    else if (s.phase === 'home' && s.pt > 1.5 && how !== 'one') flick(s, 1)
    D.step(s, DT); o.each?.(s)
  }
  return s
}
const idle = (o: O = {}, each?: (s: PapersS) => void) => { const s = make(o); while (!s.done && s.t < 90) { D.step(s, DT); each?.(s) } return s }

describe('before the street wakes · the road', () => {
  it('the houses of one side are seven metres apart, and any two three and a half', () => {
    for (const seed of [1, 2, 3, 9, 77]) { const all = houses(seed, 0).filter(h => !h.his); expect(all).toHaveLength(16); for (const a of all) for (const b of all) if (a.i < b.i) expect(b.place - a.place, `${a.i} ${b.i}`).toBeGreaterThanOrEqual(a.side === b.side ? 7 : 3.5) }
  })
  it('a paper comes down where the edge of the light was when it left the hand, whatever the speed', () => {
    for (const d of [4, 30, 45, 58, 80, 110]) { const s = make({again: true}); s.d = d; s.v = speedAt(d); s.houses.forEach(h => { h.got = 'dead' }); const L = landsAt(s); expect(L).toBeCloseTo(d + leadOf(s.v), 6); flick(s, 1); expect(s.fly.at(-1)!.to.v).toBeCloseTo(L, 6) }
  })
  it('two mornings of one week are not the same lane, and one seed is one lane', () => {
    const key = (o: O) => make(o).houses.map(h => h.spot[0] + (h.bin ? '1' : '0')).join(''); expect(key({seed: 5})).toBe(key({seed: 5})); expect(new Set([0, 1, 2, 3, 4, 5].map(times => key({seed: 5, times}))).size).toBeGreaterThanOrEqual(5)
  })
})

describe('before the street wakes · it plays to its end', () => {
  it('on the light is dead on at every house and every level, and the count on the card is that run', () => {
    for (const level of [0, 1, 2]) { const s = play(make({level})); expect(s.done).toBe(true); expect(s.houses.filter(h => !h.his).map(h => h.got), `level ${level}`).toEqual(Array(16).fill('dead')); expect(D.stars(s)).toBe(3); expect(s.best).toBe(16); expect(s.woken).toBe(0); expect(s.t).toBeGreaterThan(28); expect(s.t).toBeLessThan(48) }
  })
  it('a thumb a quarter of a second behind the light still delivers', () => {
    for (const level of [0, 1]) { const s = play(make({level}), {late: 0.14}); expect(s.given, `level ${level}`).toBeGreaterThanOrEqual(14) }
  })
  it('late is the bin and somebody wakes; early is a paper on the stones, and the house is still lit', () => {
    const s = make({again: true}), h = s.houses.find(q => q.bin && q.i > 7 && q.spot === 'step')!; s.houses.forEach(q => { if (q.i < h.i) { q.got = 'dead'; q.past = true } }); s.d = h.place - 11; s.v = speedAt(s.d)
    while (edge(s, h) < -1.6) D.step(s, DT); flick(s, h.side); expect(s.fly.at(-1)!.how).toBe('slap'); expect(nextOf(s, h.side)).toBe(h)
    // (the second one leaves while the first is still in the air)
    while (edge(s, h) < 0) D.step(s, DT); flick(s, h.side); while (s.fly.some(f => !f.down)) D.step(s, DT); expect(h.got).not.toBe('no'); expect(s.clangs).toBe(0)
    const l = make({again: true}), g = l.houses.find(q => q.i === h.i)!; l.houses.forEach(q => { if (q.i < h.i) { q.got = 'dead'; q.past = true } }); l.d = h.place - 11; l.v = speedAt(l.d); while (edge(l, g) < 0.3 * l.v) D.step(l, DT); flick(l, g.side); expect(l.fly.at(-1)!.how).toBe('late'); while (l.fly.some(f => !f.down)) D.step(l, DT); expect(l.clangs).toBe(1); expect(l.woken).toBe(1); expect(l.houses.some(q => q.up >= 0 && q.place > g.place)).toBe(true)
  })
  it('a slow finger, a tap on the glass and a finger the phone took away throw nothing; a long one throws once, and a finger coming back throws only when the light is at a mat there', () => {
    const s = make({again: true}); s.d = 6; const n = () => s.n, at = (k: 'down' | 'move' | 'up', x: number, t: number) => D.input(s, {k, p: {x, y: 0.8}, t, aim: null, aspect: ASPECT})
    at('down', 0.5, 0); for (let i = 1; i <= 20; i++) at('move', 0.5 + i * 0.008, i * 60); at('up', 0.66, 1230); expect(n()).toBe(0); at('down', 0.4, 2000); at('up', 0.4, 2040); expect(n()).toBe(0)
    at('down', 0.4, 3000); at('move', 0.45, 3040); P.cancel(s); at('move', 0.8, 3060); expect(n()).toBe(0)
    at('down', 0.3, 4000); at('move', 0.5, 4050); at('move', 0.7, 4100); at('move', 0.9, 4150); expect(n()).toBe(1); for (let i = 0; i < 25; i++) D.step(s, DT); s.d = 16; at('move', 0.86, 4600); at('move', 0.6, 4660); expect(n(), 'nothing to throw at').toBe(1)
    const h = nextOf(s, -1)!; s.d = h.place - leadOf(s.v); at('move', 0.86, 5600); at('move', 0.6, 5660); expect(n()).toBe(2)
  })
  it('a hand that never comes gets home: the first mat waits and is thrown for him, the last is his father’s, and there is a star', () => {
    const s = idle(); expect(s.done).toBe(true); expect(s.given).toBeGreaterThanOrEqual(1); expect(s.own).toBe(false); expect(D.stars(s)).toBe(1); expect(D.result(s).tier).toBe('scrappy'); expect(s.t).toBeLessThan(56)
  })
  it('a thumb that shakes left and right without looking runs out of nothing it needs: his father’s paper is never thrown', () => {
    const s = make(); let k = 0, side = 1; while (!s.done && s.t < 90) { D.step(s, DT); if ((k += DT) > 0.32) { k = 0; side = -side; if (s.phase === 'ride') { flick(s, side); expect(s.box).toBeGreaterThanOrEqual(1) } } }
    expect(s.done).toBe(true); expect(s.lob).toBeGreaterThan(0); expect(D.stars(s)).toBeLessThan(3)
  })
  it('the buttons reach three stars, one button finishes, and an early finger inside the wait is kept', () => {
    expect(D.stars(play(make(), {how: 'button'}))).toBe(3); const t = play(make(), {how: 'tap'}); expect(t.done).toBe(true); expect(D.stars(t)).toBe(2)
    const s = make({again: true}); s.d = 6; flick(s, -1); while (s.armT < RIDE.again - 0.08) D.step(s, DT); flick(s, 1); expect(s.n).toBe(1); for (let i = 0; i < 8; i++) D.step(s, DT); expect(s.n).toBe(2)
  })
})

describe('before the street wakes · the street', () => {
  it('nobody wakes on top of somebody: four clangs are a street that says good morning', () => {
    const woke: number[] = []; let was = 0; const s = play(make({level: 2}), {late: 0.3, each: q => { if (q.woken > was) { was = q.woken; woke.push(q.w) } }}); expect(s.clangs).toBeGreaterThanOrEqual(4)
    woke.forEach((t, i) => { if (i) expect(t - woke[i - 1]!).toBeGreaterThanOrEqual(1.19) }); expect(s.woken).toBeLessThanOrEqual(4); expect(s.party).toBe(true); expect(howOf(s)).toBe('up'); expect(D.result(s).flags['act:papers:how']).toBe('up')
  })
  it('no paper comes down on a man, a woman or a dog, and no slipper on the boy', () => {
    for (const late of [0, 0.1, 0.3]) for (const seed of [3, 8, 21]) play(make({seed, level: 1}), {late, each: s => {
      const who = [...D.cast(s), D.hero(s)], dog = D.scene(s) as unknown as {dog: {u: number; v: number} | null}
      for (const f of s.fly) if (f.down && s.w - f.t0 - f.T < DT * 1.5) { for (const a of who) if (a.at.y < 5) expect(Math.hypot(f.to.u - a.at.u, f.to.y - a.at.y, f.to.v - s.d - a.at.v), `${(a as {who?: string}).who ?? 'the boy'} ${f.how}`).toBeGreaterThan(0.5); if (dog.dog) expect(Math.hypot(f.to.u - dog.dog.u, f.to.v - s.d - dog.dog.v), 'the dog').toBeGreaterThan(0.5) }
    }})
    expect(BOX.seat - -1.27).toBeGreaterThan(0.3); for (const [at, side] of DOG) if (at < 130) for (const h of houses(1, 0)) if (!h.his && h.side === side) expect(Math.abs(h.place - at), `the dog at ${at}`).toBeGreaterThanOrEqual(5)
  })
  it('the dog delivers one at most, and never one that was not thrown', () => {
    for (const seed of [2, 5, 11]) { const s = play(make({seed}), {late: -0.45}); expect(s.houses.filter(h => h.got === 'dog').length).toBeLessThanOrEqual(1) } expect(idle().houses.filter(h => h.got === 'dog')).toHaveLength(0)
  })
  it('only the ones close to them are bodies, and nobody says a thing twice', () => {
    for (const late of [0, 0.3]) { const said: string[] = []; play(make(), {late, each: s => { expect(D.cast(s).length).toBeLessThanOrEqual(5); expect(new Set(D.cast(s).map(c => c.who)).size).toBe(D.cast(s).length); const k = D.say!(s)?.key; if (k && k !== said.at(-1)) said.push(k) }}); expect(new Set(said).size, said.join(' ')).toBe(said.length); expect(said.length).toBeGreaterThanOrEqual(5) }
  })
})

describe('before the street wakes · in his life', () => {
  it('his best is kept only when it is better, another go starts on the road, and leaving writes nothing', () => {
    const s = play(make({best: 9}), {skip: h => h.i % 4 === 3}); expect(s.best).toBeLessThan(9); expect(D.result(s).flags[PAPERS_BEST]).toBe(9); expect(D.result(play(make({best: 9}))).flags[PAPERS_BEST]).toBe(16)
    const again = make({again: true}); expect(again.phase).toBe('ride'); expect(D.result(again).flags).toEqual({}); let k = 0; while (!nextOf(again) || edge(again, nextOf(again)!) < 0) { D.step(again, DT); k += DT } expect(k).toBeLessThan(1.6)
  })
  it('another go never costs him what he has won, and the record is the best of them all', () => {
    const went = (s: PapersS): Went => ({r: D.result(s), stars: D.stars(s) ?? 0}), good = went(play(make())), poor = went(idle({again: true})), o = {done: true, again: true, record: PAPERS_BEST}
    const t = takenHome(good, poor, o); expect(t.stars).toBe(3); expect(t.r.tier).toBe('clean'); expect(t.r.flags[PAPERS_BEST]).toBe(16); expect(takenHome(poor, good, o).stars).toBe(3); expect(takenHome(good, went(make({again: true})), {...o, done: false}).stars).toBe(3)
    expect(takenHome(good, poor, {done: true}), 'any other game: the last go').toBe(poor); expect(takenHome(null, poor, o)).toBe(poor)
  })
  it('the tap costs the third star and the record, but not for his father’s paper, and the card promises nothing it does not keep', () => {
    const s = play(make({best: 3}), {how: 'tap'}); expect(D.result(s).flags[PAPERS_BEST]).toBe(3); expect(P.stat(s).key).toContain('given')
    const l = make(); while (!l.done) { if (l.phase === 'home') D.tap(l); else { const h = nextOf(l); if (h && l.armT >= RIDE.again && Math.abs(edge(l, h)) < 0.12 && h.spot !== 'basket') flick(l, h.side) } D.step(l, DT) } expect(l.own).toBe(true); expect(l.assist).toBe(false)
  })
  it('a flick just after the one that went by itself is the same throw', () => {
    for (const still of [true, false]) { const s = make({still}), h = s.houses[2]!; while (!h.tried) D.step(s, DT); for (let i = 0; i < 20; i++) D.step(s, DT); const n = s.n; flick(s, h.side); expect(s.n).toBe(n); expect(s.miss).toBe(0) }
  })
  it('whoever stands on a balcony has one under them', () => {
    const s = make({again: true}); for (const h of s.houses) { h.up = s.w - 1; s.d = Math.min(RIDE.stop, h.place - 6); const a = D.cast(s).find(c => c.who === h.who && Math.abs(c.at.v - (h.place - s.d)) < 1.5); if (a) expect(a.at.y, `${h.i} ${h.spot}`).toBeCloseTo(h.spot === 'step' ? RIDE.step : (h.spot === 'basket' ? RIDE.loft : RIDE.deck) + 0.03, 5) }
  })
  it('the cards say what happened', () => {
    const how = (s: PapersS) => D.result(s).flags['act:papers:how']; expect(how(play(make()))).toBe('asleep'); expect(how(idle())).toBe('half'); expect(how(play(make({times: 1})))).toBe('oiled'); for (const h of ['asleep', 'oiled', 'few', 'up', 'half']) expect(ACTS3D_WORDS[`story.act.${PAPERS_ID}.story.${h}`]).toBeTruthy()
  })
  it('the lines are short enough to be heard while the road goes by', () => { for (const [k, v] of Object.entries(P.words)) if (k.includes('.say.')) { expect(v.split(/\s+/).length, k).toBeLessThanOrEqual(8); expect(v.length, k).toBeLessThanOrEqual(46) } })
})
export type {Side}
