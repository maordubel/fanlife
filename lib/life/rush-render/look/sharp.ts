/**
 * LIFE · how sharp a phone draws the real streets (owner, 22.12.2026: the graphics level is very low and not approved).
 * In Tel Aviv and Athens a phone was held to one drawn pixel per CSS pixel: about a ninth of an iPhone's screen, stretched
 * over the rest. Every model and texture was smeared by it, whatever its own quality.
 * Now a phone starts at about 1.4, climbs to 1.7 when its frames are fast, and steps down as far as before when they are not.
 * It judges by the middle frame of half a second, so one long frame (a load, a compile, a tab coming back) decides nothing.
 * A step that proved too slow is left alone for a while, longer each time, so the picture never pumps between two of them.
 */
/** the sharpest a phone goes: about 34 MB of buffers on a 390x844 screen, against 12 before. 2 would be 47: not before a
 *  real iPhone has been measured */
export const PHONE_CITY_DPR = 1.7
/** a device with little memory (Android says; an iPhone does not), and any device whose picture was already lost once */
export const LOW_MEMORY_DPR = 1.25
/** drawn pixels per CSS pixel, sharpest first; the last one is where the old ladder ended */
export const PHONE_CITY_STEPS = [1.7, 1.4, 1.15, 1, 0.85, 0.72, 0.6, 0.5] as const

export type SharpLadder = {max: number; scales: readonly number[]; start: number}

let hurt = false
/** the phone lost its picture, or could not build the high one: from now on it draws no sharper than a small memory may */
export const noteGpuHurt = () => { hurt = true }
export const gpuHurt = () => hurt

export function phoneCityLadder(devicePixelRatio: number, deviceMemory?: number, spared = false): SharpLadder {
  const max = Math.min(devicePixelRatio || 1, spared || (deviceMemory !== undefined && deviceMemory <= 3) ? LOW_MEMORY_DPR : PHONE_CITY_DPR)
  const abs = [max, ...PHONE_CITY_STEPS.filter(s => s < max - 0.01)]
  const at = abs.findIndex(s => s <= 1.4)
  return {max, scales: abs.map(s => s / max), start: at < 0 ? 0 : at}
}

/** frames judged together */
const WINDOW = 30
/** a frame this long is a stall, not the device's speed, unless it keeps coming (the host hands over 250 at most) */
const STALL_MS = 240
const FAST_MS = 17.5
/** over 50 frames a second is a must above one pixel per pixel; below it the old line stands */
const SLOW_SHARP_MS = 20, SLOW_MS = 24
const REST_MS = 60_000

/**
 * Which step of the ladder to draw at. `step` takes the time between two frames and returns the step to use. Pure: it keeps
 * its own clock from the times it is given.
 */
export function sharpGovernor(l: SharpLadder, hurtNow: () => boolean = gpuHurt) {
  const last = l.scales.length - 1, dpr = (i: number) => l.scales[i]! * l.max
  const base = Math.max(0, l.scales.findIndex((_, i) => dpr(i) <= 1.01))
  const spare = Math.max(0, l.scales.findIndex((_, i) => dpr(i) <= LOW_MEMORY_DPR + 0.01))
  const until = l.scales.map(() => 0), fails = l.scales.map(() => 0)
  let at = l.start, clock = 0, win: number[] = [], stalls = 0, fast = 0, baseMs = 0, settled = 0
  const down = (n: number) => {
    // every step from here up to the one he came from is left alone for a while
    const to = Math.min(at + n, last)
    for (let i = at; i < to; i++) { until[i] = clock + REST_MS * 2 ** Math.min(fails[i]!, 4); fails[i]!++ }
    at = to; win = []; fast = 0
  }
  return {
    get at() { return at },
    step(ms: number): number {
      if (hurtNow() && at < spare) { at = spare; win = [] }
      if (ms <= 0) { stalls = 0; return at }
      clock += ms
      if (ms >= STALL_MS) { if (++stalls >= 3 && at < last) { down(2); stalls = 0 } return at }
      stalls = 0
      win.push(ms)
      // far too slow is seen in a sixth of a window
      if (win.length === 5 && Math.min(...win) > 55 && at < last) { down(3); return at }
      if (win.length < WINDOW) return at
      const mid = win.sort((a, b) => a - b)[WINDOW >> 1]!
      win = []
      if (at <= base) baseMs = mid
      if (mid > (dpr(at) > 1.01 ? SLOW_SHARP_MS : SLOW_MS)) {
        fast = 0
        if (clock < settled && mid <= baseMs * 1.2) return at
        if (at < last) down(1)
        // softer all the way and not faster: it is not the pixels that cost (a phone in Low Power Mode is held to 30 frames
        // whatever it draws), so it goes back to one pixel per pixel and stays there a while
        else if (at > base && baseMs > 0 && mid > baseMs * 0.92) { at = base; settled = clock + REST_MS * 4 }
        return at
      }
      if (mid <= FAST_MS) {
        const up = at - 1
        if (++fast >= 3 && up >= 0 && clock >= until[up]! && !(hurtNow() && up < spare)) { at = up; fast = 0 }
      } else fast = 0
      return at
    },
  }
}
