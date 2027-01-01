/**
 * LIFE · the signs of the real city (rule life-real-signs; owner, 31.12.2026: "collect some more real signs from Tel Aviv's
 * streets and put them in the right places, so that one sees familiar signs of the city"). Pure: which sign hangs on which wall, in
 * which years, and where each of the three comes from. The pictures are scripts/life/signs/paint.py, the hanging is look/realSigns.ts.
 *
 * `look` says how sure we are of how it looked: `photo` after a photograph, `mark` after the firm's own mark, `ours` when the place,
 * the name and the years are known and no photograph of the sign was found.
 */
import type {District} from './build'
import CELLS from './signCells.json'
import type {Composed} from '../../rush-render/look/cityFronts'

type V = {x: number; z: number}
export type SignCell = keyof typeof CELLS.cells
export type SignPart = {cell: SignCell; /** a board; letters on irons; an awning's cloth; a blade over the pavement */ kind: 'board' | 'letters' | 'awning' | 'blade'
  /** metres: how wide, and its middle over the pavement */ w: number; y: number; /** where along the wall, from its left as the street sees it: 0–1 */ t?: number; edge?: 'iron' | 'white' | 'red' | 'green' | 'copper'}
export type RealSign = {id: string; name: string; building: number; /** the middle of its wall, metres from its house's least x and least z: the game moves the plan (level.ts), and the house with it */ wall: V; from?: number; until?: number
  look: 'photo' | 'mark' | 'ours'; source: string; /** its ground floor and what is over it, so nothing of the kit stands before the sign */ front: Composed
  /** a plain board the length of the wall over the shop windows: the kit's own shop names are never read under a real one */ fascia?: 'iron' | 'white' | 'red' | 'green' | 'copper'; parts: SignPart[]}

