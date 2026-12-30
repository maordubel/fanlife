/**
 * LIFE · Kypseli — A MAN AND HIS DOG (owner, 30.12.2026): Yosef walks Shahor, a black labrador, the same round every day: from the
 * square up between the houses and back down to it. Whoever comes up to them is waited for; the dog sits, and may be stroked.
 * The first time he gives the hand his old ball, and nobody says beforehand that he will. Pure: the picture is look/stroll.ts.
 */
import {laneAt, lane, type Lane} from '@/lib/life/rush/level'
import type {HoodSave} from '../save'

type V = {x: number; z: number}
/** the round on the quarter's own pavements (its file's metres), closed: found on the open ground, the road only where he crosses it */
const ROUND: readonly (readonly [number, number])[] = [
  [-46, -1468], [-52, -1492.5], [-55, -1497.5], [-58.5, -1502.5], [-61.5, -1506.5], [-74, -1553], [-58.5, -1557], [-52, -1564.5], [-46.5, -1602.5], [-60.5, -1614.5], [-57.5, -1631.5], [-55.5, -1645.5], [-53.5, -1657],
  [-61.5, -1665], [-61, -1667.5], [-59.5, -1675.5], [-57.5, -1686], [-48, -1731], [-47, -1736.5], [-33, -1742.5], [-27.5, -1743], [-26, -1742], [10.5, -1737], [46.5, -1728.5], [54.5, -1717], [69.5, -1708.5], [83, -1703], [84, -1701.5],
  [62, -1657], [58.5, -1654.5], [50.5, -1658.5], [41, -1662], [39, -1659.5], [37, -1650.5], [27.5, -1644], [13, -1585], [10.5, -1574.5], [10.5, -1569], [7, -1563], [0.5, -1538], [-1, -1533], [-3.5, -1525.5], [-3.5, -1524], [2.5, -1519], [-5, -1491.5], [-44, -1464.5]]
export const STROLL = {who: 'yosef', dog: 'shahor', in: 'kypseli', pace: 1.12, /** the dog walks this far before him, and this far to the side */ ahead: 1.25, side: 0.34, sees: 6.5, waits: 4.2, touch: 2.3, stroke: 2.6, /** how long he stands for somebody who only stands there */ patience: 14, sniffs: 46} as const
export const BALL = 'shahor-ball'
let WAY: Lane | null = null
export const strollWay = (): Lane => WAY ??= lane([...ROUND, ROUND[0]!])
const round = () => { const c = strollWay().cum; return c[c.length - 1]! }
const wrap = (s: number) => { const L = round(); return ((s % L) + L) % L }
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k)

export type Walking = V & {face: number; v: number}
export type Stroll = {
  /** metres along the round */ s: number; mode: 'walk' | 'sniff' | 'wait'; /** seconds in this mode */ t: number; /** the next lamp post */ nose: number
  /** seconds of a stroke; under nought: nobody's hand is on him */ pet: number; strokes: number; /** he has waited for this one long enough */ bored: boolean
  man: Walking; dog: Walking}
const place = (s: number): {man: V & {face: number}; dog: V & {face: number}} => {
  const L = strollWay(), at = (u: number) => laneAt(L, wrap(u)), p = at(s), q = at(s + 0.5), d = at(s + STROLL.ahead), e = at(s + STROLL.ahead + 0.5)
  const f = Math.atan2(q.x - p.x, q.z - p.z), g = Math.atan2(e.x - d.x, e.z - d.z)
  return {man: {x: p.x, z: p.z, face: f}, dog: {x: d.x + Math.cos(g) * STROLL.side, z: d.z - Math.sin(g) * STROLL.side, face: g}}
}
/** `from` 0..1: where on the round they are when he comes up to the street */
export function startStroll(from = 0): Stroll { const s = from * round(), p = place(s); return {s, mode: 'walk', t: 0, nose: s + 18, pet: -1, strokes: 0, bored: false, man: {...p.man, v: 0}, dog: {...p.dog, v: 0}} }

/** one step of the two of them. `busy`: a car is about to pass where they would put their feet */
export function stepStroll(o: Stroll, him: V, dt: number, busy: (p: V) => boolean = () => false): void {
  const near = Math.hypot(him.x - o.dog.x, him.z - o.dog.z), was = o.mode
  if (o.pet >= 0) { o.pet += dt; if (o.pet > STROLL.stroke) { o.pet = -1; o.t = 0 } }
  if (near > STROLL.sees + 2) o.bored = false
  if (o.mode === 'wait') { if (o.pet < 0 && (near > STROLL.sees || o.t > STROLL.patience)) { o.bored = near <= STROLL.sees; o.mode = 'walk' } }
  else if (near < STROLL.waits && !o.bored) o.mode = 'wait'
  else if (o.mode === 'sniff') { if (o.t > 3.6) { o.mode = 'walk'; o.nose = o.s + STROLL.sniffs } }
  else if (o.s > o.nose) o.mode = 'sniff'
  o.t = o.mode === was ? o.t + dt : 0
  const next = place(o.s + 0.9), go = o.mode === 'walk' && !busy(next.man) && !busy(next.dog) ? STROLL.pace : 0
  o.man.v += (go - o.man.v) * Math.min(1, dt * 5); if (o.man.v < 0.02) o.man.v = 0
  const d = o.man.v * dt; o.s += d; const L = round(); if (o.s >= L) { o.s -= L; o.nose -= L }
  const p = place(o.s), to = (q: V) => Math.atan2(him.x - q.x, him.z - q.z), meet = o.mode === 'wait'
  const step = (w: Walking, q: V & {face: number}, face: number, k: number) => { const m = Math.hypot(q.x - w.x, q.z - w.z); w.v = dt > 0 ? m / dt : 0; w.x = q.x; w.z = q.z; w.face = turn(w.face, face, dt * k) }
  step(o.man, p.man, meet ? to(p.man) : p.man.face, 5); const c = Math.min(1, dt * 5), dog = {x: o.dog.x + (p.dog.x - o.dog.x) * c, z: o.dog.z + (p.dog.z - o.dog.z) * c, face: p.dog.face}; step(o.dog, dog, meet ? to(p.dog) : p.dog.face, meet ? 3.4 : 6)
}
/** he may put a hand on him from where he stands */
export const canStroke = (o: Stroll, him: V): boolean => o.mode === 'wait' && o.pet < 0 && Math.hypot(him.x - o.dog.x, him.z - o.dog.z) < STROLL.touch
/** where he goes down to the dog: an arm's length before him, on the side he came from */
export function besideDog(o: Stroll, him: V): V { const d = Math.hypot(him.x - o.dog.x, him.z - o.dog.z) || 1, r = 0.86; return {x: o.dog.x + (him.x - o.dog.x) / d * r, z: o.dog.z + (him.z - o.dog.z) / d * r} }
export function stroke(o: Stroll): void { o.pet = 0; o.t = 0; o.strokes++ }

/** the first stroke of a life: the ball goes into the Box, and the street knows who stopped for the dog. Null: he has it, or there is no life to keep it in */
export function giveBall(s: HoodSave | null): HoodSave | null {
  const st = s?.story?.state; if (!s?.story || !st || st.keeps.includes(BALL)) return null
  return {...s, story: {...s.story, state: {...st, rep: st.rep + 2, keeps: [...st.keeps, BALL]}}}
}
