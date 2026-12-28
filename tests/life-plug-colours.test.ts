/**
 * LIFE · half the yard (`lib/life/hood/acts3d/colours.ts`): nobody comes out in colours unless he was looked at while he
 * looked, a finger that waves at everybody is no better than one that waits, and a boy who never lifts a finger still hears
 * the bell.
 */
import {describe, expect, it} from 'vitest'
import {ALL, COLOURS_ID, COLOURS_PLUG, FOLK, KIDS, YARD, chestOf, coloursCam, howMany, upOf, type ColoursS} from '@/lib/life/hood/acts3d/colours'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {lensOf, newAct3d, shaped} from '@/lib/life/hood/acts3d'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {IN_FULL_AT} from '@/lib/life/hood/story/way-acts'
import type {ActId} from '@/lib/life/hood/story/script/types'

const P = COLOURS_PLUG, D = P.def, DT = 1 / 60
type O = {v?: string; seed?: number; level?: number}
const make = (o: O = {}) => D.start({act: COLOURS_ID as unknown as ActId, seed: 11, level: 0, ...o} as never) as unknown as ColoursS
/** where a child is on the plane the finger is read on */
const on = (i: number) => { const c = coloursCam(0.46).at, q = chestOf(i), k = (YARD.plane - c.v) / (q.v - c.v); return {u: c.u + (q.u - c.u) * k, y: c.y + (q.y - c.y) * k, v: YARD.plane} }
const looker = (s: ColoursS) => s.kids.findIndex(k => k.lit < 0 && k.until > 0 && s.w >= k.from)
type Hand = {slow?: number; miss?: number; wave?: boolean; /** from side to side on one line, reacting to nobody: [seconds there and back, how wide, how high] */ sweep?: readonly [number, number, number]; never?: boolean; still?: boolean; flicker?: boolean}
/** a hand that goes to whoever looks, `slow` seconds after he sees it, at the speed of a thumb */
function play(o: O, h: Hand = {}, each?: (s: ColoursS) => void): ColoursS {
  const s = make(o); let at = {u: 0, y: 1.9}, seen = -1, since = 0, down = false, w = 0
  const send = (k: 'down' | 'move' | 'up') => D.input(s as never, {k, p: {x: 0.5, y: 0.5}, t: w * 1000, aim: {...at, v: YARD.plane}, aspect: 0.46} as never)
  while (!s.done && w < 90) {
    D.step(s as never, DT); w += DT; each?.(s); if (h.never) continue
    if (!down && w > 0.5 && (s.phase !== 'gate' || s.pt > YARD.beat * (YARD.count - 1) + 0.55)) { send('down'); down = true; continue }
    if (h.flicker && down && Math.floor(w * 2) % 2) { send('up'); down = false; continue }
    if (h.still || !down) continue
    if (h.wave) { at = {u: 1.6 * Math.sin(w * 5), y: 1.1 + 0.7 * Math.sin(w * 3.1)}; send('move'); continue }
    if (h.sweep) { at = {u: h.sweep[1] * Math.sin((w * Math.PI * 2) / h.sweep[0]), y: h.sweep[2]}; send('move'); continue }
    const i = looker(s); if (i !== seen) { seen = i; since = 0 } since += DT; if (i < 0 || since < (h.slow ?? 0.35)) continue
    const g = on(i), k = Math.min(1, DT * 9); at = {u: at.u + (g.u + (h.miss ?? 0) - at.u) * k, y: at.y + (g.y - at.y) * k}; send('move')
  }
  return s
}
const SEEDS = [1, 7, 11, 42, 99, 1234, 77, 5]

