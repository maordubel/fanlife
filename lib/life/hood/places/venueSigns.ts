/** LIFE · what is written on the walls of the neighbourhood's places: painted boards of a street in Tel Aviv or in Athens,
 *  so they are in the town's own language whatever the screen's is (as its shop signs are). */
export type VenueSigns = {cafe: readonly [string, string, string]; tickets: string; prices: readonly [string, string, string]; club: string | null; /** the plate over the open way in, where the gate has a sourced number (district/standGates.ts) */ gate?: string}
const TLV: Omit<VenueSigns, 'club'> = {cafe: ['קפה', 'שחור · הפוך · תה', 'לימונדה'], tickets: 'קופה', prices: ['כניסה', 'משפחות', 'יציע']}
const ATH: Omit<VenueSigns, 'club'> = {cafe: ['ΚΑΦΕ', 'Ελληνικός · Τσάι', 'Λεμονάδα'], tickets: 'ΕΙΣΙΤΗΡΙΑ', prices: ['ΕΙΣΟΔΟΣ', 'ΟΙΚΟΓΕΝΕΙΕΣ', 'ΚΕΡΚΙΔΑ']}
const EN: Omit<VenueSigns, 'club'> = {cafe: ['CAFÉ', 'Coffee · Tea', 'Lemonade'], tickets: 'TICKETS', prices: ['ADMISSION', 'FAMILY', 'TERRACE']}
const OF: Readonly<Record<string, VenueSigns>> = {
  'hapoel-tel-aviv': {...TLV, club: 'הפועל תל אביב', gate: 'שער 5'},
  panathinaikos: {...ATH, club: 'ΠΑΝΑΘΗΝΑΪΚΟΣ'},
}
export const venueSigns = (club: string | null | undefined): VenueSigns => OF[club ?? ''] ?? {...EN, club: null}
/** a club's board with no name of its own to write */
export const MATCH_BOARD = 'MATCH DAY'
