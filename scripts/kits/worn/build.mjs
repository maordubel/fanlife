/**
 * npm run kits:worn · every shirt of every club's archive as a WORN record (lib/kit/worn/record.ts): the game's index of
 * kits, `public/club-kits/worn/<club>.json`, and the printed marks it names, `public/club-kits/worn/marks/`.
 *
 *   node scripts/kits/worn/build.mjs [club …]
 *
 * The studio-cut drawing gives the cloth, its pattern, the sleeves and the marks. A mark is printed once, clean (the
 * drawings carry a dark halo for a 64-pixel card; a shirt has none), and kept once however many shirts wear it. A crest is
 * always the club's own artwork of that shirt's era. `content/manual/kits-worn/<club>.json` holds what was read by eye off
 * the owner's drawing or a photograph, and wins field by field.
 */
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import sharp from 'sharp'

const ROOT = new URL('../../../', import.meta.url).pathname, OUT = ROOT + 'public/club-kits/worn/', KITS = ROOT + 'public/club-kits/'
const want = process.argv.slice(2), clubs = readdirSync(ROOT + 'content/generated/kit-svgs').map(f => f.replace('.json', '')).filter(c => c !== 'summary' && (!want.length || want.includes(c)))
import {bare} from './cards.mjs'
const read = (f, or) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : or
mkdirSync(OUT + 'marks', {recursive: true})

const layer = (svg, name) => { const i = svg.indexOf(`data-layer="${name}"`); if (i < 0) return ''; const a = svg.indexOf('>', i) + 1, rest = svg.slice(a), j = rest.search(/<g id="layer-/); return j < 0 ? rest : rest.slice(0, j) }
const attr = (t, n) => (new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(t) ?? [])[1] ?? null
const hex = c => { if (!c) return null; c = c.trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) return '#' + [...c.slice(1)].map(x => x + x).join(''); return /^#[0-9a-f]{6}$/.test(c) ? c : c === 'white' ? '#ffffff' : c === 'black' ? '#000000' : null }
const shapes = s => [...s.matchAll(/<(rect|path|polygon|circle)\b([^>]*)>/g)].map(m => ({k: m[1], t: m[2]}))
const fills = s => shapes(s).map(x => hex(attr(x.t, 'fill'))).filter(Boolean)
const light = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255 }
const r3 = v => Math.round(v * 1000) / 1000
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')

// the drawing's torso (x 94 … 246, y 20 … 320 of 340) on the shirt's own metres
const X = px => r3((px - 170) * 0.0034), Y = py => r3((314 - py) / 294 * 0.7), DX = w => r3(w * 0.0034), DY = h => r3(h / 294 * 0.7)
/** the straight-edged subpaths of a path, as point lists; null when it holds a curve */
function polys(d) {
  if (/[CcSsQqTtAa]/.test(d)) return null
  const out = []; let p = null, x = 0, y = 0
  for (const m of d.matchAll(/([MmLlHhVvZz])([^MmLlHhVvZz]*)/g)) {
    const c = m[1], n = (m[2].match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase()
    if (C === 'Z') { if (p) { x = p[0]; y = p[1] } continue }
    const step = C === 'H' || C === 'V' ? 1 : 2
    for (let i = 0; i < n.length; i += step) {
      if (C === 'H') x = rel ? x + n[i] : n[i]; else if (C === 'V') y = rel ? y + n[i] : n[i]; else { x = rel ? x + n[i] : n[i]; y = rel ? y + n[i + 1] : n[i + 1] }
      if (C === 'M' && i === 0) { p = []; out.push(p) }
      p?.push(x, y)
    }
  }
  return out.filter(q => q.length >= 6)
}
function design(svg, base) {
  const d = layer(svg, 'shirt-design'), out = [], turn = /<g transform="rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)"/.exec(d)?.slice(1).map(Number), g = /<g fill="([^"]+)"(?: opacity="([^"]+)")?/.exec(d)
  for (const {k, t} of shapes(d)) {
    const raw = attr(t, 'fill') ?? g?.[1]
    if (k === 'rect' && raw?.startsWith('url(')) { const id = raw.slice(5, -1), gr = new RegExp(`<linearGradient id="${id}"[^>]*>(.*?)</linearGradient>`, 's').exec(svg)?.[1], st = [...(gr ?? '').matchAll(/offset="([^"]*)" stop-color="([^"]*)"/g)]; if (st.length >= 2 && hex(st[0][2]) && hex(st.at(-1)[2])) out.push(['fade', hex(st[0][2]), hex(st.at(-1)[2]), r3(0.7 - 0.7 * Number(st[0][1] || 0)), r3(0.7 - 0.7 * Number(st.at(-1)[1] || 1))]); continue }
    const f = hex(raw); if (!f) continue
    const o = Number(attr(t, 'opacity') ?? attr(t, 'fill-opacity') ?? g?.[2] ?? 1), ink = o < 1 ? mix(f, base, o) : f
    if (k === 'rect') { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n => Number(attr(t, n) ?? 0)); if (!w || !h || (w >= 250 && h >= 280)) continue
      // stripes on the slant are upright bars in a turned group: each goes in by its corners
      if (turn) { const [a, cx, cy] = turn, c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180), q = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].flatMap(([u, v]) => [X(cx + (u - cx) * c - (v - cy) * n), Y(cy + (u - cx) * n + (v - cy) * c)]), xs = q.filter((_, i) => i % 2 === 0), ys = q.filter((_, i) => i % 2); if (Math.max(...xs) > -0.4 && Math.min(...xs) < 0.4 && Math.max(...ys) > -0.1 && Math.min(...ys) < 0.9) out.push(['poly', ink, q]); continue }
      if (h >= 240) out.push(['v', ink, X(x + w / 2), DX(w)]); else if (w >= 150) out.push(['h', ink, Y(y + h / 2), DY(h)]); else out.push(['poly', ink, [X(x), Y(y), X(x + w), Y(y), X(x + w), Y(y + h), X(x), Y(y + h)]]) }
    else if (k === 'polygon') { const n = (attr(t, 'points') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? []; if (n.length >= 6) out.push(['poly', ink, n.map((v, i) => i % 2 ? Y(v) : X(v))]) }
    else if (k === 'path') for (const q of polys(attr(t, 'd') ?? '') ?? []) out.push(['poly', ink, q.map((v, i) => i % 2 ? Y(v) : X(v))])
  }
  // a drawing of dots stands for "a pattern nobody has drawn": the cloth carries it as a weave, tone on tone
  if (/<circle/.test(d)) out.push(['weave', 'diamond', 0.018, 0.07])
  return out
}

