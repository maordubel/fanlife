/**
 * LIFE · by the hair (`lib/life/hood/acts3d/packet.ts`): nobody is sent who was not looked at, a thumb that lies there for
 * ever costs one sticker and not the game, whatever the phone takes away costs nothing, both ends are reached by playing,
 * and on the glass the page, the edge that is up and the friend's face are all to be seen at once.
 */
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {BODY, cellAt, dealOf, DESK, endOf, onTable, PACKET, PACKET_ID, PACKET_PLUG, packetCam, peel, pileHigh, TELL, WORDS, type PacketS} from '@/lib/life/hood/acts3d/packet'
import {changes} from '@/lib/life/hood/acts3d/handed'
import {filmCam} from '@/lib/life/hood/acts3d/film'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, ArenaCam, L3} from '@/lib/life/hood/acts3d/types'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {drawPacket} from '@/lib/life/rush-render/acts/packet'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {createTroupe, humanGrip, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {readRig} from '@/lib/life/rush-render/human/rig'

const P = PACKET_PLUG, D = P.def, DT = 1 / 60, UP = 390 / 844, LYING = 844 / 390, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210], K = 'story.act3d.packet'
const make = (seed = 11, level = 0, o: object = {}): PacketS => D.start({act: PACKET_ID as never, seed, level, ...o} as never) as unknown as PacketS
const wait = (s: PacketS, sec: number, each?: () => void) => { for (let i = 0; i < sec / DT && !s.done; i++) { D.step(s as never, DT); each?.() } }
/** a finger at a pixel of a phone, whichever way it is held */
const finger = (s: PacketS, k: 'down' | 'move' | 'up', x: number, y: number, asp = UP) => { const w = asp < 1 ? 390 : 390 * asp, h = asp < 1 ? 390 / asp : 390; return D.input(s as never, {k, p: {x: x / w, y: y / h}, t: s.t * 1000, aspect: asp} as never) }
const press = (s: PacketS, id: string, on = true) => P.press(s as never, id, on), stars = (s: PacketS) => D.stars(s as never), flags = (s: PacketS) => D.result(s as never).flags
const free = (s: PacketS) => { let i = 0; while (!s.done && s.phase !== 'ready' && s.phase !== 'end' && i++ < 600) D.step(s as never, DT) }
const inPage = (s: PacketS) => s.page.includes(s.pile[0]!.m)
/** he pulls up as far as `r`, looks for a moment and slides; the thumb never leaves the glass in between */
function send(s: PacketS, r: number, left: boolean, asp = UP, look = 0.3): void {
  const x = asp < 1 ? 195 : 422, y0 = asp < 1 ? 690 : 345, up = PACKET.dead + PACKET.pull * r; finger(s, 'down', x, y0, asp)
  const all = Math.ceil(up / 3); for (let i = 1; i <= all; i++) { finger(s, 'move', x + (i / all) * 6, y0 - (up * i) / all, asp); wait(s, DT) } wait(s, look)
  const n = s.n + s.wrong; for (let i = 1; i <= 8 && s.n + s.wrong === n; i++) { finger(s, 'move', x + 6 + (left ? -1 : 1) * i * 7, y0 - up - i * 0.5, asp); wait(s, DT) } finger(s, 'up', x, y0 - up, asp)
}
/** somebody who reads: to the place where this one is known, and a little */
function reader(s: PacketS, asp = UP, off: (n: number) => boolean = () => false): void { let i = 0; while (!s.done && i++ < 60) { if (s.phase === 'seal') { finger(s, 'down', 195, 700); for (let q = 1; q < 40 && s.phase === 'seal'; q++) { finger(s, 'move', 195, 700 - q * 4); wait(s, 0.03) } finger(s, 'up', 195, 560) } free(s); if (s.phase !== 'ready') { wait(s, 0.2); continue } send(s, Math.min(PACKET.most, s.tell[s.pile[0]!.m]! + 0.06), inPage(s) !== off(i), asp); wait(s, 0.1) } wait(s, 4) }
const numbers = (o: unknown, at = ''): void => { if (typeof o === 'number') expect(Number.isFinite(o), at).toBe(true); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) numbers(v, `${at}.${k}`) }
const px = (cam: ArenaCam, p: L3, asp = UP) => { const g = glassOf(cam, asp, p), w = asp < 1 ? 390 : 844; return {x: g.x * w, y: g.y * (w / asp), front: g.front} }

