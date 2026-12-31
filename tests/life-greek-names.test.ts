/**
 * LIFE · a name in a Greek line stands in the case the sentence asks for (lib/life/hood/i18n/fill.ts, rule life-greek-names).
 */
import {afterAll, beforeAll, describe, expect, it} from 'vitest'
import archiveEl from '@/lib/life/hood/i18n/archive.el.json'
import el from '@/lib/life/hood/i18n/el.json'
import madeEl from '@/lib/life/hood/i18n/made.el.json'
import speechEl from '@/lib/life/hood/i18n/speech.el.json'
import {fillLine, greekName} from '@/lib/life/hood/i18n/fill'
import {made} from '@/lib/life/hood/i18n/made'
import {loadLang, setScreenLang} from '@/lib/life/hood/lang'
import {fill} from '@/lib/life/hood/liveMatch'
import {storyWord} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'

const CLUBS = ['aek-athens', 'olympiacos', 'panathinaikos'] as const
const LINES: Record<string, string> = {...el, ...speechEl, ...madeEl}
const cast = Object.entries(el as Record<string, string>).filter(([k]) => CLUBS.some(c => k.startsWith(`hood.cast.club.${c}.`))).map(([, v]) => v)
/** every man the archive writes in Greek letters: the albums, the talk and the great nights print no other (manShown, nameOf) */
const people = Object.values(archiveEl as Record<string, string>).filter(v => /^\p{Lu}\p{Ll}+( \p{L}[\p{L}-]+){1,3}$/u.test(v) && !/^(Λεωφόρος|Οδός|Στάση|Πλατεία|Παραλία|Ελλάς|Απόλλων|Νέστος|Ολυμπιακός|Ντιναμό|Ολίμπια) |Κύπελλο|Κυπέλλου|Πρωτάθλημα|Αστέρας|[Ττ]ελικός|(Μαδρίτ|Βρέμ|Λιέγ|Βιένν)ης$|(Λισαβόν|Μπρατισλάβ|Πράγ|Βαρσοβί|Σόφι|Μόσχ)ας$/.test(v))

beforeAll(async () => setScreenLang('el', await loadLang('el')))
afterAll(() => setScreenLang('en', {}))

