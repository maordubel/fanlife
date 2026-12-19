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
 * itself.
 *
 * WHAT THE NEWS WAS (owner, 19.12.2026: "as many real results as possible"). Our own score is the night's archive row
 * (lib/clubs/life/tracks.ts), told by the live match at the whistle. The other ground is `other`: its fixture as the
 * archive files it, what the night's own source says happened there, and its final score only where a source gives one
 * (`final: null` is said out loud: nobody in the stand ever heard it). A goal with no recorded minute is never placed on
 * the clock (GOLD 12): it reaches him at the whistle, through his source, after that source's delay.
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

/** one sourced fact of the night: a word key and its values (names, numbers as recorded), and the match minute it happened (null: not recorded) */
export type NightFact = {id: string; key: string; vars: Readonly<Record<string, string>>; at: number | null}
/** the other ground, as the archive and the night's own source give it */
export type OtherGround = {home: string; away: string; /** the final score, only where a source gives it */ final: readonly [number, number] | null; news: readonly NightFact[]; source: string; confidence: 'verified' | 'reported'}
/** a night decided in two places: which way of the station stands by which source, and whether a set exists at all */
export type KnowingNight = {sources: Readonly<Record<string, KnowSource>>; tv: boolean; /** the answers that check a word against a second source / pass it on now / hold it to the whistle */ check: string; now: string; whistle: string
  /** what was at stake, as the source states it */ stakes?: NightFact; /** our goals the source names, where it does not list them all with minutes (the card names them; the clock does not) */ ours?: readonly NightFact[]; other?: OtherGround}
/** 12 May 1990, the last round of Liga Artzit (Walla Sport, 12.5.2020: https://sports.walla.co.il/item/3356277; the archive
 * files both fixtures under that article: m_61155c6b7dc0 and m_595dcc4e00c4) */
const WALLA_1990 = 'https://sports.walla.co.il/item/3356277'
export const KNOWING: Readonly<Record<string, KnowingNight>> = {
  'hta-how-many': {sources: {'dads-radio': 'dads-radio', radio: 'other-radio', board: 'spectator'}, tv: false, check: 'check-it', now: 'pass-it-now', whistle: 'at-the-whistle',
    stakes: {id: 'level', key: 'story.know.stakes.level', vars: {pts: '52', them: 'Maccabi Yavne'}, at: null},
    ours: [
      {id: 'jano-15', key: 'story.know.ours.first-header', vars: {name: 'Maurice Jano', minute: '15'}, at: 15},
      {id: 'shmuel', key: 'story.know.ours.seven-later', vars: {name: 'Rafi Shmuel'}, at: null},
      {id: 'abukasis', key: 'story.know.ours.sixth-stoppage', vars: {name: 'Yossi Abukasis'}, at: null},
    ],
    other: {home: 'Beitar Netanya', away: 'Maccabi Yavne', final: null, source: WALLA_1990, confidence: 'reported',
      news: [{id: 'yavne-four', key: 'story.know.other.scored', vars: {team: 'Maccabi Yavne', n: '4', ground: 'Beitar Netanya'}, at: null}]},
  },
}

/** the whistle, in match minutes: news with no recorded minute is released from here */
export const WHISTLE = 90
/**
 * The other ground, as it reaches him by minute `now` through `source` (the leak guard: nothing he has not heard).
 * Each line is a fact key with its values; when the night is over and the source gives no final score, the last line says so.
 */
export function otherHeard(mission: string, now: number, source: KnowSource, checked = false): {key: string; vars: Readonly<Record<string, string>>; stage: Exclude<KnowStage, 'happened'>}[] {
  const o = KNOWING[mission]?.other
  if (!o) return []
  const at = (f: NightFact) => f.at ?? WHISTLE, out: {key: string; vars: Readonly<Record<string, string>>; stage: Exclude<KnowStage, 'happened'>}[] = []
  const got = knownBy(now, o.news.map(f => ({id: f.id, at: at(f)})), source, checked)
  for (const g of got) { const f = o.news.find(x => x.id === g.id)!; out.push({key: f.key, vars: f.vars, stage: g.stage}) }
  const end = knownBy(now, [{id: 'final', at: WHISTLE}], source, checked)[0]
  if (end) out.push(o.final ? {key: 'story.know.other.final', vars: {home: o.home, away: o.away, h: String(o.final[0]), a: String(o.final[1])}, stage: end.stage}
    : {key: 'story.know.other.unknown', vars: {home: o.home, away: o.away}, stage: end.stage})
  return out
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
