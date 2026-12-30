/**
 * LIFE · the paper of a neighbourhood (owner, 29.12.2026: "Draw our own versions"): what hangs on a boy's wall, on the
 * fridge and on a kiosk. One sheet a town, in the town's own hand: posters for a band, a film and a game that never were,
 * four weeklies, Mum's notes and Dad's, the shopping list, the price board. All of it invented and drawn here
 * (scripts/life/paperwork/sheet.mjs); no real brand, person, date or result (rule life-town-paper).
 */
export type PaperTown = 'tlv' | 'ath' | 'other'
export type PosterId = 'p-band' | 'p-street' | 'p-film' | 'p-game' | 'p-kick' | 'p-sea' | 'p-stand' | 'p-tape'
export type NoteId = 'n-soup' | 'n-jumper' | 'n-dad' | 'n-four' | 'n-list' | 'n-week' | 'n-slip' | 'n-month'
export type KioskPaper = 'k-board' | 'k-ices' | 'm-line' | 'm-wave' | 'm-chips' | 'm-motor' | 'd-front' | 'd-sport' | 'c-ices' | 'c-coffee' | 'c-seeds' | 'c-leah' | 'c-papers' | 'c-credit'
export type PaperId = PosterId | NoteId | KioskPaper
type Cell = readonly [number, number, number, number]
export const PAPER_SHEET = {w: 2048, h: 2048} as const
const row = <T extends string>(ids: readonly T[], x: number, y: number, w: number, h: number, step: number) => ids.map((id, i): [T, Cell] => [id, [x + i * step, y, w, h]])
/** a paper's place on the sheet: x, y, w, h */
export const PAPER_CELLS = Object.fromEntries<Cell>([
  ...row(['p-band', 'p-street', 'p-film', 'p-game', 'p-kick'], 4, 4, 400, 600, 408),
  ['k-board', [4, 612, 720, 480]], ['k-ices', [732, 612, 320, 480]],
  ...row(['m-line', 'm-wave', 'm-chips', 'm-motor'], 1060, 612, 238, 320, 246),
  ...row(['d-front', 'd-sport'], 1060, 940, 300, 400, 308), ['n-week', [1676, 940, 360, 250]],
  ...row(['n-soup', 'n-jumper', 'n-dad', 'n-four'], 4, 1100, 240, 240, 248),
  ...row(['c-ices', 'c-coffee', 'c-seeds', 'c-leah', 'c-papers', 'c-credit'], 4, 1350, 330, 180, 338),
  ['n-list', [4, 1540, 220, 400]], ['n-slip', [232, 1540, 160, 400]], ['p-sea', [400, 1540, 700, 460]],
  ...row(['p-stand', 'p-tape', 'n-month'], 1110, 1540, 296, 444, 304),
]) as Record<PaperId, Cell>
/** which sheets these are, for their address: written by sheet.mjs, held by test */
export const PAPER_BUILD: Readonly<Record<PaperTown, string>> = {
  tlv: 'e951228a',
  ath: '535ee16b',
  other: 'd5d77349',
}
export const paperTown = (town: string | null | undefined): PaperTown => town === 'ath' || town === 'pir' ? 'ath' : town === 'tlv' || town === 'hfa' || town === 'ptk' ? 'tlv' : 'other'
/** the loudest ink of each town's sheet: a club that bans it has the whole sheet in its own */
export const PAPER_INK: Readonly<Record<PaperTown, string>> = {tlv: '#c4202c', ath: '#1f6f9c', other: '#7a3f6b'}
export const paperSheet = (town: PaperTown, lite: boolean) => `/life/paperwork/${town}-${lite ? 1024 : 2048}.webp?v=${PAPER_BUILD[town]}`

/** what hangs over his desk from the first day, and the posters the story gives him after, in the order he puts them up */
export const OVER_DESK = ['p-kick', 'p-sea', 'p-game'] as const
export const POSTERS: readonly PosterId[] = ['p-street', 'p-stand', 'p-band', 'p-tape', 'p-film']
/** cuttings pinned over the bed */
export const CUTTINGS = ['m-line', 'd-sport', 'm-chips', 'm-motor', 'm-wave'] as const
/** what is held to the fridge: the notes of a house where somebody is always at work */
export const fridgeNotes = (age: number): readonly NoteId[] => age < 13 ? ['n-soup', 'n-list', 'n-jumper', 'n-week'] : age < 19 ? ['n-dad', 'n-list', 'n-four', 'n-week'] : ['n-soup', 'n-list', 'n-slip']
/** the board has prices of the 90s on it, in the town's money of those years; before and after them the cards hang alone */
export const priced = (town: PaperTown, year: number) => town === 'tlv' ? year >= 1986 && year < 2006 : town === 'ath' ? year >= 1984 && year < 2002 : false
