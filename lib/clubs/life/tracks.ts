/**
 * LIFE · the club tracks — the dated night each station stands on, where that record is, and the films the directors'
 * book (1.12.2026) links to it. The station itself (its people, ways, fail kind) is the hood's
 * (`lib/life/hood/story/tracks`).
 *
 * A night is printed only as recorded: from the club's own archive file (`archive`, a path in this repository that the
 * test opens and reads the row from), or, where the archive lacks the match, from the station's own documented source in
 * the book (`book`, a URL). Nothing here is shown before the station is lived: it reaches a screen only through the
 * spoiler gate (`lib/life/hood/spoiler.ts`) as the mission's night. A film opens only after the scene (`watchAfter`),
 * and a film of another match or of the period is labelled as context.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'

export type TrackSource = {archive: string} | {book: string}
export type TrackNight = {on: string; home: string; away: string; score: [number, number]; note?: string; /** a level score settled all the same: the shoot-out, or the point that made the title */ decided?: 'won' | 'lost'; src: TrackSource; /** the competition and round as recorded */ hint?: string; /** our goals with their minutes, only where the source lists them all */ scorers?: {name: string; minute: number | null}[]; /** the archive's own match id (content/generated/match-master.json) */ matchId?: string; /** the ground as the row names it */ venue?: string; /** a second source where a rule settled part of the night (content/manual/owner-witness.json): the rule, never a person */ settled?: {title: string; url: string}}
/** match: the night itself · ours: a FAN LIFE film · context: another match or the period, labelled so */
export type TrackFilm = {yt: string; kind: 'match' | 'ours' | 'context'}
export type TrackStationRecord = {night: TrackNight | null; films: TrackFilm[]; /** where the book's own note on a night without a match row comes from */ ref?: string}

/** the club's own name in its archive rows, to know which side we were */
const US: Record<string, RegExp> = {
  olympiacos: /Olympiacos/, 'hapoel-petah-tikva': /Petah Tikva/, 'aek-athens': /AEK/, panathinaikos: /Panathinaikos/, atalanta: /Atalanta/, celtic: /Celtic/,
  'hapoel-tel-aviv': /^Hapoel Tel Aviv$/, 'st-pauli': /St\. Pauli/, 'partizan-belgrade': /Partizan/, fenerbahce: /Fenerbah/, 'raja-casablanca': /Raja/, 'zrinjski-mostar': /Zrinjski/,
}

const A = (archive: string): TrackSource => ({archive})
const n = (on: string, home: string, h: number, a: number, away: string, src: TrackSource, note?: string, more: Pick<TrackNight, 'decided' | 'hint' | 'scorers' | 'matchId' | 'venue' | 'settled'> = {}): TrackNight => ({on, home, away, score: [h, a], src, ...(note ? {note} : {}), ...more})
const m = (yt: string): TrackFilm => ({yt, kind: 'match'}), ours = (yt: string): TrackFilm => ({yt, kind: 'ours'}), ctx = (yt: string): TrackFilm => ({yt, kind: 'context'})
const OLY = 'club-packs/olympiacos/', HPT = 'club-packs/hapoel-petah-tikva/', AEK = 'club-packs/aek-athens/', PAO = 'club-packs/panathinaikos/', ATA = 'club-packs/atalanta/', CEL = 'club-packs/celtic/', STP = 'club-packs/st-pauli/', PAR = 'club-packs/partizan-belgrade/core.json', FEN = 'club-packs/fenerbahce/core.json', RAJ = 'club-packs/raja-casablanca/', ZRI = 'club-packs/zrinjski-mostar/'
/** rule archive-owner-witness: Hapoel Tel Aviv 1998–2013 records settled at the top confidence (the master cites the same) */
const WITNESS = {title: 'Rule archive-owner-witness', url: 'https://github.com/maordubel/fanlife/blob/main/docs/rules/archive-owner-witness.md'}
const DFB = 'https://datencenter.dfb.de/competitions/dfb-pokal/seasons/2005-2006/teams/fc-st-pauli'

/** who published a book link (the DFB's record, Walla Sport, Vikipoel) */
const bookOf = (url: string): string => (/dfb\.de/.test(url) ? 'DFB' : /walla\.co\.il/.test(url) ? 'Walla Sport' : /red-fans\.com/.test(url) ? 'Vikipoel' : /wikipedia\.org/.test(url) ? 'Wikipedia' : /basket\.co\.il/.test(url) ? 'Israeli Basketball League' : new URL(url).host)

