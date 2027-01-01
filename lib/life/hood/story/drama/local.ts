/**
 * LIFE · the hood — the drama layer's LOCAL words (research manual §2.5 and §8, club adaptation matrix; owner 17.12.2026).
 *
 * The authored dramas and check-ins are written once for every club. Where a line gains from the club's own street, it
 * carries a placeholder, and this file fills it per club (and per year, where the record changes with the years):
 *
 *   {ground}     the end the club's supporters call their own, in the hero's year; "the ground" where no source names one
 *   {stadium}    the ground the club played at that year, by the name the city map uses
 *   {district}   the family's district (the street itself is the story's)
 *   {city}       the club's city
 *   {walk}       the matchday walk to the ground, where a source draws it; "the walk to the ground" otherwise
 *   {transport}  the way supporters ride to the ground, where the club's pack documents it; "the bus" otherwise
 *   {coins}      the money in his pocket, by the country and the year (story/feel/era.ts); "coins" where none is sourced
 *   {paper}      the sports paper: no club's pack names one yet, so "the paper" everywhere
 *   {derby}      the rival, only where the pack approves one (core.json `rivals`, or world.json); "the old rivals" otherwise
 *   {colour}     the club's colour word (worker.ts CLUB_COLOUR, shared with THE WORKER's ported talks)
 *   {bite}       the matchday food the pack documents (a ritual); "something hot" otherwise
 *
 * Every value is read from the repository's own club data (city profiles `city/<club>.ts` and their words, club packs
 * `club-packs/<club>/world.json` and `core.json`, era money `story/feel/era.ts`), from the owner's own city walk for
 * Hapoel Tel Aviv and Panathinaikos (PR #816, `claude/life-city-walk`, 17.12.2026: values cited, nothing copied), or is a
 * neutral English fallback; the source of each sits beside it. Nothing of Hapoel Tel Aviv (its dates, venues,
 * basketball, people) is lent to another club. Every value is written to sit mid-sentence. Pure.
 */
import {CITY_WORDS} from '../../city/city-words'
import {cityOf, groundAt, inYears, CITY_TODAY} from '../../city'
import {oakaYear} from '../../rivals/ground'
import {moneyOf} from '../feel/era'
import {CLUB_COLOUR} from './worker'

export const LOCAL_KEYS = ['ground', 'stadium', 'district', 'city', 'walk', 'transport', 'coins', 'paper', 'derby', 'colour', 'bite'] as const
export type LocalKey = (typeof LOCAL_KEYS)[number]
export type LocalVars = Record<LocalKey, string>

/** the neutral English every club falls back to */
export const LOCAL_FALLBACK: Readonly<LocalVars> = {ground: 'the ground', stadium: 'the ground', district: 'the neighbourhood', city: 'the town', walk: 'the walk to the ground',
  transport: 'the bus', coins: 'coins', paper: 'the paper', derby: 'the old rivals', colour: 'club', bite: 'something hot'}

/** a city-map word said mid-sentence: “The Jungle” → “the Jungle”; `the` adds the article a bare name needs */
const said = (key: string, the = false): string | null => {
  const v = CITY_WORDS[key]
  if (!v) return null
  return v.startsWith('The ') ? `the ${v.slice(4)}` : the ? `the ${v}` : v
}

type Era = {from?: number; to?: number; v: string}
type Valued = {v: string | readonly Era[]; src: string}
/** the value of the hero's year; a year no era covers takes the fallback */
const pick = (v: string | readonly Era[], year: number | null, fallback: string): string => typeof v === 'string' ? v : v.find(e => inYears(e, year ?? CITY_TODAY))?.v ?? fallback

/**
 * {ground}: the stand of the city profile that the club's own data names as the supporters' end. It is said only in the
 * years that stand is there (the profile's ground era and the stand's own years), so AEK's Gate 21 is gone in the
 * Olympic Stadium years and Celtic's Jungle after 1993.
 */
