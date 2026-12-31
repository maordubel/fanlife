/**
 * LIFE · the back way (`lib/life/hood/acts3d/post.ts`): whoever looks at the card and lets go facing that door gets through;
 * whoever swings without looking does not; standing still costs nothing; a finger that never lifts is fetched.
 */
import {existsSync, readFileSync} from 'node:fs'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import * as THREE from 'three'
import {armOf, callerOf, doorAt, endName, leadOver, MARKS, norm, passed, pierOf, POST, POST_ID, POST_PLUG, postCam, routeOf, tolOf, turnRate, wasteOf, would, YARD, type Door, type PostS, type PostScene, type Side} from '@/lib/life/hood/acts3d/post'
import {TEMPO, filmLength} from '@/lib/life/hood/acts3d/film'
import {FACE_ROOM, glassOf, keepFace, turned} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, L3} from '@/lib/life/hood/acts3d/types'
import el from '@/lib/life/hood/i18n/el.json'
import he from '@/lib/life/hood/i18n/he.json'
import {SFX} from '@/lib/life/hood/sfx'
import {isYellow} from '@/lib/isYellow'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawPost, PAINTS} from '@/lib/life/rush-render/acts/post'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanGrip, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {readRig} from '@/lib/life/rush-render/human/rig'

const P = POST_PLUG, D = P.def, DT = 1 / 60, VS = [undefined, 'kickoff', 'two'] as const, TALL = 390 / 844, WIDE = 844 / 390
const make = (seed = 11, level = 0, v?: string): PostS => D.start({act: POST_ID as never, seed, level, v}) as unknown as PostS
const S = (s: PostS) => s as never
const send = (s: PostS, k: 'down' | 'move' | 'up', side: Side = 1, id = 0) => D.input(S(s), {k, p: {x: side > 0 ? 0.8 : 0.2, y: 0.85}, t: s.t * 1000, aspect: TALL, aim: null, id})
const tick = (s: PostS, each?: (s: PostS) => void) => { D.step(S(s), DT); each?.(s) }
const wait = (s: PostS, sec: number, each?: (s: PostS) => void) => { for (let i = 0; i < sec / DT && !s.done; i++) tick(s, each) }
const right = (s: PostS): Door => s.yards[Math.min(s.k, s.yards.length - 1)]!.right
/** until he stands at the post of a yard, or is out */
const arrive = (s: PostS, each?: (s: PostS) => void) => { let n = 0; while (!s.done && s.phase !== 'lean' && s.phase !== 'end' && n++ < 2000) tick(s, each) }
/** somebody who looks: the short way round to it, and lets go `off` degrees from its middle */
function reader(s: PostS, off = 0, each?: (s: PostS) => void, upTo = 99): void {
  let n = 0
  while (!s.done && n++ < 60 && s.k < upTo) { arrive(s, each); if (s.phase === 'end') { wait(s, 6, each); return } const d = right(s), side: Side = d === 0 ? -1 : 1, aim = doorAt(d) + (d === 1 ? 0 : side * off)
    send(s, 'down', side); if (d === 1) { tick(s, each); tick(s, each); send(s, 'up', side); off1(s, each); continue }
    let m = 0; while (side * norm(s.h - aim) < -1.5 && m++ < 600) tick(s, each); send(s, 'up', side); off1(s, each) }
}
const off1 = (s: PostS, each?: (s: PostS) => void) => { tick(s, each); while (s.phase === 'fling') tick(s, each) }
/** one who does not look: `hold` seconds each time, on the side `which` says */
function blind(s: PostS, hold: number, which: (n: number) => Side, sec = 140): void { let n = 0; const t0 = s.t; while (!s.done && s.t - t0 < sec) { arrive(s); if (s.phase === 'end') { wait(s, 6); return } const q = which(n++); send(s, 'down', q); wait(s, hold); send(s, 'up', q); tick(s) } }