const CSS = [['Shirt Sans', 'archivo-latin-800-normal', 'U+0000-024F'], ['Shirt Sans', 'heebo-hebrew-800-normal', 'U+0590-05FF'], ['Shirt Sans', 'fira-sans-extra-condensed-greek-800-normal', 'U+0370-03FF'], ['Shirt Sans', 'cairo-arabic-800-normal', 'U+0600-06FF'], ['Shirt Tall', 'oswald-latin-700-normal', 'U+0000-024F'], ['Shirt Tall', 'heebo-hebrew-800-normal', 'U+0590-05FF'], ['Shirt Tall', 'fira-sans-extra-condensed-greek-800-normal', 'U+0370-03FF']]
  .map(([n, f, r]) => `@font-face{font-family:'${n}';font-weight:100 900;unicode-range:${r};src:url(data:font/woff2;base64,${readFileSync(ROOT + `public/fonts/${f}.woff2`).toString('base64')})}`).join('')
/** a mark's drawing without its dark halo, in the shirt's own lettering */
function clean(markup) {
  return markup.replace(/<\/g>\s*(?:<\/g>)?\s*<\/svg>\s*$/, '').replace(/<(path|rect|polygon)\b[^>]*stroke="#000"[^>]*stroke-opacity[^>]*\/>/g, m => /fill="(#[0-9a-f]{3,6})"/i.test(m) && !/fill="#000"/.test(m) ? m : '')
    .replace(/<rect\b[^>]*fill="#000"[^>]*fill-opacity="\.?0*[^"]*"[^>]*\/>/g, '')
    .replace(/<text\b[^>]*>/g, t => t.replace(/ stroke(?:-[a-z]+)?="[^"]*"| paint-order="[^"]*"/g, '').replace(/font-family="([^"]*)"/, (_, f) => `font-family="${/Bebas|Impact|Anton/.test(f) ? 'Shirt Tall' : /Georgia|serif(?!-)/.test(f) && !/sans-serif/.test(f) ? 'Georgia' : 'Shirt Sans'}"`))
    .replace(/>E&amp;</g, '>e&amp;<')
}