const END: Readonly<Record<string, {stand: string; the?: true; say?: string; src: string}>> = {
  'hapoel-tel-aviv': {stand: 'gate-5', src: 'club-packs/hapoel-tel-aviv/world.json terrace (Gate 5, the Bloomfield end where the loudest stand); city/hapoel-tel-aviv.ts; PR #816 walk ends at Bloomfield'},
  'aek-athens': {stand: 'gate-21', src: 'club-packs/aek-athens/world.json terrace (Gate 21, Original 21); city/aek-athens.ts (Nikos Goumas, Agia Sophia; not the Olympic Stadium)'},
  panathinaikos: {stand: 'gate-13', src: 'club-packs/panathinaikos/world.json terrace (Gate 13 at Leoforos); city/panathinaikos.ts; PR #816 walk ends at Leoforos'},
  olympiacos: {stand: 'gate-7', src: 'club-packs/olympiacos/world.json terrace (Gate 7); city/olympiacos.ts (Karaiskakis, from 1964)'},
  celtic: {stand: 'jungle', src: 'club-packs/celtic/world.json culture (the north terrace, known to fans as the Jungle until 1994); city/celtic.ts (1966–1993)'},
  'zrinjski-mostar': {stand: 'stajanje', say: 'the Standing Tribune', src: 'club-packs/zrinjski-mostar/world.json terrace (the Standing Tribune, the east end, 1994–2023); city/zrinjski-mostar.ts'},
  'partizan-belgrade': {stand: 'jug', the: true, src: 'city/partizan-belgrade.ts stand `jug` (sources: Grobari, Partizan Stadium)'},
  atalanta: {stand: 'curva-nord', the: true, src: 'city/atalanta.ts stand `curva-nord` (source: Gewiss Stadium)'},
  // hapoel-petah-tikva, st-pauli, fenerbahce, raja-casablanca: no source names the supporters' own end → "the ground"
}
/** {stadium}: the city map's name for the ground; these two need the article mid-sentence */
const STADIUM_THE: ReadonlySet<string> = new Set(['oaka', 'neo-faliro-velodrome'])
/** {stadium} is said from these years only: Zrinjski was banned for decades and came home to Bijeli Brijeg on its revival in 1992
 * (club-packs/zrinjski-mostar/world.json flavour); before it the ground was not the club's, so the line keeps “the ground” */
const STADIUM_FROM: Readonly<Record<string, number>> = {'zrinjski-mostar': 1992}

/** {district}: where the city profile's home is not the one the owner chose */
const DISTRICT: Readonly<Record<string, Valued>> = {
  // owner, 17.12.2026 (PR #816, scripts/life/city/district.ts ROUTES): "the home between Ussishkin and Bloomfield, around Bograshov – Shalom Aleichem"
  'hapoel-tel-aviv': {v: 'Bograshov', src: 'PR #816 (owner 17.12.2026: home around Bograshov – Shalom Aleichem); this branch’s city profile still says Shapira'},
}

/** {walk}: the matchday walk to the ground */
const WALK: Readonly<Record<string, Valued>> = {
  // PR #816: Bograshov → the promenade → Charles Clore → Jaffa → Bloomfield, "the walk on the promenade, not Kibbutz Galuyot"
  'hapoel-tel-aviv': {v: 'the walk along the promenade to Jaffa', src: 'PR #816 route (owner 17.12.2026); club-packs/hapoel-tel-aviv/world.json culture (before the light rail, the walk to Bloomfield ran along the promenade)'},
  panathinaikos: {v: 'the walk along Alexandras Avenue', src: 'PR #816 route (owner 17.12.2026: Ampelokipoi → Alexandras → Leoforos); world.json culture (the ground at 160 Alexandras Avenue, the streets fill with green)'},
  // Perissos is the Nea Filadelfeia walk: not in the Olympic Stadium years
  'aek-athens': {v: [{to: 2003, v: 'the walk up from Perissos'}, {from: 2022, v: 'the walk up from Perissos'}], src: 'club-packs/aek-athens/world.json culture (Metro Line 1 to Perissos, then ten to fifteen minutes on foot); city/aek-athens.ts ground eras'},
  olympiacos: {v: 'the walk from Faliro station', src: 'club-packs/olympiacos/world.json culture (Faliro station, a few minutes’ walk from Karaiskakis)'},
  celtic: {v: 'the walk along the Gallowgate', src: 'club-packs/celtic/world.json culture (the pubs on the Gallowgate, north of Celtic Park, fill with home supporters)'},
  'st-pauli': {v: 'the walk past the Heiligengeistfeld', src: 'club-packs/st-pauli/world.json ground (beside the Heiligengeistfeld, close to the Reeperbahn)'},
  // Zrinjski came home to Bijeli Brijeg only on its revival in 1992 (world.json flavour): before it, nothing of the ground is said
  'zrinjski-mostar': {v: [{from: 1992, v: 'the climb up to Bijeli Brijeg'}], src: 'club-packs/zrinjski-mostar/world.json culture (from the west bank, an uphill walk of about fifteen minutes); flavour (revived in 1992, home to Bijeli Brijeg)'},
}

