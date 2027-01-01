/** LIFE · what is written on the walls of the neighbourhood's places: painted boards of a street in Tel Aviv or in Athens,
 *  so they are in the town's own language whatever the screen's is (as its shop signs are). */
export type VenueSigns = {cafe: readonly [string, string, string]; tickets: string; prices: readonly [string, string, string]; club: string | null; /** the plate over the open way in, where the gate has a sourced number (district/standGates.ts) */ gate?: string}
const TLV: Omit<VenueSigns, 'club'> = {cafe: ['קפה', 'שחור · הפוך · תה', 'לימונדה'], tickets: 'קופה', prices: ['כניסה', 'משפחות', 'יציע']}
const ATH: Omit<VenueSigns, 'club'> = {cafe: ['ΚΑΦΕ', 'Ελληνικός · Τσάι', 'Λεμονάδα'], tickets: 'ΕΙΣΙΤΗΡΙΑ', prices: ['ΕΙΣΟΔΟΣ', 'ΟΙΚΟΓΕΝΕΙΕΣ', 'ΚΕΡΚΙΔΑ']}
const EN: Omit<VenueSigns, 'club'> = {cafe: ['CAFÉ', 'Coffee · Tea', 'Lemonade'], tickets: 'TICKETS', prices: ['ADMISSION', 'FAMILY', 'TERRACE']}
const OF: Readonly<Record<string, VenueSigns>> = {
  'hapoel-tel-aviv': {...TLV, club: 'הפועל תל אביב', gate: 'שער 5'},
  panathinaikos: {...ATH, club: 'ΠΑΝΑΘΗΝΑΪΚΟΣ'},
  'aek-athens': {...ATH, club: 'ΑΕΚ'},
  olympiacos: {...ATH, club: 'ΟΛΥΜΠΙΑΚΟΣ'},
}
export const venueSigns = (club: string | null | undefined): VenueSigns => OF[club ?? ''] ?? {...EN, club: null}
/** the boards over the places' doors, in the town's own language (rule: city wall signage is the town's, whatever the screen's is) */
const ATHENS_DOORS = {school: 'ΔΗΜΟΤΙΚΟ ΣΧΟΛΕΙΟ', cafe: 'ΤΟ ΚΑΦΕΝΕΙΟ ΤΩΝ ΟΠΑΔΩΝ', workshop: 'ΤΟ ΕΡΓΑΣΤΗΡΙ', ticket: 'ΤΑΜΕΙΑ', office: 'ΤΑ ΓΡΑΦΕΙΑ ΤΗΣ ΠΑΕ', media: 'Ο ΤΥΠΟΣ', station: 'ΣΤΑΘΜΟΣ', business: 'ΤΟ ΕΡΓΟΣΤΑΣΙΟ', training: 'ΠΡΟΠΟΝΗΤΙΚΟ', park: 'Η ΗΣΥΧΗ ΠΛΑΤΕΙΑ', tattoo: 'ΤΑΤΟΥΑΖ'}
const DOOR: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'hapoel-tel-aviv': {school: 'בית ספר יסודי', cafe: 'הקפה של האוהדים', workshop: 'הסדנה', ticket: 'קופות', office: 'משרדי המועדון', media: 'דסק העיתונות', station: 'תחנת הנסיעות', business: 'רצפת המפעל', training: 'מגרש האימונים', park: 'הכיכר השקטה', tattoo: 'סטודיו לקעקועים'},
  panathinaikos: ATHENS_DOORS, 'aek-athens': ATHENS_DOORS, olympiacos: ATHENS_DOORS,
}
/** the board over the school's gate */
export const SCHOOL_EN = 'SCHOOL'
/** somebody's home has a number by its door and no board; the name of his own goes up when the story comes to it (`homeSign`, hood/homesShown.ts) */
export const HOME_PLACES: ReadonlySet<string> = new Set(['adult_home', 'flat_cheap', 'flat_average', 'flat_luxury'])
export const doorSign = (club: string | null | undefined, place: string, fallback: string): string | null => HOME_PLACES.has(place) ? null : DOOR[club ?? '']?.[place] ?? fallback
const ATHENS_HOMES = {adult_home: 'Το δικό σου σπίτι', flat_cheap: 'Το δωμάτιο δίπλα στο γήπεδο', flat_average: 'Το διαμέρισμα στην πλατεία', flat_luxury: 'Το διαμέρισμα στην άλλη άκρη'}
const HOME: typeof DOOR = {
  'hapoel-tel-aviv': {adult_home: 'המקום שלך', flat_cheap: 'החדר ליד האצטדיון', flat_average: 'הדירה ליד הכיכר', flat_luxury: 'הדירה בצד השני של העיר'},
  panathinaikos: ATHENS_HOMES, 'aek-athens': ATHENS_HOMES, olympiacos: ATHENS_HOMES,
}
export const homeSign = (club: string | null | undefined, place: string, fallback: string): string => HOME[club ?? '']?.[place] ?? fallback
/** a club's board with no name of its own to write */
export const MATCH_BOARD = 'MATCH DAY'
