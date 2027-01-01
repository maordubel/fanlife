/**
 * LIFE · THE CLUB'S OWN WORDS, IN THE LANGUAGE ON THE GLASS. The drama layer fills `{stadium}`, `{walk}` and the rest from
 * `story/drama/local.ts`, whose values are English and sit mid-sentence. Until 31.12.2026 they stood in English inside a
 * Hebrew or a Greek line ("תיקח the bus"). Each value has its key here; he.json and el.json hold it in the form its lines ask
 * for: Hebrew without the article where a prefix stands before the hole, Greek in the neuter after «το» and «στο». A name with
 * no key of its own is read from the city map's words, a rival from the archive's. Pure.
 */
import {CITY_WORDS} from './city/city-words'

export const LOCAL_WORDS: Readonly<Record<string, string>> = {
  'local.ground.the-ground': 'the ground',
  'local.ground.gate-5': 'Gate 5',
  'local.ground.gate-7': 'Gate 7',
  'local.ground.gate-13': 'Gate 13',
  'local.ground.gate-21': 'Gate 21',
  'local.ground.the-standing-tribune': 'the Standing Tribune',
  'local.ground.the-curva-nord': 'the Curva Nord',
  'local.ground.the-jungle': 'the Jungle',
  'local.ground.the-jug': 'the Jug',
  'local.stadium.the-ground': 'the ground',
  'local.stadium.the-municipal-ground': 'the municipal ground',
  'local.stadium.the-neo-faliro-velodrome': 'the Neo Faliro Velodrome',
  'local.stadium.leoforos': 'Leoforos',
  'local.stadium.nikos-goumas': 'Nikos Goumas',
  'local.stadium.agia-sophia': 'Agia Sophia',
  'local.stadium.the-olympic-stadium': 'the Olympic Stadium',
  'local.district.the-neighbourhood': 'the neighbourhood',
  'local.district.the-old-moshava': 'the old moshava',
  'local.district.the-old-medina': 'the old medina',
  'local.city.the-town': 'the town',
  'local.walk.the-walk-to-the-ground': 'the walk to the ground',
  'local.walk.the-walk-along-the-promenade-to-jaffa': 'the walk along the promenade to Jaffa',
  'local.walk.the-walk-along-alexandras-avenue': 'the walk along Alexandras Avenue',
  'local.walk.the-walk-up-from-perissos': 'the walk up from Perissos',
  'local.walk.the-walk-from-faliro-station': 'the walk from Faliro station',
  'local.walk.the-walk-from-irini-station': 'the walk from Irini station',
  'local.walk.the-walk-along-the-gallowgate': 'the walk along the Gallowgate',
  'local.walk.the-walk-past-the-heiligengeistfeld': 'the walk past the Heiligengeistfeld',
  'local.walk.the-climb-up-to-bijeli-brijeg': 'the climb up to Bijeli Brijeg',
  'local.transport.the-bus': 'the bus',
  'local.transport.metro-line-1': 'Metro Line 1',
  'local.transport.the-metro': 'the metro',
  'local.transport.the-electric': 'the electric',
  'local.transport.the-u-bahn': 'the U-Bahn',
  'local.coins.shekels': 'shekels',
  'local.coins.coins': 'coins',
  'local.coins.marks': 'marks',
  'local.coins.drachmas': 'drachmas',
  'local.coins.euros': 'euros',
  'local.coins.lire': 'lire',
  'local.coins.pounds': 'pounds',
  'local.coins.dirhams': 'dirhams',
  'local.coins.dollars': 'dollars',
  'local.paper.the-paper': 'the paper',
  'local.derby.the-old-rivals': 'the old rivals',
  'local.colour.red': 'red',
  'local.colour.blue': 'blue',
  'local.colour.club': 'club',
  'local.colour.green': 'green',
  'local.colour.yellow': 'yellow',
  'local.colour.brown': 'brown',
  'local.colour.black-and-blue': 'black-and-blue',
  'local.colour.black-and-white': 'black-and-white',
  'local.colour.yellow-and-navy': 'yellow-and-navy',
  'local.bite.sunflower-seeds': 'sunflower seeds',
  'local.bite.something-hot': 'something hot',
  'local.bite.something-from-the-bakery': 'something from the bakery',
  'local.bite.a-souvlaki': 'a souvlaki',
  'local.bite.a-wurst': 'a wurst',
  'local.bite.a-pie': 'a pie',
  'local.city.piraeus': 'Piraeus',
  'local.city.tel-aviv-yafo': 'Tel Aviv-Yafo',
  'local.city.petah-tikva': 'Petah Tikva',
  'local.city.mostar': 'Mostar',
  'local.city.hamburg': 'Hamburg',
  'local.city.bergamo': 'Bergamo',
  'local.city.belgrade': 'Belgrade',
  'local.city.cairo': 'Cairo',
}
export const localKey = (hole: string, value: string): string => `local.${hole}.${value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
const CITY_KEY: ReadonlyMap<string, string> = new Map(Object.entries(CITY_WORDS).filter(([k]) => /^city\.(ground|place|town)\./.test(k)).map(([k, v]) => [v, k]))

/** the words of `localVars` as this language says them: `word` reads a key's text, `club` a club's name */
export const localShown = <T extends Readonly<Record<string, string>>>(vars: T, word: (key: string) => string, club: (name: string) => string): T =>
  Object.fromEntries(Object.entries(vars).map(([hole, v]) => { const k = localKey(hole, v), c = CITY_KEY.get(v)
    return [hole, k in LOCAL_WORDS ? word(k) : c && (hole === 'stadium' || hole === 'district' || hole === 'city') ? word(c) : hole === 'derby' ? club(v) : v] })) as T
