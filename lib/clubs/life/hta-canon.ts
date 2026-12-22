/**
 * LIFE · Hapoel Tel Aviv — the canon chapters from the first memory to the Double (1983–2000), as MATCHDAY CARDS over
 * what plays them today (rule life-playable-screenplay; the spec's section 7, rows 1A to 11B-b).
 *
 * The club layer: the only place a Hapoel chapter's real fixture is written. Every fixture is a row of the club's match
 * master (`content/generated/match-master.json`), named by its match id, and `tests/life-story-conversion.test.ts` reads
 * each one back and holds the date, the sides, the score, the venue and every scorer to it. What the row does not hold
 * stays unsaid: no scorer the row does not list, no venue it does not name. A season that is a fact and not a match (the
 * hall going down) is a season line with its source, never a borrowed scoreline.
 *
 * A fact reaches the player only through what the story lets him know: a football night through the spoiler gate as the
 * station's night (`tracks.ts → trackNights`), and everything else after the scene. The three Pilot missions of
 * 1986, 1990 and 1996–97 are another round's (their rows are listed so the table is whole, and are not changed here).
 */

/** the six ways of knowing (rule life-ways-of-knowing), plus outside the wall: a route the canon gives a chapter */
export type CanonRoute = 'inside' | 'late' | 'outside' | 'radio' | 'tv' | 'work' | 'told'
/** the gate the canon puts him through: 7 is Dad's stand on the long side, 5 the friends' end behind the goal */
export type CanonGate = '7' | '5'

export type CanonFixture = {
  /** the match master's id */
  id: string
  on: string
  sport: 'football' | 'basketball'
  competition: string
  home: string
  away: string
  score: [number, number]
  /** as the row names it; null when the row names none */
  venue: string | null
  /** our goals as the row lists them (a minute only where recorded); empty when the row lists none */
  scorers: {name: string; minute: number | null}[]
  /** what the row's own source adds (a shoot-out, a crowd, the final table), quoted from its title */
  note?: string
}
export type CanonSeason = {season: string; fact: string; source: {title: string; url: string}}

export type CanonCard = {
  /** the spec's row */
  chapter: string
  title: string
  /** the spec's direction: play this first, keep this consequence */
  direction: string
  /** THE WORKER's chapter in `lib/life/content` (the canon), and what plays it in the hood */
  canon: string
  plays: {missions: string[]; talks: string[]; film?: string}
  /** implemented: a hood mission plays it with these routes · conversation: THE WORKER's dialogue plays it, no hood mission
   *  stands on its night · pilot: another round's (not changed here) */
  status: 'implemented' | 'conversation' | 'pilot'
  fixtures: CanonFixture[]
  season?: CanonSeason
  /** every route this chapter is played by, including the missed night (late, outside the wall) where its station can be
   *  missed (canon.ts → CANON_MISSABLE); a channel the canon does not have is never listed (no television where it has none) */
  routes: CanonRoute[]
  gates: CanonGate[]
  /** the human question of the day */
  question: string
  /** what comes back later, and where */
  callback: string
  /** what the owner has to decide; the exact source conflict */
  conflict?: string
  /** a decision the owner settled: what it settled and the RULE it is filed under (content/manual/owner-witness.json), never a person */
  resolved?: string
}

