// Tabs, the club switch, and the whole script drawn from DATA. The film itself is game.js.
{
/*RESOLVE*/
const { S, V, P, N: NAMES, SAFE, PICS, FACE } = DATA, $ = (i) => document.getElementById(i)
let club = 0
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const H = (s) => esc(resolve(s ?? '', club)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\b([a-z0-9-]+\.ts|[a-z]+-[a-z-]+)\b/g, '<bdi>$1</bdi>').replace(/[{}]/g, '')
const talk = (l) => { const m = l.match(/^\{?([^}:"]{2,24})\}?: (.+)/); return m && !/^[*>]/.test(l) ? `<p class="talk"><b>${H(m[1])}</b>${H(m[2])}</p>` : `<p class="talk">${H(l)}</p>` }
const out = (o) => { const t = H(o.t), i = t.indexOf(': '); return `<li>${i > 0 ? `<b>${t.slice(0, i)}</b>${t.slice(i + 2)}` : t}${o.f ? ` <i>(${o.f})</i>` : ''}</li>` }
const seq = (s) => `<div class="seq"><h3>${H(s.title)}<small>${H(s.verb)}${s.time ? ` · ${H(s.time)}` : ''}</small></h3><p class="cam">${H(s.cam)}</p>${s.hands ? `<p class="hands"><b>הידיים:</b> ${H(s.hands)}</p>` : ''}${s.turns ? `<p class="turns"><b>מסתבך:</b> ${H(s.turns)}</p>` : ''}${s.talk.map(talk).join('')}${s.outs.length ? `<ul class="outs">${s.outs.map(out).join('')}${s.caught ? `<li class="no"><b>אם זה נכשל</b>${H(s.caught)}</li>` : ''}</ul>` : ''}</div>`
const SIDE = [['feel', 'מה מרגישים'], ['risk', 'מה יש להפסיד'], ['head', 'השראה וצליל'], ['week', 'השבוע שלפני'], ['day', 'איך היום עובר'], ['match', 'המשחק'], ['arch', 'מהארכיון'], ['ath', 'באתונה אחרת'], ['eng', 'מה כבר קיים במנוע']]
function draw() {
  document.documentElement.dataset.club = club; document.querySelectorAll('.club button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.club == club))
  let act = ''
  $('chain').innerHTML = S.map((c) => { const w = resolve(club ? c.gre : c.heb, club), age = (w.match(/גיל (\d+)/) ?? [])[1] ?? '', a = c.act !== act ? `<h2 class="act">${H(c.act)}</h2>` : ''; act = c.act
    return `${a}<details class="ch" id="ch-${c.n}"><summary style="--pic:url(img/${PICS[c.n - 1]}.webp)"><div class="t"><span class="age">${age}</span><div><p class="when">${H(w.replace(/ · גיל \d+[^·]*/, ' '))}</p><h2>${H(c.title)}</h2><p class="open1">${H(c.open)}</p><span class="more">לקרוא את הפרק</span></div></div></summary><div class="b"><div>${c.seqs.map(seq).join('')}</div><dl class="side"><dt>${H('מי נכנס ומי יוצא')}</dt><dd>${H(c.change)}</dd>${SIDE.map(([k, t]) => c[k] ? `<dt>${t}</dt><dd>${H(c[k])}</dd>` : '').join('')}</dl></div></details><div class="bridge"><p><b>נשאר פתוח</b>${H(c.hook)}</p></div>` }).join('')
  $('jump').innerHTML = S.map((c) => `<a href="#ch-${c.n}">${(resolve(club ? c.gre : c.heb, club).match(/(19|20)\d\d/) ?? [''])[0]}</a>`).join('')
  const T = Object.fromEntries(S.map((c) => [c.n, c.title]))
  $('lives').innerHTML = V.map((v) => `<div class="life"><div><h2>${H(v.name)}</h2><p class="v">${H(v.verb)}</p><dl class="nights">${Object.entries(v.nights).map(([n, t]) => `<dt>${H(T[n])}</dt><dd>${H(t)}</dd>`).join('')}<dt>הדלת בסוף</dt><dd>${H(v.end)}</dd></dl></div><div>${v.seqs.map((s) => seq({ ...s, title: `${s.part}: ${s.title}` })).join('')}</div></div>`).join('')
  const D = [['want', 'רוצה'], ['hands', 'מחווה'], ['moment', 'ברגע האמת'], ['warm', 'מתקרב'], ['cool', 'מתרחק'], ['opens', 'פותח'], ['without', 'בלעדיו'], ['end', 'בסוף']]; let g = ''
  $('people').innerHTML = P.filter((c) => !club || !/עומר הרמש/.test(c.name)).map((c) => { const h = c.group !== g ? `<h2>${H(c.group)}</h2>` : '', f = club ? 0 : FACE[c.name.replace(/[{}]/g, '')]; g = c.group; return `${h}<details class="man"><summary>${f ? `<img src="img/${f}.webp" alt="" width="64" height="64" loading="lazy">` : ''}<span>${H(c.name)}<small>${H(c.who)}</small><q>${H(c.line).replace(/^"|"$/g, '')}</q></span></summary><dl>${D.map(([k, t]) => `<dt>${t}</dt><dd>${H(c[k])}</dd>`).join('')}</dl></details>` }).join('')
}
const TABS = ['play', 'story', 'lives-12', 'cast', 'rules']
function route() {
  const h = location.hash.slice(1), ch = /^ch-\d+$/.test(h), v = ch ? 'story' : TABS.includes(h) ? h : 'play'
  for (const t of TABS) $('v-' + t).hidden = t !== v
  document.querySelectorAll('#tabs a').forEach((a) => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))
  if (ch && $(h)) { $(h).open = true; $(h).scrollIntoView() } else scrollTo(0, 0)
}
document.querySelectorAll('.club button').forEach((b) => (b.onclick = () => { club = +b.dataset.club; const at = document.querySelector('.ch[open]')?.id; draw(); if (at) $(at).open = true }))
draw(); addEventListener('hashchange', route); route()
}