describe('by the hair: the deal', () => {
  it('nine of them: four new, five doubles, the first is plainly there and the second plainly is not, and the last is the first again', () => {
    const orders = new Set<string>(); for (let seed = 1; seed <= 300; seed++) for (const pairs of [0, 1, 2, 3]) { const d = dealOf(seed, pairs), page = [...d.page], at = `${seed}/${pairs}`; orders.add(d.pile.map(c => c.m).join())
      expect(d.pile, at).toHaveLength(9); expect(page.filter(m => m >= 0), at).toHaveLength(4); expect(page.includes(d.pile[0]!.m), at).toBe(true); expect(page.includes(d.pile[1]!.m), at).toBe(false); expect(d.pile[8]!.m, at).toBe(d.pile[0]!.m)
      let fresh = 0; d.pile.forEach((c, i) => { if (i) expect(c.m, at).not.toBe(d.pile[i - 1]!.m); if (!page.includes(c.m)) { fresh++; expect(page[d.home[c.m]!], at).toBe(-1); page[d.home[c.m]!] = c.m } })
      // one hole stays, and nobody belongs in it
      expect(fresh, at).toBe(4); expect(page.filter(m => m < 0), at).toHaveLength(1); expect(page[d.hole], at).toBe(-1); expect(d.home.includes(d.hole), at).toBe(false)
      // of two who look alike one is there and one is not: that is what the look is for
      const men = new Set([...d.page, ...d.pile.map(c => c.m)]), like = ([[0, 8], [1, 9], [4, 10], [6, 11]] as const).filter(([a, b]) => men.has(a) && men.has(b)); expect(like, at).toHaveLength(pairs); for (const [a, b] of like) { expect(d.page.includes(a) !== d.page.includes(b), at).toBe(true); expect(d.tell[a]).toBeGreaterThanOrEqual(TELL.eyes); expect(d.tell[a]).toBeLessThan(PACKET.most) } }
    expect(orders.size).toBeGreaterThan(400)
  })
  it('a glass lying down has one pair at most, and the deal is not changed once he has touched it', () => {
    const s = make(5, 3); s.aspect = LYING; wait(s, 0.1); expect(s.pile).toEqual(dealOf(5, 1).pile); send(s, 0.5, inPage(s), LYING); const left = JSON.stringify(s.pile); s.aspect = UP; wait(s, 0.05); expect(JSON.stringify(s.pile)).toBe(left)
  })
  it('is plain data, and the same twice', () => { for (const v of [undefined, 'packets', 'first']) { const a = make(7, 1, {v}), b = make(7, 1, {v}); reader(a); reader(JSON.parse(JSON.stringify(b)) as PacketS); reader(b); expect(a).toEqual(b); expect(JSON.parse(JSON.stringify(a))).toEqual(a) } })
  it('a version nobody built is the loose pile', () => { for (const v of ['flip', 'tin', 'his', 'table', 'small', 'what', undefined]) { const s = make(3, 0, {v}); expect(s.v).toBe('plain'); expect(s.packs).toBe(0); expect(s.phase).toBe('ready') } })
})