describe('LIFE · Greek names in their case', () => {
  it('whoever is next door, or behind the kiosk, keeps the article that is theirs: a man in one year, a woman in another', () => {
    const say = (line: string, who: string) => fillLine(line, h => (h === 'neighbour' || h === 'kiosk' ? who : null))
    expect(say('Ζήτα από τον {neighbour} να σε περάσει απέναντι', 'Σωτήρης')).toBe('Ζήτα από τον Σωτήρη να σε περάσει απέναντι')
    expect(say('Ζήτα από τον {neighbour} να σε περάσει απέναντι', 'Μαρία')).toBe('Ζήτα από την Μαρία να σε περάσει απέναντι')
    expect(say('Χτύπα την πόρτα του {neighbour}', 'Σωτήρης')).toBe('Χτύπα την πόρτα του Σωτήρη'); expect(say('Χτύπα την πόρτα του {neighbour}', 'Μαρία')).toBe('Χτύπα την πόρτα της Μαρίας')
    expect(say('Ο {neighbour} ακούει τώρα κάθε λέξη', 'Μαρία')).toBe('Η Μαρία ακούει τώρα κάθε λέξη'); expect(say('Πες το στον {kiosk}', 'Βαγγέλης')).toBe('Πες το στον Βαγγέλη')
    // nobody is a label with a colon in the middle of a sentence
    for (const [k, v] of Object.entries(el as Record<string, string>)) expect(/(: |– )\{(neighbour|kiosk)\}/.test(v), k).toBe(false)
  })
  it.each([
    // [as he is called, τον …, του …]
    ['Κώστας Αντωνίου', 'Κώστα Αντωνίου', 'Κώστα Αντωνίου'],
    ['Μίμης Δομάζος', 'Μίμη Δομάζο', 'Μίμη Δομάζου'],
    ['Δημήτρης Σαραβάκος', 'Δημήτρη Σαραβάκο', 'Δημήτρη Σαραβάκου'],
    ['Γιώργος Καραγκούνης', 'Γιώργο Καραγκούνη', 'Γιώργου Καραγκούνη'],
    ['Άγγελος Μπασινάς', 'Άγγελο Μπασινά', 'Άγγελου Μπασινά'],
    ['Σπύρος Μαραγκός', 'Σπύρο Μαραγκό', 'Σπύρου Μαραγκού'],
    ['Άνθιμος Καψής', 'Άνθιμο Καψή', 'Άνθιμου Καψή'],
    ['Αντώνης Νικοπολίδης', 'Αντώνη Νικοπολίδη', 'Αντώνη Νικοπολίδη'],
    ['Χρήστος Βασιλείου', 'Χρήστο Βασιλείου', 'Χρήστου Βασιλείου'],
    ['Λουκάς Βύντρα', 'Λουκά Βύντρα', 'Λουκά Βύντρα'],
    ['Βίκτωρ Μητρόπουλος', 'Βίκτωρ Μητρόπουλο', 'Βίκτωρ Μητρόπουλου'],
    ['Μάικ Γαλάκος', 'Μάικ Γαλάκο', 'Μάικ Γαλάκου'],
    ['Ανδρέας Παπαεμμανουήλ', 'Ανδρέα Παπαεμμανουήλ', 'Ανδρέα Παπαεμμανουήλ'],
    ['Κυράστας', 'Κυράστα', 'Κυράστα'],
  ])('%s', (name, acc, gen) => { expect(greekName(name, 'acc')).toBe(acc); expect(greekName(name, 'gen')).toBe(gen) })

  it('leaves a woman\'s name, a foreign name and a name in Latin letters as they are', () => {
    for (const n of ['Σοφία', 'Ειρήνη', 'Βάσω', 'Κλειώ', 'Άρτεμις', 'Κάρλος Λινάρις', 'Μάρκους Μπεργκ', 'Ματίας Γιόχανσον', 'Ανάς Ζαρουρί', 'Σεμπάστιαν Παλάσιος', 'Όσκαρ Άλβαρες', 'Κριστόφ Βαζέχα', 'Giorgos Giamalis', 'Kostas Antoniou'])
      for (const c of ['acc', 'gen'] as const) expect(greekName(n, c)).toBe(n)
    expect(['Σοφία', 'Ειρήνη', 'Βάσω', 'Άρτεμις'].map(n => greekName(n, 'her'))).toEqual(['Σοφίας', 'Ειρήνης', 'Βάσως', 'Άρτεμις'])
  })

  it('says the street\'s lines right, through every table that fills them', () => {
    expect(hoodWord('hood.street.dad.watch', {player: 'Κώστας Αντωνίου'})).toContain('κοίτα τον Κώστα Αντωνίου.')
    expect(hoodWord('hood.street.kiosk.have', {player: 'Δημήτρης Σαραβάκος'})).toContain('Βρήκες τον Δημήτρη Σαραβάκο;')
    expect(hoodWord('hood.street.mate.knee', {player: 'Γιάννης Κυράστας'})).toContain('σαν τον Γιάννη Κυράστα.')
    expect(hoodWord('hood.street.mate.swap', {player: 'Νίκος Σαργκάνης', other: 'Σπύρος Λιβαθηνός'})).toBe('«Τον Νίκο Σαργκάνη τον έχω διπλό. Θέλω τον Σπύρο Λιβαθηνό. Δεν έχεις τον Σπύρο Λιβαθηνό, ε;»')
    expect(hoodWord('hood.who.kiosk.of', {name: 'Θανάσης'})).toBe('το περίπτερο του Θανάση')
    expect(storyWord('story.m.f13-wage.a.swap', {mate: 'Στέλιος'})).toContain('από τον Στέλιο ')
    expect(storyWord('story.m.md14-three-rows.a.hand', {mate: 'Μανώλης'})).toContain('στον Μανώλη')
    expect(storyWord('story.lead.train-two-names', {mate: 'Στέλιος'})).toContain('δίπλα στου Στέλιου.')
    expect(storyWord('story.m.six-short.a.car', {neighbour: 'Αλέξανδρος'})).toBe('Πλύνε το αμάξι του Αλέξανδρου')
    expect(storyWord('story.m.own-seat.a.with-the-crew', {mate: 'Κώστας'})).toBe('Με Κώστα και την παρέα')
    expect(made('{first}! Did you see {first}? I’ll be saying that name till I die.', {first: 'Δημήτρης Σαραβάκος'})).toMatch(/^Δημήτρης Σαραβάκος! Τον είδες τον Δημήτρη Σαραβάκο;/)
  })
  it('keeps the nominative where the man is the subject, called or listed', () => {
    expect(hoodWord('hood.street.mate.be', {player: 'Κώστας Αντωνίου'})).toContain('είμαι ο Κώστας Αντωνίου.')
    expect(storyWord('story.o.talk.mate', {mate: 'Κώστας'})).toBe('Βρες τον Κώστα')
    expect(fill('Γκολ, {scorer}![ {tally}.]', {scorer: 'Μίμης Δομάζος', tally: null})).toBe('Γκολ, Μίμης Δομάζος!')
  })
  it.each([
    ['Πέτρος', 'Πέτρο'], ['Γιώργος', 'Γιώργο'], ['Νίκος', 'Νίκο'], ['Παύλος', 'Παύλο'], ['Σταύρος', 'Σταύρο'], ['Χρήστος', 'Χρήστο'], ['Μίλτος', 'Μίλτο'], ['Στέλιος', 'Στέλιο'], ['Μένιος', 'Μένιο'],
    ['Άγγελος', 'Άγγελε'], ['Αλέξανδρος', 'Αλέξανδρε'], ['Φίλιππος', 'Φίλιππε'], ['Στέφανος', 'Στέφανε'], ['Απόστολος', 'Απόστολε'], ['Πρόδρομος', 'Πρόδρομε'], ['Μάριος', 'Μάριε'], ['Κωνσταντίνος', 'Κωνσταντίνε'],
    ['Κώστας', 'Κώστα'], ['Ηλίας', 'Ηλία'], ['Ιάσονας', 'Ιάσονα'], ['Λουκάς', 'Λουκά'], ['Δημήτρης', 'Δημήτρη'], ['Νεοκλής', 'Νεοκλή'], ['Μικρός', 'Μικρέ'], ['Δημήτρης Παπαδόπουλος', 'Δημήτρη Παπαδόπουλε'],
    ['Μαρία', 'Μαρία'], ['Άρτεμις', 'Άρτεμις'], ['Πάολο', 'Πάολο'], ['Μίλος', 'Μίλος'], ['Ούρος', 'Ούρος'], ['Petros', 'Petros'],
  ])('calls %s: %s', (name, voc) => expect(greekName(name, 'voc')).toBe(voc))
  it('calls him by name where the line speaks to him, and not where it only names him', () => {
    expect(hoodWord('hud.hello.evening', {name: 'Πέτρος'})).toBe('Καλησπέρα, Πέτρο')
    expect(hoodWord('hud.hello.night', {name: 'Μάριος'})).toBe('Ακόμα έξω, Μάριε;')
    expect(hoodWord('hood.amb.kids.pass', {name: 'Ηλίας'})).toBe('Εδώ, Ηλία — στο πόδι!')
    expect(storyWord('story.entry.call', {name: 'Πέτρος'})).toBe('«Πέτρο! Έλα εδώ. Σου κράτησα θέση.»')
    expect(storyWord('story.mem.idle.dad.radio', {name: 'Πέτρος'})).toMatch(/^«Πέτρο, ο κεραίας μου/)
    expect(storyWord('story.mem.idle.kiosk.shirt', {name: 'Πέτρος'})).toMatch(/^«Πέτρο\. /)
    expect(storyWord('feel.mate.nick.1', {mate: 'Κώστας', nick: 'Μικρός'})).toBe('Κώστας: «Ε, Μικρέ! Εδώ!»')
    expect(storyWord('feel.mate.nick.3', {mate: 'Κώστας', nick: 'Κόμπος'})).toBe('Κώστας: «Άργησες, Κόμπο.»')
    expect(storyWord('feel.recap.title', {name: 'Πέτρος', age: '9'})).toMatch(/^Πέτρος, /)
    expect(storyWord('hook.line.callback.0', {name: 'Πέτρος'})).toContain('τώρα, Πέτρος θα το θυμάται')
    expect(hoodWord('hood.scene.cb-yaron.see', {name: 'Σταύρος'})).toMatch(/^Σταύρος, /)
  })
  it('every line with a name inside speech marks or after a comma was read: these name him, all the others call him', () => {
    const near = Object.entries(LINES).filter(([, v]) => /(«|, |^)\{(name|nick)\}/.test(v) && !/^\{name\}( ·|, |:)/.test(v))
    const named = near.filter(([, v]) => /(«|, |^)Πέτρος/.test(fillLine(v, h => h === 'name' || h === 'nick' ? 'Πέτρος' : 'x'))).map(([k]) => k)
    expect(near.length).toBeGreaterThan(25)
    expect(named.sort()).toEqual(['hood.break.cafe.tally', 'hook.line.callback.0', 'hook.line.callback.1'])
  })
  it('turns a club of one word, and never the town inside a club\'s name', () => {
    expect(fill(LINES['hood.md.radio.them']!, {opponent: 'Παναθηναϊκός', tally: null})).toContain('Γκολ για Παναθηναϊκό.')
    for (const opponent of ['Ρεάλ Μαδρίτης', 'Αστέρας Τρίπολης', 'ΑΕΚ', 'Μπεσίκτας']) expect(fill('Γκολ για {opponent}.', {opponent})).toBe(`Γκολ για ${opponent}.`)
  })
  it('does not touch an English line, a number or a hole nobody fills', () => {
    expect(fillLine('Ask {mate} about {n}', k => ({mate: 'Κώστας'} as Record<string, string>)[k])).toBe('Ask Κώστας about {n}')
    expect(fillLine('του {season}', () => '1986–87')).toBe('του 1986–87')
  })

  it('leaves no nominative after τον, στον, του, στου in any line, for the whole cast and every man of the archive', () => {
    const men = new Set([...cast, ...people])
    const lines = Object.entries(LINES).filter(([, v]) => /(^|[^\p{L}])(σ?τον|σ?του) (\p{L}+ \()?\{(?!season|shirt)\w+\}/iu.test(v))
    expect(lines.length).toBeGreaterThan(30); expect(men.size).toBeGreaterThan(400)
    const wrong = new Set<string>()
    for (const [, v] of lines) for (const man of men) {
      const said = fillLine(v, () => `<${man}>`)
      for (const m of said.matchAll(/(?:^|[\s«(;.])(?:[σΣ]?τον|[σΣ]?του|Τον|Του) (?:[^\s<]+ \()?<([^>]+)>/g))
        for (const w of m[1]!.split(' ')) if (/[οόαάηή]ς$/.test(w)) wrong.add(w)
    }
    // whoever is left with his -ς is foreign, and somebody decided so
    expect([...wrong].sort()).toEqual(['Άμος', 'Ανάς', 'Γιαχμπάς', 'Γιόνας', 'Γκαγιάς', 'Ερνέστας', 'Λόμπος', 'Μπαντάς', 'Μπίμπας', 'Ναχμίας', 'Νικολάς', 'Ντάγκλας', 'Πινχάς', 'Καμπέσας', 'Κάρλος', 'Λούκας', 'Μάτος', 'Ματίας', 'Νιάς', 'Νίκλας', 'Παλάσιος', 'Τόμας', 'Φίτος', 'Ούρος', 'Ρος', 'Λάγιος', 'Μπάλας', 'Μπάριος', 'Ντόμπος', 'Σάντος', 'Αρούνας', 'Μπίμπρας', 'Γιάνκος', 'Κοντρέρας', 'Ντίας', 'Τζος'].sort())
  })
  it('a foreign man new to the archive is decided, not declined by accident', () => {
    const GREEK_FIRST = new Set('Άγγελος Θεολόγος Κλεάνθης Κρέων Αλέξης Χρυσόστομος Τραϊανός Θοδωρής Ανέστης Χρίστος Φώντας Μάριος Θεόφιλος Μίλτος Σταμάτης Θύμιος Παυλάκης Βάιος Σαμουήλ Διονύσης Πάρης Γεράσιμος Θεοδόσης Άκης Μάκης Λύσσανδρος Τρύφωνας Λάμπρος Γουλιέλμος Βίκτωρας Ξενοφώντας Σίμος Λέλος Πάτροκλος Τριαντάφυλλος Ευριπίδης Ρίζος Περικλής Ταξιάρχης Θεοφάνης Πανίκος Μαυρουδής Βαλεντίνος Χριστόφορος Ιορδάνης Ναπολέων Λάμπης Θέμος Θεμιστοκλής Ευθύμης Νότης Ματθαίος Διονύσιος Κίμωνας Ζώης Γιαννάκης Σάκης Ξενοφών Φανής Αριστομένης Ηρακλής Αινείας Πολύδωρος Σγουρής Άλκης Κοσμάς Θέμης Γιώτης Γιάγκος Σούλης Παράσχος Λάλης Ιάκωβος Λουκιανός Ακύλας Θόδωρος Ραφαήλ Ελευθέριος Αγάπιος Πασχάλης Νεκτάριος Μιχαήλ Σώτος Γκίκας Αυγουστής Παρασκευάς Λυκούργος Θρασύβουλος Όθων Σαράντος Κωνταντίνος Στέργιος Σήφης Αλέξανδρος Αναστάσιος Ανδρέας Αντρέας Άνθιμος Αιμίλιος Αλέκος Αντώνης Απόστολος Αργύρης Άρης Αριστείδης Αχιλλέας Βαγγέλης Βασίλης Γιάννης Γιούρκας Γιώργος Γρηγόρης Δημήτρης Δημοσθένης Διαμαντής Διομήδης Επαμεινώνδας Ηλίας Θανάσης Θεόδωρος Θεοφύλακτος Θωμάς Ιεροκλής Ιωάννης Κλεόπας Κυριάκος Κωνσταντίνος Κώστας Λάζαρος Λάκης Λευτέρης Λεωνίδας Λούης Λουκάς Λύσανδρος Μανώλης Μαρίνος Μάρκος Μηνάς Μήτσος Μίμης Μιχάλης Μπάμπης Ντέμης Ντίνος Νίκος Οδυσσέας Ορέστης Παμπουλής Παναγιώτης Παντελής Παύλος Πέτρος Σάββας Σπύρος Σταύρος Στάθης Στέλιος Στέργος Στέφανος Στράτος Σωκράτης Σωτήρης Τάκης Τάσος Τότης Φάνης Φίλιππος Φραγκίσκος Φώτης Χαράλαμπος Χάρης Χρήστος'.split(' '))
    /** Greek by their fathers, whatever the first name */
    const GREEK_LAST = ['Βίκτωρ Κλωναρίδης', 'Βίκτωρ Μητρόπουλος', 'Ελίνι Δημούτσος', 'Κρις Καλαντζής', 'Κρις Καλατζής', 'Άνταμ Τζανετόπουλος', 'Βίκτωρ Ντόριαν Κλωναρίδης', 'Τζίμι Πατίκας', 'Πολ Χατζόπουλος', 'Πολ Κατσέτης', 'Νταν Καρασπύρος', 'Μάικ Γαλάκος', 'Νταν Γεωργιάδης', 'Πέτερ Περσίδης', 'Υβ Τριαντάφυλλος', 'Τόμας Λάφτσης']
    const odd = people.filter(v => greekName(v, 'acc') !== v && !GREEK_FIRST.has(v.split(' ')[0]!) && !GREEK_LAST.includes(v))
    expect(odd).toEqual([])
  })
})
