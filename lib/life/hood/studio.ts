/**
 * LIFE · THE DISPLAY WORKSHOP (owner, 23.12.2026: "a free hand: the design, the cloth, the graphics, the text, painting it
 * and placing it, with people and things from the libraries we already have; and what he made goes up in the end").
 * Pure. One design = a cloth and what lies on it, bottom first. The same record is painted on the glass (`Studio.tsx`), on
 * the banner that climbs over the end, on the mosaic's cards, on the leaflets and on the pictures he shares
 * (`studioDraw.ts` is the only painter), so what he drew is what rises.
 *
 * Places are in the cloth's own units: x 0 … 1 across, y 0 … TALL down; a size is a share of the cloth's width.
 * Colours are places in the club's own pots (`pots`), never a colour written here: a rival's never gets into the design.
 */
export const TALL = 13 / 12
export const CLOTHS = ['plain', 'half', 'cross', 'bars', 'hoops', 'rays', 'check', 'sash'] as const
export type Cloth = (typeof CLOTHS)[number]
/** our own people and things, cut into stencils in Blender (`scripts/life/blender/games/figures.py` → `/life/cloth/figures.json`) */
export const PEOPLE = ['hand', 'shoulders', 'up', 'boy', 'leader', 'drummer', 'flagman', 'hug', 'old', 'mother', 'striker', 'crowd'] as const
export const OBJECTS = ['ball', 'scarf', 'drum', 'megaphone', 'cup', 'boot', 'mast', 'radio', 'scooter', 'bus', 'dog'] as const
/** drawn by the painter itself: a shape needs no model */
export const SHAPES = ['star', 'heart', 'disc', 'ring', 'bar', 'flame'] as const
export type FigureId = (typeof PEOPLE)[number] | (typeof OBJECTS)[number]
export type ShapeId = (typeof SHAPES)[number]
export type StampId = FigureId | ShapeId | 'crest' | 'wall'
/** the picture's own size as he sees it: a width and a height for a size of one */
export type Thing = {k: 'stamp'; id: StampId; x: number; y: number; s: number; r: number; c: number; flip?: boolean}
  | {k: 'word'; text: string; x: number; y: number; s: number; r: number; c: number; curve?: boolean}
  | {k: 'line'; pts: readonly number[]; w: number; c: number}
export type Placed = Exclude<Thing, {k: 'line'}>
export type Design = {cloth: Cloth; a: number; b: number; things: readonly Thing[]}

