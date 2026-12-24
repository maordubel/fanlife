// Builds the page that plays the script. Everything on it is read from the Markdown beside this file.
// node page.mjs <out dir> [--street demo.js]     images are expected in <out dir>/img
import fs from 'node:fs'
import path from 'node:path'
import { parse, cast, order, resolve, NAMES, SAFE, FORCES } from './check.mjs'

const [out, , street] = process.argv.slice(2)
const here = path.dirname(new URL(import.meta.url).pathname)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<bdi>$1</bdi>').replace(/\[(.+?)\]\(.+?\)/g, '$1').replace(/\{([^{}]+)\}/g, '$1')
const table = (rows) => {
  const cells = (r) => r.replace(/^\||\|\s*$/g, '').split('|').map((x) => x.trim())
  const H = cells(rows[0])
  return `<table><thead><tr>${H.map((x) => `<th>${inl(x)}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map((r) => `<tr>${cells(r).map((x, i) => `<td data-l="${esc(H[i])}">${inl(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}
function prose(b) {
  const L = b.split('\n')
  let o = '', i = 0
  while (i < L.length) {
    const l = L[i]
    if (!l.trim()) { i++; continue }
    if (l.startsWith('|')) { const r = []; while (L[i]?.startsWith('|')) r.push(L[i++]); o += table(r); continue }
    if (/^(- |\d+\. )/.test(l)) { const t = l[0] === '-' ? 'ul' : 'ol'; o += `<${t}>`; while (/^(- |\d+\. )/.test(L[i] ?? '')) o += `<li>${inl(L[i++].replace(/^(- |\d+\. )/, ''))}</li>`; o += `</${t}>`; continue }
    o += l.startsWith('### ') ? `<h3>${inl(l.slice(4))}</h3>` : `<p>${inl(l)}</p>`
    i++
  }
  return o
}
const readme = fs.readFileSync(path.join(here, 'README.md'), 'utf8').split(/^## /m).slice(1).map((p) => ({ t: p.split('\n')[0], b: p.slice(p.indexOf('\n') + 1) }))
const rules = readme.map((p, i) => `<details${i < 1 ? ' open' : ''}><summary>${inl(p.t)}</summary><div class="prose">${prose(p.b)}</div></details>`).join('')

const scenes = parse(), people = cast()
const data = { S: scenes, P: people, O: [order(scenes, 0), order(scenes, 1)], N: NAMES, SAFE, F: FORCES }
const css = fs.readFileSync(path.join(here, 'page.css'), 'utf8')
const js = fs.readFileSync(path.join(here, 'page.client.js'), 'utf8').replace('/*RESOLVE*/', resolve.toString())
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>LIFE התסריט המנחה</title>
<meta name="claude:search" content="The universal script of LIFE, a football supporter's life game, in Hebrew, and playable: choose Hapoel Tel Aviv or Panathinaikos, press every button of thirty-five stations and thirty-six life missions, see who answers, what it costs and who remembers it years later. Twelve hidden lives, hidden U-turns, fifty-three characters. Also: screenplay, story bible, game design document.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Karantina:wght@400;700&family=Assistant:wght@400;600;700&display=swap"><style>${css}</style></head><body>
<nav id="tabs" aria-label="חלקי התסריט"><a href="#play">לשחק</a><a href="#script">התסריט הפתוח</a><a href="#cast">הדמויות</a><a href="#lives">החיים</a><a href="#rules">הכללים</a>${street ? '<a href="#street">הרחוב</a>' : ''}<span class="club" role="group" aria-label="מועדון"><button data-club="0">הפועל</button><button data-club="1">פנאתינאיקוס</button></span></nav>
<main>
<section id="v-play"><div id="stage"></div></section>
<section id="v-script" hidden></section>
<section id="v-cast" hidden></section>
<section id="v-lives" hidden></section>
<section id="v-rules" hidden><div class="in"><h1>הכללים</h1><p class="lead">איך התסריט הופך למשחק: שליטה, מבנה, פרסים, מועדונים וסדר בנייה.</p>${rules}</div></section>
${street ? `<section id="v-street" hidden><div class="hero"><div class="stage"><canvas id="game" tabindex="-1" role="img" aria-label="רחוב מצויר בדרום תל אביב, 1984. ילד בחולצה אדומה הולך בו"></canvas><p id="say" aria-live="polite"></p><p id="clock" dir="ltr" hidden></p><button id="mute" aria-pressed="false">בלי קול</button>
<div id="intro"><h2>רחוב אחד, 75 שניות.</h2><p>תחנה 2 ביד. אמא רוצה לחם, ומישהו מסתכל מה עוד אתה עושה.</p><button id="start">לצאת לרחוב</button></div>
<div id="card" hidden><div><p id="mom"></p><p class="s">פוגי בן שלושים וחמש</p><h2 id="cname"></h2><p id="cline"></p><p class="s">הרחוב ראה:</p><ul id="cseen"></ul><p class="s"><b>סיבוב הפרסה שמחכה לו:</b> <span id="cturn"></span></p><button id="again">לצאת שוב, אחרת</button></div></div></div>
<div id="pad" hidden><button id="goL" aria-label="שמאלה">◀</button><button id="act" disabled>ללכת לאן שרוצים</button><button id="goR" aria-label="ימינה">▶</button></div></div>
<p class="in small">הדגמה עם הציורים של THE WORKER. המשחק עצמו נשאר במנוע התלת־ממד.</p></section>` : ''}
</main>
<script>const DATA=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script>${js}</script>${street ? `<script>${fs.readFileSync(street, 'utf8')}</script>` : ''}</body></html>`)
console.log('pics', [...new Set(scenes.map((s) => s.pic))].join(' '))
