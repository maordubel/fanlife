/** LIFE · his turn to carry (mini-games wave 6): the small one on his shoulders, his father beside him, the bus he runs himself. */
import {describe, expect, it} from 'vitest'
import {ON_SHOULDERS, SIGHTS, UP, UP_DEF, backAt, open, sees, sightOf, upInput, upStep, upTap, type UpS} from '@/lib/life/hood/acts3d/shoulders'
import {DRIVE_DAD, RIDE, RIDE_DEF, ahead, rideInput, rideStep, softFoot, type RideS} from '@/lib/life/hood/acts3d/drive'
import {BUS, BUS_DEF, BUS_LIST, GOODS, answer, below, bestSpot, busInput, busStep, busTap, cellsOf, letGo, onWatch, rest, turnIt, type BusS} from '@/lib/life/hood/acts3d/bus'
import {IN_FULL_AT, wayAct} from '@/lib/life/hood/story/way-acts'
import {missionById} from '@/lib/life/hood/story/director'

const DT = 1 / 30
const run = <S extends {done: boolean; t: number}>(s: S, step: (s: S, dt: number) => unknown, each: (s: S) => void, max = 130): S => { while (!s.done && s.t < max) { each(s); step(s, DT) } return s }
const up = (seed = 7) => UP_DEF.start({act: ON_SHOULDERS, seed, level: 0}), ride = (seed = 7) => RIDE_DEF.start({act: DRIVE_DAD, seed, level: 0}), bus = (seed = 7) => BUS_DEF.start({act: BUS_LIST, seed, level: 0})

describe('on his shoulders', () => {
  /** what a careful man does: steps to the gap, and points for a moment at a time */
  const careful = (s: UpS) => { const x = sightOf(s); if (!x) { s.point = null; return }
    let best = s.u, b = -9; for (let u = -UP.uMax; u <= UP.uMax; u += 0.1) { const o = open({...s, u}, x) - Math.abs(u - s.u) * 0.1; if (o > b) { b = o; best = u } }
    s.want += Math.max(-0.02, Math.min(0.02, best - s.want)); s.point = Math.abs(s.tip) < 0.5 && open(s, x) > 0.35 ? {u: x.u, v: x.v} : Math.abs(s.tip) > 0.75 ? null : s.point }
  it.each([1, 7, 31, 90])('a careful man shows him most of it (seed %i)', seed => { const s = run(up(seed), upStep, careful); expect(s.done).toBe(true); expect(s.seen.length).toBeGreaterThanOrEqual(4); expect(UP_DEF.stars(s)).toBeGreaterThanOrEqual(2) })
  it('nobody who does nothing sees anything', () => { const s = run(up(), upStep, () => {}); expect(s.seen).toEqual([]); expect(UP_DEF.stars(s)).toBe(0) })
  it('an arm that never comes down costs him his eyes', () => { const s = up(); s.point = {u: 0, v: 8}; for (let i = 0; i < 240 && !s.grabs; i++) upStep(s, DT); expect(s.grabs).toBe(1); expect(s.blind).toBeGreaterThan(0); expect(sees(s)).toBe(false) })
  it('a head between them hides it; a step aside and it is open', () => { const s = up(); s.t = 5; const x = SIGHTS[0]!, b = s.backs[2]!; s.u = (backAt(b, s.t) - x.u * (UP.rowV / x.v)) / (1 - UP.rowV / x.v); expect(open(s, x)).toBe(0); s.u += 0.45; expect(open(s, x)).toBeGreaterThan(0.35) })
  it('the low half of the glass is his feet, the high half is the pitch', () => { const s = up(); upInput(s, {k: 'down', p: {x: 0.9, y: 0.85}, aim: null}); expect(s.want).toBeGreaterThan(1); expect(s.point).toBeNull(); upInput(s, {k: 'up', p: {x: 0.9, y: 0.85}, aim: null}); upInput(s, {k: 'down', p: {x: 0.3, y: 0.4}, aim: {u: -3, y: 0, v: 9}}); expect(s.point).toEqual({u: -3, v: 9}) })
  it('one key is enough to finish', () => { let n = 0; const s = run(up(), upStep, x => { if (++n % 27 === 0) upTap(x) }); expect(s.done).toBe(true); expect(s.seen.length).toBeGreaterThan(1) })
})

describe('driving his father', () => {
  const soft = (stop: boolean) => (s: RideS) => { if (s.phase !== 'drive') return; const st = ahead(s)?.k === 'station'; s.foot = st && !stop ? Math.max(-0.42, Math.min(0.55, (RIDE.cruise - s.v) * 0.32)) : softFoot(s) }
  it.each([1, 7, 31])('a soft foot hears him out, and the station is where he tells the one (seed %i)', seed => { const s = run(ride(seed), rideStep, soft(true)); expect(s.done).toBe(true); expect(s.station).toBe('stopped'); expect(s.heard).toContain(3); expect(s.heard.length).toBeGreaterThanOrEqual(3); expect(s.ran).toBe(0) })
  it('drive on, and he is there before the teams come out', () => { const s = run(ride(), rideStep, soft(false)); expect(s.station).toBe('passed'); expect(s.heard).not.toContain(3); expect(RIDE_DEF.result(s).flags['ride:drove-on']).toBe(true); expect(s.t).toBeLessThan(run(ride(), rideStep, soft(true)).t) })
  it('a hard foot spills it and cuts him off, and he does not start that one again', () => { const s = run(ride(), rideStep, x => { x.foot = x.t % 9 < 7 ? softFoot(x) : x.t % 1 < 0.5 ? -1 : 1 }); expect(s.spills).toBeGreaterThan(1); expect(s.cut.length).toBeGreaterThan(0); expect(s.heard.some(n => s.cut.includes(n))).toBe(false); expect(RIDE_DEF.stars(s)).toBeLessThan(3) })
  it('the foot starts where the thumb lands, and off the glass he rolls', () => { const s = ride(); rideInput(s, {k: 'down', p: {x: 0.5, y: 0.8}}); expect(s.foot).toBe(0); rideInput(s, {k: 'move', p: {x: 0.5, y: 0.7}}); expect(s.foot).toBeCloseTo(0.5); rideInput(s, {k: 'up', p: {x: 0.5, y: 0.7}}); expect(s.foot).toBe(0) })
})