describe('by the hair: the thumb', () => {
  it('whoever looks gets three stars, on every level, in every version, upright and lying down', () => {
    const long = new Set<number>(); for (const seed of SEEDS) for (const level of [0, 1, 2, 3]) for (const v of [undefined, 'packets', 'first']) for (const asp of [UP, LYING]) { const s = make(seed, level, {v}); s.aspect = asp; reader(s, asp); const at = `${seed}/${level}/${v}/${asp}`
      expect(s.done, at).toBe(true); expect([s.n, s.wrong, s.his], at).toEqual([9, 0, 0]); expect(stars(s), at).toBe(3); expect(s.page.filter(m => m < 0), at).toHaveLength(1); if (!v && asp < 1) long.add(Math.round(s.t * 30)) }
    expect(long.size, 'no two rounds are the same length').toBeGreaterThan(8)
  })
  it('what it writes: the end first, then what the story already reads, and how it was opened only where it was', () => {
    const a = make(3); expect(flags(a)).toEqual({}); reader(a); expect(Object.entries(flags(a))).toEqual([['act:packet:end', 'page'], ['script:F06:new', 4], ['script:F06:doubles', 5]])
    const b = make(3, 0, {v: 'first'}); reader(b); expect(flags(b)).toMatchObject({'script:F06:opened': 'careful'}); expect(Object.keys(flags(b))[0]).toBe('act:packet:end')
  })
  it('nobody is sent who was not looked at: a sweep, a flick and mashing get nowhere and lose nothing', () => {
    const s = make(5); for (let i = 0; i < 40; i++) { finger(s, 'down', 100, 700); for (let q = 1; q <= 8; q++) finger(s, 'move', 100 + q * 25, 700); wait(s, 0.03); finger(s, 'up', 300, 700); wait(s, 0.05) }
    for (let i = 0; i < 30; i++) { finger(s, 'down', 195, 700); finger(s, 'move', 195, 600); wait(s, DT); finger(s, 'move', 300, 598); finger(s, 'up', 300, 598); wait(s, 0.6) }
    for (let i = 0; i < 60; i++) { press(s, i % 2 ? 'left' : 'right'); press(s, i % 2 ? 'left' : 'right', false); wait(s, 0.05) }
    expect([s.n, s.wrong, s.his]).toEqual([0, 0, 0]); expect(s.slips).toBeGreaterThan(20); expect(s.said?.key).toBe('look')
  })
  it('looking and not thinking does not pay: always left, always right and by turns all end in the tower', () => {
    let best = 0; for (const seed of SEEDS) for (const way of [() => true, () => false, (i: number) => i % 2 > 0]) { const s = make(seed, 1); let i = 0; while (!s.done && i < 60) { free(s); if (s.phase !== 'ready') { wait(s, 0.2); continue } send(s, 0.3, way(i++)); wait(s, 0.1) } wait(s, 4); expect(s.done).toBe(true); expect(i).toBeLessThanOrEqual(18); best = Math.max(best, stars(s)) } expect(best).toBeLessThan(3)
    const s = make(11, 1); let i = 0; while (!s.done && i++ < 60) { free(s); if (s.phase === 'ready') send(s, 0.3, true); wait(s, 0.2) } expect(endOf(s)).toBe('doubles'); expect(stars(s)).toBe(1); expect(flags(s)['act:packet:end']).toBe('doubles')
  })
  it('one or two mistakes are still the page, and a wrong one comes back once and then he puts it there himself', () => {
    const s = make(7); reader(s, UP, n => n === 3); expect(s.wrong).toBe(1); expect(s.n).toBe(9); expect(stars(s)).toBe(2); expect(flags(s)['act:packet:end']).toBe('page')
    const t = make(7), m = t.pile[0]!.m; send(t, 0.4, false); expect(t.fly).toMatchObject({k: 'have', m}); expect(t.pile).toHaveLength(9); expect(t.pile[7]).toEqual({m, w: 1}); expect(t.pile[8]!.m).toBe(m); expect(t.page.filter(x => x === m)).toHaveLength(1)
  })
  it('to let go is to lay him down: he is not sent, and what was seen of him stays seen', () => {
    const s = make(2); finger(s, 'down', 195, 690); for (let i = 1; i <= 10; i++) { finger(s, 'move', 195, 690 - i * 5); wait(s, 0.03) } wait(s, 0.3); const seen = s.seen; expect(seen).toBeGreaterThan(0.3); finger(s, 'up', 195, 640); wait(s, 1); expect(s.r).toBe(0); expect(s.phase).toBe('ready'); expect(s.n + s.wrong).toBe(0); expect(s.seen).toBe(seen)
  })
  it('the bend of a thumb that pulls up is not a slide', () => { const s = make(2); finger(s, 'down', 230, 700); for (let i = 1; i <= 24; i++) { finger(s, 'move', 230 - 60 * (i / 24) ** 2, 700 - i * 4); wait(s, 0.02) } expect(s.n + s.wrong + s.slips).toBe(0); expect(s.r).toBeGreaterThan(0.6) })
  it('a second finger does nothing, and what the phone takes away costs nothing', () => {
    for (const v of [undefined, 'first']) for (let at = 0; at < 14; at++) { const s = make(2, 1, {v}), before = [s.n, s.wrong, s.his, s.pile.length]; finger(s, 'down', 195, 700); for (let i = 1; i <= at; i++) { finger(s, 'move', 195 + i, 700 - i * 5); wait(s, 0.03) } P.cancel(s as never); if (s.opened) continue; wait(s, 2); expect([s.n, s.wrong, s.his, s.pile.length], `${v}/${at}`).toEqual(before); expect(s.down || s.btn).toBe(false); if (!v) expect(s.r).toBe(0) }
    const s = make(2); press(s, 'lift'); wait(s, 1); P.cancel(s as never); wait(s, 2); expect([s.r, s.n, s.wrong]).toEqual([0, 0, 0])
  })
  it('one finger that never lifts plays the whole of it', () => {
    const s = make(4); finger(s, 'down', 195, 700); let i = 0
    while (!s.done && i++ < 40) { let y = 700; for (; y > 640; y -= 4) { finger(s, 'move', 195, y); wait(s, DT) } wait(s, 0.3); const left = s.pile[0] ? inPage(s) : true; for (let q = 1; q <= 8; q++) { finger(s, 'move', 195 + (left ? -7 : 7) * q, y); wait(s, DT) } wait(s, 0.7); for (; y < 700; y += 6) { finger(s, 'move', 195, y); wait(s, DT) } wait(s, 1.6) }
    expect(s.done).toBe(true); expect([s.n, s.wrong]).toEqual([9, 0])
  })
  it('a finger that lies there for ever costs one sticker and nothing more; no finger at all costs nothing', () => {
    const s = make(4); finger(s, 'down', 195, 700); for (let i = 1; i < 10; i++) { finger(s, 'move', 195, 700 - i * 6); wait(s, 0.03) } wait(s, 120); expect([s.n, s.his, s.wrong]).toEqual([1, 1, 0]); finger(s, 'up', 195, 640); reader(s); expect(s.done).toBe(true); expect(stars(s)).toBe(2)
    for (const v of [undefined, 'packets', 'first']) { const t = make(4, 3, {v}); let lines = 0; wait(t, 180, () => { if (t.said?.key === 'wait' && t.nudge < DT / 2) lines++ }); expect([t.n, t.wrong, t.his, t.r, t.lean]).toEqual([0, 0, 0, 0, 0]); expect(t.waited).toBe(true); expect(lines).toBeLessThanOrEqual(1); expect(t.done).toBe(false); expect(stars(t)).toBe(0); expect(flags(t)).toEqual({}); expect(P.count?.(t as never) ?? null).toBeNull() }
  })
  it('his friend comes nearer with the time it is up, never with who is on it, and not at all for the first two', () => {
    const lean = (seed: number) => { const s = make(seed, 1); reader2(s, 2); free(s); press(s, 'lift'); wait(s, 3); return s.lean }; const all = SEEDS.map(lean); for (const l of all) expect(l).toBeCloseTo(all[0]!, 2); expect(all[0]).toBeGreaterThan(0.3)
    const s = make(3, 3); press(s, 'lift'); wait(s, 7); expect(s.lean).toBe(0); expect(s.his).toBe(0)
  })
  it('the packet: slowly along the seam, or in one go; both are only told, and nothing is lost by it', () => {
    const a = make(6, 0, {v: 'packets'}); expect(onTable(a)).toBe(0); finger(a, 'down', 195, 700); for (let i = 1; i < 40 && a.phase === 'seal'; i++) { finger(a, 'move', 195, 700 - i * 4); wait(a, 0.03) } expect(a.opened).toBe('careful'); expect(onTable(a)).toBe(3); finger(a, 'up', 195, 560)
    const b = make(6, 0, {v: 'packets'}); finger(b, 'down', 195, 700); for (let i = 1; i < 12 && b.phase === 'seal'; i++) { finger(b, 'move', 195, 700 - i * 20); wait(b, DT) } expect(b.opened).toBe('torn'); finger(b, 'up', 195, 560); reader(b); expect(stars(b)).toBe(3); expect(flags(b)['script:F06:opened']).toBe('torn'); expect(b.packs).toBe(0)
  })
})
/** the first `n` as they should go */
function reader2(s: PacketS, n: number): void { while (s.n < n) { free(s); send(s, 0.35, inPage(s)); wait(s, 0.05) } }

