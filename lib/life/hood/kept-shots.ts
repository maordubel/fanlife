/**
 * LIFE · the hood: THE SHOTS KEPT FOR ONE MOMENT (rule life-kept-shots; owner, 28.12.2026: the special shots go to the one who
 * writes the script and the transition films, "to use them wisely"). Pure: which shot, when. Each is taken by the game's own
 * engine, in what he wears, in both clubs, and is seen once in a life; what makes it special is that it does not come back.
 *
 * TWO FACES AT A GOAL: one lens, never cut, that comes slowly closer to two faces while the whole end is shouting. Four
 * nights, a life apart, the same frame: the boy beside Dad; the man beside an older Dad; the man alone, turning to nobody;
 * the man with his child on his shoulders. Whoever plays through them is meant to know the frame.
 */
export type TwoFaces = 'beside' | 'grown' | 'alone' | 'lifted'
export const TWO_FACES: readonly TwoFaces[] = ['beside', 'grown', 'alone', 'lifted']
export const twoFacesFlag = (p: TwoFaces): string => `shot:two-${p}`
type Flags = Readonly<Record<string, unknown>>
/** the first goal of ours he sees tonight: is this one of the four? `by`: who is at his shoulder (absent: Dad). A child below it is a film of its own */
export function twoFacesDue(o: {age: number; by?: string | null; kid: boolean; listening: boolean; flags: Flags}): TwoFaces | null {
  const dad = (o.by ?? 'dad') === 'dad', free = (p: TwoFaces) => (o.flags[twoFacesFlag(p)] ? null : p)
  if (o.kid) return dad ? free('lifted') : null
  if (!dad) return null
  if (o.listening) return free('alone')
  return o.age < 12 ? free('beside') : o.age >= 25 ? free('grown') : null
}

/**
 * THE GROUND OPENS: he comes up the stairs and the lens goes on up without him, over the heads, until the whole ground lies
 * under it. Twice in a life: as a child, the first time he comes up; and as a grown man, the same rise with his own line.
 * Every other matchday keeps the short one at his height (film.ts → STREET_TO_STAND).
 */
export type OpenSky = 'first' | 'again'
export const openSkyFlag = (o: OpenSky): string => `shot:sky-${o}`
export const openSkyDue = (o: {age: number; flags: Flags}): OpenSky | null => (o.age < 14 ? (o.flags[openSkyFlag('first')] ? null : 'first') : o.age >= 25 && !o.flags[openSkyFlag('again')] ? 'again' : null)
