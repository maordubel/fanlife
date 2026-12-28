/**
 * LIFE · the hood — THE ARCHIVE'S QUESTIONS IN HIS LANGUAGE. The trivia bank writes in English, from a handful of fixed
 * forms (`lib/trivia`); on a Hebrew or a Greek screen each form has its own and the names come from `archive.<lang>.json`
 * (`arc.<name>` in the screen's table). A form or a name it does not know stays as the archive has it: never guessed.
 */
import STREETS_HE from '../map/street-names.he.json'
import {screenLang, tr} from '../lang'

type Asked = {prompt: string; options: string[]; explain: string}
/** a name, a place, a maker: brands stay in their own letters */
const n = (s: string): string => tr('arc.' + s) ?? s
/** a line made of known pieces ("UEFA Cup, third round"): said whole or left whole */
const pieces = (s: string): string => { const whole = tr('arc.' + s); if (whole) return whole
  const parts = s.split(/(, | · )/), his = parts.map((p, i) => (i % 2 ? p : tr('arc.' + p))); return his.every(p => p !== undefined) ? his.join('') : s }
const MONTHS: Record<string, string> = {Jan: 'ינואר', Feb: 'פברואר', Mar: 'מרץ', Apr: 'אפריל', May: 'מאי', Jun: 'יוני', Jul: 'יולי', Aug: 'אוגוסט', Sep: 'ספטמבר', Sept: 'ספטמבר', Oct: 'אוקטובר', Nov: 'נובמבר', Dec: 'דצמבר'}
const day = (s: string): string => s.replace(/(\d+) ([A-Z][a-z]+) (\d{4})/, (m, d: string, mo: string, y: string) => (MONTHS[mo] ? `${d} ב${MONTHS[mo]} ${y}` : m))
/** a score as it is read in a Hebrew line: the first side's goals first */
const goals = (s: string): string => `\u2066${s}\u2069`
const ended = (w: string): string => ({win: 'ניצחון', draw: 'תיקו', defeat: 'הפסד'}[w] ?? w)
/** "A 2-1 B, cup, date" */
const result = (s: string): string => { const m = s.match(/^(.+?) (\d+-\d+) (.+?), (.+), (\d+ \w+ \d{4})$/); return m ? `${n(m[1]!)} ${goals(m[2]!)} ${n(m[3]!)}, ${n(m[4]!)}, ${day(m[5]!)}` : s }

