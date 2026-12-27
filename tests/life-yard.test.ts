/** LIFE · the yard's three (mini-games wave 7): one touch, nearest the wall, the give and go. Each its own hand, a tap way, two ways to end. */
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {createYard} from '@/lib/life/rush-render/acts/yard'
import {lifeBench} from './fixtures/life-bench'
import {dueIn, flick, myBall, RALLY, RALLY_DEF, rallyInput, rallyStart, rallyStep, rallyTap, type RallyS} from '@/lib/life/hood/acts3d/rally'
import {CAPS, CAPS_DEF, capsHold, capsInput, capsStart, capsStep, capsTap, countEnd, gapOf, type Cap, type CapsS} from '@/lib/life/hood/acts3d/caps'
import {along, bend, MOVES, MOVES_DEF, movesInput, movesStart, movesStep, movesTap, spotOf, wayOf, type MovesS} from '@/lib/life/hood/acts3d/moves'
import {def3d, frameOf, IN_WORLD, setOf} from '@/lib/life/hood/acts3d/index'
import {entryFilm, exitOf, SCORE} from '@/lib/life/hood/acts3d/film'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {story3d} from '@/lib/life/hood/acts3d/shell3d'
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {actControl, controlsNow} from '@/lib/life/hood/acts/controls'

const DT = 1 / 60
const ID = {rally: 'penalty-wall', caps: 'tile-flick', moves: 'first-touch'} as const
type Any = {t: number; done: boolean}
const run = <S extends Any>(s: S, step: (s: S, dt: number) => unknown, each: (s: S) => void, max = 160) => { while (!s.done && s.t < max) { each(s); step(s, DT) } return s }
const many = (n: number) => Array.from({length: n}, (_, i) => i + 1)

