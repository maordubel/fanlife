/**
 * LIFE · the hood — WHAT HE KNEW, AND FROM WHOM (Pilot B, 12 May 1990 "How Many Do We Need?", workplan 19.12.2026 item 6).
 * Pure. Reusable for every night that is decided somewhere else as well (the same table takes 2 May 1998 when its station
 * is written).
 *
 * The law of the pilots: the score already happened; the player chooses what he knew. So news from the other ground is
 * three events, never one:
 *   · HAPPENED  at the other ground, at a minute nobody in the stand can see;
 *   · REPORTED  by a source, after that source's own delay (Dad's radio, another radio on another station, a spectator
 *               pushing back along the terrace with something he heard from someone);
 *   · KNOWN     when he trusts it: a radio in his own ear, or a spectator's word checked against a second source.
 * Which source he stood by is the way he took (`track:<id>:way`); whether he checked or passed it on is his answer to the
 * complication (`track:<id>`). There is no television in the stand: a night whose table says `tv: false` never offers it.
 *
 * Nothing leaks: what is saved, paused or shown is only what has reached him by that minute (`knownBy`), never the event
 * itself. No night here carries a score, a scorer or a minute of the archive: the events are "news", and what the news
 * was is the archive's to say on the night's own card, after it is lived (spoiler.ts).
 */
export type KnowSource = 'dads-radio' | 'other-radio' | 'spectator' | 'the-stand' | 'tv'
export type KnowStage = 'happened' | 'reported' | 'known'

/** how late each source carries news, in match minutes, and whether hearing it is knowing it */
export const SOURCE: Readonly<Record<KnowSource, {delay: number; trusted: boolean}>> = {
  'dads-radio': {delay: 1, trusted: true},
  'other-radio': {delay: 2, trusted: true},
  spectator: {delay: 4, trusted: false},
  'the-stand': {delay: 0, trusted: true},
  tv: {delay: 0, trusted: true},
}

/** a night decided in two places: which way of the station stands by which source, and whether a set exists at all */
export type KnowingNight = {sources: Readonly<Record<string, KnowSource>>; tv: boolean; /** the answers that check a word against a second source / pass it on now / hold it to the whistle */ check: string; now: string; whistle: string}
export const KNOWING: Readonly<Record<string, KnowingNight>> = {
  'hta-how-many': {sources: {'dads-radio': 'dads-radio', radio: 'other-radio', board: 'spectator'}, tv: false, check: 'check-it', now: 'pass-it-now', whistle: 'at-the-whistle'},
}

/** when one piece of news happened at `at` reaches him through `source`: reported at, known at (null: not until he checks) */
export function reach(at: number, source: KnowSource, checked = false): {reported: number; known: number | null} {
  const s = SOURCE[source], reported = at + s.delay
  return {reported, known: s.trusted ? reported : checked ? reported + SOURCE['other-radio'].delay : null}
}

/** the stage he is at, at minute `now`, for news that happened at `at` (`happened` = it is out there, and not his yet) */
export function stageAt(now: number, at: number, source: KnowSource, checked = false): KnowStage | null {
  if (now < at) return null
  const r = reach(at, source, checked)
  return r.known !== null && now >= r.known ? 'known' : now >= r.reported ? 'reported' : 'happened'
}

/**
 * What may be written down (the save, the pause screen, the notebook) at minute `now`: only news that has reached him,
 * with its stage and source. An event that has only HAPPENED is not in it at all: there is nothing to leak.
 */
export function knownBy(now: number, news: readonly {id: string; at: number}[], source: KnowSource, checked = false): {id: string; stage: Exclude<KnowStage, 'happened'>; from: KnowSource}[] {
  const out: {id: string; stage: Exclude<KnowStage, 'happened'>; from: KnowSource}[] = []
  for (const n of news) { const st = stageAt(now, n.at, source, checked); if (st === 'reported' || st === 'known') out.push({id: n.id, stage: st, from: source}) }
  return out
}

/** the sources a night offers (no television where the table says so) */
export const sourcesOf = (mission: string): KnowSource[] => { const k = KNOWING[mission]; return k ? [...new Set(Object.values(k.sources))].filter(s => s !== 'tv' || k.tv) : [] }

export type Knowledge = {source: KnowSource; stage: Exclude<KnowStage, 'happened'>; passed: 'now' | 'whistle' | 'checked' | null}
/** what he knew on a night decided in two places, read back from the life (null: not such a night, or not lived) */
export function knowledgeOf(flags: Readonly<Record<string, unknown>>, mission: string): Knowledge | null {
  const k = KNOWING[mission], way = flags[`track:${mission}:way`]
  if (!k || typeof way !== 'string' || !k.sources[way]) return null
  const source = k.sources[way]!, ans = flags[`track:${mission}`]
  const passed = ans === k.check ? 'checked' : ans === k.now ? 'now' : ans === k.whistle ? 'whistle' : null
  return {source, stage: SOURCE[source].trusted || passed === 'checked' ? 'known' : 'reported', passed}
}

/** "Heard from…": the line that says where it came from, and, when he passed on a word he never checked, that it was only a word */
export const heardFromKey = (k: Knowledge): string => `story.know.from.${k.source}${k.stage === 'reported' && k.passed === 'now' ? '.passed' : ''}`