/** by station mission id (`<key>-<n>`) */
export const TRACK_RECORDS: Readonly<Record<string, TrackStationRecord>> = {
  'oly-fold': {night: n('1983-09-28', 'Olympiacos', 2, 0, 'Ajax', A(OLY + 'wave-auto.json')), films: [m('4R0e2s5BC2c')]},
  'oly-dont-throw': {night: n('2024-03-07', 'Olympiacos', 1, 4, 'Maccabi Tel Aviv', A(OLY + 'core.json')), films: [m('Kw9V476d-dI'), ours('-ozy76t1ByM')]},
  'oly-unfold': {night: n('2024-03-14', 'Maccabi Tel Aviv', 1, 6, 'Olympiacos', A(OLY + 'core.json'), 'after extra time'), films: [m('yAoLDYwDxYc'), ours('tfnc4EziPxc'), ours('-ozy76t1ByM')]},
  'oly-may-slot': {night: n('2024-05-09', 'Olympiacos', 2, 0, 'Aston Villa', A(OLY + 'wave-auto.json')), films: [m('zVB8mP0PL0w'), ours('-ozy76t1ByM')]},
  'oly-hands-up': {night: n('2024-05-29', 'Olympiacos', 1, 0, 'Fiorentina', A(OLY + 'wave-c-2026-10-06.json'), 'after extra time'), films: [m('R-ffD-U9eTw'), ours('-ozy76t1ByM')]},

  'hpt-scarf': {night: n('1992-06-02', 'Hapoel Petah Tikva', 1, 0, 'Beitar Tel Aviv', A(HPT + 'wave-history-2026-10-18.json')), films: [ctx('ESgWWMsfDpQ')]},
  'hpt-final': {night: n('1992-06-09', 'Hapoel Petah Tikva', 3, 1, 'Maccabi Tel Aviv', A(HPT + 'wave-history-2026-10-18.json'), 'after extra time'), films: [m('epxfTv8GSQA')]},
  'hpt-clippings': {night: n('1992-09-02', 'Hapoel Petah Tikva', 2, 0, 'Strømsgodset', A(HPT + 'wave-history-2026-10-18.json')), films: [ctx('HSxtGgRoL0E')]},
  'hpt-rotterdam': {night: n('1992-09-16', 'Feyenoord', 1, 0, 'Hapoel Petah Tikva', A(HPT + 'wave-history-2026-10-18.json')), films: [m('Li4SjDfi3dA'), ours('HSxtGgRoL0E')]},
  'hpt-but-we-won': {night: n('1992-09-30', 'Hapoel Petah Tikva', 2, 1, 'Feyenoord', A(HPT + 'wave-history-2026-10-18.json')), films: [m('izVyZTTQUd8'), ours('HSxtGgRoL0E')]},

  'aek-empty-side': {night: n('1976-10-20', 'AEK Athens', 2, 0, 'Derby', A(AEK + 'wave-auto.json')), films: [m('oPieV5gzNgM'), ours('kFaPCogZD8w')]},
  'aek-other-room': {night: n('1976-11-03', 'Derby', 2, 3, 'AEK Athens', A(AEK + 'wave-auto.json')), films: [m('fbdUojj7sNA'), ours('kFaPCogZD8w')]},
  'aek-leaves-early': {night: n('1977-03-16', 'AEK Athens', 3, 0, 'QPR', A(AEK + 'wave-auto.json')), films: [m('Oqo3wHVux-8')]},
  'aek-return-it': {night: n('1977-04-20', 'AEK Athens', 0, 1, 'Juventus', A(AEK + 'wave-auto.json')), films: [m('gBvlE6IqwPw')]},
  'aek-six-results': {night: n('2002-10-02', 'AEK Athens', 3, 3, 'Real Madrid', A(AEK + 'wave-auto.json')), films: [m('uHzfcMchnyg'), ours('_W-P6QSj3Fs')]},

  // born 1978 (rule life-pao-born-1978): the 1971 spring is Dad's memory, so its films come only as labelled context
  'pao-circle': {night: n('1985-03-06', 'IFK Göteborg', 0, 1, 'Panathinaikos', A(PAO + 'wave-auto.json')), films: [m('Q_Rm3i0jF3o'), ctx('gPwWxwqmOXY')]},
  'pao-the-roof': {night: n('1985-09-18', 'Torino', 2, 1, 'Panathinaikos', A(PAO + 'wave-auto.json')), films: [ctx('xdsWIsbHDPo')]},
  'pao-first-to-see': {night: n('1987-12-09', 'Panathinaikos', 5, 1, 'Honvéd', A(PAO + 'wave-auto.json')), films: [ctx('QEMxE54X5vQ')]},
  'pao-the-chair': {night: n('1992-11-04', 'Juventus', 0, 0, 'Panathinaikos', A(PAO + 'wave-auto.json')), films: [ctx('q6osXPVz58Q')]},
  'pao-dads-seat': {night: n('1995-11-22', 'Panathinaikos', 2, 0, 'AaB', A(PAO + 'wave-auto.json')), films: [ctx('i2y8uy2gx54')]},
  'pao-other-side': {night: n('1999-09-26', 'AEK Athens', 1, 2, 'Panathinaikos', A(AEK + 'wave-deep-history-2026-10-08.json')), films: [ctx('Va9_UkPXoGU')]},
  'pao-first-look': {night: n('2004-05-08', 'Panathinaikos', 3, 1, 'Olympiacos', A(PAO + 'wave-parity-2026-10-06.json')), films: [m('g048UokW2iI'), ours('4rdUKojVOiE')]},
  'pao-call-me': {night: n('2008-11-26', 'Inter', 0, 1, 'Panathinaikos', A(PAO + 'wave-auto.json')), films: [m('pZOWhTlmkac'), ours('qK2p4-7SC5U')]},
  'pao-same-coat': {night: n('2022-05-11', 'Olympiacos', 1, 2, 'Panathinaikos', A(PAO + 'wave-four-clubs-2026-10-08.json')), films: [ctx('yVuApmYWKjM')]},

  'ata-first-page': {night: n('1988-04-20', 'Atalanta', 1, 2, 'Mechelen', A(ATA + 'core.json')), films: [m('iRfGFAfBsD0')]},
  'ata-other-city': {night: n('2020-02-19', 'Atalanta', 4, 1, 'Valencia CF', A(ATA + 'wave-history-2026-10-20.json')), films: [m('HyDVbmbYG2c'), ours('ft9K5YywahE')]},
  'ata-the-window': {night: n('2020-03-10', 'Valencia CF', 3, 4, 'Atalanta', A(ATA + 'wave-history-2026-10-20.json')), films: [m('SPkSH8G-bMI')]},
  'ata-dont-throw': {night: n('2020-08-12', 'Atalanta', 1, 2, 'Paris Saint-Germain', A(ATA + 'wave-history-2026-10-20.json')), films: [m('RQkTC23VM-g')]},
  'ata-third-drawing': {night: n('2024-05-22', 'Atalanta', 3, 0, 'Bayer Leverkusen', A(ATA + 'wave-history-2026-10-20.json')), films: [m('YOJPjwEfhb0')]},

  'cel-folding-chair': {night: n('1988-05-14', 'Celtic', 2, 1, 'Dundee United', A(CEL + 'wave-history-scotland.json')), films: [m('qcWKPDGh0gA'), ctx('SXaxLFMymfQ')]},
  'cel-two-names': {night: n('2002-11-14', 'Blackburn Rovers', 0, 2, 'Celtic', A(CEL + 'wave-history-scotland.json')), films: [m('Wah4lypOk9U'), ours('b5eOGZzA-ec')]},
  'cel-postcard': {night: n('2003-04-24', 'Boavista', 0, 1, 'Celtic', A(CEL + 'wave-auto.json')), films: [m('J0IIYaeS8_I'), ours('b5eOGZzA-ec')]},
  'cel-way-home': {night: n('2003-05-21', 'Celtic', 2, 3, 'FC Porto', A(CEL + 'core.json')), films: [m('mvPNakjRQyw'), ours('b5eOGZzA-ec')]},

  'stp-backwards': {night: n('1988-05-29', 'SSV Ulm 1846', 0, 1, 'FC St. Pauli', A(STP + 'wave-existing-archive-2026-10-09.json')), films: [ctx('n11QPD7nOFo')]},
  // not in the club's archive: the book's documented source (the DFB's own record of the 2005/06 cup run)
  'stp-ink-runs': {night: n('2005-12-21', 'FC St. Pauli', 4, 3, 'Hertha BSC', {book: DFB}, 'after extra time'), films: [m('bUN209Y5Edo')]},
  'stp-low-window': {night: n('2006-01-25', 'FC St. Pauli', 3, 1, 'Werder Bremen', {book: DFB}), films: [m('cmhrrPx_91c')]},
  'stp-black-card': {night: n('2006-04-12', 'FC St. Pauli', 0, 3, 'FC Bayern München', {book: DFB}), films: [m('C1L2qsRREPk')], ref: STP + 'wave-deep-history-2026-10-08.json'},
  'stp-next-hands': {night: n('2024-05-12', 'FC St. Pauli', 3, 1, 'VfL Osnabrück', A(STP + 'wave-existing-archive-2026-10-09.json')), films: [m('zH0A64dN6hA')]},

  'par-chalk': {night: n('1966-03-09', 'Partizan', 5, 0, 'Sparta Praha', A(PAR)), films: [m('4MsGdeat8Rw')]},
  'par-empty-side': {night: n('1966-04-13', 'Partizan', 2, 0, 'Man Utd', A(PAR)), films: [m('xSC9dSpznYM')]},
  'par-when-to-cheer': {night: n('1966-04-20', 'Man Utd', 1, 0, 'Partizan', A(PAR)), films: [m('G6YVpZidTa0')]},
  'par-after-the-lead': {night: n('1966-05-11', 'Real Madrid', 2, 1, 'Partizan', A(PAR)), films: [m('iKGIQLjdBm8')]},
  'par-you-explain': {night: n('2003-08-27', 'Newcastle', 0, 1, 'Partizan', A(PAR)), films: [m('reuK3MXKX9Q')]},

  'fen-busy-line': {night: n('1985-09-18', 'Bordeaux', 2, 3, 'Fenerbahçe', A(FEN)), films: [m('nSkBohWA1m0')]},
  'fen-agreed-ring': {night: n('1985-10-02', 'Fenerbahçe', 0, 0, 'Bordeaux', A(FEN)), films: [m('rvw64h_Doag')]},
  'fen-side-a': {night: n('2008-02-20', 'Fenerbahçe', 3, 2, 'Sevilla', A(FEN)), films: [m('jTLeZJ7p8L4')]},
  'fen-breaths': {night: n('2008-03-04', 'Sevilla', 3, 2, 'Fenerbahçe', A(FEN)), films: [m('OaSC-8UiKz0')]},
  'fen-dads-side': {night: n('2008-04-02', 'Fenerbahçe', 2, 1, 'Chelsea', A(FEN)), films: [m('z8cPiE1wO6Q')]},
  'fen-unsent': {night: n('2008-04-08', 'Chelsea', 2, 0, 'Fenerbahçe', A(FEN)), films: [ctx('z8cPiE1wO6Q')]},

  'raj-stamp': {night: n('2013-12-11', 'Raja CA', 2, 1, 'Auckland City', A(RAJ + 'wave-history-2026-11-13.json')), films: [m('9YYlJMBjN6Y')]},
  'raj-empty-bench': {night: n('2013-12-14', 'Raja CA', 2, 1, 'Monterrey', A(RAJ + 'wave-history-2026-11-13.json')), films: [m('37nmZGZC1Yo')]},
  'raj-two-sides': {night: n('2013-12-18', 'Raja CA', 3, 1, 'Atlético Mineiro', A(RAJ + 'wave-history-2026-11-13.json')), films: [m('urk8eaGfcQY')]},
  'raj-after-a-loss': {night: n('2013-12-21', 'Bayern Munich', 2, 0, 'Raja CA', A(RAJ + 'core.json')), films: [m('IDGu3ANxr_A')]},
  'raj-changed-hand': {night: n('2021-07-10', 'Raja CA', 2, 1, 'JS Kabylie', A(RAJ + 'wave-history-2026-11-13.json')), films: [m('-3OzZ8OJufc')]},

  // a title season, not one match: no night (the book's own source for it is recorded)
  'zri-through-the-window': {night: null, films: [ctx('M0YLgbs70mw')], ref: 'https://www.uefa.com/news-media/news/01a9-0f847135cddd-a724af7951a3-1000--zrinjski-make-mostar-proud/'},
  'zri-six-marks': {night: n('2023-08-10', 'HŠK Zrinjski Mostar', 6, 2, 'Breidablik', A(ZRI + 'wave-c-2026-10-06.json')), films: [m('qboz5DKdeRE')]},
  'zri-which-cup': {night: n('2023-08-31', 'Zrinjski', 1, 1, 'LASK', A(ZRI + 'wave-auto.json')), films: [m('Fw_t8TfR6m8')]},
  'zri-the-coat': {night: n('2023-09-21', 'HŠK Zrinjski Mostar', 4, 3, 'AZ Alkmaar', A(ZRI + 'wave-c-2026-10-06.json')), films: [m('UI07EHSzwwc'), ours('Z-m24IHgOLM'), ours('Vlbj4twpbxE')]},
  'zri-two-witnesses': {night: n('2023-12-14', 'HŠK Zrinjski Mostar', 1, 1, 'Aston Villa', A(ZRI + 'wave-c-2026-10-06.json')), films: [m('v6S7G30rAtE')]},

  // Hapoel Tel Aviv: the club's archive (content/generated/match-master.json, the Hapoel master) holds every row below;
  // the link recorded is the row's own source. Owner, 19.12.2026: "as many real scores as possible, real matches of the past".
  // 12 May 1990, the last round of Liga Artzit at Bloomfield (m_61155c6b7dc0, source Walla Sport 12.5.2020). The scorers'
  // list is not complete with minutes in the source, so no goal is placed on the clock; the whistle tells the score.
  // the winter Saturday the radio died (the owner's own story, canon 6A, anchor 1985-bj): Dad at the match in the rain, the boy at home
  'hta-the-roof': {night: n('1985-12-21', 'Beitar Jerusalem', 2, 3, 'Hapoel Tel Aviv', {book: 'https://wiki.red-fans.com/index.php?title=Special:CargoTables/Games'}, undefined, {hint: 'National League · round 9', matchId: 'm_f44834ccc3d6', venue: 'Ramat Gan Stadium', scorers: [{name: 'Moshe Sinai', minute: 27}, {name: 'Yehuda Amar', minute: 53}, {name: 'Eli Cohen', minute: 56}]}), films: []},
  'hta-how-many': {night: n('1990-05-12', 'Hapoel Tel Aviv', 6, 0, 'Maccabi Ramat Amidar', {book: 'https://sports.walla.co.il/item/3356277'}, undefined, {hint: 'Liga Artzit · last round', matchId: 'm_61155c6b7dc0'}), films: [ctx('TxhaPnb1FgI')]},
  // the two basketball nights (the hall, never the football ground: groundPick reads the points and gives no stand). The archive's
  // own rows (content/manual/basketball-matches.json): the derby at Ussishkin, league round 15, and the State Cup final
  'hta-another-home': {night: n('1991-03-11', 'Hapoel Tel Aviv', 97, 87, 'Maccabi Tel Aviv', {book: 'https://basket.co.il/team.asp?TeamId=397'}, undefined, {hint: 'Basketball · National League · round 15', matchId: 'm_251290e80910', venue: 'Ussishkin Hall'}), films: [ctx('UPSXsNoEp8Y')]},
  'hta-cup-stall': {night: n('1993-04-19', 'Hapoel Tel Aviv', 71, 65, 'Hapoel Givatayim', {book: 'https://en.wikipedia.org/wiki/Israeli_Basketball_State_Cup'}, undefined, {hint: 'Basketball · State Cup · final', matchId: 'm_f1c422a41595', venue: 'Yad Eliyahu'}), films: [ctx('I5FHT27dRgY')]},
  // Pilot C (1996–97, two gates): the derby of 19 April 1997, Liga Leumit round 26 (m_e2b4d94277c6, Vikipoel's Games
  // table): both goals with their minutes as recorded. No film of the night is linked until one is found.
  'hta-two-gates': {night: n('1997-04-19', 'Hapoel Tel Aviv', 2, 1, 'Maccabi Tel Aviv', {book: 'https://wiki.red-fans.com/index.php?title=Special:CargoTables/Games'}, undefined, {hint: 'Liga Leumit · round 26', matchId: 'm_e2b4d94277c6', scorers: [{name: 'Nissim Avitan', minute: 45}, {name: 'Sergey Pogodin', minute: 49}]}), films: []},
  // Sixteen years (10B): the State Cup final, 19 May 1999, Ramat Gan (m_1497e5549422, Vikipoel's season page). Our goal
  // (Shalom Tikva 13') and the 3-1 shoot-out are the master row's, settled 21.12.2026 under rule archive-owner-witness.
  'hta-sixteen-years': {night: n('1999-05-19', 'Beitar Jerusalem', 1, 1, 'Hapoel Tel Aviv', {book: 'https://wiki.red-fans.com/index.php/%D7%A2%D7%95%D7%A0%D7%AA_1998/99_(%D7%9B%D7%93%D7%95%D7%A8%D7%92%D7%9C)_%D7%92%D7%91%D7%99%D7%A2_%D7%94%D7%9E%D7%93%D7%99%D7%A0%D7%94_%D7%92%D7%9E%D7%A8'}, 'after extra time, 3-1 on penalties', {hint: 'State Cup · final', decided: 'won', matchId: 'm_1497e5549422', venue: 'Ramat Gan Stadium', scorers: [{name: 'Shalom Tikva', minute: 13}], settled: WITNESS}), films: [ctx('0z6DE0LL-2g')]},
  // Four days (11B-a): 13 May 2000, the small ground in the Hatikva quarter; the draw that decided the title (m_e550af63bd72)
  'hta-four-days': {night: n('2000-05-13', 'Bnei Yehuda', 1, 1, 'Hapoel Tel Aviv', {book: 'https://en.wikipedia.org/wiki/1999%E2%80%932000_Israeli_Premier_League'}, 'the title decided', {hint: 'Premier League · round 33', decided: 'won', matchId: 'm_e550af63bd72', venue: 'Hatikva quarter'}), films: [ctx('ckPwO6Xr8sI')]},
  // The Double (11B-b): the State Cup final, 17 May 2000, Ramat Gan (m_84f165f681f3): both our goals with minutes; 4-2 on penalties
  'hta-the-double': {night: n('2000-05-17', 'Beitar Jerusalem', 2, 2, 'Hapoel Tel Aviv', {book: 'https://en.wikipedia.org/wiki/1999%E2%80%932000_Israel_State_Cup'}, 'after extra time, 4-2 on penalties', {hint: 'State Cup · final', decided: 'won', matchId: 'm_84f165f681f3', venue: 'Ramat Gan Stadium', scorers: [{name: 'Dean Računica', minute: 85}, {name: 'Salim Toama', minute: 115}]}), films: [ctx('RO14bGFcD-Q'), ours('ckPwO6Xr8sI')]},
}

