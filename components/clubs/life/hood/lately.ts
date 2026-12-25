/** a thing shown a moment ago is not held out again (rule life-things-drawn): the same ticket three lines running is a sticker
 *  album, not a talk. One memory for the talk, his own voice and the narrator, so one of them never repeats another. */
const lately = new Map<string, {line: string; at: number}>(), AGAIN_MS = 45_000
export const fresh = (id: string, line: string, now = Date.now()): boolean => { const was = lately.get(id); if (was && was.line !== line && now - was.at < AGAIN_MS) return false; lately.set(id, {line, at: now}); return true }
/** a card always shows its thing, and says so here, by the words a talk would use for it: a stub is "the ticket" too */
export const shownOnCard = (things: readonly {id: string; art: {look: string}}[]): void => { for (const t of things) for (const id of [t.id, t.art.look, ...(t.art.look === 'stub' ? ['half-ticket', 'ticket'] : [])]) lately.set(id, {line: `card:${t.id}`, at: Date.now()}) }
