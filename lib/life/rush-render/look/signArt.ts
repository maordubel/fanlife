/**
 * LIFE · THE SIGNS OVER THE DOORS (owner, 24.12.2026: "upgrade our rooms' signs to unique designs, in our own branding").
 *
 * Until now every place on the street had one dark plank with the same letters on it. Here each place has the sign its own
 * people would have made: the ticket office is a ticket, the workshop is planks and a stencil, the press desk is a masthead,
 * the station is its line and its stops, the home is glazed tiles. What makes them ONE street's, and ours, is the same on all
 * of them: a round emblem that breaks out of the board, always with the football in it; the scarf's band along the foot, in
 * the club's two colours; and our own roundel, stamped on its corner (`lib/brand/logos.ts`: the one picture here, never
 * redrawn). No club's crest is drawn or invented. Pure canvas (no three.js); `placeSign.ts` hangs it.
 */
import {headFont} from '../../type'

export type SignInk = {/** the club's two colours, already passed by the club's banned list */ p: string; s: string}
/** the picture's size, the board inside it, and where the emblem is (the blade sign over the pavement shows only that) */
export const SIGN = {w: 1024, h: 256, board: {x: 26, y: 46, w: 972, h: 172}, emblem: 118} as const
type G = CanvasRenderingContext2D
type Box = {x: number; y: number; w: number; h: number}
const HEBREW = /[֐-׿]/
/** the emblem stands where the reading starts: on the right of a Hebrew name, on the left of a Greek or a Latin one */
/** our roundel, stamped on the board's far lower corner */
export const sealAt = (text: string): {x: number; y: number; r: number} => ({x: HEBREW.test(text) ? SIGN.board.x + 40 : SIGN.board.x + SIGN.board.w - 40, y: SIGN.board.y + SIGN.board.h - 12, r: 44})
export function paintSeal(g: G, text: string, mark: CanvasImageSource) { const s = sealAt(text); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; disc(g, s.x, s.y, s.r - 1, '#f3ecdf'); g.restore(); g.drawImage(mark, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2) }
export const emblemAt = (text: string): {x: number; y: number} => ({x: HEBREW.test(text) ? SIGN.w - 6 - SIGN.emblem : 6 + SIGN.emblem, y: SIGN.h / 2 + 2})