/**
 * The matchday card's facts of a station's night, read off the very archive row `TRACK_RECORDS` names (held field by field
 * by `tests/life-track-facts.test.ts`): the competition as the row files it, the ground the row records, and our own
 * scorers with their minutes. Whatever the row leaves out is left out here (unknown stays unknown):
 *  · a scorer list is carried only when the row names every man (a row with unnamed scorers carries none);
 *  · a competition is carried only when its name existed on the night: UEFA's own records file the 1970s UEFA Cup and the
 *    European Cup under today's names, so those labels are not printed (docs/life/ledger/OWNER-QUESTIONS.md asks the owner);
 *  · no venue is guessed from the home side.
 */
export type TrackFacts = {comp?: string; venue?: string; scorers?: readonly [string, number | null][]}
export const TRACK_FACTS: Readonly<Record<string, TrackFacts>> = {
  'oly-fold': {scorers: [['Nikos Anastopoulos', 94], ['Nikos Anastopoulos', 118]]},
  'oly-dont-throw': {comp: 'UEFA Conference League round of 16, first leg', venue: 'Karaiskakis Stadium, Piraeus'},
  'oly-unfold': {comp: 'UEFA Conference League round of 16, second leg', venue: 'TSC Arena, Backa Topola', scorers: [['Daniel Podence', 10], ['Kostas Fortounis', 36], ['Ayoub El Kaabi', 48], ['Ayoub El Kaabi', 65], ['Stevan Jovetic', 93], ['Youssef El Arabi', 103]]},
  'oly-may-slot': {comp: 'UEFA Conference League', scorers: [['Ayoub El Kaabi', 10], ['Ayoub El Kaabi', 78]]},
  'oly-hands-up': {comp: 'UEFA Europa Conference League final', venue: 'Agia Sophia Stadium (OPAP Arena), Athens', scorers: [['Ayoub El Kaabi', 116]]},
  'hpt-scarf': {comp: 'Israel State Cup'}, 'hpt-final': {comp: 'Israel State Cup'},
  'hpt-clippings': {comp: 'UEFA Cup Winners Cup'}, 'hpt-rotterdam': {comp: 'UEFA Cup Winners Cup'}, 'hpt-but-we-won': {comp: 'UEFA Cup Winners Cup'},
  'aek-empty-side': {scorers: [['Walter Wagner', 65], ['Walter Wagner', 69]]},
  'aek-other-room': {scorers: [['Panagiotis Nikoloudis', 64], ['Tassos Constantinou', 79], ['Walter Wagner', 85]]},
  'aek-leaves-early': {scorers: [['Thomas Mavros', 8], ['Thomas Mavros', 65], ['Mimis Papaioannou', 82]]},
  'aek-return-it': {},
  'aek-six-results': {comp: 'UEFA Champions League', scorers: [['Vasilis Tsiartas', 6], ['Christos Maladenis', 25], ['Demis Nikolaidis', 28]]},
  'pao-circle': {scorers: [['Dimitrios Saravakos', 50]]},
  // filed under a later competition's name (the 1985 UEFA Cup), so no label is printed
  'pao-the-roof': {scorers: [['Dimitrios Saravakos', 51]]},
  'pao-first-to-see': {scorers: [['Evangelos Vlachos', 22], ['Evangelos Vlachos', 37], ['Konstantinos Antoniou', 55], ['Konstantinos Mavridis', 65], ['Kostas Batsinilas', 82]]},
  // the row files the 1992 UEFA Cup night under the later competition's name, so no label is printed
  'pao-the-chair': {},
  'pao-dads-seat': {comp: 'UEFA Champions League', scorers: [['Alexandros Alexoudis', 1], ['Georgios Georgiadis', 38]]},
  'pao-first-look': {comp: 'Greek Cup final'},
  'pao-call-me': {comp: 'UEFA Champions League', scorers: [['Josu Sarriegi', 69]]},
  'pao-other-side': {comp: 'Greek league'}, 'pao-same-coat': {comp: 'Super League play-offs'},
  'ata-first-page': {comp: 'European Cup Winners\' Cup', scorers: [['Oliviero Garlini', 39]]},
  'ata-other-city': {comp: 'UEFA Champions League 2019/20'}, 'ata-the-window': {comp: 'UEFA Champions League 2019/20'}, 'ata-dont-throw': {comp: 'UEFA Champions League 2019/20'},
  'ata-third-drawing': {comp: 'UEFA Europa League 2023/24'},
  'cel-folding-chair': {comp: 'Scottish Cup (Final)', venue: 'Hampden Park'},
  'cel-two-names': {comp: 'UEFA Cup (R2 Leg2)'},
  'cel-postcard': {scorers: [['Henrik Larsson', 79]]},
  'cel-way-home': {comp: 'UEFA Cup final'},
  'stp-backwards': {comp: '2-bundesliga'}, 'stp-next-hands': {comp: '2-bundesliga'},
  'par-chalk': {comp: 'European Cup', venue: 'Jugoslavenska Narodna Armija', scorers: [['Vladimir Kovačević', 4], ['Velibor Vasović', 23], ['Vladimir Kovačević', 29], ['Mustafa Hasanagić', 35], ['Mustafa Hasanagić', 71]]},
  'par-empty-side': {comp: 'European Cup', venue: 'Jugoslavenska Narodna Armija', scorers: [['Mustafa Hasanagić', 46], ['Radoslav Bečejac', 58]]},
  'par-when-to-cheer': {comp: 'European Cup', venue: 'Old Trafford'},
  'par-after-the-lead': {comp: 'European Cup', venue: 'King Baudouin Stadium', scorers: [['Velibor Vasović', 55]]},
  'par-you-explain': {comp: 'UEFA Champions League', venue: 'St James\' Park', scorers: [['Ivica Iliev', 50]]},
  'fen-busy-line': {comp: 'European Cup', venue: 'Stade Chaban-Delmas', scorers: [['Selcuk Yula', 21], ['Senol Çorlu', 59], ['Hüseyin Çakiroglu', 77]]},
  'fen-agreed-ring': {comp: 'European Cup', venue: 'Fİ-YAPI Inönü Stadyumu'},
  // the row lists every goal of the night and marks an own goal (Edu Dracena's, 23', Sevilla's): ours are the three it does not
  'fen-side-a': {comp: 'UEFA Champions League', venue: 'Fenerbahçe Şükrü Saracoğlu Spor Kompleksi', scorers: [['Mateja Kežman', 17], ['Diego Lugano', 57], ['Semih Şentürk', 87]]},
  'fen-breaths': {comp: 'UEFA Champions League', venue: 'Estadio Ramón Sánchez-Pizjuán', scorers: [['Deivid', 20], ['Deivid', 79]]},
  // Deivid's own goal (13', Chelsea's) is marked in the row; ours are Kazım Richards and Deivid himself
  'fen-dads-side': {comp: 'UEFA Champions League', venue: 'Fenerbahçe Şükrü Saracoğlu Spor Kompleksi', scorers: [['Colin Kazım Richards', 65], ['Deivid', 81]]},
  'fen-unsent': {comp: 'UEFA Champions League', venue: 'Stamford Bridge'},
  // Raja's rows name the scorers without minutes: the names are carried, the minutes stay unknown (GOLD 12)
  'raj-stamp': {comp: 'FIFA Club World Cup play-off', venue: 'Stade d\'Agadir, Agadir', scorers: [['Mouhcine Iajour', null], ['Abdelilah Hafidi', null]]},
  'raj-empty-bench': {comp: 'FIFA Club World Cup quarter-final', venue: 'Stade d\'Agadir, Agadir'},
  'raj-two-sides': {comp: 'FIFA Club World Cup semi-final', venue: 'Stade de Marrakech, Marrakesh', scorers: [['Mouhcine Iajour', null], ['Mohsine Moutouali', null], ['Vianney Mabidé', null]]},
  'raj-after-a-loss': {comp: 'FIFA Club World Cup final'},
  'raj-changed-hand': {comp: 'CAF Confederation Cup final', venue: 'Stade de l\'Amitié, Cotonou', scorers: [['Soufiane Rahimi', null], ['Ben Malango', null]]},
  'zri-six-marks': {comp: 'UEFA Europa League, Third Qualifying Round, First Leg', venue: 'Stadion Pod Bijelim Brijegom, Mostar', scorers: [['Tomislav Kiš', 2], ['Matija Malekinušić', 21], ['Tomislav Kiš', 30], ['Nemanja Bilbija', 33], ['Matija Malekinušić', 40], ['Antonio Ivančić', 55]]},
  'zri-which-cup': {comp: 'UEFA Europa League', scorers: [['Nemanja Bilbija', 38]]},
  'zri-the-coat': {comp: 'UEFA Europa Conference League, Group E', venue: 'Stadion Pod Bijelim Brijegom, Mostar', scorers: [['Zvonimir Kožulj', 48], ['Josip Ćorluka', 68], ['Aldin Hrvanović', 71], ['Zvonimir Kožulj', 81]]},
  'zri-two-witnesses': {comp: 'UEFA Europa Conference League, Group E', venue: 'Stadion Pod Bijelim Brijegom, Mostar', scorers: [['Matija Malekinušić', 87]]},
}

