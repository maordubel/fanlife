/**
 * LIFE · the hood — coming back (the owner's screenplay, 28.11.2026: a return after a week opens on a person or a thing
 * from the save and one line, "You still have her ticket.", before any list of missions).
 *
 * Pure: which line a continued life opens on. The last thing he kept, if he kept anything; else whoever has the next
 * mission for him. Keys only: the words are in `words.ts` and `story/words.ts`.
 */
export type ResumeLine = {key: 'hood.resume.keep'; thing: string} | {key: 'hood.resume.wait'; who: string} | null

export function resumeLine(o: {keeps: readonly string[]; /** the person who has the next mission, by the hood's id */ giver: string | null}): ResumeLine {
  const last = o.keeps[o.keeps.length - 1]
  if (last) return {key: 'hood.resume.keep', thing: `story.keep.${last}`}
  if (o.giver) return {key: 'hood.resume.wait', who: o.giver}
  return null
}

/**
 * THE THOUGHT HE LEAVES WITH (the owner's report §7: "on leaving, offer to save in a place that gives the player a
 * thought for the future … on coming back, a single reminder of what we chose"). One line, the same on the pause
 * screen and when a life is continued: the most alive open thing in the life, in this order — something promised
 * (doubles for the wall), something waiting for him (a friend he walked out with, a paper not yet cut), his dream's
 * next mark — and only then the thing he kept or the person who waits. Keys and numbers only.
 */
export type Thought = {key: string; vars?: Record<string, string>} | null
export function thoughtOf(o: {flags: Readonly<Record<string, unknown>>; doubles: number; dream: {id: string; n: number; next: number | null} | null; paper: boolean; keeps: readonly string[]; giver: string | null}): Thought {
  if (o.doubles > 0) return {key: 'hood.thought.doubles', vars: {n: String(o.doubles)}}
  if (o.flags.longway === 'walk' && !o.flags['echo:kept-the-end']) return {key: 'hood.thought.long-way'}
  if (o.paper) return {key: 'hood.thought.paper'}
  if (o.dream && o.dream.next !== null) return {key: 'hood.thought.dream', vars: {dream: `hood.dream.${o.dream.id}`, n: String(o.dream.n), next: String(o.dream.next)}}
  const r = resumeLine(o)
  return r ? (r.key === 'hood.resume.keep' ? {key: r.key, vars: {thing: r.thing}} : {key: r.key, vars: {who: r.who}}) : null
}
