/**
 * LIFE · the hood — the sounds that carry the story, as words (GOLD 11 U10 "captions, visual sound cues"; 26 P1 Audio
 * "visual equivalent"). A sound that only confirms a press (a click, a stamp) is already seen and gets none; a sound
 * that tells him something he cannot see (the crowd beyond the wall, a whistle, the radio) gets a short bracketed line,
 * whether the sound is on or off; the town's background only while it is off. Pure.
 */
export const CAPTIONED: Readonly<Record<string, string>> = {
  roar: 'hood.cap.roar', whistle: 'hood.cap.whistle', swell: 'hood.cap.swell', static: 'hood.cap.static', radio: 'hood.cap.radio',
  schoolbell: 'hood.cap.schoolbell', door: 'hood.cap.door', 'envelope-tear': 'hood.cap.tear',
  horn: 'hood.cap.horn', tram: 'hood.cap.tram', bells: 'hood.cap.bells', gulls: 'hood.cap.gulls', crowd: 'hood.cap.crowd',
  'ticket-tear': 'hood.cap.tear', turnstile: 'hood.cap.turnstile', build: 'hood.cap.build', sing: 'hood.cap.sing', miss: 'hood.cap.miss',
}
/** the town's own background: written only while the sound is off. With it on they are heard, and a line over the street for
 *  every turnstile and gull covered the picture (owner: too many things pop up). What carries the story is written always */
const BACKGROUND: ReadonlySet<string> = new Set(['crowd', 'turnstile', 'gulls', 'tram', 'horn', 'bells'])
export const captionWanted = (name: string, soundOn: boolean): boolean => !(soundOn && BACKGROUND.has(name))
export const CAP = {showS: 2.6, sameS: 4, crowdOn: 0.12} as const
export type Cap = {key: string; at: number} | null
/** the caption a sound gets, or the one now showing when it is the same sound again too soon */
export function capOf(name: string, now: number, last: Cap): Cap {
  const key = CAPTIONED[name]
  if (!key) return last
  if (last && last.key === key && now - last.at < CAP.sameS) return last
  return {key, at: now}
}
export const capShowing = (c: Cap, now: number) => !!c && now - c.at < CAP.showS
/** the crowd beyond the wall: captioned when its level first rises past hearing, not every time it is computed */
export const crowdRose = (before: number, now: number) => before < CAP.crowdOn && now >= CAP.crowdOn
