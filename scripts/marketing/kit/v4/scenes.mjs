/** Social pictures v5 — the scenes (owner, 29.12.2026: "refresh, polish and upgrade everything we post").
 *  A post used to be a colour with a line of text and half a page of nothing. Now every post has ONE thing to look at:
 *  our own comic plates (assets/*-line.png) printed on torn paper over sunrays in the club's colour, the real shirt a
 *  fact talks about, or the score with both crests. This file reads the plan's own sentence and says which it is, so
 *  every row already waiting in marketing.posts gets its scene without being rebuilt. Pure: no browser, no network. */
import {existsSync} from 'node:fs'
import path from 'node:path'
import {KIT, mask, mix, lum, url} from './assets.mjs'

const PAPER = '#FFFBF2', INK = '#15130F'
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]))

/** a small stable number out of any words: the same post always draws the same picture, two posts rarely the same one */
export const seedOf = s => { let h = 7; for (const c of String(s ?? '')) h = (h * 31 + c.codePointAt(0)) >>> 0; return h }
export const pickOf = (list, s) => list[seedOf(s) % list.length]

/** the club's colour as sunrays on paper; a black club gets warm grey, never somebody else's colour */
export const rayTint = p => { const c = p?.primary; return !c || lum(c) < .06 ? '#CFC7B6' : lum(c) > .8 ? '#DDD5C4' : mix(c, PAPER, .42) }
/** a colour that can be read on a black ground */
export const bright = c => { let x = c; for (let i = 0; i < 12 && lum(x) < .52; i++) x = mix(x, '#FFFFFF', .12); return x }

/** a torn bottom edge, the same tear for the same seed */
function torn(seed, w = 1080, h = 100, teeth = 26) {
  const pts = ['0 0', '100% 0']
  for (let i = teeth; i >= 0; i--) pts.push(`${(i / teeth * 100).toFixed(2)}% calc(100% - ${8 + (seedOf(seed + i) % 26)}px)`)
  return `polygon(${pts.join(',')})`
}
const art = key => { const line = path.join(KIT, 'assets', key + '-line.png'), tone = path.join(KIT, 'assets', key + '-tone.png'); return existsSync(line) ? {line: url(line), tone: existsSync(tone) ? mask(tone) : null} : null }

/** the paper stage, edge to edge: rays, then whatever stands on it */
export function stage(inner, {tint = '#CFC7B6', tint2 = null, seed = 'x', h = null, at = '', grow = true, delay = .15} = {}) {
  const rays = tint2
    ? `<i class="rays" style="--ray:${tint};clip-path:polygon(0 0,50% 0,50% 100%,0 100%)" data-spin></i><i class="rays" style="--ray:${tint2};clip-path:polygon(50% 0,100% 0,100% 100%,50% 100%)" data-spin></i>`
    : `<i class="rays" style="--ray:${tint}" data-spin></i>`
  return `<div class="stage" style="${h ? `height:${h}px;flex:none;` : grow ? 'flex:1 1 0;' : ''}clip-path:${torn(seed)}"${at || ` data-in="wipe" data-d="${delay}"`}>${rays}<div class="on">${inner}</div></div>`
}
/** one of our comic plates, inked in black with its tone in the club's colour */
export function comic(key, tint, delay = .45) {
  const a = typeof key === 'string' ? art(key) : key
  if (!a) return ''
  return `<div class="comic" data-in="pop" data-d="${delay}">${a.tone ? `<i style="-webkit-mask-image:url(${a.tone});mask-image:url(${a.tone});background:${tint}"></i>` : ''}<img src="${a.line}" alt=""></div>`
}

/** which plate says the same thing as these words */
const WORDS = [
  [/who took you|father|dad|kid|son\b|first .*match|generation/i, ['moment-kid', 'gate-life']],
  [/derby|rival|against (?:which|your)|loudest|sing|terrace|ultras|crowd/i, ['moment-derby', 'gate-polls']],
  [/away|travel|bus|road|follow/i, ['moment-away']],
  [/cup final|trophy|won the|champion|title|finished 1st|treble|double/i, ['moment-final']],
  [/goal|found the net|scored|scorer|minute/i, ['moment-goal', 'gate-goal']],
  [/shirt|kit|sponsor|maker|label/i, ['gate-kits', 'gate-kit-builder']],
  [/radio|tv|watch|sofa|home/i, ['moment-radio']],
  [/line-?up|eleven|manager|coach|captain/i, ['gate-lineup', 'gate-xi']],
  [/season|year|date|when/i, ['gate-timeline', 'gate-archive']],
]
const ANY = ['moment-goal', 'gate-trivia', 'moment-radio', 'gate-archive', 'moment-away', 'gate-polls']
export const sceneFor = words => { const hit = WORDS.find(([re]) => re.test(String(words || ''))); return pickOf(hit ? hit[1] : ANY, words) }

