/**
 * LIFE · THE WORKER's adult screenplay (2000–2026) on its own club's real nights (spec 19.12.2026 §7, last row: "2000s to
 * final life chapter … each adaptation uses local fixture IDs"; owner, 19.12.2026: "as many real results as possible, real
 * information from the archive, a connection to real matches of the past").
 *
 * A scene of the screenplay that is ABOUT one match (its own direction names the night: "show 0:2 in Milan per the
 * archive", "the cup final 3:1 against Bnei Yehuda", "Hapoel lose 81:87") stands on that match's archive row, by the row's
 * id in `content/generated/match-master.json` (basketball: `content/manual/basketball-matches.json` for the ground). The
 * conversation plays as written; when it is over, the night it was about is offered as the record (the watch card), so the
 * player meets the real score after he has lived the evening, never before it.
 *
 * Only what the row records: the sides, the score, the competition and stage as filed, the ground where the row names one,
 * the minutes of our goals, and our scorers where the row names every one by an archive player whose English name the
 * archive holds (`content/generated/player-names-en.json`); a goal with a minute and no resolvable name stays a minute.
 * A scene whose night the archive does not hold is listed in `WORKER_UNDATED` with the reason, and asked of the owner.
 * Held row by row by `tests/life-worker-nights.test.ts`.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'

export type WorkerNight = {
  /** the archive row (match-master `matchId`) */
  row: string
  on: string
  home: string
  away: string
  score: [number, number]
  /** which side Hapoel was */
  us: 'home' | 'away'
  sport: 'football' | 'basketball'
  /** the competition and stage as the row files them, in English */
  comp: string
  /** the ground, only where a record names it (the Hebrew as recorded, then the English printed) */
  venue?: {he: string; en: string}
  /** our goals' minutes as the row records them (football) */
  minutes?: readonly number[]
  /** our scorers in the row's order, by the archive's English name of the row's player id (only when every one resolves) */
  scorers?: readonly string[]
  note?: string
}

/** THE WORKER drama id (`worker-adult.ts`) → the night its scene is about */
export const WORKER_NIGHTS: Readonly<Record<string, WorkerNight>> = {
  // E01 "They're really coming here": the archive's update (direction: "a verified update from the archive")
  'w-e01': {row: 'm_67a2f41af253', on: '2001-10-18', home: 'Hapoel Tel Aviv', away: 'Chelsea', score: [2, 0], us: 'home', sport: 'football', comp: 'UEFA Cup, second round, first leg', venue: {he: 'בלומפילד', en: 'Bloomfield'}, minutes: [89, 94]},
  // E03 "A passport for the first time": the direction opens "after Parma"
  'w-e03': {row: 'm_b68a7cff7df1', on: '2002-02-28', home: 'Parma', away: 'Hapoel Tel Aviv', score: [1, 2], us: 'away', sport: 'football', comp: 'UEFA Cup, round of 16, second leg', minutes: [32, 55], scorers: ['Milan Osterc', 'István Pisont']},
  // E04 "A home game, another island": the quarter-final home leg played in Nicosia
  'w-e04': {row: 'm_b88bc98d09db', on: '2002-03-14', home: 'Hapoel Tel Aviv', away: 'AC Milan', score: [1, 0], us: 'home', sport: 'football', comp: 'UEFA Cup, quarter-final, first leg', venue: {he: 'גספ-ניקוסיה', en: 'GSP Stadium, Nicosia'}, minutes: [31], scorers: ['Sergei Kalashenko']},
  // E05 "In the end you have to find the bus": "show 0:2 in Milan per the archive"
  'w-e05': {row: 'm_8d8e47eb1354', on: '2002-03-21', home: 'AC Milan', away: 'Hapoel Tel Aviv', score: [2, 0], us: 'away', sport: 'football', comp: 'UEFA Cup, quarter-final, second leg', venue: {he: 'סן-סירו', en: 'San Siro'}},
  // C03 "The tune and the morning after": "Benfica 2:0 Hapoel" (group stage, matchday 1)
  'w-c03': {row: 'm_6f82d27fb7c8', on: '2010-09-14', home: 'Benfica', away: 'Hapoel Tel Aviv', score: [2, 0], us: 'away', sport: 'football', comp: 'Champions League, group stage, matchday 1'},
  // C04 "Hosting even after we lost": "after the home game against Lyon"
  'w-c04': {row: 'm_8b772bcbe1d6', on: '2010-09-29', home: 'Hapoel Tel Aviv', away: 'Lyon', score: [1, 3], us: 'home', sport: 'football', comp: 'Champions League, group stage, matchday 2', minutes: [79], scorers: ['Vincent Enyeama']},
  // C06 "Three–nil, don't pinch me": "24.11.2010, 3:0"
  'w-c06': {row: 'm_abdc77e0eedc', on: '2010-11-24', home: 'Hapoel Tel Aviv', away: 'Benfica', score: [3, 0], us: 'home', sport: 'football', comp: 'Champions League, Group B, matchday 5', venue: {he: 'בלומפילד', en: 'Bloomfield'}, minutes: [24, 74, 90], scorers: ['Eran Zahavi', 'Douglas da Silva', 'Eran Zahavi']},
  // C07 "One more moment in Lyon": "7.12.2010, 2:2; the late equaliser leaves Hapoel last in the group"
  'w-c07': {row: 'm_5e1a6f8a252a', on: '2010-12-07', home: 'Lyon', away: 'Hapoel Tel Aviv', score: [2, 2], us: 'away', sport: 'football', comp: 'Champions League, group stage, matchday 6', minutes: [63, 69], scorers: ['Ben Sahar', 'Eran Zahavi']},
  // D03 "Nil–nil and everything's loud": after the derby before the last round
  'w-d03': {row: 'm_9aa9434dcc4d', on: '2010-05-08', home: 'Hapoel Tel Aviv', away: 'Maccabi Tel Aviv', score: [0, 0], us: 'home', sport: 'football', comp: 'Premier League, championship play-off, round 4'},
  // D04 "A cup is not a warm-up": "show the 3:1 final against Bnei Yehuda"
  'w-d04': {row: 'm_a166e1b1a395', on: '2010-05-11', home: 'Hapoel Tel Aviv', away: 'Bnei Yehuda', score: [3, 1], us: 'home', sport: 'football', comp: 'State Cup final'},
  // D06 "Two grounds, one heart": "the 2:1 at Teddy and the title are fixed"
  'w-d06': {row: 'm_0058581bfa65', on: '2010-05-15', home: 'Beitar Jerusalem', away: 'Hapoel Tel Aviv', score: [1, 2], us: 'away', sport: 'football', comp: 'Premier League, championship play-off, round 5'},
  // N01 "Three cups and the same promise": two stations, the 2011 cup and then 2012; the scene's own age stands on 2012
  'w-n01': {row: 'm_8912b7e638cb', on: '2012-05-15', home: 'Hapoel Tel Aviv', away: 'Maccabi Haifa', score: [2, 1], us: 'home', sport: 'football', comp: 'State Cup final'},
  // Z06 "From the small hall to Europe": "the away final 103:94 and 2:0 in the series"
  'w-z06': {row: 'm_2a8fb0ec71ac', on: '2025-04-11', home: 'Gran Canaria', away: 'Hapoel Tel Aviv', score: [94, 103], us: 'away', sport: 'basketball', comp: 'EuroCup final, game 2'},
  // F03 "Today you follow me": "the historical game ends in an 81:87 Hapoel defeat, Real complete 3:1 in the series"
  'w-f03': {row: 'm_8bd6398bcf45', on: '2026-05-07', home: 'Hapoel Tel Aviv', away: 'Real Madrid', score: [81, 87], us: 'home', sport: 'basketball', comp: 'EuroLeague quarter-final, game 4', venue: {he: 'בוטבגרד, בולגריה', en: 'Botevgrad, Bulgaria'}, note: 'neutral ground'},
}

