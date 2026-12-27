/**
 * LIFE · THE WARDROBE (owner, 23.12.2026: "sets of clothes of their own for our characters, sets of period clothes for the
 * people in the street, and football sets for the random supporters, so the system can use them easily, cleverly and with
 * the right match"). His sheet is the target: docs/life/wardrobe.md.
 *
 * A SET is a whole person: a top by its cut, trousers by theirs, and the pieces that tell who he is. It is data (`sets.ts`),
 * tagged with whose it is, the years it belongs to, the bodies it fits and the days it is worn. `pick.ts` chooses one and
 * turns it into an OUTFIT: plain colours, the club's own already in them. `rush-render/human/coat.ts` and `outfit.ts` sew it.
 * Pure: no three, no DOM.
 */
import type {IdleKind} from '../hood/streetWear'

/** a colour, or the club's own first, second, or its first in shadow. A list is a choice: the wearer's own number picks */
export type Hue = `#${string}` | 'club' | 'club2' | 'deep'
export type Hues = Hue | readonly Hue[]

/** the cuts of a top; the index is the shader's number (`coat.ts`), so a new cut goes at the end */
export const TOP_CUTS = ['tee', 'stripes', 'hoops', 'check', 'floral', 'shirt', 'polo', 'track', 'bomber', 'windbreaker', 'denim', 'hoodie', 'vest', 'cardigan', 'blazer', 'training', 'bib', 'faded', 'singlet', 'open', 'gilet', 'biker', 'yoke'] as const
export type TopCut = typeof TOP_CUTS[number]
/** a cut whose arms are covered to the wrist */
export const LONG: ReadonlySet<TopCut> = new Set(['track', 'bomber', 'windbreaker', 'denim', 'hoodie', 'cardigan', 'blazer', 'open', 'biker', 'yoke'])
export const BOTTOM_CUTS = ['trousers', 'jeans', 'cargo', 'joggers', 'shorts', 'cargo-shorts', 'jean-shorts', 'skirt', 'jean-skirt', 'ripped'] as const
export type BottomCut = typeof BOTTOM_CUTS[number]
/** the makes of a pair of shoes (`human/shoes.ts`); the index is the shader's number */
export const SHOE_CUTS = ['skate', 'chunky', 'high', 'runner', 'boot', 'court', 'ankle'] as const
export type ShoeCut = typeof SHOE_CUTS[number]

/** what is worn or carried besides the clothes, each with the year it may first be seen (and the last) */
export const PIECES = {
  'cap': [1980, null], 'cap-back': [1990, null], 'beanie': [1950, null], 'flat-cap': [1900, null], 'headband': [1970, null], 'ribbon': [1900, null], 'mask': [1970, null],
  'scarf': [1950, null], 'scarf-loose': [1950, null], 'neckerchief': [1900, null],
  'sling-bag': [1950, null], 'chest-pouch': [1990, null], 'belt-pouch': [1985, null], 'tool-belt': [1950, null], 'waist-jacket': [1970, null], 'apron': [1900, null], 'half-apron': [1900, null],
  'drum': [1950, null], 'megaphone': [1965, null], 'lanyard': [1985, null], 'headphones': [1980, null], 'hood': [1950, null], 'camera': [1950, null], 'whistle': [1920, null], 'keys': [1900, null], 'chain': [1970, null], 'collar': [1960, null],
  'wristband': [1970, null], 'wraps': [1950, null], 'newspaper': [1900, null], 'radio': [1958, null], 'tote': [1960, null], 'cushion': [1950, null], 'programmes': [1920, null], 'folders': [1950, null], 'books': [1900, null], 'tray': [1900, null], 'roller': [1950, null], 'travel-bag': [1950, null],
} as const satisfies Record<string, readonly [number, number | null]>
export type PieceId = keyof typeof PIECES
export type Piece = PieceId | readonly [PieceId, Hues, Hues?]
/** pieces that sit on the head: his own flat cap and beanie are left at home, and his hair is the hair under a hat */
export const HATS: ReadonlySet<PieceId> = new Set(['cap', 'cap-back', 'beanie'])
/** pieces that keep the left hand busy: he does not stand with that hand in a pocket or behind him */
export const IN_HAND: ReadonlySet<PieceId> = new Set(['tote', 'cushion', 'programmes', 'folders', 'books', 'tray', 'roller', 'travel-bag', 'megaphone', 'radio', 'newspaper'])
export const HAND_IDLES: ReadonlySet<IdleKind> = new Set(['weight', 'talk', 'point', 'phone', 'smoke', 'beer'])

/** who a set fits */
export type Wearer = 'boy' | 'girl' | 'teen' | 'man' | 'woman' | 'elder' | 'elderwoman'
/** a shirt of the club's own archive (lib/kit/worn): this season's, one of the last few, or one from his father's drawer */
export type KitPick = 'season' | 'recent' | 'old'
export type Top = {cut: 'jersey'; kit: KitPick} | {cut: TopCut; a: Hues; b?: Hues; c?: Hues; sleeves?: 'short' | 'long'; /** a number on the chest and the back (the vest) */ no?: number}
export type Bottom = {cut: BottomCut; a: Hues; b?: Hues}
export type Group = 'named' | 'terrace' | 'street' | 'matchday'
export type WearSet = {
  id: string; group: Group
  /** the people of the cast it was made for (`named`): nobody else ever wears it */
  who?: readonly string[]
  /** a club whose own drawing of this person stands in its place */
  not?: string
  /** a named person's own age while he wears it */
  ages?: readonly [number, number]
  fits: readonly Wearer[]
  years: readonly [number, number | null]
  /** `match`: only when there is a match today; `day`: only when there is not; absent: any day */
  when?: 'match' | 'day'
  /** how often it is seen beside the others of its group (1 is usual) */
  weight?: number
  top: Top; bottom: Bottom; pieces?: readonly Piece[]
  shoes?: Hues
  /** a pair of a make of its own, in the shoes' colour */
  make?: ShoeCut
  /** the pieces that are his clothes and not a thing for a scene: he is never without them (his sheet: a cap, a pouch, a pass) */
  keeps?: readonly PieceId[]
  idle?: readonly IdleKind[]
  /** in a word, for the index and the fitting room */
  mark: string
}

/** a set on one person: plain colours, nothing left to choose */
export type Outfit = {
  id: string; /** the same clothes in the same colours */ key: string
  top: {cut: TopCut; a: string; b: string; c: string; long: boolean; no?: number}
  /** a shirt of the archive in place of the top, by the season's first year */
  kit: number | null
  bottom: {cut: BottomCut; a: string; b: string}
  shoes: string | null
  pieces: readonly {id: PieceId; a: string; b: string}[]
  hat: boolean; scarf: boolean; idle?: IdleKind
  /** the FAN LIFE store's own line (life/store/prints.ts): a sweatshirt's, a hat's and a tee's design */ print?: string; hatPrint?: string; teePrint?: string
  /** only these go on: his trousers, his shoes and everything else he came in stay, but for what `parts` names */ only?: boolean; parts?: {top?: boolean; bottom?: boolean}
  /** the top is a closed body of its own with his look's sleeves sewn on, whatever jacket he came in (as the store's sweatshirt is) */ whole?: boolean
  /** a pair of a make of its own, in three colours */ shoe?: {cut: ShoeCut; a: string; b: string; c: string}
}
