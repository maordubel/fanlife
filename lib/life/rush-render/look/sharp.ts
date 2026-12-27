/**
 * LIFE · how sharp a phone draws the real streets (owner, 22.12.2026: the graphics level is very low and not approved;
 * 23.12.2026: "it does not look like the pictures you send").
 *
 * The phone's own report of 23.12.2026 said why: 0.5 drawn pixels per CSS pixel, a thirty-sixth of its screen, at 17 frames a
 * second. It was in Low Power Mode, which holds every page to 30 frames whatever it draws; the ladder asked for 60, read
 * the 33 ms as "too many pixels" and gave its sharpness up to the last step, and no frame came faster for it.
 *
 * So sharpness comes first now, and 30 frames a second is a good street:
 *  · it starts at 1.7, its sharpest: 2 has not been measured on a real iPhone, and a page that asks for too much is closed;
 *  · it gives a step up only when frames run under about 25 a second;
 *  · and only if that HELPS: a softer picture that is no faster was never the cost, so the sharp one comes back and stays.
 *  · It never goes under one drawn pixel per CSS pixel. (What else may be shed is stage.ts's: shadows, the mirror.)
 */
/** the sharpest a phone goes (look/phonePost.ts says what that weighs); 2 only after the owner's phone has said how 1.7 ran */
export const PHONE_CITY_DPR = 1.7
/** where a phone opens */
export const PHONE_OPEN_DPR = 1.7
/** a device with little memory (Android says; an iPhone does not), and any device whose picture was already lost once */
export const LOW_MEMORY_DPR = 1.25
/** drawn pixels per CSS pixel, sharpest first */
export const PHONE_CITY_STEPS = [1.7, 1.4, 1.2, 1] as const
/** a computer draws four times a phone's picture, and mostly at one drawn pixel per CSS pixel: it may go a little under it */
export const DESK_CITY_STEPS = [1.25, 1, 0.85, 0.7] as const, SOFT_CITY_STEPS = [0.7, 0.5] as const

export type SharpLadder = {max: number; scales: readonly number[]; start: number}

let hurt = false
/** the phone lost its picture, or could not build the high one: from now on it draws no sharper than a small memory may */
export const noteGpuHurt = () => { hurt = true }
export const gpuHurt = () => hurt
/** he chose the full picture by hand: a new try, on this page too and not only at the next opening */
export const forgetGpuHurt = () => { hurt = false }

export function phoneCityLadder(devicePixelRatio: number, deviceMemory?: number, spared = false): SharpLadder {
  const max = Math.min(devicePixelRatio || 1, spared || (deviceMemory !== undefined && deviceMemory <= 3) ? LOW_MEMORY_DPR : PHONE_CITY_DPR)
  const abs = [max, ...PHONE_CITY_STEPS.filter(s => s < max - 0.01)]
  const at = abs.findIndex(s => s <= PHONE_OPEN_DPR)
  return {max, scales: abs.map(s => s / max), start: at < 0 ? 0 : at}
}

/** a computer's ladder on the light street: from 1.25 at most, and a processor that draws with no card opens low */
export function deskCityLadder(devicePixelRatio: number, soft = false): SharpLadder {
  const steps: readonly number[] = soft ? SOFT_CITY_STEPS : DESK_CITY_STEPS, max = Math.min(devicePixelRatio || 1, steps[0]!)
  return {max, scales: [max, ...steps.filter(s => s < max - 0.01)].map(s => s / max), start: 0}
}

/** frames judged together */
const WINDOW = 30
/** a frame this long is a stall, not the device's speed, unless it keeps coming (the host hands over 250 at most) */
const STALL_MS = 240
/** 30 frames a second with a little to spare; over SLOW the picture is asked for less */
export const GOOD_MS = 35.5, SLOW_MS = 40
/** a softer picture must be this much faster to be worth it */
const HELPS = 0.88
/** a sharper step is tried after this long at a good speed; one that failed is left alone, twice as long each time */
const CALM_MS = 4_000, REST_MS = 60_000
/** softer did not help: the sharp picture stays this long before it is asked again, twice as long each time */
const HOLD_MS = 120_000

/**
 * Which step of the ladder to draw at. `step` takes the time between two frames and returns the step to use. Pure: it keeps
 * its own clock from the times it is given.
 */
export function sharpGovernor(l: SharpLadder, hurtNow: () => boolean = gpuHurt) {
  const last = l.scales.length - 1
  const spare = Math.max(0, l.scales.findIndex(s => s * l.max <= LOW_MEMORY_DPR + 0.01))
  const until = l.scales.map(() => 0), fails = l.scales.map(() => 0)
  let at = l.start, clock = 0, win: number[] = [], stalls = 0, good = 0, slow = 0
  // a step down under way: from which step, and how long its frames were
  let from = -1, fromMs = 0, holdUntil = 0, holds = 0, climbed = false
  const move = (to: number) => { at = to; win = []; good = 0; slow = 0 }
  return {
    get at() { return at },
    step(ms: number): number {
      if (hurtNow() && at < spare) { from = -1; move(spare) }
      if (ms <= 0) { stalls = 0; return at }
      clock += ms
      // loading, a compile, a tab coming back: no word on the pixels. One that keeps coming is a window of its own
      if (ms >= STALL_MS && ++stalls < 4) return at
      if (ms < STALL_MS) stalls = 0
      win.push(ms)
      const sum = win.reduce((a, b) => a + b, 0)
      if (win.length < WINDOW && !(win.length >= 10 && sum > 900)) return at
      const mean = win.sort((a, b) => a - b).slice(0, -Math.max(1, Math.round(win.length / 15))).reduce((a, b) => a + b, 0) / (win.length - Math.max(1, Math.round(win.length / 15)))
      win = []
      // did the last step down buy anything? No: it was not the pixels, and the sharp picture is his again
      if (from >= 0) {
        const helped = mean < fromMs * HELPS, was = from
        if (helped) from = -1
        else if (at === last || at - from >= 2) { from = -1; holdUntil = clock + HOLD_MS * 2 ** Math.min(holds++, 4); move(hurtNow() ? Math.max(was, spare) : was); return at }
      }
      if (mean > SLOW_MS) {
        good = 0
        if (climbed) { climbed = false; until[at] = clock + REST_MS * 2 ** Math.min(fails[at]!++, 5); move(Math.min(at + 1, last)); return at }
        // one slow window is a door or a corner; two are the street
        if (++slow < 2 || at === last || clock < holdUntil) return at
        if (from < 0) { from = at; fromMs = mean }
        until[at] = clock + REST_MS * 2 ** Math.min(fails[at]!++, 5)
        move(at + 1); slow = 1
        return at
      }
      slow = 0
      if (mean > GOOD_MS) { good = 0; return at }
      good += sum
      if (good > CALM_MS * 2) climbed = false
      const up = at - 1
      if (from < 0 && good >= CALM_MS && up >= 0 && clock >= until[up]! && !(hurtNow() && up < spare)) { move(up); climbed = true }
      return at
    },
  }
}