export const LIMIT = {things: 24, text: 22, pts: 120, chars: 4600, small: 0.08, big: 1.6} as const
/** a colour pot: 0 and 1 the club's own two (its third where it has one), then the workshop's white and black */
export const potsOf = (club: readonly (string | null | undefined)[], o: {ban: (hex: string) => boolean; white: string; black: string}): string[] => {
  const out: string[] = []
  for (const c of [...club, o.white, o.black]) if (c && /^#[0-9a-f]{6}$/i.test(c) && !o.ban(c) && !out.some(x => near(x, c))) out.push(c.toLowerCase())
  return out
}
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const near = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return p.reduce((n, v, i) => n + Math.abs(v - q[i]!), 0) < 48 }
/** how light a pot is, 0 … 1 (which ink reads on it) */
/** the red of the badge itself, when the club's colour on a screen is a darker cousin of it: cloth is dyed in the badge's. `px`: rgba of a small picture of the crest */
export function dyeOf(p: string, px: ArrayLike<number>): string {
  const hue = (r: number, g: number, b: number): [number, number, number] => { const a = Math.max(r, g, b), c = a - Math.min(r, g, b); return [c ? (((a === r ? (g - b) / c : a === g ? 2 + (b - r) / c : 4 + (r - g) / c) * 60) + 360) % 360 : 0, a ? c / a : 0, a / 255] }
  const [h, sat] = hue(...(rgb(p) as [number, number, number])), sum = [0, 0, 0]; let n = 0; if (sat < 0.3) return p
  for (let i = 0; i < px.length; i += 4) { if (px[i + 3]! < 230) continue; const [q, s, v] = hue(px[i]!, px[i + 1]!, px[i + 2]!), d = Math.abs(((q - h + 540) % 360) - 180); if (d > 26 || s < 0.55 || v < 0.35) continue; n++; sum[0]! += px[i]!; sum[1]! += px[i + 1]!; sum[2]! += px[i + 2]! }
  return n < px.length / 4 * 0.05 ? p : '#' + sum.map(x => Math.round(x / n).toString(16).padStart(2, '0')).join('')
}
export const lightOf = (h: string): number => { const [r, g, b] = rgb(h); return (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255 }
/** the pot that reads best on that one */
export const against = (pots: readonly string[], on: number): number => { const l = lightOf(pots[on] ?? '#000000'); let best = 0, d = -1; pots.forEach((p, i) => { const k = Math.abs(lightOf(p) - l); if (k > d) { d = k; best = i } }); return best }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const r3 = (v: number) => Math.round(v * 1000) / 1000
/** a thing kept where a hand can still reach it: its middle on the cloth, no smaller than a finger, no bigger than the cloth and a half */
export const held = <T extends Placed>(t: T): T => ({...t, x: r3(clamp(t.x, 0.02, 0.98)), y: r3(clamp(t.y, 0.02, TALL - 0.02)), s: r3(clamp(t.s, LIMIT.small, LIMIT.big)), r: r3(((t.r + Math.PI * 3) % (Math.PI * 2)) - Math.PI)})
/** straight when it is nearly straight, in the middle when it is nearly in the middle: says which, so the glass can show the line */
export function snap<T extends Placed>(t: T): {t: T; mid: boolean; level: boolean} {
  const mid = Math.abs(t.x - 0.5) < 0.018, q = Math.round(t.r / (Math.PI / 2)) * (Math.PI / 2), level = Math.abs(t.r - q) < 0.07
  return {t: {...t, ...(mid ? {x: 0.5} : {}), ...(level ? {r: q} : {})}, mid, level}
}

/* ─────────── what he does to it ─────────── */
const put = (d: Design, things: readonly Thing[]): Design => ({...d, things})
export const add = (d: Design, t: Thing): Design => (d.things.length >= LIMIT.things ? d : put(d, [...d.things, t.k === 'line' ? t : held(t)]))
export const change = (d: Design, i: number, by: Partial<{x: number; y: number; s: number; r: number; c: number; flip: boolean; text: string; curve: boolean}>): Design =>
  put(d, d.things.map((t, k) => (k !== i ? t : t.k === 'line' ? {...t, ...(by.c === undefined ? {} : {c: by.c})} : held({...t, ...by} as Placed))))
export const remove = (d: Design, i: number): Design => put(d, d.things.filter((_, k) => k !== i))
export const toFront = (d: Design, i: number): Design => (d.things[i] ? put(d, [...d.things.filter((_, k) => k !== i), d.things[i]!]) : d)
export const toBack = (d: Design, i: number): Design => (d.things[i] ? put(d, [d.things[i]!, ...d.things.filter((_, k) => k !== i)]) : d)
export function copy(d: Design, i: number): Design { const t = d.things[i]; return !t || t.k === 'line' ? d : add(d, {...t, x: t.x > 0.6 ? t.x - 0.12 : t.x + 0.12, y: t.y + 0.04}) }

/** the half width and half height of a thing for its size, from the size of its picture (`box`: a figure's own width and height) */
export type Box = (t: Placed) => {w: number; h: number}
/** the thing under a finger, the top one first; a small one is as wide as a fingertip (`reach`, in the cloth's units) */
export function under(d: Design, p: {x: number; y: number}, box: Box, reach = 0.04): number {
  for (let i = d.things.length - 1; i >= 0; i--) { const t = d.things[i]!
    if (t.k === 'line') { for (let k = 0; k + 1 < t.pts.length; k += 2) if (Math.hypot(p.x - t.pts[k]!, p.y - t.pts[k + 1]!) < t.w / 2 + reach * 0.6) return i; continue }
    const b = box(t), dx = p.x - t.x, dy = p.y - t.y, c = Math.cos(-t.r), s = Math.sin(-t.r), u = dx * c - dy * s, v = dx * s + dy * c
    if (Math.abs(u) <= Math.max(reach, b.w / 2) && Math.abs(v) <= Math.max(reach, b.h / 2)) return i }
  return -1
}
/** the one round handle at its corner: pull it and the thing turns and grows about its own middle */
export const handleAt = (t: Placed, box: Box): {x: number; y: number} => { const b = box(t), c = Math.cos(t.r), s = Math.sin(t.r), u = b.w / 2, v = b.h / 2; return {x: t.x + u * c - v * s, y: t.y + u * s + v * c} }
export function pulled<T extends Placed>(t: T, from: {x: number; y: number}, to: {x: number; y: number}): T {
  const a = {x: from.x - t.x, y: from.y - t.y}, b = {x: to.x - t.x, y: to.y - t.y}, la = Math.hypot(a.x, a.y) || 0.001, lb = Math.hypot(b.x, b.y)
  return held({...t, s: t.s * (lb / la), r: t.r + Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)})
}