describe('by the hair: buttons and help', () => {
  it('buttons alone win it, and blind buttons do not', () => {
    for (const v of [undefined, 'packets', 'first']) { const s = make(9, 1, {v}); let i = 0; while (!s.done && i++ < 80) { if (s.phase === 'seal') { press(s, 'lift'); wait(s, 1.6); press(s, 'lift', false); continue } free(s); if (s.phase !== 'ready') { wait(s, 0.5); continue } const t = s.tell[s.pile[0]!.m]!; press(s, 'lift'); wait(s, (t + 0.06) / 0.5); press(s, inPage(s) ? 'left' : 'right'); press(s, 'lift', false) } expect(s.done, `${v}`).toBe(true); expect(stars(s), `${v}`).toBe(3) }
    let won = 0; for (let seed = 1; seed <= 60; seed++) { const s = make(seed); let i = 0; while (!s.done && i++ < 900) { const id = ['lift', 'left', 'lift', 'right'][(i * 7 + seed) % 4]!; press(s, id); wait(s, 0.35); press(s, id, false) } if (s.done && stars(s) === 3) won++ } expect(won).toBeLessThanOrEqual(1)
    const s = make(9, 0, {v: 'first'}); press(s, 'lift'); press(s, 'lift', false); wait(s, 0.1); press(s, 'lift'); expect(s.opened).toBe('torn')
  })
  it('help does one, is stopped by a finger, and is worth two stars at most', () => {
    for (const v of [undefined, 'packets']) { const s = make(8, 2, {v}); let i = 0; while (!s.done && i++ < 80) { if (s.phase === 'ready' || s.phase === 'seal') D.tap(s as never); wait(s, 0.5) } expect(s.done, `${v}`).toBe(true); expect([s.n, s.wrong, s.his], `${v}`).toEqual([9, 0, 0]); expect(stars(s)).toBe(2); expect(s.edge).toBe(0) }
    const s = make(8); D.tap(s as never); wait(s, 0.5); expect(s.r).toBeGreaterThan(0.1); finger(s, 'down', 195, 700); wait(s, 2); expect(s.auto).toBeNull(); expect(s.n).toBe(0); expect(s.phase).toBe('ready')
    const t = make(8); D.tap(t as never); wait(t, 5); expect(t.n).toBe(1); reader(t); expect(stars(t)).toBe(2)
  })
})

