/** FAN LIFE social plan v3 (owner, 27.10.2026) — the layouts the Social Kit v2 does not have, drawn with the same
 *  Weekly canvas (glyph outlines, two inks, tickets, bursts), so a picture renders identically here and on Vercel
 *  without a single installed font.
 *
 *  FAN LIFE (the lead voice): L-GATE (one gate of the app), L-FACT (did you know), L-FIXTURES (next up),
 *  L-RESULTS (full time).
 *  DUBID and OFFSIDES speak in their OWN branding — their real logos (assets/brand), their own night grounds and
 *  accents, never "on FAN LIFE": L-DUBID-ROUND (a round is open), L-DUBID-SYSTEM, L-OFFSIDES-TODAY (today's
 *  arenas), L-OFFSIDES-SYSTEM.
 *  L-CARD is the safety net: any post whose own picture cannot be drawn still goes out with its app's card. */
import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Canvas, measure} from './source/weekly.mjs'
const QR = createRequire(import.meta.url)('qrcode')
import {clubField, crestMedal, ownColour, paintFor, ribbon, LOGOS} from './poster.mjs'

export const LIVE_TEMPLATES = ['L-VOTE', 'L-NUMBERS', 'L-DEBATE', 'L-FILM', 'L-SLIDE', 'L-GATE', 'L-FACT', 'L-FIXTURES', 'L-RESULTS', 'L-DUBID-ROUND', 'L-DUBID-SYSTEM', 'L-OFFSIDES-TODAY', 'L-OFFSIDES-SYSTEM', 'L-CARD']
const W = 1080, H = 1350
const PLATES = ['kicker', 'keeper', 'dribbler', 'fans', 'memo', 'scarf', 'swap', 'bootball']
// art round 2 (owner, 27.10.2026): one drawing per gate, found by the gate's printed name — the plan already in the
// database names its gates this way, so a post scheduled before the art arrived gets it without being rebuilt.
const KIT = path.dirname(fileURLToPath(import.meta.url))
const has = name => existsSync(path.join(KIT, 'assets', name + '-line.png'))
const GATE_ART = {'ALL-TIME XI': 'gate-xi', 'TRIVIA WING': 'gate-trivia', 'HISTORICAL LINE-UP': 'gate-lineup', 'KIT BUILDER': 'gate-kit-builder',
  'SHIRT COLLECTION': 'gate-kits', MEMORY: 'gate-memory', 'TERRACE VOTE': 'gate-polls', 'GOAL RECONSTRUCTION': 'gate-goal',
  'ROYAL RUMBLE': 'gate-royal-rumble', 'BLIND COW': 'gate-blind-cow', 'THE DERBY': 'gate-derby', 'LIVING ARCHIVE': 'gate-archive',
  TIMELINE: 'gate-timeline', LIFE: 'gate-life', 'LEGENDS MANAGER': 'gate-legends'}
export const gateArt = d => [GATE_ART[String(d.name || '').toUpperCase()], d.plate].find(n => n && has(n)) || 'kicker'
/** which of the three covers a carousel's first slide wears (gates · a club's nights · love for the fans) */
const coverArt = d => { const k = /YOUR GAMES/i.test(d.kicker || '') ? 'cover-gates' : /\bnights?\b/i.test(d.title || '') ? 'cover-history' : 'cover-love'; return has(k) ? k : null }
// the FAN LIFE safety-net card: its 840 × 500 window is the moments' own shape (2048 × 1250)
const CARD_ART = ['moment-goal', 'moment-final', 'moment-away', 'moment-derby', 'moment-kid', 'moment-radio'].filter(has)
const LOGO = {dubid: 'assets/brand/dubid-logo.png', offsides: 'assets/brand/offsides-logo.png'}
// brand grounds: DUBID's night navy with its cream line-art; OFFSIDES' stadium navy with its orange
const GROUND = {dubid: '#16203F', offsides: '#0E1A33'}

/** the largest size at which `s` fits `max` on one line (never below `min`) */
const fitSize = (s, n, font, max, min) => { let size = n; while (measure(s, size, font) > max && size > min) size -= .5; return size }