type Form = [RegExp, (...g: string[]) => string]
const PROMPTS: Form[] = [
  [/^Hapoel beat Milan in 2002 with a Kleschenko volley\..*$/, () => 'הפועל ניצחה את מילאן ב-2002 משער של סרגיי קלשנקו. הקהל ה"ביתי" היה צריך לנסוע. באיזו עיר שוחק המשחק?'],
  [/^Barcelona held out until late in Athens in 2002\..*$/, () => 'ברצלונה החזיקה עד הסוף באתונה, 2002. איך נתן אנגלוס בסינאס לפנאתינייקוס את היתרון לקחת לקאמפ נואו?'],
  [/^Where did (.+) line up for (.+)\?$/, (p, c) => `באיזה תפקיד שיחק ${n(p)} ב${n(c)}?`],
  [/^Picture (.+) in an? (.+) shirt\. What was his position\?$/, (p, c) => `דמיין את ${n(p)} בחולצה של ${n(c)}. מה היה התפקיד שלו?`],
  [/^(.+) (?:is|belongs) on the (.+) team sheet\. Which position was his\?$/, (p, c) => `${n(p)} רשום בהרכב של ${n(c)}. באיזה תפקיד?`],
  [/^Rewind to (.+) v (.+), (\d+ \w+ \d{4})(?: \((.+)\))?\. Minute ([\d+]+): who found the net\?$/, (a, b, d, cup, min) => `חוזרים אל ${n(a)} נגד ${n(b)}, ${day(d)}${cup ? ` (${n(cup)})` : ''}. דקה ${min}: מי כבש?`],
  [/^Picture (.+)['’]s ([\d/]+) (\w+) shirt\. Which maker belongs on the label\?$/, (c, y, k) => `דמיין את חולצת ${n(k)} של ${n(c)} מעונת ${y}. איזה יצרן כתוב על התווית?`],
  [/^From the shirt rail: (.+), ([\d/]+), (\w+)\. Which sponsor was on the front\?$/, (c, y, k) => `מהמתלה: ${n(c)}, ${y}, חולצת ${n(k)}. איזה ספונסר היה מקדימה?`],
  [/^(.+) (drew|beat|lost) (?:(\d+-\d+) (?:with|to) (.+?)|(.+?) (\d+-\d+)) in the (.+) on (\d+ \w+ \d{4})\. Who started in goal for (.+)\?$/, (c, how, s1, o1, o2, s2, cup, d) => `${n(c)} ${how === 'beat' ? 'ניצחה' : how === 'lost' ? 'הפסידה' : 'סיימה בתיקו'} ${goals(s1 || s2)} ${how === 'beat' ? 'את ' : how === 'lost' ? 'ל' : 'עם '}${n(o1 || o2)}, ${n(cup)}, ${day(d)}. מי פתח בשער של ${n(c)}?`],
  [/^(.+) final rewind: (\d+ \w+ \d{4}) in the (.+), .+ (\d+-\d+)\. Who were the opponents\?$/, (c, d, cup, s) => `חוזרים לגמר: ${day(d)}, ${n(cup)}, ${n(c)} ${goals(s)}. מי הייתה היריבה?`],
  [/^Who opened (.+)['’]s scoring against (.+?) in the (.+) on (\d+ \w+ \d{4})\?$/, (c, o, cup, d) => `מי כבש ראשון ל${n(c)} נגד ${n(o)}, ${n(cup)}, ${day(d)}?`],
  [/^Whose name went on the scoresheet for (.+?) against (.+?) in the (.+) on (\d+ \w+ \d{4})\?$/, (c, o, cup, d) => `מי כבש ל${n(c)} נגד ${n(o)}, ${n(cup)}, ${day(d)}?`],
  [/^(.+?) scored (twice )?for (.+?) in the (.+) on (\d+ \w+ \d{4})\. An? (\d+-\d+) (win|draw|defeat) — who were they playing\?$/, (p, two, c, cup, d, s, w) => `${n(p)} כבש ${two ? 'פעמיים ' : ''}ל${n(c)}, ${n(cup)}, ${day(d)}. ${ended(w)} ${goals(s)}. נגד מי שיחקו?`],
]
const EXPLAINS: Form[] = [
  [/^The first leg moved to Cyprus\..*$/, () => 'המשחק הראשון עבר לקפריסין. אוהדי הפועל ראו 1:0 באצטדיון GSP בניקוסיה.'],
  [/^Basinas converted the late penalty.*$/, () => 'בסינאס כבש בפנדל מאוחר, 1:0 במשחק הראשון של רבע גמר ליגת האלופות.'],
  [/^(.+) played as an? (\w+) for (.+) \(recorded ([\d–-]+)\)\.$/, (p, r, c, y) => `${n(p)} שיחק כ${n(r)} ב${n(c)} (רשום ${goals(y)}).`],
  [/^(.+) found the net against (.+) in minute ([\d+]+), (.+)\.$/, (p, o, m, d) => `${n(p)} כבש נגד ${n(o)} בדקה ${m}, ${day(d)}.`],
  [/^(.+)['’]s ([\d/]+) (\w+) shirt was made by (.+)\.$/, (c, y, k, b) => `את חולצת ${n(k)} של ${n(c)} מעונת ${y} ייצרה ${n(b)}.`],
  [/^(.+) was on the front of (.+)['’]s ([\d/]+) (\w+) shirt\.$/, (b, c, y, k) => `${n(b)} היה על חולצת ${n(k)} של ${n(c)} בעונת ${y}.`],
  [/^(.+) started in goal\. (.+)\.$/, (p, r) => `${n(p)} פתח בשער. ${result(r)}.`],
  [/^(.+), (\d+ \w+ \d{4})\. (.+) opened the scoring for (.+)\.$/, (r, d, p, c) => `${result(`${r}, ${d}`)}. ${n(p)} כבש ראשון ל${n(c)}.`],
  [/^(.+), (\d+ \w+ \d{4})\. (.+) scored (twice )?for (.+)\.$/, (r, d, p, two, c) => `${result(`${r}, ${d}`)}. ${n(p)} כבש ${two ? 'פעמיים ' : ''}ל${n(c)}.`],
  [/^(.+?) scored (twice )?against (.+?)\. (.+)\.$/, (p, two, o, r) => `${n(p)} כבש ${two ? 'פעמיים ' : ''}נגד ${n(o)}. ${result(r)}.`],
  [/^(.+, \d+ \w+ \d{4})\.$/, r => `${result(r)}.`],
]
/* Greek: the same forms, built so no article has to be guessed for a name (a club can be ο, η or το) */
const MESES: Record<string, string> = {Jan: 'Ιανουαρίου', Feb: 'Φεβρουαρίου', Mar: 'Μαρτίου', Apr: 'Απριλίου', May: 'Μαΐου', Jun: 'Ιουνίου', Jul: 'Ιουλίου', Aug: 'Αυγούστου', Sep: 'Σεπτεμβρίου', Sept: 'Σεπτεμβρίου', Oct: 'Οκτωβρίου', Nov: 'Νοεμβρίου', Dec: 'Δεκεμβρίου'}
const mera = (s: string): string => s.replace(/(\d+) ([A-Z][a-z]+) (\d{4})/, (m, d: string, mo: string, y: string) => (MESES[mo] ? `${d} ${MESES[mo]} ${y}` : m))
const telos = (w: string): string => ({win: 'Νίκη', draw: 'Ισοπαλία', defeat: 'Ήττα'}[w] ?? w)
const kit = (k: string): string => ({home: 'εντός έδρας', away: 'εκτός έδρας', third: 'τρίτη'}[k] ?? k)
const skor = (s: string): string => { const m = s.match(/^(.+?) (\d+-\d+) (.+?), (.+), (\d+ \w+ \d{4})$/); return m ? `${n(m[1]!)}–${n(m[3]!)} ${m[2]}, ${pieces(m[4]!)}, ${mera(m[5]!)}` : s }
const PROMPTS_EL: Form[] = [
  [/^Hapoel beat Milan in 2002 with a Kleschenko volley\..*$/, () => 'Η Χάποελ νίκησε τη Μίλαν το 2002 με γκολ του Κλεσένκο. Οι «γηπεδούχοι» έπρεπε να ταξιδέψουν. Σε ποια πόλη έγινε το ματς;'],
  [/^Barcelona held out until late in Athens in 2002\..*$/, () => 'Η Μπαρτσελόνα άντεξε ως το τέλος στην Αθήνα το 2002. Πώς έδωσε ο Άγγελος Μπασινάς το προβάδισμα πριν το Καμπ Νόου;'],
  [/^Where did (.+) line up for (.+)\?$/, (p, c) => `${n(p)}, ${n(c)}: σε ποια θέση έπαιζε;`],
  [/^Picture (.+) in an? (.+) shirt\. What was his position\?$/, (p, c) => `${n(p)} με τη φανέλα: ${n(c)}. Σε ποια θέση έπαιζε;`],
  [/^(.+) (?:is|belongs) on the (.+) team sheet\. Which position was his\?$/, (p, c) => `Στο φύλλο αγώνα, ${n(c)}: ${n(p)}. Σε ποια θέση;`],
  [/^Rewind to (.+) v (.+), (\d+ \w+ \d{4})(?: \((.+)\))?\. Minute ([\d+]+): who found the net\?$/, (a, b, d, cup, min) => `${n(a)}–${n(b)}, ${mera(d)}${cup ? ` (${pieces(cup)})` : ''}. ${min}ο λεπτό: ποιος σκόραρε;`],
  [/^Picture (.+)['’]s ([\d/]+) (\w+) shirt\. Which maker belongs on the label\?$/, (c, y, k) => `${n(c)}, φανέλα ${y}, ${kit(k)}. Ποια εταιρεία γράφει στην ετικέτα;`],
  [/^From the shirt rail: (.+), ([\d/]+), (\w+)\. Which sponsor was on the front\?$/, (c, y, k) => `Από την κρεμάστρα: ${n(c)}, ${y}, ${kit(k)}. Ποιος χορηγός ήταν στο στήθος;`],
  [/^(.+) (drew|beat|lost) (?:(\d+-\d+) (?:with|to) (.+?)|(.+?) (\d+-\d+)) in the (.+) on (\d+ \w+ \d{4})\. Who started in goal for (.+)\?$/, (c, how, s1, o1, o2, s2, cup, d) => `${n(c)}–${n(o1 || o2)}, ${telos(how === 'beat' ? 'win' : how === 'lost' ? 'defeat' : 'draw').toLowerCase()} ${s1 || s2}, ${pieces(cup)}, ${mera(d)}. Ποιος ξεκίνησε στο τέρμα, ${n(c)};`],
  [/^(.+) final rewind: (\d+ \w+ \d{4}) in the (.+), .+ (\d+-\d+)\. Who were the opponents\?$/, (c, d, cup, s) => `Πίσω στον τελικό: ${mera(d)}, ${pieces(cup)}, ${n(c)} ${s}. Ποιος ήταν ο αντίπαλος;`],
  [/^(.+) final rewind: (\d+ \w+ \d{4}) in the (.+)\. An? (\d+-\d+) (win|draw|defeat) — against which club\?$/, (c, d, cup, s, w) => `Πίσω στον τελικό: ${mera(d)}, ${pieces(cup)}, ${n(c)}. ${telos(w)} ${s}. Ποιος ήταν ο αντίπαλος;`],
  [/^Athens, 2006\. Júlio César beat Dida.*$/, () => 'Αθήνα, 2006. Ο Ζούλιο Σέζαρ νίκησε τον Ντίντα στο μοναδικό γκολ με τη Μίλαν. Πώς σκόραρε;'],
  [/^A different home for a European chapter: where did Olympiacos move.*$/, () => 'Άλλο σπίτι για την Ευρώπη: πού μετακόμισε ο Ολυμπιακός από το ΟΑΚΑ τη σεζόν 2002/03;'],
  [/^Before the 2024 final, El Kaabi scored a hat-trick.*$/, () => 'Πριν τον τελικό του 2024, χατ τρικ του Ελ Κααμπί σε εκτός έδρας νίκη 4–2. Σε ποιο αγγλικό γήπεδο πανηγύριζε ο Ολυμπιακός;'],
  [/^Who opened (.+)['’]s scoring against (.+?) in the (.+) on (\d+ \w+ \d{4})\?$/, (c, o, cup, d) => `${n(c)}, αντίπαλος: ${n(o)}, ${pieces(cup)}, ${mera(d)}. Ποιος έβαλε το πρώτο μας γκολ;`],
  [/^Whose name went on the scoresheet for (.+?) against (.+?) in the (.+) on (\d+ \w+ \d{4})\?$/, (c, o, cup, d) => `${n(c)}, αντίπαλος: ${n(o)}, ${pieces(cup)}, ${mera(d)}. Ποιος σκόραρε για μας;`],
  [/^(.+?) scored (twice )?for (.+?) in the (.+) on (\d+ \w+ \d{4})\. An? (\d+-\d+) (win|draw|defeat) — who were they playing\?$/, (p, two, c, cup, d, s, w) => `${n(p)}, ${two ? 'δύο γκολ' : 'γκολ'} με ${n(c)}, ${pieces(cup)}, ${mera(d)}. ${telos(w)} ${s}. Ποιος ήταν ο αντίπαλος;`],
]
const EXPLAINS_EL: Form[] = [
  [/^The first leg moved to Cyprus\..*$/, () => 'Το πρώτο ματς έγινε στην Κύπρο: 1–0 στο ΓΣΠ, στη Λευκωσία.'],
  [/^Basinas converted the late penalty.*$/, () => 'Ο Μπασινάς ευστόχησε στο πέναλτι στο τέλος: 1–0 στο πρώτο προημιτελικό του Τσάμπιονς Λιγκ.'],
  [/^Júlio César curled the free kick.*$/, () => 'Με φάουλ, με φάλτσα, πάνω από τον συμπατριώτη του, στο 32ο λεπτό.'],
  [/^The club moved to Rizoupoli in 2002\/03.*$/, () => 'Στη Ριζούπολη από το 2002/03, για δύο χρόνια.'],
  [/^Aston Villa hosted the first leg\..*$/, () => 'Στο πρώτο ματς, στο Βίλα Παρκ: τρία από τα τέσσερα γκολ τα έβαλε ο Ελ Κααμπί.'],
  [/^(.+) played as an? (\w+) for (.+) \(recorded ([\d–-]+)\)\.$/, (p, r, c, y) => `${n(p)}, ${n(c)} (${y}): ${n(r.charAt(0).toUpperCase() + r.slice(1)).toLowerCase()}.`],
  [/^(.+) found the net against (.+) in minute ([\d+]+), (.+)\.$/, (p, o, m, d) => `${n(p)}, ${m}ο λεπτό, αντίπαλος: ${n(o)}, ${mera(d)}.`],
  [/^(.+)['’]s ([\d/]+) (\w+) shirt was made by (.+)\.$/, (c, y, k, b) => `${n(c)}, ${y}, ${kit(k)}: ${n(b)}.`],
  [/^(.+) was on the front of (.+)['’]s ([\d/]+) (\w+) shirt\.$/, (b, c, y, k) => `${n(c)}, ${y}, ${kit(k)}: ${n(b)} στο στήθος.`],
  [/^(.+) started in goal\. (.+)\.$/, (p, r) => `Στο τέρμα: ${n(p)}. ${skor(r)}.`],
  [/^(.+), (\d+ \w+ \d{4})\. (.+) opened the scoring for (.+)\.$/, (r, d, p) => `${skor(`${r}, ${d}`)}. Πρώτο γκολ: ${n(p)}.`],
  [/^(.+), (\d+ \w+ \d{4})\. (.+) scored (twice )?for (.+)\.$/, (r, d, p, two) => `${skor(`${r}, ${d}`)}. ${two ? 'Δύο γκολ' : 'Γκολ'}: ${n(p)}.`],
  [/^(.+?) scored (twice )?against (.+?)\. (.+)\.$/, (p, two, _o, r) => `${two ? 'Δύο γκολ' : 'Γκολ'}: ${n(p)}. ${skor(r)}.`],
  [/^(.+, \d+ \w+ \d{4})\.$/, r => `${skor(r)}.`],
]
const said = (forms: readonly Form[], s: string): string => { for (const [re, line] of forms) { const m = s.match(re); if (m) return line(...m.slice(1).map(x => x ?? '')) } return s }

export function archiveShown<T extends Asked>(q: T): T {
  const he = screenLang() === 'he'
  if (!he && screenLang() !== 'el') return q
  return {...q, prompt: said(he ? PROMPTS : PROMPTS_EL, q.prompt), options: q.options.map(n), explain: said(he ? EXPLAINS : EXPLAINS_EL, q.explain)}
}
/** a score inside a line that may run right to left */
const ran = (s: string): string => (screenLang() === 'he' ? goals(s) : s)
/** a row's title as the archive writes it: "A 2-0 B (after extra time, 3-1 on penalties), Ramat Gan Stadium" */
export function titleShown(title: string | null): string | null {
  const m = screenLang() !== 'en' && title ? title.match(/^(.+?) (\d+)\s*[-–]\s*(\d+) ([^(,]+?)(?: \((.+)\))?(?:, (.+))?$/) : null
  return m ? `${n(m[1]!)} ${ran(`${m[2]}–${m[3]}`)} ${n(m[4]!)}${m[5] ? ` (${pieces(m[5])})` : ''}${m[6] ? `, ${pieces(m[6])}` : ''}` : title && pieces(title)
}
/** a scoreline, the home side first: isolated, so a line that runs right to left keeps its order */
export const scoreShown = (home: string, h: number, a: number, away: string): string => `${n(home)} ${ran(`${h}–${a}`)} ${n(away)}`
/** who meets whom */
export const sidesShown = (home: string, away: string): string => (screenLang() === 'he' ? `${n(home)} נגד ${n(away)}` : screenLang() === 'el' ? `${n(home)} – ${n(away)}` : `${home} v ${away}`)
/** a Hebrew name that reached the archive letter by letter ("Lanedao" for לנדאו): how the man's name is written in English */
const LATIN_NAME: Readonly<Record<string, string>> = {'Gili Lanedao': 'Gili Landau', Pilos: 'Yuval Pilus', 'Shimon Gareshon': 'Shimon Gershon', 'Gavor Holemai': 'Gábor Halmai', 'Eli Khn': 'Eli Cohen', 'Miki Ben Shaterit': 'Miki Ben Shitrit', 'Benny Rovin': 'Benny Rubin', 'David Sharevit': 'David Sharvit'}
/** a man the archive names, as his name is written in the player's language (scripts/life/i18n/album-names.ts) */
export const manShown = (name: string): string => tr('arc.' + name) ?? LATIN_NAME[name] ?? name.replace(/ \((?:athlete|footballer)[^)]*\)$/, '')
/** a club's name on the screen: in his language where the table has it */
export const clubShown = (name: string): string => pieces(name)
/** a bus stop's: "HaYarkon/Trumpeldor". The map is today's: before the light rail ran (2023) its station is only the street */
type Stop = {name: string | null; /** as the town itself writes it */ own?: string; /** on the line from home to the ground */ d?: number}
/** Greek street and stop names in Latin letters, the way Athens' own signs carry them (ELOT 743) */
const LATIN: Record<string, string> = {α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o'}
export const latin = (s: string): string => s.normalize('NFD').replace(/[\u0301\u0308]/g, '').toLowerCase().replace(/([αε])υ(?=[βγδζλμνραεηιουω])/g, '$1v').replace(/([αεη])υ/g, '$1f').replace(/ου/g, 'ou').replace(/γγ/g, 'ng').replace(/[α-ως]/g, c => LATIN[c] ?? c).replace(/(^|[\s./-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\bKai\b/g, 'kai')
export const stopShown = (stop: Stop, year?: number | null): string | null => {
  const old = !!year && year < 2023, n = stop.name && old ? stop.name.replace(/ LRT Station$/, ' Street').replace(/ LRT Station\//, '/') : stop.name; if (!n) return null
  const own = stop.own && (old ? stop.own.replace(/^ת\.רק״ל /, '') : stop.own), lang = screenLang(), greek = /[Α-Ωα-ω]/.test(n)
  return tr('arc.' + n) ?? (lang === 'he' ? (own && /[א-ת]/.test(own) ? own : (STREETS_HE as Record<string, string>)[n] ?? n) : lang !== 'el' && greek ? latin(n) : n) }
/** a line's stops by name: the one with no name on the map at his street is home's, the one at the far end is the ground's */
export const stopNames = (stops: readonly Stop[], year: number | null | undefined, w: (k: string, v?: Record<string, string>) => string): string[] =>
  stops.map((s, i) => stopShown(s, year) ?? (i === 0 ? w('hood.place.home') : i === stops.filter(q => q.d !== undefined).length - 1 ? w('hood.place.ground') : w('hood.bus.stopN', {n: String(i + 1)})))