/* ─── on the glass ─── */
const each = (go: (s: PacketS, at: string) => void) => { for (const v of [undefined, 'packets', 'first']) for (const asp of [UP, LYING]) for (const bad of [false, true]) { const s = make(12, 2, {v, tall: 1.6}); s.aspect = asp; let i = 0; while (!s.done && i++ < 4000) { if (i % 40 === 0) { if (s.phase === 'seal') press(s, 'lift'); else if (s.phase === 'ready') press(s, 'lift'); else if (s.phase === 'lift' && s.seen > 0.4) press(s, inPage(s) === bad ? 'right' : 'left') } D.step(s as never, 1 / 30); go(s, `${v}/${asp}/${bad}/${s.phase}/${i}`) } expect(s.done).toBe(true) } }
describe('by the hair: the picture', () => {
  it('has finite numbers in every frame of every phase, and nobody changes hands in the air', () => {
    const phases = new Set<string>(); each((s, at) => { phases.add(s.phase + (s.fly?.k ?? '')); const all = [D.hero(s as never), ...D.cast!(s as never)]; numbers([all, D.scene(s as never), D.cam(s as never, s.aspect)], at); for (const a of all) { expect(changes(a, false), at).toBe(false); expect(['neutral', 'warm', 'smile', 'laugh', 'surprised', 'proud'], at).toContain(a.pose.mood) } })
    expect([...phases].sort()).toEqual(['end', 'flygot', 'flyhave', 'flyhis', 'flyneed', 'flystop', 'lift', 'pause', 'ready', 'seal'])
  })
  it('the page stands over the pile, the pile over the thumb, and the edge he reads over his finger', () => {
    for (const tall of [undefined, 1.1, 1.32, 1.42, 1.76, 1.9]) { const s = make(3, 0, {tall}), c = packetCam(s, UP), at = (p: L3) => px(c, {u: p.u * s.k, y: p.y * s.k, v: p.v * s.k}), rows = Array.from({length: 9}, (_, i) => at(cellAt(i)))
      for (const r of rows) { expect(r.y).toBeGreaterThan(390); expect(r.y).toBeLessThan(560); expect(r.x).toBeGreaterThan(110); expect(r.x).toBeLessThan(350) }
      const far = at({u: 0, y: DESK.top + pileHigh(9), v: DESK.pile.v0 + DESK.big}), nearer = at({u: 0, y: DESK.top + pileHigh(9), v: DESK.pile.v0}); expect(far.y).toBeGreaterThan(575); expect(nearer.y).toBeLessThan(732); expect(at({...DESK.doubles, y: DESK.top}).x).toBeGreaterThan(30) }
    // a thumb anywhere from the pile's foot down to the glass's own edge: what is up is above it
    for (const y0 of [690, 710, 730, 760, 800]) for (const seed of SEEDS.slice(0, 4)) { const s = make(seed); finger(s, 'down', 195, y0); for (let q = 1; q <= 20; q++) { finger(s, 'move', 195, y0 - q * 5); wait(s, 0.05); if (s.r < PACKET.look) continue; const e = peel(s.r, pileHigh(9), s.rise), g = px(packetCam(s, UP), e.hinge); expect(g.y, `${y0}/${q}`).toBeLessThan(s.ly * 844 - 4) } }
    for (const y0 of [345, 360, 378]) { const s = make(3); s.aspect = LYING; finger(s, 'down', 430, y0, LYING); for (let q = 1; q <= 20; q++) { finger(s, 'move', 430, y0 - q * 5, LYING); wait(s, 0.05); if (s.r < PACKET.look) continue; const g = px(packetCam(s, LYING), peel(s.r, pileHigh(9), s.rise).hinge, LYING); expect(g.y, `lying ${y0}/${q}`).toBeLessThan(s.ly * 390 - 4) } }
    const c = packetCam(make(), LYING), low = px(c, {u: 0, y: DESK.top, v: DESK.pile.v0}, LYING), top = px(c, cellAt(1), LYING); expect(low.y).toBeLessThan(390); expect(top.y).toBeGreaterThan(150)
  })
  it('draws in few calls, from one small picture, with nothing that is not a number, and nothing yellow', () => {
    const made: {width: number; height: number}[] = [], inks: string[] = [], pen = new Proxy({}, {get: () => () => undefined, set: (_, k, v) => { if (typeof v === 'string' && v.startsWith('#')) inks.push(v); return true }}); vi.stubGlobal('document', {createElement: () => { const c = {width: 0, height: 0, getContext: () => pen}; made.push(c); return c }})
    const keep = <T,>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'} as never), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#b3262c', cB: '#ffd200', accent: '#dd3333', strong: '#b3262c', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}} as never)
    const first = made.length; inks.length = 0; const pic = drawPacket({keep, lite: false, bench, end: {}, ball: {}, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: (x: string) => x === '#ffd200'} as never); vi.unstubAllGlobals()
    expect(made.slice(first).every(q => q.width <= 512 && q.height <= 512)).toBe(true); expect(made.length - first).toBeLessThanOrEqual(1); expect(inks.length).toBeGreaterThan(50)
    for (const ink of inks) { const h = {h: 0, s: 0, l: 0}, v = new THREE.Color(ink), m = Math.max(v.r, v.g, v.b), q = Number.parseInt(ink.slice(1), 16), mx = Math.max(q >> 16, (q >> 8) & 255, q & 255), mn = Math.min(q >> 16, (q >> 8) & 255, q & 255); v.getHSL(h); expect(m).toBeGreaterThanOrEqual(0); expect(h.h * 360 >= 38 && h.h * 360 <= 70 && (mx - mn) / Math.max(1, mx) > 0.35 && mx > 89, ink).toBe(false) }
    let most = 0, calls = 0; each((s, at) => { if (Math.round(s.t * 30) % 5) return; const f = {act: PACKET_ID, anchor: {}, cam: D.cam(s as never, s.aspect), hero: D.hero(s as never), cast: D.cast!(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: null}; pic.draw(f as never); pic.hold!(f as never, ((_: string, __: string, a: THREE.Vector3, b: THREE.Vector3) => { a.set(0, 1, 1.1); b.set(0, 0, -1); return true }) as never)
      let tris = 0, n = 0; pic.group.traverse(o => { const m = o as THREE.InstancedMesh; if (!m.isMesh || !m.visible) return; n++; const g = m.geometry, cnt = Math.min(g.drawRange.count, g.index?.count ?? g.getAttribute('position').count); tris += (cnt / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let i = 0; i < m.count * 16; i++) expect(Number.isFinite(m.instanceMatrix.array[i]), at).toBe(true) })
      const cards = pic.group.getObjectByProperty('isMesh', true) && (() => { let x: THREE.Mesh | null = null; pic.group.traverse(o => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).name === 'stickers') x = o as THREE.Mesh }); return x as THREE.Mesh | null })(); expect(cards, at).toBeTruthy(); const a = cards!.geometry.getAttribute('position').array, end = (cards!.geometry.drawRange.count / 6) * 12; expect(end, at).toBeLessThan(48 * 12); for (let i = 0; i < end; i++) expect(Number.isFinite(a[i]), at).toBe(true)
      most = Math.max(most, tris); calls = Math.max(calls, n) })
    expect(calls).toBeLessThanOrEqual(30); expect(most).toBeLessThan(20000)
  }, 60000)
})