const INK = '#23262e', CREAM = '#f3ecdf', BONE = '#e4dac8', STEEL = '#aeb6bf', TIMBER = '#7b5138', NIGHT = '#1a2130'
const rnd = (seed: number) => { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296) }
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] as const }
const luma = (hex: string) => { const [r, g, b] = rgb(hex); return (r * 0.3 + g * 0.59 + b * 0.11) / 255 }
const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i]! - v) * t)).join(',')})` }
const on = (hex: string) => (luma(hex) > 0.6 ? INK : CREAM)

const path = (g: G, pts: readonly (readonly [number, number])[], close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath() }
const round = (g: G, b: Box, r: number) => { g.beginPath(); g.moveTo(b.x + r, b.y); g.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r); g.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r); g.arcTo(b.x, b.y + b.h, b.x, b.y, r); g.arcTo(b.x, b.y, b.x + b.w, b.y, r); g.closePath() }
const disc = (g: G, x: number, y: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const ringOf = (g: G, x: number, y: number, r: number, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() }
const inside = (g: G, draw: () => void) => { g.save(); g.clip(); draw(); g.restore() }

/** the football every emblem has in it: the old thirty-two panels, seen from the front */
export function ball(g: G, x: number, y: number, r: number, light = CREAM, dark = INK) {
  g.save(); g.translate(x, y); disc(g, 0, 0, r, light); g.beginPath(); g.arc(0, 0, r, 0, 7)
  inside(g, () => { const a = (k: number, d: number): [number, number] => [Math.sin(k * Math.PI / 5) * d * r, -Math.cos(k * Math.PI / 5) * d * r]
    g.fillStyle = dark; g.strokeStyle = dark; g.lineWidth = Math.max(1.2, r * 0.075); g.lineJoin = 'round'
    path(g, [0, 2, 4, 6, 8].map(k => a(k, 0.36))); g.fill()
    for (const k of [0, 2, 4, 6, 8]) { path(g, [a(k, 0.36), a(k, 0.7)], false); g.stroke(); path(g, [a(k, 0.7), a(k - 0.62, 0.86), a(k - 0.5, 1.1), a(k + 0.5, 1.1), a(k + 0.62, 0.86)]); g.fill(); path(g, [a(k + 0.62, 0.86), a(k + 1.38, 0.86)], false); g.stroke() } })
  ringOf(g, 0, 0, r, Math.max(1.4, r * 0.07), dark); g.restore()
}

/** in capitals, the way each alphabet is painted: a Greek capital carries no accent */
export const capitals = (s: string): string => (/[\u0370-\u03ff]/.test(s) ? s.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toUpperCase() : s.toUpperCase())

/** the name, as big as its board lets it be, painted the way this board is painted */
type Letters = {fill: string; /** a second pass set off to one side: the sign-writer's shade */ shade?: string; off?: number; line?: string; lineW?: number; /** cut through by the stencil's bridges */ stencil?: boolean; glow?: string; cut?: string; max?: number}
function letters(g: G, text: string, b: Box, o: Letters) {
  const said = capitals(text); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  let px = o.max ?? 124; g.font = headFont(px)
  while (g.measureText(said).width > b.w && px > 34) { px -= 2; g.font = headFont(px) }
  const c = document.createElement('canvas'); c.width = SIGN.w; c.height = SIGN.h
  const t = o.stencil ? c.getContext('2d')! : g, x = b.x + b.w / 2, y = b.y + b.h / 2 + px * 0.05
  if (o.stencil) { t.textAlign = 'center'; t.textBaseline = 'middle'; t.font = g.font }
  if (o.glow) { t.save(); t.shadowColor = o.glow; t.shadowBlur = 26; t.fillStyle = o.glow; t.fillText(said, x, y); t.fillText(said, x, y); t.restore() }
  if (o.shade) { t.fillStyle = o.shade; for (let k = o.off ?? 5; k > 0; k--) t.fillText(said, x + k, y + k) }
  if (o.cut) { t.fillStyle = o.cut; t.fillText(said, x, y - 2.5) }
  if (o.line) { t.strokeStyle = o.line; t.lineWidth = o.lineW ?? 6; t.strokeText(said, x, y) }
  t.fillStyle = o.fill; t.fillText(said, x, y)
  if (o.stencil) { t.globalCompositeOperation = 'destination-out'; const w = t.measureText(said).width, rtl = HEBREW.test(said); for (let i = 0; i < said.length; i++) { if (said[i] === ' ') continue; const mid = (t.measureText(said.slice(0, i)).width + t.measureText(said.slice(0, i + 1)).width) / 2; t.fillRect((rtl ? x + w / 2 - mid : x - w / 2 + mid) - 2, y - px, 4, px * 2) } g.drawImage(c, 0, 0) }
  g.restore()
}
/** the club's scarf along the foot of the board */
const scarf = (g: G, b: Box, i: SignInk, h = 12) => { for (let x = b.x, k = 0; x < b.x + b.w; x += 26, k++) { g.fillStyle = k % 2 ? i.s : i.p; g.fillRect(x, b.y + b.h - h, Math.min(26, b.x + b.w - x), h) } }
const speckle = (g: G, b: Box, n: number, c: string, r: () => number, size = 2.4) => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(b.x + r() * b.w, b.y + r() * b.h, 1 + r() * size, 1 + r() * size) }
const planks = (g: G, b: Box, n: number, base: string, r: () => number) => { for (let i = 0; i < n; i++) { const h = b.h / n, y = b.y + i * h; g.fillStyle = mix(base, i % 2 ? '#000000' : '#ffffff', 0.05 + r() * 0.08); g.fillRect(b.x, y, b.w, h); g.strokeStyle = 'rgba(20,10,4,.22)'; g.lineWidth = 1.2; for (let k = 0; k < 5; k++) { const yy = y + r() * h; g.beginPath(); g.moveTo(b.x, yy); g.bezierCurveTo(b.x + b.w * 0.3, yy + (r() - 0.5) * 12, b.x + b.w * 0.7, yy + (r() - 0.5) * 12, b.x + b.w, yy); g.stroke() } g.fillStyle = 'rgba(10,5,2,.5)'; g.fillRect(b.x, y + h - 2, b.w, 2) } }
const screws = (g: G, b: Box, c: string) => { for (const x of [b.x + 16, b.x + b.w - 16]) for (const y of [b.y + 16, b.y + b.h - 16]) { disc(g, x, y, 6, c); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 4, y - 2); g.lineTo(x + 4, y + 2); g.stroke() } }

/* ───────────── the boards: one a place. `b` is the whole board, `t` the part of it the name has ───────────── */
type Paint = (g: G, name: string, b: Box, t: Box, i: SignInk, r: () => number) => void
const BOARD: Readonly<Record<string, Paint>> = {
  // THE SCHOOL (owner, 25.12.2026: the board over its gate was made of invented letters): enamelled tiles in a ring of the
  // club's colour, a row of pencils at the foot, the name fired into them
  school: (g, n, b, t, i, r) => { round(g, b, 10); inside(g, () => { const s = b.h / 5; for (let y = 0; y < 5; y++) for (let x = 0; x * s < b.w; x++) { const edge = y === 0 || y === 4; g.fillStyle = mix(edge ? ((x + y) % 2 ? i.p : '#e6ebec') : '#eef1f0', r() < .5 ? '#ffffff' : '#20303c', r() * .07); g.fillRect(b.x + x * s, b.y + y * s, s, s) }
      g.strokeStyle = 'rgba(40,52,62,.28)'; g.lineWidth = 1.4; g.beginPath(); for (let y = 1; y < 5; y++) { g.moveTo(b.x, b.y + y * s); g.lineTo(b.x + b.w, b.y + y * s) } for (let x = 1; x * s < b.w; x++) { g.moveTo(b.x + x * s, b.y); g.lineTo(b.x + x * s, b.y + b.h) } g.stroke()
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(b.x, b.y, b.w, b.h * .16) })
    g.lineWidth = 6; g.strokeStyle = '#2c3a4c'; round(g, {x: b.x + 3, y: b.y + 3, w: b.w - 6, h: b.h - 6}, 8); g.stroke()
    letters(g, n, {x: t.x, y: t.y + t.h * .16, w: t.w, h: t.h * .68}, {fill: '#22384f', max: 92, cut: 'rgba(255,255,255,.8)'}); screws(g, b, STEEL) },
  // THE CAFÉ: an enamelled board with a scalloped foot like its awning, sign-writer's letters with a thrown shade
  cafe: (g, n, b, t, i) => { const base = mix(i.p, '#1a0d08', 0.34), top = {...b, h: b.h - 26}
    round(g, top, 26); g.fillStyle = base; g.fill(); for (let k = 0, w = (b.w - 28) / 26; k < 26; k++) { const x = b.x + 14 + k * w; g.fillStyle = k % 2 ? CREAM : i.p; g.beginPath(); g.arc(x + w / 2, b.y + b.h - 34, w / 2, 0, Math.PI); g.lineTo(x, b.y + b.h - 44); g.lineTo(x + w, b.y + b.h - 44); g.fill() }
    g.strokeStyle = CREAM; g.lineWidth = 3; round(g, {x: b.x + 10, y: b.y + 10, w: b.w - 20, h: top.h - 32}, 17); g.stroke()
    letters(g, n, {...t, y: t.y - 14, h: t.h - 12}, {fill: CREAM, shade: 'rgba(0,0,0,.55)', off: 6, max: 104}) },
  // THE WORKSHOP: four planks off a crate, the name through a stencil, the paint of the last banner on it
  workshop: (g, n, b, t, i, r) => { round(g, b, 4); inside(g, () => { planks(g, b, 4, '#94765a', r); g.fillStyle = i.p; g.globalAlpha = 0.9; path(g, [[b.x, b.y + b.h], [b.x, b.y + b.h - 34], [b.x + b.w * 0.34, b.y + b.h - 22], [b.x + b.w * 0.6, b.y + b.h - 40], [b.x + b.w, b.y + b.h - 18], [b.x + b.w, b.y + b.h]]); g.fill(); g.globalAlpha = 1
      for (let k = 0; k < 26; k++) disc(g, b.x + r() * b.w, b.y + r() * b.h, 1.5 + r() * 6, k % 3 ? i.p : CREAM) })
    letters(g, n, {...t, y: t.y - 8}, {fill: '#f6efe2', stencil: true, shade: 'rgba(20,10,5,.45)', off: 3}); screws(g, b, STEEL) },
  // THE TICKET OFFICE: a ticket, big: bitten ends, the line it is torn on, the stub at the far end with its number bars
  ticket: (g, n, b, t, i, r) => { const he = HEBREW.test(n), cut = he ? b.x + 132 : b.x + b.w - 132
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(cut - 13, b.y); g.arc(cut, b.y, 13, Math.PI, 0, true); g.lineTo(b.x + b.w, b.y); g.lineTo(b.x + b.w, b.y + b.h / 2 - 20); g.arc(b.x + b.w, b.y + b.h / 2, 20, -Math.PI / 2, Math.PI / 2, true); g.lineTo(b.x + b.w, b.y + b.h); g.lineTo(cut + 13, b.y + b.h); g.arc(cut, b.y + b.h, 13, 0, Math.PI, true); g.lineTo(b.x, b.y + b.h); g.lineTo(b.x, b.y + b.h / 2 + 20); g.arc(b.x, b.y + b.h / 2, 20, Math.PI / 2, -Math.PI / 2, true); g.closePath()
    inside(g, () => { g.fillStyle = '#eee3d2'; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = i.p; g.fillRect(b.x, b.y, b.w, 17); g.fillRect(b.x, b.y + b.h - 17, b.w, 17); g.globalAlpha = 0.09; for (let x = b.x - 90; x < b.x + b.w; x += 22) { path(g, [[x, b.y + b.h], [x + 11, b.y + b.h], [x + 101, b.y], [x + 90, b.y]]); g.fill() } g.globalAlpha = 1; speckle(g, b, 240, 'rgba(70,40,20,.16)', r)
      const sx = he ? b.x + 32 : cut + 24; g.fillStyle = INK; for (let k = 0, x = sx; k < 15; k++) { const w = 2 + Math.floor(r() * 5); g.fillRect(x, b.y + 40, w, b.h - 80); x += w + 2.4 } })
    g.setLineDash([9, 9]); g.strokeStyle = 'rgba(30,20,20,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cut, b.y + 20); g.lineTo(cut, b.y + b.h - 20); g.stroke(); g.setLineDash([])
    letters(g, n, he ? {...t, x: cut + 14, w: t.x + t.w - cut - 14} : {...t, w: cut - 14 - t.x}, {fill: INK, shade: mix(i.p, '#ffffff', 0.12), off: 4}) },
  // THE CLUB'S OFFICES: a dark stone slab, letters of brushed steel standing off it, a fine line in the club's colour
  office: (g, n, b, t, i, r) => { round(g, b, 3); inside(g, () => { g.fillStyle = '#262a33'; g.fillRect(b.x, b.y, b.w, b.h); g.lineWidth = 1.6; for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(220,226,235,${0.05 + r() * 0.13})`; let x = b.x + r() * b.w, y = b.y; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - 0.35) * 90; y += b.h / 5; g.lineTo(x, y) } g.stroke() } })
    const m = g.createLinearGradient(0, b.y + 30, 0, b.y + b.h - 30); m.addColorStop(0, '#fbfcfd'); m.addColorStop(0.48, '#c0c7cf'); m.addColorStop(0.52, '#8f98a3'); m.addColorStop(1, '#e8ecf0')
    letters(g, n, t, {fill: m as unknown as string, shade: 'rgba(0,0,0,.6)', off: 5, max: 108}); g.strokeStyle = STEEL; g.lineWidth = 3; g.strokeRect(b.x + 9, b.y + 9, b.w - 18, b.h - 18); g.fillStyle = i.p; g.fillRect(b.x + 9, b.y + b.h - 19, b.w - 18, 8) },
  // THE PRESS DESK: the masthead of tomorrow's paper: newsprint, two rules, columns of set type under the name
  media: (g, n, b, t, i, r) => { path(g, [[b.x, b.y + 3], [b.x + b.w * 0.3, b.y], [b.x + b.w, b.y + 4], [b.x + b.w - 3, b.y + b.h], [b.x + b.w * 0.6, b.y + b.h - 4], [b.x + 3, b.y + b.h]]); inside(g, () => { g.fillStyle = '#ece5d8'; g.fillRect(b.x, b.y, b.w, b.h); speckle(g, b, 420, 'rgba(40,36,30,.12)', r)
      g.fillStyle = INK; g.fillRect(b.x + 14, b.y + 14, b.w - 28, 6); g.fillRect(b.x + 14, b.y + 24, b.w - 28, 2); g.fillRect(b.x + 14, b.y + b.h - 48, b.w - 28, 2); g.globalAlpha = 0.5; for (let c = 0; c < 9; c++) for (let l = 0; l < 4; l++) g.fillRect(b.x + 18 + c * 106, b.y + b.h - 40 + l * 8, 92 - (l === 3 ? 20 + r() * 40 : r() * 8), 3.4); g.globalAlpha = 1 })
    letters(g, n, {...t, y: t.y - 8, h: t.h - 12}, {fill: INK, shade: i.p, off: 3, max: 106}) },
  // THE STATION: white enamel, a thick band in the club's colour, the line under the name with its stops, one of them his
  station: (g, n, b, t, i) => { round(g, b, 20); g.fillStyle = '#f2f1ec'; g.fill(); g.strokeStyle = NIGHT; g.lineWidth = 8; round(g, {x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 12}, 15); g.stroke()
    const y = b.y + b.h - 37; g.fillStyle = i.p; g.fillRect(b.x + 30, y - 5, b.w - 60, 10); for (let k = 0; k < 9; k++) { const x = b.x + 60 + k * (b.w - 120) / 8; disc(g, x, y, k === 4 ? 15 : 9.5, k === 4 ? i.p : '#f2f1ec'); ringOf(g, x, y, k === 4 ? 15 : 9.5, 4, NIGHT) }
    letters(g, n, {...t, y: t.y - 16, h: t.h - 18}, {fill: NIGHT, max: 104}) },
  // HIS OWN PLACE: glazed tiles by the door, a painted border, the name fired into them
  adult_home: (g, n, b, t, i, r) => { const s = b.h / 3, cols = Math.round(b.w / s), w = b.w / cols, blue = '#2f5b86'; g.fillStyle = '#bcb4a6'; g.fillRect(b.x, b.y, b.w, b.h)
    for (let x = 0; x < cols; x++) for (let y = 0; y < 3; y++) { const c = {x: b.x + x * w + 1.5, y: b.y + y * s + 1.5, w: w - 3, h: s - 3}; round(g, c, 4); g.fillStyle = mix('#f7f3ea', '#cfd9e0', r() * 0.45); g.fill()
      if (y !== 1) { const cx = c.x + c.w / 2, cy = y ? c.y + c.h - 13 : c.y + 13; g.strokeStyle = blue; g.lineWidth = 3.4; g.beginPath(); g.arc(cx, cy, 10, y ? Math.PI : 0, y ? 0 : Math.PI); g.stroke(); disc(g, cx, cy + (y ? 3 : -3), 3.6, i.p); g.fillStyle = blue; g.fillRect(c.x, y ? c.y + c.h - 5 : c.y, c.w, 5) }
      g.fillStyle = 'rgba(255,255,255,.55)'; path(g, [[c.x + 5, c.y + 5], [c.x + 20, c.y + 5], [c.x + 5, c.y + 20]]); g.fill() }
    letters(g, n, t, {fill: '#1f466d', line: 'rgba(247,243,234,.95)', lineW: 12, max: 104}) },
  // THE FACTORY FLOOR: ribbed sheet metal, riveted, a warning edge, block letters sprayed at the works
  business: (g, n, b, t, i, r) => { round(g, b, 3); inside(g, () => { for (let x = b.x; x < b.x + b.w; x += 22) { const q = g.createLinearGradient(x, 0, x + 22, 0); q.addColorStop(0, '#59636f'); q.addColorStop(0.45, '#8c96a1'); q.addColorStop(1, '#4a535e'); g.fillStyle = q; g.fillRect(x, b.y, 22, b.h) } speckle(g, b, 60, 'rgba(120,62,34,.5)', r, 6)
      for (const y of [b.y, b.y + b.h - 22]) { g.fillStyle = '#efece6'; g.fillRect(b.x, y, b.w, 22); g.fillStyle = i.p; for (let x = b.x - 30; x < b.x + b.w; x += 44) { path(g, [[x, y + 22], [x + 22, y + 22], [x + 44, y], [x + 22, y]]); g.fill() } } })
    letters(g, n, t, {fill: '#f6f3ed', line: '#20252d', lineW: 11, max: 108}); for (let x = b.x + 26; x < b.x + b.w; x += 115) for (const y of [b.y + 33, b.y + b.h - 33]) disc(g, x, y, 4.4, '#2b323b') },
  // THE TRAINING GROUND: the coach's board, a pitch with a move drawn on it in chalk
  training: (g, n, b, t, i, r) => { round(g, b, 8); inside(g, () => { g.fillStyle = '#24473b'; g.fillRect(b.x, b.y, b.w, b.h); for (let k = 0; k < 11; k += 2) { g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(b.x + k * b.w / 11, b.y, b.w / 11, b.h) }
      g.strokeStyle = 'rgba(240,240,232,.5)'; g.lineWidth = 3; g.strokeRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28); g.beginPath(); g.moveTo(b.x + b.w / 2, b.y + 14); g.lineTo(b.x + b.w / 2, b.y + b.h - 14); g.stroke(); ringOf(g, b.x + b.w / 2, b.y + b.h / 2, 46, 3, 'rgba(240,240,232,.5)'); for (const [x, w] of [[b.x + 14, 62], [b.x + b.w - 76, 62]] as const) g.strokeRect(x, b.y + 48, w, b.h - 96)
      g.setLineDash([12, 9]); g.strokeStyle = mix(i.p, '#ffffff', 0.35); g.lineWidth = 4; g.beginPath(); g.moveTo(b.x + 120, b.y + b.h - 26); g.quadraticCurveTo(b.x + b.w * 0.4, b.y + 10, b.x + b.w - 120, b.y + b.h - 34); g.stroke(); g.setLineDash([]); speckle(g, b, 300, 'rgba(255,255,255,.12)', r) })
    g.strokeStyle = TIMBER; g.lineWidth = 11; round(g, {x: b.x + 5, y: b.y + 5, w: b.w - 10, h: b.h - 10}, 7); g.stroke(); letters(g, n, t, {fill: '#f7f5ee', line: 'rgba(24,52,42,.85)', lineW: 13, max: 108}) },
  // THE SQUARE: one long piece of oak, its ends left as the tree had them, the name carved in
  park: (g, n, b, t, i, r) => { const run = (n: number, at: (k: number) => readonly [number, number]) => Array.from({length: n + 1}, (_, k) => at(k)), w = b.w - 28, h = b.h - 28
    const edge = [...run(20, k => [b.x + 14 + k * w / 20, b.y + 6 + r() * 9]), ...run(5, k => [b.x + b.w - 14 + (r() - 0.2) * 13, b.y + 14 + k * h / 5]), ...run(20, k => [b.x + 14 + (20 - k) * w / 20, b.y + b.h - 6 - r() * 9]), ...run(5, k => [b.x + 14 - (r() - 0.2) * 13, b.y + 14 + (5 - k) * h / 5])]
    path(g, edge); inside(g, () => { planks(g, b, 1, '#8b6244', r); g.strokeStyle = 'rgba(40,20,8,.28)'; g.lineWidth = 1.8; for (let k = 0; k < 18; k++) { const y = b.y + k * b.h / 17; g.beginPath(); g.moveTo(b.x, y); g.bezierCurveTo(b.x + b.w * 0.25, y + (r() - 0.5) * 22, b.x + b.w * 0.6, y + (r() - 0.5) * 22, b.x + b.w, y + (r() - 0.5) * 9); g.stroke() } }); path(g, edge); g.strokeStyle = '#4c301e'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke()
    letters(g, n, t, {fill: '#38210f', cut: 'rgba(0,0,0,.55)', shade: 'rgba(236,205,170,.6)', off: 2, max: 108}) },
  // THE ROOM BY THE GROUND: a bedsheet of a sign: plywood, a poster pasted over a poster, tape, a row of bulbs
  flat_cheap: (g, n, b, t, i, r) => { round(g, b, 3); inside(g, () => { planks(g, b, 2, '#a88565', r); path(g, [[b.x + 12, b.y + 24], [b.x + b.w * 0.55, b.y + 17], [b.x + b.w - 12, b.y + 27], [b.x + b.w - 20, b.y + b.h - 13], [b.x + b.w * 0.42, b.y + b.h - 7], [b.x + 16, b.y + b.h - 17]]); g.fillStyle = i.p; g.fill(); path(g, [[b.x + 24, b.y + 33], [b.x + b.w - 24, b.y + 36], [b.x + b.w - 34, b.y + b.h - 22], [b.x + 30, b.y + b.h - 25]]); g.fillStyle = '#efe6d6'; g.fill(); speckle(g, b, 200, 'rgba(60,34,20,.18)', r)
      g.fillStyle = 'rgba(235,226,205,.72)'; for (const [x, y, a] of [[b.x + 40, b.y + 32, -0.5], [b.x + b.w - 48, b.y + 36, 0.5], [b.x + 46, b.y + b.h - 24, 0.45], [b.x + b.w - 52, b.y + b.h - 22, -0.5]] as const) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-32, -9, 64, 18); g.restore() } })
    letters(g, n, {...t, y: t.y + 8}, {fill: INK, shade: mix(i.p, '#ffffff', 0.3), off: 4, max: 96}); for (let x = b.x + 26; x < b.x + b.w - 10; x += 62) { disc(g, x, b.y + 9, 11, 'rgba(255,214,190,.35)'); disc(g, x, b.y + 9, 6, '#fff1e6') } },
  // THE FLAT ON THE SQUARE: an enamelled street plate, domed, chipped at one corner where a ball once hit it
  flat_average: (g, n, b, t, i, r) => { round(g, b, 24); const q = g.createLinearGradient(0, b.y, 0, b.y + b.h); q.addColorStop(0, '#33608a'); q.addColorStop(0.5, '#24486c'); q.addColorStop(1, '#1b3753'); g.fillStyle = q; g.fill(); g.strokeStyle = '#f4f1ea'; g.lineWidth = 6; round(g, {x: b.x + 13, y: b.y + 13, w: b.w - 26, h: b.h - 26}, 15); g.stroke(); g.fillStyle = 'rgba(255,255,255,.13)'; round(g, {x: b.x + 20, y: b.y + 19, w: b.w - 40, h: 40}, 14); g.fill()
    const x = HEBREW.test(n) ? b.x + 62 : b.x + b.w - 62, y = b.y + b.h - 34; path(g, Array.from({length: 11}, (_, k) => [x + Math.cos(k * 0.57) * (10 + r() * 10), y + Math.sin(k * 0.57) * (8 + r() * 9)] as const)); g.fillStyle = '#6b4130'; g.fill(); g.strokeStyle = '#0f2236'; g.lineWidth = 3; g.stroke()
    letters(g, n, t, {fill: '#faf8f2', shade: 'rgba(6,18,32,.55)', off: 3, max: 104}); scarf(g, {x: b.x + 160, y: b.y, w: b.w - 320, h: b.h - 17}, i, 6) },
  // THE TATTOO ARTIST: a black board with a worn edge, a painted line that curls at both ends, drops of the club's colour
  tattoo: (g, n, b, t, i, r) => { round(g, b, 10); inside(g, () => { planks(g, b, 3, '#24282e', r); g.strokeStyle = i.p; g.lineWidth = 7; g.strokeRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28); g.strokeStyle = CREAM; g.lineWidth = 2; g.strokeRect(b.x + 23, b.y + 23, b.w - 46, b.h - 46) })
    for (const x of [b.x + 14, b.x + b.w - 14]) for (const y of [b.y + 14, b.y + b.h - 14]) { disc(g, x, y, 13, CREAM); disc(g, x, y, 8, i.p) } letters(g, n, t, {fill: '#f4ecdd', line: '#0f1215', lineW: 10, shade: i.p, off: 5, max: 104}) },
  // THE FLAT ACROSS TOWN: smoked glass, thin steel, letters lit from behind; the club is one hair-line of light
  flat_luxury: (g, n, b, t, i) => { round(g, b, 2); const q = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h); q.addColorStop(0, '#131821'); q.addColorStop(0.42, '#2a3341'); q.addColorStop(0.5, '#3a4555'); q.addColorStop(0.58, '#232b38'); q.addColorStop(1, '#10141c'); g.fillStyle = q; g.fill(); g.strokeStyle = '#d5dbe2'; g.lineWidth = 2.5; g.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10); g.save(); g.shadowColor = i.p; g.shadowBlur = 16; g.fillStyle = mix(i.p, '#ffffff', 0.25); g.fillRect(b.x + 28, b.y + b.h - 25, b.w - 56, 4); g.restore()
    letters(g, n, {...t, y: t.y - 5}, {fill: '#fffdf9', glow: 'rgba(255,226,206,.85)', max: 88}) },
  // THE CLUB'S SHOP: the home shirt itself, laid flat along the front: the club's cloth, its seams, the name across the chest
  club_store: (g, n, b, t, i) => { round(g, b, 16); inside(g, () => { g.fillStyle = i.p; g.fillRect(b.x, b.y, b.w, b.h); for (let x = b.x; x < b.x + b.w; x += 7) { g.fillStyle = (x / 7 | 0) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(x, b.y, 3.5, b.h) } for (const [y, h] of [[b.y, 15], [b.y + b.h - 15, 15]] as const) { g.fillStyle = i.s; g.fillRect(b.x, y, b.w, h) } g.setLineDash([10, 6]); g.strokeStyle = i.s; g.lineWidth = 2.4; for (const y of [b.y + 23, b.y + b.h - 23]) { g.beginPath(); g.moveTo(b.x, y); g.lineTo(b.x + b.w, y); g.stroke() } g.setLineDash([]) })
    letters(g, n, t, {fill: on(i.p) === CREAM ? '#ffffff' : INK, line: on(i.p) === CREAM ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.75)', lineW: 9, max: 108}) },
  // OUR OWN STORE: our roundel's own dress: cream paper, black rule, the blue ring laid out straight; its emblem is the roundel
  fanlife_store: (g, n, b, t) => { round(g, b, 86); g.fillStyle = '#16181c'; g.fill(); round(g, {x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 16}, 78); g.fillStyle = '#f3ecd9'; g.fill(); round(g, {x: b.x + 19, y: b.y + 19, w: b.w - 38, h: b.h - 38}, 68); g.strokeStyle = '#2a6a88'; g.lineWidth = 9; g.stroke(); letters(g, n, t, {fill: '#16181c', max: 112}) },
  // THE SWAP ROOM: a line across the wall, a shirt's worth of cloth each way
  swap_room: (g, n, b, t, i) => { round(g, b, 10); inside(g, () => { g.fillStyle = '#f0e8da'; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = i.p; path(g, [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + 16], [b.x, b.y + 30]]); g.fill(); g.fillStyle = INK; path(g, [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h], [b.x + b.w, b.y + b.h - 30], [b.x, b.y + b.h - 16]]); g.fill() }); letters(g, n, t, {fill: INK, shade: mix(i.p, '#ffffff', 0.2), off: 4, max: 112}) },
}
/** the way each board takes the light: a lamp box shines, the rest are lit by the lamps over them */
export const SHINES: ReadonlySet<string> = new Set(['cafe', 'station', 'flat_luxury', 'fanlife_store'])
export const SIGN_PLACES: readonly string[] = Object.keys(BOARD)
/* ───────────── the emblems: the place's own tool, and the football in every one ───────────── */
type Emblem = (g: G, i: SignInk) => void
const bar = (g: G, x: number, y: number, w: number, h: number, c: string, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.restore() }
/** the disc is 100 units round, its middle at 0,0 */
const EMBLEM: Readonly<Record<string, {ground: (i: SignInk) => string; rim: (i: SignInk) => string; draw: Emblem}>> = {
  // an open book, a pencil across it, the ball of the break on top
  school: {ground: () => '#2c4a63', rim: () => CREAM, draw: (g, i) => { for (const s of [-1, 1]) { path(g, [[0, -6], [s * 24, -20], [s * 66, -14], [s * 66, 46], [s * 24, 40], [0, 54]]); g.fillStyle = s < 0 ? CREAM : mix(CREAM, '#000000', .1); g.fill(); g.strokeStyle = '#8b98a2'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s * 14, 8 + k * 13); g.lineTo(s * 56, 4 + k * 13); g.stroke() } }
    bar(g, 0, 44, 13, 112, i.p, 1.2); ball(g, 0, -36, 28) }},
  // a cup from above: the football is in the coffee
  cafe: {ground: () => CREAM, rim: i => i.p, draw: (g, i) => { g.strokeStyle = i.p; g.lineWidth = 14; g.beginPath(); g.arc(58, 6, 19, -1.3, 1.3); g.stroke(); disc(g, -6, 6, 59, i.p); disc(g, -6, 6, 50, '#fffaf1'); disc(g, -6, 6, 43, '#6b3f27'); ball(g, -6, 6, 31, '#e9cfb4', '#4a2817') }},
  // a brush and a roller crossed behind the ball
  workshop: {ground: () => '#e9dcc7', rim: () => '#4d3526', draw: (g, i) => { bar(g, -4, 4, 14, 140, TIMBER, 0.78); bar(g, 40, -42, 30, 40, '#3b2a20', 0.78); bar(g, 53, -55, 27, 18, i.p, 0.78); bar(g, 4, 4, 12, 136, '#5a636e', -0.78); bar(g, -44, -46, 70, 27, i.p, -0.78); ball(g, 0, 12, 34) }},
  // the steward's hand punch: two stubs and the ball between them
  ticket: {ground: i => i.p, rim: () => INK, draw: (g, i) => { for (const [x, a] of [[-32, -0.28], [32, 0.28]] as const) { g.save(); g.translate(x, -4); g.rotate(a); g.fillStyle = CREAM; g.fillRect(-27, -52, 54, 96); g.fillStyle = mix(i.p, '#000000', 0.25); g.fillRect(-27, -52, 54, 17); g.fillStyle = INK; for (let k = 0; k < 7; k++) g.fillRect(-20 + k * 6, 14, 2 + k % 3, 20); g.restore() } ball(g, 0, 14, 35) }},
  // a shield, not anybody's crest: the ball under three seats of the board room
  office: {ground: () => '#2a2f3a', rim: () => STEEL, draw: (g, i) => { path(g, [[-54, -56], [54, -56], [54, 8], [0, 70], [-54, 8]]); g.fillStyle = STEEL; g.fill(); path(g, [[-46, -48], [46, -48], [46, 5], [0, 58], [-46, 5]]); g.fillStyle = i.p; g.fill(); for (const x of [-26, 0, 26]) { g.fillStyle = on(i.p); g.fillRect(x - 8, -40, 16, 19); g.fillRect(x - 10, -20, 20, 4) } ball(g, 0, 15, 27) }},
  // a pen's nib writing the ball's line
  media: {ground: () => INK, rim: i => i.p, draw: (g, i) => { ball(g, -22, 20, 36); g.save(); g.translate(26, -20); g.rotate(0.72); path(g, [[-15, -66], [15, -66], [19, 12], [0, 54], [-19, 12]]); g.fillStyle = CREAM; g.fill(); g.fillStyle = i.p; g.fillRect(-15, -66, 30, 32); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 54); g.lineTo(0, 4); g.stroke(); disc(g, 0, 2, 6, INK); g.restore() }},
  // the front of the away coach, the ball on the dashboard
  station: {ground: i => i.p, rim: () => NIGHT, draw: (g, i) => { round(g, {x: -56, y: -56, w: 112, h: 98}, 16); g.fillStyle = '#f4f2ec'; g.fill(); round(g, {x: -47, y: -40, w: 94, h: 50}, 7); g.fillStyle = '#2b3a50'; g.fill(); bar(g, 0, -48, 62, 9, NIGHT); disc(g, -38, 27, 8, mix(i.p, '#ffffff', 0.2)); disc(g, 38, 27, 8, mix(i.p, '#ffffff', 0.2)); bar(g, -36, 49, 22, 16, NIGHT); bar(g, 36, 49, 22, 16, NIGHT); ball(g, 0, 14, 27) }},
  // a door that is open, a light on, the ball on the step
  adult_home: {ground: () => '#f7f3ea', rim: () => '#2f5b86', draw: (g, i) => { path(g, [[-62, -10], [0, -66], [62, -10], [48, -10], [48, 56], [-48, 56], [-48, -10]]); g.fillStyle = '#2f5b86'; g.fill(); path(g, [[-20, 56], [-20, -16], [22, -8], [22, 56]]); g.fillStyle = '#fbe6d8'; g.fill(); path(g, [[-20, 56], [-20, -16], [-38, -8], [-38, 56]]); g.fillStyle = i.p; g.fill(); ball(g, 12, 42, 26) }},
  // a cog whose hub is the ball
  business: {ground: () => '#e7e4de', rim: () => '#20252d', draw: (g, i) => { for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; bar(g, Math.sin(a) * 58, -Math.cos(a) * 58, 24, 28, i.p, a) } disc(g, 0, 0, 54, i.p); disc(g, 0, 0, 40, '#20252d'); ball(g, 0, 0, 34) }},
  // two cones and the ball between them
  training: {ground: () => '#eef0ea', rim: () => '#24473b', draw: (g, i) => { for (const x of [-42, 42]) { path(g, [[x - 7, -44], [x + 7, -44], [x + 25, 38], [x - 25, 38]]); g.fillStyle = i.p; g.fill(); path(g, [[x - 14, -12], [x + 14, -12], [x + 18, 8], [x - 18, 8]]); g.fillStyle = '#ffffff'; g.fill(); bar(g, x, 42, 62, 9, mix(i.p, '#000000', 0.3)) } ball(g, 0, 20, 33) }},
  // the plane tree over the bench, and the ball that is always under it
  park: {ground: () => '#e8dcc6', rim: () => '#4c301e', draw: (g, i) => { bar(g, 0, 14, 15, 74, '#5a3a24'); for (const [x, y, r] of [[-32, -30, 28], [32, -30, 28], [0, -48, 32], [0, -20, 28]] as const) disc(g, x, y, r, '#47704f'); disc(g, -30, -36, 5, i.p); disc(g, 22, -50, 5, i.p); disc(g, 38, -22, 5, i.p); bar(g, 0, 53, 118, 8, '#4c301e'); ball(g, 27, 30, 23) }},
  // the floodlight in at the window: four lamps, and the ball for the fifth
  flat_cheap: {ground: () => NIGHT, rim: i => i.p, draw: g => { path(g, [[-8, -34], [8, -34], [86, 92], [-86, 92]]); g.fillStyle = 'rgba(255,238,224,.22)'; g.fill(); bar(g, 0, 40, 9, 84, STEEL); round(g, {x: -56, y: -64, w: 112, h: 58}, 6); g.fillStyle = '#566070'; g.fill(); for (const x of [-34, 34]) for (const y of [-49, -21]) disc(g, x, y, 11, '#fff6ee'); ball(g, 0, -35, 24) }},
  // the balcony over the square, its plant, the ball that went up there
  flat_average: {ground: () => '#f4f1ea', rim: () => '#24486c', draw: (g, i) => { round(g, {x: -34, y: -66, w: 68, h: 92}, 30); g.fillStyle = '#24486c'; g.fill(); round(g, {x: -26, y: -58, w: 52, h: 84}, 24); g.fillStyle = '#fbe6d8'; g.fill(); bar(g, 0, -10, 5, 80, '#24486c'); ball(g, 0, -8, 25); for (let x = -60; x <= 60; x += 15) bar(g, x, 38, 5, 38, i.p); bar(g, 0, 19, 128, 6, i.p); bar(g, 0, 58, 128, 9, i.p) }},
  // the shirt on its hanger, the ball where the badge would be
  club_store: {ground: () => '#f3ecdf', rim: i => i.p, draw: (g, i) => { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, -62, 9, Math.PI, 2.4 * Math.PI); g.lineTo(0, -44); g.stroke(); path(g, [[-26, -44], [-10, -36], [10, -36], [26, -44], [60, -20], [44, 6], [30, -4], [30, 56], [-30, 56], [-30, -4], [-44, 6], [-60, -20]]); g.fillStyle = i.p; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); bar(g, 0, 52, 58, 7, i.s); ball(g, 0, 10, 24) }},
  // what is under the roundel until it has loaded
  fanlife_store: {ground: () => '#f3ecd9', rim: () => '#16181c', draw: g => { ringOf(g, 0, 0, 58, 12, '#2a6a88'); ball(g, 0, 0, 50) }},
  // two shirts changing hands, the ball between them
  swap_room: {ground: () => '#f0e8da', rim: () => INK, draw: (g, i) => { for (const [x, c] of [[-32, i.p], [32, INK]] as const) { g.save(); g.translate(x, -4); g.scale(0.66, 0.66); path(g, [[-26, -44], [-10, -36], [10, -36], [26, -44], [60, -20], [44, 6], [30, -4], [30, 56], [-30, 56], [-30, -4], [-44, 6], [-60, -20]]); g.fillStyle = c; g.fill(); g.restore() } ball(g, 0, 36, 24) }},
  // the needle, and the ball it has just finished
  tattoo: {ground: () => '#efe6d6', rim: () => '#1b1e22', draw: (g, i) => { ball(g, -14, 22, 40); g.save(); g.translate(30, -30); g.rotate(0.78); round(g, {x: -11, y: -52, w: 22, h: 58}, 6); g.fillStyle = '#1b1e22'; g.fill(); g.fillStyle = i.p; g.fillRect(-11, -30, 22, 12); path(g, [[-7, 6], [7, 6], [1.5, 40], [-1.5, 40]]); g.fillStyle = '#1b1e22'; g.fill(); g.restore() }},
  // the tower, one window lit; the ball is the moon over it
  flat_luxury: {ground: () => '#151b26', rim: () => '#d5dbe2', draw: (g, i) => { for (const [x, w, h] of [[-36, 34, 78], [2, 36, 120], [40, 30, 60]] as const) { g.fillStyle = '#3d4859'; g.fillRect(x - w / 2, 66 - h, w, h); g.fillStyle = 'rgba(213,219,226,.45)'; for (let y = 76 - h; y < 58; y += 15) for (let q = 0; q < 3; q++) g.fillRect(x - w / 2 + 6 + q * (w - 8) / 3, y, 5, 8) } g.fillStyle = mix(i.p, '#ffffff', 0.15); g.fillRect(-10, -24, 12, 11); ball(g, -38, -40, 24, '#fffaf4', '#39424f') }},
}

