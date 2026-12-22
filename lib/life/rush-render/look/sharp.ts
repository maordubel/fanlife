/**
 * LIFE · how sharp a phone draws the real streets (owner, 22.12.2026: the graphics level is very low and not approved).
 * In Tel Aviv and Athens a phone was held to one drawn pixel per CSS pixel: about a ninth of an iPhone's screen, stretched
 * over the rest. Every model and texture was smeared by it, whatever its own quality.
 * Now a phone starts at about 1.4, climbs to 1.7 when its frames are fast, and steps down as far as before when they are not.
 * It judges by half a second of frames without its longest, twice over above one pixel per pixel, so one long frame (a load, a compile, a tab coming back)
 * decides nothing, and a steady drop of every eighth frame does.
 * A step that proved too slow is left alone for a while, longer each time, so the picture does not keep pumping between two of them.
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
/** near 60 frames a second is a must above one pixel per pixel; from there down the old line stands */
const SLOW_SHARP_MS = 18, SLOW_MS = 24
/** how long a step that failed is left alone: sharper than one pixel per pixel a minute, softer a moment; both longer each time */
const REST_MS = 60_000, REST_SOFT_MS = 3_000, REST_SOFT_MAX_MS = 15_000
/** a sharper step that fails this soon after it was taken failed by itself, not by a heavier scene */
const TRY_MS = 3_000
/** a step held this long is trusted again */
const TRUST_MS = 120_000

/**
 * Which step of the ladder to draw at. `step` takes the time between two frames and returns the step to use. Pure: it keeps
 * its own clock from the times it is given.
 */
export function sharpGovernor(l: SharpLadder, hurtNow: () => boolean = gpuHurt) {
  const last = l.scales.length - 1, dpr = (i: number) => l.scales[i]! * l.max
  const base = Math.max(0, l.scales.findIndex((_, i) => dpr(i) <= 1.01))
  const spare = Math.max(0, l.scales.findIndex((_, i) => dpr(i) <= LOW_MEMORY_DPR + 0.01))
  const until = l.scales.map(() => 0), fails = l.scales.map(() => 0)
  let at = l.start, clock = 0, since = 0, win: number[] = [], stalls = 0, fast = 0, slow = 0, baseMs = 0
  // it is not the pixels that cost: until when he stays at one pixel per pixel, at what frame time, and how often it was so
  let heldUntil = 0, heldMs = 0, helds = 0
  let climbed = false
  const move = (to: number) => { climbed = to < at; at = to; since = clock; win = []; fast = 0; slow = 0 }
  const down = (n: number, ms: number) => {
    if (at <= base) baseMs = ms
    const to = Math.min(at + n, last)
    // the step that failed is left alone for a while; the ones he jumped over were not tried, so only for a moment
    for (let i = at; i < to; i++) {
      if (i > at) { until[i] = Math.max(until[i]!, clock + REST_SOFT_MS); continue }
      const k = 2 ** Math.min(fails[i]!++, 4)
      until[i] = clock + (i < base ? REST_MS * k : Math.min(REST_SOFT_MS * k, REST_SOFT_MAX_MS))
    }
    move(to)
  }
  /** a heavy scene goes straight back to one pixel per pixel; a step only just tried, to the one that held */
  const tooSharp = (ms: number) => down(climbed && clock - since < TRY_MS ? 1 : Math.max(1, base - at), ms)
  return {
    get at() { return at },
    step(ms: number): number {
      if (hurtNow() && at < spare) move(spare)
      if (ms <= 0) { stalls = 0; return at }
      clock += ms
      if (ms >= STALL_MS) { if (++stalls >= 3 && at < last) { down(2, ms); stalls = 0 } return at }
      stalls = 0
      win.push(ms)
      // far too slow is seen in a sixth of a window
      if (win.length === 5 && Math.min(...win) > 55 && at < last) { down(3, ms); return at }
      // a window counts frames, so a slowed phone fills it slowly: above one pixel per pixel half a second is enough to know
      const sum = win.reduce((a, b) => a + b, 0)
      if (win.length < WINDOW && dpr(at) > 1.01 && win.length >= 10 && sum > 500) {
        const quick = [...win].sort((a, b) => a - b).slice(0, -2)
        const m = quick.reduce((a, b) => a + b, 0) / quick.length
        if (m > SLOW_MS) { tooSharp(m); return at }
      }
      if (win.length < WINDOW) return at
      const mean = win.sort((a, b) => a - b).slice(0, WINDOW - 1).reduce((a, b) => a + b, 0) / (WINDOW - 1)
      win = []
      if (mean <= FAST_MS) {
        heldUntil = 0; slow = 0
        if (clock - since > TRUST_MS) { fails[at] = 0; helds = 0 }
        const up = at - 1
        if (++fast >= 3 && up >= 0 && clock >= until[up]! && !(hurtNow() && up < spare)) move(up)
        return at
      }
      fast = 0
      const above = dpr(at) > 1.01
      if (mean <= (above ? SLOW_SHARP_MS : SLOW_MS)) { slow = 0; return at }
      // the gate, a full stand: at once; a mildly slow window is asked twice
      if (above && mean > SLOW_MS) { tooSharp(mean); return at }
      if (above && ++slow < 2) return at
      if (at === base && clock < heldUntil && mean <= heldMs * 1.15) return at
      if (at < last) down(1, mean)
      // softer all the way and not faster: it is not the pixels that cost (a phone in Low Power Mode is held to 30 frames
      // whatever it draws), so it goes back to one pixel per pixel and stays there, longer each time
      else if (at > base && baseMs > 0 && mean > baseMs * 0.92) { heldMs = mean; heldUntil = clock + REST_MS * 4 * 2 ** Math.min(helds++, 3); move(base) }
      return at
    },
  }
}
