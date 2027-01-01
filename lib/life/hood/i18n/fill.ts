/**
 * LIFE · A LINE WITH ITS HOLES FILLED, for every word table of the game (rule life-greek-names). In Greek a name changes
 * with its place in the sentence («ο Κώστας», «τον Κώστα», «του Χρήστου», «Καλησπέρα, Πέτρο»), and the tables hold only the
 * hole. So the case is read here, once, off what stands around the hole; the names travel in the nominative everywhere else.
 *
 * Pure and small (the entry screen loads it). An English or a Hebrew line has no Greek word before a hole and is untouched.
 */
type Case = 'acc' | 'gen' | 'her' | 'voc'
const ARTICLE: Readonly<Record<string, Case>> = {τον: 'acc', στον: 'acc', του: 'gen', στου: 'gen', της: 'her', στης: 'her'}
const PREPOSITION: ReadonlySet<string> = new Set(['με', 'σε', 'από', 'για', 'χωρίς', 'προς'])
/** the holes a preposition may turn without an article: people, and clubs («με Παναθηναϊκό») */
const CLUBS: ReadonlySet<string> = new Set(['club', 'opponent', 'opp', 'derby', 'rival', 'team'])
const PEOPLE: ReadonlySet<string> = new Set(['mate', 'kiosk', 'neighbour', 'efi', 'who', 'name', 'dad', 'player', 'other', 'scorer', 'first'])

/** the holes of the one who is spoken to: «Καλησπέρα, {name}», «Ε, {nick}!» */
const CALLED: ReadonlySet<string> = new Set(['name', 'nick'])

/** names that only look Greek at the end: they stay as they are. A new one is caught by tests/life-greek-names.test.ts */
const FOREIGN: ReadonlySet<string> = new Set(('Κάρλος Ματίας Ανάς Λούκας Νίκλας Νικολάς Τόμας Ντάγκλας Ερνέστας Γιόνας Γκαγιάς Πινχάς Άμος Ρος Μίλος Ούρος Ιλιάς Χαντάς '
  + 'Μάτος Παλάσιος Καμπέσας Νιάς Φίτος Λόμπος Γιαχμπάς Μπαντάς Ναχμίας Μπίμπας Σάντος Ράμος Μπεσίκτας Φερεντσβάρος Λάγιος Μπάλας Ντόμπος Μπάριος Αρούνας Μπίμπρας Γιάνκος Κοντρέρας Ντίας Τζος').split(' '))

/** called by name, -ος goes to -ο when the stress is next to it (Πέτρο, Γιώργο) and to -ε when it is further back (Άγγελε); these go against it */
const CALLED_O: ReadonlySet<string> = new Set(['Στέλιος', 'Μένιος', 'Στέργιος'])
const CALLED_E: ReadonlySet<string> = new Set(['Κωνσταντίνος'])
function called(word: string): string {
  if (/ός$/.test(word)) return word.replace(/ός$/, 'έ')
  const after = word.match(/[άέήίόύώΐΰΆΈΉΊΌΎΏ]([^άέήίόύώΐΰ]*)$/u)?.[1] ?? '', far = (after.match(/ου|αι|ει|οι|[αεηιουωϊϋ]/g)?.length ?? 0) > 1
  return word.replace(/ος$/, CALLED_E.has(word) || (far && !CALLED_O.has(word)) ? 'ε' : 'ο')
}

/** one word of a name: -ος, -ας, -ης (and -ός, -άς, -ής) turn; Αντωνίου, Βύντρα, Μπεργκ, Antoniou have nothing to turn */
function turned(word: string, as: Case): string {
  if (FOREIGN.has(word) || !/^\p{Lu}/u.test(word)) return word
  if (as === 'her') return /[αάηήωώ]$/.test(word) ? `${word}ς` : word
  if (as === 'gen' && /ος$/.test(word)) return word.replace(/ος$/, 'ου')
  if (as === 'gen' && /ός$/.test(word)) return word.replace(/ός$/, 'ού')
  if (as === 'voc' && /[οό]ς$/.test(word)) return called(word)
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

/** is he spoken to here: «{name}! …» and «{name}. …» open what is said, «…, {name}.» closes it; «{name}, ηλικία 9» is a label */
const isCalled = (before: string, after: string, hole: string): boolean => CALLED.has(hole)
  && ((/(^|«)$/.test(before) && /^!/.test(after)) || (/«$/.test(before) && /^[.,;]/.test(after)) || (/\p{Script=Greek}, $/u.test(before) && /^([.!;»]|$| —)/.test(after)))

/** whoever is next door is a man in one year and a woman in another (the kiosk's owner in one club and the next): the line is written with his article, and it is hers when it is she */
const HERS: Readonly<Record<string, string>> = {ο: 'η', Ο: 'Η', τον: 'την', Τον: 'Την', στον: 'στην', Στον: 'Στην', του: 'της', Του: 'Της'}
const HER_LINE = /(^|[^\p{L}])(ο|Ο|τον|Τον|στον|Στον|του|Του) \{(neighbour|kiosk)\}/gu
/** women whose names do not say so at the end */
const HER_NAMES: ReadonlySet<string> = new Set(['Αϊλίν', 'Ζεϊνέπ', 'Ταμάρ'])
const isHers = (name: string): boolean => /[αάηήωώ]$/u.test(name.normalize('NFC')) && !FOREIGN.has(name) && name !== 'Τσβίκα' || HER_NAMES.has(name)

/** `{hole}` by `{hole}`; one that nobody fills is left as it is, or as `none` says */
export function fillLine(raw: string, of: (hole: string) => string | null | undefined, none: (hole: string) => string = h => `{${h}}`): string {
  const line = raw.replace(HER_LINE, (all, before: string, article: string, hole: string) => { const v = of(hole); return v && isHers(v) ? `${before}${HERS[article]} {${hole}}` : all })
  return line.replace(/\{(\w+)\}/g, (_, hole: string, at: number) => {
    const v = of(hole)
    if (v === null || v === undefined) return none(hole)
    const as = /\p{Script=Greek}/u.test(v) ? isCalled(line.slice(0, at), line.slice(at + hole.length + 2), hole) ? 'voc' : caseAt(line.slice(0, at), hole) : null
    // a club of two words carries its town in the genitive already («Ρεάλ Μαδρίτης»)
    return as && !(CLUBS.has(hole) && v.includes(' ')) ? greekName(v, as) : v
  })
}