/** the plan writes one plain sentence; its picture depends on what kind of sentence it is */
const DATE = String.raw`(\d{1,2} \p{L}+\.? \d{4})`
export function readFact(raw) {
  let s = String(raw || '').trim()
  let m = s.match(/^(.+?) (\d+)[–-](\d+) (.+?) — your dad[’']s year\? (.+?) (\d+)[–-](\d+) (.+?) — yours\?$/u)
  if (m) return {kind: 'years', dad: {home: m[1], score: `${m[2]}–${m[3]}`, away: m[4]}, you: {home: m[5], score: `${m[6]}–${m[7]}`, away: m[8]}}
  m = s.match(new RegExp(String.raw`^(.+?) found the net against (.+?) in minute (\d+), ${DATE}\.?$`, 'u'))
  if (m) return {kind: 'goal', who: m[1], against: m[2], minute: m[3], date: m[4]}
  m = s.match(/^(.+?) was on the front of (.+?)[’']s (\d{4}\/\d{2}) (home|away|third|fourth) shirt\.?$/u)
  if (m) return {kind: 'shirt', word: m[1], what: 'sponsor', season: m[3], type: m[4]}
  m = s.match(/^(?:.+?\. )?(.+?)[’']s (\d{4}\/\d{2}) (home|away|third|fourth) shirt was made by (.+?)\.?$/u)
  if (m) return {kind: 'shirt', word: m[4], what: 'maker', season: m[2], type: m[3]}
  m = s.match(new RegExp(String.raw`^(.+?) (\d+)[–-](\d+) (.+?), (.+), ${DATE}\.?(?: (.+))?$`, 'u'))
  if (m) {
    // "Modriča. Zrinjski Mostar 4-0 Modriča": the answer said first is not part of the home side's name
    let home = m[1]
    for (let i = home.indexOf('. '); i > 0; i = home.indexOf('. ', i + 1)) { const said = home.slice(0, i), rest = home.slice(i + 2); if (said === m[4] || said === rest) { home = rest; break } }
    return {kind: 'match', home, score: `${m[2]}–${m[3]}`, away: m[4], comp: m[5], date: m[6], note: m[7] || ''}
  }
  if (/who took you/i.test(s)) return {kind: 'first'}
  if (/won the|finished 1st|champion/i.test(s)) return {kind: 'title'}
  return {kind: 'plain'}
}

/** two crests and the score, big enough to read in a thumbnail */
/** a name with no crest: its longest word fits the plate whole ("ANORTHOSI/S" went out on 29.12.2026) */
export const nameSize = n => Math.min(50, Math.floor(410 / Math.max(1, ...String(n || '').split(/\s+/).map(w => w.length))))
export function scoreboard({home, away, score, hc, ac}, big = false) {
  const side = (n, c, dir) => `<div class="side" data-in="${dir}" data-d=".45">${c ? `<img src="${c}" alt="">` : ''}<b${c ? '' : ` class="alone" style="font-size:${nameSize(n)}px"`}>${esc(n)}</b></div>`
  return `<div class="board${big ? ' big' : ''}">${side(home, hc, 'left')}<p class="num" data-in="slam" data-d=".8">${esc(score)}</p>${side(away, ac, 'right')}</div>`
}

export const SCENE_CSS = `
.stage{position:relative;margin:24px -64px 0;background:${PAPER};color:${INK};min-height:0;overflow:hidden}
.rays{position:absolute;left:50%;top:54%;width:2400px;height:2400px;margin:-1200px 0 0 -1200px;background:repeating-conic-gradient(from 3deg at 50% 50%,var(--ray) 0 7.5deg,transparent 7.5deg 15deg);-webkit-mask-image:radial-gradient(circle,transparent 0 130px,#000 420px);mask-image:radial-gradient(circle,transparent 0 130px,#000 420px)}
.stage::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(21,19,15,.16) 24%,transparent 27%);background-size:11px 11px;-webkit-mask-image:linear-gradient(0deg,#000,transparent 46%);mask-image:linear-gradient(0deg,#000,transparent 46%);pointer-events:none}
.stage .on{position:absolute;inset:16px 40px 40px;display:flex;align-items:center;justify-content:center;gap:24px;z-index:2}
.comic{position:relative;height:100%;width:100%}
.comic i{position:absolute;inset:0;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center}
.comic img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 0 ${PAPER})}
.board{display:flex;align-items:center;justify-content:space-between;width:100%;gap:10px}
.board .side{width:310px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
.board .side img{width:220px;height:220px;object-fit:contain;filter:drop-shadow(8px 8px 0 rgba(21,19,15,.22))}
.board .side b{font:italic 900 34px/1 Archivo;font-stretch:74%;text-transform:uppercase;background:${PAPER};padding:6px 12px;max-width:310px}
.board .num{margin:0;font-size:150px;white-space:nowrap;letter-spacing:-.04em;text-shadow:7px 7px 0 ${PAPER}}
.board .side b.alone{font-size:50px;line-height:.95;border:4px solid ${INK};box-shadow:7px 7px 0 ${INK};padding:16px 18px;overflow-wrap:anywhere}
.board.big .side img{width:260px;height:260px}
.shot{height:100%;max-width:74%;object-fit:contain;filter:drop-shadow(14px 16px 0 rgba(21,19,15,.24))}
.bolt{position:absolute;z-index:5;background:${INK};color:${PAPER};padding:14px 24px 16px;transform:rotate(-4deg);box-shadow:8px 8px 0 rgba(0,0,0,.28);text-align:center}
.bolt .num{font-size:96px;display:block}
.bolt .k{font-size:17px;letter-spacing:.18em}
.years{display:flex;flex-direction:column;gap:20px;width:100%}
.years div{display:flex;align-items:center;gap:24px;background:${PAPER};border:4px solid ${INK};box-shadow:8px 8px 0 ${INK};padding:20px 26px}
.years em{font:400 34px/1 Ultra;font-style:normal;background:${INK};color:${PAPER};padding:14px 16px 16px;min-width:130px;text-align:center}
.years b{flex:1;font:italic 900 46px/1 Archivo;font-stretch:72%;text-transform:uppercase;min-width:0}
.years u{text-decoration:none;font:400 50px/1 Ultra;color:${INK}}
.say{font:700 32px/1.25 Archivo;margin:12px 0 0;opacity:.92;text-wrap:balance}
.vs{position:absolute;left:50%;top:50%;margin:0;font:400 104px/1 Ultra;background:${INK};color:${PAPER};padding:16px 26px 22px;box-shadow:8px 8px 0 rgba(0,0,0,.3);transform:translate(-50%,-50%) rotate(-7deg);z-index:4}
.sides{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:24px 0 26px;flex:none}
.sides div{display:flex;align-items:center;gap:18px;padding:18px 22px;min-height:120px;box-shadow:8px 8px 0 #000}
.sides .num{font-size:64px}
.sides b{font:italic 900 44px/.95 Archivo;font-stretch:70%;text-transform:uppercase;min-width:0}
.crowd{position:absolute;left:0;bottom:0;width:1080px;height:330px;z-index:1;background:#000;opacity:.3;-webkit-mask-repeat:repeat-x;mask-repeat:repeat-x;-webkit-mask-size:auto 350px;mask-size:auto 350px;-webkit-mask-position:0 0;mask-position:0 0;pointer-events:none}
.reel{display:inline-block;width:96px;height:112px;overflow:hidden;background:#1E1E1E;border:3px solid #444;color:${PAPER};font:400 72px/112px Ultra;text-align:center}
.reel i{display:block;font-style:normal}
.timebar{height:16px;border:3px solid ${PAPER};margin-top:20px;flex:none}
.timebar i{display:block;height:100%;background:var(--hot,${PAPER});transform-origin:0 50%}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(15deg)}}
@keyframes count{from{transform:translateY(0)}to{transform:translateY(-560px)}}
@keyframes drain{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes shake{0%,100%{transform:rotate(-2deg)}25%{transform:rotate(-3.4deg) translateX(-5px)}75%{transform:rotate(-.6deg) translateX(5px)}}
@keyframes near{from{transform:scale(1)}to{transform:scale(1.09)}}
.motion .stage .on{animation:near 7s linear both}
.motion .dare span{display:inline-block;animation:shake .45s ease-in-out 3.2s 3}
.motion [data-spin]{animation:spin 7s linear both}
.motion [data-count]{animation:count 5s steps(5,end) 1.6s both}
.motion [data-drain]{animation:drain 5s linear 1.6s both}
`