/** the club's Hebrew names as the match master writes them, and the English the screen prints */
export const HTA_NAMES: Readonly<Record<string, string>> = {
  'הפועל-תל-אביב': 'Hapoel Tel Aviv', 'מכבי-תל-אביב': 'Maccabi Tel Aviv', 'בית"ר-י-ם': 'Beitar Jerusalem', 'בית"ר-ירושלים': 'Beitar Jerusalem',
  'הפועל-פ"ת': 'Hapoel Petah Tikva', 'הפועל-פתח-תקווה': 'Hapoel Petah Tikva', 'הפועל-גבעתיים': 'Hapoel Givatayim', 'הפועל-גליל-עליון': 'Hapoel Galil Elyon',
  'זימברו-קישינב': 'Zimbru Chișinău', 'מכבי-יבנה': 'Maccabi Yavne', 'הפועל-בית-שאן': 'Hapoel Beit She’an', 'בני-יהודה': 'Bnei Yehuda', 'מכבי-רמת-עמידר': 'Maccabi Ramat Amidar',
  'היכל-אוסישקין': 'Ussishkin Hall', 'יד-אליהו': 'Yad Eliyahu', 'בלומפילד': 'Bloomfield', 'אצטדיון-רמת-גן': 'Ramat Gan Stadium', 'קישינב': 'Chișinău', 'שכונת-התקווה': 'Hatikva quarter',
  // a scorer the master lists without a player id: his name as the row writes it
  'אלי כהן': 'Eli Cohen',
}

const f = (id: string, on: string, sport: CanonFixture['sport'], competition: string, home: string, h: number, a: number, away: string, venue: string | null, scorers: CanonFixture['scorers'] = [], note?: string): CanonFixture =>
  ({id, on, sport, competition, home, away, score: [h, a], venue, scorers, ...(note ? {note} : {})})

