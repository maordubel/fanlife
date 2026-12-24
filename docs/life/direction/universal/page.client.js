(() => {
const { S: SCENES, P: PEOPLE, O: ORDER, N: NAMES, SAFE, F: FORCES } = DATA
/*RESOLVE*/
const $ = (q, r = document) => r.querySelector(q), byN = new Map(SCENES.map((s) => [s.n, s]))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const LIFE = { 'חוליגן': 'החוליגן', 'שחקן': 'שחקן הכדורגל', 'עיתונאי': 'העיתונאי', 'ספונסר': 'הספונסר', 'מנהיג': 'המנהיג ביציע', 'מייסד': 'המייסד', 'שדרן': 'השדרן', 'סוכן': 'הסוכן', 'כותב שירים': 'כותב השירים', 'נוסע': 'הנוסע', 'בעלים': 'הבעלים', 'אוהד': 'האוהד הפשוט' }
const ONE = { 'אגרוף': 'חוליגן', 'רגל': 'שחקן', 'עט': 'עיתונאי', 'כיס': 'ספונסר', 'גרון': 'מנהיג', 'מפתח': 'מייסד', 'דרך': 'נוסע', 'בית': 'אוהד' }
const TWO = { 'עט+גרון': 'שדרן', 'גרון+עט': 'כותב שירים', 'כיס+דרך': 'סוכן', 'כיס+מפתח': 'בעלים' }
const lifeScenes = (l) => SCENES.filter((s) => s.life && s.life.startsWith(l + ' ·'))
const opt = (id) => { const [, n, k, i] = id.match(/^(\d+)([א-ת])(\d)$/); return byN.get(+n).steps.find((s) => s.k === k).opts[i - 1] }

/* A force counts only beyond what the same moments offered to everyone, so "home", which is offered often, does not win by itself. */
const forces = (picks) => { const r = Object.fromEntries(FORCES.map((f) => [f, 0])); for (const id of picks) { const o = opt(id); for (const f in o.f) r[f] += o.f[f] } return r }
function lifeOf(picks) {
  const f = forces(picks), fair = Object.fromEntries(FORCES.map((k) => [k, 0]))
  for (const id of picks) { const m = id.match(/^(\d+)([א-ת])/), all = byN.get(+m[1]).steps.find((x) => x.k === m[2]).opts; for (const o of all) for (const k in o.f) fair[k] += o.f[k] / all.length }
  const rank = FORCES.map((k) => [k, (f[k] - fair[k]) / Math.sqrt(fair[k] || 1)]).sort((x, y) => y[1] - x[1]), [top, v] = rank[0]
  if (v <= 0) return 'אוהד'
  const two = rank.slice(1, 3).find(([k, w]) => w >= v * (top === 'עט' ? PAIR / 2.5 : PAIR) && TWO[top + '+' + k])
  return two ? TWO[top + '+' + two[0]] : ONE[top]
}
/* A pen beside a voice is a broadcaster much sooner than two trades are one. */
let PAIR = .4

let club = 0, st, eye = false
const KEY = 'life-script-3'
const fresh = () => ({ at: 0, seq: ORDER[club].slice(), phase: 0, picks: [], last: null, life: null, hist: [] })
const save = () => { if (quiet) return; try { localStorage.setItem(KEY + club, JSON.stringify({ ...st, hist: st.hist.slice(-30) })); localStorage.setItem(KEY, club) } catch { /* private window */ } }
const load = () => { try { const j = JSON.parse(localStorage.getItem(KEY + club)); return j && j.seq ? j : null } catch { return null } }
const T = (t) => resolve(String(t ?? '').replace(/\{החיים\}/g, LIFE[st?.life ?? lifeOf(st?.picks ?? [])]), club)
const H = (t) => esc(T(t)).replace(/`/g, '')
const has = (id) => st.picks.includes(id)
const scene = () => byN.get(st.seq[st.at])
const steps = (s) => s.steps.filter((x) => !x.cond || has(x.cond.id) !== x.cond.not)
const age = (s) => { const m = T(s.clubs[club]).match(/גיל (\d+)/); return m ? +m[1] : '' }

/* Faces are the painted people of THE WORKER, so only the Hapoel telling uses them. */
const FACE = { 'קובי': [['faceKobi', 14], ['faceKobi90', 30], ['faceKobi62', 41], ['faceKobi72']], 'רחל': [['faceRachel', 14], ['faceRachel90', 40], ['faceRachel60']], 'אופיר': [['faceOfir', 14], ['faceOfir90', 30], ['faceOfir40']], 'עמית': [['faceAmit', 14], ['faceAmit90', 30], ['faceAmit40']], 'אפי': [['faceEfi', 14], ['faceEfi96', 28], ['faceEfi44']], 'קרן': [['faceKeren', 14], ['faceKeren90', 30], ['faceKeren40']], 'פוגי': [['facePogi', 14], ['faceHero90', 18], ['faceSoldier', 22], ['facePogi32', 39], ['facePogi40', 45], ['facePogi47']], 'בארי': [['faceBarry']], 'בתיה': [['faceBatya']], 'הזקן': [['faceOldMan']], 'המורה': [['faceTeacher']], 'המוכר': [['faceVendor']], 'יוסף': [['faceYosef']], 'סוקו': [['faceSoko']], 'מלמד': [['faceMelamed']], 'לימור': [['faceLimor']], 'לירון': [['faceLiron']], 'עליזה': [['faceAliza']], 'אסף': [['faceAsaf']], 'דודו': [['faceDudu']], 'פרדי': [['faceFreddy']], 'ירון': [['faceYaron']], 'מישל': [['faceMichel']], 'הסדרן הזקן': [['faceUsher']] }
const face = (raw, a) => { const f = club ? null : FACE[raw.replace(/[{}]/g, '')]; return f && f.find(([, to]) => !to || a < to)[0] }
/* The pictures are of Hapoel's own places: Athens shows only rooms that belong to nobody. */
const NEUTRAL = ['living', 'panoRoomLiving', 'kitchen', 'bedroom', 'schoolyard', 'communityRoom', 'homeAdult', 'portEurope', 'deskNewsroom', 'workshopFix', 'rehearsal', 'pitchPark00', 'pitchSmall', 'storeroom', 'officeOwner', 'flatAway', 'corridor', 'busStation20', 'hallNew', 'kiosk', 'kioskNight']
const pic = (cls, id) => (!club || NEUTRAL.includes(id) ? `class="${cls}" style="--pic:url(img/${id}.webp)"` : `class="${cls} nopic"`)

const line = (l, a) => {
  const m = l.match(/^(\{[^{}]+\}|[א-ת' ]{2,14}): (".*)$/)
  if (!m) return `<p class="sl">${H(l)}</p>`
  const f = face(m[1], a)
  return `<p class="say">${f ? `<img src="img/${f}.webp" alt="" width="56" height="56">` : ''}<span><b>${H(m[1])}</b> ${H(m[2])}</span></p>`
}
const echoes = (s, picks) => s.echo.filter((e) => e.ids.some((i) => picks.includes(i)))

const worth = (w, x) => /^\d+$/.test(T(x)) ? (w === 'קיבלת' ? `נכנסו לארנק ${T(x)}` : `ירדו מהארנק ${T(x)}`) : `${w}: ${H(x)}`

/* ── play ── */
const stage = $('#stage')
function insert() {
  const n = st.seq[st.at], k = { 20: 0, 25: 1, 32: 2 }[n]
  if (k === undefined) return
  st.life ??= lifeOf(st.picks.filter((i) => parseInt(i) <= 20))
  const next = lifeScenes(st.life)[k].n
  if (!st.seq.includes(next)) st.seq.splice(st.at + 1, 0, next)
}
function go(fn) { st.hist.push(JSON.stringify([st.at, st.phase, st.picks.length, st.last, st.life, st.seq])); fn(); save(); draw(true) }
function back() { const h = st.hist.pop(); if (!h) return; const [at, phase, n, last, life, seq] = JSON.parse(h); Object.assign(st, { at, phase, last, life, seq }); st.picks.length = n; save(); draw(true) }
const pick = (id) => go(() => { st.picks.push(id); st.last = id })
const next = () => go(() => {
  const s = scene()
  if (st.last) st.last = null
  st.phase++
  if (st.phase > steps(s).length + 1 || (!s.last && st.phase > steps(s).length)) { insert(); st.at++; st.phase = 0; if (st.at === st.seq.length) st.done = true }
})

let quiet = false
function draw(focus) {
  if (quiet) return
  document.body.dataset.club = club
  if (st.at >= st.seq.length) return ending()
  const s = scene(), a = age(s), list = steps(s), mission = s.n > 35
  let body = '', foot = ''
  const go1 = (t) => `<button class="go" data-next>${t}</button>`
  if (st.phase === 0) {
    const e = echoes(s, st.picks)
    body = `<p class="slug">${H(s.frame)}</p><p class="sound"><i aria-hidden="true">♪</i> ${H(s.sound)}</p>${e.length ? `<div class="echo"><h3>מישהו זוכר</h3>${e.map((x) => `<p>${H(x.text)}<small>כי ${x.ids.filter(has).map((i) => H(opt(i).note)).join(', ')}</small></p>`).join('')}</div>` : ''}${eye ? `<dl class="eye"><dt>השאלה</dt><dd>${H(s.q)}</dd><dt>מי רוצה מה</dt><dd>${H(s.want)}</dd><dt>טון</dt><dd>${H(s.tone)}</dd>${s.learn ? `<dt>לומדים</dt><dd>${H(s.learn)}</dd>` : ''}</dl>` : ''}`
    foot = go1('להיכנס לסצנה')
  } else if (st.phase <= list.length) {
    const x = list[st.phase - 1]
    body = `<h3 class="beat">${H(x.title)}</h3><p class="dir">${H(x.dir)}</p>${eye ? `<dl class="eye"><dt>הידיים</dt><dd>${H(x.hands)}</dd>${x.act ? `<dt>משחקון</dt><dd dir="ltr">${x.act}</dd>` : ''}</dl>` : ''}${x.talk.map((l) => line(l, a)).join('')}`
    if (st.last) {
      const o = opt(st.last)
      body += `<div class="did"><p class="you">${/^"/.test(T(o.b)) ? 'אמרת' : 'עשית'}: ${H(o.b)}</p><p class="res">${H(o.r)}</p>${o.prize ? `<p class="gain">${worth('קיבלת', o.prize)}</p>` : ''}${o.price ? `<p class="cost">${worth('עלה לך', o.price)}</p>` : ''}${eye ? `<p class="force">${Object.entries(o.f).map(([f, v]) => f + (v > 1 ? ' ' + v : '')).join(', ')}${o.crack ? (Object.keys(o.f).length ? ', ' : '') + 'סדק' : ''}${o.turn ? ' · ' + H('הופך: ' + o.turn) : ''}. ${later(o.id)}</p>` : ''}</div>`
      foot = go1('הלאה')
    } else foot = `<div class="opts">${x.opts.map((o) => `<button data-pick="${o.id}" class="${/^"/.test(T(o.b)) ? 'q' : ''}">${H(o.b)}</button>`).join('')}</div>`
  } else {
    body = `<p class="last">${H(s.last)}</p><div class="box"><h3>נכנס לקופסה</h3><p>${H(s.box)}</p></div><details class="late"><summary>ואם הייתי מאחר?</summary><p>${H(s.late)}</p></details>`
    foot = go1('לתחנה הבאה')
  }
  stage.innerHTML = `<div class="film" data-n="${s.n}"><div class="frame ${s.big ? 'big' : ''}"><div ${pic('paint', s.pic)}></div><div class="title"><span class="age" aria-label="גיל ${a}">${a}</span><div><p>${H(s.clubs[club])}</p><h1>${H(s.title)}</h1>${mission ? '<p class="mis">משימה שהגיעה בגלל מה שעשית</p>' : ''}</div></div></div>
  <div class="text"><div class="beats" aria-hidden="true">${Array.from({ length: list.length + (s.last ? 2 : 1) }, (_, i) => `<i class="${i <= st.phase ? 'on' : ''}"></i>`).join('')}</div><div class="body" tabindex="-1">${body}</div><div class="foot">${foot}</div></div>
  <aside class="mem"><div class="tools"><button data-back ${st.hist.length ? '' : 'disabled'}>רגע אחורה</button><button data-eye aria-pressed="${eye}">עין הבמאי</button><button data-new>מההתחלה</button></div><h2>מה הרחוב זוכר</h2>${eye ? meters() : ''}<ol reversed>${st.picks.slice().reverse().map((i) => `<li>${H(opt(i).note)}</li>`).join('') || '<li class="none">עוד לא עשית כלום. זה גם משהו.</li>'}</ol><h2>לקפוץ לגיל</h2><div class="ages">${st.seq.map((n, i) => `<button data-at="${i}" class="${i === st.at ? 'now' : i < st.at ? 'past' : ''} ${n > 35 ? 'm' : ''}" title="${H(byN.get(n).title)}" aria-label="${H(byN.get(n).title)}, גיל ${age(byN.get(n))}">${age(byN.get(n))}</button>`).join('')}</div></aside></div>`
  if (focus) { const b = $('.body', stage); b.scrollTop = 0; if (b.scrollHeight > b.clientHeight + 8 && st.last) b.scrollTop = b.scrollHeight; b.focus({ preventScroll: true }); if (innerWidth <= 760) st.last ? $('.did', stage).scrollIntoView({ block: 'nearest' }) : scrollTo(0, 0) }
}
const later = (id) => { const r = SCENES.filter((s) => s.echo.some((e) => e.ids.includes(id)) || s.steps.some((x) => x.cond?.id === id)); return r.length ? 'חוזר ב: ' + r.map((s) => H(s.title)).join(', ') : 'חוזר בסרט הסיום' }
const meters = () => { const f = forces(st.picks); return `<p class="force">${FORCES.map((k) => `${k} ${f[k]}`).join(' · ')}<br>כרגע: ${LIFE[st.life ?? lifeOf(st.picks)]}</p>` }