/** Hapoel Tel Aviv's 1983 opening: the book's film of the year, a context link after the opening, never during it */
export const HTA_OPENING_FILM: TrackFilm = ctx('OWzhIseBIwk')

/**
 * THE WORKER's registry stations for Hapoel Tel Aviv (the book's list), and what plays each one in the hood today:
 * `opening` the 1983 film · `life:<mission>` a chapter of the written life · `track:<id>` a station of this track ·
 * null: not played yet (the round's report lists them).
 */
export const HTA_REGISTRY: readonly {id: string; unit: string; plays: string | null}[] = [
  {id: '1983', unit: 'opening', plays: 'opening'},
  {id: 'a2-alley', unit: 'A2', plays: null}, {id: 'a4-shirt', unit: 'A4', plays: 'life:six-short'}, {id: 'a5-first', unit: 'A5', plays: 'life:the-way-in'},
  {id: 'a6-radio', unit: 'A6', plays: 'track:hta-the-roof'}, {id: 'a7-week', unit: 'A7', plays: null}, {id: '1986', unit: 'A8', plays: 'life:the-way-in'},
  {id: '1990', unit: 'B1', plays: 'track:hta-how-many'}, {id: '1991', unit: 'B2', plays: 'track:hta-another-home'}, {id: 'a3-hall', unit: 'B2b', plays: null},
  {id: '1993-cup', unit: 'B3', plays: 'track:hta-cup-stall'}, {id: '1993-galil', unit: 'B4', plays: null}, {id: '1995-sinai', unit: 'B5', plays: null}, {id: '1996-army', unit: 'B6', plays: null},
  {id: '1997-basket', unit: 'B7', plays: null}, {id: '1998-laces', unit: 'B8', plays: null}, {id: '1999-basket', unit: 'B9', plays: null}, {id: '1999-cup', unit: 'B10', plays: 'track:hta-sixteen-years'},
  {id: '2000-title', unit: 'B11a', plays: 'track:hta-four-days'}, {id: '2000-double', unit: 'B11b', plays: 'track:hta-the-double'}, {id: '2000-bridge', unit: 'B00-B02', plays: null},
  {id: '2000-team', unit: 'Y01-Y05', plays: null}, {id: '2001-terrace', unit: 'T01', plays: null}, {id: '2002-europe', unit: 'E01-E05', plays: null}, {id: '2002-desk', unit: 'J01', plays: null},
  {id: '2006-home', unit: 'H01-H04', plays: null}, {id: '2006-desk', unit: 'J02', plays: null}, {id: '2007-table', unit: 'U01', plays: null}, {id: '2007-registered', unit: 'U02-U03', plays: null},
  {id: '2007-key', unit: 'U04', plays: null}, {id: '2009-up', unit: 'U05', plays: null}, {id: '2010-cup', unit: 'D01-D04', plays: null}, {id: '2010-teddy', unit: 'D05-D09', plays: null},
  {id: '2010-qualify', unit: 'C01-C02', plays: null}, {id: '2010-friends', unit: 'I01-I03', plays: null}, {id: '2010-anthem', unit: 'C03-C07', plays: null}, {id: '2011-people', unit: 'L01-L03', plays: null},
  {id: '2012-cups', unit: 'N01', plays: null}, {id: '2012-five', unit: 'N02-N04', plays: null}, {id: '2012-terrace', unit: 'T02', plays: null}, {id: '2013-household', unit: 'L04-L06', plays: null},
  {id: '2015-newhall', unit: 'N05-N06', plays: null}, {id: '2016-crisis', unit: 'P01-P04', plays: null}, {id: '2017-after', unit: 'P05-P07', plays: null}, {id: '2017-distance', unit: 'K01-K03', plays: null},
  {id: '2018-return', unit: 'R01-R02', plays: null}, {id: '2019-armchair', unit: 'A01-A03', plays: null}, {id: '2021-losses', unit: 'R03-R05', plays: null}, {id: '2021-promises', unit: 'L07-L09', plays: null},
  {id: '2021-suitcase', unit: 'X01', plays: null}, {id: '2023-tournament', unit: 'Z01-Z03', plays: null}, {id: '2023-abroad', unit: 'X02-X03', plays: null}, {id: '2023-quiet', unit: 'Z04-Z05', plays: null},
  {id: '2023-visit', unit: 'X04', plays: null}, {id: '2024-terrace', unit: 'T03', plays: null}, {id: '2024-lina', unit: 'I04', plays: null}, {id: '2024-home', unit: 'H24a-H24c', plays: null},
  {id: '2025-eurocup', unit: 'Z06-Z07', plays: null}, {id: '2025-interview', unit: 'J03', plays: null}, {id: '2025-owner', unit: 'O01-O05', plays: null}, {id: '2025-abroad', unit: 'X05', plays: null},
  {id: '2026-plan', unit: 'F00-F01', plays: null}, {id: '2026-finale', unit: 'F02-F04', plays: null},
]

