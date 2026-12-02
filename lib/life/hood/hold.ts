/**
 * LIFE · the hood — THE HOLD (owner round, 30.11.2026; the audit's R5 and R11: the sheet that goes up over the end, the
 * little one on his shoulders). Pure.
 *
 * A steady hand, one button: press and hold and it is pulled one way, let go and it eases back the other, and the
 * wind (the crowd, the weight) leans on it all the time. The wind is two slow waves, the same every time, so it can be
 * read. Keep it inside the band for `need` seconds in all and it is up. Let it run out to either side and a corner
 * drops: it comes back half way and he goes on. Three drops and it stays where it got to.
 *
 * There is no clock and nothing is lost: no drop is clean, a drop is "crooked" (a partial: a flag the photograph keeps),
 * never a mark against him.
 */
export const HOLD = {drift: 0.55, gust: 0.9, band: 0.35, need: 6, pull: 0.9, maxDrops: 3} as const
export type Hold = {
  /** seconds held */
  t: number
  /** where it is, −1 … 1 (0 is level), and whether his thumb is down */
  x: number; down: boolean
  /** seconds it has been level, in all */
  inBand: number
  drops: number
  over: boolean
}
export type HoldEvent = {k: 'drop'; n: number; side: -1 | 1} | {k: 'done'; drops: number; up: boolean}

export const holdStart = (): Hold => ({t: 0, x: 0, down: false, inBand: 0, drops: 0, over: false})
/** the wind at time t, −1 … 1 */
export const holdGust = (t: number): number => (Math.sin(t * 1.7) + Math.sin(t * 2.9)) / 2
/** thumb down or up */
export const holdSet = (h: Hold, down: boolean): Hold => h.over || h.down === down ? h : {...h, down}
/** how level it has been, 0 … 1 (the HUD's bar) */
export const holdProgress = (h: Hold): number => Math.min(1, h.inBand / HOLD.need)
export const holdClean = (h: Hold): boolean => h.drops === 0

export function holdStep(h: Hold, dt: number): {h: Hold; ev: HoldEvent[]} {
  const ev: HoldEvent[] = []; if (h.over) return {h, ev}
  const t = h.t + dt
  let x = h.x + (holdGust(t) * HOLD.gust + (h.down ? -HOLD.pull : HOLD.drift)) * dt
  let inBand = h.inBand, drops = h.drops, over: boolean = h.over
  if (Math.abs(x) > 1) {
    const side = x > 0 ? 1 : -1
    drops++; x = 0.5 * side; ev.push({k: 'drop', n: drops, side})
    if (drops >= HOLD.maxDrops) { over = true; ev.push({k: 'done', drops, up: false}) }
  } else if (Math.abs(x) <= HOLD.band) {
    inBand += dt
    if (inBand >= HOLD.need) { over = true; ev.push({k: 'done', drops, up: true}) }
  }
  return {h: {...h, t, x, inBand, drops, over}, ev}
}