describe('by the hair: the bodies', () => {
  it('both hands are on what they hold, his face is over the page, and in the last picture both heads are whole', async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); const quiet = vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['father', 'boy'] as const).map(c => loadChar(c)))
    const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
    const man = (c: 'father' | 'boy', height: number) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: 5} as HumanOptions, () => new THREE.Group())
    const sets = [[1.39, 'boy', 0.97], [BODY, 'boy', 0.97], [1.78, 'father', 1.05]] as const, bodies = sets.map(([h, c, m]) => [man(c, h), man(c, h * m)] as const); await troupe.dressing(); const p = new THREE.Vector3(), ax = new THREE.Vector3()
    sets.forEach(([tall], w) => { const [h, m] = bodies[w]!; for (const v of [undefined, 'packets']) for (const bad of [false, true]) { const s = make(7, 1, {tall, v}); let n = 0; const still: Record<string, {k: string; n: number}> = {}, seat = (a: ArenaActor, i: number, t: number) => { const f = [h, m][i]!, q = a.pose; f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true); pose(f, {...q, palm: true, sit: true, reach: {x: -q.reachR!.u, y: q.reachR!.y, z: q.reachR!.v}, reachL: {x: -q.reachL!.u, y: q.reachL!.y, z: q.reachL!.v}} as unknown as Pose, t, 0.1); f.updateMatrixWorld(true); return f }
        const head = (i: number): L3 => { const b = humanOf([h, m][i]! as never)!, r = b.rig!; readRig(r); p.copy(r.j.head.p); b.model!.localToWorld(p); return {u: -p.x, y: p.y, v: p.z} }
        const acts = () => [D.hero(s as never) as ArenaActor, ...D.cast!(s as never)]
        while (!s.done && n++ < 3000) { if (n % 30 === 0) { if (s.phase === 'seal' || s.phase === 'ready') press(s, 'lift'); else if (s.phase === 'lift' && s.seen > (n % 60 ? 0.6 : 0.3)) press(s, inPage(s) === bad ? 'right' : 'left') } D.step(s as never, 1 / 30); if (n % 3) continue
          acts().forEach((a, i) => { const f = seat(a, i, n / 30), q = a.pose, at = `${tall}/${v}/${bad}/${i}/${s.phase}/${s.fly?.k}/${n}`
            for (const side of ['r', 'l'] as const) { const t = side === 'r' ? q.reachR! : q.reachL!, key = `${i}${side}`, k = [t.u, t.y, t.v].map(x => x.toFixed(2)).join(), was = still[key]; still[key] = was?.k === k ? {k, n: was.n + 1} : {k, n: 0}; if (still[key]!.n < 6) continue
              const b = humanOf(f as never)!, g = new THREE.Vector3(); if (q.flat === true || q.flat === side || !humanGrip(f as never, side, g, ax)) { palmOf(b.rig!, side, g); b.model!.localToWorld(g) } expect(g.distanceTo(new THREE.Vector3(-t.u, t.y, t.v)), `${at}/${side}`).toBeLessThan(0.1) }
            if (i && (s.phase === 'ready' || s.phase === 'lift') && s.pt > 1) { const o = head(1), c = packetCam(s, UP), crown = px(c, {...o, y: o.y + 0.2 * s.k}), chin = px(c, {...o, y: o.y - 0.03 * s.k, v: o.v - 0.08 * s.k}); expect(crown.y, at).toBeGreaterThan(90); expect(chin.y, at).toBeLessThan(385); const g = head(0); expect(Math.hypot(g.y - o.y, g.v - o.v, g.u - o.u), at).toBeGreaterThan(0.3); expect(Math.hypot(o.u - c.at.u, o.y - c.at.y, o.v - c.at.v), at).toBeGreaterThan(1.1) } }) }
        expect(s.done).toBe(true); expect(endOf(s)).toBe(bad ? 'doubles' : 'page'); const last = acts(); for (let i = 0; i < 25; i++) last.forEach((a, j) => seat(a, j, i / 10))
        for (const asp of [UP, LYING]) { s.aspect = asp; const c = filmCam(P.exit(s as never, last[0]!.at, !bad), 5.95, true)!.cam; for (const i of [0, 1]) { const o = head(i); for (const du of [-0.1, 0.1]) for (const y of [0.2, -0.02]) { const g = glassOf(c, asp, {u: o.u + du * s.k, y: o.y + y * s.k, v: o.v}), at = `${tall}/${v}/${bad}/${asp}/${i}/${y}`; expect(g.front, at).toBe(true); expect(g.x, at).toBeGreaterThan(0.02); expect(g.x, at).toBeLessThan(0.98); expect(g.y, at).toBeGreaterThan(0.03); expect(g.y, at).toBeLessThan(0.5) } } } } })
    quiet.mockRestore(); vi.unstubAllGlobals()
  }, 90000)
})

