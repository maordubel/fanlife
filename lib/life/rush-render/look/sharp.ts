/**
 * LIFE · how sharp a phone draws the real streets (owner, 22.12.2026: the graphics level is very low and not approved).
 * In Tel Aviv and Athens a phone was held to one drawn pixel per CSS pixel: about a ninth of an iPhone's screen, stretched
 * over the rest. Every model and texture was smeared by it, whatever its own quality.
 * Now a phone starts at about 1.4, climbs to 2 when its frames are fast, and steps down as far as before when they are not.
 * A step that proved too slow is not tried again in the same scene, so the picture does not pump between two sharpnesses.
 */
export const PHONE_CITY_DPR = 2
/** a device that says it has little memory (Android says; an iPhone does not) keeps smaller frames */
export const LOW_MEMORY_DPR = 1.25
/** drawn pixels per CSS pixel, sharpest first; the last one is where the old ladder ended */
export const PHONE_CITY_STEPS = [2, 1.7, 1.4, 1.15, 1, 0.85, 0.72, 0.6, 0.5] as const
/** above one pixel per pixel, sharpness is a gift: it goes at the first sign of a slow frame (50 fps), not at 42 */
export const SHARP_SLOW_MS = 20

export type SharpLadder = {max: number; scales: readonly number[]; start: number}

export function phoneCityLadder(devicePixelRatio: number, deviceMemory?: number): SharpLadder {
  const max = Math.min(devicePixelRatio || 1, deviceMemory !== undefined && deviceMemory <= 3 ? LOW_MEMORY_DPR : PHONE_CITY_DPR)
  const abs = [max, ...PHONE_CITY_STEPS.filter(s => s < max - 0.01)]
  const at = abs.findIndex(s => s <= 1.4)
  return {max, scales: abs.map(s => s / max), start: at < 0 ? 0 : at}
}
