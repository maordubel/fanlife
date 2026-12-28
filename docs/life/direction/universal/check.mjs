// The script's checker. Reads the Markdown beside it and fails on anything that would break the story:
// time that runs backwards, a chapter with no hook, a score the archive does not hold, a film nobody recorded.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(DIR, '../../../..')
export const NAMES = {
  'פוגי': 'מריוס', 'קובי': 'דימיטריס', 'רחל': 'מריה', 'אופיר': 'קוסטאס', 'עמית': 'פבלוס', 'אפי': 'איליאס', 'קרן': 'דספינה', 'רפי': 'ואנגליס',
  'אילן': 'סוטיריס', 'בתיה': 'פוטיני', 'בארי': 'ספירוס', 'לירון': 'אנטוניס', 'עליזה': 'דורה', 'מלמד': 'מיכליס', 'סוקו': 'לוקאס', 'פרדי': 'טאסוס',
  'דודו': 'לאונידס', 'לימור': 'זואי', 'יוסף': 'אריס', 'ירון': 'סטברוס', 'אסף': 'וסיליס', 'אולי': 'מילטוס', 'יונתן': 'פוטיס', 'מלאני': 'אלכסנדרה',
  'דור': 'תודוריס', 'ארז מחיפה': "אנג'לוס", 'ארז': 'אכילאס', 'ענבל': 'ואסו', 'ליאור': 'אורסטיס', 'שני': 'ארטמיס', 'נועם': 'מאקיס', 'מאיה': 'רנה',
  'מתוקי': 'גריגוריס', 'רומא': 'פאנוס', 'לינה': 'קליאו', 'ניקו': 'סאקיס', 'תמר': 'יואנה', 'אלכס': 'תאנוס', 'מיכל': 'קטרינה', 'אדם': 'סוקרטיס',
  'אזולאי': 'סטליוס', 'שלומי': 'דיוניסיס', 'יבגני': 'ניקיטאס', 'נטע': 'פיליפוס', 'גור': 'סטפנוס', 'מישל': 'ניקוס', 'נחום': 'באביס',
  // Parts, not names: the same word in every club.
  'הזקן': 'הזקן', 'המורה': 'המורה', 'המוכר': 'המוכר', 'המאמן': 'המאמן', 'הילד': 'הילד', 'הסדרן הזקן': 'הסדרן הזקן',
  // Real people: Hapoel only, never carried to another club.
  'שחור': null, 'עומר הרמש': null,
}
/** Names that are also everyday words are swapped only inside braces. */
export const SAFE = ['אופיר', 'עמית', 'אפי', 'לימור', 'לירון', 'בארי', 'קובי', 'פוגי', 'סוקו', 'עליזה', 'יונתן', 'מתוקי', 'ענבל', 'יבגני', 'בתיה', 'ניקו', 'רומא', 'אלכס', 'לינה', 'דודו', 'רפי', 'פרדי', 'ירון', 'אילן', 'יוסף', 'מאיה', 'נועם', 'אסף', 'תמר', 'מלמד', 'קרן', 'מישל', 'נחום', 'רחל']
export const FORCES = ['אגרוף', 'רגל', 'עט', 'כיס', 'גרון', 'מפתח', 'דרך', 'בית']
const FIELDS = { heb: 'הפועל', gre: 'פנאתינאיקוס', change: 'שינוי', open: 'נכנסים', risk: 'סכנה', head: 'בראש', feel: 'מרגישים', week: 'שבוע', day: 'היום', match: 'משחק', arch: 'ארכיון', eng: 'במנוע', ath: 'באתונה', hook: 'נשאר פתוח', bridge: 'גשר' }

/** Resolve {hapoel//panathinaikos} and {name} for one club (0 Hapoel, 1 Panathinaikos). Nested slots resolve inside out. */
export function resolve(text, club) {
  let prev
  do {
    prev = text
    text = text.replace(/\{([^{}]*)\}/g, (_, inner) => inner.includes('//') ? inner.split('//')[club] : (club ? NAMES[inner] : null) ?? inner)
  } while (text !== prev)
  if (club === 1) for (const n of SAFE) text = text.replace(new RegExp(`(^|[^א-ת])([ולבשמכה]{0,2})${n}(?![א-ת])`, 'g'), `$1$2${NAMES[n]}`)
  return text
}