describe('the back way, as it is played', () => {
  it('one right door in every yard, no two alike, straight on now and then and never twice running, and the same evening twice is the same', () => {
    const long = new Set<number>()
    for (let seed = 1; seed <= 200; seed++) for (const level of [0, 1, 2, 3]) { const {yards, out} = routeOf(seed, level), at = `${seed}/${level}`; expect(routeOf(seed, level)).toEqual({yards, out}); if (!level) long.add(yards.length)
      const d = yards.map(y => y.right), sides = d.filter(x => x !== 1); expect(d[0], at).not.toBe(1); expect(sides, at).toContain(0); expect(sides, at).toContain(2); const ahead = d.filter(x => x === 1).length; expect(ahead, at).toBeGreaterThanOrEqual(1); expect(ahead, at).toBeLessThanOrEqual(2); d.forEach((x, i) => { if (i && x === 1) expect(d[i - 1], at).not.toBe(1) })
      yards.forEach((y, i) => { expect(new Set(y.marks).size, at).toBe(3); if (i) expect(y.marks[y.right], at).not.toBe(yards[i - 1]!.marks[yards[i - 1]!.right]) })
      // no yard stands on another, nor on the way out
      const o = [...yards.map(y => y.o), out]; o.forEach((a, i) => o.slice(i + 1).forEach(b => expect(Math.max(Math.abs(a.u - b.u) - 3.8, Math.abs(a.v - b.v) - 3.6), at).toBeGreaterThan(0))) }
    expect(long.size).toBeGreaterThan(1)
  })
  it('whoever looks gets out with three stars, at every level, in every version; and a clumsy one too', () => {
    const took = new Set<string>()
    for (const v of VS) for (const level of [0, 1, 2, 3]) for (const seed of [1, 2, 3, 7, 11, 42, 99, 1234]) for (const off of [0, tolOf({lv: level}) * 0.75, -tolOf({lv: level}) * 0.75]) { const s = make(seed, level, v); reader(s, off); const at = `${v} ${level} ${seed} ${off}`
      expect(s.done, at).toBe(true); expect(s.waste, at).toBe(0); expect(D.stars(S(s)), at).toBe(3); expect(D.result(S(s)).flags, at).toEqual({'act:post:end': v === 'kickoff' ? 'before' : 'first'}); if (!off && !level) took.add(s.t.toFixed(1)) }
    expect(took.size, 'no two evenings are as long').toBeGreaterThan(4)
  })
  it('a door is open long enough for a thumb, at every level', () => {
    for (const level of [0, 1, 2, 3]) { const s = make(5, level); arrive(s); send(s, 'down', 1); let open = 0; for (let i = 0; i < 90; i++) { tick(s); if (would(s) === 2) open += DT } expect(open, String(level)).toBeGreaterThanOrEqual(0.26); expect(open, String(level)).toBeLessThan(0.75) }
    // and he does not brake as he catches it: the first of the swing is as fast as his run
    const s = make(5); arrive(s); send(s, 'down', 1); tick(s); expect(turnRate(s)).toBeGreaterThan(240); while (s.turn < 40) tick(s); expect(turnRate(s)).toBeLessThan(175)
  })
  it('without looking nobody gets three stars or the good end: one side, side after side, taps, over 200 evenings', () => {
    const ways: [string, number, (n: number) => Side][] = [['right', 0.5, () => 1], ['left', 0.5, () => -1], ['in turn', 0.5, n => (n % 2 ? -1 : 1)], ['in turn, sooner', 0.38, n => (n % 2 ? 1 : -1)], ['tap', 0.05, () => 1], ['two and two', 0.42, n => (n % 4 < 2 ? 1 : -1)]]
    for (const [what, hold, which] of ways) for (let seed = 1; seed <= 200; seed++) { const s = make(seed, seed % 3); blind(s, hold, which); expect(s.done, `${what} ${seed}`).toBe(true); expect(D.stars(S(s)), `${what} ${seed}`).toBe(1); expect(endName(s), `${what} ${seed}`).toBe('round') }
  }, 60_000)
  it('mashing with any rhythm does not do it either', () => {
    let good = 0; for (let seed = 1; seed <= 200; seed++) { const s = make(seed, seed % 3); let r = seed * 7919; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 }; let t = 0; while (!s.done && t++ < 3000) { const q: Side = rnd() < 0.5 ? -1 : 1; send(s, 'down', q); wait(s, 0.05 + rnd() * 1.5); send(s, 'up', q); wait(s, rnd() * 0.3) } expect(s.done).toBe(true); if (D.stars(S(s)) > 1) good++ } expect(good).toBeLessThanOrEqual(2)
  }, 60_000)
  it('what the wedge shows is what letting go does', () => {
    for (const side of [-1, 1] as const) for (let ms = 40; ms < 2400; ms += 45) { const s = make(3); arrive(s); send(s, 'down', side); wait(s, ms / 1000); if (s.phase !== 'round') continue; const w = (D.scene(S(s)) as unknown as PostScene).wedge!, d = would(s); expect(w.takes).toBe(d !== null); if (d !== null) { const g = Math.hypot(w.at.u + Math.sin(w.h * Math.PI / 180) * w.long - s.yards[0]!.o.u - Math.sin(doorAt(d) * Math.PI / 180) * (YARD.away - 0.12), w.at.v + Math.cos(w.h * Math.PI / 180) * w.long - Math.cos(doorAt(d) * Math.PI / 180) * (YARD.away - 0.12)); expect(g).toBeLessThan(0.01) }
      send(s, 'up', side); expect(s.phase).toBe(d === null ? 'wall' : d === right(s) ? 'fling' : 'wrong'); if (d !== null) expect(s.door).toBe(d) }
  })
  it('a wall and a wrong door cost one each and no more than a breath, and a door he has tried is shut', () => {
    const s = make(11); arrive(s); const y = s.yards[0]!, bad: Door = y.right === 2 ? 0 : 2, side: Side = bad === 2 ? 1 : -1; send(s, 'down', side); while (would(s) !== bad || s.hold < 0.2) tick(s); send(s, 'up', side); expect(s.phase).toBe('wrong'); const t = s.t; arrive(s); expect(s.t - t).toBeLessThan(1.6); expect(s.waste).toBe(1); expect(s.shut).toEqual([bad]); expect(s.k).toBe(0)
    send(s, 'down', side); while (would(s) !== bad || s.hold < 0.2) tick(s); send(s, 'up', side); expect(s.phase).toBe('wall'); const u = s.t; arrive(s); expect(s.t - u).toBeLessThan(1.1); expect(s.waste).toBe(2)
    send(s, 'down', side); wait(s, 0.9); expect(would(s)).toBeNull(); send(s, 'up', side); expect(s.phase).toBe('wall'); arrive(s); expect(s.waste).toBe(3)
    // now he is shown it
    expect((D.scene(S(s)) as unknown as PostScene).show).toBe(y.right); reader(s, 0, undefined); expect(s.done).toBe(true)
  })
  it('one turn more than he needs is a look, the next one is a carousel', () => { const s = make(4); arrive(s); send(s, 'down', 1); while (s.turn < 440) tick(s); expect(s.waste).toBe(0); while (s.turn < 460) tick(s); expect(s.waste).toBe(1); expect(D.say!(S(s))!.key).toContain('round.1') })
  it('standing there costs nothing, however long, and he is told again', () => {
    for (const v of VS) { const s = make(6, 0, v), said = new Set<string>(); wait(s, 200, q => { const l = D.say!(S(q)); if (l && q.t > 12) said.add(l.key) }); expect(s.done).toBe(false); expect(s.k).toBe(0); expect(s.waste).toBe(0); expect([...said].some(k => k.includes('.at.'))).toBe(true); expect(D.stars(S(s))).toBe(0); expect(D.result(S(s)).flags).toEqual({}); reader(s); expect(D.stars(S(s))).toBe(3) }
  })
  it('a finger that never lifts is a carousel, and then somebody comes for him', () => { for (const v of VS) for (const q of [-1, 1] as const) { const s = make(8, 0, v); send(s, 'down', q); wait(s, 60); expect(s.done, `${v}`).toBe(true); expect(s.t).toBeLessThan(45); expect(D.stars(S(s))).toBe(1); expect(D.result(S(s)).flags['act:post:end']).toBe(v === 'kickoff' ? 'roar' : 'round') } })
  it('a finger put down on the way is remembered; one that is lifted again before he is there is not', () => {
    const s = make(9); wait(s, 0.5); send(s, 'down', -1); while (s.phase === 'run') tick(s); expect(s.phase).toBe('round'); expect(s.side).toBe(-1); expect(s.at.u).toBeGreaterThan(0)
    const q = make(9); wait(q, 0.3); send(q, 'down', 1); wait(q, 0.2); send(q, 'up', 1); arrive(q); expect(q.phase).toBe('lean'); expect(q.waste).toBe(0)
    // the way is held in the lane too
    const z = make(9); reader(z, 0, undefined, 1); send(z, 'down', 1); while (z.phase === 'lane') tick(z); expect(z.phase).toBe('round')
  })
  it('a finger the system took away lets go of nothing; a second finger is nobody’s', () => {
    for (let ms = 100; ms < 1500; ms += 100) { const s = make(12); arrive(s); send(s, 'down', 1); wait(s, ms / 1000); P.cancel(S(s)); expect(s.phase).toBe('lean'); wait(s, 2); expect([s.k, s.waste]).toEqual([0, 0]) }
    const s = make(12); arrive(s); send(s, 'down', 1, 1); wait(s, 0.3); send(s, 'down', -1, 2); send(s, 'up', -1, 2); expect(s.phase).toBe('round'); expect(s.side).toBe(1); send(s, 'move', -1, 1); expect(s.side).toBe(1); send(s, 'up', 1, 1); expect(s.phase).not.toBe('round')
  })
  it('the help does one yard and hands it back, never for three stars, and brings him out if he likes', () => {
    const s = make(3); D.tap(S(s)); wait(s, 6); expect(s.k).toBe(1); expect(s.phase).toBe('lean'); reader(s); expect(s.waste).toBe(0); expect(D.stars(S(s))).toBe(2); expect(endName(s)).toBe('first')
    for (const v of VS) for (const seed of [1, 7, 21]) { const q = make(seed, 0, v); let n = 0; while (!q.done && n++ < 160) { D.tap(S(q)); wait(q, 0.9) } expect(q.done).toBe(true); expect(q.waste).toBe(0); expect(D.stars(S(q))).toBe(2) }
    const z = make(5); arrive(z); D.tap(S(z)); tick(z); tick(z); send(z, 'down', -1); expect(z.auto).toBe(-1); wait(z, 0.4); expect(z.phase).toBe('round')
  })
  it('the two buttons alone are enough', () => {
    const s = make(17, 1); let n = 0; while (!s.done && n++ < 60) { arrive(s); if (s.phase === 'end') { wait(s, 6); break } const d = right(s), id = d === 0 ? 'left' : 'right', q: Side = d === 0 ? -1 : 1; P.press(S(s), id, true); if (d === 1) tick(s); else while (q * norm(s.h - doorAt(d)) < -2) tick(s); P.press(S(s), id, false); tick(s) }
    expect(D.stars(S(s))).toBe(3)
  })
  it('every end is reached by playing', () => { const seen = new Set<string>(); for (const v of VS) { const s = make(2, 0, v); reader(s); seen.add(endName(s)); const q = make(2, 0, v); blind(q, 0.5, () => 1); seen.add(endName(q)) } expect([...seen].sort()).toEqual(['before', 'first', 'roar', 'round'])
    // and the good end of somebody who was wrong a few times is two stars
    const s = make(2); arrive(s); for (let i = 0; i < wasteOf(s); i++) { send(s, 'down', 1); wait(s, 0.9); send(s, 'up', 1); arrive(s) } expect(s.waste).toBe(3); reader(s); expect(endName(s)).toBe('first'); expect(D.stars(S(s))).toBe(2) })
})

