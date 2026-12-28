/**
 * LIFE · no radio today (`lib/life/hood/acts3d/fogged.ts`, `foggedRead.ts`): a talk without a word. Whatever he draws is
 * answered, his father never draws over a line that is still being drawn, a finger that never comes gets a whole ride too, and
 * both faces are on the glass from the first second to the last.
 */
import {describe, expect, it} from 'vitest'
import {CAR, FOG, FOGGED_ID, FOGGED_PLUG, foggedCam, howOf, type FoggedS} from '@/lib/life/hood/acts3d/fogged'
import {HALVES, PANE, boxOf, halfOf, lengthOf, replyTo, sortOf, thingOf, type P2, type Sort} from '@/lib/life/hood/acts3d/foggedRead'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {IN_FULL_AT} from '@/lib/life/hood/story/way-acts'
import type {ActId} from '@/lib/life/hood/story/script/types'

const P = FOGGED_PLUG, D = P.def, DT = 1 / 60, C = {v: 0.12, y: 1.04}
const ring = (r: number, laps = 1, c: P2 = C, n = 30): P2[] => Array.from({length: Math.round(n * laps) + 1}, (_, i) => ({v: c.v + r * Math.cos((i / n) * Math.PI * 2), y: c.y + r * 0.95 * Math.sin((i / n) * Math.PI * 2)}))
const path = (...q: [number, number][]): P2[] => { const o: P2[] = []; q.forEach(([v, y], i) => { const to = {v: C.v + v, y: C.y + y}, a = o[o.length - 1]; if (!i || !a) { o.push(to); return } for (let k = 1; k <= 12; k++) o.push({v: a.v + ((to.v - a.v) * k) / 12, y: a.y + ((to.y - a.y) * k) / 12}) }); return o }
const dot = (v: number, y: number): P2[] => [{v: C.v + v, y: C.y + y}]
const heart: P2[] = Array.from({length: 41}, (_, i) => { const t = (i / 40) * Math.PI * 2; return {v: C.v + 0.088 * Math.sin(t) ** 3, y: C.y + 0.0055 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))} })
const rub = path(...Array.from({length: 11}, (_, i): [number, number] => [i % 2 ? 0.08 : -0.08, -0.06 + i * 0.011]))
const SHAPES: readonly [string, Sort, P2[][]][] = [
  ['a dot', 'dot', [dot(0, 0)]], ['two dots', 'eyes', [dot(-0.03, 0), dot(0.03, 0)]], ['stars', 'stars', [dot(-0.04, 0), dot(0.02, 0.07), dot(0.06, 0)]], ['a ring', 'ring', [ring(0.07)]], ['a small ring', 'ring', [ring(0.035)]], ['a ring that does not close', 'ring', [ring(0.07, 0.87)]],
  ['a box', 'four', [path([-0.07, -0.05], [-0.07, 0.05], [0.07, 0.05], [0.07, -0.05], [-0.07, -0.05])]], ['a roof', 'three', [path([-0.07, -0.05], [0, 0.07], [0.07, -0.05], [-0.07, -0.05])]], ['a heart', 'heart', [heart]], ['a line', 'flat', [path([-0.12, 0], [0.12, 0.01])]], ['a post', 'post', [path([0, -0.1], [0, 0.1])]],
  ['a goal in one', 'posts', [path([-0.09, -0.05], [-0.09, 0.05], [0.09, 0.05], [0.09, -0.05])]], ['a goal in three', 'posts', [path([-0.09, -0.05], [-0.09, 0.05]), path([-0.09, 0.05], [0.09, 0.05]), path([0.09, 0.05], [0.09, -0.05])]],
  ['a face', 'face', [ring(0.08), ring(0.004, 1, {v: C.v - 0.03, y: C.y + 0.02}, 5), ring(0.004, 1, {v: C.v + 0.03, y: C.y + 0.02}, 5)]], ['two wheels', 'wheels', [ring(0.03, 1, {v: 0.05, y: 1}), ring(0.03, 1, {v: 0.17, y: 1})]], ['a cross', 'cross', [path([-0.06, 0], [0.06, 0]), path([0, -0.06], [0, 0.06])]],
  ['letters', 'words', [0, 1, 2, 3, 4].map(i => path([-0.12 + i * 0.05, -0.02], [-0.12 + i * 0.05, 0.02], [-0.1 + i * 0.05, 0]))], ['rubbed clean', 'rub', [rub]], ['somebody', 'person', [ring(0.022, 1, {v: C.v, y: C.y + 0.09}), path([0, 0.066], [0, -0.02]), path([-0.05, 0.03], [0.05, 0.035]), path([-0.04, -0.09], [0, -0.02], [0.04, -0.09])]], ['a house in one', 'home', [path([-0.06, -0.06], [-0.06, 0.03], [0, 0.09], [0.06, 0.03], [0.06, -0.06], [-0.06, -0.06])]],
  ['a star in one', 'star', [path(...[0, 2, 4, 1, 3, 0].map((i): [number, number] => [0.085 * Math.sin((i * Math.PI * 2) / 5), 0.085 * Math.cos((i * Math.PI * 2) / 5)]))]], ['a snail’s house', 'spiral', [Array.from({length: 90}, (_, i) => ({v: C.v + (0.01 + i * 0.0009) * Math.cos(i / 4.6), y: C.y + (0.01 + i * 0.0009) * Math.sin(i / 4.6)}))]],
  ['a corner', 'odd', [path([-0.05, 0.06], [-0.05, -0.05], [0.06, -0.05])]],
]
type O = {v?: string; seed?: number; level?: number}
const make = (o: O = {}) => D.start({act: FOGGED_ID as unknown as ActId, seed: 11, level: 0, ...o} as never) as unknown as FoggedS
/** a finger that draws `pick(s)` at every light that is his, a point a frame, and at the last one goes over it again until it is red (`once`: it does not); `each` sees every step */
function ride(o: O, pick: ((s: FoggedS) => P2[][]) | null, each?: (s: FoggedS) => void, once = false): FoggedS {
  const s = make(o); let todo: P2[][] = [], i = 0, wait = 0, at = -1
  while (!s.done && s.t < 90) {
    D.step(s as never, DT); each?.(s); if (!pick) continue; wait -= DT
    if (at !== s.n && ((s.phase === 'drive' && s.order[s.n] === 'me') || s.waitT > 0.8)) { todo = pick(s).map(l => [...l]); at = s.n; i = 0; wait = 0.6 }
    if (!todo.length && !once && s.n === 2 && s.phase === 'drive' && s.red < 0.1 && s.first > 0) todo = pick(s).map(l => [...l])
    const l = todo[0]; if (!l || wait > 0) continue
    const q = l[i]!, aim = {u: CAR.glass, ...q}, t = s.t * 1000; D.input(s as never, {k: i ? 'move' : 'down', p: {x: 0.5, y: 0.5}, t, aim} as never); i++
    if (i >= l.length) { D.input(s as never, {k: 'up', p: {x: 0.5, y: 0.5}, t, aim} as never); todo.shift(); i = 0; wait = 0.3 }
  }
  return s
}

