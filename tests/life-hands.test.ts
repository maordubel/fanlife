/** LIFE · hands and people (mini-games wave 4): the stall, the swap, the ball back, the shelter. Each has its own hand, a tap way, and two ways to end. */
import {describe, expect, it, vi} from 'vitest'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {createHands} from '@/lib/life/rush-render/acts/hands'
import {drawn, lifeBench, paperCanvas} from './fixtures/life-bench'
import {COINS, coinAt, coinFor, daring, goodAt, manU, palmAt, patience, STALL, STALL_DEF, stallInput, stallStart, stallStep, stallTap, urgent, type StallS} from '@/lib/life/hood/acts3d/stall'
import {lay, mind, riffle, SWAP, SWAP_DEF, swapInput, swapStart, swapStep, swapTap, tell, type SwapS} from '@/lib/life/hood/acts3d/swap'
import {alone, arc, TOSS, TOSS_DEF, tossInput, tossStart, tossStep, tossTap, type TossS} from '@/lib/life/hood/acts3d/ballback'
import {body, brushed, gapTo, PAW_DEF, pawInput, pawStart, pawStep, pawTap, PEN, type PawS} from '@/lib/life/hood/acts3d/shelter'
import {def3d, frameOf, IN_WORLD, setOf} from '@/lib/life/hood/acts3d/index'
import {exitOf, entryFilm, SCORE} from '@/lib/life/hood/acts3d/film'
import {controlsNow, actControl} from '@/lib/life/hood/acts/controls'

const DT = 1 / 30
const ID = {stall: 'stall-shift', swap: 'swap-wall', toss: 'ball-back', paw: 'shelter-shift'} as const
type Any = {t: number; done: boolean}
const run = <S extends Any>(s: S, step: (s: S, dt: number) => unknown, each: (s: S) => void, max = 140) => { while (!s.done && s.t < max) { each(s); step(s, DT) } return s }

