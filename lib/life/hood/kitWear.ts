/**
 * LIFE · the hood — THE SHIRT HE WEARS (owner, 30.11.2026: "receiving the shirt is not at the level required; wearing the
 * shirt is an important part: we have kit files in SVG; organise it all so it is easy to use in our game").
 *
 * ONE module for a season's shirt. `kitOfYear` (things.ts) chooses the season; this reads that season's studio-cut SVG
 * (`public/club-kits/<club>/svg/*.svg`) ONCE and gives the game everything about it in one object: the url for 2D cards
 * (the bag, the shirt-eye card, the bill frames, the film's fold), the main, second, sleeve and collar colours, the
 * pattern (plain, vertical stripes, pinstripes, hoops, band, halves, sash, diagonal), and a painter that lays the
 * pattern on the 64 x 256 strip a body wears (the body's second UV set: u runs round the body, 0.5 the front centre;
 * v 0 at the hips up to 1 at the shoulders; docs/life/ASSETS-PIPELINE.md). Nothing else in the game reads a kit file.
 *
 * WHAT HIS BODY WEARS is the shirt's record in the kit book (`worn`, lib/kit/worn; owner, 23.12.2026): the cut, the cloth and
 * the season's own crest, maker and sponsor on a real garment (rush-render/human/jersey.ts).
 *
 * Pure where it can be: `readKit(svg)` and `paintKit(look, ctx)` touch no DOM (a context is handed in), so the tests read
 * real files from disk. `loadKitWear` is the only function that fetches, caches per url, and never throws: a file that
 * cannot be read gives the club's own skin colours in a plain shirt (rule: nothing waits on a file, rule 104).
 * The real club shirt is EXEMPT from the no-yellow rule in LIFE (owner, 30.11.2026): a yellow kit is worn and shown as it
 * is, with its maker's logo and its sponsor as the kit archive draws them. The rule still holds for everything that is ours.
 */
import {loadWorn} from '../../kit/worn/book'
import {plainWorn, type WornKit} from '../../kit/worn/record'
import {yellowBanned} from '../../brand/yellowBan'
import {kitOfYear, type HoodThings} from './things'

export type KitPattern = 'plain' | 'stripes' | 'pinstripes' | 'hoops' | 'band' | 'halves' | 'sash' | 'diagonal'
export type KitLook = {pattern: KitPattern; main: string; second: string; sleeve: string; collar: string; /** how many bands or stripes the drawing holds across the front */ count: number; /** where each band lies, 0 to 1 across the drawing's torso (hoops and bands: top to bottom; stripes: left to right) */ at: {from: number; to: number}[]}
export type KitWear = KitLook & {/** the shirt as a garment (lib/kit/worn): its cut, cloth, crest, maker and sponsor, what the body wears */ worn: WornKit; /** a name and number on his back (U26, a reproduction only: print.ts) */ print?: {name: string; number: number | null}; season: string; year: number; /** the FAN LIFE store's sweatshirt or hat over it (shopWear.ts) */ outfit?: import('../wardrobe/types').Outfit | null; /** the studio-cut SVG, for every 2D surface */ url: string; /** clothes of his own and no shirt under them (closet.ts): his plain tee stays, or the street top in the outfit is sewn */ bare?: true; /** false: the file could not be read and this is the club's skin in a plain shirt */ read: boolean; /** a key that changes when the shirt does */ key: string}
/** what the club's skin gives when the SVG cannot be read */
export type KitFallback = {main: string; second: string}

/** the drawing's torso: the studio cut puts the shirt in x 94..246 (front) and y 20..320 of a 340 square */
const TORSO = {x0: 94, x1: 246, y0: 20, y1: 320, cx: 170}
const HEX = /^#[0-9a-f]{6}$/i
const norm = (c: string | undefined | null): string | null => {
  if (!c) return null
  const s = c.trim().toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(s)) return '#' + s.slice(1).split('').map(x => x + x).join('')
  return HEX.test(s) ? s : s === 'white' ? '#ffffff' : s === 'black' ? '#000000' : null
}
/** hue in degrees (0 to 360) of a hex colour; saturation near zero reads as no hue */
export function hueOf(hex: string): number {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  if (d < 0.08) return -1
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}
export const isYellow = (hex: string) => { const h = hueOf(hex); return h >= 38 && h <= 70 }