describe('no radio today · his father reads the glass', () => {
  it.each(SHAPES)('%s is %s', (_what, sort, lines) => { expect(sortOf(lines)).toBe(sort) })
  it('the same line a third smaller, or drawn the other way round, is still the same thing', () => {
    for (const [what, sort, lines] of SHAPES) { if (sort === 'dot' || sort === 'words') continue
      expect(sortOf(lines.map(l => [...l].reverse())), `${what}, backwards`).toBe(sort)
      if (what !== 'a small ring' && sort !== 'spiral' /* (smaller, the finger fills it) */ && sort !== 'face' && sort !== 'wheels') expect(sortOf(lines.map(l => l.map(q => ({v: C.v + (q.v - C.v) * 0.7, y: C.y + (q.y - C.y) * 0.7})))), `${what}, smaller`).toBe(sort) }
  })
  it('there is an answer to everything, all of it on the glass, and no longer than the light is red', () => {
    for (const [what, sort, lines] of SHAPES) for (const seed of [1, 2, 3, 4]) for (const shift of [-0.3, 0, 0.2]) for (const up of [-0.2, 0, 0.24]) {
      const L = lines.map(l => l.map(q => ({v: Math.max(PANE.v0 + 0.012, Math.min(PANE.v1 - 0.012, q.v + shift)), y: Math.max(PANE.y0 + 0.012, Math.min(PANE.y1 - 0.012, q.y + up))}))), a = replyTo(sortOf(L), seed, [], L).lines, A = boxOf(a)
      expect(a.length, what).toBeGreaterThan(0); expect(a.reduce((n, l) => n + lengthOf(l), 0) / FOG.fast, what).toBeLessThan(5.2)
      if (sort !== 'words') expect(Math.min(A.w, A.h), `${what} ${shift} ${up}: not pressed flat against the edge`).toBeGreaterThan(0.018)
      for (const l of a) for (const q of l) { expect(q.v, `${what} ${shift}`).toBeGreaterThanOrEqual(PANE.v0); expect(q.v, what).toBeLessThanOrEqual(PANE.v1); expect(q.y, what).toBeGreaterThanOrEqual(PANE.y0); expect(q.y, what).toBeLessThanOrEqual(PANE.y1) }
    }
  })
  it('one kind of drawing does not always get one answer, and nothing he already drew comes twice while there is another', () => {
    for (const sort of ['ring', 'four', 'flat'] as const) { const had: ReturnType<typeof thingOf>[] = []; for (let i = 0; i < 3; i++) had.push(thingOf(sort, 5 + i, had)); expect(new Set(had).size, sort).toBeGreaterThanOrEqual(2) }
  })
  it('his halves are halves: something is missing on the side of the boy’s hand', () => { for (const k of HALVES) { const h = halfOf(k).flat(); expect(h.length, k).toBeGreaterThan(1); expect(Math.min(...h.map(q => q.v)), k).toBeGreaterThan(PANE.v0 + 0.08) } })
})

