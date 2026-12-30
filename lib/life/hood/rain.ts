/**
 * LIFE · the hood: THE RAIN THE STORY SPEAKS OF (rule life-rain-is-seen, 30.12.2026). "Rain, then a bang right over the building" was
 * said over a blue sky (played, age 7). A scene whose words are the rain has it: the sky closes, the road is wet, the drops
 * fall between him and the houses, and where the words say so it lightens once. Data and arithmetic only; the picture is
 * look/rain.ts and the light is `rainLight` in daylight.ts.
 */
import {wrapDay} from './daylight'

/** the scenes that happen in the rain, and whether it lightens as it comes */
export const RAINS: Readonly<Record<string, {storm?: true}>> = {
  'hta-the-roof': {storm: true}, 'pao-the-roof': {storm: true}, 'scout-bad-day': {}, 'kit-dry-top': {}, 'wet-socks': {}, 'stp-ink-runs': {},
  'home-two-keys': {}, 'r-comm-s1': {},
}
/** it is raining from a while before the scene's own hour until a while after it (minutes): it never starts with the word */
export const RAIN_ROUND = 75
/** what falls now: the scene he is in, or the one that is next once its hour has come */
export function rainOf(o: {plan: string | null; next: {id: string; hour: number} | null; clock: number}): {id: string; storm: boolean} | null {
  const mine = o.plan?.split('/')[0] ?? null
  if (mine) return RAINS[mine] ? {id: mine, storm: !!RAINS[mine]!.storm} : null
  const n = o.next, r = n ? RAINS[n.id] : undefined
  if (!n || !r) return null
  const off = Math.abs(wrapDay(o.clock - n.hour + 720) - 720)
  return off <= RAIN_ROUND ? {id: n.id, storm: !!r.storm} : null
}
