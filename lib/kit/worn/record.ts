/**
 * LIFE · THE SHIRT AS IT IS WORN (owner, 23.12.2026: "as realistic and as faithful to the original as there is").
 *
 * One short record per shirt says how it is made: the cloth's colours, the cut of the neck, what is woven or printed into
 * it, and where the crest, the maker and the sponsor sit, in METRES on a grown man's shirt. `paint.ts` paints it on the
 * jersey's own flat pattern (`human/jersey.ts`), so a crest is as round on the chest as it was on the club's own.
 *
 * The records are the game's index of kits: `public/club-kits/worn/<club>.json`, every shirt of the club's archive, built by
 * `npm run kits:worn` from the studio-cut drawings, with the shirts checked by eye against the owner's drawings or a
 * photograph written by hand in `content/manual/kits-worn/<club>.json` (they win). Pure: no DOM, no three.
 */
export type Neck = 'crew' | 'vee' | 'polo'
/** x across (0 the middle, + his left), y up from the hem (0) to the collar's seam (0.60 at the throat; the armpit is 0.375) */
export type Paint =
  /** upright bars: colour, width, gap, the first bar's middle (its neighbours follow both ways); `n` bars at most each way */
  | ['bars', string, number, number, number?, number?]
  /** one upright bar: colour, middle, width */
  | ['v', string, number, number]
  /** one band across: colour, its middle's height, how tall */
  | ['h', string, number, number]
  /** bands across from the hem up: colour, height, gap, the first band's middle */
  | ['hoops', string, number, number, number?]
  /** a shape: colour, points x,y,x,y… ; `polys` is drawn again on the other side of the middle */
  | ['poly', string, number[]] | ['polys', string, number[]]
  /** a column (or field) of diamonds: colour, middle x, columns, one diamond's width and height, from y, to y */
  | ['diamonds', string, number, number, number, number, number, number]
  /** the colour runs into another down the cloth: top colour, bottom colour, from y, to y */
  | ['fade', string, string, number, number]
  /** stripes along the top of the shoulder and down the sleeve: colour, one stripe's width, gap, how many */
  | ['shoulder', string, number, number, number?]
  /** a cord or a band of colour along the seam of the sleeve: colour, width */
  | ['armhole', string, number]
  /** a panel down each side, under the arm: colour, where it begins (from the middle), its width when it is a cord */
  | ['sides', string, number, number?]
  /** woven into the cloth, tone on tone: kind, size, strength (− darker, + lighter) */
  | ['weave', 'bars' | 'hoops' | 'check' | 'diamond', number, number]
export type Mark = {k: 'crest' | 'maker' | 'sponsor' | 'patch' | 'star' | /** a picture printed over the whole cloth (a FULL PRINT of our shop), under the seams and every badge */ 'print'; /** a file of `public/`, a colour picture or a white mask */ f: string; /** its middle, and its width */ x: number; y: number; w: number; /** height over width */ r: number; /** the ink a white mask is printed in */ ink?: string; on?: 'back' | 'left' | 'right' | /** a print only: the strip of the collar, filled */ 'collar'}
/** how sure the archive is of this shirt: checked by eye against the owner's drawing or a photograph; a drawing measured from a catalogue; a drawing from a description */
export type Grade = 'checked' | 'catalogue' | 'drawn'
export type WornKit = {
  id: string; season: string; year: number; /** home, away, third, gk, special, cup */ slot: string; tags: string[]; grade: Grade
  /** the drawing on file, for every flat card */ svg: string
  base: string; neck: Neck
  /** the collar's own colour, lines round its edge from the edge in, the inside of a polo's stand */ collar: string; edge?: string[]; inner?: string
  sleeve: string; /** bands at the sleeve's end, from the edge up: colour and height */ cuff?: [string, number][]
  front?: Paint[]; /** the back when it is not the front's own pattern */ back?: Paint[]; arms?: Paint[]
  /** the back's cloth and the sides when they are another colour */ behind?: string
  marks: Mark[]
}
export type KitBook = {club: string; v: number; kits: WornKit[]}

/** the jersey's flat pattern on its square picture, in the same metres (scripts/kits/jersey/finish.py lays the cloth the same way) */
export const ATLAS = {size: 1.1, front: {x: 0.315, y: 0.715, s: 1, half: 0.315, top: 0.745}, back: {x: 0.865, y: 0.51, s: 0.7, half: 0.33, top: 0.72}, left: {x: 0.255, y: 1.06, half: 0.25, top: 0.26}, right: {x: 0.765, y: 1.06, half: 0.25, top: 0.26}, collar: {x: 0.64, y: 0.56, w: 0.44, h: 0.1}} as const
export const BOOK_URL = (club: string) => `/club-kits/worn/${club}.json`

const GRADES: Grade[] = ['checked', 'catalogue', 'drawn']
/** the home shirt of a season: the best documented record of that season's home shirts, the archive's order breaking a tie */
export function homeOf(kits: readonly WornKit[], year: number): WornKit | null {
  let best: WornKit | null = null
  for (const k of kits) if (k.year === year && k.slot === 'home' && (!best || GRADES.indexOf(k.grade) < GRADES.indexOf(best.grade))) best = k
  return best
}
/** the index asked by what a scene needs: a season, a kind of shirt, a tag ("nike", "keter", "stripes") */
export function findKits(kits: readonly WornKit[], q: {year?: number; from?: number; to?: number; slot?: string; tags?: readonly string[]; grade?: Grade}): WornKit[] {
  return kits.filter(k => (q.year === undefined || k.year === q.year) && (q.from === undefined || k.year >= q.from) && (q.to === undefined || k.year <= q.to)
    && (!q.slot || k.slot === q.slot) && (q.tags ?? []).every(t => k.tags.includes(t)) && (!q.grade || GRADES.indexOf(k.grade) <= GRADES.indexOf(q.grade)))
}
/** a plain shirt in two colours: what is worn before a record has arrived, or when a season has none */
export const plainWorn = (o: {id: string; year: number; season: string; svg: string; main: string; trim: string; sleeve?: string}): WornKit =>
  ({id: o.id, season: o.season, year: o.year, slot: 'home', tags: [], grade: 'drawn', svg: o.svg, base: o.main, neck: 'crew', collar: o.trim, sleeve: o.sleeve ?? o.main, marks: []})