const err = []
const FN = Object.fromEntries(Object.entries(FIELDS).map(([k, v]) => [v, k]))

/** One sequence: camera, hands, complications, talk, and the ways out of it. */
function seq(head, lines, at) {
  const [title, time, verb] = head.split(' · ')
  const s = { title, time, verb, cam: '', hands: '', turns: '', talk: [], outs: [], caught: '' }
  for (const l of lines) {
    if (!l.trim()) continue
    const q = l.match(/^> (מצלמה ועריכה|ידיים|מסתבך): (.+)/)
    if (q) { s[{ 'מצלמה ועריכה': 'cam', 'ידיים': 'hands', 'מסתבך': 'turns' }[q[1]]] = q[2]; continue }
    if (l.startsWith('- נתפסים: ')) { s.caught = l.slice(11); continue }
    if (l.startsWith('- ')) {
      const t = l.slice(2), f = t.match(/ · ([א-ת]+)$/)
      if (f && !FORCES.includes(f[1])) err.push(`${at}: כוח לא מוכר "${f[1]}"`)
      s.outs.push({ t: f ? t.slice(0, f.index) : t, f: f?.[1] ?? '' }); continue
    }
    s.talk.push(l)
  }
  return s
}

export function parse(dir = DIR) {
  const out = []
  let act = ''
  for (const f of ['1-childhood-youth.md', '2-grown.md']) for (const b of fs.readFileSync(path.join(dir, f), 'utf8').split(/^(?=##+ )/m)) {
    const L = b.split('\n')
    if (/^## /.test(b)) act = L[0].slice(3)
    const h = L[0].match(/^### (\d+)\. (.+)/)
    if (h) out.push({ n: +h[1], title: h[2], act, seqs: [] })
    const c = out.at(-1)
    if (!c || !/^###/.test(b)) continue
    // A chapter's own fields sit before its first sequence and after its last one.
    const rest = L.slice(1).filter((l) => { const m = l.match(/^- ([א-ת ]+): (.+)$/); if (m && FN[m[1]] && !(m[1] in NAMES)) { c[FN[m[1]]] = m[2]; return false } return true })
    if (/^#### /.test(b)) c.seqs.push(seq(L[0].replace(/^#### [א-ת]\. /, ''), rest, `פרק ${c.n}`))
  }
  return out
}

export function lives(dir = DIR) {
  const out = []
  for (const b of fs.readFileSync(path.join(dir, '3-lives.md'), 'utf8').split(/^(?=##+ )/m)) {
    const L = b.split('\n')
    if (/^## /.test(b)) out.push({ name: L[0].slice(3), power: L.find((l) => l.startsWith('- כוח: '))?.slice(7), verb: L.find((l) => l.startsWith('- הפועל: '))?.slice(9), seqs: [], nights: {}, end: '' })
    if (!/^#### /.test(b)) continue
    const v = out.at(-1), rest = []
    for (const l of L.slice(1)) {
      const m = l.match(/^- (\d+): (.+)/)
      if (m) v.nights[m[1]] = m[2]
      else if (l.startsWith('- דלת בסוף: ')) v.end = l.slice(12)
      else if (!l.startsWith('- באותו לילה')) rest.push(l)
    }
    v.seqs.push({ part: L[0].slice(5).split(' · ')[0], ...seq(L[0].slice(5).split(' · ').slice(1).join(' · '), rest, v.name) })
  }
  return out
}

export function cast(dir = DIR) {
  const out = []
  let group = ''
  for (const b of fs.readFileSync(path.join(dir, '4-cast.md'), 'utf8').split(/^(?=##+ )/m)) {
    if (/^## /.test(b)) group = b.split('\n')[0].slice(3)
    if (!/^### /.test(b)) continue
    const L = b.split('\n'), c = { name: L[0].slice(4).trim(), group }
    for (const [k, key] of [['who', 'מי'], ['want', 'רוצה'], ['hands', 'מחווה'], ['line', 'משפט'], ['warm', 'מתקרב'], ['cool', 'מתרחק'], ['opens', 'פותח'], ['moment', 'ברגע האמת'], ['without', 'בלעדיו'], ['end', 'בסוף']]) {
      c[k] = L.find((l) => l.startsWith(`- ${key}: `))?.slice(key.length + 4)
      if (!c[k]) err.push(`${c.name}: חסר ${key}`)
    }
    out.push(c)
  }
  return out
}

const SEASON = { 'ינואר': 0.02, 'חורף': 0.95, 'אביב': 0.3, 'קיץ': 0.55, 'סתיו': 0.8, 'דצמבר': 0.93 }
/** When a chapter happens, as a number that only has to grow. */
function when(line) {
  const d = line.match(/(\d{1,2})(?: ו־\d{1,2})?\.(\d{1,2})\.(\d{4})/) ?? line.match(/(\d{1,2})(?: ו־\d{1,2}\.\d{1,2})?()\.(\d{4})/)
  const first = line.split(' · ')[0], y = first.match(/(19|20)\d\d/), w = Object.keys(SEASON).find((k) => first.includes(k))
  if (/\d\.\d/.test(first) && d) return +d[3] + (+d[2] - 1) / 12 + +d[1] / 372
  return y ? +y[0] + (w ? SEASON[w] : 0.5) - (w === 'חורף' && +y[0] === 1995 ? 0.9 : 0) : null
}

function check() {
  const C = parse(), V = lives(), P = cast()
  if (C.length !== 27 || C.some((c, i) => c.n !== i + 1)) err.push('הפרקים לא רצופים 1 עד 27')
  const read = (p) => (fs.existsSync(path.join(REPO, p)) ? fs.readFileSync(path.join(REPO, p), 'utf8') : '')
  const films = ['lib/life/watch/hunt.ts', 'lib/life/watch/data.ts', 'lib/clubs/life/tracks.ts'].map(read).join('')
  const master = JSON.parse(read('content/generated/match-master.json') || '{"matches":[]}').matches
  const engine = []
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name)) : engine.push(f.name) }
  walk(path.join(REPO, 'lib/life/hood'))
  for (const club of ['heb', 'gre']) {
    let last = 0
    for (const c of C) {
      const t = when(c[club] ?? '')
      if (t === null) { if (!/חורף של משבר/.test(c[club])) err.push(`פרק ${c.n}: אין זמן ב${FIELDS[club]}`); continue }
      if (t < last) err.push(`פרק ${c.n}, ${FIELDS[club]}: הזמן הולך אחורה`)
      last = t
    }
  }
  const checked = new Set()
  for (const c of C) {
    for (const [k, v] of Object.entries(FIELDS)) if (!c[k]) err.push(`פרק ${c.n}: חסר "${v}"`)
    if (c.seqs.length < 2) err.push(`פרק ${c.n}: פחות משני רצפים`)
    if (!c.seqs.some((s) => s.caught)) err.push(`פרק ${c.n}: לא כתוב מה קורה כשנתפסים`)
    if (!c.seqs.some((s) => s.turns.split(' · ').length > 2)) err.push(`פרק ${c.n}: אין רצף עם שלוש הסתבכויות`)
    c.seqs.forEach((s, i) => {
      if (!s.cam || !s.hands || !s.verb || !s.time) err.push(`פרק ${c.n}, ${s.title}: חסר מצלמה, ידיים, פועל או זמן`)
      if (s.outs.length === 1 && c.n !== 27) err.push(`פרק ${c.n}, ${s.title}: יציאה אחת בלבד`)
      if (i && s.verb === c.seqs[i - 1].verb) err.push(`פרק ${c.n}: אותו פועל פעמיים ברצף (${s.verb})`)
    })
    for (const m of (c.arch ?? '').matchAll(/\b([A-Za-z0-9_-]{11})\b/g)) if (/[A-Z0-9_]/.test(m[1])) { if (films.includes(m[1])) checked.add(m[1]); else err.push(`פרק ${c.n}: סרט שלא רשום אצלנו ${m[1]}`) }
    // Every dated Hapoel score is compared with the archive row of that day.
    for (const m of resolve(c.arch ?? '', 0).matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})[^;.()]*?(\d{1,3}):(\d{1,3})/g)) {
      const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, rows = master.filter((x) => x.playedOn?.value === iso && x.score)
      if (+m[4] === 6 && +m[5] === 39) continue
      if (!rows.some((x) => [x.score.home, x.score.away].sort().join() === [+m[4], +m[5]].sort().join())) err.push(`פרק ${c.n}: ${iso} ${m[4]}:${m[5]} לא מתאים לארכיון`)
      else checked.add(iso)
    }
    for (const m of (c.eng ?? '').matchAll(/([a-z]+\.ts)/g)) if (!engine.includes(m[1])) err.push(`פרק ${c.n}: אין במנוע ${m[1]}`)
  }
  const force = Object.fromEntries(FORCES.map((f) => [f, 0]))
  for (const c of C) if (c.n < 15) for (const s of c.seqs) for (const o of s.outs) if (o.f) force[o.f]++
  for (const [f, n] of Object.entries(force)) if (n < 5) err.push(`הכוח "${f}" מופיע רק ${n} פעמים לפני גיל 21`)
  if (V.length !== 12) err.push(`${V.length} חיים במקום 12`)
  for (const v of V) {
    if (v.seqs.length !== 3) err.push(`${v.name}: צריך דלת, שיא ויום הפוך`)
    for (const n of [16, 19, 21, 22, 25, 27]) if (!v.nights[n]) err.push(`${v.name}: אין דרך משלו בפרק ${n}`)
    if (!v.end) err.push(`${v.name}: אין דלת בסוף`)
    for (const s of v.seqs) if (!s.cam || !s.hands || !s.outs.length) err.push(`${v.name}, ${s.title}: חסר מצלמה, ידיים או יציאה`)
  }
  for (const p of P) if (p.moment && !/פרק|פרקים|הדלת|השיא|מקור/.test(p.moment)) err.push(`${p.name}: לא כתוב איפה היא משנה משהו`)
  const all = [JSON.stringify(C), JSON.stringify(V)].join('\n')
  for (const m of all.matchAll(/\{([^{}/]+)\}/g)) if (/^[א-ת ]+$/.test(m[1]) && !(m[1] in NAMES)) err.push(`שם בסוגריים שלא מוכר: ${m[1]}`)
  for (const c of C) { const t = resolve(JSON.stringify({ ...c, heb: '' }), 1); for (const w of ['הפועל', 'אוסישקין', 'בלומפילד', 'טדי', 'בית"ר', 'זהבי', 'לנדאו']) if (new RegExp(`(^|[^א-ת])[ולבשמכה]{0,2}${w.replace('"', '\\\\?"')}(?![א-ת])`).test(t)) err.push(`פרק ${c.n}: "${w}" נשאר בגרסת פנאתינאיקוס`) }
  const S = C.flatMap((c) => c.seqs)
  console.log(`פרקים ${C.length} · רצפים ${S.length} ועוד ${V.length * 3} של החיים · יציאות ${S.reduce((a, s) => a + s.outs.length, 0)} · נתפסים ${S.filter((s) => s.caught).length} · דמויות ${P.length} · שורות וסרטים שנבדקו מול הארכיון ${checked.size}`)
  console.log('כוחות עד גיל 21:', Object.entries(force).map(([f, n]) => `${f} ${n}`).join(' · '))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  check()
  if (err.length) { console.error(err.join('\n')); process.exitCode = 1 } else console.log('הכול מחובר.')
}