describe('no radio today · the ride', () => {
  it('nobody touches the glass, and he is driven home all the same, in both versions', () => {
    for (const v of [undefined, 'his']) for (const seed of [1, 5, 9]) { const s = ride({v, seed}, null); expect(s.done, String(v)).toBe(true); expect(s.t).toBeGreaterThan(20); expect(s.t).toBeLessThan(45); expect(D.stars(s as never)).toBe(1); expect(howOf(s)).toBe('quiet'); expect(D.result(s as never).grade).not.toBe('missed'); expect(s.strokes.some(x => x.by === 0)).toBe(false) }
  })
  it.each(SHAPES)('whoever draws %s is answered at all three lights', (_what, _sort, lines) => {
    for (const v of [undefined, 'his']) { const s = ride({v}, () => lines); expect(s.done).toBe(true); expect(s.both, String(v)).toBe(3); expect(howOf(s)).toBe('all'); expect(D.stars(s as never)).toBe(3); expect(s.t).toBeLessThan(75) }
  })
  it('a ring gone over three times is a ring, not a tangle', () => { const seen: Sort[] = []; ride({}, () => [ring(0.075, 3)], s => { if (s.phase === 'stop' && s.dad && s.n !== 1) seen.push(s.sort) }); expect([...new Set(seen)]).toEqual(['ring']) })
  it('what is gone over at the last light, again and again, is still what it was', () => {
    for (const [what, sort, lines] of SHAPES) { if (!['ring', 'heart', 'flat', 'post', 'posts', 'four', 'three'].includes(sort) || what === 'a small ring') continue; let last: Sort = 'none'; ride({}, () => lines, s => { if (s.n === 2 && s.phase === 'stop' && s.dad) last = s.sort }); expect(last, what).toBe(sort) }
  })
  it('the big hand never starts while the small one is on the glass', () => {
    let was = false; for (const v of [undefined, 'his']) ride({v}, () => [ring(0.08), ring(0.03)], s => { const now = !!s.dad?.own; if (now && !was) expect(s.cur, `${v} ${s.n}`).toBeNull(); was = now })
  })
  it('every line of his begins under his finger', () => {
    const seen = new Set<unknown>(); let n = 0
    for (const v of [undefined, 'his']) ride({v}, () => [heart], s => { for (const x of s.strokes) if (x.by === 1 && !seen.has(x)) { seen.add(x); n++; const c = D.cast!(s as never).find(a => a.who === 'dad')!, q = c.pose.reachR!; expect(c.pose.tip).toBe('r'); expect(Math.hypot(q.u - CAR.glass, q.y - x.p[0]!.y, q.v - x.p[0]!.v), `${v} light ${s.n}`).toBeLessThan(0.04) } })
    expect(n).toBeGreaterThan(5)
  })
  it('at the last light the breath takes a line that is left, and keeps one that is gone over', () => {
    for (const v of [undefined, 'his']) { expect(ride({v}, () => [heart]).both, String(v)).toBe(3); const s = ride({v}, () => [heart], undefined, true); expect(s.both, String(v)).toBe(2); expect(D.stars(s as never)).toBe(2) }
  })
  it('a finger that never leaves the glass is answered as well, resting or running about', () => {
    for (const v of [undefined, 'his']) for (const run of [false, true]) { const s = make({v}); let i = 0, slow = 0
      while (!s.done && s.t < 90) { const t0 = performance.now(); D.step(s as never, DT); slow = Math.max(slow, performance.now() - t0); const q = run ? {v: 0.1 + 0.16 * Math.sin(i / 5), y: 1.05 + 0.14 * Math.sin(i / 7.3)} : C; D.input(s as never, {k: i++ ? 'move' : 'down', p: {x: 0.5, y: 0.5}, t: s.t * 1000, aim: {u: CAR.glass, ...q}} as never) }
      expect(s.done, `${v} ${run}`).toBe(true); expect(s.t).toBeLessThan(75); expect(s.both, `${v} ${run}`).toBeGreaterThanOrEqual(1); expect(slow, 'one step of it').toBeLessThan(60) }
  })
  it('whoever leaves it to his father and then adds to it drew with him, and nobody who drew is told that he did not', () => {
    const s = make(); let n = -1; while (!s.done && s.t < 90) { D.step(s as never, DT); if (s.phase === 'stop' && s.dad && s.dad.i >= s.dad.todo.length - 1 && n !== s.n) { n = s.n; for (const q of [dot(0.03, 0.03), dot(0.06, 0.03)]) { D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: {u: 0.6, ...q[0]!}} as never); D.input(s as never, {k: 'up', p: {x: 0.5, y: 0.5}, t: 0, aim: null} as never) } } }
    expect(s.both).toBeGreaterThanOrEqual(2); expect(howOf({both: 0, touched: true})).toBe('apart'); expect(P.stat!(({both: 0, touched: true}) as never).key).not.toContain('none')
  })
  it('the button draws for him, once at a time, and that way is two stars at most', () => {
    const s = make(); let n = 0; while (!s.done && s.t < 90) { D.step(s as never, DT); if (n++ % 40 === 0) P.press(s as never, 'draw', true) } expect(s.done).toBe(true); expect(s.both).toBe(3); expect(D.stars(s as never)).toBe(2)
  })
  it('a finger the phone took away leaves no line open, and the glass is only sent again when something on it changed', () => {
    const s = make(); for (let i = 0; i < 60; i++) D.step(s as never, DT); const r0 = s.rev; for (let i = 0; i < 30; i++) D.step(s as never, DT); expect(s.rev).toBe(r0)
    D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: {u: 0.6, ...C}} as never); expect(s.cur).not.toBeNull(); P.cancel(s as never); expect(s.cur).toBeNull(); D.input(s as never, {k: 'move', p: {x: 0.6, y: 0.5}, t: 20, aim: {u: 0.6, v: 0.2, y: 1}} as never); expect(s.cur).toBeNull()
  })
  it('what was on the glass goes with him: the last thing drawn, and by how many hands', () => { const f = D.result(ride({}, () => [heart]) as never).flags; expect(f['act:fogged:how']).toBe('all'); expect(D.result(ride({}, null) as never).flags['act:fogged:how']).toBe('quiet') })
})

