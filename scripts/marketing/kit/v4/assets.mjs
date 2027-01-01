/** Real feature imagery for the v4 pictures: crests, the club's own shirts from the kit archive, LIFE in-game shots,
 *  the gates' own comic plates, Legends Manager's own art. Everything is a local file (file:// URL for the page). */
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import sharp from 'sharp'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const KIT = path.dirname(HERE)
export const REPO = path.resolve(KIT, '../../..')
export const url = f => (f ? pathToFileURL(f).href : null)
const CACHE = path.join(tmpdir(), 'fanlife-v4')
export const CLUBS = JSON.parse(readFileSync(path.join(KIT, 'config/clubs.json'), 'utf8'))
const BY_NAME = Object.fromEntries(Object.entries(CLUBS).map(([id, v]) => [v.name.toLowerCase(), id]))

/** a club's id from {club:{id|name}}, a crestName, or the start of a label ("FC ST. PAULI · GATE 10") */
export function clubId(d) {
  const id = d?.club?.id || (typeof d?.club === 'string' ? d.club : null)
  if (id && CLUBS[id]) return id
  const name = String(d?.club?.name || d?.crestName || String(d?.label || '').split('·')[0] || '').trim().toLowerCase()
  return BY_NAME[name] || (name === 'fc st. pauli' ? 'st-pauli' : null)
}

const hex = s => s.slice(1).match(/../g).map(x => parseInt(x, 16))
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
export const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t))
export const lum = h => { const [r, g, b] = hex(h).map(v => v / 255); return .2126 * r + .7152 * g + .0722 * b }

/** the club's palette for a post: ground, text on it, the strip and the hot accent */
export function paint(id) {
  const c = id && CLUBS[id]
  if (!c) return {bg: '#121212', on: '#FFFBF2', s1: '#FFFBF2', s2: '#D71920', hot: '#FF5A4E', light: false, name: null}
  const p = c.primary, light = lum(p) > .55, dark = lum(p) < .06
  const bg = dark ? '#161616' : light ? p : mix(p, '#000000', .12)
  return {bg, on: light ? '#15130F' : '#FFFBF2', s1: light ? '#15130F' : '#FFFBF2', s2: dark ? '#FFFBF2' : p, hot: light ? '#15130F' : '#FFFBF2', light, name: c.name, primary: p}
}

let crestFn
export async function crest(name) {
  if (!name) return null
  crestFn ??= (await import('../visual.mjs')).crestPath
  try { return url(await crestFn(name)) } catch { return null }
}

/** one archive drawing as a clean PNG of the shirt alone, or null when the file draws nothing.
 *  Since 25.12.2026 four clubs' files carry the garment twice: the drawing (display="none", every id'd layer) and the
 *  worn picture as the LAST embedded image. librsvg paints neither, so AEK, Olympiacos, Panathinaikos and Hapoel Tel
 *  Aviv went out as empty rails; the embedded picture is taken as it is. */
export async function kitPng(id, k, dir) {
  const f = path.join(CACHE, `kit2-${id}-${k.id}.png`), src = path.join(dir, k.id + '.svg')
  if (existsSync(f)) return f
  let text = existsSync(src) ? readFileSync(src, 'utf8') : null
  // on Vercel the function travels without the 120 MB of drawings and takes the one it needs from the site (rule vercel-free-tier)
  if (!text && process.env.VERCEL) text = await fetch(`https://fanlife.dubelteam.com/club-kits/${id}/svg/${k.id}.svg`, {signal: AbortSignal.timeout(10_000)}).then(r => (r.ok ? r.text() : null)).catch(() => null)
  if (!text) return null
  mkdirSync(CACHE, {recursive: true})
  let png
  if (text.includes('data-worn')) {
    const last = [...text.matchAll(/<image[^>]*?href="data:image\/(?:webp|png);base64,([^"]+)"/g)].pop()?.[1]
    if (!last) return null
    png = await sharp(Buffer.from(last, 'base64')).trim({threshold: 1}).png().toBuffer()
  } else {
    // the shirt alone: a full kit keeps its shorts and socks in layers of their own, which are simply not drawn
    const alone = text.replace(/<g id="layer-(?:shorts|socks)"/g, '$& display="none"')
    png = await sharp(Buffer.from(alone), {density: 170}).resize(900, 900, {fit: 'inside', background: {r: 0, g: 0, b: 0, alpha: 0}}).trim({threshold: 1}).png().toBuffer()
  }
  const {channels, isOpaque} = await sharp(png).stats()
  if (!isOpaque && channels[3] && channels[3].mean < 25) return null // nothing was drawn: never an empty rail again
  writeFileSync(f, png)
  return f
}
export const kitIndex = id => {
  const dir = path.join(REPO, 'public/club-kits', id || '', 'svg')
  return !id || !existsSync(path.join(dir, 'index.json')) ? {dir, kits: []} : {dir, kits: JSON.parse(readFileSync(path.join(dir, 'index.json'), 'utf8')).kits}
}