const attr = (tag: string, name: string): string | null => { const m = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag); return m ? m[1]! : null }
/** the inner markup of a named layer (`data-layer="shirt-body"`): up to the next layer or the end of the clipped group */
function layer(svg: string, name: string): string {
  const i = svg.indexOf(`data-layer="${name}"`); if (i < 0) return ''
  const start = svg.indexOf('>', i) + 1
  const rest = svg.slice(start), j = rest.search(/<g id="layer-/)
  return j < 0 ? rest.slice(0, 6000) : rest.slice(0, j)
}
const firstFill = (markup: string): string | null => { for (const m of markup.matchAll(/<(?:rect|path|polygon|circle)\b[^>]*>/g)) { const f = norm(attr(m[0], 'fill')); if (f) return f } return null }

/**
 * Read a season's shirt from its SVG. Never throws: whatever cannot be read falls back to `fb` and a plain shirt.
 * The pattern is read from the shapes of the design layer (what the drawing really contains), the file's own
 * `data-design` only breaks a tie.
 */
export function readKit(svg: string, fb: KitFallback): KitLook {
  const plain: KitLook = {pattern: 'plain', main: fb.main, second: fb.second, sleeve: fb.main, collar: fb.second, count: 0, at: []}
  try {
    const main = firstFill(layer(svg, 'shirt-body'))
    if (!main) return plain
    const design = layer(svg, 'shirt-design'), declared = (/data-design="([^"]*)"/.exec(svg)?.[1] ?? '').toLowerCase()
    const rects = [...design.matchAll(/<rect\b[^>]*>/g)].map(m => {
      const t = m[0], n = (k: string) => { const v = attr(t, k); return v === null ? NaN : parseFloat(v) }
      return {x: n('x') || 0, y: n('y') || 0, w: n('width'), h: n('height'), fill: norm(attr(t, 'fill')), grad: (attr(t, 'fill') ?? '').startsWith('url(')}
    }).filter(r => Number.isFinite(r.w) && Number.isFinite(r.h) && r.w > 0 && r.h > 0)
    const solid = rects.filter(r => r.fill && !r.grad && r.fill !== main)
    const sleeve = firstFill(layer(svg, 'sleeves')) ?? main, collar = firstFill(layer(svg, 'collar')) ?? main
    const shown = (list: typeof solid) => list.length ? list.reduce<Record<string, number>>((m, r) => { m[r.fill!] = (m[r.fill!] ?? 0) + r.w * r.h; return m }, {}) : {}
    const dominant = (list: typeof solid): string => Object.entries(shown(list)).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (collar !== main ? collar : fb.second)
    const horiz = solid.filter(r => r.w >= 250 && r.h < 150 && !(r.h >= 250)), vert = solid.filter(r => r.h >= 240 && r.w < 120 && r.w < r.h)
    const out = (pattern: KitPattern, list: typeof solid, vertical: boolean): KitLook => {
      const sorted = [...list].sort((a, b) => vertical ? a.x - b.x : a.y - b.y)
      const at = sorted.map(r => vertical ? {from: (r.x - TORSO.x0) / (TORSO.x1 - TORSO.x0), to: (r.x + r.w - TORSO.x0) / (TORSO.x1 - TORSO.x0)} : {from: (r.y - TORSO.y0) / (TORSO.y1 - TORSO.y0), to: (r.y + r.h - TORSO.y0) / (TORSO.y1 - TORSO.y0)})
      return {pattern, main, second: dominant(list), sleeve, collar, count: list.length, at}
    }
    if (horiz.length >= 3) return out('hoops', horiz, false)
    if (horiz.length >= 1) return out('band', horiz, false)
    if (vert.length >= 2) return out(vert.every(r => r.w < 8) ? 'pinstripes' : 'stripes', vert, true)
    const half = solid.find(r => r.h >= 250 && r.w > 120 && r.w <= 200)
    if (half || declared === 'half-and-half') return half ? out('halves', [half], true) : {...plain, pattern: 'halves', main, second: collar !== main ? collar : fb.second, sleeve, collar, count: 1, at: [{from: 0, to: 0.5}]}
    if (/<polygon\b/.test(design) && (declared === 'sash' || declared === 'diagonal' || !declared)) { const second = norm(attr(/<polygon\b[^>]*>/.exec(design)![0], 'fill')); return {pattern: 'sash', main, second: second && second !== main ? second : dominant([]), sleeve, collar, count: 1, at: []} }
    if (declared === 'diagonal' && solid.length) return {pattern: 'diagonal', main, second: dominant(solid), sleeve, collar, count: solid.length, at: []}
    return {...plain, main, sleeve, collar, second: collar !== main ? collar : fb.second}
  } catch { return plain }
}