describe('no radio today · the picture', () => {
  it('both heads are inside the window from the first second to the last, upright and lying down, and the drawing is between them', () => {
    for (const aspect of [390 / 844, 360 / 640, 844 / 390]) for (const v of [undefined, 'his']) ride({v}, () => [heart], s => {
      s.aspect = aspect; const cam = foggedCam(s, aspect).at
      for (const a of [D.hero(s as never), ...D.cast!(s as never)]) { const p = {u: a.at.u, y: 1.14, v: a.at.v + 0.05}, k = (CAR.glass - cam.u) / (p.u - cam.u), v1 = cam.v + (p.v - cam.v) * k, y1 = cam.y + (p.y - cam.y) * k; expect(v1, `${aspect} ${s.phase} ${s.n}`).toBeGreaterThan(-0.42); expect(v1, `${aspect} ${s.phase} ${s.n}`).toBeLessThan(0.48); expect(y1).toBeGreaterThan(0.95); expect(y1).toBeLessThan(1.36) }
    })
  }, 60_000)
  it('he smiles only when something was drawn by two, and nobody says a word', () => {
    let smiled = false; ride({}, null, s => { smiled ||= D.cast!(s as never)[0]!.pose.mood === 'smile'; expect(D.says?.(s as never) ?? null).toBeNull() }); expect(smiled).toBe(false)
    ride({}, () => [heart], s => { smiled ||= D.cast!(s as never)[0]!.pose.mood === 'smile' }); expect(smiled).toBe(true)
  })
})

describe('no radio today · in the story', () => {
  it('both quiet ways of the chapter open it, and the one that says nothing is the one where Dad begins', () => { expect(IN_FULL_AT['ul07-dads-car/sit']).toMatchObject({act: FOGGED_ID}); expect(IN_FULL_AT['ul07-dads-car/quiet']).toMatchObject({act: FOGGED_ID, v: 'his'}); expect(make().order[0]).toBe('me'); expect(make({v: 'his'}).order[0]).toBe('his') })
  it('every word it may say is written', () => { for (const k of ['title', 'cut.1', 'cut.2', 'cut.3', 'story.all', 'story.some', 'story.one', 'story.apart', 'story.quiet']) expect(ACTS3D_WORDS[`story.act.${FOGGED_ID}.${k}`], k).toBeTruthy() })
})
