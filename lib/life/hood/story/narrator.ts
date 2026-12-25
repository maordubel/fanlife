/**
 * LIFE · the hood — THE NARRATOR (owner, 15.12.2026: "think like Forrest Gump: storytelling while you watch; make the
 * player live the moment with the story"). The grown man tells his own life over its pictures: first person, past
 * tense, plain words, a little wry, never a fact the archive does not hold (no score, no date, no name of a real man).
 *
 * Pure: the moment (a morning, a walk home, the first light of a matchday, an age passing) and what the life holds
 * become one line. The same day always gets the same line; a life never hears the same line twice in a row.
 */
export type Moment = 'act-child' | 'first-morning' | 'new-day' | 'matchday-morning' | 'morning-after' | 'walk-home-won' | 'walk-home-lost' | 'walk-home-drew' | 'age-jump' | 'same-scarf' | 'street-to-stand' | 'dial-to-floodlight' | 'the-goal'
export type Stage = 'child' | 'teen' | 'young' | 'man'
export const stageOf = (age: number): Stage => (age < 13 ? 'child' : age < 19 ? 'teen' : age < 31 ? 'young' : 'man')
export type NarrCtx = {moment: Moment; age: number; day: number; week: number; /** the last chapter he lived, in words (its title), or null */ yesterday: string | null; /** last line said, so it is not said twice running */ last?: string | null}
export type Narr = {key: string; vars: Record<string, string>}

/** how many lines each moment holds, per stage where it differs (`story.narr.<moment>[.<stage>].<n>`) */
export const NARR_COUNT: Record<string, number> = {
  'act-child': 2, 'first-morning': 3,
  'new-day.child': 6, 'new-day.teen': 5, 'new-day.young': 5, 'new-day.man': 5,
  'new-day.after': 5,
  'matchday-morning.child': 4, 'matchday-morning.teen': 3, 'matchday-morning.young': 3, 'matchday-morning.man': 3,
  'morning-after': 4, 'walk-home-won': 4, 'walk-home-lost': 4, 'walk-home-drew': 3,
  'age-jump.child': 2, 'age-jump.teen': 3, 'age-jump.young': 3, 'age-jump.man': 3,
  'same-scarf': 3, 'street-to-stand': 3, 'dial-to-floodlight': 3, 'the-goal': 4,
}
const STAGED = new Set(['new-day', 'matchday-morning', 'age-jump'])
/** whether he has a line for this film at all: one without (the shirt in the street) has its own words, and he is silent over it */
export const speaksOver = (id: string): id is Moment => (STAGED.has(id) ? `${id}.child` : id) in NARR_COUNT

export function narrate(c: NarrCtx): Narr {
  const st = stageOf(c.age)
  // an ordinary morning remembers yesterday when yesterday held a chapter; otherwise it is the day itself
  const base = c.moment === 'new-day' && c.yesterday ? 'new-day.after' : STAGED.has(c.moment) ? `${c.moment}.${st}` : c.moment
  const n = NARR_COUNT[base] ?? 1, seed = (c.week * 7 + c.day) * 7919 + c.age * 31
  let i = ((seed % n) + n) % n
  let key = `story.narr.${base}.${i + 1}`
  if (key === c.last && n > 1) { i = (i + 1) % n; key = `story.narr.${base}.${i + 1}` }
  return {key, vars: {age: String(c.age), yesterday: c.yesterday ?? ''}}
}