/* ─── what is seen ─── */
const run = (s: PostS, each: (s: PostS) => void) => { let i = 0; const e = (q: PostS) => { if (i++ % 4 === 0) each(q) }; reader(s, 0, e) }
/** somebody who tries everything before the right one: every phase there is */
function thorough(s: PostS, each: (s: PostS) => void): void { let n = 0; while (!s.done && n++ < 40) { arrive(s, each); if (s.phase === 'end') { wait(s, 6, each); return } const w: Side = right(s) === 0 ? 1 : -1; if (n % 3) { send(s, 'down', w); wait(s, n % 2 ? 0.45 : 1.1, each); send(s, 'up', w); arrive(s, each) } reader(s, 0, each, s.k + 1) } }
describe('the back way, as it is seen', () => {
  it('every number of every frame is a number, and nobody stands in the post or under the ground', () => {
    const finite = (x: unknown, at: string): void => { if (typeof x === 'number') { if (!Number.isFinite(x)) throw new Error(at) } else if (Array.isArray(x)) x.forEach((y, i) => finite(y, `${at}[${i}]`)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) finite(y, `${at}.${k}`) }, phases = new Set<string>()
    for (const v of VS) for (const seed of [2, 5]) { const s = make(seed, seed % 3, v); thorough(s, q => { phases.add(q.phase); const h = D.hero(S(q)), c = D.cast(S(q)); for (const a of ['hero', 'cast', 'cam', 'scene'] as const) finite(a === 'hero' ? h : a === 'cast' ? c : a === 'cam' ? [D.cam(S(q), TALL), D.cam(S(q), WIDE)] : D.scene(S(q)), `${v} ${q.phase} ${a}`); expect(JSON.parse(JSON.stringify(q)).phase).toBe(q.phase)
      const o = q.yards[Math.min(q.k, q.yards.length - 1)]!.o; for (const a of [h, ...c]) { expect(a.at.y).toBeGreaterThanOrEqual(0); expect(Math.hypot(a.at.u - o.u, a.at.v - o.v), `${v} ${q.phase} ${(a as {who?: string}).who ?? 'hero'}`).toBeGreaterThan(0.2) }
      // two people are never in one place
      for (const a of c) expect(Math.hypot(a.at.u - h.at.u, a.at.v - h.at.v), `${v} ${q.phase} ${q.pt.toFixed(2)} ${a.who}`).toBeGreaterThan(0.36) }); expect(s.done).toBe(true) }
    expect([...phases].sort()).toEqual(['end', 'fling', 'lane', 'lean', 'round', 'run', 'wall', 'wrong'])
  })
  it('the doors, their lintels, the things and the card are on the glass, over the thumb, upright and lying down', () => {
    for (const aspect of [TALL, 0.56, WIDE]) for (const v of VS) for (const seed of [2, 5, 9, 14]) { const s = make(seed, 0, v); arrive(s); const g = (p: L3) => glassOf(postCam(s, aspect), aspect, p), px = (x: number) => x * 390
      for (const d of [0, 1, 2] as const) { const a = doorAt(d) * Math.PI / 180, n = {u: Math.sin(a), v: Math.cos(a)}, e = (k: number, y: number) => g({u: n.u * YARD.away + n.v * k, y, v: n.v * YARD.away - n.u * k}), l = e(-0.6, 0), r = e(0.6, 0), top = e(0, YARD.high)
        for (const q of [l, r, top]) { expect(q.x, `${aspect} ${d}`).toBeGreaterThan(0.01); expect(q.x, `${aspect} ${d}`).toBeLessThan(0.99); expect(q.y).toBeGreaterThan(0.08); expect(q.y).toBeLessThan(aspect > 1 ? 0.86 : 0.72) } if (aspect === TALL) expect(px(r.x - l.x), String(d)).toBeGreaterThan(60) }
      const c = (D.scene(S(s)) as unknown as PostScene).card!; expect(c).toBeTruthy(); const q = g(c.at), up = g({...c.at, y: c.at.y + 0.3}); expect(up.y, `${aspect} ${v} the card`).toBeGreaterThan(aspect > 1 ? 0.02 : 0.06); expect(q.x).toBeGreaterThan(0.1); expect(q.x).toBeLessThan(0.9); if (aspect === TALL) expect((q.y - up.y) * 2 * 844).toBeGreaterThan(44)
      const foot = g({u: 0, y: 0, v: 0}); expect(foot.y).toBeLessThan(aspect > 1 ? 0.8 : 0.72) }
  })
  it('nothing he has to see stands behind his own head: the lintel of the straight door is over it all the way round', () => {
    const s = make(5); arrive(s); send(s, 'down', 1); for (let i = 0; i < 150; i++) { tick(s); for (const aspect of [TALL, WIDE]) { const c = postCam(s, aspect), head = glassOf(c, aspect, {u: s.at.u, y: 1.82, v: s.at.v}), low = glassOf(c, aspect, {u: 0, y: 1.95, v: YARD.away}); expect(head.y, `${aspect} at ${s.turn.toFixed(0)}`).toBeGreaterThan(low.y) } }
  })
  it('the lens never turns with him, and is never inside a wall on its way', () => {
    for (const v of VS) { const s = make(7, 0, v); run(s, q => { const c = postCam(q, TALL); if (q.phase !== 'end' && q.k < q.yards.length) { expect(c.look.u - c.at.u).toBeCloseTo(0, 6); expect(c.at.y).toBeGreaterThan(5) } for (const y of q.yards) { const u = c.at.u - y.o.u, w = c.at.v - y.o.v; if (Math.abs(u) < 2 && Math.abs(w) < 2) expect(c.at.y, `${v} ${q.phase}`).toBeGreaterThan(YARD.high + 0.3) } }) }
  })
  it('its last picture has his whole face in it, for a boy and for a man, on both glasses, and the good one is another picture', () => {
    for (const v of VS) for (const good of [true, false]) for (const aspect of [TALL, WIDE]) for (const tall of v === 'kickoff' ? [1.27, 1.42] : [1.27, 1.5, 1.78]) { const s = make(2, 0, v); s.aspect = aspect; if (good) reader(s); else blind(s, 0.5, () => 1); s.aspect = aspect; const h = D.hero(S(s)), film = P.exit(S(s), h.at, D.stars(S(s)) >= 2); expect(P.exit(S(s), h.at, true)).not.toEqual(P.exit(S(s), h.at, false)); expect(Math.abs(h.face)).toBeGreaterThan(2.6)
      const heads = [h, ...D.cast(S(s))].map((a, i) => ({he: !i, crown: {u: a.at.u, y: tall, v: a.at.v}, chin: {u: a.at.u, y: tall * 0.86, v: a.at.v}, own: true, faces: true}))
      for (const x of [film.at(-1)!.a, film.at(-1)!.b]) { const c0 = {...x, rate: 1}, c = turned(c0, aspect, keepFace(c0, aspect, heads)); for (const [i, q] of heads.entries()) { const a = glassOf(c, aspect, q.crown), b = glassOf(c, aspect, q.chin), at = `${v} ${good} ${aspect.toFixed(2)} ${tall} ${i ? 'the friend' : 'he'}`; expect(a.y, at).toBeGreaterThan(-0.01); expect(b.y, at).toBeLessThan(0.62); expect(a.x, at).toBeGreaterThan(0.04); expect(a.x, at).toBeLessThan(0.96); if (!i) expect((b.y - a.y) * (aspect > 1 ? 390 : 844), at).toBeGreaterThan(38)
          // the post does not stand before his eyes
          if (!i) { const eye = {u: q.crown.u, y: tall * 0.92, v: q.crown.v}, k = (s.out.v - x.at.v) / (eye.v - x.at.v); if (k > 0 && k < 1) { const u = x.at.u + (eye.u - x.at.u) * k, y = x.at.y + (eye.y - x.at.y) * k; if (y < YARD.tall + 0.05) expect(Math.abs(u - s.out.u), at).toBeGreaterThan(0.07) } } } } }
  })
  it('the film: three cuts, no lens in a wall, sounds that exist, words that fit, a track with a beat', () => {
    expect(P.track in TEMPO).toBe(true)
    for (const v of VS) for (const aspect of [TALL, WIDE]) { const s = make(3, 0, v); s.aspect = aspect; const f = P.entry(S(s)), c = postCam(s, aspect); expect(f).toHaveLength(3); expect(filmLength(f)).toBeGreaterThan(2.5); expect(filmLength(f)).toBeLessThan(6.5); for (const x of f) if (x.cue) expect(x.cue in SFX).toBe(true); expect(f[2]!.b).toEqual({at: c.at, look: c.look, fov: c.fov}); for (const x of [...f, ...P.exit(S(s), {u: 0, y: 0, v: 0}, true)]) for (const q of [x.a, x.b]) { expect(q.at.y).toBeGreaterThan(0.2); expect(Math.hypot(q.at.u - q.look.u, q.at.y - q.look.y, q.at.v - q.look.v)).toBeGreaterThan(0.6) }
      // (the first shot has his face, and his friend's, whole)
      const h = D.hero(S(s), true), all = [h, ...D.cast(S(s), true).filter(a => a.at.v < -4)]; for (const a of all) for (const q of [f[0]!.a, f[0]!.b]) { const t = v === 'kickoff' ? 1.3 : 1.6, e = glassOf({...q, rate: 1}, aspect, {u: a.at.u, y: t, v: a.at.v}); expect(e.y, `${v}`).toBeGreaterThan(-0.12); expect(e.x).toBeGreaterThan(0.08); expect(e.x).toBeLessThan(0.92) } }
  })
  it('his friend shows it by doing it: out of the right door before he is at the post, never in his way', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) { const s = make(seed, 0, 'kickoff'), y = s.yards[0]!; let least = 9, seen = false; const look = (q: PostS) => { const m = D.cast(S(q)).find(a => a.who === 'mate' && a.at.y < 0.1); if (!m) return; least = Math.min(least, Math.hypot(m.at.u - q.at.u, m.at.v - q.at.v)); const a = Math.atan2(m.at.u, m.at.v) * 180 / Math.PI; if (Math.hypot(m.at.u, m.at.v) > 1.2 && m.at.v > 0 && Math.abs(norm(a - doorAt(y.right))) < 12) seen = true }; arrive(s, look); wait(s, 1, look); expect(seen, String(seed)).toBe(true); expect(least).toBeGreaterThan(0.5); expect(leadOver(s)).toBeLessThan(2.4); wait(s, 2.6); expect(pierOf(s)!.up).toBe(1); expect(callerOf(s)).toBe('mate') }
  })
  it('it can be drawn, every frame of it, inside its budget, with nothing yellow in it', () => {
    for (const c of Object.values(PAINTS)) { const n = parseInt(c.slice(1), 16); expect(isYellow(n >> 16, (n >> 8) & 255, n & 255), c).toBe(false) }
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = '', most = 0, tri = 0; const pic = drawPost({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false}), palm = new THREE.Vector3(0, 1.2, 0)
    for (const v of VS) for (const [seed, level] of [[4, 0], [9, 2]] as const) { const s = make(seed, level, v); let i = 0
      thorough(s, q => { if (i++ % 6) return
        const f = {act: POST_ID as never, anchor: {} as never, cam: D.cam(S(q), TALL), hero: D.hero(S(q)), cast: D.cast(S(q)), scene: D.scene(S(q)), fx: q.fx, t: q.t, still: false, filmT: null} as never; pic.draw(f); pic.hold!(f, (_w, _s, at, axis) => { at.copy(palm).setX(-q.at.u).setZ(q.at.v); axis.set(0, 0, 1); return true })
        let calls = 0, tris = 0; pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || (m.isInstancedMesh && !m.count)) return; for (let a: THREE.Object3D | null = m; a; a = a.parent) if (!a.visible && a !== pic.group) return; calls++; const g = m.geometry, k = ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); tris += k; if (m.isInstancedMesh) for (let w = 0; w < m.count * 16; w++) if (Number.isNaN(m.instanceMatrix.array[w]!)) full = `${m.name}: not a number` })
        expect(full, `${v} ${seed} ${q.t.toFixed(1)}`).toBe(''); most = Math.max(most, calls); tri = Math.max(tri, tris) }); expect(s.done).toBe(true) }
    if (process.env.TELL) console.log('calls', most, 'triangles', tri); expect(most).toBeLessThanOrEqual(40); expect(tri).toBeLessThan(26000)
  }, 60_000)
})