describe('one touch', () => {
  const of = (seed: number, level = 1) => rallyStart({act: ID.rally as never, seed, level})
  /** a foot that waits for the ball and goes for the square, or away from him */
  const good = (s: RallyS) => run(s, rallyStep, x => { if (x.asked || !myBall(x)) return; if (x.phase === 'serve') { if (x.pt > 0.5) flick(x, x.square.u, 0.3) } else if (dueIn(x) < 0.05) flick(x, Math.abs(x.square.u - (x.leg?.to ?? 0)) < 2.4 ? x.square.u : x.him.u > 0 ? -2.4 : 2.4, 0.5) })
  it('who waits for it and picks his bricks wins, in about a minute', () => { let won = 0, secs = 0; for (const k of many(12)) { const s = good(of(k)); expect(s.done).toBe(true); won += Number(s.mine > s.his); secs += s.t } expect(won).toBeGreaterThanOrEqual(9); expect(secs / 12).toBeLessThan(95) })
  it('nobody touches it: the ball goes past, the friend wins, and it ends', () => { const s = run(of(3), rallyStep, x => { if (x.phase === 'serve' && x.pt > 0.5) flick(x, 0, 0.3) }); expect(s.done).toBe(true); expect(s.his).toBeGreaterThan(s.mine); expect(RALLY_DEF.result(s).flags['act:wall:won']).toBe(false) })
  it('his foot goes when the ball is there: a flick a little early waits for it, a hurried one is pulled to the middle', () => {
    const to = (early: number) => { const s = of(5); flick(s, 0, 0.2); while (!(s.phase === 'fly' && s.leg?.mine)) rallyStep(s, DT); while (dueIn(s) > early) rallyStep(s, DT); flick(s, 2.6, 0.4); const kept = s.asked!.u; expect(s.kickAt).toBeLessThan(s.t); return kept }
    expect(to(0.05)).toBeCloseTo(2.6, 1); expect(to(RALLY.early - 0.03)).toBeLessThan(2.4) })
  it('the ball leaves the way the finger went, read as it leaves the glass', () => { for (const d of [-1, 1]) { const s = of(5); rallyInput(s, {k: 'down', p: {x: 0.5, y: 0.8}, t: 0, aspect: 0.46}); rallyInput(s, {k: 'move', p: {x: 0.5 + d * 0.1, y: 0.62}, t: 90, aspect: 0.46}); expect(Math.sign(s.asked!.u)).toBe(d) } })
  it('the tap way finishes it', () => { const s = run(of(4), rallyStep, x => { if (Math.floor(x.t * 8) !== Math.floor((x.t - DT) * 8)) rallyTap(x) }); expect(s.done).toBe(true); expect(RALLY_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('nearest the wall', () => {
  const of = (seed: number, level = 1) => capsStart({act: ID.caps as never, seed, level}), cap = (mine: boolean, u: number, gap: number): Cap => ({mine, u, v: CAPS.wallV - CAPS.r - gap, vu: 0, vv: 0, yaw: 0, spin: 0, out: false})
  it('every one of yours nearer than his best counts, and nothing of his', () => { expect(countEnd([cap(true, 0, 0.1), cap(true, 0.5, 0.2), cap(false, 1, 0.3), cap(true, -1, 0.5)])).toEqual([2, 0]); expect(countEnd([cap(false, 0, 0.05), cap(true, 0.4, 0.1)])).toEqual([0, 1]) })
  it('pulled back and let go it slides up the paving; the further the pull, the further it goes', () => { const at = (y: number) => { const s = of(2); while (s.phase !== 'mine') capsStep(s, DT); capsInput(s, {k: 'down', p: {x: 0.5, y: 0.6}, t: 0, aspect: 0.46}); capsInput(s, {k: 'move', p: {x: 0.5, y}, t: 60, aspect: 0.46}); expect(s.aim).not.toBeNull(); capsInput(s, {k: 'up', p: {x: 0.5, y}, t: 90, aspect: 0.46}); const c = s.caps[s.caps.length - 1]!; while ((s.phase as string) === 'slide') capsStep(s, DT); return c.v }
    expect(at(0.82)).toBeGreaterThan(at(0.7) + 0.3) })
  it('a cap that is hit moves, and the one that hit it slows', () => { const s = of(2); while (s.phase !== 'mine') capsStep(s, DT); s.patches = []; s.caps = [cap(false, 0, 0.6)]; const was = gapOf(s.caps[0]!); s.aim = {a: 0, p: 0.8}; capsHold(s, true); s.t += 1.2; capsHold(s, false); while ((s.phase as string) === 'slide') capsStep(s, DT); expect(gapOf(s.caps[0]!)).toBeLessThan(was) })
  it('nobody is hurried: the paving waits', () => { const s = of(2); for (let i = 0; i < 60 * 60; i++) capsStep(s, DT); expect(s.phase).toBe('mine'); expect(s.done).toBe(false) })
  it('it is a game: a cool head wins most of them, not all, and in about a minute', () => { let won = 0, secs = 0; for (const k of many(16)) { let at = 0; const s = run(of(k), capsStep, x => { if (x.phase === 'mine' && x.pt > 1.1 && x.t > at) { at = x.t + 0.5; capsTap(x) } }); expect(s.done).toBe(true); won += Number(s.score[0] > s.score[1]); secs += s.t } expect(won).toBeGreaterThan(6); expect(won).toBeLessThan(16); expect(secs / 16).toBeLessThan(100) })
})
describe('the give and go', () => {
  const of = (seed: number, mode = 'shoot', level = 1) => movesStart({act: ID.moves as never, seed, level, mode})
  it('a pass drawn round them, a run, a shot drawn away from him: goals, both ways it is asked', () => { for (const mode of ['shoot', 'pass']) { let goals = 0; for (const k of many(8)) { let at = 0; const s = run(of(k, mode), movesStep, x => { if (x.t > at && ((x.phase === 'give' && x.pt > 0.5) || (x.phase === 'go' && x.pt > 0.1))) { at = x.t + 0.3; movesTap(x) } }); expect(s.done).toBe(true); expect(s.t).toBeLessThan(80); expect(s.log).toHaveLength(MOVES.moves); goals += s.goals } expect(goals).toBeGreaterThan(8 * 2) } })
  it('the straight line through a boy is his', () => { let cut = 0; for (const k of many(10)) { const s = of(k); while (s.phase !== 'give' || s.pt < 0.6) movesStep(s, DT); const p = spotOf(s), b = s.boys[0]!; s.draw = {path: [{u: b.u, y: 0.11, v: b.v}, {u: p.u, y: 0.11, v: p.v}], t: 0, moved: true}; movesInput(s, {k: 'up', p: {x: 0.5, y: 0.4}, t: 1, aspect: 0.46}); while ((s.phase as string) === 'out') movesStep(s, DT); cut += Number(s.how === 'cut') } expect(cut).toBeGreaterThan(7) })
  it('a line bends round whoever stands on it, and is even from foot to foot', () => { const from = {u: 0, y: 0.11, v: 0}, to = {u: 0, y: 0.11, v: 6}, way = bend(from, to, [{u: 0, v: 3}]); expect(Math.max(...way.map(p => Math.abs(p.u)))).toBeGreaterThan(0.6); const b = wayOf(from, way, 9); expect(along(b, 0).v).toBeCloseTo(0); expect(along(b, 1).v).toBeCloseTo(6) })
  it('a finger on the glass draws on the yard', () => { const s = of(2); while (s.phase !== 'give') movesStep(s, DT); const cam = MOVES_DEF.cam(s, 0.46), to = spotOf(s), a = glassOf(cam, 0.46, s.ball), z = glassOf(cam, 0.46, {u: to.u, y: 0.02, v: to.v}); for (let i = 0; i <= 10; i++) movesInput(s, {k: i ? 'move' : 'down', p: {x: a.x + ((z.x - a.x) * i) / 10, y: a.y + ((z.y - a.y) * i) / 10}, t: i * 20, aspect: 0.46}); const last = s.draw!.path[s.draw!.path.length - 1]!; expect(last.u).toBeCloseTo(to.u, 0); expect(last.v).toBeCloseTo(to.v, 0); movesInput(s, {k: 'up', p: z, t: 220, aspect: 0.46}); expect(s.phase).toBe('out') })
  it('the yard slows down for a finger', () => { const s = of(2); while (s.phase !== 'give') movesStep(s, DT); s.draw = {path: [], t: 0, moved: false}; const at = s.pt; for (let i = 0; i < 60; i++) movesStep(s, DT); expect(s.pt - at).toBeLessThan(0.5) })
  it('he who scored off his pass stands beside him in the last picture, and calls for the ball with an arm that is seen', () => { const s = of(3, 'pass'); while (s.phase !== 'give') movesStep(s, DT)
    const him = MOVES_DEF.cast!(s).find(c => c.who === 'mate')!; expect(him.pose.gesture ?? null).toBeNull(); expect(him.pose.reachR!.y).toBeGreaterThan(1.4)
    s.goals = 1; s.phase = 'end'; s.pt = 1.7; const m = MOVES_DEF.cast!(s).find(c => c.who === 'mate')!, h = MOVES_DEF.hero(s)
    expect(Math.hypot(m.at.u - h.at.u, m.at.v - h.at.v)).toBeLessThan(1); expect(Math.hypot(m.at.u - h.at.u, m.at.v - h.at.v)).toBeGreaterThan(0.6) })
  it('nobody plays: the ball is lost five times, and it ends', () => { const s = run(of(1), movesStep, () => {}); expect(s.done).toBe(true); expect(MOVES_DEF.stars(s)).toBe(0); expect(MOVES_DEF.result(s).flags['script:OPEN:first-touch']).toBe('recovered') })
})
describe('on the one engine', () => {
  it.each(Object.values(ID))('%s: its own place, its film in and two ways out, its keys, and every frame a number', id => {
    expect(IN_WORLD.includes(id as never)).toBe(true); expect(SCORE[id]).toBeTruthy()
    const d = def3d(id as never), s = d.start({act: id as never, seed: 3, level: 1} as never); expect(setOf(d.kind)).toBeTruthy(); expect(entryFilm(id, s).length).toBe(2)
    expect(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, true))).not.toBe(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, false)))
    let at = 0, on = false; const c = controlsNow(s as never)[1] ?? controlsNow(s as never)[0]!
    while (!s.done && s.t < 200) { if (s.t > at) { at = s.t + (on ? 0.35 : 0.5); actControl(s as never, c.id, on = !on) } d.step(s, 1 / 30)
      for (const aspect of [0.46, 1.7]) { const f = frameOf(s, {x: 0, z: 0, yaw: 0} as never, {aspect, still: false, entry: null, shake: {u: 0, y: 0}} as never); expect(JSON.stringify(f)).not.toContain('null,null'); for (const a of [f.hero, ...f.cast]) for (const x of [a.at.u, a.at.y, a.at.v, a.face]) expect(Number.isFinite(x)).toBe(true); expect(Number.isFinite(f.cam.at.u + f.cam.at.y + f.cam.at.v + f.cam.fov)).toBe(true) } }
    expect(s.done).toBe(true)
  })
})
describe('after dark (the court, 28)', () => {
  it('each wall has its one lamp, and what it lays reaches from the bricks to where he plays', () => {
    const yard = createYard(lifeBench())
    for (const [k, wall, plays] of [['rally', RALLY.wallV, RALLY.feetV + 1], ['caps', CAPS.wallV, 1], ['moves', MOVES.goalV, MOVES.goalV - 8]] as const) {
      const g = yard.groups[k], named = (n: string) => g.children.filter(c => c.name.includes(n)); expect(named('wall-lamp-light'), k).toHaveLength(1); expect(named('wall-lamp-pool'), k).toHaveLength(1)
      const lamp = g.children.find(c => c.name === 'acts3d-wall-lamp')!; expect(lamp.position.z).toBeGreaterThanOrEqual(wall)
      const pool = named('wall-lamp-pool')[0] as THREE.InstancedMesh, m = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(); pool.getMatrixAt(0, m); m.decompose(at, new THREE.Quaternion(), size); pool.geometry.computeBoundingBox(); const half = (pool.geometry.boundingBox!.max.z - pool.geometry.boundingBox!.min.z) / 2 * size.z
      expect(at.z - half, k).toBeLessThan(plays); expect(at.z + half, k).toBeGreaterThan(wall - 0.5); expect((pool.material as THREE.Material).blending).toBe(THREE.AdditiveBlending)
    }
  })
})
describe('what a reviewer found by reading (24.12.2026)', () => {
  it('a wall that waits for him does not end the game: his serve costs no time', () => { const s = rallyStart({act: ID.rally as never, seed: 3, level: 1}); while (!(s.phase === 'serve')) rallyStep(s, DT); for (let i = 0; i < 60 * 240; i++) rallyStep(s, DT); expect(s.done).toBe(false); expect(s.phase).toBe('serve') })
  it('a level game plays on, and never for ever', () => { let ends = 0; for (const k of many(24)) { const s = run(capsStart({act: ID.caps as never, seed: k, level: 1}), capsStep, x => { if (x.phase === 'mine' && x.pt > 1.1) capsTap(x) }); expect(s.done).toBe(true); expect(s.end).toBeLessThanOrEqual(CAPS.ends + CAPS.more); if (s.score[0] === s.score[1]) expect(s.end).toBe(CAPS.ends + CAPS.more); ends = Math.max(ends, s.end) } expect(ends).toBeGreaterThan(CAPS.ends - 1) })
  it('while the push is held the line says let go, and a finger pulled back says it too', () => { const s = capsStart({act: ID.caps as never, seed: 2, level: 1}); while (s.phase !== 'mine') capsStep(s, DT); const idle = liveCue(ID.caps as never, s as never).line; capsHold(s, true); const held = liveCue(ID.caps as never, s as never); expect(held.line).not.toBe(idle); expect(held.hot).toBe(true) })
  it('the wall is told by the points: a win reads as a win', () => { expect(story3d(ID.rally, {flags: {'act:wall:won': true}} as never)).toBe('story.act.penalty-wall.story.some'); expect(story3d(ID.rally, {flags: {'act:wall:won': false}} as never)).toBe('story.act.penalty-wall.story.none') })
  it('who put it in is who the story says put it in', () => { const s = movesStart({act: ID.moves as never, seed: 1, level: 1, mode: 'pass'}); s.goals = 2; expect(MOVES_DEF.result(s).flags['script:OPEN:first-touch']).toBe('score'); s.given = 1; expect(MOVES_DEF.result(s).flags['script:OPEN:first-touch']).toBe('assist') })
  it('the eye runs on only with somebody who ran', () => { const s = movesStart({act: ID.moves as never, seed: 1, level: 1}), set = MOVES_DEF.cam(s, 0.46).at.v; s.phase = 'after'; expect(MOVES_DEF.cam(s, 0.46).at.v).toBeCloseTo(set); s.me.v = 6; expect(MOVES_DEF.cam(s, 0.46).at.v).toBeGreaterThan(set + 2) })
})