function brandTop(c, app, title, sub) {
  c.rect(0, 0, W, H, GROUND[app], {border: false, shadow: false})
  c.halftone(0, 0, W, H, c.paper, .06)
  c.image(LOGO[app], 36, 34, 300, 300, {contain: true, raw: true, id: 'app-logo'})
  c.text(title[0], 372, 150, 92, 'Shrikhand', c.paper, {max: 670, min: 40, stroke: 4, shadow: true, tag: 'title'})
  if (title[1]) c.text(title[1], 372, 252, 92, 'Shrikhand', c.accent, {max: 670, min: 40, stroke: 4, shadow: true, tag: 'title'})
  if (sub) c.text(sub, 376, 314, 26, 'Weekly Caps', c.paper, {max: 660, min: 16})
}
function brandFoot(c, label) {
  const y = H - 118
  c.ticket(64, y, W - 128, 76)
  c.text(c.app.url.toUpperCase(), 120, y + 49, 24, 'Weekly Caps', c.ink, {max: W - 224, min: 15, tag: 'footer-url'})
  if (label) c.text(label, 64, y - 20, 21, 'Weekly Caps', c.paper, {max: W - 128, min: 17})
}
/** numbered points on paper tickets */
function points(c, list, y0, h = 150) {
  list.slice(0, 3).forEach((p, i) => {
    const y = y0 + i * (h + 22)
    c.ticket(64, y, W - 128, h)
    c.circle(150, y + h / 2, 44, c.accent)
    c.text(String(i + 1), 150, y + h / 2 + 20, 56, 'Ultra', c.on(c.accent), {anchor: 'middle', max: 70})
    c.text(p[0], 222, y + 62, 40, 'Weekly Head', c.ink, {max: W - 128 - 190, min: 26})
    c.text(p[1], 222, y + h - 34, 30, 'Weekly Body 600', c.ink, {max: W - 128 - 190, min: 30, tag: 'reading'})
  })
}
/** one match on a ticket: crests at both ends, the names, and a second line (time, competition) */
function matchRow(c, x, y, w, h, r, score = null) {
  c.ticket(x, y, w, h)
  const cs = Math.min(h - 40, 124), big = h >= 170
  const left = x + 50, right = x + w - 22
  if (r.homeCrest) c.image(r.homeCrest, left, y + (h - cs) / 2, cs, cs, {contain: true, id: 'home-crest'})
  if (r.awayCrest) c.image(r.awayCrest, right - cs, y + (h - cs) / 2, cs, cs, {contain: true, id: 'away-crest'})
  const tx = left + cs + 22, tw = right - cs - 22 - tx - (score ? 196 : 0)
  const names = `${r.home} v ${r.away}`
  c.text(names, tx, y + h * .47, big ? 50 : 38, 'Weekly Head', c.ink, {max: tw, min: 22})
  c.text(r.line, tx, y + h * .47 + (big ? 56 : 44), big ? 28 : 24, 'Weekly Caps', c.ink, {max: tw, min: 15})
  if (score) { const lh = Math.min(h - 28, 104); c.lamp(score, right - cs - 22 - 184, y + (h - lh) / 2, 174, lh) }
}