describe('by the hair: the words', () => {
  const said = Object.entries(WORDS).filter(([k]) => k.includes('.say.'))
  it('are short, end as speech ends, and every line that can be said is there', () => {
    for (const [k, t] of said) { expect(t.length, k).toBeLessThanOrEqual(46); expect(t.split(/\s+/).length, k).toBeLessThanOrEqual(8); expect(t, k).toMatch(/^“[^—]+”$/) }
    for (const n of [1, 2, 3]) expect(WORDS[`story.act.packet-open.cut.${n}`]!.length).toBeLessThanOrEqual(28); expect(P.guide[2].length).toBeLessThanOrEqual(170)
    const heard = new Set<string>(); each(s => { const w = D.say!(s as never); if (w) heard.add(w.key); const g = D.words(s as never); for (const k of [g.goal, g.hint]) expect(WORDS[k], k).toBeTruthy(); const c = P.cue(s as never, k => `story.act.cue.${k}`); if (c.line) expect(WORDS[c.line], c.line).toBeTruthy() }); for (const k of heard) expect(WORDS[k], k).toBeTruthy(); expect(heard.size).toBeGreaterThan(12)
    const src = readFileSync('lib/life/hood/acts3d/packet.ts', 'utf8'); for (const [k] of said) { const tail = k.slice(`${K}.say.`.length); expect(src.includes(`'${tail}'`) || /^(hi\.|end\.|careful|torn)/.test(tail), tail).toBe(true) }
    expect(WORDS[`${K}.say.hi`]).toMatch(/my page/i)
  })
  it('the first cut, the second and the third are pictures of two seconds, and the two ends are two films', () => {
    const s = make(); const e = P.entry(s as never); expect(e).toHaveLength(3); for (const q of e) expect(q.s).toBeGreaterThanOrEqual(1.7); const h = {u: 0, y: 0, v: 0.03}, a = P.exit(s as never, h, true), t = {...s, wrong: 5}, b = P.exit(t as never, h, false); expect(Math.sign(a[0]!.b.at.u)).not.toBe(Math.sign(b[0]!.b.at.u))
  })
})