const browser = await chromium.launch({executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox']}).catch(() => chromium.launch())
const page = await browser.newPage({viewport: {width: 340, height: 340}, deviceScaleFactor: 6}); await page.setContent(`<style>${CSS}body{margin:0;background:transparent}</style><svg id="s" width="340" height="340" viewBox="0 0 340 340" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"></svg><span style="font-family:'Shirt Sans'">Aא</span><span style="font-family:'Shirt Tall'">Aאα</span>`); await page.evaluate(() => document.fonts.ready.then(() => document.querySelectorAll('span').forEach(s => s.remove())))
const PRINTED = new Map(read(ROOT + 'scripts/kits/worn/prints.json', []))
/** print a mark: its file, its ink box in the drawing's pixels */
async function print(kind, markup) {
  const body = clean(markup); if (!/<(path|image|text|rect|polygon|circle)/.test(body)) return null
  const key = createHash('sha1').update(kind + body.replace(/\b(mk|k)\d+/g, 'm')).digest('hex').slice(0, 12), had = PRINTED.get(key)
  if (had !== undefined && (!had || existsSync(OUT + 'marks/' + had.f))) return had
  await page.evaluate(b => { document.getElementById('s').innerHTML = b; return Promise.all([...document.querySelectorAll('image')].map(i => { const m = new Image(); m.src = i.getAttribute('href') ?? i.getAttribute('xlink:href'); return m.decode().catch(() => 0) })) }, body)
  const shot = await page.screenshot({omitBackground: true}), {data, info} = await sharp(shot).ensureAlpha().raw().toBuffer({resolveWithObject: true})
  let a = info.width, b = info.height, c = -1, d = -1; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y }
  let res = null, lit = 0, all = 0; for (let i = 0; i < data.length; i += 16) if (data[i + 3] > 128) { all++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 200) lit++ }
  if (c - a > 6 && d - b > 6) { const cut = sharp(shot).extract({left: a, top: b, width: c - a + 1, height: d - b + 1}), buf = await cut.resize({width: Math.min(c - a + 1, kind === 'crest' ? 260 : 760)}).webp({quality: 88, alphaQuality: 95}).toBuffer(), h = createHash('sha1').update(buf).digest('hex').slice(0, 10), f = `${kind[0]}-${h}.webp`; writeFileSync(OUT + 'marks/' + f, buf); res = {f, w: (c - a + 1) / 6, h: (d - b + 1) / 6, white: lit > all * 0.8} }
  PRINTED.set(key, res); return res
}