/** the 2D context the painter needs (a canvas gives it; the tests give a recorder) */
export type Paint2D = {fillStyle: string | CanvasGradient | CanvasPattern; fillRect(x: number, y: number, w: number, h: number): void; beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; closePath(): void; fill(): void}
export const STRIP_W = 256, STRIP_H = 256

/**
 * The colour of the shirt at (u, v) on the body: u runs round it (0.5 the front centre, 0 and 1 the back centre), v from
 * the hem (0) to the shoulder (1). Pure, so the pattern is tested without a browser; the canvas painter only samples this.
 * The drawing's own proportions are not copied (a thin pinstripe on a 340 wide drawing is one hair on a body): bars are
 * equal and countable, their number taken from the SVG when it was read, else 8 round the body.
 */
export function colourAt(l: KitLook, u: number, v: number): string {
  const f = (x: number) => x - Math.floor(x), even = (n: number) => Math.round(n / 2) * 2
  const bars = (lo: number, hi: number, dflt: number) => l.count > 0 ? Math.min(hi, Math.max(lo, even(l.count * 2))) : dflt
  switch (l.pattern) {
    case 'stripes': { const n = bars(8, 10, 8); return Math.floor(f(u) * n) % 2 === 1 ? l.second : l.main }
    // thin lines of the second colour: as many as the drawing shows across its front, twice round the body
    case 'pinstripes': { const n = Math.max(16, Math.min(28, l.count * 2)); return f(u * n) < 0.16 ? l.second : l.main }
    case 'hoops': { const n = bars(6, 8, 6); return Math.floor(Math.min(0.9999, Math.max(0, 1 - v)) * n) % 2 === 1 ? l.second : l.main }
    case 'band': return v > 0.42 && v < 0.68 ? l.second : l.main
    case 'halves': return u < 0.5 ? l.second : l.main
    case 'sash': return u > 0.25 && u < 0.75 && Math.abs((u - 0.5) + (v - 0.6) * 0.3) < 0.05 ? l.second : l.main
    case 'diagonal': return Math.floor(f(u + v * 0.5) * 8) % 2 === 1 ? l.second : l.main
    default: return l.main
  }
}

/** Paint the body's strip by sampling `colourAt` (canvas top is v = 1). */
export function paintKit(l: KitLook, g: Paint2D, w = STRIP_W, h = STRIP_H): void {
  g.fillStyle = l.main; g.fillRect(0, 0, w, h)
  if (l.pattern === 'plain') return
  const cell = 2
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
    const c = colourAt(l, (x + cell / 2) / w, 1 - (y + cell / 2) / h)
    if (c !== l.main) { g.fillStyle = c; g.fillRect(x, y, cell, cell) }
  }
}

const CACHE = new Map<string, Promise<KitWear>>()
const NOW = new Map<string, KitWear>()
const keyOf = (url: string, l: KitLook) => `${url}|${l.pattern}|${l.main}|${l.second}`

/** the plain look of a record: the strip a far or a code-built body wears, and the colours of the 2D pieces */
export function lookOfWorn(k: WornKit, fb: KitFallback): KitLook {
  const f = k.front ?? [], bars = f.find(p => p[0] === 'bars'), hoops = f.find(p => p[0] === 'hoops'), h = f.find(p => p[0] === 'h'), v = f.find(p => p[0] === 'v')
  const of = (pattern: KitPattern, second: string, count: number): KitLook => ({pattern, main: k.base, second, sleeve: k.sleeve, collar: k.collar, count, at: []})
  if (bars) { const n = Math.min(2 * (bars[5] ?? 99) + 1, Math.max(1, Math.round(0.5 / (bars[2] + bars[3])))); return of(bars[2] < 0.012 ? 'pinstripes' : 'stripes', bars[1], n) }
  if (hoops) return of('hoops', hoops[1], Math.max(1, Math.round(0.6 / (hoops[2] + hoops[3]))))
  if (h && h[3] > 0.05) return of('band', h[1], 1)
  if (v && v[3] > 0.05) return of('stripes', v[1], 1)
  return of('plain', k.collar !== k.base ? k.collar : k.sleeve !== k.base ? k.sleeve : fb.second, 0)
}
/** build the object from an already read file (used by the loader and the tests); `worn` is the shirt's record in the kit book */
export function kitWearOf(k: {id?: string; year: number; season: string; src: string}, svg: string | null, fb: KitFallback, worn: WornKit | null = null): KitWear {
  const drawn = svg !== null && svg.includes('data-layer="shirt-body"'), look = worn && (!drawn || worn.grade === 'checked') ? lookOfWorn(worn, fb) : readKit(drawn ? svg! : '', fb)
  return {...look, season: k.season, year: k.year, url: k.src, read: drawn || !!worn, key: keyOf(k.src, look),
    worn: worn ?? plainWorn({id: k.id ?? k.src, year: k.year, season: k.season, svg: k.src, main: look.main, trim: look.collar, sleeve: look.sleeve})}
}