function story() {
  const life = st.life ?? lifeOf(st.picks), P = st.picks.map((i) => ({ id: i, o: opt(i), n: parseInt(i) }))
  const f = forces(P.filter((p) => p.n <= 20).map((p) => p.id)), top = Object.keys(ONE).find((k) => ONE[k] === life) ?? Object.keys(TWO).find((k) => TWO[k] === life).split('+')[0]
  const first = P.find((p) => p.o.f[top]) ?? P[0]
  const crack = P.filter((p) => p.o.crack && p !== first).sort((a, b) => b.o.crack - a.o.crack || b.n - a.n)[0]
  const seen = new Set(st.seq)
  const mem = P.filter((p) => p !== first && p !== crack).map((p) => ({ ...p, s: SCENES.filter((s) => seen.has(s.n) && s.echo.some((e) => e.ids.includes(p.id))).at(-1) })).filter((p) => p.s).sort((a, b) => (age(b.s) - age(byN.get(b.n))) - (age(a.s) - age(byN.get(a.n))))[0]
  return { life, first, crack, mem, turn: P.find((p) => p.o.turn)?.o.turn, f }
}
function ending() {
  const e = story(), m = (h, p, x) => p ? `<article><span class="age">${age(byN.get(p.n))}</span><div><h3>${h}</h3><p>${H(p.o.note)}.</p>${x ? `<p class="small">${x}</p>` : ''}</div></article>` : ''
  const box = st.picks.map((i) => opt(i).prize).filter((x) => x && !/^\d/.test(T(x)))
  stage.innerHTML = `<div class="film end"><div class="frame big"><div ${pic('paint', 'busStation')}></div><div class="title"><div><p>${H('{פוגי}')}, סוף הפרק</p><h1>${e.turn ? H(e.turn) : LIFE[e.life]}</h1>${e.turn ? `<p class="mis">היה ${LIFE[e.life]}. הסתובב באמצע הדרך.</p>` : ''}</div></div></div><div class="text"><div class="body" tabindex="-1"><p class="slug">הדלת נסגרת. שלושה רגעים, בלי מוזיקה.</p>${m('זה התחיל פה', e.first)}${m('פה זה נסדק', e.crack)}${m('ואת זה מישהו זכר', e.mem, e.mem && H(e.mem.s.echo.find((x) => x.ids.includes(e.mem.id)).text))}<div class="box"><h3>בקופסה</h3><p>${[...new Set(box.map(T))].map(esc).join(' · ') || 'שום דבר. גם זה מספר משהו.'}</p></div></div><div class="foot"><button class="go" data-new>לחיות שוב, אחרת</button><button class="ghost" data-back>רגע אחורה</button></div></div></div>`
}

