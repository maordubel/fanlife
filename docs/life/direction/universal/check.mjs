// The LIFE universal script is written as Markdown a person can read and a page can play.
// This checks that it holds together: every choice is remembered, every slot is filled, every character matters.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(DIR, '../../../..')
export const NAMES = {
  'פוגי': 'מריוס', 'קובי': 'דימיטריס', 'רחל': 'מריה', 'אופיר': 'קוסטאס', 'עמית': 'פבלוס', 'אפי': 'איליאס', 'קרן': 'דספינה', 'רפי': 'ואנגליס',
  'אילן': 'סוטיריס', 'בתיה': 'פוטיני', 'בארי': 'ספירוס', 'לירון': 'אנטוניס', 'עליזה': 'דורה', 'מלמד': 'מיכליס', 'סוקו': 'לוקאס', 'פרדי': 'טאסוס',
  'דודו': 'לאונידס', 'לימור': 'זואי', 'יוסף': 'אריס', 'ירון': 'סטברוס', 'אסף': 'וסיליס', 'אולי': 'מילטוס', 'יונתן': 'פוטיס', 'מלאני': 'אלכסנדרה',
  'דור': 'תודוריס', 'ארז מחיפה': "אנג'לוס", 'ארז': 'אכילאס', 'ענבל': 'ואסו', 'ליאור': 'אורסטיס', 'שני': 'ארטמיס', 'נועם': 'מאקיס', 'מאיה': 'רנה',
  'מתוקי': 'גריגוריס', 'רומא': 'פאנוס', 'לינה': 'קליאו', 'ניקו': 'סאקיס', 'תמר': 'יואנה', 'אלכס': 'תאנוס', 'מיכל': 'קטרינה', 'אדם': 'סוקרטיס',
  'אזולאי': 'סטליוס', 'שלומי': 'דיוניסיס', 'יבגני': 'ניקיטאס', 'נטע': 'פיליפוס', 'גור': 'סטפנוס', 'מישל': 'ניקוס',
  // Parts, not names: the same word in every club.
  'הזקן': 'הזקן', 'המורה': 'המורה', 'המוכר': 'המוכר', 'המאמן': 'המאמן', 'הילד': 'הילד', 'הסדרן הזקן': 'הסדרן הזקן', 'עורך': 'העורך', 'היריבה': 'היריבה', 'החיים': 'החיים', 'מה שהוא': 'מה שהוא',
  // Real people: Hapoel only, never carried to another club.
  'שחור': null, 'עומר הרמש': null,
}
/** Names that are also everyday words are swapped only inside braces. */
export const SAFE = ['אופיר', 'עמית', 'אפי', 'לימור', 'לירון', 'בארי', 'קובי', 'פוגי', 'סוקו', 'עליזה', 'יונתן', 'מתוקי', 'ענבל', 'יבגני', 'בתיה', 'ניקו', 'רומא', 'אלכס', 'לינה', 'דודו', 'רפי', 'פרדי', 'ירון', 'אילן', 'יוסף', 'מאיה', 'נועם', 'אסף', 'תמר', 'מלמד', 'קרן', 'מישל']
export const FORCES = ['אגרוף', 'רגל', 'עט', 'כיס', 'גרון', 'מפתח', 'דרך', 'בית']

/** Resolve {hapoel//panathinaikos} and {name} for one club (0 Hapoel, 1 Panathinaikos). Nested slots resolve inside out. */
export function resolve(text, club) {
  let prev
  do {
    prev = text
    text = text.replace(/\{([^{}]*)\}/g, (_, inner) => {
      if (inner.includes('//')) return inner.split('//')[club]
      if (!(inner in NAMES)) return inner
      if (club === 0) return inner === 'עורך' ? 'העורך' : inner
      return NAMES[inner] ?? inner
    })
  } while (text !== prev)
  if (club === 1) for (const n of SAFE) text = text.replace(new RegExp(`(^|[^א-ת])([ולבשמכה]{0,2})${n}(?![א-ת])`, 'g'), `$1$2${NAMES[n]}`)
  return text
}

const err = []
const field = (lines, key) => lines.find((l) => l.startsWith(`- ${key}: `))?.slice(key.length + 4)

