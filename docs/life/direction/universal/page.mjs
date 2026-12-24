// Builds the page that reads the script and plays two of its chapters. The words all come from the Markdown beside this file.
// node page.mjs <out dir>     page.film.js is copied there as game.js; the models (g/), sounds (a/) and pictures (img/) are
// lighter copies of the game's own files under public/life/assets and are expected in <out dir>
import fs from 'node:fs'
import path from 'node:path'
import { parse, lives, cast, resolve, NAMES, SAFE } from './check.mjs'

const out = process.argv[2], here = path.dirname(new URL(import.meta.url).pathname), read = (f) => fs.readFileSync(path.join(here, f), 'utf8')
const PICS = ['ramatGan', 'alley', 'ussHall', 'street', 'film-roof', 'film-belly', 'schoolyard', 'bloomOldTerrace', 'ussLow', 'plate-1993-cup', 'kioskNight', 'busStation', 'ussExt', 'plate-1998-laces', 'jaffa00', 'plate-2000-title', 'portEurope', 'rehearsal', 'ussHallNight', 'hallNew', 'teddy2010', 'bloomNewInside', 'corridor', 'communityRoom', 'bloomNewPlaza', 'homeAdult', 'botevgradOut2026']
const FACE = { 'קובי': 'faceKobi', 'רחל': 'faceRachel', 'אופיר': 'faceOfir', 'עמית': 'faceAmit', 'אפי': 'faceEfi', 'קרן': 'faceKeren', 'בארי': 'faceBarry', 'בתיה': 'faceBatya', 'הזקן': 'faceOldMan', 'המורה': 'faceTeacher', 'המוכר': 'faceVendor', 'יוסף': 'faceYosef', 'סוקו': 'faceSoko', 'מלמד': 'faceMelamed', 'לימור': 'faceLimor', 'לירון': 'faceLiron', 'עליזה': 'faceAliza', 'ירון': 'faceYaron', 'פרדי': 'faceFreddy', 'דודו': 'faceDudu', 'מישל': 'faceMichel', 'אסף': 'faceAsaf', 'הסדרן הזקן': 'faceUsher' }
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<bdi>$1</bdi>').replace(/\[(.+?)\]\((https:.+?)\)/g, '<a href="$2">$1</a>').replace(/\[(.+?)\]\(.+?\)/g, '$1').replace(/\{([^{}]+)\}/g, '$1')
function prose(b) {
  const L = b.split('\n'); let o = '', i = 0
  while (i < L.length) {
    const l = L[i]; if (!l.trim()) { i++; continue }
    if (l.startsWith('|')) { const r = []; while (L[i]?.startsWith('|')) r.push(L[i++].replace(/^\||\|\s*$/g, '').split('|').map((x) => x.trim())); o += `<table><thead><tr>${r[0].map((x) => `<th>${inl(x)}</th>`).join('')}</tr></thead><tbody>${r.slice(2).map((c) => `<tr>${c.map((x, k) => `<td data-l="${esc(r[0][k])}">${inl(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; continue }
    if (/^(- |\d+\. )/.test(l)) { const t = l[0] === '-' ? 'ul' : 'ol'; o += `<${t}>`; while (/^(- |\d+\. )/.test(L[i] ?? '')) o += `<li>${inl(L[i++].replace(/^(- |\d+\. )/, ''))}</li>`; o += `</${t}>`; continue }
    o += `<p>${inl(l)}</p>`; i++
  }
  return o
}
const rules = read('README.md').split(/^## /m).slice(1).filter((p) => !/^העלילה/.test(p)).map((p) => `<h2>${inl(p.split('\n')[0])}</h2><div class="prose">${prose(p.slice(p.indexOf('\n') + 1))}</div>`).join('')
const plot = read('README.md').split(/^## /m).find((p) => /^העלילה/.test(p))
const data = { S: parse(), V: lives(), P: cast(), N: NAMES, SAFE, PICS, FACE }
fs.copyFileSync(path.join(here, 'page.film.js'), path.join(out, 'game.js'))
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html><html lang="he" dir="rtl" data-club="0"><head><meta charset="utf-8"><title>LIFE התסריט המנחה</title>
<meta name="claude:search" content="The full script of LIFE, a football supporter's life game, in Hebrew: twenty-seven chapters told as one continuous story from 1983 to 2026, twelve hidden lives and fifty-five characters, for Hapoel Tel Aviv and Panathinaikos. It opens with a playable 3D action film of two chapters: run the roofs in a storm, sneak into the stadium, find your father in the crowd. Also: screenplay, story bible, game design document, demo.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Karantina:wght@400;700&family=Assistant:wght@400;600;700&display=swap"><style>${read('page.css')}</style>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/"}}</script></head><body>
<nav id="tabs" aria-label="חלקי התסריט"><a href="#play">לשחק</a><a href="#story">הסיפור</a><a href="#lives-12">החיים</a><a href="#cast">הדמויות</a><a href="#rules">איך זה בנוי</a><span class="club" role="group" aria-label="מועדון"><button data-club="0">הפועל</button><button data-club="1">פנאתינאיקוס</button></span></nav>
<main>
<section id="v-play"><canvas id="film" role="img" aria-label="סרט משוחק: גג בסערה, חור בגדר, ויציע"></canvas><div id="grain"></div><div id="pad"></div><div id="nub" hidden><i></i></div>
<p id="aim" hidden></p><p id="clock" hidden></p><p id="roar" hidden></p><p id="eye" hidden>הוא מרים את הראש. לעמוד.</p><div id="dial" hidden><div id="needle"></div><small>ימינה ושמאלה נגד הרוח</small></div><div id="hold" hidden></div>
<div id="black"></div><div id="plate" hidden></div><p id="hint" hidden>לגרור כדי לרוץ. הכפתור קופץ.</p><p id="cap" aria-live="polite" hidden></p><button id="do">לקפוץ</button><button id="mute" aria-pressed="false">בלי קול</button>
<div id="front" style="--pic:url(img/film-roof.webp);--picm:url(img/film-roof-m.webp)"><div><h1>השוד הגדול</h1><p>שני פרקים מהתסריט, ברצף אחד. סערה, שלושה גגות, חור בגדר, שלושה סדרנים, ואבא אחד ביציע. ארבע דקות.</p><div class="row"><button id="go" class="go">להתחיל</button><a class="ghost" href="#story">לקרוא את הסיפור</a></div><div id="load" hidden><div id="bar"></div></div><small>טוב יותר עם אוזניות. טלפון: אגודל אחד. מחשב: חיצים ורווח.</small></div></div>
<div id="end" hidden><h2 id="how"></h2><ul id="did"></ul><p id="owe"></p><p class="src">24.5.1986, בלומפילד. הפועל – מכבי חיפה 1:0, לנדאו בדקה 86. <a href="https://www.youtube.com/watch?v=dFykPEa8NAE">הסרט האמיתי</a>, אחרי שכבר היית שם.</p><p>במעטפה שנפלה היה הכסף של הגדול. מי הרים אותה, מה היה כתוב בה, ולמה זה לוקח עד 2007, זה הסיפור.</p><div class="row"><button id="again" class="go">שוב, אחרת</button><button id="again2" class="ghost">רק השוד</button><a class="ghost" href="#ch-7">מה קורה למחרת</a></div></div></section>
<section id="v-story" hidden><div class="in"><h1>הסיפור</h1><p class="lead">עשרים ושבעה פרקים, סיפור אחד. בגיל חמש מישהו מוצא אותך בקהל ואומר: עכשיו אתה חייב לי. כל פרק נגמר בדבר פתוח, והוא מה שפותח את הבא.</p><details class="man" id="plot"><summary>כל העלילה בדקה אחת</summary><div class="prose">${prose(plot.slice(plot.indexOf('\n') + 1))}</div></details></div><nav class="jump" id="jump" aria-label="לפי שנה"></nav><div id="chain"></div></section>
<section id="v-lives-12" hidden><div class="in"><h1>שנים־עשר חיים</h1><p class="lead">אותם לילות, גוף אחר. אף אחד לא שואל את השחקן מה הוא רוצה להיות. איך שהוא יוצא מכל רצף, זה מה שהוא נהיה.</p><div id="lives"></div></div></section>
<section id="v-cast" hidden><div class="in"><h1>הדמויות</h1><p class="lead">כל אחד באמצע משהו משלו, ולכל אחד רגע אחד שבו הוא משנה את מה שקורה לך.</p><div id="people"></div></div></section>
<section id="v-rules" hidden><div class="in"><h1>איך זה בנוי</h1>${rules}</div></section>
</main>
<script>const DATA=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script>${read('page.client.js').replace('/*RESOLVE*/', resolve.toString())}</script><script type="module" src="game.js"></script></body></html>`)
console.log('pics', PICS.concat(Object.values(FACE)).join(' '))
