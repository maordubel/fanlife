/**
 * LIFE · the hood — THE ARCHIVE'S QUESTIONS IN HIS LANGUAGE. The trivia bank writes in English, from a handful of fixed
 * forms (`lib/trivia`); on a Hebrew screen each form has its Hebrew one and the names come from `archive.he.json`
 * (`arc.<name>` in the screen's table). A form or a name it does not know stays as the archive has it: never guessed.
 */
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
const said = (forms: readonly Form[], s: string): string => { for (const [re, line] of forms) { const m = s.match(re); if (m) return line(...m.slice(1).map(x => x ?? '')) } return s }

export function archiveShown<T extends Asked>(q: T): T {
  if (screenLang() !== 'he') return q
  return {...q, prompt: said(PROMPTS, q.prompt), options: q.options.map(n), explain: said(EXPLAINS, q.explain)}
}
/** a row's title as the archive writes it: "A 2-0 B (after extra time, 3-1 on penalties), Ramat Gan Stadium" */
export function titleShown(title: string | null): string | null {
  const m = screenLang() === 'he' && title ? title.match(/^(.+?) (\d+)\s*[-–]\s*(\d+) ([^(,]+?)(?: \((.+)\))?(?:, (.+))?$/) : null
  return m ? `${n(m[1]!)} ${goals(`${m[2]}–${m[3]}`)} ${n(m[4]!)}${m[5] ? ` (${pieces(m[5])})` : ''}${m[6] ? `, ${pieces(m[6])}` : ''}` : title && pieces(title)
}
/** a scoreline, the home side first: isolated, so a line that runs right to left keeps its order */
export const scoreShown = (home: string, h: number, a: number, away: string): string => (screenLang() === 'he' ? `${n(home)} ${goals(`${h}–${a}`)} ${n(away)}` : `${home} ${h}–${a} ${away}`)
/** who meets whom */
export const sidesShown = (home: string, away: string): string => (screenLang() === 'he' ? `${n(home)} נגד ${n(away)}` : `${home} v ${away}`)
/** a club's name on the screen: in his language where the table has it */
export const clubShown = (name: string): string => pieces(name)
/** a bus stop's: "HaYarkon/Trumpeldor" */
export const stopShown = (name: string | null): string | null => name && (tr('arc.' + name) ?? name)