/** up to n of the club's home shirts, spread across the eras, rendered from the kit archive's own SVGs */
export async function shirts(id, n = 3, pick = null, from = 0) {
  const {dir, kits: all} = kitIndex(id), year = k => parseInt(String(k.season).slice(0, 4), 10), kits = all.filter(k => k.type === 'home' && year(k) >= from)
  const byYear = [...new Map(kits.filter(k => year(k)).sort((a, b) => year(a) - year(b)).map(k => [year(k), k])).values()]
  let chosen = pick ? byYear.filter(k => pick.includes(String(year(k)))) : []
  if (!chosen.length && byYear.length) { const step = (byYear.length - 1) / Math.max(1, n - 1); chosen = Array.from({length: Math.min(n, byYear.length)}, (_, i) => byYear[Math.round(i * step)]) }
  const out = []
  for (const k of chosen) { const f = await kitPng(id, k, dir); if (f) out.push({src: url(f), year: String(year(k)), season: k.season}) }
  return out
}
/** how many shirts the archive really holds since a year, and its span: a caption typed a month ago is out of date */
export function kitCount(id, from = 1980) {
  const years = kitIndex(id).kits.map(k => parseInt(String(k.season).slice(0, 4), 10)).filter(y => y >= from)
  return years.length ? {count: years.length, from: Math.min(...years), to: Math.max(...years)} : null
}
/** the very shirt a fact talks about ("2011/12", "third"), or null */
export async function shirtOf(id, season, type = 'home') {
  const {dir, kits} = kitIndex(id), k = kits.find(x => x.season === season && x.type === type)
  const f = k && await kitPng(id, k, dir)
  return f ? url(f) : null
}

/** LIFE's own art. The town's stills left the repository with the old engine (15.12.2026) and the post kept drawing an
 *  empty frame; the comic panels of the cover are what LIFE looks like from the outside. */
const LIFE_ART = {stand: 'next-generation', tunnel: 'panels-wide', scarf: 'terrace', ticket: 'panels-graffiti'}
export const lifeShot = (which = 'stand') => url(path.join(KIT, 'v4/art/life-gta', (LIFE_ART[which] || 'next-generation') + '.jpg'))

/** a mask must be inside the page: Chromium refuses to mask with a neighbouring file, and draws nothing at all */
export const mask = f => `data:image/png;base64,${readFileSync(f).toString('base64')}`

const GATE_ART = {'ALL-TIME XI': 'gate-xi', 'TRIVIA WING': 'gate-trivia', 'HISTORICAL LINE-UP': 'gate-lineup', 'KIT BUILDER': 'gate-kit-builder',
  'SHIRT COLLECTION': 'gate-kits', MEMORY: 'gate-memory', 'TERRACE VOTE': 'gate-polls', 'GOAL RECONSTRUCTION': 'gate-goal',
  'ROYAL RUMBLE': 'gate-royal-rumble', 'BLIND COW': 'gate-blind-cow', 'THE DERBY': 'gate-derby', 'LIVING ARCHIVE': 'gate-archive',
  TIMELINE: 'gate-timeline', LIFE: 'gate-life', 'LEGENDS MANAGER': 'gate-legends'}
/** the gate's own comic plate (line + tone), as it appears on the club page */
export function plate(name, fallback = 'kicker') {
  const key = GATE_ART[String(name || '').toUpperCase()] || fallback
  const line = path.join(KIT, 'assets', key + '-line.png'), tone = path.join(KIT, 'assets', key + '-tone.png')
  return existsSync(line) ? {line: url(line), tone: existsSync(tone) ? mask(tone) : null} : null
}

export const brand = {
  fanlife: url(path.join(REPO, 'public/brand/fanlife/logo-mono.webp')),
  legends: url(path.join(REPO, 'public/legends/brand/logo-512.webp')),
  dubid: url(path.join(KIT, 'assets/brand/dubid-logo.png')),
  offsides: url(path.join(KIT, 'assets/brand/offsides-logo.png')),
}
export const legendsFx = n => url(path.join(REPO, 'public/legends/fx', n + '-still.webp'))
export const local = p => (p && !/^(https?:|file:|data:)/.test(p) ? url(path.isAbsolute(p) ? p : path.join(KIT, p)) : p)