export function parse(dir = DIR) {
  const scenes = []
  let act = ''
  for (const f of ['1-childhood-youth.md', '2-grown.md', '3-lives.md']) {
    for (const block of fs.readFileSync(path.join(dir, f), 'utf8').split(/^(?=##+ )/m)) {
      if (/^## /.test(block)) act = block.split('\n')[0].slice(3)
      const h = block.match(/^### (\d+)\. (.+)/)
      if (h) scenes.push({ n: +h[1], title: h[2], act, lines: block.split('\n').slice(1), steps: [] })
      else if (/^#### /.test(block)) scenes.at(-1).steps.push(step(block.split('\n'), scenes.at(-1).n))
    }
  }
  for (const s of scenes) {
    const L = s.lines
    for (const [k, key] of [['tone', 'טון'], ['q', 'שאלה'], ['want', 'רוצים'], ['frame', 'פריים ראשון'], ['sound', 'צליל ראשון'], ['learn', 'לומדים'], ['pic', 'תמונה'], ['life', 'חיים'], ['when', 'מתי']]) s[k] = field(L, key)
    s.big = !!field(L, 'ערב גדול')
    s.clubs = [field(L, 'הפועל') ?? s.when, field(L, 'פנאתינאיקוס') ?? s.when]
    s.echo = L.filter((l) => /^- אם \d/.test(l)).map((l) => {
      const i = l.indexOf(': ')
      return { ids: l.slice(5, i).split(' או ').map((x) => x.trim()), text: l.slice(i + 2) }
    })
    const tail = s.steps.at(-1).rest
    for (const [k, key] of [['late', 'איחור'], ['last', 'סוף'], ['box', 'קופסה']]) s[k] = field(tail, key)
    s.steps.forEach((x) => delete x.rest)
    delete s.lines
  }
  return scenes
}

function step(lines, n) {
  const m = lines[0].match(/^#### ([א-ת])\. (.+?)(?: \((לא אם|רק אם) (\d+[א-ת]\d)\))?$/)
  if (!m) throw Error(lines[0])
  const s = { k: m[1], title: m[2], cond: m[3] ? { not: m[3] === 'לא אם', id: m[4] } : null, talk: [], opts: [], rest: [] }
  for (const l of lines.slice(1)) {
    if (!l.trim()) continue
    const q = l.match(/^> (בימוי|ידיים|משחקון): (.+)/)
    if (q) { s[{ 'בימוי': 'dir', 'ידיים': 'hands', 'משחקון': 'act' }[q[1]]] = q[2]; continue }
    if (l.startsWith('- [')) {
      const o = l.match(/^- \[(.+?)\] (?:(.+?) )?⟵ (.+)$/)
      if (!o) { err.push(`${n}${s.k}: כפתור לא תקין: ${l.slice(0, 60)}`); continue }
      const parts = o[3].split(' · ')
      const c = { id: `${n}${s.k}${s.opts.length + 1}`, b: o[1], r: o[2] ?? '', note: '', f: {}, crack: 0 }
      for (const p of parts) {
        const kv = p.match(/^(כוח|פרס|מחיר|הופך): (.+)/)
        if (!kv) { if (p === 'סדק') c.crack++; else c.note = p; continue }
        if (kv[1] === 'כוח') for (const f of kv[2].split(', ')) { if (!FORCES.includes(f)) err.push(`${c.id}: כוח לא קיים ${f}`); c.f[f] = (c.f[f] ?? 0) + 1 }
        else c[{ 'פרס': 'prize', 'מחיר': 'price', 'הופך': 'turn' }[kv[1]]] = kv[2]
      }
      s.opts.push(c); continue
    }
    if (l.startsWith('- ')) { s.rest.push(l); continue }
    s.talk.push(l)
  }
  return s
}

export function cast(dir = DIR) {
  const out = []
  let group = ''
  for (const b of fs.readFileSync(path.join(dir, '4-cast.md'), 'utf8').split(/^(?=##+ )/m)) {
    if (/^## /.test(b)) group = b.split('\n')[0].slice(3)
    if (!/^### /.test(b)) continue
    const L = b.split('\n'), c = { name: L[0].slice(4).trim(), group }
    for (const [k, key] of [['who', 'מי'], ['want', 'רוצה'], ['hands', 'מחווה'], ['line', 'משפט'], ['warm', 'מתקרב'], ['cool', 'מתרחק'], ['opens', 'פותח'], ['without', 'בלעדיו'], ['end', 'בסוף']]) {
      c[k] = field(L, key)
      if (!c[k]) err.push(`${c.name}: חסר ${key}`)
    }
    out.push(c)
  }
  return out
}

/** Panathinaikos plays the same stations in the order its own history gives them. */
export const order = (scenes, club) => {
  const main = scenes.filter((s) => s.n <= 35)
  if (!club) return main.map((s) => s.n)
  const key = { 4: 4.9, 5: 4.95, 21: 15.5, 22: 25.5, 26: 26.2, 27: 28.2, 28: 26.5, 29: 30.5 }
  return main.map((s) => s.n).sort((a, b) => (key[a] ?? a) - (key[b] ?? b))
}

function check() {
  const scenes = parse(), people = cast(), ids = new Map()
  for (const s of scenes) for (const st of s.steps) for (const o of st.opts) ids.set(o.id, o)
  const acts = new Set((fs.existsSync(path.join(REPO, 'lib/life')) ? grepActs() : []))
  let prevTone = ''
  for (const s of scenes) {
    for (const k of ['tone', 'q', 'want', 'frame', 'sound', 'pic']) if (!s[k]) err.push(`${s.n}: חסר ${k}`)
    if (s.n <= 35) {
      for (const k of ['learn', 'late', 'last', 'box']) if (!s[k]) err.push(`${s.n}: חסר ${k}`)
      if (!s.clubs[0] || !s.clubs[1]) err.push(`${s.n}: חסר חריץ מועדון`)
      if (s.tone === prevTone) err.push(`${s.n}: אותו טון פעמיים ברצף (${s.tone})`)
      prevTone = s.tone
    }
    for (const e of s.echo) for (const id of e.ids) {
      if (!ids.has(id)) err.push(`${s.n}: הד לבחירה שלא קיימת ${id}`)
      else if (parseInt(id) >= s.n && s.n <= 35) err.push(`${s.n}: הד לבחירה מאוחרת ${id}`)
      }
    for (const st of s.steps) {
      if (!st.dir || !st.hands) err.push(`${s.n}${st.k}: חסר בימוי או ידיים`)
      if (st.opts.length < 2) err.push(`${s.n}${st.k}: פחות משני כפתורים`)
      if (st.act && acts.size && !acts.has(st.act)) err.push(`${s.n}${st.k}: משחקון לא קיים במנוע: ${st.act}`)
      for (const o of st.opts) {
        if (!o.note) err.push(`${o.id}: לא נרשם כלום`)
        if (!o.r) err.push(`${o.id}: אין תגובה`)
        if (!Object.keys(o.f).length && !o.crack) err.push(`${o.id}: לא מזיז כלום`)
      }
    }
  }
  const all = scenes.map((s) => JSON.stringify(s)).join('\n')
  for (const m of all.matchAll(/\{([^{}/]+)\}/g)) if (/^[א-ת ]+$/.test(m[1]) && !(m[1] in NAMES)) err.push(`שם בסוגריים שלא מוכר: ${m[1]}`)
  for (const s of scenes) { const t = resolve(JSON.stringify(s), 1); for (const w of ['הפועל', 'אוסישקין', 'בלומפילד', 'טדי', 'בית"ר', 'רמת גן', 'שחור}', 'הרמש']) { const body = t.replace(resolve(s.clubs[0] ?? '', 1).replace(/"/g, '\\"'), ''); if (new RegExp(`(^|[^א-ת])[ולבשמכה]{0,2}${w}(?![א-ת])`).test(body)) err.push(`${s.n}: "${w}" נשאר בגרסת פנאתינאיקוס`) } }
  for (const c of people) {
    const n = scenes.filter((s) => JSON.stringify(s).includes(c.name) || (c.name.includes('איש המפתחות') && JSON.stringify(s).includes('איש המפתחות')) || (c.name === '{הסדרן הזקן}' && s.n === 3)).length
    c.scenes = n
    if (!n) err.push(`${c.name}: לא מופיע באף תחנה`)
  }
  // A choice must be remembered later in the life of each club, in the order that club plays.
  const later = [0, 1].map((club) => {
    const at = new Map(order(scenes, club).map((n, i) => [n, i])), seen = new Set()
    for (const s of scenes) {
      for (const e of s.echo) for (const id of e.ids) if (s.n > 35 || at.get(parseInt(id)) < at.get(s.n)) seen.add(id)
      for (const st of s.steps) if (st.cond) seen.add(st.cond.id)
    }
    return seen
  })
  // The last station and every third mission are remembered by the closing film itself.
  const closing = (id) => parseInt(id) === 35 || (parseInt(id) > 35 && parseInt(id) % 3 === 2)
  const lost = [0, 1].flatMap((club) => [...ids.keys()].filter((id) => !later[club].has(id) && !closing(id)).map((id) => [id, club]))
  console.log(`תחנות ${scenes.filter((s) => s.n <= 35).length} · משימות חיים ${scenes.filter((s) => s.n > 35).length} · צעדים ${scenes.flatMap((s) => s.steps).length} · כפתורים ${ids.size} · הדים ${scenes.reduce((a, s) => a + s.echo.length, 0)} · דמויות ${people.length}`)
  return { err, lost, ids, people }
}
function grepActs() {
  const out = new Set()
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.ts$/.test(f.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/'([a-z]+(?:-[a-z]+){0,3})'/g)) out.add(m[1]) } }
  walk(path.join(REPO, 'lib/life/hood'))
  return out
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = check()
  for (const [id, club] of r.lost) r.err.push(`${id} [${r.ids.get(id).b}] ⟵ ${r.ids.get(id).note}: אף אחד לא זוכר את זה אחר כך (${['הפועל', 'פנאתינאיקוס'][club]})`)
  if (r.err.length) { console.error(r.err.join('\n')); process.exitCode = 1 } else console.log('הכול מחובר.')
}