/* ─── what is said ─── */
describe('the back way, in words', () => {
  // (until the words are in the two dictionaries they are read from the sheet they were written on)
  const NEW = '/tmp/claude-0/s/357516858603/scratchpad/spec/post-words.json', inBook = 'story.act3d.post.hint' in he || !existsSync(NEW), w = (inBook ? {he, el} : JSON.parse(readFileSync(NEW, 'utf8'))) as Record<'he' | 'el', Record<string, string>>, mine = (k: string) => k in en || k.startsWith('story.act3d.post.'), en: Record<string, string> = {...P.words, [`story.act.${POST_ID}.verb`]: P.guide[0], [`story.act.${POST_ID}.touch`]: P.guide[1], [`story.act.${POST_ID}.detail`]: P.guide[2]}
  it('every line is there in three languages, short enough, with the quotes of its own', () => {
    for (const k of Object.keys(en)) for (const l of ['he', 'el'] as const) expect(w[l][k], `${l} ${k}`).toBeTruthy()
    for (const [l, all] of [['en', en], ...Object.entries(w)] as [string, Record<string, string>][]) for (const [k, x] of Object.entries(all).filter(([k]) => mine(k))) { const at = `${l} ${k}`; expect(x, at).not.toMatch(/—|–/); if (l !== 'en') expect(x, at).not.toMatch(/['"]/); if (/\.cut\./.test(k)) expect(x.length, at).toBeLessThanOrEqual(28)
      if (/^story\.act3d\.post\.(at|round|wrong|near|fetch|end)\b/.test(k)) { expect(x.length, at).toBeLessThanOrEqual(46); expect(x.split(' ').length, at).toBeLessThanOrEqual(8); expect(x, at).toMatch(l === 'el' ? /^«.*»$/ : /^“.*”$/) } if (k.endsWith('.detail')) expect(x.length, at).toBeLessThanOrEqual(170) }
  })
  it('all he is asked, told and shown has words, and the way without a story speaks of no bus, no ground, no friend', () => {
    for (const v of VS) { const s = make(2, 0, v), q = make(2, 0, v), seen = new Set<string>(), hear = (z: PostS) => { const l = D.say!(S(z)); if (l) seen.add(l.key); const g = D.words(S(z)); seen.add(g.goal); seen.add(g.hint); P.cue(S(z), k => { seen.add(`story.act.cue.${k}`); return k }) }; thorough(s, hear); send(q, 'down', 1); wait(q, 60, hear); reader(make(2, 0, v), 0, hear)
      for (const k of seen) expect(en[k], k).toBeTruthy(); expect(seen.size).toBeGreaterThan(12); if (!v) for (const k of seen) expect(en[k], k).not.toMatch(/\b(bus|ground|pitch|kick|match|mate|friend)\b/i)
      for (const e of [s, q]) expect(en[`story.act.${POST_ID}.story.${D.result(S(e)).flags['act:post:end']}`]).toBeTruthy() }
    for (const c of P.controls) expect(en[c.label]).toBeTruthy(); for (const m of MARKS) { expect(en[`story.act3d.post.at.${m}`]).toBeTruthy(); expect(en[`story.act3d.post.wrong.${m}`]).toBeTruthy() } expect(POST.waste).toEqual([3, 3, 2, 2]); expect(FACE_ROOM.low).toBeLessThan(0.62)
  })
})

/* ─── the hands, on the real bodies ─── */
describe('the hand that holds the post', () => {
  let men: THREE.Object3D[] = [], boys: THREE.Object3D[] = [], small: THREE.Object3D[] = []
  beforeAll(async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['father', 'boy'] as const).map(c => loadChar(c)))
    const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true); const body = (c: 'father' | 'boy', height: number) => Array.from({length: 4}, (_, i) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
    men = body('father', 1.76); boys = body('boy', 1.42); small = body('boy', 1.27); await troupe.dressing()
  }, 60_000)
  const p = new THREE.Vector3(), axis = new THREE.Vector3()
  it('is on it, all the way round, with a bent elbow, and never crosses his chest', () => {
    for (const v of VS) for (const [name, figs] of [['man', men], ['boy', boys], ['small', small]] as const) { if (v === 'kickoff' && name === 'man') continue
      const s = make(5, 0, v), off: string[] = [], tell: Record<string, number> = {}, steady = new Map<string, number>(); let n = 0
      const look = (q: PostS) => { if (n++ % 12) return
        const all = [D.hero(S(q)) as ArenaActor & {who?: string}, ...D.cast(S(q))]
        all.slice(0, 4).forEach((a, i) => { const f = figs[i]!, P0 = a.pose; f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true)
          pose(f, {...P0, palm: true, sit: false, reach: P0.reachR ? {x: -P0.reachR.u, y: P0.reachR.y, z: P0.reachR.v} : null, reachL: P0.reachL ? {x: -P0.reachL.u, y: P0.reachL.y, z: P0.reachL.v} : null} as unknown as Pose, q.t, 0.2)
          const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const k = r.A.k, R = r.j.upperarm_r.p, L = r.j.upperarm_l.p, across = R.clone().sub(L).setY(0).normalize(), chest = R.clone().add(L).multiplyScalar(0.5), own = (sd: 'r' | 'l') => (palmOf(r, sd, p), (sd === 'r' ? 1 : -1) * p.sub(chest).dot(across) / k)
          for (const sd of ['r', 'l'] as const) { const g = sd === 'r' ? P0.reachR : P0.reachL, id = `${v} ${name} ${i ? a.who : 'he'} ${q.phase} ${sd}`, held = g ? (steady.get(`${i}${sd}`) ?? 0) + 1 : 0; steady.set(`${i}${sd}`, held); if (!g || held < 3) continue
            if (own(sd) < -0.28) off.push(`${id} over his chest`); if (!humanGrip(f as never, sd, p, axis) || P0.flat) { palmOf(r, sd, p); H.model!.localToWorld(p) }
            const miss = p.distanceTo(new THREE.Vector3(-g.u, g.y, g.v)); tell[id] = Math.max(tell[id] ?? 0, miss); if (miss > (q.phase === 'round' ? 0.17 : 0.13)) off.push(`${id} ${miss.toFixed(2)}`)
            // the elbow is bent: the hand is nearer than a straight arm
            if (!i && (q.phase === 'round' || q.phase === 'lean')) { const S0 = (sd === 'r' ? R : L).clone(), E = r.j[`lowerarm_${sd}`].p.clone(), W = r.j[`hand_${sd}`].p.clone(), ang = E.clone().sub(S0).angleTo(W.sub(E)); tell[`${id} elbow`] = Math.min(tell[`${id} elbow`] ?? 9, ang); if (ang < 0.12) off.push(`${id} elbow ${ang.toFixed(2)}`) } } }) }
      arrive(s, look); wait(s, 3, look); send(s, 'down', 1); wait(s, 2.6, look); send(s, 'up', 1); arrive(s, look); send(s, 'down', -1); wait(s, 1.7, look); send(s, 'up', -1); arrive(s, look); reader(s, 0, look)
      const q = make(5, 0, v); q.waste = 9; reader(q, 0, look)
      if (process.env.TELL) console.log(Object.entries(tell).map(([a, b]) => `${a} ${b.toFixed(2)}`).join('\n')); expect(armOf(s.v).r).toBeLessThan(0.6); expect([...new Set(off)], `${v} ${name}`).toEqual([]) }
  }, 90_000)
})
