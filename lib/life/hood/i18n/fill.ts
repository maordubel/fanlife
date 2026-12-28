/**
 * LIFE · A LINE WITH ITS HOLES FILLED, for every word table of the game (rule life-greek-names). In Greek a name changes
 * with its place in the sentence («ο Κώστας», «τον Κώστα», «του Χρήστου»), and the tables hold only the hole. So the case
 * is read here, once, off the word that stands before the hole; the names travel in the nominative everywhere else.
 *
 * Pure and small (the entry screen loads it). An English or a Hebrew line has no Greek word before a hole and is untouched.
 */
type Case = 'acc' | 'gen' | 'her'
const ARTICLE: Readonly<Record<string, Case>> = {τον: 'acc', στον: 'acc', του: 'gen', στου: 'gen', της: 'her', στης: 'her'}
const PREPOSITION: ReadonlySet<string> = new Set(['με', 'σε', 'από', 'για', 'χωρίς', 'προς'])
/** the holes a preposition may turn without an article: people, and clubs («με Παναθηναϊκό») */
const CLUBS: ReadonlySet<string> = new Set(['club', 'opponent', 'opp', 'derby', 'rival', 'team'])
const PEOPLE: ReadonlySet<string> = new Set(['mate', 'kiosk', 'neighbour', 'efi', 'who', 'name', 'dad', 'player', 'other', 'scorer', 'first'])

/** names that only look Greek at the end: they stay as they are. A new one is caught by tests/life-greek-names.test.ts */
const FOREIGN: ReadonlySet<string> = new Set(('Κάρλος Ματίας Ανάς Λούκας Νίκλας Νικολάς Τόμας Ντάγκλας Ερνέστας Γιόνας Γκαγιάς Πινχάς Άμος Ρος Μίλος Ούρος Ιλιάς Χαντάς '
  + 'Μάτος Παλάσιος Καμπέσας Νιάς Φίτος Λόμπος Γιαχμπάς Μπαντάς Ναχμίας Μπίμπας Σάντος Ράμος Μπεσίκτας Φερεντσβάρος').split(' '))

/** one word of a name: -ος, -ας, -ης (and -ός, -άς, -ής) turn; Αντωνίου, Βύντρα, Μπεργκ, Antoniou have nothing to turn */
function turned(word: string, as: Case): string {
  if (FOREIGN.has(word) || !/^\p{Lu}/u.test(word)) return word
  if (as === 'her') return /[αάηήωώ]$/.test(word) ? `${word}ς` : word
  if (as === 'gen' && /ος$/.test(word)) return word.replace(/ος$/, 'ου')
  if (as === 'gen' && /ός$/.test(word)) return word.replace(/ός$/, 'ού')
  return word.replace(/([οόαάηή])ς$/, '$1')
}
/** a whole name, first name and surname, in the case it is said in */
export const greekName = (name: string, as: Case): string => name.normalize('NFC').replace(/\p{Script=Greek}+/gu, x => turned(x, as))

/** the case the words before a hole ask for: «τον {mate}», «τον γείτονα ({neighbour})», «με {mate}» */
function caseAt(before: string, hole: string): Case | null {
  const m = before.slice(-40).match(/(?:^|[^\p{L}])(\p{Script=Greek}+) (?:\p{Script=Greek}+ \()?$/u), word = m?.[1]?.toLowerCase()
  if (!word) return null
  return ARTICLE[word] ?? (PREPOSITION.has(word) && (PEOPLE.has(hole) || CLUBS.has(hole)) ? 'acc' : null)
}

/** `{hole}` by `{hole}`; one that nobody fills is left as it is, or as `none` says */
export function fillLine(line: string, of: (hole: string) => string | null | undefined, none: (hole: string) => string = h => `{${h}}`): string {
  return line.replace(/\{(\w+)\}/g, (_, hole: string, at: number) => {
    const v = of(hole)
    if (v === null || v === undefined) return none(hole)
    const as = /\p{Script=Greek}/u.test(v) ? caseAt(line.slice(0, at), hole) : null
    // a club of two words carries its town in the genitive already («Ρεάλ Μαδρίτης»)
    return as && !(CLUBS.has(hole) && v.includes(' ')) ? greekName(v, as) : v
  })
}