describe('half the yard', () => {
  it('opens in the lens of the glass it is on, before any finger', () => {
    const wide = shaped(newAct3d(COLOURS_ID as never, {seed: 3}), 844 / 390)
    expect(lensOf(wide, 844 / 390).fov).toBe(coloursCam(2).fov)
    expect(lensOf(shaped(newAct3d(COLOURS_ID as never, {seed: 3}), 0.46), 0.46).fov).toBe(coloursCam(0.46).fov)
  })
  it('a hand that looks where they look lights the whole wall, and a slower one half the yard or more', () => {
    for (const v of ['open', 'under']) for (const seed of SEEDS) { const s = play({v, seed}); expect(howMany(s), `${v} ${seed}: ${upOf(s)}`).toBe('wall'); expect(D.stars(s as never)).toBe(3) }
    for (const seed of SEEDS) expect(howMany(play({seed}, {slow: 1.1})), String(seed)).not.toBe('few')
  })
  it('a finger that waves at the whole yard, or only holds it up, does worse than one that waits for a pair of eyes', () => {
    for (const seed of SEEDS) { const good = upOf(play({seed})), wave = upOf(play({seed}, {wave: true})), still = upOf(play({seed}, {still: true})); expect(wave, `wave ${seed}`).toBeLessThan(good); expect(howMany(play({seed}, {still: true})), `still ${seed}`).toBe('few'); expect(still).toBeLessThan(wave + 6) }
  })
  it('a slow sweep over the whole yard, on whatever line, is not looking at anybody: it never takes the wall', () => {
    for (const v of ['open', 'under']) for (const every of [3, 4, 5, 7]) for (const wide of [0.7, 1, 1.3]) for (const high of [1, 1.2, 1.5]) {
      const got = SEEDS.map(seed => howMany(play({v, seed}, {sweep: [every, wide, high]}))); expect(got.filter(x => x === 'wall').length, `${v}, every ${every} s, ${wide} wide at ${high}: ${got}`).toBeLessThan(2) }
  })
  it('nobody lights but whoever looked, one child of the seven at a time and his own friends after him', () => {
    for (const seed of SEEDS) { let was: ColoursS | null = null
      play({seed}, {}, s => { if (was) s.kids.forEach((k, i) => { if (k.lit >= 0 && was!.kids[i]!.lit < 0 && i) expect(was!.kids[i]!.until, `${KIDS[i]!.who} was looking`).toBeGreaterThan(0) }); was = structuredClone(s) }) }
    const all = KIDS.flatMap(k => k.with); expect([...all].sort((a, b) => a - b)).toEqual(FOLK.map((_, i) => i)); expect(ALL).toBe(20)
  })
  it('a boy who never lifts a finger stands there, Ofir lifts his, and the bell rings for them both', () => {
    for (const v of ['open', 'under']) { const s = play({v}, {never: true}); expect(s.done, v).toBe(true); expect(s.t).toBeLessThan(55); expect(howMany(s), 'he was not one of them').toBe('none'); expect(s.kids[0]!.lit).toBeGreaterThanOrEqual(0); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags).toEqual({'act:colours:lit': 'none'}) }
  })
  it('it is over in under fifty seconds whatever the thumb does, and tapping does not finish it', () => { for (const seed of SEEDS) for (const h of [{}, {wave: true}, {flicker: true}, {miss: 0.5}] as Hand[]) expect(play({seed}, h).t).toBeLessThan(50) })
  it('the way that is played for him never gives three stars', () => {
    for (const v of ['open', 'under']) { const s = make({v}); for (let i = 0; i < 60 * 90 && !s.done; i++) { if (i === 60) D.tap(s as never); D.step(s as never, DT) } expect(howMany(s)).not.toBe('few'); expect(D.stars(s as never)).toBeLessThan(3) }
  })
  /** by the buttons: `slow` seconds after somebody looks, or every `blind` seconds whoever looks */
  const pressed = (o: O, h: {slow?: number; blind?: number}) => { const s = make(o); let since = 0, seen = -1, w = 0
    while (!s.done && w < 90) { D.step(s as never, DT); w += DT; if (P.shows(s as never, 'up')) { if (w > 0.6) P.press(s as never, 'up', true); continue }
      if (!P.shows(s as never, 'to')) continue
      if (h.blind) { if (w % h.blind < DT) P.press(s as never, 'to', true); continue }
      const i = looker(s); if (i !== seen) { seen = i; since = 0 } since += DT; if (i >= 0 && since >= h.slow! && since - DT < h.slow!) P.press(s as never, 'to', true) }
    return s }
  it('by the buttons it is the same game: whoever watches takes the wall, whoever only presses does not', () => {
    for (const v of ['open', 'under']) for (const seed of SEEDS) { const s = pressed({v, seed}, {slow: 0.35}); expect(howMany(s), `${v} ${seed}: ${upOf(s)}`).toBe('wall'); expect(D.stars(s as never)).toBe(3) }
    for (const blind of [0.2, 0.5, 0.9, 1.4]) expect(SEEDS.filter(seed => howMany(pressed({seed}, {blind})) === 'wall'), `every ${blind} s`).toHaveLength(0)
  })
  it('a button is there whenever his scarf is down, after a finger and after a pause as well', () => {
    const s = make(); for (let i = 0; i < 60; i++) D.step(s as never, DT); D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0} as never); expect(P.shows(s as never, 'up')).toBe(false); D.input(s as never, {k: 'up', p: {x: 0.5, y: 0.5}, t: 1} as never); expect(P.shows(s as never, 'up')).toBe(true)
    P.press(s as never, 'up', true); for (let i = 0; i < 300; i++) D.step(s as never, DT); expect(s.phase).toBe('yard'); expect(P.shows(s as never, 'to')).toBe(true); P.cancel!(s as never); expect(P.shows(s as never, 'up')).toBe(true)
  })
  it('on three is on the third beat', () => {
    const at = (d: number) => { const s = make({v: 'under'}); while (s.pt < 0.5 + YARD.beat * 2 + d) D.step(s as never, DT); D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0} as never); return s.three }
    expect([at(-0.8), at(0), at(0.2), at(0.8)]).toEqual(['early', 'with', 'with', 'late'])
  })
  it('everybody he may ask is on the glass of a phone, and no two of them share a finger’s width', () => {
    const cam = coloursCam(0.46), q = KIDS.map((_, i) => glassOf(cam, 0.46, chestOf(i)))
    q.forEach((a, i) => { expect(a.x, KIDS[i]!.who).toBeGreaterThan(0.06); expect(a.x, KIDS[i]!.who).toBeLessThan(0.94); expect(a.y).toBeGreaterThan(0.12); expect(a.y).toBeLessThan(0.86); q.forEach((b, j) => { if (j > i) expect(Math.hypot((a.x - b.x) * 390, (a.y - b.y) * 844), `${KIDS[i]!.who} and ${KIDS[j]!.who}`).toBeGreaterThan(48) }) })
  })
  it('both ways of the chapter open it, and the one under the jumper begins with the two of them', () => {
    expect(IN_FULL_AT['monday-colours/open']).toMatchObject({act: COLOURS_ID, go: 'school'}); expect(IN_FULL_AT['monday-colours/under']).toMatchObject({act: COLOURS_ID, go: 'school', v: 'under'}); expect(make({v: 'under'}).phase).toBe('gate'); expect(make().phase).toBe('stand')
  })
  it('no word of it opens a coat, and every one it may say is written', () => {
    for (const [k, t] of Object.entries(P.words)) expect(t, k).not.toMatch(/\b(zip|unzip|coat|jumper|jacket|neck|button|open)\b/i)
    for (const k of ['title', 'cut.1', 'cut.2', 'cut.3', 'story.none', 'story.few', 'story.half', 'story.wall']) expect(ACTS3D_WORDS[`story.act.${COLOURS_ID}.${k}`], k).toBeTruthy()
  })
})
