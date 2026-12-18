/**
 * LIFE · the hood — THE RULES OF THE ROAD, and the examiner. Pure. A drive starts with 1000 (the map builder's Clean
 * Drive): crossing a stop line on red, a close pass to someone walking or a car, the wrong side of the road, speeding
 * and a kerb each cost; damage ends the drive. Dad is gentler than the examiner (a lesson only counts, it never fails);
 * the test fails on any one serious fault or under 700.
 */
import {kmh, type CarState} from './car'
import {laneAt, type Roads} from './roads'
import {lampAt} from './signals'

export type Fault = 'red-light' | 'close-pass' | 'wrong-side' | 'speeding' | 'kerb' | 'damage'
export const COST: Readonly<Record<Fault, number>> = {'red-light': 250, 'close-pass': 100, 'wrong-side': 150, speeding: 50, kerb: 40, damage: 1000}
/** a serious fault fails a test whatever the score */
export const SERIOUS: ReadonlySet<Fault> = new Set(['red-light', 'wrong-side', 'damage'])
export const PASS_SCORE = 700, CLOSE = 1.6

export type Drive = {t: number; score: number; faults: Fault[]; /** stop lines already judged (`junction:phase:dir`) and who was already passed close */ seen: string[]; over: boolean; lastTouches: number}
export const startDrive = (): Drive => ({t: 0, score: 1000, faults: [], seen: [], over: false, lastTouches: 0})

const add = (d: Drive, f: Fault, key: string | null): Drive => {
  if (key && d.seen.includes(key)) return d
  const score = Math.max(0, d.score - COST[f])
  return {...d, score, faults: [...d.faults, f], seen: key ? [...d.seen, key] : d.seen, over: d.over || f === 'damage'}
}

/** judge one step: `before` → `after`, with the people and cars near him at time d.t */
export function judge(d0: Drive, before: CarState, after: CarState, dt: number, roads: Roads, others: readonly {id: string; x: number; z: number}[]): Drive {
  let d: Drive = {...d0, t: d0.t + dt}
  if (after.damaged && !before.damaged) d = add(d, 'damage', 'damage')
  if (after.touches > d.lastTouches) { d = add({...d, lastTouches: after.touches}, 'kerb', null) }
  // a stop line crossed in this step, on its own lane, moving its own way
  for (const j of roads.junctions) for (const s of j.stops) {
    const road = roads.roads.find(r => r.id === s.road)!
    const a0 = road.axis === 'z' ? before.z : before.x, a1 = road.axis === 'z' ? after.z : after.x, line = road.axis === 'z' ? s.z : s.x
    const across = road.axis === 'z' ? after.x : after.z, laneCentre = road.axis === 'z' ? s.x : s.z
    if (Math.abs(across - laneCentre) > road.half / 2 + 0.4) continue
    const crossed = s.dir === 1 ? a0 < line && a1 >= line : a0 > line && a1 <= line
    if (crossed && lampAt(j.id, s.phase, d.t) === 'red') d = add(d, 'red-light', `${j.id}:${s.phase}:${s.dir}:${Math.floor(d.t / 30)}`)
  }
  const here = laneAt(roads, after.x, after.z, after.heading)
  if (here.wrongWay && Math.abs(after.v) > 2) d = add(d, 'wrong-side', `wrong:${Math.floor(d.t / 10)}`)
  const limit = here.lane ? roads.roads.find(r => r.id === here.lane!.road)!.limit : 30
  if (kmh(after.v) > limit + 5) d = add(d, 'speeding', `speed:${Math.floor(d.t / 10)}`)
  for (const o of others) if (Math.hypot(o.x - after.x, o.z - after.z) < CLOSE && Math.abs(after.v) > 1.5) d = add(d, 'close-pass', `close:${o.id}`)
  return d
}

export type Verdict = {passed: boolean; score: number; serious: Fault[]}
export const verdict = (d: Drive): Verdict => { const serious = d.faults.filter(f => SERIOUS.has(f)); return {passed: !serious.length && d.score >= PASS_SCORE, score: d.score, serious} }
