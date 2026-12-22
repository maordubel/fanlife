/**
 * LIFE · the crowd closing round him at the gate (hood/press.ts; rule life-dads-hand). Nobody new is drawn: people the
 * street's crowd already has come up from behind the lens, walk with him, stand closer as the crowd pushes, and walk on
 * ahead when it clears. Pure but for the numbers it is handed.
 */
export const GATHER = {n: 22, /** of them, how many may be whole people (the rest are the far body) */ near: 8, from: -8, catchUp: 3.1, ahead: 24, wide: 1.55} as const
/** where each one walks: metres ahead of him, metres to the side. The middle of the road ahead is left to backs, never to his face */
const ROWS: readonly (readonly [number, number])[] = [
  [2.1, 1.5], [2.3, -1.55], [3.5, 0.35], [3.8, 1.75], [3.7, -1.5], [5.2, -0.5], [5.4, 1.2], [5.3, -2.1],
  [0.5, 1.75], [0.3, -1.8], [6.9, 0.3], [7.1, 1.9], [7, -1.5], [2.2, 2.9], [2.5, -3], [4.4, 3], [4.6, -3.1], [8.6, 1], [8.8, -0.9], [0.8, 3.1], [0.9, -3.2], [9.2, 2.6]]
export type Walker = {a: number; b: number; v: number; on: boolean}
export const gatherStart = (): Walker[] => ROWS.map(([, b], i) => ({a: GATHER.from - (i * 1.37) % 6, b: b * 1.6, v: 0, on: false}))
/** one step of one of them. `k`: how close the crowd stands (0: it is leaving); `gone`: Dad is ahead with his arm up, so the middle opens */
export function gatherStep(w: Walker, i: number, dt: number, o: {k: number; gone: boolean; leaving: boolean; speed: number}): Walker {
  const [a0, b0] = ROWS[i]!
  if (o.leaving) { const a = w.a + (1.5 - o.speed + 1.2) * dt; return a > GATHER.ahead || (a < GATHER.from && w.a < 0) ? {...w, a, on: false} : {...w, a, v: 2.6} }
  const open = o.gone && Math.abs(b0) < 1.3 ? (b0 < 0 ? -1.5 : 1.5) : b0
  const ta = a0 * (1.12 - 0.2 * o.k), tb = open * (GATHER.wide - (GATHER.wide - 1) * o.k)
  const da = Math.max(-GATHER.catchUp, Math.min(GATHER.catchUp, (ta - w.a) * 1.6))
  return {a: w.a + da * dt, b: w.b + (tb - w.b) * Math.min(1, dt * 1.8), v: Math.max(0, o.speed + da), on: true}
}