describe('the stall', () => {
  /** a good hand: slides what is asked for, then the change, then covers it when the man comes */
  const good = (s: StallS, every = 0.75) => { let at = 0; return run(s, stallStep, x => { const u = manU(x)
    if (u !== null && u > -2.6 && u < STALL.sees && !x.shut) { stallInput(x, {k: 'down', p: {x: 0.5, y: 0.2}, aim: null}); stallInput(x, {k: 'up', p: {x: 0.5, y: 0.45}, aim: null}); return }
    if (x.shut && (u === null || u > STALL.sees)) { stallInput(x, {k: 'down', p: {x: 0.5, y: 0.6}, aim: null}); stallInput(x, {k: 'up', p: {x: 0.5, y: 0.3}, aim: null}); return }
    if (x.t < at || x.shut) return; const b = urgent(x); if (!b) return; at = x.t + every; const k = b.k === 'want' ? goodAt(b.want) : coinAt(coinFor(b.due - b.got))
    stallInput(x, {k: 'down', p: {x: 0.5, y: 0.7}, aim: k}); stallInput(x, {k: 'move', p: {x: 0.5, y: 0.6}, aim: {...k, v: 1}}); stallInput(x, {k: 'up', p: {x: 0.5, y: 0.5}, aim: {u: STALL.slots[b.slot]!.u, y: k.y, v: 1.3}}) }) }
  it('serves the queue, gives exact change and takes the money home', () => { for (const v of ['cup', 'kiosk']) for (let seed = 1; seed < 9; seed++) { const s = good(stallStart({act: ID.stall as never, seed, level: 1, v})); expect(s.done).toBe(true); expect(s.served, `${v}/${seed}`).toBeGreaterThan(9); expect(s.caught).toBe(0); expect(STALL_DEF.stars(s)).toBe(3); expect(STALL_DEF.result(s).flags['act:stall:pay']).toBeGreaterThan(20) } })
  it('a hand that does nothing sells nothing, and the man in the coat sees it all', () => { const s = run(stallStart({act: ID.stall as never, seed: 3, level: 1, v: 'cup'}), stallStep, () => {}); expect(s.done).toBe(true); expect(s.caught).toBeGreaterThan(0); expect(STALL_DEF.stars(s)).toBe(0) })
  it('one more under his nose pays double, and too much change costs', () => {
    const s = stallStart({act: ID.stall as never, seed: 5, level: 1, v: 'cup'}); run(s, stallStep, () => {}, 2.2); const b = urgent(s)!; b.due = 0; const was = s.money
    s.man = {t0: s.t - 1.8, caught: false}; expect(daring(s)).toBe(true); stallInput(s, {k: 'down', p: {x: 0.5, y: 0.7}, aim: goodAt(b.want)}); stallInput(s, {k: 'up', p: {x: 0.5, y: 0.4}, aim: {u: STALL.slots[b.slot]!.u, y: 1, v: 1.4}}); expect(s.money - was).toBeGreaterThan(3); expect(s.call?.key).toContain('onemore') })
  it('every change can be made with the three coins', () => { for (let d = 1; d < 9; d++) { let left = d; while (left > 0) left -= COINS[coinFor(left)]!; expect(left).toBe(0) } for (const i of [0, 1, 2]) expect(palmAt(i).y).toBeGreaterThan(STALL.y) })
  it('the tap way finishes it', () => { let at = 0; const s = run(stallStart({act: ID.stall as never, seed: 4, level: 1, v: 'cup'}), stallStep, x => { if (x.t > at) { at = x.t + 0.8; stallTap(x) } }); expect(STALL_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('the stall · patience is the customer himself, and the till is a thumb up (the court, 25)', () => {
  const at = (left: number, k: 'want' | 'pay' = 'want') => Array.from({length: 60}, (_, i) => patience({k, at: 0, wait: 40, slot: 1}, 40 * (1 - left) + i * 0.1 - 3))
  it('first the other leg, then the road, then two steps away; with his change still owed he stays', () => {
    const calm = at(0.95), foot = at(0.66), road = at(0.4), gone = at(0.08)
    expect(calm.every(p => !p.leg && !p.look && !p.away)).toBe(true)
    expect(Math.min(...foot.map(p => p.leg))).toBeLessThan(-0.8); expect(Math.max(...foot.map(p => p.leg))).toBeGreaterThan(0.8); expect(foot.every(p => !p.look && !p.away)).toBe(true)
    expect(Math.max(...road.map(p => p.look))).toBeGreaterThan(0.9); expect(Math.min(...road.map(p => p.look))).toBeLessThan(0.1); expect(road.every(p => !p.away)).toBe(true)
    expect(Math.max(...gone.map(p => p.away))).toBeCloseTo(STALL.back); expect(at(0.08, 'pay').every(p => !p.away)).toBe(true)
  })
  it('it is his body the picture has: the same man, further from the board', () => { const s = run(stallStart({act: ID.stall as never, seed: 5, level: 1, v: 'cup'}), stallStep, () => {}, 2.2), b = urgent(s)!, him = () => STALL_DEF.cast(s).find(c => c.who === `row:${b.who}`)!; const near = him().at.v; b.at = s.t - b.wait * 0.93; expect(him().at.v - near).toBeCloseTo(STALL.back, 1) })
  it('the picture: a till on the board under the coins, and no ring round what he wants', () => {
    vi.stubGlobal('document', paperCanvas())
    try { const set = createHands({...lifeBench(), end: null as never}), s = run(stallStart({act: ID.stall as never, seed: 5, level: 1, v: 'cup'}), stallStep, () => {}, 3); set.need('stall'); set.draw(frameOf(s, {x: 0, z: 0, yaw: 0} as never, {aspect: 0.46, still: false, entry: null, shake: {u: 0, y: 0}} as never)); const g = drawn(set.groups.stall); expect(Math.abs(g.get('acts3d-till')!.z - STALL.coinV)).toBeLessThan(0.1); expect(g.has('acts3d-wants')).toBe(true); expect(g.has('acts3d-patience')).toBe(false) } finally { vi.unstubAllGlobals() }
  })
  it('the coins stand off the foot of a phone, and a finger on one never takes a cup', () => { const s = stallStart({act: ID.stall as never, seed: 5, level: 1, v: 'cup'}); for (const i of [0, 1, 2]) { const g = glassOf(STALL_DEF.cam(s, 0.46), 0.46, coinAt(i)); expect(g.y).toBeLessThan(0.92); expect(g.y).toBeGreaterThan(0.7); stallInput(s, {k: 'down', p: {x: 0.5, y: 0.9}, aim: coinAt(i)}); expect(s.grab).toMatchObject({k: 'coin', i}); s.grab = null }
    for (const i of [0, 1, 2, 3]) { stallInput(s, {k: 'down', p: {x: 0.5, y: 0.7}, aim: goodAt(i)}); expect(s.grab).toMatchObject({k: 'good', i}); s.grab = null } })
})
describe('the swap', () => {
  const play = (seed: number, v: string, reads: boolean) => { let at = 0; return run(swapStart({act: ID.swap as never, seed, level: 1, v}), swapStep, s => { if (s.t < at) return
    if (s.phase === 'riffle') { if (reads ? mind(s) !== 'got' : s.seen === 2) lay(s); else if (s.t - s.topT > 0.5) riffle(s) }
    if (s.phase === 'wall' && s.turn % 2 === 1 && s.thrown.every(c => c.done)) { const T = s.t * 1000, V = 1.95; swapInput(s, {k: 'down', p: {x: 0.5, y: 0.8}, t: T}); swapInput(s, {k: 'move', p: {x: 0.5, y: 0.8 - V * 0.1}, t: T + 100}); swapInput(s, {k: 'up', p: {x: 0.5, y: 0.8 - V * 0.1}, t: T + 100, aspect: 0.5}); at = s.t + 0.6 } }) }
  it('who reads the face wins the cards', () => { let won = 0, blind = 0; for (let seed = 1; seed < 12; seed++) { const a = play(seed, seed % 2 ? 'yard' : 'cafe', true), b = play(seed, 'yard', false); expect(a.done && b.done).toBe(true); expect(a.won).toBeGreaterThanOrEqual(5); won += a.won; blind += b.won } expect(won).toBeGreaterThan(blind * 1.8) })
  it('the face slips only when the mouth lies, or says it', () => { const s = swapStart({act: ID.swap as never, seed: 2, level: 1}); s.phase = 'riffle'; s.deck = ['got', 'hides', 'need']; s.top = 0; s.topT = 0; s.t = 0.3; expect(tell(s)).toBe(0); s.top = 1; expect(tell(s)).toBeGreaterThan(0.5) })
  it('a hard flick at a table goes on the floor, at a wall it comes back', () => { for (const v of ['yard', 'cafe']) { const s = swapStart({act: ID.swap as never, seed: 2, level: 1, v}); s.phase = 'wall'; s.turn = 1; s.turnT = 0; swapInput(s, {k: 'down', p: {x: 0.5, y: 0.9}, t: 0}); swapInput(s, {k: 'move', p: {x: 0.5, y: 0.3}, t: 90}); swapInput(s, {k: 'up', p: {x: 0.5, y: 0.3}, t: 90}); expect(s.thrown[0]!.to[v === 'cafe' ? 'out' : 'hit']).toBe(true) } expect(SWAP.throws).toBe(1) })
  it('the wall is only for a card that is still between them', () => { for (const [won, gave, wall] of [[5, 3, false], [4, 3, true], [0, 3, false], [2, 2, true]] as const) { const s = swapStart({act: ID.swap as never, seed: 2, level: 1}); s.phase = 'answer'; s.phaseT = 9; s.deal = SWAP.deals - 1; s.won = won; s.gave = gave; swapStep(s, 0.05); expect(s.phase, `${won} ${gave}`).toBe(wall ? 'walk' : 'end') } })
  it('the tap way finishes it', () => { let at = 0; const s = run(swapStart({act: ID.swap as never, seed: 6, level: 1}), swapStep, x => { if (x.t > at) { at = x.t + 0.45; swapTap(x) } }); expect(s.done).toBe(true); expect(SWAP_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('the ball back', () => {
  const pull = (s: TossS, to: {u: number; v: number}) => { // the finger that sends it there
    const p = s.v === 'gate' ? (to.v - 2.6) / 3.9 : (to.v - TOSS.line - 1.2) / 8.4, k = (s.v === 'gate' ? 2.4 : 3.2) * (0.55 + 0.45 * p), dx = (-to.u / k) * 0.42, a = {x: 0.5, y: 0.5}, b = {x: 0.5 + dx, y: 0.5 + p * 0.3}
    tossInput(s, {k: 'down', p: a, aspect: 0.46}); tossInput(s, {k: 'move', p: b, aspect: 0.46}); tossInput(s, {k: 'up', p: b, aspect: 0.46}) }
  const lead = (s: TossS) => { const m = s.men[s.free]!, d = Math.hypot(m.tu - m.u, m.tv - m.v); let k = 0; for (let i = 0; i < 3; i++) { const to = {u: m.u + (m.tu - m.u) * k, v: m.v + (m.tv - m.v) * k}, T = arc(s, to).T; k = d ? Math.min(1, (1.9 * T) / d) : 0 } return {u: m.u + (m.tu - m.u) * k, v: m.v + (m.tv - m.v) * k} }
  it('to the raised arm, ahead of the run: six good ones and the goal he does not see', () => { for (const v of ['pitch', 'gate']) for (let seed = 1; seed < 9; seed++) { const s = run(tossStart({act: ID.toss as never, seed, level: 1, v}), tossStep, x => { if (x.phase === 'held' && alone(x, x.free) > 0.45 && x.t - x.heldAt > 0.35) pull(x, lead(x)) }); expect(s.done).toBe(true); expect(s.good, `${v}/${seed}`).toBeGreaterThanOrEqual(5); expect(TOSS_DEF.stars(s)).toBeGreaterThanOrEqual(2) } })
  it('over the wall only behind the steward’s back: what he sees is his (the court, 26)', () => {
    let seen = 0, behind = 0
    for (let seed = 1; seed < 9; seed++) { const s = tossStart({act: ID.toss as never, seed, level: 1, v: 'gate'}); run(s, tossStep, x => { const g = x.guard!; x.men.forEach((m, i) => { if (alone(x, i) > 0) { behind++; expect((m.u - g.u) * g.dir, 'he looks the other way').toBeLessThanOrEqual(0) } }) }, 20) }
    expect(behind).toBeGreaterThan(500)
    const s = tossStart({act: ID.toss as never, seed: 3, level: 1, v: 'gate'}); let flew = false
    run(s, tossStep, x => { if (x.phase === 'held' && !seen && x.t - x.heldAt > 0.3) { const g = x.guard!, i = x.men.findIndex((m, n) => (m.u - g.u) * g.dir > 0.4 && alone(x, n) <= 0); if (i >= 0) { pull(x, x.men[i]!); seen++; expect(x.flight?.seen).toBe(true) } } if (x.took && x.phase === 'after' && x.phaseT > 0.9 && !flew) { flew = true; const c = TOSS_DEF.cast(x).find(a => a.who === 'steward')!; expect(Math.abs(c.at.u - x.ball.u)).toBeLessThan(0.3); expect(c.pose.reachR).toBeTruthy(); expect(TOSS_DEF.say!(x)?.who).toBe('steward') } }, 25)
    expect(flew).toBe(true); expect(s.lost).toBeGreaterThan(0); expect(s.good).toBe(0)
  })
  it('to nobody in particular is nothing', () => { const s = run(tossStart({act: ID.toss as never, seed: 2, level: 1}), tossStep, x => { if (x.phase === 'held') pull(x, {u: -3, v: 3}) }); expect(TOSS_DEF.stars(s)).toBeLessThan(2); expect(s.goal).toBe(false) })
  it('a weak one goes into the wall', () => { const s = tossStart({act: ID.toss as never, seed: 1, level: 1, v: 'gate'}); expect(arc(s, {u: 0, v: 3}).short).toBe(true); expect(arc(s, {u: 0, v: TOSS.stepV}).short).toBe(false) })
  it('the tap way finishes it', () => { const s = run(tossStart({act: ID.toss as never, seed: 5, level: 1}), tossStep, x => { if (x.phase === 'held' && alone(x, x.free) > 0.4) tossTap(x) }); expect(TOSS_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('the shelter', () => {
  /** a patient hand, at `v` glasses a second */
  const patient = (o: {v?: string; seed: number; speed: number; stops: boolean}) => { let y = 0.9, down = false
    return run(pawStart({act: ID.paw as never, seed: o.seed, level: 1, v: o.v}), pawStep, s => { const T = s.t * 1000, P = {x: 0.5, y}
      if (s.phase === 'near') { if (o.stops && body(s) === 'stiff') { if (down) pawInput(s, {k: 'up', p: P, t: T, aim: null}); down = false; return } if (!down || y < 0.2) { if (down) pawInput(s, {k: 'up', p: P, t: T, aim: null}); y = 0.9; pawInput(s, {k: 'down', p: {x: 0.5, y}, t: T, aim: null}); down = true; return } y -= o.speed * DT; pawInput(s, {k: 'move', p: {x: 0.5, y}, t: T, aim: null}) }
      else if (s.phase === 'hand') { if (!s.finger) pawInput(s, {k: 'down', p: P, t: T, aim: null}) }
      else if (s.phase === 'brush') { if (Math.floor(s.t * 2) !== Math.floor((s.t - DT) * 2)) brushed(s, PEN.zones[s.zone]!, 0.34, 0.8) }
      else if (s.phase === 'out') { if (!s.finger) { y = 0.2; pawInput(s, {k: 'down', p: {x: 0.5, y}, t: T, aim: null}) } else { y += 0.25 * DT; pawInput(s, {k: 'move', p: {x: 0.5, y}, t: T, aim: null}) } } }) }
  it('slowly, and still when he is stiff: he comes by himself', () => { for (let seed = 1; seed < 9; seed++) { const s = patient({seed, speed: 0.2, stops: true}); expect(s.done).toBe(true); expect(s.spooked).toBe(0); expect(s.clean).toBe(1); expect(PAW_DEF.stars(s)).toBe(3); expect(PAW_DEF.result(s).flags['shelter:trust']).toBeGreaterThan(50) } })
  it('a hurry only makes him go further into the corner', () => { const s = pawStart({act: ID.paw as never, seed: 2, level: 1}); let y = 0.9, k = 0; pawInput(s, {k: 'down', p: {x: 0.5, y}, t: 0, aim: null}); while (s.t < 12 && s.phase === 'near') { y -= 0.9 * DT; if (y < 0.1 || !s.finger) { y = 0.9; pawInput(s, {k: 'down', p: {x: 0.5, y}, t: s.t * 1000, aim: null}) } pawInput(s, {k: 'move', p: {x: 0.5, y}, t: s.t * 1000 + 33, aim: null}); pawStep(s, DT); k++ } expect(s.spooked).toBeGreaterThan(0); expect(k).toBeGreaterThan(10) })
  it('years later he comes to the step', () => { const s = pawStart({act: ID.paw as never, seed: 2, level: 1, v: 'max'}); while (s.phase === 'near' && s.t < 8) pawStep(s, DT); expect(s.phase).toBe('hand'); expect(gapTo(s)).toBeLessThan(PEN.near + 0.1); expect(s.spooked).toBe(0) })
  it('against the coat he does not like', () => { const s = pawStart({act: ID.paw as never, seed: 2, level: 1}); s.phase = 'brush'; brushed(s, 0, -0.3, 0.8); expect(s.rough).toBe(1); expect(s.clean).toBe(0) })
  it('the tap way finishes it', () => { let at = 0; const s = run(pawStart({act: ID.paw as never, seed: 6, level: 1}), pawStep, (x: PawS) => { if (x.t > at && !(x.phase === 'near' && x.stiff > 0)) { at = x.t + 0.7; pawTap(x) } }); expect(PAW_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('on the one engine', () => {
  it.each(Object.values(ID))('%s: its own place, its film in and two ways out, its keys, and every frame a number', id => {
    expect(IN_WORLD.includes(id as never)).toBe(true); expect(SCORE[id]).toBeTruthy()
    const d = def3d(id as never), s = d.start({act: id as never, seed: 3, level: 1} as never); expect(setOf(d.kind)).toBeTruthy(); expect(entryFilm(id, s).length).toBe(2)
    expect(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, true))).not.toBe(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, false)))
    expect(controlsNow(s as never).length).toBeGreaterThan(0)
    let at = 0; while (!s.done && s.t < 130) { if (s.t > at) { at = s.t + 0.6; const c = controlsNow(s as never)[0]!; actControl(s as never, c.id, true); actControl(s as never, c.id, false) } d.step(s, 0.1); for (const aspect of [0.46, 1.7]) { const f = frameOf(s, {x: 0, z: 0, yaw: 0} as never, {aspect, still: false, entry: null, shake: {u: 0, y: 0}}); const bad = JSON.stringify(f).includes('null,null') || !Number.isFinite(f.cam.at.u + f.cam.look.v + f.hero.at.v + f.hero.face); expect(bad).toBe(false) } }
    expect(s.done).toBe(true)
  })
})