export const REAL_SIGNS_CLUB = 'hapoel-tel-aviv'
const JAFFA = {wall: '#dccba6', paint: '#35608c', wear: 0.6}
export const REAL_SIGNS: readonly RealSign[] = [
  {id: 'french-kiss', name: 'הנשיקה הצרפתית', building: 8269, wall: {x: 29.5, z: 0.2}, until: 2015, look: 'ours',
    source: 'Sheerit Israel 31 (d.co.il); the bakery before the gates of Bloomfield (wiki.red-fans.com); closed in 2015 (the owner, world.json)',
    front: {plan: 'WW', ground: ['s_grocer', 's_cafe'], wall: '#e6dcc6', wear: 0.4}, fascia: 'red', parts: [{cell: 'kiss', kind: 'board', w: 4.9, y: 3.1, edge: 'red'}, {cell: 'kissBlade', kind: 'blade', w: 0.95, y: 4.3, t: 0.94, edge: 'red'}]},
  {id: 'french-kiss-depot', name: 'הנשיקה הצרפתית', building: -700023, wall: {x: 11.7, z: 0.1}, until: 2015, look: 'ours',
    source: 'the same corner in a street drawn before the house of 1999 stood there (the municipality’s register, layer 513), and so for his whole life: in the depot of the aerial photographs. Only one of the two houses is ever drawn (build.ts, standsIn). That the bakery was in it is ours; that the supporters met there is the owner’s',
    front: {plan: 'KWWKKKK', ground: ['g_shutter', 's_grocer', 's_cafe', 'g_shutter', 'g_door2', 'g_shutter', 'g_shutter'], wall: '#cbbfa6', wear: 0.6}, parts: [{cell: 'kiss', kind: 'board', w: 6.3, y: 3.1, t: 2 / 7, edge: 'red'}, {cell: 'kissBlade', kind: 'blade', w: 0.95, y: 4.3, t: 0.44, edge: 'red'}]},
  {id: 'home-center', name: 'הום סנטר', building: 8114, wall: {x: 12.6, z: 7.0}, from: 2001, look: 'mark',
    source: 'Sderot Yerushalayim 31 (OpenStreetMap; homecenter.co.il/branches); the mark on homecenter.co.il; the chain’s growth of 2001 (diyinternational.com). The branch’s own first year was not found',
    front: {plan: 'KNNK', ground: ['s_records', 's_barber', 's_records', 's_barber'], wall: '#e6e3da', wear: 0.2}, fascia: 'white', parts: [{cell: 'homeCenter', kind: 'board', w: 5.4, y: 3.45, edge: 'white'}]},
  {id: 'home-center-corner', name: 'הום סנטר', building: 8114, wall: {x: 5.6, z: 1.4}, from: 2001, look: 'mark', source: 'as home-center: its side on Sheerit Israel',
    front: {plan: 'KNK', ground: ['s_barber', 's_records', 's_barber'], wall: '#e6e3da', wear: 0.2}, fascia: 'white', parts: [{cell: 'homeCenter', kind: 'board', w: 4.4, y: 3.3, edge: 'white'}]},
  {id: 'abouelafia', name: 'אבולעפיה', building: 2917, wall: {x: 4.4, z: 4.1}, look: 'photo',
    source: 'Yefet 7, since 1879 (OpenStreetMap); PikiWiki Israel 15600 and Yefet Street, 2019 (01), Wikimedia Commons. The awnings are those of about 2011',
    front: {plan: 'W', ground: ['s_fournos'], ...JAFFA}, fascia: 'white', parts: [{cell: 'abuBoard', kind: 'board', w: 4.2, y: 3.7, edge: 'iron'}, {cell: 'abuHe', kind: 'awning', w: 4.4, y: 2.95, edge: 'green'}]},
  {id: 'abouelafia-next', name: 'אבולעפיה', building: 2918, wall: {x: 6.5, z: 5.6}, look: 'photo', source: 'as abouelafia: the next opening on Yefet',
    front: {plan: 'W', ground: ['s_fournos'], ...JAFFA}, fascia: 'white', parts: [{cell: 'abuEn', kind: 'awning', w: 4.8, y: 3.1, edge: 'green'}]},
  {id: 'dr-shakshuka', name: 'ד״ר שקשוקה', building: 7220, wall: {x: 2.5, z: 8.8}, from: 1991, look: 'ours',
    source: 'Beit Eshel 3 (timeout.com); "over twenty years" in 2013; the doorway’s red and green: Dr. Shakshuka restaurant.jpg, Wikimedia Commons, 2010',
    front: {plan: 'WW', ground: ['s_cafe', 's_barber'], wall: '#d9c7a0', paint: '#2f5a4a', wear: 0.65}, fascia: 'green', parts: [{cell: 'shakshuka', kind: 'board', w: 4.4, y: 3.2, edge: 'red'}]},
  {id: 'esther', name: 'קולנוע אסתר', building: 31676, wall: {x: 9.7, z: 6.0}, until: 1997, look: 'ours',
    source: 'the corner of Zamenhof, the square and Reines, 1939, a hotel since 1998 (hamichlol.org.il)',
    front: {plan: 'NN', ground: ['g_door2', 'g_win'], wall: '#f1ede2', wear: 0.25}, parts: [{cell: 'esther', kind: 'letters', w: 4.6, y: 5.3}]},
  {id: 'hotel-cinema', name: 'Hotel Cinema', building: 31676, wall: {x: 9.7, z: 6.0}, from: 1998, look: 'photo',
    source: 'PikiWiki Israel 8441, the former Esther cinema, Wikimedia Commons, 2010', front: {plan: 'NN', ground: ['g_door2', 'g_win'], wall: '#f1ede2', wear: 0.25}, parts: [{cell: 'hotelCinema', kind: 'letters', w: 4.9, y: 3.7}]},
  {id: 'chen', name: 'רב־חן', building: 29321, wall: {x: 4.0, z: 15.1}, from: 1982, look: 'photo',
    source: 'across the square from the Esther (timeout.co.il); several halls since 1982 (cinematreasures.org/theaters/23619); Rav-Chen cinema in Tel Aviv.jpg, Wikimedia Commons, 2017. The letters are yellow there',
    front: {plan: 'NN', ground: ['g_door2', 'g_win'], wall: '#b8ad99', wear: 0.25}, parts: [{cell: 'chen', kind: 'letters', w: 3.7, y: 16.5, t: 0.64}, {cell: 'halls', kind: 'letters', w: 1.7, y: 13.4, t: 0.16}]},
  {id: 'mugrabi', name: 'קולנוע מוגרבי', building: -84, wall: {x: 6.4, z: 0.5}, until: 1986, look: 'ours',
    source: 'the corner of Allenby and Ben Yehuda, on a house of our filling (the survey has none there); burned in June 1986 (hamichlol.org.il); Mugraby02.JPG, Wikimedia Commons, for how letters stood over its doors',
    front: {plan: 'NNN', ground: ['g_win', 'g_door2', 'g_win'], wall: '#e9dfc8', wear: 0.5}, parts: [{cell: 'mugrabi', kind: 'letters', w: 6.8, y: 4.9, t: 0.6}]},
  {id: 'photo-house', name: 'הצלמניה', building: 14930, wall: {x: 3.6, z: 9.3}, from: 1940, until: 2010, look: 'photo',
    source: 'Allenby 30 from 1940, moved in 2011 (hamichlol.org.il); Photography Shop on Allenby st. Tel Aviv, panoramio, Wikimedia Commons, December 2010',
    front: {plan: 'SW', ground: ['g_door', 's_records'], wall: '#e4d8c0', wear: 0.6}, parts: [{cell: 'photoHouse', kind: 'board', w: 3.5, y: 2.9, t: 0.74, edge: 'copper'}]},
  {id: 'burgeranch', name: 'בורגראנץ׳', building: 30091, wall: {x: 27.7, z: 3.8}, from: 1992, look: 'photo',
    source: 'the end of Allenby by the sea (OpenStreetMap; the house is of 1992, the branch’s own first year was not found); Burger Ranch (4077971249).jpg, Wikimedia Commons, 2009. The disc is yellow there',
    front: {plan: 'WW', ground: ['s_cafe', 's_barber'], wall: '#e9e2d2', wear: 0.25}, fascia: 'red', parts: [{cell: 'ranch', kind: 'board', w: 5.4, y: 3.05, edge: 'red'}, {cell: 'ranchPost', kind: 'blade', w: 1.1, y: 4.9, t: 0.94, edge: 'red'}]},
  {id: 'aroma', name: 'ארומה אספרסו בר', building: 30091, wall: {x: 31.5, z: 18.2}, from: 2009, look: 'photo',
    source: 'the same house (OpenStreetMap); its board in Burger Ranch (4077971249).jpg, Wikimedia Commons, 2009', front: {plan: 'KWWWK', ground: ['s_cafe', 's_records', 's_cafe', 's_barber', 's_cafe'], wall: '#e9e2d2', wear: 0.25}, fascia: 'iron', parts: [{cell: 'aroma', kind: 'board', w: 5.6, y: 3.05, edge: 'iron'}]},
]