/** DUBID's empty team sheet: a pitch and eleven open places, each waiting for a player from a different club */
function teamSheet(c, x, y, w, h) {
  const line = `fill="none" stroke="${c.paper}" stroke-opacity=".55" stroke-width="4"`, cx = x + w / 2
  c.add(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#17713F"/>${[0, 2, 4, 6].map(i => `<rect x="${x + i * w / 8}" y="${y}" width="${w / 8}" height="${h}" fill="#000" opacity=".1"/>`).join('')}
    <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" ${line}/><path d="M${cx} ${y + 14}V${y + h - 14}" ${line}/><circle cx="${cx}" cy="${y + h / 2}" r="${h * .17}" ${line}/>
    <path d="M${x + 14} ${y + h * .27}h116v${h * .46}h-116M${x + w - 14} ${y + h * .27}h-116v${h * .46}h116" ${line}/></g>`)
  // 4-3-3 lying on its side, so the sheet can be wide and low
  const R = Math.min(38, h / 11), spots = [[.075, .5], [.27, .14], [.23, .38], [.23, .62], [.27, .86], [.5, .22], [.44, .5], [.5, .78], [.76, .18], [.83, .5], [.76, .82]]
  spots.forEach(([px, py], i) => {
    const sx = x + px * w, sy = y + 6 + py * (h - 70)
    c.circle(sx, sy, R, i === 9 ? c.accent : c.paper)
    c.text(i === 9 ? 'C' : '?', sx, sy + R * .42, R * 1.15, 'Ultra', i === 9 ? c.paper : c.ink, {anchor: 'middle', max: R * 1.6, min: 12})
  })
  const s = '11 CLUBS. 11 PICKS. 1 CAPTAIN.', n = 34, bw = measure(s, n, 'Weekly Head') + 48
  c.rect(cx - bw / 2, y + h - 62, bw, 62, c.ink, {border: false, shadow: false})
  c.text(s, cx, y + h - 19, n, 'Weekly Head', c.paper, {anchor: 'middle', max: 900, min: 18})
}
/** one match alone deserves the page: both crests big, the score or the hour between them, the names under each */
function matchHero(c, x, y, w, h, r, score) {
  c.ticket(x, y, w, h)
  const cs = Math.min(230, h - 130), lx = x + 60 + cs / 2, rx = x + w - 40 - cs / 2, mid = (lx + rx) / 2, cy = y + 34 + cs / 2
  if (r.homeCrest) c.image(r.homeCrest, lx - cs / 2, cy - cs / 2, cs, cs, {contain: true, id: 'home-crest'})
  if (r.awayCrest) c.image(r.awayCrest, rx - cs / 2, cy - cs / 2, cs, cs, {contain: true, id: 'away-crest'})
  if (score) c.lamp(score, mid - 150, cy - 78, 300, 156)
  else c.text('V', mid, cy + 44, 128, 'Ultra', c.ink, {anchor: 'middle', max: 200})
  c.text(r.home, lx, y + h - 46, 40, 'Weekly Head', c.ink, {anchor: 'middle', max: 290, min: 20})
  c.text(r.away, rx, y + h - 46, 40, 'Weekly Head', c.ink, {anchor: 'middle', max: 290, min: 20})
  c.text(r.line, mid, cy + 122, 26, 'Weekly Caps', c.ink, {anchor: 'middle', max: 330, min: 14})
}

export function designLive(t, app, d) {
  const brand = t.startsWith('L-DUBID') ? 'dubid' : t.startsWith('L-OFFSIDES') ? 'offsides' : t === 'L-CARD' && LOGO[app] ? app : null
  const c = new Canvas(W, H, brand || 'fanlife', true, t === 'L-FIXTURES' || t === 'L-RESULTS' ? {clubs: d.clubs || []} : t === 'L-DEBATE' || t === 'L-VOTE' ? {} : d, t) // the hub's own pictures: every club in its own colours (rule 98)
  if (brand) c.accent = c.color(brand === 'dubid' ? c.P.cyan : c.P.orange)
  else c.halftone()

  if (t === 'L-SLIDE') {
    // one slide of a club carousel (owner, 27.10.2026): cover · a night · a line of love · the way in
    const paint = paintFor(d), count = d.of ? `${d.n}/${d.of}` : null
    if (d.s === 'cover' || d.s === 'cta') {
      const f = clubField(c, paint, 0, 0, W, H)
      c.header()
      const art = d.s === 'cover' ? coverArt(d) : null
      if (d.s === 'cover' && art) {
        // the cover drawing fills the top two thirds (its bottom third is empty by brief); the crest goes small
        c.plate(art, 60, 100, W - 120, 1170)
        if (d.crest) crestMedal(c, d.crest, W - 150, 210, 110)
        if (d.kicker) { const kw = Math.min(900, measure(String(d.kicker).toUpperCase(), 30, 'Weekly Caps') + 80); c.rect(W / 2 - kw / 2, 822, kw, 58, c.ink, {border: false}); c.text(d.kicker, W / 2, 862, 30, 'Weekly Caps', c.paper, {anchor: 'middle', max: 860, min: 16}) }
        c.rect(64, 880, 952, 300, c.paper, {sw: 4})
        c.fitted(d.title, 104, 980, {n: 76, min: 40, max: 872, maxLines: 3, step: 1.08})
        c.stick('swipe', 910, 1210, 96, {fill: c.P.cyan}) || c.burst(910, 1210, 96, 'SWIPE!', {fill: c.P.cyan, n: 34})
      } else if (d.s === 'cover') {
        crestMedal(c, d.crest, W / 2, 520, 230)
        if (d.kicker) { const kw = Math.min(900, measure(String(d.kicker).toUpperCase(), 30, 'Weekly Caps') + 80); c.rect(W / 2 - kw / 2, 790, kw, 58, c.ink, {border: false}); c.text(d.kicker, W / 2, 830, 30, 'Weekly Caps', c.paper, {anchor: 'middle', max: 860, min: 16}) }
        c.rect(64, 880, 952, 300, c.paper, {sw: 4})
        c.fitted(d.title, 104, 980, {n: 76, min: 40, max: 872, maxLines: 3, step: 1.08})
        c.stick('swipe', 910, 1210, 96, {fill: c.P.cyan}) || c.burst(910, 1210, 96, 'SWIPE!', {fill: c.P.cyan, n: 34})
      } else {
        c.circle(W / 2, 470, 236, c.ink, {border: false})
        c.image('assets/brand/fanlife-logo.png', W / 2 - 230, 240, 460, 460, {contain: true, raw: true, id: 'fanlife-logo-big'})
        if (d.crest) crestMedal(c, d.crest, W - 170, 640, 104)
        c.rect(64, 790, 952, 300, c.paper, {sw: 4})
        c.fitted(d.title, 104, 890, {n: 66, min: 38, max: 872, maxLines: 3, step: 1.08})
        c.footer({label: d.label || null})
      }
    } else if (d.s === 'night') {
      const f = clubField(c, paint, 0, 0, W, 560)
      c.header()
      if (d.crest) crestMedal(c, d.crest, W - 150, 150, 110)
      c.text(String(d.year), 64, 520, 230, 'Ultra', f.on, {max: 700, min: 110, stroke: 8, shadow: true, tag: 'night-year'})
      if (d.score) { c.lamp(d.score, 64, 610, 952, 200); c.fitted(d.teams, 64, 880, {n: 52, min: 30, max: 952, maxLines: 2, step: 1.1}) }
      else c.fitted(d.teams, 64, 680, {n: 64, min: 34, max: 952, maxLines: 4, step: 1.1})
      c.ticket(64, 1000, 952, 80)
      c.text(d.line || '', 121, 1052, 28, 'Weekly Caps', c.ink, {max: 875, min: 16})
      if (d.note) c.text(d.note, 64, 1150, 34, 'Weekly Head', c.accent, {max: 952, min: 22})
      c.footer({label: d.label || null})
    } else if (d.s === 'love') {
      clubField(c, paint, 0, 0, W, 640)
      c.header()
      if (d.crest) crestMedal(c, d.crest, W - 175, 400, 150)
      c.burst(200, 380, 120, d.shout || 'WE LOVE IT!', {fill: c.P.cyan, n: 30})
      // the name on an ink tag, so it reads on any shirt — white, yellow or green
      const bw = Math.min(952, measure(String(d.big || ''), 76, 'Shrikhand') + 70)
      c.rect(48, 520, bw, 104, c.ink, {border: false})
      c.text(d.big || '', 80, 598, 76, 'Shrikhand', c.paper, {max: 900, min: 34, tag: 'love-big'})
      c.rect(64, 700, 952, 390, c.paper, {sw: 4})
      c.add(`<rect x="64" y="700" width="24" height="390" fill="${ownColour(c, paint)}"/>`)
      c.fitted(d.line, 120, 800, {n: 56, min: 34, max: 860, maxLines: 5, step: 1.16})
      c.footer({label: d.label || null})
    } else throw Error('Unknown slide ' + d.s)
    if (count && d.s !== 'cover') c.text(count, W - 70, H - 150, 26, 'Weekly Caps', d.s === 'cover' || d.s === 'cta' ? c.paper : c.ink, {anchor: 'end', max: 120})
  } else if (t === 'L-GATE') {
    // the club's colours, its crest, the gate's number big, the comic plate, the name on a ribbon
    const paint = d.brand === 'legends' ? null : paintFor(d)
    const f = clubField(c, paint, 0, 0, W, 820)
    c.header()
    if (d.brand === 'legends') c.image(LOGOS.legends, W - 360, 20, 330, 330, {contain: true, raw: true, id: 'legends-logo'})
    else if (d.crest) crestMedal(c, d.crest, W - 150, 150, 118)
    const num = String(d.gate || '').match(/\d+/)?.[0]
    if (num) {
      c.text('GATE', 70, 330, 40, 'Weekly Caps', f.on, {max: 300})
      c.text(num, 58, 600, num.length > 1 ? 290 : 330, 'Ultra', f.on, {max: 420, min: 120, stroke: 8, shadow: true, tag: 'gate-number'})
    } else c.text(String(d.gate || ''), 70, 330, 34, 'Weekly Caps', f.on, {max: 560, min: 18})
    c.plate(gateArt(d), num ? 430 : 300, 250, num ? 600 : 720, 470)
    ribbon(c, d.name, 760, {fill: c.accent, text: c.paper})
    // the hand-drawn sticker where one says the same thing (art round 2): FREE! on a gate, LEGENDS on Legends Manager
    { const st = d.sticker !== undefined ? d.sticker : d.name === 'LIFE' ? 'new' : !d.shout ? 'free' : d.shout === 'KICK OFF!' ? 'legends' : null
      if (!(st && c.stick(st, 925, 905, 104, {fill: c.P.cyan}))) c.burst(925, 905, 104, d.shout || 'PLAY FREE!', {fill: c.P.cyan, n: 36}) }
    c.fitted(d.headline, 64, 990, {n: 62, min: 38, max: 760, maxLines: 2, step: 1.05})
    ;(d.body || []).slice(0, 2).forEach((s, i) => c.text(s, 64, 1124 + i * 42, 31, 'Weekly Body 600', c.ink, {max: 952, min: 30, tag: 'reading'}))
    c.footer({label: d.label || null})
  } else if (t === 'L-FACT') {
    // the year huge on the club's colours, the crest on a medal, the fact on a paper card
    const paint = paintFor(d), f = clubField(c, paint, 0, 0, W, 620)
    c.header()
    if (d.crest) crestMedal(c, d.crest, W - 175, 360, 150)
    c.burst(190, 335, 116, d.shout || 'DID YOU KNOW?', {fill: c.P.cyan, n: 30})
    const year = String(d.fact || '').match(/(19[89]\d|20\d\d)(\/\d\d)?/)?.[0]
    if (year) c.text(year, 64, 590, year.length > 4 ? 150 : 190, 'Ultra', f.on, {max: 700, min: 90, stroke: 7, shadow: true, tag: 'fact-year'})
    c.rect(64, 690, 952, 400, c.paper, {sw: 4})
    c.add(`<rect x="64" y="690" width="24" height="400" fill="${ownColour(c, paint)}"/>`)
    c.fitted(d.fact, 120, 800, {n: 78, min: 40, max: 860, maxLines: 4, step: 1.14})
    if (d.kicker) c.text(d.kicker, 64, 1170, 30, 'Weekly Caps', c.ink, {max: 952, min: 18})
    c.footer({label: d.label || null})
  } else if (t === 'L-FIXTURES' || t === 'L-RESULTS') {
    const rows = d.rows || []
    if (rows.length < 1 || rows.length > 6) throw Error(`${t} needs 1–6 rows`)
    c.header()
    c.masthead(t === 'L-RESULTS' ? 'FULL TIME' : 'NEXT UP', 64, 326, 99, 700)
    // today's matches wear the hand-drawn TONIGHT sticker (art round 2); any other day keeps the date roundel
    if (!(t === 'L-FIXTURES' && d.dayTop === 'TODAY' && rows.every(r => Number(String(r.line).match(/(\d\d):\d\d/)?.[1] ?? 20) >= 17) && c.stick('tonight', 880, 360, 125, {fill: c.P.cyan}))) {
      c.circle(935, 363, 75, c.P.cyan)
      c.text(d.dayTop, 935, 356, 34, 'Ultra', c.ink, {anchor: 'middle', max: 120, min: 18})
      c.text(d.dayBottom, 935, 398, 23, 'Ultra', c.ink, {anchor: 'middle', max: 120, min: 14})
    }
    const start = 455, hh = rows.length === 1 ? 372 : rows.length === 2 ? 224 : Math.min(250, (1170 - start) / rows.length)
    if (rows.length === 1) matchHero(c, 64, start, 952, hh - 15, rows[0], t === 'L-RESULTS' ? rows[0].score : null)
    else rows.forEach((r, i) => matchRow(c, 64, start + i * hh, 952, hh - 15, r, t === 'L-RESULTS' ? r.score : null))
    // one or two matches leave half a page: a moment drawing fills it (art round 2) — a kid at the turnstile before,
    // the terrace going up after
    { const free = 1170 - (start + rows.length * hh); if (free >= 240) c.plate(t === 'L-RESULTS' ? 'moment-goal' : rows.length > 1 ? 'moment-away' : 'moment-kid', 64, start + rows.length * hh + 10, 952, free - 30, c.P.paper) }
    c.footer({label: d.label || 'FROM THE FAN LIFE CLUBS'})
  } else if (t === 'L-DUBID-ROUND') {
    const rows = d.leagues || []
    // leagues run on their own round numbers: one number in the headline only when it is true of all of them
    brandTop(c, 'dubid', rows.every(r => r.round === rows[0].round) ? [`ROUND ${d.round}`, 'IS OPEN'] : ['NEW ROUNDS', 'ARE OPEN'], 'PICK YOUR PLAYERS BEFORE THE LOCK')
    if (!rows.length || rows.length > 4) throw Error('L-DUBID-ROUND needs 1–4 leagues')
    // one or two leagues left half a page of navy: the team sheet nobody has filled yet takes it (29.12.2026)
    const hh = rows.length === 1 ? 230 : rows.length === 2 ? 166 : Math.min(186, 560 / rows.length)
    if (rows.length <= 2) teamSheet(c, 64, 400 + rows.length * (hh + 18) + 8, 952, 1172 - (400 + rows.length * (hh + 18) + 8))
    rows.forEach((r, i) => {
      const y = 400 + i * (hh + 18)
      c.ticket(64, y, 952, hh)
      c.text(r.name, 120, y + hh * .46, hh >= 200 ? 56 : 46, 'Weekly Head', c.ink, {max: 640, min: 26})
      c.text(r.line, 120, y + hh * .46 + 46, 26, 'Weekly Caps', c.ink, {max: 640, min: 15})
      c.circle(900, y + hh / 2, Math.min(62, hh / 2 - 12), c.accent)
      c.text(`GW ${r.round}`, 900, y + hh / 2 + 10, 28, 'Weekly Caps', c.paper, {anchor: 'middle', max: 100, min: 14})
    })
    if (rows.length > 2) c.text('ONE PLAYER FROM EVERY CLUB. NO SECOND PICK.', 64, 1130, 44, 'Weekly Head', c.paper, {max: 952, min: 22})
    brandFoot(c, d.label || null)
  } else if (t === 'L-DUBID-SYSTEM' || t === 'L-OFFSIDES-SYSTEM') {
    const b = t === 'L-DUBID-SYSTEM' ? 'dubid' : 'offsides'
    brandTop(c, b, d.title, d.sub)
    points(c, d.points || [], 400)
    c.burst(870, 1080, 118, d.shout || 'FREE TO PLAY', {fill: c.P.paper, n: 32})
    if (d.line) c.text(d.line, 64, 1100, 34, 'Weekly Head', c.paper, {max: 650, min: 22})
    brandFoot(c, d.label || null)
  } else if (t === 'L-OFFSIDES-TODAY') {
    // OFFSIDES' own "Today's Central Arenas" story (src/admin/CentralArenasStudio.jsx), as a post: night stage, gold
    // foil headline, glass match cards with both crests, a gold JOIN THE BATTLE plate with the QR to the app
    const rows = d.rows || []
    if (!rows.length || rows.length > 5) throw Error('L-OFFSIDES-TODAY needs 1–5 matches')
    const GOLD1 = '#F7E6AE', GOLD2 = '#D6B25E', CHALK = '#F4F1E8'
    c.add(`<defs><linearGradient id="os-stage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1630"/><stop offset="1" stop-color="#050A18"/></linearGradient>
      <radialGradient id="os-flood" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#2D4B8E" stop-opacity=".75"/><stop offset="1" stop-color="#0B1630" stop-opacity="0"/></radialGradient>
      <linearGradient id="os-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD1}"/><stop offset="1" stop-color="${GOLD2}"/></linearGradient>
      <linearGradient id="os-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121E3A" stop-opacity=".94"/><stop offset="1" stop-color="#091022" stop-opacity=".94"/></linearGradient></defs>`)
    c.add(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#os-stage)"/><rect x="0" y="0" width="${W}" height="${H}" fill="url(#os-flood)"/>`)
    // floodlight beams from the two top corners
    c.add(`<path d="M-40 -40L380 700L120 760Z M${W + 40} -40L${W - 380} 700L${W - 120} 760Z" fill="${GOLD1}" opacity=".07"/>`)
    c.halftone(0, 0, W, H, CHALK, .04)
    c.image(LOGO.offsides, W / 2 - 110, 24, 220, 220, {contain: true, raw: true, id: 'app-logo'})
    const head = d.headline || (rows.length === 1 ? 'CALL THE SCORE' : 'TODAY’S CENTRAL ARENAS')
    c.text(head, W / 2, 318, 74, 'Shrikhand', GOLD1, {anchor: 'middle', max: W - 120, min: 38, stroke: 3, shadow: true, tag: 'title'})
    c.text(rows.length === 1 ? 'BEFORE KICK-OFF · AFTER IT, NOBODY BELIEVES YOU' : 'PICK YOUR BATTLE · JOIN THE CHAOS', W / 2, 362, 24, 'Weekly Caps', CHALK, {anchor: 'middle', max: 900, min: 14})
    const top = 392, bottom = H - 260, rh = Math.min(700, (bottom - top) / rows.length) - 16
    rows.forEach((r, i) => {
      const y = top + i * (rh + 16), x = 56, w = W - 112
      c.add(`<rect x="${x}" y="${y}" width="${w}" height="${rh}" rx="22" fill="url(#os-glass)" stroke="${GOLD1}" stroke-opacity=".35" stroke-width="1.6"/>`)
      if (rh < 170) {
        // four or five matches: a low card has no room under the crest, so the names stand beside the crests
        const cs = rh * .56, cy = y + rh / 2, gap = 24 + cs * .62, half = w / 2 - 110 - (gap + cs * .62 + 18)
        for (const [side, cx, src, name] of [[1, x + gap, r.homeCrest, r.home], [-1, x + w - gap, r.awayCrest, r.away]]) {
          c.add(`<circle cx="${cx}" cy="${cy}" r="${cs * .62}" fill="${CHALK}" opacity=".96"/>`)
          if (src) c.image(src, cx - cs / 2, cy - cs / 2, cs, cs, {contain: true, id: 'match-crest'})
          c.text(name, cx + side * (cs * .62 + 18), cy + 10, 30, 'Weekly Head', CHALK, {anchor: side > 0 ? 'start' : 'end', max: half, min: 16})
        }
        if (r.league) c.text(String(r.league), W / 2, y + 30, 18, 'Weekly Caps', CHALK, {anchor: 'middle', max: 210, min: 12})
        c.text(r.ko || 'VS', W / 2, cy + 16, 40, 'Ultra', '#7CF29A', {anchor: 'middle', max: 200, min: 20})
        if (r.arenas) c.text(`${r.arenas} ARENA${r.arenas === 1 ? '' : 'S'} OPEN`, W / 2, y + rh - 16, 19, 'Weekly Caps', GOLD1, {anchor: 'middle', max: 210, min: 12})
        return
      }
      if (rh >= 300) {
        // one or two matches: the match is the poster — crests you can read across a room, the hour, what you predict
        const one = rh > 480, cs = one ? 250 : 170, cy = y + (one ? 236 : rh * .4), lx = x + w * .2, rx = x + w * .8
        for (const [cx, src, name] of [[lx, r.homeCrest, r.home], [rx, r.awayCrest, r.away]]) {
          c.add(`<circle cx="${cx}" cy="${cy}" r="${cs * .62}" fill="${CHALK}" opacity=".96"/>`)
          if (src) c.image(src, cx - cs / 2, cy - cs / 2, cs, cs, {contain: true, id: 'match-crest'})
          c.text(name, cx, cy + cs * .62 + 56, one ? 46 : 38, 'Weekly Head', CHALK, {anchor: 'middle', max: w * .37, min: 18})
        }
        if (r.league) c.text(String(r.league), W / 2, y + 44, 22, 'Weekly Caps', CHALK, {anchor: 'middle', max: w * .5, min: 12})
        c.text('VS', W / 2, cy + 4, one ? 92 : 60, 'Shrikhand', GOLD1, {anchor: 'middle', max: 200})
        if (r.ko) c.text(r.ko, W / 2, cy + (one ? 86 : 62), one ? 62 : 44, 'Ultra', '#7CF29A', {anchor: 'middle', max: 250, min: 14})
        if (r.arenas) c.text(`${r.arenas} ARENA${r.arenas === 1 ? '' : 'S'} OPEN`, W / 2, one ? cy + 134 : y + rh - 22, 24, 'Weekly Caps', GOLD1, {anchor: 'middle', max: 260, min: 12})
        if (one) ['EXACT SCORE', 'HALF-TIME', 'FIRST SCORER'].forEach((s, i) => {
          const bw = (w - 80) / 3, bx = x + 24 + i * (bw + 16), by = y + rh - 176
          c.add(`<rect x="${bx}" y="${by}" width="${bw}" height="150" rx="16" fill="${GOLD1}" fill-opacity=".1" stroke="${GOLD1}" stroke-opacity=".6" stroke-width="2"/>`)
          c.text(['? – ?', '45’', '?'][i], bx + bw / 2, by + 84, 60, 'Ultra', GOLD1, {anchor: 'middle', max: bw - 30, min: 20})
          c.text(s, bx + bw / 2, by + 126, 24, 'Weekly Caps', CHALK, {anchor: 'middle', max: bw - 24, min: 12})
        })
        return
      }
      const cs = Math.min(112, rh * .5), cy = y + rh * .42, lx = x + w * .15, rx = x + w * .85
      for (const [cx, src] of [[lx, r.homeCrest], [rx, r.awayCrest]]) {
        c.add(`<circle cx="${cx}" cy="${cy}" r="${cs * .62}" fill="${CHALK}" opacity=".96"/>`)
        if (src) c.image(src, cx - cs / 2, cy - cs / 2, cs, cs, {contain: true, id: 'match-crest'})
      }
      if (r.league) c.text(String(r.league), W / 2, y + 34, 18, 'Weekly Caps', CHALK, {anchor: 'middle', max: w * .46, min: 12})
      c.text('VS', W / 2, y + rh * .48, 42, 'Shrikhand', GOLD1, {anchor: 'middle', max: 160})
      if (r.ko) c.text(r.ko, W / 2, y + rh * .7, 26, 'Ultra', '#7CF29A', {anchor: 'middle', max: 200, min: 14})
      const ny = Math.min(y + rh - 18, cy + cs * .62 + 36)
      c.text(r.home, lx, ny, 30, 'Weekly Head', CHALK, {anchor: 'middle', max: w * .3, min: 16})
      c.text(r.away, rx, ny, 30, 'Weekly Head', CHALK, {anchor: 'middle', max: w * .3, min: 16})
      if (r.arenas) c.text(`${r.arenas} ARENA${r.arenas === 1 ? '' : 'S'} OPEN`, W / 2, y + rh - 12, 20, 'Weekly Caps', GOLD1, {anchor: 'middle', max: w * .3, min: 12})
    })
    const by = H - 232
    c.add(`<rect x="56" y="${by}" width="${W - 112}" height="160" rx="22" fill="url(#os-gold)"/>`)
    c.text('JOIN THE BATTLE', 92, by + 76, 60, 'Shrikhand', '#2A1D04', {max: 640, min: 30})
    c.text('OFFSIDES.DUBELTEAM.COM', 96, by + 122, 26, 'Weekly Caps', '#2A1D04', {max: 640, min: 14, tag: 'footer-url'})
    const qr = QR.create('https://offsides.dubelteam.com').modules, qs = 128, cell = qs / qr.size, qx = W - 92 - qs, qy = by + 16
    let path = ''
    for (let yy = 0; yy < qr.size; yy++) for (let xx = 0; xx < qr.size; xx++) if (qr.get(yy, xx)) path += `M${(qx + xx * cell).toFixed(2)} ${(qy + yy * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`
    c.add(`<rect x="${qx - 8}" y="${qy - 8}" width="${qs + 16}" height="${qs + 16}" rx="10" fill="#FFFFFF"/><path d="${path}" fill="#000000"/>`)
    c.text('PREDICT THE CHAOS · VIRTUAL FLAMES · NOT REAL-MONEY', W / 2, H - 34, 20, 'Weekly Caps', CHALK, {anchor: 'middle', max: 960, min: 12})
  } else if (t === 'L-VOTE') {
    // plan v6 (owner, 9.11.2026): the Club Vote's REAL count — crests as ballot tickets, the votes on split-flap lamps
    const rows = (d.rows || []).slice(0, 5)
    if (!rows.length) throw Error('L-VOTE needs 1–5 clubs')
    c.header()
    c.masthead('WHICH CLUB', 64, 300, 92, 700)
    c.masthead('OPENS NEXT?', 64, 392, 92, 760)
    c.burst(925, 330, 104, d.shout || 'VOTE!', {fill: c.P.cyan, n: 34})
    const top = 440, hh = Math.min(150, (1130 - top) / rows.length), most = Math.max(1, ...rows.map(r => Number(r.votes) || 0))
    rows.forEach((r, i) => {
      const y = top + i * hh, h = hh - 14
      c.ticket(64, y, 952, h)
      const cs = Math.min(h - 26, 104)
      if (r.crest) c.image(r.crest, 96, y + (h - cs) / 2, cs, cs, {contain: true, id: 'vote-crest'})
      c.text(`${i + 1}`, 96 + cs + 22, y + h * .62, 46, 'Ultra', c.accent, {max: 60})
      c.text(r.name, 96 + cs + 80, y + h * .5, 40, 'Weekly Head', c.ink, {max: 520, min: 22})
      const bw = Math.max(8, 520 * (Number(r.votes) || 0) / most)
      c.rect(96 + cs + 80, y + h * .62, bw, 16, i === 0 ? c.accent : c.ink, {border: false, shadow: false})
      c.lamp(String(r.votes), 1016 - 32 - 150, y + (h - Math.min(h - 30, 84)) / 2, 150, Math.min(h - 30, 84))
    })
    c.rect(64, 1150, 952, 70, c.ink, {border: false})
    c.text(`${d.total} FANS HAVE VOTED · YOUR CLUB ISN'T ON TOP? SEND THIS.`, W / 2, 1197, 30, 'Weekly Caps', c.paper, {anchor: 'middle', max: 920, min: 16})
    c.footer({label: d.label || 'FAN LIFE · THE CLUB VOTE'})
  } else if (t === 'L-NUMBERS') {
    // plan v6: one giant REAL number on the club field, what it counts, and the busiest game
    const f = clubField(c, paintFor(d), 0, 0, W, 900)
    c.header()
    c.burst(900, 320, 104, d.shout || 'THIS WEEK!', {fill: c.P.cyan, n: 34})
    c.text(String(d.number || ''), W / 2, 700, 330, 'Ultra', f.on, {anchor: 'middle', max: 960, min: 120, stroke: 8, shadow: true, tag: 'big-number'})
    c.rect(64, 930, 952, 250, c.paper, {sw: 4})
    c.text(d.line || '', W / 2, 1030, 56, 'Weekly Head', c.ink, {anchor: 'middle', max: 880, min: 28})
    if (d.sub) c.text(d.sub, W / 2, 1110, 34, 'Weekly Caps', c.ink, {anchor: 'middle', max: 880, min: 18})
    c.footer({label: d.label || 'FAN LIFE · REAL NUMBERS'})
  } else if (t === 'L-DEBATE') {
    // plan v6 (owner, 9.11.2026: "create opinion fights"). Two sides, two colours, a VS seal; or one club and YES / NO
    // ("Is this the best crowd in the world?"). A side with no club wears one of the two inks: navy on the left, red on the right.
    const L = d.left || {}, R = d.right || null
    const ink = (side, fallback) => paintFor({club: side?.club}) || {primary: fallback, on: '#FFFFFF', pattern: 'solid'}
    const medal = (side, cx, f) => {
      if (side.crest) crestMedal(c, side.crest, cx, 470, 150)
      else c.text(side.name || '', cx, 500, 72, 'Weekly Head', f.on, {anchor: 'middle', max: R ? 420 : 900, min: 28, stroke: 4, shadow: true})
      if (side.crest && side.name) c.text(side.name, cx, 700, 40, 'Weekly Head', f.on, {anchor: 'middle', max: R ? 440 : 900, min: 20, stroke: 3})
    }
    if (R) {
      const lf = clubField(c, ink(L, c.P.navy), 0, 0, W / 2, 900), rf = clubField(c, ink(R, '#D71920'), W / 2, 0, W / 2, 900)
      c.add(`<path d="M${W / 2 - 40} 0L${W / 2 + 40} 0L${W / 2 - 20} 900L${W / 2 - 100} 900Z" fill="${c.ink}"/>`)
      c.header()
      medal(L, 270, lf); medal(R, W - 270, rf)
      c.circle(W / 2 - 60, 470, 92, c.P.cyan)
      c.text('VS', W / 2 - 60, 500, 86, 'Shrikhand', c.ink, {anchor: 'middle', max: 160})
    } else {
      const f = clubField(c, ink(L, c.P.navy), 0, 0, W, 900)
      c.header()
      medal(L, W / 2, f)
      c.rect(240, 760, 260, 96, c.paper, {sw: 4}); c.text('YES', 370, 830, 64, 'Ultra', c.ink, {anchor: 'middle', max: 220})
      c.rect(580, 760, 260, 96, c.ink, {sw: 4}); c.text('NO', 710, 830, 64, 'Ultra', c.paper, {anchor: 'middle', max: 220})
    }
    c.rect(64, 930, 952, 260, c.paper, {sw: 4})
    c.burst(930, 870, 88, d.shout || 'YOUR CALL!', {fill: c.P.cyan, n: 30})
    c.fitted(d.question, 100, 1040, {n: 62, min: 32, max: 820, maxLines: 3, step: 1.1})
    c.footer({label: d.label || 'FAN LIFE · OPINION WAR'})
  } else if (t === 'L-FILM') {
    // plan v5 (owner, 4.11.2026): a film of the channel — its own thumbnail, in its own colours, framed like a screen
    c.rect(0, 0, W, H, c.ink, {border: false, shadow: false})
    c.halftone(0, 0, W, H, c.paper, .05)
    c.header({dark: true})
    ribbon(c, d.kicker || 'NOW ON YOUTUBE', 330, {fill: c.accent, text: c.paper})
    c.rect(52, 410, 976, 551, c.paper, {sw: 6})
    if (d.thumb) c.image(d.thumb, 64, 422, 952, 527, {raw: true, id: 'film-thumb'})
    c.burst(940, 930, 98, d.shout || 'WATCH!', {fill: c.P.cyan, n: 34})
    c.rect(64, 1000, 952, 190, c.paper, {sw: 4})
    c.fitted(d.title, 96, 1072, {n: 54, min: 30, max: 888, maxLines: 3, step: 1.1})
    c.footer({dark: true, label: d.label || 'FANLIFE: FOOTBALL STORIES · YOUTUBE'})
  } else if (t === 'L-CARD') {
    if (brand) {
      brandTop(c, brand, [brand === 'dubid' ? 'DUBID' : 'OFFSIDES'], null)
      c.rect(64, 420, 952, 640, c.paper, {sw: 3})
      c.fitted(d.hook, 96, 540, {n: 74, min: 40, max: 888, maxLines: 5, step: 1.1})
      brandFoot(c, null)
    } else {
      clubField(c, paintFor(d), 0, 0, W, 760)
      c.header()
      { const pool = app === 'fanlife' && CARD_ART.length ? CARD_ART : PLATES; c.plate(pool[(d.seed || 0) % pool.length], 120, 230, 840, 500) }
      c.burst(930, 300, 100, 'FAN LIFE', {fill: c.P.cyan, n: 34})
      c.fitted(d.hook, 64, 880, {n: 74, min: 40, max: 952, maxLines: 4, step: 1.08})
      c.footer()
    }
  } else throw Error('Unknown live template ' + t)
  // paper grain (art round 2): grass under the matchday posts, terrace concrete under the love letters, newsprint elsewhere
  if (!c.transparent) c.grain(t === 'L-FIXTURES' || t === 'L-RESULTS' ? 'grass' : t === 'L-SLIDE' && d.s === 'love' ? 'terrace' : 'newsprint', t === 'L-FIXTURES' || t === 'L-RESULTS' ? .07 : .1)
  return c.finish(t + ' / ' + c.app.label)
}

export const fits = d => !d.bounds.some(b => b.x < 0 || b.x + b.width > d.width || b.y < 0 || b.y + b.height > d.height)
export {fitSize}