/** a line of the brush, kept short: a point every small step, no more than the record holds */
export function stroke(pts: readonly number[]): number[] {
  const out: number[] = []; let step = 0.012
  for (;;) { out.length = 0; for (let i = 0; i + 1 < pts.length; i += 2) { const n = out.length; if (!n || i + 3 >= pts.length || Math.hypot(pts[i]! - out[n - 2]!, pts[i + 1]! - out[n - 1]!) >= step) out.push(r3(pts[i]!), r3(pts[i + 1]!)) } if (out.length <= LIMIT.pts) return out; step *= 1.5 }
}

/* ─────────── kept with the life ─────────── */
/** the design of now, and how the cloth came out of the paint (`acts3d/cloth.ts`): what rises is this */
export const DESIGN_FLAG = 'display:design', PAINT_FLAG = 'display:paint'
const STAMPS = new Set<string>([...PEOPLE, ...OBJECTS, ...SHAPES, 'crest', 'wall'])
const n = (v: number) => String(Math.round(v * 1000))
/** what a person may write on it: one line of letters, digits and plain signs */
export const cleanText = (t: string): string => t.replace(/[^\p{L}\p{M}\p{N} .,!?'’"&:\-–+/]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, LIMIT.text)
export function keep(d: Design): string {
  const line = (t: Thing) => t.k === 'line' ? `l,${n(t.w)},${t.c},${t.pts.map(n).join(' ')}` : t.k === 'word' ? `w,${n(t.x)},${n(t.y)},${n(t.s)},${n(t.r)},${t.c},${t.curve ? 1 : 0},${encodeURIComponent(t.text)}` : `s,${n(t.x)},${n(t.y)},${n(t.s)},${n(t.r)},${t.c},${t.flip ? 1 : 0},${t.id}`
  let things = [...d.things], out = ''
  // a life's record is not a picture file: the oldest line of the brush goes first
  for (;;) { out = `1|${d.cloth}|${d.a}|${d.b}|${things.map(line).join(';')}`; if (out.length <= LIMIT.chars) return out; const i = things.findIndex(t => t.k === 'line'); things = things.filter((_, k) => k !== (i < 0 ? 0 : i)) }
}
export function opened(raw: unknown): Design | null {
  if (typeof raw !== 'string' || raw.length > LIMIT.chars + 200) return null
  const [v, cloth, a, b, rest] = raw.split('|'); if (v !== '1' || !(CLOTHS as readonly string[]).includes(cloth!)) return null
  const pot = (x: string | undefined) => { const k = Number(x); return Number.isInteger(k) && k >= 0 && k < 6 ? k : 0 }, things: Thing[] = []
  for (const s of (rest ?? '').split(';')) { const f = s.split(','), u = (i: number) => { const k = Number(f[i]); return Number.isFinite(k) ? k / 1000 : 0 }
    if (f[0] === 'l') { const pts = (f[3] ?? '').split(' ').map(x => Number(x) / 1000).filter(Number.isFinite); if (pts.length >= 2 && pts.length % 2 === 0) things.push({k: 'line', w: clamp(u(1), 0.005, 0.2), c: pot(f[2]), pts: pts.slice(0, LIMIT.pts)}) }
    else if (f[0] === 'w' || f[0] === 's') { const at = {x: u(1), y: u(2), s: u(3), r: u(4), c: pot(f[5])}
      if (f[0] === 'w') { let text = ''; try { text = cleanText(decodeURIComponent(f.slice(7).join(','))) } catch { /* a broken word is no word */ } if (text.trim()) things.push(held({k: 'word', text, ...at, ...(f[6] === '1' ? {curve: true} : {})})) }
      else if (STAMPS.has(f[7]!)) things.push(held({k: 'stamp', id: f[7] as StampId, ...at, ...(f[6] === '1' ? {flip: true} : {})})) } }
  return {cloth: cloth as Cloth, a: pot(a), b: pot(b), things: things.slice(0, LIMIT.things)}
}

/* ─────────── never a white page ─────────── */
/**
 * Four finished displays to start from (a blank cloth is the hardest one to begin): the child on his shoulders, the hand,
 * the end itself, the leader. `words`: the club's name and two lines of the workshop's own, already in his language.
 */
export function starters(o: {pots: readonly string[]; words: {club: string; home: string; dad: string; loud: string}}): Design[] {
  const {pots, words} = o, white = against(pots, 0), on = (c: number) => against(pots, c), second = pots.length > 3 ? 1 : white
  const size = (t: string, big = 0.86) => clamp(big, 0.2, 0.92) * Math.min(1, 0.55 + t.length / 22)
  return [
    {cloth: 'rays', a: 0, b: second === 0 ? white : second, things: [{k: 'stamp', id: 'shoulders', x: 0.5, y: 0.45, s: 0.31, r: 0, c: 0}, {k: 'word', text: words.home, x: 0.5, y: 0.96, s: size(words.home), r: 0, c: on(0)}]},
    {cloth: 'half', a: 0, b: white, things: [{k: 'stamp', id: 'hand', x: 0.5, y: 0.45, s: 0.44, r: 0, c: 0}, {k: 'word', text: words.dad, x: 0.5, y: 0.965, s: size(words.dad, 0.8), r: 0, c: on(white)}]},
    {cloth: 'plain', a: 0, b: white, things: [{k: 'word', text: words.club, x: 0.5, y: 0.2, s: 0.9, r: 0, c: on(0), curve: true}, {k: 'stamp', id: 'crowd', x: 0.5, y: 0.78, s: 0.98, r: 0, c: 0}, {k: 'stamp', id: 'ball', x: 0.5, y: 0.46, s: 0.2, r: 0, c: on(0)}]},
    {cloth: 'sash', a: against(pots, white), b: 0, things: [{k: 'stamp', id: 'leader', x: 0.46, y: 0.52, s: 0.86, r: 0, c: 0}, {k: 'word', text: words.loud, x: 0.5, y: 0.13, s: size(words.loud), r: -0.06, c: on(against(pots, white))}]},
  ]
}

/** the mosaic: the design as cards, `cols` across; each card is the pot most of its place is painted in (`pick` reads the painted cloth) */
export const cardsOf = (cols: number): number => Math.round(cols * TALL)