/** the brown the owner's own VISA shirt was taken to (27.9.2026, `lib/life/shirts.ts` → visa86) */
const GOLD_AS = '#89624b'
/** the shirt as Hapoel's street draws it: a sponsor's gold band is brown there (rules yellow-hapoel-only, u21-life). The record itself keeps what the archive says. */
export const noYellow = (k: WornKit): WornKit => JSON.parse(JSON.stringify(k), (_, v) => (typeof v === 'string' && HEX.test(v) && hueOf(v) >= 0 && isYellow(v) && washed(v) > 0.35 ? GOLD_AS : v)) as WornKit
/** how strong a colour is (HSV): cream lies on a yellow hue and is paper */
const washed = (hex: string): number => { const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255], m = Math.max(...c); return m ? (m - Math.min(...c)) / m : 0 }

/** the season's shirt for a year, or null when the club has no kit on file. Fetched once per url. */
export function loadKitWear(things: HoodThings | null | undefined, year: number | null, fb: KitFallback, get: (url: string) => Promise<string> = url => fetch(url).then(r => { if (!r.ok) throw new Error('kit'); return r.text() })): Promise<KitWear | null> {
  const k = kitOfYear(things, year); if (!k) return Promise.resolve(null)
  let p = CACHE.get(k.src)
  if (!p) { p = Promise.all([/\.svg(\?|$)/.test(k.src) ? get(k.src).catch(() => null) : null, k.book ? loadWorn(k.book).then(w => w && yellowBanned(k.book!.split('/')[0]!) ? noYellow(w) : w) : null]).then(([s, w]) => kitWearOf(k, s, fb, w)).then(w => { NOW.set(k.src, w); return w }); CACHE.set(k.src, p) }
  return p
}
/** the shirt if it is already read (a frame never waits) */
export const kitWearNow = (things: HoodThings | null | undefined, year: number | null): KitWear | null => { const k = kitOfYear(things, year); return k ? NOW.get(k.src) ?? null : null }
/** the 2D card of a season: the same source as the body wears (`kitOfYear`), so the card shows the shirt he walks in */
export const kitCard = (things: HoodThings | null | undefined, year: number | null): string | null => kitOfYear(things, year)?.src ?? null
/** a canvas with the strip painted (browser only) */
export function kitCanvas(l: KitLook): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = STRIP_W; c.height = STRIP_H
  const g = c.getContext('2d'); if (!g) return null
  paintKit(l, g as unknown as Paint2D); return c
}
export const _forgetKits = () => { CACHE.clear(); NOW.clear() }

/** the age he is given his first shirt, and the age the window shows the new season (F03, the-window-shirt) */
export const FIRST_SHIRT_YEAR_AGE = 7, WINDOW_SHIRT_AGE = 9
/**
 * Which season he wears. The shirt he was given stays on until a chapter gives him another: the window's new season at
 * nine (scene the-window-shirt, once he has stood at it), or a season he bought from the cupboard's rail. Never from the
 * future: nothing past the year the life has reached. Null before he has a shirt.
 */
export function wornYear(o: {born: number | null | undefined; age: number; hasShirt: boolean; bought: readonly number[]; windowDone: boolean}): number | null {
  if (typeof o.born !== 'number' || !o.hasShirt) return null
  const now = o.born + o.age, owned = [o.born + FIRST_SHIRT_YEAR_AGE, ...(o.windowDone ? [o.born + WINDOW_SHIRT_AGE] : []), ...o.bought].filter(y => y <= now)
  return owned.length ? Math.max(...owned) : o.born + FIRST_SHIRT_YEAR_AGE
}