/** the emblem alone, round, its middle at x,y */
export function paintEmblem(g: G, id: string, i: SignInk, x: number, y: number, r: number) {
  const e = EMBLEM[id] ?? EMBLEM.office!, k = r / 100
  g.save(); g.translate(x, y); g.scale(k, k); disc(g, 0, 0, 100, e.rim(i)); disc(g, 0, 0, 90, '#f7f3ea'); disc(g, 0, 0, 85, e.ground(i)); g.beginPath(); g.arc(0, 0, 85, 0, 7); inside(g, () => e.draw(g, i)); g.restore()
}
/** the whole sign: the board, the name, the emblem over its end. What is outside them is left clear. */
export function paintSign(g: G, id: string, name: string, i: SignInk) {
  const b: Box = {...SIGN.board}, e = emblemAt(name), he = HEBREW.test(name), r = SIGN.emblem, t: Box = he ? {x: b.x + 76, y: b.y + 14, w: e.x - r - 14 - b.x - 76, h: b.h - 28} : {x: e.x + r + 14, y: b.y + 14, w: b.x + b.w - 76 - e.x - r - 14, h: b.h - 28}
  g.clearRect(0, 0, SIGN.w, SIGN.h); (BOARD[id] ?? BOARD.office!)(g, name, b, t, i, rnd([...id].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)))
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 4; disc(g, e.x, e.y, r - 2, '#000'); g.restore(); paintEmblem(g, id, i, e.x, e.y, r)
}