/** {transport}: how supporters ride to the ground, as the club's pack documents it */
const TRANSPORT: Readonly<Record<string, Valued>> = {
  'hapoel-tel-aviv': {v: 'the bus', src: 'world.json culture (bus 25 stops beside Bloomfield); THE WORKER chapter1993cup (the organiser’s bus)'},
  'aek-athens': {v: [{to: 2003, v: 'Metro Line 1'}, {from: 2022, v: 'Metro Line 1'}], src: 'club-packs/aek-athens/world.json culture (Metro Line 1 to Perissos: the Nea Filadelfeia grounds)'},
  olympiacos: {v: 'Metro Line 1', src: 'club-packs/olympiacos/world.json culture (Metro Line 1 to Faliro)'},
  // the Ampelokipi stop is on Athens Metro Line 3, open from January 2000 (en.wikipedia.org/wiki/Line_3_(Athens_Metro)); before it, the bus
  panathinaikos: {v: [{from: 2000, v: 'the metro'}, {v: 'the bus'}], src: 'club-packs/panathinaikos/world.json culture (nearest metro stop: Ampelokipi); PR #816 (Ampelokipoi)'},
  celtic: {v: 'the bus', src: 'club-packs/celtic/world.json culture (buses 43 and 64 from the city centre to Celtic Park)'},
  'st-pauli': {v: 'the U-Bahn', src: 'club-packs/st-pauli/world.json culture (fans ride the U-Bahn to St. Pauli station)'},
  // zrinjski-mostar: the pack documents a walk, not a ride → the neutral bus; the others document none
}

/** {derby}: the approved rival, as the pack writes the name */
const DERBY: Readonly<Record<string, Valued>> = {
  'aek-athens': {v: 'Olympiacos', src: 'club-packs/aek-athens/core.json rivals r-olympiacos (approved, confidence 3)'},
  panathinaikos: {v: 'Olympiacos', src: 'club-packs/panathinaikos/core.json rivals w-r-olympiacos (approved, 3); world.json culture (the derby of the eternal enemies)'},
  olympiacos: {v: 'Panathinaikos', src: 'club-packs/olympiacos/world.json culture (the match with Panathinaikos, the derby of the eternal enemies)'},
  celtic: {v: 'Rangers', src: 'club-packs/celtic/core.json rivals r-rangers (approved, 3: the Old Firm)'},
  'st-pauli': {v: 'Hamburger SV', src: 'club-packs/st-pauli/core.json rivals r-hamburger-sv (approved, 3: the Hamburg derby)'},
  'partizan-belgrade': {v: 'Red Star Belgrade', src: 'club-packs/partizan-belgrade/core.json rivals city-derby (approved, 2: the Eternal Derby)'},
  fenerbahce: {v: 'Galatasaray', src: 'club-packs/fenerbahce/core.json rivals city-derby (approved, 2: the Istanbul derby)'},
  'raja-casablanca': {v: 'Wydad AC', src: 'club-packs/raja-casablanca/core.json rivals r-wydad (approved, 2: the Casablanca derby)'},
  atalanta: {v: 'Brescia', src: 'club-packs/atalanta/core.json rivals r-desk (approved, 2: Brescia Calcio, chosen by the owner)'},
  // hapoel-tel-aviv, hapoel-petah-tikva, zrinjski-mostar: no rival approved in the pack → "the old rivals"
}

/** {bite}: the matchday food the pack documents */
const BITE: Readonly<Record<string, Valued>> = {
  'hapoel-tel-aviv': {v: 'sunflower seeds', src: 'club-packs/hapoel-tel-aviv/world.json culture (sunflower seeds through the match)'},
  'hapoel-petah-tikva': {v: 'sunflower seeds', src: 'club-packs/hapoel-petah-tikva/world.json culture (sunflower seeds through the match)'},
  'aek-athens': {v: 'a souvlaki', src: 'club-packs/aek-athens/world.json culture (gyros and souvlaki are the matchday food)'},
  panathinaikos: {v: 'a souvlaki', src: 'club-packs/panathinaikos/world.json culture (gyros and souvlaki)'},
  olympiacos: {v: 'a souvlaki', src: 'club-packs/olympiacos/world.json culture (gyros and souvlaki)'},
  celtic: {v: 'a pie', src: 'club-packs/celtic/world.json culture (concourse kiosks sell pies and hot dogs)'},
  'st-pauli': {v: 'a wurst', src: 'club-packs/st-pauli/world.json culture (wurst stalls outside the Millerntor)'},
  'zrinjski-mostar': {v: 'something from the bakery', src: 'club-packs/zrinjski-mostar/world.json culture (the many bakeries feed the crowd)'},
}

/** {coins}: the money's plural noun, by the era money key (story/feel/era.ts MONEY_WORDS) */
const COIN_NOUN: Readonly<Record<string, string>> = {'era.money.coins': 'coins', 'era.money.shekel': 'shekels', 'era.money.drachma': 'drachmas', 'era.money.lira': 'lire',
  'era.money.euro': 'euros', 'era.money.mark': 'marks', 'era.money.pound': 'pounds', 'era.money.dirham': 'dirhams', 'era.money.egp': 'pounds', 'era.money.km': 'marks', 'era.money.dinar': 'dinars'}