export const HTA_CANON: readonly CanonCard[] = [
  {chapter: '1A', title: 'The first memory', direction: 'Child’s point of view on Dad’s shoulders; the motif comes back when roles reverse.',
    canon: 'chapterStageA A1 (1 June 1983)', plays: {missions: [], talks: ['a1-1983', 'a1-crowd', 'a1-goal', 'a1-stub'], film: 'on-the-shoulders'}, status: 'implemented',
    fixtures: [f('m_16c96a911748', '1983-06-01', 'football', 'State Cup final', 'Hapoel Tel Aviv', 3, 2, 'Maccabi Tel Aviv', null, [], 'the winner, Gili Landau’s 67th minute, went in off his hand and stood (the archive’s moment “Landau’s hand”)')],
    routes: ['inside'], gates: [], question: 'What does a five-year-old keep from a pair of shoulders?', callback: 'the last away: the son who was carried takes Dad (rule life-opening-ending-canon)'},
  {chapter: '2A', title: 'The alley', direction: 'Rachel’s bread against the start of Ofir’s street game; learn the rules by playing.',
    canon: 'chapterStageA A2', plays: {missions: ['open-wall', 'kickabout'], talks: ['alley-a2', 'rachel-a2', 'rafi-a2']}, status: 'implemented',
    fixtures: [], routes: [], gates: [], question: 'Bread for Mum, or the game that is starting without you?', callback: 'the bread or the goal is said back by Amit at the door (a2:bread-amit)'},
  {chapter: '3A', title: 'The second red home', direction: 'Follow Efi to Ussishkin; seeing parquet is not staying on the step.',
    canon: 'chapterStageA A3', plays: {missions: ['hall-the-door'], talks: ['efi-a3', 'efi-a3-arch', 'efi-a3-hall']}, status: 'implemented',
    fixtures: [], routes: ['inside', 'outside'], gates: [], question: 'Through the arch, or the noise from the step, like rain?', callback: 'There Is Another Home (1991) opens on the same door'},
  {chapter: '4A', title: 'The shirt', direction: 'See your own savings and pick a way to fund the shirt; no three mandatory errands.',
    canon: 'chapterStageA A4', plays: {missions: ['six-short', 'f03-window'], talks: ['efi-a4']}, status: 'implemented',
    fixtures: [], routes: [], gates: [], question: 'Twenty for the shirt, fourteen in the tin: how?', callback: 'the shirt is worn in 1985, and in a photo years later'},
  {chapter: '5A', title: 'In your shirt', direction: 'Dress and meet Dad at Gate 7, with a separate late arrival; the shirt stays meaningful.',
    canon: 'chapterStageA A5 (anchor 1985-yavne)', plays: {missions: ['f04-round'], talks: ['a5-close']}, status: 'implemented',
    fixtures: [f('m_0c413943fe32', '1985-09-28', 'football', 'National League, round 3', 'Hapoel Tel Aviv', 3, 0, 'Maccabi Yavne', null, [{name: 'Moshe Sinai', minute: 6}, {name: 'Yaakov Ekhoiz', minute: 18}, {name: 'Moshe Sinai', minute: 40}])],
    routes: ['inside', 'late'], gates: ['7'], question: 'Can he dress alone and be at the gate before three?', callback: '“Here’s another one”: the stub goes in the drawer',
    resolved: 'settled 21.12.2026 (rule 18, an ordinary owner source; 1985 is outside rule archive-owner-witness): A5 starts from 28.9.1985, 3–0 v Maccabi Yavne, as chapterStageA.ts says; anchor-server.ts dates it by “1985-yavne”, no longer by 14.9.1985.'},
  {chapter: '6A', title: 'An ordinary disappointment', direction: 'Loss of signal at the canon minute; seek Liron or stay in the rain-and-radio silence.',
    canon: 'chapterStageA A6 (anchor 1985-bj)', plays: {missions: [], talks: ['radio-a6', 'radio-a6-dead', 'liron-a6', 'a6-kobi-home']}, status: 'conversation',
    fixtures: [f('m_f44834ccc3d6', '1985-12-21', 'football', 'National League, round 9', 'Beitar Jerusalem', 2, 3, 'Hapoel Tel Aviv', 'Ramat Gan Stadium', [{name: 'Moshe Sinai', minute: 27}, {name: 'Yehuda Amar', minute: 53}, {name: 'Eli Cohen', minute: 56}])],
    routes: ['radio', 'told'], gates: [], question: 'The radio dies mid-word. Fix it, run it to Liron, or sit in the rain?', callback: 'Dad at the door, wet, and the score he brings home',
    resolved: 'settled 21.12.2026 (rule 18, an ordinary owner source, filed in content/manual/owner-witness.json): the venue is Ramat Gan Stadium; the master row now carries it at confidence 2.'},
  {chapter: '7A', title: 'The week before', direction: 'Read the neighbourhood’s anxiety; ask Dad or don’t; carry the promise.',
    canon: 'chapterStageA A7', plays: {missions: [], talks: ['a7-plan', 'kobi-a7', 'ofir-a7', 'amit-a7', 'rachel-a7']}, status: 'conversation',
    fixtures: [], routes: [], gates: [], question: 'Does he ask Dad about Saturday?', callback: 'the promise made here is what 24 May 1986 keeps or breaks'},
  {chapter: '8A', title: 'Getting to Bloomfield', direction: 'Pilot A.', canon: 'chapter1986', plays: {missions: ['the-way-in'], talks: []}, status: 'pilot',
    fixtures: [], routes: ['inside', 'late', 'outside'], gates: ['7'], question: 'Can Pogi find Dad after setting out on his own?', callback: 'the pilot (merged in #858)'},
  {chapter: '1B', title: 'How many do we need?', direction: 'Pilot B.', canon: 'chapter1990', plays: {missions: ['hta-how-many'], talks: []}, status: 'pilot',
    fixtures: [f('m_61155c6b7dc0', '1990-05-12', 'football', 'Liga Artzit, last round', 'Hapoel Tel Aviv', 6, 0, 'Maccabi Ramat Amidar', 'Bloomfield')], routes: ['inside', 'radio', 'told'], gates: ['7'], question: 'What has to happen elsewhere?', callback: 'the pilot (on main since #858): its night is the archive’s, listed here'},
  {chapter: '2B', title: 'There is another home', direction: 'The classroom note, permission at home, the Ussishkin door; the derby through the wall is its own ending.',
    canon: 'chapter1991', plays: {missions: ['hta-another-home'], talks: ['class-bag', 'amit-hall', 'act-hall-confetti']}, status: 'implemented',
    fixtures: [f('m_251290e80910', '1991-03-11', 'basketball', 'National League, round 15', 'Hapoel Tel Aviv', 97, 87, 'Maccabi Tel Aviv', 'Ussishkin Hall')],
    routes: ['inside', 'work', 'outside'], gates: [], question: 'A signed note, a broom, or a wall to listen through?', callback: 'the cup final of 1993 remembers how he first got in (canon.ts)'},
  {chapter: '3B', title: 'The cup is red', direction: 'Money, the 18:30 bus, Efi vs Ofir vs TV with Dad; the final is at Yad Eliyahu; the second-half arrival has its own entry.',
    canon: 'chapter1993cup (anchor 1993-cup)', plays: {missions: ['hta-cup-stall'], talks: []}, status: 'implemented',
    fixtures: [f('m_f1c422a41595', '1993-04-19', 'basketball', 'State Cup final', 'Hapoel Tel Aviv', 71, 65, 'Hapoel Givatayim', 'Yad Eliyahu')],
    routes: ['inside', 'late', 'outside', 'tv'], gates: [], question: 'Who shuts the stall, and who gets to the hall in time?', callback: 'the 1999 cup final remembers the bus, the second half or Dad’s set (canon.ts)'},
  {chapter: '4B', title: 'The house breaks', direction: 'Each game of the series its own viewpoint; the deciding game’s journey has stakes.',
    canon: 'chapter1993galil (anchor 1993-galil)', plays: {missions: [], talks: ['g1-open', 'g2-open', 'g3-hall', 'g4-open', 'after-open']}, status: 'conversation',
    fixtures: [
      f('m_4b6eb8ccc8c8', '1993-05-09', 'basketball', 'League final series, game 1', 'Hapoel Tel Aviv', 73, 88, 'Hapoel Galil Elyon', 'Ussishkin Hall'),
      f('m_1b89e28bddc7', '1993-05-12', 'basketball', 'League final series, game 2', 'Hapoel Galil Elyon', 87, 74, 'Hapoel Tel Aviv', null),
      f('m_f7810922d1ee', '1993-05-16', 'basketball', 'League final series, game 3', 'Hapoel Tel Aviv', 90, 63, 'Hapoel Galil Elyon', 'Ussishkin Hall'),
      f('m_4cb3c885bfd8', '1993-05-19', 'basketball', 'League final series, game 4 (the decider)', 'Hapoel Galil Elyon', 89, 85, 'Hapoel Tel Aviv', null)],
    routes: ['inside', 'radio', 'told'], gates: [], question: 'Four games, four places to hear them from: where is he for the last?', callback: 'the promise of 1993 (“whatever happens”) is mended or not in 1999'},
  {chapter: '5B', title: 'Number seven on the wall', direction: 'Rafi’s radio and the poster are two time-separated beats.',
    canon: 'chapter1995sinai (anchors 1994-cup, 1995-europe)', plays: {missions: [], talks: ['s1-open', 's2-open', 's3-open', 'freddy-sinai']}, status: 'conversation',
    fixtures: [
      f('m_4aa43dfd0cbb', '1994-06-07', 'football', 'State Cup final', 'Maccabi Tel Aviv', 2, 0, 'Hapoel Tel Aviv', 'Ramat Gan Stadium'),
      f('m_b00f1661c729', '1995-08-08', 'football', 'UEFA Cup preliminary round, first leg', 'Zimbru Chișinău', 2, 0, 'Hapoel Tel Aviv', 'Chișinău'),
      f('m_3993271026c1', '1995-08-22', 'football', 'UEFA Cup preliminary round, second leg', 'Hapoel Tel Aviv', 0, 0, 'Zimbru Chișinău', 'Bloomfield')],
    routes: ['radio', 'told'], gates: [], question: 'Defend the man on the wall, a year apart?', callback: 'the poster comes down, or stays, in 1996'},
  {chapter: '6B', title: 'No single place to stand', direction: 'Pilot C.', canon: 'chapter1996army', plays: {missions: ['hta-two-gates'], talks: []}, status: 'pilot',
    fixtures: [f('m_e2b4d94277c6', '1997-04-19', 'football', 'Liga Leumit, round 26', 'Hapoel Tel Aviv', 2, 1, 'Maccabi Tel Aviv', null, [{name: 'Nissim Avitan', minute: 45}, {name: 'Sergey Pogodin', minute: 49}])], routes: ['inside'], gates: ['7', '5'], question: 'Dad’s gate or the friends’?', callback: 'the Double recalls the gate (canon.ts → gateHistory)'},
  {chapter: '7B', title: 'The hall can go down too', direction: 'Ussishkin or Bloomfield: both destinations readable before committing; return to the hall on the authored beat.',
    canon: 'chapter1997basket (anchor 1997-relegation)', plays: {missions: [], talks: ['h1-open', 'h1-hall', 'h2-open', 'efi-hall-97']}, status: 'conversation', fixtures: [],
    season: {season: '1996/97', fact: 'Hapoel Tel Aviv’s basketball team went down from the top division, the first relegation in its history, and came back up the next season.', source: {title: 'basket.co.il — team page, seasons', url: 'https://basket.co.il/team.asp?TeamId=399&sType=p2'}},
    routes: ['inside', 'told'], gates: [], question: 'The hall or the ground, on the same night?', callback: '“We went up” is not “we healed”, said again in 1999'},
  {chapter: '8B', title: 'The shoelaces', direction: 'Two locations and staggered information; finish when the night is understood; the long callback.',
    canon: 'chapter1998laces (anchor 1998)', plays: {missions: [], talks: ['soko-laces', 'l1-ten-soko']}, status: 'conversation',
    fixtures: [
      f('m_3a044a315fe7', '1998-05-02', 'football', 'National League, round 29', 'Hapoel Tel Aviv', 1, 0, 'Hapoel Petah Tikva', 'Bloomfield', [{name: 'Kfir Udi', minute: 76}], 'final table: Beitar 69, Hapoel Tel Aviv 68'),
      f('m_bbe359fa637b', '1998-05-02', 'football', 'the other ground, the same round', 'Hapoel Beit She’an', 2, 3, 'Beitar Jerusalem', null, [], 'remembered as “the shoelaces game”')],
    routes: ['inside', 'radio', 'told'], gates: ['7', '5'], question: 'We won. Why is nobody singing?', callback: 'the 2000 title (Four Days): whether he believes the news this time'},
  {chapter: '9B', title: 'It doesn’t end when you go up', direction: 'Work, the hall and the kiosk lead to the possible three-heading sheet; no ownership for touching it.',
    canon: 'chapter1999basket (anchor 1999-relegation)', plays: {missions: [], talks: ['seed-open', 'seed-hall', 'seed-gate5', 'seed-close']}, status: 'conversation', fixtures: [],
    season: {season: '1998/99', fact: 'A year after coming back up, Hapoel Tel Aviv’s basketball team went down again.', source: {title: 'basket.co.il — team page, seasons', url: 'https://basket.co.il/team.asp?TeamId=399&sType=p2'}},
    routes: ['inside', 'work'], gates: ['5'], question: 'People, resources, principles: does he write the list?', callback: 'the page is pinned in Rafi’s window, and corrected four days before the 2000 cup final'},
  {chapter: '10B', title: 'Sixteen years', direction: 'The ride choice and the final bring back Dad’s gesture; arriving at the penalties and listening elsewhere get distinct closure.',
    canon: 'chapter1999cup (anchor 1999-cup)', plays: {missions: ['hta-sixteen-years'], talks: []}, status: 'implemented',
    fixtures: [f('m_1497e5549422', '1999-05-19', 'football', 'State Cup final', 'Beitar Jerusalem', 1, 1, 'Hapoel Tel Aviv', 'Ramat Gan Stadium', [{name: 'Shalom Tikva', minute: 13}], 'after extra time; Hapoel won 3–1 on penalties')],
    routes: ['inside', 'late', 'outside', 'radio', 'told'], gates: ['7', '5'], question: 'Sixteen years since the last cup: who does he ride with?', callback: 'Four Days asks how he got here (canon.ts)',
    resolved: 'settled 21.12.2026 (rule archive-owner-witness, confidence 3): our goal Shalom Tikva 13′, theirs Nir Sevilia 6′; Hapoel won the shoot-out 3–1, Shimon Gershon’s kick decisive (kick by kick in the master’s `shootout`). The penalties and the victory chapter1999cup.ts plays are true; the score reaches the screen only through the archive night.'},
  {chapter: '11B-a', title: 'Four days', direction: 'Why the existing result is enough; how and with whom you arrive matters more than the score.',
    canon: 'chapter2000double part I (anchor 2000-title)', plays: {missions: ['hta-four-days'], talks: []}, status: 'implemented',
    fixtures: [f('m_e550af63bd72', '2000-05-13', 'football', 'Premier League, round 33 (the title decided)', 'Bnei Yehuda', 1, 1, 'Hapoel Tel Aviv', 'Hatikva quarter', [], 'final table: Hapoel Tel Aviv 85')],
    routes: ['inside', 'late', 'outside'], gates: ['7', '5'], question: 'A draw is enough. Who is he standing beside when it is?', callback: 'the Double, four days later (canon.ts)',
    resolved: 'settled 21.12.2026 (rule archive-owner-witness, confidence 3): played in the Hatikva quarter, Bnei Yehuda’s ground. The pitch invasion and the fighting after it are filed as a sensitive matchday record (master `matchday`). The night is played (rule life-title-night-2000, 22.12.2026): the end going over the fence is seen only as the crowd moving, he stays where he is, kept by the one beside him, and no fight is seen or said.'},
  {chapter: '11B-b', title: 'The Double', direction: 'Two-of-seven opportunity logic and decades of relationship effects; who is beside you on the way out, without a stat dump.',
    canon: 'chapter2000double part II (anchor 2000-cup)', plays: {missions: ['hta-the-double'], talks: []}, status: 'implemented',
    fixtures: [f('m_84f165f681f3', '2000-05-17', 'football', 'State Cup final', 'Beitar Jerusalem', 2, 2, 'Hapoel Tel Aviv', 'Ramat Gan Stadium', [{name: 'Dean Računica', minute: 85}, {name: 'Salim Toama', minute: 115}], '4–2 on penalties; 40,000')],
    routes: ['inside', 'late', 'outside'], gates: ['7', '5'], question: 'The Double. Who walks out beside him?', callback: 'his gates since 1999 are said back on the way out (canon.ts → gateHistory)',
    resolved: 'settled 21.12.2026 (rule archive-owner-witness, confidence 3): the final was played at Ramat Gan Stadium.'},
]

/** the cards a chapter's mission plays */
export const canonCardOf = (mission: string): CanonCard | null => HTA_CANON.find(c => c.plays.missions.includes(mission)) ?? null
/** one line of a fixture, as the archive records it (home side first), for a card after the scene */
export const fixtureLine = (x: CanonFixture): string =>
  `${x.home} ${x.score[0]}–${x.score[1]} ${x.away}${x.venue ? ` · ${x.venue}` : ''} · ${x.on.split('-').reverse().map(Number).join('.')}${x.scorers.length ? ` · ${x.scorers.map(s => s.minute === null ? s.name : `${s.name} ${s.minute}′`).join(', ')}` : ''}`
