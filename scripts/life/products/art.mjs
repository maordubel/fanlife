/** LIFE · the hand that draws FAN LIFE's own posters and labels: its inks, its faces, its press (ads.mjs, labels.mjs). */
import {existsSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {isYellow} from '../../../lib/isYellow.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), here = '/opt/pw-browsers/chromium'
export const exe = process.env.BENCH_CHROME || (existsSync(here) ? here : undefined)
const b64 = f => readFileSync(path.join(root, 'public', f)).toString('base64')
const FACES = {Script: 'shrikhand-latin-400', Brush: 'knewave-latin-400', Fat: 'bowlby-one-latin-400', Slab: 'ultra-latin-400', Tall: 'anton-latin-400', Sans: 'oswald-latin-700', Type: 'courier-prime-latin-700'}
export const css = Object.entries(FACES).map(([n, f]) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(`fonts/${f}-normal.woff2`)})}`).join('')
const logo = `data:image/png;base64,${b64('brand/fanlife/logo-512.png')}`

export const RED = '#c4202c', INK = '#1b1c22', BLUE = '#235c93', SKY = '#3d7db4', GREEN = '#1f6b45', PAPER = '#ece7df', DARK = '#7f141d'
export const T = (x, y, s, text, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-family="${o.f ?? 'Sans'}" fill="${o.c ?? INK}" text-anchor="${o.a ?? 'middle'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.w ? ` textLength="${o.w}" lengthAdjust="spacingAndGlyphs"` : ''}${o.t ? ` transform="${o.t}"` : ''}${o.st ? ` stroke="${o.st}" stroke-width="${o.sw ?? 6}" stroke-linejoin="round" paint-order="stroke"` : ''}>${text}</text>`
/** two inks that did not quite meet on the press */
export const slip = (x, y, s, text, under, over, o = {}) => T(x + (o.d ?? s * .045), y + (o.d ?? s * .045), s, text, {...o, c: under}) + T(x, y, s, text, {...o, c: over})
export const rect = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`
export const rays = (cx, cy, r, n, c, op = 1) => Array.from({length: n}, (_, i) => { const a = i * 2 * Math.PI / n, b = a + Math.PI / n; return `<path d="M${cx} ${cy}L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}L${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}Z" fill="${c}" opacity="${op}"/>` }).join('')
export const badge = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.02}" fill="${PAPER}"/><image href="${logo}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`
export const dots = (x, y, w, h, c, step = 12, dir = 1) => { let s = ''; for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) { const k = dir > 0 ? j * step / h : 1 - j * step / h, r = step * .62 * k; if (r > .6) s += `<circle cx="${(x + i * step + (j % 2) * step / 2).toFixed(1)}" cy="${y + j * step}" r="${r.toFixed(1)}" fill="${c}"/>` } return s }
export const star = (x, y, r, c, n = 5, k = .42) => `<path d="M${Array.from({length: n * 2}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1) }).join('L')}Z" fill="${c}"/>`
/** greys every texel in the club's forbidden band; returns how many there were */
export const tame = buf => { let n = 0; for (let i = 0; i < buf.length; i += 3) if (isYellow(buf[i], buf[i + 1], buf[i + 2])) { const m = (buf[i] + buf[i + 1] + buf[i + 2]) / 3; for (let c = 0; c < 3; c++) buf[i + c] = Math.round(m + (buf[i + c] - m) * .35); n++ } return n }

/** Leah's own bottle, (radius, height) in metres from the foot: a round body that carries the label, a narrow waist, a small
 *  ribbed shoulder and a short neck. Nothing like the beer's (owner, 25.12.2026), and no real drink's silhouette. The poster,
 *  the label and the model all read it from here. `fill` is where the drink ends, `label` the band's foot and head */
export const LEAH = {H: .186, fill: .147, label: [.021, .066], shape: [[.023, 0], [.0285, .0035], [.0335, .014], [.036, .03], [.036, .055], [.0335, .068], [.0275, .08], [.0205, .09], [.0198, .096], [.0232, .103], [.0253, .1065], [.0238, .1105], [.0256, .115], [.0238, .1195], [.0246, .124], [.0225, .1285], [.0185, .137], [.0145, .149], [.0125, .163], [.0122, .186]]}