const coinsOf = (club: string, country: string | null | undefined, year: number | null): string => {
  // Mostar before the convertible mark (1998): which money a family on the west bank counted in is a sensitive question
  // the club's data does not settle, so the line stays neutral (research §8: verify, no simplistic stereotypes)
  if (club === 'zrinjski-mostar' && (year === null || year < 1998)) return 'coins'
  return COIN_NOUN[moneyOf(1, country, year).key] ?? 'coins'
}

/** the three Athens clubs' seasons at the Olympic Stadium (rivals/ground.ts): the electric railway's Irini station was opened for it in 1982
 *  (docs/life/oaka-reference.md), and no end of it is known to have been theirs by name */
const AT_OAKA: Pick<LocalVars, 'ground' | 'stadium' | 'walk' | 'transport'> = {ground: 'the ground', stadium: 'the Olympic Stadium', walk: 'the walk from Irini station', transport: 'the electric'}

/** the local words for a club in the hero's year (`year` null: the record's today, money neutral) */
export function localVars(club: string, o: {country?: string | null; year?: number | null} = {}): LocalVars {
  const year = o.year ?? null
  const p = cityOf(club)
  const out: LocalVars = {...LOCAL_FALLBACK}
  if (p) {
    const g = groundAt(p, year)
    if ((year ?? CITY_TODAY) >= (STADIUM_FROM[club] ?? -Infinity)) out.stadium = said(`city.ground.${g.id}`, STADIUM_THE.has(g.id)) ?? out.stadium
    out.district = said(`city.place.${p.home.id}`) ?? out.district
    out.city = said(`city.town.${p.city}`) ?? out.city
    const end = END[club], st = end ? g.stands.find(s => s.id === end.stand) : undefined
    if (end && st && (!st.years || inYears(st.years, year ?? CITY_TODAY))) out.ground = end.say ?? said(`city.stand.${st.id}`, end.the) ?? out.ground
  }
  const tables: [LocalKey, Readonly<Record<string, Valued>>][] = [['district', DISTRICT], ['walk', WALK], ['transport', TRANSPORT], ['derby', DERBY], ['bite', BITE]]
  for (const [k, t] of tables) { const row = t[club]; if (row) out[k] = pick(row.v, year, out[k]) }
  if (oakaYear(club, year)) Object.assign(out, AT_OAKA)
  if (CLUB_COLOUR[club]) out.colour = CLUB_COLOUR[club]!
  out.coins = coinsOf(club, o.country, year)
  return out
}

/** the city map's key of the club's own end in a year (`city.stand.<id>`, translated in he/el), or null where no source
 *  names one, the stand is not there that year, or the end is only an English phrase (`say`) */
export function endStandKey(club: string, year: number | null = null): string | null {
  const p = cityOf(club), end = END[club]
  if (!p || !end || end.say || oakaYear(club, year)) return null
  const st = groundAt(p, year).stands.find(s => s.id === end.stand)
  return st && (!st.years || inYears(st.years, year ?? CITY_TODAY)) ? `city.stand.${st.id}` : null
}

/** where each club's value comes from (the report and the coverage ledger read it) */
export function localSources(club: string): Record<LocalKey, string> {
  const p = cityOf(club)
  const city = p ? `lib/life/hood/city/${club}.ts + city/city-words.ts` : 'fallback (no city profile)'
  return {
    ground: END[club]?.src ?? 'fallback: no source names the supporters’ end',
    stadium: p ? `${city} (ground by era)${STADIUM_FROM[club] ? `; said from ${STADIUM_FROM[club]} (world.json flavour)` : ''}` : city,
    district: DISTRICT[club]?.src ?? (p ? `${city} (home district, basis: design)` : city),
    city,
    walk: WALK[club]?.src ?? 'fallback: no documented walk',
    transport: TRANSPORT[club]?.src ?? 'fallback: no documented ride',
    coins: 'lib/life/hood/story/feel/era.ts (money by country and decade; registry country)',
    paper: 'fallback: no sports paper in the club data',
    derby: DERBY[club]?.src ?? 'fallback: no approved rival',
    colour: CLUB_COLOUR[club] ? 'lib/life/hood/story/drama/worker.ts CLUB_COLOUR' : 'fallback',
    bite: BITE[club]?.src ?? 'fallback: no documented matchday food',
  }
}

/** a line with the club's words in it (a placeholder that is not local is left for the caller's own vars) */
export const fillLocal = (t: string, v: Readonly<Record<string, string>>): string => t.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m)