describe('the bus', () => {
  it('a thing turned keeps its cells and starts at its own corner', () => { for (const k of Object.keys(GOODS) as (keyof typeof GOODS)[]) for (let t = 0; t < 4; t++) { const c = cellsOf(k, t); expect(c.length).toBe(GOODS[k].cells.length); expect(Math.min(...c.map(p => p[0]))).toBe(0); expect(Math.min(...c.map(p => p[1]))).toBe(0) } })
  it('it falls to where there is something under it; heavy on the cake is a cake', () => { const s = bus(); s.inHand = {k: 'cake', turn: 0, x: 0, at: 0}; letGo(s); expect(s.packed[0]!.y).toBe(0); expect(rest(s, 'cooler', 0, 0)).toBe(1); expect(below(s, 'cooler', 0, 0, 1)).toHaveLength(1); s.inHand = {k: 'cooler', turn: 0, x: 0, at: 0}; letGo(s); expect(s.crunched).toBe(1) })
  it.each([1, 7, 31, 90])('all of it goes in, and the right ones get on (seed %i)', seed => { let n = 0; const s = run(bus(seed), busStep, x => { if (++n % 30 === 0) { x.assist = false; busTap(x); x.assist = false } }); expect(s.done).toBe(true); expect(s.left).toBe(0); expect(s.crunched).toBe(0); expect(s.late).toBe('on'); expect(s.on).toHaveLength(BUS.seats); expect(BUS_DEF.stars(s)).toBe(3) })
  it('the ones who came first fill it, and the promised one runs after it', () => { let n = 0; const s = run(bus(), busStep, x => { if (++n % 30) return; if (x.phase === 'load') { const b = bestSpot(x); if (b && x.inHand) { x.inHand.turn = b.turn; x.inHand.x = b.x } letGo(x) } else answer(x, true) }); expect(s.on).not.toContain('late'); expect(BUS_DEF.result(s).flags['bus:left-late']).toBe(true); expect(BUS_DEF.stars(s)).toBeLessThan(3) })
  it('six things in twenty six seconds, then the driver’s watch, and only then the door (the court, 24)', () => {
    for (const seed of [1, 7, 31, 90]) { const s = bus(seed); expect(s.queue.length + (s.inHand ? 1 : 0)).toBe(6); expect(BUS.loadS).toBe(26)
      let watched = 0; run(s, busStep, x => { if (onWatch(x)) { watched += DT; expect(x.on).toEqual([]); expect(BUS_DEF.say!(x)).toEqual({key: 'story.act3d.bus.say.driver', who: 'guard:1'}); const d = BUS_DEF.cast(x).find(c => c.who === 'guard:1')!; if (x.phaseT < 3) expect(d.pose.reachL).toBeTruthy(); expect(Math.hypot(BUS_DEF.cam(x, 0.46).look.u - d.at.u)).toBeLessThan(0.3) } }, 45)
      expect(watched).toBeGreaterThan(2); expect(s.phase).not.toBe('shut') }
  })
  it('nobody touched it: it leaves half empty when the police do', () => { const s = run(bus(), busStep, () => {}); expect(s.done).toBe(true); expect(s.on).toEqual([]); expect(BUS_DEF.stars(s)).toBe(0) })
  it('a touch turns it, a slide moves it and lets go, a flick up lets him on', () => {
    const s = bus(); busStep(s, DT); const h = s.inHand!; busInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0}); busInput(s, {k: 'up', p: {x: 0.5, y: 0.5}, t: 90}); expect(s.inHand!.turn).toBe(1); turnIt(s); expect(h.turn).toBe(2)
    busInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0}); busInput(s, {k: 'move', p: {x: 0.1, y: 0.5}, t: 50}); expect(s.inHand!.x).toBe(0); busInput(s, {k: 'up', p: {x: 0.1, y: 0.5}, t: 200}); expect(s.packed).toHaveLength(1)
    s.phase = 'door'; s.step = {who: 'paid', at: 0, go: 0, goT: 0}; busInput(s, {k: 'down', p: {x: 0.5, y: 0.7}, t: 0}); busInput(s, {k: 'move', p: {x: 0.5, y: 0.5}, t: 60}); expect(s.on).toEqual(['paid']) })
})

describe('where the story opens them', () => {
  it.each(['their-first/shoulders', 'dads-last-away/drive-him', 'the-coach/the-list'])('%s opens it on the line of whoever asks', key => { const [m, way] = key.split('/') as [string, string]; expect(wayAct(missionById(m)!, way)?.act).toBe(IN_FULL_AT[key]!.act) })
})