stage.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return
  if (b.dataset.pick) pick(b.dataset.pick)
  else if ('next' in b.dataset) next()
  else if ('back' in b.dataset) back()
  else if ('eye' in b.dataset) { eye = !eye; draw() }
  else if ('new' in b.dataset) { st = fresh(); save(); draw(true) }
  else if (b.dataset.at) go(() => { st.at = +b.dataset.at; st.phase = 0; st.last = null })
})
addEventListener('keydown', (ev) => {
  if ($('#v-play').hidden || ev.ctrlKey || ev.metaKey || ev.altKey) return
  if (/^[1-5]$/.test(ev.key)) $(`.opts button:nth-child(${ev.key})`)?.click()
  else if ((ev.key === 'Enter' || ev.key === 'e') && !ev.target.closest('button,a,summary')) $('.go')?.click()
})

/* ── the open script ── */
const optRow = (o) => `<tr><td data-l="כפתור">${H(o.b)}</td><td data-l="מה קורה">${H(o.r)}${o.prize ? ` <b>פרס: ${H(o.prize)}.</b>` : ''}${o.price ? ` <b>מחיר: ${H(o.price)}.</b>` : ''}</td><td data-l="מה זז">${Object.keys(o.f).join(', ')}${o.crack ? ' סדק' : ''}${o.turn ? `<br>הופך: ${H(o.turn)}` : ''}</td><td data-l="מי זוכר">${later(o.id).replace(/^חוזר ב: ?/, '').replace('חוזר בסרט הסיום', 'סרט הסיום')}</td></tr>`
const full = (s) => `<div class="prose"><dl class="eye"><dt>השאלה</dt><dd>${H(s.q)}</dd><dt>מי רוצה מה</dt><dd>${H(s.want)}</dd><dt>פריים ראשון</dt><dd>${H(s.frame)}</dd><dt>צליל ראשון</dt><dd>${H(s.sound)}</dd>${s.learn ? `<dt>לומדים</dt><dd>${H(s.learn)}</dd>` : ''}</dl>${s.echo.length ? `<h4>הדים</h4><ul>${s.echo.map((e) => `<li><small>${e.ids.map((i) => H(opt(i).note)).join(' / ')}</small><br>${H(e.text)}</li>`).join('')}</ul>` : ''}${s.steps.map((x) => `<h4>${H(x.title)}${x.cond ? ` <small>(${x.cond.not ? 'רק אם לא' : 'רק אם'}: ${H(opt(x.cond.id).note)})</small>` : ''}</h4><p class="dir">${H(x.dir)}</p><p><b>ידיים.</b> ${H(x.hands)}${x.act ? ` <bdi>(${x.act})</bdi>` : ''}</p>${x.talk.map((l) => `<p>${H(l)}</p>`).join('')}<table class="opt"><thead><tr><th>כפתור</th><th>מה קורה</th><th>מה זז</th><th>מי זוכר</th></tr></thead><tbody>${x.opts.map(optRow).join('')}</tbody></table>`).join('')}${s.last ? `<dl class="eye"><dt>אם איחרת</dt><dd>${H(s.late)}</dd><dt>מילה אחרונה</dt><dd>${H(s.last)}</dd><dt>קופסה</dt><dd>${H(s.box)}</dd></dl>` : ''}</div>`
const row = (s) => `<details data-n="${s.n}"><summary><span class="age">${age(s)}</span><span><b>${H(s.title)}</b><small>${H(s.clubs[club])} · ${H(s.tone)}</small></span></summary></details>`
function script() {
  let act = ''
  $('#v-script').innerHTML = `<div class="in"><h1>התסריט הפתוח</h1><p class="lead">כל תחנה, כל כפתור, מה הוא עושה ומי זוכר אותו אחר כך.</p>${ORDER[club].map((n) => { const s = byN.get(n), h = s.act !== act ? `<h2>${H(s.act)}</h2>` : ''; act = s.act; return h + row(s) }).join('')}<h2>משימות החיים</h2>${SCENES.filter((s) => s.n > 35).map((s) => (s.n % 3 === 0 ? `<h3>${LIFE[s.life.split(' ·')[0]]}</h3>` : '') + row(s)).join('')}</div>`
}
document.addEventListener('toggle', (ev) => { const d = ev.target; if (d.dataset?.n && d.open && !d.dataset.full) { d.dataset.full = 1; d.insertAdjacentHTML('beforeend', full(byN.get(+d.dataset.n))) } }, true)
const open = (n) => { location.hash = 'script'; route(); const d = $(`#v-script details[data-n="${n}"]`); d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 30) }
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-open]'); if (b) open(+b.dataset.open) })

