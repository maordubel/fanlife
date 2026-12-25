/**
 * LIFE · the hood — the notebook, and what the glass is allowed to point at (report §2 and §3, owner 29.11.2026). Pure.
 *
 * A QUEST STARTS BY THE PLAYER'S OWN ACT. When a chapter ends nothing is accepted for him and nothing is tracked for
 * him: the people who have something for him are still where they are (available), and he has HEARD about them — that is
 * all. The arrow on the glass points only at what he took on (an open mission's step), at a place he marked himself, or
 * at somebody he chose to look for in the notebook. The one exception is the very first minutes of a life, before any
 * chapter is done: a new player is shown the first person once.
 *
 * The notebook is three short lists: HEARD ABOUT (who has something, where, and whether it waits for matchday),
 * PROMISED (what he took on), MY PLACES (where he has been). Nothing in it is a task list the game wrote for him.
 */
export type Heard = {id: string; who: string; place: string; matchday: boolean; kind: 'main' | 'side' | 'standing'}
export type Notebook = {heard: Heard[]; promised: {title: string; step: string} | null; places: string[]}

/** may the glass point at the person who has the next chapter? Only before the first chapter is done, or when he chose to look for that person */
export function tracksGiver(o: {done: number; looking: string | null; giver: string | null}): boolean {
  return !!o.giver && (o.done === 0 || o.looking === o.giver)
}

export const BEEN = 'been:'
/** …and the ones the story has told him of: from the moment it sends him there the map shows it, not a minute sooner (owner, 25.12.2026) */
export const TOLD = 'told:'
/** does he know of a place? His home and the ground always (a supporter knows the way); another by standing in it, or by the story's word */
export const knowsPlace = (flags: Readonly<Record<string, unknown>>, id: string): boolean => id === 'home' || id === 'ground' || !!flags[BEEN + id] || !!flags[TOLD + id]
/** the place the story points at now: the one whose ground its mark stands on, or none (a mark in the open street tells of nothing) */
export function placeAt(target: {x: number; z: number} | null, places: readonly {id: string; x: number; z: number; r: number}[]): string | null {
  if (!target) return null
  let best: string | null = null, bd = Infinity
  for (const p of places) { const d = Math.hypot(p.x - target.x, p.z - target.z); if (d < p.r + 6 && d < bd) { best = p.id; bd = d } }
  return best
}
/** the places he has set foot in, from the life's flags, in the order the street has them */
export const placesBeen = (flags: Readonly<Record<string, unknown>>, order: readonly string[]): string[] => order.filter(id => !!flags[BEEN + id])

export function notebookOf(o: {/** today is matchday: a matchday chapter waits for nothing (the first morning said "waits for matchday" on matchday itself) */ today?: boolean; offers: readonly {mission: {id: string; giver: string; place: string; day: string; kind: string}}[]; open: {title: string; step: string} | null; flags: Readonly<Record<string, unknown>>; places: readonly string[]}): Notebook {
  const seen = new Set<string>(), heard: Heard[] = []
  // one line a person: whoever has two things for him is still one person to go and see
  for (const f of o.offers) { if (o.open || seen.has(f.mission.giver)) continue; seen.add(f.mission.giver); heard.push({id: f.mission.id, who: f.mission.giver, place: f.mission.place, matchday: f.mission.day === 'matchday' && !o.today, kind: f.mission.kind === 'side' ? 'side' : f.mission.kind === 'standing' ? 'standing' : 'main'}) }
  return {heard, promised: o.open, places: placesBeen(o.flags, o.places)}
}