const SLOT = t => { const s = String(t ?? '').toLowerCase(); return /home/.test(s) ? 'home' : /away/.test(s) ? 'away' : /third/.test(s) ? 'third' : /gk|goal|keeper/.test(s) ? 'gk' : /cup|coppa/.test(s) ? 'cup' : 'special' }
const tag = s => String(s).toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
let total = 0
for (const club of clubs) {
  const book = read(ROOT + `content/generated/kit-svgs/${club}.json`, {kits: []}), hand = read(ROOT + `content/manual/kits-worn/${club}.json`, {kits: {}}).kits, eras = read(ROOT + `content/manual/kit-crests-${club}.json`, {}), kits = []
  for (const k of book.kits) {
    const file = `${KITS}${club}/svg/${k.id}.svg`; if (!existsSync(file)) continue
    const svg = bare(readFileSync(file, 'utf8')), over = hand[k.id] ?? {}, flat = !svg.includes('data-layer="shirt-body"'), body = fills(layer(svg, 'shirt-body')), H = Object.values(k.shirt?.hex ?? {}).map(hex).filter(Boolean)
    const base = body[0] ?? H[0] ?? '#d0d0d0', arms = fills(layer(svg, 'sleeves')), sleeve = arms[0] ?? base, cuff = arms[1] && arms[1] !== sleeve ? arms[1] : null, collar = fills(layer(svg, 'collar'))[0] ?? H[1] ?? base
    const slot = SLOT(k.type), year = Number(/(\d{4})/.exec(k.season ?? '')?.[1] ?? 0), marks = []
    // a hand record may ask for the archive's own print of a mark (`@maker`), or for another shirt's (`@<kit id>.sponsor`)
    const asks = over.marks?.some(m => (m.f ?? m)[0] === '@')
    if (!over.marks || asks) {
      const era = eras[`${k.season}|${k.type}`], own = era && [`${KITS}${club}/crests/${era.split('/').pop()}`].find(existsSync)
      const c = own ? {own: `/club-kits/${club}/crests/${era.split('/').pop()}`} : await print('crest', layer(svg, 'club-crest'))
      if (c?.own) { const m = await sharp(KITS + club + '/crests/' + c.own.split('/').pop()).metadata(); marks.push({k: 'crest', f: c.own, x: 0.1, y: 0.485, w: r3(Math.min(0.072, 0.08 * m.width / m.height)), r: r3(m.height / m.width)}) }
      else if (c) marks.push({k: 'crest', f: '/club-kits/worn/marks/' + c.f, x: 0.1, y: 0.485, w: r3(Math.min(0.072, 0.08 * c.w / c.h)), r: r3(c.h / c.w)})
      const m = await print('maker', layer(svg, 'manufacturer')); if (m) marks.push({k: 'maker', f: '/club-kits/worn/marks/' + m.f, x: -0.1, y: 0.497, w: r3(Math.min(m.h / m.w < 0.5 ? 0.068 : 0.05, 0.05 * m.w / m.h)), r: r3(m.h / m.w), white: m.white})
      const s = await print('sponsor', layer(svg, 'sponsor')); if (s) { const w = Math.min(0.27, Math.max(0.12, s.w * 0.0028), 0.11 * s.w / s.h); marks.push({k: 'sponsor', f: '/club-kits/worn/marks/' + s.f, x: 0, y: 0.39, w: r3(w), r: r3(s.h / s.w), white: s.white}) }
    }
    const whole = !!over.base, front = flat || whole ? [] : design(svg, base)
    // a white mark on a white stripe is no mark: the shirt leaves its colour plain behind the sponsor, and the maker is printed in the shirt's own colour
    if (!whole) for (const m of marks) if (m.white) { const under = front.filter(p => p[0] === 'v' && light(p[1]) > 0.75 && Math.abs(p[2] - m.x) < p[3] / 2 + (m.k === 'sponsor' ? m.w / 2 : 0)); if (under.length && m.k === 'sponsor') front.push(['h', base, m.y, r3(m.w * m.r + 0.03)]); else if (under.length && m.k === 'maker') m.ink = base }
    for (const m of marks) delete m.white
    const {ref, part, ...rest} = over
    if (asks) rest.marks = over.marks.map(m => { if (m.f && m.f[0] !== '@') return m; const t = (m.f ?? m).slice(1), [id, kind] = t.includes('.') ? t.split('.') : [null, t], from = id ? kits.find(q => q.id === id)?.marks ?? [] : marks, src = from.find(q => q.k === kind); if (!src) return null; return m.f ? {...m, f: src.f, r: src.r} : src }).filter(Boolean)
    const tags = [...new Set([slot, k.type, k.shirt?.design, k.maker, k.sponsor, k.euro ? 'europe' : null, ...Object.keys(k.shirt?.hex ?? {})].filter(Boolean).map(tag).filter(Boolean))]
    kits.push({id: k.id, season: k.season, year, slot, tags, grade: over.ref ? over.grade ?? 'checked' : k.evidence?.length || k.image ? 'catalogue' : 'drawn', svg: `/club-kits/${club}/svg/${k.id}.svg`, base, neck: 'crew', collar, sleeve, ...(cuff && !whole ? {cuff: [[cuff, 0.022]]} : {}),
      ...(front.length ? {front} : {}), marks, ...rest})
  }
  // the owner's own drawings of shirts the archive has no card of
  for (const [id, {add, ref, part, ...rest}] of Object.entries(hand)) if (add) kits.push({id, season: add.season, year: Number(add.season.slice(0, 4)), slot: add.slot, tags: [...new Set([add.slot, add.design, add.maker, add.sponsor].filter(Boolean).map(tag))], grade: 'checked', svg: add.svg, ...rest})
  kits.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id)); total += kits.length
  writeFileSync(OUT + club + '.json', JSON.stringify({club, v: 1, kits}) + '\n'); console.log(club, kits.length, 'checked', kits.filter(k => k.grade === 'checked').length)
}
// what a server page asks of the book without reading it whole: which shirts are checked, and the owner's shirts the archive has no card of
const INDEX = ROOT + 'content/generated/kits-worn.json', index = read(INDEX, {})
for (const club of clubs) { const {kits} = read(OUT + club + '.json'), has = new Set(read(ROOT + `content/generated/kit-svgs/${club}.json`, {kits: []}).kits.map(k => k.id))
  index[club] = {count: kits.length, checked: kits.filter(k => k.grade === 'checked').map(k => k.id), added: kits.filter(k => !has.has(k.id)).map(({id, season, year, slot, svg, tags}) => ({id, season, year, slot, src: svg, tags}))} }
writeFileSync(INDEX, JSON.stringify(Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
writeFileSync(ROOT + 'scripts/kits/worn/prints.json', JSON.stringify([...PRINTED])); console.log(total, 'shirts,', new Set([...PRINTED.values()].filter(Boolean).map(p => p.f)).size, 'marks')
await browser.close()