/* ── cast ── */
const texts = new Map(SCENES.map((s) => [s.n, JSON.stringify(s)]))
function where(c) {
  const raw = c.name.replace(/[{}]/g, '')
  if (raw === 'איש המפתחות') return SCENES.filter((s) => /איש המפתחות|\{שחור\}/.test(texts.get(s.n)))
  const re = new RegExp(SAFE.includes(raw) ? `(^|[^א-ת])[ולבשמכה]{0,2}${raw}(?![א-ת])` : c.name.startsWith('{') ? c.name.replace(/[{}]/g, '\\$&') : raw)
  return SCENES.filter((s) => re.test(texts.get(s.n)) || (raw === 'הסדרן הזקן' && s.n === 3))
}
function castView() {
  let g = ''
  const D = [['want', 'רוצה'], ['hands', 'מחווה'], ['warm', 'מתקרב'], ['cool', 'מתרחק'], ['opens', 'פותח לך'], ['without', 'בלעדיו'], ['end', 'בסוף']]
  $('#v-cast').innerHTML = `<div class="in"><h1>הדמויות</h1><p class="lead">כל אחד באמצע משהו משלו. כתוב כאן מה הוא פותח לך, ומה חסר במשחק כשהוא איננו.</p>${PEOPLE.filter((c) => !club || !/עומר הרמש/.test(c.name)).map((c) => { const h = c.group !== g ? `<h2>${c.group}</h2>` : ''; g = c.group; const w = where(c), f = face(c.name, 9); return h + `<details class="man"><summary>${f ? `<img src="img/${f}.webp" alt="" width="64" height="64" loading="lazy">` : ''}<span><b>${H(c.name)}</b><small>${H(c.who)}</small><q>${H(c.line).replace(/^"|"$/g, '')}</q></span></summary><div class="prose"><dl class="eye">${D.map(([k, t]) => `<dt>${t}</dt><dd>${H(c[k])}</dd>`).join('')}</dl><p class="in-scenes">${w.map((s) => `<button data-open="${s.n}">${H(s.title)}</button>`).join('')}</p></div></details>` }).join('')}</div>`
}
/* ── lives ── */
function lives() {
  const why = Object.fromEntries([...Object.entries(ONE).map(([f, l]) => [l, f]), ...Object.entries(TWO).map(([f, l]) => [l, f.replace('+', ' ועוד ')])])
  $('#v-lives').innerHTML = `<div class="in"><h1>שנים־עשר חיים</h1><p class="lead">אף אחד לא בוחר אותם. הם נקבעים ממה שעשית עד גיל 21, והמילה נאמרת פעם אחת, בגיל 23.</p><div class="lives">${Object.keys(LIFE).map((l) => { const L = lifeScenes(l), t = L[2].steps.flatMap((x) => x.opts).filter((o) => o.turn); return `<article><div ${pic('pic', L[1].pic)}><h2>${LIFE[l]}</h2></div><p>הכוח: ${why[l]}</p>${L.map((s, i) => `<button data-open="${s.n}"><small>${['הדלת', 'השיא והמחיר', 'היום ההפוך'][i]}</small>${H(s.title)}<span>${H(s.q)}</span></button>`).join('')}<p class="turn">הסיבוב: ${t.map((o) => H(o.turn)).join(', או ')}</p></article>` }).join('')}</div></div>`
}

