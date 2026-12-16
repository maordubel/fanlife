/**
 * LIFE · the hood — THE LIGHTS. Pure: one controller per junction, two phases that never show green together. The cycle
 * (seconds) follows the map builder's defaults: 1 red-with-amber, 12 green, 3 amber, 2 all-red, for each phase in turn.
 * Junctions start out of step with each other (a green wave is not promised), seeded by the junction's number.
 */
export type Lamp = 'red' | 'red-amber' | 'green' | 'amber'
export const CYCLE = {redAmber: 1, green: 12, amber: 3, allRed: 2} as const
const PHASE = CYCLE.redAmber + CYCLE.green + CYCLE.amber + CYCLE.allRed
export const CYCLE_S = PHASE * 2

/** what phase `phase` of junction `j` shows at time `t` */
export function lampAt(j: number, phase: 1 | 2, t: number): Lamp {
  const u = (((t + j * 5.5) % CYCLE_S) + CYCLE_S) % CYCLE_S, mine = phase === 1 ? u : (u + PHASE) % CYCLE_S
  if (mine < CYCLE.redAmber) return 'red-amber'
  if (mine < CYCLE.redAmber + CYCLE.green) return 'green'
  if (mine < CYCLE.redAmber + CYCLE.green + CYCLE.amber) return 'amber'
  return 'red'
}
/** may he cross the stop line now (amber: only if he could not stop, which the rules judge by speed) */
export const mayGo = (l: Lamp): boolean => l === 'green'