/** a station's night as the hood reads every night (an archive row's shape), keyed by mission id; only this club's */
export function trackNights(club: string, missions: readonly string[] = Object.keys(TRACK_RECORDS)): Record<string, ArchiveRef> {
  const us = US[club], out: Record<string, ArchiveRef> = {}
  if (!us) return out
  for (const id of missions) {
    const r = TRACK_RECORDS[id], x = r?.night
    if (!x || !(us.test(x.home) || us.test(x.away))) continue
    const [h, a] = x.score, side = us.test(x.home) ? 'home' : 'away', ours = side === 'home' ? h : a, theirs = side === 'home' ? a : h
    const url = 'book' in x.src ? x.src.book : null
    const f = TRACK_FACTS[id] ?? {}
    // the record's own hint and scorers first (the pilots), then the station's matchday facts read off its archive row;
    // our scorers reach the live match only when every one of our goals is named (liveMatch.ts never guesses one)
    const listed = x.scorers ?? f.scorers?.map(([name, minute]) => ({name, minute}))
    const scorers = listed && listed.length === ours ? listed : null
    out[id] = {factId: x.matchId ? `${club}:match-${x.matchId}` : `track:${id}`, title: `${x.home} ${h}-${a} ${x.away}${x.note ? ` (${x.note})` : ''}${(x.venue ?? f.venue) ? `, ${x.venue ?? f.venue}` : ''}`, on: x.on, year: Number(x.on.slice(0, 4)), precision: 'day', hint: x.hint ?? f.comp ?? '', locale: 'en',
      sources: [{title: 'archive' in x.src ? x.src.archive : bookOf(x.src.book), publisher: 'archive' in x.src ? 'FAN LIFE archive' : bookOf(x.src.book), url}, ...(x.settled ? [{title: x.settled.title, publisher: 'FAN LIFE archive', url: x.settled.url}] : [])],
      match: {home: x.home, away: x.away, homeGoals: h, awayGoals: a, us: side, result: ours > theirs ? 'won' : ours < theirs ? 'lost' : 'drew', ...(x.decided ? {decided: x.decided} : {}), note: x.note ?? null,
        ...(scorers ? {detail: {scorers, lineup: [], bench: []}} : {})}}
  }
  return out
}

/** the films of a station, only once he has lived it; a film of another night says so */
export function watchAfter(id: string, lived: boolean): TrackFilm[] {
  return lived ? TRACK_RECORDS[id]?.films ?? [] : []
}