/* ── routes ── */
const VIEWS = ['play', 'script', 'cast', 'lives', 'rules', 'street']
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) && $('#v-' + location.hash.slice(1)) ? location.hash.slice(1) : 'play'
  for (const x of VIEWS) { const e = $('#v-' + x); if (e) e.hidden = x !== v }
  document.querySelectorAll('#tabs a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + v))
  if (v === 'play') $('#tabs').scrollLeft = 0; else $('#tabs a[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' })
  if (v === 'script' && !$('#v-script').innerHTML) script()
  if (v === 'cast') castView()
  if (v === 'lives') lives()
  if (v === 'street') dispatchEvent(new Event('resize'))
  document.body.dataset.view = v
}
function setClub(c) {
  club = c; st = load() ?? fresh(); save()
  document.querySelectorAll('[data-club]').forEach((b) => b.matches('button') && b.setAttribute('aria-pressed', +b.dataset.club === c))
  $('#v-script').innerHTML = ''; draw(); route()
}
document.querySelectorAll('button[data-club]').forEach((b) => b.addEventListener('click', () => setClub(+b.dataset.club)))
addEventListener('hashchange', () => { route(); scrollTo(0, 0) })
let c0 = 0; try { c0 = +localStorage.getItem(KEY) || 0 } catch { /* private window */ }
setClub(c0)

/* for the automatic walk */
window.__life = { set quiet(v) { quiet = v }, set pair(v) { PAIR = v }, opt, ORDER, SCENES, lifeOf, LIFE, FORCES, setClub, get st() { return st }, story, text: () => stage.innerText, reset() { st = fresh(); draw() },
  step(choose) { const s = scene(), x = s && !st.last && st.phase && steps(s)[st.phase - 1]; if (x) pick(choose(x.opts).id); else if (s) next(); return st.at < st.seq.length } }
})()