/** the year of his life from the street's own: the street counts two years behind it (level.ts: born + 9 when he is eleven), and a sign
 *  that came down in 2015 stood there until 2017 */
export const lifeYear = (street: number): number => street + 2
/** is the sign up in that year */
export const signUp = (s: Pick<RealSign, 'from' | 'until'>, year: number): boolean => year >= (s.from ?? -Infinity) && year <= (s.until ?? Infinity)
export const cellOf = (n: SignCell): {x: number; y: number; w: number; h: number; size: number} => { const [x, y, w, h] = CELLS.cells[n] as [number, number, number, number]; return {x, y, w, h, size: CELLS.size} }

/** a wall as the street sees it: from its left end to its right one, and the way out of it */
export type SignWall = {l: V; r: V; L: number; nx: number; nz: number}
const inPoly = (p: readonly V[], q: V) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) on = !on } return on }
const corner = (p: readonly V[]): V => ({x: Math.min(...p.map(q => q.x)), z: Math.min(...p.map(q => q.z))})
/** the wall a sign hangs on: the one of its house whose middle is where the sign's is; none when the plan no longer has it there */
export function signWall(d: Pick<District, 'club' | 'buildings'>, s: Pick<RealSign, 'building' | 'wall'>): SignWall | null {
  const p = d.club === REAL_SIGNS_CLUB ? d.buildings?.find(b => b.id === s.building)?.p : undefined; if (!p) return null
  const c = corner(p); let best: SignWall | null = null, off = 1.5
  p.forEach((a, i) => { const e = p[(i + 1) % p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z), m = {x: (a.x + e.x) / 2, z: (a.z + e.z) / 2}, far = Math.hypot(m.x - c.x - s.wall.x, m.z - c.z - s.wall.z); if (L < 2 || far > off) return
    let nx = (e.z - a.z) / L, nz = -(e.x - a.x) / L; if (inPoly(p, {x: m.x + nx * 0.2, z: m.z + nz * 0.2})) { nx = -nx; nz = -nz }
    // facing the wall, the right hand is (nz, -nx)
    const right = (e.x - a.x) * nz - (e.z - a.z) * nx > 0; off = far; best = {l: right ? a : e, r: right ? e : a, L, nx, nz} })
  return best
}
/** what stands on this wall because a real sign hangs there: its own plain front, in every year */
export function signFront(d: Pick<District, 'club'>, b: {id: number; p: readonly V[]}, a: V, e: V): Composed | null {
  if (d.club !== REAL_SIGNS_CLUB) return null
  const l = REAL_SIGNS.filter(s => s.building === b.id); if (!l.length) return null
  const c = corner(b.p), s = l.find(s => Math.hypot((a.x + e.x) / 2 - c.x - s.wall.x, (a.z + e.z) / 2 - c.z - s.wall.z) < 0.6); return s ? {...s.front, bare: true} : null
}