/** scenes that are about a night the archive does not hold (nothing is filled in; OWNER-QUESTIONS.md) */
export const WORKER_UNDATED: Readonly<Record<string, string>> = {
  'w-c01': 'six nights in one scene (the 2010 qualifiers: Željezničar m_90b3c374a3c0, m_7474ea421257; Aktobe m_1969384dd251, m_ac4f696be0e3; Salzburg m_9b658c3bbc9e, m_7b61fac81ad6): the scene does not stand on one',
  'w-c05': 'two nights in one scene (Schalke 3:1 away, m_b7410d26e2bc, and 0:0 at home, m_2a3faec9323a): the scene does not stand on one',
  'w-z07': 'two nights in one scene (the promotion and the cup semi-final): the scene does not say which one it stands on',
}

/** the nights for the hood, keyed by the drama id (a drama's `night` names it; HoodHost opens the watch card after it) */
export function workerNights(club: string): Record<string, ArchiveRef> {
  if (club !== 'hapoel-tel-aviv') return {}
  const out: Record<string, ArchiveRef> = {}
  for (const [id, x] of Object.entries(WORKER_NIGHTS)) {
    const [h, a] = x.score, ours = x.us === 'home' ? h : a, theirs = x.us === 'home' ? a : h
    const sc = x.scorers && x.minutes && x.scorers.length === ours && x.minutes.length === ours ? x.scorers.map((name, i) => ({name, minute: x.minutes![i]!})) : null
    out[id] = {factId: `worker:${x.row}`, title: `${x.home} ${h}-${a} ${x.away}${x.venue ? `, ${x.venue.en}` : ''}`, on: x.on, year: Number(x.on.slice(0, 4)), precision: 'day', hint: x.comp, locale: 'en',
      sources: [{title: x.sport === 'basketball' ? 'content/manual/basketball-matches.json' : 'content/generated/match-master.json', publisher: 'FAN LIFE archive', url: null}],
      match: {home: x.home, away: x.away, homeGoals: h, awayGoals: a, us: x.us, result: ours > theirs ? 'won' : ours < theirs ? 'lost' : 'drew', note: x.note ?? null, ...(sc ? {detail: {scorers: sc, lineup: [], bench: []}} : {})}}
  }
  return out
}
